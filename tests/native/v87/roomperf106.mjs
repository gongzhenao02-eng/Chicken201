// Run with Node 24.2+ at repository root. The optional --compare <commit>
// uses the old room assembler, the same Three version and the same layouts.
// This isolates CPU work. Canvas paint, GPU upload and shader linking are not timed.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
const web=new URL('../../../dku-online/',import.meta.url);
const ref=process.argv[process.argv.indexOf('--compare')+1];
const compare=process.argv.includes('--compare');
if(compare)assert.match(ref,/^[0-9a-f]{7,40}$/);
const source=new URL('src/native87/rooms101.mjs',web),baseline=source.href+'?baseline';
const previous=compare&&execFileSync('git',['show',ref+':dku-online/src/native87/rooms101.mjs'],{encoding:'utf8'});
const hooks=registerHooks({
 resolve(id,c,next){
  if(id==='./public-assets.mjs')return next('data:text/javascript,export const art=x=>x,mapTexture=(l,p)=>globalThis.testMap(p);',c);
  return next(id==='three'?new URL('vendor/three.module.js',web).href:id,c);
 },
 load(url,c,next){return url===baseline?{format:'module',source:previous,shortCircuit:true}:next(url,c);}
});
const T=await import('three');
const {rooms101}=await import(source);
const {hall94}=await import(new URL('src/native87/hall94.mjs',web));
const old=compare&&(await import(baseline)).rooms101;
hooks.deregister();
let canvases=0;
const ctx=new Proxy({},{get(){return ()=>ctx;}});
globalThis.document={createElement(tag){
 assert.equal(tag,'canvas');canvases++;return {getContext:()=>ctx};
}};
const letters='ABCDEGH';
function make(factory,quality='high',lang='zh'){
 const s={prefs:{quality}},j={lang},world=new T.Scene();
 return {world,s,j,...factory(world,s,j)};
}
const group=r=>r.world.children[0];
function disposalTracker(room){
 const resources=new Map();
 room.traverse(o=>{
  for(const r of [o.isInstancedMesh&&o,o.material,o.geometry,o.material?.map])if(r&&!resources.has(r)){
   resources.set(r,0);r.addEventListener('dispose',()=>resources.set(r,resources.get(r)+1));
  }
 });
 return n=>{for(const value of resources.values())assert.equal(value,n);};
}
const countInstances=g=>g.children.reduce((n,m)=>n+(m.isInstancedMesh?m.count:0),0);
// V107 closes the projection floor seam, adds stair nosings, and joins the upper landing.
// V109 adds the seven students and the two illuminated arcade faces in the existing batches.
const counts=[3395,1289,1777,1735,1236,1138,1141];
const originalTimer=globalThis.setTimeout,originalClear=globalThis.clearTimeout;
const timers=new Set();
globalThis.setTimeout=(f,ms)=>{assert(ms>0&&ms<=30000);timers.add(f);return f;};
globalThis.clearTimeout=f=>timers.delete(f);
try{
 for(const [i,a] of [...letters].entries()){
  const r=make(rooms101);r.update(a,.02,true);
  const room=group(r),shader=room.children.find(o=>o.isInstancedMesh).material;
  const verify=disposalTracker(room),painted=canvases;
  assert.equal(countInstances(room),counts[i]);
  r.update('');
  assert.equal(r.world.children.length,0);assert.equal(r.pick({ray:{}}),null);
  assert.equal(timers.size,1);verify(0);
  r.update(a,0,false);
  assert.equal(group(r),room);assert.equal(canvases,painted);
  assert.equal(shader.uniforms.t.value,0);assert.equal(shader.uniforms.sealed.value,0);
  r.update(a,.01,true);
  assert.equal(shader.uniforms.sealed.value,1);assert.equal(timers.size,0);
  r.update('');
  for(const f of timers)f();
  verify(1);assert.equal(timers.size,0);r.dispose();verify(1);
 }
 const r=make(rooms101);r.update('A');const a=group(r),da=disposalTracker(a);
 r.update('B');const b=group(r),db=disposalTracker(b);
 r.update('A');assert.equal(group(r),a);
 r.update('C');da(0);db(1);assert.equal(r.world.children.length,1);
 const c=group(r),dc=disposalTracker(c);
 r.j.lang='en';r.update('C');da(1);dc(1);assert.notEqual(group(r),c);
 const en=group(r),de=disposalTracker(en);
 r.s.prefs.quality='mobile';r.update('C');de(1);
 const mobile=group(r),dm=disposalTracker(mobile);
 r.update('');dm(1);assert.equal(timers.size,0);
 r.update('C');assert.notEqual(group(r),mobile);r.dispose();
 r.s.prefs.quality='high';r.update('A');const endA=disposalTracker(group(r));
 r.update('B');const endB=disposalTracker(group(r));r.dispose();r.dispose();
 endA(1);endB(1);assert.equal(timers.size,0);
}finally{globalThis.setTimeout=originalTimer;globalThis.clearTimeout=originalClear;}
console.log('PASS bounded reuse in 7 rooms, stamp and clock reset, language and quality invalidation, mobile release, eviction, TTL and complete disposal.');
{
 const reads=[],released=[];
 let inside=true,failed=0;
 const state={doors:{},scene:'gallery-15f',gallery:{active:()=>inside,position:()=>[0,4],assetError(){failed++;}}};
 const hall=hall94(new T.Scene(),state,{lang:'en'});
 globalThis.testMap=key=>new Promise((ok,fail)=>{
   const texture=new T.Texture();
   texture.addEventListener('dispose',()=>released.push(key));
   reads.push({key,ok:()=>ok(texture),fail});
 });
 const tick=()=>new Promise(r=>setImmediate(r));
 const visit=()=>{inside=false;hall.update();inside=true;hall.update();};
 hall.update();reads[0].ok();await tick();
 for(let i=0;i<8;i++)visit();
 assert.equal(reads.length,1);assert.equal(released.length,0);
 state.starry93=true;hall.update();assert.equal(reads[1].key,'gallery94/s10.webp');
 state.starry93=false;reads[1].ok();await tick();hall.update();
 assert.deepEqual(released,['gallery94/s10.webp']);assert.equal(reads.length,2);
 state.starry93=true;hall.update();reads[2].fail();await tick();hall.update();
 assert.equal(failed,1);assert.equal(reads.length,3);
 visit();reads[3].ok();await tick();visit();
 assert.equal(reads.length,4);assert.equal(released[1],'gallery94/restore.webp');
 hall.dispose();assert.equal(released[2],'gallery94/s10.webp');
 delete globalThis.testMap;
 console.log('PASS F window map read once across 8 revisits, stale theme load disposed, IO error retried on re-entry, final maps released.');
}
if(compare){
 let instances=0,meshes=0;
 for(const tier of ['high','mobile'])for(const lang of ['zh','en'])for(const a of letters){
  const l=make(old,tier,lang),r=make(rooms101,tier,lang);
  l.update(a);r.update(a);
  const left=group(l).children,right=group(r).children;
  assert.equal(left.length,right.length);
  left.forEach((o,i)=>{
   const b=right[i];meshes++;
   assert.deepEqual(o.matrix.elements,b.matrix.elements);
   assert.deepEqual(o.geometry.index?.array,b.geometry.index?.array);
   for(const [key,attr] of Object.entries(o.geometry.attributes))assert.deepEqual(attr.array,b.geometry.attributes[key].array);
   assert.deepEqual(o.instanceMatrix?.array,b.instanceMatrix?.array);
   assert.deepEqual(o.instanceColor?.array,b.instanceColor?.array);
   assert.equal(o.material.map?.image.width,b.material.map?.image.width);
   assert.equal(o.material.map?.image.height,b.material.map?.image.height);
  });
  instances+=countInstances(group(r));
  l.dispose();r.dispose();
 }
 console.log('PASS',ref,'matrix, colour, positions, UVs, indices and canvas dimensions:',instances,'instances,',meshes,'render nodes, 2 languages x 2 tiers.');
 const times=[[],[]],draws=[0,0],clones=[0,0],warm=[[],[]],cold=[[],[]];
 for(let cycle=0;cycle<18;cycle++)for(const index of cycle%2?[0,1]:[1,0]){
  const r=make(index?rooms101:old);let ms=0;
  for(const a of letters){
   const t=performance.now();r.update(a);const m=performance.now();r.update('');r.update(a);const e=performance.now();
   ms+=e-t;if(cycle>=4){cold[index].push(m-t);warm[index].push(e-m);}
  }
  if(cycle>=4)times[index].push(ms);
  r.dispose();
 }
 for(const [i,factory] of [old,rooms101].entries()){
  const r=make(factory),clone=T.Matrix4.prototype.clone;
  canvases=0;
  T.Matrix4.prototype.clone=function(){clones[i]++;return clone.call(this);};
  try{for(const a of letters){r.update(a);r.update('');r.update(a);}}finally{T.Matrix4.prototype.clone=clone;r.dispose();}
  draws[i]=canvases;
 }
 const median=values=>+values.sort((a,b)=>a-b)[Math.floor(values.length/2)].toFixed(4);
 console.log('Node',process.version,'CPU scene assembly, canvas draw and GPU excluded. 4 warm-up + 14 measured cycles. Each cycle enters each room twice, stepping outside between visits.');
 console.log('Median ms [baseline, V106] per 14 entries',times.map(median),'cold room switch',cold.map(median),'out and immediate re-entry',warm.map(median));
 console.log('Per 14 entries [baseline, V106] Matrix4.clone calls',clones,'canvases created',draws);
}
