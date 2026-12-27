// The same material decisions and byte sequences must survive a private
// index-slot reuse. Set a spread of eligibility/rejection cases and compare
// all actual V119 pages, including the page-0 shared attributes.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const [oldSite,newSite]=process.argv.slice(2);
assert(oldSite&&newSite,'usage: node regions.mjs oldWeb newWeb');
function file(site,id){return pathToFileURL(resolve(site,id))}
const vendor=file(newSite,'vendor/three.module.js');
registerHooks({resolve(id,ctx,next){
  if(id==='three')return {url:vendor.href,shortCircuit:true};
  return next(id,ctx);
}});
const T=await import(vendor);
function checks(owned){
  const record=i=>({primitive:{attributes:{POSITION:0},indices:i}});
  const records=[1,2,3,4,5,6,6,7,8,9].map(record);
  const doc={accessors:Array.from({length:10},(_,i)=>({bufferView:i})),
    bufferViews:Array.from({length:10},(_,i)=>({byteLength:i===3?60:10}))};
  // A shared page, duplicated accessor, repeated offsets, containment,
  // partial overlap with an attribute, and two private, touching slots.
  const slots=[[1,0],[1,10],[1,20],[1,30],[1,40],[1,78],[1,90],[0,100],[1,6],[1,90]];
  assert.equal(owned({id:0,records},doc,slots).size,0);
  assert.deepEqual([...owned({id:1,records},doc,slots)],[records[1]]);
  slots[8]=[1,100];
  assert.deepEqual([...owned({id:1,records},doc,slots)],[records[0],records[1],records[8]]);
}
async function load(site,mode){
  const {campusLibrary,privateIndexSlots}=await import(file(site,'native/regions86.mjs'));
  const {compactRelief}=await import(file(site,'native/iris.mjs'));
  if(site===newSite)checks(privateIndexSlots);
  const read=id=>readFileSync(file(site,'native/'+id));
  const data=JSON.parse(read('pack/campus.json'));
  globalThis.fetch=async id=>{
    assert.match(id,/^pack\/iris86(?:\.json|-\d+(?:\.gz)?\.bin)$/);
    return new Response(read(id));
  };
  const {stream,children}=await campusLibrary(data,[166.11,242.45]);
  const material={name:'Relief',isRawShaderMaterial:true,side:T.DoubleSide,depthWrite:true};
  const skip={...material,side:T.FrontSide};
  const batches=Object.fromEntries(children.map(({geometry,name},i)=>[name,
    {geometry,material:mode==='mixed'&&i%5===0?skip:material,instanceMatrix:{count:1}}]));
  compactRelief(Object.values(batches),stream.earlyIndices);
  stream.bind(batches,compactRelief);
  assert.equal(await stream.start(),true);
  // The last published page resolves complete just before work()'s finally.
  await new Promise(resolve=>setImmediate(resolve));
  const stats=stream.diagnostics();
  assert.equal(stats.remaining,0);assert.equal(stats.stagedBytes,0);
  const digest=createHash('sha256'),seen=new Set();
  let bytes=0,clips=0,triangles=0;
  function add(a){
    if(!a)return;
    assert(a.byteOffset+a.byteLength<=a.buffer.byteLength);
    const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength);
    digest.update(a.constructor.name+' '+a.length+' ');digest.update(b);
    if(seen.has(a.buffer))return;
    bytes+=a.buffer.byteLength;seen.add(a.buffer);
  }
  for(const {name,geometry:g} of children){
    assert.equal(g.userData.waiting86,0);
    digest.update(name);
    for(const key of Object.keys(g.attributes).sort()){
      const attr=g.attributes[key];
      digest.update(key+':'+attr.itemSize+':'+attr.normalized);
      add(attr.array);
    }
    add(g.index.array);
    triangles+=g.index.count/3;
    if(g.userData.clipBounds88){clips++;add(g.userData.clipBounds88)}
  }
  const result={meshes:children.length,triangles,clips,digest:digest.digest('hex')};
  stream.dispose();
  console.log(JSON.stringify({site,mode,bytes,buffers:seen.size,...result}));
  return {bytes,result};
}
for(const mode of ['relief','mixed']){
  const before=await load(oldSite,mode),after=await load(newSite,mode);
  assert.deepEqual(after.result,before.result);
  assert(after.bytes<before.bytes);
  console.log('Verified',mode,'MiB released',((before.bytes-after.bytes)/2**20).toFixed(2));
}
