import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder, MOTION_SOURCE, normalizedActor, makeActorClips} from './motions.mjs';

import {createConversationLayer} from './conversation-motion.mjs';
import {applyBrightAnime,PROFILE} from '../shaders/bright-anime.mjs';
export function createViewer(el,onState=()=>{}){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1.08;
 el.replaceChildren(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.03,50);
 scene.add(new T.HemisphereLight(0xfffcf6,0xd8e5f6,PROFILE.sky));
 const light=new T.DirectionalLight(0xfff4e6,PROFILE.key);light.position.set(3,4,5);scene.add(light);
 const fill=new T.DirectionalLight(0xe6f2ff,PROFILE.fill);fill.position.set(-4,2,-4);scene.add(fill);
 const platform=new T.Mesh(new T.CircleGeometry(1.05,64),new T.MeshStandardMaterial({color:0xdcebfa,roughness:.9}));platform.rotation.x=-Math.PI/2;platform.position.y=-.018;scene.add(platform);
 const bench=new T.Group();bench.visible=false;
 const wood=new T.MeshStandardMaterial({color:0xa86e49,roughness:.72});
 const legs=new T.MeshStandardMaterial({color:0x355971,roughness:.62});
 const box=(x,y,z,m,at)=>{const o=new T.Mesh(new T.BoxGeometry(x,y,z),m);o.position.set(...at);bench.add(o);return o};
 const seat=box(.82,.045,.36,wood,[0,0,0]);
 const supports=[-.3,.3].map(x=>box(.05,1,.24,legs,[x,0,0]));
 let holder=null,mixer=null,clips=[],seq=0,active=null,finish=null,yaw=.12,last=performance.now(),source,look=null,anime=true,conversation=null,gestureBank=null,stageMotion='Idle',lastCue='',turnToPlayer=false;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const loader=()=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 function resize(){const w=el.clientWidth||1,h=el.clientHeight||1;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)}
 new ResizeObserver(resize).observe(el);resize();
 let drag=null,followHeading=false;
 renderer.domElement.style.touchAction='pan-y';
 renderer.domElement.onpointerdown=e=>{turnToPlayer=false;drag=e.clientX;renderer.domElement.setPointerCapture(e.pointerId)};
 renderer.domElement.onpointermove=e=>{if(drag===null)return;yaw+=(e.clientX-drag)*.013;drag=e.clientX;if(holder)holder.rotation.y=yaw};
 renderer.domElement.onpointerup=renderer.domElement.onpointercancel=()=>{drag=null};
 // The portrait can scroll entirely out of view on small screens. Suspend
 // GPU work while reading a long schedule and resume without a time jump.
 let inView=true;
 if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
  inView=entries.at(-1).isIntersecting;
 }).observe(el);
 renderer.setAnimationLoop(now=>{
  const dt=Math.max(0,Math.min(.05,(now-last)/1000));
  last=now;
  if(document.hidden||!inView)return;
  if(holder&&turnToPlayer){
   const angle=Math.atan2(Math.sin(yaw),Math.cos(yaw));
   yaw=reduce.matches?0:angle*Math.exp(-dt*9);holder.rotation.y=yaw;
   if(Math.abs(yaw)<.006)turnToPlayer=false;
  }
  conversation?.restore();
  mixer?.update(dt);
  const cue=conversation?.apply(dt,reduce.matches,stageMotion==='Bench idle'?.52:1)||'';
  if(cue!==lastCue){lastCue=cue;onState(cue);}
  renderer.render(scene,camera);
 });
 function dispose(object){const done=new Set();const drop=x=>{if(x&&!done.has(x)){done.add(x);x.dispose?.()}};
  object.traverse(o=>{if(!o.isMesh)return;drop(o.geometry);drop(o.skeleton?.boneTexture);for(const m of [].concat(o.material||[])){for(const v of Object.values(m))if(v?.isTexture){if(v.source?.data?.close&&!done.has(v.source.data)){done.add(v.source.data);v.source.data.close()}drop(v)}drop(m)}});
 }
 function reset(){followHeading=false;conversation?.restore();conversation=null;turnToPlayer=false;lastCue='';onState('');look?.dispose();look=null;bench.removeFromParent();bench.visible=false;if(holder){mixer?.stopAllAction();mixer?.uncacheRoot(mixer.getRoot());scene.remove(holder);dispose(holder)}holder=null;mixer=null;clips=[];active=null;finish=null}
 function play(name,loop=true,next=null){if(!mixer)return;const clip=clips.find(x=>x.name.toLowerCase()===name?.toLowerCase());if(!clip)return;
  if(finish){mixer.removeEventListener('finished',finish);finish=null}
  const action=mixer.clipAction(clip);if(active&&active!==action)active.fadeOut(.16);action.reset().setEffectiveTimeScale(reduce.matches&&name==='Idle'?0:1).setEffectiveWeight(1).setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1);action.clampWhenFinished=!loop;action.play();
  if(active&&active!==action)action.fadeIn(.16);else mixer.update(0);
  active=action;
  if(next){finish=e=>{if(e.action===action)motion(next)};mixer.addEventListener('finished',finish);}
 }
 function motion(name){
   stageMotion=name;
   bench.visible=Boolean(bench.parent&&['Sit down','Bench idle','Stand up'].includes(name));
   if(name==='Sit down')return play(name,false,'Bench idle');
   if(name==='Stand up')return play(name,false,'Idle');
   return play(name,true);
 }
 async function motionSource(){
  if(!source)source=loader().loadAsync(new URL('../assets/'+MOTION_SOURCE,import.meta.url).href)
    .then(g=>({...g,actor:normalizedActor(g.scene,'x')})).catch(error=>{source=null;throw error});
  return source;
 }
 function gestureSource(){
   if(!gestureBank)gestureBank=fetch(new URL('../assets/gestures.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('Gesture data unavailable');return r.json()});
   return gestureBank;
 }
 return {clear(){seq++;reset()},
 travel(frame){
  if(!holder)return;
  if(!frame){holder.position.set(0,0,0);followHeading=false;if(stageMotion==='Walk forward')motion('Idle');return;}
  holder.position.set(frame.x,0,frame.z);
  if(frame.paused){if(stageMotion==='Walk forward')motion('Idle');return;}
  if(frame.moving){
   if(stageMotion!=='Walk forward')motion('Walk forward');
   if(drag===null){turnToPlayer=false;followHeading=true;const difference=Math.atan2(Math.sin(frame.heading-yaw),Math.cos(frame.heading-yaw));yaw+=difference*.15;holder.rotation.y=yaw;}
  }else if(followHeading&&stageMotion==='Walk forward')motion('Idle');
 },
 play(name){conversation?.close();motion(name)},
 interact(intent){
   if(stageMotion==='Walk forward'||stageMotion==='Run forward'||stageMotion==='Idle fidget')motion('Idle');
   if(drag===null)turnToPlayer=true;conversation?.begin(intent);
 },
 speak(on){conversation?.speaking(on)},
 beat(){conversation?.emphasis()},
 closeTalk(){conversation?.close()},
 setAnime(enabled){anime=!!enabled;look?.setEnabled(anime)},async load(url,record={}){
  const id=++seq;let g=null;
  try {
   g=await loader().loadAsync(url);
   if(id!==seq){dispose(g.scene);return null}
   const actor=normalizedActor(g.scene,record.facing??'x');
   let supported=g.animations,warning='';
   if(!supported.length&&record.skinned){
      try{const donor=await motionSource();supported=makeActorClips(donor.actor,actor,donor.animations,{exactBind:record.exactBind===true});if(!supported.length)warning='rig';}
      catch(e){console.warn('Motion source:',e.message);warning='motion'}
   }
   let gestureData;try{gestureData=await gestureSource()}catch(e){console.warn('Conversation gestures:',e.message)}
   if(id!==seq){dispose(g.scene);return null}
   reset();const bounds=new T.Box3().setFromObject(actor,true);
   const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
   if(!Number.isFinite(size.y)||size.y<1e-5)throw Error('Empty model bounds');
   actor.traverse(o=>{if(o.isSkinnedMesh)o.frustumCulled=false});
   const fit=new T.Group();fit.scale.setScalar(1.86/size.y);actor.position.sub(new T.Vector3(center.x,bounds.min.y,center.z));fit.add(actor);
   holder=new T.Group();holder.rotation.y=yaw;holder.add(fit);scene.add(holder);
   look=applyBrightAnime(g.scene);look.setEnabled(anime);
   const d=el.clientHeight<330?4.7:camera.aspect<.8?5.1:4.25;camera.position.set(0,1.28,d);camera.lookAt(0,1.18,0);
   mixer=new T.AnimationMixer(g.scene);clips=supported;
   const seated=clips.find(c=>c.name==='Bench idle'),hip=g.scene.getObjectByName('Hip');
   if(seated&&hip){
     const test=mixer.clipAction(seated).play();test.time=seated.duration*.25;mixer.update(0);
     const p=holder.worldToLocal(hip.getWorldPosition(new T.Vector3()));
     const thigh=g.scene.getObjectByName('L_Thigh');
     const support=thigh?holder.worldToLocal(thigh.getWorldPosition(new T.Vector3())).y:p.y-.02;
     const y=Math.max(.28,Math.min(.72,support-.085));
     seat.position.set(p.x,y-.022,p.z+.055);
     supports.forEach((leg,i)=>{leg.position.set(p.x+(i===0?-.30:.30),y*.5-.012,p.z+.055);leg.scale.y=y-.02});
     mixer.stopAllAction();holder.add(bench);
   }
   if(gestureData)conversation=createConversationLayer({actor,rigRoot:g.scene,reference:holder,data:gestureData,mascot:!record.skinned});
   motion('Idle');return {clips:clips.map(c=>c.name),warning};
  }catch(e){if(g)dispose(g.scene);throw e;}
 }};
}
