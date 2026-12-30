// x, z in metres; station facings are in the same convention as the
// room builder. Physical contacts and geometry share the same anchors.
const pi=Math.PI,half=pi/2;
const postColumns=[[-6.52,4.28],[6.52,4.28],[-6.52,17.32],[6.52,17.32],
 [-8.53,7.77],[-8.53,13.83],[8.53,7.77],[8.53,13.83],[-3.58,19.37],[3.58,19.37]];
const benchesA=[[-5.71,7.69,half],[5.71,7.69,-half],[-5.71,13.91,half],[5.71,13.91,-half]];
const basin=[.83,12.3];
// These four discs are the kelp planters. plans102 replaces blocks with
// all current contacts at startup, including the 4.86 m glazing panels.
// Do not infer planter radii from the width of those panels.
const kelpPlanters=[[-8.8,7.86,.78],[8.92,15.94,.81],[4.48,21.05,.72],[-4.98,20.78,.64]];
const dRise=z=>Math.min(3.5,Math.max(0,(z-4)*.35));
// Every stair box is sampled at the centre of its 50 cm tread.
const towerLevels=(x,z)=>Math.abs(x)>5.55&&z>=4&&z<14?dRise(4.25+Math.floor((z-4)*2)*.5):z>=14?3.5:0;
export const atriums={
 A:{
   name:['银杏树下的四翼邮局','Four wings around a ginkgo'],ceiling:10.2,
   spawn:[0,3.45,0],exit:[0,.08,pi],
   floor:[[0,10.8,17.6,17.6],[0,1.36,6,2.72],[-11.4,10.8,7.2,6],[11.4,10.8,7.2,6],[0,21.35,7,5.5]],
   blocks:[[0,10.8,2.53],[-12.4,10.8,1.56,4.38],[12,10.8,1.68,4.04],[0,22.34,5.9,1.13],
     [1.94,20.71,.375],...postColumns.map(([x,z])=>[x,z,.342]),...benchesA.map(([x,z])=>[x,z,.99,2.03])],
   contacts:[
     [0,10.8,2.556],[0,8.56,1.85,.82],[-12.4,10.8,1.52,3.85,0,1.52],
     [12,10.8,1.70,4.01,0,1.42],[0,22.34,5.12,1.20,0,1.51],
     ...postColumns.map(([x,z])=>[x,z,.327]),
     ...benchesA.map(([x,z,a])=>[x,z,1.866,.695,a,1.13]),
     // The inward faces of the mail slots and window ledges.
     ...[-1,1].flatMap(f=>[[14.91*f,10.8,.18,6],[2.91*f,1,.18,2],[3.41*f,21.85,.18,4.5],
       ...[7.94,13.66].map(z=>[11.9*f,z,6.19,.291,0,1.02]),
       ...[-1,1].flatMap(g=>[[8.71*f,10.8+g*5.9,.18,5.8],
         [(g>0?6.15:5.9)*f,10.8+g*8.71,g>0?5.3:5.8,.18]])])
   ],
   points:{guest:[-3.1,6.36,.72],left:[-12.4,10.8,half],right:[12,10.8,-half],talk:[1.94,20.71,-.38],back:[0,8.49,0]},
 },
 B:{
   name:['环游珊瑚水柱','Orbit the coral cylinder'],ceiling:9.3,
   spawn:[0,3.24,-.12],exit:[0,.265,pi],
   floor:[[0,12,11.76]],
   blocks:[[...basin,2.55],[6.48,6.47,2.41,1.29,-2.33],[.6,20.81,2.22,1.22],[-5,6.4,.385],[-8.61,13.94,2.08],
     ...kelpPlanters],
   // The outer glazing is faceted. Its continuous sill lies 33 cm inside
   // the pane, with two separate doorposts at the entrance.
   contacts:[...Array.from({length:16},(_,i)=>{
     const a=i*pi/8;return [11.849*Math.sin(a),12+11.849*Math.cos(a),4.86,.348,-a,.63];
   }),[-1.698,.255,.136],[1.698,.255,.136],[-.987,23.613,.08],[2.187,23.613,.08],
   [...basin,2.55],[6.48,6.47,2.38,1.28,-2.33,1.52],[.6,20.81,2.18,1.19],[-8.61,13.94,2.05],
   ...kelpPlanters],
   points:{guest:[2.75,8.3,-.68],left:[6.48,6.47,-2.33],right:[.6,20.81,0],talk:[-5,6.4,2.32],back:[-7.03,13.94,half]},
 },
 D:{
   name:['双梯机械井','The twin stairwells'],ceiling:16,
   spawn:[.52,2.65,-.19],exit:[0,.08,pi],
   floor:[[0,10,20,20]],
   blocks:[[0,9.63,3.42],[-5.55,8.94,.26,10.73],[5.55,8.94,.26,10.73],[0,14,11.19,.39],
      [-3.23,4.78,1.95,1.13],[5.74,18.47,2.65,1.31],[-3.28,17.24,.385],[-.5,19.42,4.77,.91]],
   contacts:[[0,9.63,3.42],[-5.55,9,.25,10.24],[5.55,9,.25,10.24],[0,14,11.19,.39],
      [-3.23,4.78,1.87,1.12],[5.74,18.47,2.57,1.28],[-.5,19.375,4.77,1.02],
      ...[-1,1].flatMap(f=>[[f*5.55,4,.161],[f*5.55,14,.161],[f*5.55,9,.161],
        [f*5.68,.111,7.5,.23],[f*5.68,19.89,7.5,.23],[f*9.92,10,.16,20]])],
   points:{guest:[3.37,5.9,-.64],left:[-3.23,4.78,0],right:[5.74,18.47,0],talk:[-3.28,17.24,.27],back:[-.5,19.42,0]},
   // Keep the tread profile for shoe probes and crossing checks. Rails
   // follow the stringer. The pelvis and lens follow it as well.
   strideLevel:(x,z)=>Math.abs(x)>5.55&&z>3.5&&z<14.5?dRise(z):undefined,
   height:towerLevels
 }
};


// All builders share their primitive atlas and one shader program. The
// passages, stair nosings and interaction stations use the walk model above.
export function buildAtrium(t){
  if(t.id==='A')buildPost(t);
  else if(t.id==='B')buildReef(t);
  else if(t.id==='D')buildBelfry(t);
}

function buildPost(t){
  const {plan,pi,half,tau,bronze,gold,ink,oak,cream,teal,hot,rand,pick,sides,at,box,ball,tube,cone,leaf,hoop,lit,bar,titleplate,envelope,cup,counter,book,pane,drops}=t;
  const green=0x1c4841,warm=0xbc7748,sage=0x437363,dark=0x532e20,ceiling=plan.ceiling;
  const C=10.8;
  // Cross plan. West handles returns, east the light table, north the
  // night desk. Each annex is lower than the central lantern.
  box(0xb0794a,0,-.187,C,17.6,.374,17.6);
  box(0x51332d,0,ceiling+.14,C,17.89,.28,17.87);
  for(const f of sides){
    box(0x845130,11.9*f,-.142,C,6.2,.284,6);
    box(0x563328,11.956*f,4.251,C,6.633,.317,6.412);
  }
  box(0x906044,0,-.15,1,6,.30,2);
  box(0x906044,0,-.15,21.85,7,.30,4.5);
  box(oak,0,4.227,1,6.31,.366,2.3);box(oak,0,4.22,21.882,7.29,.356,4.61);
  function lamp(x,y,z,top=4.04,r=.271){
    tube(bronze,x,(y+top)/2,z,.032,top-y,.032);
    cone(bronze,x,y+.154,z,r*1.61,.271,r*1.61);
    ball(lit(0xffdc8a),x,y-.067,z,r*1.26,r*1.02,r*1.26);
    hoop(gold,x,y,z,r*.71,0,half);
  }
  function cabinets(halfWidth,rows=5){
    const w=halfWidth*2,n=Math.round(w/.974),step=w/n;
    box(green,0,2.034,.062,w,4.128,.155);
    box(oak,0,.159,-.046,w,.319,.14);
    box(bronze,0,rows*.522+.396,-.08,w,.095,.181);
    for(let i=0;i<n;i++)for(let h=0;h<rows;h++){
      const x=step*(i+.5)-halfWidth,y=.613+h*.522;
      box(pick([0x296052,0x296559,0x367063,0x214d43]),x,y,-.046,step-.023,.5,.111);
      box(bronze,x,y+.103,-.118,.574*step,.042,.042);
      box(cream,x-.05,y-.107,-.115,.236*step,.095,.033);
      box(gold,x+.19,y-.113,-.15,.084,.056,.075);
      if(rand()>.91)envelope(x,y+.114,-.157,cream);
    }
  }
  // Short ends of the wings are mail racks; the two sides open onto
  // amber glazing, with high clerestory all around the grand court.
  for(const f of sides){
    at(15*f,0,C,-half*f,()=>cabinets(3));
    for(const a of sides){
      const z=a<0?7.8:13.8,ry=a<0?pi:0;
      at(11.9*f,0,z,ry,()=>{
        box(oak,0,2.034,.063,6.24,4.139,.15);pane('amber',0,2.4,-.042,5.985,2.938);
        for(let i=-2;i<=2;i++)box(bronze,i,2.404,-.073,.076,3.084,.11);
        box(oak,0,.917,-.146,6.1,.125,.29);
      });
    }
    at(f*3,0,1,-f*half,()=>cabinets(1));at(f*3.5,0,21.85,-f*half,()=>cabinets(2.25));
    for(let z of [5.6,9.02,12.58,16.0])lamp(f*4.213,3.88,z,9.91,.471);
    for(let z of [9.52,12.08])lamp(f*11.86,2.51,z);
    for(let z of [7.69,13.91])box(gold,f*10.86,.01,z,7.93,.012,.048);
  }
  box(dark,0,2,-.072,6.21,4.157,.147);
  at(0,0,24.1,0,()=>cabinets(3.5));
  for(const [x,z,ry,opening,label,wing,desk] of [
    [0,19.6,0,3.5,'夜 班 收 件 窗','NORTH','NIGHT COLLECTION'],
    [8.8,C,-half,3,'透 光 台','EAST','LIGHT BOX'],
    [0,2,pi,3,'来信处   /   出口','SOUTH','ARRIVALS   /   EXIT'],
    [-8.8,C,half,3,'退 信 处','WEST','RETURNS']
  ])at(x,0,z,ry,()=>{
    for(let f of sides)at(f*(8.8+opening)*.5,0,0,0,()=>cabinets((8.8-opening)/2,6));
    box(0xa16a45,0,6.999,.117,17.923,6.044,.234);
    box(dark,0,3.955,-.554,17.61,.384,1.587);
    box(gold,0,3.811,-1.37,17.571,.047,.045);
    box(sage,0,4.193,-.588,17.67,.113,1.576);
    pane('amber',0,7.108,-.043,17.612,5.692);
    for(let i=-6;i<=6;i++)box(dark,i*1.412,7.096,-.111,.123,5.893,.18);
    box(dark,0,7.113,-.123,17.634,.144,.195);
    for(let i=0;i<40;i++)box(bronze,-8.658+i*.444,4.764,-1.31,.041,1.166,.042);
    box(bronze,0,5.297,-1.31,17.55,.092,.093);
    titleplate(t.en?desk:label,t.en?wing+' WING':wing+'   /   '+desk,0,3.439,-.121,3.251,.772,0,'#193934','#ffe49f');
    for(let f of sides)box(bronze,f*1.384,3.798,-.084,.042,.761,.041);
  });
  for(const [x,z] of postColumns){
    tube(green,x,1.866,z,.38,3.732,.38);
    tube(bronze,x,.219,z,.653,.438,.653);
    tube(bronze,x,3.459,z,.65,.337,.65);
    tube(gold,x,.511,z,.475,.095,.475);
    cone(sage,x,3.659,z,.793,.652,.793);
  }
  // Radial clerestory light, brass air pipes and cut leaves are all
  // mounted above head height, preserving the view into each wing.
  for(let i=0;i<24;i++){
    const a=i*tau/24,x=Math.sin(a),z=Math.cos(a);
    bar(i%2?bronze:dark,x*1.14,9.972,C+z*1.14,x*8.71,8.722,C+z*8.71,.143);
    if(i%3===0){
      bar(bronze,0,5.93,C,x*6.9,7.07,C+z*6.9,.147);
      bar(bronze,x*6.9,7.07,C+z*6.9,x*7.099,4.274,C+z*7.099,.146);
      ball(gold,x*6.9,7.07,C+z*6.9,.263,.263,.263);
    }
  }
  tube(lit(cream),0,10.068,C,11.91,.077,11.91);
  for(let r of [1.48,3.4,5.2])hoop(bronze,0,9.76-r*.11,C,r,0,half);
  for(let [x,z,ry] of benchesA)at(x,0,z,ry,()=>{
    for(let f of sides)box(dark,.698*f,.234,0,.077,.478,.637);
    for(let k=0;k<4;k++)box(warm,0,.493,.143*k-.196,1.863,.087,.124);
    for(let k=0;k<3;k++)box(oak,0,.711+.17*k,.274,1.85,.126,.091);
    for(let f of sides)box(bronze,f*.741,.662,.306,.079,.853,.083);
  });
  for(let i=0;i<60;i++){
    const a=i*pi/30;
    box(i%5===0?green:gold,3.762*Math.sin(a),.012,C+3.762*Math.cos(a),.096,.018,i%5===0?.461:.24,-a);
  }
  // Freestanding trunk, roots, branch forks and letter chute.
  tube(green,0,.288,C,5.061,.576,5.061);
  tube(bronze,0,.563,C,5.112,.104,5.112);
  tube(oak,0,.616,C,4.886,.083,4.886);
  for(let k=0;k<7;k++){
    const a=k*tau/7;
    bar(k%2?dark:oak,Math.sin(a)*1.81,.592,C+Math.cos(a)*1.81,Math.sin(a)*.18,2.2,C+Math.cos(a)*.18,.37);
  }
  cone(dark,0,3.113,C,1.346,5.93,1.346);
  for(let k=0;k<24;k++){
    const a=2.4*k,r=1.28+rand()*4.49;
    const u=Math.sin(a)*r,v=Math.cos(a)*r,h=4.1+rand()*2.37+.15*(5-r),m=.58+rand()*.12;
    bar(k%2?oak:dark,0,2.263+rand(),C,u*m,h-.616,C+v*m,.202);
    bar(oak,u*m,h-.616,C+v*m,u,h,C+v,.101);
    if(k%3===0)bar(dark,u*m,h-.646,C+v*m,u-.413,h+.189,C+v+.511,.086);
    for(let i=0;i<15;i++){
      const color=pick([0xffdc59,0xfcbd29,0xfcb628,0xf59d2e,0xce7a19,0xffda68]);
      leaf(color,u+rand()*1.94-.97,h+rand()*1.05-.525,C+v+rand()*1.79-.895,1.53,.745,1.3,a,rand()-.5);
    }
    if(k%3===1){
      const y=2.692+rand()*.59;
      bar(bronze,u,y,C+v,u,h,C+v,.009);
      envelope(u,y,C+v,cream,a);
    }
  }
  at(0,0,8.49,0,()=>{
    box(green,0,1.467,.195,1.729,1.979,.495);
    box(bronze,0,2.404,.163,1.85,.124,.595);
    titleplate(t.en?t.title:t.cn,'A   /   '+(t.en?'GINKGO CHUTE':t.title),0,1.904,-.117,1.681,.659);
    box(gold,0,1.179,-.119,1.18,.27,.203);box(ink,0,1.182,-.236,.972,.087,.041);
    envelope(.14,1.085,-.334);
  });
  for(let k=0;k<170;k++){
    const a=rand()*tau,r=2.36+rand()*5.311;
    leaf(pick([gold,hot,0xc68a3c]),Math.sin(a)*r,.018,C+Math.cos(a)*r,.2,.024,.091,a*3);
  }
  at(-12.4,0,C,half,()=>{
    counter(0,0,3.79,1.445);
    for(const f of sides){
      box(green,f*1.24,1.251,.13,1.253,.482,.765);
      for(let k=0;k<8;k++)envelope(f*1.24+(k-4)*.101,1.617,.141,cream,rand()*.43);
    }
    box(green,0,1.093,0,1.164,.139,.756);
    envelope(0,1.284,0);titleplate(t.en?'RETURNS   /   07':'退 件   /   07','RETURN TO SENDER',0,.584,-.741,1.61,.551);
  });
  at(12,0,C,-half,()=>{
    counter(0,0,3.942,1.633);
    box(bronze,0,1.533,.154,1.682,1.047,.133);box(lit(cream),0,1.533,.071,1.54,.918,.061);
    for(let f of sides){
      leaf(0xe69418,.166*f,1.523,-.013,.346,.494,.054,0,-.565*f);
      book(1.34*f,1.047,0,teal,.11*f);
    }
    cup(-1.339,1.13,-.209);titleplate(t.en?'LIGHT BOX':'透 光 台',t.en?'HOLD TO LIGHT':'LIGHT BOX',0,.584,-.842,1.548,.574);
  });
  counter(0,22.34,5.06,1.122,green);
  for(let x of [-2.04,-1.348,-.7,.95,2.11]){
    const n=Math.floor(rand()*6)+1;
    for(let k=0;k<n;k++)book(x,1.046+.085*k,22.326,k%2?bronze:teal,rand()*.209);
  }
  titleplate(t.en?t.person:'老 邵',(t.en?'COLLECTION':t.person)+'   /   04',0,.59,21.743,1.387,.523);
  lamp(0,2.686,22.34,4.079,.463);
  drops(gold,146);
}


function buildReef(t){
  const {plan,tau,pi,half,ink,bronze,gold,cream,teal,cool,rand,pick,at,part,box,ball,tube,cone,hoop,leaf,lit,bar,picture,titleplate,counter,pane,drops,fx,sides}=t;
  const frame=0x103953,azur=0x276d86,gasket=0x13576c,ice=0x65ede5,deep=0x0a2443;
  const [X,Z]=basin,H=plan.ceiling;
  // The annulus is centered on the old lake floor while the living
  // column sits off-axis, so each arc exposes a different silhouette.
  tube(0x12344e,0,-.111,12,25,.222,25);
  tube(0x0f6a8c,0,H+.114,12,25,.228,25);
  part('shell',deep,0,H/2,12,24.6,H,24.6);
  function radial(x,z,r,a,fn,y=0){at(x+Math.sin(a)*r,y,z+Math.cos(a)*r,-a,fn);}
  for(let i=0;i<16;i++){
    const a=tau*i/16,w=2*12.012*Math.tan(pi/16);
    radial(0,12,12.009,a,()=>{
      if(i!==8)pane('water',0,4.506,0,w+.039,8.73);
      else{
        box(frame,0,4.62,.084,w,9.26,.164);
        pane('water',0,6.274,-.031,w-.012,5.123);
        for(let f of sides){tube(bronze,f*1.698,1.866,-.253,.243,3.732,.243);box(lit(cool),f*1.698,1.934,-.382,.062,2.716,.042);}
      }
      box(gasket,0,.299,-.16,w+.081,.60,.348);
      box(lit(cool),0,.613,-.263,w+.071,.043,.121);
      box(frame,0,8.607,-.187,w+.151,.359,.456);
      tube(frame,w*.5,4.535,-.022,.156,9.07,.156);
      tube(azur,w*.5,1.106,-.032,.247,2.212,.247);
      box(lit(ice),0,8.401,-.313,w+.103,.033,.072);
    });
    if(i!==8)radial(0,12,11.411,a,()=>{
      const w=2*11.411*Math.tan(pi/16);
      box(azur,0,.041,0,w+.041,.084,.637);
    });
    for(let k=0;k<3;k++){
      const ang=a+tau*k/48;
      radial(0,12,8.05,ang,()=>{
        box(i%2===0?azur:gasket,0,.008,0,1.073,.017,.114);
        box(k===0?lit(ice):azur,0,.014,-.216,.051,.008,k===0?.26:.131);
      });
    }
    // Tangential overhead braces meet the luminous central ring.
    const d=Math.sin(a),e=Math.cos(a);
    bar(azur,d*11.95,8.39,12+e*11.95,X+d*3.3,9.024,Z+e*3.3,.182);
    if(i%2===1){
      bar(bronze,d*9,8.7,12+e*9,d*9,6.247,12+e*9,.035);
      ball(lit(ice),d*9,6.072,12+e*9,.397,.397,.397);
    }
  }
  // Central water column, curved glass panels, double caisson, staghorn
  // coral, schooling fish and kelp. No cameras or real-time cube probes.
  tube(frame,X,.272,Z,5.06,.544,5.06);
  tube(azur,X,.59,Z,4.784,.178,4.784);
  tube(deep,X,.699,Z,4.661,.046,4.661);
  tube(frame,X,8.87,Z,6.772,.77,6.772);
  for(let r of [2.247,2.514,3.09])hoop(lit(ice),X,8.516,Z,r,0,half);
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    radial(X,Z,2.224,a,()=>{
      const width=2*2.224*Math.tan(pi/12);
      const p=picture('reef101',0,4.513,0,width,7.87,pi,(ctx,w,h)=>{
        const tint=ctx.createLinearGradient(0,0,w,0);
        tint.addColorStop(0,'#a0fdfa89');tint.addColorStop(.028,'#cdffff57');
        tint.addColorStop(.14,'#48cfd737');tint.addColorStop(.48,'#13dfe327');
        tint.addColorStop(.97,'#74dbfe52');tint.addColorStop(1,'#81f2ee73');
        ctx.fillStyle=tint;ctx.fillRect(0,0,w,h);
        for(let m=0;m<35;m++){ctx.strokeStyle='#d4fbfa78';ctx.lineWidth=2;ctx.beginPath();ctx.arc(rand()*w,rand()*h,rand()*7+1,0,tau);ctx.stroke();}
      },1);
      p.material.transparent=true;p.material.depthWrite=false;
      box(lit(ice),0,.558,.17,width+.114,.041,.043);
    });
    const x=X+Math.sin(a)*1.083,z=Z+Math.cos(a)*1.073;
    ball(pick([0x416072,0x364862,0x234663]),x,.972,z,1.784,.824,1.076,a,.11);
    const tint=pick([0xef806e,0xe7b352,0x6c9fff,0xe75871,0x179494,0xc971ab]);
    const h=1.65+1.46*rand();
    bar(tint,x,.76,z,x+.119,h,z,.144);
    for(let k=0;k<8;k++){
      const d=rand()*tau,ex=x+.117+Math.sin(d)*(.34+rand()*.34),ez=z+Math.cos(d)*.53;
      const hy=1+(h-1)*rand();
      bar(tint,x+.07,hy,z,ex,hy+.298,ez,.083);
      bar(tint,ex,hy+.298,ez,ex+.017,hy+.694,ez,.065);
      ball(tint,ex+.017,hy+.694,ez,.093,.088,.086);
    }
    for(let n=0;n<4;n++)leaf(pick([0x237e67,0x318a64,0x1d8bb8]),x+.58*Math.sin(a+.23*n),1.416,z+.48*Math.cos(a-.23*n),.309,rand()*1.52+1.106,.129,a,rand()*.6-.312);
  }
  function shoal(x,y,z,angle,len){
    at(x,y,z,angle,()=>{
      const coral=pick([0x66dec7,0x59a6ef,0xffb96a,0x62c6ed,0xdbe4db]);
      ball(coral,0,0,0,.23*len,.342*len,len);
      cone(coral,0,0,len*.501,.451*len,.334*len,.081*len,half,half);
      ball(ink,.104*len,.037*len,-.259*len,.054*len,.049*len,.057*len);
      ball(ink,-.104*len,.037*len,-.259*len,.054*len,.049*len,.057*len);
    });
  }
  fx(0x4000000);
  for(let i=0;i<39;i++){
    const a=rand()*tau,ix=Math.sin(a)*1.168,iz=Math.cos(a)*1.168;
    shoal(X+ix,3.102+rand()*4.718,Z+iz,half-a,.287+rand()*.591);
  }
  for(let i=0;i<69;i++){
    const a=rand()*tau,r=9.3+rand()*1.742;
    shoal(Math.sin(a)*r,3.573+rand()*2.156,12+Math.cos(a)*r,half-a,.21+rand()*.577);
  }
  fx(0);
  // The diver is looking up at the ventral grooves. Every attachment
  // receives the same swimming displacement as the body in the vertex pass.
  fx(0x2000000);
  at(-3.718,4.711,10.944,-.64,()=>{
    ball(0x143d66,0,0,0,7.336,1.867,2.389);
    ball(0x86cfdd,-.648,-.438,-.174,5.723,1.24,2.141);
    for(let k=0;k<14;k++)ball(0x35758a,-2.94+.241*k,-.596,-.574,.082,.668,1.22,0,-.398);
    for(let f of sides){
      ball(0x265886,1.027,-.474,1.743*f,2.289,.239,2.652,.68*f,-.368);
      ball(0x1c5168,4.753,.414,1.06*f,1.39,.229,2.917,f*.736,.296);
      ball(ink,-2.449,-.061,.938*f,.161,.15,.145);
      ball(lit(cream),-2.482,-.045,1.006*f,.047,.05,.045);
    }
    ball(0x153e67,3.087,.071,0,2.971,.778,.841,0,.204);
  });
  fx(0);
  for(const [x,z,r] of kelpPlanters){
    tube(gasket,x,.427,z,r*1.98,.851,r*1.98);
    hoop(ice,x,.822,z,r,0,half);
    for(let k=0;k<9;k++)leaf(pick([teal,0x27757d,0x338795]),x+rand()*.611-.307,1.183,z+rand()*.601-.3,.271,.623+rand()*1.146,.11,rand()*pi,rand()-.5);
  }
  // The pavilion is inverted above a rain basin. Its roof touches the water.
  at(-8.61,0,13.94,half,()=>{
    tube(frame,0,.371,0,4.093,.751,4.093);tube(lit(0x37c7d2),0,.753,0,3.915,.035,3.915);
    at(0,3.734,0,0,()=>{
      box(cream,0,.084,0,3.084,.16,2.318);
      for(let f of sides)for(let k of sides)tube(0xcb965a,1.219*f,1.038,.878*k,.121,1.965,.121);
      for(let i=0;i<6;i++)box(i%2?0x1c6579:0x17516c,0,1.913+i*.141,0,3.786-i*.513,.167,2.73-i*.366);
      ball(gold,0,2.743,0,.297,.309,.296);
      for(const f of sides)bar(gold,f*1.84,1.932,-1.36,0,2.784,-.235,.061);
    },pi);
    titleplate(t.en?'PAVILION REFLECTION':'水 下 的 凉 亭','BELOW THE LAKE',0,1.229,-1.61,1.87,.498,0,'#0d3153','#a7fff6');
  });
  at(6.48,0,6.47,-2.33,()=>{
    counter(0,0,2.32,1.204,gasket);
    tube(cream,0,1.237,0,.383,.391,.383);tube(teal,0,1.064,0,.393,.038,.393);hoop(cream,.221,1.224,0,.126);
    for(let i=0;i<3;i++)box(lit(ice),-.79+i*.238,1.062,-.254,i===2?.22:.098,.038,.09);
    titleplate(t.en?'ENAMEL MUG':'搪 瓷 杯','ECHO   /   03',0,.58,-.647,1.41,.446,0,'#0d3153','#a7fff6');
  });
  at(.6,0,20.81,0,()=>{
    counter(0,0,2.12,1.107,gasket);
    hoop(gold,0,1.506,-.135,.449);
    for(let k=0;k<8;k++)bar(bronze,0,1.506,-.14,.412*Math.cos(k*pi/4),1.506+.412*Math.sin(k*pi/4),-.14,.051);
    ball(bronze,0,1.506,-.153,.146,.158,.18);
    titleplate(t.en?'BRASS VALVES':'铜 闸','FLOW CONTROL',0,.58,-.615,1.41,.446,0,'#0d3153','#a7fff6');
    for(let f of sides)tube(azur,f*1.587,2.287,2.803,.156,4.578,.155);
    titleplate(t.en?t.title:t.cn,'B   /   '+(t.en?'BELOW THE LAKE':t.title),0,3.912,2.632,3.891,1.043,0,'#0d3153','#a7fff6');
  });
  drops(0x8efff6,225);
}


function buildBelfry(t){
  const {pi,half,tau,bronze,gold,ink,oak,teal,sides,at,box,ball,tube,cone,hoop,lit,bar,titleplate,cup,counter,book,pane,drops,clock,shrub,stool,fx}=t;
  const stone=0x3b414b,slate=0x1f2d3b,iron=0x152432,red=0x712d30,brass=0xbc8041,lamp=lit(0xffc36e),glint=lit(0xfff1bd);
  // Hollow brass wheels, with open radial spokes, solid hubs and keyed teeth.
  function cog(x,y,z,r,teeth,yaw=0,tint=brass,twist=0,tilt=0){
    at(x,y,z,yaw,()=>{
      hoop(tint,0,0,0,r*.941);hoop(tint,0,0,0,r*.87);
      tube(tint,0,0,0,.5*r,.23*r,.5*r,0,0,half);
      tube(iron,0,0,0,.23*r,.258*r,.23*r,0,0,half);
      for(let k=0;k<teeth;k++){
        const a=k*tau/teeth;
        box(tint,Math.cos(a)*r,Math.sin(a)*r,0,.151*r,2.97*r/teeth,.107*r,0,a);
      }
      for(let k=0;k<4;k++)box(tint,0,0,0,1.74*r,.101*r,.09*r,0,k*pi/4);
    },twist,tilt);
  }
  function lantern(x,y,z,r){
    tube(bronze,x,(16+y)*.5,z,.051,16-y,.051);
    cone(brass,x,y+r*.83,z,r*1.53,r*.77,r*1.53);
    ball(glint,x,y,z,r*1.32,r*1.53,r*1.32);
    hoop(brass,x,y,z,r*.691,0,half);
    ball(gold,x,y-r*.83,z,r*.38,r*.38,r*.38);
  }
  // The lower deck runs beneath both flights. The upper deck bridges
  // their landings, leaving an unobstructed view across the drum.
  box(stone,0,-.201,10,20,.402,20);
  box(iron,0,1.75,17,20,3.5,6);
  box(iron,0,16.2,10,20.5,.4,20.5);
  for(let i=0;i<20;i++){
    box(i%2?0x554939:0x65503d,i-9.5,3.502,17,.988,.009,6);
    box(iron,i-9.5,.003,7,.025,.005,14);
  }
  for(let i=1;i<14;i++)box(iron,0,.003,i,20,.006,.025);
  box(red,0,3.519,16.963,19.9,.021,2.61);
  for(const f of sides){
    box(gold,0,3.534,16.963+1.121*f,19.91,.012,.046);
    box(iron,0,8,10+10.166*f,20.06,16,.332);
    box(iron,10.155*f,8,10,.31,16,20.1);
    at(-10*f,0,10,f*half,()=>{
      for(let k=-2;k<=2;k++){
        const u=k*4;
        pane('rain',u,9.176,-.034,3.612,10.747);
        for(let g of sides){
          box(bronze,u+1.84*g,8,-.057,.194,16,.192);
          box(brass,u+.63*g,9.176,-.091,.042,10.9,.075);
          box(stone,u+1.856*g,1.902,-.061,.28,3.807,.21);
        }
        for(let h of [3.78,6.68,12.14,14.59])box(brass,u,h,-.112,3.77,.095,.133);
        hoop(gold,u,12.14,-.162,1.374);
        bar(brass,u-1.79,6.68,-.19,u+1.79,12.14,-.19,.075);
        bar(brass,u+1.79,6.68,-.19,u-1.79,12.14,-.19,.075);
      }
    });
    for(let i=0;i<20;i++){
      const y=dRise(4.25+i*.5),z=4.25+i*.5,x=7.775*f;
      box(i%2?stone:0x50505a,x,y*.5,z,4.45,y,.5);
      box(red,x,y+.004,z,2.671,.016,.501);
      box(red,x,y-.075,z-.254,2.671,.17,.014);
      for(const g of sides)box(gold,x+1.203*g,y+.017,z,.063,.012,.5);
      box(i%4===0||i===19?lamp:bronze,x,y+.012,z-.211,4.38,.025,.056);
      if(i===0||i===19)for(let j=-7;j<=7;j++)box(gold,x+.25*j,y+.018,z+.157,.117,.009,.067);
    }
    const x=f*5.55;
    for(let i=0;i<20;i++){
      const y=dRise(4.25+.5*i),z=4.25+.5*i;
      box(iron,x,y*.5,z,.232,y,.504);
      box(bronze,x,y+.018,z,.244,.052,.496);
      if(i%4===1)box(brass,x,y*.5,z,.247,y,.092);
    }
    for(let i=0;i<11;i++){
      const z=4+i,y=dRise(z);
      tube(bronze,x,y+.426,z,.117,.882,.117);
      ball(gold,x,y+.942,z,.169,.169,.169);
      if(i%5===0){
        tube(brass,x,y+.525,z,.221,1.041,.221);
        ball(glint,x,y+1.19,z,.321,.374,.321);
      }
    }
    for(let h of [.06,.34,.861])bar(h<.6?bronze:gold,x,h,4,x,h+3.5,14,.092);
    for(let i=0;i<3;i++)lantern(f*7.722,4.456+i*1.231,4.088+i*4.529,.46);
    for(let i=0;i<2;i++){
      const u=f*(3.7+i*4.512);
      pane('rain',u,8.214,.072,3.797,13.055,pi);
      pane('rain',u,9.319,19.963,3.666,10.549);
      for(let g of sides){
        box(bronze,u+1.89*g,8,.115,.184,16,.167);
        box(brass,u+1.835*g,8,19.891,.132,16,.166);
      }
      box(stone,u,1.663,.116,3.825,.27,.222);
      box(stone,u,3.997,19.889,3.771,.222,.184);
    }
    for(let g of sides){
      const z=10+g*4.774;
      box(bronze,x,11.837,z,.394,8.255,.394);
      box(iron,0,8.616,z,19.899,.361,.391);
      box(gold,0,8.436,z,19.928,.054,.42);
      bar(brass,x,8.513,z,0,13.692,z,.234);
    }
  }
  for(let k=-7;k<=7;k++)tube(brass,k*.77,3.989,14,.093,.971,.092);
  for(let h of [3.572,3.81,4.455])box(gold,0,h,14,11.1,.084,.102);
  for(let h of [.441,2.58,3.374])box(brass,0,h,13.924,11.19,.084,.14);
  for(let k=-2;k<=2;k++)box(bronze,2.627*k,1.674,13.927,.182,3.32,.157);
  // A low, open mechanism is visible directly from the front door.
  const C=9.63;
  tube(iron,0,.27,C,6.755,.54,6.755);
  for(let [r,y,col] of [[3.293,.33,brass],[3.03,.51,bronze],[2.531,.588,lamp],[2.149,.612,iron]])hoop(col,0,y,C,r,0,half);
  for(let k=0;k<48;k++)at(0,0,C,k*tau/48,()=>{
    box(k%4?gold:glint,0,.554,-2.856,.08,.04,k%4?.261:.509);
    if(k%4===0)box(bronze,0,.304,-3.315,.168,.574,.154);
  });
  cog(-1.569,2.153,10.771,1.565,32,.164,0xb66e39);
  cog(.672,1.26,10.368,.791,18,.164,0xc49969,.21);
  cog(1.728,3.099,10.119,1.27,28,.164,0xbf8952,.09);
  cog(1.876,1.267,10.833,.838,16,-.466,brass,.09);
  for(const [x,y,z] of [[-1.569,2.153,10.771],[.672,1.26,10.368],[1.728,3.099,10.119],[1.876,1.267,10.833]]){
    tube(iron,x,y,z,.166,1.127,.166,0,0,half);
    bar(iron,x,y,z+.414,x,5.666,z+.414,.131);
  }
  cog(0,5.666,C,2.849,48,0,bronze,0,half);
  for(let f of sides){
    tube(bronze,2.612*f,6.443,C,.368,12.78,.368);
    tube(gold,2.612*f,3.016,C,.403,4.752,.403);
    for(let h of [.87,4.961,6.162,11.913])tube(brass,2.612*f,h,C,.596,.371,.596);
    for(let z of [8.891,10.887])bar(brass,2.214*f,1.823,z,2.214*f,6.982,z,.071);
    cog(f*2.213,7.449,9.403,1.441,24,f*half,brass);
    lantern(3.694*f,4.717,7.973,.321);
  }
  clock(0,9.016,9.413,2.884,0,0);
  cog(0,9.016,9.69,3.203,60,0,brass);
  at(0,9.016,9.909,pi,()=>clock(0,0,0,2.804,0,0));
  bar(brass,-3.201,12.75,8.753,3.201,12.75,8.753,.316);
  fx(0x8000000);
  for(const f of sides)bar(gold,.099*f,12.75,8.753,.173*f,2.293,8.753,.098);
  tube(brass,0,2.331,8.753,1.754,.395,1.754,0,0,half);
  for(let f of sides){
    hoop(gold,0,2.331,8.967+(f-1)*.214,.853);
    ball(lamp,0,2.331,8.753+f*.201,1.408,1.408,.154);
    box(bronze,0,2.331,8.753+f*.29,.61,.61,.04,0,pi/4);
  }
  fx(0);
  // The room reflected upside down on the other side of midnight.
  at(0,9.836,17.044,0,()=>{
    box(oak,0,-.137,0,11.43,.274,5.412);
    box(gold,0,-.014,-2.622,11.58,.177,.194);
    counter(0,0,5.864,1.389);
    for(let i=-2;i<=2;i++){stool(i*1.154,-1.419);book(i*1.152,1.042,.201,teal,i*.283);cup(i*1.152+.4,1.038,-.236)}
    for(const f of sides)shrub(f*4.092,0,-.186,1.367);
  },pi);
  for(let f of sides)lantern(f*6.544,6.612,17.622,.424);
  at(-3.23,0,4.78,0,()=>{
    counter(0,0,1.811,1.038,slate);
    for(const f of sides){
      box(bronze,f*.275,1.155,0,.131,.225,.406);
      bar(gold,.181*f,1.114,0,.181*f,1.667,-.195,.075);
    }
    tube(brass,0,1.165,0,.256,.78,.256,0,half);
    tube(lamp,0,1.661,-.195,.163,.65,.163,0,half);
    titleplate(t.en?'BRASS LEVER':'黄 铜 拉 杆',t.en?'QUARTER TURN':'BRASS LEVER',0,.549,-.584,1.277,.399);
  });
  at(5.74,3.5,18.47,0,()=>{
    counter(0,0,2.512,1.211,slate);
    for(let i=-2;i<=2;i++){
      const x=i*.413,h=i===0?.868:.335;
      box(0xc2824c,x,1.058+h/2,0,.409,h,.501);
      box(bronze,x,1.057+h,0,.459,.061,.563);
      box(lamp,x,1.216,-.255,.129,.226,.024);
      if(!i){clock(0,1.693,-.249,.169,0,0);cone(iron,0,2.101,0,.559,.367,.559)}
    }
    titleplate(t.en?'CLOCK MODEL':'钟 楼 模 型','TOWER    /    1 : 24',0,.564,-.656,1.67,.47);
  });
  at(-.5,3.5,19.42,0,()=>{
    box(slate,0,1.489,0,4.724,2.964,.727);
    clock(0,1.536,-.371,1.183,0,0);
    const angle=11*tau/60;
    bar(lit(0xff5931),0,1.536,-.537,Math.sin(angle)*1.103,1.536+Math.cos(angle)*1.103,-.537,.022);
    ball(gold,0,1.536,-.551,.119,.119,.07);
    at(-.438,.679,-.515,0,()=>{
      box(0xf2e4c4,0,0,0,.368,.246,.011);
      for(let i=0;i<4;i++)box(ink,-.035,.064-i*.043,-.009,.225-i*.024,.009,.011);
      ball(0x9e4334,.127,-.064,-.015,.059,.061,.014);
    },-.252);
    for(let f of sides){
      cog(f*1.743,1.326,-.419,.494,12,0,brass);
      box(brass,f*2.201,1.488,-.385,.112,2.941,.111);
    }
    titleplate(t.en?t.title:t.cn,'D   /   '+(t.en?'MIDNIGHT':t.title),0,3.457,-.364,3.982,.844);
  });
  drops(0xffd185,123);
}
