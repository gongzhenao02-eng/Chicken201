// Three active submissions through the actual bundled Web client. Collect
// evidence in-page so a software GPU stall does not delay the next key event
// by the time needed for a separate Playwright round trip. Not an FPS test.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=new URL(process.env.TABLET_URL||'http://127.0.0.1:8104/native/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
url.searchParams.set('diagnostics','1');url.searchParams.set('profile','1');url.searchParams.set('lang','en');
async function run(browser){
 const p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,locale:'en-US',serviceWorkers:'block'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(180000);
 let finish;
 const snapshot=new Promise(resolve=>{finish=resolve;});
 await p.exposeFunction('inputResult117',finish);
 await p.addInitScript(()=>{
   localStorage.setItem('wj.lang','en');
   localStorage.setItem('dku.pond21.prefs',JSON.stringify({mode:'neutral',season:'spring',weather:'clear',mute:true,resolution:'1080',quality:'dynamic'}));
   let down=0;
   function input(){
     const scene=window.DKUPerformance?.report();
     if(scene?.frames){
       const canvas=document.querySelector('#world');
       const key=type=>canvas.dispatchEvent(new KeyboardEvent(type,{bubbles:true,cancelable:true,code:'KeyW',key:'w'}));
       if(!down){canvas.focus();key('keydown');down=scene.frames;}
       else if(scene.frames>=down+2){
         key('keyup');
         const gl=canvas.getContext('webgl2'),t=window.DKUProfile94.snapshot();
         const frames=t.rows.filter(r=>r[t.fields.indexOf('keyToDrawMs')]>0).length;
         const ext=gl.getExtension('WEBGL_debug_renderer_info');
         const name=ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
         window.inputResult117({buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],antialias:gl.getContextAttributes().antialias,
           software:name?/swiftshader|llvmpipe|software|softpipe/i.test(name):null,draws:scene.frames,
           movesSubmitted:frames,submittedSteps:t.rows.reduce((n,r)=>n+r[t.fields.indexOf('steps')],0),
           gpuError:gl.getError(),trackedStorage:t.storage,spatial:scene.spatial});
         return;
       }
     }
     requestAnimationFrame(input);
   }
   requestAnimationFrame(input);
 });
 await p.goto(url.href,{waitUntil:'domcontentloaded'});
 await p.locator('.welcome112 [data-lang=en],#tablet.raised .put-away').first().waitFor();
 const lang=p.locator('.welcome112 [data-lang=en]');if(await lang.isVisible())await lang.click();
 await p.locator('#tablet.raised .put-away').click();
 const result=await Promise.race([snapshot,new Promise((_,reject)=>{
   setTimeout(()=>reject(Error('No active input submission')),900000).unref();
 })]);
 console.log(JSON.stringify(result));
 assert.deepEqual(result.buffer,[1920,1080]);assert(result.antialias);
 assert.equal(result.gpuError,0);assert(result.movesSubmitted>0&&result.submittedSteps>0);
 assert(result.trackedStorage?.bufferBytes>0&&result.spatial.draws>0);
 assert.deepEqual(errors,[]);
 console.log('PASS full-size input and submission smoke, not a frame rate measurement');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-dev-shm-usage','--mute-audio','--enable-unsafe-swiftshader']});
 try{await run(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
