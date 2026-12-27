// Exact drawRange checks on all eligible horizon blocks and single-instance
// survey meshes. Fixed camera samples use released data, not route timings.
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const [baseline,app,out]=process.argv.slice(2);
assert(baseline&&app,'usage: node trim.mjs baseline-web candidate-web [json]');
const url=(f,site=app)=>pathToFileURL(resolve(site,f)).href;
const vendor=url('vendor/three.module.js');
registerHooks({resolve(id,ctx,next){return next(id==='three'?vendor:id,ctx)}});
const T=await import(vendor);
const {GLTFLoader}=await import(url('vendor/GLTFLoader.js'));
const modules=await Promise.all([baseline,app].map(p=>import(url('native/trim85.mjs',p))));
const {campusLibrary}=await import(url('native/regions86.mjs'));
const {compactRelief}=await import(url('native/iris.mjs'));
const read=f=>readFileSync(new URL(url('native/'+f)));
const data=JSON.parse(read('pack/campus.json'));
const raw=gunzipSync(read('pack/horizon36.bin'));
const layer=(await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'')).scene;
layer.updateMatrixWorld(true);
const material={name:'Relief',isRawShaderMaterial:true,side:T.DoubleSide,depthWrite:true};
globalThis.fetch=async id=>{
  assert(/^pack\/iris86(?:\.json|-\d+(?:\.gz)?\.bin)$/.test(id));
  return new Response(read(id));
};
const {stream,children}=await campusLibrary(data,[166.11,242.45]);
const batches=Object.fromEntries(children.map(({name,geometry})=>[name,{geometry,material,instanceMatrix:{count:1}}]));
compactRelief(Object.values(batches),stream.earlyIndices);
stream.bind(batches,compactRelief);
assert(await stream.start());
const survey=[];
for(const obj of children){
  const {name,geometry:g}=obj;
  const places=data.iris.campus[name.replace(/^(far|sky|ridge)/,'')];
  if(places?.length!==1||!g.boundingBox||g.index.count<modules[0].step*6)continue;
  if(!g.boundingSphere)g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());
  if(g.boundingSphere.radius<=6)continue;
  const [x,y,z,k,r]=places[0];
  const m=new T.Matrix4().makeRotationY(r).scale(new T.Vector3(k,k,k)).setPosition(x,y,z);
  m.fromArray(new Float32Array(m.elements));
  survey.push({name,geometry:g,matrixWorld:m,box:g.boundingBox.clone().applyMatrix4(m).expandByScalar(2)});
}
const cameras=[];
for(const [x,z] of [[166,242],[-113,22],[124,52],[-65,103],[383,-73],[-318,65],[150,-236],[0,0],[395,-265],[56,15]]){
  for(let i=0;i<216;i++){
    const angle=i*Math.PI/36;
    const h=i<72?2.3:i<144?5:22;
    const cam=new T.PerspectiveCamera(i<72?58:i<144?47:79,i<72?16/9:i<144?9/19.5:1.6,.08,680);
    cam.position.set(x+3*Math.cos(angle),h,z+2*Math.sin(angle));
    cam.lookAt(x+Math.sin(angle)*29,.4,z+Math.cos(angle)*29);
    cam.updateMatrixWorld();
    const vp=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    cameras.push(new T.Frustum().setFromProjectionMatrix(vp));
  }
}
function measure(kind,inputs){
  const stats={count:inputs.length,frames:cameras.length,runs:0,empty:0,partial:0,skipped:0,pairs:[]};
  const versions=modules.map(mod=>{
    const rows=inputs.map(({geometry:g,matrixWorld:m})=>({
      geometry:Object.assign(Object.create(g),{drawRange:{start:0,count:Infinity},userData:{...g.userData}}),
      matrixWorld:m.clone(),material,userData:{},layers:{mask:1},visible:true,count:1,instanceMatrix:{count:1},
      children:[],onBeforeRender:T.Object3D.prototype.onBeforeRender,onAfterRender:T.Object3D.prototype.onAfterRender,
      getMatrixAt(i,dst){dst.copy(this.matrixWorld)}
    }));
    const run=kind==='survey'?mod.surveyTrimmer(rows):mod.staticTrimmer(rows);
    // Fair warm-up for the per-frame .85ms preparation budget. Submitting
    // the entire V117 campus as visible at once can starve later chunks
    // indefinitely. Keep testing the actual frusta once every row is ready.
    for(const o of rows)o.visible=false;
    for(const o of rows){
      o.visible=true;
      for(let i=0;i<300&&!o.userData.trim86;i++)run(cameras[0]);
      assert(o.userData.trim86,'incomplete bounds for '+kind+' '+o.geometry.name);
      o.visible=false;
    }
    for(const o of rows)o.visible=true;
    return {run,rows};
  });
  const [a,b]=versions;
  assert.equal(a.rows.length,b.rows.length);
  assert(a.rows.length>10);
  for(const o of a.rows)stats.runs+=o.userData.trim86?.length||0;
  assert(stats.runs>100,'Expected real bounds for '+kind);
  function show(i,v){a.rows[i].visible=b.rows[i].visible=v}
  for(const [index,f] of cameras.entries()){
    if(kind==='survey'){
      for(let i=0;i<inputs.length;i++)show(i,f.intersectsBox(inputs[i].box));
    }
    a.run(f);b.run(f);
    for(let i=0;i<inputs.length;i++){
      const {geometry:g,visible}=a.rows[i];
      if(!visible)continue;
      const r=g.drawRange,t=b.rows[i].geometry.drawRange;
      if(r.start!==t.start||r.count!==t.count)assert.deepEqual(t,r,'frame '+index+' '+inputs[i].name);
      if(!r.count)stats.empty++;
      else if(r.count<g.index.count)stats.partial++;
    }
    if(b.run.suspendEmpty){
      const leaves=b.rows.filter(o=>o.visible&&o.geometry.drawRange.count===0);
      // Occlusion, draw-range changes, custom hooks and descendants must
      // all be respected. Rotate the exercise through one real leaf at a time.
      const first=leaves[0];
      if(first){
        if(index%4===0)first.visible=false;
        if(index%4===1)first.children.push({});
        if(index%4===2)first.onBeforeRender=()=>{};
        if(index%4===3)first.geometry.drawRange.count=3;
      }
      const n=b.run.suspendEmpty();
      assert.equal(n,Math.max(0,leaves.length-1));
      stats.skipped+=n;
      for(let j=1;j<leaves.length;j++)assert(!leaves[j].visible);
      if(first)assert.equal(first.visible,index%4!==0);
      b.run.restoreEmpty();
      if(first){
        assert.equal(first.visible,index%4!==0);
        first.visible=true;first.children.length=0;
        first.onBeforeRender=T.Object3D.prototype.onBeforeRender;first.geometry.drawRange.count=0;
      }
      for(let i=0;i<b.rows.length;i++)assert.equal(b.rows[i].visible,a.rows[i].visible);
    }
  }
  if(b.run.suspendEmpty)assert(stats.skipped>500);
  // Time transformations on the same active subset, alternating order.
  const frames=cameras.map(f=>{
    const active=[];
    if(kind==='survey')for(let i=0;i<inputs.length;i++)if(f.intersectsBox(inputs[i].box))active.push(i);
    return {active,f};
  });
  function loop({rows,run}){
    const t=performance.now();
    for(const {active,f} of frames){
      if(kind==='survey'){
        for(const o of rows)o.visible=false;
        for(const i of active)rows[i].visible=true;
      }
      run(f);
      if(run.suspendEmpty){run.suspendEmpty();run.restoreEmpty()}
    }
    return (performance.now()-t)*1000/frames.length;
  }
  loop(a);loop(b);
  for(let i=0;i<6;i++){
    const times=[];
    for(const k of i%2?[1,0]:[0,1])times[k]=loop(versions[k]);
    stats.pairs.push(times);
  }
  stats.medianUs=versions.map((_,k)=>{
    const a=stats.pairs.map(v=>v[k]).sort((a,b)=>a-b);
    return (a[2]+a[3])*.5;
  });
  console.log(kind,JSON.stringify(stats));
  return stats;
}
const blocks=data.lod36.groups.map(([id])=>layer.getObjectByName(id)).filter(o=>o.geometry.index.count>=modules[0].step*6);
const result={blocks:measure('blocks',blocks),survey:measure('survey',survey)};
stream.dispose();
if(out)writeFileSync(out,JSON.stringify(result,null,2));
