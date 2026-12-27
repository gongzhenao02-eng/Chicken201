// World X grows to the right and Z to the bottom. Draw only the local player's position.
const span=82
export function contains(poly,x,z){
 let inside=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [u,v]=poly[j],[a,b]=poly[i]
  if((v>z)!==(b>z)&&x<(a-u)*(z-v)/(b-v)+u)inside=!inside
 }
 return inside
}
let lastMap='',lastCanvas,lastScene,latest,resizeObserver
// Bypass bends live inside the adjacent rooms. Re-evaluate the entry node
// when moving along a corridor, even while the room label is unchanged.
function entry(scene,room,me){
 const id=scene.cells.indexOf(room)
 if(!scene.nav||id<0)return id
 let best=Infinity,start=id
 for(const [i,node] of scene.nav.points.entries()){
  if(!node.includes(id,2))continue
  const [x,z]=node
  const d=(x-me.x)**2+(z-me.z)**2
  if(d<best){best=d;start=i}
 }
 return start
}
function repairPath({cells,nav},index,alarm){
 if(alarm<0||index<0)return []
 if(nav){
  const path=[]
  while(index!==alarm&&path.length<nav.points.length){
   path.push(nav.points[index])
   index=nav.next[index][alarm]
  }
  return [...path,nav.points[index]]
 }
 const start=cells[index]
 const seen=new Set([start]),queue=[[start]]
 for(const path of queue){
  const [x,z,,id]=path.at(-1)
  if(id===alarm)return path
  for(const cell of cells)if(!seen.has(cell)&&Math.abs(cell[0]-x)+Math.abs(cell[1]-z)===10){
   seen.add(cell);queue.push([...path,cell])
  }
 }
 return []
}
export function map(grid,pack,s,me){
 const can=grid.firstElementChild,ctx=can.getContext('2d')
 // Redraw immediately on G/click even while the server is between frames.
 latest={pack,s,me}
 if(can!==lastCanvas){
  resizeObserver?.disconnect()
  resizeObserver=new MutationObserver(()=>map(grid,latest.pack,latest.s,latest.me))
  resizeObserver.observe(grid,{attributes:true,attributeFilter:['aria-expanded']})
 }
 const scene=pack.scenes[0],cells=scene.cells
 const room=cells[scene.polygons.findIndex(p=>contains(p,me.x,me.z))]
 const big=grid.getAttribute('aria-expanded')==='true'
 const start=s.alarm>=0?entry(scene,room,me):-1
 const key=[room?.[2],start,s.tasks,s.alarm,big].join(':')
 if(key!==lastMap||can!==lastCanvas||lastScene!==scene){
  lastCanvas=can;lastScene=scene;lastMap=key
  const unit=can.width/span,at=v=>can.width/2+unit*v
  const rect=(x,z,w,d,tint)=>{
   ctx.fillStyle=tint;ctx.fillRect(at(x-w/2),at(z-d/2),unit*w,unit*d)
  }
  ctx.fillStyle='#081729';ctx.fillRect(0,0,can.width,can.height)
  for(let n=-35;n<=35;n+=5){
   rect(n,0,.06,span,'#1d3750');rect(0,n,span,.06,'#1d3750')
  }
  ctx.textAlign='center';ctx.textBaseline='middle'
  const text=(title,x,z,size,color,max=9)=>{
   ctx.fillStyle=color;ctx.font='bold '+Math.round(size*unit)+'px sans-serif'
   ctx.fillText(title,at(x),at(z),max*unit)
  }
  text('▲ 北',27,-31,big?1.92:3.42,'#95c4e6',17)
  if(room)text(room[2],-25,-33,big?2.49:3.86,'#ffe77a',24)
  for(const x of [-20,0,20])for(let k=-1;k<=1;k++)rect(x+k*1.3,37.92,.85,k?1.31:2.45,x<0?'#71dfff':x>0?'#ff91a3':'#ba97ff')
  for(const [i,poly] of scene.polygons.entries()){
   const cell=cells[i],id=cell[3]
   ctx.fillStyle=id>=0&&id===s.alarm?'#a52a49':'#'+scene.plating[i]+'aa'
   ctx.beginPath()
   for(const [x,z] of poly)ctx.lineTo(at(x),at(z))
   ctx.closePath();ctx.fill()
   if(cell===room){ctx.lineWidth=unit*1.08;ctx.strokeStyle='#ffe864';ctx.stroke()}
  }
  if(big&&scene.steelwork!=null)for(const [x,z,w,d] of scene.bounds.slice(scene.steelwork))
   rect(x,z,w,d,'#081b2f92')
  ctx.lineCap='round'
  for(const [x,z,u,v,w] of scene.segments){
   ctx.beginPath();ctx.moveTo(at(x),at(z));ctx.lineTo(at(u),at(v))
   ctx.strokeStyle='#9bbed4';ctx.lineWidth=unit*w;ctx.stroke()
  }
  const path=repairPath(scene,start,s.alarm)
  if(path.length>1){
   ctx.save();ctx.beginPath();ctx.strokeStyle='#ff9875';ctx.lineWidth=unit*.41
   ctx.setLineDash([unit*.75,unit*.55])
   for(const [x,z] of path)ctx.lineTo(at(x),at(z))
   ctx.stroke();ctx.restore()
  }
  for(const [x,z,name,id,tint,label] of cells){
   const station=id>=0,alert=station&&id===s.alarm,done=s.tasks.includes(id)
   if(big||station)text(big?name:label,x,z-(station?1.72:0),big?1.85:3.64,station?'#f1fbff':'#bfdaec',8.44)
   if(!station)continue
   const hue=alert?'#ffdbc0':done?'#71ffd2':'#'+tint
   if(alert||done)text(alert?'!':'✓',x,z+2,3.92,hue)
   else{
    ctx.fillStyle=hue;ctx.beginPath();ctx.arc(at(x),at(z+1.91),unit*(big?.72:1.04),0,Math.PI*2);ctx.fill()
   }
  }
 }
 const pin=grid.lastElementChild
 pin.style.left=(50+me.x/span*100)+'%';pin.style.top=(50+me.z/span*100)+'%'
 pin.style.transform='translate(-50%,-50%) rotate('+(-me.yaw)+'rad)'
}
export function terminal(button,s,pack){
 const {kind,fill,stage,ready}=s.console
 const can=button.querySelector('canvas'),c=can.getContext('2d')
 const color=ready?'#68ffd1':'#ffbe65'
 button.classList.toggle('ready',ready)
 button.firstElementChild.textContent=pack.stations[s.near][0]+'    /    '+['样本分析','能源调配','管道检修'][kind]
 button.lastElementChild.textContent=ready?['E   提交样本','E   锁定功率','E   拧紧阀门'][kind]:[fill+'%   保持连接','进入绿色区域按 E    '+fill+'%',stage+' / 3    等待阀门冷却'][kind]
 c.clearRect(0,0,616,128)
 const rect=(x,y,w,h,r,ink)=>{c.fillStyle=ink;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 if(kind===0){
  for(let i=0;i<28;i++){
   const h=23+58*Math.pow(Math.sin(.41*i+fill*.05),2)
   rect(i*22+6,63-h/2,10,h,5,i*100<28*fill?'#6de6d4':'#415a77')
  }
  rect(6+6*fill,6,4,115,2,'white')
 }else if(kind===1){
  rect(8,46,600,36,12,'#49607a');rect(248,46,240,36,8,'#37cca5')
  for(let i=0;i<=20;i++)rect(7+30*i,89,3,i%5?8:18,1,'#97acc6')
  rect(3+6*fill,21,10,70,5,'white')
 }else{
  for(let i=0;i<3;i++){
   const x=130+178*i
   c.lineWidth=10;c.strokeStyle='#39536d';c.beginPath();c.arc(x,64,46,0,7);c.stroke()
   c.strokeStyle=i===stage?color:'#68ffd1';c.beginPath();c.arc(x,64,46,-1.57,-1.57+Math.PI*2*(i<stage?1:i===stage?fill/100:0));c.stroke()
   c.save();c.translate(x,64);c.rotate(i<stage?1.57:i===stage?fill*.016:0)
   rect(-30,-7,60,14,6,i>stage?'#728ba5':'white');c.restore()
  }
 }
}
