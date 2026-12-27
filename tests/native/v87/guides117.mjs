// Run from the repo root with Node 24 after a Web build. Both versions use
// the same cast and masks. Compare to the unmodified V117 source modules.
import {readFileSync as read} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import {router} from '../../../dku-online/native/route.mjs';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {createWorldDirector as after} from '../../../dku-online/src/native/npc-director/world-runtime.mjs';
const source='dku-online/src/native/npc-director/',base=new URL('../../../'+source,import.meta.url).href;
const hooks=registerHooks({
 resolve(specifier,context,next){
  if(specifier==='three'||specifier.includes('/vendor/')){
   const file=specifier==='three'?'three.module.js':specifier.split('/vendor/').at(-1);
   return next(new URL('../../../dku-online/vendor/'+file,import.meta.url).href,context);
  }
  const result=next(specifier,context);
  if(context.parentURL?.endsWith('?v117')&&result.url===base+'src/routines.mjs')result.url+='?v117';
  return result;
 },
 load(url,context,next){
  if(!url.startsWith(base)||!url.endsWith('?v117'))return next(url,context);
  const name=url.slice(base.length,-5);
  return {format:'module',source:execFileSync('git',['show',(process.env.DKU_V117||'8e224f85a3a21c978af17ce7d6250207b08e8e93')+':'+source+name]),shortCircuit:true};
 }
});
const {createWorldDirector:before}=await import(base+'world-runtime.mjs?v117');
const T=await import('three');
const {GLTFLoader}=await import('../../../dku-online/vendor/GLTFLoader.js');
const originalActors=await import(base+'actors.mjs?v117'),currentActors=await import(base+'actors.mjs');
hooks.deregister();
const pack='dku-online/native/',json=f=>JSON.parse(read(pack+f));
const data=json('pack/campus.json'),cast=json('npc-director/assets/cast.json'),defaults=json('pack/npc-defaults.json').npcs;
const bits=Object.fromEntries(Object.keys(data.scenes).map(k=>[k,read(pack+'pack/'+k+'.stand')]));
const [u,v,e,s]=data.anchor,k=data.meterScale;
function exercise(create){
 const motion=new Motion(data,bits),d=create({motion,defaults,cast});
 const roster=d.all(),n=roster.length*96;
 const first=d.coordinate(roster[0].frame.position,roster[0].scene),snapshot=first.slice();
 let checks=0,scans=0;
 const originalClear=motion.clear.bind(motion),originalNearest=motion.nearest.bind(motion);
 motion.clear=(...args)=>{checks++;return originalClear(...args);};
 motion.nearest=()=>{scans++;return originalNearest();};
 const samples=[],time=performance.now();
 // Walk around each guide for 96 ticks, sometimes beyond talk range.
 for(let i=0;i<n;i++){
  const r=roster[Math.floor(i/96)],[x,,z]=r.frame.position,t=i*.1;
  motion.scene=r.scene;
  motion.x=(r.scene==='campus'?u+(x-e)*k:x*k)+k*Math.sin(t)*2.6;
  motion.y=(r.scene==='campus'?v+(z-s)*k:z*k)+k*Math.cos(t)*1.6;
  const nearest=motion.nearest();
  d.tick(1/60);
  const near=d.nearby(undefined,nearest);
  samples.push(near?.n.id||'');
 }
 const ms=performance.now()-time;
 assert.deepEqual(first,snapshot,'public coordinates must remain independent of later probes');
 return {ms,scans,frames:n,checks,samples,state:roster.map(r=>[r.n.id,r.scene,r.frame])};
}
// Also run the actual planner, including multiple guides moving at once,
// and compare their positions throughout the trip and after a journal reload.
function scheduled(create){
 const motion=new Motion(data,bits), saved=new Map();
 const storage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
 const d=create({motion,defaults,cast,storage});
 d.setPlanner(router(data));
 d.advanceTo('10:00');
 const states=[];
 for(let i=0;i<180;i++){
  d.tick(.1,{paused:i===90});
  if(i%10===0)states.push(d.all().map(r=>[r.n.id,r.scene,r.frame.position.slice(),r.frame.heading,r.frame.moving]));
 }
 assert.notDeepEqual(states[0],states.at(-1));
 assert(d.saveLife());
 d.loadLife('guest');
 return {states,saved,restored:d.all().map(r=>[r.n.id,r.scene,r.frame])};
}
assert.deepEqual(scheduled(before),scheduled(after));
console.log('Matched scheduled travel and save/reload on the same Web navigation grid.');
const runs=[];
for(let i=0;i<(process.env.BENCHMARK?11:1);i++){
 const [a,b]=i%2?[exercise(before),exercise(after)]:[exercise(after),exercise(before)].reverse();
 assert.deepEqual(a.state,b.state);assert.deepEqual(a.samples,b.samples);assert.equal(a.checks,b.checks);
 assert.equal(b.scans,b.frames);assert.ok(a.scans>b.scans);
 if(!i)console.log('Matched',a.frames,'frames,',a.checks,'mask probes,',a.samples.filter(Boolean).length,'guide selections, target scans',a.scans,'=>',b.scans);
 if(i>2)runs.push([a.ms,b.ms]);
}
if(runs.length){
 const median=i=>{const t=runs.map(v=>v[i]).sort((a,b)=>a-b);return (t[3]+t[4])/2;};
 console.log('Median ms per run over 8 alternating pairs',median(0),'=>',median(1));
}

// Model decoding is covered by npc94.mjs. Use a single proxy mesh to check
// exact selection order, including ties, and projected dialogue positions.
async function actors({npcActors}){
 const roster=[9,5,2,1,-2,4,-5,3,33,45].map((x,i)=>({
  scene:'campus',n:{id:String(i),cast:'one'},frame:{position:[x,0,0],heading:0}
 }));
 const line={hint:{zh:'你好',en:'Hello'}};
 const director={all:()=>roster,roster:()=>roster,get:id=>roster[id],performance:()=>line};
 const bubble={hidden:true,style:{},classList:{toggle(_,active){bubble.active=active;}}};
 globalThis.document={getElementById:()=>bubble};
 globalThis.matchMedia=()=>({matches:false});
 globalThis.fetch=async()=>({ok:false});
 GLTFLoader.prototype.loadAsync=async()=>({scene:new T.Mesh(new T.BoxGeometry())});
 const world=new T.Scene(),camera=new T.OrthographicCamera(-60,60,10,-10,.1,100);
 camera.position.z=30;camera.updateMatrixWorld();
 const canvas={getBoundingClientRect:()=>({width:900,height:600,left:12,top:17})};
 const s={world:()=>[0,0],scene:'campus'};
 const api=npcActors({world,canvas,s,director,ground:()=>0,cast:[{id:'one',file:'test.glb'}]});
 const ctx={active:roster[9],near:roster[8],language:'en'},samples=[];
 async function sample(loaded){
  api.update(camera,.016,ctx);
  for(let i=0;i<500&&api.diagnostics().loaded<loaded;i++)await new Promise(r=>setTimeout(r,2));
  assert.equal(api.diagnostics().loaded,loaded);
  api.update(camera,.016,ctx);
  const shown=world.children[0].children.filter(g=>g.visible).map(g=>g.position.x);
  samples.push([shown,bubble.hidden,bubble.active,bubble.textContent,{...bubble.style}]);
 }
 await sample(7);
 assert.deepEqual(samples[0][0],[45,33,1,2,-2,3,4]);
 assert(!bubble.hidden&&bubble.textContent==='Hello');
 ctx.near=null;ctx.language='zh';await sample(8);
 assert.deepEqual(samples[1][0],[45,1,2,-2,3,4,5]);
 assert(!bubble.hidden&&bubble.textContent==='你好');
 ctx.show=false;await sample(8);assert(bubble.hidden);
 api.dispose();
 return samples;
}
assert.deepEqual(await actors(originalActors),await actors(currentActors));
console.log('Matched active and nearby guide priority, ties and bilingual speech bubbles.');
