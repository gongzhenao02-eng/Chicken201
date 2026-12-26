// Node 24+ exercises actual render policy and TypeScript budgets with
// deterministic timestamps. These are simulated loads, not browser FPS.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pressure113,coveredFrames113,softwareRasterizer} from '../../../dku-online/src/native87/pacing113.mjs';
import {targetRatio,resolutions} from '../../../dku-online/src/native87/resolution.mjs';
const hooks=registerHooks({resolve(id,c,next){
 if(id==='./elements.mjs'&&c.parentURL.endsWith('/src/native87/climate.ts'))
  return next(new URL('../../../dku-online/native/elements.mjs',import.meta.url).href,c);
 return next(id,c);
}});
const {frameBudget,defaultQuality,renderRatio,crispRatio93,detailBudget93}=await import('../../../dku-online/src/native87/climate.ts');
hooks.deregister();

for(const gpu of ['ANGLE (Google, Vulkan 1.3 SwiftShader Device)','llvmpipe (LLVM)','LAVAPIPE','Microsoft Basic Render Driver','softpipe','Software rasterizer','Apple M4','Intel Iris','NVIDIA RTX','WebKit WebGL']){
 for(const debug of [true,false]){
  const gl={RENDERER:2,getExtension:name=>{
   assert.equal(name,'WEBGL_debug_renderer_info');return debug?{UNMASKED_RENDERER_WEBGL:1}:null;
  },getParameter:id=>{assert.equal(id,debug?1:2);return gpu;}};
  assert.equal(softwareRasterizer(gl),!/Apple|Intel|NVIDIA|WebKit/.test(gpu),gpu);
 }
}
assert.equal(softwareRasterizer({getExtension(){throw Error('denied');}}),false);
function stimulus(software=false){
 const signal=pressure113(software);
 let t=0;signal.sample(0,true);
 return {signal,run(dt,n=1,enabled=true){for(let i=0;i<n;i++)signal.sample(t+=dt,enabled);}};
}
{
 const {signal:p,run}=stimulus();
 assert(!p.ready&&!p.limited);
 run(20,109);assert(!p.ready);run(20);assert(p.ready);
 run(1600);assert(!p.limited);
 run(16,120);assert(!p.limited);
 run(16000);assert(!p.ready&&!p.limited);
 run(50,8);assert(!p.limited);run(50);assert(p.limited&&!p.ready);
 run(20,224);assert(p.limited);
 run(1000,12,false);run(20);assert(p.limited&&!p.ready);
 run(20,224);assert(p.limited);run(20);assert(!p.limited&&p.ready);
 run(4000,4);assert(!p.limited);run(4000);assert(p.limited);
 run(25,180);assert(!p.limited&&!p.ready);
 run(20,110);assert(p.ready);
 run(50,3);run(10,200,false);run(50,4);assert(!p.limited);
 const sw=stimulus(true);sw.run(10,2000);assert(sw.signal.limited&&!sw.signal.ready);
}
console.log('PASS renderer classification, isolated stalls, hidden gaps, restart after pause, overload, hysteresis and detail recovery.');
{
 for(const software of [true,false]){
  const budget=frameBudget(software),boost=detailBudget93();
  const start=budget(0,'dynamic');assert.equal(start,software?.70:1);
  assert.equal(budget(3500,'dynamic'),start);
  assert.equal(budget(3500,'dynamic',false),start);
  for(let i=0;i<100;i++)budget(70,'dynamic');
  assert.equal(budget(120,'dynamic'),.53);
  for(let i=0;i<60;i++)assert.equal(budget(15000,'dynamic'),.53);
  let scale,sharp;
  for(let i=0;i<2600;i++){
   scale=budget(16,'dynamic');sharp=boost(16,'dynamic',scale,true);
  }
  assert.equal(scale,1.18);assert(sharp);
  for(const [key,expected] of [['high',1.5],['low',.68]]){
   for(const dt of [1,16,100,5000,20000])for(const active of [false,true]){
    assert.equal(budget(dt,key,active),expected);
    assert.equal(boost(dt,key,expected,active),false);
    assert.equal(crispRatio93(1920,1080,2,expected,key,true),renderRatio(1920,1080,2,expected,key));
   }
  }
  for(let i=0;i<100;i++)budget(75,'mobile');
  assert.equal(budget(50,'mobile'),.55);
  for(let i=0;i<2000;i++)budget(15,'mobile');
  assert.equal(budget(16,'mobile'),.90);
 }
 for(const quality of ['dynamic','high','low','mobile']){
  assert.equal(defaultQuality(quality,true,380,'dynamic'),quality);
  assert.equal(defaultQuality(quality,false,1280,'dynamic'),quality);
 }
 for(const invalid of [undefined,'','invalid',false]){
  assert.equal(defaultQuality(invalid,true,400,'dynamic'),'mobile');
  assert.equal(defaultQuality(invalid,false,400,'dynamic'),'dynamic');
 }
 for(const h of resolutions.slice(1))for(const [w,d] of [[1440,900],[820,1180]]){
  assert.equal(Math.floor(Math.min(w,d)*targetRatio(w,d,Number(h),16384)),Number(h));
 }
}
console.log('PASS sustained dynamic downshift, software startup, automatic recovery, fixed high/low, mobile adaptation and manual resolutions.');
{
 const menu=coveredFrames113();
 for(let t=0;t<600;t++)assert.equal(menu.skip(t,null),false);
 assert.equal(menu.skip(601,'map'),false);
 assert.equal(menu.skip(602,'map'),true);
 assert.equal(menu.skip(603,'other'),false);
 assert.equal(menu.skip(702,'other'),true);
 assert.equal(menu.skip(703,'other'),false);
 const invalidate=menu.invalidate;invalidate();
 assert.equal(menu.skip(705,'other'),false);
 assert.equal(menu.skip(706,null),false);
 assert.equal(menu.skip(707,'other'),false);
 assert.equal(menu.skip(80,'other'),false);
 const sample=coveredFrames113();
 let refreshed=0;
 for(let t=0;t<10000;t+=10)if(!sample.skip(t,'map'))refreshed++;
 assert.equal(refreshed,100);
 console.log('PASS menu changed, input, close, reverse clock, uncovered simulation and',refreshed,'refreshes per 1000 covered callbacks at 100 Hz.');
}

{
  const {conversationFrames117}=await import('../../../dku-online/src/native87/pacing113.mjs');
  const draw=conversationFrames117();
  const tick=(now,reading=true,w=800,dpr=1)=>draw(now,.016,reading,w,600,dpr);
  assert.equal(tick(10,false),.016);
  assert.equal(tick(26),.016);
  assert.equal(tick(50),null);
  assert.equal(tick(135),.109);
  for(const at of [1800,2300,3150])assert.equal(tick(at),null);
  assert.equal(tick(3300,true,640),.12);
  assert.equal(tick(3500,true,640),null);
  assert.equal(tick(3540,true,640,2),.12);
  assert.equal(tick(3600,false),.016);
  assert.equal(tick(3616),.016);
  console.log('PASS driver stalls hold dialogue backdrop, resize/DPR invalidate once, close resumes immediately.');
}
