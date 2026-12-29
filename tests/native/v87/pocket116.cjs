const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const file=pathToFileURL(path.resolve(process.argv[2])).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{
  for(const lang of ['zh','en']){
   const p=await browser.newPage({offline:true,locale:'en-US',viewport:{width:1280,height:880}});
   p.setDefaultTimeout(12000);
   const errors=[],requests=[];
   p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
   p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,150));console.log(errors.at(-1))}});
   p.on('request',r=>{if(!r.url().startsWith(file)&&!r.url().startsWith('blob:'))requests.push(r.url())});
   const shot=async name=>{if(process.env.DKU_SCREENSHOTS)await p.screenshot({path:path.join(process.env.DKU_SCREENSHOTS,'pocket-'+name+'-'+lang+'.jpg'),quality:90});};
   const navigate=async route=>{
    await p.evaluate(route=>{location.hash=route;},route);
    await p.waitForFunction(r=>Hub.route115===r&&document.querySelector('#page').innerText.trim().length>40,route.split('?')[0]);
    assert.equal(await p.locator('[data-retry]').count(),0,route);
    const links=await p.locator('#page a[href]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')).filter(h=>h&&!/^(#|https?:|tel:|mailto:|blob:)/i.test(h)));
    assert.deepEqual(links,[],route);
   };
   await p.goto(file+'?lang='+lang+'#home');await p.locator('.td-slot').waitFor();
   assert.equal(await p.evaluate(()=>Hub.en),lang==='en');
   await p.locator('.h-cover').evaluate(n=>n.decode());
   await p.evaluate(()=>Hub.addPlan114({title:'Study Hall 116',start:'2030-10-22T18:00',end:'2030-10-22T19:00',place:'AB'}));
   await p.reload();await p.waitForSelector('.td-slot');
   assert(await p.evaluate(()=>localStorage.getItem('dku.agenda15.guest').includes('Study Hall 116')));
   await p.locator('#campus').click();await p.waitForSelector('#at-b');
   await p.locator('#at-plate img').evaluate(n=>n.decode());
   await p.locator('[data-hall=F]').click();assert.equal(await p.inputValue('#at-b'),await p.evaluate(()=>DKUAtlas114.fronts.F));
   await p.locator('[href="#field-notes"]').click();
   const q=p.frameLocator('#pocket-finder iframe');
   await q.locator('#frame').evaluate(n=>n.decode());await shot('quiz');
   await p.setViewportSize({width:375,height:820});
   await shot('quiz-phone');
   for(let i=0;i<3&&!await q.locator('#actions a').count();i++){
    const btn=q.locator('#choices button').nth(i);if(await btn.isEnabled())await btn.click();
   }
   const dest=decodeURIComponent((await q.locator('#actions a').getAttribute('href')).split('to=')[1]);
   await q.locator('#actions a').click();
   await p.waitForFunction(key=>!document.querySelector('#pocket-finder').open&&
     document.querySelector('#at-b')?.value===(DKUAtlas114.aliases[key]||key),dest);
   for(const route of ['events','notices','clubs','clubs?id=volleyball','meetup','resources','rooms','forums','commons','trails','inbox','home'])await navigate(route);
   await p.locator('#find').click();await p.locator('#search input').fill('volleyball');
   await p.waitForSelector('#search a[href="#clubs?id=volleyball"]');
   await p.keyboard.press('Escape');
   await p.locator('[data-locale112=hub]').click();
   await p.waitForFunction(en=>window.Hub&&Hub.en===en,lang==='zh');
   await p.locator('.td-slot').waitFor();assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   console.log('PASS',lang,'full offline HTML, local plan after reload, F Lobby map, embedded quiz, map handoff, routes, search, language switch, no external requests.');
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
