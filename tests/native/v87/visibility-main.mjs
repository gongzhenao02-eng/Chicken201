// node tests/native/v87/visibility-main.mjs
// Check main-camera run compaction without a GL context or a shipped map.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
const base=new URL('../../../dku-online/',import.meta.url);
registerHooks({resolve(id,ctx,next){
  return id==='three'?{url:new URL('vendor/three.module.js',base).href,shortCircuit:true}:next(id,ctx);
}});
const T=await import('three');
const {campusOcclusion}=await import('../../../dku-online/src/native87/occlusion86.mjs');
const {step,surveyTrimmer,staticTrimmer}=await import('../../../dku-online/src/native87/trim85.mjs');
const cam=new T.PerspectiveCamera(62,1,.1,120),f=new T.Frustum();
cam.position.set(0,2,0);
function lens(x){
  cam.position.x=x;cam.updateMatrixWorld();
  f.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
}
function geometry(Type){
  const g=new T.BufferGeometry(),p=[],indices=[];
  for(let j=0;j<32;j++){
    const x=j===0||j===31?0:j%3===0?8:j%3===1?-8:44;
    p.push(x,1,-10,x+.1,1,-10,x,2,-10);
    const n=j===31?9:step;
    for(let i=0;i<n;i++)indices.push(j*3+i%3);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setIndex(new T.BufferAttribute(new Type(indices),1));
  g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}

for(const Type of [Uint16Array,Uint32Array]){
  const model=new T.Group(),g=geometry(Type),source=g.index.array.slice();
  const block=new T.Mesh(g,new T.MeshBasicMaterial({name:'Distant'}));
  const panel=new T.InstancedMesh(geometry(Type),new T.MeshBasicMaterial({name:'Relief'}),1);
  const batches={panel},active=[panel];
  model.add(block);model.updateMatrixWorld(true);
  const trim=staticTrimmer([block]),survey=surveyTrimmer(batches,active);
  const occ=campusOcclusion(model,batches,active,true,true);
  const original=[block.geometry,panel.geometry],objects=[block,panel];
  function check(x){
    lens(x);
    for(let j=0;j<24&&(!block.userData.trim86||!panel.userData.trim86);j++){trim(f);survey(f);}
    trim(f);survey(f);
    occ.apply(cam,f);
    const indices=objects.map((o,i)=>{
      const p=o.geometry;
      assert.notEqual(p,original[i]);
      assert.equal(p.attributes,original[i].attributes);
      const expected=[];
      for(let j=0;j<source.length;j++)if(f.intersectsBox(o.userData.trim86[Math.floor(j/step)]))expected.push(source[j]);
      assert.equal(p.drawRange.start,0);
      assert.equal(p.drawRange.count,expected.length);
      assert.deepEqual(p.index.array.slice(0,expected.length),new Type(expected));
      return p.index;
    });
    occ.restore();
    objects.forEach((o,i)=>{
      assert.equal(o.geometry,original[i]);assert.deepEqual(o.geometry.index.array,source);
    });
    return indices;
  }
  // An object outside the main view still has its original face IDs when
  // picked afterwards. A render exception must also leave the mesh intact.
  const ray=new T.Raycaster(new T.Vector3(44.02,1.25,0),new T.Vector3(0,0,-1));
  const pick=()=>ray.intersectObject(block).map(hit=>hit.faceIndex);
  const originalFaces=pick();
  assert.ok(originalFaces.length);
  const first=check(0),versions=first.map(i=>i.version);
  assert.deepEqual(pick(),originalFaces);
  assert.throws(()=>{
    occ.apply(cam,f);
    try{
      assert.deepEqual(pick(),[]);
      throw Error('Simulated render error');
    }finally{occ.restore();}
  },/Simulated render error/);
  assert.deepEqual(pick(),originalFaces);
  check(0).forEach((i,j)=>{assert.equal(i,first[j]);assert.equal(i.version,versions[j]);});
  check(3).forEach((i,j)=>{assert.equal(i,first[j]);assert.ok(i.version>versions[j]);});
  check(-3).forEach(i=>assert.equal(i.updateRanges.length,1));
  cam.layers.set(2);
  occ.apply(cam,f);
  objects.forEach((o,i)=>assert.equal(o.geometry,original[i]));
  occ.restore();cam.layers.set(0);

  // A shortened incoming range can start at a nonzero run and end partway
  // through the last visible run. Its end cannot leak into a longer redraw.
  lens(8);
  for(const count of [step*28+6,step*29]){
    g.setDrawRange(step*2,count);
    occ.apply(cam,f);
    const clipped=block.geometry;
    assert.notEqual(clipped,g);
    const expected=source.slice(step*2,step*2+count).filter((_,j)=>
      f.intersectsBox(block.userData.trim86[2+Math.floor(j/step)]));
    assert.deepEqual(clipped.index.array.slice(0,clipped.drawRange.count),expected);
    occ.restore();
    assert.equal(block.geometry,g);
    assert.deepEqual(g.drawRange,{start:step*2,count});
  }
}
{
  // Two poses share one untrimmed indexed geometry, one behind the camera.
  // A mirror pass, the deforming sluice and unready streams retain the input.
  const g=new T.SphereGeometry(1,18,16);g.computeBoundingBox();
  const profile={value:new T.Vector4(23,0,0,0)};
  const material=new T.RawShaderMaterial({name:'Relief',uniforms:{profile26:profile}});
  const [a,b]=[-10,10].map(z=>{
    const o=new T.InstancedMesh(g,material,1);
    o.setMatrixAt(0,new T.Matrix4().makeTranslation(0,2,z));
    return o;
  });
  const occ=campusOcclusion(new T.Group(),{a,b},[a,b],true,true);
  lens(0);
  occ.apply(cam,f);
  assert.ok(a.visible&&!b.visible);assert.equal(a.geometry,b.geometry);
  occ.restore();assert.ok(b.visible);
  b.layers.enable(2);occ.apply(cam,f);assert.ok(b.visible);occ.restore();
  b.layers.set(0);profile.value.set(24,0,0,-1);
  occ.apply(cam,f);assert.ok(b.visible);occ.restore();
  profile.value.set(23,0,0,0);g.userData.waiting86=true;
  occ.apply(cam,f);assert.ok(b.visible);occ.restore();
  g.userData.waiting86=false;
  b.setMatrixAt(0,new T.Matrix4().makeTranslation(0,2,-8));
  occ.apply(cam,f);assert.ok(b.visible);occ.restore();
}

// Cached wall visibility must still respond to moving cut-outs and parents.
{
  const cam=new T.PerspectiveCamera(90,2,.1,240);
  cam.position.y=3;
  cam.updateMatrixWorld();
  const f=new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  const eye={value:new T.Vector4(0,3,-5,0)};
  const finish=new T.RawShaderMaterial({side:T.DoubleSide,
    uniforms:{profile26:{value:new T.Vector4()},campus_eye26:eye}});
  const model=new T.Group(),branch=new T.Group();
  const wall=new T.Mesh(new T.PlaneGeometry(32,14),finish);
  wall.position.set(0,6,-10);branch.add(wall);model.add(branch);
  const target=new T.Mesh(new T.BoxGeometry(2,2,2),new T.MeshBasicMaterial());
  target.position.set(0,3,-24);model.add(target);
  model.updateMatrixWorld(true);
  const g=new T.BoxGeometry(3,3,3);g.computeBoundingBox();g.computeBoundingSphere();
  const mat=new T.MeshBasicMaterial({name:'Relief'});
  function single(){
    const o=new T.InstancedMesh(g,mat,1),pose=new T.Matrix4().makeTranslation(0,3,-24);
    o.setMatrixAt(0,pose);o.userData.slots=[pose];
    return o;
  }
  const a=single(),b=single(),active=[a];
  const occ=campusOcclusion(model,{a,b},active,true,true);
  function check(hidden,lens=f){
    occ.apply(cam,lens);
    assert.equal(target.visible,!hidden);
    assert.equal(a.visible,!hidden||active[0]!==a);
    assert.equal(b.visible,!hidden||active[0]!==b);
    occ.restore();
    assert.ok(target.visible&&a.visible&&b.visible);
  }
  check(true);check(true);
  active[0]=b;check(true);
  g.userData.waiting86=true;
  occ.apply(cam,f);
  assert.ok(!target.visible&&a.visible&&b.visible);
  occ.restore();
  g.userData.waiting86=false;check(true);
  branch.visible=false;check(false);
  branch.visible=true;finish.visible=false;check(false);
  finish.visible=true;check(true);
  wall.layers.disableAll();check(false);
  wall.userData.packed86=true;check(true);
  eye.value=null;check(false);
  eye.value=new T.Vector4(0,3,-11,1);check(false);
  eye.value.z=-5;eye.value.w=0;check(true);
  // The lens object stays fixed. Projection and camera state can arrive
  // independently on an overview, a cut-out or a close camera transition.
  cam.near=9.6;check(false);
  cam.near=.1;check(true);
  cam.far=9;check(false);
  cam.far=240;check(true);
  cam.matrixWorldInverse.elements[14]=11;check(false);
  cam.updateMatrixWorld();check(true);
  let show=false;
  const custom=f.clone();
  custom.intersectsObject=()=>show;
  check(false,custom);show=true;check(true,custom);
  custom.intersectsBox=box=>box.min.z!==-10;
  check(false,custom);check(true);
}

function block(Type){
  const g=new T.BufferGeometry(),runs=401,boxes=[],vertices=[];
  const ix=new Type((runs-1)*step+9);
  for(let i=0;i<runs;i++){
    const x=i===0||i===runs-1?0:i%3===0?75:i%3===1?20:-20;
    boxes.push(new T.Box3(new T.Vector3(x-.1,1,-20),new T.Vector3(x+.1,3,-20)));
    vertices.push(x,1,-20,x+.1,2,-20,x,3,-20);
    for(let j=i*step;j<Math.min(ix.length,(i+1)*step);j++)ix[j]=3*i+j%3;
  }
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setIndex(new T.BufferAttribute(ix,1));
  g.computeBoundingBox();g.computeBoundingSphere();g.setDrawRange(0,ix.length);
  const o=new T.Mesh(g,new T.MeshBasicMaterial({name:'Distant'}));
  o.userData.trim86=boxes;
  return o;
}

for(const Type of [Uint16Array,Uint32Array]){
  const model=new T.Group(),objects=[block(Type),block(Type)];
  const sources=objects.map(o=>o.geometry);
  model.add(...objects);model.updateMatrixWorld(true);
  const occ=campusOcclusion(model,{},[],true,true);
  const cam=new T.PerspectiveCamera(48,1,.09,120),f=new T.Frustum();
  const allocations=new Set(),retired=new Set();
  function frame(fov,x=0){
    cam.fov=fov;cam.position.set(x,2,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    f.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    occ.apply(cam,f);
    let upload=0;
    const result=objects.map((o,i)=>{
      const p=o.geometry,src=sources[i],a=src.index.array;
      if(p===src)return null; // fell back to the unmodified source for this frame
      assert.equal(p.attributes,src.attributes);assert(!retired.has(p));
      if(!allocations.has(p)){
        upload+=p.index.array.byteLength;
        allocations.add(p);
        p.addEventListener('dispose',()=>{
          assert.deepEqual(p.attributes,{}); // borrowed vertex buffers must survive
          assert(!retired.has(p));retired.add(p);
        });
      }else for(const r of p.index.updateRanges)upload+=r.count*a.BYTES_PER_ELEMENT;
      p.index.clearUpdateRanges();
      let k=0;
      for(let j=0;j<a.length;j+=step){
        if(!f.intersectsBox(o.userData.trim86[j/step]))continue;
        for(let h=j;h<Math.min(a.length,j+step);h++)assert.equal(p.index.array[k++],a[h]);
      }
      assert.equal(p.drawRange.count,k);
      return p;
    });
    assert(upload<=512*1024);
    occ.restore();
    objects.forEach((o,i)=>assert.equal(o.geometry,sources[i]));
    return result;
  }
  const small=frame(48);
  small.forEach((p,i)=>assert(p.index.count<sources[i].index.count/10));
  const growing=frame(100);
  assert(retired.has(small[0]));
  if(Type===Uint32Array)assert.equal(growing[1],null);
  const large=frame(100);
  assert(large.every(Boolean));assert(retired.has(small[1]));
  const repeat=frame(100);
  large.forEach((p,i)=>assert.equal(p,repeat[i]));
  frame(100,6);frame(48);
  sources[0].setIndex(sources[0].index.clone());
  frame(48);
  assert(retired.has(large[0]));
  sources.forEach(s=>s.dispose());
  assert.equal(retired.size,allocations.size);
}
console.log('PASS ordered, bounded main-camera index uploads, restoration and cache invalidation.');

// Reflections render the unmodified sheet. Only the following main-camera
// pass can suppress opted-in static leaves. Retain unknown/deformed shaders.
{
  const cam=new T.PerspectiveCamera(52,1,.09,72);
  cam.position.y=2;cam.updateMatrixWorld();
  const lens=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  const g=new T.PlaneGeometry(4,2);g.computeBoundingBox();
  const list=['Relief','Glass','Unknown'].map((name,i)=>{
    const m=new T.ShaderMaterial({name,transparent:i!==0,depthWrite:i===0});
    if(i!==2)m.userData.affine120=true;
    const o=new T.InstancedMesh(g,m,1);
    o.layers.enable(4);o.setMatrixAt(0,new T.Matrix4().makeTranslation(0,2,-120));
    return o;
  });
  const c=campusOcclusion(new T.Group(),{...list},list,true,true);
  cam.layers.set(4);c.apply(cam,lens);assert.ok(list.every(o=>o.visible));c.restore();
  cam.layers.set(0);c.apply(cam,lens);assert.deepEqual(list.map(o=>o.visible),[false,false,true]);
  c.restore();assert.ok(list.every(o=>o.visible));
  for(const o of list)o.setMatrixAt(0,new T.Matrix4().makeTranslation(0,2,-72.01));
  c.apply(cam,lens);assert.ok(list.every(o=>o.visible));c.restore();
  console.log('PASS main-camera guard, mirror draw and restore, transparent static panes and far-plane margin.');
}
