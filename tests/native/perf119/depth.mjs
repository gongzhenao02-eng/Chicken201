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
    calls.push([m.uniforms.profile26.value.x,m.uniforms.instanced26.value,o.name]);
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
draw();assert(!calls.length);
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
const basic=expected.map(x=>x[2]),wide=[...basic,'gate','paving'];
for(let i=0;i<400;i++)sample(1/60);
sample(.08);sample(.12);sample(0);
expect(basic);
for(let i=0;i<18;i++)sample(1/40);
expect(wide);
for(let i=0;i<300;i++)sample(1/60);
expect(wide);
for(let i=0;i<300;i++)sample(1/120);
expect(basic);
r.getRenderTarget=()=>({});expect([]);
console.log('PASS matching depth masks, visibility, uniform reuse and mirror exclusion');
