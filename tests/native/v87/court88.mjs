// Node 24, after building the Web edition. Pass a local V87 iris.mjs or
// iris.ts if the Git checkout does not contain the original V87 commit.
// Only the instance submission loop is timed. No GPU or network work.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import {fixture} from './verifyregions.mjs';

const root=new URL('../../../',import.meta.url);
const current=new URL('dku-online/native/iris.mjs',root);
const previous=current.href+'?baseline=87';
const original=process.argv[2]?readFileSync(process.argv[2],'utf8'):
  execFileSync('git',['show','82ee9a3e3a4aacb16c01abc68054ffd42b283ab8:dku-online/src/native87/iris.ts'],{cwd:root,encoding:'utf8'});
const hooks=registerHooks({load(url,ctx,next){
  if(url===previous)return {format:'module',shortCircuit:true,source:stripTypeScriptTypes(original)};
  return next(url,ctx);
}});
const baseline=await import(previous);
hooks.deregister();
const candidate=await import(current);
const T=await import('three');
const {data,prepared,finish}=await fixture();

async function setup({court}){
  const draw=await court(new T.Scene(),data,{},prepared);
  draw.bindSurvey({relief:()=>new T.RawShaderMaterial({name:'Relief',side:T.DoubleSide})});
  for(const key of ['fw47Lobby','fw47South','fwLetters','fw47Clamps','fw47Board'])
    draw.courtBatches[key]?.layers.enable(2);
  return draw;
}
const before=await setup(baseline),after=await setup(candidate);
await finish();
assert.deepEqual(Object.keys(after.courtBatches),Object.keys(before.courtBatches));
assert(after.courtBatches.shade.userData.stable.index instanceof Uint16Array||
       after.courtBatches.shade.userData.stable.index instanceof Uint32Array,
       'Rebuild the optimized Web edition before testing');
const [u,v,e,s]=data.anchor,k=data.meterScale;
const poses=data.loop83.path.map(([a,b])=>[(a-u)/k+e,(b-v)/k+s]);
const cam=new T.PerspectiveCamera(48,16/9,.09,360);
const f=new T.Frustum(),m=new T.Matrix4(),aim=new T.Vector3();
const angles=[.008,.15,.34,.52,.81];

function route(n){
  let views=[];
  for(let i=0;i<n;i++){
   const j=Math.floor(i*poses.length/n),[x,z]=poses[j],[x2,z2]=poses[(j+2)%poses.length];
   const angle=angles[(i/30|0)%angles.length],yaw=Math.atan2(x-x2,z-z2)+Math.sin(i/9)*.9;
   const state={prefs:{quality:'high'},scene:'campus',fair:true,sight:null};
   const weather={scale:1,wind:1,mode:'neutral',air:{clock:i,sky:[0,0],season:1}};
   const reach=5.35;let ry=reach*Math.tan(cam.fov*Math.PI/360),rx=cam.aspect*ry;
   aim.set(x,1.5,z);
   cam.position.set(Math.sin(yaw)*Math.cos(angle),Math.sin(angle),Math.cos(yaw)*Math.cos(angle)).multiplyScalar(reach).add(aim);
   cam.lookAt(aim);cam.updateProjectionMatrix();cam.updateMatrixWorld();
   f.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
   views.push([state,{},aim.clone(),rx,ry,angle,.016,weather,yaw,aim.clone(),reach,f.clone(),false]);
  }

  return views;
}
let checks=0,submissions=0,instances=0;
function matrices(o){
  const a=o.instanceMatrix.array;
  return Buffer.from(a.buffer,a.byteOffset,o.count*64);
}
function compare(args){
  before(...args);after(...args);checks++;
  assert.equal(after.active86.length,before.active86.length);
  for(const [i,a] of before.active86.entries()){
    const b=after.active86[i];
    assert.equal(b.name,a.name);
    assert.equal(b.count,a.count,a.name);
    assert.equal(b.visible,a.visible,a.name);
    assert.equal(b.parent.visible,a.parent.visible,a.name);
    assert.equal(b.instanceMatrix.version,a.instanceMatrix.version,a.name+' upload');
    assert(matrices(a).equals(matrices(b)),a.name+' transform or order');
    instances+=a.count;submissions++;
  }
}
for(const [i,args] of route(1200).entries()){
  const [s,j,a,rx,ry,angle,dt,w,yaw,p,r,f]=args;
  compare(args);
  s.prefs.quality=['high','low','dynamic'][i%3];s.fair=!!(i%2);s.sight=i%4===2;
  w.scale=i%3===0?.74:1;w.air.season=i%4;
  w.mode=['night','gold','neutral','mist'][i%4];w.air.sky[1]=i%5===1?.6:0;
  compare([s,j,a,rx,ry,angle,dt,w,yaw,p,r,f,true]);
  if(i%2===0)compare([s,j,a,rx*12,ry*12,angle,dt,w,yaw,p,0,null,true]);
  if(i%9===0)compare([{...s,scene:'academic-building'},...args.slice(1)]);
}
assert(instances>1000000&&submissions>100000,'Incomplete traversal');
console.log('Matching instance matrices, submission order and upload versions',{checks,submissions,instances});

const views=route(480);
const cpu=[[],[]],p95=[[],[]];
for(let round=0;round<10;round++){
  for(const i of round%2?[1,0]:[0,1]){
    const draw=i?after:before,times=new Float64Array(views.length);
    const start=process.threadCpuUsage();
    for(let j=0;j<views.length;j++){
      const t=performance.now();
      draw(...views[j]);
      times[j]=performance.now()-t;
    }
    const {user,system}=process.threadCpuUsage(start);
    if(round<2)continue;
    cpu[i].push((user+system)/views.length);
    p95[i].push(times.sort()[Math.ceil(views.length*.95)-1]*1000);
  }
}
function median(a){
  a.sort((a,b)=>a-b);
  return Math.round((a[a.length/2-1]+a[a.length/2])/2);
}
for(let i=0;i<2;i++)console.log(i?'Current':'V87',{views:views.length,rounds:cpu[i].length,
  meanCPU_us:median(cpu[i]),p95Wall_us:median(p95[i])});

// Removal must rebuild offsets, including surviving entries later in the list.
for(const draw of [before,after])draw.retire(['fwCrownSteps','fw48Dome','fw50Observatory'],
  new Map([['canopy0',(x,z)=>x<0&&z>0],['v38Ground',()=>true]]));
for(const args of views)compare(args);
console.log('Landmark removal and reindexing matched',views.length,'views');
