// node tests/native/v87/visibility118.mjs
// Idle-frame equivalence and invalidation checks. Build web modules first. No GPU needed.
import assert from 'node:assert/strict';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import {readFileSync} from 'node:fs';
import {warmLeaves117} from '../../../dku-online/src/native87/leaf117.mjs';
const base=new URL('../../../dku-online/',import.meta.url);
registerHooks({resolve(id,ctx,next){
  return id==='three'?{url:new URL('vendor/three.module.js',base).href,shortCircuit:true}:next(id,ctx);
}});
const T=await import('three');
const {campusBatches}=await import('../../../dku-online/src/native87/blocks85.mjs');
const {campusOcclusion}=await import('../../../dku-online/src/native87/occlusion86.mjs');

const cam=new T.PerspectiveCamera(90,2,.1,240);
cam.position.y=3;
cam.updateMatrixWorld();
const f=new T.Frustum().setFromProjectionMatrix(
  new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
const eye={value:new T.Vector4(0,3,-5,0)};
const finish=new T.RawShaderMaterial({side:T.DoubleSide,
  uniforms:{profile26:{value:new T.Vector4()},campus_eye26:eye}});

{
  // Swap two equal-sized sources at a fixed eye. A total count comparison
  // cannot detect this change. Reparent a third, then hide its new ancestor.
  const model=new T.Group(),branch=new T.Group(),g=new T.BoxGeometry();
  g.clearGroups();
  model.add(branch);
  const [a,b,c]=[0,1,2].map(x=>{
    const o=new T.Mesh(g,finish);
    model.add(o);o.position.set(x,3,-8);
    return o;
  });
  model.updateMatrixWorld(true);
  model.traverse(o=>{o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false;});
  const select=campusBatches(model);
  const pack=model.children.at(-1).children[0],index=pack.geometry.index;
  b.visible=false;
  select(f);
  const first=index.version;
  pack.visible=false;
  pack.geometry.setDrawRange(0,0);
  select(f);
  assert.ok(pack.visible);
  assert.equal(pack.geometry.drawRange.count,g.index.count*2);
  assert.equal(index.version,first);
  a.visible=false;b.visible=true;
  select(f);
  assert.equal(index.version,first+1);
  assert.equal(index.array[0],g.index.array[0]+g.attributes.position.count);
  branch.add(c);branch.visible=false;
  select(f);
  assert.equal(c.userData.packed86,false);
  assert.equal(pack.geometry.drawRange.count,g.index.count);
}

{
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
  const occ=campusOcclusion(model,{a,b},active,true);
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

{
  // A stationary camera can switch between software walking, normal
  // rendering and a photo. Use actual authored LOD names with tiny meshes.
  const source=readFileSync(new URL('src/native87/iris.ts',base),'utf8');
  const code=stripTypeScriptTypes(source).replace(/from '\.\/([^']+)'/g,(_,s)=>
    "from '"+new URL('native/'+s,base).href+"'");
  const {court,architecture}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
  const model=new T.Group();
  const map=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());
  map.userData.name='DKU South Gate | raised stainless continents, Pacific-centred';
  map.position.set(0,3,-57);model.add(map);
  const cull=architecture(model);
  function detail(walk,distance){
    const eye=new T.Vector3(0,3,-57+distance);
    cull(0,3,0,6,6,0,1,0,1,f,eye,.84,walk);
    return map.visible;
  }
  assert(detail(false,57));assert(!detail(true,57));
  assert(detail(false,57));assert(!detail(true,57));
  assert(detail(true,20));assert(detail(true,33));assert(!detail(true,44));
  assert(!detail(true,33));assert(detail(true,20));
  const names=['canopy3','distant3','horizon3','ridge3','bare3','farbare3','ridgebare3',
    'fw63Library','fw67DomeHedge','fwGrate','fw80GalleryBed','parasol','bicycle','saffron'];
  const children=names.map(name=>{
    const geometry=new T.BoxGeometry(1,2,name==='fw80GalleryBed'?70:1);
    geometry.computeBoundingBox();
    return {name,geometry};
  });
  const positions=(...depths)=>depths.map(z=>[310,0,-z,1,0]);
  const data={iris:{campus:{
    fw63Library:positions(15,55,112),fw67DomeHedge:positions(15,55),
    fwGrate:positions(15,39),fw80GalleryBed:positions(48),canopy3:positions(15,35,55,112)
  }}};
  const file=readFileSync(new URL('native/pack/leaf-mask117.bin',base));
  const draw=await court(new T.Scene(),data,{}, {children},warmLeaves117(async()=>new Response(file)));
  const aim=new T.Vector3(310,1,0),b=draw.courtBatches;
  const state={prefs:{quality:'high'},scene:'campus'};
  const weather={scale:1,wind:1,mode:'neutral',air:{clock:0,sky:[0,0],season:1}};
  function render(walk,sight=false,closeup=false){
    weather.walk118=walk;state.sight=sight;state.closeup=closeup;
    draw(state,{},aim,8,8,0,.016,weather,0,aim,5.35);
    return ['fw63Library','fw67DomeHedge','fwGrate','fw80GalleryBed',
      'canopy3','distant3','horizon3','ridge3'].map(name=>b[name].count);
  }
  const full=render(false);
  assert.deepEqual(full,[3,2,2,1,1,2,1,0]);
  const software=render(true);
  assert.deepEqual(software,[2,1,1,1,1,0,1,1]);
  assert.deepEqual(render(true),software);
  assert.deepEqual(render(true,true),full);
  assert.deepEqual(render(true),software);
  assert.deepEqual(render(true,false,true),full);
  assert.deepEqual(render(true),software);
  assert.deepEqual(render(false),full);
}
console.log('V118 visibility passed: live batches, wall clips, software walk bounds, LOD transitions and full photo restoration.');
