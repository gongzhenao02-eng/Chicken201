// Node 24+, after the Web build. Compares the same GLBs via Three's bundled
// loader and the packed path. Ring texture decoding alone is stubbed for Node.
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const web=new URL('../../../dku-online/',import.meta.url);
const assets=process.env.DKU_PACKED_ROOT||fileURLToPath(web);
const hooks=registerHooks({resolve(id,ctx,next){
  if(id==='three')return next(new URL('vendor/three.module.js',web).href,ctx);
  if(id==='../vendor/GLTFLoader.js'&&ctx.parentURL.endsWith('/geometry85.mjs'))
    return next(new URL('vendor/GLTFLoader.js',web).href,ctx);
  return next(id,ctx);
}});
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const {GLTFLoader}=await import('../../../dku-online/vendor/GLTFLoader.js');
const {parseCampus119,skipRetiredGroves}=await import('../../../dku-online/src/native87/geometry85.mjs');
hooks.deregister();

function equalBytes(reference,current){
  assert.equal(current.constructor,reference.constructor);
  assert.equal(current.byteLength,reference.byteLength);
  const asBuffer=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
  assert.ok(asBuffer(current).equals(asBuffer(reference)));
}

async function measured(parse){
  const original=ArrayBuffer.prototype.slice;
  let slices=0,bytes=0;
  ArrayBuffer.prototype.slice=function(...args){
    const out=original.apply(this,args);
    slices++;bytes+=out.byteLength;
    return out;
  };
  try{return {result:await parse(),slices,bytes};}
  finally{ArrayBuffer.prototype.slice=original;}
}

async function compare(path){
  const source=readFileSync(resolve(assets,path));
  const bytes=source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength);
  const loader=new GLTFLoader();
  if(path.startsWith('assets/'))loader.register(skipRetiredGroves);
  const plugins=loader.pluginCallbacks.slice();
  const original=await measured(()=>loader.parseAsync(bytes,''));
  let interrupted=false;
  const timer=setTimeout(()=>{interrupted=true;},0);
  const packed=await measured(()=>parseCampus119(loader,bytes));
  clearTimeout(timer);
  if(path.startsWith('assets/'))assert.ok(interrupted,'entire campus parsed in a single task');
  assert.deepEqual(loader.pluginCallbacks,plugins);
  const a=original.result,b=packed.result;
  assert.ok(b.parser.plugins.DKU_packed_accessors);
  const collect=scene=>{const nodes=[];scene.traverse(node=>nodes.push(node));return nodes;};
  const nodes=collect(a.scene),after=collect(b.scene);
  assert.equal(after.length,nodes.length);
  const seen=new Map(),seenNew=new Set();
  function attribute(x,y){
    // Shared Three attributes must stay shared. Renderer upload caching is
    // keyed by attribute, not by its underlying ArrayBuffer.
    if(seen.has(x))return assert.equal(y,seen.get(x));
    assert.ok(!seenNew.has(y));seenNew.add(y);seen.set(x,y);
    assert.equal(y.normalized,x.normalized);assert.equal(y.itemSize,x.itemSize);
    equalBytes(x.array,y.array);
  }
  for(const [i,x] of nodes.entries()){
    const y=after[i];
    assert.equal(y.name,x.name);assert.equal(y.type,x.type);
    assert.equal(y.children.length,x.children.length);
    assert.ok(y.matrixWorld.equals(x.matrixWorld));
    assert.deepEqual(b.parser.associations.get(y),a.parser.associations.get(x));
    assert.equal(y.material?.name,x.material?.name);
    assert.deepEqual(y.skeleton?.bones.map(z=>z.name),x.skeleton?.bones.map(z=>z.name));
    if(!x.geometry)continue;
    const g=x.geometry,h=y.geometry;
    assert.deepEqual(Object.keys(h.attributes).sort(),Object.keys(g.attributes).sort());
    for(const key of Object.keys(g.attributes))attribute(g.attributes[key],h.attributes[key]);
    if(g.index)attribute(g.index,h.index);else assert.equal(h.index,null);
  }
  assert.equal(b.animations.length,a.animations.length);
  for(const [i,anim] of a.animations.entries()){
    const other=b.animations[i];
    assert.equal(other.name,anim.name);assert.equal(other.tracks.length,anim.tracks.length);
    for(const [j,track] of anim.tracks.entries()){
      const current=other.tracks[j];
      assert.equal(current.name,track.name);
      equalBytes(track.times,current.times);equalBytes(track.values,current.values);
    }
  }
  const ranges=[],copies=new Set();
  let privateBytes=0;
  for(const [i] of a.parser.json.accessors.entries()){
    const x=await a.parser.getDependency('accessor',i);
    const y=await b.parser.getDependency('accessor',i);
    attribute(x,y);
    const z=y.array;
    if(z.buffer===bytes)ranges.push([z.byteOffset,z.byteOffset+z.byteLength]);
    else{
      assert.ok(!copies.has(z.buffer));copies.add(z.buffer);privateBytes+=z.byteLength;
    }
  }
  ranges.sort((a,b)=>a[0]-b[0]);
  for(let i=1;i<ranges.length;i++)assert.ok(ranges[i-1][1]<=ranges[i][0],'aliased mutable accessors');
  assert.ok(Buffer.from(bytes).equals(source),'input changed during load');
  for(const id of [0,b.parser.json.bufferViews.length-1]){
    const before=await a.parser.getDependency('bufferView',id),after=await b.parser.getDependency('bufferView',id);
    assert.ok(Buffer.from(before).equals(Buffer.from(after)));
  }
  assert.ok(packed.bytes+privateBytes<original.bytes);
  console.log(JSON.stringify({path,nodes:nodes.length,attributes:seen.size,direct:ranges.length,
    originalSlices:original.slices,originalSliceBytes:original.bytes,
    packedSlices:packed.slices,packedSliceBytes:packed.bytes,privateBytes}));
}
for(const path of ['assets/dku-campus-geometry.glb','native/pack/loop83.bin','native/pack/people05.bin','native/pack/atelier29.bin','native/pack/cats05.bin'])await compare(path);

// One loader services overlapping requests. No request may inherit a
// previous buffer or its plugin, including a non-packed fallback.
function triangle(x,interleaved=false){
  const values=new Float32Array([x,0,0,x+1,0,0,x,1,0]);
  const n=values.byteLength;
  const json=JSON.stringify({
    asset:{version:'2.0'},scenes:[{nodes:[0]}],nodes:[{mesh:0}],
    meshes:[{primitives:[{attributes:{POSITION:0}}]}],
    buffers:[{byteLength:n}],
    bufferViews:[{buffer:0,byteLength:n,byteStride:interleaved?12:undefined}],
    accessors:[{bufferView:0,type:'VEC3',componentType:5126,count:3,min:[x,0,0],max:[x+1,1,0]}]
  });
  const text=Buffer.from(json.padEnd(Math.ceil(json.length/4)*4,' '));
  const bytes=new ArrayBuffer(28+text.length+n);
  new Uint32Array(bytes,0,5).set([0x46546c67,2,bytes.byteLength,text.length,0x4e4f534a]);
  new Uint8Array(bytes,20,text.length).set(text);
  new Uint32Array(bytes,20+text.length,2).set([n,0x004e4942]);
  new Float32Array(bytes,28+text.length).set(values);
  return bytes;
}
const loader=new GLTFLoader(),before=loader.pluginCallbacks.slice();
const results=await Promise.all([parseCampus119(loader,triangle(1)),loader.parseAsync(triangle(2),''),
  parseCampus119(loader,triangle(3,true)),parseCampus119(loader,triangle(4))]);
assert.deepEqual(loader.pluginCallbacks,before);
for(const [i,result] of results.entries()){
  const current=result.scene.children[0].geometry.attributes.position;
  assert.equal(current.getX(0),i+1);
  assert.equal(Boolean(result.parser.plugins.DKU_packed_accessors),i===0||i===3);
  const bin=await result.parser.getDependency('buffer',0);
  assert.equal(new Float32Array(bin)[0],i+1);
}
