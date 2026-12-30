// East and south, in metres. All views, collision tests and routes use the same
// wall centre-lines. Keep the old campus graph separate from indoor floors.
import {stairs122} from './stairs122.mjs';
const contains=([a,b,c,d],x,y)=>x>=a&&x<=c&&y>=b&&y<=d;
const any=(rects,x,y)=>rects?.some(r=>contains(r,x,y));
export const inPlan=(f,x,y)=>(!f.dome||Math.hypot(x-2.5,y-2.5)<=2.16)&&any(f.outline,x,y)&&!any(f.voids,x,y);
export function partitions(f,above){
 const cells=[],edges=[],groups=new Map();
 const rects=[...f.outline,...f.voids||[],...above?.voids||[],...f.outdoor||[]];
 const axes=i=>Array.from(new Set(rects.flatMap(q=>[q[i],q[i+2]]))).sort((a,b)=>a-b);
 const xs=axes(0),ys=axes(1);
 // Split only at real plan edges. Adjacent rectangles never create internal
 // glass walls. Neighbouring floor holes cut the underside of the level above.
 function face(x,y,X,Y,u,v){
  if(inPlan(f,u,v))return;
  const role=any(f.voids,u,v)?'rail':any(f.outdoor,(x+X)/2,(y+Y)/2)?'terrace':'edge';
  const key=[role,x===X?'v'+x:'h'+y,Math.sign(u-(x+X)*.5),Math.sign(v-(y+Y)*.5)].join('/');
  const last=groups.get(key);
  if(last&&last[2]===x&&last[3]===y){last[2]=X;last[3]=Y;}
  else{const seg=[x,y,X,Y,role];groups.set(key,seg);edges.push(seg);}
 }
 for(let j=1;j<ys.length;j++)for(let i=1;i<xs.length;i++){
  const a=xs[i-1],b=ys[j-1],c=xs[i],d=ys[j],x=(a+c)/2,y=(b+d)/2;
  if(!inPlan(f,x,y))continue;
  cells.push([a,b,c,d,!!any(above?.voids,x,y),!!any(f.outdoor,x,y)]);
  face(a,b,c,b,x,b-.001);face(a,d,c,d,x,d+.001);
  face(a,b,a,d,a-.001,y);face(c,b,c,d,c+.001,y);
 }
 return {cells,edges};
}
export function prepare(building,level,k,legacy=false){
 const f=building.floors[level],above=building.floors[level+1];
 const {cells,edges}=partitions(f,above);
 const {stairs,cuts,cores}=legacy?{stairs:[],cuts:[],cores:f.cores}:stairs122(building,level);
 const w=Math.ceil(Math.max(...f.outline.map(a=>a[2]))*k)+1;
 const h=Math.ceil(Math.max(...f.outline.map(a=>a[3]))*k)+1;
 const mask=new Uint8Array(Math.ceil(w*h/8));
 const walk=i=>!!(mask[i>>3]&(1<<(i&7)));
 const test=(x,y)=>Number.isFinite(x+y)&&x>=0&&y>=0&&x<=w-1&&y<=h-1&&walk(Math.round(y)*w+Math.round(x));
 // Fill the union of footprints, then clear every opening. Compare
 // grid centres in metres, as in inPlan, so an inclusive edge is not
 // rounded differently by multiplying its endpoints by the scale.
 function paint(rectangles,erase){
  for(const [a,b,c,d] of rectangles){
   let first=0,last=w-1;
   while(first<w&&first/k<a)first++;
   while(last>=first&&last/k>c)last--;
   for(let y=0;y<h;y++){
    if(y/k<b||y/k>d)continue;
    const end=y*w+last;
    for(let p=y*w+first;p<=end;p++){
     const bit=1<<(p&7);
     if(erase)mask[p>>3]&=~bit;
     else mask[p>>3]|=bit;
    }
   }
  }
 }
 if(f.dome){
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const p=y*w+x;
   if(inPlan(f,x/k,y/k))mask[p>>3]|=1<<(p&7);
  }
 }else{
  paint(f.outline,false);
  if(f.voids)paint(f.voids,true);
 }
 const rects=[];
 function block(x,y,width,depth,deg=0,pad=.32){
  const c=Math.cos(deg*Math.PI/180),s=Math.sin(deg*Math.PI/180),a=width/2+pad,b=depth/2+pad;
  const rx=Math.abs(c*a)+Math.abs(s*b),ry=Math.abs(c*b)+Math.abs(s*a);
  const right=Math.min(w-1,Math.floor((x+rx)*k)),bottom=Math.min(h-1,Math.floor((y+ry)*k));
  for(let j=Math.max(0,Math.ceil((y-ry)*k));j<=bottom;j++)for(let i=Math.max(0,Math.ceil((x-rx)*k));i<=right;i++){
   const u=i/k-x,v=j/k-y,p=j*w+i;
   if(Math.abs(u*c+v*s)<=a&&Math.abs(v*c-u*s)<=b)mask[p>>3]&=~(1<<(p&7));
  }
  rects.push([x,y,width,depth,deg]);
 }
 for(const [a,b,c,d] of [...edges,...f.walls||[]])block((a+c)/2,(b+d)/2,Math.hypot(c-a,d-b),.15,Math.atan2(d-b,c-a)*180/Math.PI);
 for(const [a,b,c,d] of f.blocks||[])block((a+c)/2,(b+d)/2,c-a,d-b);
 for(const [,x,y,u,v,r] of f.props||[])block(x,y,u,v,r);
 for(const [i,[x,y,t]] of (cores||[]).entries()){
  if(f.customCores?.includes(i)||t==='stair'&&stairs.length)continue;
  // The door trim and call panel project beyond the shaft. Allow for a
  // half-cell of rounding as well as the shoulder clearance, leaving the
  // back and both sides where they were. Keep the V118 mask for imports.
  if(t==='lift'&&!legacy)block(x,y-1.54,2.4,1.82);
  else block(x,y-1.65,2.4,1.6);
 }
 const solidCount=rects.length;
 for(const [a,b,c,d] of cuts)block((a+c)/2,(b+d)/2,c-a,d-b);
 const starts=f.entries?.length?f.entries:cores;
 if(!starts?.length)throw Error(building.code+' has no entrance');
 function closest([x,y],connected){
  const u=x*k,v=y*k;
  if(test(u,v)&&(!connected||connected[Math.round(v)*w+Math.round(u)]))return [x,y];
  let best=Infinity,point;
  for(let p=0;p<w*h;p++){
   if(!walk(p)||connected&&!connected[p])continue;
   const dx=p%w-u,dy=Math.floor(p/w)-v,d=dx*dx+dy*dy;
   if(d<best){best=d;point=[(dx+u)/k,(dy+v)/k];}
  }
  if(!point)throw Error(building.code+' empty');
  return point;
 }
 const origin=closest(starts[0]);
 const visited=new Uint8Array(w*h),queue=new Int32Array(w*h);
 let tail=0;
 function offer(p){if(!visited[p]&&walk(p)){visited[p]=1;queue[tail++]=p;}}
 offer(Math.round(origin[1]*k)*w+Math.round(origin[0]*k));
 for(let i=0;i<tail;i++){
  const p=queue[i];offer(p-1);offer(p+1);offer(p-w);offer(p+w);
 }
 // Disconnected slivers between cabinets and glazing are never spawn points.
 let unreachable=0;
 for(let p=0;p<w*h;p++)if(walk(p)&&!visited[p]){unreachable++;mask[p>>3]&=~(1<<(p&7));}
 const adjustments=[];
 function anchor(a,name){
  const pos=closest(a,visited),d=Math.hypot(pos[0]-a[0],pos[1]-a[1]);
  if(d>.0001)adjustments.push([name,+d.toFixed(3)]);
  return [...pos,...a.slice(2)];
 }
 const fix=a=>(a||[]).map((v,i)=>anchor(v,v[2]||'entry'+i));
 const anchors=Object.fromEntries(Object.entries(f.anchors||{}).map(([id,a])=>[id,anchor(a,id)]));
 const seats=Object.entries(anchors).filter(([id])=>id.startsWith('seat:')).map(([,a])=>[a[0],.392,a[1],.61,.116,.54]);
 // Used only for an old, verified position displaced by a new wall or
 // cabinet. Search outward and stop as soon as the next ring cannot win.
 function closestWalkable(mx,my){
  let best=Infinity,answer=null;
  const u=mx*k,v=my*k,x=Math.round(u),y=Math.round(v);
  function offerPoint(a,b){
   if(!test(a,b))return;
   const d=(a-u)**2+(b-v)**2;
   if(d<best){best=d;answer=[a/k,b/k];}
  }
  for(let n=0;n<=Math.max(w,h);n++){
   for(let m=-n;m<=n;m++){
    offerPoint(x+m,y-n);offerPoint(x+m,y+n);
    if(m!==-n&&m!==n){offerPoint(x-n,y+m);offerPoint(x+n,y+m);}
   }
   if((n+.5)**2>=best)return answer;
  }
  return origin;
 }
 return {b:building,f,k,level,mask,w,h,rects,solidCount,edges,cells,test,seats,adjustments,unreachable,closestWalkable,area:tail/k/k,
  entries:fix(f.entries),cores:fix(cores),stairs,cuts,poi:fix(f.poi),bridge:f.bridge?anchor(f.bridge,'link'):null,anchors};
}
// 4-neighbour routes are computed only on demand. Do not cut corners through
// the handrails at an atrium or across two overlapping partitions.
export function trace119(g,from,to){
 if(!g.test(...from)||!g.test(...to))return null;
 const {w,h,mask}=g,n=w*h,first=Math.round(from[0])+Math.round(from[1])*w,last=Math.round(to[0])+Math.round(to[1])*w;
 const links=new Int32Array(n).fill(-1),queue=new Int32Array(n);
 let t=1;queue[0]=first;links[first]=first;
 const dirs=[-1,1,-w,w];
 for(let i=0;i<t&&links[last]<0;i++)for(const d of dirs){
  const p=queue[i]+d;
  if(links[p]===-1&&(mask[p>>3]&(1<<(p&7)))){links[p]=queue[i];queue[t++]=p;}
 }
 if(links[last]<0)return null;
 const pts=[to];let dir=0;
 for(let p=last;p!==first;p=links[p]){
  if(dir!==p-links[p])pts.push([p%w,Math.floor(p/w)]);
  dir=p-links[p];
 }
 pts.push([first%w,Math.floor(first/w)],from);
 return pts.reverse().filter((p,i,a)=>!i||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>.00001);
}
