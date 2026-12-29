// Node 24.2+ with the bundled Three.js. No downloads or output files.
// node tests/native/v87/verifyregions.mjs [path/to/V85/native/pack/iris.bin]
// Without a source file we reconstruct the reference GLB in memory and
// authenticate it against the original asset digest before comparison.
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const native=new URL('../../../dku-online/native/',import.meta.url);
const vendor=new URL('../../../dku-online/vendor/three.module.js',import.meta.url);
registerHooks({resolve(id,context,next){
  if(id==='three')return {url:vendor.href,shortCircuit:true};
  return next(id,context);
}});
const readJSON=file=>JSON.parse(readFileSync(new URL(file,native),'utf8'));
const data=readJSON('pack/campus.json');
const manifest=readJSON('pack/iris86.json');
const source=data.assets['iris.bin'];

function reconstruct(){
  const {header,slots,chunks,gaps}=manifest;
  assert.equal(manifest.length,source.bytes);
  assert.equal(manifest.sha256,source.sha256);
  const out=Buffer.alloc(source.bytes);
  let views;
  for(const [id,chunk] of chunks.entries()){
    assert.match(chunk.file,/^iris86-\d+(?:\.gz)?\.bin$/);
    const wire=readFileSync(new URL('pack/'+chunk.file,native));
    assert.equal(wire.length,chunk.wireBytes??chunk.bytes);
    const bytes=chunk.encoding==='gzip'?gunzipSync(wire):wire;
    assert.equal(bytes.length,chunk.bytes);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),chunk.sha256);
    if(id===0){
      bytes.copy(out,0,0,header);
      views=JSON.parse(out.toString('utf8',20,header-8)).bufferViews;
      assert.equal(slots.length,views.length);
      for(const [offset,start,size] of gaps)bytes.copy(out,header+offset,start,start+size);
    }
    for(const [i,[owner,start]] of slots.entries()){
      if(id!==owner)continue;
      const v=views[i];
      assert.equal(bytes.copy(out,header+v.byteOffset,start,start+v.byteLength),v.byteLength);
    }
  }
  return out;
}

function exactBuffer(bytes){
  const {buffer,byteOffset,byteLength}=bytes;
  return !byteOffset&&byteLength===buffer.byteLength?buffer:buffer.slice(byteOffset,byteOffset+byteLength);
}

// Only replace transport. The application reads its actual manifest and
// calls its own background scheduler, integrity checks and geometry loader.
export async function fixture(input){
  const reference=input?readFileSync(resolve(input)):reconstruct();
  assert.equal(reference.length,source.bytes,'V85 iris.bin length');
  const sha256=createHash('sha256').update(reference).digest('hex');
  assert.equal(sha256,source.sha256,'V85 iris.bin digest');
  const original=exactBuffer(reference);
  const requests=new Map();
  globalThis.fetch=async path=>{
    if(path==='pack/iris.bin')return {ok:true,arrayBuffer:async()=>original};
    assert.match(path,/^pack\/iris86(?:\.json|-\d+(?:\.gz)?\.bin)$/);
    requests.set(path,(requests.get(path)||0)+1);
    const bytes=readFileSync(new URL(path,native));
    return {ok:true,arrayBuffer:async()=>exactBuffer(bytes),json:async()=>JSON.parse(bytes.toString('utf8'))};
  };
  const {campusLibrary}=await import('../../../dku-online/native/regions86.mjs');
  const prepared=await campusLibrary(data,[0,0]);
  const deferred=prepared.children.filter(c=>c.geometry.userData.waiting86).length;
  assert(deferred>0,'Expected deferred geometry at the initial viewpoint');
  async function finish(){
    const ok=await prepared.stream.start();
    if(!ok)prepared.stream.visible([],{x:0,z:0}); // Surface the original I/O error.
    assert(ok,'Region load did not finish');
    for(const chunk of manifest.chunks)assert.equal(requests.get('pack/'+chunk.file),1,chunk.file);
    for(const {name,geometry} of prepared.children)assert.equal(geometry.userData.waiting86,0,name);
  }
  return {data,prepared,original,sha256,finish,deferred};
}

async function verify(input){
  const {prepared,original,sha256,finish,deferred}=await fixture(input);
  const {readLibrary}=await import('../../../dku-online/native/geometry85.mjs');
  const expected=await readLibrary(original,source.bytes);
  assert.equal(prepared.children.length,expected.children.length,'Mesh count');
  // Prior to streaming, even unloaded geometry must be addressable and
  // expose the same bounds used to decide whether to request the region.
  const initial=prepared.children.map(({name,geometry},i)=>{
    const ref=expected.children[i];
    assert.equal(name,ref.name,'Node order at '+i);
    assert(geometry.boundingBox.equals(ref.geometry.boundingBox),'Initial bounds '+name);
    if(geometry.userData.waiting86)assert(!geometry.attributes.position,'Premature vertex allocation '+name);
    return geometry;
  });
  // REGION_BENCH=1 isolates prediction bookkeeping, before the idle
  // transfer slot opens. No fetches, GL draws or frame pacing are timed.
  const bench=process.env.REGION_BENCH==='1';
  if(bench){
    const eye={x:0,z:0},none=[],world=(x,z)=>[x,z],samples=[];
    for(let run=0;run<9;run++){
      prepared.stream.route([[0,0],[22,16],[113,60]],0,world);
      const start=performance.now();
      for(let i=0;i<240;i++){
        eye.x=i*.04;
        prepared.stream.visible(none,eye,true,i*.25,4);
      }
      samples.push(+(performance.now()-start).toFixed(3));
    }
    const {hintScans}=prepared.stream.diagnostics();
    console.log({turnsPerRun:240,medianMs:[...samples].sort((a,b)=>a-b)[4],samples,hintScans});
  }
  await finish();
  if(bench){
    const {stagingCount,stagedRecords}=prepared.stream.diagnostics();
    console.log({stagingCount,stagedRecords});
  }
  const counts={position:0,color:0,uv:0,indices:0};
  let comparedBytes=0;
  function compare(key,actual,ref,description){
    assert.equal(!!actual,!!ref,description+' presence');
    if(!ref)return;
    for(const prop of ['count','itemSize','normalized'])assert.equal(actual[prop],ref[prop],description+' '+prop);
    assert.equal(actual.array.constructor,ref.array.constructor,description+' component type');
    const slice=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
    const a=slice(actual.array),b=slice(ref.array);
    assert.equal(a.length,b.length,description+' length');
    if(!a.equals(b)){
      const offset=a.findIndex((value,i)=>value!==b[i]);
      assert.fail(description+' differs at byte '+offset+' ('+a[offset]+' vs '+b[offset]+')');
    }
    counts[key]++;
    comparedBytes+=a.length;
  }
  for(const [i,{name,geometry:g}] of prepared.children.entries()){
    const ref=expected.children[i];
    assert.equal(name,ref.name,'Final node order at '+i);
    assert.equal(g,initial[i],'Changed geometry identity '+name);
    assert(g.boundingBox.equals(ref.geometry.boundingBox),'Final bounds '+name);
    assert.deepEqual(Object.keys(g.attributes).sort(),Object.keys(ref.geometry.attributes).sort(),name);
    for(const key of ['position','color','uv'])compare(key,g.attributes[key],ref.geometry.attributes[key],name+' '+key);
    // Check independently surveyed ranges in the original index order. This
    // also catches accidental deletion of a fence section or one of the poles.
    if(name==='fw44Sport'||name==='farfw44Sport'){
      const close=name==='fw44Sport', first=close?2836:1060, bank=close?6502:4454, gap=close?724:184;
      const expected=ref.geometry.index, seq=expected.array;
      const keep=[...seq.subarray(first*3,bank*3)];
      for(let j=0;j<5;j++){
        const a=bank+gap+(gap+20)*j;
        keep.push(...seq.subarray(a*3,(a+20)*3));
      }
      assert.equal(keep.length,3*(close?3766:3494));
      compare('indices',g.index,new expected.constructor(new Uint16Array(keep),1),name+' filtered indices');
    }else compare('indices',g.index,ref.geometry.index,name+' indices');
  }
  assert.equal(counts.position,initial.length);
  assert.equal(counts.color,initial.length);
  assert.equal(counts.indices,initial.length);
  console.log(JSON.stringify({reference:input?'V85 file':'reassembled GLB',sha256,chunks:manifest.chunks.length,
    meshes:initial.length,deferred,attributes:counts,comparedBytes,mismatches:0},null,2));
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  assert(process.argv.length<=3,'Usage: node verifyregions.mjs [V85 iris.bin]');
  await verify(process.argv[2]);
}
