import assert from 'node:assert/strict';
import {renderQueue118,backdrop118,pixelBudget118,pressure113} from '../../../dku-online/src/native87/pacing113.mjs';

const signal=pressure113();
let time=0;
signal.sample(0,true);
function sample(frames,ms,enabled=true){
  for(let i=0;i<frames;i++)signal.sample(time+=ms,enabled);
}
sample(2,2000);sample(90,33);
assert(!signal.severe);
sample(6,100);
assert(signal.limited&&!signal.severe);
sample(1,90);
assert(signal.severe);
sample(20,500,false);
assert(signal.severe);
sample(180,20);
assert(signal.severe);
sample(1,20);
assert(!signal.severe);
for(const [w,h] of [[390,844],[1050,700],[1440,900],[2560,1440],[3840,2160]]){
  for(const sw of [true,false]){
    for(const ratio of [.36,.75,1,2]){
      const cap=pixelBudget118(w,h,ratio,sw,true);
      assert(cap<=ratio);
      assert(w*h*cap*cap<=(sw?280001:720001));
      assert.equal(pixelBudget118(w,h,ratio,false,false),ratio);
    }
  }
}
for(const mode of ['ok','throw','timeout','failed','missing','null']){
  const deleted=[];
  let id=0,status=1;
  const gl={SYNC_GPU_COMMANDS_COMPLETE:8,TIMEOUT_EXPIRED:1,WAIT_FAILED:2,
    fenceSync(...args){assert.deepEqual(args,[8,0]);return mode==='null'?null:++id;},
    clientWaitSync(sync,flags,ns){
      assert.equal(sync,id);assert.equal(flags,0);assert.equal(ns,0);
      if(mode==='throw')throw Error('context lost');
      return status;
    },
    deleteSync:f=>deleted.push(f)};
  if(mode==='missing')delete gl.fenceSync;
  const q=renderQueue118(gl);
  assert(q.available(0,true));q.mark(0,true);
  if(['ok','timeout','failed'].includes(mode)){
    assert.equal(q.available(15,true),false);
    assert.equal(q.available(500,true),false);
    assert.deepEqual(deleted,[]);
    status=mode==='failed'?2:mode==='timeout'?1:3;
    assert(q.available(mode==='timeout'?751:501,true));
  }
  assert(q.available(800,true));
  q.mark(900,true);
  assert(q.available(910,false));
  q.mark(920,true);q.clear();q.clear();
  assert.deepEqual(deleted,Array.from({length:id},(_,i)=>i+1));
  if(mode==='ok')assert.equal(id,3);else assert(id<=1);
}
const hold=backdrop118();
assert(!hold(1,true,true,false));
assert(hold(2,true,false,false));assert(hold(2500,true,false,true));
assert(hold(2520,false,false,false));assert(!hold(2522,false,false,true));
assert(hold(2535,true,false,false));assert(!hold(2540,true,true,false));
assert(hold(2750,true,false,false));assert(hold(2860,false,false,false));
assert(!hold(3100,false,false,false));
console.log('PASS overload recovery, pixel bounds, zero-timeout fences, cleanup, failed driver fallback, backdrop hold and movement release.');
import {sampleEdges118} from '../../../dku-online/src/native87/pacing113.mjs';
for(const renderer of ['SwiftShader','llvmpipe','Apple M4','Intel Iris']){
  let count=0;
  const canvas={getContext:()=>({
    getParameter:()=>renderer,
    getExtension:id=>id==='WEBGL_lose_context'?{loseContext(){count++;}}:null
  })};
  assert(!sampleEdges118(false,()=>canvas));assert.equal(count,0);
  assert.equal(sampleEdges118(true,()=>canvas),/Apple|Intel/.test(renderer));
  assert.equal(canvas.width*canvas.height,1);
  assert.equal(count,1);
}
console.log('PASS hardware antialias selection, no probe for single-sample presets, immediate temporary context cleanup.');
const adaptive=pressure113();
let clock=0;
adaptive.sample(0,true);
const drive=(count,ms,on=true)=>{
  for(let i=0;i<count;i++)adaptive.sample(clock+=ms,on);
};
drive(5,110);drive(200,16);
assert(!adaptive.emergency);
drive(30,65);
assert(adaptive.severe&&!adaptive.emergency);
drive(9,110);
assert(adaptive.emergency&&adaptive.severe);
drive(30,4000,false);
drive(450,20);
assert(adaptive.emergency);
drive(52,20);
assert(!adaptive.emergency&&!adaptive.severe);
console.log('PASS sustained emergency tier, pause protection and delayed recovery.');
