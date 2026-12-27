// Only an already-visible, large, opaque, non-perforated entry should be
// touched. Force fallback configurations and check all uniform transitions.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from '../../../dku-online/vendor/three.module.js';
registerHooks({resolve(id,ctx,next){
  if(id==='three')return {url:new URL('../../../dku-online/vendor/three.module.js',import.meta.url).href,shortCircuit:true};
  return next(id,ctx);
}});
const {depthSurface,depthProgram}=await import('../../../dku-online/src/native87/depth105.mjs');
const source='bool bankOpening(vec2 p){return p.x>4.;}\nvoid main(){\n if(bankOpening(coord26.xz))discard;\n    vec3 dye=pigment26;\n}';
assert.equal(depthProgram('void main(){}'),null);
assert.match(depthProgram(source),/if\(bankOpening\(coord26.xz\)\)discard;/);
assert.match(depthProgram(source),/sight26\.z>-.04/);
assert(!depthProgram(source).includes('pigment26'));
const world=new T.Scene(),cam=new T.PerspectiveCamera(),eye={value:new T.Vector4()};
const opaque=[],calls=[];
const r={renderLists:{get:()=>({opaque})},getRenderTarget:()=>null,domElement:{width:1920,height:1080},
  renderBufferDirect(camera,scene,g,m,o,group){
    assert.equal(scene,world);assert.equal(camera,cam);assert.equal(m.colorWrite,false);
    if(m.isMeshDepthMaterial){
      assert.equal(m.side,T.DoubleSide);
      assert(o.modelViewMatrix.equals(new T.Matrix4().multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld)));
      calls.push(['road',false,o.name]);
    }else calls.push([m.uniforms.profile26.value.x,m.uniforms.instanced26.value,o.name]);
  }};
const create=()=>depthSurface(world,r,'campus',source,eye,[]);
Object.defineProperty(globalThis,'navigator',{value:{userAgent:'Windows'},configurable:true});
globalThis.matchMedia=()=>({matches:true});
assert.equal(create(),null);
globalThis.matchMedia=()=>({matches:false});
const first=create();
assert(first&&!first.visible);
const draw=()=>first.onBeforeRender(r,world,cam);
function add(k,name,flags={},distance=2,instance=false){
  const m=new T.RawShaderMaterial({vertexShader:'campus',uniforms:{profile26:{value:new T.Vector4(k)}},
    side:T.DoubleSide,...flags});
  const g=new T.BoxGeometry(2,2,2);
  const o=instance?new T.InstancedMesh(g,m,1):new T.Mesh(g,m);
  o.name=name;
  if(instance)o.userData.slots=[new T.Matrix4().makeTranslation(0,0,-distance)];
  else o.matrixWorld.makeTranslation(0,0,-distance);
  opaque.push({object:o,material:m,geometry:g,group:null});
  return o;
}
opaque.push({object:first,material:first.material,geometry:first.geometry});
add(24,'close');add(38,'instanced',{},4,true);add(24,'far',{},45,true);
add(29,'mesh holes');add(22,'mixed');add(38,'window',{transparent:true});
add(1,'reflection').layers.set(2);add(1,'invisible',{colorWrite:false});
add(24,'stadium',{defines:{SPORTS_WINDOW:1}});add(1,'soil');
add(1,'empty').geometry.setDrawRange(0,0);
expect(['close','instanced','soil']);calls.length=0;
add(59,'large');
draw();draw();
const expected=[[24,false,'close'],[38,true,'instanced'],[1,false,'soil'],[59,false,'large']];
assert.deepEqual(calls,[...expected,...expected]);
const sample=first.userData.sample;
add(16,'gate');add(18,'decal');add(35,'paving');add(0,'bank');add(11,'bank two');
function expect(names){
  calls.length=0;draw();
  assert.deepEqual(calls.map(x=>x[2]),names);
}
function road(name,flags={},eligible=true){
  const m=new T.MeshLambertMaterial({side:T.DoubleSide,...flags});
  const g=new T.BoxGeometry(),o=new T.Mesh(g,m);o.name=name;
  o.matrixWorld.makeTranslation(2,3,-4);
  if(eligible)o.userData.pavingBounds=new T.Box3().setFromCenterAndSize(
    new T.Vector3(2,3,-4),new T.Vector3(1,1,1));
  opaque.push({object:o,material:m,geometry:g,group:null});
  return o;
}
road('far').userData.pavingBounds.translate(new T.Vector3(0,0,-42));
road('ring');road('road alpha',{alphaTest:.2});road('other materials',{},false);
road('decal',{polygonOffset:true});road('road map',{map:new T.Texture()});
road('reflection only').layers.set(2);road('custom clip',{clippingPlanes:[new T.Plane()]});
const basic=expected.map(x=>x[2]);
const wide=['ring','close','instanced','large','soil','gate','paving'];
const original=opaque.map(item=>item.object.id);
for(let i=0;i<400;i++)sample(1/60);
sample(.08);sample(.12);sample(0);
expect(basic);
for(let i=0;i<18;i++)sample(1/40);
expect(wide);
assert.deepEqual(opaque.map(item=>item.object.id),original,'colour list changed');
// Exercise a failure while collecting (a road draw) and while replaying
// the deferred set. The next frame must not inherit stale work.
const render=r.renderBufferDirect;
for(const name of ['ring','instanced','paving']){
  r.renderBufferDirect=(...args)=>{
    if(args[4].name===name)throw Error('test frame');
    return render.apply(r,args);
  };
  assert.throws(draw,/test frame/);
  r.renderBufferDirect=render;
  expect(wide);
}
world.overrideMaterial=new T.MeshBasicMaterial();expect([]);world.overrideMaterial=null;
assert.deepEqual(opaque.map(item=>item.object.id),original,'original ordering lost');
for(let i=0;i<300;i++)sample(1/60);
expect(wide);
for(let i=0;i<300;i++)sample(1/120);
expect(basic);
r.getRenderTarget=()=>({});expect([]);
console.log('PASS matching depth masks, visibility, uniform reuse and mirror exclusion');
