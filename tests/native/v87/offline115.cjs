// Run with desk114.py. Install the whole release in a disposable browser
// context, then boot the album offline from the registered native scope.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.argv[2];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--mute-audio']});
 try{
  const ctx=await browser.newContext(),page=await ctx.newPage();
  page.setDefaultTimeout(60000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/native/');
  await page.waitForSelector('.stream115 input');
  const result=await page.evaluate(async()=>{
   const r=await navigator.serviceWorker.register('sw.js');
   const state=r.installing||r.waiting||r.active;
   await new Promise((done,fail)=>{
    function check(){if(state.state==='activated')done();if(state.state==='redundant')fail(Error('Install rejected'))}
    state.addEventListener('statechange',check);check();
    setTimeout(()=>fail(Error('Activation timeout')),155000);
   });
   const names=await caches.keys(),name=names.find(x=>x.startsWith('dku-native:'));
   const cache=await caches.open(name),keys=await cache.keys();
   if(keys.some(k=>k.url.includes('/api/')))throw Error('Dynamic request cached');
   const {port1,port2}=new MessageChannel();
   const ok=await new Promise(resolve=>{port1.onmessage=e=>resolve(e.data);state.postMessage('check',[port2]);});
   const index=await cache.match(new URL('pack/campus.json',location).href);
   return {ok,count:keys.length,version:(await index.json()).schemaVersion};
  });
  assert(result.ok&&result.count>550&&result.version===2);
  console.log('PASS immutable worker revision, digests, API exclusion, cached gzip data',result);
  await ctx.setOffline(true);
  await page.goto(base+'/native/index.html?lang=en&album=1');
  await page.waitForFunction(()=>window.CampusLocale?.contentLocale?.()==='en'&&document.querySelector('dialog[open] article')?.innerText.length>20);
  assert.deepEqual(errors,[]);
  console.log('PASS offline navigation, module graph and local album.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
