// Positions in the index are map tiles. It never modifies the shared walk mask.
export function createCrowd(s,coordinate){
 const scale=s.data.meterScale,spacing=.62*scale,spacing2=spacing*spacing;
 const cell=2*scale,buckets=new Map(),doors=new Map(),active=[];
 let count=0;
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
 // Assign one bucket table per scene. Numeric keys cover the campus,
 // including negative coordinates. Keep off-grid imports collision-free.
 function cellKey(i,j){
  return i>=-32768&&i<32768&&j>=-32768&&j<32768?i*65536+j:i+'/'+j;
 }
 function put(r,x,y){
  let scene=buckets.get(r.scene);
  if(!scene){scene=new Map();buckets.set(r.scene,scene);}
  const k=cellKey(Math.floor(x/cell),Math.floor(y/cell));
  let group=scene.get(k);
  if(!group){group=[];scene.set(k,group);count++;}
  if(k!==r.bucket||r.bucketScene!==r.scene){
   if(r.bucket!==null&&r.bucket!==undefined){
    const prev=buckets.get(r.bucketScene)?.get(r.bucket);
    const index=prev?.indexOf(r);
    if(index>=0)prev.splice(index,1);
   }
   if(!group.length)active.push(group);
   group.push(r);r.bucket=k;r.bucketScene=r.scene;
  }
  r.cx=x;r.cy=y;
 }
 function begin(rows,dt){
  now+=dt;
  for(const group of active)group.length=0;
  active.length=0;
  if(count>rows.length*4+32){buckets.clear();count=0;}
  for(const r of rows){
   r.bucket=null;r.waiting=false;
   const [x,y]=coordinate(r.frame.position,r.scene);
   put(r,x,y);
  }
 }
 function blocker(r,x,y,scene=r.scene){
  const table=buckets.get(scene);
  if(!table)return null;
  const low=Math.floor((x-spacing)/cell),left=Math.floor((y-spacing)/cell);
  const high=Math.floor((x+spacing)/cell),right=Math.floor((y+spacing)/cell);
  for(let i=low;i<=high;i++)
   for(let j=left;j<=right;j++){
    const group=table.get(cellKey(i,j));if(!group)continue;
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
 // Only one guide runs this synchronous search at a time. Reuse a
 // bounded work queue and reconstruct just the chosen path.
 const hop=.19*scale,limit=20,side=2*limit+1,center=limit*side+limit;
 const queue=new Uint16Array(side*side),parent=new Int16Array(side*side);
 function bypass(r,route){
  if(now<(r.checkAfter??0))return false;
  r.checkAfter=now+1.25;
  const [tx,ty]=route.points[route.index];
  const ox=r.cx,oy=r.cy;
  parent.fill(-1);parent[center]=center;
  queue[0]=center;
  let end=1,best=center,score=Math.hypot(tx-ox,ty-oy);
  for(let k=0;k<end&&score>hop;k++){
   const p=queue[k],pi=Math.floor(p/side)-limit,pj=p%side-limit;
   const px=ox+pi*hop,py=oy+pj*hop;
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
    const i=pi+a,j=pj+b;
    if(Math.abs(i)>limit||Math.abs(j)>limit)continue;
    const index=p+a*side+b;
    if(parent[index]!==-1)continue;
    const x=ox+i*hop,y=oy+j*hop;
    // A blocked cell stays blocked throughout this search. A blocked
    // midpoint, however, may be approached from a different edge.
    if(!s.clear(x,y,r.scene)||blocker(r,x,y)){parent[index]=-2;continue;}
    if(!s.clear((px+x)/2,(py+y)/2,r.scene)||blocker(r,(px+x)/2,(py+y)/2))continue;
    parent[index]=p;
    queue[end++]=index;
    const cost=Math.hypot(x-tx,y-ty);
    if(cost<score){best=index;score=cost;}
   }
  }
  if(best===center)return false;
  const path=[];
  for(let p=best;p!==center;p=parent[p]){
   path.push([ox+(Math.floor(p/side)-limit)*hop,oy+(p%side-limit)*hop]);
  }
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
