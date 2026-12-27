// Verify every fitted *shipping* motion using an independent parse, fresh
// UUIDs, the Windows joint layout and the live version of the reference solver.
// Only texture decode and HTTP transport are stubbed in this Node check.
import fs from 'node:fs/promises';
import {resolve} from 'node:path';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const url=name=>pathToFileURL(resolve(process.argv[2],name));
registerHooks({resolve(id,c,next){return next(id==='three'?url('vendor/three.module.js').href:id,c)}});
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:2048,height:2048,close(){}});
Object.defineProperty(globalThis,'navigator',{value:{userAgent:'Windows'},configurable:true});
const transport=globalThis.fetch;
globalThis.fetch=async file=>String(file).startsWith('file:')?new Response(await fs.readFile(file)):transport(file);
const T=await import('three');
const {GLTFLoader}=await import(url('vendor/GLTFLoader.js'));
const {normalizedActor,MeshoptDecoder,makeActorClips,gaitContactProfile}=await import(url('native/npc-director/src/motions.mjs'));
const {guideMotion}=await import(url('native/guideMotion105.mjs'));
const {skinLayout105}=await import(url('native/warm105.mjs'));
const fetchAsset=name=>fs.readFile(url('native/npc-director/assets/'+name));
async function load(path){
 const b=await fetchAsset(path);
 return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
   b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
}
const donor=await load('campus-motion.glb'),root=normalizedActor(donor.scene,'x');
const bank=donor.animations.filter(c=>['Idle','Walk forward','Run forward'].includes(c.name));
const roster=JSON.parse(await fetchAsset('cast.json'));
let count=0,tracks=0,samples=0,rates=0,total=0;
for(const row of roster){
 const bind=await guideMotion(row);
 if(!row.skinned){assert(!bind);continue;}
 assert(bind,row.id);
 const g=await load(row.file);
 const actor=normalizedActor(g.scene,row.facing);
 const result=bind(g);
 const box=new T.Box3().setFromObject(actor,true),size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3());
 const fit=new T.Group();fit.scale.setScalar(1.72/size.y);
 actor.position.sub(new T.Vector3(c.x,box.min.y,c.z));
 fit.add(actor);fit.updateMatrixWorld(true);
 actor.traverse(v=>{if(v.isSkinnedMesh)skinLayout105(v.geometry)});
 assert.deepEqual(actor.position.toArray(),result.position);
 assert.equal(fit.scale.y,result.scale);
 const live=makeActorClips(root,actor,bank,{exactBind:!!row.exactBind});
 const mixer=new T.AnimationMixer(g.scene);
 assert.equal(live.length,3);
 for(const clip of live){
   const saved=result.clips.find(c=>c.name===clip.name);
   assert(saved);
   assert.equal(saved.duration,clip.duration);
   assert.equal(saved.blendMode,clip.blendMode);
   assert.equal(saved.tracks.length,clip.tracks.length);
   for(let i=0;i<clip.tracks.length;i++){
     const a=saved.tracks[i],b=clip.tracks[i];
     assert.equal(a.name,b.name);assert.equal(a.constructor,b.constructor);
     assert.equal(a.getInterpolation(),b.getInterpolation());
     assert.deepEqual(a.values,b.values);assert.deepEqual(a.times,b.times);
     tracks++;samples+=a.times.length;total+=a.values.byteLength;
   }
   if(clip.name.endsWith(' forward')){
     const profile=gaitContactProfile(actor,mixer,clip);
     assert.deepEqual(profile,result.gaits[clip.name]);
     if(profile)rates++;
   }
 }
 assert(!await guideMotion({...row,exactBind:!row.exactBind}),'Stale binding must fall back');
 assert.throws(()=>bind({...g,parser:{associations:new Map()}}));
 count++;
}
assert.equal(count,43);
console.log('PASS independent cast, fit, keyframes and gait contacts', {count,tracks,samples,rates,total});
