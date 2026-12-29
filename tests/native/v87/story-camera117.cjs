// Run with an unpacked Portable directory. Each case uses a fresh, offline
// browser context. Count draws on the campus WebGL canvas, not just DOM text.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const data=require('../../../dku-online/native/pack/campus.json');
const k=data.meterScale;
const root=path.resolve(process.argv[2]);
const entry='door:undergraduate-student-residence-courtyard-iii-west-1fsd4b3';
async function check(browser,test){
 const j={version:2,owner:'guest',scene:'gallery-15f',x:-9*k,y:-68.15*k,last:entry,avatar:'01-qinghe',
   lang:'en',sky:0,zoom:1,view:4,quiet:false,music:false,marker:'',progress:[],saved:[],seen:[],plans:[],stamps:[]};
 if(test==='star')Object.assign(j,{x:3.65*k,y:-80*k});
 if(test==='A')Object.assign(j,{scene:'residence-15a-102',x:0,y:-3.45*k,last:'door:undergraduate-student-residence-courtyard-i-east-1biof3v'});
 if(test==='frame')Object.assign(j,{x:-55.6*k,y:-67.5*k,progress:['stella108/15/1/4']});
 const p=await browser.newPage({offline:true,locale:'en-US',reducedMotion:'no-preference',viewport:{width:1050,height:700}});
 const errors=[];
 p.setDefaultTimeout(90000);
 p.on('pageerror',e=>errors.push(e.message));
 try{
  await p.addInitScript(j=>{
   localStorage.setItem('wj.lang','en');
   localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:true,quality:'dynamic',mode:'neutral',resolution:'auto'}));
   localStorage.setItem('dku.native.v2.guest',JSON.stringify(j));
   window.calls117=0;
   const proto=WebGL2RenderingContext.prototype;
   for(const name of ['drawElements','drawElementsInstanced','drawArrays','drawArraysInstanced']){
    const orig=proto[name];
    proto[name]=function(...args){
     if(this.canvas.id==='world')window.calls117++;
     return orig.apply(this,args);
    };
   }
  },j);
  await p.goto(pathToFileURL(path.join(root,'index.html')).href);
  await p.locator('button[data-lang=en]').first().click();
  await p.locator('.put-away').first().click();
  if(test==='A'){
   await p.locator('#r101-hud:not([hidden])').waitFor();
   await p.locator('#world').focus();await p.keyboard.press('KeyM');
   await p.locator('[data-secret=visit]').first().click();
   await p.locator('#r101-hud [data-dorm=point]').waitFor();
  }else await p.locator('#beyond94 .target').waitFor();
  const read=()=>p.evaluate(()=>window.calls117);
  const newer=n=>p.waitForFunction(c=>window.calls117>c,n,{timeout:15000});
  await p.locator('#world').focus();
  await newer(await read());
  const before=await read();
  await p.keyboard.press('KeyQ');
  const scene={stella:'stella-read',frame:'stella-frame',star:'story'}[test];
  const prompt=test==='A'?'dialog[open] #secrets109[data-kind=intro]':'#beyond94 section[data-scene="'+scene+'"]';
  await p.locator(prompt).waitFor();
  await newer(before);
  const aa=await p.evaluate(()=>document.querySelector('#world').getContext('webgl2').getContextAttributes().antialias);
  assert(aa);
  if(test==='star'){
   for(let i=0;i<4;i++)await p.keyboard.press('KeyQ');
   await p.locator('[data-painter=reply2]').waitFor();
   await p.keyboard.press('Digit2');
   await p.locator('[data-painter=finish]').waitFor();
   await newer(await read());
   await p.waitForTimeout(2500);
   await newer(await read());
   const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')).progress);
   assert(saved.some(id=>id.startsWith('gallery94/1/')));
  }
  await p.keyboard.press('Escape');
  await p.locator(prompt).waitFor({state:'hidden'});
  await newer(await read());
  assert.deepEqual(errors,[]);
  console.log('PASS offline camera, antialiasing and resume',test);
 }finally{await p.close();}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
   args:['--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
 try{for(const test of ['frame','stella','A','star'])await check(browser,test);}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
