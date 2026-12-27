// No server required. With a filename, inspect the actual distributed pack.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {buildOrbit} from '../../tools/arcade/orbit.mjs'
import {contains} from '../../tools/arcade/orbit-layout.mjs'
import {repairNetwork} from '../../tools/arcade/orbit-navigation.mjs'

function preview(){
 let result,parts=[]
 const group=make=>{
  const save=parts
  parts=[]
  make()
  const data=parts
  parts=save
  return data
 }
 const shape=(kind,x,y,z,w,h,d,c,yaw=0,roll=0)=>parts.push([kind,x,y,z,w,h,d,c,yaw,roll])
 const draw=kind=>(...args)=>shape(kind,...args)
 const pack=(id,name,min,time,modes,scenes,models,tip,extra)=>{result={scenes,...extra}}
 buildOrbit({shape,group,pack,box:draw('b'),tube:draw('c'),ball:draw('s'),light:draw('l')})
 result.scenes[0].nav=repairNetwork(result.scenes[0])
 return result
}

const pack=process.argv[2]?JSON.parse(gunzipSync(readFileSync(process.argv[2]))):preview()
const {cells,portals,segments,bounds,steelwork,polygons,plating,routes}=pack.scenes[0]
assert.equal(cells.length,31)
assert.equal(polygons.length,cells.length)
assert.equal(plating.length,cells.length)
assert.equal(routes.length,7)
assert.equal(portals.length,44+routes.length)
assert.equal(pack.stations.length,16)
const fixed=[[0,0],[-10,-10],[0,-10],[10,-10],[10,0],[10,10],[0,10],[-10,10],
 [-30,0],[30,0],[0,-30],[-10,-20],[10,-20],[-20,30],[20,30],[0,30]]
assert.deepEqual(pack.stations.map(s=>s.slice(1,3)),fixed)
const boxes=bounds.slice(0,steelwork)
const blocked=(x,z,r=0,set=bounds)=>set.some(([u,v,w,d])=>Math.abs(x-u)<w/2+r&&Math.abs(z-v)<d/2+r)
const cross=([x,z],[a,b],[u,v])=>(a-x)*(v-z)-(b-z)*(u-x)
const intersects=(a,b,c,d)=>cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0
const edges=new Map(),areas=[]
for(const [id,poly] of polygons.entries()){
 const [x,z,,station]=cells[id]
 assert.ok(contains(poly,x,z)&&!blocked(x,z,.55),'blocked anchor '+id)
 if(station>=0)assert.deepEqual([x,z],fixed[station])
 assert.equal(new Set(poly.map(String)).size,poly.length)
 let twice=0
 for(const [i,a] of poly.entries()){
  assert.ok(a.every(v=>Number.isFinite(v)&&Math.abs(v)<39.5))
  const b=poly[(i+1)%poly.length]
  twice+=cross([0,0],a,b)
  const key=String([a,b]),reversed=edges.get(String([b,a]))
  assert.ok(!edges.has(key),'duplicate directed edge '+key)
  if(reversed){
   assert.equal(reversed.rooms.length,1)
   reversed.rooms.push(id)
  }else edges.set(key,{a,b,rooms:[id]})
 }
 assert.ok(twice>0,'incorrect winding '+id)
 areas.push(Math.round(twice*50)/100)
}
assert.equal(new Set(areas).size,31)
assert.ok(Math.max(...areas)/Math.min(...areas)>4)
for(const {a,b,rooms} of edges.values()){
 for(const {a:c,b:d} of edges.values())assert.ok(!intersects(a,b,c,d),'crossing boundaries '+[a,b,c,d])
 if(rooms.length===1)for(let i=0;i<=20;i++){
  const x=a[0]+(b[0]-a[0])*i/20,z=a[1]+(b[1]-a[1])*i/20
  assert.ok(blocked(x,z,0,boxes),'hull breach '+[x,z])
 }
}
for(const [x,z,u,v] of segments){
 assert.ok([...edges.values()].some(({a,b})=>
  [[x,z],[u,v]].every(p=>Math.abs(cross(a,b,p))<.01&&
   p.every((n,i)=>n>=Math.min(a[i],b[i])-.001&&n<=Math.max(a[i],b[i])+.001))),
 'wall detached from polygon '+[x,z,u,v])
}
const graph=cells.map(()=>new Set())
for(const [x,z,vertical,width,i,j] of portals){
 assert.ok(width>2&&!blocked(x,z,.55),'blocked gate '+[i,j])
 assert.ok([...edges.values()].some(({rooms})=>rooms.includes(i)&&rooms.includes(j)))
 graph[i].add(j);graph[j].add(i)
 const route=routes.find(r=>r.a===i&&r.b===j)
 const points=route?.points||[cells[i],cells[j]]
 if(!route)assert.deepEqual([cells[i][0]+(vertical?10:0),cells[i][1]+(vertical?0:10)],cells[j].slice(0,2))
 else {
  assert.deepEqual(points[0],cells[i].slice(0,2))
  assert.deepEqual(points.at(-1),cells[j].slice(0,2))
 }
 for(let l=1;l<points.length;l++){
  const [a,b]=points[l-1],[c,d]=points[l]
  const n=Math.ceil(Math.hypot(c-a,d-b)*20)
  for(let k=0;k<=n;k++){
   const u=a+(c-a)*k/n,v=b+(d-b)*k/n
   assert.ok(!blocked(u,v,.55),'blocked approach '+[i,j,u,v])
   assert.ok(contains(polygons[i],u,v)||contains(polygons[j],u,v),'missing floor '+[i,j,u,v])
  }
 }
}
const visited=new Set([0])
for(const id of visited)for(const other of graph[id])visited.add(other)
assert.equal(visited.size,cells.length)
// Check the actual next-hop table from every junction. The segments swept by
// the pilot's radius must clear every bulkhead and every piece of equipment.
const {points,next}=pack.scenes[0].nav
const checked=new Set()
let directions=0
for(let start=0;start<points.length;start++)for(let goal=0;goal<fixed.length;goal++){
 let node=start
 for(let i=0;i<points.length&&node!==goal;i++){
  const hop=next[node][goal]
  assert.ok(Number.isInteger(hop)&&points[hop]&&hop!==node,'invalid route '+[node,goal,hop])
  const key=[node,hop].sort((a,b)=>a-b).join(':')
  if(!checked.has(key)){
   const [x,z]=points[node],[u,v]=points[hop],dx=Math.abs(u-x),dz=Math.abs(v-z)
   for(const [a,b,w,d] of bounds){
    const r=w/2+.55,s=d/2+.55
    if(Math.abs(a-(x+u)/2)>r+dx/2||Math.abs(b-(z+v)/2)>s+dz/2)continue
    assert.ok(Math.abs(cross([x,z],[u,v],[a,b]))>r*dz+s*dx,'map directs pilot through obstacle '+key)
   }
   checked.add(key)
  }
  node=hop
 }
 assert.equal(node,goal,'navigation loop '+[start,goal])
 directions++
}
for(let n=5;n<=16;n++)for(let i=0;i<n;i++){
 let a=2*Math.PI*i/n
 if(n%2===0)a-=Math.PI/n*Math.sin(a/2)
 const r=Math.max(2.5,n*.207),x=r*Math.sin(a),z=r*Math.cos(a)
 assert.ok(!blocked(x,z,.55)&&contains(polygons[0],x,z),'blocked spawn '+[n,i])
}
const furnished=new Set()
for(let i=steelwork;i<bounds.length;i++){
 const [x,z,w,d]=bounds[i]
 const id=polygons.findIndex(p=>contains(p,x,z))
 assert.ok(id>=0,'equipment outside hull '+i)
 furnished.add(id)
 for(const u of [x-w/2,x+w/2])for(const v of [z-d/2,z+d/2])
  assert.ok(contains(polygons[id],u,v),'equipment crosses room boundary '+[i,id])
 for(let j=0;j<i;j++){
  const [u,v,b,c]=bounds[j]
  assert.ok(Math.abs(x-u)>=(w+b)/2||Math.abs(z-v)>=(d+c)/2,'equipment collision '+[i,j])
 }
}
assert.equal(furnished.size,31)
console.log({rooms:areas.length,minArea:Math.min(...areas),maxArea:Math.max(...areas),
 gates:portals.length,segments:segments.length,equipment:bounds.length-steelwork,directions})
