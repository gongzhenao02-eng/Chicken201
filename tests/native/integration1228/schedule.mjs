// Fixed-timestep NPC/pathfinding replay on the released navigation graph.
// Timing is for Node diagnosis, never substituted for a browser frame sample.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [site='dku-online',dest]=process.argv.slice(2);
const web=pathToFileURL(resolve(site,'native')+'/');
const read=file=>readFileSync(new URL(file,web));
const use=id=>import(new URL(id+'.mjs',web));
const {Motion}=await use('motion');
const {installGallery}=await use('gallery94');
const {installResidences}=await use('residences101');
const {router,guideDestination}=await use('route');
const {terrain}=await use('site');
const {createWorldDirector}=await use('npc-director/world-runtime');
const data=JSON.parse(read('pack/campus.json'));
const motion=new Motion(data,Object.fromEntries(Object.keys(data.scenes).map(k=>[k,new Uint8Array(read('pack/'+k+'.stand'))])));
const cast=JSON.parse(read('npc-director/assets/cast.json')),defaults=JSON.parse(read('pack/npc-defaults.json')).npcs;
const raw=gunzipSync(read('pack/landmarks.bin'));
motion.terrain=terrain(motion,JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12))).scenes[0].extras);
motion.grids.campus=motion.terrain.bits;
globalThis.matchMedia=()=>({matches:false});
const gallery=installGallery(motion),dorm=installResidences(motion);
const exclusive=id=>id===gallery.door||!!dorm.gate(id);
const nav=router(data,motion.terrain.graph,exclusive);
const id='guide-south-gate',dt=1/60,records=[];
const digest=createHash('sha256');
function stats(list){
  const x=[...list].sort((a,b)=>a-b),at=p=>x[Math.ceil(p*x.length)-1];
  return {n:x.length,mean:x.reduce((a,b)=>a+b,0)/x.length,p95:at(.95),p99:at(.99),max:at(1)};
}
function setup(mode){
  const director=createWorldDirector({motion,defaults,cast});
  const roster=director.all(),row=director.get(id);
  assert.equal(roster.length,26);
  const last=roster.map(r=>r.scene),calls=[],samples=[],deltas=[],changes=[],probes=[],attempts=[];
  let tick=0,maximum=0,blocked=0,totalChecks=0,transfers=0,time='',maxMoving=0;
  const moved=new Set(),entered=new Set(),exited=new Set(),gates=new Set();
  director.setPlanner({plan(actor,goal){
    const t=performance.now();
    const path=nav.guides.plan(actor,goal);
    calls.push({tick,ms:performance.now()-t,scene:actor.scene,to:goal.scene,n:path?.points.length,doors:path?.transfers});
    for(const door of path?.transfers??[]){
      assert(!exclusive(door));gates.add(door);
    }
    return path;
  }});
  function stage(at,seconds){
    if(at){director.advanceTo(at);time=at;}
    const start=tick;
    for(let i=0;i<Math.round(seconds/dt);i++){
      ++tick;
      const old=calls.length,t0=performance.now();
      director.tick(dt);
      const duration=performance.now()-t0;
      samples.push(duration);
      const n=calls.length-old;
      if(n||duration>1)deltas.push({tick,ms:duration,calls:n});
      maximum=Math.max(maximum,n);
      assert(n<=2,'exceeded route planner budget at '+tick);
      let moving=0;
      for(let j=0;j<roster.length;j++){
        const r=roster[j];
        if(r.frame.moving){moving++;moved.add(r.n.id)}
        if(last[j]!==r.scene){
          if(r.scene==='campus')exited.add(r.n.id);else entered.add(r.n.id);
          changes.push([tick,r.n.id,last[j],r.scene]);
          transfers++;last[j]=r.scene;
        }
        if(r.retry)blocked++;
        if(tick%12===0){
          const [x,y]=director.coordinate(r.frame.position,r.scene);
          assert(motion.clear(x,y,r.scene),r.n.id+' on blocked cell at '+tick);
          totalChecks++;
        }
        if(tick%60===0)digest.update(JSON.stringify([r.n.id,r.scene,r.frame.position,r.frame.moving,r.frame.heading]));
      }
      maxMoving=Math.max(maxMoving,moving);
    }
    probes.push({at:time,start,tick,clock:director.clock(),scene:row.scene,
      pos:row.frame.position.slice(),stop:row.stop?.at,moving:row.frame.moving,pending:row.retry||0});
  }
  function seek(){
    const dest=guideDestination(motion,director,row,nav),pos=row.frame.position.slice();
    const [x,y]=director.coordinate([166.111,0,240.275],'campus');
    const from={scene:'campus',x,y,clear:(a,b)=>motion.clear(a,b,'campus'),data,grids:motion.grids,doors:motion.doors};
    const route=nav.plan(from,dest);
    const l=route?.points.reduce((s,p,i,a)=>s+(i?Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1]):0),0);
    attempts.push({time:director.clock(),scene:row.scene,pos,dest,distance:Math.hypot(pos[0]-166.111,pos[2]-240.275),
      points:route?.points.length,meters:l/data.meterScale,stop:row.stop?.at});
  }
  function finish(){
    const summary={mode,count:roster.length,ticks:tick,totalChecks,blocked,transfers,entered:entered.size,exited:exited.size,
      gates:gates.size,maxPlansPerTick:maximum,moved:moved.size,maxMoving,plans:stats(calls.map(c=>c.ms)),ticksMs:stats(samples)};
    records.push({summary,probes,attempts,changes,deltas,calls});
    console.log(JSON.stringify({summary,attempts}));
  }
  return {stage,finish,seek};
}
{
  const {stage,finish,seek}=setup('time jumps and one continuous ring');
  stage('08:05',.5);seek();
  stage('17:22',14);
  stage('08:05',32);
  stage('12:25',14);
  stage('08:05',730);
  stage(null,52);
  stage('17:22',14);
  stage('08:05',32);
  stage('08:05',.5);seek();
  stage(null,18);seek();
  stage(null,230);seek();finish();
}
{
  const {stage,finish}=setup('26 simultaneous departures');
  stage('08:00',1);
  for(let i=0;i<12;i++)for(const t of ['10:01','12:02','15:20','18:20'])stage(t,3);
  stage('10:01',324);stage('12:02',324);
  finish();
}
const hash=digest.digest('hex');
console.log('positions sha256',hash);
if(dest)writeFileSync(dest,JSON.stringify({site,dt,hash,records}));
assert(records.every(r=>!r.summary.blocked));
assert(records[1].summary.entered&&records[1].summary.exited);
