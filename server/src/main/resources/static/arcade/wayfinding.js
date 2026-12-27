import * as T from '/vendor/three.module.js'
import {contains} from './deck.js'

// One generated stencil sheet for the entire deck. The arrows and glyphs
// follow the actual opening tangent, even at oblique intersections.
export function thresholds(plan){
 if(!plan.gates?.length)return null
 const page=document.createElement('canvas')
 page.width=1024;page.height=768
 const ctx=page.getContext('2d')
 for(const [i,[,,name,,hue]] of plan.cells.entries()){
  ctx.save()
  ctx.translate((i%4)*256,Math.floor(i/4)*96)
  ctx.fillStyle='#0b1a2e'
  ctx.beginPath();ctx.roundRect(3,7,250,82,12);ctx.fill()
  ctx.fillStyle='#'+hue
  ctx.fillRect(15,20,4,56)
  ctx.font='bold 30px Arial'
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(String(i+1).padStart(2,'0'),43,50)
  ctx.fillStyle='#e9f5ff'
  ctx.font='bold 32px "Microsoft YaHei", sans-serif'
  ctx.fillText(name,134,49,124)
  ctx.strokeStyle='#'+hue
  ctx.lineWidth=6
  for(const y of [44,62]){
   ctx.beginPath();ctx.moveTo(207,y);ctx.lineTo(222,y-14);ctx.lineTo(237,y);ctx.stroke()
  }
  ctx.restore()
 }
 const atlas=new T.CanvasTexture(page)
 atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4
 const pos=[],uv=[]
 for(const [[u,v],[x,z],a,b] of plan.gates){
  const length=Math.hypot(x-u,z-v),size=Math.min(1.84,length-.84)
  for(const i of [a,b]){
   const cx=(u+x)/2,cz=(v+z)/2
   let dx=(z-v)/length,dz=(u-x)/length
   // Concave annexes can wrap around the room anchor. Test the actual
   // piece of floor beyond the threshold before orienting the arrow.
   if(!contains(plan.polygons[i],cx+.08*dx,cz+.08*dz)){dx=-dx;dz=-dz}
   for(const [s,t] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    const d=.65+(.5-t)*.67,lateral=(s-.5)*size
    pos.push(cx-d*dx-dz*lateral,.052,cz-d*dz+dx*lateral)
    uv.push(((i%4)+s)/4,1-(Math.floor(i/4)+1-t)/8)
   }
  }
 }
 const mesh=new T.BufferGeometry()
 mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const mat=new T.MeshBasicMaterial({map:atlas,transparent:true,opacity:.88,depthWrite:false})
 mat.addEventListener('dispose',()=>atlas.dispose())
 return new T.Mesh(mesh,mat)
}
