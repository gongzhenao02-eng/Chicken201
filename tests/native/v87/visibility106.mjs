// node tests/native/v87/visibility106.mjs [baseline git ref]
// CPU only. Two independent copies of the shipped campus, identical camera
// path, alternating measurement order. No GL context, GPU or FPS estimates.
import {fixture} from './verifyregions.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
const base=new URL('../../../dku-online/',import.meta.url);
registerHooks({resolve(id,ctx,next){
  return id==='three'?{url:new URL('vendor/three.module.js',base).href,shortCircuit:true}:next(id,ctx);
}});
const T=await import('three');
const {GLTFLoader}=await import('../../../dku-online/vendor/GLTFLoader.js');
const {MeshoptDecoder}=await import('../../../dku-online/vendor/meshopt_decoder.module.js');
const {skipRetiredGroves}=await import('../../../dku-online/native/geometry85.mjs');
const {architecture,court}=await import('../../../dku-online/native/iris.mjs');
const {districts}=await import('../../../dku-online/native/distance36.mjs');
const current={
  ...await import('../../../dku-online/src/native87/blocks85.mjs'),
  ...await import('../../../dku-online/src/native87/trim85.mjs'),
  ...await import('../../../dku-online/src/native87/occlusion86.mjs')
};
const baseline=process.argv[2]||'0bc8075';
assert.match(baseline,/^[0-9a-f]{7,40}$/);
const baselineModules=new Map();
function reference(name){
  if(!baselineModules.has(name)){
    const path=baseline+':dku-online/src/native87/'+name;
    const code=execFileSync('git',['show',path],{cwd:base,encoding:'utf8'})
      .replace(/from '\.\/([^']+)'/g,(_,dep)=>"from '"+reference(dep)+"'");
    baselineModules.set(name,'data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
  }
  return baselineModules.get(name);
}
const previous={
  ...await import(reference('blocks85.mjs')),
  ...await import(reference('trim85.mjs')),
  ...await import(reference('occlusion86.mjs'))
};
await MeshoptDecoder.ready;
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(skipRetiredGroves);
const data=JSON.parse(fs.readFileSync(new URL('native/pack/campus.json',base)));
const modelBytes=fs.readFileSync(new URL('assets/dku-campus-geometry.glb',base));
const fetchAsset=async p=>({ok:true,arrayBuffer:async()=>fs.readFileSync(new URL('native/'+p,base)).buffer});

async function scene({campusBatches,surveyTrimmer,campusOcclusion}){
  const {prepared,finish}=await fixture();
  const world=new T.Scene(),eye={value:new T.Vector4()};
  const draw=await court(world,data,{},prepared);
  draw.bindSurvey({relief:()=>new T.RawShaderMaterial({name:'Relief',side:T.DoubleSide})});
  await finish();
  globalThis.fetch=fetchAsset;
  const batches=draw.courtBatches;
  for(const k of ['fw47Lobby','fw47South','fwLetters','fw47Clamps','fw47Board','fw47Gate','fw47Sill','fw68AB','fw63Island','fw67Academic'])batches[k]?.layers.enable(2);
  const asset=await loader.parseAsync(modelBytes.buffer,'');
  const model=asset.scene;
  world.add(model);model.updateMatrixWorld(true);
  const materials=new Map(),nodes=[];
  model.traverse(o=>{
    o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false;
    if(!o.isMesh)return;
    const row=data.finishes[asset.parser.associations.get(o.material)?.materials]||data.finishes.find(r=>r[0]===o.material.name);
    if(!row||row[1]<0)return;
    const name=o.material.name;
    if(!materials.has(name))materials.set(name,new T.RawShaderMaterial({
      name,side:T.DoubleSide,transparent:name.startsWith('SC | pane '),
      uniforms:{profile26:{value:new T.Vector4().fromArray(row,1)},campus_eye26:eye}
    }));
    o.material=materials.get(name);
  });
  const cull=architecture(model,data.detailBands);
  const adjust=await districts(loader,asset,data,new T.RawShaderMaterial({name:'Distant',side:T.DoubleSide,uniforms:{profile26:{value:new T.Vector4(22)}}}));
  const select=campusBatches(model);
  model.traverse(o=>{if(o.userData.packed86!==undefined)nodes.push(o)});
  const trim=surveyTrimmer(batches,draw.active86);
  const occ=campusOcclusion(model,batches,draw.active86);
  const meshes=Object.values(batches);
  model.traverse(o=>{if(o.isMesh)meshes.push(o)});
  return {cull,adjust,select,nodes,packs:model.children.at(-1).children,draw,eye,trim,occ,meshes,ms:[],finish:[],survey:[],walls:[]};
}

const a=await scene(previous),b=await scene(current);
assert.ok(a.nodes.length&&a.packs.length);
assert.equal(a.nodes.length,b.nodes.length);
assert.equal(a.packs.length,b.packs.length);
const [u,v,e,s]=data.anchor,k=data.meterScale;
const poses=data.loop83.path.map(([a,b])=>[(a-u)/k+e,(b-v)/k+s]);
const cam=new T.PerspectiveCamera(48,16/9,.09,770);
const f=new T.Frustum(),m=new T.Matrix4(),aim=new T.Vector3();
const reach=5.35,ry=reach*Math.tan(cam.fov*Math.PI/360),rx=cam.aspect*ry;
// Warm every viewpoint so the two independent 0.85 ms preparation
// budgets need not build exactly the same number of boxes in each slice.
const n=Number(process.env.N||360);
assert.ok(Number.isSafeInteger(n)&&n>0);
// A short diagnostic route still needs enough preparation frames to finish
// the same survey data under both independent time budgets.
const warm=Math.ceil(360/n)*n;
const state={prefs:{quality:'high'},scene:'campus',fair:true,sight:null};
const weather={scale:1,wind:1,mode:'neutral',air:{clock:0,sky:[0,0],season:1}};
let indices=0;
for(let sample=0;sample<n+warm;sample++){
  const i=sample%n;
  const j=Math.floor(i*poses.length/n),[x,z]=poses[j],[x2,z2]=poses[(j+2)%poses.length];
  const angle=[.008,.15,.24,.32,.1][(i/30|0)%5];
  const yaw=Math.atan2(x-x2,z-z2)+Math.sin(i/9)*.9+(i%60>55?Math.PI:0);
  aim.set(x,1.5,z);
  cam.position.set(Math.sin(yaw)*Math.cos(angle),Math.sin(angle),Math.cos(yaw)*Math.cos(angle)).multiplyScalar(reach).add(aim);
  cam.lookAt(aim);cam.updateMatrixWorld();
  f.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  for(const r of i%2?[a,b]:[b,a]){
    r.cull(x,1.5,z,rx,ry,Math.sin(angle),Math.cos(angle),Math.sin(yaw),Math.cos(yaw),f,cam.position,1.63);
    r.adjust(cam.position,217,f);
    const start=performance.now();
    r.select(f);
    const finish=performance.now()-start;
    r.eye.value.set(x,1.3,z,1.8);weather.air.clock=i;
    r.draw(state,{},aim,rx,ry,angle,.016,weather,yaw,aim,reach,f,false);
    if(sample<warm){
      for(let j=0;j<4;j++)r.trim(f);
      continue;
    }
    const startSurvey=performance.now();
    r.trim(f);
    const startWalls=performance.now();
    r.occ.apply(cam,f);
    const end=performance.now();
    r.finish.push(finish);r.survey.push(startWalls-startSurvey);r.walls.push(end-startWalls);
    r.ms.push(finish+end-startSurvey);
  }
  if(sample<warm)continue;
  for(let j=0;j<a.meshes.length;j++){
    const left=a.meshes[j],right=b.meshes[j];
    assert.equal(left.visible,right.visible,left.name);
    if(!left.visible)continue;
    assert.equal(left.geometry.drawRange.start,right.geometry.drawRange.start,left.name);
    assert.equal(left.geometry.drawRange.count,right.geometry.drawRange.count,left.name);
  }
  a.occ.restore();b.occ.restore();
  for(let j=0;j<a.nodes.length;j++){
    assert.equal(a.nodes[j].userData.packed86,b.nodes[j].userData.packed86);
  }
  for(let j=0;j<a.packs.length;j++){
    const old=a.packs[j],now=b.packs[j],count=old.geometry.drawRange.count;
    assert.equal(old.visible,now.visible);
    assert.equal(count,now.geometry.drawRange.count);
    const left=old.geometry.index,right=now.geometry.index;
    assert.equal(left.version,right.version);
    assert.deepEqual(left.updateRanges,right.updateRanges);
    assert.ok(Buffer.from(left.array.buffer,0,count*2).equals(Buffer.from(right.array.buffer,0,count*2)));
    if(i%7!==0){left.clearUpdateRanges();right.clearUpdateRanges()}
    indices+=count;
  }
}
console.log({node:process.version,baseline,packedNodes:a.nodes.length,packs:a.packs.length,indices,warmup:warm,samples:n});
for(const [name,r] of [[baseline,a],['worktree',b]]){
  for(const component of ["finish","survey","walls","ms"]){
    const times=r[component].sort((a,b)=>a-b);
    const pct=p=>Number(times[Math.floor(n*p)].toFixed(4));
    console.log(name,component==='ms'?'combined':component,'CPU ms',{p50:pct(.50),p95:pct(.95),p99:pct(.99)});
  }
}
