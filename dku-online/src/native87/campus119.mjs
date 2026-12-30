// Public approximations. Dimensions follow the metre footprints in campus.json,
// checked against the DKU map. Published room lists establish floors, not
// adjacencies. Do not manufacture room numbers for unverified spaces.
function floor(zh,en,outline,entries=[],cores=[],h=4){
 return {name:[zh,en],certainty:'inferred',outline,entries,cores,h,props:[],walls:[],poi:[],anchors:{},voids:[]};
}
function booth(f,x,y,w,d,side,kind='table',material='glass'){
 // Every partition has an actual opening of at least 2.2 m.
 const p=x+w/2,q=y+d/2;
 for(const [dir,a,b,c,e] of [['n',x,y,x+w,y],['s',x,y+d,x+w,y+d],['e',x+w,y,x+w,y+d],['w',x,y,x,y+d]]){
  if(dir!==side)f.walls.push([a,b,c,e,'solid']);
  else if(a===c)f.walls.push([a,b,c,q-1.26,material],[a,q+1.26,c,e,material]);
  else f.walls.push([a,b,p-1.26,e,material],[p+1.26,b,c,e,material]);
 }
 const an=side==='n'?180:side==='e'?-90:side==='w'?90:0;
 const across=side==='n'||side==='s';
 const width=across?w:d,depth=across?d:w;
 const shift={s:[0,-1.2],n:[0,1.2],e:[-1.2,0],w:[1.2,0]}[side];
 const [dx,dy]=shift;
 if(kind==='auditorium'){
  f.props.push(['screen',p,y+.55,w*.75,.38],['stage',p,y+2.6,w*.73,3.3]);
  for(const x of [p-w*.218,p+w*.218])f.props.push([kind,x,q+1.8,w*.37,d-9,180]);
 }else{
  f.props.push([kind,p+dx*.6,q+dy*.6,Math.min(7,width*.68),Math.min(3,depth*.39),an]);
  f.props.push(['screen',p+dx*(depth/2-.35)/1.2,q+dy*(depth/2-.35)/1.2,Math.min(4,width/2),.21,an]);
 }
 return [p-dx*(depth/2-1.55)/1.2,q-dy*(depth/2-1.55)/1.2];
}
const npc=(f,id,x,y)=>f.anchors['npc:indoor_'+id]=[x,y];
// The AB room numbers are documented. The materials, furniture and
// audiovisual equipment are visual interpretations within the same masks.
function academicDetail(f,level){
 const navy=0x173859,blue=0x225183,white=0xf3eee0,wood=0xb68054,grey=0x627278;
 const H=f.h;
 f.extra=[];f.signs=[];f.omitSigns=[];f.customProps=[];
 const part=(...a)=>f.extra.push(a);
 const glow=(x,y,z,w,d)=>part(x,y,z,w,d,.036,0xfff1cc,0,4);
 // Raised acoustic rafts and return slots along the shared teaching corridor.
 for(let j=0;j<9;j++){
  const x=28.88+j*4.18;
  part(x,17.6,H-.28,4.09,5.95,.12,0xd9e1df);
  part(x,17.6,H-.38,.18,5.92,.09,grey);
  for(const dir of [-1,1])glow(x+dir*1.67,17.6,H-.36,.083,5.62);
 }
 for(const y of [15.45,19.94])part(44.5,y,.009,39.2,.118,.014,0x708d92,0,5);
 for(const [idx,[x,y,zh,en]] of f.poi.entries()){
  if(!/^AB /.test(en))continue;
  // Place identifiers on the transom itself instead of over the arrival.
  f.omitSigns.push(idx);
  const fy=y+1.55;
  const isBlue=en.includes('Blue Room');
  part(x,fy,3.01,2.66,.22,.74,isBlue?blue:navy);
  part(x,fy,3.39,2.76,.27,.055,wood,0,3);
  for(const dir of [-1,1]){
   part(x+dir*1.27,fy,1.32,.103,.183,2.64,grey);
   part(x+dir*1.42,fy+.17,1.29,.035,.078,.47,wood);
  }
  f.signs.push([x,fy+.156,3.004,2.46,[zh,en]],[x,fy-.156,3.004,2.46,[zh,en]]);
  for(const dir of [-1,1])part(x+dir*(isBlue?2.74:3.61),fy,1.46,isBlue?2.82:4.62,.089,.065,isBlue?blue:0x6f939a);
  if(!isBlue)continue;
  const cy=9.78;
  const i=f.props.findIndex(p=>p[0]==='table'&&Math.abs(p[1]-x)<.1);
  if(i<0)throw Error('Blue Room table missing');
  f.customProps.push(i,i+1);
  // The entire table and all eight blue chairs stay within the original
  // 5.712 x 3 m obstruction, so the guide and old saves stay valid.
  part(x,10.31,.014,7.81,8.43,.018,0x6e818e,0,10);
  part(x,cy,.752,5.59,1.30,.085,wood,0,3);
  part(x,cy,.80,5.56,1.27,.021,white);
  part(x,cy,.816,4.45,.16,.014,grey);
  part(x,6.124,2.03,8.18,.096,3.97,navy);
  part(x,6.52,1.97,4.55,.1,2.06,0x15212f);
  part(x,6.58,1.97,4.46,.043,1.974,blue,0,9);
  part(x,6.633,3.156,.29,.13,.098,grey);
  part(x,6.709,3.156,.059,.052,.055,0x63e8c1,0,4);
  for(const dir of [-1,1]){
   part(x+dir*1.96,cy,.37,.21,1.19,.75,grey);
   part(x+dir*2.92,6.222,1.95,.38,.17,.94,0x1d2433);
   for(let k=0;k<8;k++)part(x+dir*(3.173+.12*k),6.233,2.03,.08,.14,3.98,wood,0,3);
   const u=x+dir*4.061;
   part(u,10.33,1.74,.094,5.66,1.73,dir>0?0x88a6c2:0xebefed);
   part(u,10.33,.821,.176,5.7,.054,wood);
   for(let j=0;j<4;j++){
    const a=x+(j-1.5)*1.265,b=cy+dir*1.048;
    part(a,b,.438,.61,.58,.108,blue);
    part(a,b+dir*.25,.738,.617,.094,.555,blue);
    part(a,b+dir*.29,.706,.488,.042,.305,navy);
    part(a,b,.218,.069,.069,.436,grey);
    for(const sign of [-1,1]){
     part(a+sign*.276,b,.608,.048,.43,.07,navy);
     part(a,b,.065,.62,.045,.05,grey,sign*.71);
    }
    part(a,cy+.36*dir,.822,.296,.196,.018,navy);
    part(a,cy+.365*dir,.836,.276,.18,.013,white);
   }
  }
  part(x,10.5,H-.325,7.68,7.98,.12,0xdad8cd);
  for(const dy of [-2.97,2.97])glow(x,10.5+dy,H-.404,6.5,.09);
  for(const dx of [-3.25,3.25])glow(x+dx,10.5,H-.404,.09,6.01);
  for(const dx of [-2.14,2.14])part(x+dx,cy,H-.73,.023,.025,.65,grey);
  part(x,cy,H-1.09,4.76,.33,.115,navy);
  glow(x,cy,H-1.16,4.69,.28);
 }
 if(level===0){
  f.customProps.push(0); // panoramic screen at the north end of the hall
  part(12,6.36,2.56,23.46,.36,4.75,0x1b2637);
  part(12,6.6,2.47,8.17,.162,3.58,0x111a25);
  part(12,6.708,2.47,7.93,.084,3.37,0xe9f1ed);
  part(12,6.773,2.47,7.88,.051,3.32,navy,0,9);
  for(const e of [-1,1]){
   for(let n=0;n<25;n++)part(12+e*(4.41+n*.29),6.635,2.52,.207,.193,4.94,wood,0,3);
   for(let n=0;n<4;n++)part(12+e*6.4,6.98,3.96-n*.33,.654,.56,.305,0x172531);
   for(let n=0;n<10;n++){
    if(e===1&&(n===4||n===5))continue;
    const x=12+11.77*e,y=7.34+n*2.12;
    part(x,y,2.28,.206,2.067,4.46,n%2?0xb9885a:0xca9767,0,3);
    part(x-e*.115,y,2.61,.06,1.812,2.87,0x404451);
    glow(x-e*.21,y,4.115,.07,1.94);
   }
  }
  for(let n=0;n<8;n++){
   const y=7.8+2.73*n;
   part(12,y,4.65,22.9,2.59,.133,0xb1805b,0,3);
   glow(12,y+.961,4.56,22.16,.079);
   for(const u of [5,12,19])part(u,y-.35,4.55,4.57,.38,.099,0x624337);
  }
  part(6.11,9.13,.91,.79,.66,1.04,navy);
  part(6.11,9.13,1.46,.96,.77,.084,wood,0,3);
  for(const side of [-1,1])part(6.11+.24*side,9.27,1.601,.029,.03,.241,grey);
  f.signs.push([6.11,9.504,1.05,.77,['昆山杜克大学','Duke Kunshan']]);
 }
 for(const [t,x,y,w,,deg] of f.props)if(t==='print'){
  const a=deg*Math.PI/180,u=x-Math.sin(a)*.318,v=y+Math.cos(a)*.318;
  part(u,v,2.65,w*.76,.23,.086,0x946241,a,3);
  part(u,v,2.59,w*.719,.12,.035,0xffe2b2,a,4);
 }
}
const wing={id:'academic-annex119',code:'AB',name:['学术楼 · 教学与会议翼','Academic Building · Teaching wing'],floors:[]};
for(let i=0;i<3;i++){
 const f=floor(['教学与大讲堂','蓝厅与研讨区','办公室与研讨区'][i],['Classrooms & auditorium','Blue rooms & seminar spaces','Offices & discussion'][i],
  [[0,5,65,30],[12,0,67,31],[58,20,72,37]],[],[[58,20,'lift'],[27,17,'stair']],i===0?5:4.65);
 f.join=[65,33,['display','annex','passage'][i]];
 f.poi.push([65,33,'返回中庭侧','Back to atrium wing']);
 if(i===0){
  f.poi.push([...booth(f,0,6,24,23,'e','auditorium','solid'),'报告厅','Auditorium']);
  f.props.push(['printer',54,15.6,1.2,1]);
 }else{
  for(let n=0;n<3;n++){
   const p=booth(f,1+n*8.6,6,8.4,9,'s');
   const name=i===1?'AB '+(2202+n*2):'';
   f.poi.push([...p,i===1?name+' 蓝厅 '+('ABC'[n]):'研讨室 '+(n+1),i===1?name+' · Blue Room '+('ABC'[n]):'Seminar space '+(n+1)]);
  }
  for(let x=4;x<26;x+=5)f.props.push(['desk',x,25,3.3,2.5]);
 }
 for(let n=0;n<3;n++){
  const p=booth(f,27+n*12.4,1,12.1,13,'s',i===2?'desk':'study');
  const id=[['1079','1087',''],['2103','2107',''],['3033','3107','3109']][i][n];if(id)f.poi.push([...p,'AB '+id,'AB '+id]);
 }
 for(let n=0;n<2;n++)booth(f,27+n*13,21,12.6,9,'n',i?'table':'study');
 f.props.push(['sofa',63,27,4,1],['plant',60,27,1,1],['art',40,20.8,6,.15,180]);
 // DKU's public AB art walk locates prints beside the auditorium, a set
 // of six works near the second-floor lift, and three at the third-floor turn.
 // Represent those display positions with original, abstract panels.
 if(i===0){
  for(let n=0;n<5;n++)f.props.push(['print',24.18,7.2+1.87*n,1.32,.10,-90]);
  f.poi.push([25.4,11.4,'报告厅侧 · 版画长廊','Auditorium print gallery']);
  for(let n=0;n<4;n++)f.props.push(['print',24.18,20.8+n*2.2,1.52,.1,-90]);
 }else if(i===1){
  f.walls.push([54.55,21.15,63.45,21.15,'solid']);
  for(let n=0;n<6;n++)f.props.push(['print',55.32+n*1.46,20.99,1.03,.1,180]);
  // The prints line the opposite wall. Keep the hanging marker across
  // that aisle, clear of the lift fascia even when its approach changes.
  f.headerPositions=[];
  f.headerPositions[f.poi.length]=[60.45,19.5,Math.PI/2,2.72];
  f.poi.push([60.45,19.5,'电梯厅 · 六联展位','Lift lobby · six works']);
 }else{
  f.walls.push([53.6,23,53.6,29.8,'solid']);
  for(let n=0;n<3;n++)f.props.push(['print',53.78,24.4+n*2.03,1.55,.1,-90]);
  f.poi.push([55,26.4,'转角展墙','Corner gallery']);
 }
 academicDetail(f,i);
 wing.floors.push(f);
}
const admin={id:'administration-building',code:'ADB',name:['行政楼','Administration Building'],floors:[]};
for(const [i,rooms] of [['1015','1212'],['2015','2215'],['3015','3202','3209','3210'],['4210','4211']].entries()){
 const f=floor(i?'内院回廊与会议区':'接待与行政服务',i?'Courtyard gallery & meetings':'Reception & services',[[0,0,42,58],[30,57,42,61]],i?[]:[[36,58.7],[1.6,29]],[[13,16,'lift'],[32,48,'stair']]);
 f.voids=[[13,23,29.4,45]];f.court=true;
 const positions=[[1,1,9,12,'s'],[31,1,10,12,'s'],[1,42,9,12,'n'],[14,48,12,9,'n']];
 rooms.forEach((id,n)=>f.poi.push([...booth(f,...positions[n]),'会议室 '+id,'Meeting '+id]));
 for(let y of [20,29,38])f.props.push(['desk',37,y,6,3,90],['plant',39,y+3,.92,.92]);
 for(let y of [19,24,34,38])f.props.push(['desk',5,y,5,2.5,90]);
 f.props.push(['partition',33,31,.12,17],['printer',28,8,1.2,1],['sofa',17,19,4,1]);
 f.headerPositions=[];
 f.headerPositions[f.poi.length]=[30.9,32,Math.PI/2,2.65];
 f.poi.push([30.9,32,'内院东廊','East gallery']);
 if(!i){
  f.props.push(['counter',22,51,6,1.2],['lounge',7,51,7,4]);
  npc(f,'Administration_Building_1336_0',22,49.6);f.poi.push([22,52.6,'接待台','Reception']);
 }
 admin.floors.push(f);
}
const research={id:'whu-duke-research-institute',code:'WDR',name:['武大－杜克研究院','WHU–Duke Research Institute'],floors:[]};
for(const [i,rooms] of [['1014'],['2014','2134','2201'],['3016','3201']].entries()){
 const f=floor(i?'研究与协作':'庭院与学术交流',i?'Research & collaboration':'Courtyard & academic exchange',[[0,0,15,77],[14,7,26,72],[26,0,57,77]],i?[]:[[10,75.4],[55.2,45],[1.6,35]],[[19,15,'lift'],[39,64,'stair']],4.45);
 f.voids=[[26,16.5,46,23.6],[26,23.6,42,58.2]];f.court=true;
 const places=[[1,1,11,12,'s'],[30,1,12,11,'s'],[45,61,11,15,'w']];
 rooms.forEach((id,n)=>f.poi.push([...booth(f,...places[n]),'会议室 '+id,'Meeting '+id]));
 for(const y of [18,39,53])booth(f,1,y,15,12,'e','lab');
 for(const y of [26,50])booth(f,46,y,10,10,'w','study');
 f.walls.push([22,19,22,50,'glass']);f.props.push(['exhibit',19,27,3,1,90],['exhibit',19,33,3,1,90],['bench',24,43,3,.7,90],['printer',50,15,1.3,1]);
 f.poi.push([20.5,29,'西翼展示区','West gallery'],[32,60,'内院南廊','South walk'],[49,40,'东翼研讨区','East wing']);
 if(!i){f.props.push(['counter',17,66,5,1.1],['plant',14,66,.8,.8]);npc(f,'WHU-DUKE_Research_Institute_859_0',17,64.5);}
 research.floors.push(f);
}
const cc={id:'conference-center',code:'CC',name:['会议中心','Conference Center'],floors:[]};
for(let i=0;i<2;i++){
 // Offset end bars on either end of the diagonal lakeside spine.
 const f=floor(i?'会议与宴会区':'迎宾与临湖餐饮',i?'Meeting and ballroom wing':'Reception & lakeside dining',
 [[0,3,64,27],[45,0,65,46],[49,26,69,65],[53,45,73,86],[57,65,77,105],[61,85,81,123],[64,107,129,137]],
 i?[]:[[51,58],[74,74]],[[56,21,'lift'],[72,115,'stair']],4.95);
 if(!i){
  f.poi.push([...booth(f,0,4,30,22,'e','auditorium'),'礼堂','Auditorium'],[63,57,'临湖大堂','Lobby'],[96,121,'临湖餐厅','Lake restaurant']);
  f.props.push(['counter',60,60,6,1.2],['printer',56,62,1,1],['sofa',66,54,4,1],['cafe',92,111,13,2]);
  for(let x=87;x<127;x+=7)for(let y=117;y<135;y+=6)f.props.push(['table',x,y,4.1,3.2]);
  npc(f,'Conference_Center_251_0',60,61.45);npc(f,'Conference_Center_251_1',95,113.4);
 }else{
  f.poi.push([...booth(f,2,5,34,20,'e','table'),'可分隔宴会厅','Divisible ballroom']);
  f.walls.push([19,5,19,10,'glass'],[19,20,19,25,'glass']);
  for(let x of [9,28])for(let y of [10,20])f.props.push(['table',x,y,6,4]);
  for(let x of [84,98,112])f.poi.push([...booth(f,x,109,13,18,'s'),'会议区 '+((x-84)/14+1),'Meeting suite '+((x-84)/14+1)]);
 }
 for(let y of [33,45,74,88,103]){
  const x=55+Math.round((y-26)*.2);
  f.props.push(['lounge',x+2,y,4,2],['plant',x+5,y,.96,.96],['art',x-4,y,3,.3,-90]);
 }
 f.walls.push([52,29,56,48,'glass'],[61,76,66,101,'glass']);
 f.props.push(['lounge',41,11,5,3],['counter',36,21,6,1.3]);
 f.poi.push([55,34,'北侧长廊','North corridor'],[67,97,'南侧长廊','South corridor']);
 cc.floors.push(f);
}
const visitor=floor('访客接待与校园展示','Reception & campus exhibition',[[0,0,38,14]],[[19,12.5],[19,1.5]],[],5.4);
visitor.walls.push([11,0,11,4,'solid'],[11,8,11,14,'glass'],[27,0,27,4,'solid'],[27,8,27,14,'glass']);
visitor.props.push(['sofa',5,3,6,1],['lounge',6,10,5,3],['counter',15,4,4.2,1],['model',32,7,6,4],['plant',25,1,.9,.9],['exhibit',24,10,3,1]);
visitor.poi.push([15,6,'咨询台','Information'],[32,10.6,'校园沙盘','Campus model']);npc(visitor,'Visitor_Center_1335_0',15,2.7);
const pav=floor('临水餐厅','Waterside dining',[[0,0,21,12]],[[10.5,1.6],[1.45,6]],[],4.5);
for(let x of [2.4,6.8,14.2,18.6])for(let y of [2.3,9.7])pav.props.push(['table',x,y,3,2.45]);
pav.props.push(['counter',18.6,6,3.2,.82,90]);
pav.poi.push([10.5,9.8,'南窗','South window'],[5.1,5.8,'临湖席','Lake tables']);npc(pav,'Water_Pavilion_446_0',19.8,6);
// Keep the lake table marker on the dining side of the central rib. The old
// suspended plate was clear in 3D but its inscription sat behind the arch
// when viewed down the west exit aisle. The guide still uses the same POI.
pav.headerPositions=[null,[4.76,3.53,Math.PI/2,2.32]];
const observatory=floor('全景穹顶','Observing dome',[[0,0,5,5]],[[2.5,4.25],[2.5,.75]],[],3.25);
observatory.dome=true;observatory.props.push(['telescope',2.5,2.5,1.1,1.1]);observatory.poi.push([1.15,2.6,'观测台','Observation pier']);
npc(observatory,'Duke_Kunshan_Observatory_292_0',3.96,2.5);
const services=[1,2].map(n=>{
 const a=n===1,w=a?88:68;
 const f=floor('服务接待区','Service reception',a?[[0,14,88,40],[41,0,83,14],[27,7,47,16]]:[[10,0,61,44],[0,31,64,44],[42,8,67,43]],a?[[44,38],[57,2]]:[[32,42],[1.65,37]],[],4.2);
 const cx=w/2;
 // No public interior survey: keep the service volumes closed.
 f.blocks=a?[[0,14,29,40],[66,0,88,40],[27,6,41,15]]:[[10,0,61,21],[42,8,69,44]];
 f.walls=a?[[29,14,29,40],[66,0,66,40],[29,14,41,14]]:[[10,21,42,21],[42,21,42,44]];
 f.props.push(['counter',cx,28,8,1],['cabinet',cx-10,27,5,.8],['bench',cx-8,36,5,1]);
 f.headerPositions=[[cx,30.2,0,2.91]];
 f.poi.push([cx,30,'服务台','Service desk']);npc(f,'Service_Building_'+(a?'I_621_0':'II_858_0'),cx,26.7);
 return {id:'service-building-'+(a?'i':'ii'),code:'SVB '+(a?'I':'II'),name:[a?'一期服务楼':'二期服务楼','Service Building '+n],floors:[f]};
});
// The campus ePrint directory lists floors and room codes but gives no
// coordinates. New alcoves and seminar furniture are game approximations.
// Store the old extents so only formerly clear tiles can recover a save.
function extend(f){
 f.extra??=[];f.signs??=[];f.omitSigns??=[];f.customProps??=[];
 f.previous={walls:f.walls.length,props:f.props.length};
}
function stop(f,x,y,zh,en){
 f.omitSigns.push(f.poi.length);
 f.poi.push([x,y,zh,en]);
}
function repro(f,x,y,id,mode='room',old=false){
 const near=mode==='near',across=mode==='across';
 const pair=[id+(near?' 旁':across?' 对面':'')+' · 打印点','ePrint '+(near?'near ':across?'opposite ':'')+id];
 if(!old)f.props.push(['printer',x,y,1.24,1]);
 stop(f,x,y+1.26,...pair);
 f.signs.push([x,y,2.43,1.97,pair]);
 for(const e of [-1,1])f.extra.push([x+.63*e,y,(2.6073+f.h)*.5,.021,.023,f.h-2.6073,0x51636c]);
}
for(const [l,f] of wing.floors.entries()){
 extend(f);
 if(!l){
  repro(f,54,15.6,'1075','across',true);
  stop(f,12,12.7,'报告厅讲台前','Auditorium lectern');
  stop(f,25.32,24.8,'南侧展廊','South print gallery');
 }else if(l===1){
  repro(f,3.48,19.36,'2013');repro(f,36.8,27.8,'2004');
  repro(f,64.63,17.33,'2A33','near');
 }else{
  repro(f,4.36,19.25,'3031','near');repro(f,62.87,17.36,'3221','near');
 }
 // All north classrooms receive a teaching wall and two additional desk
 // rows with a centre aisle. Do not change any earlier door or POI.
 for(let k=0;k<3;k++){
  const cx=33.05+k*12.4;
  const tone=l===2?0x366561:0x174e79;
  for(const side of [-1,1]){
   const px=cx+side*3.38;
   for(const y of [3.19,10.18]){
    f.props.push(['studio',px,y,3.82,1.57]);
   }
   f.extra.push([cx+side*3.91,1.177,1.836,3.3,.072,1.71,0xc9dfd9],
    [cx+side*3.91,1.243,.953,3.34,.201,.064,0x537780],
    [cx+side*5.837,7.34,1.902,.074,9.94,1.448,tone],
    [cx+side*5.766,7.34,2.722,.102,9.98,.074,0xe9c590,0,3]);
   for(let j=0;j<6;j++)f.extra.push([cx+side*5.783,3.07+j*1.664,1.9,.07,.038,1.44,0x95b8c2]);
  }
  f.extra.push([cx,6.1,f.h-.45,.09,.084,.898,0x587078],
   [cx,6.1,f.h-.916,.641,.49,.214,0x353b45],
   [cx-.135,5.833,f.h-.92,.143,.067,.117,0xd2f9ff,0,4],
   [cx,7.51,.011,11.67,12.54,.017,l===1?0xaaacaa:0x99a4ac,0,10]);
 }
 if(!l)f.poi.push([57.85,12.45,'北翼研讨教室','North seminar classroom']);
 for(let i=0;i<2;i++)f.poi.push([33.3+13*i,22.55,'南翼讨论区 '+(i+1),'South discussion room '+(i+1)]);
}
for(const [l,f] of admin.floors.entries()){
 extend(f);
 const codes=[['1021','1107A','1208'],['2003','2203C'],['3003','3014','3201A'],['4003','4201']][l];
 repro(f,28,8,codes[0],'room',true);
 repro(f,14.7,4.4,codes[1]);
 if(codes[2])repro(f,25.4,18.8,codes[2]);
 // Timber canopy over a long reading ledge at the edge of the court.
 f.props.push(['ledge',21.1,21.85,9.34,.55]);
 stop(f,21,20.55,'北廊 · 庭院长桌','North courtyard reading ledge');
 f.extra.push([21.1,21.61,3.41,10.62,1.92,.12,0x8e6947,0,3],
  [21.1,21.68,3.321,10.1,.081,.047,0xffecc9,0,4]);
 for(let i=0;i<9;i++)f.extra.push([17.1+i,21.85,.838,.37,.229,.042,i%2?0x167069:0xeeeee4]);
}
for(const [l,f] of research.floors.entries()){
 extend(f);
 const ids=[['1129','1012'],['2129','2212'],['3212','3131']][l];
 repro(f,50,15,ids[0],'room',true);
 repro(f,20.4,55.6,ids[1],l===0?'near':'room');
 for(let n=0;n<3;n++){
  const y=[24,45,59][n];
  f.poi.push([14.44,y,'西翼研究室 '+(n+1),'West research room '+(n+1)]);
  f.props.push(['instrument',4.62,y,2.06,7.3,0]);
  for(const side of [-1,1])f.extra.push([8.7,y+side*5.83,1.75,8.53,.118,1.496,0x6f9894]);
 }
 for(const y of [31,55]){
  f.props.push(['ledge',51,y-3.2,6.55,.64]);
  f.poi.push([47.38,y,y===31?'东翼北讨论间':'东翼南讨论间',y===31?'East meeting room N':'East meeting room S']);
 }
}
for(const [l,f] of cc.floors.entries()){
 extend(f);
 if(!l){
  repro(f,56,62,'1071','near',true);
  stop(f,15,11.73,'礼堂前排','Auditorium front');
  stop(f,95.1,113.21,'临湖自助餐台','Lakeside buffet');
  // A separate dining room within the existing south end bar.
  f.walls.push([82,108,82,119,'glass'],[82,122,82,136,'glass'],
    [65,119,75,119,'solid'],[78.3,119,82,119,'glass']);
  f.props.push(['table',72,125,5.63,3.26],['table',77.9,132.17,4.76,3.21],
   ['cabinet',65.9,128,5.46,.82,90]);
  stop(f,76.5,121.15,'行政餐厅','Executive dining');
  f.signs.push([76.6,119,2.81,2.81,['行政餐厅','Executive dining']]);
 }else{
  f.walls.push([45,1,45,7.72,'solid'],[45,10.43,45,16,'solid'],[45,16,64,16,'glass']);
  // Glazed waterfront end of the virtual second floor.
  for(let j=0;j<5;j++)f.props.push([j<3?'elliptical':'treadmill',61.85,3.1+j*2.58,2.62,1.22]);
  for(let j=0;j<3;j++)f.props.push(['treadmill',54.67,3.32+j*2.57,2.62,1.22]);
  f.props.push(['weights',48.46,3.4,4.55,1.53],['bench',50.1,13.8,4.32,.75]);
  f.extra.push([54.76,8.39,.01,18.83,14.91,.014,0x647074,0,10]);
  for(let i=0;i<5;i++)f.extra.push([55,2.79+2.69*i,4.33,18.8,.255,.312,0x4d575d],
   [55,2.79+2.69*i,4.147,18.729,.103,.049,0xfff4dc,0,4]);
  stop(f,46.5,9.08,'临湖健身房','Lakeside gym');
  stop(f,59.49,5.76,'临窗有氧区','Cardio by the windows');
  stop(f,49.24,5.19,'力量训练区','Strength training');
  f.signs.push([45,9.07,2.94,2.39,['临湖健身房','Lakeside gym'],Math.PI/2]);
  // Three-sided teaching suite, with an uninterrupted centre aisle.
  for(const side of [-1,1])for(const y of [111.87,122.91])f.props.push(['studio',90.5+3.36*side,y,3.92,1.76]);
  stop(f,90.5,114.12,'阶梯式教学区','Tiered teaching suite');
  stop(f,11.87,15.1,'宴会厅西半厅','West ballroom');
  stop(f,27.08,15.1,'宴会厅东半厅','East ballroom');
  for(const x of [9,29])for(const y of [10,20]){
   for(let n=0;n<3;n++)f.extra.push([x,y,4.16-n*.117,4.67-n*.96,2.08-n*.44,.115,n===1?0xfff1bd:0xae844c,0,n===1?4:3]);
  }
 }
}
extend(visitor);
stop(visitor,23.85,8.7,'校园展板','Campus display');
stop(visitor,6.5,7.3,'西侧会客区','West reception lounge');
extend(pav);
stop(pav,17.12,6.17,'临水服务台','Waterfront counter');
extend(observatory);
stop(observatory,3.58,3.61,'穹顶观星','Sky through the dome');
for(const b of services){
 const f=b.floors[0];extend(f);
 const x=b===services[0]?44:34;
 stop(f,x-10.13,28.36,'资料柜','Document cabinets');
 stop(f,x-7.9,34.57,'办事等候区','Waiting area');
 f.props.push(['kiosk',x+5.74,32.87,1.5,1]);
 stop(f,x+5.74,34.45,'校园导览终端','Campus directory kiosk');
}
export const campus119=[wing,admin,research,cc,...services,
 {id:'visitor-center',code:'VCT',name:['访客中心','Visitor Center'],floors:[visitor]},
 {id:'water-pavilion',code:'WP',name:['湖心亭','Water Pavilion'],floors:[pav]},
 {id:'duke-kunshan-observatory',code:'OBS',name:['天文台','Observatory'],floors:[observatory]}];
