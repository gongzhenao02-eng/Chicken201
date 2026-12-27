// Node 24. Compare the stock and fast loaders on the exact shipping bytes.
// No renderer, shader replacement or scene sampling needed.
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
// Node compares encoded image bytes. Browser tests cover the decoded images.
globalThis.self=globalThis;
globalThis.createImageBitmap=async blob=>({
  content:createHash('sha256').update(Buffer.from(await blob.arrayBuffer())).digest('hex')
});
import assert from 'node:assert/strict';
const site=process.argv[2];
const file=name=>pathToFileURL(resolve(site,name));
const hook=registerHooks({resolve(id,ctx,next){
  return next(id==='three'?file('vendor/three.module.js').href:id,ctx);
}});
const {GLTFLoader}=await import(file('vendor/GLTFLoader.js'));
const {CampusLoader,skipRetiredGroves}=await import(file('native/geometry85.mjs'));
hook.deregister();
const files=['assets/dku-campus-geometry.glb',...['people05','cats05','atelier29','loop83','shore','landmarks','student','student-wardrobe']
  .map(n=>'native/pack/'+n+'.bin')];
function readBuffer(name){
  const data=readFileSync(file(name));
  const buf=data[0]===31&&data[1]===139?gunzipSync(data):data;
  return buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength);
}
let totalSaved=0;
for(const name of files){
  console.log(name);
  const bytes=readBuffer(name);
  const payload=Buffer.from(bytes);
  const original=createHash('sha256').update(payload).digest('hex');
  const stock=loader=>loader.parseAsync(bytes,'');
  const fast=loader=>loader.parseAsync(bytes,'');
  async function test(parse){
    const loader=parse===fast?new CampusLoader():new GLTFLoader();
    if(name===files[0])loader.register(skipRetiredGroves);
    const before=[...loader.pluginCallbacks],sizes=[];
    const slice=ArrayBuffer.prototype.slice;
    ArrayBuffer.prototype.slice=function(start,end){
      const data=slice.call(this,start,end);
      sizes.push(data.byteLength);
      return data;
    };
    try{
      const t=performance.now(),asset=await parse(loader);
      const elapsed=performance.now()-t;
      assert.deepEqual(loader.pluginCallbacks,before);
      const nodes=[];
      asset.scene.traverse(node=>nodes.push(node));
      const copied=sizes.reduce((a,b)=>a+b,0);
      console.log(parse.name,elapsed.toFixed(1),'ms',nodes.length,'nodes',copied,'copied bytes');
      assert.equal(createHash('sha256').update(payload).digest('hex'),original);
      return {asset,nodes,copied};
    }finally{ArrayBuffer.prototype.slice=slice}
  }
  const a=await test(stock),b=await test(fast);
  assert.equal(a.nodes.length,b.nodes.length);
  assert(a.copied-b.copied>bytes.byteLength*.5,'Expected one fewer whole BIN slice');
  totalSaved+=a.copied-b.copied;
  assert.equal(a.asset.animations.length,b.asset.animations.length);
  for(const [i,clip] of a.asset.animations.entries()){
    const actual=b.asset.animations[i];
    assert.equal(clip.name,actual.name);assert.equal(clip.duration,actual.duration);
    assert.equal(clip.tracks.length,actual.tracks.length);
    for(const [j,track] of clip.tracks.entries()){
      const y=actual.tracks[j];
      assert.equal(track.name,y.name);
      assert(asView(track.values).equals(asView(y.values)));
      assert(asView(track.times).equals(asView(y.times)));
    }
  }
  function asView(array){return Buffer.from(array.buffer,array.byteOffset,array.byteLength)}
  const seen=new Map(),right=new Set();
  let attributes=0,bytesChecked=0;
  function attr(x,y){
    assert(x&&y);
    assert.deepEqual([x.itemSize,x.count,x.normalized,x.array.constructor,x.usage],
      [y.itemSize,y.count,y.normalized,y.array.constructor,y.usage]);
    assert(asView(x.array).equals(asView(y.array)),'attribute bytes');
    bytesChecked+=x.array.byteLength;attributes++;
  }
  function checkMaterial(x,y){
    if(Array.isArray(x)){
      assert.equal(x.length,y.length);x.forEach((m,i)=>checkMaterial(m,y[i]));return;
    }
    assert.deepEqual(a.asset.parser.associations.get(x),b.asset.parser.associations.get(y));
    assert.equal(x.map?.image?.content,y.map?.image?.content);
    for(const key of ['name','type','userData','transparent','depthWrite','opacity','color','metalness','roughness',
      'emissive','emissiveIntensity','alphaTest','side','transmission','ior','specularIntensity','specularColor'])
      assert.deepEqual(x[key],y[key],key);
  }
  for(let i=0;i<a.nodes.length;i++){
    const x=a.nodes[i],y=b.nodes[i];
    for(const key of ['name','type','userData','visible','matrix','matrixWorld','position','scale'])
      assert.deepEqual(x[key],y[key],key);
    assert.deepEqual(x.quaternion.toArray(),y.quaternion.toArray());
    assert.equal(x.children.length,y.children.length);
    assert.deepEqual(a.asset.parser.associations.get(x),b.asset.parser.associations.get(y));
    if(!x.isMesh)continue;
    if(x.isSkinnedMesh){
      assert.equal(x.bindMode,y.bindMode);assert.deepEqual(x.bindMatrix,y.bindMatrix);
      assert.deepEqual(x.skeleton.bones.map(o=>o.name),y.skeleton.bones.map(o=>o.name));
      assert.deepEqual(x.skeleton.boneInverses,y.skeleton.boneInverses);
    }
    checkMaterial(x.material,y.material);
    const g=x.geometry,h=y.geometry;
    if(seen.has(g)){assert.equal(seen.get(g),h);continue;}
    assert(!right.has(h));right.add(h);seen.set(g,h);
    for(const key of ['boundingBox','boundingSphere','drawRange','groups'])assert.deepEqual(g[key],h[key]);
    assert.deepEqual(Object.keys(g.attributes).sort(),Object.keys(h.attributes).sort());
    for(const name of Object.keys(g.attributes))attr(g.attributes[name],h.attributes[name]);
    if(g.index)attr(g.index,h.index);else assert(!h.index);
  }

  console.log('PASS',seen.size,'shared geometries',attributes,'attributes',bytesChecked,'compared bytes',
    a.copied-b.copied,'avoided copy bytes');
}
const loader=new CampusLoader(),plugins=[...loader.pluginCallbacks];
const ready=await Promise.all(files.slice(1,6).map(n=>{
  const task=loader.parseAsync(readBuffer(n),'');
  assert.deepEqual(loader.pluginCallbacks,plugins);
  return task;
}));
assert(ready.every(asset=>asset.scene.children.length));
const original=GLTFLoader.prototype.parseAsync;
try{
  GLTFLoader.prototype.parseAsync=async value=>value;
  for(const fallback of [new ArrayBuffer(27),new ArrayBuffer(2048),{},'',readBuffer('native/ab/academic.glb')])
    assert.equal(await loader.parseAsync(fallback,''),fallback);
  GLTFLoader.prototype.parseAsync=async()=>{throw Error('diagnostic rejection')};
  await assert.rejects(loader.parseAsync(readBuffer(files[1]),''),/diagnostic rejection/);
  assert.deepEqual(loader.pluginCallbacks,plugins);
}finally{GLTFLoader.prototype.parseAsync=original}
console.log('PASS parallel, fallback and plugin scope;',totalSaved,'bytes across fixture files');
