import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';

const web=new URL('../../../dku-online/',import.meta.url);
registerHooks({resolve(id,ctx,next){
 if(ctx.parentURL?.endsWith('/native87/ab/appearance.mjs')&&['./floor.mjs','./plan.mjs'].includes(id))return {url:new URL(id,ab).href,shortCircuit:true};
 return id==='three'?{url:new URL('vendor/three.module.js',web).href,shortCircuit:true}:next(id,ctx);
}});
const T=await import('three');
const ab=new URL('src/native/ab/',web);
const {makeFloor,stepHeight}=await import(new URL('floor.mjs',ab));
const g=(await import(new URL('plan.mjs',ab))).default;
const {mount,makeBoom107}=await import(new URL('src/native87/ab/appearance.mjs',web));
const floor=makeFloor();
// Reachable contacts sampled from the Web academic.glb in its local frame.
const probes=[
 [[-6.5,.42],[6.5,.42],[27.735,-.68],[27.735,-4.54],[-6.54,-3.92],[5.8,-3.43],[6.54,-3.92],[-13,-2.74],[-13,.32]],
 [[-10.34,-33.74],[25.65,-33.65]],
 [[-10.34,-33.74],[12.73,-28.14],[12.76,-22.12],[12.76,-31.09]]
];
for(const [k,points] of probes.entries())for(const [x,y] of points){
 assert.equal(floor.point(x,y,k),null,JSON.stringify([x,y,k]));
 const safe=floor.priorPoint(x,y,k,()=>true);
 assert.ok(safe&&safe.k===k&&Math.hypot(safe.x-x,safe.y-y)<1,JSON.stringify([x,y,k,safe]));
}
for(const x of [-6.45,6.45])assert(floor.point(x,-4.73,0));
for(const [x,y] of Object.values(g.portal))assert(floor.point(x,y,0));
let levels=0;
for(const [i,flight] of g.stairs.entries()){
 for(const [x,h] of flight)assert(Math.abs(stepHeight(x,i+3)-h)<1e-6);
 for(const j of [0,2]){
  const [a,h]=flight[j],[b,t]=flight[j+1];
  for(let m=0;m<g.stepCount;m++){
   const x=a+(b-a)*(m+.5)/g.stepCount,target=h+(t-h)*(m+1)/g.stepCount;
   assert.ok(Math.abs(stepHeight(x,i+3)-target)<.042);
   levels++;
  }
 }
}
// Compare the indexed sweep with a brute-force ray against every expanded wall.
const ray=new T.Ray(),pt=new T.Vector3(),aim=new T.Vector3();
const boxes=g.obstructions.map(([x,y,z,u,v,w])=>new T.Box3(new T.Vector3(x,y,z),new T.Vector3(u,v,w)).expandByScalar(.102));
const indexed=makeBoom107(g.obstructions);
let cases=0;
for(let i=0;i<2000;i++){
 const angle=(i%19-8)*.087,sin=Math.sin(i),cos=Math.cos(i),reach=i%7?5.31:8;
 aim.set(i*7.13%45-17,i%15,i*9.245%83-49);
 ray.origin.set(aim.x,-aim.z,aim.y);ray.direction.set(sin*Math.cos(angle),-cos*Math.cos(angle),Math.sin(angle));
 let best=reach;
 if(boxes.some(box=>box.containsPoint(ray.origin)))continue;
 for(const box of boxes){
  const hit=ray.intersectBox(box,pt);
  if(hit)best=Math.min(best,ray.origin.distanceTo(hit));
 }
 const got=indexed(aim,sin,cos,angle,reach);
 if(best>.06)assert.ok(Math.abs(got-(best<reach?Math.max(.018,best-.082):reach))<1e-6,JSON.stringify([i,best,got]));
 cases++;
}
T.TextureLoader.prototype.loadAsync=async()=>null;
const root=new T.Group(),world=new T.Scene();
const view=await mount(world,{loadAsync:async()=>({scene:root})},{prefs:{quality:'high'}},{extensions:{has:()=>false}},null,{field:floor});
for(const [i,y] of [g.Y1,g.Y2].entries()){
 const origin=new T.Vector3(2.5,stepHeight(2.5,i+3)+1.38,-y);
 for(const sign of [-1,1])assert(view.boom(origin,0,sign,-.42,3)<1.2);
 assert(view.boom(origin,1,0,.55,1.65)>1.6);
}
for(const enabled of [false,true,false]){
 floor.eventOn=enabled;view.update(true,'neutral');
 const reach=view.boom(new T.Vector3(.1,1.34,.35),0,1,0,2.3);
 assert.equal(reach<1,enabled);
}
view.dispose();
console.log('PASS 15 mesh contact fixes, two bevel clearances, prior saves,',levels,'treads,',cases,'camera sweeps, four handrails and seasonal tree');
