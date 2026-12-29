import fs from 'node:fs/promises';
import {join,resolve,relative} from 'node:path';
import {registerHooks} from 'node:module';
const vendor=new URL('../../../dku-online/vendor/three.module.js',import.meta.url);
registerHooks({resolve(s,c,n){return s==='three'?n(vendor.href,c):n(s,c)}});
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:16,height:16,close(){}});
const {GLTFLoader}=await import('../../../dku-online/vendor/GLTFLoader.js');
const {MeshoptDecoder}=await import('../../../dku-online/vendor/meshopt_decoder.module.js');
const motion=await fs.readFile('dku-online/src/native/npc-director/src/motions.mjs','utf8');
// Before the Web build, resolve the same pure motion implementation against the source tree.
const sourceCode=motion.replace(/export \{MeshoptDecoder\}[^;]*;/,'').replace("from 'three'",'from '+JSON.stringify(vendor.href));
const {normalizedActor,makeActorClips}=await import('data:text/javascript,'+encodeURIComponent(sourceCode));
const assets=process.argv[4]||'dku-online/src/native/npc-director/assets';
const [decodedDir,out]=process.argv.slice(2).map(x=>resolve(x));
if(!decodedDir||!out||out===decodedDir)throw Error('Use separate decoded and output directories');
await fs.mkdir(out,{recursive:true});
const cast=JSON.parse(await fs.readFile(join(assets,'cast.json'),'utf8'));
async function load(path){const b=await fs.readFile(path);return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')}
const donor=await load(join(assets,'campus-motion.glb')),donorFrame=normalizedActor(donor.scene,'x');
const properties={quaternion:['rotation','VEC4',4],position:['translation','VEC3',3],scale:['scale','VEC3',3]};
let total=0;
for(const item of cast){
 const native=await fs.readFile(join(decodedDir,item.file)),dest=join(out,'npc-'+item.id+'.bytes');
 if(!item.skinned){await fs.writeFile(dest,native);continue;}
 const g=await load(join(assets,item.file)),target=normalizedActor(g.scene,item.facing||'x');
 const clips=makeActorClips(donorFrame,target,donor.animations,{exactBind:!!item.exactBind});
 if(clips.length!==7)throw Error('Missing motion on '+item.id);
 const js=native.readUInt32LE(12),j=JSON.parse(native.subarray(20,20+js)),bytes=native.subarray(28+js),blocks=[bytes];let end=bytes.length;
 function data(values,type,width,range=false){
  const b=Buffer.alloc(values.length*4);for(let i=0;i<values.length;i++)b.writeFloatLE(values[i],4*i);
  const bufferView=j.bufferViews.push({buffer:0,byteOffset:end,byteLength:b.length})-1;
  blocks.push(b);end+=b.length;const attr={bufferView,componentType:5126,count:values.length/width,type};
  if(range){attr.min=[values[0]];attr.max=[values.at(-1)];}
  return j.accessors.push(attr)-1;
 }
 const byUuid=new Map();
 g.scene.traverse(n=>{const id=g.parser.associations.get(n)?.nodes;if(Number.isInteger(id))byUuid.set(n.uuid,id);});
 j.animations=clips.map(clip=>{
  const channels=[],samplers=[],times=new Map();
  for(const t of clip.tracks){
   const d=t.name.lastIndexOf('.'),node=byUuid.get(t.name.slice(0,d));
   const [path,type,width]=properties[t.name.slice(d+1)]||[];
   if(node===undefined||!path||t.values.length!==t.times.length*width)throw Error('Bad mapped track '+item.id+' '+t.name);
   const key=Array.from(t.times).join(',');
   if(!times.has(key))times.set(key,data(t.times,'SCALAR',1,true));
   const sampler=samplers.push({input:times.get(key),output:data(t.values,type,width),interpolation:'LINEAR'})-1;
   channels.push({sampler,target:{node,path}});
  }
  return {name:clip.name,channels,samplers};
 });
 j.buffers[0].byteLength=end;let body=Buffer.from(JSON.stringify(j));body=Buffer.concat([body,Buffer.alloc((-body.length)&3,32)]);
 const h=Buffer.alloc(20),bh=Buffer.alloc(8);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+body.length+end,8);h.writeUInt32LE(body.length,12);h.write('JSON',16);bh.writeUInt32LE(end);bh.write('BIN',4);
 await fs.writeFile(dest,Buffer.concat([h,body,bh,...blocks]));total++;
}
console.log('Godot motions baked:',total,'rigged characters.');
