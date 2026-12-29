import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
const base=new URL('../../../dku-online/',import.meta.url);
const hook=registerHooks({resolve(id,ctx,next){
  if(id==='three')return next(new URL('vendor/three.module.js',base).href,ctx);
  return next(id,ctx);
}});
const T=await import('three');
const {exteriorBoxes121}=await import('../../../dku-online/src/native87/blocks85.mjs');
hook.deregister();
const boxes=JSON.parse(readFileSync(new URL('native/pack/campus.json',base))).scenes.campus.boxes;
const root=new T.Group(),geom=new T.BoxGeometry(),mat=new T.MeshBasicMaterial();
geom.computeBoundingBox();
const originals=new Map(),m=new T.Matrix4(),clip=exteriorBoxes121(),box=new T.Box3();
for(const positions of Object.values(boxes)){
  const o=new T.InstancedMesh(geom,mat,positions.length);
  for(const [i,[x,y,z,a,b,c]] of positions.entries())o.setMatrixAt(i,m.makeScale(a,b,c).setPosition(x,y,z));
  o.userData.fixedBoxes121=true;
  originals.set(o,o.instanceMatrix.array.slice());root.add(o);
}
const untouched=new T.Mesh(geom,mat);untouched.visible=false;root.add(untouched);
let all=0,sent=0,calls=0,visible=0,poses=0;
const cam=new T.PerspectiveCamera(49,1.5,.09,72),lens=new T.Frustum();
for(const [x,z] of [[165,234],[163,220],[170,191],[-14,152],[124,43],[-161,150],[140,79]]){
  for(let angle=0;angle<24;angle++){
    const a=angle*Math.PI/12;
    cam.position.set(x,3,z);cam.lookAt(x+Math.sin(a),2.9,z+Math.cos(a));cam.updateMatrixWorld(true);
    lens.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    clip(root,lens);poses++;
    for(const [mesh,src] of originals){
      let count=0;
      for(let i=0;i<src.length;i+=16){
        box.copy(geom.boundingBox).applyMatrix4(m.fromArray(src,i)).expandByScalar(.05);
        if(!lens.intersectsBox(box))continue;
        for(let k=0;k<16;k++)assert.equal(mesh.instanceMatrix.array[count*16+k],src[i+k]);
        count++;
      }
      assert.equal(mesh.visible,count>0);assert.equal(mesh.count,count);
      assert(mesh.instanceMatrix.updateRanges.length<=1);
      if(lens.intersectsObject(mesh)){calls++;all+=src.length/16;if(count){sent+=count;visible++;}}
    }
    const versions=root.children.map(o=>o.instanceMatrix?.version);
    clip(root,lens);assert.deepEqual(versions,root.children.map(o=>o.instanceMatrix?.version));
    assert(!untouched.visible);
  }
}
for(const [o] of originals)o.layers.enable(2);
clip(root,lens);
for(const [o,src] of originals){
  assert(o.visible);assert.equal(o.count,src.length/16);
  assert.deepEqual(o.instanceMatrix.array,src);o.layers.disable(2);
}
clip(root,lens);clip(root,null);
for(const [o,src] of originals)assert.deepEqual(o.instanceMatrix.array,src);
assert(sent<all&&visible<calls);
console.log('PASS full matrix order, static and reversed views, mirrors, pending ranges and reset',{poses,all,sent,calls,visible});
