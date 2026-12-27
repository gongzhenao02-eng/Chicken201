// Decoding parity on both worker and fallback paths. Daylight metadata
// authenticates the compressed bytes, geometry metadata the decompressed page.
import {decodeField105,decodeRegion88} from '../../../dku-online/src/native87/region-codec88.mjs';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';

const hash=data=>createHash('sha256').update(data).digest('hex');
let word=4627193;
const source=Uint8Array.from({length:2277777},()=>{
  word^=word<<13;word^=word>>>17;word^=word<<5;
  return word&255;
});
const packed=new Uint8Array(gzipSync(source));
const input=packed.buffer;
const meta={file:'fixture.bin',bytes:source.byteLength,wireBytes:packed.byteLength,
  encoding:'gzip',sha256:hash(packed)};
for(const local of [false,true]){
  const fields=await decodeField105(input,meta,local);
  assert.deepEqual(new Uint8Array(fields.buffer),source);
  assert.deepEqual(fields.indices,[]);
  await assert.rejects(decodeField105(input.slice(1),meta,local),/Incomplete outdoor field/);
  await assert.rejects(decodeField105(input,{...meta,sha256:hash(source)},local),/revision mismatch/);
  for(const diff of [1,-1])await assert.rejects(
    decodeField105(input,{...meta,bytes:meta.bytes+diff},local),/Invalid region length/);
  await assert.rejects(decodeRegion88(input,meta,[],null,local),/revision mismatch/);
  const page=await decodeRegion88(input,{...meta,sha256:hash(source)},[],null,local);
  assert.deepEqual(page,fields);
}
console.log('Exact field and geometry bytes, revision and size guards passed.');
