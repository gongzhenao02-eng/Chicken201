// Execute with desk114.py against a real packaged server and a fresh profile.
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
const base=process.argv[2],root=base+'/hub/index.html?lang=';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{
  const ctx=await browser.newContext({viewport:{width:1180,height:850},locale:'en-US'});
  const p=await ctx.newPage(),errors=[],miss=[];
  p.setDefaultTimeout(20000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',r=>{if(!/\/api\//.test(r.url()))miss.push([r.url(),r.failure().errorText]);});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  const shot=async name=>{if(!process.env.DKU_SCREENSHOTS)return; await p.screenshot({path:path.join(process.env.DKU_SCREENSHOTS,name+'.jpg'),quality:90});await p.setViewportSize({width:375,height:820});await p.screenshot({path:path.join(process.env.DKU_SCREENSHOTS,name+'-phone.jpg'),quality:90});await p.setViewportSize({width:1180,height:850});};
  const modal=()=>p.locator('[data-offline116]').click();
  const status=()=>p.locator('.of-meter b').textContent();
  const ready=async pattern=>{
   try{await p.waitForFunction(pat=>new RegExp(pat).test(document.querySelector('.of-meter b')?.textContent),pattern);}
   catch(e){console.error('Offline message:',await status(),miss,errors);throw e}
  };
  await p.goto(root+'en#home');await p.locator('.td-slot').waitFor();
  assert.deepEqual(await p.evaluate(()=>caches.keys()),[]);
  await p.evaluate(async()=>{localStorage.setItem('dku.known-guest-plan','retained');await caches.open('unrelated');});
  await modal();await ready('Not saved');await p.locator('[data-install]').click();
  await ready('Ready ·');console.log('PASS',await status());await shot('offline-en');
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const list=await p.evaluate(async()=>{
   const names=(await caches.keys()).filter(k=>k.startsWith('dku-desk-public:'));
   if(names.length!==1)throw Error(names.join(','));
   return (await (await caches.open(names[0])).keys()).map(r=>new URL(r.url).pathname);
  });
  assert(list.length>=60&&list.every(u=>/^\/(hub|design|assets|native\/(pack\/atlas\.png|gallery\/))/.test(u)&&!u.includes('/api/')));
  await p.locator('[data-install]').click();await ready('Ready ·');
  // Simulate a disconnected network that continues to report a live adapter.
  await p.addInitScript(()=>Object.defineProperty(navigator,'onLine',{get:()=>true}));
  await ctx.setOffline(true);
  const client=await ctx.newCDPSession(p);
  await client.send('Network.enable');await client.send('Network.clearBrowserCache');
  await p.goto(root+'zh#home');await p.locator('.td-slot').waitFor();
  assert(await p.evaluate(()=>!Hub.en&&!Hub.me));
  assert.equal(await p.getAttribute('#campus','href'),'#atlas');
  await modal();await ready('已就绪');await shot('offline-zh');await p.keyboard.press('Escape');
  await p.locator('.td-slot').click();await p.locator('.rm-start').waitFor();
  await p.locator('a.rm-guide[href^="#atlas"]').click();await p.locator('#at-b').waitFor();
  assert.equal(await p.inputValue('#at-b'),'place:library');
  await p.locator('.at-page a.td-plus').click();
  await p.locator('#frame').evaluate(img=>img.decode());
  assert(new URL(p.url()).pathname==='/hub/finder113.html');
  for(let i=0;i<3&&!await p.locator('#actions a').count();i++){
   const choice=p.locator('#choices button').nth(i);
   if(await choice.isEnabled())await choice.click();
  }
  const to=decodeURIComponent((await p.locator('#actions a').getAttribute('href')).split('to=')[1]);
  await p.locator('#actions a').click();
  await p.waitForFunction(key=>document.querySelector('#at-b')?.value===(window.DKUAtlas114?.aliases[key]||key),to);
  console.log('PASS offline map → photo quiz → matching map destination within the desk scope.');
  for(const route of ['events','clubs','notices','forums','commons','meetup','resources','trails','inbox','home']){
   await p.evaluate(dest=>{location.hash=dest},route);
   await p.waitForFunction(r=>Hub.route115===r&&document.querySelector('#page').innerText.trim().length>45&&!document.querySelector('[data-retry]'),route);
   await p.waitForTimeout(100);
   if(route==='forums'){
     assert.equal(await p.locator('[data-board][href="#commons"]').count(),9);
     const projects=p.locator('[data-board=projects][href="#commons?topic=TEAM"]');
     await projects.click();
     await p.waitForSelector('[data-topic=TEAM][aria-pressed=true]');
     await p.locator('.ex-samples a').first().click();
     await p.waitForSelector('select[name=topic]');
     assert.equal(await p.inputValue('select[name=topic]'),'TEAM');
   }
   if(await p.locator('[data-retry]').count())throw Error(route+' failed to load');
  }
  assert.deepEqual(errors,[]);assert.deepEqual(miss,[]);
  console.log('PASS HTTP cache cleared, offline guest, 2 languages, rooms → Library map, events, clubs, notices, forums, commons, meetup, resources, trails, inbox, home. No API or private response cached.');
  await ctx.setOffline(false);await p.locator(".rejoin116 button").waitFor();await p.locator(".rejoin116 button").click();await p.waitForFunction(()=>!!Hub.me);await p.goto(root+'en#home');await modal();await ready('Ready ·');
  await p.locator('[data-remove]').click();await p.locator('[data-remove]').click();await ready('removed');
  assert.deepEqual(await p.evaluate(async()=>[await caches.keys(),localStorage.getItem('dku.known-guest-plan'),(await navigator.serviceWorker.getRegistrations()).length]),[['unrelated'],'retained',0]);
  console.log('PASS selective removal retained unrelated caches and local data.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
