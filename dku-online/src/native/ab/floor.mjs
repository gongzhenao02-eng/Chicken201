// Blender X/Y are across/toward the slat wall. Three.js maps them to x/-z.
// Keys 0..2 are floors. Keys 3 and 4 are the independent stair strips.
import g from './plan.mjs';
export const levels=[0,g.H,g.K], radius=.231;
const {X,Y,A,B,H,K,BASE,Y1,Y2,start,stairs,areas,blocks,rear}=g;
const w=g.W/2-radius-.045, clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const floorOf=k=>k===3?0:k===4?1:k;
const ramps=[Y1,Y2];
const r2=radius*radius;
const bucket=(x,y)=>Math.floor(x*.5)+256*Math.floor(y*.5);
function index(list){
 const buckets=new Map();
 for(const box of list){
  const [x,y,w,d]=box, round=box.length===3;
  const left=round?x-w:x,top=round?y-w:y,right=round?x+w:w,bottom=round?y+w:d;
  for(let u=Math.floor((left-radius)*.5);u<=Math.floor((right+radius)*.5);u++)
   for(let v=Math.floor((top-radius)*.5);v<=Math.floor((bottom+radius)*.5);v++){
    const key=u+256*v;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(box);
   }
 }
 return buckets;
}
// World-space bounds of protruding hardware measured in the packed academic
// mesh. The panes and pulls sit inside the architectural wall line. Share the
// extents with the camera, while the actor passes through the central opening.
export const fittings107=[
 [
  [27.733,-4.895,0,27.766,-4.026,2.52],[27.68,-4.187,0,28.06,-4.033,2.841],
  [27.733,-1.174,0,27.766,-.305,2.52],[27.68,-1.167,0,28.06,-1.013,2.841],
  [-13.115,-2.765,.83,-13.001,-2.723,1.526],[-13.115,.323,.83,-13.001,.364,1.526]
 ],
 [
  [-11.168,-33.808,5.843,-9.513,-33.728,5.921],
  [24.816,-33.704,5.843,26.505,-33.624,5.921]
 ],
 [
  [-11.168,-33.808,11.083,-9.513,-33.728,11.161],
  [12.697,-28.209,11.366,12.981,-28.055,11.814],
  [12.752,-22.216,11.266,12.827,-22.064,11.29],
  [12.752,-31.241,11.266,12.827,-31.087,11.29]
 ]
];
// Replace the square outer ends of both blue sofas with overlapping round
// caps along the bevels. Keep their inner edges clear of the coffee tables.
function footprint(list,k){
 const rows=list.slice();
 if(!k){
  for(const side of [-1,1]){
   const x=side>0?11:5;
   rows[x]=side>0?[3.33,-.01,6.06,.94]:[-6.06,-.01,-3.33,.94];
   rows[x+1]=side>0?[6.10,-3.32,7.165,-.21]:[-7.165,-3.32,-6.10,-.21];
   rows[x+2]=side>0?[3.83,-4.714,5.77,-3.71]:[-5.77,-4.714,-3.83,-3.71];
   for(const [cx,cy,dx,dy] of [[5.91,.565,.87,-.88],[5.61,-4.34,1.17,1.18]]){
    for(let i=0;i<=8;i++)rows.push([side*(cx+dx*i/8),cy+dy*i/8,.38]);
   }
  }
 }
 for(const [x,y,,u,v] of fittings107[k])rows.push([x,y,u,v]);
 return rows;
}
const indexByFloor=blocks.map((list,k)=>index(footprint(list,k)));
const voidList=[];
function blocked(x,y,f,which=indexByFloor){
 for(const b of which[f].get(bucket(x,y))||voidList){
  if(b.length===3){
   if((x-b[0])**2+(y-b[1])**2<(radius+b[2])**2)return true;
  }else if((x-clamp(x,b[0],b[2]))**2+(y-clamp(y,b[1],b[3]))**2<r2)return true;
 }
 return false;
}
export function stepHeight(x,k){
 const path=stairs[k-3];
 for(let j=1;j<4;j++){
  const [a,h]=path[j-1],[b,t]=path[j];
  if(x>=Math.min(a,b)-1e-5&&x<=Math.max(a,b)+1e-5){
   // Each flat tread starts one riser above its lower edge. Centre the
   // continuous travel surface on it, easing back to both flat landings.
   const f=clamp((x-a)/(b-a),0,1),count=g.stepCount;
   const bias=.5*Math.min(1,f*count,(1-f)*count);
   return h+(t-h)*f+Math.abs(t-h)*bias/count;
  }
 }
 return NaN;
}
// The top of each step is visible, but the feet ride a continuous ramp, flat across each landing.
function raw(x,y,k,bounds=areas){
 if(x< -17.41||x>28.01||y< -34.01||y>49.41||!Number.isFinite(x+y))return NaN;
 if(k>=3)return x>=start&&x<=A&&Math.abs(y-ramps[k-3])<w?stepHeight(x,k):NaN;
 if(k===1&&y>=14.2&&y<=17.9&&x>=7.12&&x<8.1)return H+.45*(8.1-x)/.98;
 const a=bounds[k];
 for(let i=0;i<a.length;i++){
  const b=a[i];
  if(x>=b[0]&&y>=b[1]&&x<=b[2]&&y<=b[3])return levels[k]+b[4];
 }
 if(Math.abs(x)>X||y<Y||y>rear)return NaN;
 const lane1=Math.abs(y-Y1)<w,lane2=Math.abs(y-Y2)<w;
 if(k===0){
  if(x>start-radius&&x<A+radius&&y>Y1-1.117-radius&&y<Y1+1.117+radius&&!(x<=start&&lane1))return NaN;
  if(x>=-2.08&&x<=7.84&&y>2.02&&y<4.54)return NaN;
  return x>=-4.68&&x<A&&y>=1.95&&y<6.93?BASE:Math.abs(x)<7.36&&y>=-4.88&&y<=1.15?.018:0;
 }
 if(y<=-B-.059-radius||Math.abs(x)>=A+.059+radius)return levels[k];
 if(k===1&&x>=A&&(lane1||lane2))return H;
 if(k===2&&x<=start&&y>=4.44+radius&&(x<=start-radius||lane2&&x<=start))return K;
 return NaN;
}
let previousIndex,priorIndex,legacyIndex;
const legacy={areas,blocks};
function height(x,y,k,eventOn,previous=false){
 const h=raw(x,y,k,previous?previous.areas:areas);
 if(!Number.isFinite(h)||k>=3)return h;
 if(k===0&&eventOn&&(x-.1)**2+(y+2.17)**2<1.358**2)return NaN;
 if(previous===g.previous&&!previousIndex)previousIndex=g.previous.blocks.map(index);
 if(previous===g.prior&&!priorIndex)priorIndex=g.prior.blocks.map(index);
 if(previous===legacy&&!legacyIndex)legacyIndex=blocks.map(index);
 if(blocked(x,y,k,previous===legacy?legacyIndex:previous===g.prior?priorIndex:previous?previousIndex:indexByFloor))return NaN;
 // Walls, guardrails, rail ends and the unbuilt outside of the footprint.
 if(x< -17.4+radius||x>28-radius||y< -34+radius||y>49.4-radius)return NaN;
 if(k===0&&x< -16.75&&Math.abs(y+1.2)<1.55||k===0&&x>27.5&&Math.abs(y+2.6)<1.55)return NaN;
 // Tall walls in the glazed hall are authored once from the ground to the roof.
 // Guard their full height at both gallery edges, including the seam between 2F and the hall.
 if(previous!==g.previous&&k>0&&x>13.075&&y>Y-.076-radius&&y<Y+.076+radius)return NaN;
 if(previous!==g.previous&&k>0&&x>21.5-radius&&Math.abs(y-rear)<radius+.031)return NaN;
 if(k===1&&x>13.1&&x<23.66&&y>-7.22&&y<4.12)return NaN;
 if(k===2&&x< -12.8&&y>6.7&&y<7.54)return NaN;
 if(k===2&&x< -8.1&&x> -8.39&&y>4.1&&y<4.69)return NaN;
 return h;
}
export function makeFloor(){
 let eventOn=true;
 const layer=(x,y,k)=>Number.isInteger(k)&&k>=0&&k<5?height(x,y,k,eventOn):NaN;
 function sample(x,y,last){
  if(!Number.isFinite(x+y+last))return null;
  let key=-1,best=.217,z;
  for(let i=0;i<5;i++){
   if(i<3&&(last<levels[i]-.22||last>levels[i]+.69))continue;
   if(i>=3&&(x<start||x>A||Math.abs(y-ramps[i-3])>w))continue;
   const h=height(x,y,i,eventOn),delta=Math.abs(h-last);
   if(delta<best){best=delta;z=h;key=i;}
  }
  return key<0?null:{x,y,z,k:key};
 }
 function segment(a,b){
  const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.057);
  if(!n)return Math.abs(a.z-b.z)<.04;
  let z=a.z;
  for(let j=1;j<=n;j++){
   const x=a.x+(b.x-a.x)*j/n,y=a.y+(b.y-a.y)*j/n;
   if(a.k===b.k){
    const h=layer(x,y,a.k);
    if(!Number.isFinite(h)||Math.abs(h-z)>.2)return false;
    z=h;
   }else{
    const q=sample(x,y,z);if(!q)return false;z=q.z;
   }
  }
  return Math.abs(z-b.z)<.045;
 }
 function move(p,dx,dy){
  let q=p;const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.038));
  for(let j=0;j<n;j++){
   const x=q.x+dx/n,y=q.y+dy/n;
   const a=sample(x,y,q.z);
   if(a){q=a;continue;}
   if(dx)q=sample(x,q.y,q.z)||q;
   if(dy)q=sample(q.x,y,q.z)||q;
  }
  return q;
 }
 function point(x,y,k){const z=layer(x,y,k);return Number.isFinite(z)?{x,y,z,k}:null;}
 function nearest(x,y,k,limit=1.6,canUse){
  let p=point(x,y,k);if(p&&(!canUse||canUse(p)))return p;
  for(let r=.05;r<=limit;r+=.05){
   const n=Math.ceil(r*70+12);
   for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n;p=point(x+r*Math.cos(a),y+r*Math.sin(a),k);
    if(p&&(!canUse||canUse(p)))return p;
   }
  }
  return null;
 }
 function priorPoint(x,y,k,canUse){
  if(!g.previous||!Number.isInteger(k)||k<0||k>2)return null;
  if(!Number.isFinite(height(x,y,k,false,legacy))&&!Number.isFinite(height(x,y,k,false,g.previous))&&
     (!g.prior||!Number.isFinite(height(x,y,k,false,g.prior))))return null;
  return nearest(x,y,k,4.85,canUse);
 }
 return {layer,sample,point,nearest,segment,move,priorPoint,get eventOn(){return eventOn},set eventOn(on){eventOn=!!on}};
}
