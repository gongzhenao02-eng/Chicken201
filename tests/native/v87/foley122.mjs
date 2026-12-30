// Real packed wave forms and material map, deterministic WebAudio clock.
// The browser recordings additionally exercise decoding, mixing and the SW.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bag122,foley122,loadFooting122} from '../../../dku-online/native/foley122.mjs';
import {cues122} from '../../../dku-online/native/foley-data122.mjs';

const pack=new URL('../../../dku-online/native/pack/',import.meta.url);
const read=name=>readFileSync(new URL(name,pack));
const bytes=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const ground=loadFooting122(bytes(read('footing122.bin')));
for(const [x,z,code] of [[-13.8,7.1,'turf'],[-327.46,98.33,'wood'],[-164,-81.3,'wood'],
   [-250,-82.5,'wood'],[390,-25,'stone'],[167.2,-6.7,'stone']])assert.equal(ground(x,z),code);
let takes=0;
const loop=/^(roll-|glide-|tyre-|chain-|coast-)/;
for(const [action,[group,...ranges]] of Object.entries(cues122)){
 const data=read('pond-'+group+'.wav');
 assert.equal(data.toString('ascii',0,4),'RIFF');
 assert.equal(data.readUInt16LE(22),1);assert.equal(data.readUInt16LE(34),16);
 const hz=data.readUInt32LE(24);
 assert.equal(hz,24000);
 const ids=new Set();
 for(const [start,duration] of ranges){
  const pos=44+Math.round(start*hz)*2,n=Math.round(duration*hz);
  assert(n>3800&&pos+n*2<=data.length);
  const span=data.subarray(pos,pos+n*2);
  const samples=new Int16Array(bytes(span));
  let peak=0,rms=0;
  for(const value of samples){peak=Math.max(peak,Math.abs(value));rms+=value**2;}
  assert(peak<28600&&Math.sqrt(rms/n)>560,action+' excessive or silent');
  if(loop.test(action)){
   assert(duration>3);
   const joins=Math.abs(samples[0]-samples.at(-1));
   assert(joins<peak*.34,action+' seam');
  }else{
   assert.equal(samples[0],0);assert.equal(samples.at(-1),0);
  }
  ids.add(span.toString('base64'));takes++;
 }
 assert.equal(ids.size,ranges.length,action+' repeated take');
}
assert.equal(takes,45);
const draw=bag122();
for(const k of ['stone','turf','wood','hall']){
 let prior=-1;
 for(let i=0;i<50;i++){
  const deck=new Set();
  for(let j=0;j<6;j++){
   const step=draw(k);assert.notEqual(step,prior);prior=step;deck.add(step);
  }
  assert.equal(deck.size,6);
 }
}

const param=()=>({value:1,cancelScheduledValues(){},setValueAtTime(){},setTargetAtTime(){},linearRampToValueAtTime(){}});
const events=()=>({
 listeners:new Map(),
 addEventListener(k,f){this.listeners.set(k,f);},
 removeEventListener(k){this.listeners.delete(k);},
 send(k){this.listeners.get(k)({isTrusted:true,detail:'L'});}
});
let t=0,requests=0;
const active=new Set(),env=Object.assign(events(),{document:events(),AudioContext:class{
 get currentTime(){return t;}
 state='running';
 createGain(){return {gain:param(),connect(){},disconnect(){}};}
 createBufferSource(){
  return {playbackRate:param(),connect(){},disconnect(){},
   start(){active.add(this);},stop(){active.delete(this);this.onended();}};
 }
 async decodeAudioData(buf){return {duration:(buf.byteLength-44)/48000};}
 async close(){this.state='closed';}
}});
const travel={height:0,floor:0,vertical:0,dash:0,moving:true};
const s={travel,scene:'campus',x:390,y:-25,world:(x,z)=>[x,z],data:{meterScale:1},stroll:true,
 ride120:{mode:'walk',braking:false,pedals:0}};
const p={steps:.26,mute:false};
const api=foley122(s,p,async path=>{requests++;return {arrayBuffer:async()=>bytes(read(path))};},env);
const info=api.stats,press=k=>env.send(k);
function move(v,n=1,push=true){
 for(let i=0;i<n;i++){
  const distance=v/60;
  s.y-=distance;t+=1/60;
  travel.moving=!!v;
  if(push)s.ride120.pedals+=distance;
  api.motion(1/60,true);
 }
}
move(0);assert.equal(requests,0);
press('keydown');await new Promise(r=>setImmediate(r));
assert.equal(info().ready,7);assert(info().mask);assert.equal(requests,8);
move(0);press('campus-footstep');assert.equal(active.size,0);
move(1.86,12);press('campus-footstep');assert.equal(info().counts.stone,1);
move(0,5);assert.equal(active.size,0);
for(const mode of ['bike','scooter','board']){
 s.stroll=false;s.ride120.mode=mode;
 move(4,14);assert(Math.abs(info().speed-4)<1.e-6);assert(active.size);
 press('campus-footstep');assert.equal(info().counts.stone,1,'no walking on wheels');
 move(3,7,false);
 if(mode==='bike')assert(info().loops.includes('coast-bike')&&!info().loops.includes('chain-bike'));
 if(mode==='board'){
  travel.vertical=1;move(4,8);assert.equal(active.size,0);assert(!info().moving);
  travel.vertical=0;move(4,5);assert.equal(info().counts['land-board'],1);
 }else{
  s.ride120.braking=true;move(2,7,false);assert.equal(info().counts['brake-'+mode],1);
  s.ride120.braking=false;
 }
 move(0,6);assert.equal(active.size,0);
 move(3,7);assert(active.size>0);
 p.mute=true;api.apply();assert.equal(active.size,0);assert.equal(info().master,0);
 p.mute=false;api.apply();move(3,9);assert(active.size>0);
 env.document.hidden=true;env.document.send('visibilitychange');assert.equal(active.size,0);
 env.document.hidden=false;env.document.send('visibilitychange');move(3,10);assert(active.size>0);
 s.scene='library';s.stroll=true;s.ride120.mode='walk';move(0,4);assert.equal(active.size,0);
 move(1.86,9);press('campus-footstep');assert.equal(info().contact.action,'hall');
 s.scene='campus';move(0,3);assert.equal(active.size,0);
}
p.steps=0;api.apply();move(1.86,11);press('campus-footstep');assert.equal(active.size,0);
api.dispose();assert.equal(env.listeners.size+env.document.listeners.size,0);
console.log('Foley',takes,'takes, seven banks, 1200 draws, ground, air, stops, indoor, mute and visibility');
