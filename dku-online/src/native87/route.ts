import {approach} from './circuit83.mjs';
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
// Remove redundant detours only near the two re-cut campus footprints.
// Walk the grid exactly, including both side cells of a diagonal corner.
// This runs when a route is planned, never during an animation frame.
function locallyVisible(s,[ax,ay],[bx,by]){
  const u=bx-ax,v=by-ay,sx=Math.sign(u),sy=Math.sign(v);
  let x=Math.round(ax),y=Math.round(ay);
  const ex=Math.round(bx),ey=Math.round(by);
  if(!s.clear(x,y)||!s.clear(ex,ey))return false;
  const dx=sx?Math.abs(1/u):Infinity,dy=sy?Math.abs(1/v):Infinity;
  let ix=sx?(x+.5*sx-ax)/u:Infinity,iy=sy?(y+.5*sy-ay)/v:Infinity;
  const span=Math.max(Math.abs(u),Math.abs(v));
  while(x!==ex||y!==ey){
    if(x!==ex&&y!==ey&&Math.abs(ix-iy)*span<.146&&(!s.clear(x+sx,y)||!s.clear(x,y+sy)))return false;
    if(y===ey||x!==ex&&ix<iy){x+=sx;ix+=dx;}
    else{y+=sy;iy+=dy;}
    if(!s.clear(x,y))return false;
  }
  return true;
}
function localPath(s,path,local){
  const out=[];
  for(let i=0;i<path.length;){
    const a=path[i];
    out.push(a);
    if(!local(...a)){i++;continue;}
    let end=i;
    while(end+1<path.length&&local(...path[end+1]))end++;
    while(end>i+1&&!locallyVisible(s,a,path[end]))end--;
    i=Math.max(i+1,end);
  }
  return out;
}
export function router(data,graph=data.nav,privateEntrance=(id:string)=>false){
  // Shared rooms and the solo A–H halls have distinct destinations at the
  // same address. The player may walk to every gate. Guide trips can only
  // cross doors which actually lead into the shared interior.
  const privateGates=new Set(graph.ports.map(p=>p[2]).filter(privateEntrance));
  const {tiles,coords,arcs,ports}=graph;
  const doors=Object.fromEntries(data.doors.map(d=>[d.id,d])),gate=new Map();
  // Store contiguous adjacency lists. A signed 1-based port denotes a
  // transition in one direction, zero denotes an ordinary walking edge.
  const offset=new Uint32Array(coords.length+1);
  for(const edges of [arcs,ports])for(const edge of edges){
    offset[edge[0]+1]++;offset[edge[1]+1]++;
  }
  for(let i=1;i<offset.length;i++)offset[i]+=offset[i-1];
  const sizeOfArcs=offset[coords.length],tail=offset.slice();
  const adjacent=new Uint32Array(sizeOfArcs),weights=new Float64Array(sizeOfArcs),port=new Int32Array(sizeOfArcs);
  function link(a,b,w,k){
    const i=tail[a]++;
    adjacent[i]=b;weights[i]=w;port[i]=k;
  }
  for(const [a,b] of arcs){
    const w=dist(coords[a],coords[b]);
    link(a,b,w,0);link(b,a,w,0);
  }
  for(const [i,[a,b,id]] of ports.entries()){
    gate.set(id,a);link(a,b,12,i+1);link(b,a,12,-1-i);
  }
  // paths.py splits each scene on 20-unit lines. The largest valid snap
  // is 20 units, so a local 3x3 query also handles points in a doorway.
  const cell=20,grid=new Map();
  for(const [scene,info] of Object.entries(data.scenes)){
    const rows=new Map(),[a,b]=info.slice;
    grid.set(scene,rows);
    function index(i){
      if(!tiles[i])return;
      const [x,y]=tiles[i],key=Math.floor(x/cell)+65536*Math.floor(y/cell);
      if(!rows.has(key))rows.set(key,[]);
      rows.get(key).push(i);
    }
    for(let i=a;i<b;i++)index(i);
    if(scene==='campus'&&graph.extra)for(const i of graph.extra)index(i);
  }
  function tile(scene,x,y){
    const rows=grid.get(scene),center=Math.floor(x/cell)+65536*Math.floor(y/cell);
    let best=Infinity,at=-1,point;
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
      const bucket=rows.get(center+j*65536+k);
      if(!bucket)continue;
      for(const i of bucket){
        const [l,t,r,h]=tiles[i],u=Math.min(r,Math.max(l,x)),v=Math.min(h,Math.max(t,y));
        const cost=(x-u)**2+(y-v)**2;
        if(cost<best||cost===best&&i<at){best=cost;at=i;point=[u,v];}
      }
    }
    return {at,point,best};
  }

  // A single reverse Dijkstra frontier for the active trip. Continue only
  // if the next position is outside the settled set. No per-query node arrays.
  const next=new Int32Array(coords.length),cost=new Float64Array(coords.length);
  // Reuse the signed door indices from the adjacency list. Ordinary edges
  // store zero, avoiding a Map deletion on every successful relaxation.
  // Only a settled route is read, so initialise the roots and overwrite the
  // predecessor and door together whenever a cheaper edge is accepted.
  const settled=new Uint8Array(coords.length),transitions=new Int32Array(coords.length);
  const heap=new Int32Array(coords.length),slot=new Int32Array(coords.length);
  let size=0,signature='';
  function put(i,n){heap[i]=n;slot[n]=i;}
  function offer(n,w){
    let i=slot[n]<0?size++:slot[n];
    cost[n]=w;
    while(i){
      const p=(i-1)>>1;
      if(cost[heap[p]]<=w)break;
      put(i,heap[p]);i=p;
    }
    put(i,n);
  }
  function pop(){
    const top=heap[0],last=heap[--size];
    slot[top]=-1;
    if(size){
      let i=0;
      const weight=cost[last];
      while(i*2+1<size){
        let c=i*2+1;
        if(c+1<size&&cost[heap[c+1]]<cost[heap[c]])c++;
        if(cost[heap[c]]>=weight)break;
        put(i,heap[c]);i=c;
      }
      put(i,last);
    }
    return top;
  }
  function search(source,to,ends,at,guide){
    const key=JSON.stringify([guide,source,to,...ends.keys()]);
    if(signature!==key){
      signature=key;size=0;
      cost.fill(Infinity);slot.fill(-1);settled.fill(0);
      for(const n of ends.keys()){
        next[n]=-1;transitions[n]=0;offer(n,0);
      }
    }
    while(size&&!settled[at]){
      const a=pop(),base=cost[a],end=offset[a+1];
      settled[a]=1;
      for(let i=offset[a];i<end;i++){
        const b=adjacent[i],w=base+weights[i];
        if(w>=cost[b])continue;
        if(port[i]){
          const k=ports[Math.abs(port[i])-1][2];
          // We are relaxing b -> a, the reverse of the stored arc.
          if(guide&&privateGates.has(k))continue;
          const area=doors[k].scene;
          if(area!=='water-pavilion'&&area!==(port[i]>0?source:to))continue;
        }
        transitions[b]=port[i];next[b]=a;offer(b,w);
      }
    }
    return settled[at];
  }
  function plan(s,id,guide=false){
    let t=typeof id==='object'?id:id==='track'?data.startLine:data.targets[id]??data.moments?.[id];
    if(!t)return null;
    if(t.anchor)t=data.targets[t.anchor];
    if(t.retired)t=data.targets[doors[t.id].replacement];
    // The old map pin is inside a fenced break. End the walking route
    // on the adjacent playable side, keeping the landmark and label intact.
    if(t.id==='place:tennis-courts')t={...t,x:1460,y:259};
    const building=t.kind==='PLACE'||t.kind==='GATE';
    const choices=building?(t.doors||[]).filter(k=>gate.has(k)):[];
    if(choices.some(k=>doors[k].scene===s.scene&&(t.kind==='PLACE'||k===s.last)))
      return {points:[],via:s.last,cost:0,inside:true,all:[]};
    const to=t.scene||'campus',from=tile(s.scene,s.x,s.y);
    if(from.best>100)return null;
    const ends=new Map(choices.map(k=>[gate.get(k),k]));
    let end=null;
    if(!ends.size){
      if(!Number.isFinite(t.x))return null;
      end=tile(to,t.x,t.y);
      if(end.best>400)return null;
      ends.set(end.at,'');
    }
    if(!search(s.scene,to,ends,from.at,guide))return null;
    const all=[],transfers=[],points=[[s.x,s.y],from.point];
    for(let i=from.at;i>=0;i=next[i]){
      all.push(i);
      if(!transfers.length)points.push(coords[i]);
      if(transitions[i])transfers.push(ports[Math.abs(transitions[i])-1][2]);
    }
    const goal=ends.get(all.at(-1)),via=transfers[0]||goal;
    if(end&&!via)points.push(end.point);
    const short=[];
    for(const p of points){
      if(short.length&&dist(short.at(-1),p)<.01)continue;
      while(short.length>1&&dist(short.at(-2),short.at(-1))+dist(short.at(-1),p)-dist(short.at(-2),p)<.00001)short.pop();
      short.push(p);
    }
    const line=s.scene==='campus'&&graph.local?localPath(s,short,graph.local):short;
    // A rectangle centre can lie on the edge of a blocked cell. On short
    // outdoor walks, prefer the exact clear segment over a detour through
    // those centres. Never shortcut a door, transfer or indoor route.
    if(graph.local&&typeof s.clear==='function'&&s.scene==='campus'&&to==='campus'&&end&&!via&&line.length>2){
      const first=line[0],last=line.at(-1),length=dist(first,last);
      if(length<=25*data.meterScale&&locallyVisible(s,first,last)){
        return {points:[first,last],via,cost:length,all,goal,transfers};
      }
    }
    if(s.scene==='campus'&&to==='campus'&&!via&&end&&
       line.some((p,i)=>i>0&&!locallyVisible(s,line[i-1],p))){
      const actual=approach(s,t.x,t.y);
      if(actual)return {points:actual,via,cost:actual.reduce((v,q,i)=>i?v+dist(actual[i-1],q):0,0),all,goal,transfers};
    }
    return {points:line,via,cost:cost[from.at],all,goal,transfers};
  }
  return {plan:(s,id)=>s.ab?s.ab.plan(id,plan):plan(s,id),
    guides:{plan:(s,id)=>plan(s,id,true)}};
}

// The timetable freezes while it is open. Route to the current snapshot,
// ending outdoors at the shared entrance if the person has already gone in.
export function guideDestination(s,director,row,nav){
  if(!row||s.scene!=='campus')return null;
  const {scene}=row,[x,y]=director.coordinate(row.frame.position,scene);
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Object.hasOwn(s.data.scenes,scene))return null;
  if(scene==='campus')return {scene,x,y};
  const doors=s.data.scenes[scene].doors.filter(id=>s.doors[id]?.active&&
    s.gallery?.door!==id&&!s.dorm?.gate(id));
  if(!doors.length)return null;
  const path=nav.guides.plan(s,{kind:'PLACE',doors});
  return path?.goal||null;
}
