// A* on the walkable floor, with explicitly modelled stair links. All edges
// are swept against the same substep sampler as manual steering before use.
import g from './plan.mjs';
const D=.2,W=242,H=431,N=W*H;
const vec=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// Only installAB opts into the index made from this release's makeFloor.
// Unit tests, custom fields and unbuilt sources keep the live calculation.
const floorIndex=null;
function restorePlane(row){
 const [values,encoded]=row,bytes=atob(encoded);
 const cells=new Float32Array(N),visible=new Float32Array(N);
 let n=0;
 for(let i=0;i<bytes.length;i+=2){
  const run=bytes.charCodeAt(i)|(bytes.charCodeAt(i+1)<<8);
  const [height,publicCell]=values[run&15],end=n+(run>>>4);
  cells.fill(height??NaN,n,end);
  visible.fill(publicCell?height:NaN,n,end);
  n=end;
 }
 if(n!==N)throw Error('Invalid AB floor index');
 return {cells,visible};
}
export function navigatorFor(field,standard=false){
 const pos=id=>[id%W*D-19,Math.floor(id/W)*D-35];
 const cache=[null,null,null],cost=new Float32Array(N),prev=new Int32Array(N),heap=[],seen=new Uint8Array(N);
 let tree=field.eventOn;
 function plane(k){
  if(tree!==field.eventOn){cache[0]=null;tree=field.eventOn;}
  let a=cache[k];if(a)return a;
  if(standard&&floorIndex&&k>=0&&k<3){
   const state=restorePlane(floorIndex[k===0&&!tree?3:k]);
   accessible[k]=state;
   return cache[k]=state.cells;
  }
  a=cache[k]=new Float32Array(N);
  for(let i=0;i<N;i++)a[i]=field.layer(i%W*D-19,Math.floor(i/W)*D-35,k);
  return a;
 }
 function find(p,k,map){
  const ix=Math.round((p.x+19)/D),iy=Math.round((p.y+35)/D);let id=-1,best=Infinity;
  for(let r=1;r<=4&&id<0;r++)
   for(let j=iy-r;j<=iy+r;j++)for(let i=ix-r;i<=ix+r;i++){
    const n=i+W*j;if(!Number.isFinite(map[n]))continue;
    const [x,y]=pos(n),v=(x-p.x)**2+(y-p.y)**2;
    if(v<best&&field.segment(p,{x,y,k,z:map[n]})){id=n;best=v;}
   }
  return id;
 }
 function put(id,w){
  let i=heap.length;
  while(i>0){
   const j=(i-1)>>1;
   if(heap[j][1]<=w)break;
   heap[i]=heap[j];i=j;
  }
  heap[i]=[id,w];
 }
 function pop(){
  const [n]=heap[0],p=heap.pop();
  if(heap.length){
   let i=0;
   while(i*2+1<heap.length){
    let j=i*2+1;
    if(j+1<heap.length&&heap[j+1][1]<heap[j][1])j++;
    if(heap[j][1]>=p[1])break;
    heap[i]=heap[j];i=j;
   }
   heap[i]=p;
  }
  return n;
 }
 const dirs=[1,-1,W,-W,W+1,W-1,1-W,-1-W];
 function flat(a,b){
  if(field.segment(a,b))return [b];
  const k=a.k,m=plane(k),s=find(a,k,m),t=find(b,k,m);
  if(s<0||t<0)return null;
  const tx=t%W,ty=Math.floor(t/W);
  const point=id=>({x:id%W*D-19,y:Math.floor(id/W)*D-35,z:m[id],k});
  heap.length=0;seen.fill(0);cost.fill(Infinity);cost[s]=0;prev[s]=-1;put(s,0);
  while(heap.length){
   const q=pop();if(seen[q])continue;
   seen[q]=1;if(q===t)break;
   for(let j=0;j<8;j++){
    const next=q+dirs[j];
    if(seen[next]||!Number.isFinite(m[next]))continue;
    if(j>=4){
     const u=dirs[j]>0?W:-W;
     if(!Number.isFinite(m[q+u])||!Number.isFinite(m[next-u]))continue;
    }
    const w=cost[q]+(j<4?1:Math.SQRT2);
    if(w>=cost[next]-1e-5||Math.abs(m[next]-m[q])>.199)continue;
    if(!field.segment(point(q),point(next)))continue;
    cost[next]=w;prev[next]=q;
    const dx=Math.abs(tx-(next%W)),dy=Math.abs(ty-Math.floor(next/W));
    put(next,w+Math.max(dx,dy)+.41421356*Math.min(dx,dy));
   }
  }
  if(!seen[t])return null;
  const line=[b];
  for(let id=t;id>=0;id=prev[id])line.push(point(id));
  line.push(a);line.reverse();
  const joined=[];
  for(let i=0;i<line.length-1;){
   let j=i+1;
   // Advance exponentially, then bisect back to the last clear point.
   for(let step=2,high=line.length-1;j<high;){
    const l=Math.min(j+step,high);
    if(field.segment(line[i],line[l])){j=l;step*=2;}
    else {high=l-1;step=Math.max(1,step>>1);}
   }
   if(vec(line[i],line[j])>1e-5)joined.push(line[j]);
   i=j;
  }
  return joined;
 }
 const links=[
  [[g.start-.52,g.Y1],[g.A+.64,g.Y1]],
  [[g.A+.64,g.Y2],[g.start-.55,g.Y2]]
 ];
 function end(k,upper){
  const [x,y]=links[k-3][Number(upper)];
  return field.point(x,y,k-3+Number(upper));
 }
 function flight(a,b,k){
  const lo=Math.min(a.x,b.x),hi=Math.max(a.x,b.x),out=[];
  for(const [x] of g.stairs[k-3]){
   if(x>lo+1e-6&&x<hi-1e-6)out.push(field.point(x,k===3?g.Y1:g.Y2,k));
  }
  out.sort((u,v)=>(u.x-v.x)*Math.sign(b.x-a.x));out.push(b);
  let prev=a;
  for(const p of out){if(!p||!field.segment(prev,p))return null;prev=p}
  return out;
 }
 const order=[0,2,4,1,3];
 function path(a,b){
  if(!a||!b)return null;
  let p=a;
  const out=[a],up=order[b.k]>order[a.k];
  while(p.k!==b.k){
   const k=p.k<3?p.k+(up?3:2):p.k;
   const from=p.k<3?end(k,!up):p;
   if(!from)return null;
   if(from!==p){
    const part=flat(p,from);if(!part)return null;out.push(...part);
   }
   const q=k===b.k?b:end(k,up);if(!q)return null;
   const route=flight(from,q,k);if(!route)return null;
   out.push(...route);p=q;
  }
  if(p!==b){
   const part=p.k<3?flat(p,b):flight(p,b,p.k);
   if(!part)return null;out.push(...part);
  }
  return out;
 }
 // Only shade floor cells connected to this floor's stair landing. A closed room
 // may contain visible furniture and a slab but still have no public entrance.
 const accessible=[null,null,null];
 function publicPlane(k){
  const cells=plane(k);
  if(accessible[k]?.cells===cells)return accessible[k].visible;
  const visible=new Float32Array(N);visible.fill(NaN);
  const seed=k===2?end(4,true):end(3,k===1);
  const i=seed?find(seed,k,cells):-1;
  if(i<0)return visible;
  const point=n=>({x:n%W*D-19,y:Math.floor(n/W)*D-35,z:cells[n],k});
  const todo=[i];visible[i]=cells[i];
  for(let n=0;n<todo.length;n++){
   const j=todo[n],a=point(j);
   for(let d=0;d<4;d++){
    const t=j+dirs[d];
    if(!Number.isFinite(cells[t])||Number.isFinite(visible[t])||
       Math.abs(cells[t]-cells[j])>.199||!field.segment(a,point(t)))continue;
    visible[t]=cells[t];todo.push(t);
   }
  }
  accessible[k]={cells,visible};return visible;
 }
 function connected(p){
  if(!p||p.k>2)return false;
  return find(p,p.k,publicPlane(p.k))>=0;
 }
 return {plane,publicPlane,connected,pos,path,flat,W,H,N,D};
}
