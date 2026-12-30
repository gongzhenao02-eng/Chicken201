// Only the local avatar produces contact sounds. The walk cycle is already
// distance matched by Stride. Wheels sample actual post-collision positions.
import {cues122} from './foley-data122.mjs';

const clamp=x=>Math.min(1,Math.max(0,x));
const materials=['stone','turf','wood'];

export function loadFooting122(data){
 const offsets=new Uint32Array(data,0,1537),runs=new Uint16Array(data,1537*4);
 if(offsets[1536]!==runs.length)throw Error('Incomplete footing');
 return (x,z)=>{
  const col=Math.floor(x*2.5+1024),row=Math.floor(z*2.5+768);
  if(col<0||col>=2048||row<0||row>=1536)return 'stone';
  let lo=offsets[row],hi=offsets[row+1];
  while(hi-lo>1){
   const mid=(hi+lo)>>>1;
   if((runs[mid]>>>2)<=col)lo=mid;
   else hi=mid;
  }
  return materials[runs[lo]&3]||'stone';
 };
}

// Shuffle each group independently and avoid a repeated last/first pair
// between decks. Do not make the user's walk an alternating pitch shift.
export function bag122(random=Math.random){
 const bags=new Map();
 return action=>{
  let b=bags.get(action);
  if(!b){b={left:[],last:-1};bags.set(action,b);}
  if(!b.left.length){
   for(let n=1;n<cues122[action].length;n++)b.left.push(n);
   for(let i=b.left.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [b.left[i],b.left[j]]=[b.left[j],b.left[i]];
   }
   const i=b.left.length-1;
   if(i>0&&b.left[i]===b.last)[b.left[0],b.left[i]]=[b.left[i],b.left[0]];
  }
  return b.last=b.left.pop();
 };
}

// Avoid AudioContext, network and decoding before a trusted gesture.
export function foley122(s,p,read,env=window){
 const doc=env.document,select=bag122(),buffers=new Map(),loading=new Set();
 const loops=new Map(),ones=new Set(),counts=Object.create(null);
 let ctx,bus,footing,available=false,disposed=false,master=-1;
 let x=0,z=0,scene='',floor=null,mode='',lastPedals=0,travelled=0,kick=0,joint=0;
 let speed=0,age=0,elapsed=0,delta=0,cool=0,drive=0,landed=true,braking=false,moving=false;
 let lastStep=-1,muted=false,contact=null,background=false;
 const silent=()=>disposed||!p.steps||p.mute||doc.hidden||background;
 const now=()=>ctx.currentTime;
 function stop(v,fade=.014){
  if(!v||v.ending)return;
  v.ending=true;
  const start=now(),g=v.gain.gain;
  if(fade){
   if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(start);
   else{const level=g.value;g.cancelScheduledValues(start);g.setValueAtTime(level,start);}
   g.linearRampToValueAtTime(0,start+fade);
  }else{g.cancelScheduledValues(start);g.setValueAtTime(0,start);}
  v.src.stop(start+fade);
 }
 function quiet(fade=.012){
  for(const v of ones)stop(v,fade);
  for(const v of loops.values())stop(v,fade);
  loops.clear();ones.clear();
  scene='';mode='';moving=false;speed=0;
  kick=joint=drive=age=elapsed=delta=travelled=cool=0;
  braking=false;landed=true;lastStep=-1;
 }
 function apply(){
  const off=silent();
  if(off){quiet(0);available=false;}
  if(!ctx)return;
  const level=off?0:clamp(p.steps);
  if(master!==level){
   master=level;bus.gain.cancelScheduledValues(now());bus.gain.setValueAtTime(level,now());
  }
  muted=off;
 }
 async function load(key){
  if(loading.has(key)||buffers.has(key))return;
  loading.add(key);
  try{
   const r=await read(key==='footing'?'footing122.bin':'pond-'+key+'.wav');
   const data=await r.arrayBuffer();
   if(disposed)return;
   if(key==='footing')footing=loadFooting122(data);
   else buffers.set(key,await ctx.decodeAudioData(data));
  }catch{
   // No delayed playback on a late read. Retry on a later trusted gesture.
  }finally{loading.delete(key);}
 }
 function start(event){
  if(!event.isTrusted||disposed)return;
  background=false;
  if(silent())return;
  const Audio=env.AudioContext||env.webkitAudioContext;
  if(!Audio)return;
  if(!ctx){
   try{
    ctx=new Audio({latencyHint:'interactive'});bus=ctx.createGain();bus.connect(ctx.destination);
   }catch{return;}
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  if(!footing)load('footing');
  if(buffers.size<7)for(const key of ['stone','turf','hall','wood','board122','bike122','scooter122'])load(key);
  apply();
 }
 function cue(action,level,rate,loop=false,pan=0){
  const list=cues122[action],buffer=buffers.get(list[0]);
  if(!buffer||!available||ctx.state!=='running'||silent())return;
  const index=loop?1:select(action);
  const [offset,duration]=list[index],t=now();
  const src=ctx.createBufferSource(),gain=ctx.createGain();
  const stereo=!loop&&pan&&ctx.createStereoPanner?ctx.createStereoPanner():null;
  const v={src,gain,ending:false};
  src.buffer=buffer;src.playbackRate.value=rate;
  src.connect(gain);
  if(stereo){
   stereo.pan.value=pan;gain.connect(stereo);stereo.connect(bus);
  }else gain.connect(bus);
  src.onended=()=>{
   ones.delete(v);if(loops.get(action)===v)loops.delete(action);
   src.disconnect();gain.disconnect();stereo?.disconnect();
  };
  if(loop){
   gain.gain.value=0;gain.gain.setTargetAtTime(level,t,.017);
   src.loop=true;src.loopStart=offset;src.loopEnd=offset+duration;
   src.start(t,offset+Math.random()*.85*duration);loops.set(action,v);
  }else{
   if(ones.size>=6){const old=ones.values().next().value;stop(old,.009);ones.delete(old);}
   gain.gain.value=level;src.start(t,offset,duration);ones.add(v);
   contact={action,index,time:t,level,rate,pan};
  }
  counts[action]=(counts[action]||0)+1;
 }
 function wheel(action,level,rate){
  const v=loops.get(action);
  if(level<.003){
   if(v){stop(v,.041);loops.delete(action);}
  }else if(!v)cue(action,level,rate,true);
  else{
   const t=now();
   v.gain.gain.setTargetAtTime(level,t,.027);
   v.src.playbackRate.setTargetAtTime(rate,t,.036);
  }
 }
 const ground=()=>!s.travel.vertical&&s.travel.height<=s.travel.floor+.032;
 const surface=()=>s.scene==='campus'?footing?.(...s.world(s.x,s.y))||'stone':'hall';
 function step(e){
  if(!available||mode!=='walk'||!s.stroll||!moving||!ground()||s.travel.dash||scene!==s.scene)return;
  const t=now();
  if(t-lastStep<.098)return;
  lastStep=t;
  const run=s.running||speed>2.72;
  cue(surface(),(run?.89:.65)*(.96+.08*Math.random()),(run?1.07:.995)+.041*(Math.random()-.5),false,e.detail==='R'?.115:-.115);
 }
 function motion(dt,active){
  if(!ctx||!active||s.closeup||s.sight||silent()){
   if(scene||available)quiet(silent()?0:.012);
   available=false;return;
  }
  if(!dt)return;
  if(muted||master!==p.steps)apply();
  available=true;
  const ride=s.ride120,t=s.travel,kind=ride?.mode||(s.stroll?'walk':'board');
  const here=s.atlas119?.current||s.field111?.layout||null;
  const d=Math.hypot(s.x-x,s.y-z)/s.data.meterScale;
  const pedals=ride?.pedals||0;
  x=s.x;z=s.y;
  if(scene!==s.scene||floor!==here||mode!==kind||d>Math.max(1.6,dt*20)){
   quiet();scene=s.scene;floor=here;mode=kind;lastPedals=pedals;landed=ground();return;
  }
  const grounded=ground(),stopping=!!ride?.braking;
  const pushed=pedals>lastPedals+1.e-6;
  lastPedals=pedals;
  age+=dt;elapsed+=dt;cool=Math.max(0,cool-dt);drive=Math.max(0,drive-dt);
  if(d>.00001){
   delta+=d;age=0;
   if(pushed)drive=.057;
  }
  const touchdown=!landed&&grounded;
  landed=grounded;
  if(!grounded){
   if(moving||loops.size||ones.size){
    for(const v of loops.values())stop(v);
    for(const v of ones)stop(v);
    loops.clear();ones.clear();
   }
   moving=false;drive=kick=elapsed=delta=speed=0;return;
  }
  if(touchdown&&mode==='board'){
   cue('land-board',.96,.96+Math.random()*.07);kick=1.2;
  }
  // Movement commits at 60 Hz even on a 240 Hz display. Aggregate ticks
  // without counting four zero-delta frames as a stop or wall collision.
  if(age>.044||(!d&&!t.moving&&mode!=='walk')){
   if(moving||loops.size){
    for(const v of loops.values())stop(v,.016);
    loops.clear();
    if(!touchdown)for(const v of ones)stop(v,.022);
   }
   moving=false;speed=kick=elapsed=delta=joint=drive=travelled=0;braking=false;return;
  }
  if(d>.00001)moving=true;
  if(!moving)return;
  const sample=elapsed>=.032;
  if(sample){
   const measured=Math.min(13,delta/elapsed);
   speed+=(!speed?1:.71)*(measured-speed);
   delta=elapsed=0;
  }
  if(mode==='walk'||scene!=='campus')return;
  if(stopping&&!braking&&speed>.57&&mode!=='board'&&!cool){
   cue('brake-'+mode,Math.min(.83,.32+speed*.063),.94+.08*Math.random());
   cool=.21;
  }
  braking=stopping;
  const pedal=drive>0&&!braking;
  if(pushed&&!braking&&mode!=='bike'){
   kick-=d;
   if(kick<=0&&speed>.23){
    cue('push-'+mode,mode==='board'?.68:.61,.96+Math.random()*.078);
    kick=(mode==='board'?3.35:2.82)*(.925+Math.random()*.15);
   }
  }
  travelled+=d;
  if(mode==='board'&&travelled>joint&&speed>1.35){
   const place=surface();
   if(joint&&place!=='turf')cue('joint',.225*clamp(speed/4),.87+Math.random()*.16);
   joint=travelled+(place==='wood'?1.03:2.88)+Math.random()*1.14;
  }
  if(!sample)return;
  const v=clamp(speed/(mode==='board'?6:mode==='bike'?8.7:7.25));
  const gain=clamp(speed/.72)*(.34+.59*Math.sqrt(v))*(surface()==='turf'?.68:1);
  const rate=.72+.51*v;
  if(mode==='board'){
   wheel('roll-board',gain*(pedal?.81:.41),rate);
   wheel('glide-board',gain*(pedal?.34:.87),.77+.38*v);
  }else if(mode==='scooter'){
   wheel('roll-scooter',gain*(pedal?.94:.77),.8+.45*v);
  }else if(mode==='bike'){
   wheel('tyre-bike',gain*.96,.8+.34*v);
   wheel('chain-bike',pedal?gain*.24:0,.59+.62*v);
   wheel('coast-bike',pedal||braking?0:gain*.53,.55+.78*v);
  }
 }
 function suspend(){background=true;apply();}
 function visible(){background=doc.hidden;apply();}
 const events=[[doc,'visibilitychange',visible],[env,'pagehide',suspend],[env,'pageshow',visible],
   [env,'blur',suspend],[env,'focus',visible],[env,'campus-footstep',step],
   ...['pointerdown','pointerup','keydown','click'].map(k=>[env,k,start])];
 for(const [target,type,fn] of events)target.addEventListener(type,fn,true);
 return {apply,motion,quiet,stats:()=>({ready:buffers.size,mask:!!footing,mode,speed,moving,
  material:surface(),voices:ones.size,loops:[...loops.keys()],counts:{...counts},contact,muted:!!silent(),master}),
  dispose(){
   disposed=true;quiet(0);
   for(const [target,type,fn] of events)target.removeEventListener(type,fn,true);
   buffers.clear();bus?.disconnect();ctx?.close().catch(()=>{});
  }};
}
