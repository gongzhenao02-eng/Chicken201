// Run after the --v117 build. Exercise the client controller, real campus
// masks and both shipped skeletons without opening a WebGL context.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {address} from '../../../dku-online/native/passage.mjs';
import {Stride} from '../../../dku-online/native/stride.mjs';
import {installRide120} from '../../../dku-online/src/native87/ride120.mjs';
import {rideVisuals120} from '../../../dku-online/src/native87/ride-model120.mjs';
import * as T from '../../../dku-online/vendor/three.module.js';

const read=name=>readFileSync(new URL('../../../dku-online/native/pack/'+name,import.meta.url));
const data=JSON.parse(read('campus.json')),k=data.meterScale;
const grids=Object.fromEntries(Object.keys(data.scenes).map(id=>[id,read(id+'.stand')]));
const s=new Motion(data,grids),r=installRide120(s),t=s.travel;
const near=(a,b,eps=1e-6)=>assert(Math.abs(a-b)<eps,a+' != '+b);
const speed=()=>Math.hypot(t.vx,t.vz);
const go=(n,x,z,run=false,bits=0)=>{
  for(let i=0;i<n;i++){
    const event=r.step(x,z,run,i===0?bits:0);
    if(event)return event;
  }
  return '';
};
function place(x=data.spawn.east,z=-data.spawn.north,yaw=Math.PI){
  const [u,v,e,f]=data.anchor;
  s.scene='campus';s.x=u+(x-e)*k;s.y=v+(z-f)*k;
  s.facing=[Math.sin(yaw),Math.cos(yaw)];
  s.portal=false;s.lock='';s.last='';s.seatTarget=null;
  t.reset();r.sync(false);r.select('walk');
}
function mount(mode){assert.equal(r.select(mode),'');assert.equal(r.mode,mode);}
place();
go(30,0,-1);near(speed(),1.86);assert(!s.running);
go(30,0,-1,true);near(speed(),4.56);assert(s.running);
const runningY=s.y;
go(10,0,0);assert(!t.moving&&!s.running);assert((runningY-s.y)/k<.32);
place();
go(25,1,-1);near(speed(),1.86);near(t.vx,-t.vz);
r.step(0,-1,false,1);assert(t.vertical>0);assert.equal(r.select('bike'),'air');
go(45,0,0);near(t.vertical,0);
const stride=new Stride(data.cast),avatar='01-qinghe';
function tick(dz){
  return stride.tick(0,dz,1/60,!!dz,false,s,avatar,'',false);
}
stride.yaw=0;
for(let i=0;i<16;i++)tick(-.03);
assert(Math.abs(stride.yaw-Math.PI)<.04);
assert.equal(tick(0).name,'brake');
for(let i=0;i<14;i++)tick(0);
assert.equal(stride.playing,'idle');

// No change to network prediction. Only the manual solo board uses SI speeds.
for(const stroll of [true,false]){
  place();
  const reference=new Motion(data,grids);reference.stroll=s.stroll=stroll;
  for(let i=0;i<13;i++){
    const args=[0,-1,i>3,i===4?1:0,stroll,true];
    t.step(s,...args);reference.travel.step(reference,...args);
    for(const key of ['x','y'])near(s[key],reference[key]);
    for(const key of ['vx','vz','height','vertical'])near(t[key],reference.travel[key]);
  }
}
place();mount('board');go(4,0,-1);assert(speed()>0&&speed()<1);
go(45,0,-1);near(speed(),4);go(24,0,-1,true);near(speed(),6);
go(1,0,-1,true,1);assert(t.vertical>0);near(speed(),6);
go(41,0,-1,true);assert(!t.vertical);near(speed(),6);
go(7,0,-1,true,2);near(speed(),6.65);assert(t.cooldown&&t.dash);
go(8,0,-1,true);assert(!t.dash);go(60,0,0);assert(!t.moving);
r.sync(true);assert(!r.localBoard);
go(1,0,-1);near(speed(),data.motion.walk/k);go(1,0,-1,true);near(speed(),data.motion.run/k);

let crossings=0;
for(const mode of ['bike','scooter']){
  place();mount(mode);go(120,0,-1,true);
  near(speed(),mode==='bike'?8.7:7.25);
  assert(r.mounted);near(r.distance,(data.spawn.y-s.y)/k);
  const cruising=speed();go(15,0,-1,true,2);
  assert(speed()>cruising&&r.boosting&&t.cooldown>0);
  const before=r.distance;
  go(30,0,0,false,1);
  assert(!t.moving&&!t.vertical&&!r.boosting);
  assert(r.distance-before<2.7);
  const stopped=r.distance;
  go(10,0,0);near(r.distance,stopped);
  go(1,0,1);assert(Math.abs(r.yaw-Math.PI)<.3);
  go(33,0,1);near(s.facing[0],0);near(s.facing[1],1);
  assert(t.vz>0);t.stop();go(1,0,0);assert(!t.moving);
  r.sync(true);assert(!r.mounted);assert.equal(r.mode,'walk');
  assert.equal(r.select(mode),'online');r.sync(false);
  mount(mode);r.sync(false,true);assert.equal(r.mode,'walk');r.sync(false);
  place(-210,0);assert.equal(r.select(mode),'blocked');
  place(-154,100);assert.equal(r.select(mode),'blocked');
  place(-148.4,91,0);mount(mode);
  const event=go(200,0,1,true);assert(!event);
  assert(s.world(s.x,s.y)[1]>110,'IB bridge must remain passable');
  place(-148,100,-Math.PI/2);mount(mode);
  go(115,-1,0,true);
  assert(!t.moving&&s.world(s.x,s.y)[0]>-152.2&&r.mounted,'edge of IB pool');
  place(undefined,undefined,Math.PI/2);mount(mode);go(115,1,0,true);
  assert(s.x>data.spawn.x&&!t.moving&&s.clear(s.x,s.y),'spawn boundary');
  for(const d of data.doors.filter(d=>d.active&&['library','academic-building','innovation-building'].includes(d.scene))){
    const [x,z]=s.world(d.trigger.x,d.trigger.y,'campus');
    place(x+d.dx*2,z+d.dy*2,Math.atan2(-d.dx,-d.dy));mount(mode);
    assert.equal(go(140,-d.dx,-d.dy,true),d.id);
    assert.equal(s.scene,d.scene);assert(!t.moving&&!r.mounted);
    assert.equal(r.mode,'walk');assert.equal(r.select(mode),'indoor');
    assert.equal(r.select('board'),'indoor');crossings++;
  }
}

// Assemble actual local bind matrices. Verify motion, compact batches,
// corrected heading, contact errors and cleanup for the two skin variants.
function actor(file){
  const blob=read(file),g=JSON.parse(blob.toString('utf8',20,20+blob.readUInt32LE(12)));
  const bones=g.nodes.map(n=>{
    const b=new T.Bone();b.name=n.name;if(n.translation)b.position.fromArray(n.translation);
    return b;
  });
  g.nodes.forEach((n,i)=>{for(const j of n.children||[])bones[i].add(bones[j]);});
  const joints=Object.fromEntries(g.skins[0].joints.map(i=>[bones[i].name,bones[i]]));
  const pivot=new T.Group();pivot.add(joints.Root);
  const rest=Object.fromEntries(Object.entries(joints).map(([key,b])=>[key,b.position.clone()]));
  return {joints,pivot,rest,enhanced:file==='student.bin',spot:new T.Group(),speed:4};
}
const material=new T.MeshLambertMaterial({vertexColors:true}),views=rideVisuals120(T,material,()=>0);
let poses=0,triangles=0,maxWristError=0;
for(const file of ['student.bin','atelier29.bin']){
  const actor3D=actor(file),{pivot,joints}=actor3D;
  const world=(bone,offset)=>pivot.worldToLocal(bone.localToWorld(new T.Vector3(...offset)));
  for(const mode of ['bike','scooter']){
    place();mount(mode);
    for(let i=0;i<24;i++){
      r.yaw=i*Math.PI/12;r.steer=Math.cos(r.yaw)*.24;
      r.distance=r.pedals=i*2*Math.PI*.73/24;
      const model=views.update(actor3D,r);
      const {spec,back,wheel,crank,fork}=model;
      near(pivot.rotation.y,r.yaw);near(fork.rotation.y,r.steer);
      near(back.rotation.x,r.distance/spec.radius);near(back.rotation.x,wheel.rotation.x);
      near(back.position.y,spec.radius);assert(back.position.z<fork.position.z);
      pivot.updateMatrixWorld(true);
      for(const side of ['L','R']){
        const sign=side==='L'?1:-1;
        const wrist=world(joints['Hand'+side],[0,0,0]);
        const grip=world(fork,[sign*.217,spec.grip+.035,spec.bars-spec.front]);
        grip.z-=.044;
        maxWristError=Math.max(maxWristError,wrist.distanceTo(grip));
        const foot=world(joints['Ankle'+side],[0,-.082,.06]);
        if(mode==='bike'){
          const pedal=world(crank,[sign*.091,sign*.156,0]);
          near(foot.x,pedal.x);near(foot.y,pedal.y+.016);near(foot.z,pedal.z);
        }else{
          near(foot.y,.125);near(foot.z,sign*.155);
        }
      }
      let calls=0,count=0;
      model.root.traverse(obj=>{
        if(!obj.isMesh)return;
        assert(obj.layers.isEnabled(1));calls++;count+=obj.geometry.index.count/3;
      });
      assert(calls<=5);triangles=Math.max(triangles,count);poses++;
    }
    views.update(actor3D,null);
    assert.equal(pivot.children.length,1);
  }
}
assert(maxWristError<.025,'wrist error '+maxWristError);
views.dispose();material.dispose();
console.log(JSON.stringify({crossings,poses,triangles,maxWristError}));

const scenes=['academic-building','library','conference-center','community-center-w','community-center-e','innovation-building'];
for(const mode of ['walk','board','bike','scooter']){
 let count=0,miss=0;
 for(const d of data.doors.filter(d=>d.active&&scenes.includes(d.scene))){
  const [x,z]=s.world(d.trigger.x,d.trigger.y,'campus');
  place(x+d.dx*2,z+d.dy*2,Math.atan2(-d.dx,-d.dy));
  assert(s.clear(s.x,s.y),d.id);mount(mode);
  const result=go(150,-d.dx,-d.dy,true);
  if(result!==d.id){console.log('miss',mode,d.id,result,s.scene);miss++;continue}
  assert.equal(r.mode,'walk');assert.equal(s.scene,d.scene);count++;
 }
 assert.equal(miss,0);assert.equal(count,13);console.log(mode,{count,miss});
}

for(const mode of ['bike','scooter']){
 place();mount(mode);go(120,0,-1,true);
 const cruise=speed(),start=r.distance;
 for(let i=0;i<120;i++)r.step(0,-1,true,i===0?1:i===80?2:0,true);
 console.log(mode,{cruise,brakingDistance:r.distance-start,heldSpeed:speed()});
 assert.equal(speed(),0);assert(r.braking&&!r.boosting);
 assert(r.distance-start<2);
 r.step(0,-1,true,0,false);assert(speed()>0);
 go(90,0,-1,true,1);assert(speed()>0,'tap brake should release');
}
console.log('PASS 52 approaches, sustained and tap braking, release');
const door=data.doors.find(d=>d.id==='door:community-center-e-south-2mh8w3');
const [x,z]=s.world(door.trigger.x,door.trigger.y,'campus');
const pick=(x,z)=>address(data,{x,y:2,z},{x:0,y:-1,z:0});
for(let row=-7;row<=-3;row++){
 assert.equal(pick(155,row).water,true);
 assert.equal(pick(185,row).water,true);
 for(const dry of [164,x,171])assert.equal(pick(dry,row).kind,'LANDMARK');
}
for(const mode of ['bike','scooter']){
 for(const wet of [155,185]){
  place(wet,1.8,Math.PI);mount(mode);
  assert(!go(160,0,-1,true)&&r.mounted&&!t.moving&&s.clear(s.x,s.y));
  assert(s.world(s.x,s.y)[1]>-2.79,'CCTE basin must stop both wheels');
 }
 place(x,8,Math.PI);mount(mode);
 assert.equal(go(220,0,-1,true),door.id);
 assert.equal(r.mode,'walk');assert.equal(s.scene,door.scene);
}
