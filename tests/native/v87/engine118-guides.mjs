// Node 24.2+. Compare every guide with the original V117 animation math.
// Real GLBs, no WebGL, no network. Only raster image decoding is stubbed.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {setImmediate as turn} from 'node:timers/promises';
const web=new URL('../../../dku-online/',import.meta.url),dir=new URL('src/native/npc-director/',web);
const file=name=>readFileSync(new URL('assets/'+name,dir));
const actors=new URL('actors.mjs',dir).href,motion=new URL('src/motions.mjs',dir).href;
// The public repository contains the V117 release tree, but not the local V117.6 commit.
const ref=process.env.DKU_V117_6||process.env.DKU_V117||'8e224f85a3a21c978af17ce7d6250207b08e8e93';
const hooks=registerHooks({
 resolve(id,ctx,next){
  if(id==='three')return next(new URL('vendor/three.module.js',web).href,ctx);
  if(id.includes('/vendor/'))return next(new URL('vendor/'+id.split('/vendor/').at(-1),web).href,ctx);
  return next(id,ctx);
 },
 load(url,ctx,next){
  if(url===motion+'?old')return {format:'module',shortCircuit:true,source:
    execFileSync('git',['show',ref+':dku-online/src/native/npc-director/src/motions.mjs'],{cwd:web})};
  if(url===actors)return {format:'module',shortCircuit:true,source:
    readFileSync(new URL(url),'utf8')+'\nexport {fitGuide};'};
  return next(url,ctx);
 }
});
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const T=await import('three');
const {GLTFLoader}=await import(new URL('vendor/GLTFLoader.js',web));
const old=await import(motion+'?old'),current=await import(motion),{fitGuide,npcActors}=await import(actors);
hooks.deregister();
const loader=new GLTFLoader().setMeshoptDecoder(current.MeshoptDecoder);
async function load(name){
 const b=file(name);
 return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
}
const donor=await load('campus-motion.glb'),source=current.normalizedActor(donor.scene);
const rows=JSON.parse(file('cast.json'));
const clips=donor.animations.filter(clip=>['Idle','Walk forward','Run forward'].includes(clip.name));
let tracks=0,bytes=0,poses=0,gaits=0,matches=0;
function compare(a,b){
 assert.equal(a.length,b.length);
 for(let i=0;i<a.length;i++){
  assert.equal(a[i].name,b[i].name);assert.equal(a[i].duration,b[i].duration);
  assert.equal(a[i].blendMode,b[i].blendMode);
  assert.equal(a[i].tracks.length,b[i].tracks.length);
  for(let j=0;j<a[i].tracks.length;j++){
   const ref=a[i].tracks[j],track=b[i].tracks[j];
   assert.equal(ref.name,track.name);assert.equal(ref.getInterpolation(),track.getInterpolation());
   for(const k of ['times','values']){
    const p=ref[k],q=track[k];
    assert.equal(p.constructor,q.constructor);
    assert.ok(Buffer.from(p.buffer,p.byteOffset,p.byteLength).equals(Buffer.from(q.buffer,q.byteOffset,q.byteLength)),ref.name);
    bytes+=p.byteLength;
   }
   tracks++;
  }
 }
}
const originalMs=[],slices=[],elapsed=[],peak=[],now=()=>performance.now();
async function complete(iterator,measure=false){
 const start=now();let max=0;
 for(;;){
  const t=now();let step;
  do{step=iterator.next();}while(!step.done&&now()-t<2.4);
  if(measure){
   const ms=now()-t;
   slices.push(ms);max=Math.max(ms,max);
  }
  if(step.done){
   if(measure){peak.push(max);elapsed.push(now()-start);}
   return step.value;
  }
  await turn();
 }
}
for(const row of rows){
 const {scene}=await load(row.file);
 const root=old.normalizedActor(scene,row.facing);
 // The offline baker and editor also call the synchronous API for seated
 // and idle motions. Check these before applying the in-game size and pivot.
 if(row.skinned)compare(old.makeActorClips(source,root,donor.animations,row),
                         current.makeActorClips(source,root,donor.animations,row));
 const bounds=new T.Box3().setFromObject(root,true),size=bounds.getSize(new T.Vector3()),c=bounds.getCenter(new T.Vector3());
 const {fit,actor}=await complete(fitGuide(scene,row,null));
 assert.equal(fit.scale.x,(row.skinned?1.72:.85)/size.y);
 assert.deepEqual(actor.position,new T.Vector3().sub(new T.Vector3(c.x,bounds.min.y,c.z)));
 poses++;
 if(!row.skinned)continue;
 let a;
 const reference=()=>{
  const start=now();a=old.makeActorClips(source,actor,clips,row);
  originalMs.push(now()-start);
 };
 if(matches%2)reference();
 const b=await complete(current.actorClipSteps(source,actor,clips,row),true);
 if(!(matches%2))reference();
 assert.equal(b.length,3);compare(a,b);
 for(const [i,clip] of b.entries()){
  if(!clip.name.endsWith(' forward'))continue;
  const mixer=new T.AnimationMixer(scene);
  const cancelled=current.gaitContactSteps(actor,mixer,clip);
  assert.equal(cancelled.next().done,false);cancelled.return();
  assert.equal(mixer.stats.actions.inUse,0);
  const expected=old.gaitContactProfile(actor,mixer,a[i]);
  assert.deepEqual(await complete(current.gaitContactSteps(actor,mixer,clip)),expected);
  assert.deepEqual(current.gaitContactProfile(actor,mixer,clip),expected);
  gaits++;
 }
 matches++;
}
assert.equal(matches,43);assert.equal(gaits,86);
console.log('PASS guide bounds, synchronous and staged tracks, gait contacts',{ref,poses,matches,tracks,bytes,gaits});
if(process.env.BENCHMARK)for(const [name,arr] of Object.entries({originalMs,slices,elapsed,peak})){
 const ordered=arr.slice().sort((a,b)=>a-b);
 const q=r=>+ordered[Math.floor((arr.length-1)*r)].toFixed(3);
 console.log(name,{count:arr.length,median:q(.5),p95:q(.95),max:q(1)});
}

// Drive the real stage queue one sample at a time. No wall-clock guesses:
// hidden pages hold their animation frame, ordinary messages run between
// frames and a disposed view cannot start another sample.
const row=rows.find(r=>r.skinned);
const assets=await Promise.all(Array.from({length:4},()=>load(row.file)));
const disposed=assets.map(()=>0);
for(const [i,{scene}] of assets.entries()){
 let geometry;scene.traverse(n=>{if(n.isSkinnedMesh)geometry??=n.geometry;});
 geometry.addEventListener('dispose',()=>disposed[i]++);
}
const frames=new Set(),messages=new Set(),timers=new Set();
const originalLoad=GLTFLoader.prototype.loadAsync,realNow=performance.now;
const saved=Object.fromEntries(['requestAnimationFrame','cancelAnimationFrame','MessageChannel','fetch','matchMedia',
  'setTimeout','clearTimeout','document'].map(k=>[k,globalThis[k]]));
const queue=(where,fn)=>{where.add(fn);return fn;};
const run=where=>{
 assert.equal(where.size,1);
 const [fn]=where;where.delete(fn);fn();
};
const finish=async where=>{
 let remaining=3000;
 while(where.size){assert.ok(--remaining>0);run(where);}
 await turn();
};
const world=new T.Scene(),cam=new T.PerspectiveCamera();
const records=[{scene:'campus',n:{cast:row.id,id:'one'},frame:{position:[4,0,0],heading:0,moving:true}}];
const director={all:()=>records,get:id=>records.find(r=>r.n.id===id)};
const s={scene:'campus',world:()=>[0,0],travel:{vx:0,vz:0}};
const create=()=>npcActors({world,canvas:{},director,ground:()=>0,cast:[row],s});
let clock=0,received=0;
try{
 globalThis.document={hidden:false,getElementById:()=>({classList:{toggle(){}},style:{}})};
 globalThis.matchMedia=()=>({matches:false});
 globalThis.fetch=async()=>({ok:false});
 GLTFLoader.prototype.loadAsync=async href=>href.endsWith('campus-motion.glb')?donor:assets[received++];
 performance.now=()=>clock+=3;
 globalThis.requestAnimationFrame=fn=>queue(frames,fn);
 globalThis.cancelAnimationFrame=fn=>frames.delete(fn);
 globalThis.MessageChannel=class {
  constructor(){
   const notify=()=>this.port1.onmessage(),close=()=>messages.delete(notify);
   this.port1={close};this.port2={close,postMessage:()=>queue(messages,notify)};
  }
 };
 const api=create();
 api.update(cam,1/60);await turn();
 run(frames);document.hidden=true;run(messages);
 assert.equal(messages.size,0);assert.equal(frames.size,1);
 const quiet=api.diagnostics();
 await turn();assert.deepEqual(api.diagnostics(),quiet);
 document.hidden=false;run(frames);await finish(messages);
 // Leave before the first locomotion clip finishes. No partial template,
 // no unfinished donor sample and no guide instance may be published.
 run(frames);assert.equal(messages.size,1);assert.equal(api.diagnostics().loaded,0);
 const away=records.pop();api.update(cam,1/60);await finish(messages);
 assert.equal(disposed[0],1);assert.equal(api.diagnostics().templates,0);
 assert.equal(api.diagnostics().queued,0);assert.equal(frames.size,0);
 records.push(away);api.update(cam,1/60);await turn();
 run(frames);await finish(messages); // fitting
 run(frames);await finish(messages); // all three motions
 run(frames);assert.equal(messages.size,1); // within the gait sampler
 api.dispose();await turn();
 assert.equal(messages.size,0);assert.equal(disposed[1],1);
 assert.equal(api.diagnostics().queued,0);assert.equal(world.children.length,0);
 // A hidden frame is cancelled immediately, even with no further draw.
 const pending=create();pending.update(cam,1/60);await turn();
 assert.equal(frames.size,1);pending.dispose();await turn();
 assert.equal(frames.size,0);assert.equal(disposed[2],1);
 // Older engines without a message channel fall back to cancellable timers.
 globalThis.MessageChannel=undefined;
 globalThis.setTimeout=fn=>queue(timers,fn);
 globalThis.clearTimeout=fn=>timers.delete(fn);
 const legacy=create();legacy.update(cam,1/60);await turn();run(frames);
 assert.equal(timers.size,1);legacy.dispose();await turn();
 assert.equal(timers.size,0);assert.equal(disposed[3],1);
 assert.equal(world.children.length,0);
}finally{
 Object.assign(globalThis,saved);
 GLTFLoader.prototype.loadAsync=originalLoad;performance.now=realNow;
}
console.log('PASS NPC hidden/resumed, lost lease, gait teardown, cancelled frame and timer fallback');
