// CHROME=/path/to/chromium node tests/native/v87/today114.cjs [hub-directory]
// The loopback variant is only for the isolated desk114.py fixture.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{randomUUID}=require('node:crypto');
const base=process.argv[2]||path.join(__dirname,'../../../dku-online/hub');
const server=/^http:\/\/127\.0\.0\.1:\d+$/.test(base);
const file=server?base+'/hub/index.html':pathToFileURL(path.resolve(base,'index.html')).href;
const day=new Date(Date.now()+32*3600000).toISOString().slice(0,10);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{
  for(const lang of server?['en']:['zh','en']){
   const p=await browser.newPage({offline:!server,viewport:{width:1320,height:930},timezoneId:'America/New_York'});
   p.setDefaultTimeout(5500);
   const errors=[],requests=[];
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
   p.on('requestfailed',e=>errors.push(e.url().split('/').slice(-2).join('/')));
   p.on('request',r=>requests.push(r.url()));
   const shot=async name=>{if(process.env.DKU_SCREENSHOTS)await p.screenshot({path:path.join(process.env.DKU_SCREENSHOTS,name+'-'+lang+'.jpg'),quality:87});};
   const layout=async(width,height=870)=>{
    await p.setViewportSize({width,height});
    const over=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,...[...document.querySelectorAll('.h-nav a')].filter(a=>a.getBoundingClientRect().right>innerWidth+1).map(a=>a.textContent)]);
    assert(over[0]<=1&&over.length===1,'overflow '+width+' '+over+' '+p.url().split('#')[1]);
   };
   if(server){
    const user={username:'today-'+randomUUID().slice(0,8),password:randomUUID()};
    const headers=async()=>({'X-CSRF-TOKEN':(await (await p.request.get(base+'/api/me')).json()).csrf});
    assert.equal((await p.request.post(base+'/api/register',{data:{...user,nickname:'Student'},headers:await headers()})).status(),200);
    assert.equal((await p.request.post(base+'/login',{form:user,headers:await headers()})).status(),204);
   }
   try{
    await p.goto(file+'?lang='+lang+'#home');await p.waitForSelector('#td-links a');
    assert.equal(await p.evaluate(()=>Hub.en),lang==='en');
    const lite=await p.evaluate(()=>Hub.light114);
    if(server)assert(await p.evaluate(()=>Hub.me?.id));
    const nav=hash=>p.evaluate(h=>location.hash=h,hash);
    const title=lang==='zh'?'影像小组 · 第二次剪辑':'Film group · Rough cut';
    await p.evaluate(async({title,day})=>{
     const who=Hub.me?.id||'guest';
     localStorage.setItem('dku.hub.notices.v1.'+who+'.post.demo',JSON.stringify({id:'demo',local:true,seen:false,demo:true,changed_at:new Date().toISOString(),
      fields:{title:'Volleyball · Open practice',body:'First session in the Sports Complex.',alternate_title:'排球社 · 公开训练',alternate_body:'第一场训练在综合体育馆举行。',original_language:'en'}}));
     await Hub.addPlan114({title,place:'LIB 1124',start:day+'T10:00',end:day+'T11:00'});
    },{title,day});
    await p.getByText(title,{exact:true}).first().waitFor();
    await p.locator('#td-news a[href="#inbox?edit=1"]').click();
    const modal=p.locator('.td-modal[open]');
    await modal.waitFor();await modal.locator('[value=sport]').check();
    await modal.locator('textarea').fill('volleyball，Data');
    await modal.locator('button[type=submit]').click();await modal.waitFor({state:'hidden'});
    await p.reload();await p.waitForSelector('#td-sub span');
    if(await modal.count())await modal.locator('button[type=button]').click();
    assert((await p.locator('#td-sub').innerText()).includes('volleyball'));
    if(server)assert.deepEqual((await (await p.request.get(base+'/api/student/brief')).json()).focus.preferences.words,['volleyball','Data']);
    await p.locator('[data-filter114=follow]').click();
    await p.locator('.td-search input').fill('volleyBall');
    assert.equal(await p.locator('#td-feed .td-news').count(),1);
    await p.locator('.td-search input').fill('');await shot('inbox');
    await layout(320);await shot('inbox-phone');
    await p.locator('.td-news button[data-clear]').first().click();
    assert.equal(await p.locator('#td-feed .td-news').count(),0);
    await p.locator('[data-filter114=muted]').click();await p.locator('.td-news button[data-clear]').first().click();
    await nav('home');await p.getByText(title,{exact:true}).first().waitFor();
    await p.waitForSelector('#td-news .td-news a');
    for(const w of [320,375,440,510,700,768,990,1030,1075,1120,1180,1210,1280,1340]){
     await layout(w,960);if([375,1340].includes(w))await shot('today-'+w);
    }
    await p.locator('#find').click();await p.locator('.h-query input').fill('LIB 1124');
    await p.locator('.h-results a').filter({hasText:title}).first().waitFor();
    await p.keyboard.press('Escape');await p.locator('#td-news .td-news a').first().click();
    await p.waitForSelector('.nt-article h2');assert.match(await p.locator('.nt-article h2').first().textContent(),/排球|Volleyball/);
    await p.waitForFunction(()=>Hub.noticeFeed114().some(n=>n.id==='demo'&&n.seen));
    await nav('rooms?id=lib-1124&day='+day+'&start=10:00&minutes=60');
    await p.waitForSelector('.rm-assist114 button');assert((await p.locator('.rm-assist114').innerText()).includes(title));
    await shot('conflict');await p.locator('.rm-assist114 button').click();assert(await p.locator('.rm-assist114').isHidden());
    await nav('home');await p.locator(lite?'#campus':'.td-feature a[href="#atlas"]').click();
    await p.waitForSelector('#at-line polyline');await p.waitForFunction(()=>document.querySelector('#at-plate img').naturalWidth);
    assert.equal(await p.inputValue('#at-b'),'place:library');
    await p.selectOption('#at-b','place:sports-complex');
    const stat=await p.locator('.at-stat strong').textContent();assert.match(stat,/\d+ m/);
    await p.locator('#at-swap').click();assert.equal(await p.inputValue('#at-a'),'place:sports-complex');
    assert.equal(await p.locator('.at-stat strong').textContent(),stat);
    await p.locator('[data-zoom="1"]').click();assert.equal(await p.innerText('[data-zoom="0"]'),'150%');
    await p.locator('[data-zoom="0"]').click();await p.reload();await p.waitForSelector('#at-line polyline');
    assert.equal(await p.inputValue('#at-a'),'place:sports-complex');await shot('atlas');
    await layout(320);await shot('atlas-phone');
    if(lite)assert.equal(await p.locator('.at-links a[href*="native/index"]').count(),0);
    assert(!requests.some(u=>/campus\.js|\/iris86|\.bin(?:\?|$)|\.(?:mjs|glb)$/.test(u)));
    assert.deepEqual(errors,[]);
    console.log('PASS',lang,server?'Spring H2':lite?'lite':'file','interest save & reload, inbox, dismissal/restore, bilingual search and deep read, schedule conflict and alternative, 14 widths, map and no 3D load.');
   }catch(e){await shot('failure');console.error('route',p.url().split('#')[1],errors.slice(0,3),(await p.innerText('#page')).slice(0,380));throw e;}
   finally{await p.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
