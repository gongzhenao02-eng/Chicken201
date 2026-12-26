// Compare the same user-visible milestone. A late unobserved LCP is not
// interchangeable with this measurement, nor are these field data.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const entries=process.argv.slice(2);
const timing=[[],[]];
const median=values=>values.slice().sort((a,b)=>a-b)[Math.floor(values.length/2)];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{
  for(let i=-1;i<7;i++){
   for(const version of i%2?[1,0]:[0,1]){
    const ctx=await browser.newContext({viewport:{width:390,height:844},locale:'zh-CN',serviceWorkers:'block'});
    const p=await ctx.newPage(),dev=await ctx.newCDPSession(p),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await dev.send('Network.enable');
    await dev.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:1000000,uploadThroughput:250000});
    await dev.send('Emulation.setCPUThrottlingRate',{rate:2});
    await p.addInitScript(()=>{
     const idle=()=>new Promise(r=>requestAnimationFrame(r));
     const measure=async()=>{
      while(!document.querySelector('.td-slot')||!document.querySelector('.h-cover')?.naturalWidth)await idle();
      await idle();
      window.firstAgenda=Math.round(performance.now());
     };
     measure();
    });
    await p.goto(entries[version]+'/hub/index.html?lang=zh#home',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.firstAgenda);
    const instant=await p.evaluate(()=>window.firstAgenda);
    assert.deepEqual(errors,[]);
    if(i>=0)timing[version].push(instant);
    await ctx.close();
   }
  }
  console.log(JSON.stringify({browser:browser.version(),viewport:[390,844],latencyMs:80,downloadMbps:8,cpuSlowdown:2,
   start:'navigation',end:'animation frame after calendar slot and decoded hero dimensions present',
   runs:'fresh contexts on loopback with one warmup each and alternating order',v114:timing[0],v115:timing[1],medianMs:timing.map(median)},null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
