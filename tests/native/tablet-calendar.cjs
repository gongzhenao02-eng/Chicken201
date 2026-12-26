// Exercise a delayed Journal connection without signing in or writing to the server.
const {chromium}=require('playwright');
const base=process.env.TABLET_URL||'http://127.0.0.1:8105/native/';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
  try {
    const p=await browser.newPage({locale:'en-US',serviceWorkers:'block',reducedMotion:'reduce'});
    p.setDefaultTimeout(90000);
    await p.addInitScript(()=>localStorage.setItem('wj.lang','en'));
    const assert=require('node:assert/strict');
    const now=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
    const plan={target_key:'p:1',title:'Overnight rehearsal',starts_at:now+'T22:00:00+08:00',ends_at:now+'T23:59:00+08:00'};
    const event={target_key:'e:2',title:'Student concert',starts_at:now+'T12:30:00+08:00',state:'IN'};
    let signedIn=true;
    let connect;const ready=new Promise(r=>connect=r);await p.route('**/api/hosts',async r=>{await ready;return r.fulfill({json:{hosts:[],events:[],now:new Date().toISOString()}})});
    await p.route('**/api/me',r=>r.fulfill({json:{id:signedIn?15:0,role:signedIn?'USER':'GUEST'}}));
    await p.route('**/api/agenda?*',r=>r.fulfill({json:{plans:[plan],events:[event,{...event,target_key:'e:3',title:'Cancelled concert',cancelled:true}]}}));
    await p.goto(base,{waitUntil:'domcontentloaded'});
    if(await p.locator('.welcome112 [data-lang=en]').count())await p.locator('.welcome112 [data-lang=en]').click();
await p.waitForSelector('#tablet.raised');
    const launch=()=>p.locator('.launcher [data-launch=calendar]').click();
    const f=p.frameLocator('.os-content iframe:not([inert])');
    await launch();
    await f.locator('.cal-side').waitFor();
    assert.equal(await f.locator('.cal-side .journal').count(),0);
    connect();console.log('PASS Calendar opened before live connection');
    await f.locator('.cal-side').getByText(plan.title).waitFor();
    await f.locator('.cal-side').getByText(event.title).waitFor();
    assert.equal(await f.getByText('Cancelled concert').count(),0);
    assert(!await p.evaluate(()=>JSON.stringify(localStorage).includes('Overnight rehearsal')));
    await p.locator('.home-indicator').click();signedIn=false;
    await p.evaluate(x=>localStorage.setItem('dku.agenda15.guest',JSON.stringify([{...x,title:'Guest workshop'}])),plan);
    await p.locator('.launcher [data-launch=calendar]').press('Enter');
    await f.locator('.cal-side').getByText('Guest workshop').waitFor();
    assert.equal(await f.getByText('Overnight rehearsal').count(),0);
    console.log('PASS fixture journal entries, cancelled filters, guest isolation and no signed-in data in localStorage');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
