import * as T from 'three';
import {GLTFLoader} from '../../vendor/GLTFLoader.js';
import {MeshoptDecoder} from '../../vendor/meshopt_decoder.module.js';
import {normalizedActor,actorClipSteps,gaitContactSteps,gaitPlaybackRate} from './src/motions.mjs';
import {createConversationLayer} from './src/conversation-motion.mjs';
import {applyBrightAnime} from './shaders/bright-anime.mjs';
import {npcWords} from './world-runtime.mjs';

// Match r180 Box3.setFromObject(actor,true), including the skinned bind pose
// and scene traversal order. A complete vertex is a safe point to pause.
function* fitGuide(scene,row,bank,bind){
 const actor=normalizedActor(scene,row.facing);
 // Validate the track-to-GLB binding before using a prepared outfit.
 // Unknown rigs retain the cancellable sample-by-sample solver below.
 if(bind){
  let baked=null;
  try{baked=bind();}catch{}
  if(baked){
   const fit=new T.Group();
   fit.scale.setScalar(baked.scale);actor.position.fromArray(baked.position);
   fit.add(actor);fit.updateMatrixWorld(true);
   actor.traverse(v=>{if(v.isSkinnedMesh)v.frustumCulled=false;});
   return {actor,fit,scene,bank,gaits:baked.gaits,clips:baked.clips};
  }
 }
 const nodes=[],box=new T.Box3(),point=new T.Vector3();
 actor.traverse(node=>nodes.push(node));
 if(T.REVISION!=='180'||nodes.some(n=>n.geometry&&(!n.isMesh||n.isInstancedMesh||!n.geometry.attributes.position))){
  box.setFromObject(actor,true);
 }else{
  for(const node of nodes){
   node.updateWorldMatrix(false,false);
   if(!node.geometry)continue;
   const count=node.geometry.attributes.position.count;
   for(let i=0;i<count;i++){
    node.getVertexPosition(i,point);
    box.expandByPoint(point.applyMatrix4(node.matrixWorld));
    if(i%512===511)yield;
   }
  }
 }
 const size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3());
 if(!Number.isFinite(size.y)||size.y<.02)throw Error('Invalid guide bounds');
 const fit=new T.Group();fit.scale.setScalar((row.skinned?1.72:.85)/size.y);
 actor.position.sub(new T.Vector3(c.x,box.min.y,c.z));fit.add(actor);fit.updateMatrixWorld(true);
 actor.traverse(v=>{if(v.isSkinnedMesh)v.frustumCulled=false;});
 return {actor,fit,scene,bank,gaits:{},clips:[]};
}

// Mesh data, the rest pose, fitted dimensions, gait profiles and keyframe
// samples are immutable. Bone transforms, mixers, materials and expression
// controls belong to the individual instance, even for the same outfit.
function copyGuide(template){
 const fit=template.fit.clone(true),peers=new Map(),uuid=new Map();
 function pair(a,b){
  peers.set(a,b);uuid.set(a.uuid,b.uuid);
  for(let i=0;i<a.children.length;i++)pair(a.children[i],b.children[i]);
 }
 pair(template.fit,fit);
 const rigs=new Map();
 for(const [original,clone] of peers){
  if(!original.isSkinnedMesh)continue;
  const rig=original.skeleton;
  if(!rigs.has(rig)){
   const bones=rig.bones.map(b=>peers.get(b));
   if(bones.some(b=>!b))throw Error('Guide bone outside model');
   rigs.set(rig,new T.Skeleton(bones,rig.boneInverses));
  }
  clone.bind(rigs.get(rig),original.bindMatrix);
 }
 const clips=template.clips.map(clip=>{
  const tracks=clip.tracks.map(t=>{
   const split=t.name.indexOf('.'),target=uuid.get(t.name.slice(0,split));
   if(!target)throw Error('Guide track outside model');
   return new t.constructor(target+t.name.slice(split),t.times,t.values,t.getInterpolation());
  });
  return new T.AnimationClip(clip.name,clip.duration,tracks,clip.blendMode);
 });
 fit.updateMatrixWorld(true);
 return {fit,actor:peers.get(template.actor),scene:peers.get(template.scene),clips,rigs:rigs.values()};
}

// Count distinct typed buffers once. For decoded images include RGBA storage
// and generated mip levels. Active leases are never evicted to meet a target.
function modelBytes(fit,clips){
 let total=0;
 const seen=new Set();
 const add=(v,n)=>{if(v&&!seen.has(v)){seen.add(v);total+=n;}};
 function buffer(a){
  const b=a?.buffer;if(b)add(b,b.byteLength);
 }
 fit.traverse(o=>{
  if(!o.isMesh)return;
  const g=o.geometry;
  for(const a of [g.index,...Object.values(g.attributes),...Object.values(g.morphAttributes).flat()])
   buffer(a?.data?.array||a?.array);
  buffer(o.skeleton?.boneMatrices);
  for(const m of [].concat(o.material||[]))for(const t of Object.values(m)){
   if(!t?.isTexture)continue;
   const img=t.image;if(img?.data)buffer(img.data);
   else if(img?.width)add(img,Math.ceil(img.width*img.height*4*(t.generateMipmaps?4/3:1)));
  }
 });
 for(const clip of clips)for(const t of clip.tracks){buffer(t.values);buffer(t.times);}
 return total;
}

// Hidden rigs can be retained close to a visibility boundary. The director
// advances their schedules. Restore the entire transform chain on the first
// visible render, before Three updates the skeleton texture.
function updateVisibleRig(force){
 if(this.visible)T.Group.prototype.updateMatrixWorld.call(this,force);
}
export function positionHint(bubble){
 // Move the fixed hint without a layout pass on every camera update.
 // Near the right edge keep the original shrink-to-fit width and text wrap.
 const canTranslate='translate' in bubble.style;
 let bubbleX,bubbleY,translated=false;
 return (bx,by)=>{
  const next=canTranslate&&bx+Math.min(innerWidth*.48,250)+24<=innerWidth;
  if(next!==translated||bubbleX!==bx||bubbleY!==by){
   if(next){
    if(!translated){bubble.style.left='0';bubble.style.top='0';}
    bubble.style.translate=bx+'px '+by+'px';
   }else{
    if(translated)bubble.style.translate='';
    bubble.style.left=bx+'px';bubble.style.top=by+'px';
   }
   translated=next;bubbleX=bx;bubbleY=by;
  }
 };
}
export function npcActors({world,canvas,cast,s,director,ground,decorate,stageTexture,prepareGeometry,guideMotion}) {
 const layer=new T.Group();layer.name='Local campus guides';world.add(layer);
 layer.updateMatrixWorld=updateVisibleRig;
 const bubble=document.getElementById('npcWorldBubble');
 const placeBubble=positionHint(bubble);
 function hideBubble(){if(!bubble.hidden)bubble.hidden=true;}
 const rows=new Map(cast.map(c=>[c.id,c])), entries=new Map();
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 const root=new URL('./assets/',import.meta.url);
 let donor,gestures,disposed=false;
 const fetchDonor=()=>donor??=(loader.loadAsync(new URL('campus-motion.glb',root).href)
  .then(g=>({animations:g.animations,actor:normalizedActor(g.scene,'x')})).catch(()=>null));
 const fetchGestures=()=>gestures??=(fetch(new URL('gestures.json',root)).then(r=>r.ok?r.json():null).catch(()=>null));
 const disposeModel=o=>{
  const found=new Set(),pixels=new Set();
  o.traverse(n=>{
   for(const v of [n.geometry,n.skeleton?.boneTexture,...[].concat(n.material??[])])if(v&&!found.has(v)){
    found.add(v);if(v.isMaterial)for(const q of Object.values(v))if(q?.isTexture&&!found.has(q)){
      found.add(q);q.dispose();if(q.image?.close)pixels.add(q.image);
    }
    v.dispose?.();
   }
  });
  // Embedded GLB bitmaps are owned by the template, not by each clone.
  // Final release / eviction only. Never close a process-cached source.
  if(!T.Cache.enabled)for(const image of pixels)image.close();
 };
 // Keep an LRU only for unused templates. A scene change or outfit switch can
 // invalidate requests between any two preparation stages.
 const cache=new Map(),queue=[];
 const idleLimit=32*1024*1024;
 const stats={requests:0,hits:0,evictions:0,stages:0,maxStageMs:0,fitted:0,retargeted:0};
 let cancelScheduled=null,preload=null;
 function trim(){
  const idle=[];let bytes=0,statsInPass=0;
  for(const entry of cache.values())if(!entry.refs&&entry.model){
   bytes+=entry.model.bytes;idle.push(entry);
  }
  for(const e of idle){
   if(!disposed&&bytes<=idleLimit&&idle.length-statsInPass<=3)break;
   bytes-=e.model.bytes;cache.delete(e.key);disposeModel(e.model.fit);
   e.model=null;stats.evictions++;statsInPass++;
  }
 }
 function cancel(task){
  // Closing the iterator also restores an in-progress gait sampler's mixer.
  try{task.steps?.return();task.resolve(null);}catch(error){task.reject(error);}
 }
 function run(){
  cancelScheduled=null;
  while(queue.length){
   const task=queue.shift();
   if(disposed||!task.valid()){cancel(task);continue;}
   const before=performance.now();
   try{
    if(task.steps){
     let step;
     do{step=task.steps.next();}while(!step.done&&performance.now()-before<2.4);
     if(step.done)task.resolve(step.value);
     else{task.resume=true;queue.unshift(task);}
    }else task.resolve(task.prepare());
   }catch(error){task.reject(error);}
   stats.maxStageMs=Math.max(stats.maxStageMs,performance.now()-before);
   stats.stages++;break;
  }
  schedule();
 }
 function schedule(){
  if(disposed||cancelScheduled||!queue.length)return;
  // New stages stay on the existing frame cadence. A continuation gives
  // input and painting a turn, without waiting a whole frame per slice.
  // Let a hidden document suspend work until animation frames resume.
  const resume=queue[0].resume&&!globalThis.document?.hidden;
  if(!resume&&globalThis.requestAnimationFrame){
   const frame=requestAnimationFrame(run);
   cancelScheduled=()=>globalThis.cancelAnimationFrame?.(frame);
  }else if(resume&&globalThis.MessageChannel){
   const {port1,port2}=new MessageChannel();
   const close=()=>{port1.close();port2.close();};
   cancelScheduled=close;
   port1.onmessage=()=>{close();run();};
   port2.postMessage(null);
  }else{
   const timer=setTimeout(run,0);
   cancelScheduled=()=>clearTimeout(timer);
  }
 }
 function stage(valid,prepare,steps=null){
  return new Promise((resolve,reject)=>{
   if(disposed||!valid()){resolve(null);return;}
   queue.push({valid,prepare,steps,resolve,reject});schedule();
  });
 }
 const stagedSamples=(valid,steps)=>stage(valid,null,steps);
 async function prepare(entry,row){
  const valid=()=>entry.refs>0&&cache.get(entry.key)===entry;
  const [g,source,bank,bind]=await Promise.all([loader.loadAsync(new URL(row.file,root).href),
    row.skinned&&!guideMotion?fetchDonor():null,fetchGestures(),row.skinned&&guideMotion?guideMotion(row):null]);
  let saved=false;
  try{
   if(disposed||!valid())return null;
   const base=await stagedSamples(valid,fitGuide(g.scene,row,bank,bind&&(()=>bind(g))));
   if(!base)return null;
   if(base.clips.length)stats.fitted++;
   if(prepareGeometry)base.actor.traverse(v=>{if(v.isSkinnedMesh)prepareGeometry(v.geometry);});
   if(stageTexture){
    // Only the diffuse map survives conversion to the in-world toon preset.
    // Use the existing cancellable stage queue, including for predictive loads.
    const maps=new Set();
    base.fit.traverse(o=>{
     if(o.isMesh)for(const m of [].concat(o.material||[]))if(m.map)maps.add(m.map);
    });
    for(const map of maps){
     if(disposed||!valid())return null;
     try{await stageTexture(map,()=>stage(valid,()=>true),()=>!disposed&&valid());}
     catch(error){if(!disposed&&valid())console.warn('Using regular guide texture upload',error);}
    }
    if(disposed||!valid())return null;
   }
   const rig=row.skinned&&!base.clips.length?(guideMotion?await fetchDonor():source):null;
   if(disposed||!valid())return null;
   if(rig){
    stats.retargeted++;
    // World guides only use these locomotion actions. The editor and player
    // continue to use the complete authored set (including seated actions).
    const motions=rig.animations.filter(c=>['Idle','Walk forward','Run forward'].includes(c.name));
    base.clips=await stagedSamples(valid,actorClipSteps(rig.actor,base.actor,motions,{exactBind:!!row.exactBind}));
    if(!base.clips)return null;
    const mixer=new T.AnimationMixer(g.scene);
    for(const clip of base.clips)if(clip.name.endsWith(' forward')){
     base.gaits[clip.name]=await stagedSamples(valid,gaitContactSteps(base.actor,mixer,clip));
     if(disposed||!valid())return null;
    }
   }
   if(disposed||!valid())return null;
   base.bytes=modelBytes(base.fit,base.clips);
   saved=true;entry.model=base;
   return base;
  }finally{if(!saved)disposeModel(g.scene);}
 }
 function acquire(row){
  const key=row.id;
  let entry=cache.get(key);
  if(entry){stats.hits++;entry.refs++;cache.delete(key);cache.set(key,entry);}
  else{
   entry={key,refs:1,model:null};cache.set(key,entry);stats.requests++;
   entry.task=prepare(entry,row).finally(()=>{
    if(!entry.model&&cache.get(key)===entry)cache.delete(key);
   });
  }
  return entry;
 }
 function release(entry){
  if(!entry||--entry.refs)return;
  if(!entry.model&&cache.get(entry.key)===entry)cache.delete(entry.key);
  trim();
 }
 // Start the nearest default guide during the independent campus compile.
 // The director still selects the actual actor, pose and schedule at runtime.
 // Only an idle template is retained, within the same device cache budget.
 if(stageTexture&&s.scene==='campus'&&!globalThis.navigator?.connection?.saveData){
  const [x,z]=s.world(s.x,s.y);
  let best=34*34,choice;
  for(const rec of director.all()){
   if(rec.scene!==s.scene)continue;
   const [a,,b]=rec.frame.position,d=(a-x)**2+(b-z)**2;
   if(d<best){best=d;choice=rows.get(rec.n.cast);}
  }
  if(choice){
   const lease=preload=acquire(choice);
   lease.task.catch(()=>{}).finally(()=>{if(preload===lease){preload=null;release(lease);}});
  }
 }
 function destroy(e){
  if(e.dead)return;
  if(e.local)for(const mesh of e.rec.meshes)mesh.visible=true;
  e.props?.dispose();
  e.dead=true;e.look?.dispose();e.mixer?.stopAllAction();
  e.holder.removeFromParent();
  if(e.rigs)for(const rig of e.rigs)rig.dispose();
  release(e.lease);
 }
 function play(e,name){
  const a=e.actions?.get(name);
  if(!a||e.action===a)return;
  const outgoing=e.action, previous=e.motion;
  const blend=name==='Idle'?.20:previous==='Idle'?.17:.15;
  outgoing?.fadeOut(blend);
  a.reset().setEffectiveWeight(1).play();
  // Start in the first pose immediately, even on a T-pose rig.
  if(outgoing)a.fadeIn(blend);else e.mixer.update(0);
  // Map locomotion phases across a walk/run crossfade. Both bank clips
  // contain multiple strides with matching left/right contact order.
  if(outgoing&&name!=='Idle'&&previous&&previous!=='Idle'){
    const phase=outgoing.time/outgoing.getClip().duration;
    a.time=T.MathUtils.euclideanModulo(phase,1)*a.getClip().duration;
  }
  a.setEffectiveTimeScale(1);e.action=a;e.motion=name;
 }
 // Case witnesses are scoped to one public floor. They use the existing
 // retarget, material, eviction and asynchronous lease lifecycle, without
 // registering a permanent patrol in the editable guide directory.
 let witness=null;
 const single=[];
 const lookup=id=>witness?.n.id===id?witness:director.get(id);
 const extras=new Map(),neighbours=new T.Group();
 neighbours.name='Campus residents';
 function load(rec,local=false){
  const row=rows.get(rec.n.cast);if(!row)return;
  const x={holder:new T.Group(),rec,lease:acquire(row),cue:'',phase:0};x.holder.visible=false;
  x.holder.updateMatrixWorld=updateVisibleRig;
  x.local=local;
  if(local){
   if(!neighbours.parent)world.add(neighbours);
   extras.set(rec,x);neighbours.add(x.holder);
   x.holder.name=rec.n.id;x.holder.userData.cast=row.id;
   x.holder.scale.setScalar(rec.height/1.72);
  }else{entries.set(rec.n.id,x);layer.add(x.holder);}
  const valid=()=>!x.dead&&(local?extras.get(rec)===x:lookup(rec.n.id)===rec)&&rec.n.cast===row.id;
  x.lease.task.then(template=>{
   if(!template||disposed||!valid())return;
   return stage(valid,()=>{
    // Keep the authored stand-in if the motion bank could not be decoded.
    if(local&&!template.clips.some(c=>c.name==='Idle'))throw Error('No neutral animation');
    const {fit,scene,actor,clips,rigs}=copyGuide(template);
    x.holder.add(fit);x.rigs=rigs;x.look=applyBrightAnime(scene);
    if(clips.length){
     x.mixer=new T.AnimationMixer(scene);x.gaits=template.gaits;
     x.actions=new Map(clips.map(c=>[c.name,x.mixer.clipAction(c)]));play(x,'Idle');
    }
    if(template.bank)x.gesture=createConversationLayer({actor,rigRoot:scene,reference:x.holder,data:template.bank,mascot:!row.skinned});
    if(local){
     x.props=decorate?.(rec,scene,x.holder);
     x.mixer.setTime((Math.abs(rec.position.x*.31+rec.position.z*.47)%1)*x.action.getClip().duration);
    }
    x.loaded=true;
   });
  }).catch(e=>{
   if(x.dead)return;
   x.failed=true;
   console.warn('Guide model:',rec.n.id,e.message);
  });
 }
 const bounds3=new T.Sphere(new T.Vector3(),2.45);
 const q=new T.Vector3(),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const visible=[],priority=[];
 // This list is independent of guide visibility. Private interiors disable
 // patrols and the casebook can replace its roster with a single witness.
 // Neither should suppress the person standing at the counter.
 function updateLocals(list,dt,quiet){
  for(const [rec,x] of extras){
   if(!list?.includes(rec)){destroy(x);extras.delete(rec);}
  }
  if(!list?.length)return;
  let pending=0;
  for(const x of extras.values())if(!x.loaded&&!x.failed)pending++;
  for(const rec of list){
   let a=extras.get(rec);
   if(!a){
    if(pending>=2&&!rec.focus)continue;
    load(rec,true);a=extras.get(rec);
    if(!a)continue;
    pending++;
   }
   if(!a.loaded)continue;
   const p=rec.position,h=a.holder,first=!h.visible;
   const travel=h.position.distanceTo(p);
   h.position.copy(p);
   const yaw=rec.yaw-h.rotation.y;
   h.rotation.y+=Math.atan2(Math.sin(yaw),Math.cos(yaw))*(first||quiet||!dt?1:1-Math.exp(-dt*9));
   const moving=rec.movement&&!quiet;
   const motion=moving?(moving==='run'?'Run forward':'Walk forward'):'Idle';
   play(a,motion);
   if(moving&&dt>0&&dt<.18&&!first){
    const speed=gaitPlaybackRate(Math.min(6,travel/dt),a.gaits[motion]);
    a.action.setEffectiveTimeScale(T.MathUtils.lerp(a.action.getEffectiveTimeScale(),speed,1-Math.exp(-dt*14)));
   }
   if(a.focus!==rec.focus){
    a.focus=rec.focus;
    if(a.focus)a.gesture?.begin('greet');else a.gesture?.close();
   }
   a.props?.restore();a.gesture?.restore();a.mixer.update(quiet?0:dt);a.gesture?.apply(dt,quiet);
   a.props?.update();
   // Swap in the same draw in which the first fully posed rig is ready.
   if(first){for(const mesh of rec.meshes)mesh.visible=false;h.visible=true;}
  }
 }
 function update(cam,dt,{frustum,show=true,near,language,active,voice=false,witness:guest=null,locals,quiet=false}={}){
  if(disposed)return;
  updateLocals(locals,dt,quiet||reduce.matches);
  if(witness!==guest){
   const prev=witness&&entries.get(witness.n.id);
   if(prev){destroy(prev);entries.delete(witness.n.id);}
   witness=guest;single[0]=guest;
  }
  layer.visible=show;if(!show){hideBubble();return;}
  const [px,pz]=s.world(s.x,s.y);
  const roster=witness?single:(director.roster?.()??director.all());
  // Keep just the nearest seven in stable roster order, with speakers
  // first. Reuse the slots instead of copying and sorting the crowd.
  let count=0;
  for(const r of roster){
   if(r.scene!==s.scene)continue;
   const d=(r.frame.position[0]-px)**2+(r.frame.position[2]-pz)**2;
   if(!(d<34*34||r===active))continue;
   const rank=r===active?-2:r===near?-1:d;
   if(count===7&&rank>=priority[6])continue;
   let i=Math.min(count,6);
   while(i>0&&priority[i-1]>rank){
    priority[i]=priority[i-1];visible[i]=visible[i-1];i--;
   }
   visible[i]=r;priority[i]=rank;
   if(count<7)count++;
  }
  visible.length=count;
  // Leave a small buffer at the load boundary to avoid decoding the same
  // mesh repeatedly when a walker straddles the 34 m radius.
  let retained=0,allLoaded=true;
  for(const [id,x] of entries){
   if(x.rec!==lookup(id)||x.rec.n.cast!==x.lease.key){destroy(x);entries.delete(id);continue;}
   if(visible.includes(x.rec))continue;
   const [u,,v]=x.rec.frame.position;
   if(x.rec.scene===s.scene&&retained<2&&Math.hypot(u-px,v-pz)<39){
    x.holder.visible=false;retained++;if(!x.loaded)allLoaded=false;
   }else{destroy(x);entries.delete(id);}
  }
  for(const r of visible){
   const id=r.n.id,[px3,,pz3]=r.frame.position;
   if(!entries.has(id))load(r);
   const a=entries.get(id);if(!a)continue;
   if(!a.loaded){allLoaded=false;continue;}
   a.holder.position.set(px3,s.scene==='campus'?ground(px3,pz3):0,pz3);
   bounds3.center.copy(a.holder.position);bounds3.center.y+=.9;
   const speaking=id===active?.n.id||id===near?.n.id;
   a.holder.visible=speaking||!frustum||frustum.intersectsSphere(bounds3);
   if(!a.holder.visible)continue;
   let yaw=r.frame.heading;
   if(speaking)yaw=Math.atan2(px-px3,pz-pz3);
   else if(!r.frame.moving){const range=Math.hypot(px-px3,pz-pz3);yaw=range<9?Math.atan2(px-px3,pz-pz3):a.holder.rotation.y;}
   const d=Math.atan2(Math.sin(yaw-a.holder.rotation.y),Math.cos(yaw-a.holder.rotation.y));
   a.holder.rotation.y+=d*(dt?Math.min(1,dt*9):1);
   const line=id===active?.n.id?director.performance():null;
   if(line!==a.line){
    a.line=line;
    if(line?.gesture==='listen')a.gesture?.listen();
    else if(line)a.gesture?.begin(line.gesture);
    else a.gesture?.close();
   }
   a.gesture?.speaking(Boolean(line&&voice));
   const travelled=a.lastX===undefined?0:Math.hypot(px3-a.lastX,pz3-a.lastZ);
   a.lastX=px3;a.lastZ=pz3;
   const moving=!line&&r.frame.moving&&!reduce.matches;
   const speed=moving&&dt>0&&dt<=.11?Math.min(6,travelled/dt):0;
   a.gaitSpeed=moving?(a.gaitSpeed??0)+(speed-(a.gaitSpeed??0))*(1-Math.exp(-dt*12)):0;
   const run=a.gaitSpeed>(a.motion==='Run forward'?1.95:2.25)&&a.gaits?.['Run forward'];
   const motion=moving?(run?'Run forward':'Walk forward'):'Idle';
   play(a,motion);
   if(moving&&a.action&&a.gaitSpeed>.15){
    const goal=gaitPlaybackRate(a.gaitSpeed,a.gaits?.[motion]);
    a.action.setEffectiveTimeScale(T.MathUtils.lerp(a.action.getEffectiveTimeScale(),goal,1-Math.exp(-dt*13)));
   }
   a.gesture?.restore();a.mixer?.update(reduce.matches?0:dt);a.gesture?.apply(dt,reduce.matches);
  }
  // Only one speculative appearance, and only while no visible guide is
  // waiting for preparation. Save-data clients keep the 34 m demand path.
  if(!preload&&!queue.length&&!globalThis.navigator?.connection?.saveData){
   const vx=s.travel?.vx||0,vz=s.travel?.vz||0,speed=Math.hypot(vx,vz);
   if(speed>1&&allLoaded){
    for(const r of roster){
     if(r.scene!==s.scene||cache.has(r.n.cast))continue;
     const dx=r.frame.position[0]-px,dz=r.frame.position[2]-pz,d=Math.hypot(dx,dz);
     if(d<34||d>Math.min(49,34+speed*2)||dx*vx+dz*vz<.72*d*speed)continue;
     const row=rows.get(r.n.cast);if(!row)continue;
     const lease=preload=acquire(row);
     lease.task.catch(()=>{}).finally(()=>{if(preload===lease){preload=null;release(lease);}});
     break;
    }
   }
  }
  const picked=active??near,b=picked&&entries.get(picked.n.id);
  if(!b?.loaded){hideBubble();return;}
  const {x,y,z}=b.holder.position;
  const v=q.set(x,y+(rows.get(picked.n.cast)?.skinned?1.97:1.04),z).project(cam);
  const text=active?npcWords(director.performance()?.hint,language):(language==='zh'?'聊一聊':'Talk');
  if(!text||v.z<-1||v.z>1||Math.abs(v.x)>.94||Math.abs(v.y)>.94){hideBubble();return;}
  const bounds=canvas.getBoundingClientRect();
  if(bubble.textContent!==text)bubble.textContent=text;
  bubble.classList.toggle('conversation',Boolean(active));
  const bx=bounds.left+(v.x*.5+.5)*bounds.width,by=bounds.top+(.5-v.y*.5)*bounds.height;
  placeBubble(bx,by);
  if(bubble.hidden)bubble.hidden=false;
 }
 return {update,
  diagnostics(){
   const models=Array.from(cache.values());
   const local=[...extras.values()];
   return {...stats,localPending:local.filter(x=>!x.loaded&&!x.failed).length,
    localShown:local.filter(x=>x.holder.visible).map(x=>x.rec.n.id),
    localFailed:local.filter(x=>x.failed).length,entries:entries.size,loaded:[...entries.values()].filter(x=>x.loaded).length,
    templates:models.length,queued:queue.length,
    idleBytes:models.reduce((n,m)=>n+(m.refs?0:m.model?.bytes||0),0)};
  },
  dispose(){
   if(disposed)return;
   disposed=true;
   cancelScheduled?.();cancelScheduled=null;
   for(const task of queue.splice(0))cancel(task);
   if(preload){release(preload);preload=null;}
   for(const x of entries.values())destroy(x);
   for(const x of extras.values())destroy(x);
   extras.clear();neighbours.removeFromParent();
   entries.clear();trim();layer.removeFromParent();
   donor?.then(source=>{if(source)disposeModel(source.actor);});
  }
 };
}
