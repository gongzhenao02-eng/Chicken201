import * as T from 'three';
export {MeshoptDecoder} from '../../../vendor/meshopt_decoder.module.js';

export const MOTION_SOURCE = 'campus-motion.glb';
const actions = new Set(['Idle','Walk forward','Run forward','Sit down','Bench idle','Stand up','Idle fidget']);
export const normalizedActor = (actor, facing = 'x') => {
  const group=new T.Group();
  group.add(actor);
  if(facing==='x') group.rotation.y=-Math.PI/2;
  if(facing==='-x') group.rotation.y=Math.PI/2;
  if(facing==='-z') group.rotation.y=Math.PI;
  group.updateMatrixWorld(true);
  return group;
};
function sceneIndex(root) {
  const o=new Map(), duplicates=new Set();
  root.updateMatrixWorld(true);
  root.traverse(n=>{if(!n.name)return;if(o.has(n.name))duplicates.add(n.name);else o.set(n.name,n);});
  for(const k of duplicates)o.delete(k);
  return o;
}
const worldQ=(o)=>o?o.getWorldQuaternion(new T.Quaternion()):new T.Quaternion();
const worldP=(o)=>o.getWorldPosition(new T.Vector3());
const legLength=(lookup)=>{
  const nodes=['L_Thigh','L_Calf','L_Foot'].map(n=>lookup.get(n));
  if(nodes.some(n=>!n))return NaN;
  const [hip,knee,foot]=nodes.map(worldP);
  return hip.distanceTo(knee)+knee.distanceTo(foot);
};
const limbBones=['Thigh','Calf','Foot','ToeBase','Clavicle','Upperarm','Forearm','Hand','Index1','Ring1'];
const essential=['Hip','Pelvis','Head','Waist','Spine01','Spine02',
  ...['L_','R_'].flatMap(prefix=>limbBones.map(name=>prefix+name))];

// All lengths and rotations below are in the standing actor's frame (+Z forward).
// Sample the donor once per clip. A world-space change of orientation is independent
// of bone roll. It also lets us solve a limb without disturbing its siblings.
const donorCache=new WeakMap();
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0);
const rotation=(axis,angle)=>new T.Quaternion().setFromAxisAngle(axis,angle);
const between=(a,b)=>new T.Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize());
const {lerp,smoothstep,clamp,degToRad}=T.MathUtils;

function* sourceFrames(root,src,clip){
  let cache=donorCache.get(root);
  if(!cache)donorCache.set(root,cache=new WeakMap());
  if(cache.has(clip))return cache.get(clip);
  const rotations=new Map();
  let hip;
  for(const track of clip.tracks){
    const {nodeName,propertyName}=T.PropertyBinding.parseTrackName(track.name);
    const node=src.get(nodeName);
    if(!node)continue;
    if(propertyName==='quaternion')rotations.set(node,track.createInterpolant());
    if(nodeName==='Hip'&&propertyName==='position')hip=track.createInterpolant();
  }
  const joints=[];
  root.traverse(node=>{
    if(!rotations.has(node))return;
    let parent=node.parent;
    while(parent&&!rotations.has(parent))parent=parent.parent;
    const basis=worldQ(node.parent);
    joints.push({name:node.name,parent:parent?.name,sample:rotations.get(node),
      basis,inverse:worldQ(node).invert()});
  });
  const pelvis=src.get('Hip'),matrix=new T.Matrix3().setFromMatrix4(pelvis.parent.matrixWorld);
  const count=Math.max(1,Math.round(clip.duration*30));
  const times=Float32Array.from({length:count+1},(_,i)=>i*clip.duration/count);
  const poses=[];
  for(const time of times){
    const deltas=new Map();
    for(const {name,parent,sample,basis,inverse} of joints){
      const q=new T.Quaternion().fromArray(sample.evaluate(time)).premultiply(basis).multiply(inverse);
      if(parent)q.premultiply(deltas.get(parent));
      deltas.set(name,q.normalize());
    }
    const offset=hip?new T.Vector3().fromArray(hip.evaluate(time)).sub(pelvis.position).applyMatrix3(matrix):new T.Vector3();
    poses.push({deltas,offset});
    if(poses.length%8===0)yield;
  }
  // A cancelled guide must never leave a half-sampled donor in the cache.
  const result={times,poses};
  cache.set(clip,result);
  return result;
}

// Normalized distance, shoe pitch and clearance through one left/right stride.
// The stance segment is linear in Z. Hermite tangents match its speed on either
// side so a planted shoe rolls off the toe without a sudden change in speed.
const walk=[
  [0,.31,-1.27,-12,0],[.10,.183,-1.27,0,0],[.37,-.1599,-1.27,0,0],
  [.54,-.3758,-1.27,23,0],[.61,-.42,0,42,.018],[.70,-.34,1.9,53,.062],
  [.81,-.025,3.45,21,.045],[.91,.267,2.1,-3,.024],[.97,.333,0,-15,.009],[1,.31,-1.27,-12,0]
];
const run=[
  [0,.19,-2.12,-5,0],[.08,.0204,-2.12,0,0],[.16,-.1492,-2.12,4,0],
  [.28,-.4036,-2.12,33,0],[.39,-.565,-.7,57,.135],[.46,-.59,0,72,.205],
  [.58,-.465,1.8,78,.18],[.72,-.12,3.5,44,.12],[.86,.249,1.45,1,.09],
  [.93,.286,0,-9,.048],[1,.19,-2.12,-5,0]
];
function stepAt(keys,phase){
  let j=1;
  while(phase>keys[j][0])j++;
  const a=keys[j-1],b=keys[j],span=b[0]-a[0],t=(phase-a[0])/span;
  const f=t*t*(3-2*t);
  const z=lerp(a[1],b[1],f)+span*t*(1-t)*((1-t)*a[2]-t*b[2]);
  return {z,pitch:degToRad(lerp(a[3],b[3],f)),lift:lerp(a[4],b[4],f)};
}

// Two-bone IK. Project the bend direction onto the plane normal to the
// hip-to-ankle axis to keep each kneecap facing forward, even in profile.
function hinge(start,end,pole,a,b){
  const axis=end.clone().sub(start),d=clamp(axis.length(),Math.abs(a-b)+1e-6,a+b);
  axis.normalize();
  const along=(a*a-b*b+d*d)/(2*d);
  pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  return start.clone().addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
}

// Estimate the sole's contact point from the skinned mesh, including the
// bend at the toe joint. A single ankle-to-toe distance misses long shoes.
function* shoeContacts(root,limbs,at,inverse,origin){
  const angle=.5,sin=Math.sin(angle),cos=Math.cos(angle);
  const toeSin=Math.sin(angle*.55),toeCos=Math.cos(angle*.55);
  const v=new T.Vector3();
  const meshes=[];
  root.traverse(mesh=>{if(mesh.isSkinnedMesh)meshes.push(mesh);});
  for(const mesh of meshes){
    const {skinIndex,skinWeight}=mesh.geometry.attributes;
    const feet=new Map();
    for(const limb of limbs){
      for(const name of ['Foot','ToeBase']){
        const id=mesh.skeleton.bones.findIndex(n=>n.name===limb.prefix+name);
        if(id>=0)feet.set(id,limb);
      }
    }
    for(let j=0;j<skinIndex.count;j++){
      if(j%1024===0)yield;
      const limb=feet.get(skinIndex.getX(j));
      if(!limb)continue;
      mesh.getVertexPosition(j,v).applyMatrix4(mesh.matrixWorld).sub(origin).applyQuaternion(inverse);
      const ankle=at(limb.prefix+'Foot'),toe=at(limb.prefix+'ToeBase');
      if(v.y>ankle.y)continue;
      let weight=0;
      for(let k=0;k<4;k++){
        if(mesh.skeleton.bones[skinIndex.getComponent(j,k)]?.name===limb.prefix+'ToeBase')
          weight+=skinWeight.getComponent(j,k);
      }
      const bend=(v.z-toe.z)*(toeSin-sin)-(v.y-toe.y)*(toeCos-cos);
      limb.reach=Math.max(limb.reach,v.z-ankle.z+(weight*bend-v.y*cos)/sin);
    }
  }
}

function* characterRig(root,dst,src){
  const hip=dst.get('Hip'),frame=worldQ(root.parent),inverse=frame.clone().invert();
  const origin=worldP(root);
  const point=node=>worldP(node).sub(origin).applyQuaternion(inverse);
  const rest=new Map(),at=name=>rest.get(name).p;
  for(const [name,node] of dst){
    rest.set(name,{p:point(node),q:worldQ(node).premultiply(inverse)});
  }
  const toLocal=new T.Matrix3().setFromMatrix4(hip.parent.matrixWorld.clone().invert());
  const length=legLength(dst);
  const limbs=['L_','R_'].map((prefix,index)=>{
    const side=index===0?1:-1;
    const vector=(from,to)=>at(prefix+to).clone().sub(at(prefix+from));
    const thigh=vector('Thigh','Calf'),shin=vector('Calf','Foot'),shoe=vector('Foot','ToeBase');
    const upper=vector('Upperarm','Forearm'),fore=vector('Forearm','Hand');
    const donor=(from,to)=>worldP(src.get(prefix+to)).sub(worldP(src.get(prefix+from)));
    const palm=at(prefix+'Index1').clone().lerp(at(prefix+'Ring1'),.5).sub(at(prefix+'Hand')).normalize();
    const across=vector('Ring1','Index1');
    const normal=palm.clone().cross(across).normalize().multiplyScalar(side);
    return {prefix,side,thigh,shin,shoe,reach:shoe.z,upper,fore,palm,normal,
      upperBind:between(upper,donor('Upperarm','Forearm')),
      foreBind:between(fore,donor('Forearm','Hand'))};
  });
  yield* shoeContacts(root,limbs,at,inverse,origin);
  return {rest,at,length,limbs,frame,toLocal,hip};
}

function liftHem(change,seat){
  for(const [key,pitch] of [['DKU_Skirt_Back',-.20],['DKU_Skirt_Front_Hem',.39]]){
    if(change.has(key))change.set(key,rotation(X,pitch*seat).multiply(change.get(key)));
  }
}
const sitPhase=(clip,t)=>clip==='Bench idle'?1:clip==='Sit down'?t:clip==='Stand up'?1-t:0;
const seatAmount=(clip,t)=>smoothstep(sitPhase(clip,t),.07,.84);

function solvePose(rig,sample,clip,t,ratio,upright){
  const {at,length:L,limbs}=rig;
  const standing=at('L_Foot').y+L+at('Hip').y-at('L_Thigh').y;
  const running=clip==='Run forward',gait=running||clip==='Walk forward';
  const sitting=sitPhase(clip,t),seat=seatAmount(clip,t);
  const change=new Map(sample.deltas);
  const hip=at('Hip').clone();
  const cycle=4*t;
  const feet=[];
  if(gait){
    // Both campus clips have four strides. Shift weight towards the supporting
    // leg and retain a small amount of the recorded vertical motion.
    hip.x=at('Hip').x+L*(running?.013:.031)*Math.sin(2*Math.PI*(cycle+.035));
    hip.z=at('Hip').z;
    const wave=Math.cos(4*Math.PI*(cycle-(running?.10:.045)));
    const rise=running?.989-.052*wave:.979-.018*wave;
    hip.y=standing+L*(rise-1)+sample.offset.y*ratio*.08;
  }else{
    // Keep both shoes planted while the seat takes the weight. The source
    // sits far behind its ankles and folds sharply at the waist on rising.
    const leg=limbs[0],seatHeight=at('L_Foot').y+leg.shin.length()+at('Hip').y-at('L_Thigh').y;
    hip.y=lerp(standing-.004*L,seatHeight,seat);
    hip.z=at('Hip').z-L*.43*seat;
    hip.x=at('Hip').x+sample.offset.x*ratio*.55;
    if(sitting>0){
      const weight=smoothstep(sitting,0,.13);
      const lean=Math.sin(Math.PI*smoothstep(sitting,0,.93));
      for(const name of ['Hip','Pelvis','Waist','Spine01','Spine02','NeckTwist01','NeckTwist02','Head','L_Clavicle','R_Clavicle']){
        const q=change.get(name)?.clone();
        if(!q)continue;
        const head=name==='Head'||name.startsWith('Neck');
        const base=name==='Hip'||name==='Pelvis';
        const angle=base?0:(head?.16:.45)*lean;
        const pitch=2*Math.atan2(q.x*Math.sign(q.w),Math.abs(q.w));
        change.set(name,q.premultiply(rotation(X,weight*(angle-.83*pitch))));
      }
    }
  }
  for(const limb of limbs){
    const {prefix,side,thigh,shin}=limb;
    const phase=(cycle+(side===1?0:.5))%1;
    const step=gait?stepAt(running?run:walk,phase):null;
    const y=at(prefix+'Foot').y;
    const pitch=step?.pitch??0;
    const reach=pitch>0?limb.reach+.004*L:-.068*L;
    const ankle=new T.Vector3(
      at('Hip').x+side*L*(gait?(running?.068:.085):.146),
      y*Math.cos(pitch)+reach*Math.sin(pitch)+(step?.lift??0)*L,
      at('Hip').z+L*(step?step.z:side*.038-.024)
    );
    const offset=at('Pelvis').clone().sub(at('Hip')).applyQuaternion(change.get('Hip'))
      .add(at(prefix+'Thigh').clone().sub(at('Pelvis')).applyQuaternion(change.get('Pelvis')));
    // Lower the pelvis just enough to reach either support, with a soft
    // limit to avoid a straight-knee pop when transferring weight.
    const swing=running?smoothstep(phase,.23,.52)*(1-smoothstep(phase,.68,.96)):0;
    const span=(thigh.length()+shin.length())*Math.cos(degToRad(4.5+34*swing));
    const dx=ankle.x-hip.x-offset.x,dz=ankle.z-hip.z-offset.z;
    const vertical=Math.sqrt(Math.max(0,span*span-dx*dx-dz*dz))-offset.y;
    if(running&&phase>.26&&phase<.98){
      const free=smoothstep(phase,.26,.35)*(1-smoothstep(phase,.91,.98));
      ankle.y+=free*Math.max(0,hip.y-vertical-ankle.y);
    }
    const limit=ankle.y+vertical;
    const radius=(gait?.019:.005)*L;
    hip.y=Math.min(hip.y,limit)-Math.max(0,radius-Math.abs(hip.y-limit))**2/(4*radius);
    feet.push({limb,ankle,offset,pitch});
  }
  for(const {limb,ankle,offset,pitch} of feet){
    const {prefix,side,thigh,shin,shoe,upper,fore,palm,normal,upperBind,foreBind}=limb;
    const start=hip.clone().add(offset);
    const knee=hinge(start,ankle,new T.Vector3(side*(gait?.07:.13),0,1),thigh.length(),shin.length());
    const a=between(thigh,knee.clone().sub(start)),b=between(shin,ankle.clone().sub(knee));
    change.set(prefix+'Thigh',a);
    change.set(prefix+'Calf',b);
    change.set(prefix+'KneeShareBone',a.clone().slerp(b,.5));
    const yaw=clamp(side*(gait?.065:.13)-Math.atan2(shoe.x,shoe.z),-.17,.17);
    const foot=rotation(Y,yaw).multiply(rotation(X,pitch));
    change.set(prefix+'Foot',foot);
    change.set(prefix+'ToeBase',rotation(Y,yaw).multiply(rotation(X,pitch>0?pitch*.55:pitch)));

    // Calibrate T- and A-pose arms alike. Blend the hands onto the lap as
    // the body lowers, keeping the forearms clear of the sides of the torso.
    const arms=upright?.deltas??change;
    const arm=arms.get(prefix+'Upperarm').clone().multiply(upperBind);
    const elbow=arms.get(prefix+'Forearm').clone().multiply(foreBind);
    change.set(prefix+'Upperarm',arm);
    change.set(prefix+'Forearm',elbow);
    const lap=smoothstep(sitting,0,.55);
    if(lap>0){
      const shoulder=hip.clone();
      let parent='Hip';
      for(const key of ['Waist','Spine01','Spine02',prefix+'Clavicle',prefix+'Upperarm']){
        shoulder.add(at(key).clone().sub(at(parent)).applyQuaternion(change.get(parent)));
        parent=key;
      }
      const wrist=start.clone().lerp(knee,.48);
      wrist.x+=side*(.046+.12*(1-seat))*L;
      // The A-pose clothing rigs need extra clearance over the lap.
      const aPose=Math.abs(upper.y)>.5*upper.length();
      wrist.y+=(.14-(aPose?0:.034)*seat)*L;
      const bend=hinge(shoulder,wrist,new T.Vector3(side*.53,-.55,-1),upper.length(),fore.length());
      arm.slerp(between(upper,bend.clone().sub(shoulder)),lap);
      elbow.slerp(between(fore,wrist.sub(bend)),lap);
    }
    change.set(prefix+'ElbowShareBone',arm.clone().slerp(elbow,.5));
    // Define the wrist by its knuckles, not the rig-specific local axes.
    // Rotate the palm toward the thigh in a seat, toward the body in a stride.
    const direction=fore.clone().applyQuaternion(elbow).normalize();
    direction.y-=.10+.10*lap;
    direction.normalize();
    const hand=between(palm,direction);
    const inward=new T.Vector3(-side*(1-.67*lap),-.10-.90*lap,0);
    inward.addScaledVector(direction,-direction.dot(inward)).normalize();
    change.set(prefix+'Hand',hand.premultiply(between(normal.clone().applyQuaternion(hand),inward)));
  }
  return {change,hip};
}
// The donor has no digit channels. Use a gently cupped hand for locomotion
// instead of carrying the rigid bind pose through the whole cycle. Leave all
// existing authored channels, thumb pose, and already-curled fingers intact.
function relaxGaitHands(clip,tracks,dst){
  const run=clip.name==='Run forward';
  if(!run&&clip.name!=='Walk forward')return;
  const occupied=new Set(tracks.map(t=>t.name)),deg=Math.PI/180;
  for(const side of ['L','R']){
    const get=(finger,j)=>dst.get(side+'_'+finger+j);
    const wrist=dst.get(side+'_Hand'),index=get('Index',1),ring=get('Ring',1);
    if(!wrist||!index||!ring)continue;
    const lengthwise=worldP(index).lerp(worldP(ring),.5).sub(worldP(wrist)).normalize();
    const inward=lengthwise.clone().cross(worldP(index).sub(worldP(ring))).normalize()
      .multiplyScalar(side==='L'?1:-1);
    if(inward.lengthSq()<.9)continue;
    for(const [finger,amount] of [['Index',.80],['Mid',.93],['Ring',1],['Pinky',1.08]]){
      const base=get(finger,1),middle=get(finger,2),tip=get(finger,3);
      if(!base||!middle||!tip)continue;
      const a=worldP(middle).sub(worldP(base)),b=worldP(tip).sub(worldP(middle));
      if(a.lengthSq()<1e-9||b.lengthSq()<1e-9)continue;
      a.normalize();b.normalize();
      const flex=(u,v)=>Math.atan2(v.dot(inward),v.dot(lengthwise))-Math.atan2(u.dot(inward),u.dot(lengthwise));
      for(const [node,direction,existing,want,max] of [
        [base,a,flex(lengthwise,a),(run?37:12)*amount,36],
        [middle,b,flex(a,b),(run?50:18)*amount,48]
      ]){
        const name=node.uuid+'.quaternion';
        if(occupied.has(name))continue;
        const step=T.MathUtils.clamp(want*deg-existing,0,max*deg);
        if(step<2*deg)continue;
        const axis=direction.clone().cross(inward).normalize();
        if(axis.lengthSq()<.9)continue;
        axis.applyQuaternion(worldQ(node.parent).invert());
        const pose=new T.Quaternion().setFromAxisAngle(axis,step).multiply(node.quaternion).normalize().toArray();
        tracks.push(new T.QuaternionKeyframeTrack(name,[0,clip.duration],[...pose,...pose]));
      }
    }
  }
}

// Keep a single numerical path. The editor, player and offline baker consume
// it synchronously. Campus guides can pause between complete samples.
function complete(iterator){
  let step;
  do{step=iterator.next();}while(!step.done);
  return step.value;
}
export function gaitContactProfile(actor,mixer,clip){
  return complete(gaitContactSteps(actor,mixer,clip));
}
// Estimate backward support-foot speed from the clip on the scaled actor.
// Fit cadence to the observed travel speed, without translating the skeleton
// or forcing all character proportions to share a single playback rate.
export function* gaitContactSteps(actor,mixer,clip){
  if(!clip||!(clip.duration>0))return null;
  const feet=['L','R'].map(side=>[actor.getObjectByName(side+'_Foot'),actor.getObjectByName(side+'_ToeBase')]);
  if(feet.some(pair=>pair.some(node=>!node)))return null;
  const N=Math.max(48,Math.ceil(clip.duration*30)),dt=clip.duration/N;
  const sampleAction=mixer.clipAction(clip).reset().setLoop(T.LoopOnce,1);sampleAction.clampWhenFinished=true;sampleAction.play();
  const samples=[];
  const worldInverse=worldQ(actor.parent).invert();
  const v=new T.Vector3();
  try{
    for(let i=0;i<N;i++){
      mixer.setTime(i*dt);
      actor.updateWorldMatrix(true,true);
      samples.push(feet.map(([foot,toe])=>{
        const p=worldP(foot).lerp(worldP(toe),.65);
        return v.copy(p).applyQuaternion(worldInverse).clone();
      }));
      if(i%4===3)yield;
    }
  }finally{
    mixer.stopAllAction();mixer.uncacheAction(clip);mixer.setTime(0);
  }
  const tight=clip.name==='Run forward'?.135:.115;
  const spans=[0,1].map(j=>{
    const ys=samples.map(s=>s[j].y);
    const sorted=ys.slice().sort((a,b)=>a-b);
    return [sorted[Math.floor(.04*N)],sorted[Math.floor(.91*N)]];
  });
  const velocities=[];
  for(let i=0;i<N;i++){
    const j=samples[i][0].y<=samples[i][1].y?0:1;
    const [low,high]=spans[j];
    if(samples[i][j].y>low+Math.max(.006,(high-low)*tight))continue;
    const a=samples[(i+N-2)%N][j],b=samples[(i+2)%N][j];
    const speed=(a.z-b.z)/(4*dt);
    if(speed>.055&&Number.isFinite(speed))velocities.push(speed);
  }
  if(velocities.length<N*.10)return null;
  velocities.sort((a,b)=>a-b);
  const clean=velocities.slice(Math.floor(velocities.length*.08),Math.ceil(velocities.length*.92));
  const sum=clean.reduce((a,b)=>a+b,0),sumSq=clean.reduce((a,b)=>a+b*b,0);
  return {forwardPerCycleSecond:sumSq/sum, contacts:clean};
}
export function gaitPlaybackRate(speed,profile){
  return Number.isFinite(speed)&&profile?.forwardPerCycleSecond>.05
    ?T.MathUtils.clamp(speed/profile.forwardPerCycleSecond,.62,1.62):1;
}

export function makeActorClips(sourceRoot,targetRoot,animations,options={}){
  return complete(actorClipSteps(sourceRoot,targetRoot,animations,options));
}
export function* actorClipSteps(sourceRoot,targetRoot,animations,{exactBind=false}={}){
  const src=sceneIndex(sourceRoot),dst=sceneIndex(targetRoot);
  if(essential.some(name=>!src.has(name)||!dst.has(name)))return [];
  yield;
  const rig=yield* characterRig(targetRoot,dst,src);
  const ratio=rig.length/legLength(src);
  if(!(ratio>0&&Number.isFinite(ratio)))return [];
  yield;
  const idle=exactBind&&animations.find(clip=>clip.name==='Idle');
  const idlePose=idle?(yield* sourceFrames(sourceRoot,src,idle)).poses[0]:null;
  const result=[];
  for(const clip of animations){
    if(!actions.has(clip.name)||!(clip.duration>0))continue;
    const {times,poses}=yield* sourceFrames(sourceRoot,src,clip);
    if(essential.some(name=>!/(Index|Ring)1$/.test(name)&&!poses[0].deltas.has(name)))continue;
    const tracks=[],channels=[];
    for(const track of clip.tracks){
      const {nodeName,propertyName}=T.PropertyBinding.parseTrackName(track.name);
      const target=dst.get(nodeName);
      if(!target||!src.has(nodeName))continue;
      const name=target.uuid+'.'+propertyName;
      if(nodeName.startsWith('DKU')&&!exactBind)continue;
      if(nodeName.startsWith('DKU')&&propertyName==='scale'){
        const garment=track.clone();
        garment.name=name;
        if(nodeName==='DKU_Skirt_Back'){
          for(const [i,time] of garment.times.entries()){
            // Gather the rear fabric behind the calves as the knees bend.
            const gather=seatAmount(clip.name,time/clip.duration);
            garment.values[3*i]*=1-.70*gather;
            garment.values[3*i+1]*=1-.50*gather;
          }
        }
        tracks.push(garment);
      }else if(propertyName==='quaternion'){
        const values=new Float32Array(times.length*4);
        const parent=target.parent.name;
        const inverse=rig.rest.get(parent).q.clone().invert();
        channels.push({nodeName,parent,inverse,bind:rig.rest.get(nodeName).q,values});
        tracks.push(new T.QuaternionKeyframeTrack(name,times,values));
      }
    }
    const positions=new Float32Array(times.length*3);
    const q=new T.Quaternion(),previous=new T.Quaternion();
    const upright=clip.name==='Sit down'?poses[0]:clip.name==='Stand up'?poses.at(-1):null;
    for(const [i,sample] of poses.entries()){
      if(i%2===0)yield;
      const t=i/(poses.length-1);
      const {change,hip}=solvePose(rig,sample,clip.name,t,ratio,upright);
      if(exactBind&&upright){
        // Retiming the knees also retimes the skirt. Retain both authored
        // endpoints and allow a little extra room over the rising knee.
        const seated=clip.name==='Sit down'?poses.at(-1):poses[0];
        const seat=seatAmount(clip.name,t);
        for(const key of ['DKU_Skirt_Front','DKU_Skirt_Back','DKU_Skirt_Front_Hem']){
          const amount=seat+(key==='DKU_Skirt_Front'?.11:0)*Math.sin(Math.PI*seat);
          const start=(idlePose??upright).deltas.get(key),end=seated.deltas.get(key);
          if(start&&end)change.set(key,start.clone().slerp(end,amount));
        }
      }
      if(exactBind)liftHem(change,seatAmount(clip.name,t));
      hip.sub(rig.at('Hip')).applyQuaternion(rig.frame).applyMatrix3(rig.toLocal).add(rig.hip.position).toArray(positions,i*3);
      for(const {nodeName,parent,inverse,bind,values} of channels){
        // Undo the corrected parent before writing a local quaternion.
        q.identity();
        if(change.has(parent))q.copy(change.get(parent)).invert();
        q.premultiply(inverse).multiply(change.get(nodeName)).multiply(bind).normalize();
        if(i&&q.dot(previous.fromArray(values,i*4-4))<0)q.set(-q.x,-q.y,-q.z,-q.w);
        q.toArray(values,i*4);
      }
    }
    tracks.push(new T.VectorKeyframeTrack(rig.hip.uuid+'.position',times,positions));
    relaxGaitHands(clip,tracks,dst);
    if(tracks.some(track=>!track.values.every(Number.isFinite)))continue;
    result.push(new T.AnimationClip(clip.name,clip.duration,tracks));
    yield;
  }
  return result;
}
