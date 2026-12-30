// Walk surfaces and props use metres; +z runs away from the entrance.
// All clearance rectangles below double as the footprints of built objects.
const pi=Math.PI,half=pi/2,sides=[-1,1];
const stalls=Array.from({length:9},(_,k)=>({z:4.5+k*1.35,seats:5+Math.floor(k/2),n:9-k}));
const terrace=(x,z)=>.17*Math.max(0,Math.min(9,Math.ceil((15.95-z)/1.35)));
const dining=[[-7.7,3.15],[-3.1,3.15],[-7.7,8.0],[-2.7,8.0],[-2.3,13.45],[-7.7,13.45],[-2.3,18.1]];
const stools=Array.from({length:4},(_,k)=>[1.259*Math.cos(.216+k*half),1.259*Math.sin(.216+k*half)]);
const cabinets=[
 [-6.8,5.5,3.7,1.9,.28], [4.8,6.3,4.85,2.23,-.49],
 [-2.95,10.2,2.38,3.98,-.22], [8.5,11.7,3.66,2.03,half],
 [-9.3,14.2,3.72,2.08,-.36], [2.6,15.3,4.84,2.23,.42],
];
const platformSeats=[-18,-13,-7.45,7.45,13,18];
const ramp=(x,z)=>Math.max(0,Math.min(.75,(z-2)*.15));
export const wings={
 C:{
  name:['扇形阶梯剧场','Raked fan theatre'],spawn:[0,2.05,0],exit:[0,0,pi],ceiling:9.6,
  // Overlapping strips follow the splay of the auditorium. The sound booth
  // opens off the rear cross aisle rather than taking the place of a seat.
  floor:[...Array.from({length:22},(_,i)=>[0,i+.9,2*(7.65+.275*i),1.8]),[10.5,5,7.3,6.8]],
  blocks:[
   ...stalls.flatMap(({z,seats})=>sides.map(f=>[f*(1.75+.441*seats),z,.882*seats,1.06,.029*f])),
   [12.28,5.7,1.3,2.2],[10.8,8.03,5.65,.72],[0,21.65,23,1.85],
  ],
  contacts:[
   ...stalls.flatMap(({z,seats})=>sides.map(f=>[f*(1.75+.441*seats),z-.018,.882*seats,.842,.029*f,1.21])),
   [12.28,5.7,1.34,2.235],[11.97,8.414,4.75,.17],[11.48,1.61,5.9,.17],
   [0,21.8,28.3,2.22],...sides.flatMap(f=>[
     [f*10.45,20.775,5.48,.73,Math.atan(-.095/.327)*f],
     [f*9.58,19.81,1.17,.82]]),
   ...sides.flatMap(f=>(f>0?[[0,1.6],[8.4,22.95]]:[[0,22.95]]).map(([a,b])=>
      [f*(7.68+.275*(a+b)/2),(a+b)/2,.48,(b-a)*Math.hypot(1,.275),-f*Math.atan(.275)]))
  ],
  points:{guest:[8.57,4.4,-1.28],left:[-2.2,4.5,0],right:[12.28,5.7,-half],talk:[-5.3,2.5,half],back:[0,21,0]},
  // Risers are far apart. Ease only within one stride of each nosing
  // so a stationary viewer on the wide terrace is on the actual slab.
  strideLevel(x,z){
   if(z<4.5||z>16.55)return;
   const n=Math.max(0,Math.min(8,Math.round((15.95-z)/1.35)));
   const t=Math.max(0,Math.min(1,.5+(15.95-z-1.35*n)/.62));
   return .17*(n+t*t*(3-2*t));
  },
  height:terrace
 },
 E:{
  name:['雨巷转角食堂','Corner noodle kitchen'],spawn:[5.1,2.1,.12],exit:[5.1,0,pi],ceiling:5.55,
  floor:[[.5,5,23,10],[-5,14.35,12,11.7]],
  blocks:[
   ...dining.map(([x,z])=>[x,z,1.62]),
   [-8.5,18.12,2.3,2.17],[5.85,9.09,10.65,2.44],[10.41,6.39,2.69,5.81],
   [1.44,7.1,1.74,1.97],[-10.52,14.47,.93,11.02],
   [-4.6,19.87,11.4,.53],[.68,15.1,.68,9.5]
  ],
  // Each stool occupies its own disc, so the spaces between pairs of
  // seats remain open. Chairs and tables share both render and contact anchors.
  contacts:[
   ...dining.flatMap(([x,z])=>[[x,z,.971,null,0,1.4],...stools.map(([dx,dz])=>[x+dx,z+dz,.35,null,0,.64])]),
   [-8.5,18.12,1.5,2.23], [5.09,8.58,9.42,1.37], [9.786,6.31,1.43,5.8],
   [1.48,7.291,1.61,1.72],[-10.554,14.82,.75,9.78],[-5.03,19.85,11.12,.72],
   [.895,14.91,.29,10.17],[-10.9,5,.21,10],
   ...[4.5,5.751,7.002].map(z=>[10.85,z,.432]),
   ...[11.373,14.772,18.171].map(z=>[.536,z,.36])
  ],
  points:{guest:[-4.86,10.97,1.02],left:[5.94,8.12,0],right:[-8.5,18.12,half],talk:[1.05,5.85,-.4],back:[9.54,5.43,-half]}
 },
 G:{
  name:['折线街机广场','Switchback arcade'],spawn:[.65,2.24,.04],exit:[.65,0,pi],ceiling:8.4,
  floor:[[0,10.9,25.4,14.2],[0,4,17.8,8],[0,18.7,17,5.8]],
  blocks:[...cabinets,[0,20.3,15.9,2.1],[10.38,17.05,4.85,1.83],[-12.21,9.5,.9,9.45],[12.24,9.5,.9,10.49],
   [-2,1,.44]],
  contacts:[
    // Extend each footprint only across the projecting joystick shelf.
    ...cabinets.map(([x,z,w,d,a])=>[x,z,Math.max(w,d),Math.min(w,d)*.52+1.41,a+(w<d?half:0)]),
    [0,20.3,15.916,2.19],[10.38,17.05,4.96,1.91],[-2,1,.416],
    ...sides.map(f=>[12.18*f,9.23,.24,8.7])
  ],
  points:{guest:[-1.74,6.45,.55],left:[-6.8,4.95,.28],right:[5.19,5.55,-.49],talk:[-7.98,10.15,half],back:[0,19.76,0]}
 },
 H:{
  name:['云上高架月台','Sky viaduct'],spawn:[0,2.5,-.14],exit:[0,0,pi],ceiling:12,
  floor:[[0,4.42,13,8.84],[0,11.72,43,9.44],[9.05,16.65,5,3.52]],
  blocks:[
   [-4.88,4.91,1.53,2.51],[5.43,4.4,1.19,3.7],
   ...platformSeats.map(x=>[x,8.72,3.1,1.2]),
   ...[-20,-14,-8,-4,4,8,14,20].map(x=>[x,10.23,.32]),
   [-17.64,12.55,1.1,5],[9.05,17.42,2.96,1.5]
  ],
  vestibule:[9.05,18.22,5,4.78],
  contacts:[
    [-4.88,4.91,1.45,2.54],[-4.03,4.91,.49,1.09,0,.96],
    ...[3,4.34,5.68].map(z=>[5.44,z,.376]),
    ...platformSeats.map(x=>[x,8.67,2.89,.72,0,1.18]),
    ...sides.flatMap(f=>[[6.33*f,3.5,.11,7,0,1.14],[21.4*f,11.68,.11,9.42,0,1.14],
      [13.87*f,7,15.16,.11,0,1.14],
      ...[.47,3.77,7.07].map(z=>[f*6.17,z,.24,.24]),
      ...[4,8,14,20].map(x=>[f*x,10.23,.36,.36])]),
    ...[-14.94,-3,4.16,15.44].map(x=>[x,16.26,2.57,.23]),
    [-17.64,12.55,.63,4.93],[9.05,17.46,2.36,.73,0,1.18],
    [6.58,18.54,.1,4.15],[11.52,18.54,.1,4.15]
  ],
  points:{guest:[3.48,7.52,-.58],left:[-4.88,4.91,half],right:[9.05,17.42,0],talk:[-9.54,12.84,half],back:[-17.64,12.55,half]},
  height:ramp
 }
};
export function buildWing(t){
  switch(t.id){case 'C':return theatre(t);case 'E':return kitchen(t);case 'G':return arcade(t);case 'H':return station(t);}
}

// A facade along an arbitrary floor-plan edge, with its local x along the edge.
function edge(t,c,x,z,u,v,y,h,d=.19){
 t.box(c,(x+u)/2,y,(z+v)/2,Math.hypot(u-x,v-z)+.06,h,d,Math.atan2(v-z,u-x));
}
function theatre(t){
 const {at,box,bar,tube,lit,ball,hoop,gold,bronze,base,cream,ink,hot,cool,bench,rand,en,pick,titleplate,pane,envelope}=t;
 const velvet=0x92283c,reddish=0x481931,brass=0xd18c45;
 // The nine actual terraces and seats widen toward the screen. The
 // projection suite occupies a wing to the right of the back row.
 const xAt=z=>7.84+z*.275;
 for(let n=9;n>=0;n--){
  const z0=n===9?0:15.95-1.35*n,z1=n===0?22.9:17.3-1.35*n;
  const depth=z1-z0,z=(z0+z1)/2,y=n*.17,w=xAt(z1)*2;
  box(reddish,0,y-.16,z,w,.32,depth);
  if(n)box(velvet,0,y+.006,z,3.27,.012,depth-.01);
  for(const f of sides){
   box(brass,f*1.555,y+.018,z,.038,.02,depth-.02);
   if(n){
    box(lit(cool),f*1.28,y-.031,z1+.006,.42,.036,.016);
    box(lit(hot),f*(w*.5-1.45),y-.035,z1+.006,.48,.029,.016);
   }
  }
 }
 for(const {z,seats,n} of stalls){
  const y=terrace(0,z);
  for(const f of sides){
   const width=.882*seats,cx=f*(1.75+width*.5);
   at(cx,y,z,.029*f,()=>{
    for(let k=0;k<seats;k++){
     const x=(k+.5-seats*.5)*.882*f,selected=n===9&&f<0&&k===0;
     at(x,0,.002,0,()=>{
      bench(selected?0xc88732:pick([0x9e2030,0xb9323f,0xa02136]),0,0,0);
      box(brass,0,.996,-.359,.151,.05,.014);
      if(selected){
       envelope(0,1.217,-.372,cream,.009);
       // Follow the seat's yaw and tilted back so the upholstery cannot hide the plate.
       at(0,.751,-.36,0,()=>titleplate(en?'ROW 09':'第九排','09  /  AISLE',0,0,0,.60,.225),0,.105);
      }
     });
    }
    box(0x3a1826,-f*(width*.5-.061),.435,0,.11,.77,.72);
    box(lit(cool),-f*(width*.5-.061),.51,-.37,.083,.18,.031);
   });
  }
 }
 box(0x251529,0,4.76,-.09,16,9.54,.21);
 box(base,0,4.77,22.9,28.7,9.6,.2);
 box(ink,0,9.72,11.5,28.9,.24,23.2);
 for(const f of sides){
  for(const [z0,z1] of (f===1?[[0,1.6],[8.4,22.95]]:[[0,22.95]])){
   edge(t,0x401730,f*xAt(z0),z0,f*xAt(z1),z1,4.73,9.6);
   for(const h of [2.02,6.38,8.85])edge(t,brass,f*(xAt(z0)-.16),z0,f*(xAt(z1)-.16),z1,h,.086);
   for(let z=z0+.56;z<z1;z+=1.45){
    const x=f*(xAt(z)-.16);
    tube(velvet,x,4.77,z,.42,9.54,.5);
    ball(lit(cool),x-f*.215,4.73,z,.28,.79,.29);
    for(const sy of [-1,1])tube(brass,x-f*.215,4.73+sy*.354,z,.245,.085,.245);
   }
  }
  box(velvet,f*4.88,4.26,.09,5.51,5.42,.19);
  for(let m=0;m<8;m++){
   const z=m*2.47+1.76,x=f*(xAt(z)-.41);
   box(velvet,x,7.97,z,1.28,.83,2.136,f*-.27);
   bar(brass,x,7.3,z,x*.58,9.5,z,.15);
   for(let k=0;k<5;k++)bar(0xa86a36,x,7.54,z+(k-2)*.4,x,8.75,z+(k-2)*.4,.048);
  }
 }
 // Ribbed canopy, stepped cornices and a central comet of light.
 for(let k=0;k<16;k++){
  const z=1+k*1.37,w=xAt(z)*2-1;
  box(0x351c31,0,9.37,z,w,.4,.137);
  box(lit(0xffc27a),0,9.149,z,w*.58,.033,.05);
  for(const f of sides)box(0x6a2744,f*w*.418,9.03,z,w*.17,.72,1.26,0,f*-.15);
 }
 for(let k=0;k<134;k++){
  const x=rand()*13-6.5,z=.96+20.81*rand();
  ball(lit(k%6?cool:0xffb64b),x,8.99,z,.061,.059,.061);
 }
 for(const f of sides){
  for(let k=0;k<16;k++){
   const x=f*(8+k*.327);
   tube(pick([0x951939,0x651a2f,0xad2536]),x,4.64,21.49-.095*k,.54,9.25,.71);
  }
  bar(gold,f*7.748,.59,21.26,f*7.748,8.7,21.26,.141);
  for(let i=0;i<3;i++){
   box(ink,f*9.58,1.14+i*1.04,19.91,1.11,.997,.688);
   tube(0x170e15,f*9.58,1.14+i*1.04,19.56,.693,.089,.69,0,0,half);
   hoop(bronze,f*9.58,1.14+i*1.04,19.507,.359);
  }
 }
 // Stage and projected image. The projection itself remains readable in
 // both the mobile renderer and the full renderer.
 box(0x29101d,0,4.77,21.88,15.56,7.95,.38);
 pane('film',0,4.79,21.673,15.11,7.49);
 // Extend the stage under both curtain returns to close the dark backstage pits.
 box(0x341222,0,.378,21.83,28.31,.756,2.211);
 for(const f of sides)box(brass,f*12.71,.743,20.71,2.5,.105,.14);
 box(brass,0,.748,20.71,23,.11,.14);
 titleplate(en?t.title:t.cn,en?'C   /   FRAME 17   /   00:00:07':'C / '+t.title+' / 第十七格 / 7 s',0,.419,20.663,3.011,.657);
 for(let k=-12;k<=12;k++)ball(lit(cool),k*.83,.84,20.932,.232,.172,.171);
 // Projection room, with an open side and high ribbon windows.
 box(0x352033,(xAt(5.15)+14.2)/2,1.383,3.37,14.2-xAt(5.15),.294,3.56);
 for(let n=0;n<3;n++){
  const z=5.15+n*1.35,left=xAt(z+1.35);
  const end=Math.min(8.4,z+1.35);
  box(0x352033,(left+14.2)/2,terrace(12,z+.34)-.153,(z+end)/2,14.2-left,.306,end-z);
 }
 box(ink,11.48,4.95,1.61,5.9,9.32,.17);box(ink,11.97,4.95,8.414,4.75,9.32,.17);
 box(reddish,14.21,4.93,5.017,.18,9.52,6.943);
 box(0x59403c,11.78,5.31,5.025,5.78,.22,6.82);
 for(let m=0;m<3;m++)box(lit(cool),11.42,5.17,3.14+m*1.89,3.64,.044,.09);
 titleplate(en?'PROJECTION':'放 映 室','BOOTH   /   17',9.291,4.418,5.33,3.73,.72,-half);
 at(12.28,terrace(12,5.7),5.7,-half,()=>{
  t.counter(0,0,2.18,1.264,ink);
  box(ink,0,1.419,0,1.46,.79,.67);
  for(let j=0;j<7;j++)box(bronze,(j-3)*.083,1.68,-.343,.045,.137,.024);
  titleplate('17   /   24','C   ·   07 s',0,1.229,-.346,.65,.201);
  box(bronze,0,1.417,-.363,.081,.119,.07);
  for(const f of sides){
   box(0x473836,f*.437,1.915,0,.094,.451,.123);
   tube(bronze,f*.463,2.2,-.12,.126,.08,.126,0,0,half);
  }
  tube(bronze,-.862,1.46,.042,.472,.43,.47,0,half);
  for(const f of sides){
   tube(ink,.463*f,2.2,0,.929,.19,.926,0,0,half);
   hoop(gold,.463*f,2.2,-.113,.447);
   for(let k=0;k<7;k++)ball(brass,.463*f+.317*Math.cos(k*2*pi/7),2.2+.317*Math.sin(k*2*pi/7),-.107,.133,.133,.024);
   box(lit(f>0?0x60ffbb:hot),f*.31,1.446,-.344,.21,.067,.014);
  }
 });
}

function kitchen(t){
 const {at,box,bar,tube,ball,hoop,cone,leaf,lit,pane,bronze,gold,oak,teal,hot,cool,cream,ink,wall,base,en,pick,rand,titleplate,clock,stool,book,counter,cup,shrub}=t;
 const timber=0x603426,red=0x9e2922,copper=0xb36339;
 function bowl(x,z,y,withEgg=true){
  at(x,y,z,0,()=>{
   ball(cream,0,.119,0,.46,.241,.46);tube(0xb16833,0,.204,0,.389,.035,.389);
   hoop(red,0,.199,0,.209,0,half);
   for(let j=0;j<10;j++){
    const a=rand()*6.28,r=rand()*.142;
    box(pick([0x81a945,gold,cream]),r*Math.sin(a),.228,r*Math.cos(a),.068,.015,.028,a);
   }
   if(withEgg){ball(cream,-.064,.246,-.04,.172,.028,.141);ball(hot,-.064,.265,-.04,.078,.027,.078);}
   for(const k of [.071,.113])bar(timber,k,.208,.078,k+.071,.486,.236,.017);
  });
 }
 function lantern(x,z,y){
  tube(ink,x,(y+5.42)*.5,z,.035,5.42-y,.035);
  ball(lit(0xff9955),x,y,z,.739,.991,.729);
  for(let k=-3;k<=3;k++)hoop(red,x,y+.122*k,z,.371-.0126*k*k,0,half);
  for(const f of sides)tube(timber,x,y+f*.473,z,.281,.111,.281);
  tube(red,x,y-.712,z,.044,.424,.044);
 }
 // Front dining room joined to the late-night study wing at a right angle.
 for(const [x,z,w,d] of [[.5,5,23,10],[-5,15.1,12,10.2]]){
  box(0x995533,x,-.128,z,w,.256,d);
  box(0x55362e,x,5.67,z,w,.24,d);
  for(let k=0;k<=5;k++)box(timber,x,5.293,z-d*.5+.225+k*(d-.45)/5,w,.49,.183);
 }
 box(wall,.5,2.81,-.134,23.33,5.62,.27);
 box(wall,12.075,2.81,5,.164,5.62,10.29);
 box(0x314348,6.49,2.8,10.043,11.01,5.6,.147);
 box(timber,1.085,2.8,15.1,.17,5.6,10.41);
 // Street reflected in rain-washed windows wrap continuously around the elbow.
 function windowRun(w){
  box(timber,0,.403,.16,w,.806,.33);
  box(timber,0,4.712,.16,w,1.833,.33);
  pane('rain',0,2.287,.122,w,3.15);
  for(let k=0;k<=Math.round(w/2);k++){
    const x=-w/2+w*k/Math.round(w/2);
    box(0x362924,x,2.294,-.033,.139,3.25,.203);
    box(gold,x,2.194,-.15,.016,3.13,.018);
  }
  for(const y of [.78,3.09,3.89])box(oak,0,y,-.163,w,.082,.161);
 }
 at(-11,0,10.1,half,()=>windowRun(20.2));
 at(-5,0,20.2,0,()=>windowRun(12));
 for(let k=0;k<9;k++){
  const z=10.24+k*1.133;
  box(k%2?0x3f3128:0x4c3328,.916,2.742,z,.183,5.48,1.073);
  for(let i=0;i<4;i++)box(0x976348,.794,2.48,z+i*.206-.3,.084,4.49,.045);
  if(k%3===1)shrub(.536,0,z,1);
 }
 counter(-10.554,14.82,.689,9.71,timber);
 counter(-5.03,19.85,11.06,.65,timber);
 for(let k=0;k<9;k++){
  const z=10.84+k*.915;
  if(k%3===0)shrub(-10.445,1.041,z,.697);else cup(-10.41,1.044,z);
 }
 for(const [x,z] of dining){
   const tone=pick([0x6f402d,0x95532b,0xb3733b]);
   tube(ink,x,.045,z,1.06,.087,1.06);tube(ink,x,.502,z,.232,.916,.232);
   tube(tone,x,.93,z,1.926,.117,1.926);tube(bronze,x,.876,z,1.942,.039,1.942);
   for(let k=0;k<4;k++){
    const [dx,dz]=stools[k];stool(x+dx,z+dz,k===2?teal:oak);
   }
   bowl(x-.411,z-.224,.992);cup(x+.379,.99,z+.23);
   box(cream,x+.047,1.022,z+.376,.168,.064,.14);
   lantern(x,z,3.144);
 }
 // A quiet corner table for two at the end of the second wing.
 at(-8.5,0,18.12,half,()=>{
  counter(0,0,2.17,1.429,oak);
  box(ink,-.345,1.072,0,.951,.051,.569);
  box(ink,-.345,1.379,.269,.951,.596,.041);
  box(lit(0x7fb3be),-.345,1.376,.242,.861,.515,.013);
  for(let k=0;k<5;k++)box(0xd8ddc3,-.449,1.53-k*.066,.229,.47-.027*k,.022,.008);
  box(0x474143,-.21,1.048,-.433,.612,.014,.211);
  for(let k=0;k<3;k++)book(.41,1.047+k*.083,-.372,[teal,red,bronze][k],k*.22);
  const fur=0xdc8733;
  ball(fur,.674,1.25,.262,.506,.436,.545);ball(fur,.564,1.553,.063,.472,.411,.487);
  for(const f of sides){cone(fur,.567+.126*f,1.743,.079,.156,.197,.171);ball(ink,.567+.087*f,1.573,-.14,.048,.058,.041);}
  ball(cream,.564,1.492,-.156,.134,.091,.067);leaf(fur,.869,1.412,.364,.162,.603,.144,0,-.382);
  cup(-.859,1.042,-.383);
 });
 lantern(-8.51,18.13,3.35);
 // Two perpendicular service counters around an open kitchen. Pots, stock
 // shelves and the late-night menu are visible through the opening.
 counter(5.09,8.58,9.36,1.298,teal);
 counter(9.786,6.31,1.37,5.73,teal);
 counter(1.48,7.291,1.55,1.648,teal);
 box(0x1c2629,5.94,1.078,8.211,1.517,.051,.698);
 bowl(5.632,8.202,1.111);bowl(6.294,8.204,1.111,false);
 for(let n=0;n<13;n++){
  const x=.91+n*.681;
  box(n%2?red:0x852423,x,3.389,7.99,.658,1.16,.052);
  hoop(cream,x,3.42,7.959,.197);
  if(n<5||n>9)for(let j=0;j<4;j++)tube(cream,x,1.071+.052*j,8.658,.437,.06,.437);
 }
 box(timber,5.119,4.053,7.966,9.631,.131,.221);
 titleplate(en?t.title:t.cn,'E   /   '+(en?'':t.title+'   /   ')+'23:59',5.906,3.49,7.936,3.584,.971,0,'#872822');
 clock(2.662,4.58,7.676,.61,11.98,59);
 for(let k=0;k<3;k++){
  const z=4.5+k*1.251;
  lantern(9.425,z,3.334);
  tube(ink,10.85,.593,z,.864,1.194,.853);
  tube(0xb0ada2,10.85,1.395,z,.703,.509,.714);
  tube(bronze,10.85,1.662,z,.79,.054,.791);
  ball(ink,10.85,1.739,z,.17,.134,.172);
  if(k!==1)bowl(9.521,z,1.038);
 }
 for(let m=0;m<2;m++){
  box(oak,5.11,1.64+m*.713,9.713,8.64,.078,.489);
  for(let j=0;j<21;j++){
   const x=1.148+j*.392,y=1.824+m*.713;
   tube(pick([teal,red,cream,0xd69845]),x,y,9.621,.246,.293,.244);tube(bronze,x,y+.15,9.621,.267,.046,.264);
  }
 }
 titleplate(en?'SERVING HATCH':'取 餐 处','23:59',9.061,1.996,5.435,1.64,.587,-half,'#114849');
 box(timber,9.164,1.534,5.435,.1,.984,.17);
 for(let j=0;j<4;j++)lantern(-5.4,1.72+j*5.39,4.2);
}

function arcade(t){
 const {box,at,tube,ball,bar,hoop,lit,picture,titleplate,ink,base,wall,cool,hot,cream}=t;
 const blue=lit(cool),pink=lit(hot),lemon=lit(0xffeb59),navy=0x140f2d;
 for(const [w,z,d] of [[17.8,1.9,3.8],[25.4,10.9,14.2],[17,19.8,3.6]]){
  box(base,0,-.15,z,w,.30,d);box(navy,0,8.5,z,w,.2,d);
  for(let x=-Math.floor(w/2);x<w/2;x+=1)box(0x493766,x,.003,z,.022,.006,d);
  for(let k=0;k<d;k++)box(0x493766,0,.002,z-d/2+.4+k,w,.005,.025);
 }
 const rim=[[-8.9,0],[8.9,0],[8.9,3.8],[12.7,3.8],[12.7,18],[8.5,18],[8.5,21.6],[-8.5,21.6],[-8.5,18],[-12.7,18],[-12.7,3.8],[-8.9,3.8]];
 rim.forEach(([x,z],i)=>{
  const [u,v]=rim[(i+1)%rim.length],neon=i%2?pink:blue;
  edge(t,navy,x,z,u,v,4.2,8.4);
  for(const y of [.22,4.3,6.82])edge(t,neon,x,z,u,v,y,.06,.29);
  for(const y of [1.52,4.71])edge(t,wall,x,z,u,v,y,.48,.26);
  box(neon,x,3.4,z,.26,6.8,.26);
 });
 for(let i=0;i<7;i++)at(0,7.59,2.4+i*2.75,0,()=>{
  for(const s of sides){
   box(ink,s*4,0,0,8.15,.26,.29,0,s*.17);
   box(i%2?pink:blue,s*4,-.16,0,8.15,.052,.14,0,s*.17);
   bar(wall,s*7.85,.67,0,s*11.9,.67,0,.12);
  }
 });
 {
  const x=-2,z=1,r=.39;
  tube(ink,x,4,z,r*1.62,8,r*1.62);
  for(let j=0;j<11;j++)hoop(j%2?blue:pink,x,.43+.67*j,z,r,0,half);
 }
 for(const s of sides){
  for(let k=0;k<19;k++){
   const h=.3+Math.sin(k*2.8)*.86+1.1;
   box(k%3?pink:blue,12.18*s,1.5+h/2,5+k*.47,.24,h,.24);
  }
 }
 // Overhead halo and arrows leave the centre of the stage in view.
 for(let i=0;i<5;i++)hoop(i%2?blue:pink,0,5.34+.38*i,11,1.86+.49*i,0,half);
 for(let k=0;k<10;k++){
  const a=k*pi*.2;
  bar(wall,Math.sin(a)*1.86,5.34,11+Math.cos(a)*1.86,Math.sin(a)*3.82,6.86,11+Math.cos(a)*3.82,.112);
 }
 for(let k=0;k<8;k++)for(const f of sides){
  const z=4+k*1.82;
  edge(t,f>0?blue:pink,-.54+.42*f,z,-.54,z+.39,.014,.022,.062);
 }
 // Back-to-back cabinets on each island.
 cabinets.forEach(([x,z,w,d,a],i)=>at(x,0,z,a+(w<d?half:0),()=>{
  const width=Math.max(w,d),depth=Math.min(w,d),n=Math.round(width/1.21),step=width/n,c=i%2?blue:pink;
  box(ink,0,.11,0,width,.2,depth);
  box(c,0,.24,0,width,.07,depth);
  for(const s of sides)at(0,0,0,s>0?pi:0,()=>{
   for(let j=0;j<n;j++)at((j-(n-1)/2)*step,0,-depth*.26,0,()=>{
    box(i%2?0x214477:wall,0,1,0,step-.08,1.65,.80);
    box(ink,0,1.45,-.35,step-.14,.9,.26,0,0,-.16);
    box(lit(0x18184a),0,1.45,-.48,step-.24,.65,.03,0,0,-.16);
    // Hand-built seven segment title and mirrored beam on the two playable machines.
    if(s<0&&i<2&&j===Math.floor(n/2)){
     if(i===1){
      for(const [digit,segments] of [[-1,[0,1,2,4,5]],[1,[1,3,4,6]]]){
       const x=.161*digit;
       for(const k of segments)box(digit<0?pink:blue,x+(k<3?0:k%2?-.093:.093),1.48+(k<3?1-k:k<5?.5:-.5)*.159,-.566,k<3?.206:.035,k<3?.032:.154,.02);
      }
     }else{
      bar(blue,-.32,1.32,-.56,.01,1.63,-.56,.023);bar(blue,.01,1.63,-.56,.31,1.32,-.56,.023);
      box(lemon,0,1.643,-.57,.18,.041,.017);ball(pink,.31,1.32,-.56,.108,.108,.058);
     }
    }else for(let k=0;k<5;k++)box(k%2?c:lemon,(k-2)*.14,1.36+.07*((j+k)%3),-.54,.1,.082,.03);
    box(ink,0,1.01,-.49,step-.03,.15,.43);
    bar(cream,-.22,1.06,-.53,-.22,1.22,-.53,.046);
    ball(0xf54353,-.22,1.25,-.53,.15,.15,.15);
    for(let k=0;k<3;k++)tube(k?c:lemon,.04+.145*k,1.11,-.55,.112,.06,.112);
    box(c,0,1.99,-.16,step-.04,.2,.69);box(ink,0,.6,-.4,.36,.26,.1);
    box(lemon,0,.66,-.465,.16,.046,.03);
   });
  });
  if(i<2){
   const label=i?'G-00':'G-02';
   const game=i?(t.en?'P2   /   MAKE 24':'二号机   /   24 点'):(t.en?'VOLLEY   /   BORROWED LIGHT':'排球机   /   借光');
   titleplate(label,game,0,2.57,-.12,2.85,.84,0,'#1c1249',i?'#62fff6':'#ffc2ed');
   for(const s of sides)bar(ink,s*1.1,2,0,s*1.1,2.85,0,.06);
  }
 }));
 box(ink,10.38,.68,17.05,4.85,1.36,1.83);box(pink,10.38,1.26,17.05,4.96,.14,1.91);
 for(const x of [9,11.7])tube(navy,x,1.46,17,.96,.14,.96);
 box(ink,0,.39,20.3,15.9,.78,2.1);
 for(let k=0;k<3;k++)box(k%2?blue:pink,0,.16+k*.23,19.24,15.91,.065,.065);
 for(const s of sides){
  box(wall,s*6.92,3.45,20.78,1.74,5.23,.93);
  for(let k=0;k<3;k++) {
   tube(ink,s*6.92,1.79+k*1.6,20.23,1.38,.28,1.38,0,0,half);
   hoop(s>0?blue:pink,s*6.92,1.79+k*1.6,20.06,.61);
  }
 }
 box(blue,0,4.15,21.04,11.68,6.14,.22);
 picture('g-final',0,4.15,20.88,11.46,5.94,0,(g,w,h)=>{
  g.scale(w/960,h/500);g.fillStyle='#1b103e';g.fillRect(0,0,960,500);
  g.fillStyle='#7244ac';for(let i=0;i<480;i++)g.fillRect(i*139%960,i*53%496,3,3);
  const marquee='px "DejaVu Sans Mono", "Noto Sans CJK SC", "Noto Serif CJK SC", monospace';
  g.textAlign='center';g.fillStyle='#f8df70';g.font='bold 46'+marquee;
  g.fillText(t.en?t.title:t.cn+' / '+t.title,480,61,882);
  g.fillStyle='#fff2ce';g.font='bold 29'+marquee;g.fillText(t.en?'G-00   /   FINAL ROUND':'G-00   /   决胜局',480,109);
  for(const s of sides){
   g.fillStyle=s>0?'#68fffa':'#ff56bf';g.font='bold 121px monospace';g.fillText(s>0?'02':'01',480+s*221,231);
   const man=['001100','001100','101101','011110','001100','010010','100001'];
   man.forEach((row,j)=>[...row].forEach((c,k)=>{if(+c)g.fillRect(480+s*(212+k*14),307+j*14,14,14)}));
  }
  g.fillStyle='#ffefb2';g.beginPath();g.arc(420,286,29,0,Math.PI*2);g.fill();
  g.fillRect(476,315,8,118);g.fillRect(100,429,760,9);
 });
}

function station(t){
 const {box,bar,ball,tube,at,lit,bench,pane,titleplate,clock,teal,ink,gold,base,cream,cool,rand,shrub,en}=t;
 const steel=0x476275,ivory=0xfdebd1,glass=0x83c3c9,amber=lit(0xffc759);
 // Elevated approach, gently sloped concourse and island platform.
 box(steel,0,-.2,1,13,.4,2);
 const tilt=Math.atan(.15);
 box(steel,0,.375-.2*Math.cos(tilt),4.5+.2*Math.sin(tilt),13,.4,5/Math.cos(tilt),0,0,tilt);
 box(0xc7b7a1,0,.29,11.72,43,.92,9.44);
 for(let i=-21;i<=21;i++)box(0x9c968f,i,.751,11.72,.03,.006,9.44);
 for(const z of [7.4,10.7,13.8,15.94])box(steel,0,.75,z,43,.012,.036);
 box(gold,0,.77,15.25,43,.045,.41);
 for(let i=-61;i<=61;i++)box(0xf9d373,i*.35,.797,15.25,.18,.011,.3);
 for(const s of sides){
  for(const y of [.38,1.04]){
   bar(steel,6.33*s,y,0,6.33*s,y,2,.08);bar(steel,6.33*s,y,2,6.33*s,y+.75,7,.08);
   bar(steel,6.33*s,y+.75,7,21.4*s,y+.75,7,.08);
   bar(steel,21.4*s,y+.75,7,21.4*s,y+.75,16.3,.08);
  }
  for(let i=0;i<=7;i++)tube(steel,s*6.33,ramp(0,i)+.53,i,.084,1.06,.084);
  for(let i=7;i<=21;i+=2)tube(steel,s*i,1.27,7,.107,1.08,.107);
  for(let i=7;i<=16;i+=2)tube(steel,s*21.4,1.27,i,.107,1.08,.107);
  for(let i=0;i<3;i++){
   const z=.47+3.3*i;
   box(teal,s*6.17,2.44,z,.24,4.89,.24);
   bar(teal,s*6.17,4.89,z,0,6.56,z,.19);
   bar(amber,s*6.17,4.72,z,0,6.39,z,.06);
  }
  box(glass,s*3.1,5.81,3.63,6.65,.11,7.6,0,-s*.264);
  for(const x of [8,14,20,4]){
   box(teal,s*x,3.14,10.23,.36,4.82,.36);
   for(const a of sides){
    bar(teal,s*x,3.69,10.23,s*x,5.56,10.23+3.32*a,.19);
    bar(steel,s*x,4.86,10.23,s*x,5.61,10.23+4.57*a,.124);
   }
  }
  box(steel,0,5.29,10.23+s*2.4,43,.17,4.95,0,0,s*.164);
  box(teal,0,5.59,10.23+s*4.86,43,.4,.28);
  box(lit(cool),0,5.23,10.23+s*3.63,43,.1,.24);
 }
 for(const x of platformSeats)at(x,.75,8.72,0,()=>{
  for(let i=-1.5;i<=1.5;i++)bench(0x58888c,i*.74,0);
 });
 // Large scalloped cloud banks, with gaps opening on the far skyline.
 for(let i=0;i<46;i++){
  const a=i*2.4,x=Math.sin(a)*(28+rand()*18),z=11+Math.cos(a)*(22+rand()*18);
  const y=rand()*8-7;
  ball(0xd7e9f8,x,y-3,z,30,11,18);
  for(let k=-1;k<=1;k++)ball(k?0xe4edf7:0xfff5df,x+6*k,y,z,13,5+rand()*8,11);
 }
 // Twin rails continue through the clouds. Open vestibule at car 01.
 for(const z of [17.7,19.6])box(steel,0,-.35,z,130,.36,.2);
 for(let i=-44;i<=44;i++)box(ink,i,-.57,18.65,.34,.18,3.18);
 box(ink,0,.38,18.69,49,.69,4.0);
 box(teal,0,4.56,18.69,49,.42,4.03);
 box(cream,0,4.23,18.69,49,.32,4.33);
 box(teal,0,2.49,20.77,49,3.67,.11);
 box(0xd49c62,9.05,.73,18.52,5,.04,4.28);
 for(const f of sides){
  box(steel,9.05+f*2.47,1.08,18.54,.06,.65,4.15);
  box(amber,9.05+f*2.43,1.38,18.54,.041,.04,4.01);
  box(amber,9.05+f*1.78,.761,18.46,.056,.02,3.63);
 }
 pane('sky',9.05,2.85,20.66,4.81,1.94);
 for(const [x,w,n] of [[-8.975,31.05,13],[18.025,12.95,5]]){
  box(ivory,x,2.47,18.58,w,3.46,3.91);
  box(teal,x,1.35,16.61,w,1.25,.1);
  box(gold,x,2.07,16.60,w,.11,.16);
  for(let i=0;i<n;i++){
   const px=x+w*((i+.5)/n-.5);
   box(steel,px,2.98,16.57,2.02,1.46,.14);
   box(glass,px,2.98,16.48,1.86,1.29,.08);
   box(lit(0xffe2a0),px,3.48,16.42,1.73,.075,.055);
   box(teal,px,2.98,16.41,.066,1.31,.095);
  }
 }
 for(let i=-1;i<=1;i++)at(9.05+i*.82,.75,17.42,pi,()=>bench(i?teal:0xb84b37,0,0));
 for(const x of [6.58,11.52]){
  box(amber,x,2.45,16.55,.1,3.46,.1);
  for(const z of [17.05,18.31])bar(gold,x,1.22,z,x,3.88,z,.067);
 }
 for(const x of [-19.62,-7.69,.62,17.88]){
  titleplate('DKU    /    H',en?'HOMEBOUND':'云 端 线',x,1.39,16.51,2.86,.79,0,'#165153','#f8dfad');
 }
 for(const x of [-14.94,-3,4.16,15.44]){
  box(steel,x,2.42,16.4,.09,3.23,.2);
  for(const s of sides){
   box(teal,x+s*.66,2.37,16.28,1.25,3.1,.14);
   box(glass,x+s*.66,2.92,16.19,.88,1.36,.09);
   box(gold,x+s*.66,1.94,16.19,1.25,.083,.09);
  }
 }
 titleplate(en?'CAR 01':'01',en?'WINDOW SEAT':'一号车厢',9.05,4.41,16.35,2.35,.85,0);
 // The ticket kiosk is built on a small levelled plinth next to the ramp.
 at(-4.88,ramp(0,4.91),4.91,half,()=>{
  box(teal,0,1.07,0,2.43,2.78,1.37);
  box(gold,0,2.49,0,2.54,.13,1.44);
  titleplate(en?'TICKETS':'售 票','H    /    01',0,2.1,-.711,2.19,.54);
  pane('sky',0,1.44,-.719,1.72,.68);
  box(ink,0,.78,-.67,1.74,.46,.28);
  box(amber,0,.84,-.815,1.18,.053,.08);
  box(cream,0,.76,-.91,.7,.04,.36);
 });
 for(let i=0;i<3;i++)shrub(5.44,ramp(0,3+i*1.34),3+i*1.34,1.03);
 at(-17.64,.75,12.55,half,()=>{
  for(const s of sides)box(steel,s*2,1.94,0,.13,3.88,.17);
  box(teal,0,2.33,0,4.93,2.79,.5);
  const destinations=en?['HOMEBOUND','PLATFORM ZERO','DAYBREAK']:['归途','第零站台','破晓'];
  for(let i=0;i<3;i++)titleplate(['23:59   H  /  01','00:00   H  /  00','06:10   H  /  02'][i],destinations[i],0,3.19-i*.84,-.29,4.56,.79,0);
 });
 for(const x of [-10.9,0,10.9]){
  for(const s of sides)bar(teal,x+s*1.79,4.03,10.23,x+s*1.79,5.16,10.23,.062);
  titleplate(en?t.title:t.cn,'H   /   '+(en?'HOMEBOUND':t.title)+'   /   01   →',x,3.87,10.23,4.71,1.32);
 }
 bar(teal,5.89,4.26,10.25,5.89,5.18,10.25,.15);
 clock(5.89,3.86,10.25,.69,23,59);
}
