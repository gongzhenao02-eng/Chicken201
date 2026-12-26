import * as T from 'three';
import {GLTFLoader} from '../../vendor/GLTFLoader.js';
import {MeshoptDecoder} from '../../vendor/meshopt_decoder.module.js';
import {normalizedActor,makeActorClips,gaitContactProfile,gaitPlaybackRate} from './src/motions.mjs';
import {createConversationLayer} from './src/conversation-motion.mjs';
import {applyBrightAnime} from './shaders/bright-anime.mjs';
import {npcWords} from './world-runtime.mjs';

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

// Guide templates retain the original textures for photos and high quality.
// On CPU WebGL a 2K mip chain can otherwise monopolize the first frame in
// which a guide becomes visible. Each cached model owns its small copies.
async function walkingMaps118(base,valid){
 const maps=base.walkingMaps=new Map();
 if(typeof globalThis.createImageBitmap!=='function')return;
 const sources=new Set();
 base.fit.traverse(o=>{
  if(!o.isMesh)return;
  for(const m of [].concat(o.material||[])){
   const map=m?.map,img=map?.image;
   if(img&&Math.max(img.width,img.height)>1024&&!map.isCompressedTexture&&!map.flipY)sources.add(map);
  }
 });
 for(const src of sources){
  if(!valid())return;
  const {width,height}=src.image,ratio=768/Math.max(width,height);
  let image;
  try{
   image=await createImageBitmap(src.image,{resizeWidth:Math.max(1,Math.round(width*ratio)),
    resizeHeight:Math.max(1,Math.round(height*ratio)),resizeQuality:'medium',
    premultiplyAlpha:'none',colorSpaceConversion:'none'});
   if(!valid()||image.width>=width){image.close();continue;}
   const preview=src.clone();
   preview.source=new T.Source(image);preview.mipmaps=[];
   preview.generateMipmaps=false;preview.minFilter=T.LinearFilter;
   preview.needsUpdate=true;
   maps.set(src,preview);base.bytes+=4*image.width*image.height;
  }catch{image?.close?.();}
 }
}
function clearWalkingMaps118(base){
 if(!base?.walkingMaps)return;
 for(const t of base.walkingMaps.values()){t.dispose();t.image.close?.();}
 base.walkingMaps.clear();
}
function bindWalkingMaps118(root,template,walking){
 if(!template.walkingMaps?.size)return;
 root.traverse(o=>{
  if(!o.isMesh)return;
  for(const m of [].concat(o.material||[])){
   if(!m?.isMeshToonMaterial)continue;
   const full=m.map,small=template.walkingMaps.get(full);
   if(small)m.onBeforeRender=()=>{m.map=walking()?small:full;};
  }
 });
}

// Hidden rigs are retained close to a visibility boundary. Their logical
// position still advances in the director. Rebuild the whole transform chain
// on the first visible render, before Three updates the skeleton texture.
function updateVisibleRig(force){
 if(this.visible)T.Group.prototype.updateMatrixWorld.call(this,force);
}
export function npcActors({world,canvas,cast,s,director,ground,walking=()=>false,stageTexture,prepareGeometry,guideMotion}) {
 const layer=new T.Group();layer.name='Local campus guides';world.add(layer);
 layer.updateMatrixWorld=updateVisibleRig;
 const bubble=document.getElementById('npcWorldBubble');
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
 let scheduled=false,preload=null;
 function trim(){
  const idle=[];let bytes=0,statsInPass=0;
  for(const entry of cache.values())if(!entry.refs&&entry.model){
   bytes+=entry.model.bytes;idle.push(entry);
  }
  for(const e of idle){
   if(!disposed&&bytes<=idleLimit&&idle.length-statsInPass<=3)break;
   bytes-=e.model.bytes;cache.delete(e.key);clearWalkingMaps118(e.model);disposeModel(e.model.fit);
   e.model=null;stats.evictions++;statsInPass++;
  }
 }
 function schedule(){
  if(scheduled||!queue.length)return;
  scheduled=true;
  const run=()=>{
   scheduled=false;
   while(queue.length){
    const task=queue.shift();
    if(disposed||!task.valid()){task.resolve(null);continue;}
    const before=performance.now();
    try{task.resolve(task.prepare());}catch(error){task.reject(error);}
    stats.maxStageMs=Math.max(stats.maxStageMs,performance.now()-before);
    stats.stages++;break;
   }
   schedule();
  };
  if(globalThis.requestAnimationFrame&&!globalThis.document?.hidden)requestAnimationFrame(run);
  else setTimeout(run,0);
 }
 function stage(valid,prepare){
  return new Promise((resolve,reject)=>{
   queue.push({valid,prepare,resolve,reject});schedule();
  });
 }
 async function prepare(entry,row){
  const valid=()=>entry.refs>0&&cache.get(entry.key)===entry;
  const [g,source,bank,bind]=await Promise.all([loader.loadAsync(new URL(row.file,root).href),
    row.skinned&&!guideMotion?fetchDonor():null,fetchGestures(),row.skinned&&guideMotion?guideMotion(row):null]);
  let saved=false;
  try{
   if(disposed||!valid())return null;
   const base=await stage(valid,()=>{
    const actor=normalizedActor(g.scene,row.facing);
    const fit=new T.Group();
    // Fitted tracks are shipped only by editions that bake them. Binding
    // validates the GLB node indices and names before touching the rig.
    let baked=null;
    if(bind)try{baked=bind(g);}catch{ /* use the runtime solver below */ }
    if(baked){
     fit.scale.setScalar(baked.scale);actor.position.fromArray(baked.position);
     stats.fitted++;
    }else{
     const box=new T.Box3().setFromObject(actor,true),size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3());
     if(!Number.isFinite(size.y)||size.y<.02)throw Error('Invalid guide bounds');
     fit.scale.setScalar((row.skinned?1.72:.85)/size.y);
     actor.position.sub(new T.Vector3(c.x,box.min.y,c.z));
    }
    fit.add(actor);fit.updateMatrixWorld(true);
    actor.traverse(v=>{
      if(!v.isSkinnedMesh)return;
      prepareGeometry?.(v.geometry);
      v.frustumCulled=false;
    });
    return {actor,fit,scene:g.scene,bank,gaits:baked?.gaits||{},clips:baked?.clips||[]};
   });
   if(!base)return null;
   if(stageTexture&&!walking()){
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
    base.clips=await stage(valid,()=>makeActorClips(rig.actor,base.actor,motions,{exactBind:!!row.exactBind}));
    if(!base.clips)return null;
    const mixer=new T.AnimationMixer(g.scene);
    for(const clip of base.clips)if(clip.name.endsWith(' forward')){
     base.gaits[clip.name]=await stage(valid,()=>gaitContactProfile(base.actor,mixer,clip));
     if(disposed||!valid())return null;
    }
   }
   if(disposed||!valid())return null;
   base.bytes=modelBytes(base.fit,base.clips);
   if(walking()){
    await walkingMaps118(base,()=>!disposed&&valid());
    if(disposed||!valid()){clearWalkingMaps118(base);return null;}
   }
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
 if(stageTexture&&!walking()&&s.scene==='campus'&&!globalThis.navigator?.connection?.saveData){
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
 function load(rec){
  const row=rows.get(rec.n.cast);if(!row)return;
  const x={holder:new T.Group(),rec,lease:acquire(row),cue:'',phase:0};x.holder.visible=false;
  x.holder.updateMatrixWorld=updateVisibleRig;
  entries.set(rec.n.id,x);layer.add(x.holder);
  const valid=()=>!x.dead&&director.get(rec.n.id)===rec&&rec.n.cast===row.id;
  x.lease.task.then(template=>{
   if(!template||disposed||!valid())return;
   return stage(valid,()=>{
    const {fit,scene,actor,clips,rigs}=copyGuide(template);
    x.holder.add(fit);x.rigs=rigs;x.look=applyBrightAnime(scene);
    bindWalkingMaps118(scene,template,walking);
    if(clips.length){
     x.mixer=new T.AnimationMixer(scene);x.gaits=template.gaits;
     x.actions=new Map(clips.map(c=>[c.name,x.mixer.clipAction(c)]));play(x,'Idle');
    }
    if(template.bank)x.gesture=createConversationLayer({actor,rigRoot:scene,reference:x.holder,data:template.bank,mascot:!row.skinned});
    x.loaded=true;
   });
  }).catch(e=>{if(!x.dead)console.warn('Guide model:',rec.n.id,e.message);});
 }
 const bounds3=new T.Sphere(new T.Vector3(),2.45);
 const q=new T.Vector3(),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const visible=[],priority=[];
 function hideBubble(){if(!bubble.hidden)bubble.hidden=true;}
 let bubbleLeft,bubbleTop;
 function update(cam,dt,{frustum,show=true,near,language,active,voice=false}={}){
  if(disposed)return;
  layer.visible=show;if(!show){hideBubble();return;}
  const [px,pz]=s.world(s.x,s.y);
  const roster=director.roster?.()??director.all();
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
   if(x.rec!==director.get(id)||x.rec.n.cast!==x.lease.key){destroy(x);entries.delete(id);continue;}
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
  const left=bounds.left+(v.x*.5+.5)*bounds.width,top=bounds.top+(.5-v.y*.5)*bounds.height;
  if(left!==bubbleLeft){bubbleLeft=left;bubble.style.left=left+'px';}
  if(top!==bubbleTop){bubbleTop=top;bubble.style.top=top+'px';}
  if(bubble.hidden)bubble.hidden=false;
 }
 return {update,
  diagnostics(){
   const models=Array.from(cache.values());
   return {...stats,entries:entries.size,loaded:[...entries.values()].filter(x=>x.loaded).length,
    templates:models.length,queued:queue.length,
    idleBytes:models.reduce((n,m)=>n+(m.refs?0:m.model?.bytes||0),0)};
  },
  dispose(){
   if(disposed)return;
   disposed=true;
   for(const task of queue.splice(0))task.resolve(null);
   if(preload){release(preload);preload=null;}
   for(const x of entries.values())destroy(x);
   entries.clear();trim();layer.removeFromParent();
   donor?.then(source=>{if(source)disposeModel(source.actor);});
  }
 };
}
