// node tests/native/v87/instances114.mjs [V113 git hash]
// Same real GLB, streaming data, wall tests and warmed bounds in both runs.
// Count submitted geometry and CPU time, not frame rate or GPU time.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';import { registerHooks } from 'node:module';
import {fixture} from './verifyregions.mjs';
registerHooks({resolve(spec,ctx,next){return spec==='three'?{url:new URL('../../../dku-online/vendor/three.module.js',import.meta.url).href,shortCircuit:true}:next(spec,ctx)}});
const T=await import('three');
const {GLTFLoader}=await import('../../../dku-online/vendor/GLTFLoader.js');
const {MeshoptDecoder}=await import('../../../dku-online/vendor/meshopt_decoder.module.js');
const {skipRetiredGroves}=await import('../../../dku-online/native/geometry85.mjs');
await MeshoptDecoder.ready;
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(skipRetiredGroves);
const {data,prepared,finish}=await fixture();
const modelBytes=fs.readFileSync(new URL('../../../dku-online/assets/dku-campus-geometry.glb',import.meta.url));
const asset=await loader.parseAsync(modelBytes.buffer,'');
const model=asset.scene;model.updateMatrixWorld(true);
import assert from 'node:assert/strict';
const {court,architecture}=await import('../../../dku-online/native/iris.mjs');
const {campusBatches}=await import('../../../dku-online/native/blocks85.mjs');
const {surveyTrimmer}=await import('../../../dku-online/native/trim85.mjs');
const {districts}=await import('../../../dku-online/native/distance36.mjs');
const {campusOcclusion}=await import('../../../dku-online/src/native87/occlusion86.mjs');
// A closed wall, a view through its cut-out and a crown just outside frame.
// Iris placement matrices are immutable. Reordering them must invalidate
// the compacted upload range without modifying pending source updates.
function checkInstances(){
  const cam=new T.PerspectiveCamera(60,1.5,.1,100);
  cam.position.set(0,2,0);cam.updateMatrixWorld();
  const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  const model=new T.Group(),eye={value:new T.Vector4()};
  const wall=new T.Mesh(new T.PlaneGeometry(8,6),new T.RawShaderMaterial({
    side:T.DoubleSide,uniforms:{profile26:{value:new T.Vector4(1)},campus_eye26:eye}
  }));
  wall.position.set(0,3,-5);model.add(wall);model.updateMatrixWorld(true);
  const geom=new T.BoxGeometry(.2,.2,.2,5,5,5);
  geom.computeBoundingBox();
  const relief=new T.RawShaderMaterial({name:'Relief'});
  const o=new T.InstancedMesh(geom,relief,4);
  const active=[o],occ=campusOcclusion(model,{o},active,true);
  const source=o.instanceMatrix;
  source.addUpdateRange(16,16);source.needsUpdate=true;
  const xyz=(x,z)=>new T.Matrix4().makeTranslation(x,2,z);
  const poses=[xyz(0,-4),xyz(1,-8),xyz(2,-4),xyz(-80,-8)];
  function place(slots){
    o.userData.slots=slots;
    slots.forEach((pose,i)=>o.setMatrixAt(i,pose));
    source.needsUpdate=true;
  }
  place(poses);
  function check(xs){
    const saved=source.array.slice();
    occ.apply(cam,f);
    assert.deepEqual(Array.from({length:o.count},(_,i)=>o.instanceMatrix.array[i*16+12]),xs);
    assert.equal(o.visible,xs.length>0);
    const attr=o.instanceMatrix;
    occ.restore();
    assert(o.visible&&o.instanceMatrix===source&&o.count===4);
    assert.deepEqual(source.array,saved);
    assert.deepEqual(source.updateRanges,[{start:16,count:16}]);
    return attr;
  }
  const packed=check([0,2]),version=packed.version;
  assert.notEqual(packed,source);
  packed.clearUpdateRanges();
  assert.equal(check([0,2]).version,version);
  assert.deepEqual(packed.updateRanges,[]);
  place([poses[2],poses[1],poses[0],poses[3]]);
  assert.equal(check([2,0]),packed);
  assert.deepEqual(packed.updateRanges,[{start:0,count:32}]);
  place(poses);
  eye.value.set(0,1.5,-8,1.8);
  assert.equal(check([0,1,2]),source);
  eye.value.w=0;
  for(const flag of ['transparent','mirror','waiting','fauna','colour','sluice']){
    const reset={
      transparent:()=>{relief.transparent=true;return ()=>{relief.transparent=false}},
      mirror:()=>{o.layers.enable(2);return ()=>o.layers.disable(2)},
      waiting:()=>{geom.userData.waiting86=true;return ()=>{geom.userData.waiting86=false}},
      fauna:()=>{o.material=new T.ShaderMaterial({uniforms:{species:{value:2}}});return ()=>{o.material=relief}},
      colour:()=>{o.setColorAt(0,new T.Color());return ()=>{o.instanceColor=null}},
      sluice:()=>{relief.uniforms.profile26={value:new T.Vector4(24,0,0,-1)};return ()=>{delete relief.uniforms.profile26}}
    }[flag]();
    assert.equal(check([0,1,2,-80]),source,flag);
    reset();
  }
  wall.visible=false;
  place([xyz(4,-4),xyz(5,-4),xyz(6,-4),xyz(7,-4)]);
  check([]);
  o.material=new T.ShaderMaterial({uniforms:{botanical:{value:1},species:{value:0}}});
  check([4,5,6,7]); // No certified wind envelope means no exclusion.
  o.userData.tiers=[geom.boundingBox.clone().expandByScalar(.35)];
  check([4]);
  cam.layers.enable(2);check([4,5,6,7]);
}
checkInstances();

let reference=campusOcclusion;
const ref=process.argv[2];
if(ref){
  assert.match(ref,/^[0-9a-f]{7,40}$/);
  const src=new URL('../../../dku-online/src/native87/',import.meta.url);
  const code=execFileSync('git',['show',ref+':dku-online/src/native87/occlusion86.mjs'],{cwd:src,encoding:'utf8'})
    .replace(/from '\.\/([^']+)'/g,(_,dep)=>"from '"+new URL(dep,src).href+"'");
  reference=(await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))).campusOcclusion;
}
const world=new T.Scene();
world.add(model);
const mats=new Map(),eye={value:new T.Vector4()};
model.traverse(o=>{
 o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false;
 if(!o.isMesh)return;
 const row=data.finishes[asset.parser.associations.get(o.material)?.materials]||data.finishes.find(r=>r[0]===o.material.name);
 if(!row||row[1]<0)return;
 const id=o.material.name;
 if(!mats.has(id))mats.set(id,new T.RawShaderMaterial({name:id,side:T.DoubleSide,transparent:id.startsWith('SC | pane '),uniforms:{profile26:{value:new T.Vector4().fromArray(row,1)},campus_eye26:eye}}));
 o.material=mats.get(id);
});
const draw=await court(world,data,{},prepared);
draw.bindSurvey({relief:()=>new T.RawShaderMaterial({name:'Relief',side:T.DoubleSide})});
await finish();
globalThis.fetch=async p=>({ok:true,arrayBuffer:async()=>fs.readFileSync(new URL('../../../dku-online/native/'+p,import.meta.url)).buffer});
const batches=draw.courtBatches;
for(let k of ['fw47Lobby','fw47South','fwLetters','fw47Clamps','fw47Board','fw47Gate','fw47Sill','fw68AB','fw63Island','fw67Academic'])batches[k]?.layers.enable(2);
const cull=architecture(model,data.detailBands);
const adjust=await districts(loader,asset,data,new T.RawShaderMaterial({name:'Distant',side:T.DoubleSide,uniforms:{profile26:{value:new T.Vector4(22)}}}));
const packs=campusBatches(model);
const trim=surveyTrimmer(batches,draw.active86);
const base=reference(model,batches,draw.active86),filtered=campusOcclusion(model,batches,draw.active86,true);
const [u,v,e,s]=data.anchor,k=data.meterScale;
const poses=data.loop83.path.map(([a,b])=>[(a-u)/k+e,(b-v)/k+s]);
const cam=new T.PerspectiveCamera(48,16/9,.09,770);
const f=new T.Frustum(),m=new T.Matrix4(),aim=new T.Vector3();
const angles=[.008,.15,.24,.32,.1];
const n=Number(process.env.N||360);
assert(Number.isSafeInteger(n)&&n>0);
const baseline=[],current=[],idleBase=[],idleCurrent=[];
// Report thread CPU separately from elapsed time on contended CI hosts.
const cpu=new Map([baseline,current,idleBase,idleCurrent].map(times=>[times,[]]));
let triangles=0,calls=0,rejected=0,removedCalls=0,partial=0,posesChanged=0;
const state={prefs:{quality:'high'},scene:'campus',fair:true,sight:null};
const weather={scale:1,wind:1,mode:'neutral',air:{clock:0,sky:[0,0],season:1}};
const count=o=>Math.min(o.geometry.drawRange.count,o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);
for(let sample=-Math.ceil(180/n)*n;sample<n;sample++){
 const i=(sample%n+n)%n;
 const j=Math.floor(i*poses.length/n),q=poses[j],ahead=poses[(j+2)%poses.length];
 const [x,z]=q,[x2,z2]=ahead;
 const angle=angles[(i/30|0)%angles.length],yaw=i%2?Math.atan2(x-x2,z-z2)+Math.sin(i/9)*.9:Math.atan2(x,z)+Math.sin(i/5)*.46;
 const reach=5.35;let ry=reach*Math.tan(cam.fov*Math.PI/360),rx=cam.aspect*ry;
 aim.set(x,1.5,z); eye.value.set(x,1.3,z,1.8);weather.air.clock=i;
 cam.position.set(Math.sin(yaw)*Math.cos(angle),Math.sin(angle),Math.cos(yaw)*Math.cos(angle)).multiplyScalar(reach).add(aim);
 cam.lookAt(aim);cam.updateProjectionMatrix();cam.updateMatrixWorld();
 f.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 cull(x,1.5,z,rx,ry,Math.sin(angle),Math.cos(angle),Math.sin(yaw),Math.cos(yaw),f,cam.position,1.63);
 adjust(cam.position,217,f);packs(f);
 draw(state,{},aim,rx,ry,angle,.016,weather,yaw,aim,reach,f,false);trim(f);
 if(sample<0){filtered.apply(cam,f);filtered.restore();continue;}
 const before=[];
 world.traverseVisible(o=>{
   if(!o.isMesh||!(o.layers.mask&1)||o.frustumCulled&&!f.intersectsObject(o))return;
   before.push([o,o.instanceMatrix,o.count]);
 });
 function measure(occ,times){
   const start=process.threadCpuUsage?.();
   const t=performance.now();occ.apply(cam,f);times.push(performance.now()-t);
   if(start){
     const {user,system}=process.threadCpuUsage(start);
     cpu.get(times).push((user+system)/1000);
   }
   let tri=0,draws=0;
   for(const [o,attr,total] of before){
     if(!o.visible)continue;
     tri+=count(o);draws++;
     if(o.isInstancedMesh&&attr!==o.instanceMatrix){
       assert(o.count>0&&o.count<total, o.name);
       partial++;
       // Every surviving matrix must be an exact, ordered subsequence.
       let k=0;
       for(let j=0;j<o.count;j++){
         const v=o.instanceMatrix.array.subarray(j*16,j*16+16);
         while(k<total&&v.some((x,b)=>x!==attr.array[k*16+b]))k++;
         assert(k++<total,o.name);
       }
     }
   }
   occ.restore();
   for(const [o,attr,total] of before){
     assert(o.visible&&o.instanceMatrix===attr&&o.count===total,o.name);
   }
   return [tri,draws];
 }
 let a,b;
 if(i%2){a=measure(base,baseline);b=measure(filtered,current);}
 else{b=measure(filtered,current);a=measure(base,baseline);}
 assert(a[0]>=b[0]&&a[1]>=b[1]);
 if(i%3===0){
   assert.deepEqual(measure(base,idleBase),a);
   assert.deepEqual(measure(filtered,idleCurrent),b);
 }
 triangles+=a[0];calls+=a[1];rejected+=a[0]-b[0];removedCalls+=a[1]-b[1];
 if(a[0]>b[0])posesChanged++;
}
const ms=a=>{a.sort((x,y)=>x-y);return [.5,.95].map(p=>+a[Math.ceil(a.length*p)-1].toFixed(3));};
const report=fn=>({base:fn(baseline),filtered:fn(current),idleBase:fn(idleBase),idleFiltered:fn(idleCurrent)});
console.log(JSON.stringify({baseline:ref||"filter disabled",views:n,posesChanged,partial,triangles,rejected,
 savedPercent:+(100*rejected/triangles).toFixed(2),calls,removedCalls,msP50P95:report(ms),
 threadCpuMsP50P95:process.threadCpuUsage?report(t=>ms(cpu.get(t))):null},null,2));
assert(partial>0&&rejected>triangles*.04&&removedCalls>0);
