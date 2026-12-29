// Run after tools/native/build.py. Test shipped modules and assets with the
// project's GLTFLoader and a real Three.js scene, without a browser or GPU.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {profile,extendStyles} from '../../dku-online/native/student-profile.mjs';
import {presence,remember,readPresence} from '../../dku-online/native/student-presence.mjs';
import {stairStrip,treadHeight} from '../../dku-online/native/student-treads.mjs';
import {installAB} from '../../dku-online/native/ab/building.mjs';
import {Motion} from '../../dku-online/native/motion.mjs';

const root=new URL('../../dku-online/native/',import.meta.url);
const read=name=>readFileSync(new URL(name,root));
const {files}=JSON.parse(readFileSync(new URL('../../build/native/static.json',import.meta.url)));
for(const name of ['student.mjs','student-motion.mjs','student-profile.mjs','student-ik.mjs',
    'student-material.mjs','student-contact.mjs','student-peers.mjs','student-presence.mjs',
    'student-seat.mjs','student-treads.mjs','pack/student.bin','pack/student-wardrobe.bin',
    'pack/student-motion.json','pack/student-license.txt','lab/index.html','lab/workbench.mjs',
    'lab/stage.mjs','lab/style.css','../vendor/OrbitControls.js']){
  assert.equal(files[name],createHash('sha256').update(read(name)).digest('hex'),name);
}
registerHooks({resolve(specifier,ctx,next){
  if(specifier==='three')return {shortCircuit:true,url:new URL('../vendor/three.module.js',root).href};
  return next(specifier,ctx);
}});
globalThis.self=globalThis;
globalThis.location=new URL('https://campus.invalid/native/');
globalThis.fetch=async name=>new Response(read(name));
const {Scene}=await import('three');
const {company}=await import('../../dku-online/native/cast.mjs');
const data=JSON.parse(read('pack/campus.json')),wardrobe=data.cast.atelier;
const grids=Object.fromEntries(Object.keys(data.scenes).map(k=>[k,read('pack/'+k+'.stand')]));
const s=new Motion(data,grids),j={avatar:'01-qinghe',quiet:false};
const ab=installAB(s);
for(const flight of ab.treads){
  const [[start,base],[mid,landing],,[end,top]]=flight.path;
  assert.equal(stairStrip(ab.treads,start,flight.z,base),flight);
  assert.equal(stairStrip(ab.treads,start,flight.z,base+2),null);
  assert.equal(treadHeight(flight,mid),landing);
  assert.equal(treadHeight(flight,end),top);
  for(let i=0;i<flight.count;i++){
    const x=start+flight.dir*(i+.5)*flight.depth;
    assert(Math.abs(treadHeight(flight,x)-(base+(landing-base)*(i+1)/flight.count))<.005);
  }
}
Object.assign(s,{scene:'lab',stroll:true,closeup:true,looks29:{},mood29:0,portraitYaw:0});
const world=new Scene(),cast=await company(world,s,j,{lab:true});
assert.equal(cast.student?.revision,1,'Both GLB bundles must load with the same bones');
const {clips,source}=cast.student;
assert.equal(source.skeleton.bones.length,60);
assert.equal(Object.keys(clips).length,53);
const combined={...data.cast.clips,...clips};
assert.equal(Object.keys(combined).length,76);
for(const [name,c] of Object.entries(clips)){
  assert(c.seconds>0&&Number.isInteger(c.frames)&&c.frames>0&&!c.rootMotion,name);
  for(const track of Object.values(c.keys)){
    assert.equal(track.length,c.frames+1,name);
    assert(track.every(row=>row.length===3&&row.every(Number.isFinite)),name);
  }
}
extendStyles(wardrobe);
assert.deepEqual(wardrobe.fields.slice(3,5).map(f=>f.names.length),[13,9]);
const cfg=profile({height:7,topColor:'#283848',footIK:false,unknown:88});
assert.equal(cfg.height,1.09);
assert.equal(cfg.unknown,undefined);
assert.equal(profile({topColor:'bad'}).topColor,'');
function pose(name){
  s.lab={name,p:.37,time:.37*combined[name].seconds,lift:0,speed:0,reset:true,profile:cfg};
  cast.update(0,0,1/60,false,false,200);
  const person=cast.people.get(j.avatar);
  assert(person.enhanced,j.avatar);
  world.updateMatrixWorld(true);
  for(const b of person.rig.bones)assert(b.matrixWorld.elements.every(Number.isFinite),name+' '+b.name);
  return person;
}
for(const id of Object.keys(data.avatars)){
  j.avatar=id;
  const look=s.looks29[id]=[...wardrobe.defaults[id]];
  look[3]=12;look[4]=8;
  const person=pose('walk');
  assert.equal(person.parts.top.geometry.name,'student/top12');
  assert.equal(person.rig.bones.length,60);
}
for(const name of Object.keys(combined))pose(name);
const person=pose('idle'),look=s.looks29[j.avatar];
Object.assign(s,{closeup:false,demo:'',studentEvent:'wave'});
const old={seq:9};remember(s,person,look,0);presence(s,old);
assert.deepEqual(old,{seq:9});
s.shareStudent=true;
const frame={seq:10};remember(s,person,look,0);presence(s,frame);
const other=readPresence(s,frame,null,false);
assert.deepEqual(other.costume.look,look);
assert.equal(other.costume.cfg.topColor,cfg.topColor);
assert.equal(other.action.name,'wave');
const next={seq:11};presence(s,next);
assert.deepEqual(next,{seq:11});
cast.dispose();
console.log('PASS Web student assets, 60 bones, 76 motions, styles, stair heights and optional presence');
