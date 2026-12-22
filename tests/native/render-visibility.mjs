// Run after tools/native/build.py. Exercise the real loader and camera math.
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {MeshoptDecoder} from '../../dku-online/vendor/meshopt_decoder.module.js';
registerHooks({resolve(name,ctx,next){
  if(name==='three')return {shortCircuit:true,url:new URL('../../dku-online/vendor/three.module.js',import.meta.url).href};
  return next(name,ctx);
}});
globalThis.self=globalThis;
const T=await import('three');
const {GLTFLoader}=await import('../../dku-online/vendor/GLTFLoader.js');
const {architecture,compactRelief,removeLegacyGroves,eastWingBounds}=await import('../../dku-online/native/iris.mjs');

const target=new T.Group(),box=new T.Mesh(new T.BoxGeometry(.6,1,1),new T.MeshBasicMaterial());
box.position.set(231,2,-300);target.add(box);
const camera=new T.PerspectiveCamera(48,1.6,.09,360),planes=new T.Frustum(),vp=new T.Matrix4();
const angle=.075,reach=5.35,cull=architecture(target);
function lens(yaw,fov,aspect){
  camera.fov=fov;camera.aspect=aspect;camera.updateProjectionMatrix();
  camera.position.setFromSphericalCoords(reach,Math.PI/2-angle,yaw);
  camera.lookAt(0,0,0);camera.updateMatrixWorld();
  planes.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const half=reach*Math.tan(fov*Math.PI/360);
  cull(0,0,0,half*aspect,half,Math.sin(angle),Math.cos(angle),Math.sin(yaw),Math.cos(yaw),planes,camera.position);
  if(planes.intersectsBox(new T.Box3().setFromObject(box)))assert(box.visible,'missing geometry inside lens');
}
lens(0,48,1.6);assert(!box.visible);
lens(0,51.4,1.6);assert(box.visible);
for(let i=0;i<360;i++)lens(.08*Math.sin(i*.05),48+3.4*Math.sin(i*.04),1.58+.12*Math.cos(i*.08));
console.log('PASS camera expansion, zoom and edge turns');

// Keep the last of a reversed pair. Alpha, single-sided, shared, grouped
// and range-limited geometry must retain their authored index streams.
const material=new T.RawShaderMaterial({name:'Relief',side:T.DoubleSide});
const batch=()=>({geometry:new T.BufferGeometry().setIndex([0,1,2,0,2,3,2,1,0,3,2,0]),material});
const quad=batch(),cluster=batch(),glass=batch(),one=batch(),shared=batch(),group=batch(),range=batch();
cluster.geometry.setIndex([0,2,1,1,2,4,0,3,2,2,3,4,0,1,2,1,4,2,0,2,3,2,4,3]);
glass.material=material.clone();glass.material.transparent=true;
one.material=material.clone();one.material.side=T.FrontSide;
group.geometry.addGroup(0,6);range.geometry.setDrawRange(0,6);
const retained=[glass,one,shared,{...shared},group,range];
compactRelief([quad,cluster,...retained]);
assert.deepEqual([...quad.geometry.index.array],[2,1,0,3,2,0]);
assert.deepEqual([...cluster.geometry.index.array],[0,1,2,1,4,2,0,2,3,2,4,3]);
for(const {geometry} of retained)assert.equal(geometry.index.count,12);
console.log('PASS reverse faces and protected geometry');

const grove=new T.Group();grove.userData.name='Mixed campus tree instances';
grove.add(box);target.add(grove);removeLegacyGroves(target);
assert.equal(grove.parent,target);
await MeshoptDecoder.ready;
const bytes=readFileSync('dku-online/assets/dku-campus-geometry.glb');
const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const before=new Set(),after=new Set();
scene.traverse(o=>before.add(o));
removeLegacyGroves(scene);
scene.traverse(o=>after.add(o));
assert(after.size<before.size);
for(const o of before)if(o.isMesh&&!after.has(o))assert.match(o.material.name,/^canopy/i);
console.log('PASS legacy grove pruning, scene nodes',before.size,'to',after.size);

// The old single box sees a completely empty corner from the bridge.
// Exercise the exact shipped indexed geometry, including triangle seams.
{
  const src=readFileSync('dku-online/native/pack/iris.bin');
  const doc=JSON.parse(src.toString('utf8',20,20+src.readUInt32LE(12)));
  const offset=28+src.readUInt32LE(12);
  const mesh=doc.meshes[doc.nodes.find(o=>o.name==='fw62East').mesh];
  assert.equal(mesh.primitives.length,1);
  const primitive=mesh.primitives[0];
  function array(i,n){
    const a=doc.accessors[i],v=doc.bufferViews[a.bufferView];
    const Type=({5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType];
    assert(!v.byteStride||v.byteStride===Type.BYTES_PER_ELEMENT*n);
    return new T.BufferAttribute(new Type(src.buffer,src.byteOffset+offset+(v.byteOffset||0)+(a.byteOffset||0),n*a.count),n);
  }
  const geom=new T.BufferGeometry().setAttribute('position',array(primitive.attributes.POSITION,3)).setIndex(array(primitive.indices,1));
  const matrix=new T.Matrix4().makeTranslation(172,0,-10);
  const boxes=eastWingBounds(geom,matrix);
  const point=new T.Vector3(151,7,-18);
  assert(boxes&&boxes.every(b=>!b.containsPoint(point)));
  assert(boxes[0].clone().union(boxes[1]).containsPoint(point));
  const tri=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
  for(let i=0;i<geom.index.count;i+=3){
    tri.forEach((v,j)=>v.fromBufferAttribute(geom.attributes.position,geom.index.getX(i+j)).applyMatrix4(matrix));
    assert(boxes.some(b=>tri.every(p=>b.containsPoint(p))));
  }
  console.log('PASS both sides of east wing, all triangles enclosed',geom.index.count/3);
}
