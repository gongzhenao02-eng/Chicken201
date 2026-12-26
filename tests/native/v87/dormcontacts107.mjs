// Node 24, after the Web build. Compare the old walkable geometry kept for
// save migration with today's colliders. All distances are in metres.
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {plans,blocksView,findPath,targetAt} from '../../../dku-online/native/plans102.mjs';
import {installGallery,clearHall} from '../../../dku-online/native/gallery94.mjs';
import {installResidences} from '../../../dku-online/native/residences101.mjs';
const data=JSON.parse(readFileSync(new URL('../../../dku-online/native/pack/campus.json',import.meta.url)));
const s={data},k=data.meterScale;
globalThis.matchMedia=()=>({matches:false});
const hall=installGallery(s),dorm=installResidences(s);
const rows={...plans,F:{bounds:[-58,0,6,84],wasClear:hall.wasClear,clear:clearHall,level:()=>0}};
let total=0,opened=0,repaired=0,accessible=0,paths=0;
for(const [a,p] of Object.entries(rows)){
 const [l,b,r,t]=p.bounds,w=Math.ceil(10*(r-l))+2,h=Math.ceil(10*(t-b))+2;
 const mask=new Uint8Array(w*h),heights=new Float32Array(w*h);
 const scene=dorm.scene(a),last=dorm.fronts[a].id,progress=['lobby105/probe'];
 let closed=0,freed=0,count=0;
 for(let i=0;i<w*h;i++){
   const x=l+(i%w)/10,z=b+Math.floor(i/w)/10;
   const was=p.wasClear(x,z),clear=p.clear(x,z);
   if(clear){mask[i]=1;heights[i]=p.level(x,z);count++;}
   if(clear&&!was)freed++;
   if(!clear&&was){
     const j={scene,last,x:x*k,y:-z*k,progress};dorm.migrate(j);
     assert(p.clear(j.x/k,-j.y/k),a+' old journal failed '+[x,z]);
     assert(Math.hypot(j.x/k-x,-j.y/k-z)<=(a==='C'?4.81:2.41));
     assert.equal(j.scene,scene);assert.equal(j.last,last);assert.equal(j.progress,progress);closed++;
   }
 }
 // Detect small unreachable islands as well as disconnected wings. The
 // player must get to every valid 10 cm sample using cardinal micro-steps.
 const queue=[mask.indexOf(1)];mask[queue[0]]=0;
 for(let i=0;i<queue.length;i++){
   const at=queue[i];
   for(const n of [at-1,at+1,at-w,at+w]){
     if(!mask[n]||Math.abs(heights[n]-heights[at])>=.305)continue;
     queue.push(n);mask[n]=0;
   }
 }
 assert.equal(queue.length,count,a+' inaccessible walk cells');
 const bad={scene,last,x:400*k,y:-400*k};dorm.migrate(bad);assert.equal(bad.x,400*k);
 if(a!=='F'){
   for(const [name,[x,z]] of p.faces){
     const route=findPath(a,p.spawn,name);assert(route.length,a+' '+name);
     const [u,v]=route.at(-1);assert.equal(targetAt(a,u,v,Math.atan2(u-x,z-v)),name);paths++;
   }
 }
 console.log(a,{cells:w*h,accessible:count,closed,freed});
 total+=w*h;opened+=freed;repaired+=closed;accessible+=count;
}
for(const f of [-1,1])for(let i=0;i<20;i++){
 const z=4+i*.5+.01;
 assert(Math.abs(plans.D.level(7.775*f,z)-(i+.5)*.175)<1e-8);
}
for(let i=0;i<=100;i++){
 const z=2+i*.05;
 assert(Math.abs(plans.H.level(0,z)-(z-2)*.15)<1e-8);
}
assert(!plans.C.clear(9.58,19.78)&&!plans.C.clear(-9.58,19.78));
assert(!plans.H.clear(6.17,3.77)&&plans.H.clear(9.05,19.42));
assert(clearHall(3.02,53+1.5)&&!clearHall(2.93,45.12)&&!clearHall(2.12,65.14));
assert(hall.boom({x:0,z:-44,y:1.65},1,0,0,5)<4);
const aim={x:-3.1,y:2.02,z:-1.61};
assert(blocksView('E',aim,0,-1,0,3.5)>3.3);
assert(blocksView('E',{...aim,y:.8},0,-1,0,3.5)<1);
s.scene=hall.scene;s.x=0;s.y=-65.14*k;
hall.advance(3.8*k,0);assert(s.x/k<2.02&&s.x/k>1.78);
console.log('PASS A–H single-component walk surfaces, newly obstructed saves, 40 treads, 101 ramp points, camera clearance and frame tunnelling',{total,accessible,opened,repaired,paths});
