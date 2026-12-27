// A small routing table shared by both renderers. A short passage and a long
// maintenance bypass should not have the same cost just because both have a gate.
export function repairNetwork({cells,portals,routes=[]}){
 const points=cells.map(([x,z],id)=>[x,z,id,id])
 const edges=[]
 const link=(a,b)=>edges.push([a,b,Math.hypot(points[a][0]-points[b][0],points[a][1]-points[b][1])])
 for(const [,,,,a,b] of portals){
  if(routes.some(r=>(r.a===a&&r.b===b)||(r.a===b&&r.b===a)))continue
  link(a,b)
 }
 // Split a straight run wherever a branch meets it. Both arms of a Y
 // share a node, so a detour never sends the pilot back to a room centre.
 for(const {a,b,points:lane} of routes){
  for(const [x,z] of lane.slice(1,-1)){
   const node=points.find(p=>p[0]===x&&p[1]===z)
   if(node)node.push(a,b)
   else points.push([x,z,a,b])
  }
 }
 for(const {a,b,points:lane} of routes){
  for(let j=1;j<lane.length;j++){
   const [x,z]=lane[j-1],[u,v]=lane[j],dx=u-x,dz=v-z
   const stops=[]
   for(const [i,p] of points.entries()){
    const t=((p[0]-x)*dx+(p[1]-z)*dz)/(dx*dx+dz*dz)
    if(t<0||t>1||Math.hypot(p[0]-x-t*dx,p[1]-z-t*dz)>.001)continue
    if(i>=cells.length)for(const room of [a,b])if(!p.includes(room,2))p.push(room)
    stops.push([t,i])
   }
   stops.sort((l,r)=>l[0]-r[0])
   for(let k=1;k<stops.length;k++)link(stops[k-1][1],stops[k][1])
  }
 }
 const next=points.map(()=>[])
 for(const [end,[,,,station]] of cells.entries()){
  if(station<0)continue
  const costs=points.map(()=>Infinity)
  costs[end]=0
  next[end][station]=end
  function relax(a,b,w){
   if(costs[b]+w>=costs[a])return false
   costs[a]=costs[b]+w
   next[a][station]=b
   return true
  }
  for(let pass=0;pass<points.length;pass++){
   let change=false
   for(const [a,b,w] of edges){
    if(relax(a,b,w))change=true
    if(relax(b,a,w))change=true
   }
   if(!change)break
  }
  if(costs.some(d=>!Number.isFinite(d)))throw Error('No route to '+cells[end][2])
 }
 return {points,next}
}
