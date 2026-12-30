import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {blank,persist,restore} from '../../../dku-online/native/save.mjs';
import {Orbit,LocalPose} from '../../../dku-online/native/orbit.mjs';
import {buildStair} from '../../../dku-online/src/native87/atrium111.mjs';
import {treads122} from '../../../dku-online/src/native87/spiral122.mjs';
import {installCourt,sports} from '../../../dku-online/src/native87/playbook111.mjs';
const read=file=>readFileSync(new URL('../../../dku-online/native/pack/'+file,import.meta.url));
const data=JSON.parse(read('campus.json')),k=data.meterScale;
const grids=Object.fromEntries(Object.keys(data.scenes).map(id=>[id,new Uint8Array(read(id+'.stand'))]));
const s=new Motion(data,grids),court=installCourt(s),orbit=new Orbit(),j=blank(s);
court.bindSpiral(orbit);
const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
import {landingView122} from '../../../dku-online/src/native87/camera122.mjs';
let walks=0,checks=0,smooth=0,supports=0,views=0;
const view=new LocalPose();
buildStair({box(){},beam(x,y,z,u,v,w,d,c){
 if(c!==0xc1c9ce)return;
 const tread=6*(1+Math.floor(supports++/2))/treads122;
 const margin=d/Math.SQRT2;
 assert(Math.max(y,v)+margin<tread-.05,'stringer pierces tread');
 assert(Math.min(y,v)+margin<tread-6/treads122-.05,'stringer through previous nosing');
}});
assert.equal(supports,2*treads122);
for(const n of [1,2,3])for(const fast of [false,true])for(const dir of [1,-1])for(const side of [0,-.51,.51]){
 const start=dir>0?n:n+1;
 s.travel.reset();orbit.reset();orbit.yaw=0;
 Object.assign(s,{scene:sports,x:(91+dir*.76+side)*k,y:37.11*k,last:data.scenes[sports].doors[0],stroll:true});
 court.select(start);assert(s.clear(s.x,s.y));
 let swap=0,saw=false,old=(start-1)*6;
 for(let t=0;t<2000;t++){
  const [x,y]=orbit.intent(0,-1);
  const prev=court.level,px=s.x,py=s.y;
  s.loopJump=false;
  const last=court.spiral;
  view.begin(s);
  assert.equal(s.travel.step(s,x,y,fast,0,true),'');
  view.finish(s);
  for(const f of [.25,.5,.75]){
   view.sample(s,f/60);
   if(court.level!==prev)assert(last&&last===court.spiral);
   if(last&&last===court.spiral){
    assert(Math.hypot(view.x-px-(s.x-px)*f,view.y-py-(s.y-py)*f)<1e-6);
    const diff=(court.level-1)*6+s.travel.height-old;
    assert(Math.abs((court.level-1)*6+view.height-old-f*diff)<1e-6);
    smooth++;
   }
  }
  const h=(court.level-1)*6+s.travel.height;
  assert(Math.abs(old-h)<.077,'stepped outside riser');
  assert(Math.hypot(s.x-px,s.y-py)/k<.11,'jump in horizontal position');
  if(court.level!==prev)swap++;
  old=h;
  if(court.spiral){
   saw=true;
   const face=Math.atan2(-x,-y);
   const aim={x:s.x/k,z:s.y/k,y:1.42+s.travel.height};
   const probe=(a,r)=>court.spiralBoom(aim,Math.sin(face),Math.cos(face),a,r);
   const depth=probe(.22,4.8);
   assert(depth>=1.08||landingView122(depth,.22,probe),'spiral eye '+[aim.x,aim.z,depth]);
   views++;
   if(t%73===0){
    court.stamp(j);persist(s,j,storage);
    const {j:v,blocked}=restore(s,storage);
    assert(!blocked);const expected=court.level;
    court.select(1);court.restore(v);assert.equal(court.level,expected);
    assert(court.spiral);assert.equal(h,(court.level-1)*6+s.travel.height);
    checks++;
   }
  }else if(saw)break;
  assert(t<1999,'failed '+[n,dir,s.world(s.x,s.y),court.spiral?.d]);
 }
 assert.equal(swap,1);assert.equal(court.level,start+dir);
 assert(s.clear(s.x,s.y)&&s.travel.floor===0);
 court.stamp(j);assert(!j.progress.some(p=>p.startsWith('fieldStair122/')));
 walks++;
}
assert(smooth>10000);
console.log('camera:',views);
console.log('PASS',walks,'full turns including edges,',checks,'reloads on the spiral,',smooth,'subframes,',supports,'stringers');
