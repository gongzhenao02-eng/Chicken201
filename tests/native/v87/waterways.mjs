import {fixture} from './verifyregions.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const {data,prepared,finish}=await fixture();
await finish();
const T=await import('three');
const {GLTFLoader}=await import('../../../dku-online/vendor/GLTFLoader.js');
const {MeshoptDecoder}=await import('../../../dku-online/vendor/meshopt_decoder.module.js');
const {installWaterways}=await import('../../../dku-online/native/waterways.mjs');
const {lake,creek}=await import('../../../dku-online/native/water-lines.mjs');
const file=name=>readFileSync('dku-online/native/pack/'+name);
const bytes=gunzipSync(file('shore.bin'));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const mat=()=>new T.MeshBasicMaterial({side:T.DoubleSide});
const g=new T.Group();
for(const {name,geometry} of prepared.children){
 if(!/^fw(45(Apron|Crossing|Willow|Maple)|64North|80Landing|69DockWall|64Span|81(10[3-7])|8209[4-7])$/.test(name))continue;
 for(const [x,y,z,s,a] of data.iris.campus[name]){
 const o=new T.Mesh(geometry,mat());o.name=name;o.position.set(x,y,z);o.rotation.y=a;o.scale.setScalar(s);g.add(o);
 }
}
scene.traverse(o=>{if(['Terrace','Coping','Quay'].includes(o.name))g.add(new T.Mesh(o.geometry,mat()));});
// The pavilion threshold belongs to the original scene, separate from
// the apron. Include its floor, never the three original ground skins.
const {skipRetiredGroves}=await import('../../../dku-online/native/geometry85.mjs');
loader.register(skipRetiredGroves);
const main=await loader.parseAsync(readFileSync('dku-online/assets/dku-campus-geometry.glb').buffer,'');
main.scene.updateMatrixWorld(true);
const threshold=main.scene.getObjectByName('Deck_above_the_water');
const deck=new T.Mesh(threshold.geometry,mat());
deck.applyMatrix4(threshold.matrixWorld);
g.add(deck);
installWaterways(g,{basin:mat,relief:mat});
g.updateMatrixWorld(true);
// All stand samples inside the cut must still be above a real surface.
// Intersect the eroded walk mask with the two original shoreline rings.
const [U,V,X,Z]=data.anchor,S=data.meterScale,W=data.scenes.campus.w;
const grid=file('campus.stand'),probes=new Map();
for(const poly of [lake,creek]){
 for(let j=0;j<data.scenes.campus.h;j++){
  let z=(j-V)/S+Z;
  let cross=poly.flatMap(([x,y],k)=>{const [a,b]=poly[(k+1)%poly.length];return (y>z)!=(b>z)?[x+(z-y)*(a-x)/(b-y)]:[]});
  if(!cross.length)continue;
  const stop=U+(Math.max(...cross)-X)*S;
  for(let i=Math.ceil(U+(Math.min(...cross)-X)*S);i<stop;i++){
   let idx=j*W+i;
   if(grid[idx>>3]&(1<<(idx&7)))probes.set(idx,{x:(i-U)/S+X,z,height:-9});
  }
 }
}
// Rasterize the upper faces at the exact same centres as the stand grid.
// Using projected triangle bounds avoids raycasting the whole campus per cell.
const a=new T.Vector3(),b=a.clone(),c=a.clone();
for(const o of g.children){
 const {index,attributes:{position:p}}=o.geometry;
 for(let t=0;t<(index?.count||p.count);t+=3){
  for(const [i,v] of [a,b,c].entries())v.fromBufferAttribute(p,index?index.getX(t+i):t+i).applyMatrix4(o.matrixWorld);
  if(Math.max(a.y,b.y,c.y)<.001)continue;
  const den=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);
  if(Math.abs(den)<1e-7)continue;
  const x1=Math.floor(U+(Math.max(a.x,b.x,c.x)-X)*S),z1=Math.floor(V+(Math.max(a.z,b.z,c.z)-Z)*S);
  const x0=Math.ceil(U+(Math.min(a.x,b.x,c.x)-X)*S),z0=Math.ceil(V+(Math.min(a.z,b.z,c.z)-Z)*S);
  for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){
   const point=probes.get(j*W+i);if(!point)continue;
   const dx=point.x-c.x,dz=point.z-c.z;
   const u=((b.z-c.z)*dx+(c.x-b.x)*dz)/den,v=((c.z-a.z)*dx+(a.x-c.x)*dz)/den;
   if(u>=0&&v>=0&&u+v<=1)point.height=Math.max(point.height,u*a.y+v*b.y+(1-u-v)*c.y);
  }
 }
}
assert.ok(probes.size>3500);
const missed=[...probes.values()].filter(p=>p.height<.001);
assert.deepEqual(missed,[],'Uncovered walk samples over water');
const {poolY,streamY,waterOffset}=await import('../../../dku-online/native/waterways.mjs');
assert.ok(.042-poolY>.45 && .085-poolY>.45 && .148-streamY>.3);
assert.ok(Math.abs(.032+waterOffset('fw45Brook')-streamY)<1e-6);
for(const name of ['fw45Raft','fw69Shoal','waterRose1','fw79WaterGarden'])
  assert.equal(waterOffset(name,-211,-37),poolY);
for(const name of ['fw45Crossing','fw45Maple','fw64North','fw45Apron','fw45Timber'])
  assert.equal(waterOffset(name,-211,-37),0);
console.log('Waterfront deck coverage passed for',probes.size,'walkable positions.');
