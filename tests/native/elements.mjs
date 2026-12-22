import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolveAir,elements} from '../../dku-online/native/elements.mjs';

registerHooks({resolve(specifier,ctx,next){
  if(specifier==='three')return {shortCircuit:true,url:new URL('../../dku-online/vendor/three.module.js',import.meta.url).href};
  return next(specifier,ctx);
}});
globalThis.self=globalThis;
const T=await import('three');
const {court}=await import('../../dku-online/native/iris.mjs');
const data=JSON.parse(readFileSync('build/native/public/campus.json')),d=data.pond;
const stamp=Date.UTC(2026,1,28,16)/1000;
function sky(weather,season='spring',time=0,indoors=false,eco=false,quiet=false,mode='neutral'){
  return resolveAir(d,{...d.prefs,season,weather},mode,time,stamp,indoors,eco,quiet);
}
for(const k of Object.keys(d.weather)){
  const a=sky(k);
  assert.deepEqual(a.sky,d.weather[k]);
  assert(a.moon>=0&&a.moon<1);
  assert.deepEqual(sky(k,'winter',10,true).sky,[0,0,0,0]);
  assert.equal(sky(k,'winter',10,false,true).wind,0);
  assert.equal(sky(k,'winter',10,false,false,true).wind,0);
}
for(let k=0;k<d.sequence.length;k++){
  const a=d.weather[d.sequence[k]],b=d.weather[d.sequence[(k+1)%d.sequence.length]];
  assert.deepEqual(sky('cycle','calendar',k*60+42).sky,a);
  const mid=sky('cycle','calendar',k*60+51).sky;
  assert(mid.every((n,i)=>Math.abs(n-(a[i]+b[i])/2)<1e-6));
  assert.deepEqual(sky('cycle','calendar',k*60+60).sky,b);
}
for(let i=0;i<12;i++){
  const dt=Date.UTC(2026,i,1,0)/1000;
  const air=resolveAir(d,{season:'calendar',mode:'auto'},'mist',1,dt,false,false);
  assert.equal(air.season,Math.floor((i+10)%12/3));
  assert(air.sun[0]>0);
  assert(resolveAir(d,{season:'calendar',mode:'auto'},'gold',1,dt+9*3600,false,false).sun[0]<0);
}
assert.equal(resolveAir(d,{season:'calendar'},'night',1,stamp-1,false,false).season,3);
assert.equal(sky('clear','calendar').season,0);

// Load the actual instanced GLB with the bundled Three.js loader. Exercise
// the same static camera while switching season, eco, indoors and motion.
globalThis.fetch=async path=>{
  assert.equal(path,'pack/iris.bin');
  return new Response(readFileSync('build/native/public/iris.bin'));
};
const world=new T.Scene(),outdoor=elements(T),focus=new T.Vector3(data.spawn.east,1.42,-data.spawn.north);
const draw=await court(world,data,{value:null},outdoor.fields);
const rain=world.children.find(o=>o.material.vertexShader?.includes('shower28'));
const leg=world.children.find(o=>o.material.vertexShader?.includes('fauna28'));
assert(rain&&leg);
const set=(season,weather,indoor=false,eco=false,quiet=false)=>{
  const air=sky(weather,season,38,indoor,eco,quiet);
  const cam=new T.PerspectiveCamera();
  cam.position.set(0,0,12);
  outdoor.update(air,cam,{stride:{yaw:1,phase:.5}},{floor:0,height:.3},true);
  assert(Object.values(outdoor.fields).every(u=>u.value.toArray().every(Number.isFinite)));
  draw({scene:indoor?'library':'campus',data},{quiet},focus,19,11,.17,.016,
       {air,mode:'neutral',wind:air.wind,scale:eco?.68:1.5},0,focus,6.4);
  for(const o of world.children)if(o.visible){
    assert(o.count>=0&&o.count<=o.instanceMatrix.count);
    assert(o.instanceMatrix.array.subarray(0,o.count*16).every(Number.isFinite));
  }
  return world.children.filter(o=>o.visible).map(o=>o.count).join(',');
};
assert.notEqual(set('spring','clear'),set('winter','clear'));
set('summer','drizzle');assert(rain.visible&&rain.count===586);
set('summer','downpour');assert(rain.visible&&rain.count===1430);
for(const args of [[false,false,true],[false,true,false],[true,false,false]]){
  set('autumn','downpour',...args);
  assert.equal(rain.visible,false);
}
set('spring','clear');assert.equal(rain.visible,false);
console.log('PASS Three.js seasonal batches, rain density, weather sequence, UTC+8 boundary and motion preferences');

// Raised planters face the lens. Both the tree and its supports must be
// present in the scenic shot and disappear together when hiding a player.
{
  const air=sky('clear','summer',38,false,false,false);
  const target=new T.Vector3(-216.65,1.42,-49.6);
  const hasTree=k=>{
    const batch=world.getObjectByName(k);
    return batch.userData.slots.slice(0,batch.count).some(m=>Math.abs(m.elements[12]+216.65)<.01&&Math.abs(m.elements[14]+46.65)<.01);
  };
  for(const sight of [true,false,true]){
    draw({scene:'campus',data,sight,prefs:{quality:'high'}},{quiet:false},target,12,8,.14,.016,
        {air,mode:'neutral',wind:air.wind,scale:1.5},0,target,6.4);
    assert.equal(hasTree('canopy4'),sight);
    assert.equal(hasTree('canopy1'),false);
    assert.equal(hasTree('fw50Wash'),sight);
    assert.equal(hasTree('fwLime'),false);
  }
  // Looking along the observatory path used to remove both rows of
  // trees in a single frame. The nearest pair must retain their paint.
  const dome=new T.Vector3(-237,5,168);
  draw({scene:'campus',data,sight:true,prefs:{quality:'high'}},{quiet:false},dome,28,18,-.065,.016,
      {air,mode:'neutral',wind:air.wind,scale:1.5},Math.PI,dome,49);
  // Camera is ~16 m from z=135, although the focus is 33 m away.
  // The nearest pair needs the full crown and a matching painted base.
  for(const name of ['canopy3','fw50Wash']){
    const batch=world.getObjectByName(name);
    for(const x of [-240.17,-233.83]){
      assert(batch.userData.slots.slice(0,batch.count).some(({elements:m})=>
        Math.abs(m[12]-x)<.01&&Math.abs(m[14]-135)<.01),name+' at '+x);
    }
  }
  // F13. Both sides of all four visible pairs must be submitted,
  // including the white trunk fittings along the promenade.
  for(const x of [-240.17,-233.83])for(const z of [135,141,147,153]){
    for(const kinds of [['canopy3','distant3','horizon3','ridge3'],['fw50Wash','farfw50Wash']]){
      const matches=kinds.flatMap(name=>{
        const o=world.getObjectByName(name);
        return o&&o.visible?o.userData.slots.slice(0,o.count).filter(({elements:m})=>
          Math.abs(m[12]-x)<.01&&Math.abs(m[14]-z)<.01):[];
      });
      assert.equal(matches.length,1,kinds[0]+' at '+x+','+z);
    }
  }
  for(const prefix of ['canopy','distant','horizon','ridge']){
    for(let i=0;i<7;i++)assert.equal(world.getObjectByName(prefix+i).material.uniforms.family41.value,i+1);
  }
  console.log('PASS 28 tree family bindings and coupled planter visibility');
}

// Compare the same shots with and without the extra instance culling.
{
  const target=new T.Vector3(-66,1.42,80),reach=5.35,angle=.255;
  const cam=new T.PerspectiveCamera(48,1.6,.09,360);
  const air=sky('clear','summer',38),half=reach*Math.tan(cam.fov*Math.PI/360);
  const state={scene:'campus',data,prefs:{quality:'dynamic'}};
  let removed=0,checked=0;
  for(const yaw of [0,.8,1.6,3.2,-1.2]){
    cam.position.setFromSphericalCoords(reach,Math.PI/2-angle,yaw).add(target);
    cam.lookAt(target);cam.updateMatrixWorld();
    const planes=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    const render=frustum=>draw(state,{quiet:false},target,half*cam.aspect,half,angle,.016,
      {air,mode:'neutral',wind:air.wind,scale:1},yaw,target,reach,frustum);
    render(null);
    const baseline=world.children.filter(o=>o.visible&&/^(far)?fw/.test(o.name))
      .map(o=>[o,o.userData.slots.slice(0,o.count)]);
    render(planes);
    for(const [batch,poses] of baseline){
      const kept=new Set(batch.userData.slots.slice(0,batch.count));
      checked+=poses.length;
      for(const pose of poses)if(!kept.has(pose)){
        removed++;
        assert(!planes.intersectsBox(batch.geometry.boundingBox.clone().applyMatrix4(pose)),batch.name);
      }
    }
  }
  assert(removed>0&&removed<checked);
  console.log('PASS offscreen instances',removed,'of',checked,'across five angles');
}

const {frameBudget,renderRatio}=await import('../../dku-online/native/climate.mjs');
assert.equal(renderRatio(1280,800,2,1.18,'dynamic'),2);
assert.equal(renderRatio(1280,800,2,.70,'dynamic'),1);
assert.equal(renderRatio(1280,800,1,.70,'dynamic'),.70);
assert.equal(renderRatio(1280,800,1,1.18,'dynamic'),1.18);
assert(Math.abs(renderRatio(1512,945,2,1,'dynamic')**2*1512*945-4096000)<.001);
assert.equal(renderRatio(1280,800,2,.68,'low'),1.36);
assert.equal(renderRatio(1280,800,2,1.5,'high'),Math.sqrt(8294400/(1280*800)));
const inactive=frameBudget();
for(let i=0;i<20;i++)assert.equal(inactive(60,'dynamic',false),1);
assert.equal(inactive(300,'dynamic'),1);
assert.equal(inactive(300,'dynamic',false),1);
assert.equal(inactive(300,'dynamic'),1);
const budget=frameBudget();
for(let i=0;i<60;i++)assert.equal(budget(16,'dynamic'),1);
for(let i=0;i<90;i++)budget(40,'dynamic');
assert.equal(budget(40,'dynamic'),.70);
for(let i=0;i<80;i++)assert.equal(budget(16,'dynamic'),.70);
for(let i=0;i<240;i++)budget(16,'dynamic');
assert(budget(16,'dynamic')>.70);
assert.equal(budget(250,'high'),1.5);
assert.equal(budget(10,'low'),.68);
const blocked=frameBudget();
assert.equal(blocked(16,'dynamic'),1);
assert.equal(blocked(96,'dynamic'),1);
for(let i=0;i<12;i++)assert.equal(blocked(16,'dynamic'),1);
assert.equal(blocked(96,'dynamic'),1);
assert.equal(blocked(96,'dynamic'),.79);
for(let i=0;i<8;i++)assert.equal(blocked(16,'dynamic'),.79);

const {thresholds}=await import('../../dku-online/native/doors.mjs');
const stage=new T.Scene(),door=data.doors.find(d=>d.active);
const actor={scene:'campus',x:-500,y:-500,data,doors:Object.fromEntries(data.doors.map(d=>[d.id,d])),world:(x,y)=>[x,y]};
const animate=thresholds(stage,actor,{ground:()=>0});
animate(1/60);
const strip=stage.children[0],baseline=strip.instanceMatrix.version;
for(let i=0;i<30;i++)animate(1/60);
assert.equal(strip.instanceMatrix.version,baseline);
assert.equal(strip.count,2*data.scenes.campus.doors.length);
Object.assign(actor,{x:door.trigger.x,y:door.trigger.y});
animate(1/60);
assert(strip.instanceMatrix.version>baseline);
actor.scene=door.scene;animate(1/60);
assert.equal(strip.count,2*data.scenes[door.scene].doors.length);
actor.scene='campus';animate(1/60);
assert.equal(strip.count,2*data.scenes.campus.doors.length);
console.log('PASS fixed presets, recovery after sustained load, static thresholds and door transitions');
