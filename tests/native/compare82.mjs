// node tests/native/compare82.mjs <web81> <web82> [report.json]
// Pass unpacked distributions containing native/ and vendor/. Workers
// run in separate processes to isolate globals and Three module hooks.
// 160 fixed samples. All seasonal and reflection pairs reuse identical poses.
// Every interior view is followed by a campus view, in a single renderer session.
// GPU, shaders and rasterization are not measured. Timing is advisory only.
// Exit 0 for exact visible batch counts, order and matrices, 1 on mismatches.
// Inspect mismatch[].cam, mismatch[].changed and mismatch[].effects for failures.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const script=process.argv[1],worker=process.argv[2]==='--worker';
const baseline=worker?process.argv[4]:process.argv[2];
assert(baseline&&process.argv[3],"Expected paths for V81 and V82 Web distributions");
const digest=()=>createHash('sha256');
const points=[
 [-68,35], [124,-10], [206,52], [74,-3], [165,147], [32,-171], [-149,112], [-100,116],
 [371,6], [351,-132], [245,-96], [-205,-45], [41,53], [-294,46], [-290,-57], [171,-235],
];
const golden=Math.PI*(3-Math.sqrt(5));
const rooms=['community-center-e','community-center-w','academic-building','administration-building','conference-center','innovation-building','sports-complex','residence-hall','visitor-center','library','water-pavilion','service-building-i','duke-kunshan-observatory','undergraduate-student-residence-courtyard-i','service-building-ii','graduate-student-center'];
const around=[
 [-67,35],[-70,-20],[-68,68],[-62,45],[-59,7],[-57,-13],[-62,31],[-53,67],
 [-69,49],[-68,-11],[-70,24],[-63,17],[-64,59],[-56,-24],[-65,-30],[-70,52],
];
// Only use V81 positions, ensuring that the camera in each run is identical.
const origin=JSON.parse(readFileSync(resolve(baseline,'native/pack/campus.json')));
function visits(){
 const cases=[];
 const add=(kind,i,opts={})=>{
   const [x,z]=points[i],yaw=(i*golden+.64)%(2*Math.PI);
   cases.push({kind,i,x,z,y:1.46,scene:'campus',quality:'dynamic',aspect:[1.6,.625,1.7778,1][i%4],
     fair:i%4===0,sight:false,mode:'neutral',sky:'clear',season:'summer',
     angle:.12+i*.022,yaw,fov:48,reach:5.35,ortho:0,allow:false,...opts});
 };
 for(let i=0;i<16;i++){
   add('elevated',i,{reach:32+7.75*i,y:3+(i%4)*4,angle:.476+.065*i,sight:true,quality:'high',fov:38+2*i});
 }
 for(let i=0;i<16;i++){
   const ortho=[9,14,14.001,15,17,20,21,29,33,40,44,52,52.01,92,183,426][i];
   add('map',i,{angle:i%2===0?1.065:Math.PI*.5-.0001,reach:500,ortho,sight:i>11,y:.5,quality:i%3===0?'low':'dynamic'});
 }
 for(let i=0;i<16;i++)add('low',i,{quality:'low',fov:44+2*i,reach:3.6+i*.37,mode:i%2===0?'night':'gold',sky:i%3===1?'downpour':'clear'});
 for(let i=0;i<16;i++){
   const view={yaw:i*.256,angle:.33,reach:4+i*.52,quality:'high',sight:true};
   add('summer',i,{...view,season:'summer'});
   add('winter',i,{...view,season:'winter'});
 }
 for(let i=0;i<16;i++){
   const [x,z]=around[i];
   const view={x,z,y:1.58,yaw:i*.451+.097,angle:.086+.045*i,reach:2.78+.46*i,fov:34+2.1*i,quality:'high'};
   add('reflectionOff',i,view);
   add('reflectionOn',i,{...view,allow:true});
 }
 for(let i=0;i<16;i++){
   const reach=1.37+i*.215;
   add('nearDown',i,{reach,angle:1.12+.0295*i,y:.41,fov:Math.max(48,360/Math.PI*Math.atan(1.54/reach))});
 }
 for(let i=0;i<16;i++){
   const scene=rooms[i];
   const [x,y,z]=Object.values(origin.iris[scene])[0][0];
   add('interior',i,{scene,x,y:y+1.38,z,reach:i%3===0?.001:3.19,angle:.383,fov:i%3===0?72:62});
   add('exterior',i,{mode:i%2===0?'neutral':'gold',season:i%4===1?'spring':'autumn',sky:i%3===1?'downpour':'clear'});
 }
 return cases;
}
const tests=visits();
const reflection=['fw47Lobby','fw47South','fwLetters','fw47Clamps','fw47Board','fw47Gate','fw47Sill','fw68AB','fw63Island','fw67Academic'];
async function run(base){
 const asset=key=>pathToFileURL(resolve(base,key)).href;
 registerHooks({resolve(name,ctx,next){
   if(name==='three')return {shortCircuit:true,url:asset('vendor/three.module.js')};
   return next(name,ctx);
 }});
 globalThis.self=globalThis;
 globalThis.fetch=async path=>{
   assert.equal(path,'pack/iris.bin');
   return new Response(readFileSync(resolve(base,'native',path)));
 };
 const T=await import('three');
 const {court}=await import(asset('native/iris.mjs'));
 const {elements,resolveAir}=await import(asset('native/elements.mjs'));
 const data=JSON.parse(readFileSync(resolve(base,'native/pack/campus.json')));
 const world=new T.Scene(),draw=await court(world,data,elements(T).fields);
 const batches=Object.values(draw.courtBatches);
 const reflectors=reflection.filter(k=>draw.courtBatches[k]);
 for(const name of reflectors)draw.courtBatches[name].layers.enable(2);
 assert(reflectors.length>5);
 const listed=new Set(batches);
 const outside=world.children.filter(b=>b.isInstancedMesh&&!listed.has(b));
 const frustum=new T.Frustum(),vp=new T.Matrix4(),focus=new T.Vector3(),player=new T.Vector3();
 const perspective=new T.PerspectiveCamera(48,1.6,.09,360);
 const flat=new T.OrthographicCamera(-1,1,1,-1,.01,2400);
 const perform=(s,record)=>{
   const indoor=s.scene!=='campus';
   const eco=s.quality==='low';
   const state={scene:s.scene,prefs:{quality:s.quality},sight:s.sight,fair:s.fair};
   const air=resolveAir(data.pond,{...data.pond.prefs,season:s.season,weather:s.sky},s.mode,38,Date.UTC(2026,6,1)/1000,indoor,eco,false);
   const weather={air,mode:s.mode,wind:air.wind,scale:eco?.68:1};
   const cam=s.ortho?flat:perspective;
   const ry=s.ortho||Math.max(indoor?.91:0,s.reach*Math.tan(s.fov*Math.PI/360)),rx=ry*s.aspect;
   if(s.ortho){cam.top=ry;cam.bottom=-ry;cam.left=-rx;cam.right=rx;}
   else {cam.near=indoor?.038:.09;cam.fov=s.fov;cam.aspect=s.aspect;}
   focus.set(s.x,s.y,s.z);
   player.set(s.x,0,s.z);
   cam.position.set(Math.sin(s.yaw)*Math.cos(s.angle),Math.sin(s.angle),Math.cos(s.yaw)*Math.cos(s.angle)).multiplyScalar(s.reach).add(focus);
   cam.lookAt(focus);cam.updateProjectionMatrix();cam.updateMatrixWorld();
   frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
   const t=performance.now();
   draw(state,{},focus,rx,ry,s.angle,1/60,weather,s.yaw,s.sight?focus:player,s.ortho?0:s.reach,s.ortho?null:frustum,s.allow);
   const scan=performance.now()-t;
   world.updateMatrixWorld();
   const total=performance.now()-t;
   if(!record)return {scan,total};
   const byName={},objects=digest(),poses=digest(),effects=digest();
   let n=0,extra=0;
   for(const b of batches){
     assert.equal(b.visible,b.count>0,b.name);
     if(!b.visible)continue;
     assert(b.count<=b.instanceMatrix.count,b.name);
     if(/^fw82/.test(b.name)){extra+=b.count;continue;}
     const key=b.name+' '+b.count+'\n';
     const m=b.instanceMatrix.array.subarray(0,16*b.count);
     for(let k=0;k<m.length;k++)if(!Number.isFinite(m[k]))throw Error('nonfinite '+b.name);
     assert(!byName[b.name],b.name);
     byName[b.name]=[b.count,digest().update(m).digest('hex')];
     objects.update(key);
     poses.update(key).update(m);
     n+=b.count;
   }
   for(const [id,b] of outside.entries())if(b.visible){
     effects.update(id+' '+b.count+'\n').update(b.instanceMatrix.array.subarray(0,16*b.count));
   }
   return {n,extra,types:Object.keys(byName).length,objects:objects.digest('hex'),poses:poses.digest('hex'),effects:effects.digest('hex'),byName};
 };
 const frames=tests.map(s=>perform(s,true));
 for(let i=0;i<2;i++)for(const s of tests)perform(s,false);
 globalThis.gc?.();
 const timing=[];
 for(let i=0;i<3;i++)for(const s of tests)timing.push(perform(s,false));
 return {base,frames,reflectors,effects:outside.length,timing};
}
function collect(base){
 const proc=spawnSync(process.execPath,['--expose-gc',script,'--worker',base,baseline],{encoding:'utf8',maxBuffer:128*1024*1024});
 assert.equal(proc.status,0,proc.stderr+' '+proc.signal);
 return JSON.parse(proc.stdout.trim().split('\n').at(-1));
}
const totals=(f,field)=>f.reduce((n,x)=>n+x[field],0);
const roll=(f,field)=>digest().update(f.map(x=>x[field]).join('\n')).digest('hex');
function summary(f){
 const ms=key=>{
   const a=f.timing.map(x=>x[key]).sort((a,b)=>a-b);
   const pct=n=>+a[Math.ceil(n*a.length)-1].toFixed(4);
   return {frames:a.length,p50:pct(.5),p95:pct(.95),p99:pct(.99),max:pct(1),over16:a.filter(t=>t>16.67).length};
 };
 return {base:f.base,reflectors:f.reflectors,effects:f.effects,visible:totals(f.frames,'n'),fw82:totals(f.frames,'extra'),
    orderedObjects:roll(f.frames,'objects'),orderedPoses:roll(f.frames,'poses'),animatedEffects:roll(f.frames,'effects'),
    scanMs:ms('scan'),withWorldUpdateMs:ms('total')};
}
function compare(a,b,name){
 const mismatch=[],groups={};
 const compact=o=>{const {byName,...rest}=o;return rest;};
 const views=tests.map((cam,i)=>{
    const old=a.frames[i],now=b.frames[i];
    const group=groups[cam.kind]??={views:0,oldInstances:0,newExistingInstances:0,extra:0,viewsWithChanges:0};
    group.views++;
    group.oldInstances+=old.n;group.newExistingInstances+=now.n;group.extra+=now.extra;
    if(old.objects!==now.objects||old.poses!==now.poses||old.effects!==now.effects){
      group.viewsWithChanges++;
      const changed=[];
      const oldNames=old.byName,newNames=now.byName;
      for(const k of new Set([...Object.keys(oldNames),...Object.keys(newNames)])){
        const before=oldNames[k],after=newNames[k];
        if(before?.[1]!==after?.[1]||before?.[0]!==after?.[0])changed.push({k,before,after});
      }
      mismatch.push({i,cam,changed,objects:old.objects!==now.objects,poses:old.poses!==now.poses,effects:old.effects!==now.effects});
    }
    return {cam,before:compact(old),after:compact(now)};
 });
 const distinct=(x,y)=>views.filter(v=>v.cam.kind===x&&v.before.poses!==views.find(w=>w.cam.i===v.cam.i&&w.cam.kind===y).before.poses).length;
 const checks={summerVsWinter:distinct('summer','winter'),reflectionOnVsOff:distinct('reflectionOn','reflectionOff'),
    returningIndoors:views.filter(v=>v.cam.kind==='interior'&&v.before.n>0).length};
 assert(checks.summerVsWinter>0&&checks.reflectionOnVsOff>0&&checks.returningIndoors>0,JSON.stringify(checks));
 const out={scope:'CPU only. Legacy ordered visible instance batches and Float32 transform bytes, excluding fw82. Weather particles independent. 16 poses per category. Timings exclude hashing.',viewsCount:views.length,checks,before:summary(a),after:summary(b),groups,changes:mismatch.length,mismatch};
 const path=name&&resolve(name);
 if(path)writeFileSync(path,JSON.stringify({...out,views},null,2)+'\n');
 console.log(JSON.stringify({...out,mismatch:mismatch.slice(0,2),path},null,2));
 if(mismatch.length)process.exitCode=1;
}
if(worker){
 console.log(JSON.stringify(await run(process.argv[3])));
}else{
 compare(collect(baseline),collect(process.argv[3]),process.argv[4]);
}
