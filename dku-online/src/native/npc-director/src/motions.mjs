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

export function makeActorClips(sourceRoot,targetRoot,animations,{exactBind=false}={}){
  const src=sceneIndex(sourceRoot),dst=sceneIndex(targetRoot);
  if(essential.some(name=>!src.has(name)||!dst.has(name)))return [];
  const ratio=legLength(dst)/legLength(src);
  if(!(ratio>0&&Number.isFinite(ratio)))return [];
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
    return tracks.length?[new T.AnimationClip(clip.name,clip.duration,tracks)]:[];
  });
}
