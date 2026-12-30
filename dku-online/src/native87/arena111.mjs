import {dressCourt118} from './court118.mjs';
import {wallPlan,doorWall} from './hallways107.mjs';
import {glassUniforms122,entrance122} from './windows122.mjs';
import {sports,limits,stations,readCard,footprints,balcony,groundFit} from './playbook111.mjs';
import {canvasMap,fieldLines,vertex111,fragment111} from './floor111.mjs';
import {buildNets} from './nets111.mjs';
import {buildRoof,buildStand} from './roof111.mjs';
import {buildAtrium,buildStair} from './atrium111.mjs';
import {buildPlayers} from './players111.mjs';
import {buildPool} from './natatorium111.mjs';
import {buildGym} from './gym111.mjs';

const white=0xf4f6f6,ink=0x133254,blue=0x074086,brass=0xfac36c,steel=0x7898a7;
const half=Math.PI*.5;
// A court owns at most five immutable, tightly packed CPU plans. They
// survive the renderer's small GPU eviction window, but never keep a canvas,
// Three object, texture or player alive. A new world gets a fresh cache.
const plans=new WeakMap();
function buildPlan(T,s,withRigs){
 const {level,raw}=s.field111,{w,h,doors}=s.data.scenes[sports],k=s.data.meterScale;
 const labels=[],palette=new Map(),rgb=new T.Color(),m=new T.Matrix4();
 function batch(size){
  return {count:0,matrices:new Float32Array(size*16),colors:new Float32Array(size*3)};
 }
 let bars=batch(256),balls=batch(32);
 const players=[];
 function player(i){
  if(!withRigs){buildPlayers(root,i);return;}
  // Record only the athlete in a separate pair of batches. The shared
  // court buffers and the immutable room visibility index never change.
  const floor=bars,fixtures=balls;
  bars=batch(128);balls=batch(96);
  buildPlayers(root,i);
  players.push({i,bars,balls});
  bars=floor;balls=fixtures;
 }
 function append(set,t,role,custom){
  const i=set.count++;
  if(i*16===set.matrices.length){
   const matrices=new Float32Array(i*32),colors=new Float32Array(i*6);
   matrices.set(set.matrices);colors.set(set.colors);
   set.matrices=matrices;set.colors=colors;
  }
  m.toArray(set.matrices,i*16);
  let color=custom||palette.get(t);
  if(!color){color=rgb.setHex(t).convertLinearToSRGB().toArray();palette.set(t,color);}
  const n=i*3;set.colors[n]=color[0]+role*2;set.colors[n+1]=color[1];set.colors[n+2]=color[2];
 }
 const v=new T.Vector3(),u=new T.Vector3(),up=new T.Vector3(0,1,0),scale=new T.Vector3();
 const rotation=new T.Quaternion(),euler=new T.Euler();
 function put(x,y,z,a,b,c,t,pitch,yaw,role=0,custom=null){
  m.compose(v.set(x,y,z),rotation.setFromEuler(euler.set(pitch,yaw,0,'YXZ')),scale.set(a,b,c));
  append(bars,t,role,custom);
 }
 function kit(dx=0,dy=0){
  return {
   box(x,y,z,a,b,c,t,yaw=0,g=0){
    put(x+dx,y+dy,z,a,b,c,t,0,yaw,g>.24?9:t===0x159eca||t===0x09587d?5:0);
   },
   slab(x,y,z,a,b,c,t,pitch,yaw=0){put(x+dx,y+dy,z,a,b,c,t,pitch,yaw);},
   beam(x,y,z,a,b,c,d,t,g=0){
    const l=u.set(a-x,b-y,c-z).length();if(l<.00001)return;
    m.compose(v.set((a+x)*.5+dx,(b+y)*.5+dy,(c+z)*.5),
      rotation.setFromUnitVectors(up,u.normalize()),scale.set(d,l,d));
    append(bars,t,g>.24?9:0);
   },
   ball(x,y,z,r,t,sport=0){
    m.makeScale(r,r,r).setPosition(x+dx,y+dy,z);append(balls,t,sport?6+sport:0);
   },
   net(x,y,z,a,b,yaw,cell,t){
    put(x+dx,y+dy,z,a,b,.012,t,0,yaw,3,[(t&255)/255,a/cell,b/cell]);
   }
  };
 }
 const root=kit(),{box,beam,ball}=root;
 const sign=(x,y,z,width,height,angle,zh,en=zh,bg='#123567')=>{
  const id=labels.length;
  labels.push([zh,en,bg]);put(x,y,z,width,height,.052,ink,0,angle,4,[0,id,0]);
 };
 const floor=(a,b,c,d,y=0)=>put((a+b)/2,y-.083,(c+d)/2,b-a,.166,d-c,white,0,0,1);
 const gap=([a,b,c,d],[l,r,t,f])=>{
  floor(a,l,c,d);floor(r,b,c,d);floor(l,r,c,t);floor(l,r,f,d);
 };
 const railing=(x,z,len,y,rot=0)=>{
  const rail=(u,h,a,b,c,t)=>box(x+u*Math.cos(rot),y+h,z-u*Math.sin(rot),a,b,c,t,rot);
  rail(0,.065,len,.13,.18,steel);rail(0,1.1,len,.082,.085,steel);
  for(let i=0;i<=Math.ceil(len/1.4);i++)rail(len*(i/Math.ceil(len/1.4)-.5),.535,.054,1.09,.062,steel);
  rail(0,.51,len,.03,.035,0xb3c6d5);
 };
 function wall(x,z,len,ang=0,top=18){
  const frame=(y,delta,w,b,c,t,role=0)=>put(x+delta*Math.sin(ang),y,z+delta*Math.cos(ang),w,b,c,t,0,ang,role);
  frame(top/2,0,len,top,.18,level===5?ink:level===4?0x617d9f:white);
  if(len<1.2)return;
  frame(.12,.093,len,.24,.094,level===4?blue:steel);
  if(level===5)return;
  for(const y of [5.85,11.76]){
   if(y>top-1)continue;
   frame(y,.173,len,.49,.445,white);
   frame(y+.34,.102,len,.084,.211,0x7791ae);
   if(len>3)frame(y+2.35,.105,len-.04,3.85,.09,0xe8f9ff,2);
  }
  if(len>6)for(let a=1.5;a<len;a+=4.1){
   const xx=x+Math.cos(ang)*(a-len/2),zz=z-Math.sin(ang)*(a-len/2);
   box(xx,top/2,zz,.215,top,.55,white,ang);
  }
 }
 if(level===1){
  gap([0,214,0,55],[151.5,176.5,16.6,36.6]);
  for(const {axis,at,mid,length,normal} of wallPlan(raw,w,h)){
   const a=mid/k,b=at/k+normal*.132,len=length/k+.123;
   // The two micro-islands are native NPC keep-clear areas, not columns.
   if((Math.abs((axis?b:a)-107.4)<2.8&&Math.abs((axis?a:b)-47.1)<2.8)||
      (Math.abs((axis?b:a)-205.1)<2.6&&Math.abs((axis?a:b)-21.1)<2.6))continue;
   wall(axis?b:a,axis?a:b,len,axis?-normal*half:normal<0?0:Math.PI);
  }
  for(const key of doors){
   const d=s.doors[key];if(!d?.active)continue;
   const pt=doorWall(raw,w,h,d)||{x:d.inside.x,z:d.inside.y};
   const a=pt.x/k-d.dx*.10,b=pt.z/k-d.dy*.10,angle=Math.atan2(-d.dx,-d.dy),span=d.width/k;
   const part=(u,y,ww,hh,t)=>box(a+u*Math.cos(angle),y,b-u*Math.sin(angle),ww,hh,.24,t,angle);
   part(0,1.4,span+.4,2.8,ink);
   for(const side of [-1,1]){
    put(a+side*span*.25*Math.cos(angle)-d.dx*.15,1.38,b-side*span*.25*Math.sin(angle)-d.dy*.15,span*.5-.086,2.64,.065,white,0,angle,2);
    box(a+side*.18*Math.cos(angle)-d.dx*.22,1.12,b-side*.18*Math.sin(angle)-d.dy*.22,.05,.56,.075,steel,angle);
   }
   sign(a-d.dx*.27,3.24,b-d.dy*.27,3.18,.705,angle,'返回校园','CAMPUS EXIT','#106257');
  }
  buildAtrium(root);buildPool(root);player(0);player(1);
  // The foyer landing meets the central stair. A second tier looks onto the arena.
  box(91,5.83,42.8,35,.34,15.6,white);railing(81.4,35,15.6,6);railing(100.6,35,15.6,6);
  box(61,5.80,44.8,42,.4,11.1,white);railing(61,39.25,42,6);
  box(61,5.8,5.95,42,.4,9.5,white);railing(61,10.7,42,6);
  for(const z of [10.6,39.3]){
   box(61,11.35,z,42,.56,.78,white);
   put(61,14.19,z,42,5.1,.086,white,0,0,2);
   box(61,16.84,z,42,.37,.44,0x8fa0aa);
  }
  // East-facing wave wall at the end of eight marked lanes. One unmarked
  // panel carries a break in the skirting and a pair of inlaid lines.
  for(const z of [9,43])wall(160.75,z,45.5,z===9?0:Math.PI,12);
  for(const z of [15.5,37])wall(138,z,z<20?13:12,half,12);
  box(160.75,12.18,26,45.5,.36,34,white);
  for(let x=140;x<184;x+=4){
   box(x,11.7,26,.235,.51,34,steel);
   box(x,11.39,26,.157,.067,29,white,0,1);
  }
  put(183.5,6,26,34,12,.3,white,0,-half,6);
  for(let i=0;i<8;i++){
   const z=17.85+2.5*i;
   sign(183.29,1.8,z,.81,.81,-half,String(i+1));
  }
  for(const dz of [-.87,.87])box(183.30,1.41,35.35+dz,.055,2.82,.03,brass,0,1);
  for(const d of [-1,1])beam(183.24,.27,35.35+d*.23,183.24,.94,35.35-d*.23,.035,brass,1);
  box(183.24,.61,35.81,.037,.67,.04,brass,0,1);
  sign(138,4.01,26.5,6.3,1.1,-half,'游泳馆   /   25 M','AQUATICS   /   25 M');
  sign(104.6,4.85,34.93,5.2,.77,0,'综合体育馆    01','DKU   SPORTS   COMPLEX');
  sign(104.6,4.33,34.93,5.2,.43,0,'<  主球场      01      游泳馆  >','<  ARENA         01         POOL  >','#12626f');
  for(const x of [102.87,106.33])box(x,5.33,35,.038,.97,.06,steel);
  for(const [x,z,zh,en] of [[110,46.5,'接待处','WELCOME'],[203.3,12.7,'场馆服务台','RECEPTION'],[202.1,39.6,'器材借用','EQUIPMENT'],[9.6,12.7,'集合点','TEAM MEET']]){
   const a=x===110?107.4:x;
   box(a,.53,z,3.3,1.06,1.05,0xb28a69);
   box(a,1.095,z,3.38,.072,1.08,ink);box(a-.81,1.32,z,.61,.41,.099,0x172941);
   sign(a,2.59,z,3.43,.76,0,zh,en);
  }
 }else{
  const [a,b,c,d]=limits[level];
  const top=level===5?4.75:18;
  if(level!==5){
   // Cut both the balcony and the stairwell. Project the return half of the
   // same spiral into every upper floor at the same absolute elevation.
   if(level===3){gap([a,84,c,d],balcony);gap([84,b,c,d],[86,96,25,35]);}
   else gap(limits[level],[86,96,25,35]);
   buildStair(kit(0,-6),level===2);
   floor(86,96,25,35,-6);
   for(const x of [86,96]){railing(x,30,10,0,half);box(x,-3,30,.15,6,10,white);}
   railing(91,25,10,0);
   for(const z of [25,35])box(91,-3,z,10,6,.13,white);
   railing(87.63,35,3.26,0);railing(94.37,35,3.26,0);
   if(level===4)railing(91.9,35,1.82,0);
  }
  if(level===3){
   const [l,r,t,bottom]=balcony;
   const court=kit(0,-6);
   floor(38,84,1,49,-6);
   for(const x of [l,r]){
    railing(x,25.5,27.6,0,half);box(x+(x===l?-2.9:2.9),-3,25.5,.29,6,41,white);
   }
   for(const z of [t,bottom]){
    railing((l+r)/2,z,r-l,0);box(62,-3,z+(z===t?-4:4),43,6,.29,white);
   }
   buildStand(court);buildNets(court,3);
  }else if(level===5)floor(a,b,c,d);
  for(const x of [a,b])wall(x,(c+d)/2,d-c,x===a?half:-half,top);
  for(const z of [c,d])wall((a+b)/2,z,b-a,z===c?0:Math.PI,top);
  if(level!==5){
   if(level<4){
    buildStair(root,false);
    box(91,5.84,40,10,.32,10,white);
    for(const x of [86,96])railing(x,40,10,6,half);
    railing(87.63,35,3.26,6);railing(94.37,35,3.26,6);
   }
   buildGym(root,level);
   const board=(x,z,zh,en)=>{
    sign(x,3.33,z,4.44,.8,0,zh,en);
    const height=level===4?17.73:7.57;
    for(const dx of [-1.71,1.71])box(x+dx,(height+3.69)*.5,z,.032,height-3.69,.032,steel);
   };
   if(level===2){
    board(80.5,16,'壁球   /   01 – 02','SQUASH    01 – 02');board(117,11,'舞蹈室','DANCE');
    board(106,30,'武道馆','DOJO');board(131,30,'瑜伽室','YOGA');
   }else if(level===3){
    board(144,11,'划船训练','ROWING');board(170,11,'动感单车','CYCLING');
    board(144,30,'力量训练','STRENGTH');board(170,30,'功能训练','FUNCTIONAL TRAINING');
   }else{
    board(47,21,'乒乓球    01 – 10','TABLE TENNIS    01 – 10');
    board(117.5,16,'羽毛球    01 – 06','BADMINTON    01 – 06');
   }
   if(level===4)player(2);
   if(level===2||level===3){
    box((a+b)/2,7.82,(c+d)/2,b-a,.31,d-c,white);
    for(let x=a+2;x<b;x+=4)for(let z=c+3;z<d;z+=7){
     box(x,7.54,z,.28,.18,5.45,steel);box(x,7.44,z,.172,.04,5.26,white,0,1);
    }
   }
  }else{
   box(184.5,4.89,34.5,13,.30,13,ink);
   for(let i=0;i<9;i++){
    const x=180.55+i;
    for(const z of [28.82,40.18]){
     box(x,1.32,z,.966,2.64,1.2,0x235167);
     for(const y of [1.99,2.09,2.19])box(x,y,z+(z<30?.61:-.61),.62,.043,.05,ink);
     box(x+.29,1.03,z+(z<30?.61:-.61),.055,.31,.05,brass);
    }
    box(x,4.65,34.5,.06,.04,10.9,brass,0,1);
    box(x,.006,34.5,.043,.012,9.9,i===8?brass:steel);
   }
   box(188,.55,35.35,1.41,1.1,3.08,0x855541);
   box(188,1.11,35.35,1.56,.096,3.18,brass);ball(187.87,1.38,35.35,.226,white,1);
   box(187.67,1.166,34.74,.49,.021,.34,white,.15);
   for(let i=0;i<3;i++)box(187.65+i*.048,1.18,34.74,.009,.003,.22,ink);
   sign(190.86,2.6,35.35,5.12,1.4,-half,'第九泳道    IX','LANE   NINE    /    IX','#145365');
   sign(178.19,2.3,35.35,2.64,.7,half,'回到池畔','POOL DECK');
   for(const z of [34.4,36.3])box(178.12,1.42,z,.055,2.85,.064,brass,0,1);
  }
 }
 if(level===1||level===4){buildRoof(root,level);buildNets(root,level);}
 if(level===1||level===3)for(let i=0;i<4;i++){
  const a=i*half;
  sign(62+Math.sin(a)*3.17,level===1?9.87:3.87,25.5+Math.cos(a)*3.17,5.8,2.95,a,'score');
 }
 if(level<5){
  if(level>1)sign(90.14,3.18,35.31,1.61,.376,0,'下行  ↓ '+(level-1)+'F','Down  ↓ '+(level-1)+'F');
  if(level<4)sign(91.86,3.18,35.31,1.61,.376,0,'上行  ↑ '+(level+1)+'F','Up  ↑ '+(level+1)+'F','#106257');
  for(const x of [89.46,90.78,91.22,92.54]){
   if(level===1&&x<91||level===4&&x>91)continue;
   box(x,4.54,35.31,.033,2.42,.033,steel);
  }
  box(91,5.77,35.31,3.46,.108,.156,steel);
  if(level===1)railing(90.13,35,1.69,0);
  for(const station of stations.slice(0,3))if((station.level||1)===level)
   sign(station.at[0],2.27,station.at[1],1.73,.355,0,station.name);
 }
 dressCourt118(root,put,level);
 // Keep the V118 instance prefix addressable by the per-floor audit.
 if(level===1){
  for(const [kind,x,z,w,d] of groundFit){
   if(kind==='divider'){
    box(x,1.73,z,w,3.46,d,white);
    box(x,3.59,z,w+.06,.27,d,blue);
    put(x,9.2,z,w*.55,10.96,d,white,0,0,2);
    for(let i=0;i<=d;i+=2)box(x,9.2,z+i-d/2,w,10.96,.11,steel);
   }else if(kind==='wall'){
    box(x,2.8,z,w,5.6,d,white);
    box(x,3.4,z,w+.05,.35,d+.05,0x187a84);
    box(x,.095,z,w+.025,.19,d+.025,steel);
   }else if(kind==='lockers'){
    const n=Math.round(w/.65);
    box(x,1.08,z,w,2.16,d,ink);
    for(let i=0;i<n;i++){
     const xx=x-w*.5+(i+.5)*w/n;
     box(xx,1.1,z,w/n-.03,2.03,d+.035,i%3===1?0x477f94:0x34637e);
     box(xx-.18,1.19,z,.091,.17,d+.05,white);
    }
   }else if(kind==='bar'){
    box(x,.52,z,w,1.04,d,0xb6784c);
    box(x,1.07,z,w+.08,.08,d+.08,ink);
    if(d>2)for(let i=-2;i<=2;i++)box(x-.45,1.2,z+i,.17,.18,.17,white);
   }else{
    box(x,.36,z,.12,.72,.12,steel);box(x,.74,z,1.04,.076,1.04,0xe6b780);
    for(const side of [-1,1]){
     box(x+side*.77,.24,z,.41,.48,.65,0x2d716b);
     box(x+side*.96,.62,z,.08,.38,.65,0x2d716b);
    }
   }
  }
  for(const z of [15,37]){
   box(128,5.69,z,20.24,.19,12.27,white);
   for(const side of [-1,1])box(128,5.54,z+side*2.75,15,.086,.41,white,0,1);
  }
  for(const x of [42,83.7])box(x,10.02,26,.42,9.04,10,white);
  sign(111.11,2.88,38.5,4.45,.83,-half,'中庭咖啡','ATRIUM CAFÉ','#206553');
  sign(121.5,3.1,21.17,4.3,.84,0,'更衣区','CHANGING');
  sign(121.5,3.1,30.83,4.3,.84,Math.PI,'更衣区','CHANGING');
  sign(42.25,6.12,26,5.74,1.09,half,'多功能球场','MULTIPURPOSE');
  sign(83.95,6.12,26,5.74,1.09,half,'主篮球馆','ARENA');
  // At the south entrance the wall is seen from behind. The timber fins,
  // blue bands and overhanging direction sign face incoming visitors.
  for(let i=0;i<48;i++){
   const x=97+i*.294;
   box(x,6.8,16.285,.16,13.5,.087,i%4?0xb77d55:0xcd9564);
   const top=5+1.45*Math.cos(i*.134);
   box(x,top/2,16.238,.158,top,.04,i%3?0x124c83:0x1a659b);
  }
  for(const x of [109,114.5])box(x,11.93,16.1,.05,11.48,.05,steel);
  sign(111.8,5.8,16.1,7.2,.84,Math.PI,'< 游泳馆   ·   篮球馆 >','< POOL  ·  ARENA >','#12626f');
  // Counter and canopy stay within the bar footprint. Three pendants
  // light the worktop and the shelf behind it.
  box(111.7,3.37,38.5,1.24,.16,6,0xa7633a);
  for(const dz of [-2.8,2.8])box(112.12,2.21,38.5+dz,.17,2.24,.2,ink);
  for(let i=-11;i<=11;i++)box(111.056,.53,38.5+i*.254,.041,.95,.086,0xe6ba92);
  for(const y of [1.55,2.17])box(112.05,y,38.5,.43,.073,5.5,0xc18755);
  for(const z of [36.6,38.5,40.4]){
   box(111.49,2.93,z,.034,.79,.034,ink);
   box(111.49,2.51,z,.36,.19,.34,0xd9a344);
   box(111.49,2.4,z,.32,.034,.31,0xffeedb,0,1);
   for(let i=-1;i<=1;i++)box(112,1.78,z+i*.34,.21,.37,.226,i?0xe8c49a:0x28736e);
  }
  box(111.65,1.46,38.5,.6,.65,1.08,ink);
  box(111.33,1.62,38.5,.058,.22,1.05,steel);
  // Suspended practice backboards in the retracted position.
  for(const side of [-1,1]){
   const z=26.6+side*11.9;
   for(const dx of [-.67,.67])box(34.7+dx,12.05,z,.092,11.33,.092,steel);
   box(34.7,5.91,z,1.86,1.09,.10,white);
   box(34.7,5.445,z-side*.29,.40,.055,.45,0xd24a27);
  }
 }
 for(const set of [bars,balls]){
  set.matrices=set.matrices.slice(0,set.count*16);set.colors=set.colors.slice(0,set.count*3);
 }
 return {bars,balls,players,labels,shadows:footprints(level)};
}

function layout(T,s,withRigs){
 const court=s.field111,{level}=court;
 let cache=plans.get(court);
 if(!cache){cache=[];plans.set(court,cache);}
 // Only the ground floor depends on the active campus doors. The court's
 // original mask is immutable, while a developer can toggle individual doors.
 const key=level===1?s.data.scenes[sports].doors.map(id=>{
  const d=s.doors[id];
  return d?.active?[id,d.inside.x,d.inside.y,d.dx,d.dy,d.width].join(','):'-';
 }).join('|'):'';
 if(cache[level]?.key!==key||cache[level].withRigs!==withRigs)
  cache[level]={key,withRigs,...buildPlan(T,s,withRigs)};
 return cache[level];
}

// Give the cold-start compiler a material with exactly the same shader
// as the first court, without creating geometry, atlases or game state.
export function fieldProgram(T,uniforms={}){
 return new T.ShaderMaterial({uniforms,vertexShader:vertex111,fragmentShader:fragment111});
}

export function fieldHouse(T,cube,s,j,withRigs=false){
 const {level}=s.field111,{bars,balls,labels,shadows,players}=layout(T,s,withRigs);
 // Preserve a transparent gutter below the final row so the mipmapped
 // signs have identical edge filtering near the bottom of the atlas.
 const cols=4,rows=Math.min(8,Math.ceil(labels.length/cols)+1);
 const [ctx,atlas]=canvasMap(T,cols*512,rows*128);
 let current='';
 function paint(){
  const card=readCard(j),key=j.lang+card.records.join(':')+':'+card.mask;
  if(key===current)return;current=key;
  for(const [i,[zh,en,bg]] of labels.entries()){
   ctx.save();ctx.translate(i%cols*512,Math.floor(i/cols)*128);
   ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);ctx.textAlign='center';ctx.textBaseline='middle';
   if(zh==='score'){
    ctx.fillStyle='#071831';ctx.fillRect(0,0,512,128);ctx.fillStyle='#c7eeff';ctx.font='bold 26px sans-serif';
    ctx.fillText('IVY          MILES          NORA',256,27);
    ctx.fillStyle='#ffd076';ctx.font='bold 56px monospace';
    for(let h=0;h<3;h++)ctx.fillText(card.mask&(1<<h)?String(card.records[h]).padStart(3,'0'):'—',95+161*h,84);
   }else{
    ctx.fillStyle='#92f1ee';ctx.fillRect(0,0,8,128);
    ctx.fillStyle='#fff';const txt=j.lang==='zh'?zh:en;
    ctx.font='bold '+(txt.length===1?92:58)+'px system-ui,sans-serif';ctx.fillText(txt,256,64,464);
   }
   ctx.restore();
  }
  atlas.needsUpdate=true;
 }
 paint();
 const [ao,contact]=canvasMap(T,1024,256);
 ao.scale(1024/216,256/54);ao.fillStyle='#000';ao.fillRect(0,0,216,54);ao.fillStyle='white';ao.filter='blur(2px)';
 for(const [x0,x1,z0,z1] of shadows)ao.fillRect(x0-.16,z0-.16,x1-x0+.32,z1-z0+.32);
 const lines=fieldLines(T,level),[x,y,w,h]=lines.userData.rect;
 const uniforms={...glassUniforms122(T),night:{value:0},stars:{value:0},cut:{value:0},player:{value:new T.Vector2()},level:{value:level},clock111:{value:0},
  paintRect:{value:new T.Vector4(x/4096,y/1024,4096/w,1024/h)},panelGrid:{value:new T.Vector2(cols,rows)},
  panels:{value:atlas},paint:{value:lines},shade:{value:contact}};
 const mat=fieldProgram(T,uniforms);
 function batch(geom,items){
  const mesh=new T.InstancedMesh(geom,mat,items.count);
  mesh.instanceMatrix.array.set(items.matrices.subarray(0,items.count*16));
  mesh.instanceColor=new T.InstancedBufferAttribute(items.colors.slice(0,items.count*3),3);
  return mesh;
 }
 const mesh=batch(cube,bars),orbs=balls.count?batch(new T.SphereGeometry(1,10,7),balls):null;
 if(orbs)mesh.add(orbs);
 const standIns=[],residents=mesh.userData.residents=[];
 const ballShape=orbs?.geometry||(players.length?new T.SphereGeometry(1,10,7):null);
 for(const a of players){
  const {id,at:[x,z],spot}=stations[a.i],pair=[batch(cube,a.bars),batch(ballShape,a.balls)];
  const group=new T.Group();group.add(...pair);mesh.add(group);standIns.push(...pair);
  residents.push({key:'court:'+id,position:new T.Vector3(x,0,z),height:[1.75,1.88,1.71][a.i],
    meshes:[group],yaw:Math.atan2(spot[0]-x,spot[1]-z)});
 }
 mesh.name='DKU Sports Complex · '+level;
 if(level<5){
  const panes=[],{doors,w,h}=s.data.scenes[sports];
  if(level===1)for(const key of doors){
   const d=s.doors[key];if(!d?.active)continue;
   const p=entrance122(d,doorWall(s.field111.raw,w,h,d)||d.inside,s.data.meterScale,true);
   if(p)panes.push(p);
  }
  // Survey bounds are the role-10 glazing bands in court118, including
  // the inset pool gallery. The single-player plan is reversed in X/Z.
  const [a,b,near,far]=[null,[139.6,182.98,9,43],[95.3,145.5,4,47],
    [132.4,182.25,4,47],[24.1,184,5,46]][level];
  for(const dz of [-1,1]){
   const v=dz<0?-9.994:-46.313;
   panes.push({id:'SC/'+level+'/'+dz,dx:0,dz,x:(a+b)/2,z:dz<0?near:far,
    half:(b-a)/2+.06,u:0,v,band:true,clearance:2.68});
  }
  mesh.userData.vista122={code:'SC',level:level-1,height:(level-1)*6,reverse:true,panes};
 }
 // Estimate both CPU backing and GPU mipmaps when considering a detached
 // layout for reuse. The root matrix is charged separately by view.ts.
 mesh.userData.roomBytes=10*(atlas.image.width*atlas.image.height+1024*256+lines.image.width*lines.image.height)
   +2*(mesh.instanceColor.array.byteLength+balls.count*76+standIns.reduce((n,a)=>n+a.count*76,0));
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 let language=j.lang,revision=s.field111.revision;
 mesh.userData.sync=()=>{
  uniforms.clock111.value=j.quiet||reduced?.matches?0:(performance.now()*.001)%4096;
  if(language!==j.lang||revision!==s.field111.revision){
   language=j.lang;revision=s.field111.revision;paint();
  }
 };
 function release(){
  mat.removeEventListener('dispose',release);
  // These canvases are private to one floor. Three releases GPU textures,
  // but the old 2D backing stores may otherwise outlive several floor changes.
  for(const texture of [atlas,contact,lines]){
   texture.dispose();
   texture.image.width=texture.image.height=1;
  }
  for(const a of standIns)a.dispose();
  ballShape?.dispose();orbs?.dispose();
 }
 mat.addEventListener('dispose',release);
 return mesh;
}
