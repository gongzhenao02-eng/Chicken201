// Same request/paint milestones in separate Chromium profiles. Includes one
// unmeasured warm-up for each server. No raster or game FPS inference.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const urls=process.argv.slice(2);
const median=arr=>arr.slice().sort((a,b)=>a-b)[Math.floor(arr.length/2)];
const n=Number(process.env.RUNS||7);
async function trial(browser,version,home){
 const ctx=await browser.newContext({viewport:{width:390,height:844},locale:'zh-CN',serviceWorkers:'block'});
 try{
  const p=await ctx.newPage(),dev=await ctx.newCDPSession(p),errors=[];
  p.setDefaultTimeout(27000);
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  // A fixed mid-week schedule avoids the day's last slot rolling over
  // between paired runs. Leave performance.now and animation frames live.
  await p.addInitScript(()=>{
   const RealDate=Date;
   const offset=RealDate.parse('2026-12-23T09:00:00+08:00')-RealDate.now();
   window.Date=class extends RealDate{
    constructor(...args){if(args.length)super(...args);else super(RealDate.now()+offset);}
    static now(){return RealDate.now()+offset;}
   };
  });
  await dev.send('Network.enable');
  await dev.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:1000000,uploadThroughput:250000});
  await dev.send('Emulation.setCPUThrottlingRate',{rate:2});
  await p.addInitScript(home=>{
   performance.setResourceTimingBufferSize(2000);
   const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
   if(!home)document.addEventListener('click',e=>{if(e.target.closest('[data-lang=zh]'))window.choice=performance.now();},true);
   (async()=>{
    while(home?(!document.querySelector('.td-slot')||!document.querySelector('.h-cover')?.naturalWidth):(!window.choice||!document.querySelector('[data-semantic=start]')?.getClientRects().length))await frame();
    await frame();
    window.elapsed=Math.round(performance.now()-(home?0:window.choice));
   })();
  },home);
  let lastModule=0;
  const pending=new Set();
  const relevant=r=>/^\/native\/.*\.mjs$/.test(new URL(r.url()).pathname);
  p.on('request',r=>{if(relevant(r)){pending.add(r);lastModule=Date.now();}});
  p.on('requestfinished',r=>{if(pending.delete(r))lastModule=Date.now();});
  p.on('requestfailed',r=>{if(pending.delete(r))errors.push(r.url());});
  await p.goto(urls[version]+(home?'/hub/index.html?lang=zh#home':'/native/'),{waitUntil:'domcontentloaded'});
  if(!home)await p.locator('.welcome112 [data-lang=zh]').click();
  await p.waitForFunction(()=>window.elapsed).catch(async err=>{
    console.error('milestone',await p.evaluate(()=>[location.href,window.choice,document.querySelector('.h-cover')?.naturalWidth,document.body.innerText.slice(0,320)]));throw err;
  });
  if(home)await p.waitForLoadState('networkidle');
  else{
   // World data continues streaming while the menu is open. Only wait for
   // the requested module graph, not an unrelated campus cache transfer.
   const start=Date.now();
   while(pending.size||Date.now()-Math.max(start,lastModule)<300){
    assert(Date.now()-start<24000,'Module stream did not settle');
    await p.waitForTimeout(50);
   }
  }
  const stat=await p.evaluate(home=>{
   const all=performance.getEntriesByType('resource').concat(performance.getEntriesByType('navigation'));
   const chosen=all.filter(r=>home?!r.name.includes('/api/'):new URL(r.name).pathname.match(/^\/native\/[^/]+\.mjs$/));
   return {ms:window.elapsed,count:chosen.length,encoded:chosen.reduce((sum,e)=>sum+e.encodedBodySize,0),raw:chosen.reduce((sum,e)=>sum+e.decodedBodySize,0)};
  },home);
  assert.deepEqual(errors,[]);
  assert(stat.count>0&&stat.encoded>0&&stat.raw>0,'Resource Timing unavailable');
  return stat;
 }finally{await ctx.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--mute-audio']});
 try{
  const result={browser:browser.version(),viewport:[390,844],schedule:'2026-12-23 09:00 Asia/Shanghai',latencyMs:80,downloadMbps:8,cpuSlowdown:2,runs:n};
  for(const home of [true,false]){
   const series=[[],[]];
   for(let i=-1;i<n;i++)for(const version of i%2?[1,0]:[0,1]){
    const v=await trial(browser,version,home);
    if(i>=0)series[version].push(v);
    console.error(home?'home':'entry',version+115,i,v);
   }
   const summary=series.map(values=>Object.fromEntries(Object.keys(values[0]).map(k=>[k,median(values.map(v=>v[k]))])));
   result[home?'home':'menu']={measure:home?'Navigation to frame after calendar slot and hero dimensions. Static bodies excluding API.':'Language click to frame after visible Start. Root /native/*.mjs bodies, after 300 ms without pending module requests.',median:summary,v115:series[0],v116:series[1]};
  }
  console.log(JSON.stringify(result,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
