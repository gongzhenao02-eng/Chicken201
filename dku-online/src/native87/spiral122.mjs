// One walkable turn of the sports-centre stair. Local X points west, Z
// north. The two ends flare into separate landing lanes, 6 m apart in Y.
export const turn122=Math.PI*2,gap122=.446,treads122=40;
const radius=3.17,arc=turn122-gap122*2;
const points=[],total=()=>points.at(-1).d;
function add(x,z,y){
 const prev=points.at(-1);
 const d=prev?prev.d+Math.hypot(x-prev.x,z-prev.z):0;
 points.push({x,z,y,d});
}
const ex=Math.sin(gap122)*radius,ez=Math.cos(gap122)*radius;
add(91.76,35.87,0);
function approach(i,side){
 const t=i/12,u=1-t;
 const x=.76*u*u+2*.76*t*u+ex*t*t,z=3.91*u*u+2*(ez+.30)*t*u+ez*t*t;
 add(91+side*x,30+z,side===1?0:6);
}
for(let i=0;i<12;i++)approach(i,1);
for(let i=0;i<=treads122*3;i++){
 const t=i/(treads122*3),a=gap122+arc*t;
 add(91+radius*Math.sin(a),30+radius*Math.cos(a),6*t);
}
for(let i=11;i>=0;i--)approach(i,-1);
add(90.24,35.87,6);
export const spiralPath122=points;
export const length122=total();
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
function sample(d,bias){
 let l=0,r=points.length-1;
 while(l+1<r){
  const m=(l+r)>>1;
  if(points[m].d>d)r=m;else l=m;
 }
 const a=points[l],b=points[r],f=clamp((d-a.d)/(b.d-a.d),0,1);
 const offset=bias*Math.max(0,1-Math.min(d,length122-d)/1.91);
 return {x:a.x+(b.x-a.x)*f+offset,z:a.z+(b.z-a.z)*f,y:a.y+(b.y-a.y)*f};
}
function tangent(d){
 const a=sample(d-.167,0),b=sample(d+.167,0);
 const dx=b.x-a.x,dz=b.z-a.z,dist=Math.hypot(dx,dz);
 return [dx/dist,dz/dist];
}
export function readSpiral122(v,k){
 const entry=v.progress?.find?.(x=>typeof x==='string'&&x.startsWith('fieldStair122/'));
 if(!entry||v.scene!=='sports-complex')return null;
 const [,lo,d,bias]=entry.split('/').map(Number);
 if(![1,2,3].includes(lo)||!(d>=0&&d<=length122)||!(Math.abs(bias)<.84))return null;
 const p=sample(d,bias);
 if(!(Math.hypot(p.x*k-v.x,p.z*k-v.y)<.025))return null;
 return {lo,d,bias,level:lo+Number(p.y>=3)};
}
export function bindSpiral122(s,k,setLevel,level,active){
 let state=null,orbit=null;
 const travel=s.travel;
 function apply(){
  const {lo,d,bias}=state,p=sample(d,bias),n=lo+Number(p.y>=3);
  state.base=6*(n-lo);
  const dy=p.y-state.base;
  if(level()!==n){setLevel(n);s.loopJump=true;}
  s.x=p.x*k;s.y=p.z*k;
  travel.height=travel.floor=dy;travel.vertical=0;
 }
 function platform(x,z,scene){
  if(!state||scene!=='sports-complex'||!active())return null;
  const h=travel.floor;
  const [a,b]=tangent(state.d);
  const t=clamp(state.d+((x-s.x)*a+(z-s.y)*b)/k,0,length122);
  return h+sample(t,0).y-sample(state.d,0).y;
 }
 function advance(dx,dy){
  if(!active()||level()===5)return false;
  const step=Math.hypot(dx,dy)/k;
  if(!state){
   const z=s.y/k,x=s.x/k;
   if(travel.vertical||z<35.17||z+dy/k>35.87||dy>=0||x<89.49||x>92.51)return false;
   const up=x>=91;
   if(up?level()>=4:level()<=1)return false;
   const sign=up?1:-1,bias=x-91-.76*sign;
   const start=Math.max(0,35.87-(z+dy/k));
   state={lo:level()-(up?0:1),d:up?start:length122-start,bias};
   apply();return true;
  }
  // The rails constrain movement to the ribbon. Turn the heading by the
  // tangent delta, retaining the user's free look and allowing reversal.
  const [a,b]=tangent(state.d),push=dx*a+dy*b;
  if(Math.abs(push)<.11*step*k){travel.stop();return true;}
  const sign=Math.sign(push);
  state.d=clamp(state.d+sign*step,0,length122);
  const [u,v]=tangent(state.d),delta=Math.atan2(u*b-v*a,a*u+b*v);
  const rotate=h=>Math.atan2(Math.sin(h+delta),Math.cos(h+delta));
  if(orbit){orbit.yaw=rotate(orbit.yaw);orbit.goal=rotate(orbit.goal);}
  const speed=Math.hypot(travel.vx,travel.vz);
  travel.vx=sign*speed*u;travel.vz=sign*speed*v;
  s.slidingAtDoor=true;s.facing=[u*sign,v*sign];
  apply();
  if(state.d===0||state.d===length122)state=null;
  return true;
 }
 function boom(aim,sin,cos,angle,reach){
  // The last two straight metres lie outside the annulus. The opening
  // between the white rails continues to the foyer on both landings.
  // Use the union here, so crossing the outer radius cannot cut to eye.
  const axis=Math.cos(angle),a=sin*axis,b=cos*axis;
  const rise=Math.sin(angle),floor=state?sample(state.d,state.bias).y-6*(level()-state.lo):0;
  const y=aim.y-floor;
  let limit=Math.min(3.12,reach);
  if(rise<.51*axis)limit=Math.min(limit,Math.max(.02,y-.34)/(.51*axis-rise));
  if(rise>-.51*axis)limit=Math.min(limit,Math.max(.02,5.32-y)/(.51*axis+rise));
  for(let d=.045;d<=limit+.045;d+=.045){
   const x=aim.x+a*d-91,z=aim.z+b*d-30,r=Math.hypot(x,z);
   const entry=Math.min(z-2.13,1.69+Math.max(0,z-5)*.8-Math.abs(x));
   const room=Math.min(r-1.83,Math.max(4.49-r,entry));
   limit=Math.min(limit,d+6.5*Math.max(0,room));
  }
  return limit;
 }
 travel.sportsPlatform=platform;
 return {advance,boom,bind:o=>{orbit=o;},reset(){state=null;},
  get current(){return active()?state:null;},
  restore(v){state=readSpiral122(v,k);if(state)apply();},
  mark(){return state&&'fieldStair122/'+state.lo+'/'+state.d+'/'+state.bias;}};
}
