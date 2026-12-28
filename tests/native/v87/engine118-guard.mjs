// Node 24.2+, no Web build or GPU. An actual pair of wall triangles,
// unreduced original indices and the production clipping code.
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=new URL('../../../dku-online/',import.meta.url);
const hook=registerHooks({resolve(id,c,next){
  if(id==='three')return next(new URL('vendor/three.module.js',root).href,c);
  return next(id,c);
}});
const T=await import('three');
const src=new URL('src/native87/',root);
const {spatialPasses117}=await import(new URL('spatial117.mjs',src));
const {campusOcclusion}=await import(new URL('occlusion86.mjs',src));
const {stageTree118,decodeRegion88,clipBounds88}=await import(new URL('region-codec88.mjs',src));
hook.deregister();

const eye={value:new T.Vector4(0,2,0,0)};
function box(p,ix){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setIndex(ix);
  g.computeBoundingBox();g.computeBoundingSphere();
  const m=new T.RawShaderMaterial({name:'Building',side:T.DoubleSide,
    uniforms:{profile26:{value:new T.Vector4(1)},campus_eye26:eye}});
  const o=new T.Mesh(g,m);
  o.frustumCulled=o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false;
  o.layers.enable(2);
  return o;
}
function ribbon(widths,x=10.5,z=-12){
  const p=[],ix=[];
  for(const [i,width] of widths.entries()){
    const a=i%2?0:x;
    p.push(a-.1,1.9,z,a,2.1,z,a+.1,1.9,z);
    for(let j=0;j<width;j++)ix.push(i*3,i*3+1,i*3+2);
  }
  return box(p,ix);
}
const model=new T.Group(),active=[];
const wall=box([-4,0,-5,4,0,-5,-4,8,-5,4,8,-5],[0,1,3,0,3,2]);
const target=ribbon([256,1536,256,2304,256,2048,256,1024,256]);
const g=target.geometry,m=target.material,groups=g.groups;
const old=g.index,source=old.array.slice();
g.setDrawRange(3,g.index.count-6);
const near=ribbon([256],0,-5.24),edge=ribbon([256],9.35),hidden=ribbon([256],0);
// Pair the same occluded geometry with the AB lobby material batch ID.
// Only the thin lobby detail must retain V117 depth-tested coverage.
const lobby=ribbon([256],0);lobby.name='fw47Lobby';model.add(lobby);
const callback=ribbon([256,1536,256]);
callback.onBeforeRender=()=>{};
const transparent=ribbon([256],0);transparent.material.transparent=true;
const depth=ribbon([256],0);depth.material.depthFunc=T.AlwaysDepth;
const shared=ribbon([256,1536,256]),twin=ribbon([256]);twin.geometry=shared.geometry;
model.add(wall,target,near,edge,hidden,callback,transparent,depth,shared,twin);

async function seed(g,invalidate){
  const p=g.attributes.position.array,ix=g.index.array;
  const bytes=new Uint8Array(p.byteLength+ix.byteLength);
  bytes.set(new Uint8Array(p.buffer));
  bytes.set(new Uint8Array(ix.buffer),p.byteLength);
  const meta={prepareTrees:true,file:'fixture',bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
  const decoded=await decodeRegion88(bytes.buffer,meta,[[0,p.byteLength,ix.length,0,p.length]]);
  const [,candidate,bounds,tree]=decoded.indices[0];
  assert.equal(candidate,null);
  assert.deepEqual(bounds,clipBounds88(ix,p));
  assert(tree instanceof Float32Array);
  stageTree118(g,tree);
  if(invalidate)g.index.needsUpdate=true;
}
await seed(g,false);
await seed(callback.geometry,true);
const occ=campusOcclusion(model,{},active,true,true);
const pass=spatialPasses117(model,active,{},occ);
const cam=new T.PerspectiveCamera(90,1,.09,100);
cam.position.set(0,2,0);cam.updateMatrixWorld(true);
const lens=new T.Frustum(),vp=new T.Matrix4();
function draw(check){
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  lens.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  occ.apply(cam,lens);
  try{
    pass.draw(cam,lens,()=>{
      assert(near.visible&&edge.visible&&transparent.visible&&depth.visible);
      assert.equal(callback.geometry.groups.length,0);
      assert.equal(shared.geometry.groups.length,0);
      assert(target.geometry===g&&g.index===old&&old.version===0);
      check?.();
    });
  }finally{
    occ.restore();
    assert.equal(occ.mask118(cam,lens),null);
    assert(target.visible&&hidden.visible&&target.material===m&&g.groups===groups);
    assert.deepEqual(g.drawRange,{start:3,count:source.length-6});
    assert.deepEqual(g.index.array,source);
  }
}
for(let i=0;i<30;i++)draw();
function checkOpen(){assert(target.material===m&&g.groups===groups&&hidden.visible);}
function checkClosed(){
  assert(occ.mask118(cam,lens)?.count===1);
  assert(!hidden.visible);
  assert(lobby.visible);
  assert.deepEqual(lobby.geometry.drawRange,{start:0,count:Infinity});
  assert(target.material.length===1&&target.material[0]===m);
  assert.deepEqual(g.groups.map(r=>[r.start/3,r.count/3,r.materialIndex]),[
    [1,255,0],[1792,256,0],[4352,256,0],[6656,1535,0]
  ]);
}
draw(checkClosed);
assert.equal(pass.stats().seeded,1);
assert.throws(()=>draw(()=>{checkClosed();throw Error('render interrupted');}),/render interrupted/);
wall.visible=false;draw(checkOpen);wall.visible=true;
eye.value.set(0,2,-6,1);draw(checkOpen);
eye.value.set(0,2,0,0);draw(checkClosed);
cam.position.y=.61;draw(checkOpen);
cam.position.y=2;cam.near=4.8;draw(checkOpen);
cam.near=.09;draw(checkClosed);
pass.draw(cam,lens,checkOpen);
const mirror=cam.clone();mirror.layers.set(2);
mirror.projectionMatrix.elements[2]+=.15;
occ.apply(cam,lens);
try{pass.draw(mirror,null,checkOpen);}finally{occ.restore();}
pass.dispose();
assert.equal(pass.stats().bytes,0);

// Look through a residence passage. Two solid panels share a batch,
// with a glass section in between. Even at rest the index trimmer may
// drop the first or last triangle, or hide the entire loop for a pass.
{
  const loop=new T.Group(),details=new T.Group();
  function panel(x,glass=false){
    const points=[x,0,-135,x+7,0,-135,x,4,-135,x+7,4,-135];
    const pane=box(points,[0,1,3,0,3,2]);
    pane.name='L_Court';
    pane.material=new T.MeshLambertMaterial({name:'LoopStone',side:T.DoubleSide,transparent:glass});
    pane.userData.pavingBounds=pane.geometry.boundingBox;
    return pane;
  }
  const slab=panel(91),windowPane=panel(96.5,true);
  const p=slab.geometry,other=panel(102).geometry;
  p.setAttribute('position',new T.Float32BufferAttribute([
    ...p.attributes.position.array,...other.attributes.position.array],3));
  p.setIndex([0,1,3,0,3,2,4,5,7,4,7,6]);
  p.computeBoundingBox();p.computeBoundingSphere();
  loop.add(slab,windowPane);
  function detail(x){
    const item=ribbon([1],x,-140);item.layers.set(0);
    details.add(item);return item;
  }
  const left=detail(90),opening=detail(100),right=detail(110);
  const pass=campusOcclusion(details,{},[],true,true,loop);
  cam.position.set(100,2,-130);cam.fov=115;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  lens.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  function check(start,count,a,b){
    p.setDrawRange(start,count);
    pass.apply(cam,lens);
    assert.deepEqual([left.visible,opening.visible,right.visible],[a,true,b]);
    pass.restore();
    assert(left.visible&&opening.visible&&right.visible);
  }
  check(0,12,false,false);
  check(3,9,true,false);
  check(0,9,false,true);
  check(3,6,true,true);
  check(0,12,false,false);
  loop.visible=false;
  check(0,12,true,true);
  loop.visible=true;
  check(0,12,false,false);
}
console.log('PASS exact walls, no near-plane or cutaway leaks, ordered partial groups, mirror isolation, index versions and failure restoration');
