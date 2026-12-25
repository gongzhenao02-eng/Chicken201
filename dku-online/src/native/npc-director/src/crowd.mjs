// Positions in the index are map tiles. It never modifies the shared walk mask.
export function createCrowd(s,coordinate){
 const scale=s.data.meterScale,spacing=.62*scale,spacing2=spacing*spacing;
 const cell=2*scale,buckets=new Map(),doors=new Map();
 const angles=[28,-28,55,-55,82,-82,105,-105,130,-130].map(degrees=>{
  const a=degrees*Math.PI/180;
  return [Math.cos(a),Math.sin(a)];
 });
 let now=0;
 const assigned=new Map();
 function reserve(r,goal){
  if(goal===r.home.map)return goal;
  const taken=p=>{
   for(const q of assigned.values())if(q.scene===p.scene&&(q.x-p.x)**2+(q.y-p.y)**2<spacing2*1.15)return true;
   return false;
  };
  let spot=goal;
  if(taken(goal)){
   // Only use places connected to the pin by a short, clear segment.
   search:for(let ring=1;ring<=4;ring++){
    for(let i=0;i<6*ring;i++){
     const a=i*Math.PI/(3*ring),dx=Math.cos(a)*spacing*1.3*ring,dy=Math.sin(a)*spacing*1.3*ring;
     const p={scene:goal.scene,x:goal.x+dx,y:goal.y+dy};
     if(taken(p))continue;
     let clear=true;
     for(let j=1;j<=ring*9;j++)if(!s.clear(goal.x+dx*j/(ring*9),goal.y+dy*j/(ring*9),goal.scene)){clear=false;break;}
     if(clear){spot=p;break search;}
    }
   }
  }
  assigned.set(r.n.id,spot);
  return spot;
 }
 function key(scene,x,y){return scene+'/'+Math.floor(x/cell)+'/'+Math.floor(y/cell);}
 function put(r,x,y){
  const k=key(r.scene,x,y);
  if(k!==r.bucket){
   buckets.get(r.bucket)?.delete(r);
   if(!buckets.has(k))buckets.set(k,new Set());
   buckets.get(k).add(r);r.bucket=k;
  }
  r.cx=x;r.cy=y;
 }
 function begin(rows,dt){
  now+=dt;
  for(const group of buckets.values())group.clear();
  if(buckets.size>rows.length*4+32)buckets.clear();
  for(const r of rows){
   r.bucket=null;r.waiting=false;
   put(r,...coordinate(r.frame.position,r.scene));
  }
 }
 function blocker(r,x,y,scene=r.scene){
  const low=Math.floor((x-spacing)/cell),left=Math.floor((y-spacing)/cell);
  for(let i=low;i<=Math.floor((x+spacing)/cell);i++)
   for(let j=left;j<=Math.floor((y+spacing)/cell);j++){
    const group=buckets.get(scene+'/'+i+'/'+j);if(!group)continue;
    for(const other of group){
     if(other===r)continue;
     const d=(other.cx-x)**2+(other.cy-y)**2;
     if(d>=spacing2)continue;
     // Allow two coincident imported spawns to separate.
     if(scene!==r.scene||d<=(other.cx-r.cx)**2+(other.cy-r.cy)**2+1e-9)return other;
    }
   }
  return null;
 }
 function steer(r,step,dx,dy,hit){
  // Right-biased for head-on traffic. A following guide yields to the leader.
  if(hit?.frame.moving&&Math.sin(hit.frame.heading)*dx+Math.cos(hit.frame.heading)*dy>.65)return null;
  const sign=hit&&dx*(hit.cy-r.cy)-dy*(hit.cx-r.cx)>.02?-1:1;
  for(const [c,t] of angles){
   const u=dx*c-dy*t*sign,v=dy*c+dx*t*sign;
   const x=r.cx+step*u,y=r.cy+step*v;
   if(!s.clear(x,y,r.scene)||blocker(r,x,y))continue;
   const look=.23*scale;
   if(!s.clear(x+u*look,y+v*look,r.scene)||blocker(r,x+u*look,y+v*look))continue;
   return [x,y];
  }
  return null;
 }
 // Repeated steering can oscillate at a narrow corner. A bounded search
 // finds a way around the group without modifying the global route graph.
 function bypass(r,route){
  if(now<(r.checkAfter??0))return false;
  r.checkAfter=now+1.25;
  const [tx,ty]=route.points[route.index];
  const hop=.19*scale,limit=20,side=2*limit+1;
  const origin={x:r.cx,y:r.cy,i:0,j:0};
  const queue=[origin],seen=new Uint8Array(side*side);
  let best=origin,score=Math.hypot(tx-r.cx,ty-r.cy);
  for(let k=0;k<queue.length&&score>hop;k++){
   const p=queue[k];
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
    const i=p.i+a,j=p.j+b;
    if(Math.abs(i)>limit||Math.abs(j)>limit||(!i&&!j))continue;
    const index=(i+limit)*side+j+limit;
    if(seen[index])continue;
    const x=origin.x+i*hop,y=origin.y+j*hop;
    if(!s.clear(x,y,r.scene)||blocker(r,x,y))continue;
    if(!s.clear((p.x+x)/2,(p.y+y)/2,r.scene)||blocker(r,(p.x+x)/2,(p.y+y)/2))continue;
    seen[index]=1;
    const item={x,y,i,j,parent:p};
    queue.push(item);
    const cost=Math.hypot(x-tx,y-ty);
    if(cost<score){best=item;score=cost;}
   }
  }
  if(best===origin)return false;
  const path=[];
  for(let p=best;p.parent;p=p.parent)path.push([p.x,p.y]);
  // Replace any unfinished temporary bypass, keeping all original waypoints.
  route.points.splice(route.index,Math.max(0,(route.resume??0)-route.index),...path.reverse());
  route.resume=route.index+path.length;
  route.detour=true;
  return true;
 }
 function enter(r,door,dest){
  if(doors.get(door.id)>now)return null;
  // An exit may be occupied by someone using the same door in reverse.
  for(let i=-1;i<12;i++){
   const angle=i*Math.PI/6,radius=i===-1?0:spacing*1.2;
   const x=dest.x+radius*Math.cos(angle),y=dest.y+radius*Math.sin(angle);
   if(!s.clear(x,y,dest.scene)||blocker(r,x,y,dest.scene))continue;
   if(i!==-1&&![.25,.5,.75].every(t=>s.clear(dest.x+(x-dest.x)*t,dest.y+(y-dest.y)*t,dest.scene)))continue;
   doors.set(door.id,now+.45);
   return {x,y};
  }
  return null;
 }
 function patrol(r,p){
  const [x,y]=coordinate(p,r.scene);
  if(blocker(r,x,y)){r.waiting=true;return false;}
  put(r,x,y);return true;
 }
 return {begin,put,blocker,steer,bypass,enter,patrol,reserve,release:id=>assigned.delete(id),
  reset(){doors.clear();assigned.clear();}};
}
