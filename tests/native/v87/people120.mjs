// Run after tools/native/build.py --v118. Use the shipped cast and real
// skinned meshes. Only HTTP, screen UI and raster decoding are simulated.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
import {outfit120,nearbyPeople120,fadeDyes122,actorPass122} from '../../../dku-online/src/native87/people120.mjs';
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
{
 // One program for an RGBA-skinned actor, another for the rigid bicycle.
 // The preview must own separate pins, not a live rider's fading opacity.
 const dye=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
 dye.onBeforeCompile=shader=>{shader.uniforms.irisFill={value:.185};};
 const fades=fadeDyes122(T,dye);
 const geometry=new T.BufferGeometry(),preview=new T.Group(),repeat=new T.Group();
 geometry.setAttribute('color',new T.Float32BufferAttribute([1,1,1,1],4));
 fades.preview(preview,geometry);fades.preview(repeat,geometry);
 const [rider,bike]=preview.children,pins=preview.children.map(o=>o.material);
 assert.equal(preview.children.length,2);
 assert(rider.isSkinnedMesh&&bike.isMesh&&!bike.isSkinnedMesh);
 assert.notEqual(pins[0],pins[1]);
 const actor=fades.create();actor.opacity=.25;
 let released=0;
 for(const [i,m] of pins.entries()){
   assert.equal(m,repeat.children[i].material);
   assert.equal(preview.children[i].geometry,geometry);
   assert.notEqual(m,actor);assert.equal(m.opacity,1);assert(m.alphaHash&&actor.alphaHash);
   assert.equal(m.customProgramCacheKey(),actor.customProgramCacheKey());
   assert.equal(m.onBeforeCompile,dye.onBeforeCompile);
   assert.equal(m.side,T.DoubleSide);assert(m.vertexColors&&!m.toneMapped);
   m.addEventListener('dispose',()=>released++);
 }
 geometry.addEventListener('dispose',()=>assert.fail('borrowed geometry'));
 dye.addEventListener('dispose',()=>assert.fail('shared fabric'));
 assert(!dye.alphaHash);
 // Use real Three bind matrices. An attached bind would undo the hidden
 // group's translation, allowing a warmup copy to appear at the origin.
 const root=new T.Group(),source=new T.SkinnedMesh(geometry,dye);
 const joint=new T.Bone(),frameGeometry=new T.BoxGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute([0,1,0],3));
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute([0,0,0,0],4));
 geometry.setAttribute('skinWeight',new T.Float32BufferAttribute([1,0,0,0],4));
 source.bind(new T.Skeleton([joint]),new T.Matrix4());
 const pass=actorPass122(T,fades,source,frameGeometry,source,dye);
 root.add(pass.group);root.updateMatrixWorld();
 assert.equal(pass.group.children.length,3);
 assert.equal(pass.group.children[1].geometry,frameGeometry);
 assert.equal(pass.group.children[0].material,pins[0]);
 assert.equal(pass.group.children[1].material,pins[1]);
 assert.equal(pass.group.children[2].material,dye);
 let textures=0;
 for(const m of pass.group.children){
   assert(!m.frustumCulled);
   if(!m.isSkinnedMesh)continue;
   assert.notEqual(m.skeleton,source.skeleton);
   assert.equal(m.bindMode,T.DetachedBindMode);
   assert(m.localToWorld(m.getVertexPosition(0,new T.Vector3())).y<-90000);
   m.skeleton.computeBoneTexture();
   m.skeleton.boneTexture.addEventListener('dispose',()=>textures++);
 }
 assert.equal(source.skeleton.boneTexture,null);
 assert.equal(source.getVertexPosition(0,new T.Vector3()).y,1);
 pass.dispose();pass.dispose();
 assert.equal(textures,2);assert.equal(released,0);
 assert.equal(root.children.length,0);assert.equal(pass.group.children.length,0);
 frameGeometry.dispose();source.skeleton.dispose();
 actor.dispose();assert.equal(released,0);
 fades.dispose();fades.dispose();assert.equal(released,2);
}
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
assert.equal(select(0,0).length,10);assert.equal(select(0,0).filter(r=>r.detail).length,6);assert.equal(select(0,0)[0].n.id,s.focus);
s.prefs.quality='mobile';assert.equal(select(0,0).length,10);assert.equal(select(0,0).filter(r=>r.detail).length,3);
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
lane.ride=false;lane.rain=true;draw();await until(()=>posed('ambient/1'));assert(!lane.mesh.visible);
lane.rain=false;lane.last='run';await until(()=>posed('ambient/1'));assert.equal(named('ambient/1').userData.cast,'denim-jacket','running cannot change an outfit');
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

// The shipped path uses a compact lease even for far-off neighbours.
// Exercise both directions with all 43 real rigs. Geometry may change,
// but the outfit, rig, bone state, holder and contact props must not.
{
 const coupled=npcActors({world,s,director,ground:()=>0,cast,canvas:{},previews122:true,
  decorate:(rec,scene,root)=>roleItems120(rec,scene,root,()=>new T.MeshBasicMaterial())});
 const tick=(arriving=true)=>coupled.update(cam,1/60,{show:false,arriving,locals:select(0,0)});
 async function settled(condition){
  const until=performance.now()+8000;
  while(!condition()){
   if(performance.now()>until)assert.fail(JSON.stringify(coupled.diagnostics()));
   tick();await wait(3);
  }
 }
 const amounts=[0,0];
 people.clear();s.prefs.quality='dynamic';s.focus='';
 for(const id of ids){
  const key=targets.find(key=>outfit120(key)===id);
  const stand=actor(key,38);
  await settled(()=>posed(key));
  const root=named(key),body=skin(root),rig=body.skeleton,coarse=body.geometry;
  assert.equal(root.userData.lod,'compact');assert.equal(root.userData.cast,id);
  assert(!stand.mesh.visible);
  stand.pivot.position.x=2;
  await settled(()=>root.userData.lod==='full');
  const full=body.geometry;
  assert.equal(body.skeleton,rig);assert.equal(skin(named(key)),body);
  assert(full.index.count>coarse.index.count,id);amounts[0]+=coarse.index.count/3;amounts[1]+=full.index.count/3;
  // Only compare neutral bind dimensions, not the sum of all possible
  // expression displacements in BufferGeometry.computeBoundingBox().
  const ext=g=>new T.Box3().setFromBufferAttribute(g.attributes.position).getSize(new T.Vector3());
  assert(ext(coarse).distanceTo(ext(full))/ext(full).length()<.035,id+' size');
  const bind=(g,i)=>['position','skinIndex','skinWeight'].flatMap(k=>{
   const a=g.attributes[k];
   return Array.from({length:a.itemSize},(_,j)=>Math.round(a.getComponent(i,j)*1e4));
  }).join(',');
  const originals=new Set(Array.from({length:full.attributes.position.count},(_,i)=>bind(full,i)));
  for(let i=0;i<coarse.attributes.position.count;i+=43)assert(originals.has(bind(coarse,i)),id+' bind weights');
  stand.pivot.position.x=39;
  for(let i=0;i<50;i++){tick();assert.equal(named(key),root);assert.equal(stand.mesh.visible,false);}
  assert.equal(root.userData.lod,'compact');assert.equal(body.geometry,coarse);
  assert.equal(body.skeleton,rig);assert.equal(coupled.diagnostics().localFailed,0);
  people.clear();tick();assert(stand.mesh.visible);
 }
 // A conservative draw sphere intersects a screen edge before the
 // smaller sphere used for fine geometry. Never show the other outfit
 // inside that margin. Finish decoding while facing the other way.
 const edge=actor('ambient/25',3.61);
 edge.pivot.visible=false;edge.last='walk';edge.id='club:ai';
 await settled(()=>coupled.diagnostics().continuity.some(x=>x.id==='ambient/25'&&x.loaded));
 const clip={intersectsSphere:()=>false};
 edge.pivot.visible=true;
 coupled.update(cam,1/60,{show:false,locals:select(0,0,clip)});
 assert(!edge.mesh.visible&&posed('ambient/25'));
 const jacket=named('ambient/25');
 assert.equal(jacket.userData.cast,'denim-jacket');
 for(let i=0;i<30;i++){
  edge.pivot.visible=i%3!==0;
  coupled.update(cam,1/60,{show:false,locals:select(0,0,i%2?clip:null)});
  assert.equal(jacket.visible,edge.pivot.visible);
  assert.equal(edge.mesh.visible,false);
 }
 people.clear();tick();
 const runner=actor('ambient/44',3);
 runner.last='run';release=undefined;block='models/echo.glb';
 await settled(()=>posed('ambient/44')&&release);
 const obj=named('ambient/44'),same=skin(obj).skeleton;
 for(let i=0;i<40;i++){
  runner.last=i%2?'stretchUp':'run';tick(false);
  assert(obj.visible);assert.equal(obj.userData.lod,'compact');assert.equal(obj.userData.cast,'echo');
  assert(!runner.mesh.visible);
 }
 release();block='';
 await settled(()=>obj.userData.lod==='full');
 assert.equal(skin(obj).skeleton,same);
 people.clear();tick();coupled.dispose();assert.equal(coupled.diagnostics().templates,0);
 assert.equal(world.children.length,0);
 console.log('PASS shared outfit/skeleton up+down for 43 roles, delayed full body, triangles',amounts);
}
// A damaged image may leave the GLB geometry intact. Simulate the
// decoder rejecting the full atlas after the compact body is on screen.
// The pose, outfit and original image must survive until a later retry.
{
 people.clear();
 const actors=npcActors({world,s,director,ground:()=>0,cast,canvas:{},previews122:true});
 const draw=()=>actors.update(cam,1/60,{show:false,arriving:true,locals:select(0,0)});
 const ready=async condition=>{
  const end=performance.now()+8000;
  while(!condition()){
   if(performance.now()>end)assert.fail(JSON.stringify(actors.diagnostics()));
   draw();await wait(3);
  }
 };
 const id='ambient/44',proxy=actor(id,38);
 await ready(()=>posed(id));
 const group=named(id),mesh=skin(group),map=mesh.material.map,coarse=mesh.geometry;
 assert(map?.image&&group.userData.lod==='compact');
 const decode=globalThis.createImageBitmap;
 let failures=0;
 try{
  globalThis.createImageBitmap=async blob=>{
   assert.equal(blob.type,'image/jpeg');failures++;
   throw Error('deliberate decode failure');
  };
  proxy.pivot.position.x=2;
  await ready(()=>actors.diagnostics().continuity.some(x=>x.id===id&&x.fineFailed));
  assert(failures>0);
  for(let n=0;n<60;n++){
   draw();assert.equal(named(id),group);assert(posed(id));assert(!proxy.mesh.visible);
   assert.equal(mesh.material.map,map);assert.equal(mesh.geometry,coarse);
   assert.equal(group.userData.lod,'compact');
  }
 }finally{globalThis.createImageBitmap=decode;}
 people.clear();draw();
 const next=actor(id,2);
 await ready(()=>posed(id)&&named(id).userData.lod==='full');
 assert(skin(named(id)).material.map?.image);assert(!next.mesh.visible);
 people.clear();draw();actors.dispose();
 assert.equal(world.children.length,0);
 console.log('PASS rejected full atlas retained the same compact body for 60 frames, next lease recovered');
}
// A room has at most two fixed residents. A third-person camera, or the
// uninterrupted length of the badminton hall, can see past the old
// 24/33 m admission radius. Crossing it must never reveal the box proxy.
{
 people.clear();
 const housed=npcActors({world,s,director,ground:()=>0,cast,canvas:{},previews122:true});
 let tenants=[];
 const shown={intersectsSphere:()=>true},away={intersectsSphere:()=>false};
 const frame=(x=0,view=shown,arriving=false)=>{
  const locals=select(x,0,view,tenants);
  housed.update(cam,1/60,{show:false,arriving,locals});
 };
 const done=async(test,advance)=>{
  const end=performance.now()+10000;
  while(!test()){
   if(performance.now()>end)assert.fail(JSON.stringify(housed.diagnostics()));
   await wait(5);advance();
  }
 };
 for(const quality of ['dynamic','low']){
  s.prefs.quality=quality;
  tenants=['court:flight','court:hoops'].map(k=>station(k));
  const boundary=quality==='low'?24:33;
  await done(()=>tenants.every(t=>posed(t.key)),()=>frame(0,shown,true));
  const models=tenants.map(t=>named(t.key));
  for(const x of [1,boundary-.4,boundary+1,56,92,boundary+1,boundary-.4,1]){
   for(let i=0;i<45;i++)frame(x);
   for(const [n,t] of tenants.entries()){
    assert(posed(t.key),quality+' '+t.key+' missing at '+x+'m');
    assert.equal(named(t.key),models[n]);
    assert.equal(models[n].userData.cast,outfit120(t.key));
    assert(t.meshes.every(m=>!m.visible));
   }
  }
  const prev=tenants;tenants=[];frame();
  assert(prev.every(t=>!named(t.key)&&t.meshes.every(m=>m.visible)));
 }
 const late=station('hall:B:guest');tenants=[late];
 block='previews122/nacre.glb';release=null;
 frame(1,shown,true);assert(release&&housed.awaiting122);
 frame(1);release();block='';
 await done(()=>housed.diagnostics().continuity.some(t=>t.id===late.key&&t.loaded),()=>frame(1));
 for(let i=0;i<60;i++){
  frame(1);assert(!posed(late.key)&&late.meshes.every(m=>m.visible),'in-view load must keep the currently visible resident');
 }
 // A hairline frustum change does not suffice. Let a clear turn hide
 // the whole actor before the detailed body can take over.
 frame(1,away);frame(1);
 assert(!posed(late.key)&&late.meshes.every(m=>m.visible));
 for(let i=0;i<24;i++)frame(1,away);
 frame(1);assert(posed(late.key)&&late.meshes.every(m=>!m.visible));
 assert.equal(named(late.key).userData.cast,'nacre');
 housed.dispose();assert.equal(housed.diagnostics().templates,0);
 assert.equal(world.children.length,0);
 console.log('PASS long indoor sight lines and late resident delivery');
}
// A moving scheduled NPC can still be decoding after the room has become
// interactive. Its very first visible draw must not be an opaque pop.
{
 records.length=0;
 records.push({n:{id:'deferred-host',cast:'lin'},scene:'campus',frame:{position:[0,0,-8],moving:false,heading:0}});
 const late=npcActors({world,s,director,ground:()=>0,cast,canvas:{},previews122:true});
 const render=()=>late.update(cam,1/60,{show:true,arriving:false});
 const appearance=()=>{
  const layer=named('Local campus guides'),actor=layer.children.find(x=>x.visible);
  return actor&&skin(actor)?.material.opacity;
 };
 block='models/lin.glb';release=null;
 render();assert(release);
 for(let i=0;i<60;i++){render();assert.equal(appearance(),undefined);}
 release();block='';
 const stop=performance.now()+10000;
 while(appearance()===undefined){
  assert(performance.now()<stop);
  await wait(3);render();
 }
 const samples=[appearance()];
 for(let i=0;i<30;i++){render();samples.push(appearance());}
 assert(samples[0]>=0&&samples[0]<.15,'sudden first appearance '+samples[0]);
 assert.equal(samples.at(-1),1);
 for(let i=1;i<samples.length;i++)assert(samples[i]>=samples[i-1]&&samples[i]-samples[i-1]<.18);
 records.length=0;late.dispose();assert.equal(world.children.length,0);
 console.log('PASS late scheduled NPC, first and final coverage',samples[0],samples.at(-1));
}
