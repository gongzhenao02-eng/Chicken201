// The floor, furniture, route map and camera all share one plan in metres.
// Positive z goes into the page in the scene and up in the map.
import {atriums} from './atriums102.mjs';
import {wings} from './wings102.mjs';
export const plans={...atriums,...wings};
const shapeData=new WeakMap();
function shape(q){
  if(shapeData.has(q))return shapeData.get(q);
  const [x,z,w,d,angle=0]=q,c=Math.cos(angle),s=Math.sin(angle),r=d==null;
  const dx=r?w:(Math.abs(c*w)+Math.abs(s*d))*.5,dz=r?w:(Math.abs(s*w)+Math.abs(c*d))*.5;
  const v={x,z,top:q[5]??Infinity,w:r?w:w*.5,d:r?w:d*.5,c,s,r,dx,dz};
  shapeData.set(q,v);
  return v;
}
// Signed, conservative clearance for a moving lens. At a corner the
// maximum of the two face distances is a lower bound on Euclidean gap.
function faceGap(q,x,z){
  const u=x-q.x,v=z-q.z;
  return q.r?Math.sqrt(u*u+v*v)-q.w:
    Math.max(Math.abs(u*q.c+v*q.s)-q.w,Math.abs(v*q.c-u*q.s)-q.d);
}
function contains(q,x,z,pad,legacy=false){
  const u=x-q.x,v=z-q.z;
  if(Math.abs(u)>q.dx+Math.abs(pad)||Math.abs(v)>q.dz+Math.abs(pad))return false;
  if(q.r)return u*u+v*v<=(q.w+pad)**2;
  const a=Math.abs(u*q.c+v*q.s)-q.w,b=Math.abs(v*q.c-u*q.s)-q.d;
  // A circular player touches the nearest point of the oriented footprint.
  // Padding both axes independently leaves solid air at the four corners.
  if(pad<=0||legacy||a<=0||b<=0)return a<=pad&&b<=pad;
  return a*a+b*b<=pad*pad;
}
// Adjacent floor rectangles overlap in the walk raster. Only the exterior
// edges can hit a camera. Subtract the covered segments once (not per
// frame), notably the 22 narrow strips of the sloping theatre floor.
function outlineGap(floors){
  if(floors.length===1)return (x,z)=>-faceGap(floors[0],x,z);
  const walls=[];
  for(const q of floors)for(const vertical of [true,false])for(const dir of [-1,1]){
    const axis=vertical?q.x+q.dx*dir:q.z+q.dz*dir;
    let spans=[vertical?[q.z-q.dz,q.z+q.dz]:[q.x-q.dx,q.x+q.dx]];
    for(const b of floors){
      if(q===b||Math.abs(axis+dir*.00001-(vertical?b.x:b.z))>(vertical?b.dx:b.dz))continue;
      const lo=vertical?b.z-b.dz:b.x-b.dx,hi=vertical?b.z+b.dz:b.x+b.dx;
      spans=spans.flatMap(([l,r])=>[
        ...(l<lo?[[l,Math.min(lo,r)]]:[]),...(r>hi?[[Math.max(hi,l),r]]:[])
      ]);
    }
    for(const [l,r] of spans)walls.push(vertical?[axis,axis,l,r]:[l,r,axis,axis]);
  }
  return (x,z)=>{
    let gap=Infinity;
    for(const q of walls)gap=Math.min(gap,Math.max(q[0]-x,x-q[1],q[2]-z,z-q[3]));
    for(const q of floors)if(contains(q,x,z,0))return gap;
    return -gap;
  };
}
for(const plan of Object.values(plans)){
  // Keep the V102–106 footprints only for exact validation of old journals.
  const priorFloors=plan.floor.map(shape),prior=plan.blocks.map(shape);
  if(plan.vestibule)plan.floor=[...plan.floor.slice(0,-1),plan.vestibule];
  const floors=plan.floor.map(shape);
  plan.blocks=plan.contacts;
  const obstacles=plan.blocks.map(shape);
  const [tx,tz]=plan.points.talk;
  const npc=shape([tx,tz,.38]);obstacles.push(npc);prior.push(npc);
  plan.wasClear=(x,z)=>priorFloors.some(q=>contains(q,x,z,-.26,true))&&!prior.some(q=>contains(q,x,z,.26,true));
  const bounds=[Math.min(...floors.map(a=>a.x-a.dx)),Math.min(...floors.map(a=>a.z-a.dz)),Math.max(...floors.map(a=>a.x+a.dx)),Math.max(...floors.map(a=>a.z+a.dz))];
  plan.bounds=bounds;
  plan.level=plan.height||(()=>0);
  plan.zones={...plan.points,exit:plan.exit};
  plan.faces=Object.entries(plan.zones);
  plan.outline=(x,z,r=.26)=>{
    for(let i=0;i<floors.length;i++)if(contains(floors[i],x,z,-r))return true;
    return false;
  };
  // V107/108 journals can stand on the site of a new student. Recover
  // these positions using the exact prior footprints, including the stairs.
  const [gx,gz]=plan.points.guest,guest=shape([gx,gz,.39,null,0,1.92]);
  const solids=[...obstacles,guest],outline=outlineGap(floors);
  plan.lensGap=(x,z,h)=>{
    let gap=outline(x,z);
    for(const q of solids){
      if(Math.abs(q.x-x)>q.dx+1.4||Math.abs(q.z-z)>q.dz+1.4)continue;
      gap=Math.min(gap,Math.max(faceGap(q,x,z),.08+2.1*(h-q.top-.08)));
    }
    return gap;
  };
  const priorClear=plan.wasClear;
  plan.wasClear=(x,z)=>priorClear(x,z)||(contains(guest,x,z,.26)&&plan.outline(x,z)&&!obstacles.some(q=>contains(q,x,z,.26)));
  plan.clear=(x,z,r=.26,altitude=0)=>{
    if(altitude<=guest.top+r&&contains(guest,x,z,r))return false;
    if(!Number.isFinite(x+z)||!plan.outline(x,z,r))return false;
    for(let i=0;i<obstacles.length;i++){
      const q=obstacles[i];
      if(altitude<=q.top+r&&contains(q,x,z,r))return false;
    }
    return true;
  };
}
export function onFloor(a,x,z){return !!plans[a]?.clear(x,z);}
export function canCross(plan,x,z,u,v){
  return plan.clear(u,v)&&Math.abs(plan.level(x,z)-plan.level(u,v))<.305;
}
const interactionRadius=id=>id==='exit'?1.94:id==='talk'||id==='guest'?2.65:2.95;
export function targetAt(a,x,z,yaw,pick=''){
  const plan=plans[a];if(!plan)return null;
  let best=null,score=-Infinity;
  const sy=Math.sin(yaw),cy=Math.cos(yaw);
  for(const [id,[u,v]] of plan.faces){
    if(pick&&id!==pick)continue;
    const dx=u-x,dz=v-z,d=Math.hypot(dx,dz);
    if(d>interactionRadius(id))continue;
    if(Math.abs(plan.level(x,z)-plan.level(u,v))>.85)continue;
    const facing=(dz*cy-dx*sy)/Math.max(.001,d);
    if(!pick&&d>1.18&&facing<-.2)continue;
    // A short ray to the near side prevents reaching a prop through a wall.
    const len=d-(id==='talk'||id==='guest'?.66:1.26);
    let blocked=false;
    for(let step=.24;step<len;step+=.19)if(!plan.clear(x+dx*step/d,z+dz*step/d,.02)){blocked=true;break;}
    if(blocked)continue;
    const rank=facing-.26*d;
    if(rank>score){best=id;score=rank;}
  }
  return best;
}
export function blocksView(a,aim,sin,cos,angle,length){
  const plan=plans[a],m=Math.cos(angle),v=Math.sin(angle);
  // The closing door has a solid leaf, handles, two jambs and a lintel
  // on the inside of the floor boundary. In D the brass gears project
  // even further. Keep the lens on this side, including on a straight
  // approach, without making the doorway impassable to the player.
  const [u,w,yaw]=plan.exit,si=Math.sin(yaw),co=Math.cos(yaw);
  const depth=a==='D'?.66:.355,span=a==='D'?2.408:1.61;
  // Approaching an exit with the lens *inside* the room puts the
  // optical target very close to the leaf. Allow the arm to extend
  // away from it; the exit trigger is just in front of the clock face.
  const recede=Math.max(0,m*(sin*si+cos*co))*.93;
  // Start retracting before the ray touches a post. A binary clear()
  // check made the arm collapse 1.8 m at the bottom of D's west flight.
  let limit=length;
  for(let d=.052;d<=limit+.072;d+=.052){
    const x=aim.x+d*m*sin,z=-aim.z-d*m*cos,y=aim.y+d*v;
    const h=y-plan.level(x,z);
    const door=Math.max(y-3.752,Math.abs((x-u)*co+(z-w)*si)-span,
      (x-u)*si-(z-w)*co-depth+recede);
    const gap=Math.min(door,h-.2,plan.ceiling-y-.2,plan.lensGap(x,z,h)-.08);
    limit=Math.min(limit,Math.max(0,d-.058)+Math.max(0,gap)*4.2);
    if(gap<=0)break;
  }
  return limit;
}
export function outDoor(plan,x,z,dx,dz){
  const [u,v,yaw]=plan.exit,si=Math.sin(yaw),co=Math.cos(yaw);
  return Math.abs((x-u)*co+(z-v)*si)<1.26 && (x-u)*si-(z-v)*co<=.61 &&
    Math.hypot(x-u,z-v)<1.53 && dx*si-dz*co<0;
}

// Lazily sampled for the route preview on the M page, never in the frame loop.
const grids=new WeakMap();
const step=.25;
function grid(plan){
  if(grids.has(plan))return grids.get(plan);
  const [x,z,u,v]=plan.bounds,w=Math.ceil((u-x)/step)+1,h=Math.ceil((v-z)/step)+1;
  const pos=i=>[x+(i%w)*step,z+Math.floor(i/w)*step];
  const nodes=new Uint8Array(w*h),height=new Float32Array(w*h);
  for(let i=0;i<nodes.length;i++){
    const [a,b]=pos(i);if(!plan.clear(a,b,.32))continue;
    nodes[i]=1;height[i]=plan.level(a,b);
  }
  const result={x,z,w,h,pos,nodes,height};
  grids.set(plan,result);return result;
}
export function findPath(a,start,point){
  const plan=plans[a],{x,z,w,pos,nodes,height}=grid(plan);
  const [u,v,r]=plan.zones[point], [sx,sz]=start;
  const base=Math.round((sx-x)/step)+Math.round((sz-z)/step)*w;
  let from=-1,distance=Infinity;
  for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
    const at=base+i+j*w;if(!nodes[at])continue;
    const [px,pz]=pos(at),d=Math.hypot(px-sx,pz-sz);
    if(d<distance&&Math.abs(plan.level(sx,sz)-height[at])<.3){from=at;distance=d;}
  }
  if(from<0)return [];
  const queue=new Int32Array(nodes.length),prev=new Int32Array(nodes.length);prev.fill(-1);
  queue[0]=from;prev[from]=from;
  let best=-1,score=Infinity;
  const reach=point==='exit'?1:point==='talk'||point==='guest'?1.66:1.88;
  const tx=u+reach*Math.sin(r),tz=v-reach*Math.cos(r);
  // Keep the same BFS order and wall ray. Only cells inside the requested
  // target's enclosing square can pass its circular interaction distance.
  const radius=interactionRadius(point),steps=[1,-1,w,-w];
  for(let j=0,end=1;j<end;j++){
    const n=queue[j],px=x+(n%w)*step,pz=z+Math.floor(n/w)*step;
    const dd=(tx-px)**2+(tz-pz)**2;
    if(dd<score&&Math.abs(px-u)<=radius&&Math.abs(pz-v)<=radius&&
       targetAt(a,px,pz,Math.atan2(px-u,v-pz))===point){
      best=n;score=dd;if(dd<.04)break;
    }
    for(const delta of steps){
      const k=n+delta;
      if(!nodes[k]||prev[k]!==-1||Math.abs(height[k]-height[n])>.3)continue;
      prev[k]=n;queue[end++]=k;
    }
  }
  if(best<0)return [];
  const path=[];
  for(let n=best;;n=prev[n]){
    path.push(pos(n));if(n===from)break;
  }
  return path.reverse();
}
