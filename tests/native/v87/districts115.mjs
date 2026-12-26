// node tests/native/v87/districts115.mjs [V114 git SHA]
// Same building GLB, horizon asset, Three and camera route. Compare the
// full installed building subtrees after near/far switching and batching.
// Time only updateMatrixWorld, excluding loaders, culling, validation and GL.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import assert from 'node:assert/strict';
import {parkTransforms113} from '../../../dku-online/src/native87/pacing113.mjs';
const web=new URL('../../../dku-online/',import.meta.url);
const baseline=process.argv[2]||'ea61e16';
assert.match(baseline,/^[a-f0-9]{7,40}$/);
registerHooks({resolve(id,ctx,next){
  return id==='three'?next(new URL('vendor/three.module.js',web).href,ctx):next(id,ctx);
}});
const T=await import('three');
const {GLTFLoader}=await import('../../../dku-online/vendor/GLTFLoader.js');
const {MeshoptDecoder}=await import('../../../dku-online/vendor/meshopt_decoder.module.js');
const {skipRetiredGroves}=await import('../../../dku-online/native/geometry85.mjs');
const {architecture,removeLegacyGroves}=await import('../../../dku-online/native/iris.mjs');
const {installPools}=await import('../../../dku-online/native/ib-pools.mjs');
const {installApproaches}=await import('../../../dku-online/native/approaches.mjs');
const {installWaterways}=await import('../../../dku-online/native/waterways.mjs');
const read=name=>readFileSync(new URL(name,web));
const data=JSON.parse(read('native/pack/campus.json'));
const bytes=read('assets/dku-campus-geometry.glb');
globalThis.fetch=async p=>({ok:true,arrayBuffer:async()=>read('native/'+p).buffer});
await MeshoptDecoder.ready;
async function load(name,prior){
  const item='src/native87/'+name;
  let code=prior?execFileSync('git',['show',baseline+':dku-online/'+item],{encoding:'utf8',cwd:web}):read(item).toString();
  if(name.endsWith('.ts'))code=stripTypeScriptTypes(code);
  code=code.replace(/from '\.\/([^']+)'/g,(_,d)=>"from '"+new URL('native/'+d,web).href+"'");
  return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
}
async function install(prior){
  const {districts}=await load('distance36.ts',prior);
  const {campusBatches}=await load('blocks85.mjs',prior);
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(skipRetiredGroves);
  const asset=await loader.parseAsync(bytes.buffer,'');
  loader.unregister(skipRetiredGroves);
  const model=asset.scene,mats=new Map();
  removeLegacyGroves(model);
  model.updateMatrixWorld(true);
  model.traverse(o=>{
    o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false;
    if(!o.isMesh)return;
    const row=data.finishes[asset.parser.associations.get(o.material)?.materials]||data.finishes.find(r=>r[0]===o.material.name);
    if(!row||row[1]<0)return;
    const name=o.material.name;
    if(!mats.has(name))mats.set(name,new T.RawShaderMaterial({name,side:T.DoubleSide,
      transparent:name.startsWith('SC | pane '),uniforms:{profile26:{value:new T.Vector4().fromArray(row,1)}}}));
    o.material=mats.get(name);
  });
  // Follow the same retired and mirror-only source nodes as view.ts.
  const obsolete=[],retired=new Set(data.fieldReplace),hidden=new Set(data.court47.retire);
  model.traverse(o=>{
    const name=o.userData.name;
    if(!name)return;
    if(o.userData['Campus group']==='Athletics grandstand'&&retired.has(name))obsolete.push(o);
    else if(hidden.has(name))o.traverse(v=>{v.visible=false;v.layers.disableAll();});
    else if(/^(AB |IB |LIB )\|/.test(name)||['Projecting white roof with open sunshade bays','Bowed east atrium curtain wall','Lake terrace podium'].includes(name))
      o.traverse(v=>{if(v.isMesh)v.layers.enable(2);});
  });
  assert.equal(obsolete.length,retired.size);
  for(const o of obsolete)o.removeFromParent();
  const cull=architecture(model,data.detailBands);
  const adjust=await districts(loader,asset,data,new T.RawShaderMaterial({name:'Distant',side:T.DoubleSide}));
  const pack=campusBatches(model);
  const packed=model.getObjectByName('Campus opaque finishes');
  const layers=data.lod36.groups.map(([id])=>model.getObjectByName(id));
  assert.ok(layers.length&&packed.children.length);
  const finishes={relief:()=>new T.MeshBasicMaterial(),basin:()=>new T.MeshBasicMaterial()};
  installPools(model,finishes);
  installWaterways(model,finishes);
  installApproaches(T,model,finishes);
  // Keep a moving sibling just like the small optional detail assemblies.
  const mobile=new T.Group(),tip=new T.Object3D();
  mobile.add(tip);model.add(mobile);
  const nodes=[];
  model.traverse(node=>nodes.push(node));
  parkTransforms113(model);
  return {cull,adjust,pack,model,nodes,layers,packed,tip,mobile,times:[]};
}
const before=await install(true),after=await install(false);
assert.equal(before.nodes.length,after.nodes.length);
assert.equal(before.packed.children.length,after.packed.children.length);
const [u,v,e,s]=data.anchor,k=data.meterScale;
const poses=data.loop83.path.map(([a,b])=>[(a-u)/k+e,(b-v)/k+s]);
const cam=new T.PerspectiveCamera(48,16/9,.09,770),frustum=new T.Frustum(),matrix=new T.Matrix4();
let near=0,far=0,indices=0;
const views=360;
for(let sample=-views;sample<views;sample++){
  const i=(sample+views)%views;
  const [x,z]=poses[Math.floor(i*poses.length/views)],yaw=i*.063,angle=.15+.12*Math.sin(i/35);
  const rx=4.24,ry=2.38;
  cam.position.set(x,2,z);
  cam.lookAt(x-Math.sin(yaw),2-Math.tan(angle),z-Math.cos(yaw));cam.updateMatrixWorld();
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  for(const r of i%2?[before,after]:[after,before]){
    r.cull(x,2,z,rx,ry,Math.sin(angle),Math.cos(angle),Math.sin(yaw),Math.cos(yaw),frustum,cam.position,1.63);
    r.adjust(cam.position,[0,86,134,217][(i/15|0)%4],frustum);
    r.pack(frustum);
    r.mobile.position.set(x,2,z);r.tip.position.set(3,i,4);
    const start=performance.now();
    r.model.updateMatrixWorld(true);
    if(sample>=0)r.times.push(performance.now()-start);
    assert.deepEqual(new T.Vector3().setFromMatrixPosition(r.tip.matrixWorld).toArray(),[x+3,i+2,z+4]);
  }
  if(sample<0)continue;
  for(const layer of after.layers){if(layer.visible)far++;else near++;}
  for(let j=0;j<before.nodes.length;j++){
    const a=before.nodes[j],b=after.nodes[j];
    assert.ok(a.visible===b.visible&&a.matrixWorld.equals(b.matrixWorld));
    if(a.isMesh)assert.ok(a.geometry.drawRange.start===b.geometry.drawRange.start&&a.geometry.drawRange.count===b.geometry.drawRange.count);
  }
  for(let j=0;j<before.packed.children.length;j++){
    const a=before.packed.children[j].geometry,b=after.packed.children[j].geometry;
    const end=a.drawRange.count;
    assert.deepEqual(a.index.array.subarray(0,end),b.index.array.subarray(0,end));
    indices+=end;
  }
}
assert.ok(near&&far&&indices);
function percentiles({times}){
  times.sort((a,b)=>a-b);
  return [.5,.95].map(p=>+times[Math.ceil(p*views)-1].toFixed(5));
}
// Instrument a final untimed call only. Leave the original hidden classes
// and dispatch paths untouched throughout the actual benchmark.
for(const r of [before,after]){
  r.visits=0;
  for(const node of r.nodes){
    if(node===r.model)continue;
    const fn=node.updateMatrixWorld;
    node.updateMatrixWorld=function(force){r.visits++;fn.call(this,force);};
  }
  r.model.updateMatrixWorld(true);
}
assert.ok(before.visits>after.visits+1000);
console.log(JSON.stringify({baseline,views,nodes:after.nodes.length,groups:after.layers.length,
  near,far,indices,descendantCalls:[before.visits,after.visits],
  msP50P95:{before:percentiles(before),after:percentiles(after)}},null,2));
