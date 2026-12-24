// node --expose-gc tests/native/sweep82.mjs [path to a Web distribution] [laps]
// CPU-only. Use the same paths, lens and actual instance matrices on each build.
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
const base=resolve(process.argv[2]||'dku-online');
const laps=+(process.argv[3]||4);
const asset=name=>pathToFileURL(resolve(base,name)).href;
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
const batches=Object.values(draw.courtBatches),state={scene:'campus',prefs:{quality:'dynamic'},fair:false};
const weather=['summer','winter','spring','autumn'].map(season=>{
  const air=resolveAir(data.pond,{...data.pond.prefs,season,weather:'clear'},'neutral',38,Date.UTC(2026,6,1)/1000,false,false,false);
  return {air,mode:'neutral',wind:air.wind,scale:1};
});
const cam=new T.PerspectiveCamera(48,1.6,.09,360),frustum=new T.Frustum(),vp=new T.Matrix4();
const focus=new T.Vector3(),player=new T.Vector3();
const sites=[[370,5],[153,-96],[-202,-42],[-66,75],[352,-133],[-239,145],[207,-229],[165,155]];
const times=[],sceneTimes=[];
const frameCount=96;
function sweep(n,timed,record){
  const [x,z]=sites[n];
  const h=weather[n%4];
  h.scale=n===6?.70:1;
  state.prefs.quality=n===6?'low':n===1||n===2?'high':'dynamic';
  state.fair=n===4;
  for(let i=0;i<frameCount;i++){
    const t=i*2*Math.PI/frameCount,angle=.24+.16*Math.cos(t),yaw=.083*i;
    const reach=4.5+Math.sin(.177*i),ry=reach*Math.tan(cam.fov*Math.PI/360);
    player.set(x+Math.sin(t)*4,0,z+Math.cos(t)*4);
    focus.copy(player);focus.y=1.46;
    cam.position.setFromSphericalCoords(reach,Math.PI/2-angle,yaw).add(focus);
    cam.lookAt(focus);cam.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    const t0=performance.now();
    draw(state,{},focus,ry*cam.aspect,ry,angle,1/60,h,yaw,player,reach,frustum,n===2||n===3);
    const t1=performance.now();
    world.updateMatrixWorld();
    if(timed){times.push(t1-t0);sceneTimes.push(performance.now()-t0)}
    if(record&&i%8===0)sample();
  }
}
const digest=createHash('sha256');
let checks=0,visible=0,extra=0;
function sample(){
  checks++;
  for(const b of batches){
    assert.equal(b.visible,b.count>0,b.name);
    if(!b.visible)continue;
    if(/^fw82/.test(b.name)){extra+=b.count;continue}
    visible+=b.count;
    assert(b.count<=b.instanceMatrix.count,b.name);
    digest.update(b.name+' '+b.count+'\n');
    digest.update(b.instanceMatrix.array.subarray(0,16*b.count));
  }
}
const lap=(measure=false,record=false)=>sites.forEach((_,n)=>sweep(n,measure,record));
lap(false,true);
assert(visible>checks*20);
globalThis.gc?.();
for(let i=0;i<laps;i++)lap(true,false);
function summary(a){
  a.sort((x,y)=>x-y);
  const pct=p=>+a[Math.ceil(p*a.length)-1].toFixed(4);
  return {p50:pct(.50),p95:pct(.95),p99:pct(.99),max:pct(1),over16:a.filter(x=>x>16.67).length};
}
console.log(JSON.stringify({frames:times.length,checks,visible,extra,digest:digest.digest("hex"),scan:summary(times),withTransforms:summary(sceneTimes)}));
