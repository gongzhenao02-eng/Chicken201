// Optional V117 comparison against the original Git tree after a Web build.
// Selects 180 forward and 180 reverse camera poses. BENCHMARK=1 measures
// only the packed facade selectors using the same full campus GLB twice.
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const base=new URL('../../../dku-online/',import.meta.url);
const hook=registerHooks({resolve(specifier,ctx,next){
 if(specifier==='three')return next(new URL('vendor/three.module.js',base).href,ctx);
 return next(specifier,ctx);
}});
const T=await import('three');
const {GLTFLoader}=await import(new URL('vendor/GLTFLoader.js',base));
const {parseCampus119,skipRetiredGroves}=await import(new URL('native/geometry85.mjs',base));
const path='src/native87/blocks85.mjs';
const ref=process.env.DKU_V117||'8e224f85a3a21c978af17ce7d6250207b08e8e93';
const previous=await import('data:text/javascript;base64,'+execFileSync('git',['show',ref+':dku-online/'+path],{cwd:base}).toString('base64'));
const current=await import(new URL(path,base));
hook.deregister();
const data=JSON.parse(readFileSync(new URL('native/pack/campus.json',base),'utf8'));
const loader=new GLTFLoader().register(skipRetiredGroves);
const bytes=readFileSync(new URL('assets/dku-campus-geometry.glb',base));
const asset=await parseCampus119(loader,bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length));
const model=asset.scene;
model.updateMatrixWorld(true);
const mats=new Map();
model.traverse(o=>{
 if(!o.isMesh)return;
 const name=o.parent?.userData.name||o.userData.name;
 if(/^(AB |IB |LIB )\|/.test(name))o.layers.enable(2);
 const row=data.finishes[asset.parser.associations.get(o.material)?.materials]||data.finishes.find(r=>r[0]===o.material.name);
 if(!row||row[1]<0)return;
 if(!mats.has(o.material))mats.set(o.material,new T.RawShaderMaterial({name:o.material.name,side:T.DoubleSide,uniforms:{profile26:{value:new T.Vector4().fromArray(row,1)}}}));
 o.material=mats.get(o.material);
});
function stage(module){
 const scene=model.clone(true);scene.traverse(o=>{o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false;});
 const select=module.campusBatches(scene);const packs=scene.children.at(-1).children;
 const mask=[];scene.traverse(o=>{if(o.userData.packed86!==undefined)mask.push(o);});
 return {mask,packs,select};
}
const a=stage(previous),b=stage(current);
assert(a.mask.length>0&&a.packs.length>0);
assert.equal(a.mask.length,b.mask.length);assert.equal(a.packs.length,b.packs.length);
const [u,v,e,s]=data.anchor,k=data.meterScale;
const points=data.loop83.path.map(([x,z])=>[(x-u)/k+e,(z-v)/k+s]);
const cam=new T.PerspectiveCamera(50,16/9,.09,1500),matrix=new T.Matrix4();
const poses=[];
for(let j=0;j<180;j++){
 const n=Math.floor(j*points.length/180),[x,z]=points[n],[x1,z1]=points[(n+1)%points.length];
 cam.position.set(x,2,z);cam.lookAt(x1,1.95,z1);
 cam.fov=[42,60,48,90][j%4];cam.aspect=[16/9,9/16,1][j%3];
 cam.updateMatrixWorld(true);cam.updateProjectionMatrix();
 poses.push(new T.Frustum().setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)));
}
poses.push(...poses.slice().reverse());
let compared=0;
for(const pose of poses){
 a.select(pose);b.select(pose);
 for(let j=0;j<a.mask.length;j++)assert.equal(a.mask[j].userData.packed86,b.mask[j].userData.packed86);
 for(let j=0;j<a.packs.length;j++){
  const x=a.packs[j].geometry,y=b.packs[j].geometry;
  assert.deepEqual(x.drawRange,y.drawRange);assert.equal(x.index.version,y.index.version);
  assert.deepEqual(x.index.updateRanges,y.index.updateRanges);
  const count=x.drawRange.count;compared+=count;
  assert.equal(Buffer.compare(Buffer.from(x.index.array.buffer,0,2*count),Buffer.from(y.index.array.buffer,0,2*count)),0);
 }
}
assert(compared>0);
console.log('PASS V117 vs spatial facade order, uploads and draw ranges',
  {candidates:a.mask.length,packs:a.packs.length,poses:poses.length,compared});
if(process.env.BENCHMARK){
 const times=[[],[]];
 for(let run=0;run<10;run++)for(const i of run%2?[1,0]:[0,1]){
  const pass=i?b:a;
  const start=performance.now();
  for(let repeat=0;repeat<7;repeat++)for(const f of poses)pass.select(f);
  times[i].push(+(performance.now()-start).toFixed(2));
 }
 console.log({viewsPerTrial:poses.length*7,times,medianMs:times.map(t=>t.slice(1).sort((a,b)=>a-b)[4])});
}
