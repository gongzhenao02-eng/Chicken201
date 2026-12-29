// Node 24+, no outside packages. Inputs are unzipped Web roots with native/ and vendor/.
// Usage: node tests/native/integration1228/bench-model.mjs C D CD-micro.json both 8
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {hrtime} from 'node:process';

const [before,after,out,mode='both',count='8']=process.argv.slice(2);
const rounds=Number(count);
assert(before&&after&&out&&['both','loop','iris'].includes(mode)&&Number.isSafeInteger(rounds)&&rounds>=2&&rounds%2===0,
 'Use <Web-root-C> <Web-root-D> report.json [both|loop|iris] [even rounds >= 2]');
assert(!existsSync(out),'Please use a new output path');
const root=[resolve(before),resolve(after)];
assert.notEqual(root[0].toLowerCase(),root[1].toLowerCase(),'Need two distinct package roots');
const read=(r,f)=>readFileSync(join(root[r],f));
const json=(r,f)=>JSON.parse(read(r,'native/pack/'+f).toString('utf8'));
const url=(r,f)=>pathToFileURL(join(root[r],f)).href;
const sha=b=>createHash('sha256').update(b).digest('hex');
const ab=b=>b.byteOffset===0&&b.byteLength===b.buffer.byteLength?b.buffer:b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const median=a=>{const s=[...a].sort((a,b)=>a-b),i=s.length>>1;return s.length%2?s[i]:(s[i-1]+s[i])/2};
const pct=(a,p)=>[...a].sort((a,b)=>a-b)[Math.max(0,Math.ceil(a.length*p)-1)];
const rounded=n=>+n.toFixed(5);
const raw=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const cameras=raw('./views.json');
const packs=root.map((_,r)=>json(r,'campus.json'));
const report={node:process.version,root,mode,rounds,started:new Date().toISOString(),
 scope:'Node CPU visibility functions only, no WebGL driver, texture decode, GPU, presentation or FPS. Paired epochs reverse package order. Times in microseconds per call.',
 inputs:root.map((_,r)=>({revision:packs[r].contentRevision,files:Object.fromEntries(
   ['native/loop83.mjs','native/trim85.mjs','native/iris.mjs','native/visibility82.mjs','vendor/three.module.js','vendor/three.core.min.js'].map(f=>[f,sha(read(r,f))]))}))};
mkdirSync(dirname(resolve(out)),{recursive:true});
function save(){writeFileSync(out,JSON.stringify(report,null,2))}
for(const key of ['iris.bin','loop83.bin'])assert.deepEqual(packs[0].assets[key],packs[1].assets[key],key+' asset version mismatch');
for(const key of ['iris','loop83','meterScale','anchor'])assert.equal(sha(JSON.stringify(packs[0][key])),sha(JSON.stringify(packs[1][key])),key+' model data mismatch');
for(const f of ['vendor/three.module.js','vendor/three.core.min.js'])assert.equal(report.inputs[0].files[f],report.inputs[1].files[f],f+' differs');

// One copy of byte-identical Three, to preserve class/instance checks in both packages.
// Only the network transport and the embedded lettering bitmap are stubbed. All geometry,
// materials, layer flags and draw-range logic are from the real unbundled modules.
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const asset=(r,file)=>{
 assert.match(file,/^pack\/[\w.-]+\.bin$/);
 const data=read(r,'native/'+file);
 return {ok:true,arrayBuffer:async()=>ab(data)};
};
globalThis.__readModelAsset=asset;
const hooks=registerHooks({resolve(id,ctx,next){
 if(id==='three')return {url:url(0,'vendor/three.module.js'),shortCircuit:true};
 if(id==='./public-assets.mjs'&&/\/native\/(loop83|iris)\.mjs$/.test(ctx.parentURL)){
   const i=ctx.parentURL.startsWith(url(0,'native')+'/')?0:1;
   return {url:'data:text/javascript,'+encodeURIComponent('export const art=async file=>globalThis.__readModelAsset('+i+',file);'),shortCircuit:true};
 }
 return next(id,ctx);
}});
const T=await import('three');
const ids=[0,1];
const load=(r,mod)=>import(url(r,'native/'+mod+'.mjs'));

// Same named fixed frames as the screenshot comparisons, plus continuous first- and
// third-person turns, distance-band jumps, orthographic views, and weather changes.
function pose(id,x,h,z,yaw,pitch,reach,fov=48,opts={}){
 const {ortho=false,eye=false,sight=false,aspect=16/9,roll=0,quality='high',scale=1,season=1,
   mode='neutral',fair=true,rain=0,stars=false,active=true,layer=3,oblique=false}=opts;
 const ry=ortho?24:eye?1.6:reach*Math.tan(fov*Math.PI/360),rx=ry*aspect;
 const aim=new T.Vector3(x,h,z);
 const cam=ortho?new T.OrthographicCamera(-rx,rx,ry,-ry,.05,2400):new T.PerspectiveCamera(fov,aspect,eye?.038:.09,1500);
 cam.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(ortho?500:reach).add(aim);
 if(sight){
   const altitude=cam.position.y;
   cam.near=.09+T.MathUtils.clamp((altitude-32)*.023,0,1.35);
   cam.far=1500+480*T.MathUtils.smoothstep(altitude,48,95);
 }
 cam.lookAt(aim);if(roll)cam.rotateZ(roll);
 cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
 const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const mirror=new T.PerspectiveCamera(),dir=new T.Vector3();
 mirror.position.copy(cam.position);mirror.position.y*=-1;
 cam.getWorldDirection(dir);dir.y*=-1;
 mirror.lookAt(dir.add(mirror.position));mirror.projectionMatrix.copy(cam.projectionMatrix);
 if(oblique)mirror.projectionMatrix.elements[2]+=.24;
 mirror.updateMatrixWorld(true);
 const state={prefs:{quality},scene:'campus',fair,sight};
 const weather={scale,wind:1,mode,air:{clock:3,sky:[0,rain],season,wind:1}};
 const allowReflection=cam.position.y>.02&&cam.position.y<52&&Math.abs(cam.position.x+66)<95&&Math.abs(cam.position.z-30)<125;
 return {id,aim,cam,f,rx,ry,pitch,yaw,reach:ortho?0:reach,ortho,state,weather,stars,layer,mirror,allowReflection,
   eyeSlope:eye?Math.tan(fov*Math.PI/360):0,active,low:scale<.8,origin:ortho?aim:cam.position};
}
const survey=Object.entries(cameras).map(([k,{pose:spec}])=>{
 const [x,h,z,yaw,pitch,fov,roll,reach]=spec,rad=Math.PI/180,a=pitch*rad,b=yaw*rad;
 return pose(k,x-reach*Math.sin(b)*Math.cos(a),h-reach*Math.sin(a),z-reach*Math.cos(b)*Math.cos(a),b,a,reach,fov,{sight:true,roll:roll*rad});
});
const places=[[166.12,224.25],[167.2,8],[-206.35,129],[-300,31],[-261,-166],[-66,30],[128.5,52],[269,-143]];
const turns=[],first=[],motion=[],mixed=[],edges=[];
const d=packs[0],[ax,ay,east,south]=d.anchor;
const path=d.loop83.path.map(([a,b])=>[(a-ax)/d.meterScale+east,(b-ay)/d.meterScale+south]);
assert(path.length>10);
for(let i=0;i<256;i++){
 const [x,z]=places[i>>5],yaw=(i%32)*Math.PI/16;
 turns.push(pose('turn'+i,x,1.5,z,yaw,.15,5.35));
 first.push(pose('eye'+i,x,1.62,z,yaw,.16,.001,72,{eye:true}));
 const j=Math.floor(i*path.length/256),[u,v]=path[j],[a,b]=path[(j+2)%path.length];
 const routeYaw=Math.atan2(u-a,v-b)+Math.sin(i/9)*.9;
 motion.push(pose('ride'+i,u,1.5,v,routeYaw,.19,6.15,52,{quality:'dynamic'}));
 mixed.push(pose('mixed'+i,u,1.5,v,routeYaw+(i%23===0?Math.PI:0),.02+(i%5)*.12,[3,8.2,5.35][i%3],[48,52,32,72][i%4],
   {ortho:i%12===5,aspect:[16/9,9/16,1,4/3][(i>>2)%4],quality:['high','mobile','low','dynamic'][i%4],scale:i%3===1?.7:1,
    mode:['neutral','night','gold','mist'][(i>>3)%4],season:(i>>2)%4,fair:i%5!==1,rain:i%7===0?.34:0,stars:i%4===1,oblique:i%4===0,layer:3+i%7}));
}
for(let i=0;i<48;i++)edges.push(pose('threshold'+i,166+[0,.8943,.8945,1.789][i%4],[37.999,38,38.001][i%3],193,0,0,5.35,52,
 {sight:true,active:i%7!==4,scale:i%11===6?.7:1,ortho:i%9===5}));
const sets={turns,first,motion,survey,mixed};
const correctness=[...edges,...turns,...first,...motion,...survey,...mixed];
// The game mutates one Frustum in place. Guard against a cache keyed on JS identity.
function* mutableTurns(){
 const f=new T.Frustum();
 for(const frame of turns.slice(0,64))yield {...frame,f:f.copy(frame.f)};
}
const profile=(a)=>({samples:a.length,medianUs:rounded(median(a)),p95Us:rounded(pct(a,.95)),p99Us:rounded(pct(a,.99)),maxUs:rounded(a.reduce((v,t)=>t>v?t:v,0))});
function measure(label,models,run,finish,repeats=1){
 const result={};
 for(const [name,frames] of Object.entries(sets)){
   // Verify and warm before measuring. All poses and timings storage are preallocated.
   const averages=[[],[]],samples=ids.map(()=>new Float64Array(frames.length*repeats*rounds));
   for(let pass=-2;pass<rounds;pass++){
     for(const idx of pass%2?[1,0]:[0,1]){
       const model=models[idx];
       let ns=0,cursor=pass*frames.length*repeats;
       for(let rep=0;rep<repeats;rep++)for(let i=0;i<frames.length;i++){
         const frame=frames[i];
         const t=hrtime.bigint();
         run(model,frame);
         const elapsed=Number(hrtime.bigint()-t);
         if(pass>=0){ns+=elapsed;samples[idx][cursor++]=elapsed/1000}
         if(finish)finish(model);
       }
       if(pass>=0)averages[idx].push(ns/(1000*frames.length*repeats));
     }
   }
   const changes=averages[0].map((v,i)=>100*(1-averages[1][i]/v));
   const roundsPerSide=averages.map((arr,i)=>({...profile(samples[i]),roundUs:arr.map(rounded),medianRoundUs:rounded(median(arr))}));
   const row={baseline:roundsPerSide[0],candidate:roundsPerSide[1],pairedMedianSavingPct:rounded(median(changes)),
    savingPctFromMedians:rounded(100*(1-median(averages[1])/median(averages[0]))),candidateFasterRounds:changes.filter(p=>p>0).length,rounds};
   result[name]=row;
   console.log(label,name,'us/call',row.baseline.medianRoundUs,'->',row.candidate.medianRoundUs,'paired saving %',row.pairedMedianSavingPct,'wins',row.candidateFasterRounds+'/'+rounds);
 }
 return result;
}

async function loopBenchmark(){
 const models=[];
 for(const i of ids){
   const [{installLoop},{GLTFLoader},{MeshoptDecoder}]=await Promise.all([load(i,'loop83'),import(url(i,'vendor/GLTFLoader.js')),import(url(i,'vendor/meshopt_decoder.module.js'))]);
   await MeshoptDecoder.ready;
   const world=new T.Scene(),loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
   const draw=await installLoop(world,loader,packs[i],{},{value:null},3,6,4,7,8,9);
   const loop=world.getObjectByName('CampusLoop84'),meshes=[];
   loop.traverse(o=>{if(o.isMesh)meshes.push(o)});
   assert(meshes.length>200);
   models.push({draw,loop,meshes});
 }
 const [l,r]=models;
 assert.equal(l.meshes.length,r.meshes.length);
 for(let i=0;i<l.meshes.length;i++){
   const x=l.meshes[i],y=r.meshes[i];
   assert.equal(x.name,y.name);assert.equal(x.material.name,y.material.name);
   assert.equal(x.layers.mask,y.layers.mask);assert.equal(x.geometry.index.count,y.geometry.index.count);
   assert(x.matrixWorld.equals(y.matrixWorld));
 }
 const run=(m,v)=>m.draw(v.origin,v.active,v.low,!v.ortho,v.f);
 // trim85 prepares index bounds incrementally using a wall-clock budget. Give all
 // cameras multiple visits before checking ranges. Never disable trimming.
 for(let pass=0;pass<3;pass++)for(const v of correctness){run(l,v);run(r,v)}
 let visible=0,indices=0,trimmed=0,frames=0;
 function check(v,f=v.f,active=v.active){
   l.draw(v.origin,active,v.low,!v.ortho,f);r.draw(v.origin,active,v.low,!v.ortho,f);
   assert.equal(l.loop.visible,r.loop.visible,v.id);
   assert.equal(l.loop.visible,active,v.id);
   for(let i=0;i<l.meshes.length;i++){
     const a=l.meshes[i],b=r.meshes[i];
     if(a.visible!==b.visible)throw Error('visibility '+v.id+' '+a.name);
     if(!active||!a.visible)continue;
     const x=a.geometry.drawRange,y=b.geometry.drawRange;
     if(x.start!==y.start||x.count!==y.count)throw Error('drawRange '+v.id+' '+a.name+' '+JSON.stringify({x,y}));
     const n=Math.min(x.count,a.geometry.index.count-x.start);
     visible++;indices+=n;if(n<a.geometry.index.count)trimmed++;
   }
   frames++;
 }
 for(const v of correctness)check(v);
 for(const v of mutableTurns())check(v);
 for(const v of turns.slice(0,16)){check(v,null);check(v);check(v,v.f,false);check(v)}
 assert(visible>0&&indices>0&&trimmed>0);
 const verification={frames,meshes:l.meshes.length,visibleMeshVisits:visible,submittedIndices:indices,trimmedVisits:trimmed};
 console.log('PASS loop visibility, layers, transforms and draw ranges',verification);
 report.loop={verification};save();
 report.loop.timings=measure('loop',models,run,null,4);
 save();
}

// Exact inverse of the shared regions86 manifest. No generated files on disk.
function library(i){
 const m=json(i,'iris86.json'),expected=packs[i].assets['iris.bin'];
 assert.equal(m.length,expected.bytes);assert.equal(m.sha256,expected.sha256);
 const out=Buffer.alloc(m.length),h=m.header;
 let views;
 for(const [id,c] of m.chunks.entries()){
   assert.match(c.file,/^iris86-\d+(?:\.gz)?\.bin$/);
   const src=read(i,'native/pack/'+c.file);
   assert.equal(src.length,c.wireBytes??c.bytes);
   const data=c.encoding==='gzip'?gunzipSync(src):src;
   assert.equal(data.length,c.bytes);assert.equal(sha(data),c.sha256);
   if(id===0){
     data.copy(out,0,0,h);
     views=JSON.parse(out.toString('utf8',20,h-8)).bufferViews;
     assert.equal(views.length,m.slots.length);
     for(const [dest,start,n] of m.gaps)data.copy(out,h+dest,start,start+n);
   }
   for(let j=0;j<m.slots.length;j++){
     const [owner,start]=m.slots[j];
     if(owner!==id)continue;
     const v=views[j];
     assert.equal(data.copy(out,h+(v.byteOffset??0),start,start+v.byteLength),v.byteLength);
   }
 }
 assert.equal(sha(out),expected.sha256);
 return ab(out);
}
function setLayers(batches){
 for(const k of ['fw47Lobby','fw47South','fwLetters','fw47Clamps','fw47Board','fw47Gate','fw47Sill','fw68AB','fw63Island','fw67Academic'])batches[k]?.layers.enable(2);
 for(const [k,b] of Object.entries(batches)){
   if(/^(fw47Community|fw67WestShade|fw67NorthWing|fw62East|fw55East|v38Ground|v38Clipped|v38Hedge)/.test(k))b.layers.enable(9);
   if(/^(fw69CourtFrame|fw69CourtVerge|fw69CourtLimes|fw79Hall|fw82020)/.test(k))b.layers.enable(5);
   if(/^(fw47Library|fw47Community|fw68Reading|fw62East|fw55East|fw67Stacks|fw63Library|fw67ReadingLights|fw69PoolEdge|fw81063)/.test(k))b.layers.enable(4);
   if(/^(fw47Library|fw68Reading|fw67Stacks|fw63Library|fw67ReadingLights|v38Ground|v38Clipped)/.test(k))b.layers.enable(6);
   if(/^(fw44Arrival|fw44Shrubs|bed[0-2]|v38Ground|v38Clipped|v38Hedge)/.test(k))b.layers.enable(7);
   if(/^(fw44Arrival|fw44Shrubs|bed[0-2]|v38Hedge)/.test(k))b.layers.enable(8);
   if(/^(fw49LibraryBay|fw49NorthGlass|fw67NorthWing|fw64Span|fw69Pavilion|fw69DockWall|fw69Shoal|fw69Toe|fw53Lake|fw42Lakeshore|rushes|v40Wetland|fw47Lobby|fw47IB|fw47South|fw66IB)/.test(k))b.layers.enable(3);
 }
}
const visibleBytes=o=>Buffer.from(o.instanceMatrix.array.buffer,o.instanceMatrix.array.byteOffset,64*o.count);
const reflected=m=>m.world.children.filter(o=>o.name.startsWith('Reflection '));
function clearMain(m){
 for(const o of m.draw.active86)o.instanceMatrix.clearUpdateRanges();
}
async function irisBenchmark(){
 const models=[];
 for(const i of ids){
   const [{court},{readLibrary},{warmLeaves117}]=await Promise.all([load(i,'iris'),load(i,'geometry85'),load(i,'leaf117')]);
   const source=library(i),world=new T.Scene(),stars={value:0};
   const draw=await court(world,packs[i],{starry93:stars},await readLibrary(source),warmLeaves117(file=>asset(i,file)));
   draw.bindSurvey({relief:()=>new T.RawShaderMaterial({name:'Relief',side:T.DoubleSide})});
   const batches=draw.courtBatches;
   setLayers(batches);
   models.push({world,draw,stars,batches});
 }
 const [l,r]=models;
 assert.deepEqual(Object.keys(l.batches),Object.keys(r.batches));
 const keys=Object.keys(l.batches),lookup=models.map(m=>new Map(keys.map(k=>[m.batches[k],k])));
 for(const k of keys){
   const a=l.batches[k],b=r.batches[k];
   for(const key of ['name','transparent','side','depthWrite','vertexShader','fragmentShader'])assert.equal(a.material[key],b.material[key],k+' '+key);
   assert.equal(a.geometry.index?.count,b.geometry.index?.count,k+' geometry');
 }
 let active=0,mirrors=0,batches=0,bytes=0,ranges=0,frame=0;
 const gpu=new WeakMap();
 function consume(o){
   const attr=o.instanceMatrix;
   let copy=gpu.get(attr);
   if(!copy){copy=new Float32Array(attr.array.length);gpu.set(attr,copy)}
   let end=0;
   for(const {start,count} of attr.updateRanges){
     assert(start>=end&&count>0&&start+count<=attr.array.length);
     end=start+count;copy.set(attr.array.subarray(start,end),start);
   }
   attr.clearUpdateRanges();
   if(!visibleBytes(o).equals(Buffer.from(copy.buffer,0,64*o.count)))throw Error('Missing update '+o.name+' at '+frame);
 }
 function compare(left,right,v,secondary=false){
   assert.equal(left.length,right.length,v.id);
   for(let i=0;i<left.length;i++){
     const a=left[i],b=right[i];
     if(a.name!==b.name||a.count!==b.count||a.visible!==b.visible||a.layers.mask!==b.layers.mask||
       (!secondary&&lookup[0].get(a)!==lookup[1].get(b)))throw Error('Batch mismatch '+v.id+' '+i+' '+a.name+' vs '+b.name);
     if(!a.visible)continue;
     if(!visibleBytes(a).equals(visibleBytes(b)))throw Error('Pose mismatch '+v.id+' '+a.name);
     const ar=a.instanceMatrix.updateRanges,br=b.instanceMatrix.updateRanges;
     if(ar.length!==br.length||ar.some((p,j)=>p.start!==br[j].start||p.count!==br[j].count))throw Error('Upload mismatch '+v.id+' '+a.name);
     if(frame%9>1){
       for(const p of ar){bytes+=p.count*4;ranges++}
       consume(a);consume(b);
     }
     batches++;
     if(secondary)mirrors+=a.count;else active+=a.count;
   }
 }
 const job={};
 function run(m,v){
   m.stars.value=+v.stars;
   m.draw(v.state,job,v.aim,v.rx,v.ry,v.pitch,.016,v.weather,v.yaw,v.aim,v.reach,v.ortho?null:v.f,v.allowReflection,v.eyeSlope);
 }
 function pair(v){
   for(const m of models){run(m,v);m.draw.reflectTrees(v.layer,v.mirror)}
   compare(l.draw.active86,r.draw.active86,v);
   compare(reflected(l),reflected(r),v,true);
   frame++;
 }
 for(const v of correctness)pair(v);
 for(const v of mutableTurns())pair(v);
 for(let i=0;i<64;i++){
   if(i===8||i===32)for(const m of models)m.batches.canopy0.layers[i===8?'enable':'disable'](2);
   pair(turns[i]);
 }
 assert(active&&mirrors&&batches);
 const verification={frames:frame,batchVisits:batches,activeMatrices:active,mirrorMatrices:mirrors,matchingUploadBytes:bytes,matchingUploadRanges:ranges};
 console.log('PASS iris batch order, materials, matrices, upload ranges, mirrors',verification);
 report.iris={verification};save();
 report.iris.timings=measure('iris',models,run,clearMain);
 // Rebuild the placement index only after timing the intact campus. Start a
 // fresh comparison of CPU arrays here, since timed calls skipped the GPU shim.
 for(const m of models)m.draw.retire([],new Map([['canopy0',x=>x>80]]));
 for(const v of mixed.slice(0,48)){
   for(const m of models){run(m,v);m.draw.reflectTrees(v.layer,v.mirror)}
   for(const [a,b] of [[l.draw.active86,r.draw.active86],[reflected(l),reflected(r)]]){
     assert.equal(a.length,b.length);
     for(let i=0;i<a.length;i++){
       assert.equal(a[i].name,b[i].name);assert.equal(a[i].count,b[i].count);
       assert.equal(a[i].visible,b[i].visible);
       if(a[i].visible)assert(visibleBytes(a[i]).equals(visibleBytes(b[i])),v.id);
     }
   }
 }
 report.iris.retirementFrames=48;
 save();
}
try{
 if(mode!=='iris')await loopBenchmark();
 if(mode!=='loop')await irisBenchmark();
 report.complete=true;report.ended=new Date().toISOString();save();
 console.log('Saved',out);
}catch(e){
 report.complete=false;report.error=e.stack;save();throw e;
}finally{hooks.deregister()}
