// Sample actual skinned support vertices, including fingers, shoes and hair.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
const {origin}=require('./network.cjs')
// Render the latest snapshot delivered by the ordered downlink at each
// refresh. Late segments can hold a pose and then coalesce several ticks.
// Only downstream timing is simulated here. Match inputs remain identical.
function delayedFrames(rows,fps,seed){
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const lengths=[],stats={seed,segments:0,lost:0,coalesced:0,maxHold:0,frames:0}
 let due=0
 for(const [i,s] of rows.entries()){
  let late=false
  for(let b=Buffer.byteLength(JSON.stringify(s));b>0;b-=1400){
   stats.segments++
   if(random()<.02){late=true;stats.lost++}
  }
  // Entry to the match starts the renderer with the first available pose.
  if(s.tick===1)due=0
  const arrival=Math.max(due,(s.tick-1)*50+40+20*random()+(late?100:0))
  if(s.tick!==1)lengths[i-1]=Math.ceil(arrival*fps/1000)-Math.ceil(due*fps/1000)
  due=arrival
  lengths.push(fps/20)
 }
 for(const n of lengths){
  if(!n)stats.coalesced++
  stats.maxHold=Math.max(stats.maxHold,n)
  stats.frames+=n
 }
 return {lengths,stats}
}
;(async()=>{
 const fps=Number(process.env.ARCADE_SKIN_FPS||60)
 assert([20,40,60,120].includes(fps),'choose a supported multiple of the 20 Hz server tick')
 const frames=fps/20
 const rows=JSON.parse(fs.readFileSync(process.env.ARCADE_CAPTURE+'/trace.json'))
 const schedule=process.argv.includes('--jitter')?delayedFrames(rows,fps,91231):null
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-gpu','--use-angle=d3d11']})
 try{
  const page=await browser.newPage()
  await page.goto(origin+'/arcade/')
  const result=await page.evaluate(async ({rows,frames,lengths})=>{
   const {Stage}=await import('/arcade/scene.js')
   const {Vector3,Box3,Triangle,Ray}=await import('/vendor/three.module.js')
   const json=async r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
   const pack=await json(await fetch('/api/arcade/packs/hop'))
   const samples=await Promise.all(['campus-event','hoodie-and-jeans','smart-casual'].map(async name=>{
    const data=await fetch('/arcade/'+name+'.glb.gz')
    const buf=await new Response(data.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    return JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,new DataView(buf).getUint32(12,true)))).asset.extras.probes
   }))
   const stage=new Stage(document.createElement('canvas'),document.createElement('div'))
   await stage.loadPresets()
   stage.r.render=()=>stage.world.updateMatrixWorld(true)
   const pt=new Vector3(),delta=new Vector3()
   // The full-body boxes include air at shoulder height. For candidate pairs
   // test actual triangles in the common region, with no model-space inflation.
   const ray=new Ray(),point=new Vector3()
   function intersects(a,b){
    const edges=(m,n)=>{
     for(const [p,q] of [[m.a,m.b],[m.b,m.c],[m.c,m.a]]){
      ray.origin.copy(p)
      ray.direction.subVectors(q,p).normalize()
      if(ray.intersectTriangle(n.a,n.b,n.c,false,point)&&point.distanceToSquared(p)<=p.distanceToSquared(q))return true
     }
     return false
    }
    return edges(a,b)||edges(b,a)
   }
   function faces(mesh,region){
    const indices=mesh.geometry.index.array
    const v=Array.from({length:mesh.geometry.attributes.position.count},(_,i)=>mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld))
    const result=[]
    for(let i=0;i<indices.length;i+=3){
     const t=new Triangle(v[indices[i]],v[indices[i+1]],v[indices[i+2]])
     if(region.intersectsTriangle(t))result.push(t)
    }
    return result
   }
   // Compute contact independently from the skin solver. Probe the actual
   // animated shoe strip, not just the avatar root or a nominal y=0 plane.
   const strips=new WeakMap()
   function shoeStrip(mesh){
    const geo=mesh.geometry
    if(!strips.has(geo)){
     const row=[]
     for(let i=0;i<geo.attributes.position.count;i++)if(geo.attributes.position.getY(i)<.042)row.push(i)
     strips.set(geo,row)
    }
    return strips.get(geo)
   }
   const profiles={}
   function padAt(s,p){
    const prop=s.props.find(row=>row[1].startsWith('step')&&Math.max(Math.abs(p.x-row[2]),Math.abs(p.z-row[4]))<1.4*row[5])
    if(!prop)return []
    const [,kind,x,,z,scale]=prop
    if(!profiles[kind]){
     const parts=[]
     for(const [type,cx,cy,cz,w,h,d,,yaw,roll] of pack.models[kind]){
      const top=cy+h*(type==='t'?.032:.5)
      if(!roll&&top>0&&top<.14)parts.push({type,cx,cy,cz,w,h,d,c:Math.cos(yaw),sn:Math.sin(yaw),top})
     }
     profiles[kind]=parts.sort((a,b)=>b.top-a.top)
    }
    return profiles[kind].filter(t=>Math.hypot((p.x-x)/scale-t.cx,(p.z-z)/scale-t.cz)<Math.hypot(t.w,t.d)*.5+.48/scale).map(t=>({...t,x:x+scale*t.cx,z:z+scale*t.cz,w:t.w*scale,d:t.d*scale}))
   }
   function gap(mesh,pads){
    let min=Infinity
    for(const i of shoeStrip(mesh)){
     mesh.getVertexPosition(i,pt).applyMatrix4(mesh.matrixWorld)
     soleChecks++
     let y=0
     for(const t of pads){
      if(t.top<=y||pt.y-t.top>min)break
      const dx=pt.x-t.x,dz=pt.z-t.z
      const rx=(dx*t.c-dz*t.sn)/t.w,rz=(dx*t.sn+dz*t.c)/t.d
      if(t.type==='b'){
       if(Math.max(Math.abs(rx),Math.abs(rz))<.5)y=t.top
      }else if(t.type==='c'){
       if(rx*rx+rz*rz<.25)y=t.top
      }else if(t.type==='s'){
       const r=.25-rx*rx-rz*rz
       if(r>0)y=Math.max(y,t.cy+t.h*Math.sqrt(r))
      }else if(t.type==='t'){
       const r=.032**2-(Math.sqrt(rx*rx+rz*rz)-.468)**2
       if(r>0)y=Math.max(y,t.cy+t.h*Math.sqrt(r))
      }
     }
     min=Math.min(min,pt.y-y)
    }
    return min
   }
   let candidates=0,soleChecks=0,padClearance=Infinity,maxPadGap=0,groundChecks=0
   const problems=[];let count=0,tests=0,clashes=0,maxDepth=0,minGap=Infinity,maxHeadGap=-Infinity,headChecks=0,minSole=Infinity
   let refresh=0
   for(const [index,s] of rows.entries()){
    if(s.tick===1){stage.clear();refresh=0}
    for(let n=0;n<(lengths?.[index]??frames);n++){
     const time=lengths?refresh++/(20*frames):(s.tick-1+n/frames)/20
     stage.draw(pack,s,1/(20*frames),1+time,{x:0,z:0})
     const boxes=[]
     for(const p of s.players){
      const root=stage.actors.get(p.id).root
      let mesh
      root.traverse(m=>{if(m.isSkinnedMesh)mesh=m})
      if(mesh.skeleton.bones.length!==78)throw Error('No DKU rig')
      const bounds=new Box3();bounds.mesh=mesh
      for(const index of samples[p.slot%3]){
       mesh.getVertexPosition(index,pt).applyMatrix4(mesh.matrixWorld)
       bounds.expandByPoint(pt)
       count++
      }
      if(!p.air){
       minSole=Math.min(minSole,bounds.min.y)
       const d=gap(mesh,padAt(s,p))
       padClearance=Math.min(padClearance,d)
       maxPadGap=Math.max(maxPadGap,d)
       groundChecks++
      }
      for(const b of boxes){
       tests++
       if(bounds.intersectsBox(b)){
        const region=b.clone().intersect(bounds)
        region.getSize(delta)
        const depth=Math.min(delta.x,delta.y,delta.z)
        candidates++
        const aFaces=faces(mesh,region),bFaces=faces(b.mesh,region)
        if(aFaces.some(m=>bFaces.some(n=>intersects(m,n)))){
         clashes++
         if(problems.length<24)problems.push([s.players.length,s.tick,n,p.slot,boxes.indexOf(b)])
         maxDepth=Math.max(maxDepth,depth)
        }
       }
      }
      boxes.push(bounds)
     }
     // During a wave each rider has their own support. Compare each sole to
     // that actual head after all poses are available, in either roster order.
     for(const [i,p] of s.players.entries())if(p.slide===0){
      const support=s.players.findIndex(o=>o.id===p.support)
      if(support<0)throw Error('Missing head support')
      const gap=boxes[i].min.y-boxes[support].max.y
      minGap=Math.min(minGap,gap);maxHeadGap=Math.max(maxHeadGap,gap);headChecks++
     }
    }
   }
   // Rotate all three presets across every platform, at rest and crouched.
   const full=rows.find(s=>s.players.length===16&&s.tick===1)
   let fixtureGap=Infinity,fixtureMax=0,worst,platformChecks=0
   for(let id=0;id<pack.objects.length;id++)for(let phase=0;phase<3;phase++){
    const s=structuredClone(full)
    s.props[0][1]='step'+id
    for(const p of s.players){
     p.yaw=phase*1.57
     p.slot=(p.slot+phase)%16
     p.charge=phase===1?30:0
     p.pose=p.charge?'charge':'idle'
    }
    stage.clear()
    stage.draw(pack,s,.15,1,{x:0,z:0})
    for(const p of s.players){
     const root=stage.actors.get(p.id).root
     let mesh
     root.traverse(m=>{if(m.isSkinnedMesh)mesh=m})
     const d=gap(mesh,padAt(s,p))
     if(d<fixtureGap){fixtureGap=d;worst=[id,phase,p.id]}
     fixtureMax=Math.max(fixtureMax,d)
     platformChecks++
    }
   }
   return {candidates,problems,count,tests,clashes,maxDepth,minGap,maxHeadGap,headChecks,minSole,padClearance,maxPadGap,groundChecks,soleChecks,platformChecks,fixtureGap,fixtureMax,worst}
  },{frames,rows,lengths:schedule?.lengths})
  result.fps=fps
  if(schedule){
   result.downlink=schedule.stats
   assert(result.downlink.maxHold>=frames*2&&result.downlink.coalesced>0)
  }
  console.log(result)
  assert(result.tests/frames>20000/3)
  assert.equal(result.clashes,0)
  assert(result.minSole>=0&&result.padClearance>=0,'sole penetrated game surface')
  assert(result.maxPadGap<.01,'feet hovering in grounded frame')
  assert(result.fixtureGap>=0&&result.fixtureMax<.01,'shoe penetrated or hovered above fixture surface')
  assert(result.headChecks>0&&result.minGap>=0&&result.maxHeadGap<.02,'invalid sole-to-crown clearance')
  if(process.argv[2]&&!process.argv[2].startsWith('--'))fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
