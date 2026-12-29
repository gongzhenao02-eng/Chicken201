// node tests/native/v87/visibility116.mjs
// Deterministic boundary and invalidation checks. No git history or GL needed.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
const base=new URL('../../../dku-online/',import.meta.url);
registerHooks({resolve(id,ctx,next){
  return id==='three'?{url:new URL('vendor/three.module.js',base).href,shortCircuit:true}:next(id,ctx);
}});
const T=await import('three');
const {campusBatches}=await import('../../../dku-online/src/native87/blocks85.mjs');
const {staticTrimmer,surveyTrimmer,step}=await import('../../../dku-online/src/native87/trim85.mjs');
const {campusOcclusion}=await import('../../../dku-online/src/native87/occlusion86.mjs');

const lens=new T.Frustum();
function windowX(l,r){
  const p=lens.planes;
  p[0].setComponents(1,0,0,-l);p[1].setComponents(-1,0,0,r);
  p[2].setComponents(0,1,0,100);p[3].setComponents(0,-1,0,100);
  p[4].setComponents(0,0,1,100);p[5].setComponents(0,0,-1,100);
  return lens;
}
const eye={value:new T.Vector4(0,3,-5,0)};
const finish=new T.RawShaderMaterial({side:T.DoubleSide,
  uniforms:{profile26:{value:new T.Vector4()},campus_eye26:eye}});
{
  const model=new T.Group(),a=new T.Group(),b=new T.Group();
  model.add(a,b);
  const sources=[],geom=new T.BoxGeometry();
  geom.clearGroups();geom.computeBoundingSphere();
  for(let j=0;j<83;j++){
    const o=new T.Mesh(geom,finish);
    o.position.x=j;
    (j%3===0?b:a).add(o);
    sources.push(o);
  }
  model.updateMatrixWorld(true);
  model.traverse(o=>{o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false;});
  const order=[...a.children,...b.children];
  const select=campusBatches(model);
  const pack=model.children.at(-1).children[0],indices=pack.geometry.index;
  function check(f){
    select(f);
    let count=0;
    for(let i=0;i<order.length;i++){
      const o=order[i];
      const keep=model.visible&&o.parent.visible&&o.visible&&
        f.intersectsSphere(geom.boundingSphere.clone().applyMatrix4(o.matrixWorld));
      assert.equal(o.userData.packed86,keep);
      if(keep)for(const k of geom.index.array)assert.equal(indices.array[count++],k+i*geom.attributes.position.count);
    }
    assert.equal(pack.visible,count>0);
    assert.equal(pack.geometry.drawRange.count,count);
  }
  check(windowX(0,82));
  const first=indices.version;
  check(lens);
  assert.equal(indices.version,first,'idle view must not dirty the GPU index');
  a.visible=false;check(lens);
  b.visible=false;check(windowX(12,54));
  a.visible=b.visible=true;check(lens);
  sources[34].visible=false;check(lens);
  check({intersectsSphere:s=>s.center.x%2===0});
  check(lens);
  for(let x=-30;x<=85;x+=.875)check(windowX(x,x+24));
  check(windowX(1-geom.boundingSphere.radius,1-geom.boundingSphere.radius));
  model.visible=false;check(lens);model.visible=true;check(lens);
}

function runs(){
  const g=new T.BufferGeometry(),pos=[],n=77;
  const index=new Uint16Array(step*n-3);
  for(let i=0;i<n;i++){
    pos.push(i,0,0,i+.25,0,0,i,1,0);
    for(let j=0;j<step&&i*step+j<index.length;j++)index[i*step+j]=i*3+j%3;
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setIndex(new T.BufferAttribute(index,1));
  g.computeBoundingSphere();g.computeBoundingBox();
  return g;
}
for(const single of [false,true]){
  const mat=new T.MeshBasicMaterial({name:'Relief'});
  const o=single?new T.InstancedMesh(runs(),mat,1):new T.Mesh(runs(),mat);
  const active=[o],trim=single?surveyTrimmer({o},active):staticTrimmer(active);
  function check(f){
    for(let i=0;i<200;i++){
      trim(f);
      if(o.userData.trim86)break;
      assert.equal(o.geometry.drawRange.count,Infinity);
    }
    const boxes=o.userData.trim86;
    assert.ok(boxes);
    let l=0,h=boxes.length;
    while(l<h&&!f.intersectsBox(boxes[l]))l++;
    while(l<h&&!f.intersectsBox(boxes[h-1]))h--;
    assert.deepEqual(o.geometry.drawRange,{start:l*step,count:Math.max(0,Math.min(o.geometry.index.count,h*step)-l*step)});
  }
  for(let x=-20;x<86;x+=.725)check(windowX(x,x+9.5));
  check(windowX(2,66));
  o.geometry.setDrawRange(30,10);check(lens);
  check({intersectsBox:()=>false});check(lens);
  check({intersectsBox:b=>b.min.x>66});check(lens);
  if(single){
    active.length=0;trim(windowX(48,88));active.push(o);
    check(lens);
    o.setMatrixAt(0,new T.Matrix4().makeTranslation(45,0,0));
  }else o.matrixWorld.makeTranslation(45,0,0);
  check(lens);
  assert.equal(o.userData.trim86[0].min.x,45-.12);
  const old=o.userData.trim86;
  o.geometry.setIndex(o.geometry.index.clone());check(lens);
  assert.notEqual(o.userData.trim86,old);
  o.geometry=runs();check(lens);
}

{
  const model=new T.Group(),wall=new T.Mesh(new T.PlaneGeometry(32,14),finish);
  wall.position.set(0,6,-10);model.add(wall);
  const target=new T.Mesh(new T.BoxGeometry(2,2,2),new T.MeshBasicMaterial());
  target.position.set(0,3,-24);model.add(target);
  model.updateMatrixWorld(true);
  const g=new T.BoxGeometry(3,3,3);g.computeBoundingBox();g.computeBoundingSphere();
  const o=new T.InstancedMesh(g,new T.MeshBasicMaterial({name:'Relief'}),1);
  const place=x=>{
    const pose=new T.Matrix4().makeTranslation(x,3,-24);
    o.userData.slots=[pose];o.setMatrixAt(0,pose);o.instanceMatrix.needsUpdate=true;
  };
  place(0);
  const cam=new T.PerspectiveCamera(100,2,.1,240);
  cam.position.y=3;cam.updateMatrixWorld();
  const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  const occ=campusOcclusion(model,{o},[o],true);
  function check(fixed,single){
    occ.apply(cam,f);
    assert.equal(target.visible,fixed);
    assert.equal(o.visible,single);
    occ.restore();
    assert.ok(o.visible&&target.visible);
  }
  check(false,false);check(false,false);
  place(46);check(false,true);check(false,true);
  eye.value.set(0,3,-11,1);check(true,true);
  eye.value.set(0,3,-5,0);check(false,true);
  wall.visible=false;check(true,true);
  wall.visible=true;place(0);check(false,false);

  // A long facade spans beyond one wall. The same eye first sees the right
  // half, then only receives a fully occluded draw range, and finally sees
  // an untrimmed geometry again while bounds are being prepared.
  const facade=new T.InstancedMesh(runs(),o.material,1);
  const pose=new T.Matrix4().makeTranslation(0,3,-24);
  facade.userData.slots=[pose];facade.setMatrixAt(0,pose);
  const pieces=Array.from({length:77},(_,x)=>new T.Box3(
    new T.Vector3(x-.12,2.88,-24.12),new T.Vector3(x+.37,4.12,-23.88)));
  facade.userData.trim86=pieces;
  const test=campusOcclusion(model,{facade},[facade],true);
  const geo=facade.geometry,end=geo.index.count;
  geo.setDrawRange(0,end);
  test.apply(cam,f);
  const first=geo.drawRange.start;
  assert.ok(facade.visible&&first>0&&first<end);
  test.restore();
  assert.deepEqual(geo.drawRange,{start:0,count:end});
  test.apply(cam,f);assert.equal(geo.drawRange.start,first);test.restore();
  geo.setDrawRange(0,step*2);
  test.apply(cam,f);assert.equal(facade.visible,false);test.restore();
  assert.deepEqual(geo.drawRange,{start:0,count:step*2});
  delete facade.userData.trim86;
  test.apply(cam,f);assert.equal(facade.visible,true);test.restore();
  facade.userData.trim86=pieces;
  test.apply(cam,f);assert.equal(facade.visible,false);test.restore();
}
console.log('V116 visibility passed: sparse packs, parent and lens changes, trim invalidation, wall cut-outs and restore.');
