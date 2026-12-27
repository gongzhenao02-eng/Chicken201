// node tests/native/v87/culling115.mjs ea61e16
// Compare two warmed implementations on the same draws. Both use the
// instance filter, the full streamed campus and the high-quality lens.
// Only apply + restore are timed. No GPU context or frame-rate inference.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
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
const {court,architecture}=await import('../../../dku-online/native/iris.mjs');
const {campusBatches}=await import('../../../dku-online/native/blocks85.mjs');
const {surveyTrimmer}=await import(process.env.DKU_COMPACT_RUNS==='1'
 ?'../../../dku-online/src/native87/trim85.mjs':'../../../dku-online/native/trim85.mjs');
const {districts}=await import('../../../dku-online/native/distance36.mjs');
const {campusOcclusion}=await import('../../../dku-online/src/native87/occlusion86.mjs');
const ref=process.argv[2]||'ea61e16';
async function loadReference(ref){
  assert.match(ref,/^[0-9a-f]{7,40}$/);
  const src=new URL('../../../dku-online/src/native87/',import.meta.url);
  const code=execFileSync('git',['show',ref+':dku-online/src/native87/occlusion86.mjs'],{cwd:src,encoding:'utf8'})
    .replace(/from '\.\/([^']+)'/g,(_,dep)=>"from '"+new URL(dep,src).href+"'");
  return (await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))).campusOcclusion;
}
const reference=await loadReference(ref);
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
// Enable V119's third pass only when comparing against a revision that
// already has reversible sub-range index buffers (e.g. e03f403).
const runs119=process.env.DKU_COMPACT_RUNS==='1';
const base=reference(model,batches,draw.active86,true,runs119),filtered=campusOcclusion(model,batches,draw.active86,true,runs119);
const [u,v,e,s]=data.anchor,k=data.meterScale;
const poses=data.loop83.path.map(([a,b])=>[(a-u)/k+e,(b-v)/k+s]);
const cam=new T.PerspectiveCamera(48,16/9,.09,770);
const f=new T.Frustum(),m=new T.Matrix4(),aim=new T.Vector3();
const angles=[.008,.15,.24,.32,.1];
const n=Number(process.env.N||360);
assert(Number.isSafeInteger(n)&&n>0);
const runs=Number(process.env.RUNS||1);
assert(Number.isSafeInteger(runs)&&runs>0);
const baseline=[],current=[],idleBase=[],idleCurrent=[];
let triangles=0,calls=0,matrices=0,covered=0,packed=0;
const visible=[],records=new WeakMap();
function measure(occ,times,first,record){
  const t=performance.now();
  occ.apply(cam,f);
  const elapsed=performance.now()-t;
  for(const r of visible){
    const o=r.o,draw=o.geometry.drawRange;
    if(first){
      r.visible=o.visible;r.attr=o.instanceMatrix;r.size=o.count;
      r.start=draw.start;r.length=draw.count;r.geometry=o.geometry;
      if(record){
        if(!o.visible)covered++;
        else{calls++;triangles+=count(o);}
      }
    }else{
      assert(o.visible===r.visible&&o.count===r.size&&draw.start===r.start&&draw.count===r.length,o.name);
      if(runs119&&o.geometry!==r.geometry){
        assert(o.geometry!==r.source&&r.geometry!==r.source,o.name);
        const a=o.geometry.index.array,b=r.geometry.index.array;
        assert.equal(a.constructor,b.constructor);
        assert.equal(a.length,b.length);
        const start=draw.start,end=Math.min(start+draw.count,a.length);
        for(let k=start;k<end;k++)assert.equal(a[k],b[k],o.name);
        if(record)packed+=end-start;
      }
      if(o.instanceMatrix!==r.attr){
        assert(o.instanceMatrix!==r.src&&r.attr!==r.src,o.name);
        const a=o.instanceMatrix.array,b=r.attr.array;
        for(let k=0;k<16*o.count;k++)assert(Object.is(a[k],b[k]),o.name);
        if(record)matrices+=o.count;
      }
    }
  }
  const restoreAt=performance.now();
  occ.restore();
  times.push(elapsed+(performance.now()-restoreAt));
  for(const {o,src,total,offset,length0} of visible){
    const draw=o.geometry.drawRange;
    if(runs119)assert.equal(o.geometry,records.get(o).source);
    assert(o.visible&&o.count===total&&o.instanceMatrix===src&&draw.start===offset&&draw.count===length0,o.name);
  }
}
const state={prefs:{quality:'high'},scene:'campus',fair:true,sight:null};
const weather={scale:1,wind:1,mode:'neutral',air:{clock:0,sky:[0,0],season:1}};
const count=o=>Math.min(o.geometry.drawRange.count,o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);
for(let sample=-Math.ceil(180/n)*n;sample<n*runs;sample++){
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
 if(sample<0){
   base.apply(cam,f);base.restore();
   filtered.apply(cam,f);filtered.restore();
   continue;
 }
 visible.length=0;
 world.traverseVisible(o=>{
   if(!o.isMesh||!(o.layers.mask&1)||o.frustumCulled&&!f.intersectsObject(o))return;
   let r=records.get(o);
   if(!r){r={o};records.set(o,r);}
   r.src=o.instanceMatrix;r.total=o.count;r.source=o.geometry;
   r.offset=o.geometry.drawRange.start;r.length0=o.geometry.drawRange.count;
   visible.push(r);
 });
 const swap=(sample+Math.floor(sample/n))%2;
 if(swap){
   measure(base,baseline,true,true);measure(filtered,current,false,true);
   measure(base,idleBase,true,false);measure(filtered,idleCurrent,false,false);
 }else{
   measure(filtered,current,true,true);measure(base,baseline,false,true);
   measure(filtered,idleCurrent,true,false);measure(base,idleBase,false,false);
 }
}
// Check world-space bounds independently of which side of a plane they
// land on. Exercise nonuniform scales, negative axes and slot replacement.
function testBounds(){
  const g=new T.BoxGeometry(2,3,4,4,4,4).translate(.7,1,-2);
  g.computeBoundingBox();
  const o=new T.InstancedMesh(g,new T.RawShaderMaterial({name:'Relief'}),64);
  const select=campusOcclusion(new T.Group(),{o},[o],true);
  const lens=new T.Frustum(),matrix=new T.Matrix4(),expected=new T.Box3();
  const slots=o.userData.slots=[];
  for(let j=0;j<o.count;j++){
    const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(.26*j,.47*j,.17*j));
    m.scale(new T.Vector3(j%2?2:-.94,.62+j*.025,1.14)).setPosition(j-24,j%7,-3*j);
    slots.push(m);
  }
  let checked=0;
  lens.intersectsBox=box=>{
    o.getMatrixAt(checked++,matrix);
    expected.copy(g.boundingBox).applyMatrix4(matrix).expandByScalar(.08);
    assert(expected.equals(box));
    return true;
  };
  for(let pass=0;pass<2;pass++){
    if(pass)slots.reverse();
    slots.forEach((m,i)=>o.setMatrixAt(i,m));
    o.instanceMatrix.needsUpdate=true;
    checked=0;select.apply(cam,lens);select.restore();
    assert.equal(checked,64);
  }
}
testBounds();
const ms=a=>{a.sort((x,y)=>x-y);return [.5,.95].map(p=>+a[Math.ceil(a.length*p)-1].toFixed(3));};
console.log(JSON.stringify({baseline:ref,views:n,runs,triangles,calls,covered,matrices,...runs119?{packed}:{},
  msP50P95:{base:ms(baseline),filtered:ms(current),idleBase:ms(idleBase),idleFiltered:ms(idleCurrent)}},null,2));
assert(covered&&matrices&&calls&&triangles);
