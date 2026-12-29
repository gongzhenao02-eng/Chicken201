// Exercise the delayed transport with a real off-screen page, preserving the
// original application code for integrity verification and scene scheduling.
import {fixture} from './verifyregions.mjs';
import {decodeRegion88,clipBounds88,compactIndices88} from '../../../dku-online/native/region-codec88.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';

const ix=Uint16Array.of(0,1,2,0,2,1,0,2,3);
const raw=new Uint8Array(ix.byteLength+48);
raw.set(new Uint8Array(ix.buffer));
new Float32Array(raw.buffer,20,9).set([3,-4,1,0,2,-1,8,5,-3]);
const packed=gzipSync(raw);
const meta={file:'sample',bytes:raw.length,wireBytes:packed.length,encoding:'gzip',
  sha256:createHash('sha256').update(raw).digest('hex')};
const {buffer,indices}=await decodeRegion88(packed,meta,[[0,0,9,-1,0]]);
assert.deepEqual(new Uint8Array(buffer),raw);
assert.deepEqual([...indices[0][1]],[0,2,1,0,2,3]);
assert.deepEqual([...clipBounds88(ix.slice(0,3),new Float32Array(buffer,20,9))],[0,-4,-3,8,5,1]);
assert.equal(compactIndices88(ix.slice(3),new Uint16Array(6)),null);
await assert.rejects(decodeRegion88(packed.slice(1),meta,[]),/Incomplete region/);
await assert.rejects(decodeRegion88(packed,{...meta,sha256:'0'.repeat(64)},[]),/revision mismatch/);
await assert.rejects(decodeRegion88(packed,{...meta,bytes:meta.bytes+1},[]),/Invalid region length/);

const {prepared,finish}=await fixture();
const {stream}=prepared;
const active=prepared.children.find(e=>e.geometry.userData.waiting86);
const manifest=JSON.parse(readFileSync(new URL('../../../dku-online/native/pack/iris86.json',import.meta.url)));
const q=manifest.chunks[active.geometry.userData.waiting86];
const [x,z]=q.bounds;
const reference=globalThis.fetch;
let unblock;
const delay=new Promise(ok=>{unblock=ok;});
globalThis.fetch=async path=>{
  if(path==='pack/'+q.file)await delay;
  return reference(path);
};
const o={geometry:active.geometry,count:1,visible:true};
const eye={x:0,z:0};
assert.equal(stream.visible([o],eye,true),false,'first frame cannot be partial');
assert.equal(stream.visible([],eye,true),true);
assert.equal(stream.visible([o],eye,true),true,'a distant background tile may be late');
assert.equal(o.visible,false);
assert.equal(stream.visible([o],{x,z},true),false,'near geometry must gate movement');
stream.nearby(0,0,0);
assert.equal(stream.visible([o],eye,true),false,'jump waits even for distant objects');
unblock();
await finish();
assert.equal(o.visible,true,'late arrivals must restore stationary cached batches');
assert.equal(stream.visible([o],eye,true),true);
stream.dispose();
console.log('Region transport, integrity, first frame, movement, delayed restoration and jump passed.');
