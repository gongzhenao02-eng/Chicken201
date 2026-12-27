// Run with Node 24+ at repo root. Measure just the original Three
// updateMatrixWorld call and its parked counterpart on the SAME objects.
// No rendering, frame-rate estimates or geometry simplification.
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {parkTransforms113} from '../../../dku-online/src/native87/pacing113.mjs';
const web=new URL('../../../dku-online/',import.meta.url);
const hooks=registerHooks({resolve(id,ctx,next){
 if(id==='./daylight.mjs')return next(new URL('native/daylight.mjs',web).href,ctx);
 if(id==='../vendor/GLTFLoader.js'&&ctx.parentURL.endsWith('/geometry85.mjs'))
  return next(new URL('vendor/GLTFLoader.js',web).href,ctx);
 if(id==='three')return next(new URL('vendor/three.module.js',web).href,ctx);
 if(id==='./public-assets.mjs'&&ctx.parentURL.endsWith('/loop83.mjs'))
  return next('data:text/javascript,export const art=file=>globalThis.loopFile(file);',ctx);
 return next(id,ctx);
}});
globalThis.self=globalThis;
// The ring has one embedded image. Texture pixels are irrelevant for matrix
// tests. Three still parses the real nodes, geometry, materials and transforms.
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const T=await import('three');
const {GLTFLoader}=await import('../../../dku-online/vendor/GLTFLoader.js');
const {MeshoptDecoder}=await import('../../../dku-online/vendor/meshopt_decoder.module.js');
const {skipRetiredGroves}=await import('../../../dku-online/native/geometry85.mjs');
const {removeLegacyGroves}=await import('../../../dku-online/native/iris.mjs');
const {installLoop}=await import('../../../dku-online/src/native87/loop83.mjs');
hooks.deregister();
const read=name=>readFileSync(new URL(name,web));
const data=JSON.parse(read('native/pack/campus.json'));
function bytes(name){
 const buf=read(name);
 return buf.byteOffset===0&&buf.byteLength===buf.buffer.byteLength?buf.buffer:buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength);
}
function fixedNodes(model){
 model.updateMatrixWorld(true);
 const fixed=[];
 model.traverse(o=>{
  o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false;
  fixed.push([o,o.matrixWorld.toArray()]);
 });
 return fixed;
}
function unchanged(nodes){
 for(const [o,m] of nodes)assert.deepEqual(o.matrixWorld.elements,m,o.name);
}
function probe(name,model,old,nodes){
 const now=model.updateMatrixWorld;
 assert.notEqual(now,old);
 const med=(a,f)=>+a.sort((a,b)=>a-b)[Math.floor(a.length*f)].toFixed(5);
 const times=[[],[]],repeat=48;
 for(let cycle=0;cycle<36;cycle++){
  for(const i of cycle%2?[1,0]:[0,1]){
   const fn=i?now:old,t=performance.now();
   for(let k=0;k<repeat;k++)fn.call(model,true);
   const dt=(performance.now()-t)/repeat;
   if(cycle>=6)times[i].push(dt);
  }
 }
 unchanged(nodes);
 console.log(name,'fixed nodes',nodes.length,'CPU ms/update [standard, parked] median',times.map(v=>med(v,.5)),'p95 of batch averages',times.map(v=>med(v,.95)));
}
const camera=new T.PerspectiveCamera(55,1.8,.1,700),frustum=new T.Frustum(),vp=new T.Matrix4();
await MeshoptDecoder.ready;
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(skipRetiredGroves);
const {scene:model}=await loader.parseAsync(bytes('assets/dku-campus-geometry.glb'),'');
loader.unregister(skipRetiredGroves);
removeLegacyGroves(model);
const nodes=fixedNodes(model);
assert(nodes.length>2000);
const before=model.updateMatrixWorld;
const mobile=new T.Group(),tip=new T.Object3D(),deep=new T.Group(),moving=new T.Object3D();
deep.matrixAutoUpdate=deep.matrixWorldAutoUpdate=false;
mobile.add(tip);deep.add(moving);model.add(mobile,deep);
parkTransforms113(model);
for(let i=1;i<=72;i++){
 const x=i*.25,z=-i*.5;
 mobile.position.set(x,i,z);tip.position.set(1,0,3);
 moving.position.set(z,i,x);
 mobile.visible=i%2===0;
 model.updateMatrixWorld(i%2===1);
 assert.deepEqual(new T.Vector3().setFromMatrixPosition(tip.matrixWorld).toArray(),[x+1,i,z+3]);
 assert.deepEqual(new T.Vector3().setFromMatrixPosition(moving.matrixWorld).toArray(),[z,i,x]);
}
probe('Campus GLB + moving siblings',model,before,nodes);
const added=new T.Object3D();model.remove(mobile);model.add(added);added.position.set(12,5,2);
model.updateMatrixWorld(true);assert.equal(added.matrixWorld.elements[12],12);unchanged(nodes);
console.log('PASS campus matrices, direct and nested dynamic siblings, invisible parents, new child fallback.');
globalThis.loopFile=async file=>({ok:true,arrayBuffer:()=>bytes('native/'+file)});
const world=new T.Scene();
const cull=await installLoop(world,loader,data,{},{}),loop=world.children[0];
const stationary=[];
loop.traverse(node=>stationary.push([node,node.matrixWorld.toArray()]));
assert(stationary.length>200);
const original=T.Object3D.prototype.updateMatrixWorld;
const views=new Set();
for(let i=0;i<24;i++){
 const angle=i*Math.PI/12;
 camera.position.set(30,4,20);
 camera.lookAt(30+Math.sin(angle),3.85,20+Math.cos(angle));
 camera.updateMatrixWorld(true);
 frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 cull(camera.position,true,false,true,frustum);
 const visible=stationary.filter(([node])=>node.visible&&node.isMesh);
 views.add(visible.map(([node])=>node.uuid).join('|'));
 loop.updateMatrixWorld(true);
 unchanged(stationary);
}
assert(views.size>1);
cull(camera.position,false,false,false,frustum);assert.equal(loop.visible,false);
probe('Campus loop GLB',loop,original,stationary);
const runner=new T.Object3D();loop.add(runner);runner.position.z=7;loop.updateMatrixWorld(true);
assert.equal(runner.matrixWorld.elements[14],7);
console.log('PASS ring matrices,',views.size,'visibility sets at fixed camera origin, inactivity and new child fallback.');
