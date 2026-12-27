// Use the shipped geometry. Verify that every rejected 96-triangle run is
// entirely outside one lens plane, including on rapid lens reversals.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {gunzipSync} from 'node:zlib';
const web=new URL('../../../dku-online/',import.meta.url);
const hook=registerHooks({resolve(id,ctx,next){
  if(id==='three')return next(new URL('vendor/three.module.js',web).href,ctx);
  if(ctx.parentURL?.endsWith('/landmarks.ts')&&id.startsWith('./'))
    return next(new URL('native/'+id,web).href,ctx);
  return next(id,ctx);
}});
globalThis.self=globalThis;
const T=await import('three');
const {GLTFLoader}=await import('../../../dku-online/vendor/GLTFLoader.js');
const {staticLandmarks121,landmarkHit121}=await import('../../../dku-online/src/native/landmarks.ts');
const {step,staticTrimmer}=await import('../../../dku-online/src/native87/trim85.mjs');
hook.deregister();
const bytes=gunzipSync(readFileSync(new URL('native/pack/landmarks.bin',web)));
const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
scene.updateMatrixWorld(true);
const meshes=[];
scene.traverse(o=>{if(o.isMesh)meshes.push(o);});
const fixed=staticLandmarks121(meshes);
assert.equal(fixed.length,11);
assert.deepEqual(meshes.filter(o=>!fixed.includes(o)).map(o=>o.userData.name),['Entrance.Standards']);
const tower=fixed.find(o=>o.userData.name==='Gate.Pleats');
const reflected=tower.clone();
reflected.layers.enable(2);
assert.deepEqual(staticLandmarks121([reflected]),[]);
assert.deepEqual(staticLandmarks121([tower,tower.clone()]),[]);
const trim=staticTrimmer(fixed);
const cam=new T.PerspectiveCamera(48,1.5,.09,1500),lens=new T.Frustum();
const vertex=new T.Vector3(),box=new T.Box3();
const runs=fixed.map(o=>{
  const {index,attributes:{position}}=o.geometry,boxes=[];
  for(let k=0;k<index.count;k+=step){
    box.makeEmpty();
    for(let i=k;i<Math.min(k+step,index.count);i++)
      box.expandByPoint(vertex.fromBufferAttribute(position,index.getX(i)).applyMatrix4(o.matrixWorld));
    boxes.push(box.clone());
  }
  return boxes;
});
// Complete the bounded preparation slices before comparing draw counts.
for(let i=0;i<1000&&fixed.some(o=>!o.userData.trim86);i++)trim(lens);
assert(fixed.every(o=>o.userData.trim86));
let before=0,after=0,views=0;
for(const [x,z] of [[166,240],[166,193],[165,176],[164,160],[165,146],[-236,179]]){
  for(const yaw of [0,Math.PI,.35,-.35,1,-1,0]){
    cam.position.set(x,2.4,z);cam.rotation.set(-.19,yaw,0,'YXZ');cam.updateMatrixWorld();
    lens.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    trim(lens);views++;
    fixed.forEach((o,i)=>{
      const g=o.geometry,{start,count}=g.drawRange;
      assert.equal(start%step,0);assert.equal(count%3,0);
      for(let j=0;j<runs[i].length;j++){
        if(j*step>=start&&j*step<start+count)continue;
        assert(!lens.intersectsBox(runs[i][j]),o.name+' lost visible run '+j);
      }
      if(!lens.intersectsObject(o))return;
      before+=g.index.count/3;after+=count/3;
    });
  }
}
assert(after<before);
assert.equal(meshes.find(o=>!fixed.includes(o)).geometry.drawRange.count,Infinity);
const pick=[tower];
tower.geometry.setDrawRange(288,0);
const ray={intersectObjects(objects){
  assert.deepEqual(objects[0].geometry.drawRange,{start:0,count:Infinity});
  return [{object:objects[0]}];
}};
assert.equal(landmarkHit121(ray,pick).object,tower);
assert.deepEqual(tower.geometry.drawRange,{start:288,count:0});
assert.throws(()=>landmarkHit121({intersectObjects(){throw Error('probe');}},pick),/probe/);
assert.deepEqual(tower.geometry.drawRange,{start:288,count:0});
console.log('PASS V121 landmark ranges', {views,before,after});
