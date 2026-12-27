// Rely only on the public surfaces API and a fake asynchronous renderer.
// Separately prove actual WebGL compilation with activation.cjs and coverage.cjs.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {readFileSync} from 'node:fs';

const site=process.argv[2];
const url=file=>pathToFileURL(path.resolve(site,file)).href;
registerHooks({resolve(id,c,next){return next(id==='three'?url('vendor/three.module.js'):id,c)}});
const T=await import('three');
const {surfaces}=await import(url('native/surface.mjs'));
const {finishes}=JSON.parse(readFileSync(path.join(site,'native/pack/campus.json')));
globalThis.fetch=async file=>{
  if(file.endsWith('panes46.bin'))return new Response(new Uint32Array([0x36343046]));
  assert.match(file,/pack\/(relief|site)57.png/);return new Response('mock');
};
globalThis.createImageBitmap=async()=>({width:2,height:2,close(){}});
Object.defineProperty(globalThis,'navigator',{value:{userAgent:'Windows'},configurable:true});
globalThis.location={search:''};
globalThis.matchMedia=()=>({matches:false});
const camera=new T.PerspectiveCamera();
const test=async (mode,low)=>{
  const world=new T.Scene(),records=new Map(),pending=[];
  let disposed=0,lost=false;
  const gl={isContextLost:()=>lost,getProgramParameter:p=>p.ok};
  const renderer={
    extensions:{has:()=>true},getContext:()=>gl,properties:records,
    compileAsync(mesh){
      const material=mesh.material;
      material.addEventListener('dispose',()=>disposed++);
      const program={ok:true};
      records.set(material,{currentProgram:{program,isReady:()=>true}});
      return new Promise((accept,reject)=>pending.push({material,program,accept,reject}));
    }
  };
  location.search=mode==='off'?'?noPalette=1':'';
  const data={finishes,facades46:{parts:0}};
  const f=await surfaces(world,{scene:new T.Scene()},data,renderer,{},()=>low);
  const update=()=>f.update(0,0,0,camera,1080,'neutral',false,false,.5);
  const fallback=low?1:2;
  const count=mode==='off'?fallback:low?4:6;
  const result=low?update():f.enrich(camera);
  const parallel=pending.length;
  assert.equal(parallel,count===6?4:count);
  if(!low)assert.equal(await f.enrich(camera),false);
  else{update();assert.equal(pending.length,count);}
  const first=f.relief(1).fragmentShader;
  assert(first.length<60000);
  if(mode==='earlyDispose'||mode==='earlyLoss'){
    if(mode==='earlyDispose')f.dispose();
    else lost=true;
    for(const job of pending)job.accept();
    if(!low)assert.equal(await result,false);
    await new Promise(setImmediate);
    assert.equal(pending.length,parallel,'started another program after loss');
    if(lost)f.dispose();
    assert.equal(disposed,parallel);return;
  }
  // Complete several waves in reverse order. Hold the first job to
  // verify that no half-compiled materials become active between waves.
  let done=1;
  while(done<count){
    const end=pending.length;
    assert(end>done&&end<=count);
    for(let i=end-1;i>=done;i--)pending[i].accept();
    done=end;
    await new Promise(setImmediate);
    assert.equal(f.relief(1).fragmentShader,first);
  }
  assert(!f.enhanced);
  assert.equal(f.relief(1).fragmentShader,first);
  if(mode==='dispose')f.dispose();
  if(mode==='loss')lost=true;
  if(mode==='link'||mode==='twice')pending[0].program.ok=false;
  if(mode==='reject')pending[0].reject(Error('test rejection'));
  else pending[0].accept();
  await new Promise(setImmediate);
  if(['link','reject','twice'].includes(mode)){
    assert.equal(disposed,count);
    assert(!f.enhanced);
    assert.equal(pending.length,count+fallback);
    if(mode==='twice')pending[count].program.ok=false;
    for(const p of pending.slice(count))p.accept();
  }else assert.equal(pending.length,count);
  const success=!['loss','dispose','twice'].includes(mode);
  if(low){
    await new Promise(setImmediate);
    assert(!f.enhanced);
  }else{
    assert.equal(await result,success);assert.equal(f.enhanced,success);
  }
  if(mode!=='dispose'){
    const shader=f.relief(1).fragmentShader;
    if(success){
      if(low){
        assert(shader.includes('pathFinish(result,coord26,profile36.x)'));
        assert(pending.some(p=>p.material.fragmentShader===shader));
        update();assert.equal(pending.length,count+(mode==='link'||mode==='reject'?1:0));
      }else assert(shader.length>99000);
      if(mode!=='complete')assert.equal(shader,pending.at(-fallback).material.fragmentShader);
    }else assert.equal(shader,first);
    f.dispose();
  }
  assert.equal(disposed,pending.length);
};
for(const low of [true,false])for(const mode of ['complete','off','link','reject','loss','dispose','twice','earlyLoss','earlyDispose']){
  const warn=console.warn,warnings=[];
  console.warn=m=>warnings.push(m);
  try{await test(mode,low);}finally{console.warn=warn}
  assert.equal(warnings.length,mode==='twice'?2:['link','reject'].includes(mode)?1:0);
}
console.log('PASS atomic exterior and paving publication, fallback, rejection, context loss and disposal');

// No clocks are modified in a browser. Advance the mocked renderer
// deterministically through cold, cached, overlapping and cancelled handoffs.
const {adapterHints}=await import(url('native/pacing113.mjs'));
const intel={fraction:.065,limit:3600,twoUpTo:6,firstSoloUpTo:0},
  nvidia={fraction:.03,limit:1600,twoUpTo:8,firstSoloUpTo:6};
for(const [label,win,hold] of [
  ['ANGLE (Intel, Intel Graphics Direct3D11)',true,intel],
  ['ANGLE (Intel, Intel Graphics Direct3D11)',false,null],
  ['ANGLE (NVIDIA, Direct3D11)',true,nvidia],
  ['ANGLE (NVIDIA, Direct3D11)',false,null],
  ['ANGLE (NVIDIA, Vulkan)',true,null],
  ['ANGLE (AMD, Direct3D11)',true,null],
  ['ANGLE (Intel, OpenGL)',true,null],
  ['Generic',true,null]
]){
  const hints=adapterHints({getExtension:()=>null,getParameter:()=>label},win);
  assert.deepEqual(hints.settleExterior,hold,label);
  assert.equal(hints.warmExterior,hold===nvidia,label);
  assert.equal(hints.paceTablet,hold===intel,label);
  assert.equal(hints.regularCrowns,hold===intel,label);
}
async function pendingSwap(mode,compileMs,overlapMs,expected,policy=intel){
  const pending=[],records=new Map(),timers=new Map();
  let lost=false;
  const gl={getProgramParameter:()=>true,isContextLost:()=>lost};
  const world=new T.Scene(),renderer={extensions:{has:()=>true},
    getContext:()=>gl,properties:records,
    compileAsync(mesh){
      records.set(mesh.material,{currentProgram:{program:{},isReady:()=>true}});
      return new Promise(accept=>pending.push(accept));
    }
  };
  const f=await surfaces(world,{scene:new T.Scene()},{finishes,facades46:{parts:0}},renderer,{},()=>false,null,policy);
  const initial=f.relief(1).fragmentShader;
  const clock=Object.getOwnPropertyDescriptor(globalThis,'performance');
  const start=globalThis.setTimeout,stop=globalThis.clearTimeout;
  let now=123;
  try{
    Object.defineProperty(globalThis,'performance',{configurable:true,value:{now:()=>now}});
    globalThis.setTimeout=(fn,ms)=>{timers.set(fn,ms);return fn};
    globalThis.clearTimeout=fn=>timers.delete(fn);
    const result=f.enrich(camera);
    assert.equal(pending.length,4);
    now+=compileMs;
    pending[0]();await new Promise(setImmediate);
    assert.equal(pending.length,5,'remaining workers must not be held');
    now+=overlapMs;
    for(let i=1;i<6;i++){pending[i]();await new Promise(setImmediate)}
    if(expected){
      assert.equal(timers.size,1);
      const [[finish,delay]]=timers;
      assert(Math.abs(delay-expected)<1e-5,delay+' vs '+expected);
      assert(!f.enhanced);
      assert(!await f.enrich(camera));
      assert.equal(initial,f.relief(1).fragmentShader);
      if(mode==='dispose')f.dispose();
      else{
        if(mode==='loss')lost=true;
        now+=delay;finish();
      }
    }
    assert.equal(timers.size,0);
    assert.equal(await result,mode==='complete');
    assert.equal(f.enhanced,mode==='complete');
    if(mode!=='dispose')f.dispose();
  }finally{
    Object.defineProperty(globalThis,'performance',clock);
    globalThis.setTimeout=start;globalThis.clearTimeout=stop;
  }
}
for(const mode of ['complete','dispose','loss'])await pendingSwap(mode,52000,350,3030);
await pendingSwap('complete',120,0,0);
await pendingSwap('complete',1000,0,0);
await pendingSwap('complete',1001,0,65.065);
await pendingSwap('complete',60000,200,3400);
await pendingSwap('complete',120000,3600,0);
await pendingSwap('complete',18000,2300,0);
await pendingSwap('complete',25000,200,1425);
await pendingSwap('complete',34000,150,870,nvidia);
await pendingSwap('complete',120000,100,1500,nvidia);
await pendingSwap('complete',120000,0,0,null);
await pendingSwap('complete',900,0,0,nvidia);
await pendingSwap('complete',32000,1600,0,nvidia);
console.log('PASS mixed-facade activation, cache hits, overlapping compilation and timer cleanup');

// The staged desktop policy must not publish a partial palette or bypass
// the general two-program retry when the first compilation rejects.
async function boundedExterior(cores,initial,width,mode='complete',policy=nvidia,paving=false){
  navigator.hardwareConcurrency=cores;
  location.search='';
  const world=new T.Scene(),records=new Map(),pending=[];
  let disposed=0,lost=false;
  const gl={isContextLost:()=>lost,getProgramParameter:p=>p.ok};
  const renderer={extensions:{has:()=>true},getContext:()=>gl,properties:records,
    compileAsync(mesh){
      const mat=mesh.material;
      mat.addEventListener('dispose',()=>disposed++);
      const program={ok:true};
      records.set(mat,{currentProgram:{program,isReady:()=>true}});
      return new Promise((accept,reject)=>pending.push({program,accept,reject,mat}));
    }
  };
  const f=await surfaces(world,{scene:new T.Scene()},{finishes,facades46:{parts:0}},renderer,{},()=>paving,null,policy);
  const warn=console.warn,warnings=[];
  const tick=()=>new Promise(setImmediate);
  try{
    console.warn=m=>warnings.push(m);
    const entry=f.relief(1).fragmentShader;
    const count=paving?4:6;
    const done=paving?f.update(0,0,0,camera,1080,'neutral',false,false,.5):f.enrich(camera);
    assert.equal(pending.length,initial);
    if(mode==='reject'||mode==='link'){
      assert.equal(initial,1);
      if(mode==='reject')pending[0].reject(Error('compiler unavailable'));
      else{pending[0].program.ok=false;pending[0].accept()}
      await tick();
      assert.equal(warnings.length,1);
      assert.equal(pending.length,3,'both general programs must start');
      assert.equal(disposed,1);
      assert.equal(f.relief(1).fragmentShader,entry);
      pending[2].accept();await tick();assert(!f.enhanced);
      pending[1].accept();assert.equal(await done,true);
      assert.equal(f.relief(1).fragmentShader,pending[1].mat.fragmentShader);
    }else if(mode==='dispose'||mode==='loss'||mode==='loss2'){
      if(mode==='loss2'){pending[0].accept();await tick();}
      const seen=pending.length;
      if(mode==='dispose')f.dispose();
      else lost=true;
      for(const p of pending)p.accept();
      assert.equal(await done,false);
      assert.equal(pending.length,seen);
      assert.equal(f.enhanced,false);
      assert.equal(warnings.length,0);
    }else{
      for(let i=0;i<count;i++){
        assert.equal(pending.length,i===0?initial:Math.min(i+width,count));
        assert.equal(f.relief(1).fragmentShader,entry);
        assert(!f.enhanced);
        pending[i].accept();await tick();
      }
      if(!paving)assert.equal(await done,true);
      assert.equal(pending.length,count);
      assert.notEqual(f.relief(1).fragmentShader,entry);
      assert.equal(new Set(pending.map(p=>p.mat.fragmentShader)).size,count);
      assert.equal(warnings.length,0);
    }
  }finally{
    console.warn=warn;
    if(mode!=='dispose')f.dispose();
    delete navigator.hardwareConcurrency;
  }
  assert.equal(disposed,pending.length);
}
for(const [n,first,width] of [[1,1,1],[2,1,1],[3,1,2],[4,1,2],[5,1,2],[6,1,2],[7,2,2],[8,2,2],
                              [9,4,4],[24,4,4],[0,4,4],[-1,4,4],[3.5,4,4],[undefined,4,4]]){
  await boundedExterior(n,first,width);
  const both=Number.isInteger(n)&&n>0&&n<=6?(n<=2?1:2):4;
  await boundedExterior(n,both,both,'complete',intel);
  if(n===2||n===4||n===6||n===8){
    for(const k of ['dispose','loss','loss2'])await boundedExterior(n,first,width,k);
    for(const k of ['dispose','loss','loss2'])await boundedExterior(n,both,both,k,intel);
    await boundedExterior(n,4,4,'complete',intel,true);
    await boundedExterior(n,4,4,'complete',null);
    await boundedExterior(n,4,4,'complete',nvidia,true);
  }
}
for(const mode of ['reject','link']){
  await boundedExterior(4,1,2,mode);
  await boundedExterior(2,1,1,mode,intel);
}
console.log('PASS bounded desktop links, atomic publication, retry, loss, cleanup and independent paving');

// A successful fast arrival may seed links, never bypass the runtime checks.
// Keep time local to this fake renderer. The full GPU cases use the real clock.
async function warmLinks(mode){
  const {primeArrival}=await import(url('native/surface.mjs'));
  const properties=new Map(),seen=[],world=new T.Scene(),sky=new T.Scene();
  let disposed=0,now=0;
  const gl={isContextLost:()=>false,getProgramParameter:p=>p.ok};
  const renderer={extensions:{has:()=>true},properties,getContext:()=>gl,
    async compileAsync(mesh){
      if(mesh===sky)return;
      const mat=mesh.material;
      seen.push(mat);
      mat.addEventListener('dispose',()=>disposed++);
      const program={ok:mode!=='badEntry'||seen.length!==1};
      properties.set(mat,{currentProgram:{program,isReady:()=>true}});
      if(mode==='slow')now=200;
    }
  };
  const clock=Object.getOwnPropertyDescriptor(globalThis,'performance');
  Object.defineProperty(globalThis,'performance',{value:{now:()=>now},configurable:true});
  try{
    const prime=primeArrival(renderer,camera,world,sky,finishes,mode!=='disabled');
    const entryCount=seen.length;
    const staged=await prime.exterior;
    await prime.release();
    assert.equal(disposed,entryCount);
    if(['badEntry','slow','disabled'].includes(mode)){
      assert.equal(staged,null);assert.equal(seen.length,entryCount);return;
    }
    assert.equal(staged.pins.length,6);
    assert.equal(seen.length,entryCount+6);
    const shaders=new Set(staged.pins.map(m=>m.material.fragmentShader));
    assert.equal(shaders.size,6);
    const f=await surfaces(world,{scene:new T.Scene()},{finishes,facades46:{parts:0}},
      renderer,{},()=>false,prime.palette,nvidia,prime.exterior);
    const first=f.relief(1).fragmentShader;
    assert(!f.enhanced&&!shaders.has(first));
    if(mode==='ready'){
      assert(await f.enrich(camera));
      assert.equal(staged.pins.length,0);
      assert.equal(disposed,entryCount+6);
      assert(shaders.has(f.relief(1).fragmentShader));
      assert.equal(seen.length,entryCount+12);
      assert(seen.slice(-6).every(mat=>shaders.has(mat.fragmentShader)));
      assert(!await f.enrich(camera));
    }
    f.dispose();
    assert.equal(staged.pins.length,0);
    assert.equal(disposed,seen.length);
  }finally{Object.defineProperty(globalThis,'performance',clock);}
}
for(const mode of ['ready','disabled','slow','badEntry','cancel'])await warmLinks(mode);
console.log('PASS warm reload eligibility, shader reuse, activation and early disposal');
