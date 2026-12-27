import {uniform} from './uniform.js'
// Only reads the single embedded GLB emitted by tools/arcade/athlete.mjs.
// Share immutable geometry and texture. Each runner has an independent 78-bone palette.
import * as T from '/vendor/three.module.js'
const map={"hips":"Hip","head":"Head","neck":"NeckTwist01","spine":"Waist","chest":"Spine02","leftUpperArm":"L_Upperarm","leftLowerArm":"L_Forearm","leftHand":"L_Hand","leftUpperLeg":"L_Thigh","leftLowerLeg":"L_Calf","leftFoot":"L_Foot","rightUpperArm":"R_Upperarm","rightLowerArm":"R_Forearm","rightHand":"R_Hand","rightUpperLeg":"R_Thigh","rightLowerLeg":"R_Calf","rightFoot":"R_Foot"}
const presets=['campus-event','hoodie-and-jeans','smart-casual']
export async function campusAthlete(signal){
 const models=await Promise.all(presets.map(name=>load(name,signal)))
 const factory=(p,game,color)=>models[p.slot%models.length](p,game,color)
 factory.dispose=()=>models.forEach(m=>m.dispose())
 return factory
}
async function load(name,signal){
 const response=await fetch('/arcade/'+name+'.glb.gz',{signal,cache:'force-cache'})
 if(!response.ok)throw Error('校园运动员模型未安装')
 const bin=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const header=new DataView(bin),end=20+header.getUint32(12,true)
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bin,20,end-20)))
 function raw(id){
  const v=doc.bufferViews[id]
  return new Uint8Array(bin,end+8+v.byteOffset,v.byteLength)
 }
 function attr(id){
  const a=doc.accessors[id],v=raw(a.bufferView),width={VEC3:3,VEC2:2,VEC4:4,SCALAR:1,MAT4:16}[a.type]
  const ArrayType={5126:Float32Array,5121:Uint8Array,5123:Uint16Array}[a.componentType]
  return new T.BufferAttribute(new ArrayType(bin,v.byteOffset+(a.byteOffset||0),width*a.count),width,!!a.normalized)
 }
 const mesh=doc.meshes[0].primitives[0],geo=new T.BufferGeometry()
 for(const [name,semantic] of Object.entries({position:'POSITION',normal:'NORMAL',uv:'TEXCOORD_0',skinIndex:'JOINTS_0',skinWeight:'WEIGHTS_0'}))
  geo.setAttribute(name,attr(mesh.attributes[semantic]))
 geo.setIndex(attr(mesh.indices))
 const image=doc.images[0]
 const bitmap=await createImageBitmap(new Blob([raw(image.bufferView)],{type:image.mimeType}),{colorSpaceConversion:'none'})
 const texture=new T.Texture(bitmap)
 texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;texture.needsUpdate=true
 const skin=doc.skins[0],ibm=attr(skin.inverseBindMatrices).array
 const inverses=skin.joints.map((_,i)=>new T.Matrix4().fromArray(ibm,i*16))
 // Keep the skinned sole strip and toe/heel extrema once per shared preset.
 const soles=[]
 for(let i=0;i<geo.attributes.position.count;i++)if(geo.attributes.position.getY(i)<.014)soles.push(i)
 for(const i of doc.asset.extras.probes){
  const h=geo.attributes.position.getY(i)
  if(h>=.014&&h<.1)soles.push(i)
 }
 const materials=new Map()
 function factory(p,game,color='ff8040'){
  const key=game+color
  if(!materials.has(key)){
   const suit=game==='orbit'
   const mat=new T.MeshStandardMaterial({map:texture,roughness:suit?.39:.73,metalness:suit?.13:0})
   uniform(mat,suit,color)
   materials.set(key,mat)
  }
  const model=new T.Group()
  const nodes=doc.nodes.map(n=>{
   const node=new T.Bone()
   node.name=n.name
   if(n.translation)node.position.fromArray(n.translation)
   if(n.rotation)node.quaternion.fromArray(n.rotation)
   if(n.scale)node.scale.fromArray(n.scale)
   return node
  })
  for(const id of skin.joints)for(const child of doc.nodes[id].children||[])nodes[id].add(nodes[child])
  for(const id of skin.joints)if(!nodes[id].parent)model.add(nodes[id])
  const body=new T.SkinnedMesh(geo,materials.get(key))
  body.bind(new T.Skeleton(skin.joints.map(i=>nodes[i]),inverses),new T.Matrix4())
  body.castShadow=body.receiveShadow=true;body.frustumCulled=false
  model.add(body)
  return {model,soles,body,yaw:Math.PI/2,height:game==='rush'?1.88:1.87*({ 'campus-event':.8613,'hoodie-and-jeans':.877,'smart-casual':.8809 }[name])/.88,map}
 }
 factory.dispose=()=>{geo.dispose();materials.forEach(m=>m.dispose());texture.dispose();bitmap.close()}
 return factory
}
