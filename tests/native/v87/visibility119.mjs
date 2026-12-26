// node tests/native/v87/visibility119.mjs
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
    for(let j=0;j<3;j++){trim(f);survey(f);}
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
  const first=check(0),versions=first.map(i=>i.version);
  check(0).forEach((i,j)=>{assert.equal(i,first[j]);assert.equal(i.version,versions[j]);});
  check(3).forEach((i,j)=>{assert.equal(i,first[j]);assert.ok(i.version>versions[j]);});
  check(-3).forEach(i=>assert.equal(i.updateRanges.length,1));
  cam.layers.set(2);
  occ.apply(cam,f);
  objects.forEach((o,i)=>assert.equal(o.geometry,original[i]));
  occ.restore();cam.layers.set(0);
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
console.log('V119 primary camera preserves approved source indices and restores both geometry types.');
