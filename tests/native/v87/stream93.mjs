// Run directly from a checkout with Node 24. Exercise the actual portable
// adapter, including two consumers racing for the same compressed fragments.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {runInNewContext} from 'node:vm';
import {decodeRegion88,step88} from '../../../dku-online/src/native87/region-codec88.mjs';

const step=4*1024*1024, raw=new Uint8Array(step+36);
const ix=new Uint16Array(raw.buffer,0,12*step88);
for(let i=0;i<ix.length;i+=18)ix.set([0,1,2,0,2,1,1,2,0,1,0,2,2,0,1,2,1,0],i);
new Float32Array(raw.buffer,step).set([3,-4,1,0,2,-1,8,5,-3]);
const parts={
  z0:gzipSync(raw.subarray(0,step)).toString('base64'),
  b1:Buffer.from(raw.subarray(step)).toString('base64')
};
const meta={file:'iris86-02.bin',bytes:raw.length,sha256:createHash('sha256').update(raw).digest('hex')};
const path='pack/'+meta.file, runs=[[2,0,ix.length,step,9]];
const window={fetch,DKU82Files:{[path]:[raw.length,'application/octet-stream',Object.keys(parts)]}};
const document={
  baseURI:'file:///portable/native/index.html',
  createElement:()=>({remove(){}}),
  head:{append(script){
    const key=script.src.match(/data\/(\w+)\.js$/)[1];
    // Return the second script first to exercise fragment ordering.
    setTimeout(()=>{window.DKU82.receive(key,parts[key]);script.onload();},key==='z0'?5:0);
  }}
};
const loader=new URL('../../../tools/native/portable87/portable/native/loader.js',import.meta.url);
runInNewContext(readFileSync(loader,'utf8'),{
  document,window,URL,Request,Response,Blob,Uint8Array,DecompressionStream,TextDecoder,atob
});
const {packedRegion,asset}=window.DKU82;
const [packed,normal]=await Promise.all([packedRegion(path),asset(path)]);
const wire=structuredClone(packed);
assert.deepEqual(wire,[[true,parts.z0],[false,parts.b1]]);
assert.deepEqual(new Uint8Array(await normal.arrayBuffer()),raw);
const decoded=await decodeRegion88(wire,meta,runs);
assert.deepEqual(decoded,await decodeRegion88(raw.buffer,meta,runs));
const [,indices,bounds]=decoded.indices[0];
assert.equal(indices.length,ix.length/2);
assert.equal(bounds.length,6*6);
assert.deepEqual([...bounds.subarray(0,6)],[0,-4,-3,8,5,1]);
await assert.rejects(decodeRegion88(wire.slice(1),meta,runs),/Incomplete region/);
await assert.rejects(decodeRegion88([wire[0],[false,'AA==']],meta,runs),/Invalid region length/);
await assert.rejects(decodeRegion88([wire[0],wire[0]],meta,runs),/Invalid region length/);
await assert.rejects(decodeRegion88(wire,{...meta,sha256:'0'.repeat(64)},runs),/revision mismatch/);
await assert.rejects(packedRegion('campus.json'),/Missing offline region/);

// Under CSP both wire formats have to let the main thread run while
// unpacking. Force the time budget to expire without relying on timer speed.
{
  const bytes=Buffer.alloc(512*1024+1,177),zip=gzipSync(bytes,{level:0});
  const common={file:'budget.bin',bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
  const gzip={...common,wireBytes:zip.length,encoding:'gzip'};
  const oldScheduler=globalThis.scheduler;
  let yields=0,clock=0;
  Object.defineProperty(performance,'now',{value:()=>clock+=2,configurable:true});
  globalThis.scheduler={async postTask(task){yields++;task();}};
  try{
    for(const [wire,meta] of [[zip,gzip],[[[false,bytes.toString('base64')]],common],[[[true,zip.toString('base64')]],common]]){
      yields=0;
      const decoded=await decodeRegion88(wire,meta,[],{},true);
      assert.deepEqual(Buffer.from(decoded.buffer),bytes);
      assert(yields>1,'fallback decoding should yield during unpack, even without index runs');
      yields=0;
      assert.deepEqual(await decodeRegion88(wire,meta,[]),decoded);
      assert.equal(yields,0,'the dedicated worker does not need main-thread yields');
      const cancel=new AbortController();
      const stopped=Error('Stopped stream');
      const scheduler=globalThis.scheduler;
      globalThis.scheduler={async postTask(task){
        if(++yields===2)cancel.abort(stopped);
        task();
      }};
      await assert.rejects(decodeRegion88(wire,meta,[],{},true,cancel.signal),stopped);
      assert(yields<6,'the interrupted decoder must release both transform queues');
      globalThis.scheduler=scheduler;
    }
    await assert.rejects(decodeRegion88(zip,{...gzip,bytes:bytes.length-1},[],null,true),/Invalid region length/);
    await assert.rejects(decodeRegion88([[false,bytes.toString('base64')]],{...common,bytes:bytes.length+1},[],null,true),/Invalid region length/);
  }finally{
    delete performance.now;
    globalThis.scheduler=oldScheduler;
  }
}
console.log('Portable region fragments, concurrent fallback, compact indices, clipping and integrity passed.');
