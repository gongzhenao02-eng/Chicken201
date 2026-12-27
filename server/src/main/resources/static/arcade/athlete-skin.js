// Bind a fresh, skin-aware clone in its rest pose. No loader, external assets or executable packs.
import * as T from '/vendor/three.module.js'

const clean=name=>name.toLowerCase().replace(/^.*:/,'').replace(/^mixamorig\d*/,'').replace(/[^a-z0-9]/g,'')
const down=new T.Vector3(0,-1,0)
const footprint=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
const contact=new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 vertexShader:`varying vec2 pos;
 void main(){
  pos=2.*uv-1.;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`,
 fragmentShader:`varying vec2 pos;
 void main(){
  float fade=max(0.,1.-dot(pos,pos));
  gl_FragColor=vec4(.018,.05,.105,.53*fade*fade);
  #include <colorspace_fragment>
 }`
})
export function attachAthlete(actor,aliases,{model,map={},yaw=0,height=1.96,sole=0,soles,body}){
 const bones=new Map(),links=[]
 const {root,rig}=actor
 model.traverse(b=>{if(b.isBone)bones.set(b.name,b)})
 const named=new Map([...bones].map(([name,b])=>[clean(name),b]))
 const find=key=>map[key]?bones.get(map[key]):aliases[key]?.map(n=>named.get(n)).find(Boolean)
 const wrapper=new T.Group()
 wrapper.rotation.y=yaw;wrapper.add(model);wrapper.updateMatrixWorld(true)
 const position=node=>node.getWorldPosition(new T.Vector3())
 const hips=find('hips'),head=find('head')
 const add=(key,source,next)=>{
  const bone=find(key)
  if(!bone&&['spine','chest','neck'].includes(key))return
  if(!bone||next&&!find(next))throw Error('Missing humanoid bone '+key+' / '+(next||''))
  let depth=0
  for(let n=bone;n;n=n.parent)depth++
  const bind=bone.getWorldQuaternion(new T.Quaternion())
  if(next){
   const dir=position(find(next)).sub(position(bone))
   if(dir.length()<1e-6)throw Error('Zero-length segment '+key)
   bind.premultiply(new T.Quaternion().setFromUnitVectors(dir.normalize(),down))
  }
  links.push({source,bone,bind,depth})
 }
 add('hips',rig.pivot);add('spine',rig.body);add('chest',rig.body)
 add('neck',rig.hat);add('head',rig.hat)
 for(const l of rig.limbs){
  const prefix=l.side<0?'left':'right'
  add(prefix+'UpperArm',l.arm,prefix+'LowerArm')
  add(prefix+'LowerArm',l.hand,prefix+'Hand')
  add(prefix+'Hand',l.hand)
  add(prefix+'UpperLeg',l.thigh,prefix+'LowerLeg')
  add(prefix+'LowerLeg',l.shin,prefix+'Foot')
  add(prefix+'Foot',l.shoe)
 }
 if(new Set(links.map(l=>l.bone)).size!==links.length)throw Error('Duplicate humanoid bone')
 links.sort((a,b)=>a.depth-b.depth)
 const pelvis=position(hips),span=position(head).y-sole
 if(!(span>0&&pelvis.y>sole&&height>0))throw Error('Invalid humanoid rest pose')
 const scale=height*.88/span
 wrapper.scale.setScalar(scale)
 wrapper.position.set(-pelvis.x,-sole,-pelvis.z).multiplyScalar(scale)
 const base=(pelvis.y-sole)*scale,neutral=wrapper.position.y
 if(rig.kit)for(const limb of rig.limbs){
  const key=limb.side<0?'left':'right'
  limb.elbow=find(key+'LowerArm')
  limb.ankle=find(key+'Foot')
  limb.femur=position(find(key+'UpperLeg')).distanceTo(position(find(key+'LowerLeg')))
  limb.tibia=position(find(key+'LowerLeg')).distanceTo(position(find(key+'Foot')))
 }
 root.add(wrapper);rig.pivot.visible=!!rig.kit
 // Draw the pair in one batch. Reuse the animated ankle sockets so that
 // crouching, leaning or retargeting never detaches a print from its shoe.
 const feet=rig.kit&&rig.limbs[0].cuff?new T.InstancedMesh(footprint,contact,2):null
 const basis=new T.Matrix4()
 if(feet){feet.frustumCulled=false;root.add(feet)}
 const inv=new T.Quaternion(),src=new T.Quaternion(),parent=new T.Quaternion(),target=new T.Vector3()
 return ()=>{
  wrapper.position.y=neutral
  root.updateWorldMatrix(true,true)
  root.getWorldQuaternion(inv).invert()
  const upright=target.set(0,1,0).applyQuaternion(rig.pivot.quaternion).y
  target.copy(rig.pivot.position)
  target.y+=(base-.625)*T.MathUtils.smoothstep(upright,.2,.98)
  hips.position.copy(hips.parent.worldToLocal(root.localToWorld(target)))
  for(const {bone,source,bind} of links){
   // Ignore squash and stretch of the placeholder mesh when following its joint rotations.
   src.identity()
   for(let node=source;node!==root;node=node.parent)src.premultiply(node.quaternion)
   bone.parent.getWorldQuaternion(parent).premultiply(inv)
   bone.quaternion.copy(parent).invert().multiply(src).multiply(bind).normalize()
   bone.updateWorldMatrix(false,false)
  }
  if(!rig.kit)return
  // Match the actual skinned sole, including toe and calf blends. The correction
  // follows the skin and all clothing sockets, without moving the network root.
  let correction=rig.floor
  rig.surface=rig.floor
  if(soles&&body&&rig.plant>0){
   root.updateMatrixWorld(true)
   const active=rig.tops.length>0
   if(active)correction=0
   let bottom=Infinity,lowest=Infinity
   for(const i of soles){
    body.getVertexPosition(i,target).applyMatrix4(body.matrixWorld)
    lowest=Math.min(lowest,target.y)
    bottom=Math.min(bottom,target.y-(active?rig.localLevel(rig.tops,target):0))
   }
   if(active)rig.surface=lowest-bottom
   correction+=rig.plant*(rig.lift+.0015+root.matrixWorld.elements[13]-bottom)
  }
  wrapper.position.y+=correction
  rig.pivot.position.y+=correction
  for(const l of rig.limbs)if(l.cuff){
   l.elbow.getWorldPosition(target)
   l.hand.position.copy(l.arm.worldToLocal(target))
   l.ankle.getWorldPosition(target)
   root.worldToLocal(target)
   const weight=1-T.MathUtils.smoothstep(target.y-rig.surface,.105,.285)
   feet.setMatrixAt(l.side<0?0:1,basis.makeScale(.38*weight,1,.56*weight)
    .setPosition(target.x,rig.surface+.005,target.z-.058))
  }
  if(feet)feet.instanceMatrix.needsUpdate=true
 }
}
