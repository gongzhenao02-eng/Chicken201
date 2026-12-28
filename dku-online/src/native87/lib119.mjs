// Public floors only. See docs/lib119.md for plan references and the fit.
// Local metres east and south. The paired stair cores register the four plans.
const timber=0x935e38, oak=0xcbaa7b, bronze=0x654432, ink=0x263c42, light=0xfff3d6;
const paper=0xf8f6ef, pewter=0x98a2a5, graphite=0x242e36, navy=0x172e4f;
const maple=0xdba66e, walnut=0x85432b, indigo=0x314b72, amber=0xe5a432;
const halfPi=Math.PI/2;

function level(zh,en,h,outline,voids,landing) {
  return {
    name:[zh,en],certainty:'plan',h,outline,voids,entries:[],anchors:{},
    cores:[[28,36,'lift'],[60.5,15,'lift'],[24,15,'stair'],[65,15,'stair'],
      [24,36,'stair'],[64,36,'stair'],[...landing,'stair']],
    walls:[],blocks:[],customCores:[6],poi:[],props:[],customProps:[],extra:[],omitSigns:[],signs:[]
  };
}
function wall(f,x1,y1,x2,y2,type='solid') {
  if(x1!==x2||y1!==y2) f.walls.push([x1,y1,x2,y2,type]);
}
function opening(f,axis,a,b,k,at,gap=2.1,type='glass') {
  const line=(lo,hi)=>axis==='x'?wall(f,lo,k,hi,k,type):wall(f,k,lo,k,hi,type);
  line(a,at-gap/2);
  line(at+gap/2,b);
}
function prop(f,type,x,y,w,d,r=0){f.props.push([type,x,y,w,d,r]);}
function extra(f,x,y,z,w,d,h,c,a=0,role=0,pitch=0){f.extra.push([x,y,z,w,d,h,c,a,role,pitch]);}
// Keep collision and map symbols in the same slots as the original fixtures.
function custom(f,...args){f.customProps.push(f.props.length);prop(f,...args);}
function mounted(f,x,y,z,w,angle=0){
  f.omitSigns.push(f.poi.length-1);
  f.signs.push([x,y,z,w,f.poi.at(-1).slice(2),angle]);
}
function rug(f,x,y,w,d,c){extra(f,x,y,.013,w,d,.024,c);}
function beam(f,x,y,w,d,c=light){
  extra(f,x,y,f.h-.14,w+.02,d+.02,.28,paper);
  extra(f,x,y,f.h-.30,w,d,.04,c,0,4);
}
function spot(f,x,y,zh,en){f.poi.push([x,y,zh,en]);}

function openBook(f,x,y,z,a=0){
  extra(f,x,y,z+.012,.435,.29,.024,indigo,a);
  for(const s of [-1,1]){
    const u=x+.105*s*Math.cos(a),v=y+.105*s*Math.sin(a);
    extra(f,u,v,z+.044,.208,.275,.028,paper,a,0,.096*s);
    for(let i=0;i<3;i++){
      const q=.071-i*.055;
      extra(f,u-q*Math.sin(a),v+q*Math.cos(a),z+.059,.143,.012,.002,pewter,a,0,.096*s);
    }
  }
}
function octagon(f,x,y,z,w,h,c,role=0){
  for(const a of [0,Math.PI/4,halfPi,3*Math.PI/4])extra(f,x,y,z,w,w*.416,h,c,a,role);
}

// A run of adjacent rooms, with doors on the accessible side only. End
// partitions shared with an adjacent run can be omitted to avoid coplanar faces.
function run(f,face,breaks,a,b,{ends='LR',gap=2.05,closed=false,material='glass'}={}) {
  const across=face==='N'||face==='S',front=face==='N'||face==='W'?a:b;
  const rear=front===a?b:a;
  if(closed)f.blocks.push(across ? [breaks[0],a,breaks.at(-1),b] : [a,breaks[0],b,breaks.at(-1)]);
  const line=(l,r,v,t)=>across?wall(f,l,v,r,v,t):wall(f,v,l,v,r,t);
  const last=breaks.length-1;
  const [x1,y1,x2,y2]=f.outline[0];
  if(rear!==(across?y1:x1)&&rear!==(across?y2:x2))line(breaks[0],breaks[last],rear,'solid');
  for(let i=0;i<=last;i++){
    const l=breaks[i],r=breaks[i+1];
    if((i>0&&i<last)||(!i&&ends.includes('L'))||(i===last&&ends.includes('R'))){
      if(across)wall(f,l,a,l,b);
      else wall(f,a,l,b,l);
    }
    if(i===last)break;
    if(closed)line(l,r,front,material);
    else opening(f,across?'x':'y',l,r,front,(l+r)/2,Math.min(gap,r-l-.8),material);
  }
}
// The small group rooms have a glass front and a table set back from the door.
function discussion(f,face,x1,y1,x2,y2) {
  const x=(x1+x2)/2,y=(y1+y2)/2;
  const dx=(face==='W'?1:face==='E'?-1:0)*.65,dy=(face==='N'?1:face==='S'?-1:0)*.65;
  prop(f,'table',x+dx,y+dy,Math.min(2.4,(x2-x1)*.52),Math.min(1.98,(y2-y1)*.52));
  beam(f,x+dx,y+dy,1.7,.11);
}
function classrooms(f,cuts) {
  run(f,'N',cuts,42,50,{ends:cuts[0]===0?'R':'LR'});
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],w=cuts[i]-a;
    prop(f,'screen',a+w/2,49.5,Math.min(w-1.3,5.2),.24,180);
    // Central sightline from each door to the teaching wall.
    for(const y of [44.3,47.5])for(const s of [-1,1]){
      const x=a+w/2+s*(w*.25+.35);
      prop(f,'desk',x,y,w*.35,1.2,180);
      const n=Math.max(1,Math.floor(w*.35/1.24));
      for(let j=0;j<n;j++)prop(f,'seat',x+w*.35*((j+.5)/n-.5),y-.87,.63,.54);
      beam(f,x,y,w*.34,.09);
    }
  }
}
function registerCores(f) {
  // Strips above each threshold help distinguish the lift and stair lobbies.
  for(const [x,y,t] of f.cores.slice(0,6)){
    beam(f,x,y,2.7,.14,t==='lift'?0xaff5ee:light);
    rug(f,x,y,2.6,1.35,t==='lift'?0x647f83:0x928575);
    if(t==='lift'){
      for(const s of [-1,1])extra(f,x+.946*s,y-.819,1.221,.042,.052,2.442,pewter,0,5);
      extra(f,x,y-.816,2.386,1.913,.052,.081,pewter,0,5);
      extra(f,x,y-.786,2.499,.302,.052,.126,graphite);
      for(const s of [-1,1])extra(f,x+s*.03,y-.745,2.5,.074,.024,.022,light,0,4,-s*.61);
    }
  }
  for(const [type,x,y,w,,r] of f.props){
    const a=r*Math.PI/180;
    if(type==='screen')for(const e of [-1,1]){
      const t=e*w*.334;
      extra(f,x+t*Math.cos(a),y+t*Math.sin(a),.885,.072,.061,1.77,graphite,a);
    }
    if(type==='exhibit')extra(f,x,y,.912,w*.864,.102,.23,pewter,a);
  }
  // Mount pairs of framed prints on opaque partitions, including on their
  // reverse sides. They sit flush with the wall, clear of all door openings.
  for(const [x,y,u,v,type] of f.walls){
    const width=Math.hypot(x-u,y-v);
    if(type!=='solid'||width<5.8||Math.min(y,v)<5.1)continue;
    const an=x===u?halfPi:0,cs=Math.cos(an),sn=Math.sin(an);
    for(const side of [-1,1])for(const slot of [-1,1]){
      const a=(x+u)*.5+slot*.855*cs,b=(y+v)*.5+slot*.855*sn;
      extra(f,a-side*.092*sn,b+side*.092*cs,1.787,1.342,.038,1.204,bronze,an,3);
      extra(f,a-side*.116*sn,b+side*.116*cs,1.787,1.29,.012,1.154,paper,an);
      extra(f,a-side*.127*sn,b+side*.127*cs,1.787,1.106,.013,.862,slot===1?0x395864:0x7c6141,an,8);
    }
  }
}
function lobby() {
  const f=level('服务大厅与教室','Information and classrooms',5.4,
    [[0,0,80,50]],[],[34.4,29.45]);
  f.entries=[[78.6,24.5]];
  f.anchors={
    'npc:library-librarian':[45,19.6],
    'npc:library-it':[74,46.4],
    'facility:library-it':[49,22.3],
    'seat:library-1':[75.5,11.95]
  };
  // The east and west vestibules share a single unobstructed sightline.
  // The old campus has an east portal only. The west door remains an interior landmark.
  for(const x of [2.2,77.8]){
    wall(f,x,17.5,x,21.9,'glass');
    wall(f,x,27.1,x,30.7,'glass');
    for(const y of [22.4,26.6]){
      custom(f,'partition',x,y,2.45,.28);
      // Gate sensors either side of the broad glazed entrance.
      extra(f,x,y,.094,2.4,.27,.188,graphite);
      for(const dx of [-1.07,0,1.07]){
        extra(f,x+dx,y,.8,.108,.188,1.45,pewter,0,5);
        extra(f,x+dx,y,1.55,.086,.16,.05,0x75ede4,0,4);
      }
      for(const z of [.39,.99,1.41])extra(f,x,y,z,2.22,.115,.051,0xbad4d9,0,5);
    }
    rug(f,x,24.5,3.7,3.6,0x576873);
    for(let j=0;j<14;j++)extra(f,x-1.65+j*.254,24.5,.026,.027,3.6,.005,0x92a7a9);
    beam(f,x,24.5,.32,5.6);
  }
  spot(f,1.4,24.5,'西门内侧','West vestibule');
  for(const y of [22.8,26.2]){
    rug(f,40,y,71.8,.074,0x8eaca9);
    for(const [l,r] of [[3,13.4],[30.7,36],[50.7,77]])beam(f,(l+r)/2,y,r-l,.093);
  }
  for(let x=9;x<77;x+=8){
    if(x<37||x>52&&x<70)prop(f,'column',x,18,.46,.46);
    if(x<34||x>49)prop(f,'column',x,30.2,.46,.46);
  }
  // 1032 occupies the north-west corner in the current guide. Keep the
  // internal bays and team tables distinct from the 1F circulation route.
  opening(f,'x',0,11.7,16.6,7.8,2.6);
  opening(f,'y',0,16.6,11.7,8.6);
  run(f,'S',[11.7,15.2,18.7,22.2,25.7,29.2],0,4.5,{ends:'R',gap:1.7});
  for(let i=0;i<5;i++)prop(f,'desk',13.45+i*3.5,1.12,2.3,1.25);
  for(const y of [3.6,8.6,13])prop(f,'lab',4.2,y,5.6,1.55);
  prop(f,'screen',10.95,4.5,4.3,.27,90);
  prop(f,'exhibit',9.5,12.3,2.35,.86);
  spot(f,7.8,10.9,'1032 创新中心','1032 Innovation Hub');
  run(f,'W',[8.4,12.3,16.2],15.4,19.9,{gap:1.7});
  for(const y of [10.35,14.25])prop(f,'desk',18.35,y,1.8,1.15);
  // North service island and administrative strip. Office suite behind glazing.
  run(f,'S',[30.8,38,46,54.2],0,8.8,{closed:true});
  for(const x of [34,42,50]){
    prop(f,'cabinet',x,1.05,5.2,.76);
    prop(f,'desk',x,5.5,4.35,1.5);
  }
  run(f,'W',[8.7,12.1],21.5,29.7,{material:'solid'});
  wall(f,32.3,11.5,42.4,11.5);
  wall(f,32.3,11.5,32.3,16.7);
  opening(f,'x',32.3,42.4,16.7,38.6,2.2,'solid');
  wall(f,42.4,11.5,42.4,16.7);
  prop(f,'cafe',35.1,13,3.2,1.05);
  run(f,'S',[44.7,54.2],11.5,16.8);
  prop(f,'shelf',49.5,12.2,7.8,.65);
  prop(f,'cabinet',46,14.4,2.85,.62,90);
  spot(f,49.5,15.4,'1008 教参和预约取书','1008 Course reserves');
  // L-shaped information desk just north of the central aisle.
  custom(f,'counter',44.4,20.85,11.35,.94);
  custom(f,'counter',38.25,19.1,3.25,.94,270);
  prop(f,'lab',52.6,19.8,2.55,1.25);
  spot(f,43.7,22.45,'服务台与自助借还','Information and self-checkout');
  information(f);
  // North-east reading lounge is adjacent to new arrivals and periodicals.
  run(f,'S',[56,61.9,68.8],0,7.7);
  prop(f,'shelf',59,1,4.2,.64);
  prop(f,'lounge',65.3,3.25,4.6,2.8);
  prop(f,'exhibit',58.5,4,2.8,.85);
  wall(f,70,0,70,8.3,'glass');
  opening(f,'x',70,80,8.3,75,2.7);
  for(const x of [72.8,77.2])prop(f,'sofa',x,3.25,3,.94);
  prop(f,'table',75,5.4,2.5,1.2);
  spot(f,75,6.9,'1003 阅享空间','1003 Reading lounge');
  rug(f,74.8,14.55,9,9.4,0x8da8ab);
  prop(f,'shelf',70.8,13.2,6.4,.68,90);
  prop(f,'table',75.5,13,4.5,.98);
  prop(f,'exhibit',74.8,17.7,4.9,1.13);
  prop(f,'plant',78.9,10.2,1.1,1.1);
  spot(f,73,15.7,'新书、杂志与教师作品','New books, periodicals and faculty works');
  // Southern row of classrooms, the SW print corner and room 1131.
  classrooms(f,[9.2,16.8,26.6,36.4,46.2,56]);
  run(f,'E',[31.5,42,50],0,7,{ends:'L'});
  prop(f,'printer',2,46,2.6,1.3,270);
  prop(f,'cabinet',3.4,49,4.35,.65);
  prop(f,'lab',2.7,36.5,6,.95,270);
  spot(f,5.4,46,'1121 海报与 3D 打印','1121 Poster and 3D printing');
  run(f,'W',[31.5,35.6,39.7],9.2,13.2,{gap:1.8});
  for(const y of [31.5,35.6])discussion(f,'W',9.2,y,13.2,y+4.1);
  run(f,'N',[13.2,20.2],31.5,39.7,{ends:'R'});
  // The current use of the former studio is unconfirmed.
  lintel(f,1131,16.7,31.5,'N',ink);
  // The stepped seating runs beside the public stair along the south
  // edge of the atrium. Keep the 1F east-west sightline at y=24.5 clear.
  stair(f,36,29.45,1,0,14.7,2.65);
  stairLounge(f);
  run(f,'N',[32.5,43,53.5],31.7,39.4);
  prop(f,'lab',37.75,36.35,6.1,1.6);
  prop(f,'printer',46,36.7,1.5,1.25);
  prop(f,'cabinet',50,38.4,4.8,.68);
  run(f,'S',[56,60,62.8,67.4],37.6,39.65,{gap:1.7});
  // North-facing service counter inside LIB 1102, the SE corner.
  run(f,'N',[58,66.5,80],42,50,{ends:'L',gap:2.65});
  prop(f,'study',62.25,46.7,5.1,2.05);
  prop(f,'counter',73.6,45.3,7.7,.82,180);
  prop(f,'lab',73.6,48.8,8.2,1.15);
  prop(f,'cabinet',67.5,46.2,4.3,.73,270);
  spot(f,73.6,43.45,'1102 IT 服务台','1102 IT Service Desk');
  spot(f,30.2,40.7,'1111–1119 教室','1111–1119 Classrooms');
  return f;
}

function information(f){
  // Dark stone counter with a recessed plinth, reader-facing displays and
  // a return against the perforated wall. A clear staff entrance at the east.
  for(const [x,y,w,d] of [[44.4,20.85,11.35,.94],[38.25,19.1,.94,3.25]]){
    extra(f,x,y,.086,w-.16,d-.16,.172,0x141b22);
    extra(f,x,y,.565,w-.03,d-.03,.84,0x26323c,0,2);
    extra(f,x,y,1,w,d,.079,0x15232b,0,5);
    extra(f,x,y,.955,w+.007,d+.007,.014,pewter);
  }
  for(let i=0;i<8;i++)extra(f,39.18+i*1.4,21.31,.551,.012,.012,.79,0x53636a);
  extra(f,44.4,21.241,.144,11.12,.035,.031,light,0,4);
  for(const x of [40.36,44.35,48.42]){
    extra(f,x,20.73,1.07,.35,.22,.07,pewter);
    extra(f,x,20.77,1.26,.086,.08,.37,pewter);
    extra(f,x,20.77,1.43,.63,.083,.373,graphite);
    extra(f,x,20.72,1.43,.596,.017,.336,0x607c88,0,4);
    extra(f,x+.58,20.79,1.087,.258,.33,.095,0xd9dad7);
    extra(f,x+.58,20.91,1.14,.2,.029,.019,graphite);
    extra(f,x-.64,21.02,1.056,.28,.38,.032,navy);
    extra(f,x-.64,21.02,1.08,.265,.352,.04,paper);
  }
  // A continuous bulletin band spanning the desk openings.
  extra(f,43.1,16.95,3.53,20.88,.3,1.18,paper,0,2);
  extra(f,43.1,17.11,3.5,19,.097,.85,graphite);
  for(const x of [33.5,42.55,53]){
    extra(f,x,16.99,1.47,.36,.31,2.94,paper,0,2);
    extra(f,x,16.99,(f.h+4.12)*.5,.36,.31,f.h-4.12,paper);
  }
  for(const x of [35.6,39.38,47.06,50.83]){
    extra(f,x,17.17,3.5,3.67,.045,.69,x<38||x>48?indigo:0x337787,0,4);
    for(let i=0;i<3;i++)extra(f,x-.54,17.197,3.65-.148*i,1.45-.21*i,.02,.037,paper,0,4);
    for(let i=0;i<6;i++){
      const height=.14+Math.abs(Math.sin(i+x))*.23;
      extra(f,x+.6+i*.17,17.198,3.24+height/2,.13,.018,height,i%3?0xa3c5c6:amber,0,4);
    }
  }
  mounted(f,43.22,17.19,3.5,3.75);
  // Backlit cut-outs running above the north service wall.
  for(let i=0;i<43;i++)for(let j=0;j<3;j++){
    if((j*67+i*19)%7<3)continue;
    extra(f,32.96+i*.472+.074*j,17.105,3.912+j*.084,.153,.022,.037,light,0,4);
  }
}

function stairLounge(f){
  // Three low tiers give way to the upholstered banquette beneath the stair.
  for(let i=0;i<3;i++){
    const y=26.05+i*.79,z=.39+i*.365;
    f.blocks.push([36,y-.37,50.7,y+.37]);
    extra(f,38.86,y,z*.5,5.72,.79,z,maple,0,3);
    extra(f,38.86,y-.37,z-.079,5.72,.054,.08,timber);
    extra(f,38.86,y-.39,z-.108,5.72,.017,.018,light,0,4);
    // Blue pads with occasional maple writing ledges. Keep the supports
    // on the bare strip in front of the pads, clear of the public stair.
    for(let j=0;j<4;j++){
      const x=36.66+j*1.39;
      extra(f,x,y,z+.032,1.13,.49,.064,(i+j)%2?indigo:0x254467);
      if((i+j)%2===0)continue;
      for(const side of [-1,1])
        extra(f,x+.41*side,y-.309,z+.159,.049,.112,.318,maple,0,3);
      extra(f,x,y-.211,z+.34,.87,.35,.044,maple,0,3);
      extra(f,x,y-.382,z+.337,.87,.013,.029,timber);
    }
  }
  for(const x of [43.05,45.98,48.91]){
    extra(f,x,27.47,.24,2.92,.74,.48,maple,0,3);
    extra(f,x,27.51,.509,2.89,.65,.093,0x666370);
    extra(f,x,27.83,.768,2.89,.156,.5,0x817b83);
    extra(f,x,27.95,.78,2.92,.094,.605,timber,0,3);
    for(const [z,d,h,c] of [[.046,.46,.077,pewter],[.351,.085,.64,pewter],[.677,.766,.058,paper]])
      octagon(f,x,26.68,z,d,h,c);
    extra(f,x-.16,26.625,.722,.18,.26,.032,indigo,.28);
    extra(f,x+1,26.32,.216,.846,.658,.432,navy);
    extra(f,x+1,26.34,.47,.86,.646,.101,indigo);
    extra(f,x+1,26.04,.679,.835,.139,.41,indigo);
  }
}

// White stair cheeks, oak treads and continuous inclined rails. The stair is
// a visual object, while the landing remains the original floor-change target.
function flight(f,x,y,dx,dy,length,width,z0,z1,n){
  const rise=(z1-z0)/n,tread=length/n,yaw=Math.atan2(dy,dx);
  const slope=Math.atan2(z1-z0,length),span=Math.hypot(length,z1-z0);
  const part=(u,v,z,w,d,h,c,role=0,pitch=0)=>
    extra(f,x+dx*u-dy*v,y+dy*u+dx*v,z,w,d,h,c,yaw,role,pitch);
  for(let i=0;i<n;i++){
    const u=(i+.5)*tread,z=z0+(i+1)*rise;
    part(u,0,z-rise/2-.025,tread,width-.28,rise+.052,maple,3);
    part(i*tread+.019,0,z-.012,.037,width-.3,.026,timber);
  }
  const mid=(z0+z1)/2;
  part(length/2,0,mid-.208,span,width,.241,paper,2,slope);
  for(const side of [-1,1]){
    part(length/2,side*(width/2-.081),mid+.437,span,.16,1.36,paper,2,slope);
    part(length/2,side*(width/2-.209),mid+.925,span,.055,.054,pewter,5,slope);
    for(let i=0;i<n;i+=3){
      part(tread*(i+.5),side*(width/2-.169),z0+rise*(i+.5)+.88,.035,.089,.095,pewter);
    }
    for(const u of [0,length])part(u,side*(width/2-.081),u?z1+.443:z0+.443,.151,.163,1.25,paper,2);
  }
}
function stair(f,x,y,dx,dy,length,width) {
  const n=Math.round(f.h/.36),a=(length-1.15)/2,mid=f.h/2;
  for(const i of [0,1]){
    const t=i*(a+1.15);
    flight(f,x+dx*t,y+dy*t,dx,dy,a,width,mid*i,mid*(i+1),n);
  }
  const cx=x+length*dx/2,cy=y+length*dy/2,orientation=Math.atan2(dy,dx);
  extra(f,cx,cy,mid-.154,1.17,width,.333,paper,orientation,2);
  extra(f,cx,cy,mid+.01,1.132,width-.31,.033,maple,orientation,3);
  for(const s of [-1,1]){
    extra(f,cx-s*dy*(width/2-.081),cy+s*dx*(width/2-.081),mid+.44,1.165,.16,1.26,paper,orientation,2);
    extra(f,cx-s*dy*(width/2-.207),cy+s*dx*(width/2-.207),mid+.925,1.165,.055,.054,pewter,orientation,5);
  }
  const w=dx?length:width,d=dx?width:length;
  f.blocks.push([cx-w/2,cy-d/2,cx+w/2,cy+d/2]);
}
function returnStair(f,base=0,height=f.h){
  // The return flight sits entirely inside the central well, offset west of
  // the lower flight. The landing bridges them above the second-floor rail.
  if(!base)f.blocks.push([51.25,17.5,53.75,27.9]);
  const h=base+height/2,top=base+height;
  flight(f,52.5,27.9,0,-1,7.94,2.5,base,h,13);
  flight(f,49.3,19.96,0,1,7.94,2.5,h,top,13);
  for(const [x,y,z] of [[50.9,18.75,h],[50.9,29.1,top]]){
    extra(f,x,y,z-.186,5.7,2.43,.374,paper,0,2);
    extra(f,x,y,z+.021,5.37,2.344,.04,maple,0,3);
    extra(f,x-2.767,y,z+.422,.166,2.43,1.26,paper,0,2);
    if(z===h)extra(f,x+2.767,y,z+.422,.166,2.43,1.26,paper,0,2);
    extra(f,x,y+(z===h?-1:1)*1.133,z+.422,5.7,.166,1.26,paper,0,2);
  }
  extra(f,50.91,19.87,h+.422,.78,.166,1.26,paper,0,2);
  // The upper floor is reached over the glazed guard at the east edge.
  extra(f,53.89,29.1,top-.151,.35,2.42,.3,paper);
  if(base)extra(f,54.121,24.112,top-.235,.433,13.26,.47,paper,0,2);
}
function collaboration() {
  const f=level('协作空间与演讲厅','Collaboration and lecture hall',4.7,
    [[0,0,71,50]],[[13.4,17.8,30.7,30.5],[36,17.8,50.7,30.8]],[52.5,29.3]);
  returnStair(f);
  // Teaching wing in the south and a stepped lecture hall along the east.
  classrooms(f,[11.45,20.4,29,45,54]);
  spot(f,25,40.5,'2123–2105 教室','2123–2105 Classrooms');
  run(f,'W',[17.6,30.7],57.3,71,{gap:3});
  prop(f,'screen',64.2,18.3,8.5,.32);
  prop(f,'stage',64.2,19.75,9.3,2.05);
  for(const x of [58.62,69.78]){
    extra(f,x,17.73,2.33,1.57,.249,4.66,bronze,0,3);
    for(let i=0;i<10;i++)extra(f,x-.685+i*.152,17.87,2.33,.081,.122,4.66,maple,0,3);
    extra(f,x,18.033,2.98,.478,.249,1.584,graphite);
    for(let i=0;i<5;i++)extra(f,x,18.161,2.424+i*.277,.359,.037,.197,ink);
  }
  extra(f,64.2,17.799,1.907,9.437,.316,3.804,0x6b6863,0,2);
  extra(f,64.2,20.755,.27,9.31,.052,.052,light,0,4);
  extra(f,60.713,20,.79,.822,.479,.871,walnut,0,3);
  extra(f,60.713,20,1.25,.956,.53,.081,graphite);
  extra(f,60.713,19.88,1.39,.022,.022,.297,graphite);
  extra(f,60.713,20,1.54,.033,.25,.033,graphite);
  rug(f,64.2,25.5,12.7,9.5,0x636e7a);
  for(let i=0;i<5;i++)for(const x of [61.35,67.25]){
    const y=22.65+i*1.53,z=.127*(i+1);
    custom(f,'auditorium',x,y,4.43,1.06,180);
    extra(f,x,y,z/2,4.432,1.067,z,0x53463b,0,3);
    extra(f,x,y-.505,z-.03,4.434,.065,.061,maple);
    for(let j=0;j<6;j++){
      const u=x+(j-2.5)*.729;
      extra(f,u,y,z+.209,.284,.366,.418,graphite);
      extra(f,u,y,z+.484,.615,.535,.135,indigo);
      extra(f,u,y+.21,z+.782,.628,.139,.571,navy);
      extra(f,u,y+.138,z+.814,.552,.027,.438,indigo);
      extra(f,u,y+.29,z+.667,.573,.071,.263,timber,0,3);
      extra(f,u-.317,y,z+.653,.074,.412,.071,bronze);
    }
    beam(f,x,22.65+i*1.53,4.3,.07);
  }
  spot(f,64.25,24.5,'2001 演讲厅','2001 Lecture Hall');
  run(f,'N',[57,67.2],40.2,50,{gap:2.2});
  prop(f,'screen',62,49.5,6.1,.31,180);
  for(let i=0;i<29;i++)extra(f,57.282+i*.334,49.796,2.35,.264,.147,4.7,0x444a56,0,2);
  extra(f,62,42.836,4.308,.044,.044,.784,pewter);
  extra(f,62,42.836,3.85,.559,.514,.184,graphite);
  extra(f,62,43.106,3.868,.148,.084,.111,light,0,4);
  for(const y of [43.3,45.3,47.3])for(const x of [59.35,64.93])prop(f,'sofa',x,y,3.25,.95);
  spot(f,62.1,44.5,'2101B 刘爽影音欣赏室','2101B Liu Shuang cinema');
  // Teaching labs and faculty commons stacked along the west facade.
  run(f,'E',[9.3,16.2,23.55,30.8,42,50],0,9.15,{ends:'L',gap:2.55});
  prop(f,'screen',.45,46,4.7,.24,270);
  for(const x of [2.7,5.4])prop(f,'desk',x,46,4.5,1.18,90);
  discussion(f,'E',0,9.3,9.15,16.2);
  for(const y of [19.85,27.2]){
    rug(f,4.3,y,7.7,6.15,0x84979e);
    prop(f,'sofa',2.1,y,4,.92,270);
    prop(f,'table',4.38,y,1.55,2.75);
    prop(f,'lounge',6.45,y+1.8,1.37,.9,90);
  }
  spot(f,7,20,'2033 / 2035 教师合作空间','2033 / 2035 Faculty commons');
  prop(f,'screen',.62,36.3,5,.21,270);
  for(const x of [2.6,4.7,6.8])for(const y of [33.45,39.3])prop(f,'lab',x,y,4.15,1.14,90);
  spot(f,4.65,36.35,'2125 万得金融实验室','2125 Wind Finance Lab');
  // Staff offices facing the north, followed by a cross corridor.
  const offices=[0,5.7,11.2,14.5,17.8,23.3,32.4,35.7,39,42.3,45.6,48.9];
  run(f,'S',offices,0,6.2,{closed:true,ends:'R'});
  for(let i=1;i<offices.length;i++)prop(f,'desk',(offices[i]+offices[i-1])/2,2.55,2.25,1.25);
  run(f,'S',[48.9,60,71],0,6.2,{ends:''});
  for(const x of [54.5,65.5])prop(f,'table',x,2.75,6.1,1.98);
  spot(f,65.5,4.8,'2003 会议室','2003 Meeting room');
  run(f,'W',[9.3,13,16.5],13.35,18.35,{gap:1.9});
  prop(f,'printer',16.88,14.75,1.95,.95);
  prop(f,'cafe',16.7,11.1,2,.86);
  run(f,'S',[35.5,41.4,54.2],9.6,15.7);
  discussion(f,'S',35.5,9.6,41.4,15.7);
  prop(f,'table',47.8,12.4,6,1.98);
  spot(f,38.45,16.65,'2008 自习室','2008 Study room');
  run(f,'N',[12,16.25,20.5],32.3,39.6);
  for(const x of [14.15,18.4])prop(f,'table',x,36.1,2.2,1.98);
  run(f,'S',[33,38.35,45.9,52.2],32.1,39.3);
  prop(f,'table',35.7,35,2.5,1.98);
  prop(f,'lab',40,35.7,4.55,1.13,270);
  prop(f,'lab',44.22,35.7,4.55,1.13,90);
  prop(f,'screen',42.15,32.6,4.9,.26);
  prop(f,'cabinet',49,33.2,4.3,.75);
  spot(f,42.16,36.65,'2110 数据可视化工作坊','2110 Data and Visualization Studio');
  for(const x of [11.32,33.42,55.55])beam(f,x,23.8,.16,18.4);
  for(const x of [11,31.8,55.2,69.8])for(const y of [7.75,40.65])prop(f,'column',x,y,.5,.5);
  // Keep the pre-update mask available for saves under the new fixtures.
  f.previous={walls:f.walls.length,props:f.props.length};
  gameStudio(f);
  printer2120(f);
  return f;
}

// 2026 guide, 2F: second printer just south of the southwest lift.
// The machine position is approximate. Leave the corridor open.
function printer2120(f){
  const x=29.65,y=37.99;
  custom(f,'printer',x,y,.94,.91);
  const part=(u,v,z,w,d,h,c)=>extra(f,x+u,y+v,z,w,d,h,c);
  part(0,0,.076,.79,.73,.152,graphite);
  part(0,0,.511,.86,.76,.76,paper);
  for(const z of [.261,.481,.701]){
    part(0,.384,z,.81,.027,.196,0xd8dede);
    part(0,.403,z+.055,.246,.018,.027,graphite);
  }
  part(0,0,.982,.84,.74,.204,graphite);
  part(0,.193,.898,.49,.35,.015,paper);
  part(0,0,1.15,.908,.792,.146,paper);
  part(-.103,-.047,1.266,.65,.55,.095,pewter);
  part(.216,.38,1.195,.315,.106,.175,graphite);
  part(.216,.437,1.195,.272,.01,.134,indigo);
  for(const [i,c] of [0x12a9cf,0xca387a,amber,ink].entries())
    part(.158+i*.039,.445,1.193,.026,.004,.063,c);
  spot(f,x,39.02,'2120 公共打印点 · 理光彩印（位置推定）','2120 Public printer · Ricoh color (approx.)');
  mounted(f,x,y,2.47,3.25);
}

// The west door opens into the 2101 lobby. Share the existing partition
// with 2101B without obstructing its north entrance or the stair landing.
function gameStudio(f){
  wall(f,64,36.86,68.45,36.86);
  wall(f,68.45,36.86,68.45,40.2);
  opening(f,'y',36.86,40.2,64,39.12,1.64);
  wall(f,67.2,40.2,68.45,40.2);
  spot(f,66.225,39.33,'2101A 游戏创研坊','2101A Game Studio');
  mounted(f,63.86,39.12,2.77,2.93,halfPi);
  beam(f,66.225,38.51,4.26,.12);
  extra(f,68.32,38.52,1.92,.09,2.26,1.29,graphite);
  extra(f,68.266,38.52,1.92,.02,2.17,1.2,indigo,0,9);
  // The default arrival camera looks north. Keep both screens in view.
  equipment(f,66.225,37.66);
}

// DKU's stacks have pale steel shelves inside dark timber end frames.
// A role-6 row replaces eighteen separate book meshes on both shelf faces.
function rack(f,x,y,w,d,rot) {
  const a=rot*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a);
  const put=(u,v,z,b,t,h,c,r=0)=>extra(f,x+u*ca-v*sa,y+u*sa+v*ca,z,b,t,h,c,a,r);
  const n=Math.max(1,Math.round(w/.992)),bay=(w-.119)/n;
  const id=Math.round(x*531+y*73);
  const tones=[0xc9c5b9,0x6b8498,0x3c547a,0xbbac8a,0xb8865e,0xdee1dd,0x42586c];
  put(0,0,.095,w,d,.19,walnut,3);
  put(0,0,2.249,w,d,.105,walnut,3);
  for(const s of [-1,1]){
    const end=s*(w/2-.046);
    put(end,0,1.18,.092,d,2.17,walnut,3);
    put(end+s*.049,0,1.615,.018,d*.592,.367,0xd29b59);
    put(end+s*.061,0,1.615,.011,d*.548,.339,paper);
    for(const z of [1.557,1.522])put(end+s*.069,0,z,.009,d*.405,.012,graphite);
    for(const side of [-1,1])put(end+s*.062,side*.065,1.957,.02,.088,.153,bronze);
  }
  for(let i=1;i<n;i++)put((i-n/2)*bay,0,1.16,.035,d-.04,2.07,0xe5e7e5);
  for(let j=0;j<=5;j++){
    const top=.211+j*.395;
    put(0,0,top-.024,w-.15,d-.029,.048,0xe8edea);
    if(j===5)break;
    put(0,0,top+.063,w-.15,.106,.126,0xbac0bd);
    for(let i=0;i<n;i++){
      const seed=(id+i*47+j*727)%97,center=(i-(n-1)*.5)*bay;
      const fraction=seed%7===0?.617:seed%5===0?.792:.966;
      const width=(bay-.044)*fraction;
      const left=center-bay*.5+.021,h=.24+.015*(seed%7);
      put(left+width/2,0,top+h*.5,width,d-.154,h,tones[seed%7],6);
      if(fraction<.7){
        for(let l=0;l<3;l++)put(center+.277,0,top+.021+l*.046,.304-.022*l,d-.162,.044,tones[(id+l)%7]);
      }
    }
  }
}
function ranges(f,y,banks) {
  const end=banks.at(-1);
  const left=banks[0][0]-.98,right=end[0]+2.46*(end[1]-1)+.98;
  rug(f,(left+right)*.5,y,right-left,6.13,0xb4ada3);
  for(const [x,n] of banks){
    for(let j=0;j<n;j++){
      const a=x+j*2.46;
      custom(f,'stack',a,y,4.96,.78,90);
      rack(f,a,y,4.96,.78,90);
      if(j<n-1){
        const u=a+1.23;
        for(const v of [y-1.98,y+1.98])extra(f,u,v,f.h-.345,.024,.023,.69,pewter);
        extra(f,u,y,f.h-.69,.121,4.65,.115,paper);
        extra(f,u,y,f.h-.755,.103,4.6,.021,light,0,4);
      }
    }
    // A small group sign at the accessible end of each bank.
    if(f.signs.length<8)f.signs.push([x,y+(y<10?2.556:-2.556),1.669,.395,
      [y<10?'北侧书库':'南侧书库',y<10?'North stacks':'South stacks']]);
  }
}
function longTable(f,x,y) {
  custom(f,'study',x,y,5.65,2.05);
  // The bridge light stands above a dark raceway down the middle of the desk.
  extra(f,x,y,.766,5.65,1.18,.066,0xe6cfb2,0,3);
  extra(f,x,y,.718,5.54,.94,.075,graphite);
  extra(f,x,y,.802,5.65,.109,.007,0x345556);
  extra(f,x,y,1.585,5.54,.141,.13,paper);
  extra(f,x,y,1.515,5.39,.088,.018,light,0,4);
  for(const dx of [-2.614,2.614]){
    extra(f,x+dx,y,1.154,.061,.062,.79,paper);
    extra(f,x+dx,y,.817,.11,.1,.037,paper);
    for(const dy of [-.419,.419])extra(f,x+dx,y+dy,.364,.086,.1,.706,graphite);
  }
  for(let i=0;i<4;i++){
    const a=x+(i-1.5)*1.371;
    extra(f,a,y,.81,.231,.088,.012,pewter);
    for(const dx of [-.063,.063])extra(f,a+dx,y,.82,.075,.062,.009,graphite);
    for(const s of [-1,1]){
      const v=y+s*.804,tone=i%3===1?amber:0x5d7176;
      extra(f,a,v,.46,.48,.403,.081,tone);
      extra(f,a,v+.184*s,.67,.48,.068,.38,tone);
      for(const dx of [-.177,.177])for(const dy of [-.137,.137])extra(f,a+dx,v+dy,.223,.04,.051,.431,timber);
    }
    if(i===1)openBook(f,a,y+.314,.801,-.084);
    if(i===3)for(const j of [0,1,2])extra(f,a-.161,y-.305,.815+.034*j,.252,.294,.032,[indigo,paper,amber][j],.07*j);
  }
}
function readingLights(f,x,y){
  for(let i=0;i<3;i++){
    const a=x+i*.886,z=f.h-1.014;
    extra(f,a,y,(z+f.h)*.5,.023,.023,f.h-z,ink);
    for(const s of [-1,1])extra(f,a+s*.13,y,z,.325,.39,.045,[amber,indigo,0x82933a][i],0,0,-s*.52);
    extra(f,a,y,z-.04,.131,.201,.086,light,0,4);
  }
}
function lattice(f,x,y0,y1) {
  const len=y1-y0,mid=(y0+y1)/2;
  wall(f,x,y0,x,y1,'glass');
  for(let i=0;i<=4;i++){
    const start=y0+len*i/4;
    extra(f,x,start,1.869,.249,.081,3.738,0x472a20,0,3);
    if(i===4)break;
    for(let j=1;j<12;j++)extra(f,x,start+len*j/48,1.846,.168,.029,3.67,0x58331f,0,3);
  }
  for(const z of [.054,.15,.242,1.746,1.831,1.918,3.482,3.57,3.658])
    extra(f,x,mid,z,.195,len,.032,0x553022);
}
function lantern(f,x,y){
  // Suspended paper lantern with ribs and dark wooden end rings.
  const z=2.711;
  extra(f,x,y,3.475,.027,.027,1.529,bronze);
  octagon(f,x,y,z,.506,.598,0xffe3a5,4);
  for(const e of [-1,1]){
    octagon(f,x,y,z+e*.337,.412,.08,bronze);
    octagon(f,x,y,z+e*.278,.522,.032,0xaf7842);
  }
  for(let i=0;i<8;i++){
    const a=(i+.5)*Math.PI/4;
    extra(f,x+.272*Math.cos(a),y+.272*Math.sin(a),z,.019,.019,.569,timber,a);
  }
}
function teaTable(f,x,y){
  custom(f,'table',x,y,3.21,1.57);
  extra(f,x,y,.736,3.21,1.49,.102,0x784323,0,3);
  extra(f,x,y,.663,3.035,1.298,.104,bronze,0,3);
  extra(f,x,y,.79,3.19,.403,.01,0xaba68b);
  for(const s of [-1,1]){
    for(const side of [-1,1])extra(f,x+s*1.416,y+side*.561,.331,.118,.116,.644,bronze,0,3);
    const v=y+s*1.25;
    custom(f,'bench',x,v,3.04,.49,s<0?0:180);
    extra(f,x,v,.424,3.04,.49,.097,timber,0,3);
    for(const dx of [-1.266,1.266])extra(f,x+dx,v,.212,.103,.428,.365,bronze);
    for(const dx of [-.99,0,.99]){
      extra(f,x+dx,v,.481,.88,.439,.052,0x75695b);
      extra(f,x+dx,y+s*.425,.792,.627,.361,.01,0x9e7851);
      octagon(f,x+dx,y+s*.35,.808,.149,.028,bronze);
      octagon(f,x+dx,y+s*.35,.863,.102,.083,0xb0cdc1);
      octagon(f,x+dx,y+s*.35,.905,.084,.002,0x754522);
    }
  }
  extra(f,x,y,.816,.723,.347,.043,bronze,0,3);
  octagon(f,x-.084,y,.92,.227,.176,0x698976);
  octagon(f,x-.084,y,1.022,.185,.031,0xb7cbbb);
  extra(f,x-.084,y,1.056,.047,.047,.041,0x698976);
  extra(f,x+.064,y,.958,.173,.052,.062,0x698976,0,0,.42);
  extra(f,x-.239,y,.957,.095,.031,.106,0x698976);
  for(const dx of [-.87,.87])lantern(f,x+dx,y);
}
function terraceTable(f,x,y){
  custom(f,'cafe',x,y,2.35,1.65);
  octagon(f,x,y,.768,.981,.076,0xe6ddd0);
  octagon(f,x,y,.057,.579,.078,graphite);
  octagon(f,x,y,.414,.098,.679,pewter);
  for(const e of [-1,1]){
    const u=x+e*.774;
    extra(f,u,y,.447,.527,.608,.073,0x805837,0,3);
    for(const z of [.555,.647,.739,.831])extra(f,u+.237*e,y,z,.037,.589,.061,oak,0,3);
    for(const v of [y-.218,y+.218]){
      extra(f,u,v,.239,.475,.052,.428,graphite);
      extra(f,u+.243*e,v,.671,.042,.05,.43,graphite);
    }
  }
  octagon(f,x,y,.952,.245,.29,0xccb48e,3);
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4;
    extra(f,x+.069*Math.cos(angle),y+.069*Math.sin(angle),1.16,.282,.088,.046,0x598059,angle,0,.739);
  }
}
function teaHouse(f){
  for(const x of [18,30.35]){
    lattice(f,x,17.45,22.4);
    lattice(f,x,25.55,30.8);
    extra(f,x,24.115,3.879,.286,13.317,.46,0x4a2b1d,0,3);
    extra(f,x,24.115,4.169,.331,13.329,.146,0x825736,0,3);
    for(const y of [22.4,25.55]){
      extra(f,x,y,1.893,.29,.12,3.786,0x4b2e1e,0,3);
      extra(f,x,y,1.168,.347,.132,.251,0xab7943);
    }
  }
  for(const y of [17.45,30.8])wall(f,18,y,30.35,y,'glass');
  rug(f,24.2,24.1,11.65,12.8,0x6b6256);
  // Slatted ceiling fixed to the header plates. Narrow inlaid bands echo the
  // angled shafts of light in the public photograph of the west screen.
  for(const x of [18.286,21.24,24.2,27.1,30.034])extra(f,x,24.115,4.136,.145,13.29,.223,bronze,0,3);
  for(let y=17.67;y<=30.8;y+=.376)extra(f,24.175,y,4.243,12.26,.145,.136,timber,0,3);
  for(const y of [19.94,28.12])for(const x of [21.24,27.1])teaTable(f,x,y);
  for(let y=18.026;y<29.082;y+=.123){
    if(y>22.344&&y<25.61)continue;
    extra(f,19.87,y+.317,.027,3.395,.049,.003,0xa8977d,.198);
  }
  // The lantern cords end on two supporting battens.
  for(const y of [19.94,28.12])extra(f,24.175,y,4.046,12.26,.118,.164,bronze,0,3);
  spot(f,24.2,24,'3015 茶室','3015 Tea house');
  mounted(f,17.797,24,3.874,2.186,halfPi);
  for(const y of [18.35,29.9]){
    for(const x of [6.5,9.5,12.5,15.5]){
      prop(f,'plant',x,y,2.52,.97);
      for(let i=0;i<9;i++){
        const u=x-.947+i*.238,z=1.33+.188*Math.sin(i*2.5+x);
        extra(f,u,y+.306,z/2,.033,.033,z,0x7d8841);
        for(const s of [-1,1])extra(f,u+.097*s,y+.306,z-.106+s*.115,.36,.083,.044,0x627d40,.16,0,s*.843);
      }
    }
    prop(f,'bench',10.5,y===18.35?19.85:28.4,6,.7,y===18.35?0:180);
  }
  for(const x of [8.4,14])for(const y of [21.8,26.35])terraceTable(f,x,y);
  for(let x=4.208;x<18;x+=.312)extra(f,x,24.125,.01,.306,13.318,.019,(Math.round(x*6)%3===1)?0xb49a76:0xc3a985,0,3);
  spot(f,11,24,'空中花园','Outdoor garden');
  mounted(f,18.209,24,3.872,2.23,halfPi);
}
function reading() {
  const f=level('书库、茶室与空中花园','Stacks, tea house and garden',4.65,
    [[18,0,88,47],[4,17.45,18,30.8]],[[36,17.5,54,30.7]],[55.8,29.3]);
  f.outdoor=[[4,17.45,18,30.8]];
  f.anchors={'seat:library-2':[84.1,22.4]};
  stair(f,55.8,27.9,0,-1,10.4,2.5);
  ranges(f,4.3,[[19.8,5],[33,5],[46.45,5],[60,5],[74,6]]);
  ranges(f,43.15,[[19.8,5],[33.4,5],[47.3,5],[60.9,5]]);
  spot(f,31.3,4.3,'3009 北侧书区','3009 North stacks');
  spot(f,45.1,43.2,'3114 南侧书区','3114 South stacks');
  teaHouse(f);
  // The two archives rooms are above the north edge of the well. Their
  // corridor faces are modelled, with the nonpublic stacks behind glass.
  run(f,'N',[36,44.5],9.25,16.5);
  run(f,'N',[44.5,54],9.25,16.5,{ends:'R',closed:true});
  prop(f,'study',40.25,13.7,5.2,2.05);
  for(const x of [46,49.25,52.5])prop(f,'stack',x,13.15,4.7,.78,90);
  spot(f,40.25,11.1,'3012 档案与特藏阅览室','3012 Special collections reading room');
  spot(f,49,8,'3011 档案与特藏库外','Outside 3011 Archives');
  run(f,'S',[18,22.7,28.4],9.25,12,{ends:'R',material:'solid'});
  run(f,'S',[67.4,71.7,76],9.25,14.8);
  for(const x of [69.5,73.8])prop(f,'table',x,11.45,2.45,1.35);
  run(f,'W',[18.3,22.45,26.6],60.2,64.85);
  for(const y of [18.3,22.45])discussion(f,'W',60.2,y,64.85,y+4.15);
  run(f,'E',[17.55,21.05,24.55,28.05],65,70.3);
  for(const y of [17.55,21.05,24.55])discussion(f,'E',65,y,70.3,y+3.5);
  spot(f,71.6,23,'3002–3004 自习室','3002–3004 Study rooms');
  run(f,'E',[32.1,35.65,39.2],67.1,71);
  for(const y of [33.8,37.4])prop(f,'table',68.4,y,1.36,1.17);
  run(f,'W',[31.85,35.55,39.25],33.25,38.2);
  for(const y of [33.7,37.4])prop(f,'table',36.55,y,1.9,1.22);
  run(f,'S',[38.2,47.6],31.85,39.25,{ends:'R',closed:true});
  prop(f,'printer',41,34.05,2.3,1.05);
  prop(f,'counter',42.6,37.2,6.1,1);
  prop(f,'cabinet',46.6,34.15,3.6,.6,90);
  run(f,'E',[31.85,34.4,36.95,39.5],48,53.75,{gap:1.56});
  for(const y of [33.1,35.65,38.2])prop(f,'desk',49.65,y,2,1.08);
  prop(f,'printer',27.75,38.6,1.5,.8);
  spot(f,42.7,40.4,'3109 刊印工作坊外','Outside 3109 Publishing studio');
  // Glazed east reading bay with long study benches, service island and
  // an uninterrupted 2 m window-side passage to the south reading end.
  extra(f,81.4,27.4,.014,12.5,37.2,.026,0xb5b42a,0,7);
  for(const y of [11.3,17.4,23.5,29.6,35.7,41.8])readingLights(f,77.8,y);
  for(const y of [11.2,15.55,19.7,26.1,30.45,34.8,39.15,43.5]){
    longTable(f,82.9,y);
    if(y!==26.1&&y!==30.45)prop(f,'lounge',77,y,1.9,1.23,270);
  }
  prop(f,'table',84.1,23.55,3.1,.76);
  prop(f,'counter',77,27.6,4.2,1.12,90);
  prop(f,'lab',76.8,30.8,1.75,1.07);
  for(const y of [10,18.5,27,35.5,44])prop(f,'column',86.7,y,.42,.42);
  spot(f,80,23.5,'3001 东侧个人学习区','3001 East reading tables');
  return f;
}

function digital() {
  const f=level('数字学习与小组自习','Digital hub and team study',4.85,
    [[18,2,80,47]],[[18.45,17.7,30.15,30.45],[35.2,17.5,57.35,30.45]],[55.8,16]);
  f.anchors={
    'seat:library-3':[76.6,17.25],
    'seat:library-4':[76.6,33],
    'facility:library-booking':[44,38.75]
  };
  // The open western slot is above the tea house, with its own guard.
  run(f,'S',[18,23.4,28.8],9,11.85,{ends:'R',material:'solid'});
  run(f,'S',[18,21.65],31.05,37.85,{ends:'R',gap:1.85});
  rug(f,19.8,34.45,3.3,6.57,0xd5baa1);
  prop(f,'lounge',19.8,32.4,1.38,1.05);
  spot(f,19.8,34.5,'4116 冥想室','4116 Meditation room');
  // 4006 and 4003 flank the line of six media rooms in the north.
  for(const x of [24,31,66.5,74.7])for(const y of [3.8,7.05]){
    prop(f,'lab',x,y,5.8,1.98);
    beam(f,x,y,5,.12);
  }
  for(const x of [19.2,61.7,78.7])prop(f,'plant',x,8.3,.94,.94);
  spot(f,27.5,5.5,'4006 数字学习中心','4006 Digital Hub');
  spot(f,70.4,5.45,'4003 数字学习中心','4003 Digital Hub');
  spot(f,19.65,4.5,'无障碍角','Accessibility corner');
  prop(f,'desk',19.65,2.95,2.05,1.15);
  const bays=[36.3,40.3,44.3,48.3,52.3,56.3,60.3];
  run(f,'S',bays,2,8.1,{gap:1.75});
  for(let i=0;i<6;i++){
    const x=bays[i]+2;
    prop(f,'screen',x,2.45,2.22,.175);
    prop(f,'sofa',x-.64,5.46,1.88,.98,180);
    rug(f,x,5.2,3.4,5.3,0x647785);
  }
  prop(f,'shelf',43.2,12.5,9,.63,180);
  prop(f,'shelf',52.6,12.5,8.7,.63,180);
  spot(f,47.8,10.35,'4004 DVD 与多媒体空间','4004 DVDs and multimedia booths');
  // The stack wing fronts the two team rooms. The east room adjoins the sound lab.
  run(f,'W',[31.45,35.05,38.65],33.2,38.1);
  for(const y of [33.2,36.8])prop(f,'table',36.25,y,2.12,1.3);
  run(f,'S',[38.1,43.05,48],31.45,38.1,{ends:'R',gap:2});
  for(const x of [40.6,45.5]){
    prop(f,'table',x,34.55,2.35,3.38);
    beam(f,x,34.55,.13,3.32);
  }
  spot(f,40.55,39.05,'4110 / 4109 小组自习室','4110 / 4109 Team rooms');
  run(f,'E',[31.45,37.85],48,54,{material:'solid'});
  prop(f,'lab',49.35,34.6,4.32,1.04,270);
  prop(f,'cabinet',52.36,32.1,2.1,.68);
  spot(f,52.1,34.6,'4107 创音实验室','4107 Sound Lab');
  prop(f,'printer',27.9,38.15,1.66,.93);
  ranges(f,43.2,[[20,5],[33.7,5],[47.5,5],[61.2,3]]);
  spot(f,31.4,43.2,'4111 南侧书区','4111 South stacks');
  run(f,'S',[67.55,71.55],9.85,14.8);
  prop(f,'table',69.07,11.7,1.5,1.22);
  run(f,'E',[31.1,37.9],65.8,69.5,{material:'solid'});
  // Deep carrels in the long east-facing strip.
  extra(f,75,28.15,.014,9.42,36.85,.026,0xb8b62c,0,7);
  for(const y of [14.5,21,27.5,34,40.5])readingLights(f,73.2,y);
  for(const y of [11.97,15.1,18.25,21.4,24.55,27.7,30.85,34,37.15,40.3,43.45]){
    prop(f,'study',78.9,y,2.4,1.02,90);
    custom(f,'partition',78.1,y-1.45,2.95,.106);
    extra(f,78.1,y-1.45,.612,2.95,.106,1.224,0xaaa992,0,2);
    extra(f,78.1,y-1.45,1.25,2.963,.114,.064,walnut,0,3);
    extra(f,76.656,y-1.45,.62,.075,.116,1.235,walnut,0,3);
    for(const s of [-1,1])extra(f,78.944,y+s*.881,1.153,.059,.059,.727,paper);
    extra(f,78.944,y,1.579,.131,1.995,.13,paper);
    extra(f,78.944,y,1.5,.084,1.879,.03,light,0,4);
    if(y!==18.25&&y!==34){
      extra(f,78.41,y,.421,.476,.536,.093,amber);
      extra(f,78.201,y,.664,.093,.553,.43,amber);
      for(const s of [-1,1])extra(f,78.413,y+s*.217,.215,.414,.044,.39,graphite);
    }
    if(y===21.4||y===27.7||y===40.3)openBook(f,78.944,y+.482,.793,halfPi);
    if(y<28||y>35)prop(f,'sofa',y<16?73.4:71.8,y,2.1,.95,270);
  }
  prop(f,'counter',71.45,32.02,4.3,1.02,90);
  for(const y of [18.25,34])prop(f,'table',76.77,y,1.83,.76);
  for(const y of [10.55,19.85,29.3,38.45,44.95])prop(f,'column',76,y,.36,.36);
  spot(f,74.4,25.5,'4001 东侧独立自习席','4001 East study carrels');
  return f;
}
// The renderer keeps just one floor resident. Clip the visible parts of the
// storey below into each well, reusing the actual stair flights, timber risers,
// tea-house lattice and aisle lines rather than placing an arbitrary lower room.
function recess(f,below) {
  for(const [l,t,r,b] of f.voids){
    function inset(x,y,z,w,d,h,c,yaw=0,role=0,pitch=0) {
      if(z-h/2>=below.h||z+h/2<=0)return;
      if(yaw||pitch){
        if(x>=l&&x<=r&&y>=t&&y<=b&&z<below.h)extra(f,x,y,z-below.h,w,d,h,c,yaw,role,pitch);
        return;
      }
      const a=Math.max(l,x-w/2),e=Math.min(r,x+w/2);
      const u=Math.max(t,y-d/2),v=Math.min(b,y+d/2);
      const z1=Math.max(0,z-h/2),z2=Math.min(below.h,z+h/2);
      if(a<e&&u<v&&z1<z2)extra(f,(a+e)/2,(u+v)/2,(z1+z2)/2-below.h,e-a,v-u,z2-z1,c,0,role);
    }
    for(const p of below.extra)if(p[2]>0)inset(...p);
    // The same opening continues through part of the floor below.
    for(const [a,u,e,v] of below.voids){
      inset((a+e)/2,(u+v)/2,.02,e-a,v-u,.04,0x535d5f);
      for(const z of [.11,1.05]){
        for(const y of [u,v])inset((a+e)/2,y,z,e-a,.09,.09,oak);
        for(const x of [a,e])inset(x,(u+v)/2,z,.09,v-u,.09,oak);
      }
      for(let x=a;x<=e;x+=1.35)for(const y of [u,v])inset(x,y,.55,.05,.05,1.02,ink);
      for(let y=u;y<=v;y+=1.35)for(const x of [a,e])inset(x,y,.55,.05,.05,1.02,ink);
    }
    for(const [i,[type,x,y,w,d,deg]] of below.props.entries()){
      if(below.customProps.includes(i))continue;
      const side=deg%180!==0;
      if(type==='column')inset(x,y,below.h/2,w,d,below.h,light);
      if(type==='bench')inset(x,y,.25,w,d,.5,oak);
      if(type==='table'||type==='counter'){
        const high=type==='table'?.76:.98;
        inset(x,y,high,side?d:w,side?w:d,.09,oak);
        inset(x,y,high/2,side?d*.66:w*.9,side?w*.9:d*.66,high-.05,0x2d5659);
      }
    }
  }
}
function upperGallery(f,above){
  const z=f.h+above.h;
  for(const [a,b,u,v] of above.voids){
    if(a<20&&b<18&&u<=30.15)continue;
    const x=(a+u)/2,y=(b+v)/2;
    for(const side of [b,v]){
      extra(f,x,side,f.h+.33,u-a,.269,.918,paper,0,2);
      extra(f,x,side,z-.291,u-a,.315,.591,paper,0,2);
      for(let p=a+.038;p<u;p+=1.45)
        extra(f,p,side,z-above.h*.5,.057,.08,above.h,0x75828a);
      extra(f,x,side,z-1.171,u-a,.086,.04,pewter);
    }
    for(const side of [a,u]){
      extra(f,side,y,z-.214,.277,v-b,.447,paper,0,2);
      for(const q of [b+.123,v-.123])extra(f,side,q,z-above.h*.5,.242,.208,above.h,paper,0,2);
    }
    // Daylight grid over the crossing.
    for(let q=b+.036;q<v;q+=1.388)extra(f,x,q,z-.101,u-a,.055,.193,pewter);
    for(let p=a+.17;p<u;p+=3.42)extra(f,p,y,z-.225,.197,v-b,.426,paper);
  }
}
// Public EMS room numbers, not additional buildings. Each tuple gives a safe
// approach, then the corresponding door centre and outward normal on the plan.
// The numeric order of the small rooms within each bank is an approximation.
const studyBanks=[
  [[1124,10.02,37.65,9.2,37.65,'W'],[1125,10.02,33.55,9.2,33.55,'W']],
  [[2109,48.95,38.41,49.05,39.3,'S'],[2111,35.69,38.39,35.675,39.3,'S'],
   [2117,18.43,33.48,18.375,32.3,'N'],[2119,14.1,33.48,14.125,32.3,'N']],
  [[3002,69.53,26.3,70.3,26.3,'E'],[3003,69.53,22.8,70.3,22.8,'E'],
   [3004,69.53,19.3,70.3,19.3,'E'],[3007,69.52,13.75,69.55,14.8,'S'],
   [3101,70.2,33.87,71,33.875,'E'],[3102,70.2,37.48,71,37.425,'E'],
   [3105,52.24,38.23,53.75,38.225,'E'],[3106,52.24,35.68,53.75,35.675,'E'],
   [3107,52.24,33.09,53.75,33.125,'E'],[3111,34.25,37.4,33.25,37.4,'W'],
   [3112,34.25,33.69,33.25,33.7,'W']],
  [[4101,68.12,34.57,69.5,34.5,'E'],[4109,45.55,37.24,45.525,38.1,'S'],
   [4110,40.62,37.24,40.575,38.1,'S'],[4112,34.27,36.92,33.2,36.85,'W'],
   [4113,34.27,33.28,33.2,33.25,'W']]
];
function directoryPoint(f,x,y,zh,en){
  f.omitSigns.push(f.poi.length);
  spot(f,x,y,zh,en);
}
function lintel(f,n,x,y,face,tone){
  const a=face==='E'||face==='W'?halfPi:0;
  const outward=face==='N'||face==='E'?-1:1;
  const dx=-Math.sin(a)*outward,dy=Math.cos(a)*outward;
  // Room numbers sit on a real door header, with a slim light underneath.
  extra(f,x,y,2.715,1.621,.118,.367,tone,a);
  for(const d of [-.732,.732])
    extra(f,x+d*Math.cos(a),y+d*Math.sin(a),(f.h+2.864)/2,.044,.053,f.h-2.864,pewter,a);
  extra(f,x,y,2.521,1.498,.096,.027,light,a,4);
  const name=String(n);
  f.signs.push([x+.093*dx,y+.093*dy,2.706,1.289,[name,name],a]);
}
function roomIndex(f,index){
  for(const [number,x,y,u,v,face] of studyBanks[index]){
    const team=number===4109||number===4110;
    directoryPoint(f,x,y,number+(team?' 小组自习室':' 自习室'),number+(team?' Team room':' Study room'));
    lintel(f,number,u,v,face,team?walnut:ink);
    rug(f,x,y,.777,.535,team?0xc6a07d:0x8eaaa9);
  }
  if(index===0||index===1){
    const teach=index===0?
      [[1119,13],[1117,21.7],[1115,31.5],[1113,41.3],[1111,51.1]]:
      [[2121,15.925],[2115,24.7],[2105,49.5]];
    for(const [n,x] of teach){
      directoryPoint(f,x,43.29,n+' 教室',n+' Classroom');
      lintel(f,n,x,42,'N',indigo);
      // Flush wall controller, status screen and a charging rail.
      extra(f,x+1.35,41.899,1.431,.312,.068,.246,graphite);
      extra(f,x+1.35,41.856,1.431,.258,.023,.186,0x94c2be,0,4);
      extra(f,x,49.824,3.637,4.112,.135,.088,graphite);
      for(const offset of [-1.48,0,1.48])extra(f,x+offset,49.74,3.637,.288,.057,.066,light,0,4);
    }
    if(index===1){
      directoryPoint(f,8.265,45.93,'2123 教室','2123 Classroom');
      lintel(f,2123,9.15,46,'E',indigo);
      directoryPoint(f,37,43.52,'2113 / 2107 教室区（合并）','2113 / 2107 Classrooms (combined)');
      lintel(f,'2113 / 2107',37,42,'N',indigo);
      // The older plan has no separate partition here. This is a corridor
      // approach only, not a new bookable volume or an inferred door.
      directoryPoint(f,59.5,37.4,'2103 自习室附近（推定）','Near 2103 Study room (approx.)');
      directoryPoint(f,7,27.29,'2035 教师合作空间','2035 Faculty commons');
      lintel(f,2033,9.15,19.875,'E',walnut);
      lintel(f,2035,9.15,27.175,'E',walnut);
    }
  }
  const [x,y,n]=[[46,35.36,1118],[15.27,14.77,2022],[27.76,37.44,3113],[27.9,36.99,4115]][index];
  directoryPoint(f,x,y,n+' 公共打印点',n+' Public printer');
}
// Doorway study rooms share their original table footprints. Large tables
// keep the central space free for group work. Smaller desks carry a pad,
// charging hub and an open notebook on the reader side of the desk.
function studyFurniture(f){
  for(const [i,[type,x,y,w,d]] of f.props.entries()){
    if(type!=='table'||f.customProps.includes(i)||w<1.3||d<1.1)continue;
    const u=x-w*.271;
    openBook(f,u,y+.048,.793,.084);
    extra(f,x+w*.269,y-.188,.809,.27,.209,.033,navy,.076);
    extra(f,x+w*.269,y-.187,.832,.261,.192,.022,paper,.076);
    extra(f,x+w*.296,y+.184,.803,.14,.035,.014,graphite);
    extra(f,x+w*.166,y+.18,.804,.126,.043,.022,pewter);
    if(d<1.91&&d>1.2)for(const s of [-1,1]){
      // Compact stools tuck under the tabletop, entirely inside its footprint.
      const v=y+s*(d*.5-.13);
      extra(f,x,v,.416,.439,.289,.081,indigo);
      for(const dx of [-.17,.17])extra(f,x+dx,v,.20,.033,.244,.38,bronze);
    }
    if(d>3){
      for(const side of [-1,1])for(let seat=0;seat<3;seat++){
        const a=x+side*.873,b=y+(seat-1)*.778;
        extra(f,a,b,.463,.466,.486,.093,0x7b8888);
        extra(f,a+.199*side,b,.678,.073,.484,.403,0x50676c);
        extra(f,a,b,.238,.062,.058,.398,graphite);
        extra(f,a,b,.051,.384,.384,.072,pewter);
      }
    }
  }
}
function presentationBoards(f){
  // Wall-mounted writable panels leave the footprints of the smaller rooms
  // unchanged. The markings are a schematic group exercise, not room signage.
  for(const [x,y,a] of [[65.992,34.5,halfPi],[40.6,31.682,0],[45.5,31.682,0]]){
    const face=(u,v,z,w,d,h,c)=>extra(f,x+u*Math.cos(a)+v*Math.sin(a),
      y+u*Math.sin(a)+v*Math.cos(a),z,w,d,h,c,a);
    face(0,0,1.617,2.654,.127,1.56,graphite);
    face(0,.069,1.617,2.567,.018,1.466,0xe9efea);
    face(0,.083,.916,1.362,.086,.053,pewter);
    for(let i=0;i<3;i++){
      const u=i*.812-.812;
      face(u,.091,2.075,.453,.021,.062,[indigo,0xce9249,0x478785][i]);
      for(let j=0;j<4;j++)face(u,.087,1.812-j*.171,.531-.261*Math.abs(Math.sin(i+j)),.022,.025,ink);
      face(-.31+i*.224,.114,.963,.157,.022,.032,[navy,walnut,ink][i]);
    }
  }
}
function projectionRoom(f){
  // The campus photo shows light armchairs with dark frames, occasional
  // round drinks tables, a folded blackout curtain and wall speakers.
  rug(f,62.117,45.075,9.769,9.384,0x827f7a);
  extra(f,62.1,45.093,.03,.712,9.242,.014,0xbc8955);
  for(const [i,[type,x,y,w]] of f.props.entries()){
    if(type!=='sofa'||x<57||y<42)continue;
    f.customProps.push(i);
    for(const u of [x-.976,x,x+.976]){
      extra(f,u,y,.396,.81,.766,.201,0xe4cbaa);
      extra(f,u,y-.312,.661,.785,.161,.521,0xd8be94);
      for(const s of [-1,1]){
        extra(f,u+s*.366,y,.648,.121,.723,.298,0xd4b189);
        extra(f,u+s*.431,y,.63,.032,.581,.042,graphite);
        for(const v of [y-.267,y+.247])extra(f,u+s*.421,v,.32,.035,.038,.64,graphite);
      }
    }
    const a=x+(x>62?-1:1)*(w*.5-.14);
    octagon(f,a,y+.298,.558,.282,.029,paper);
    extra(f,a,y+.298,.29,.036,.037,.536,graphite);
    extra(f,a,y+.298,.053,.222,.195,.062,pewter);
  }
  for(let i=0;i<48;i++)if(i<18||i>29)extra(f,57.205+i*.208,40.411,2.292,.239,.094,4.546,
      i%2?0x41444b:0x52545a,i%2?.482:-.482,2);
  for(const s of [-1,1]){
    const x=62.1+s*4.877;
    extra(f,x,45,2.316,.147,9.47,4.591,0x393c42,0,2);
    for(const y of [41.552,44.72,47.89]){
      extra(f,x-s*.122,y,3.442,.255,.362,.538,graphite);
      for(const z of [3.351,3.54])extra(f,x-s*.258,y,z,.032,.196,.147,0x1e262c);
    }
    beam(f,62.1+s*2.438,45,.116,8.7);
  }
}
function mediaRooms(f){
  for(let i=0;i<6;i++){
    const x=38.3+4*i,n=String(i+1).padStart(2,'0'),large=i>=4;
    directoryPoint(f,x+.75,6.743,'4004 多媒体隔间 '+n+(large?'（大）':'（中）'),
      '4004 Media booth '+n+(large?' (large)':' (medium)'));
    lintel(f,'4004 · '+n,x,8.1,'S',large?walnut:navy);
    // A screen, DVD unit and laptop in each booth. The sloping display
    // faces the sofa, with all equipment on the narrow screen console.
    extra(f,x,2.47,.788,2.305,.456,.079,0x7c5235,0,3);
    for(const u of [x-1.056,x+1.056])extra(f,u,2.467,.383,.066,.381,.738,graphite);
    extra(f,x-.417,2.532,.888,.618,.277,.119,graphite);
    extra(f,x-.457,2.677,.898,.359,.018,.016,pewter);
    extra(f,x-.203,2.677,.89,.04,.018,.033,0x6ad6c2,0,4);
    extra(f,x+.422,2.541,.85,.379,.254,.045,pewter);
    extra(f,x+.422,2.42,.995,.387,.027,.251,graphite);
    extra(f,x+.422,2.439,.993,.351,.013,.213,0x548b99,0,9);
    for(const side of [-1,1]){
      for(let j=0;j<3;j++)extra(f,x+side*1.876,3.064+j*1.289,1.572,.113,1.132,1.758,
          large?0xa07456:0x517481,0,2);
    }
    for(let n=0;n<8;n++)extra(f,x-1.55+n*.443,5.17,f.h-.289,.108,4.988,.221,oak,0,3);
  }
}
function equipment(f,cx,y){
  // Keep the detailed workstations and their collision footprint together.
  custom(f,'lab',cx,y,4.2,1.3);
  extra(f,cx,y,.757,4.196,1.268,.079,0xe6c8a5,0,3);
  for(const x of [cx-1.923,cx,cx+1.923])extra(f,x,y,.372,.067,1.04,.711,graphite);
  for(const [n,x] of [cx+.94,cx-.912].entries()){
    extra(f,x-.691,y-.196,1.095,.318,.494,.582,graphite);
    for(let j=0;j<7;j++)extra(f,x-.691,y+.057,.991+j*.039,.267,.017,.017,0x536172);
    extra(f,x,y-.229,.823,.475,.276,.052,pewter);
    extra(f,x,y-.238,.962,.069,.061,.257,pewter);
    extra(f,x,y-.256,1.244,.921,.063,.475,graphite);
    extra(f,x,y-.217,1.244,.883,.02,.433,0x246ba2,0,9);
    extra(f,x+.073,y+.269,.833,.586,.194,.063,graphite);
    for(let j=0;j<8;j++)extra(f,x+.282-j*.059,y+.272,.868,.037,.153,.011,j%2?pewter:0x4ba4db);
    extra(f,x+.659,y-.243,.991,.207,.218,.394,paper);
    for(const z of [.925,1.099])extra(f,x+.659,y-.125,z,.109,.024,.104,graphite);
    if(!n){
      // One controller at the first keyboard, flight stick at the other.
      const u=x-.408;
      extra(f,u,y+.275,.828,.195,.112,.061,graphite);
      for(const s of [-1,1]){
        extra(f,u+s*.085,y+.321,.827,.058,.119,.055,ink,-s*.3);
        octagon(f,u+s*.046,y+.27,.865,.033,.022,pewter);
      }
    }else{
      extra(f,x-.382,y+.258,.829,.232,.235,.067,graphite);
      extra(f,x-.382,y+.258,.974,.06,.073,.234,graphite);
      extra(f,x-.382,y+.276,1.095,.085,.12,.092,ink);
      extra(f,x-.382,y+.335,1.081,.049,.024,.041,0xc74a33);
    }
  }
}
function dataStudio(f){
  // Six workstations, three on each side of the shared centre aisle.
  for(const x of [40,44.22])for(const y of [34.184,35.7,37.216]){
    const s=x===40?1:-1;
    extra(f,x+s*.033,y+.453,1.048,.387,.165,.511,graphite);
    extra(f,x+s*.231,y+.453,1.18,.017,.088,.042,0x66def2,0,4);
    extra(f,x+s*.236,y-.344,.816,.153,.075,.05,pewter);
  }
  // A large chart on the central teaching display. Illustrative data only.
  extra(f,42.15,32.716,1.841,4.704,.043,1.471,0x172f4b);
  for(let j=0;j<22;j++){
    const h=.354+.198*Math.sin(j*.743)+j*.026;
    extra(f,40.091+j*.196,32.744,1.278+h/2,.134,.023,h,j%5?0x72bfcb:amber,0,4);
  }
  for(const x of [40.24,44.05])extra(f,x,35.669,3.764,.15,4.47,.063,light,0,4);
  for(const x of [40.24,44.05])for(const y of [33.781,37.559])extra(f,x,y,4.232,.03,.03,.936,pewter);
}
function soundLab(f){
  // The room is documented. Acoustic treatment, console and rack are
  // illustrative, fitted to the same table, cabinet and wall footprints.
  const i=f.props.findIndex(([type,x])=>type==='lab'&&x===49.35);
  f.customProps.push(i);
  rug(f,50.955,34.571,5.528,5.987,0x434858);
  extra(f,49.35,34.6,.756,1.036,4.302,.083,walnut,0,3);
  for(const y of [32.66,36.54])extra(f,49.35,y,.372,.797,.094,.702,graphite);
  for(const s of [-1,1]){
    const y=34.6+s*1.573;
    extra(f,49.145,y,1.158,.364,.401,.708,graphite);
    for(const z of [1.067,1.341])extra(f,49.341,y,z,.038,.222,.221,z>1.2?pewter:0x2c4958);
    extra(f,49.079,34.6+s*.581,1.044,.068,.082,.496,pewter);
    extra(f,49.114,34.6+s*.581,1.412,.108,1.127,.655,graphite);
    extra(f,49.179,34.6+s*.581,1.415,.031,1.066,.598,0x405968);
    for(let j=0;j<28;j++){
      const signal=Math.abs(Math.sin(j*1.79+s)*Math.cos(j*.244));
      extra(f,49.201,34.6+s*.581-.484+j*.036,1.417,.021,.023,.053+signal*.419,s>0?0x71dfca:0xffc363,0,4);
    }
  }
  extra(f,49.551,34.61,.842,.513,1.904,.097,graphite);
  for(let j=0;j<18;j++){
    const y=33.816+j*.093;
    extra(f,49.577,y,.896,.287,.018,.019,pewter);
    extra(f,49.583+.077*Math.sin(j),y,.926,.044,.075,.052,j%6?paper:0xc15632);
    extra(f,49.377,y,.928,.047,.039,.082,j%3?pewter:amber);
  }
  for(let i=0;i<12;i++){
    const y=31.775+i*.509;
    extra(f,48.166,y,1.876,.179,.474,3.447,i%2?0x5f6d78:0x4d5868,0,2);
    extra(f,48.287,y,1.876,.074,.096,3.382,maple,0,3);
  }
  for(let i=0;i<10;i++)extra(f,51,32+i*.577,f.h-.239,5.307,.439,.269,ink,0,2);
  for(const y of [33.137,36.587])extra(f,51,y,f.h-.382,4.991,.097,.065,light,0,4);
}

const floors=[lobby(),collaboration(),reading(),digital()];
// From the information desk the return stair is visible through the skylight.
returnStair(floors[0],floors[0].h,floors[1].h);
for(const [i,f] of floors.entries()){
  roomIndex(f,i);
  studyFurniture(f);
  if(i===1){projectionRoom(f);dataStudio(f);}
  if(i===3){mediaRooms(f);soundLab(f);presentationBoards(f);}
  registerCores(f);
  if(i)recess(f,floors[i-1]);
  if(floors[i+1])upperGallery(f,floors[i+1]);
}
export const library119={id:'library',name:['图书馆','Library'],code:'LIB',floors};
