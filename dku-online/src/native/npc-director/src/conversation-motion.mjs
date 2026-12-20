import * as T from 'three';
export const gestureNames=['greet','guide','info','reminder','listen','talk'];
const beats={greet:'greet',guide:'guide',info:'info',reminder:'reminder'};
const rad=Math.PI/180;
function sample(track,t,out){
 let i=1;while(i<track.length-1&&t>track[i][0])i++;
 const a=track[i-1],b=track[i],u=Math.max(0,Math.min(1,(t-a[0])/Math.max(.001,b[0]-a[0])));
 const f=u*u*(3-2*u);
 return out.set((a[1]+(b[1]-a[1])*f)*rad,(a[2]+(b[2]-a[2])*f)*rad,(a[3]+(b[3]-a[3])*f)*rad);
}
export function createConversationState(data){
 let one=null,t=0,voice=false,engaged=false,phase='',phaseTime=0,beat=0;
 const gestures=data.gestures;
 return {
  begin(intent){ if(!beats[intent])return;engaged=true;one=beats[intent];t=0;beat=0;voice=false; },
  speaking(on){voice=!!on;if(on)engaged=true;},
  emphasis(){if(voice)beat=1;},
  listen(){engaged=true;one=null;voice=false;},
  close(){engaged=false;voice=false;one=null;beat=0;},
  step(dt){
   dt=Math.min(.1,Math.max(0,Number(dt)||0));beat=Math.max(0,beat-dt*4);
   if(one){t+=dt;if(t>=gestures[one].duration)one=null;}
   const current=one||(voice?'talk':engaged?'listen':'');
   if(current!==phase){phase=current;phaseTime=0}else phaseTime+=dt;
   return {name:phase,time:one?t:phaseTime,beat:voice?beat:0};
  }
 };
}

// Call restore before AnimationMixer.update and apply after it. Materials, root motion,
// and feet are never changed. The actor's axes are +Z forward and +Y up at reference.
export function createConversationLayer({actor,rigRoot,reference,data,mascot=false}){
 const state=createConversationState(data),nodes=new Map(),current=new Map(),backups=new Map();
 const needed=new Set(Object.values(data.gestures).flatMap(g=>Object.keys(g.keys)));
 rigRoot.traverse(o=>{if(o.isBone&&needed.has(o.name))nodes.set(o.name,o)});
 if(mascot)nodes.set('Head',actor);
 const qFrame=new T.Quaternion(),qPar=new T.Quaternion(),qDelta=new T.Quaternion(),qLocal=new T.Quaternion(),
       euler=new T.Euler(0,0,0,'XYZ'),raw=new T.Vector3(),invFrame=new T.Quaternion();
 const wrists=['R','L'].map(side=>({
  hand:rigRoot.getObjectByName(side+'_Hand'),elbow:rigRoot.getObjectByName(side+'_Forearm'),
  index:rigRoot.getObjectByName(side+'_Index1'),ring:rigRoot.getObjectByName(side+'_Ring1'),
 })).filter(j=>j.hand&&j.elbow&&j.index&&j.ring);
 const poseA=new T.Vector3(),poseB=new T.Vector3(),poseC=new T.Vector3(),poseD=new T.Vector3(),worldSwing=new T.Quaternion();
 const flexMax=Math.max(15,Math.min(40,Number(data.wristFlexDegrees)||26))*rad;
 let listeningWristWeight=0;
 function alignWrists(weight=1){
   for(const w of wrists){
    w.hand.getWorldPosition(poseA);w.elbow.getWorldPosition(poseB);
    poseB.subVectors(poseA,poseB).normalize();
    w.index.getWorldPosition(poseC);w.ring.getWorldPosition(poseD);
    poseC.add(poseD).multiplyScalar(.5).sub(poseA).normalize();
    const bend=poseC.angleTo(poseB);
    if(bend<=flexMax||!Number.isFinite(bend))continue;
    // Correct only the excess palm bend. Preserve forearm twist and the finger pose.
    worldSwing.setFromUnitVectors(poseC,poseB);
    qDelta.identity().slerp(worldSwing,weight*(1-flexMax/bend));
    w.hand.parent.getWorldQuaternion(qPar);
    qLocal.copy(qPar).invert().multiply(qDelta).multiply(qPar);
    if(!backups.has(w.hand))backups.set(w.hand,w.hand.quaternion.clone());
    w.hand.quaternion.premultiply(qLocal).normalize();
   }
 }
 const arm=nodes.get('R_Upperarm'),hip=rigRoot.getObjectByName('Hip');
 const handed=arm&&hip&&reference.worldToLocal(arm.getWorldPosition(new T.Vector3())).x>reference.worldToLocal(hip.getWorldPosition(new T.Vector3())).x? -1:1;
 function restore(){for(const [node,q]of backups)node.quaternion.copy(q);backups.clear()}
 function apply(dt,reduced=false,amount=1){
  const {name,time,beat}=state.step(dt),spec=data.gestures[name];
  const timeIn=spec?.loop? time%spec.duration : time;
  reference.getWorldQuaternion(qFrame);invFrame.copy(qFrame).invert();
  const a=1-Math.exp(-Math.max(0,dt)*21);
  for(const [key,node]of nodes){
   const goal=spec?.keys[key];raw.set(0,0,0);
   if(goal&&!reduced){
    sample(goal,timeIn,raw);if(key==='Head')raw.x+=rad*1.8*beat;
    if(/^[RL]_/.test(key)){raw.y*=handed;raw.z*=handed}
    raw.multiplyScalar(amount*(mascot?.55:1));
   }
   let v=current.get(node);if(!v){v=new T.Vector3();current.set(node,v);}
   if(reduced)v.set(0,0,0);else v.lerp(raw,a);
   if(v.lengthSq()<1e-9)continue;
   backups.set(node,node.quaternion.clone());
   if(node.parent)node.parent.getWorldQuaternion(qPar);else qPar.identity();
   euler.set(v.x,v.y,v.z,'XYZ');qDelta.setFromEuler(euler);
   qLocal.copy(qPar).invert().multiply(qFrame).multiply(qDelta).multiply(invFrame).multiply(qPar);
   node.quaternion.premultiply(qLocal).normalize();
  }
  // Listen previously bypassed wrist support. Ease it in and out so starting
  // or leaving a conversation does not snap the hands to another pose.
  listeningWristWeight=reduced?0:T.MathUtils.lerp(listeningWristWeight,name==='listen'?1:0,a);
  if(!reduced&&amount>0){
    if(['greet','guide','info','reminder','talk'].includes(name))alignWrists();
    else if(listeningWristWeight>.001)alignWrists(listeningWristWeight);
  }
  return name;
 }
 return {...state,restore,apply,supported:nodes.size};
}
