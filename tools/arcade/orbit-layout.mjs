// The ship is a planar subdivision. A bulkhead is authored once, then traversed
// in opposite directions by its two compartments. The anchors are navigation
// points only. They determine neither the walls nor the rendered floor.
const nodes=[
 [,,,[-5.6,-34.9],[4.4,-35.8]],
 [,,[-16.9,-24.2],[-7.4,-23.1],[5.9,-26.2],[14.8,-24.5]],
 [,[-25.6,-13.1],[-15.3,-16.7],[-3.64,-16.1],[3.23,-14.2],[13.5,-13.4],[25.8,-14.6]],
 [[-35.3,-7.2],[-22.6,-6.2],[-18.3,-3.18],[-7.65,-7.14],[6.8,-5.42],[16.85,-4.6],[22.8,-5.9],[36.3,-7.8]],
 [[-32.7,7.88],[-24.1,5.42],[-13.68,6.84],[-7.5,4.48],[4.71,7.26],[12.5,3.32],[23.5,4.04],[36.9,7.5]],
 [[-36.4,13.63],[-27.1,12.42],[-12.9,14.38],[-3.27,16.78],[7.26,17.5],[16.73,15.29],[27.3,12.92],[33.2,16.9]],
 [[-33.42,25.29],[-25.8,24.1],[-15.82,22.94],[-4.73,23.83],[3.19,23.13],[16.9,26.2],[24.3,24.38],[36.6,23.3]],
 [,[-25.85,33.46],[-14.33,35.37],[-6.86,36.04],[4.68,35.28],[13.36,34.42],[27.61,34.98]]
]
// Forward scanner crown, asymmetric wing roots, shrouded drive nozzles.
// Each chain runs left to right or top to bottom irrespective of winding.
const shell={
 N10:[[-3.21,-37.33],[-.68,-38.46],[3.27,-38.46]],
 W10:[[-7.21,-33.2],[-11.2,-33.2],[-14.3,-30.52],[-14.3,-26.9],[-10.25,-26.9],[-8.12,-26.9]],
 E10:[[8.18,-35.8],[11.51,-32.49],[11.51,-30.34],[9.77,-29.61],[7.36,-29.61]],
 N11:[[-14.3,-26.9],[-10.25,-26.9]],W11:[[-18.96,-23.07],[-18.96,-19.02]],
 N12:[[10.13,-27.6],[13.37,-27.15]],E12:[[17.46,-22.67],[17.46,-18.35],[17.46,-17.48],[14.42,-15.03]],
 N18:[[-22.77,-17.1],[-18.62,-17.19]],W18:[[-25.59,-9.26],[-23.98,-7.64]],
 N19:[[18.58,-16.45],[22.21,-16.45]],E19:[[26.26,-11.19],[26.24,-9.14]],
 N8:[[-35.3,-10.4],[-32.06,-12.48],[-32.06,-16.62],[-26.18,-23.07],[-18.96,-23.07],
  [-18.96,-19.02],[-24.23,-19.02],[-28.03,-14.98],[-28.03,-9.31],[-25.48,-7.45]],
 W8:[[-38.36,-5.34],[-38.36,.8],[-35.18,6.48]],
 N9:[[25.12,-6.03],[28.17,-9.08],[28.17,-14.3],[26.02,-16.45],[22.21,-16.45],
  [18.58,-16.45],[18.58,-18.35],[17.46,-18.35],[17.46,-22.67],[24.6,-22.67],
  [28.43,-26.5],[34.87,-26.5],[38.48,-22.89],[38.48,-17.45],[36.3,-15.27]],
 E9:[[38.23,-3.32],[38.22,3.67]],W22:[[-34.24,11.24]],E25:[[36.25,11.02],[33.19,14.06]],
 W26:[[-38.45,16.27],[-38.45,22.96]],S26:[[-30.71,26.19],[-27.78,26.21]],
 S7:[[-11.94,16.38],[-11.94,21.8],[-13.14,24.45],[-13.14,27.1],[-13.14,30.68],
  [-10.08,30.68],[-8.21,28.81],[-5.66,28.81],[-5.66,25.67],[-8.04,23.29],[-8.04,18.49],[-6.33,16.78]],
 E27:[[-13.87,16.16],[-13.82,20.95]],
 W28:[[-3.18,21.81]],E28:[[5.43,18.88],[5.1,21.44]],
 S5:[[7.26,24.62],[8.18,25.54],[8.18,31.56],[12.48,31.56],[12.48,28.13],
  [11.48,28.13],[11.48,24.42],[10.69,23.63],[10.69,21.84],[12.36,20.17],[12.36,17.58],[14.65,15.29]],
 W29:[[14.14,18.24],[14.14,22.17]],
 E30:[[37.38,19.58],[37.39,21.56]],S30:[[27.21,26.67],[32.35,26.68]],
 W13:[[-27.23,26.91],[-27.23,31.53]],E13:[[-13.14,27.1],[-13.14,30.68]],
 S13:[[-23.75,35.03],[-16.89,35.03]],
 W15:[[-5.66,25.67],[-5.66,28.81],[-7.78,31.7]],E15:[[6.64,26.77],[6.69,32.94]],
 S15:[[-4.24,36.49],[2.3,36.46]],
 W14:[[12.48,28.13],[12.48,31.56]],E14:[[26.15,26.38],[27.62,29.32]],
 S14:[[16.88,36.05],[22.39,36.05],[24.19,35.13]]
}
// Opening half-widths on either side of each straight, playable path followed
// by the wall vertices. Portals can be eccentric and do not have to be axial.
const cross={
 E0:[1.9,1.47,[6.8,-2.64],[4.91,-2.64],[4.91,2.21],[7.69,2.21],[7.69,4.01],[4.71,5.62]],
 E1:[1.57,1.62,[-4.07,-13.65],[-4.07,-9.16],[-6.36,-7.17]],
 E2:[2.87,1.74,[4.63,-12.12],[4.64,-7.57]],
 E3:[2.16,2.48,[15.87,-12.7],[16.63,-7.23]],
 E5:[3.13,2.26,[12.49,8.71],[14.18,11.28]],
 E6:[1.68,2.12,[6.17,8.41],[6.19,14.18]],
 E7:[1.33,2.97,[-4.9,8.53],[-4.89,13.35],[-3.25,15.12]],
 E8:[1.5,2.11,[-24.08,-3.43],[-24.1,1.28],[-22.56,3.29]],
 E11:[1.62,2.68,[-6.18,-21.14],[-6.23,-18.61]],
 E16:[1.67,1.72,[-7.65,-4.32],[-6.04,-2.71],[-6.04,1.86],[-7.5,3.32]],
 E17:[2.62,2.34,[3.43,-24.15],[3.43,-18.28],[4.31,-17]],
 E18:[2.49,2.72,[-17.46,-11.56],[-17.44,-8.45]],
 E20:[2.87,1.35,[-15.66,-1.63],[-15.67,3.46]],
 E4:[2.19,1.41,[16.11,-2.97],[16.11,.93],[14.02,2.11]],
 E21:[1.67,1.83,[22.16,-4.14],[26.87,-4.14],[26.87,-2.31],[22.17,-2.31],[22.17,2.39],[23.5,3.14]],
 E22:[1.48,2,[-24.1,8.56],[-25.8,11.64]],
 E23:[1.63,1.53,[-15.41,9.97],[-15.4,12.46]],
 E24:[1.65,1.4,[25.84,6.84],[25.84,10.26]],
 E26:[1.44,2.64,[-27.1,18.02],[-25.73,19.98]],
 E29:[2.31,1.66,[25.55,17.6],[23.95,21.36]],
 S0:[1.75,1.98,[-5.22,4.48],[-3.37,6.33],[-3.37,7.26]],
 S1:[2.6,1.38,[-14.06,-3.84],[-12.37,-2.11],[-8.54,-2.11],[-8.54,-5.43]],
 S2:[1.75,1.62,[-4.09,-7.14],[-2.36,-5.41],[2.22,-5.41],[2.22,-6.65],[4.79,-6.65]],
 S3:[1.66,2.23,[9.74,-3.18],[14.18,-3.18]],
 S4:[2.93,1.59,[7.74,4.18]],
 S6:[2.78,2.26,[-1.35,17.91],[4.85,17.95]],
 S8:[1.62,1.31,[-29.85,4.41],[-27.17,4.45]],
 S9:[3.41,2.68,[27.16,6.87],[34.47,6.91]],
 S10:[3.32,2.01,[-3.74,-23.08],[1.72,-25.13]],
 S11:[1.61,2.31,[-11.46,-14.15],[-8.17,-14.14]],
 S12:[1.46,1.6,[6.27,-15.47],[10.92,-15.43]],
 S16:[1.72,1.89,[-13.68,4.29],[-11.51,2.12],[-8.27,2.12]],
 S17:[2.02,1.36,[-.42,-15.95],[2.11,-14.23]],
 S18:[1.43,1.38,[-20.68,-6.51],[-18.46,-6.51]],
 S19:[2.35,1.4,[17.42,-6.84],[20.94,-6.88]],
 S20:[1.39,2.57,[-21.36,4.72],[-17.98,4.71]],
 S21:[2.17,2.61,[15.18,4.97],[21.81,4.93]],
 S22:[2.46,1.76,[-32.04,13.47],[-28.39,12.39]],
 S23:[1.54,1.92,[-23.66,14.92],[-17.52,14.97]],
 S24:[2.41,1.33,[19.18,13.19],[23.77,13.18]],
 S25:[1.27,1.84,[28.82,15.07],[30.32,15.05]],
 S27:[2.04,3.58,[-21.47,22.41]],
 S28:[2.42,1.46,[-.59,22.65],[2.22,22.7]],
 S29:[2.74,1.6,[19.41,26.84],[22.49,26.88]]
}
// Secondary passages connect non-neighbouring compartments. Their centre lines
// also drive automatic fixture clearance and the map's repair guidance. The
// first/last point is a room anchor, the intermediate points follow each bend.
// Gates are paired *reversed* hull edges. Deck, wall and navigation all use
// those same endpoints, including the two spurs of the port engine junction.
const bypasses=[
 [8,11,[-18.96,-23.07],[-18.96,-19.02],[[-30,-15.66],[-25.17,-21],[-15,-21]]],
 [10,11,[-14.3,-26.9],[-10.25,-26.9],[[-9.9,-30],[-12.14,-28.83],[-12.14,-23],[-10,-21.22]]],
 [12,9,[17.46,-22.67],[17.46,-18.35],[[23.2,-20.4],[31.98,-20.4],[31.98,-13.48],[30,-11.5]]],
 [9,19,[18.58,-16.45],[22.21,-16.45],[[30,-11.5],[31.98,-13.48],[31.98,-20.4],[20.34,-20.4],[20.34,-14.1]]],
 [13,7,[-13.14,27.1],[-13.14,30.68],[[-15.51,28.95],[-11.46,28.95],[-10,27.31]]],
 [7,15,[-5.66,25.67],[-5.66,28.81],[[-10,25.42],[-8.24,27.18],[-3.1,27.18]]],
 [5,14,[12.48,28.13],[12.48,31.56],[[10,18.78],[8.99,20.32],[8.99,23.87],[9.83,24.92],[9.83,29.87]]]
]
const q=x=>Math.round(x*1000)/1000
export function contains(polygon,x,z){
 let inside=false
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const [u,v]=polygon[j],[a,b]=polygon[i]
  if((v>z)!==(b>z)&&x<(a-u)*(z-v)/(b-v)+u)inside=!inside
 }
 return inside
}
export function shipPlan(cells){
 const walls=[],bounds=[],panels=[],hull=[],portals=[],gates=[],segments=[],polygons=[]
 const seams=new Set()
 const routes=bypasses.map(([a,b,p,r,waypoints])=>{
  seams.add(String([p,r]))
  seams.add(String([r,p]))
  const points=[cells[a].slice(0,2),...waypoints,cells[b].slice(0,2)]
  return {a,b,points}
 })
 function panel([x,z],[u,v],outer){
  const dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
  if(len<.002)return
  const width=outer?.52:.46,height=outer?2.94:2.32
  segments.push([x,z,u,v,width])
  panels.push([(u+x)/2,(v+z)/2,len+.09,width,height,-Math.atan2(dz,dx)])
  if(outer)hull.push([(u+x)/2,(v+z)/2,dz/len,-dx/len,len])
  // Decompose sloping runs into overlapping boxes. Only the short projected
  // dimension needs subdivision. Server, camera and ray tests share the boxes.
  const n=Math.max(1,Math.ceil(Math.min(Math.abs(dx),Math.abs(dz))/.35))
  for(let i=0;i<n;i++){
   const a=x+dx*(i+.5)/n,b=z+dz*(i+.5)/n
   const w=Math.abs(dx)/n+width*Math.abs(dz)/len+.09*Math.abs(dx)/len
   const d=Math.abs(dz)/n+width*Math.abs(dx)/len+.09*Math.abs(dz)/len
   walls.push([a,b,w,d].map(q))
   bounds.push([a,b,w+.17,d+.17,height+.09].map(q))
  }
 }
 const edges=new Map()
 function opening(low,high,owner,other,door=low.map((v,i)=>q((v+high[i])/2))){
  const dx=high[0]-low[0],dz=high[1]-low[1],vertical=Math.abs(dz)>Math.abs(dx)
  portals.push([...door,vertical,q(Math.hypot(dx,dz)),owner,other])
  gates.push([low,high,owner,other])
  for(const [x,z] of [low,high]){
   walls.push([x,z,.57,.57])
   bounds.push([x,z,.61,.61,2.3])
  }
 }
 function edge(i,j,code,a,b){
  const shared=j>=0,key=shared?[i,j].sort((a,b)=>a-b).join(':'):code
  if(edges.has(key))return [...edges.get(key)].reverse()
  const backwards=code[0]==='N'||code[0]==='E'?false:true
  const owner=shared&&('NW'.includes(code[0]))?j:i
  const vert='EW'.includes(code[0])
  const other=i===owner?j:i
  const profile=shared?cross[(vert?'E':'S')+owner]:null
  if(shared&&!profile)throw Error('Missing partition '+[i,j,code])
  const controls=shared?profile.slice(2):shell[code]||[]
  const path=[a,...(backwards?[...controls].reverse():controls),b]
  edges.set(key,path)
  if(!shared){
   for(let k=1;k<path.length;k++)if(!seams.has(String([path[k-1],path[k]])))panel(path[k-1],path[k],true)
   return path
  }
  const axis=vert?1:0,mid=cells[i][axis]
  const lo=mid-profile[0],hi=mid+profile[1]
  const points=backwards?[...path].reverse():path
  function sample(t){
   for(let k=1;k<points.length;k++){
    const p=points[k-1],r=points[k]
    if(t<Math.min(p[axis],r[axis])||t>Math.max(p[axis],r[axis]))continue
    const f=(t-p[axis])/(r[axis]-p[axis])
    return p.map((v,n)=>q(v+f*(r[n]-v)))
   }
   throw Error('Door extends past wall '+[code,t])
  }
  const door=sample(mid),low=sample(lo),high=sample(hi)
  opening(low,high,owner,other,door)
  for(let k=1;k<points.length;k++){
   const p=points[k-1],r=points[k]
   if(p[axis]<lo)panel(p,r[axis]<=lo?r:low,false)
   if(r[axis]>hi)panel(p[axis]>=hi?p:high,r,false)
  }
  return path
 }
 for(const [i,[x,z]] of cells.entries()){
  const col=x/10+3,row=z/10+3
  const corners=[nodes[row][col],nodes[row][col+1],nodes[row+1][col+1],nodes[row+1][col]]
  const polygon=[]
  for(const [k,[dx,dz]] of [[0,-10],[10,0],[0,10],[-10,0]].entries()){
   const j=cells.findIndex(c=>c[0]===x+dx&&c[1]===z+dz)
   polygon.push(...edge(i,j,'NESW'[k]+i,corners[k],corners[(k+1)%4]).slice(0,-1))
  }
  polygons.push(polygon)
 }
 for(const [a,b,p,r] of bypasses)opening(p,r,a,b)
 return {walls,bounds,panels,hull,portals,gates,segments,polygons,routes}
}

// Reserve the complete network of approach paths before fitting equipment.
// Translate each assembled unit as a whole, keeping its details, collision and
// orientation together. Prefer full-size installations near the design point.
export function fixtureInstaller({shape,cells,portals,bounds,polygons,routes}){
 const approaches=portals.filter(([,,,,a,b])=>!routes.some(r=>r.a===a&&r.b===b)).map(([,,,,a,b])=>{
  const [x,z]=cells[a],[u,v]=cells[b]
  return [(x+u)/2,(z+v)/2,Math.abs(u-x)+1.51,Math.abs(v-z)+1.51]
 })
 for(const {points} of routes)for(let k=1;k<points.length;k++){
  const [x,z]=points[k-1],dx=points[k][0]-x,dz=points[k][1]-z
  const n=Math.max(1,Math.ceil(Math.min(Math.abs(dx),Math.abs(dz))/.5))
  for(let i=0;i<n;i++)approaches.push([x+dx*(i+.5)/n,z+dz*(i+.5)/n,Math.abs(dx)/n+1.8,Math.abs(dz)/n+1.8])
 }
 return index=>{
  const [cx,cz,,station]=cells[index],poly=polygons[index]
  const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1])
  const left=Math.min(...xs),right=Math.max(...xs),back=Math.min(...zs),front=Math.max(...zs)
  const occupied=[...approaches,...bounds].filter(([x,z,w,d])=>
   x+w/2>left&&x-w/2<right&&z+d/2>back&&z-d/2<front)
  return (assembly,[ox,oz,width,depth,top],optional=false)=>{
   function open(x,z,w,d){
    if(occupied.some(([a,b,u,v])=>Math.abs(x-a)<(w+u)/2+.06&&Math.abs(z-b)<(d+v)/2+.06))return false
    const reserve=index===0?.59:0
    const r=Math.hypot(Math.max(0,Math.abs(x-cx)-w/2-reserve),Math.max(0,Math.abs(z-cz)-d/2-reserve))
    if(r<(index===0?3.34:station>=0?1.91:.96))return false
    for(const a of [-w/2,w/2])for(const b of [-d/2,d/2])if(!contains(poly,x+a,z+b))return false
    return true
   }
   const candidates=[]
   for(let x=left;x<=right;x+=.25)for(let z=back;z<=front;z+=.25){
    candidates.push([x,z,(x-ox)**2+(z-oz)**2])
   }
   candidates.push([ox,oz,0])
   candidates.sort((a,b)=>a[2]-b[2])
   for(const k of [1,.93,.85,.76,.65,.55]){
    const w=width*k,d=depth*k
    for(const [x,z] of candidates){
     if(!open(x,z,w,d))continue
     for(const [kind,px,y,pz,u,h,v,c,a,b] of assembly)
      shape(kind,x+(px-ox)*k,y*k,z+(pz-oz)*k,u*k,h*k,v*k,c,a,b)
     const box=[x,z,w,d,top*k].map(q)
     bounds.push(box)
     occupied.push(box)
     return
    }
   }
   if(!optional)throw Error('No space for equipment in '+cells[index][2])
  }
 }
}
