// Seat coordinates are in game units. Cushion dimensions in scene.boxes are metres.
// Never mark a blocked cell walkable. Passage performs every step through Motion.
const distance=Math.hypot;
// Two legacy seats share their exact location with a facility pin. Keep all
// the pin actions and offer the associated seat from the same context menu.
export function nearbySeat(s,t){
  if(t?.kind==='SEAT')return t;
  if(t?.kind!=='FACILITY')return null;
  return s.nearby.get(t.scene)?.find(v=>v.kind==='SEAT'&&distance(v.x-t.x,v.y-t.y)<.02);
}
export function seatPlan(s,t,pose='seated'){
  if(!t||t.kind!=='SEAT'||s.scene!==t.scene||s.travel.vertical)return null;
  const {meterScale:u,motion}=s.data,scene=s.data.scenes[t.scene];
  const [cx,cz]=s.world(t.x,t.y);
  const box=Object.values(scene.boxes).flat().find(([x,y,z,w,h,d])=>
    Math.abs(x-cx)<.03&&Math.abs(z-cz)<.03&&w>.5&&d>.4&&y+h*.5>.29&&y+h*.5<.85);
  if(!box)return null;
  const [x,y,z,w,h,d]=box;
  const seat={id:t.id,scene:t.scene,x,z,front:d/2,top:y+h/2,pose};
  const tx=t.x,ty=t.y+u*(seat.front+.22);
  const sx=Math.round(s.x),sy=Math.round(s.y),start=[sx,sy,null,0];
  const queue=[start],seen=new Set([sy*scene.w+sx]);
  let cost=Infinity,best;
  // Short bounded flood fill. Several legacy rooms have a very narrow aisle
  // or even a solid cell underneath the cushion. A side approach is valid.
  for(let i=0;i<queue.length;i++){
    const node=queue[i],[a,b,,n]=node;
    const score=distance(a-tx,b-ty)+.014*n;
    if(score<cost){best=node;cost=score;}
    if(n>motion.reach*1.8)continue;
    for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
      const col=a+dx,row=b+dz,k=col+row*scene.w;
      if(seen.has(k)||!s.clear(col,row))continue;
      seen.add(k);queue.push([col,row,node,n+1]);
    }
  }
  if(!best||distance(best[0]-t.x,best[1]-t.y)>u*1.58)return null;
  const points=[];
  for(let node=best;node;node=node[2])points.unshift(node.slice(0,2));
  // A sub-cell finish stays inside the reachable cell even in a 1-cell aisle.
  const last=points.at(-1);
  for(const [i,v] of [tx,ty].entries())last[i]+=Math.max(-.41,Math.min(.41,v-last[i]));
  function visible(ax,az,bx,bz){
    const steps=Math.ceil(12*distance(ax-bx,az-bz));
    let px=ax,pz=az;
    for(let i=1;i<=steps;i++){
      const x=ax+(bx-ax)*i/steps,z=az+(bz-az)*i/steps;
      if(!s.clear(x,z)||!s.clear(x,pz)||!s.clear(px,z))return false;
      px=x;pz=z;
    }
    return true;
  }
  const route=[];
  let a=s.x,b=s.y;
  for(let i=0;i<points.length;){
    let j=points.length-1;
    while(j>i&&!visible(a,b,...points[j]))j--;
    if(!visible(a,b,...points[j]))return null;
    route.push(points[j]);[a,b]=points[j];i=j+1;
  }
  return {points:route,speed:s.data.cast.gaits.walk,seat};
}

// Only a visual offset between the floor cell and the middle of the cushion.
// Keep the authoritative position, the save file and multiplayer data intact.
export function alignSeat(o,s,stride,sitting,name,p,dt){
  const seat=s.seatTarget;
  const active=sitting&&!s.closeup&&seat&&seat.scene===s.scene;
  const pivot=o.pivot;
  if(active){
    if(!o.seat||o.seat.id!==seat.id){
      o.seat={...seat,elapsed:0,dx:seat.x-pivot.position.x,
        dz:seat.z+seat.front-.143*pivot.scale.y-pivot.position.z,
        yaw:Math.atan2(Math.sin(stride.yaw),Math.cos(stride.yaw))};
    }
    const info=o.seat;
    info.elapsed+=dt;
    const u=Math.min(1,info.elapsed/.42);
    stride.yaw=info.yaw*(1-u*u*(3-2*u));
    pivot.rotation.y=stride.yaw;
  }
  const info=o.seat;
  if(!info||s.closeup||info.scene!==s.scene){o.seat=null;o.seatHeight=0;return;}
  const elapsed=Math.max(0,Math.min(1,active?info.elapsed/.72:name==='standUp'?1-p:(info.weight||0)-dt/.29));
  const weight=active||name==='standUp'?elapsed*elapsed*(3-2*elapsed):elapsed;
  info.weight=weight;
  pivot.position.x+=info.dx*weight;pivot.position.z+=info.dz*weight;
  o.seatHeight=info.top/pivot.scale.y;
  if(!weight&&!active){o.seat=null;o.seatHeight=0;}
}
