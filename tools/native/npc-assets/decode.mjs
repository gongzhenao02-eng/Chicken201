import {readFile,writeFile,mkdir,readdir}from'node:fs/promises';
import {resolve,join}from'node:path';
import {MeshoptDecoder as dec}from'../../../dku-online/vendor/meshopt_decoder.module.js';
const from=resolve(process.argv[2]||'assets'),to=resolve(process.argv[3]||'godot-cast');
if(to===from)throw Error('Output must not overwrite sources');
const meshopt='EXT_meshopt_compression',quant='KHR_mesh_quantization';
await dec.ready;
const files=(await readdir(join(from,'models'))).filter(x=>x.endsWith('.glb')).sort().map(x=>'models/'+x);
files.push('campus-motion.glb');
await mkdir(join(to,'models'),{recursive:true});
for(const f of files){
 const src=resolve(from,f),dst=resolve(to,f);
 if(src===dst)throw Error('Refusing source overwrite');
 const v=await readFile(src),len=v.readUInt32LE(12);
 const j=JSON.parse(v.subarray(20,20+len)),bin=v.subarray(28+len);
 const chunks=[bin];let offset=bin.length;
 const append=data=>{if(offset%4){const p=Buffer.alloc(4-offset%4);chunks.push(p);offset+=p.length;}const start=offset;chunks.push(data);offset+=data.length;return start;};
 for(const b of j.bufferViews??[]){
  const e=b.extensions?.[meshopt];if(!e)continue;
  if(e.buffer!==0)throw Error(f+': external compressed buffer');
  const out=Buffer.alloc(e.count*e.byteStride);
  dec.decodeGltfBuffer(out,e.count,e.byteStride,bin.subarray(e.byteOffset||0,(e.byteOffset||0)+e.byteLength),e.mode,e.filter);
  b.buffer=0;b.byteOffset=append(out);b.byteLength=out.length;
  delete b.extensions[meshopt];if(!Object.keys(b.extensions).length)delete b.extensions;
 }
 const decoded=Buffer.concat(chunks),done=new Set();
 for(const mesh of j.meshes??[])for(const p of mesh.primitives??[]){
  for(const [key,idx]of Object.entries(p.attributes??{})){
   const a=j.accessors[idx];
   if(done.has(idx)||a.componentType===5126||/^(JOINTS_|WEIGHTS_|COLOR_)/.test(key))continue;
   if(key!=='NORMAL'||a.componentType!==5120||a.type!=='VEC3'||!a.normalized||a.sparse)throw Error(f+': unsupported quantized '+key);
   const b=j.bufferViews[a.bufferView],stride=b.byteStride??3;
   const base=(b.byteOffset??0)+(a.byteOffset??0),floats=Buffer.alloc(a.count*12);
   for(let i=0;i<a.count;i++)for(let q=0;q<3;q++)floats.writeFloatLE(Math.max(-1,decoded.readInt8(base+i*stride+q)/127),i*12+q*4);
   a.bufferView=j.bufferViews.length;a.byteOffset=0;a.componentType=5126;
   delete a.normalized;delete a.min;delete a.max;
   j.bufferViews.push({buffer:0,byteLength:floats.length,byteOffset:append(floats),target:34962});done.add(idx);
  }
  for(const target of p.targets??[])for(const idx of Object.values(target))if(j.accessors[idx].componentType!==5126)throw Error(f+': unexpected quantized morph');
 }
 for(const b of j.bufferViews??[])if(b.buffer!==0)throw Error(f+': remaining external buffer');
 for(const k of ['extensionsUsed','extensionsRequired']){j[k]=(j[k]??[]).filter(x=>x!==meshopt&&x!==quant);if(!j[k].length)delete j[k];}
 if(offset%4){const p=Buffer.alloc(4-offset%4);chunks.push(p);offset+=p.length;}
 j.buffers=[{byteLength:offset}];
 let json=Buffer.from(JSON.stringify(j));if(json.length%4)json=Buffer.concat([json,Buffer.alloc(4-json.length%4,32)]);
 const h=Buffer.alloc(20),bh=Buffer.alloc(8);
 h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+json.length+offset,8);h.writeUInt32LE(json.length,12);h.write('JSON',16);
 bh.writeUInt32LE(offset);bh.write('BIN',4);
 await writeFile(dst,Buffer.concat([h,json,bh,...chunks]));
}
console.log('Prepared '+files.length+' Godot import files in '+to);
