// Run from the repository root after building the web client.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {elements,resolveAir} from '../../dku-online/native/elements.mjs';

registerHooks({resolve(spec,ctx,next){
  if(spec==='three')return {shortCircuit:true,url:new URL('../../dku-online/vendor/three.module.js',import.meta.url).href};
  return next(spec,ctx);
}});
globalThis.self=globalThis;
globalThis.fetch=async path=>{
  assert.equal(path,'pack/iris.bin');
  return new Response(readFileSync('build/native/public/iris.bin'));
};
const T=await import('three'),{court}=await import('../../dku-online/native/iris.mjs');
const data=JSON.parse(readFileSync('build/native/public/campus.json'));
const draw=await court(new T.Scene(),data,elements(T).fields);
const batches=Object.values(draw.courtBatches),state={scene:'campus',prefs:{quality:'dynamic'},fair:false};
const air=resolveAir(data.pond,{...data.pond.prefs,season:'summer',weather:'clear'},'neutral',38,Date.UTC(2026,6,1)/1000,false,false,false);
const weather={air,mode:'neutral',wind:air.wind,scale:1};
const cam=new T.PerspectiveCamera(48,1.6,.09,360),frustum=new T.Frustum(),matrix=new T.Matrix4();
const focus=new T.Vector3(-66,1.42,80),reach=5.35,half=reach*Math.tan(cam.fov*Math.PI/360);
function frame(yaw,angle=.255,reflection=false){
  cam.position.setFromSphericalCoords(reach,Math.PI/2-angle,yaw).add(focus);
  cam.lookAt(focus);cam.updateMatrixWorld();
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  draw(state,{},focus,half*cam.aspect,half,angle,.016,weather,yaw,focus,reach,frustum,reflection);
}

// Replay just the indicated dirty ranges into a second buffer. A stale
// slot, duplicate, out-of-bounds write or missing partial update must fail.
const buffers=new Map();
let bytes=0,uploads=0;
function verify(){
  for(const batch of batches){
    const {visible,count,instanceMatrix:m,userData:{slots},name}=batch;
    assert.equal(visible,count>0,name);
    if(!visible)continue;
    assert(count<=m.count,name);
    const prior=buffers.get(batch);
    if(!prior)buffers.set(batch,{array:m.array.slice(),version:m.version});
    else if(prior.version!==m.version){
      for(const {start,count:n} of m.updateRanges){
        assert(start>=0&&n>0&&start+n<=m.array.length,name);
        prior.array.set(m.array.subarray(start,start+n),start);
        bytes+=4*n;
        uploads++;
      }
      prior.version=m.version;
    }
    m.clearUpdateRanges();
    const copy=buffers.get(batch).array;
    assert.equal(new Set(slots.slice(0,count)).size,count,name);
    for(let i=0;i<count;i++){
      const pose=slots[i].elements;
      for(let j=0;j<16;j++)assert.equal(copy[16*i+j],Math.fround(pose[j]),name);
    }
  }
}
const snapshot=()=>batches.filter(b=>b.visible).map(b=>[b.name,b.userData.slots.slice(0,b.count).map(p=>p.elements.join(',')).sort()]);
frame(0);verify();
const start=snapshot();
for(let i=1;i<=160;i++){
  focus.z=80-Math.sin(i*.04)*23;
  frame(.04*i);verify();
}
focus.z=80;
frame(0);verify();
assert.deepEqual(snapshot(),start);
console.log('PASS 160 moving views and return, partial writes',uploads,'bytes',bytes);

// A real path slab starts outside the right edge and enters on a turn
// small enough to reuse the cached set. Keep the caller's frustum exact.
const [x,y,z,k]=data.iris.campus.fwPath240[0];
const path=draw.courtBatches.farfwPath240;
const box=path.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().makeScale(k,1,1).setPosition(x,y,z));
focus.set(box.min.x-161.2*half*cam.aspect/reach-1.35,1.42,z+160-reach);
const present=()=>path.userData.slots.slice(0,path.count).some(({elements:m})=>m[12]===x&&m[14]===z);
frame(0,0);
assert(!frustum.intersectsBox(box));
const versions=()=>batches.reduce((n,b)=>n+b.instanceMatrix.version,0);
const still=versions();
frame(-.007,0);
assert(frustum.intersectsBox(box)&&present());
assert.equal(versions(),still);

// A reflection-only object must enter and leave on a stationary camera.
draw.courtBatches.fwPath240.layers.enable(2);
focus.x-=16;
frame(0,0,false);assert(!present());
frame(0,0,true);assert(present());
frame(0,0,false);assert(!present());
console.log('PASS cached edge turn, unmodified frustum and mirror invalidation');
