// Node 24. Compare authoritative trajectories of two .11 packages. Sample
// between completed steps, never predict a new collision or write to Travel.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [a,b]=process.argv.slice(2);
const at=(site,path)=>pathToFileURL(resolve(site,'native',path));
const read=name=>readFileSync(at(b,'pack/'+name));
const data=JSON.parse(read('campus.json'));
const grids=Object.fromEntries(Object.keys(data.scenes).map(id=>[id,read(id+'.stand')]));
async function api(site){
  const {Motion}=await import(at(site,'motion.mjs'));
  const {installRide120}=await import(at(site,'ride120.mjs'));
  return {Motion,installRide120};
}
const left=await api(a),right=await api(b);
const {LocalPose}=await import(at(b,'orbit.mjs'));
function rider({Motion,installRide120},mode,pos){
  const s=new Motion(data,grids),r=installRide120(s);
  const [u,v,e,z]=data.anchor,k=data.meterScale;
  const [x,y,yaw]=pos;
  s.scene='campus';s.x=u+(x-e)*k;s.y=v+(y-z)*k;s.facing=[Math.sin(yaw),Math.cos(yaw)];
  s.portal=false;s.lock='';s.last='';s.seatTarget=null;
  s.travel.reset();r.sync(false);r.select('walk');assert.equal(r.select(mode),'');
  return s;
}
function state(s){
  const t=s.travel,r=s.ride120;
  return [s.scene,s.x,s.y,...s.facing,s.stroll,s.running,t.vx,t.vz,t.floor,t.height,t.vertical,
    t.cooldown,r.mode,r.yaw,r.steer,r.distance,r.pedals,r.braking,r.boosting];
}
let frames=0,pairs=0,wheelFrames=0,cruise=0;
const rows=[];
const sites=[[166.111,192,Math.PI],[-148.4,91,0],[-148,100,-Math.PI/2]];
for(const type of ['bike','scooter'])for(const [index,pos] of sites.entries()){
  let fixed;
  for(const rate of [30,50,60,72,90,120,144,165,240]){
    const original=rider(left,type,pos),s=rider(right,type,pos),v=new LocalPose(),r=s.ride120;
    let ticks=0,elapsed=0,last=null,delta=null,samples=0;
    for(let n=0;n<rate*6;n++){
      elapsed+=60;
      while(elapsed>=rate){
        const t=ticks++,steer=t>=155&&t<194;
        const x=index===2?-1:steer?1:0,z=index===2?0:!index?-1:1;
        const args=[x,z,t<195,t===140?2:t===225?1:0,t>=225&&t<274];
        v.begin(s);
        const door=r.step(...args);
        assert.equal(door,original.ride120.step(...args));
        if(door)v.reset();
        v.finish(s);
        assert.deepEqual(state(s),state(original));pairs++;
        elapsed-=rate;
      }
      const before=state(s);
      v.sample(s,elapsed/(rate*60));
      assert.deepEqual(state(s),before);frames++;
      if(v.ride){
        const a=v.ride;
        assert.equal(a.mode,type);
        assert.equal(a.braking,r.braking);
        assert(r.fits(v.x,v.y,a.yaw));
        assert(Math.abs(Math.hypot(v.x-s.x,v.y-s.y)/data.meterScale-(r.distance-a.distance))<1e-6);
        wheelFrames++;
      }
      if(!index&&n>rate*1.5&&n<rate*2.15){
        assert(v.ride);
        if(last!==null){
          const step=v.ride.distance-last;
          assert(step>0,'stale wheel at '+rate+' Hz');
          delta??=step;
          assert(Math.abs(step-delta)<1e-6);
          cruise++;samples++;
        }
        last=v.ride.distance;
      }
    }
    assert.equal(ticks,360);
    fixed??=state(s);assert.deepEqual(state(s),fixed);
    rows.push([type,index,rate,r.distance,samples]);
    // A teleport or forced dismount must never carry a stale presentation.
    s.y+=data.meterScale*12;
    v.sample(s,.003);assert(!v.ride);assert.equal(s.y,v.y);
    r.sync(true);v.sample(s,.003);assert(!v.ride);
  }
}
assert(cruise>500&&wheelFrames>frames*.9);
console.log('PASS ride control, wheel clearance, braking, frame spacing and dismount',
  JSON.stringify({pairs,frames,wheelFrames,cruise,paths:rows.filter(row=>row[2]===60)}));
