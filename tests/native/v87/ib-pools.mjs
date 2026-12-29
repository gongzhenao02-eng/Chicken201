import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(spec,ctx,next){
  if(spec!=='three')return next(spec,ctx);
  return {url:new URL('../../../dku-online/vendor/three.module.js',import.meta.url).href,shortCircuit:true};
}});
const T=await import('three');
const {installPools,ib}=await import('../../../dku-online/native/ib-pools.mjs');
const scene=new T.Scene();
const material=()=>new T.MeshBasicMaterial({side:T.DoubleSide});
const update=installPools(scene,{basin:material,relief:material});
scene.updateMatrixWorld();
const at=(x,z)=>{
  const ray=new T.Raycaster(new T.Vector3(x,2,z),new T.Vector3(0,-1,0));
  return ray.intersectObjects(scene.children).filter(h=>h.object.visible)[0].point.y;
};
const check=(y,expected)=>assert.ok(Math.abs(y-expected)<.0001, y+' vs '+expected);
// The pavement must stay at the grade of the original navigation surface.
// A separate body of water extends under the span, even outside detail range.
for(const eye of [[-148,96],[0,0]]){
  update(...eye);
  for(const z of [94,98,101,105,108.75]){
    check(at(-148.3,z),.004);
    check(at(-156,z),ib.water);
    check(at(-141,z),ib.water);
    assert.ok(at(-148.3,z)-at(-141,z)>.5);
    assert.ok(at(ib.left,z)>.28 && at(ib.right,z)>.28);
  }
  const across=z=>new T.Raycaster(new T.Vector3(-156,-.46,z),new T.Vector3(1,0,0),0,15)
    .intersectObjects(scene.children).length;
  assert.equal(across(101),0);
  assert.ok(across(98.9)>0);
  for(const x of [-129,-125,-121]){
    for(let i=0;i<5;i++)check(at(x,93.27+.477*i),.075-.131*i);
  }
}
console.log('IB deck, water level, openings, piers and three flights passed.');
