import assert from 'node:assert/strict';
import {campusCadence117} from '../../../dku-online/src/native87/cadence117.mjs';
import {telemetry117,trackStorage117} from '../../../dku-online/src/native87/telemetry117.mjs';

for(const hz of [30,59,60,61,75,90,100,120,144,165,240,[16,17,17],[16,17+1/3],[8,25+1/3]]){
 const c=campusCadence117();
 let elapsed=0,acted=0,ticks=0,hud=0;
 const npc={tick(dt,flags){
   if(!flags.disabled&&!flags.paused){ticks++;acted+=dt;}
   else assert.equal(dt,0);
 }};
 let i=0;
 while(elapsed<9.999999){
  const dt=Array.isArray(hz)?hz[i%hz.length]*.001:1/hz;
  c.guides(npc,dt,false,false);
  if(c.hud(elapsed*1000,'campus',true,'tower','en',0,0,null,1,null))hud++;
  elapsed+=dt;i++;
 }
 assert(Math.abs(ticks-(Array.isArray(hz)?600:Math.min(60,hz)*10))<=2,JSON.stringify({hz,ticks}));
 assert(hud<=101&&hud>=70);
 c.guides(npc,1,true,false);
 assert(Math.abs(elapsed-acted)<1e-8);
 c.guides(npc,1,false,true);
 c.guides(npc,1,false,true);
 assert(Math.abs(elapsed-acted)<1e-8);
 c.guides(npc,.004,false,false);c.guides(npc,.004,false,false);
 assert.equal(c.diagnostics().pendingMs,4);
 c.resetGuides();
 c.guides(npc,.006,false,false);
 assert(Math.abs(elapsed+.010-acted)<1e-8);
 assert(c.hud(1,'campus',true,'tower','en',0,0,null,1,null));
 assert(!c.hud(2,'campus',true,'tower','en',0,0,null,1,null));
 assert(c.hud(2,'campus',true,'tower','zh',0,0,null,1,null));
 assert(c.hud(2,'campus',true,'tower','zh',1,0,null,1,null));
 assert(c.hud(2,'15F',false,'tower','zh',1,0,null,1,null));
 c.invalidate();assert(c.hud(3,'15F',false,'tower','zh',1,0,null,1,null));
}
console.log('PASS 30–240 Hz, rounded callback clocks, ticks, pause, save change, scene and HUD invalidation');

let ms=1,timerCalls=0,deleted=0,created=0,available=false,disjoint=false,active=null;
globalThis.performance={now:()=>ms};
globalThis.document={hidden:false};
const gl={
 getExtension(){timerCalls++;return {TIME_ELAPSED_EXT:3,GPU_DISJOINT_EXT:4};},
 QUERY_RESULT_AVAILABLE:1,QUERY_RESULT:2,CURRENT_QUERY:3,
 createQuery(){created++;return {};},deleteQuery(){deleted++;},beginQuery(target,q){assert.equal(active,null);active=q;},
 endQuery(){assert(active);active=null;},getQuery(){return active;},
 getParameter(){return disjoint;},isContextLost:()=>false,
 getQueryParameter(q,key){if(key===1)return available;assert(available&&!disjoint);return 2400000;},
 drawingBufferWidth:1920,drawingBufferHeight:1080
};
const render={frame:0,calls:70,triangles:1200};
const renderer={info:{render,memory:{textures:9,geometries:14},programs:[1,2]},getContext:()=>gl};
const m=telemetry117(()=>({npc:10}));
m.connect(renderer,()=>({stream:{remaining:3,pages:[{error:'private text'}]}}),false);
assert.equal(timerCalls,0);
m.enable(true);
function frame(dt,ready=true){
 ms+=dt;const time=ms;
 m.begin();ms++;m.startDraw();ms+=4;if(ready)render.frame++;
 m.finishDraw(ready);assert.equal(m.sample(time,render,true),ready);
}
for(let i=0;i<120;i++)frame(11,false);
frame(11);assert.equal(m.report().frames,1);assert.equal(m.report().skippedSubmissions,120);
assert.equal(m.report().windows[0].gpuMs.n,0);
for(let i=0;i<25;i++)frame(11);
assert(created-deleted<=4);
disjoint=true;frame(11);disjoint=false;available=true;
for(let i=0;i<12;i++)frame(11);
let win=m.current();
assert.equal(win.cpuMs.p50,5);assert.equal(win.submissionMs.p99,4);assert.equal(win.gpuMs.p50,2.4);
assert.deepEqual(win.buffer,[1920,1080]);assert(!JSON.stringify(m.report()).includes('private text'));
m.pause();ms+=30000;frame(11);frame(11);frame(200);assert.equal(m.report().over100ms,1);
m.enable(false);assert.equal(created,deleted);
m.connect(renderer,null,true);m.enable(true);
assert(!m.report().gpuTimer);
for(let i=0;i<365;i++){frame(11);m.pause();}
assert.equal(m.report().windows.length,360);assert.equal(m.report().droppedWindows,5);
m.disconnect();assert.equal(created,deleted);
const hooks={TEXTURE0:10,TEXTURE_CUBE_MAP:11,RGBA8:12,ELEMENT_ARRAY_BUFFER:13};
const storage=trackStorage117(hooks,(owner,name,make)=>owner[name]=make(()=>{}));
const buffer={},texture={};
hooks.bindBuffer(22,buffer);
hooks.bufferData(22,new Float32Array(10),0,2,5);assert.equal(storage().bufferBytes,20);
hooks.bufferData(22,37);assert.equal(storage().bufferBytes,37);
hooks.bindTexture(11,texture);hooks.texStorage2D(11,2,12,4,4);
assert.equal(storage().knownTextureBytes,480);
hooks.deleteTexture(texture);hooks.deleteBuffer(buffer);
assert.equal(storage().peakTrackedBytes,517);
assert.equal(storage().knownTextureBytes+storage().bufferBytes,0);
console.log('PASS diagnostics off, missed draws, pending GPU cap, disjoint, pause, rolling limit, allocation and release');
