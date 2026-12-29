// Node 24, after Web build. Use a real transfer-list worker for the candidate,
// a synchronous V117 reference, and the shipped region data and material gates.
import {Worker as Thread} from 'node:worker_threads';
import {registerHooks} from 'node:module';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';

const root=new URL('../../../dku-online/',import.meta.url);
const native=new URL('native/',root);
const current=new URL('src/native87/regions86.mjs',root);
const previous=current.href+'?original117';
const tree=process.env.DKU_V117||'8e224f85a3a21c978af17ce7d6250207b08e8e93';
const source=execFileSync('git',['show',tree+':dku-online/src/native87/regions86.mjs'],{cwd:root});
registerHooks({
  resolve(id,ctx,next){
    if(id==='three')return next(new URL('vendor/three.module.js',root).href,ctx);
    if(id==='./public-assets.mjs'&&ctx.parentURL.startsWith(current.href))
      return next(new URL('src/native/public-assets.ts',root).href,ctx);
    return next(id,ctx);
  },
  load(url,ctx,next){
    return url===previous?{format:'module',source,shortCircuit:true}:next(url,ctx);
  }
});
const T=await import('three');
const {warmLeaves117}=await import(new URL('leaf117.mjs',native));
const {court}=await import(new URL('iris.mjs',native));
const {decodeRegion88,clipBounds88}=await import(new URL('region-codec88.mjs',current));
const get=path=>readFileSync(new URL(path,native));
const data=JSON.parse(get('pack/campus.json'));
let transferred=0,terminated=0;
class Worker{
  constructor(url){
    this.thread=new Thread(`
      const {parentPort}=require('node:worker_threads');
      global.DedicatedWorkerGlobalScope=Object;
      global.postMessage=(msg,list)=>parentPort.postMessage(msg,list);
      import(${JSON.stringify(String(url))}).then(()=>{
        parentPort.on('message',data=>global.onmessage({data}));
      });
    `,{eval:true});
    this.thread.on('message',data=>{
      if(data.result?.directory)transferred++;
      this.onmessage({data});
    });
    this.thread.on('error',e=>{throw e});
  }
  postMessage(msg,list){this.thread.postMessage(msg,list);}
  terminate(){terminated++;this.thread.terminate();}
}
async function scene(prior){
  const requests=new Set();
  const load=async path=>{
    assert(!requests.has(path),'Double read of '+path);
    requests.add(path);
    const input=get(path);
    return {ok:true,arrayBuffer:async()=>input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength),
      json:async()=>JSON.parse(input)};
  };
  globalThis.fetch=load;
  globalThis.Worker=prior?undefined:Worker;
  const {campusLibrary}=await import(prior?previous:current);
  const lib=await campusLibrary(data,[0,0]);
  const draw=await court(new T.Scene(),data,{starry93:{value:0}},lib,warmLeaves117(load));
  draw.bindSurvey({relief:()=>new T.RawShaderMaterial({name:'Relief',side:T.DoubleSide})});
  assert(await lib.stream.start());
  if(prior)await new Promise(resolve=>setImmediate(resolve));
  const d=lib.stream.diagnostics();
  assert.equal(d.workers,0);
  assert(d.pages.every(p=>p.attempts===1&&p.worker===!prior&&p.state===2));
  assert.equal(d.stagedBytes,0);
  const result=new Map(),storage=new Set();
  let cachedBounds=0;
  for(const {name,geometry:g} of lib.children){
    const attrs={};
    for(const [id,a] of Object.entries({...g.attributes,index:g.index})){
      const b=a.array;storage.add(b.buffer);
      attrs[id]=[a.itemSize,a.normalized,b.constructor.name,b.byteLength,
        createHash('sha256').update(b).digest('hex')];
    }
    if(g.userData.clipBounds88){
      assert.deepEqual(g.userData.clipBounds88,clipBounds88(g.index.array,g.attributes.position.array),name);
      cachedBounds++;
    }
    result.set(name,{attrs,bounds:[...g.boundingBox.min.toArray(),...g.boundingBox.max.toArray()]});
  }
  lib.stream.dispose();
  return {d,result,cachedBounds,bytes:[...storage].reduce((sum,b)=>sum+b.byteLength,0)};
}

const before=await scene(true),after=await scene(false);
assert.deepEqual(after.result,before.result);
const {d}=after;
assert.equal(terminated,1);assert.equal(transferred,1);
assert(d.reusedIndexBytes>0&&d.reusedIndices>0&&d.pages[0].sharedRuns>0);
assert.equal(d.directoryBytes,0);assert.equal(d.sharedCandidates,0);
assert(after.bytes<before.bytes);
assert(after.cachedBounds>=before.cachedBounds);
console.log('PASS resident geometry after actual material selection',JSON.stringify({
  pages:d.pages.length,meshes:after.result.size,sharedRuns:d.pages[0].sharedRuns,
  priorCachedBounds:before.cachedBounds,cachedBounds:after.cachedBounds,
  recycled:d.reusedIndices,indexBytes:d.reusedIndexBytes,priorBytes:before.bytes,nowBytes:after.bytes
}));

// Two disjoint triangles, a duplicate index span and a partial overlap with
// a different vertex stream. Only the first range may be reused. The native
// and file adapters share exactly the same catalog after decompression.
const doc={nodes:[],meshes:[],accessors:[],bufferViews:[]};
const slots=[];
for(const [i,start] of [128,144,144,168].entries()){
  const a=doc.accessors.length;
  doc.nodes.push({name:'fw'+i,mesh:i});
  doc.meshes.push({primitives:[{indices:a+2,attributes:{POSITION:a,COLOR_0:a+1}}]});
  for(const [offset,count,byteLength] of [[i===3?172:0,3,36],[80,3,12],[start,6,12]]){
    slots.push(1,offset);
    doc.accessors.push({bufferView:doc.bufferViews.length,count,min:[0,0,0],max:[1,1,0]});
    doc.bufferViews.push({byteLength});
  }
}
const buffer=Buffer.concat([Buffer.alloc(20),Buffer.from(JSON.stringify(doc)),Buffer.alloc(8)]);
const directory={header:buffer.length,nodes:new Uint32Array(4).fill(1),slots:Uint32Array.from(slots),sizes:[buffer.length,216]};
const meta={directory,file:'shared',bytes:buffer.length,sha256:createHash('sha256').update(buffer).digest('hex')};
const raw=await decodeRegion88(Uint8Array.from(buffer).buffer,meta,[]);
const packed=await decodeRegion88([[true,gzipSync(buffer).toString('base64')]],meta,[],{},true);
assert.deepEqual(raw,packed);
assert.deepEqual([...raw.directory.records].filter((_,i)=>i%13===12),[1,0,0,0]);
directory.slots[1]=216;
await assert.rejects(decodeRegion88(Uint8Array.from(buffer).buffer,meta,[]),/Invalid region attribute/);
console.log('PASS overlap exclusions, packed fallback, malformed region offsets and transfer lifecycle.');
