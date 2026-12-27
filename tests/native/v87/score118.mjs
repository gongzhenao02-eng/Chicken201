// Deterministic browser-policy / media timing checks. No device output.
import assert from 'node:assert/strict';
import {recordings,programs,cueFor,score118} from '../../../dku-online/src/native87/score118.mjs';
const tick=()=>new Promise(setImmediate);
const approx=(v,w)=>assert(Math.abs(v-w)<1e-7,`${v} != ${w}`);
const signal=()=>({
 events:{},addEventListener(type,fn){(this.events[type]??=[]).push(fn);},
 emit(type,obj){for(const fn of this.events[type]||[])fn(obj);}
});
const auto=[
 ['campus','gold',false,'day'],['campus','night',false,'lake'],['library','night',false,'pages'],
 ['sports-complex','noon',false,'laps'],['gallery-15f','neutral',false,'stars'],['campus','gold',true,'stars']
];
for(const [scene,mode,stars,expected] of auto){
 assert.equal(cueFor(scene,mode,stars,'auto'),expected);
 assert.equal(cueFor(scene,mode,stars,'classic'),scene==='campus'?'carefree':'dream');
 for(const track of Object.keys(recordings))assert.equal(cueFor(scene,mode,stars,track),track);
}
assert.equal(new Set(programs).size,10);
const doc={...signal(),hidden:false},audio=[],jobs=new Map(),delayed=[];
let id=0,now=100,error=null,later=false,requests=0;
const env={
 ...signal(),document:doc,performance:{now:()=>now},
 requestAnimationFrame(cb){jobs.set(++id,cb);return id;},cancelAnimationFrame(i){jobs.delete(i);},
 Audio:class{
  constructor(){
   this.currentTime=0;this.duration=92;this.paused=true;
   Object.assign(this,signal());audio.push(this);
  }
  play(){
   requests++;
   if(error){this.paused=true;return Promise.reject(error);}
   this.paused=false;
   if(later)return new Promise((ok,bad)=>delayed.push({ok,bad}));
   return Promise.resolve();
  }
  pause(){this.paused=true;}
 }
};
function time(ms){
 now+=ms;assert(jobs.size<=1);
 for(const [id,cb] of [...jobs]){jobs.delete(id);cb(now);}
}
const s={scene:'campus',prefs:{track:'auto'},data:{audio:['old-a','old-b']}};
const j={music:true},engine=score118(s,j,()=>s.mode||'neutral',env);
const refresh=(v=.7,m=false)=>engine.update(v,m);
const silence=()=>{assert(audio.every(a=>a.paused&&a.volume===0));assert.equal(jobs.size,0);};
const active=()=>audio.filter(a=>!a.paused);
refresh();doc.emit('click',{isTrusted:false});engine.sync();
assert.equal(audio.length,0);
doc.emit('keydown',{isTrusted:true});await tick();
assert.equal(audio.length,1);time(450);
assert.equal(audio[0].src,'score118/day.mp3');assert(audio[0].loop);approx(audio[0].volume,.7);
s.scene='library';refresh();await tick();time(1175);
assert.equal(audio.length,2);assert.equal(active().length,2);
for(const a of audio)approx(a.volume,Math.SQRT1_2*.7);
refresh(.26);for(const a of audio)approx(a.volume,.26*Math.SQRT1_2);
s.scene='campus';refresh();time(1175);approx(Math.hypot(...audio.map(a=>a.volume)),.7);
time(1175);assert.equal(active()[0],audio[0]);assert(audio[1].paused);
for(let i=0;i<180;i++)refresh();
assert.equal(requests,2);
engine.seek(120);assert.equal(audio[0].currentTime,92);engine.seek(-2);assert.equal(audio[0].currentTime,0);
engine.seek(28);engine.seek(NaN);assert.equal(audio[0].currentTime,28);
refresh(0);silence();refresh();await tick();time(460);assert.equal(engine.state().seconds,28);
refresh(.4,true);silence();refresh();await tick();time(460);
doc.hidden=true;doc.emit('visibilitychange');silence();
doc.hidden=false;doc.emit('visibilitychange');await tick();time(460);
assert.equal(active().length,1);
env.emit('pagehide');silence();env.emit('pageshow');await tick();time(460);
assert.equal(active().length,1);
// Quick change of mind during decode. A stale rejection cannot shut down
// the replacement or force repeated network requests.
later=true;s.mode='night';refresh();assert(engine.state().pending);
s.scene='sports-complex';refresh();assert.equal(delayed.length,2);
delayed.shift().bad(new Error('superseded'));
delayed.shift().ok();await tick();time(2500);
assert.equal(active()[0].src,'score118/laps.mp3');assert.equal(active().length,1);
assert(!engine.state().error);
s.scene='gallery-15f';refresh();j.music=false;engine.sync();
delayed.shift().ok();await tick();silence();
j.music=true;later=false;
error={name:'NotAllowedError'};engine.sync();await tick();
assert(engine.state().blocked);silence();
const before=requests;for(let i=0;i<150;i++)refresh();assert.equal(before,requests);
error=null;doc.emit('pointerdown',{isTrusted:true});await tick();time(460);
assert.equal(active()[0].src,'score118/stars.mp3');
s.prefs.track='classic';error={name:'NotSupportedError'};engine.sync(true);await tick();
assert(engine.state().error);silence();assert.equal(s.prefs.track,'classic');
error=null;engine.sync(true);await tick();time(460);
assert.equal(active()[0].src,'pack/old-b');
for(const key of programs){
 s.prefs.track=key;engine.sync(true);await tick();time(910);assert.equal(active().length,1);
}
s.prefs.track='album';engine.sync(true);await tick();time(950);
for(const key of ['pages','lake','laps','stars','day']){
 const last=active()[0];assert.equal(last.loop,false);
 last.currentTime=last.duration-2.2;last.emit('timeupdate');
 await tick();time(1130);assert.equal(active().length,2);
 last.ended=true;last.emit('ended');await tick();time(1510);
 assert.equal(active().length,1);assert.equal(engine.state().key,key);
 last.ended=false;
}
engine.skip(-1);await tick();time(1100);assert.equal(engine.state().key,'stars');
engine.skip(1);await tick();time(1100);assert.equal(engine.state().key,'day');
s.prefs.track='day';engine.sync(true);assert.equal(active()[0].loop,true);
assert.equal(audio.length,2);j.music=false;refresh();silence();

// Switching immediately after play() resolves must not leave an inaudible
// decoder running. Exercise both initial fade-in and reversing a crossfade.
j.music=true;engine.sync(true);await tick();
assert.equal(active().length,1);assert.equal(active()[0].volume,0);
s.prefs.track='pages';engine.sync(true);await tick();time(1000);
assert.equal(active().length,1);assert.equal(active()[0].src,'score118/pages.mp3');
s.prefs.track='day';engine.sync(true);await tick();assert.equal(active().length,2);
s.prefs.track='pages';engine.sync(true);await tick();time(1000);
assert.equal(active().length,1);assert.equal(active()[0].src,'score118/pages.mp3');

// Do not let document capture retry first, then have the same gesture
// interpreted as "pause" by the button or keyboard shortcut.
for(const input of ['pointerdown','keydown','KeyB']){
 engine.toggle();silence();assert.equal(j.music,false);
 error={name:'NotAllowedError'};engine.toggle();await tick();
 assert(engine.state().blocked);assert(j.music);silence();
 const before=requests;error=null;
 const tap={isTrusted:true,composedPath:()=>[{}, {hasAttribute:k=>k==='data-play118'},doc]};
 if(input==='KeyB')doc.emit('keydown',{isTrusted:true,code:input});
 else{
   doc.emit(input,tap);await tick();
   doc.emit('click',tap);
 }
 assert.equal(requests,before);assert(engine.state().blocked);
 engine.toggle();await tick();time(500);
 assert.equal(requests,before+1);assert(engine.state().playing);assert(j.music);
}

// Dragging the old song's timeline across an automatic album transition
// must not apply the stale target to the new song.
s.prefs.track='album';engine.sync(true);await tick();time(1000);
const dragKey=engine.state().key,playing=active()[0];
playing.currentTime=playing.duration-2;playing.emit('timeupdate');await tick();
assert.notEqual(engine.state().key,dragKey);
engine.seek(72,dragKey);assert.equal(engine.state().seconds,0);
engine.seek(18,engine.state().key);assert.equal(engine.state().seconds,18);
engine.toggle();silence();
console.log('PASS 10 programs, two decks, fade reversal before/after first frame, volume, album seek, visibility, deferred handoff and gesture retry.');

// Cluster events before the next frame and before play() promises settle.
// Sample after a long frame, when both decoders must have settled.
let seed=1293;
const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
const scenes=['gallery-15f','innovation-building','sports-complex','water-pavilion','campus','library'];
const choose=list=>list[Math.floor(random()*list.length)];
for(let n=1;n<=8000;n++){
 const action=Math.floor(random()*13);
 if(action<=3){s.scene=choose(scenes);refresh();}
 else if(action===4)engine.toggle();
 else if(action===5){s.prefs.track=choose(programs);engine.sync(true);}
 else if(action===6)refresh(random(),random()<.23);
 else if(action===7){doc.hidden=!doc.hidden;doc.emit('visibilitychange');}
 else if(action===8)engine.skip(random()>.5?1:-1);
 else if(action===9){for(const a of active()){a.currentTime=90;a.emit('timeupdate');}}
 else time(action===10?3000:20);
 if(n%5===0)await tick();
 if(n%19===0){
   await tick();time(4000);await tick();
   const state=engine.state(),on=state.requested&&!state.muted&&!doc.hidden;
   assert.equal(active().length,Number(on),'active decoders after event '+n);
   assert.equal(state.playing,on);assert.equal(audio.length,2);assert.equal(jobs.size,0);
 }
}
console.log('PASS 8000 playback events in bursts, 421 checks after settling.');
