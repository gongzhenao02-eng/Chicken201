// CHROME=/path/to/chromium [DKU_SCREENSHOTS=folder] node tests/native/v87/preference116.cjs [hub-directory or http://127.0.0.1:port]
// Isolated guest contexts only. No API writes, real room reservations or accounts.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const base=(process.argv[2]||path.join(__dirname,'../../../dku-online/hub')).replace(/\/$/,'');
const server=/^http:\/\/127\.0\.0\.1:\d+$/.test(base);
const site=server?base+'/hub/index.html':pathToFileURL(path.resolve(base,'index.html')).href;
const shots=process.env.DKU_SCREENSHOTS;
const day=i=>new Date(Date.now()+8*3600000+i*86400000).toISOString().slice(0,10);
const today=day(0),tomorrow=day(1);
const agenda='dku.agenda15.guest',room='dku.hub.roomPlans.v1',pref='dku.desk114.guest.home116';
async function compare(p){
  // Independent reference: test every quarter-hour against every interval.
  // Do not reuse the product's sort/skip algorithm.
  const result=await p.evaluate(()=>{
    const base=Date.parse('2028-12-31T00:00:00+08:00');
    const date=n=>new Date(base+n*60000).toISOString();
    const row=(a,b)=>({start:date(a),end:date(b)});
    const plans=[row(645,718),row(540,585),row(570,636),row(580,597),row(889,961),
      row(1200,1900),row(2300,2670),row(2700,4420),row(4321,4620),row(8320,9301),
      {...row(0,12000),cancelled:true},row(2000,1999),row(590,590),{start:'bad',end:date(10000)}];
    const periods={day:[540,1260],am:[540,720],pm:[720,1080],eve:[1080,1260]};
    let cases=0;
    for(const at of [0,525,529.1,720,1245,1439.9]){
      for(const [period,[open,close]] of Object.entries(periods)){
        for(const length of [30,60,90,120])for(const buffer of [0,10,15,30]){
          const expected=[];
          for(let d=0;d<7;d++){
            for(let m=1440*d+open;m+length<=1440*d+close;m+=15){
              if(m<at+15)continue;
              const available=plans.every(x=>{
                const start=(Date.parse(x.start)-base)/60000,end=(Date.parse(x.end)-base)/60000;
                return x.cancelled||!(end>start)||start>=m+length+buffer||end+buffer<=m;
              });
              if(available){expected.push(base+m*60000);break;}
            }
          }
          const actual=Hub.freeSlots116(plans,{length,buffer,period},base+at*60000);
          if(JSON.stringify(expected)!==JSON.stringify(actual))return {at,period,length,buffer,expected,actual};
          cases++;
        }
      }
    }
    return cases;
  });
  assert.equal(result,384,JSON.stringify(result));
  console.log('PASS 384 seven-day comparisons across a new year, including nested, overnight, cancelled, all-day and invalid intervals.');
}
async function exercise(browser,lang){
  const p=await browser.newPage({offline:!server,viewport:{width:1366,height:1000},timezoneId:'America/New_York'});
  await p.clock.setFixedTime(new Date(today+'T09:00:00+08:00'));
  p.setDefaultTimeout(12000);
  const failures=[];
  p.on('pageerror',e=>failures.push(e.message));
  p.on('request',r=>{
    if(r.method()!=='GET'||/^https?:/.test(r.url())&&(!server||new URL(r.url()).origin!==base))failures.push(r.url());
  });
  const go=()=>p.goto(site+'?lang='+lang+'#home');
  const home=()=>p.waitForSelector('.td-slot');
  const links=()=>p.locator('#td-links a').evaluateAll(els=>els.map(a=>a.getAttribute('href')));
  const dialog=p.locator('dialog.pref116[open]');
  const edit=async()=>{await p.click('[data-custom116]');await dialog.waitFor();};
  const select=(name,value)=>dialog.locator('[name='+name+']').selectOption(String(value));
  const pin=k=>dialog.locator('[data-pin='+k+']');
  const save=async()=>{await dialog.locator('[type=submit]').click();await dialog.waitFor({state:'hidden'});};
  const slot=async()=>Object.fromEntries(new URLSearchParams((await p.locator('.td-slot').getAttribute('href')).split('?')[1]));
  const width=async(w,h=840)=>{
    await p.setViewportSize({width:w,height:h});
    const problem=await p.evaluate(()=>{
      const modal=document.querySelector('dialog[open]');
      if(document.documentElement.scrollWidth>innerWidth+1)return 'page';
      if(modal&&modal.scrollWidth>modal.clientWidth+1)return 'dialog';
      const selectors=modal?'[data-pin],.pf-grid select,.pf-actions button':'.td-short,.tools116 button,.td-slot,.next116';
      return [...document.querySelectorAll(selectors)].filter(n=>{
        const b=n.getBoundingClientRect();return b.left< -1||b.right>innerWidth+1;
      }).map(n=>n.textContent).join('/');
    });
    assert.equal(problem,'',lang+' @ '+w+'px '+problem);
  };
  try{
    await go();await home();
    assert.equal(await p.evaluate(()=>Hub.en),lang==='en');
    if(lang==='zh')await compare(p);
    assert.equal((await slot()).start,'09:15');
    const orig=await links();
    await edit();await pin('inbox').click();await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
    assert.deepEqual(await links(),orig);
    // Just-finished class is hidden from the timeline but still consumes a buffer.
    await p.evaluate(async d=>Hub.addPlan114({title:'Finished',start:d+'T08:00',end:d+'T08:55'}),today);
    const data=await p.evaluate(()=>Hub.agendaSummary114());
    assert.equal(data.items.length,0);assert.equal(data.recentBusy.length,1);
    assert.deepEqual(Object.keys(data.recentBusy[0]).sort(),['end','start']);
    await edit();
    assert.equal(await dialog.locator('#pf-title').textContent(),lang==='zh'?'我的首页':'Customize Today');
    const ordered=['map','plans','room','club'];
    for(const key of ordered)await pin(key).click();
    assert(await pin('found').isDisabled());
    await pin('plans').click();assert(await pin('found').isEnabled());await pin('plans').click();
    assert.equal(await pin('plans').getAttribute('aria-pressed'),'true');
    assert.equal(await pin('plans').locator('span').innerText(),'4');
    await select('length',90);await select('period','am');await select('buffer',30);
    for(const w of [320,360,390,540,768,1366])await width(w,w===1366?1000:740);
    await dialog.evaluate(n=>n.scrollTop=0);
    if(shots)await p.screenshot({path:path.join(shots,'pref-'+lang+'.jpg'),quality:90});
    if(shots){await width(375,820);await dialog.evaluate(n=>n.scrollTop=0);await p.screenshot({path:path.join(shots,'pref-phone-'+lang+'.jpg'),quality:90});}
    await width(320,675);await save();await home();
    const pinned=['#atlas','#rooms','#clubs?view=follow','#events?view=mine'];
    assert.deepEqual(await links(),pinned);
    assert.deepEqual(await slot(),{id:'lib-1124',day:today,start:'09:30',minutes:'90'});
    assert.equal(await p.locator('.td-plan').count(),0);
    await p.reload();await home();assert.deepEqual(await links(),pinned);
    for(const w of [320,375,540,720,960,1120,1280])await width(w);
    await width(320,690);
    await p.click('.next116');
    assert.deepEqual(await slot(),{id:'lib-1124',day:tomorrow,start:'09:00',minutes:'90'});
    assert(await p.locator('.next116').evaluate(n=>n===document.activeElement));
    await p.click('.td-slot');await p.waitForSelector('.rm-start');
    assert.equal(await p.locator('.rm-days [aria-pressed=true]').getAttribute('data-day'),tomorrow);
    assert.equal(await p.inputValue('.rm-start'),'09:00');assert.equal(await p.inputValue('.rm-end'),'10:30');
    assert.equal(await p.evaluate(()=>Hub.roomPlans114().length),0);
    // Room plans are accounted for independently of the agenda bridge.
    await p.evaluate(({room,agenda,today})=>{
      localStorage.setItem(agenda,'[]');localStorage.setItem('dku.planner116.verified','[]');
      localStorage.setItem(room,JSON.stringify([{day:today,start:510,end:538,people:2,room:'lib-1124'}]));
    },{room,agenda,today});
    await go();await home();assert.equal((await slot()).start,'09:30');
    await p.evaluate(async({today,end})=>Hub.addPlan114({title:'Field week',allDay:true,start:today+'T00:00',end:end+'T00:00'}),{today,end:day(7)});
    await p.waitForSelector('.td-slot',{state:'detached'});
    await p.click('.next116');await dialog.waitFor();await dialog.locator('[data-reset]').click();
    for(const [k,v] of Object.entries({length:'60',period:'day',buffer:'0'}))assert.equal(await dialog.locator('[name='+k+']').inputValue(),v);
    assert.equal(await dialog.locator('[aria-pressed=true]').count(),0);await save();
    assert.equal((await links()).length,4);
    await p.evaluate(k=>localStorage.setItem(k,JSON.stringify({pins:['bad','room','room','found','trails'],period:'bad',length:-1,buffer:860})),pref);
    await p.reload();await p.waitForSelector('.next116');
    const checked=await links();assert.equal(new Set(checked).size,4);
    assert.deepEqual(checked.slice(0,3),['#rooms','#commons?topic=ITEMS','#trails']);
    assert.match(await p.locator('#td-links a[href="#trails"]').innerText(),/Eight walks|8 条主题路线/);
    await edit();assert.equal(await dialog.locator('[name=length]').inputValue(),'60');
    await dialog.locator('[data-close]').click();
    await p.evaluate(k=>localStorage.setItem(k,'{broken'),agenda);await p.reload();
    await p.waitForSelector('#td-plans a[href="#events"]');assert.equal(await p.locator('.td-slot').count(),0);
    assert.deepEqual(failures,[]);
    console.log('PASS',lang,server?'HTTP':'file','14 responsive checks, keyboard, pin order, save/reload, 30 min buffers, seven-day busy, room handoff, reset, invalid settings, recovery link. No external requests or API writes.');
  }catch(e){
    console.error(lang,p.url(),failures,(await p.locator('#td-plans').textContent({timeout:800}).catch(()=>''))?.slice(0,300));throw e;
  }finally{await p.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
  try{for(const lang of ['zh','en'])await exercise(browser,lang);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
