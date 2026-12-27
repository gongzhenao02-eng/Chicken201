// Prepare the same three locomotion clips and sole contacts used by Web
// guides. This uses the compressed Web GLBs and the installed Three version.
// Do not use Godot's unfitted rig or change its seven-action animation bank.
import fs from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {registerHooks} from 'node:module';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const [assets,web]=process.argv.slice(2).map(x=>resolve(x));
if(!assets||!web||web===resolve('dku-online/src/native87'))throw Error('Supply the staged cast and Web output paths');
const source=join(web,'guideMotion105.mjs'),tag='/* guideMotion105 */{}';
const loader=await fs.readFile(source,'utf8');
assert.equal(loader.split(tag).length,2);
const vendor=new URL('../../../dku-online/vendor/',import.meta.url);
registerHooks({resolve(id,c,next){
  if(id==='three')return next(new URL('three.module.js',vendor).href,c);
  if(id.includes('/vendor/'))return next(new URL(id.split('/vendor/').at(-1),vendor).href,c);
  return next(id,c);
}});
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:16,height:16,close(){}});
const T=await import('three');
const {GLTFLoader}=await import(new URL('GLTFLoader.js',vendor));
const {normalizedActor,MeshoptDecoder,makeActorClips,gaitContactProfile}=await import('../../../dku-online/src/native/npc-director/src/motions.mjs');
const {readGuideMotion}=await import('../../../dku-online/src/native87/guideMotion105.mjs');
async function load(name){
  const b=await fs.readFile(join(assets,name));
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
}
function encode(g,row,actor,actions,gaits){
  const buffers=[],slots=new Map(),names=new Map();
  let bytes=0;
  function store(field){
    assert(field instanceof Float32Array);
    if(!slots.has(field)){
      slots.set(field,bytes/4);
      buffers.push(Buffer.from(field.buffer,field.byteOffset,field.byteLength));
      bytes+=field.byteLength;
    }
    return slots.get(field);
  }
  g.scene.traverse(n=>names.set(n.uuid,n));
  const clips=actions.map(({name,duration,blendMode,tracks})=>({
    name,duration,blendMode,
    tracks:tracks.map(track=>{
      const [id,prop]=track.name.split('.');
      const node=names.get(id),index=g.parser.associations.get(node)?.nodes;
      assert(Number.isInteger(index));
      return [index,node.name,prop,track.getInterpolation(),store(track.times),track.times.length,store(track.values)];
    })
  }));
  const info=Buffer.from(JSON.stringify({id:row.id,file:row.file,facing:row.facing,exactBind:!!row.exactBind,
    scale:actor.parent.scale.y,position:actor.position.toArray(),gaits,clips,bytes}));
  const header=Buffer.alloc(8);
  header.writeUInt32LE(0x31474b44);
  header.writeUInt32LE(info.length,4);
  // Keep similar exponent and mantissa bytes together for DEFLATE.
  // This is a byte transposition, with no rounding or resampling.
  const raw=Buffer.concat(buffers),lanes=Buffer.alloc(bytes),n=bytes/4;
  for(let i=0;i<n;i++)for(let j=0;j<4;j++)lanes[j*n+i]=raw[4*i+j];
  return gzipSync(Buffer.concat([header,info,Buffer.alloc((-info.length)&3),lanes]),{level:4});
}
function verify(file,row,g,actor,clips,gaits){
  const b=gunzipSync(file);
  const test=readGuideMotion(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),row)(g);
  assert.equal(test.scale,actor.parent.scale.y);
  assert.deepEqual(test.position,actor.position.toArray());
  assert.deepEqual(test.gaits,gaits);
  for(let i=0;i<clips.length;i++){
    const a=clips[i],b=test.clips[i];
    assert.equal(a.name,b.name);assert.equal(a.duration,b.duration);assert.equal(a.blendMode,b.blendMode);
    assert.equal(a.tracks.length,b.tracks.length);
    for(let j=0;j<a.tracks.length;j++){
      const u=a.tracks[j],v=b.tracks[j];
      assert.equal(u.name,v.name);assert.equal(u.constructor,v.constructor);
      assert.equal(u.getInterpolation(),v.getInterpolation());
      assert.deepEqual(u.times,v.times);assert.deepEqual(u.values,v.values);
    }
  }
}
const cast=JSON.parse(await fs.readFile(join(assets,'cast.json'),'utf8'));
const donor=await load('campus-motion.glb');
const sourceRig=normalizedActor(donor.scene,'x');
const motions=donor.animations.filter(c=>['Idle','Walk forward','Run forward'].includes(c.name));
const dir=join(web,'pack','guides105');
await fs.mkdir(dir,{recursive:true});
let total=0,count=0;
const files={};
for(const row of cast)if(row.skinned){
  const g=await load(row.file),actor=normalizedActor(g.scene,row.facing);
  const box=new T.Box3().setFromObject(actor,true),size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3());
  const fit=new T.Group();fit.scale.setScalar(1.72/size.y);
  actor.position.sub(new T.Vector3(c.x,box.min.y,c.z));fit.add(actor);fit.updateMatrixWorld(true);
  const clips=makeActorClips(sourceRig,actor,motions,{exactBind:!!row.exactBind});
  assert.equal(clips.length,3,row.id);
  const mixer=new T.AnimationMixer(g.scene),gaits={};
  for(const clip of clips)if(clip.name.endsWith(' forward'))
    gaits[clip.name]=gaitContactProfile(actor,mixer,clip);
  const file=encode(g,row,actor,clips,gaits);
  verify(file,row,g,actor,clips,gaits);
  const name=createHash('sha256').update(file).digest('hex').slice(0,24)+'.bin';
  await fs.writeFile(join(dir,name),file);
  files[row.id]='guides105/'+name;
  total+=file.length;count++;
}
assert.equal(Object.keys(files).length,count);
await fs.writeFile(source,loader.replace(tag,()=>JSON.stringify(files)));
if(process.argv[4])await fs.writeFile(process.argv[4],JSON.stringify(Object.values(files)));
console.log('Web guide motions verified:',count,'outfits,',total,'compressed bytes');
