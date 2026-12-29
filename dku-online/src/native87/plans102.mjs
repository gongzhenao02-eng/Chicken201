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
  // The boom stays over the same floor, including the tiered cinema and tower.
  for(let d=.1;d<=length;d+=.1){
    const x=aim.x+d*m*sin,z=-aim.z-d*m*cos,y=aim.y+d*v;
    const h=y-plan.level(x,z);
    if(h<.2||y>plan.ceiling-.2||!plan.clear(x,z,.08,h))return d-.1;
  }
  return length;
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
