import {Motion} from '../../../dku-online/native/motion.mjs';
import {Passage} from '../../../dku-online/native/passage.mjs';
import {circuit,approach} from '../../../dku-online/native/circuit83.mjs';
import {router} from '../../../dku-online/native/route.mjs';
import {terrain} from '../../../dku-online/native/site.mjs';
import fs from 'node:fs';
import {performance} from 'node:perf_hooks';
const base='dku-online/native/pack/';
const data=JSON.parse(fs.readFileSync(base+'campus.json'));
const s=new Motion(data,Object.fromEntries(Object.keys(data.scenes).map(id=>[id,new Uint8Array(fs.readFileSync(base+id+'.stand'))])));
const {gunzipSync}=await import('node:zlib');
const raw=gunzipSync(fs.readFileSync(base+'landmarks.bin'));
const info=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12))).scenes[0].extras;
const site=terrain(s,info);
s.terrain=site;s.grids.campus=site.bits;
const route=router(data,site.graph),result=[];
const pilot=new Passage(s),loop=data.loop83;
const inactive=[],doorFailure=[];
for(const door of data.doors){
 const {x,y}=door.outside;
 if(!data.scenes.campus.doors.includes(door.id))inactive.push(door.id);
 if(!s.clear(x,y)||!s.clear(door.inside.x,door.inside.y,door.scene))doorFailure.push(door.id);
}
console.log('DOORS',data.doors.length-inactive.length,'inside/outside failure',doorFailure);
function start(p=null){s.x=p?.x??data.spawn.x;s.y=p?.y??data.spawn.y;s.scene='campus';s.last='';s.lock='';s.travel.reset();}
function trial(key,plan){
 const begun=performance.now();let code='',ticks=0,meters=0,finalError=999,drift=0;
 const pts=plan?.points;
 if(pts?.length&&pilot.start(plan)){
  let prior=0,stuck=0;
  while(ticks++<90000&&!code){
   const ax=s.x,ay=s.y;code=pilot.tick();
   if(code==='blocked')console.log('HIT',key,s.x,s.y,pts.slice(Math.max(0,pilot.cursor-2),pilot.cursor+2));
   const moved=Math.hypot(s.x-ax,s.y-ay);
   if(moved<.0001&&pilot.cursor===prior)stuck++;else stuck=0;
   prior=pilot.cursor;
   if(stuck>100)break;
   meters+=moved/data.meterScale;
  }
  const last=pts.at(-1);finalError=Math.hypot(s.x-last[0],s.y-last[1])/data.meterScale;
 }
 const r={key,code,ticks,meters:+meters.toFixed(3),errorMeters:+finalError.toFixed(4),ms:Math.round(performance.now()-begun)};
 result.push(r);if(code!=='arrived'||finalError>.03||key.startsWith('ring'))console.log(r,...s.world(s.x,s.y));
 pilot.cancel();
}
for(const reverse of [false,true]){
 start();trial(reverse?'ring reverse':'ring forward',circuit(s,reverse));
}
for(const [key,line]of [['ring road',loop.carriageway],['ring walk',loop.path],['ring reverse walk',loop.path.slice().reverse()]]){
 start({x:line[0][0],y:line[0][1]});trial(key,{points:[...line,line[0]]});
}
for(const st of loop.sites){
 start();const points=approach(s,st.x,st.y);trial('access '+st.id,{points});
 start(st);trial('join '+st.id,{points:approach(s,...loop.path[Math.round(st.t/loop.meters*loop.path.length)%loop.path.length])});
 start();trial('search '+st.id,route.plan(s,'place:'+st.id));
}
for(const door of data.doors){
 if(inactive.includes(door.id))continue;
 start();trial('outside '+door.id,{points:approach(s,door.outside.x,door.outside.y)});
}
// The directory uses the tiled graph. A direct grid search can succeed even
// when the graph still runs through a newly planted tree or a curb.
const targets=new Set([...data.scenes.campus.doors,...data.lookouts.map(p=>p.to),
  ...data.footways.map(p=>p[0]),...Object.values(data.targets)
    .filter(t=>t.kind==='PLACE'&&t.doors?.length).map(t=>t.id)]);
for(const id of targets){
  start();trial('directory '+id,route.plan(s,id));
}
for(const door of data.doors){
  const live=door.active?door:s.doors[door.replacement];
  start();
  const plan=route.plan(s,door.id);
  if(plan?.goal!==live.id)throw Error('Wrong door for '+door.id);
  if(!door.active)trial('alias '+door.id,plan);
  start(live.outside);trial('return '+door.id,route.plan(s,'place:south-gate'));
}
const entries=[];
for(const d of data.doors){
 if(inactive.includes(d.id))continue;
 start(d.outside);
 let success='',event='';
 for(let j=0;j<16&&!event;j++)event=s.step(-d.dx,-d.dy,false);
 const into=event===d.id&&s.scene===d.scene;
 if(into){
   for(let j=0;j<8&&s.lock;j++)s.step(-d.dx,-d.dy,false);
   for(let j=0;j<16&&!success;j++)success=s.step(d.dx,d.dy,false);
 }
 entries.push({id:d.id,into,out:success===d.id&&s.scene==='campus'});
}
console.log('ports in',entries.filter(d=>d.into).length,'out',entries.filter(d=>d.out).length);
for(const st of loop.sites){
 for(const rev of [false,true]){
   start(st);trial('circuit '+st.id+' '+(rev?'ccw':'cw'),circuit(s,rev));
 }
}
const failed=result.filter(q=>q.code!=='arrived'||q.errorMeters>.03);
console.log('TESTED',result.length,'FAILED',failed.length);
fs.writeFileSync('build/native/trials84.json',JSON.stringify({doorFailure,inactive,failed,entries,result},null,2));
if (failed.length || doorFailure.length || result.length < 161 ||
    entries.filter(q=>q.into).length < 66 || entries.filter(q=>q.out).length < 66) {
  throw new Error('Outdoor route regression. See build/native/trials84.json');
}
