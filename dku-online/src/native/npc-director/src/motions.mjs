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
const essential=['Hip','Pelvis','Head','L_Thigh','L_Calf','L_Foot','R_Thigh','R_Calf','R_Foot','L_Upperarm','L_Forearm','R_Upperarm','R_Forearm'];

// A shared animation transfers changes about the source's bind pose. A nearly
// horizontal T-pose target needs its neutral arm directions aligned first,
// otherwise a low-arm donor walk still plays with the target's arms raised.
function armCalibration(src,dst){
  const alignments=new Map();
  const axial=(nodes,from,to)=>worldP(nodes.get(to)).sub(worldP(nodes.get(from)));
  const down=v=>-v.y/v.length();
  for(const side of ['L','R']){
    const upper=side+'_Upperarm', fore=side+'_Forearm', hand=side+'_Hand',
      index=side+'_Index1',ring=side+'_Ring1';
    if(![upper,fore,hand].every(n=>src.has(n)&&dst.has(n)))continue;
    const s= axial(src,upper,fore), d=axial(dst,upper,fore);
    if(!(s.lengthSq()>1e-10&&d.lengthSq()>1e-10&&down(s)>.65&&down(d)<.36&&down(s)-down(d)>.45))continue;
    const fallbackFor=(from,to)=>new T.Quaternion().setFromUnitVectors(
      axial(dst,from,to).normalize(),axial(src,from,to).normalize());
    const pairs=[
      [upper,fallbackFor(upper,fore)],
      [fore,fallbackFor(fore,hand)]
    ];
    if([index,ring].every(n=>src.has(n)&&dst.has(n))){
      // Build a palm frame from knuckles rather than interpreting different
      // local wrist bind quaternions as a visible wrist twist.
      const palmFrame=(nodes)=>{
        const i=worldP(nodes.get(index)),r=worldP(nodes.get(ring));
        const x=i.clone().add(r).multiplyScalar(.5).sub(worldP(nodes.get(hand))).normalize();
        const y=i.sub(r).addScaledVector(x,-i.dot(x)).normalize(),z=x.clone().cross(y);
        if(z.lengthSq()<.9)return null;
        return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
      };
      const sPalm=palmFrame(src),dPalm=palmFrame(dst);
      pairs.push([hand,sPalm&&dPalm?sPalm.multiply(dPalm.invert()):pairs[1][1].clone()]);
    }else pairs.push([hand,pairs[1][1].clone()]);
    for(const [name,alignment] of pairs){
      alignments.set(name,{
        fromRest:worldQ(src.get(name)).invert(),
        toRest:alignment.multiply(worldQ(dst.get(name)))
      });
    }
  }
  return alignments;
}
function applyArmCalibration(clip,tracks,src,dst,calibration){
  if(!calibration.size)return;
  const sourceTracks=new Map(),targetTracks=new Map(),targetSlots=new Map();
  for(const t of clip.tracks){
    const binding=T.PropertyBinding.parseTrackName(t.name);
    if(binding.propertyName==='quaternion'&&src.has(binding.nodeName))
      sourceTracks.set(src.get(binding.nodeName),t.createInterpolant());
  }
  const byUUID=new Map([...dst.values()].map(node=>[node.uuid,node]));
  for(const [index,t] of tracks.entries()){
    const binding=T.PropertyBinding.parseTrackName(t.name),node=byUUID.get(binding.nodeName);
    if(binding.propertyName==='quaternion'&&node){
      targetTracks.set(node,t.createInterpolant());
      targetSlots.set(node,index);
    }
  }
  const calibrated=[...calibration].filter(([name])=>
    sourceTracks.has(src.get(name))&&targetSlots.has(dst.get(name)));
  if(!calibrated.length)return;
  const calibrationsByTarget=new Map(calibrated.map(([name,c])=>[dst.get(name),{...c,source:src.get(name)}]));
  const worldAt=(node,time,baseTracks,memo,otherWorld)=>{
    if(!node)return new T.Quaternion();
    if(memo.has(node))return memo.get(node);
    const c=otherWorld&&calibrationsByTarget.get(node);
    let q;
    if(c){
      q=worldAt(c.source,time,sourceTracks,otherWorld,null).clone().multiply(c.fromRest).multiply(c.toRest);
    }else{
      const local=baseTracks.get(node);
      q=worldAt(node.parent,time,baseTracks,memo,otherWorld).clone().multiply(
        local?new T.Quaternion().fromArray(local.evaluate(time)):node.quaternion);
    }
    memo.set(node,q);
    return q;
  };
  // Sample both the existing animated parents and the anatomically aligned
  // donor at the same times, then convert the target arm back into local space.
  const count=Math.ceil(clip.duration*60);
  if(!(count>0))return;
  const ts=Float32Array.from({length:count+1},(_,i)=>i*clip.duration/count);
  const channels=calibrated.map(([name])=>({node:dst.get(name),values:new Float32Array(ts.length*4)}));
  for(const [i,t] of ts.entries()){
    const sourceMemo=new Map(),targetMemo=new Map();
    for(const {node,values} of channels){
      const q=worldAt(node.parent,t,targetTracks,targetMemo,sourceMemo).clone().invert().multiply(
        worldAt(node,t,targetTracks,targetMemo,sourceMemo)).normalize();
      if(i&&q.dot(new T.Quaternion().fromArray(values,(i-1)*4))<0)q.set(-q.x,-q.y,-q.z,-q.w);
      q.toArray(values,i*4);
    }
  }
  if(channels.some(({values})=>!values.every(Number.isFinite)))return;
  for(const {node,values} of channels){
    const slot=targetSlots.get(node);
    tracks[slot]=new T.QuaternionKeyframeTrack(tracks[slot].name,ts,values);
  }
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
    for(const [finger,amount] of [['Index',.80],['Middle',.93],['Ring',1],['Pinky',1.08]]){
      const base=get(finger,1),middle=get(finger,2),tip=get(finger,3);
      if(!base||!middle||!tip)continue;
      const a=worldP(middle).sub(worldP(base)),b=worldP(tip).sub(worldP(middle));
      if(a.lengthSq()<1e-9||b.lengthSq()<1e-9)continue;
      a.normalize();b.normalize();
      const flex=(u,v)=>Math.atan2(v.dot(inward),v.dot(lengthwise))-Math.atan2(u.dot(inward),u.dot(lengthwise));
      for(const [node,direction,existing,want,max] of [
        [base,a,flex(lengthwise,a),(run?16:9)*amount,14],
        [middle,b,flex(a,b),(run?24:14)*amount,21]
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

// Estimate backward support-foot speed from the clip on the scaled actor.
// Fit cadence to the observed travel speed, without translating the skeleton
// or forcing all character proportions to share a single playback rate.
export function gaitContactProfile(actor,mixer,clip){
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

export function makeActorClips(sourceRoot,targetRoot,animations,{exactBind=false}={}){
  const src=sceneIndex(sourceRoot),dst=sceneIndex(targetRoot);
  if(essential.some(name=>!src.has(name)||!dst.has(name)))return [];
  const ratio=legLength(dst)/legLength(src);
  if(!(ratio>0&&Number.isFinite(ratio)))return [];
  const calibration=exactBind?new Map():armCalibration(src,dst);
  const matched = new Map();
  const q=new T.Quaternion(),delta=new T.Vector3();
  return animations.filter(clip=>actions.has(clip.name)).flatMap(clip=>{
    const tracks=[];
    for(const track of clip.tracks){
      const {nodeName,propertyName}=T.PropertyBinding.parseTrackName(track.name);
      const source=src.get(nodeName),target=dst.get(nodeName);
      if(!source||!target||!['quaternion','position','scale'].includes(propertyName))continue;
      // Garment-specific channels belong to the donor. Do not deform a different outfit.
      if(nodeName.startsWith('DKU')&&!exactBind)continue;
      let m=matched.get(nodeName);
      if(!m){
        const change=worldQ(target.parent).invert().multiply(worldQ(source.parent));
        m={change, inverse:change.clone().invert(), restInverse:source.quaternion.clone().invert(),
          from:source.position.clone(),to:target.position.clone(), destRest:target.quaternion.clone()};
        matched.set(nodeName,m);
      }
      const copied=track.clone();
      copied.name=target.uuid+'.'+propertyName;
      const v=copied.values,stride=copied.getValueSize();
      if(exactBind&&propertyName!=='position'){tracks.push(copied);continue;}
      if(propertyName==='quaternion'&&stride===4){
        for(let i=0;i<v.length;i+=4){
          q.fromArray(v,i).multiply(m.restInverse).premultiply(m.change).multiply(m.inverse).multiply(m.destRest).normalize().toArray(v,i);
        }
      }else if(propertyName==='position'&&stride===3&&nodeName==='Hip'){
        // Convert hip displacement through parent scale/rotation and character leg length.
        const srcMat=source.parent?.matrixWorld.clone()??new T.Matrix4();
        const dstMat=(target.parent?.matrixWorld.clone()??new T.Matrix4()).invert();
        const srcBasis=new T.Matrix3().setFromMatrix4(srcMat),dstBasis=new T.Matrix3().setFromMatrix4(dstMat);
        for(let i=0;i<v.length;i+=3){
          delta.fromArray(v,i).sub(m.from).applyMatrix3(srcBasis).multiplyScalar(ratio);
          if(clip.name==='Walk forward'||clip.name==='Run forward'){delta.x=0;delta.z=0;}
          delta.applyMatrix3(dstBasis).add(m.to).toArray(v,i);
        }
      }else continue;
      if(!v.every(Number.isFinite))return [];
      tracks.push(copied);
    }
    applyArmCalibration(clip,tracks,src,dst,calibration);
    if(!exactBind)relaxGaitHands(clip,tracks,dst);
    return tracks.length?[new T.AnimationClip(clip.name,clip.duration,tracks)]:[];
  });
}
