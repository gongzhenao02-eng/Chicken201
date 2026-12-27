// Package the existing campus mesh once for both clients. No rig or track reduction.
import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
import {createRequire} from 'node:module'
import * as T from '../../dku-online/vendor/three.module.js'
const sharp=createRequire(import.meta.url)('sharp')
for(const name of ['campus-event','hoodie-and-jeans','smart-casual']){
const src=fs.readFileSync((process.argv[2]||'build/native/npc-decoded/models')+'/'+name+'.glb')
const end=20+src.readUInt32LE(12),doc=JSON.parse(src.subarray(20,end))
const data=src.subarray(end+8)
const nodes=doc.nodes.map(n=>{
 const obj=new T.Object3D()
 obj.name=n.name
 if(n.translation)obj.position.fromArray(n.translation)
 if(n.rotation)obj.quaternion.fromArray(n.rotation)
 if(n.scale)obj.scale.fromArray(n.scale)
 return obj
})
doc.nodes.forEach((n,i)=>n.children?.forEach(c=>nodes[i].add(nodes[c])))
const root=new T.Group()
root.rotation.y=Math.PI/2
root.add(nodes[doc.scenes[0].nodes[0]])
root.updateMatrixWorld(true)
for(const o of nodes)if(/^(Head|Hip|Pelvis|L_(Foot|ToeBase|Upperarm|Forearm|Thigh|Calf|Hand|Index1))$/.test(o.name))console.log(o.name,o.getWorldPosition(new T.Vector3()).toArray().map(v=>+v.toFixed(4)))
const blocks=[]
let size=0
for(const [i,view] of doc.bufferViews.entries()){
 let bytes=Buffer.from(data.subarray(view.byteOffset,view.byteOffset+view.byteLength))
 if(i===0)bytes=await sharp(bytes).resize(512,512,{fit:'inside'}).jpeg({quality:82,mozjpeg:true}).toBuffer()
 if(i===2)bytes=Buffer.alloc(4)
 // Restrict UV/position and normal precision to the source mesh's useful resolution.
 const precision=({1:8192,3:4096,8:128})[i]
 if(precision)for(let k=0;k<bytes.length;k+=4)bytes.writeFloatLE(Math.round(bytes.readFloatLE(k)*precision)/precision,k)
 view.byteOffset=size;view.byteLength=bytes.length
 blocks.push(bytes,Buffer.alloc(-bytes.length&3));size+=(bytes.length+3)&~3
}
for(const field of ['min','max'])doc.accessors[0][field]=doc.accessors[0][field].map(v=>Math.round(v*8192)/8192)
// Select support vertices from each weighted region. Includes toe tips, heel,
 // sleeves and the back of the head, even where the collision proxy is smaller.
const points=blocks[2],joints=blocks[8],weights=blocks[10],extrema=new Map()
for(let i=0;i<doc.accessors[0].count;i++){
 const offset=i*12
 let index=4*i
 for(let k=1;k<4;k++)if(weights[4*i+k]>weights[index])index=4*i+k
 for(let d=0;d<27;d++){
  const x=d%3-1,y=Math.floor(d/3)%3-1,z=Math.floor(d/9)-1
  if(x===0&&y===0&&z===0)continue
  const score=points.readFloatLE(offset)*x+points.readFloatLE(offset+4)*y+points.readFloatLE(offset+8)*z
  const key=joints[index]*27+d
  if(!extrema.has(key)||score>extrema.get(key).score)extrema.set(key,{score,i})
 }
}
const probes=[...new Set([...extrema.values()].map(e=>e.i))].sort((a,b)=>a-b)
// Distance-driven gait. First .28 cycles are stance. Match the backward ankle
// velocity to the 3.36 m stride, then tuck the heel before extending the knee.
const stride=3.36
const run=Array.from({length:48},(_,i)=>{
 const phase=i/48,travel=(phase-.14)*stride,air=Math.max(0,(phase-.28)/.72)
 const swing=Math.sin(air*Math.PI)
 const forward=air?-.47*Math.cos(air*Math.PI)+.18*Math.sin(air*2*Math.PI)*-1: -travel
 const lift=air?.395*swing*swing*(1+.44*Math.cos(air*Math.PI)):0
 const ankle=.159+lift
 const height=.986-.058*Math.cos((phase-.14)*4*Math.PI)
 const drop=height-.055-ankle
 const knee=2*Math.acos(Math.min(.999,Math.hypot(drop,forward)/.892))
 const thigh=Math.atan2(forward,drop)+.5*knee
 const toe=-.85*Math.max(0,Math.sin(air*2*Math.PI))-.13*swing
 const elbow=.98+.26*Math.cos(phase*2*Math.PI)
 const arm=-.44-.78*Math.cos((phase-.01)*2*Math.PI)
 return [thigh,-knee,toe+knee-thigh,arm,elbow,height].map(n=>+n.toFixed(4))
})
doc.asset.extras={probes,run,stride,map:{"hips":"Hip","head":"Head","neck":"NeckTwist01","spine":"Waist","chest":"Spine02","leftUpperArm":"L_Upperarm","leftLowerArm":"L_Forearm","leftHand":"L_Hand","leftUpperLeg":"L_Thigh","leftLowerLeg":"L_Calf","leftFoot":"L_Foot","rightUpperArm":"R_Upperarm","rightLowerArm":"R_Forearm","rightHand":"R_Hand","rightUpperLeg":"R_Thigh","rightLowerLeg":"R_Calf","rightFoot":"R_Foot"}}
console.log('probes',probes.length)
doc.buffers=[{byteLength:size}]
let header=Buffer.from(JSON.stringify(doc))
header=Buffer.concat([header,Buffer.alloc(-header.length&3,32)])
const h=Buffer.from(src.subarray(0,20)),bh=Buffer.from(src.subarray(end,end+8))
h.writeUInt32LE(size+header.length+28,8);h.writeUInt32LE(header.length,12);bh.writeUInt32LE(size,0)
const compressed=gzipSync(Buffer.concat([h,header,bh,...blocks]),{level:9})
fs.writeFileSync('server/src/main/resources/static/arcade/'+name+'.glb.gz',compressed)
fs.mkdirSync('arcade-godot/presets',{recursive:true})
fs.writeFileSync('arcade-godot/presets/'+name+'.glb.gz',compressed)
console.log('GLB gzip',compressed.length,'bones',doc.skins[0].joints.length,'texture',doc.bufferViews[0].byteLength)

}
