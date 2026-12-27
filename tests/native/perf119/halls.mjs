// Ownership, cancellation, cache limits and room reentry. Drawing quality is
// separately checked against the real GL + canvas implementation in Chrome.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from '../../../dku-online/vendor/three.module.js';
registerHooks({resolve(id,ctx,next){
  return id==='three'?{url:new URL('../../../dku-online/vendor/three.module.js',import.meta.url).href,shortCircuit:true}:next(id,ctx);
}});
const {rooms101}=await import('../../../dku-online/src/native87/rooms101.mjs');
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
let frames=0,up=0,serial=0,hidden=false;
const pending=new Map();
function later(f,ms){const id=++serial;pending.set(id,{f,ms});return id}
function advance(ms){
  const work=[...pending].filter(([id,t])=>t.ms===ms);
  for(const [id,{f}] of work){pending.delete(id);f();}
  return work.length;
}
Object.assign(globalThis,{
  document:{createElement:name=>({width:0,height:0,getContext:()=>ctx}),querySelector:()=>!hidden,hidden:false},
  matchMedia:()=>({matches:false}),
  setTimeout:later,clearTimeout:id=>pending.delete(id),requestAnimationFrame:f=>later(f,16),cancelAnimationFrame:id=>pending.delete(id)
});
const renderer={initTexture(v){assert(v.isCanvasTexture);up++},getContext:()=>({isContextLost:()=>false})};
const scene=new T.Scene(),s={dorm:{},prefs:{quality:'dynamic'}},j={lang:'zh'};
const room=rooms101(scene,s,j,renderer),watch=new Map();
function show(letter,stamp=false){
  room.update(letter,.02,stamp);
  if(!letter){assert.equal(scene.children.length,0);return;}
  const [g]=scene.children;
  assert.equal(scene.children.length,1);assert.equal(g.name,'Residence '+letter);
  g.traverse(o=>{
    const m=o.material;
    if(m?.uniforms?.sealed)assert.equal(m.uniforms.sealed.value,stamp?1:0);
    for(const item of [o.isInstancedMesh&&o,o.geometry,m,m?.map])if(item&&!watch.has(item)){
      watch.set(item,0);item.addEventListener('dispose',()=>watch.set(item,watch.get(item)+1));
    }
  });
  return g;
}
const hint=s.dorm.preview;assert.equal(typeof hint,'function');
hint('A');hint('');assert.equal(advance(80),0);
hint('A');assert.equal(advance(80),1);assert.equal(advance(16),1);assert.equal(up,1);
const a=show('A');assert(!pending.size);
show('');show('H');show('');
assert.equal(show('A',true),a);
const u=a.children.find(o=>o.material.uniforms?.sealed).material.uniforms;
assert.equal(u.t.value,.02);
j.lang='en';assert.notEqual(show('A'),a);
s.prefs.quality='mobile';show('B');show('');assert.equal(pending.size,0);
assert([...watch].every(([v,n])=>n===1));
s.prefs.quality='dynamic';j.lang='zh';
for(const id of 'ABCDEGHA'){show(id);show('');}
const kept=[...watch].filter(([v,n])=>!n&&v.isCanvasTexture);
const estimate=kept.reduce((sum,[v])=>sum+v.image.width*v.image.height*4*7/3,0);
assert(estimate<=56*1048576);
assert.equal(advance(45000),1);assert.equal(pending.size,0);
hint('B');hidden=true;advance(80);assert.equal(advance(16),0);hidden=false;
hint('H');advance(80);while(advance(16))frames++;
assert(frames>0);show('H');show('A');
hint('C');room.dispose();room.dispose();
assert.equal(scene.children.length,0);assert.equal(pending.size,0);
assert.equal(s.dorm.preview,undefined);
for(const [v,n] of watch)assert.equal(n,1,v.type+' released once');
console.log('PASS hall hint, eviction, stamp reset and ownership',watch.size,'tracked GL resources',frames,'deferred maps');
