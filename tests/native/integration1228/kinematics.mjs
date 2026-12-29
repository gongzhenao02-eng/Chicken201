// Deterministic local physics vs presentation. Run against the official build.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

const web=pathToFileURL(resolve(process.argv[2]||'dku-online','native')+'/');
const {Motion}=await import(new URL('motion.mjs',web));
const {Orbit,LocalPose}=await import(new URL('orbit.mjs',web));
const {JUMP}=await import(new URL('travel.mjs',web));
const data=JSON.parse(readFileSync(new URL('pack/campus.json',web)));
const grids={campus:readFileSync(new URL('pack/campus.stand',web))};
const hz=data.motion.hz;
assert.equal(hz,60);
const trial=(mode,rate)=>{
  const s=new Motion(data,grids),view=new LocalPose();
  const board=mode==='board'||mode==='fast-board',jump=mode==='jump';
  const run=mode==='run'||mode==='fast-board',steps=mode==='idle'?0:jump?0:-1;
  s.stroll=!board;
  const t=s.travel;
  let prior,distinct=0,peak=0,maxJump=0,ticks=0,rest=0,invalid=0;
  for(let i=0;i<rate;i++){
    rest+=hz;
    while(rest>=rate){
      rest-=rate;view.begin(s);
      const event=t.step(s,0,steps,run,jump&&!ticks?JUMP:0,s.stroll);
      assert.equal(event,'');view.finish(s);ticks++;
    }
    const state=[s.x,s.y,t.height,t.vertical,t.floor];
    view.sample(s,rest/rate/hz);
    assert.deepEqual(state,[s.x,s.y,t.height,t.vertical,t.floor],'presentation changed simulation');
    if(jump){
      const elapsed=Math.max(0,(ticks-1+rest/rate)/hz);
      const expected=Math.max(0,(data.travel.launch-.5*data.travel.gravity*elapsed)*elapsed);
      assert(Math.abs(view.height-expected)<1e-7,'ballistic interpolation at '+rate+'Hz, '+i);
      if(expected>1e-7)assert(Math.abs(view.vertical-(data.travel.launch-data.travel.gravity*elapsed))<1e-7);
    }
    if(!s.clear(view.x,view.y))invalid++;
    if(prior){
      const d=Math.hypot(view.x-prior.x,view.y-prior.y,view.height-prior.height);
      if(d>1e-8)distinct++;
      maxJump=Math.max(maxJump,d);
    }
    peak=Math.max(peak,view.height);
    prior={x:view.x,y:view.y,height:view.height};
  }
  assert.equal(ticks,hz);
  assert.equal(invalid,0,mode+' blocked presentation');
  if(jump)assert(peak>.9&&t.height===t.floor&&t.vertical===0);
  if(rate>=90&&board)assert(distinct>=rate-5,mode+' repeated camera samples');
  if(rate>=90&&jump)assert(distinct>rate*.54,'missing in-air samples');
  return {mode,rate,state:[s.scene,s.x,s.y,t.height,t.vx,t.vz,t.floor],distinct,peak,maxJump};
};
for(const mode of ['idle','walk','run','jump','board','fast-board']){
  const baseline=trial(mode,60);
  for(const hz of [30,50,60,75,90,120,144,165,240]){
    const result=trial(mode,hz);assert.deepEqual(result.state,baseline.state,mode+' speed drift');
    if(hz===240)console.log(mode,'samples that moved',result.distinct,'peak',result.peak.toFixed(4),'max Δ',result.maxJump.toFixed(4));
  }
}
const pose=new LocalPose(),s=new Motion(data,grids),orbit=new Orbit();
s.stroll=false;pose.begin(s);s.y-=data.motion.run/hz;pose.finish(s);
pose.sample(s,.5/hz);assert(Math.abs(pose.y-s.y-data.motion.run/hz/2)<1e-6);
const next=[s.x+.1,s.y+.15];
s.x=next[0];s.y=next[1];pose.sample(s,.12/hz);
assert.deepEqual([pose.x,pose.y],next,'small correction must snap');
pose.begin(s);s.x+=1;pose.finish(s);s.loopJump=true;pose.sample(s,.6/hz);
assert.equal(pose.x,s.x);s.loopJump=false;
pose.begin(s);s.x+=1;pose.finish(s);s.scene='elsewhere';pose.sample(s,.2/hz);
assert.equal(pose.x,s.x);
s.scene='campus';pose.begin(s);s.x-=1;pose.finish(s);pose.reset();pose.sample(s,.1/hz);
assert.equal(pose.x,s.x,'pause/resume');
pose.begin(s);s.x+=1;pose.finish(s);
const clear=s.clear;s.clear=()=>false;pose.sample(s,.5/hz);
assert.equal(pose.x,s.x,'blocked chord');
s.clear=clear;
pose.begin(s);s.travel.vertical=-1;s.travel.height=.18;s.travel.floor=.18;pose.finish(s);
pose.sample(s,.5/hz);assert.equal(pose.height,.18,'floor transition');
for(const rate of [30,60,90,120,144,240]){
  orbit.yaw=0;orbit.goal=Math.PI/2;orbit.tilt=0;orbit.pitch=.4;
  for(let i=0;i<rate;i++)orbit.advance(1/rate,false);
  assert(Math.abs(orbit.yaw-Math.PI/2)<.0001&&Math.abs(orbit.tilt-.4)<.0001);
}
console.log('PASS 54 cadence replays, no authoritative state drift, blocked corner, pause, scene, jump and floor corrections.');
