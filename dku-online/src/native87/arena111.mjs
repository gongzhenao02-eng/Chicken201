import {wallPlan,doorWall} from './hallways107.mjs';
import {sports,limits,stations,readCard,footprints,balcony} from './playbook111.mjs';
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
function buildPlan(T,s){
 const {level,raw}=s.field111,{w,h,doors}=s.data.scenes[sports],k=s.data.meterScale;
 const labels=[],palette=new Map(),rgb=new T.Color(),m=new T.Matrix4();
 function batch(size){
  return {count:0,matrices:new Float32Array(size*16),colors:new Float32Array(size*3)};
 }
 const bars=batch(256),balls=batch(32);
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
  buildAtrium(root);buildPool(root);buildPlayers(root,[0,1]);
  // The foyer landing meets the central stair. A second tier looks onto the arena.
  box(91,5.83,42.8,35,.34,15.6,white);railing(81.4,35,15.6,6);railing(100.6,35,15.6,6);
  box(41,5.80,44.8,42,.4,11.1,white);railing(41,39.25,42,6);
  box(41,5.8,5.95,42,.4,9.5,white);railing(41,10.7,42,6);
  for(const z of [10.6,39.3]){
   box(41,11.35,z,42,.56,.78,white);
   put(41,14.19,z,42,5.1,.086,white,0,0,2);
   box(41,16.84,z,42,.37,.44,0x8fa0aa);
  }
  // West-facing wave wall at the end of eight marked lanes. One unmarked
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
  if(level===4){
   // A recessed return stair is visible on the top floor. The floor picker
   // remains available at the same landing in both directions.
   gap(limits[4],[86,96,25,35]);
   const down=kit(0,-6);buildStair(down);
   floor(86,96,25,35,-6);
   for(const x of [86,96]){railing(x,30,10,0,half);box(x,-3,30,.15,6,10,white);}
   railing(91,25,10,0);
   for(const z of [25,35])box(91,-3,z,10,6,.13,white);
   railing(87.2,35,2.4,0);railing(93.8,35,4.4,0);
  }else if(level===3){
   gap(limits[level],balcony);
   const [l,r,t,bottom]=balcony;
   const court=kit(0,-6);
   floor(18,64,1,49,-6);
   for(const x of [l,r]){
    railing(x,25.5,27.6,0,half);box(x+(x===l?-2.9:2.9),-3,25.5,.29,6,41,white);
   }
   for(const z of [t,bottom]){
    railing((l+r)/2,z,r-l,0);box(42,-3,z+(z===t?-4:4),43,6,.29,white);
   }
   buildStand(court);buildNets(court,3);
  }else floor(a,b,c,d);
  for(const x of [a,b])wall(x,(c+d)/2,d-c,x===a?half:-half,top);
  for(const z of [c,d])wall((a+b)/2,z,b-a,z===c?0:Math.PI,top);
  if(level!==5){
   if(level<4){
    buildStair(root);
    box(91,5.84,40,10,.32,10,white);
    for(const x of [86,96])railing(x,40,10,6,half);
    railing(87.2,35,2.4,6);railing(93.8,35,4.4,6);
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
   if(level===4)buildPlayers(root,2);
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
 if(level===1||level===4){buildRoof(root,level);buildNets(root,level,kit(-33));}
 if(level===1||level===3)for(let i=0;i<4;i++){
  const a=i*half;
  sign(42+Math.sin(a)*3.17,level===1?9.87:3.87,25.5+Math.cos(a)*3.17,5.8,2.95,a,'score');
 }
 if(level<5){
  sign(91,2.48,35.31,2.28,.65,0,level+'F   /   旋梯',level+'F   /   STAIRS');
  for(const x of [90.24,91.76])box(x,4.23,35.31,.024,3.54,.024,steel);
  if(level===4)box(91,6,35.31,2.76,.1,.14,steel);
  for(const station of stations.slice(0,3))if((station.level||1)===level)
   sign(station.at[0],2.27,station.at[1],1.73,.355,0,station.name);
 }
 for(const set of [bars,balls]){
  set.matrices=set.matrices.slice(0,set.count*16);set.colors=set.colors.slice(0,set.count*3);
 }
 return {bars,balls,labels,shadows:footprints(level)};
}

function layout(T,s){
 const court=s.field111,{level}=court;
 let cache=plans.get(court);
 if(!cache){cache=[];plans.set(court,cache);}
 // Only the ground floor depends on the active campus doors. The court's
 // original mask is immutable, while a developer can toggle individual doors.
 const key=level===1?s.data.scenes[sports].doors.map(id=>{
  const d=s.doors[id];
  return d?.active?[id,d.inside.x,d.inside.y,d.dx,d.dy,d.width].join(','):'-';
 }).join('|'):'';
 if(cache[level]?.key!==key)cache[level]={key,...buildPlan(T,s)};
 return cache[level];
}

// Give the cold-start compiler a material with exactly the same shader
// as the first court, without creating geometry, atlases or game state.
export function fieldProgram(T,uniforms={}){
 return new T.ShaderMaterial({uniforms,vertexShader:vertex111,fragmentShader:fragment111});
}

export function fieldHouse(T,cube,s,j){
 const {level}=s.field111,{bars,balls,labels,shadows}=layout(T,s);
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
 const uniforms={night:{value:0},stars:{value:0},cut:{value:0},player:{value:new T.Vector2()},level:{value:level},clock111:{value:0},
  paintRect:{value:new T.Vector4(x/4096,y/1024,4096/w,1024/h)},panelGrid:{value:new T.Vector2(cols,rows)},
  panels:{value:atlas},paint:{value:lines},shade:{value:contact}};
 const mat=fieldProgram(T,uniforms);
 function batch(geom,items){
  const mesh=new T.InstancedMesh(geom,mat,items.count);
  mesh.instanceMatrix.array.set(items.matrices);
  mesh.instanceColor=new T.InstancedBufferAttribute(items.colors.slice(),3);
  return mesh;
 }
 const mesh=batch(cube,bars),orbs=balls.count?batch(new T.SphereGeometry(1,10,7),balls):null;
 if(orbs)mesh.add(orbs);
 mesh.name='DKU Sports Complex · '+level;
 // Estimate both CPU backing and GPU mipmaps when considering a detached
 // layout for reuse. The root matrix is charged separately by view.ts.
 mesh.userData.roomBytes=10*(atlas.image.width*atlas.image.height+1024*256+lines.image.width*lines.image.height)
   +2*(mesh.instanceColor.array.byteLength+balls.count*76);
 let language=j.lang,revision=s.field111.revision;
 mesh.userData.sync=()=>{
  uniforms.clock111.value=(performance.now()*.001)%4096;
  if(language!==j.lang||revision!==s.field111.revision){
   language=j.lang;revision=s.field111.revision;paint();
  }
 };
 mat.addEventListener('dispose',()=>{atlas.dispose();contact.dispose();lines.dispose();if(orbs){orbs.geometry.dispose();orbs.dispose();}});
 return mesh;
}
