// Run after tools/native/build.py --v117. Use the shipped cast and real
// skinned meshes. Only HTTP, screen UI and raster decoding are simulated.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
import {outfit120,nearbyPeople120} from '../../../dku-online/src/native87/people120.mjs';
const web=new URL('../../../dku-online/',import.meta.url),built=new URL('native/',web);
const data=JSON.parse(readFileSync(new URL('pack/campus.json',built)));
const assets=new URL('npc-director/assets/',built);
const cast=JSON.parse(readFileSync(new URL('cast.json',assets)));
const ids=new Set(cast.filter(r=>r.skinned).map(row=>row.id));
const {default:portraits}=await import(new URL('npc-director/src/portrait-ids.mjs',built));
assert.equal(ids.size,43);
for(const id of ids)assert(portraits.includes(id),'missing portrait for '+id);
const targets=Object.keys(data.cast.people).filter(id=>id.startsWith('npc:')||id.startsWith('club:'));
assert.equal(targets.filter(k=>k.startsWith('npc:')).length,55);
assert.equal(targets.filter(k=>k.startsWith('club:')).length,46);
const hosts=[...Array.from('ABCDEFGH').flatMap(a=>['talk','guest'].map(r=>'hall:'+a+':'+r)),
 'court:volley','court:hoops','court:flight'];
assert.equal(new Set(hosts.map(outfit120)).size,19);
assert.notEqual(outfit120('npc:innovation-project'),outfit120('npc:indoor_Innovation_Building_424_1'));
assert.deepEqual(new Set(targets.map(outfit120)),ids);
for(const id of [...hosts,...targets])assert(ids.has(outfit120(id)),id);
for(const id of ['01-qinghe','cat-0','other','peer/test','studio-partner'])assert.equal(outfit120(id),undefined);
registerHooks({resolve(id,ctx,next){
 if(id==='three')return next(new URL('vendor/three.module.js',web).href,ctx);
 if(id.includes('/vendor/'))return next(new URL('vendor/'+id.split('/vendor/').at(-1),web).href,ctx);
 return next(id,ctx);
}});
globalThis.self=globalThis;
globalThis.document={getElementById:()=>({hidden:true,classList:{toggle(){}},style:{}})};
globalThis.matchMedia=()=>({matches:false});
globalThis.createImageBitmap=async()=>({width:256,height:256,close(){}});
const T=await import('three');
const {GLTFLoader}=await import(new URL('vendor/GLTFLoader.js',web));
const {npcActors}=await import(new URL('src/native/npc-director/actors.mjs',web));
const {roleItems120}=await import(new URL('src/native87/role-items120.mjs',web));
const get=globalThis.fetch;
globalThis.fetch=async href=>{
 if(String(href?.url||href).startsWith('blob:'))return get(href);
 assert.match(String(href),/gestures\.json$/);
 return Response.json(JSON.parse(readFileSync(new URL('gestures.json',assets))));
};
const loads=new Map();
let release,block='',broken='';
GLTFLoader.prototype.loadAsync=async function(href){
 const path=href.split('/assets/').at(-1);
 loads.set(path,(loads.get(path)||0)+1);
 if(path===block)await new Promise(ok=>{release=ok;});
 if(path===broken)throw Error('simulated unavailable rig');
 const bytes=readFileSync(new URL(path,assets));
 return this.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
};
const world=new T.Scene(),cam=new T.PerspectiveCamera();
const s={prefs:{quality:'high'},scene:'campus',data,world:()=>[0,0],travel:{vx:0,vz:0}};
const people=new Map(),select=nearbyPeople120(s,{people},T);
const actor=(id,x=1)=>{
 const o={id,pivot:new T.Group(),mesh:new T.Group()};
 o.pivot.position.set(x,0,0);people.set(id,o);return o;
};
const records=[],director={all:()=>records,get:id=>records.find(r=>r.n.id===id)};
const api=npcActors({world,s,director,ground:()=>0,cast,canvas:{},
 decorate:(rec,scene,root)=>roleItems120(rec,scene,root,()=>new T.MeshBasicMaterial())});
let poses=[],guide=false,witness=null;
const draw=()=>api.update(cam,1/30,{show:guide,witness,locals:select(0,0,null,poses)});
const named=key=>world.getObjectByName(key);
const diagnostic=()=>JSON.stringify(api.diagnostics());
const until=async fn=>{
 const stop=performance.now()+15000;
 while(!fn()){
  if(performance.now()>stop)assert.fail(diagnostic());
  await wait(5);draw();
 }
};
const station=(key,height=1.72)=>({key,meshes:[new T.Group(),new T.Group()],position:new T.Vector3(.25,.75,1),yaw:-1,height});
const posed=key=>named(key)?.visible;
const skin=node=>{
 let mesh;node.traverse(o=>{if(!mesh&&o.isSkinnedMesh)mesh=o;});return mesh;
};
for(let i=0;i<10;i++)actor(targets[i],i+1);
s.focus=targets[9];
assert.equal(select(0,0).length,6);assert.equal(select(0,0)[0].n.id,s.focus);
s.prefs.quality='mobile';assert.equal(select(0,0).length,3);
s.prefs.quality='high';s.focus='';people.clear();
const post=actor('npc:library-librarian'),lane=actor('ambient/1',2);
lane.last='walk';lane.id='club:acg';
const original=JSON.stringify(data.targets[post.id]);
guide=true;
records.push({n:{id:'guide',cast:'denim-jacket'},scene:'campus',frame:{position:[1,0,1],moving:false,heading:0}});
draw();assert(post.mesh.visible&&lane.mesh.visible,'stand-ins remain during decode');
await until(()=>posed(post.id)&&posed('ambient/1')&&api.diagnostics().loaded===1);
assert(!post.mesh.visible&&!lane.mesh.visible);
assert.equal(loads.get('models/denim-jacket.glb'),1,'one template shared by a guide, resident and walker');
const stationary=skin(named(post.id)),moving=skin(named('ambient/1'));
assert.equal(stationary.geometry,moving.geometry);assert.notEqual(stationary.skeleton,moving.skeleton);
const bone=moving.skeleton.bones.find(b=>b.name==='L_Upperarm'),before=bone.quaternion.clone();
for(let i=0;i<18;i++){lane.pivot.position.x+=.045;draw();}
assert(before.angleTo(bone.quaternion)>.015,'walk should animate');
assert.equal(JSON.stringify(data.targets[post.id]),original);
lane.ride=true;draw();assert(lane.mesh.visible&&!named('ambient/1'));
lane.ride=false;lane.rain=true;draw();assert(lane.mesh.visible);
lane.rain=false;lane.last='run';await until(()=>posed('ambient/1'));assert.equal(named('ambient/1').userData.cast,'nacre');
post.pivot.position.x=90;draw();assert(post.mesh.visible&&!named(post.id));
people.clear();guide=false;draw();assert(lane.mesh.visible);
for(const key of hosts){
 const rec=station(key);poses=[rec];draw();
 await until(()=>posed(key));
 assert(rec.meshes.every(m=>!m.visible));assert(skin(named(key)));
 assert.equal(named(key).position.y,.75);assert.equal(named(key).userData.cast,outfit120(key));
 if(/^hall:[ABEGH]:talk$/.test(key)){
  const head=named(key).getObjectByName('Head');
  assert(head.children.some(c=>c.isMesh&&!c.isSkinnedMesh),'headwear must follow '+key);
 }
 for(let i=0;i<8;i++)draw();
 named(key).updateMatrixWorld(true);
 named(key).traverse(n=>assert(n.matrixWorld.elements.every(Number.isFinite),key));
 poses=[];draw();assert(rec.meshes.every(m=>m.visible));assert(!named(key));
 assert(api.diagnostics().idleBytes<=32*1024*1024);
}
// Enter a new floor before the late upload can finish. A stale completion
// must not hide the stand-in or attach to another host with the same name.
block='models/sirocco.glb';
const late=station('hall:F:talk');poses=[late];draw();assert(release);
poses=[];draw();release();await wait(20);assert(!named(late.key)&&late.meshes.every(m=>m.visible));
broken='models/lin.glb';
const fail=station('hall:A:guest'),warn=console.warn,errors=[];
try{
 console.warn=(...args)=>errors.push(args.join(' '));poses=[fail];draw();await until(()=>api.diagnostics().localFailed===1);
 for(let i=0;i<12;i++)draw();
 assert.equal(errors.length,1);assert(fail.meshes.every(m=>m.visible)&&!posed(fail.key));
}finally{console.warn=warn;}
poses=[];draw();broken='';poses=[fail];guide=true;witness={n:{id:'case120-0',cast:'sol'},scene:'campus',frame:{position:[2,0,3],heading:1}};
// A nearby patrol may remain cached inside its 39 m hysteresis band.
const patrols=named('Local campus guides');
await until(()=>posed(fail.key)&&patrols.children.some(n=>n.visible&&skin(n)?.geometry!==stationary.geometry));
assert.equal(patrols.children.filter(n=>n.visible).length,1);
assert(!fail.meshes[0].visible);
// Exercise a real role binding for every outfit, including event-only ones.
poses=[];guide=false;witness=null;block='';draw();
assert(fail.meshes[0].visible);
for(const id of ids){
 const key=targets.find(key=>outfit120(key)===id);
 const original=actor(key);
 await until(()=>posed(key));
 assert(!original.mesh.visible&&skin(named(key)),id);
 assert.equal(named(key).userData.cast,id);
 assert.equal(api.diagnostics().localFailed,0);
 people.clear();draw();
 assert(original.mesh.visible&&!named(key));
}
poses=[fail];await until(()=>posed(fail.key));
api.dispose();assert(fail.meshes.every(m=>m.visible));assert.equal(world.children.length,0);
assert.equal(api.diagnostics().templates,0);
console.log('PASS 43 mapped rigs, 55 regular NPCs, 46 club roles, 19 indoor hosts, walk/run, shared templates, independent skeletons, witness coexistence, failed load, late cancellation and disposal');
