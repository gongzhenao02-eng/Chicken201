// Exercise the shipped camera against all rooms and real doorway crossings.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {origin}=require('./network.cjs')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME})
 try{
  const page=await browser.newPage()
  await page.goto(origin+'/arcade/')
  const result=await page.evaluate(async()=>{
   const {Chase}=await import('/arcade/chase.js')
   const {Vector3,PerspectiveCamera}=await import('/vendor/three.module.js')
   const data=await fetch('/api/arcade/packs/orbit')
   const pack=await new Response(data.body.pipeThrough(new DecompressionStream('gzip'))).json()
   const {bounds:boxes,cells,portals:doors,steelwork,polygons,routes=[]}=pack.scenes[0]
   const linked=(i,j)=>routes.some(({a,b})=>i===a&&j===b)
   const neighbors=new Map(cells.map(c=>[c,[]]))
   const blockedAt=(x,z,r)=>boxes.some(([a,b,w,d])=>Math.abs(a-x)<w/2+r&&Math.abs(b-z)<d/2+r)
   for(const [x,z,vertical,width,i,j] of doors){
    const a=cells[i],b=cells[j]
    if(!linked(i,j)&&(b[0]-a[0]!==Number(vertical)*10||b[1]-a[1]!==Number(!vertical)*10))
     throw Error('invalid portal '+[i,j])
    if(width<1.1||blockedAt(x,z,.55))throw Error('portal obstructed '+[x,z,i,j])
    neighbors.get(a).push(b);neighbors.get(b).push(a)
   }
   const visited=new Set([cells[0]])
   for(const cell of visited)for(const n of neighbors.get(cell))visited.add(n)
   function contains(poly,x,z){
    let inside=false
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
     const [u,v]=poly[j],[a,b]=poly[i]
     if((v>z)!==(b>z)&&x<(a-u)*(z-v)/(b-v)+u)inside=!inside
    }
    return inside
   }
   if(cells.some(([x,z],i)=>!contains(polygons[i],x,z)))throw Error('anchor outside footprint')
   if(visited.size!==cells.length)throw Error('disconnected ship')
   for(const [id,[name,x,z]] of pack.stations.entries())
    if(!cells.some(c=>c[3]===id&&c[0]===x&&c[1]===z&&c[2]===name))throw Error('station missing from deck '+name)
   let count=0,crossings=0,maxStep=0
   const camera=new PerspectiveCamera(57,1.6,.075,230)
   const point=new Vector3()
   function inspect({x,z}){
    const at=camera.position,dx=at.x-x,dz=at.z-z
    if(!Number.isFinite(dx+at.y+dz)||at.y<=2)throw Error('invalid camera')
    // Independent segment clipping against inflated X and Z slabs.
    for(const [u,v,w,d] of boxes){
     let start=0,end=1
     if(Math.abs(dx)<1e-9){
      if(Math.abs(x-u)>w/2+.15)continue
     }else{
      const a=(u-w/2-.15-x)/dx,b=(u+w/2+.15-x)/dx
      start=Math.max(start,Math.min(a,b));end=Math.min(end,Math.max(a,b))
      if(start>end)continue
     }
     if(Math.abs(dz)<1e-9){
      if(Math.abs(z-v)>d/2+.15)continue
     }else{
      const a=(v-d/2-.15-z)/dz,b=(v+d/2+.15-z)/dz
      start=Math.max(start,Math.min(a,b));end=Math.min(end,Math.max(a,b))
     }
     if(start<=end)throw Error('occlusion '+JSON.stringify({x,z,u,v,dx,dz}))
    }
    camera.updateMatrixWorld()
    for(const y of [0,1.9]){
     point.set(x,y,z).project(camera)
     if(!(Math.abs(point.x)<.9&&Math.abs(point.y)<.98&&point.z<1))
      throw Error('avatar clipped '+JSON.stringify({x,z,y,point}))
    }
    count++
   }
   for(let x=-39;x<=39;x+=.86)for(let z=-39;z<=39;z+=.86){
    if(!polygons.some(poly=>contains(poly,x,z))||blockedAt(x,z,.32))continue
    const focus=new Vector3(x,0,z),rig=new Chase()
    for(let i=0;i<72;i++){
     const yaw=i*Math.PI/18
     rig.yaw=yaw;rig.manual=2;rig.pitch=[-.63,0,2.65][i%3]
     rig.draw(camera,{yaw},{console:i%3===1},pack,focus,i<36?.8:1.34,1/60)
     inspect(focus)
    }
   }
   // Every doorway in both directions, including shoulder-side grazes.
   for(const [u,v,vertical,width,from,to] of doors){
    const cell=cells[from]
    // The new engine passages turn right beside the frame. Approach these
    // gates along their normal and test the complete curving route below.
    const turn=linked(from,to)
    const edge=turn?(vertical?u:v):cell[vertical?0:1]+5,lane=turn?(vertical?v:u):cell[vertical?1:0]
    const steps=turn?13:65
    // Find both shoulders of the full walkable lane instead of assuming a
    // fixed-width centred door. Nearby physical equipment can narrow the path.
    let left=-1.45,right=1.45
    for(const [x,z,w,d] of boxes){
     const along=vertical?x:z,across=vertical?z:x
     if(Math.abs(along-edge)>(turn?steps*4.45/60:5)+(vertical?w:d)/2+.55)continue
     const half=(vertical?d:w)/2+.55
     if(across>lane)right=Math.min(right,across-lane-half)
     else left=Math.max(left,across-lane+half)
    }
    if(left>=0||right<=0)throw Error('blocked centerline '+[u,v])
    for(const sign of [-1,1])for(const offset of [left*.94,0,right*.94]){
     const rig=new Chase(),focus=new Vector3(),previous=new Vector3()
     const yaw=vertical?-sign*Math.PI/2:sign<0?0:Math.PI
     for(let i=0;i<=steps*2;i++){
      const along=edge+sign*(i-steps)*4.45/60
      focus.set(vertical?along:lane+offset,0,vertical?lane+offset:along)
      if(blockedAt(focus.x,focus.z,.55))
       throw Error('blocked doorway '+[edge,lane,vertical,offset])
      rig.draw(camera,{yaw,speed:4.45},{console:i>=steps-10&&i<steps+13},pack,focus,1,1/60)
      inspect(focus)
      if(i)maxStep=Math.max(maxStep,previous.distanceTo(camera.position))
      previous.copy(camera.position)
     }
     crossings++
    }
   }
   function checkTurns(zoom){
    let frames=0,peak=0,distance=0
    for(const {a,b,points} of routes)for(const path of [points,points.slice().reverse()]){
     const rig=new Chase(),focus=new Vector3(),previous=new Vector3()
     for(let k=1;k<path.length;k++){
      const [x,z]=path[k-1],dx=path[k][0]-x,dz=path[k][1]-z
      const steps=Math.ceil(Math.hypot(dx,dz)*60/4.45),yaw=Math.atan2(-dx,-dz)
      for(let i=0;i<steps;i++){
       focus.set(x+dx*i/steps,0,z+dz*i/steps)
       if(blockedAt(focus.x,focus.z,.55))throw Error('blocked turn '+[a,b,focus.x,focus.z])
       rig.draw(camera,{yaw,speed:4.45},{},pack,focus,zoom,1/60)
       inspect(focus)
       if(k>1||i)peak=Math.max(peak,previous.distanceTo(camera.position))
       previous.copy(camera.position)
       frames++;distance+=rig.reach
      }
     }
    }
    return {zoom,frames,peak,meanArm:frames?distance/frames:0}
   }
   const turns=[.8,1,1.34].map(checkTurns)
   return {count,walls:steelwork,furnishings:boxes.length-steelwork,rooms:cells.length,doors:doors.length,crossings,maxStep,turns}
  })
  console.log(result)
  assert.ok(result.count>160000&&result.rooms>=25&&result.crossings===result.doors*6&&result.maxStep<.48)
  assert.ok(result.turns.every(t=>t.peak<.48))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
