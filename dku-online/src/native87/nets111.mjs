// Solo court metres, X west / Z north. Nets are thin double-sided cutouts in
// the hall's mesh batch. The steelwork, cords and bindings use its bars.
export const basketX=62,volleyX=21.14;
const court=volleyX,across=26.6,lanes=[120,131,142,153,164,175],sides=[-1,1];
const cartX=14,cartZ=34,basketZ=25.5;
const blue=0x154395,navy=0x092349,aqua=0x088687,gold=0xffbf36,
  steel=0x99b5c0,white=0xfff9e8,rubber=0x182431,orange=0xf9521d,red=0xda3335;
const tau=2*Math.PI;

// [minX,maxX,minZ,maxZ]. Braces over the free throws are overhead.
const bounds=(x,z,w,d)=>[x-w/2,x+w/2,z-d/2,z+d/2];
export const netBounds=[
  bounds(court,across,9.8,.06),...sides.map(s=>bounds(court+s*4.9,across,.52,.52)),
  bounds(cartX,cartZ,1.35,.85),
  ...sides.map(s=>bounds(basketX+s*17.05,basketZ,3.5,1.46)),
  bounds(basketX,36.5,10,1)
];
const badmintonBounds=[
  ...lanes.flatMap(c=>[bounds(c,across,6.24,.06),...sides.map(s=>bounds(c+s*3.37,across,.58,.48))]),
  bounds(164,36.5,10,1)
];
export function boundsFor(level=1){
  return level===1?netBounds:level===4?badmintonBounds:[];
}

function volley({box,ball,net}){
  const z=across;
  net(court,1.93,z,9.6,1,0,.10,0x11213a);
  box(court,2.394,z,9.62,.072,.044,white);
  box(court,1.45,z,9.62,.048,.035,white);
  for(const s of sides){
    const p=court+s*4.9,antenna=court+s*4.5;
    box(p,.028,z,.52,.056,.52,navy);
    for(const i of sides)for(const j of sides)box(p+i*.19,.062,z+j*.19,.04,.018,.04,steel);
    box(p,1.29,z,.112,2.55,.112,steel);
    box(p,2.58,z,.145,.065,.145,navy);
    box(p,1.02,z,.31,1.94,.31,blue);
    for(const y of [.17,1.8,1.92])box(p,y,z,.32,.066,.32,y===1.8?gold:navy);
    for(const y of [1.45,2.405])box(p,y,z,.265,.042,.09,white);
    for(const side of sides){
      box(p,.98,z+side*.158,.04,1.33,.012,aqua);
      box(p,.42,z+side*.158,.16,.05,.016,white);
    }
    box(antenna,1.935,z,.053,.985,.053,white);
    for(let i=0;i<8;i++)box(antenna,2.48+i*.1,z,.028,.1,.028,i%2?red:white);
    ball(antenna,3.23,z,.018,red);
    // A ratchet and crank sit on the outboard side, away from the court.
    box(p+s*.09,2.187,z,.123,.124,.15,navy);
    box(p+s*.155,2.12,z,.025,.185,.035,steel);
    box(p+s*.197,2.035,z,.10,.04,.04,rubber);
  }
}

function cart({box,beam,ball,net}){
  const x=cartX,z=cartZ;
  for(const sx of sides){
    const a=x+.64*sx;
    for(const sz of sides){
      const b=z+.39*sz;
      box(a,.57,b,.04,1.06,.04,steel);
      box(a,.12,b,.062,.062,.066,rubber);
      ball(a-sx*.024,.057,b-sz*.026,.057,rubber);
    }
    box(a,.676,z,.037,.41,.78,navy);
    box(a,1.07,z,.054,.055,.84,gold);
    net(a, .961,z,.77,.19,Math.PI/2,.058,navy);
  }
  box(x,.47,z,1.32,.045,.814,navy);
  for(const sz of sides){
    const b=z+.39*sz;
    box(x,1.07,b,1.32,.055,.055,blue);
    box(x,.953,b,1.27,.19,.032,blue);
    box(x,.88,b,1.28,.02,.04,gold);
    net(x,.679,b,1.27,.367,0,.058,navy);
    for(const sx of sides)beam(x-.64*sx,.135,b,x+.64*sx,1.067,b,.034,steel);
    box(x,.607,b,.087,.087,.063,navy);
    for(let i=-1;i<=1;i++)box(x+i*.105,.967,b+.02*sz,.064,.075,.021,white);
  }
  // The top row nestles into the gaps between the balls below.
  for(let j=0;j<4;j++){
    const offset=j%2;
    for(let i=0;i<5-offset;i++)for(let k=0;k<3-offset;k++)
      ball(x+(i-2+offset*.5)*.215,.60+j*.15,z+(k-1+offset*.5)*.215,.106,white,1);
  }
}

// Side mirrors the entire standard around midcourt, including the support
// behind the backboard. Local u points from the baseline toward the basket.
function hoop({box,beam,ball},side){
  const X=u=>basketX+(u-14)*side,Z=v=>basketZ+v;
  const part=(u,y,v,a,b,c,color,light=0)=>box(X(u),y,Z(v),a,b,c,color,0,light);
  const arm=(u,y,v,q,h,w,a,color)=>beam(X(u),y,Z(v),X(q),h,Z(w),a,color);
  part(-3.05,.17,0,3.5,.25,1.46,navy);
  part(-3.06,.443,0,3.47,.38,1.35,blue);
  part(-3.13,.654,0,3.29,.065,1.314,navy);
  part(-1.62,1.38,0,.55,2.54,1.1,blue);
  part(-1.324,1.36,0,.05,2.49,1.06,navy);
  part(-1.293,2.25,0,.018,.083,1.04,aqua);
  for(const s of sides){
    for(const u of [-4.39,-1.645])part(u,.048,s*.56,.36,.096,.224,rubber);
    part(-3.08,.447,s*.68,3.12,.043,.027,aqua);
    arm(-4.335,.6,s*.348,-1.65,2.52,s*.348,.16,white);
    arm(-2.52,.65,s*.35,-1.62,2.43,s*.35,.1,steel);
    arm(-1.68,2.46,s*.38,1.08,3.43,s*.22,.15,white);
    arm(-1.75,2.6,s*.38,1.11,3.076,s*.22,.084,steel);
    part(1.03,3.402,s*.275,.097,.745,.094,navy);
    part(1.19,3.424,s*.89,.088,1.05,.045,white);
    part(1.20,3.27,s*.295,.041,.466,.045,white);
    part(1.18,2.99,s*.885,.125,.238,.074,blue);
  }
  // Cutout backboard with a white shooting square and padded lower edge.
  part(1.19,3.94,0,.088,.042,1.81,white);
  part(1.19,2.93,0,.118,.096,1.815,blue);
  for(const y of [3.05,3.5])part(1.20,y,0,.04,.044,.624,white);
  part(1.14,3.1,0,.17,.246,.28,navy);
  part(1.27,3.028,0,.175,.074,.18,orange);
  for(const s of sides)arm(1.205,2.966,.072*s,1.414,3.04,.129*s,.027,orange);
  const point=(i,n,r,y)=>[X(1.575+r*Math.cos(tau*i/n)),y,Z(r*Math.sin(tau*i/n))];
  for(let i=0;i<24;i++)beam(...point(i,24,.232,3.05),...point(i+1,24,.232,3.05),.023,orange);
  const levels=[[.232,3.045],[.187,2.955],[.149,2.84],[.128,2.652]];
  for(let i=0;i<12;i++)for(let j=0;j<3;j++){
    const from=point(i+j*.5,12,...levels[j]);
    for(const s of sides)beam(...from,...point(i+(j+s)*.5,12,...levels[j+1]),.009,white);
  }
  // Two-digit shot clock, front-facing only. Horizontal strokes run along Z.
  part(1.045,4.028,0,.089,.462,.105,navy);
  part(1.1,4.386,0,.177,.453,.745,rubber);
  part(1.1,4.625,0,.166,.03,.765,red,.65);
  for(const v of [-.15,.15]){
    const two=v<0;
    for(const y of (two?[-.15,0,.15]:[0]))part(1.195,4.386+y,-v*side,.014,.032,.175,0xff5831,1);
    for(const s of sides){
      part(1.195,4.386+s*.075,-(v+(two?s:1)*.087)*side,.014,.139,.03,0xff5831,1);
    }
    if(!two)part(1.195,4.461,-(v-.087)*side,.014,.139,.03,0xff5831,1);
  }
}

function badminton({box,beam,ball,net},x){
  const z=across;
  net(x,1.168,z,6.19,.757,0,.031,0x26314a);
  box(x,1.53,z,6.24,.046,.025,white);
  box(x,.797,z,6.20,.019,.021,rubber);
  for(const s of sides){
    const post=x+s*3.12,foot=x+s*3.37;
    box(foot,.059,z,.58,.104,.48,navy);
    box(foot+s*.064,.138,z,.412,.107,.394,aqua);
    box(post,.802,z,.072,1.52,.073,blue);
    box(post,1.546,z,.079,.05,.079,gold);
    beam(foot+s*.165,.164,z,post,.684,z,.052,steel);
    for(const k of sides)ball(foot+s*.222,.065,z+k*.169,.065,rubber);
    box(post,1.20,z,.078,.112,.078,white);
    box(post,.79,z,.078,.048,.078,white);
  }
}

function bench({box,beam},x){
  for(let i=-2;i<=2;i++)box(x,.443,36.43+i*.112,5.74,.058,.103,i%2?0xd39151:0xe4a761);
  for(const d of [-2.6,-.87,.87,2.6]){
    box(x+d,.392,36.43,.094,.072,.58,navy);
    for(const s of sides){
      box(x+d,.035,36.43+s*.219,.117,.07,.11,rubber);
      box(x+d,.206,36.43+s*.219,.076,.326,.077,steel);
    }
    beam(x+d,.188,36.645,x+d,1.025,36.79,.075,navy);
  }
  box(x,.202,36.43,5.45,.093,.089,navy);
  for(const y of [.735,.899])box(x,y,36.662+(y-.735)*.17,5.74,.135,.069,blue);
  // A warm-up jacket hangs over one end. The other end holds a kit bag.
  box(x+1.7,.73,36.604,.39,.488,.059,white);
  box(x+1.7,.978,36.682,.39,.039,.196,white);
  box(x+1.7,.805,36.77,.39,.31,.05,white);
  for(const y of [.538,.581])box(x+1.7,y,36.57,.39,.02,.012,aqua);
  box(x-.95,.62,36.374,.645,.295,.38,navy);
  box(x-.95,.654,36.18,.583,.115,.04,blue);
  for(const s of sides){
    const a=x-.95+.186*s;
    box(a,.633,36.374,.034,.292,.427,steel);
    beam(a,.776,36.375,x-.95+s*.108,.86,36.375,.028,rubber);
  }
  box(x-.95,.86,36.375,.24,.029,.029,rubber);
  for(const [i,c] of [white,aqua,gold].entries()){
    const b=x+.28+i*.143;
    box(b,.574,36.31,.099,.202,.096,c);
    box(b,.603,36.31,.101,.04,.099,navy);
    box(b,.698,36.31,.073,.049,.073,steel);
    box(b,.728,36.31,.041,.016,.043,c);
  }
}

function balls({box,ball},x){
  for(const s of sides)for(const v of sides){
    const u=x+.886*s,z=36.5+v*.259;
    ball(u,.067,z,.067,rubber);
    box(u,.68,z,.052,1.181,.052,navy);
  }
  for(let j=0;j<3;j++){
    const top=.252+j*.363;
    for(const v of sides){
      box(x,top,36.5+v*.077,1.79,.036,.038,j===2?gold:steel);
      box(x,top+.085,36.5+v*.255,1.79,.034,.034,navy);
      box(x+.885*v,top,36.5,.054,.053,.55,steel);
    }
    for(let k=-3;k<=3;k++){
      if(k===3&&j===2)continue;
      ball(x+k*.244,top+.119,36.5,.12,0xde732d,2);
    }
  }
}

function rackets({box,beam},x){
  box(x,.072,36.5,1.875,.14,.62,navy);
  box(x,.152,36.5,1.81,.032,.54,aqua);
  for(const s of sides)box(x+s*.883,.378,36.5,.051,.605,.059,steel);
  box(x,.666,36.553,1.803,.041,.041,navy);
  for(let i=0;i<6;i++){
    const p=x+(i-2.5)*.283,tone=[red,blue,gold][i%3];
    box(p,.322,36.5,.043,.32,.046,navy);
    box(p,.475,36.5,.043,.036,.045,tone);
    box(p,.566,36.5,.019,.222,.018,steel);
    box(p,.655,36.52,.035,.036,.067,rubber);
    const oval=a=>[p+Math.cos(a)*.111,.805+Math.sin(a)*.139,36.5];
    for(let j=0;j<12;j++)beam(...oval(tau*j/12),...oval(tau*(j+1)/12),.017,tone);
    for(let j=-2;j<=2;j++){
      const h=Math.sqrt(1-j*j/9);
      box(p+.037*j,.805,36.5,.005,.278*h,.005,white);
      box(p,.805+.046*j,36.5,.222*h,.005,.005,white);
    }
  }
}

function shuttles({box,ball,beam,net},x){
  box(x,.15,36.5,1.92,.19,.65,navy);
  for(const s of sides){
    box(x,.648,36.5+s*.298,1.867,.06,.052,aqua);
    net(x,.43,36.5+s*.298,1.8,.38,0,.042,steel);
    box(x+s*.903,.47,36.5,.051,.048,.595,steel);
    for(const v of sides){
      box(x+s*.90,.36,36.5+v*.298,.048,.613,.048,steel);
      ball(x+s*.90,.055,36.5+v*.298,.055,rubber);
    }
  }
  box(x,.644,36.5,1.81,.054,.109,navy);
  for(let i=-4;i<=4;i++){
    const p=x+i*.187;
    for(const s of sides){
      const h=.398+(i%3===0?.088:0);
      box(p,.244+h*.5,36.5+s*.12,.085,h,.085,i%2?aqua:blue);
      box(p,.252+h,36.5+s*.12,.089,.02,.089,white);
    }
    // Open shuttle tops break up the silhouette of the service basket.
    ball(p,.683,36.5,.021,gold);
    for(const s of sides)for(const v of sides)
      beam(p,.689,36.5,p+s*.03,.755,36.5+v*.027,.014,white);
  }
}

export function buildNets(kit,level=1){
  if(level===1){
    volley(kit);cart(kit);
  }
  if(level===1||level===3){
    for(const s of sides)hoop(kit,s);
    bench(kit,basketX);
    balls(kit,basketX-4);balls(kit,basketX+4);
  }else if(level===4){
    for(const x of lanes)badminton(kit,x);
    bench(kit,164);
    rackets(kit,160);shuttles(kit,168);
  }
}
