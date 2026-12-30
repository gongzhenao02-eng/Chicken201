// Approximate plan in metres, +x east, +y south. See docs/ib119.md.
// Keep the common atrium datum when the upper floors overhang the first.
const base = [[12,11.5,43,35.5],[12,35.5,40,42.5],[43,11.5,61,35.5],
  [46,8,57,11.5],[46,35.5,57,39.5],[61,7,142,35.5]];
const upper = [[2,7.5,43,44.5],[43,11,61,35],[61,1,143,39.5]];
const well = [46,16,57.5,30];
const white=0xf2f4f5,steel=0x97aeb8,oak=0x9a6541,slate=0x36444e;
function plan(level,zh,en){
  const f={
    name:[zh,en],certainty:'plan',h:level===1?4.95:5,
    outline:(level===1?base:upper).map(a=>a.slice()),
    voids:level===1?[]:[well.slice()],walls:[],blocks:[],extra:[],
    entries:level===1?[[51.5,38],[51.5,9.5],[13.4,23.5]]:[],
    cores:[[47.7,level===3?14.5:31.5,'stair'],[34,19,'stair'],
      [66,23,'stair'],[63.5,30,'lift'],[124,22.5,'stair'],[128.5,22.5,'lift']],
    customCores:[0],customProps:[],props:[],poi:[],anchors:{}
  };
  function line(axis,z,a,b,doors=[],type='solid'){
    let start=a;
    const draw=end=>{
      if(end-start>.01)f.walls.push(axis?[z,start,z,end,type]:[start,z,end,z,type]);
    };
    for(const mid of doors){draw(mid-1);start=mid+1;}
    draw(b);
  }
  const h=(y,...q)=>line(0,y,...q),v=(x,...q)=>line(1,x,...q);
  const prop=(kind,x,y,w,d,r=0)=>f.props.push([kind,x,y,w,d,r]);
  const trim=(...q)=>f.extra.push(q);
  const mark=(...q)=>f.poi.push(q);

  // A row of enclosed offices or teaching spaces with one portal per bay.
  // Place openings near alternating side walls to keep the viewing wall free.
  function row(y0,y1,cuts,northDoor,fill,material='glass'){
    const openings=[];
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1],b=cuts[i];
      if(i>1)v(a,y0,y1);
      openings.push(i%2?a+1.55:b-1.55);
      fill(a,b,i-1);
    }
    h(northDoor?y0:y1,cuts[0],cuts.at(-1),openings,material);
  }
  function offices(y0,y1,cuts,northDoor){
    row(y0,y1,cuts,northDoor,(a,b,i)=>{
      const y=northDoor?y1-1.37:y0+1.37;
      const x=(a+b)/2,s=northDoor?-1:1,w=Math.min(2.6,b-a-1.8);
      f.customProps.push(f.props.length);
      prop('desk',x,y,w,1.05,northDoor?180:0);
      // Desk, tucked chair and pedestal all fit inside the original 1.05 m.
      trim(x,y-s*.15,.747,w,.71,.064,0xd5b28d,0,3);
      trim(x-w*.44,y-s*.15,.366,.068,.612,.732,steel);
      trim(x+w*.37,y-s*.15,.367,.45,.602,.728,0xd3dadd);
      trim(x+w*.37,y+s*.159,.533,.152,.025,.021,slate);
      trim(x,y-s*.303,.96,.067,.089,.355,steel);
      trim(x,y-s*.303,1.164,.79,.053,.433,slate);
      trim(x,y-s*.269,1.17,.751,.018,.39,slate,0,9);
      trim(x,y+s*.017,.805,.442,.168,.035,slate);
      trim(x,y+s*.307,.225,.075,.075,.449,slate);
      trim(x,y+s*.307,.438,.472,.39,.085,0x345569);
      trim(x,y+s*.473,.707,.485,.072,.527,0x345569);
      trim(x-w*.281,y-.05,.828,.32,.246,.095,i%2?0xb88062:0x5f7489,-.19);
      if(b-a>5.2)prop(i%2?'cabinet':'shelf',a+.56,(y0+y1)/2,y1-y0-.8,.55,-90);
    });
  }
  // Reuse each row's exact navigation footprint for its desks *and* chairs.
  // Keep the chair backs inside the trailing edge, with monitors facing south.
  function teachingDesk(kind,x,y,w,d){
    f.customProps.push(f.props.length);
    prop(kind,x,y,w,d,180);
    const media=kind==='desk',seats=Math.max(1,Math.floor(w/(media?1.18:1.02)));
    trim(x,y-.135,.749,w,.682,.062,media?0xcfcfc9:0xe1c397,0,media?0:3);
    trim(x,y-.37,.586,w-.13,.04,.246,0xb9c5c8);
    for(const e of [-1,1])trim(x+e*(w/2-.103),y-.137,.36,.064,.586,.72,slate);
    for(let i=0;i<seats;i++){
      const u=x+w*((i+.5)/seats-.5);
      trim(u,y+.306,.222,.052,.054,.444,slate);
      trim(u,y+.306,.028,.431,.31,.051,slate);
      trim(u,y+.306,.45,.464,.366,.084,0x455665);
      trim(u,y+.483,.677,.461,.062,.461,media?0x29465a:0x294e71);
      if(media){
        const bezel=i%2?0x263440:0xb3bcc4;
        trim(u,y-.255,.927,.108,.084,.302,bezel,0,5);
        trim(u,y-.255,1.172,.681,.071,.418,bezel);
        trim(u,y-.212,1.186,.635,.018,.358,slate,0,9);
        trim(u,y+.03,.796,.451,.153,.028,i%2?slate:0xe7edf0);
        trim(u+.326,y+.03,.798,.054,.114,.032,white);
      }else if((i+Math.round(y*10))%4===0)
        trim(u,y-.072,.792,.263,.19,.024,0x658296,.16);
    }
  }
  function classRoom(a,b,y0,y1,rows,kind='study'){
    const mid=(a+b)/2,width=b-a;
    const screen=Math.min(4.6,width*.5);
    prop('screen',mid,y0+.35,screen,.24);
    trim(mid,(y0+y1)/2,f.h-.24,width-.12,y1-y0-.12,.088,0xe9ecee);
    // Classroom glazing opens on the corridor. The notice rail and whiteboard
    // are on the solid side partitions; their edges stay within wall clearance.
    const media=kind==='desk',cy=(y0+y1)/2;
    trim(mid,cy,.008,width-.24,y1-y0-.24,.014,media?0x667785:0xaaa79f,0,10);
    for(const side of [-1,1]){
      const x=mid+side*width/2,len=Math.min(5.6,y1-y0-2.22);
      trim(x-side*.108,cy,1.612,.067,len,1.512,0x69818c);
      trim(x-side*.152,cy,1.613,.035,len-.095,1.407,side<0?0xeaf0ef:0x89999e);
      trim(x-side*.177,cy,.869,.117,len,.072,steel,0,5);
      if(side>0)for(let i=-1;i<=1;i++){
        trim(x-.179,cy+i*len*.274,1.65,.021,.701,.958,white);
        trim(x-.197,cy+i*len*.274,1.713,.573,.022,.681,
          [0x426375,0x805547,0x396b6e][i+1],Math.PI/2,8);
      }
    }
    // Low profile speaker pair and a camera above the presentation display.
    for(const sign of [-1,1])trim(mid+sign*(screen/2-.112),y0+.35,2.937,.226,.162,.447,slate);
    trim(mid,y0+.35,2.771,.283,.18,.123,0x233642);
    trim(mid,y0+.449,2.771,.076,.042,.078,steel,0,5);
    // A projection mount and a board rail fit between the two door positions.
    if(width>10&&kind==='study'){
      trim(mid,y0+3.63,f.h-.48,.047,.047,.96,steel);
      trim(mid,y0+3.63,f.h-1.01,.63,.48,.143,0x929fa6);
      trim(mid+.158,y0+3.38,f.h-1.01,.118,.056,.094,0x467092,0,5);
      trim(mid,y0+.37,.835,screen,.175,.07,steel,0,5);
      for(let t=0;t<3;t++)trim(mid-.51+t*.16,y0+.41,.89,.12,.029,.034,[slate,0x3c689f,0xbd5633][t]);
    }
    for(let j=0;j<Math.ceil(rows/2);j++){
      const y=y0+(j+.5)*(y1-y0)/Math.ceil(rows/2);
      for(const e of [-1,1])trim(mid+e*width*.26,y,f.h-.308,1.81,.411,.065,0xfffcf0,0,4);
    }
    for(let j=0;j<rows;j++){
      const y=y1-1.65-(rows-1-j)*(y1-y0-3.7)/Math.max(1,rows-1);
      if(width<9.7)teachingDesk(kind,mid,y,width-4.3,1.06);
      else for(const s of [-1,1])teachingDesk(kind,mid+s*(width*.25-.15),y,width*.5-2.9,1.05);
    }
  }
  return {f,h,v,prop,trim,mark,row,offices,classRoom};
}

// Local X runs along each flight, so the tenth (pitch) value also works
// for the sloping stringers, the two handrails and the narrow glass edges.
function stair(trim,z0,rise){
  const run=6.3,span=2.84,half=rise/2,slope=Math.atan2(half,run);
  for(let flight=0;flight<2;flight++){
    const start=30-7.7*flight,low=z0+flight*half;
    const ray=(x,z,w,h,color,role=0)=>
      trim(x,start-run/2,low+half/2+z,Math.hypot(run,half),w,h,color,-Math.PI/2,role,slope);
    ray(47.7,-.155,span,.31,0xe2e7eb);
    for(let n=0;n<15;n++){
      const y=start-(n+.5)*run/15,z=low+(n+1)*half/15;
      trim(47.7,y,z-.093,span-.16,run/15+.002,.186,0xd2d7da);
      trim(47.7,y+.18,z+.003,span-.18,.052,.01,0x98aab2);
    }
    for(const x of [46.34,49.06]){
      ray(x,-.083,.12,.535,white);
      ray(x,1.074,.076,.068,steel,5);
      ray(x,.963,.036,.034,0xc9dce1,5);
      ray(x,.239,.054,.047,0xa2babf,5);
      for(let n=0;n<=5;n++){
        const y=start-n*run/5,z=low+n*half/5;
        trim(x,y,z+.617,.045,.042,.927,steel,0,5);
        trim(x,y-.057,z+.623,.018,.016,.818,0xc4dbe0,0,5);
      }
    }
  }
  const z=z0+half;
  trim(47.7,23,z-.18,span,1.4,.36,white);
  for(const x of [46.34,49.06]){
    trim(x,23,z+.084,.12,1.4,.19,white);
    trim(x,23,z+1.074,.076,1.46,.068,steel,0,5);
    trim(x,23,z+.239,.054,1.46,.047,steel,0,5);
  }
}

function atriumSection(p,active){
  const {trim}=p,floors=[0,4.95,9.95],datum=floors[active],top=14.95-datum;
  // The only active circulation is the current floor. Other slabs stop at
  // the wing junction and show what is visible across or below the bridges.
  function guard(x,y,z,width,angle=0){
    const c=Math.cos(angle),s=Math.sin(angle);
    const bar=(v,b,h,color)=>trim(x,y,z+v,width,b,h,color,angle,5);
    bar(.13,.073,.092,0x9cabb1);bar(.986,.032,.036,0xbed3d8);bar(1.088,.073,.064,steel);
    const n=Math.ceil(width/1.88);
    for(let i=0;i<=n;i++){
      const u=(i/n-.5)*width;
      trim(x+c*u,y+s*u,z+.592,.042,.042,.988,0x708793,angle,5);
    }
  }
  for(const [i,elevation] of floors.entries()){
    const z=elevation-datum,rise=i===0?4.95:5;
    if(i<2)stair(trim,z,rise);
    // Horizontal timber ribbons and staggered strips of light behind the stair.
    trim(43.32,23,z+rise/2,.216,13.94,rise,0x80513a,0,3);
    for(let j=0;j<22;j++)
      trim(43.48,23,z+(j+.5)*rise/22,.114,13.92,rise/22-.042,j%4?0xb27a57:0x9d6846,0,3);
    for(let j=0;j<5;j++)
      trim(43.55,17.7+j*2.67,z+1.77+((i+j)%3)*.73,.045,.094,1.32,0xfff4da,0,4);
    if(i!==active){
      for(const x of [44.5,59.25])trim(x,23,z-.195,x<50?3:3.5,14,.39,white);
      for(const side of [-1,1]){
        const y=23+side*12;
        // Recessed curtain wall and bright exterior visible beyond the bridge.
        trim(52,y+side*.21,z+rise/2,18,.07,rise,i?0xd6e7ef:0xcadce4,0,4);
        trim(52,y,z+1.09,18,.092,.062,steel,0,5);
        for(let u=43;u<=61;u+=2.25)trim(u,y,z+rise/2,.109,.145,rise,0x849ca6,0,5);
      }
      trim(61.2,23,z+rise/2,.25,24,rise,0xe2e5e5);
      for(const y of [16.6,23,29.4]){
        trim(61, y,z+1.62,.14,5.7,2.94,0x7c909b,0,5);
        trim(60.91,y,z+1.67,.05,5.49,2.74,0xb9d4de,0,5);
        for(const offset of [-.92,.92])trim(60.87,y+offset,z+1.59,.07,.05,2.87,steel);
      }
    }
    if(!i)continue;
    for(const [x,u] of [[46,1],[57.5,-1]]){
      // Fascia is deeper than the slab, with a thin shadow reveal at the joint.
      trim(x,23,z-.326,.19,14,.728,white);
      trim(x+u*.097,23,z-.32,.026,14,.029,0xa3b6bd);
      guard(x,23,z,14,Math.PI/2);
    }
    for(const side of [-1,1]){
      const edge=23+side*7,mid=edge+side*2.5;
      trim(52,mid,z-.29,18,5,.56,white);
      trim(51.75,edge,z-.326,11.5,.184,.728,white);
      trim(51.75,edge-side*.096,z-.32,11.5,.024,.029,0xa2b1ba);
      // Landing breaks are in the same place as the visible stair flights.
      if(side<0||i===1)guard(53.33,edge,z,8.34);
      else guard(51.75,edge,z,11.5);
      for(let n=0;n<13;n++){
        const x=44.8+n*1.19;
        trim(x,mid,z-.588,.116,3.42,.05,n%2?0x425869:0xfffcf0,0,n%2?0:4);
      }
      trim(56.82,edge-side*.13,z-.18,.126,.061,.25,0xb52432);
    }
  }
  // Three-storey light well. Keep the canopy above its actual datum even
  // while looking up from the ground floor or down from the third floor.
  if(active!==2){
    for(const side of [-1,1]){
      const y=23+side*9.5;
      trim(52,y,top+.11,18,5,.22,white);
      for(let i=0;i<6;i++)trim(45+i*2.8,y,top-.032,.103,3.41,.061,0xfffcf0,0,4);
    }
    for(const x of [44.5,59.25])trim(x,23,top+.11,x<50?3:3.5,14,.22,white);
  }
  trim(51.75,23,top+.96,11.65,14.1,.1,0xc4def7,0,4);
  for(const x of [46,57.5])trim(x,23,top+.43,.18,14,1.2,white);
  for(const y of [16,30])trim(51.75,y,top+.43,11.5,.18,1.2,white);
  for(let i=1;i<7;i++)trim(46+11.5*i/7,23,top+.78,.089,14,.248,0x9fb2c0,0,5);
  for(let i=0;i<=8;i++){
    const y=16+1.75*i;
    trim(51.75,y,top+.8,11.5,.082,.21,steel,0,5);
    if(i%2===0)trim(51.75,y,top+.28,11.5,.27,.99,white);
  }
  // Below a bridge use a small, non-interactive proxy of the lobby furniture.
  if(active){
    trim(52,23,-datum-.112,18,24,.224,0xe3e5e2,0,1);
    for(const [x,y,w,side] of [[53.1,19,3.2,-1],[53,27.45,3.1,1]]){
      trim(x,y,.26-datum,w,.95,.48,0x214b72);
      trim(x,y+side*.405,.67-datum,w,.12,.62,0x234b71);
      trim(53.76,y-side*1.96,.388-datum,1.55,.85,.07,0xe8d9c5);
    }
  }
  trim(52.13,23,.009-datum,11.35,13.97,.016,0x344977);
  trim(52.13,23,.019-datum,11.13,13.75,.008,0x1b3564);
  for(let i=-5;i<=5;i++)trim(52.13+.94*i,23,.025-datum,.021,13.75,.003,0x223c6a);
}

function foyer(p,level){
  const {f,prop,mark}=p;
  f.openAtrium=true;
  f.omitSigns=level===1?[0]:[0,1];
  // The long timber lining used to be rendered without a solid backing.
  f.blocks.push([43.2,16.03,43.55,29.97]);
  atriumSection(p,level-1);
  if(level===1){
    f.blocks.push([46.25,16,49.15,30]);
    prop('sofa',53.1,19,3.2,.95);
    f.customProps.push(f.props.length);
    prop('lounge',56.45,20.65,2.3,.88,90);
    prop('table',53.8,21,1.55,.85);
    prop('sofa',53,27.45,3.1,.95,180);
    f.customProps.push(f.props.length);
    prop('lounge',56.45,26,2.3,.88,90);
    prop('table',53.7,25.6,1.5,.85);
    prop('plant',56.2,17.3,.74,.74);
    prop('plant',56.2,29.1,.74,.74);
    mark(54.4,23.35,'通高中庭','Daylit atrium');
  }else{
    mark(51.5,13.5,'北连桥','North bridge');
    mark(51.5,32.5,'南连桥','South bridge');
  }
}

// An east-west lecture theatre with a broad aisle, dark seating, fold-out
// writing pads and a downstage screen. Raised blocks are solid to the camera.
function theatre(p){
  const {f,prop,mark,h,v,trim}=p;
  h(21,16.5,40,[19,37.7]);
  h(32.4,16.5,40,[19,37.7]);
  v(16.5,21,32.4,[26.7]);v(40,21,32.4);
  prop('stage',37.9,26.7,8,.85,90);
  f.customProps.push(f.props.length);
  prop('screen',39.65,26.7,7,.31,90);
  // Pale writing surface, framed in a dark surround, with a separate
  // lectern at the aisle. Retain the screen's planning and collision bounds.
  trim(28.25,26.7,.006,23.22,11.14,.01,0x828994);
  trim(28.25,26.7,f.h-.24,23.4,11.3,.087,0xdde3e9);
  trim(39.69,26.7,1.93,.16,7,2.13,0x505a65);
  trim(39.58,26.7,1.93,.07,6.91,2.04,0xe5ebec,0,4);
  trim(39.52,26.7,.91,.09,6.96,.075,steel,0,5);
  for(const side of [-1,1]){
    trim(39.7,26.7+side*3.99,2.2,.22,.4,.94,0x1c242a);
    trim(39.8,26.7+side*5.08,2.41,.18,1.1,4.82,0x465060);
  }
  trim(37.91,29.68,.87,.67,1.07,1,0x444c59);
  trim(37.91,29.68,1.405,.79,1.18,.082,0xb57f53,0,3);
  trim(38.2,29.68,1.64,.053,.51,.35,slate);
  trim(37.89,29.29,1.66,.03,.03,.45,slate);
  trim(37.94,29.29,1.878,.13,.041,.054,slate);
  for(const y of [21.113,32.287]){
    const sign=y<25?1:-1;
    for(let j=0;j<12;j++){
      const x=20.72+j*1.32;
      trim(x,y,2.41,1.314,.061,4.42,j%3===2?0xd0d4d6:0xd5d7d9);
      trim(x,y+sign*.039,1.6,1.317,.026,.019,0x92989a);
    }
    trim(28.01,y+sign*.049,.153,15.85,.038,.285,0x383e45);
    for(const x of [21.8,25.7,29.6,33.5])
      trim(x,y+sign*.18,f.h-.298,.49,.19,.08,0xfff7e5,0,4);
  }
  for(let j=0;j<11;j++){
    const x=20.9+j*1.25,z=1.05-j*.095;
    for(const sign of [-1,1]){
      const y=26.7+sign*2.42;
      if(!j)f.blocks.push([20.25,y-1.78,34.05,y+1.78]);
      trim(x,y,z/2,1.25,3.56,z,j%2?0x808894:0x8f949d);
      trim(x,y-sign*1.76,z-.04,1.24,.05,.067,0x546270);
      trim(x+.4,y-sign*1.765,z-.035,.179,.05,.032,0xffdfa4,0,4);
      for(let i=-2;i<=2;i++){
        const u=y+i*.685;
        trim(x-.1,u,z+.2,.34,.08,.4,0x1e2b35);
        trim(x,u,z+.433,.48,.559,.13,0x737d89);
        trim(x-.264,u,z+.727,.743,.58,.116,0x303a46,0,0,1.696);
        trim(x-.305,u,z+1.072,.096,.56,.078,0x697584);
        trim(x+.014,u+.297,z+.429,.48,.093,.52,slate);
        trim(x+.219,u+.214,z+.712,.42,.214,.04,0xad784d,-.114,3);
      }
    }
  }
  for(let j=0;j<5;j++){
    const x=20+j*4;
    trim(x,26.7,f.h-.28,.64,11.2,.55,0xdee3e7);
    for(const sign of [-1,1]){
      trim(x+sign*.326,26.7,f.h-.35,.025,10,.18,slate);
      for(const dz of [-.032,.032])trim(x+sign*.347,26.7,f.h-.35+dz,.018,10,.014,steel);
    }
    for(const y of [22.4,24.28,25.75,27.65,29.2,31])trim(x,y,f.h-.57,.19,.19,.03,0xfffcdf,0,4);
  }
  trim(30.9,26.7,4.44,.065,.065,.92,slate);
  trim(30.9,26.7,3.92,.46,.68,.21,0x202937);
  trim(31.16,26.7,3.91,.075,.145,.13,0xabcfea);
  // Keep the point at the stage but move its sign to the hall entrance.
  const title=['IB 1008 · 报告厅','IB 1008 · Lecture hall'];
  f.omitSigns.push(f.poi.length);
  f.signs=[[16.5,26.7,2.75,1.78,title,Math.PI/2]];
  mark(35.3,26.7,...title);
}

// The north and south faces of the overhanging west wing have narrow
// horizontal reveals rather than floor-to-ceiling glazing. The west end
// itself remains glazed, with an ochre return at either side.
function westWindows(p,level){
  const {trim,f}=p;
  const splits=level===2?[2,8,14,22.5,26,34,39,43]:[2,7,12.5,18.5,24.5,31,37,43];
  for(const y of [7.7,44.3]){
    trim(22.5,y,.57,41,.18,1.14,white);
    trim(22.5,y,4.11,41,.18,1.78,white);
    for(let i=1;i<splits.length;i++){
      const a=splits[i-1],b=splits[i],cx=(a+b)/2;
      const sill=1.25+((i+level+(y>30?1:0))%3)*.38;
      trim(cx,y,(sill+1.14)/2,b-a,.18,sill-1.14,white);
      trim(cx,y,(sill+4.1)/2,b-a,.18,2.34-sill,white);
      trim(a+.3,y,sill+.44,.6,.18,.88,white);
      trim(cx,y,sill,b-a,.23,.04,steel);
    }
    trim(2.31,y,f.h/2,.31,.2,f.h,0xe6a354);
  }
  // Woven carpet and a curved row of individual blue stools seen from
  // the upper common areas. Keep a through aisle by the window.
  for(const y of [14.9,35.8]){
    trim(4.5,y,.012,4.75,11.5,.016,0x767e8a);
    for(let i=-8;i<=8;i++)trim(4.5+i*.25,y+.23*Math.sin(i),.022,.085,7+i%4*.48,.006,0x939ba6);
    for(let i=0;i<6;i++){
      const x=4.62+.38*Math.sin((i+.2)*1.56),z=y+1.6+i*.86;
      f.blocks.push([x-.35,z-.36,x+.35,z+.36]);
      trim(x,z,.28,.68,.71,.32,0x157dc3);
      for(const d of [-.25,.25])trim(x+d,z,.07,.045,.49,.14,slate);
    }
  }
}

function photoStudio({f,trim,prop}){
  // Large-format roll feed beside a paper store. A small proof sits on the
  // front of the output tray. The adjacent exhibit remains its own object.
  f.customProps.push(f.props.length);
  prop('printer',103.5,27.3,4.5,1.04);
  const x=102.475,y=27.3;
  for(const s of [-1,1]){
    trim(x+s*.93,y,.437,.093,.62,.832,slate);
    trim(x+s*.93,y,.046,.129,.894,.092,slate);
    trim(x+s*1.032,y,1.053,.315,.889,.508,0x2c3945);
  }
  trim(x,y,1,1.776,.865,.48,0x3a4652);
  trim(x,y-.146,1.254,1.836,.328,.12,0x9cabb6,0,5);
  trim(x,y+.443,1.049,1.781,.046,.088,0x101921);
  trim(x,y+.392,.498,1.748,.08,.584,slate);
  trim(x,y+.46,.767,1.368,.024,.518,0xf2f5f2);
  trim(x,y+.475,.77,.696,.014,.391,0x5d7c9c,0,8);
  trim(x+.998,y+.45,1.154,.231,.051,.128,0x457ea1,0,4);
  trim(104.82,y,.454,1.807,.849,.908,0xbdc6c9);
  trim(104.82,y,.924,1.846,.901,.06,0xebeeed);
  for(let i=0;i<4;i++){
    const z=i*.19+.191;
    trim(104.82,y+.428,z,1.662,.045,.171,white);
    trim(104.82,y+.46,z+.035,.327,.041,.025,slate);
  }
  trim(104.68,y,1.01,.825,.538,.112,0xfffbf0,-.09);
  trim(104.78,y,1.08,.082,.472,.03,0xc6b789,-.09);
  for(let i=0;i<3;i++){
    const u=103.74+i*.668;
    trim(u,26.643,1.826,.648,.06,.857,0xfaf8ef);
    trim(u,26.685,1.826,.577,.028,.754,[0x264661,0xaa674e,0x2e7166][i],0,8);
  }
  for(const x of [101.5,105.5])trim(x,29.4,f.h-.118,.507,2.12,.077,0xfafcff,0,4);
}

function first(){
  const p=plan(1,'中庭、报告厅与教学区','Atrium, lecture hall and classrooms');
  const {f,h,v,prop,mark,row,offices,classRoom}=p;
  foyer(p,1);
  theatre(p);
  // West foyer and the south-facing seminar row behind the lecture theatre.
  row(35.5,42.5,[12,22,32,40],true,(a,b)=>classRoom(a,b,35.5,42.5,2));
  mark(17,36.7,'西翼研讨室','West seminar rooms');
  v(22.5,14.8,21);v(30,14.8,21);v(37.5,14.8,21);
  h(14.8,22.5,37.5,[26,33.7]);
  prop('cabinet',26,20.3,5.7,.6,180);
  prop('sofa',17.9,14.6,3.5,.9);
  prop('table',17.9,16.5,1.6,.85);
  prop('bench',14.1,16.9,3.1,.73,-90);
  prop('plant',13,13,.82,.82);
  prop('printer',22,18.3,1.7,.74,90);
  prop('exhibit',14.3,31,3.5,.85,-90);
  mark(20.6,18.3,'西廊打印区','West hallway print station');
  f.anchors={
    'npc:indoor_Innovation_Building_424_1':[58.75,17.4],
    'npc:innovation-project':[15.3,19.5],
    'facility:innovation':[15.9,31],
    'seat:innovation-1':[16.1,15.75],
    'seat:innovation-2':[19.8,16.7]
  };
  // The office frontage is interrupted by a north-facing pocket lounge.
  row(7,12,[65,71.5],false,(a,b)=>prop('table',(a+b)/2,8.8,3.7,1.1));
  offices(7,12,[71.5,78,83.9,89.8,95.5],false);
  offices(7,12,[98,104,110,115,120],false);
  prop('lounge',96.75,8,2.1,.71);
  // Full-size adjoining teaching rooms north of the central classroom bar.
  row(15.5,26.5,[68.5,80,91.5],true,(a,b,i)=>{
    classRoom(a,b,15.5,26.5,4);
    mark((a+b)/2,17,'IB '+(1046+i)+' · 教室','IB '+(1046+i)+' · Classroom');
  });
  v(68.5,15.5,32.5);v(91.5,15.5,32.5);
  row(26.5,32.5,[68.5,76.5,85.5,91.5],false,(a,b,i)=>{
    if(i===2)prop('table',(a+b)/2,28.6,2.6,1.15);
    else classRoom(a,b,26.5,32.5,2);
  });
  h(26.5,68.5,91.5);
  // East wing studios and adjacent media bay. Exact room assignments
  // within this group are approximate. Room numbers are from DKU.
  v(94.5,15.5,32.5);v(117.5,15.5,32.5);
  row(15.5,26.5,[94.5,105.5,117.5],true,(a,b,i)=>{
    if(i)classRoom(a,b,15.5,26.5,4,'desk');
    else{
      prop('screen',100,16,3.5,.24);
      for(const x of [96.4,103.6])for(const y of [19.7,23.6])prop('study',x,y,2.6,1.15,90);
      prop('printer',100,25.8,2.4,.9,180);
    }
  });
  h(26.5,94.5,117.5);
  row(26.5,32.5,[94.5,99,108,117.5],false,(a,b,i)=>{
    if(i===0)prop('table',96.75,28.2,2.3,1.1);
    if(i===1){
      photoStudio(p);
      prop('desk',99.7,29.45,4.8,.9,-90);
      prop('exhibit',107.3,29.35,3.5,.8,90);
    }
    if(i===2)classRoom(a,b,26.5,32.5,2);
  });
  mark(103.5,29.8,'IB 1031 · 照片打印','IB 1031 · Photo printing');
  mark(111.5,17,'IB 1042 · 媒体艺术机房','IB 1042 · Media arts lab');
  prop('printer',61.6,20.5,1.8,.74,-90);
  mark(63.2,20.5,'东廊打印区','East hallway print station');
  (f.headerPositions??=[])[f.poi.length-1]=[63.2,20.5,Math.PI/2,2.39];
  prop('exhibit',60,33.55,2,.82,90);
  // Storage and delivery volume, represented by the public-facing envelope.
  h(15.5,120,131,[125]);v(120,7,15.5);v(131,7,35.5);
  prop('cabinet',125.5,8,8,1.3);
  h(25,120,131,[123,128]);
  prop('cabinet',125.5,34.6,8,1.12,180);
  f.blocks.push([131,7,142,35.5]);
  for(const y of [12.25,28.6]){
    p.trim(130.85,y,1.18,.1,2.1,2.36,slate);
    for(const d of [-.51,.51])p.trim(130.77,y+d,1.14,.07,.97,2.27,steel);
  }
  return f;
}

function eastCore(p,level){
  const {h,v,prop,trim,mark,row}=p;
  // The service bar leaves two independent east-west circulation paths.
  // Side walls stop short of the bright common room at the east end.
  const edges=[72,82,90,96,103,111,119];
  row(17.2,23.6,edges,true,(a,b,i)=>{
    if(i===2){
      prop('printer',(a+b)/2,22.65,2.12,1,180);
      mark((a+b)/2,20.9,'文印区','Print area');
    }else{
      prop(i===0?'cabinet':'counter',(a+b)/2,22.6,b-a-1.8,1.12,180);
    }
  },'solid');
  v(72,17.2,23.6);v(119,17.2,23.6);h(23.6,72,119);
  // West/east glazed break areas with blue mosaic splashbacks, white
  // counters and bar stools, following the published interior photograph.
  for(const [x,y,dir] of [[4.9,26.25,-1],[139.4,20.6,1]]){
    const wall=x-dir*2.28;
    v(wall,y-4,y+4);
    trim(wall+dir*.15,y,1.54,.07,7.9,1.85,0x2e5781);
    for(let i=0;i<7;i++)
      trim(wall+dir*.205,y,.95+.2*i,.05,7.85,.035,0x698fa6);
    prop('counter',wall+dir*.57,y,7.3,.67,-90*dir);
    prop('table',x+dir*.45,y,5.9,1.03,-90*dir);
    for(let i=-2;i<=2;i++)prop('seat',x+dir*1.48,y+i*1.12,.66,.61,90*dir);
  }
  mark(141.3,16.15,'东翼窗边休息区','East window lounge');
  mark(4.25,21.2,'西翼窗边休息区','West window lounge');
  prop('printer',27.4,27.1,1.7,.78,90);
  prop('printer',133.45,21,1.7,.78,90);
  prop('counter',133.45,18.4,2.4,.82,90);
  if(level===3)mark(132.12,21,'东翼文印点','East print station');
}

function westUpper(p,level){
  const {h,v,prop,mark,row,offices,classRoom}=p;
  // Perimeter offices frame two courts of shared workstations.
  offices(7.5,12,[7,12.3,17.5,22.7,27.9,33.1,38.2,43],false);
  offices(15.5,20.4,[12.3,17.8,22.6,27.8],true);
  v(27.8,15.5,20.4);h(20.4,12.3,27.8);
  v(30.4,15.5,20.4);v(40.1,15.5,20.4);
  h(15.5,30.4,40.1,[34]);h(20.4,30.4,40.1,[34]);
  if(level===3){
    prop('table',6.1,10,3,1.2,-90);
    prop('screen',2.4,10,3,.23,-90);
    mark(5.8,13.25,'IB 3001 · 教学演示与会议','IB 3001 · Teaching demo');
    mark(24.95,17.5,'IB 3017 · 教学咨询','IB 3017 · Consultation');
    mark(30,13.45,'教学发展中心','Teaching and Learning');
  }else{
    prop('table',8.8,18,3.4,1.38,-90);
    mark(11,18,'IB 2026 · 会议室','IB 2026 · Meeting room');
  }
  h(22.9,9,40,[11.3,19,25.9,30.5,38]);
  h(29.6,9,40,[11.3,19,25.9,30.5,38]);
  for(const x of [9,14.5,24,28.2,40])v(x,22.9,29.6);
  prop('cabinet',11.75,26.2,3.3,1.8);
  prop('cabinet',34.25,25.9,6.3,3.7);
  if(level===2)classRoom(14.5,24,22.9,29.6,2);
  else prop('counter',19.3,26.2,4,1.32);
  if(level===2){
    prop('table',9.5,36.5,3.3,1.42,-90);
    v(12.3,32,44.5);
    h(32,12.3,22,[14]);
    v(22,32,44.5);
    classRoom(12.3,22,32,44.5,4);
    mark(17,33.5,'西翼研讨室','West seminar room');
    offices(32,36.7,[22,27.2,32.5,37.75,43],false);
    offices(40,44.5,[22,27.2,32.5,37.75,43],true);
  }else{
    offices(32,36.7,[7,12.3,17.5,22.7,27.9,33.1,38.2,43],false);
    offices(40,44.5,[7,12.3,17.5,22.7,27.9,33.1,38.2,43],true);
    for(const x of [12.3,22.7,33.1])prop('desk',x,38.35,3.55,.86);
  }
}

function labs(p,a,b,y0,y1,columns){
  const {f,prop,trim}=p;
  const pitch=(b-a)/columns,y=(y0+y1)/2;
  // Graphite worktops, suspended service shelves, white frames and a mobile
  // pedestal under the bench follow the published interior photograph.
  trim((a+b)/2,y,.007,b-a-.22,y1-y0-.22,.012,0x9aabba,0,1);
  trim((a+b)/2,y,f.h-.24,b-a-.12,y1-y0-.12,.088,0xe8eaed);
  for(let j=0;j<columns;j++){
    const x=a+(j+.5)*pitch;
    for(const side of [-1,1]){
      const z=y+side*2.15,drawer=z+side*.84,face=j%2?-1:1;
      f.customProps.push(f.props.length);
      prop('lab',x,z,3.4,1.24,90);
      trim(x,z,.882,1.24,3.4,.062,0x2c3944);
      trim(x,z,.813,1.18,3.31,.073,white);
      for(const s of [-1,1])for(const t of [-1,1])
        trim(x+s*.554,z+t*1.586,.398,.058,.067,.796,white);
      for(const t of [-1,0,1])trim(x,z+t*1.589,1.502,.067,.078,1.214,white);
      for(const h of [1.428,1.77])trim(x,z,h,.433,3.28,.038,0x3f515e);
      trim(x,z,2.1,.059,3.221,.06,white);
      trim(x,z,1.291,.14,3.22,.111,0xbfc9cf,0,5);
      trim(x+face*.18,drawer,.397,.74,.644,.671,0xe6e8e8);
      trim(x+face*.18,drawer,.057,.635,.545,.088,slate);
      for(let k=0;k<3;k++)
        trim(x+face*.564,drawer,.238+k*.193,.031,.168,.024,0x6e8293,0,5);
      trim(x,z,f.h-.303,1.37,.648,.102,0xb9c3c9);
      trim(x,z,f.h-.358,1.31,.59,.034,0xfafdff,0,4);
      // Alternating display modules and closed instrument cases stay on
      // the benches. Keep the open route between their ends unobstructed.
      const px=x+face*.382,py=z-side*.86;
      trim(px,py,.945,.387,.596,.064,steel);
      if((j+side+(y>20?1:0))%2){
        trim(px,py,1.131,.311,.512,.333,0xc8d2d5);
        trim(px+face*.163,py+.075,1.166,.028,.281,.16,0x235274,0,4);
        trim(px+face*.163,py-.151,1.113,.029,.035,.039,0xf2b260,0,4);
      }else{
        trim(px,py,1.072,.36,.557,.205,0x466477);
        trim(px,py,1.176,.369,.568,.047,0xc1d5d8);
        trim(px+face*.182,py,1.077,.045,.17,.04,steel,0,5);
      }
      trim(x,z+side*1.19,1.553,.351,.56,.205,0x9cbbc6);
    }
    trim(x,y,f.h-.286,.57,.57,.104,slate);
  }
}

function above(level){
  const second=level===2;
  const p=second?plan(2,'办公、教学与创新空间','Offices, teaching and innovation'):
    plan(3,'教学发展与研究空间','Teaching and research');
  const {f,h,v,prop,mark,row,offices,classRoom}=p;
  foyer(p,level);westUpper(p,level);westWindows(p,level);eastCore(p,level);
  if(second){
    row(1,14.5,[61,70.5,79.5,87.5,97,108.5,117.5,130,143],false,(a,b,i)=>{
      if(i===3)prop('table',(a+b)/2,6.9,5.75,2.2,90);
      else if(i===5)classRoom(a,b,1,14.5,5);
      else labs(p,a,b,1,14.5,i<5?2:3);
    });
    row(26.5,39.5,[68,72.7,89,102.5,121.5,143],true,(a,b,i)=>{
      if(i===0)prop('table',70.35,33.7,3.7,1.34,90);
      if(i===1||i===2)classRoom(a,b,26.5,39.5,5,i===2?'desk':'study');
      if(i>=3)labs(p,a,b,26.5,39.5,4);
    });
    v(68,26.5,39.5);
    mark(96,28.25,'IB 2049 · 计算与设计','IB 2049 · Computation and Design');
    mark(116,25.05,'IB 2063 · 认知与感知研究','IB 2063 · CPA Lab');
    mark(112.9,13.95,'东翼教室','East classroom');
    mark(80,28.15,'南侧教学区','South classroom');
  }else{
    // North-west corner of east wing becomes a suite of offices in 3F.
    offices(1,5.8,[61,66.2,71.4,76.6,81.8,87,92],false);
    offices(9.5,14.5,[66,71,76,81],true);
    h(14.5,66,92,[89.5]);v(66,9.5,14.5);v(81,9.5,14.5);
    prop('table',86.4,11.25,4.4,1.45);
    mark(86.4,13.35,'东翼研讨区','East seminar area');
    v(92,1,14.5);
    row(1,14.5,[92,103,114.5,124.8,132.7,143],false,(a,b,i)=>labs(p,a,b,1,14.5,i===3?1:2));
    offices(26.5,31.8,[66,71.25,76.5,82],true);
    offices(34.8,39.5,[61,66.25,71.5,76.75,82],true);
    h(31.8,66,82);v(66,26.5,31.8);v(82,26.5,39.5);
    row(26.5,39.5,[82,92,102.5,121.5,143],true,(a,b,i)=>{
      if(i<2)classRoom(a,b,26.5,39.5,4);
      else labs(p,a,b,26.5,39.5,4);
    });
    mark(87,28.1,'南侧教室','South classroom');
    mark(98,15.85,'北侧研究区','North research wing');
    mark(111.5,25,'南侧研究区','South research wing');
  }
  return f;
}
function digitalStudio(f,trim,plate){
  // The centre aisle doubles as a motion-capture zone. Suspend the equipment
  // above head height and keep the original IB 2049 waypoint at the entrance.
  const x=95.75,y=33.2;
  f.omitSigns.push(f.poi.length);
  f.poi.push([x,y,'IB 2049 · 动捕与虚拟现实','IB 2049 · Motion capture & VR']);
  for(const s of [-1,1]){
    trim(x+s*1.06,y,.021,.051,5.761,.008,0x68dee1,0,4);
    trim(x,y+s*2.86,.021,2.17,.048,.008,0x68dee1,0,4);
    trim(x+s*1.153,y,3.824,.076,6.91,.095,slate);
    trim(x,y+s*3.417,3.824,2.267,.094,.095,slate);
    for(const t of [-1,1]){
      const a=x+s*1.153,b=y+t*3.417;
      trim(a,b,4.256,.051,.051,.887,steel);
      trim(a,b,3.694,.104,.104,.19,slate);
      trim(a,b,3.557,.229,.263,.174,0x212c36,-s*t*.24);
      trim(a-s*.041,b-t*.14,3.533,.111,.09,.101,0x437899,0,5);
      trim(a+s*.044,b-t*.139,3.588,.03,.034,.03,0x56eade,0,4);
    }
  }
  // Headsets rest on selected digital desks, beside the displays.
  for(const [kind,a,b,w] of f.props){
    if(kind!=='desk'||a<89||a>102.5||b<26.5||b>39.5)continue;
    const u=a-w*.5+.133,v=b-.051;
    trim(u,v,.852,.198,.151,.14,0xf3f4f1);
    trim(u,v+.077,.856,.187,.038,.101,0x202e37);
    trim(u,v-.083,.941,.041,.247,.036,0xf2f7f7);
  }
  trim(102.389,y,1.716,.064,3.44,1.79,slate);
  trim(102.344,y,1.716,3.33,.039,1.679,0x376c79,Math.PI/2,9);
  plate(102.363,y,2.96,3.374,'数字工作室 · IB 2049','Digital Studio · IB 2049',Math.PI/2);
}

// Reuse the existing table bounds. Narrow rooms use two rows of chairs
// tucked under the desk; retain a route around each end.
function meetingTables(f,trim){
  for(const [i,[kind,x,y,w,d,deg]] of f.props.entries()){
    const demo=kind==='counter'&&x===19.3&&y===26.2;
    if(!demo&&(kind!=='table'||w<3||d<1.2||d>2))continue;
    f.customProps.push(i);
    const r=deg*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const part=(a,b,z,u,v,h,color,role=0)=>trim(x+c*a-s*b,y+s*a+c*b,z,u,v,h,color,r,role);
    const n=Math.max(2,Math.floor(w/1.038));
    part(0,0,.749,w,d-.58,.076,0xd9ba96,3);
    part(0,0,.792,w*.39,.089,.019,0x465567);
    for(const side of [-1,1]){
      part(w*.411*side,0,.358,.059,d-.61,.716,slate);
      for(let j=0;j<n;j++){
        const a=w*((j+.5)/n-.5),b=side*(d*.5-.216);
        part(a,b,.218,.064,.069,.438,slate);
        part(a,b,.424,.442,.381,.08,0x455664);
        part(a,b+side*.177,.679,.449,.073,.518,0x32526e);
      }
    }
    part(0,0,3.544,w*.788,.148,.08,0xd8dde1);
    part(0,0,3.491,w*.764,.116,.031,0xfff5da,4);
    for(const side of [-1,1])part(side*w*.274,0,(f.h+3.581)/2,.025,.025,f.h-3.581,slate);
    if(demo){
      part(-.64,.202,.811,.47,.32,.033,steel);
      part(-.64,.079,.951,.473,.031,.298,slate);
      part(-.64,.099,.96,.438,.012,.257,slate,9);
    }
  }
}

// Additive room index. Room numbers come from DKU pages (docs/ib119.md).
// Door positions reflect the existing plan and are not surveyed coordinates.
function details(f,level){
  const trim=(...r)=>f.extra.push(r);
  const signs=f.signs??=[];
  const plate=(x,y,z,w,cn,en,angle=0)=>signs.push([x,y,z,w,[cn,en],angle]);
  function room(x,y,code,cn,en,doorX,doorY,angle=0){
    f.omitSigns.push(f.poi.length);
    f.poi.push([x,y,'IB '+code+' · '+cn,'IB '+code+' · '+en]);
    plate(doorX,doorY,2.59,1.78,'IB '+code+' · '+cn,'IB '+code+' · '+en,angle);
    // Supports meet the door frame, not the centre of the walking lane.
    const dx=Math.cos(angle),dy=Math.sin(angle);
    for(const s of [-1,1])
      trim(doorX+dx*s,doorY+dy*s,1.385,.072,.075,2.77,0x546d79);
  }
  const tone=[0x1d6596,0x217978,0xa06741][level-1];
  const id='IB 0'+level;
  // A physical directory on the lift, plus a floor code on the atrium wall.
  for(const [x,y,kind] of f.cores){
    if(kind!=='lift')continue;
    trim(x,y-.78,3.51,2.33,.054,.735,tone);
    plate(x,y-.708,3.51,1.79,id+' · 创新楼',id+' · Innovation');
    for(const e of [-1,1])trim(x+e*.976,y-.785,1.174,.043,.044,2.334,steel,0,5);
  }
  plate(43.631,22.98,3.106,2.13,id+' · 创新楼',id+' · Innovation',-Math.PI/2);
  for(const sign of [-1,1])trim(43.603,22.98+sign*1.144,3.106,.066,.072,.462,tone);
  // Keep the view into the atrium and the two bridge landings clear.
  const corridors=level===1?[[65,120,13.83],[16,40,33.95]]:
    [[62,137,15.79],[68,137,25.09],[7,41,13.72],[8,40,31.11]];
  for(const [a,b,y] of corridors){
    const x=(a+b)/2;
    trim(x,y,.006,b-a,.067,.01,tone);
    trim(x,y+.114,.006,b-a,.026,.01,steel);
    for(let u=a+1;u<b-1;u+=7.5){
      trim(u,y,.011,.065,.426,.009,tone);
      trim(u,y,f.h-.267,1.92,.106,.057,0xfff4da,0,4);
    }
  }
  if(level===1){
    room(13.67,38.69,'1010','研讨教室','Seminar',13.55,35.49);
    room(27,38.72,'1011','研讨教室','Seminar',30.45,35.49);
    room(36,38.71,'1012','研讨教室','Seminar',33.55,35.49);
    room(81,29.66,'1050','研讨教室','Seminar',83.95,32.5);
    // A proof strip along the media corridor, between the two portals.
    for(let i=0;i<5;i++){
      const x=100.36+i*1.14;
      trim(x,32.6,1.562,.991,.059,1.189,0xeae8e0);
      trim(x,32.644,1.6,.828,.041,.937,[0x20435b,0x935635,0x35574a,0xaa6640,0x3a5377][i],0,8);
      trim(x,32.64,.86,.421,.033,.092,steel);
    }
    plate(102.64,32.61,2.549,2.976,'影像作品 · 照片打印','Photo printing · Proofs');
  }else if(level===2){
    room(80.83,35.43,'2050','讲座教室','Seminar',87.45,26.5);
    f.omitSigns.push(f.poi.length);
    f.poi.push([132.1,21,'东翼文印点','East print station']);
    digitalStudio(f,trim,plate);
  }else{
    room(20.04,17.347,'3018','教学发展中心','CTL office',21.05,15.5);
    room(15.11,17.353,'3019','教学发展中心','CTL office',13.85,15.5);
    room(19.28,24.18,'3043','会议室','Meeting room',19,22.9);
    room(83.28,11.5,'3069','会议室','Meeting room',89.5,14.5);
    for(const [x,code] of [[22.7,'3A09'],[33.1,'3A10']]){
      f.omitSigns.push(f.poi.length);
      f.poi.push([x,37.39,'IB '+code+' · 教学发展工位','IB '+code+' · CTL desk']);
      plate(x,38.72,1.595,1.18,'IB '+code,'IB '+code);
      trim(x,38.737,1.1277,.066,.065,.722,steel);
      for(const s of [-1,1])trim(x+s*1.718,38.35,.999,.061,.821,.446,0x99aebc);
    }
  }
  meetingTables(f,trim);
  return f;
}

export const ib119={
  id:'innovation-building',name:['创新楼','Innovation Building'],code:'IB',
  floors:[first(),above(2),above(3)].map((f,i)=>details(f,i+1))
};
