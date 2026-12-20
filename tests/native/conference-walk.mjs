// Exercise the client on the packed walkable area, including the new east bank.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Motion} from '../../dku-online/native/motion.mjs';
const pack='dku-online/native/pack/';
const data=JSON.parse(fs.readFileSync(pack+'campus.json'));
const grids=Object.fromEntries(Object.keys(data.scenes).map(k=>[k,fs.readFileSync(pack+k+'.stand')]));
const [u,v,x0,z0]=data.anchor, k=data.meterScale;
function start(x,z) {
  const s=new Motion(data,grids);
  s.x=u+k*(x-x0);s.y=v+k*(z-z0);
  assert(s.clear(s.x,s.y),`obstructed start at ${x}, ${z}`);
  return s;
}
function approach(x,z,dx,dz,no) {
  const s=start(x,z);
  let id;
  for(let i=0;i<1000 && s.scene==='campus';i++)id=s.step(dx,dz,false,k*2.5);
  const door=data.doors.find(d=>d.no===no);
  assert.equal(id,door.id,`blocked approach from ${x},${z}`);
  assert.equal(s.scene,door.scene);
}
assert.equal(data.iris.campus.fw49ArrivalSign,undefined);
for(const [x,z] of [[-286.748,-12.819],[-288.28,1.543],[-304.05,6.178]]){
  for(let i=-4;i<=4;i++)for(let j=-6;j<=6;j++)start(x+i*.09,z+j*.09);
}
assert.throws(()=>start(-281.1,-13.6),/obstructed start/);
// Sample the north residence walk across its width, leaving clearance for the avatar.
for(let j=-5;j<=5;j++)for(let i=0;i<=1672;i++)start(38.49+.1*i,-56+.302*j);
approach(60.,-56.,0,1,51);
approach(159.69,-56.,0,1,54);
approach(88.97,-56.,0,-1,43);
for(const [x,z] of [[66.28,-42.46],[55.7,-43.],[101.4,-37.72],[112.83,-46.]])
  assert.throws(()=>start(x,z),/obstructed start/);
// Former bench footprints in front of the two red entrance surrounds.
for(const [x,z] of [[215,-196],[84,-92.7]]){
  for(let i=-20;i<=20;i++)for(let j=-5;j<=5;j++)start(x+.1*i,z+.1*j);
}
approach(-214.0,-15.75,1,0,72);
assert.throws(()=>start(-216.5,-15.75),/obstructed start/);
const doors=data.doors.filter(t=>t.active);
assert.equal(doors.length,66);
for(const t of doors)approach(t.outside.east,-t.outside.north,-t.normal[0],-t.normal[1],t.no);
// Long approaches must work from the square, not only at the door.
approach(-301,-6.25,1,0,1);
approach(-135,21.84355,1,0,5);
approach(-237,-15.12,-1,0,4);
// The bridge is north of the east landing. Stay on the dry deck and turn
// down the bank. A straight route through the pool must remain blocked.
for(const speed of [false,true]){
  const actor=start(-211.9,-21.67);
  const near=(x,z)=>Math.hypot(x0+(actor.x-u)/k-x,z0+(actor.y-v)/k-z);
  const rate=k*(speed?4.81:2.21);
  for(const [x,z,dx,dz] of [[-239.35,-21.67,-1,0],[-239.35,-15.12,0,1]]){
    for(let i=0;i<1100;i++){
      if((x-x0-(actor.x-u)/k)*dx+(z-z0-(actor.y-v)/k)*dz<=0)break;
      actor.step(dx,dz,speed,rate);
    }
    assert(near(x,z)<.135,'pavilion bridge or turn is blocked');
  }
  let entered='';
  for(let i=0;i<260&&actor.scene==='campus';i++)entered=actor.step(-1,0,speed,rate);
  assert.equal(entered,data.doors.find(d=>d.no===4).id);

  for(const sign of [-1,1]){
    const s=start(-182.35,sign===1?55:83);
    const goal=sign===1?83:55;
    for(let j=0;j<500&&sign*(z0+(s.y-v)/k-goal)<0;j++)s.step(0,sign,speed);
    assert.equal(s.scene,'campus');
    assert(sign*(z0+(s.y-v)/k-goal)>=0,'east promenade interrupted');
  }
  const rail=start(-182.35,75.228);
  for(let j=0;j<60;j++)rail.step(1,0,speed);
  assert(x0+(rail.x-u)/k< -181.4,'east directory pass-through');
}
console.log('PASS 66 exterior walks, three courtyard approaches, bridge and east promenade in both directions at both speeds, two directory stops');
