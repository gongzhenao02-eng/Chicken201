// No Git history, Web build or GL needed. Compare packed material lists to
// the exhaustive V117 sphere scan and exercise partial and shared ranges.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
const vendor=new URL('../../../dku-online/vendor/three.module.js',import.meta.url);
const hook=registerHooks({resolve(id,c,next){
  return id==='three'?{url:vendor.href,shortCircuit:true}:next(id,c);
}});
const T=await import('three');
const {spatialPasses117}=await import('../../../dku-online/src/native87/spatial117.mjs');
const {campusBatches}=await import('../../../dku-online/src/native87/blocks85.mjs');
hook.deregister();
const mat=()=>new T.RawShaderMaterial({side:T.DoubleSide,uniforms:{profile26:{value:new T.Vector4(1)}}});
const fixed=o=>{o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false;return o;};
const lens=new T.Frustum(),m=new T.Matrix4(),cam=new T.PerspectiveCamera(90,1,.1,100);
cam.updateMatrixWorld(true);
function update(){
  return lens.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
}
{
  const model=new T.Group(),groups=[new T.Group(),new T.Group()],material=mat();
  model.add(...groups);
  const sources=[];
  for(let i=0;i<217;i++){
    const g=new T.BoxGeometry(1+i%7,1+i%3,.15);g.clearGroups();
    g.computeBoundingSphere();
    const o=new T.Mesh(g,material);
    o.position.set((i*59)%143-72,(i*377)%21-8,(i*13)%86-43);
    groups[i%2].add(o);
  }
  model.updateMatrixWorld(true);
  model.traverse(o=>{
    fixed(o);
    if(o.isMesh)sources.push([o,o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld)]);
  });
  const choose=campusBatches(model),batch=model.children.at(-1).children[0];
  const original=batch.geometry.index;
  function verify(f){
    choose(f);
    let n=0;
    for(const [i,[o,sphere]] of sources.entries()){
      const yes=o.parent.visible&&o.visible&&f.intersectsSphere(sphere);
      assert.equal(o.userData.packed86,yes);
      if(yes)for(const id of o.geometry.index.array)assert.equal(original.array[n++],id+i*24);
    }
    assert.equal(batch.visible,n>0);assert.equal(batch.geometry.drawRange.count,n);
  }
  for(let i=0;i<180;i++){
    cam.rotation.y=(i%2?Math.PI:0)+i*.027;cam.updateMatrixWorld(true);
    groups[0].visible=i%3!==0;groups[1].visible=i%7!==0;
    verify(update());const version=original.version;
    verify(lens);assert.equal(original.version,version);
    groups[0].visible=!groups[0].visible;verify(lens);
    const sphere=sources[i][1];
    lens.planes[0].setComponents(2,0,0,-2*sphere.center.x-sphere.radius);
    for(let k=1;k<6;k++)lens.planes[k].setComponents(0,0,0,1e4);
    verify(lens);
  }
  verify({intersectsSphere:s=>s.center.z>-10});
  console.log('PASS 217 packed facades, 180 moving and reversed lenses, ties, parent changes and custom probe');
}
cam.rotation.y=0;cam.updateMatrixWorld();update();
const span=32*3;
function mesh(xs){
  const p=[],idx=[];
  for(const [j,x] of xs.entries()){
    p.push(x,-.2,-2,x,.2,-2,x,0,-2.001);
    for(let i=0;i<(j===xs.length-1?7:32);i++)idx.push(j*3,j*3+1,j*3+2);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);
  g.computeBoundingBox();g.computeBoundingSphere();
  const o=fixed(new T.Mesh(g,mat()));o.frustumCulled=false;o.layers.enable(2);return o;
}
{
  const model=new T.Group(),side=Array(8).fill(-9),other=Array(11).fill(10);
  const o=mesh([...side,-2,0,2,2.1,...other]),g=o.geometry;
  const far=mesh(other),nested=new T.Group();
  const a=mesh([...side,0,...other]),b=mesh([9,1,3,4]);
  b.geometry=a.geometry;
  const alpha=mesh(other),moving=mesh(other),sluice=mesh(other),unknown=mesh(other);
  alpha.material.transparent=true;moving.matrixAutoUpdate=true;
  sluice.material.uniforms.profile26.value.set(24,0,0,-1);
  unknown.material=new T.ShaderMaterial();
  const entry=mesh([...other,1,...side]);entry.geometry.setDrawRange(9,1338);
  model.add(o,far,a,b,alpha,moving,sluice,unknown,nested);nested.add(entry);
  const inst=fixed(new T.InstancedMesh(mesh([...other,1,...side]).geometry,mat(),3));
  inst.count=1;inst.frustumCulled=false;inst.setMatrixAt(0,new T.Matrix4());
  const passes=spatialPasses117(model,[inst],{inst});
  const before=Array.from(g.index.array);
  function warm(){
    for(let i=0;i<100;i++){
      let ok=false;
      passes.draw(cam,lens,()=>{ok=g.drawRange.start>0;});
      if(ok)return;
    }
    assert.fail('preparation never completed');
  }
  warm();
  const inspect=()=>{
    assert.deepEqual(g.drawRange,{start:8*span,count:4*span});
    assert.equal(far.visible,false);
    for(const keep of [a,b,alpha,moving,sluice,unknown]){
      assert(keep.visible);assert.equal(keep.geometry.drawRange.count,Infinity);
    }
    assert.deepEqual(entry.geometry.drawRange,{start:11*span,count:span});
    assert.deepEqual(inst.geometry.drawRange,{start:11*span,count:span});
  };
  for(let i=0;i<30;i++)passes.draw(cam,lens,()=>{});
  passes.draw(cam,lens,inspect);
  assert.throws(()=>passes.draw(cam,lens,()=>{inspect();throw Error('render failed');}),/render failed/);
  assert(far.visible);assert.deepEqual(g.drawRange,{start:0,count:Infinity});
  assert.deepEqual(entry.geometry.drawRange,{start:9,count:1338});
  assert.deepEqual(inst.geometry.drawRange,{start:0,count:Infinity});
  inst.count=2;passes.draw(cam,lens,()=>assert.equal(inst.geometry.drawRange.count,Infinity));
  inst.count=1;inst.setMatrixAt(0,new T.Matrix4().makeTranslation(20,0,0));
  passes.draw(cam,lens,()=>assert.equal(inst.visible,false));
  inst.setMatrixAt(0,new T.Matrix4());passes.draw(cam,lens,inspect);
  g.setDrawRange(8*span+3,6*span);
  passes.draw(cam,lens,()=>assert.deepEqual(g.drawRange,{start:8*span+3,count:4*span-3}));
  assert.deepEqual(g.drawRange,{start:8*span+3,count:6*span});
  g.setDrawRange(0,Infinity);
  o.matrixWorld.makeTranslation(-10,0,0);
  passes.draw(cam,lens,()=>assert.deepEqual(g.drawRange,{start:12*span,count:10*span+21}));
  o.matrixWorld.identity();passes.draw(cam,lens,inspect);
  nested.visible=false;
  passes.draw(cam,lens,()=>assert.deepEqual(entry.geometry.drawRange,{start:9,count:1338}));
  nested.visible=true;
  const mirror=cam.clone();mirror.layers.set(2);mirror.position.set(-9,0,0);
  mirror.updateMatrixWorld(true);
  mirror.projectionMatrix.elements[2]+=.35;
  for(let i=0;i<3;i++){
    passes.draw(mirror,null,()=>assert.deepEqual(g.drawRange,{start:0,count:8*span}));
    passes.draw(cam,lens,inspect);
  }
  assert.deepEqual(Array.from(g.index.array),before);
  g.index.array.copyWithin(0,9*span,10*span);g.index.needsUpdate=true;
  for(let i=0;i<10;i++)passes.draw(cam,lens,()=>assert.equal(g.drawRange.start,0));
  assert(passes.stats().mirrors===3);
  passes.dispose();
  assert.equal(passes.stats().bytes,0);passes.draw(cam,lens,()=>assert(far.visible));
  console.log('PASS exact edges, oblique mirror, partial tails, instance slots, shared resources, failure restoration and disposal');
}

{
  const mirror=new T.PerspectiveCamera(60,1,.1,100),model=new T.Group();
  const target=mesh(Array(14).fill(10));
  model.add(target);
  const spatial=spatialPasses117(model,[],[]);
  for(let i=0;i<4;i++){
    mirror.lookAt(0,0,-2);
    spatial.draw(mirror,null,()=>assert(!target.visible));
    mirror.lookAt(10,0,-2);
    spatial.draw(mirror,null,()=>assert(target.visible));
    assert(target.visible);
  }
  spatial.dispose();
  console.log('PASS immediate turn of a reflected camera without a clip-plane update');
}
