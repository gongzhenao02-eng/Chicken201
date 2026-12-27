// Real app, real-time input and the normal bundled renderer. No interception,
// simulation clock replacement, pixel readback or account data. Hardware
// results require the target machine with an accelerated foreground browser.
const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const url=new URL(process.env.TABLET_URL||'http://127.0.0.1:8104/native/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
url.searchParams.set('diagnostics','1');
url.searchParams.set('lang','en');
const output=process.argv[2];
const seconds=Number(process.argv[3]||1800);
assert(output&&Number.isFinite(seconds)&&seconds>0&&!fs.existsSync(output));
const software=process.env.ALLOW_SOFTWARE==='1';
const args=['--mute-audio','--enable-precise-memory-info','--disable-dev-shm-usage'];
if(software)args.push('--enable-unsafe-swiftshader');
async function run(browser){
 const p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,locale:'en-US',serviceWorkers:'block'});
 p.setDefaultTimeout(300000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
   localStorage.setItem('wj.lang','en');
   localStorage.setItem('dku.pond21.prefs',JSON.stringify({mode:'neutral',weather:'clear',season:'spring',quality:'dynamic',resolution:'1080',mute:true}));
 });
 await p.goto(url.href,{waitUntil:'domcontentloaded'});
 await p.locator('.welcome112 [data-lang=en],#tablet.raised .put-away').first().waitFor();
 const lang=p.locator('.welcome112 [data-lang=en]');if(await lang.isVisible())await lang.click();
 await p.locator('#tablet.raised .put-away').click();
 await p.waitForFunction(()=>window.DKUPerformance?.report().frames>=2,null,{polling:500});
 const state=await p.evaluate(()=>{
   const gl=document.querySelector('#world').getContext('webgl2');
   const ext=gl.getExtension('WEBGL_debug_renderer_info');
   const name=ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
   return {software:name?/swiftshader|llvmpipe|software|softpipe/i.test(name):null,
    size:[gl.drawingBufferWidth,gl.drawingBufferHeight],aa:gl.getContextAttributes().antialias};
 });
 assert.deepEqual(state.size,[1920,1080]);
 assert(state.aa);
 if(state.software!==false&&!software)throw Error('A physical GPU was not detected. Check the hardware renderer.');
 console.log('Ready',state);
 await p.locator('#world').focus();
 const start=performance.now();
 let cycles=0;
 // Repeated four-direction input around spawn. Check the camera and scene
 // independently with cameras117.cjs, which moves between 18 sites.
 do{
  for(const key of ['KeyW','KeyD','KeyS','KeyA']){
   const left=seconds*1000-(performance.now()-start);if(left<=0)break;
   await p.keyboard.down(key);await p.waitForTimeout(Math.min(left,2100));await p.keyboard.up(key);
  }
  cycles++;
 }while(performance.now()-start<seconds*1000);
 const report=await p.evaluate(()=>window.DKUPerformance.report());
 const wallSeconds=(performance.now()-start)/1000;
 assert(report.frames>=3&&report.windows.length);
 const afterWarmup=report.windows.filter(w=>w.intervalMs.n>=2&&w.elapsedMs>=20000);
 const target=afterWarmup.filter(w=>w.fps>=59.5&&w.intervalMs.p95<=20).length;
 const summary={state,wallSeconds,cycles,frames:report.frames,over100ms:report.over100ms,
  measuredWindows:afterWarmup.length,targetWindows:target,
  scope:'Includes startup once in play. Target counts windows ending after 20s with >=59.5 submissions/s and p95 <=20ms. No certification on software WebGL.'};
 fs.writeFileSync(output,JSON.stringify({summary,report,errors},null,1),{flag:'wx'});
 console.log(summary);assert.deepEqual(errors,[]);
}
(async()=>{
 const browser=await chromium.launch({headless:process.env.HEADLESS==='1',executablePath:process.env.CHROME||undefined,args});
 try{await run(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
