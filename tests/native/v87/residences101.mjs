// Validate the built client against the real grid and entrance transforms.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {router} from '../../../dku-online/native/route.mjs';
import {Passage} from '../../../dku-online/native/passage.mjs';
import {blank,persist,restore,valid} from '../../../dku-online/native/save.mjs';
import {plans,targetAt,findPath} from '../../../dku-online/native/plans102.mjs';
import {installResidences,letters} from '../../../dku-online/native/residences101.mjs';
const read=n=>readFileSync(new URL('../../../dku-online/native/pack/'+n,import.meta.url));
const data=JSON.parse(read('campus.json'));
const grids=Object.fromEntries(Object.keys(data.scenes).map(k=>[k,read(k+'.stand')]));
class El {
  dataset={};style={setProperty(){}};children=[];isConnected=true;
  append(...args){this.children.push(...args);}
}
globalThis.document={body:new El(),head:new El(),getElementById(){},createElement(){return new El();}};
const s=new Motion(data,grids),j=blank(s),d=installResidences(s),k=data.meterScale,opened=[];
const memory=new Map(),store={setItem:(n,v)=>memory.set(n,v),getItem:n=>memory.get(n)||null};
const save=()=>persist(s,j,store);
const story={open:(...a)=>opened.push(a),status:()=>({done:false}),label:(a,p)=>a+p};
const steering={orbit:{yaw:0}};
let available=true;
d.bind({steering,j,story,say:a=>a,allowed:()=>available,clear:()=>s.travel.stop(),toast(){},save});
const nav=router(data),pilot=new Passage(s);
s.prefs={bind:'Q'};s.stroll=true;
assert.equal(Object.keys(d.entries).length,8);
assert.equal(new Set(Object.values(d.entries).map(v=>v.id)).size,8);
assert.equal(d.gate(d.entries.F.id),undefined);
function cross(door,net=false){
 let event='';s.travel.reset();s.lock='';
 for(let n=0;n<140&&!event;n++)event=s.travel.step(s,-door.dx,-door.dy,false,0,true,net);
 assert.equal(event,door.id);
}
function follow(a,point){
 const plan=plans[a],start=[s.x/k,-s.y/k],path=findPath(a,start,point);
 assert(path.length,a+' missing route to '+point);
 let prev=d.elevation(...start),rise=0;
 for(const [u,z] of path){
   let arrived=false;
   for(let n=0;n<120;n++){
     const x=u*k-s.x,y=-z*k-s.y;
     if(Math.hypot(x,y)<.034){arrived=true;break;}
     s.step(x,y,true);
     assert.equal(d.letter(),a);
     assert(s.clear(s.x,s.y),a+' collider');
     const h=d.elevation(s.x/k,-s.y/k);
     assert(Math.abs(h-prev)<.305,'floor discontinuity');
     rise+=Math.abs(h-prev);prev=h;
   }
   assert(arrived,a+' blocked toward '+point+' at '+[s.x/k,-s.y/k,u,z]);
 }
 const [u,z]=plan.zones[point];
 steering.orbit.yaw=Math.atan2(s.x/k-u,z+s.y/k);
 const focused=targetAt(a,s.x/k,-s.y/k,steering.orbit.yaw);
 assert.equal(focused,point,a+' focus '+point);
 assert.equal(targetAt(a,s.x/k,-s.y/k,steering.orbit.yaw,point),point);
 return rise;
}
const footprints=new Set();
for(const a of letters){
 const door=d.entries[a];
 Object.assign(s,{scene:'campus',x:data.spawn.x,y:data.spawn.y,lock:'',last:''});s.travel.reset();
 const path=nav.plan(s,door.id);
 assert.ok(path?.points?.length,a+' route');
 pilot.start(path);
 let status='',steps=0;
 while(!status&&++steps<35000)status=pilot.tick();
 console.log(a,status,steps);
 assert.equal(status,'arrived');assert.equal(s.scene,'campus');assert(Math.hypot(s.x-door.outside.x,s.y-door.outside.y)<.05);
 if(a==='F')continue;
 cross(door);assert.equal(d.letter(),a);assert.equal(s.last,door.id);
 assert.equal(s.scene,d.scene(a));
 assert(!s.clear(s.x,s.y,s.scene,true),'server cannot accept private position');
 const plan=plans[a], [x,z,yaw]=plan.spawn;
 assert.equal(s.x,x*k);assert.equal(s.y,-z*k);assert.equal(steering.orbit.yaw,yaw);
 footprints.add(JSON.stringify(plan.floor));
 assert(Number.isFinite(d.elevation(x,z)));
 assert(!d.valid(NaN,0,s.scene));assert(!d.valid(500,0,s.scene));
 const old={...j,scene:'residence-15'+a.toLowerCase(),last:door.id,x:0,y:-3.35*k,progress:['rooms101/30000000/0']};
 memory.set('dku.native.v2.guest',JSON.stringify(old));
 const migrated=restore(s,store);
 assert.equal(migrated.j.scene,s.scene);assert.equal(migrated.j.x,x*k);assert.equal(migrated.j.y,-z*k);
 assert.equal(migrated.blocked,false);assert.deepEqual(migrated.j.progress,old.progress);
 assert.equal(d.boom({x:plan.exit[0],z:-plan.exit[1],y:1.62},0,1,0,4)<.56,true);
 let rise=0;
 for(const point of ['left','right','talk','back']){
   rise+=follow(a,point);
   d.frame(true);d.handle('interact');
   assert.deepEqual(opened.at(-1),[a,point==='talk'?'npc':point]);
   save();const b=restore(s,store);
   assert(!b.blocked);assert.equal(b.j.scene,s.scene);
   assert.equal(valid(s,{...j,last:d.entries.F.id}),false);
   assert.equal(valid(s,{...j,y:9999}),false);
   assert.equal(valid(s,{...j,x:k*plan.points.talk[0],y:-k*plan.points.talk[1]}),false);
 }
 rise+=follow(a,'exit');
 if('CDH'.includes(a))assert(rise>.7,a+' no elevation change');
 console.log('PASS',a,plan.name[1],'vertical travel',rise.toFixed(2));
 const angle=plan.exit[2];
 for(let i=0;i<80&&d.active();i++)s.step(-Math.sin(angle),-Math.cos(angle));
 assert.equal(s.scene,'campus');assert.equal(s.x,door.outside.x);assert.equal(s.y,door.outside.y);
 cross(door,true);assert.equal(s.scene,door.scene);
 for(let r=0;r<10;r++){d.enter(a);save();assert.equal(d.letter(),a);assert.equal(d.leave(r===9),door.id);}
 assert.equal(s.scene,door.scene);
 available=false;assert.equal(d.enter(a),'');available=true;
}
assert.equal(opened.length,28);
assert.equal(footprints.size,7);
console.log('PASS 7 distinct floor plans, 8 outdoor routes, 35 interior routes, 28 interactions, V101 migrations, 70 round trips, original interiors and network isolation');
