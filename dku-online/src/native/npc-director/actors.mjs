import * as T from 'three';
import {GLTFLoader} from '../../vendor/GLTFLoader.js';
import {MeshoptDecoder} from '../../vendor/meshopt_decoder.module.js';
import {normalizedActor,makeActorClips,gaitContactProfile,gaitPlaybackRate} from './src/motions.mjs';
import {createConversationLayer} from './src/conversation-motion.mjs';
import {applyBrightAnime} from './shaders/bright-anime.mjs';
import {npcWords} from './world-runtime.mjs';

export function npcActors({world,canvas,cast,s,director,ground}) {
 const layer=new T.Group();layer.name='Local campus guides';world.add(layer);
 const bubble=document.getElementById('npcWorldBubble');
 const rows=new Map(cast.map(c=>[c.id,c])), entries=new Map(), gaitProfiles=new Map();
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 const root=new URL('./assets/',import.meta.url);
 let donor,gestures,disposed=false;
 const fetchDonor=()=>donor??=(loader.loadAsync(new URL('campus-motion.glb',root).href)
  .then(g=>({animations:g.animations,actor:normalizedActor(g.scene,'x')})).catch(()=>null));
 const fetchGestures=()=>gestures??=(fetch(new URL('gestures.json',root)).then(r=>r.ok?r.json():null).catch(()=>null));
 const disposeModel=o=>{
  const found=new Set();
  o.traverse(n=>{
   for(const v of [n.geometry,n.skeleton?.boneTexture,...[].concat(n.material??[])])if(v&&!found.has(v)){
    found.add(v);if(v.isMaterial)for(const q of Object.values(v))if(q?.isTexture&&!found.has(q)){found.add(q);q.dispose();}
    v.dispose?.();
   }
  });
 };
 function destroy(e){e.dead=true;e.look?.dispose();e.mixer?.stopAllAction();e.holder.removeFromParent();disposeModel(e.holder);}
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
  const x={holder:new T.Group(),rec,pending:true,cue:'',phase:0};x.holder.visible=false;
  entries.set(rec.n.id,x);layer.add(x.holder);
  Promise.all([loader.loadAsync(new URL(row.file,root).href),row.skinned?fetchDonor():null,fetchGestures()]).then(([g,source,bank])=>{
   if(x.dead||disposed){disposeModel(g.scene);return;}
   const actor=normalizedActor(g.scene,row.facing);const box=new T.Box3().setFromObject(actor,true),size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3());
   if(!Number.isFinite(size.y)||size.y<.02){disposeModel(g.scene);return;}
   const fit=new T.Group();fit.scale.setScalar((row.skinned?1.72:.85)/size.y);actor.position.sub(new T.Vector3(c.x,box.min.y,c.z));fit.add(actor);
   x.holder.add(fit);x.look=applyBrightAnime(g.scene);
   actor.traverse(v=>{if(v.isSkinnedMesh)v.frustumCulled=false;});
   if(source){const clips=makeActorClips(source.actor,actor,source.animations,{exactBind:!!row.exactBind});
    x.mixer=new T.AnimationMixer(g.scene);
    if(!gaitProfiles.has(row.id)){
      const profile={};
      for(const clip of clips)if(clip.name==='Walk forward'||clip.name==='Run forward')
        profile[clip.name]=gaitContactProfile(actor,x.mixer,clip);
      gaitProfiles.set(row.id,profile);
    }
    x.gaits=gaitProfiles.get(row.id);
    x.actions=new Map(clips.map(c=>[c.name,x.mixer.clipAction(c)]));play(x,'Idle');}
   if(bank)x.gesture=createConversationLayer({actor,rigRoot:g.scene,reference:x.holder,data:bank,mascot:!row.skinned});
   x.loaded=true;
  }).catch(e=>{console.warn('Guide model:',rec.n.id,e.message);}).finally(()=>{x.pending=false;});
 }
 const bounds3=new T.Sphere(new T.Vector3(),2.45);
 const q=new T.Vector3(),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function update(cam,dt,{frustum,show=true,near,language,active,voice=false}={}){
  layer.visible=show;if(!show){bubble.hidden=true;return;}
  const [px,pz]=s.world(s.x,s.y);
  const visible=director.all().filter(r=>r.scene===s.scene).map(r=>({r,d:Math.hypot(r.frame.position[0]-px,r.frame.position[2]-pz)}))
   .filter(o=>o.d<34||o.r.n.id===active?.n.id).sort((a,b)=>a.d-b.d).slice(0,7);
  const keep=new Set(visible.map(o=>o.r.n.id));
  // Leave a small buffer at the load boundary to avoid decoding the same
  // mesh repeatedly when a walker straddles the 34 m radius.
  let retained=0;
  for(const [id,x] of entries){
   if(x.rec!==director.get(id)){destroy(x);entries.delete(id);continue;}
   if(keep.has(id))continue;
   const [u,,v]=x.rec.frame.position;
   if(x.rec.scene===s.scene&&retained<2&&Math.hypot(u-px,v-pz)<39){
    x.holder.visible=false;retained++;
   }else{destroy(x);entries.delete(id);}
  }
  for(const {r} of visible){
   const id=r.n.id,[px3,,pz3]=r.frame.position;
   if(!entries.has(id))load(r);
   const a=entries.get(id);if(!a||!a.loaded)continue;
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
   const travelled=a.lastTravel?Math.hypot(px3-a.lastTravel[0],pz3-a.lastTravel[1]):0;
   a.lastTravel=[px3,pz3];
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
  const picked=active??near,b=picked&&entries.get(picked.n.id);
  if(!b?.loaded){bubble.hidden=true;return;}
  const [x,y,z]=b.holder.position.toArray();
  const v=q.set(x,y+(rows.get(picked.n.cast)?.skinned?1.97:1.04),z).project(cam);
  const text=active?npcWords(director.performance()?.hint,language):(language==='zh'?'聊一聊':'Talk');
  if(!text||v.z<-1||v.z>1||Math.abs(v.x)>.94||Math.abs(v.y)>.94){bubble.hidden=true;return;}
  const bounds=canvas.getBoundingClientRect();
  if(bubble.textContent!==text)bubble.textContent=text;
  bubble.classList.toggle('conversation',Boolean(active));
  bubble.style.left=(bounds.left+(v.x*.5+.5)*bounds.width)+'px';
  bubble.style.top=(bounds.top+(.5-v.y*.5)*bounds.height)+'px';bubble.hidden=false;
 }
 return {update,dispose(){disposed=true;for(const x of entries.values())destroy(x);entries.clear();layer.removeFromParent();}};
}
