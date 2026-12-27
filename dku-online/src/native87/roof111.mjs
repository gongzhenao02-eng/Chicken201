// Fieldhouse structure in metres. One pass adds it to the host's instance
// buffers. Seats, straps, lamps and steelwork need no independent draw calls.
import {basketX as mid} from './nets111.mjs';
const navy=0x092349,blue=0x154395,gold=0xf6bc51;
const slate=0x27394a,steel=0x546e80,silver=0xb7c8ce,white=0xf1f6ef;
const stone=0xcbbfa9,ink=0x112032;
const net=25.5;

export function buildRoof(kit,level=1){
  if(level===1)canopy(kit);else vault(kit);
  if(level===1)buildStand(kit);
}

// On the upper gallery the host can draw the seated bowl below the slab.
export function buildStand(kit){
  clock(kit);
  stand(kit,mid-10.5,mid+10.5,14.5,8.5,6,3,10);
}

// Co-planar acoustic rafts and dark catwalk rails over the main court.
function canopy({box,beam}){
  box(106.5,18.16,27.5,213,.32,55,0x9baab6);
  for(let i=0;i<21;i++){
    const x=7+i*10;
    for(let j=0;j<9;j++){
      const z=3.4+j*6;
      box(x,17.87,z,9.85,.20,5.77,j%2===0?0xfaf9f7:0xf3f5f7);
      for(const d of [-1,1]){
        box(x+d*2.45,17.749,z,1.02,.058,1.07,0xc2cbd0);
        box(x+d*2.45,17.702,z,.91,.058,.95,white,0,1);
      }
    }
    if(i%2===1){
      box(x,17.38,27.5,.105,.167,54,steel);
      for(let j=0;j<7;j++)box(x,17.65,3.4+j*8,.074,.65,.07,steel);
    }
  }
  // The suspended bridge spans the basketball court; the centre opening
  // carries the cable stays of the four-sided scoreboard.
  for(const d of [-1,1]){
    const x=mid+d*5;
    for(const h of [16.14,17.5])box(x,h,net,.225,.18,30,slate);
    for(let i=0;i<10;i++){
      const a=net-15+i*3;
      box(x,17.1,a,.095,1.84,.094,steel);
      beam(x,16.14,a,x,17.5,a+3,.079,steel);
    }
    if(d>0)for(const k of [-1,1]){
      const z=net+8.35*k;
      box(mid,16.5,z,31,.102,.16,slate);
      box(mid,16.95,z,31,.082,.14,slate);
      for(let j=-7;j<=7;j++){
        const a=mid+j*2;
        box(a,17.23,z,.055,1.54,.062,steel);
        if(j%2===0||Math.abs(j)===7){
          box(a,16.26,z,.07,.48,.066,slate);
          box(a,15.94,z,.38,.41,.412,ink);
          box(a,15.68,z,.29,.138,.29,slate);
          box(a,15.604,z,.26,.029,.26,0xfff6db,0,1);
        }
      }
    }
  }
}

function vault(kit){
  // The web girders clear the climbing wall even at the first quarter-span.
  // The light shelf sits four metres below the 18 m roof plane.
  function box(x,y,z,...attrs){kit.box(x,y+4,z,...attrs);}
  function beam(x,y,z,a,b,c,...attrs){kit.beam(x,y+4,z,a,b+4,c,...attrs);}
  // A continuous acoustic soffit above the curved open-web girders.
  const width=213,centre=width/2;
  box(centre,14.11,27.5,width,.22,55,0x778d9c);
  const z=i=>1.2+i*4.3;
  const rise=i=>1-((i-6)/6)**2;
  const base=i=>10.52+1.62*rise(i),top=i=>12.44+1.12*rise(i);
  for(let j=0;j<12;j++){
    const p=(z(j)+z(j+1))/2;
    box(centre,13.9,p,width,.18,4.19,j%3===0?0xb6bdb8:0xa1b0b5);
    box(centre,top(j)+.18,z(j),width,.22,.16,steel);
    // Long roof lanterns leave their opaque mullions visible in silhouette.
    if(j===2||j===4||j===7||j===9){
      box(centre,13.73,p,width,.14,2.25,0xe0f6ff,0,.88);
      for(const side of [-1,1])box(centre,13.66,p+side*1.17,width,.35,.115,0xdde5df);
      box(centre,13.635,p,width,.065,.065,slate);
    }
  }
  // Steel tie bars, loading shoes, a blue lower chord and web gussets.
  for(let bay=-10;bay<=10;bay++){
    // The top-floor trusses belong to the racket hall, independent of 1F.
    const x=107+bay*10;
    for(let i=0;i<12;i++){
      const a=z(i),b=z(i+1),low=base(i),high=top(i);
      beam(x,high,a,x,top(i+1),b,.235,silver);
      beam(x,low,a,x,base(i+1),b,.295,blue);
      beam(x,low-.16,a,x,base(i+1)-.16,b,.088,slate);
      beam(x,i%2?low:high,a,x,i%2?top(i+1):base(i+1),b,.122,slate);
      if(i%2){
        box(x,low,a,.324,.35,.427,steel);
        box(x,(low+high)*.5,a,.074,high-low,.074,steel);
      }
      if(i===2||i===4||i===7||i===9)box(x,13.574,(a+b)*.5,.14,.119,2.37,slate);
    }
    for(const side of [-1,1]){
      const end=side<0?z(0):z(12);
      box(x,11.28,end,.47,2.18,.44,steel);
      box(x,10.29,end,.67,.19,.78,slate);
      beam(x,8.97,end,x,10.72,end-side*2.22,.2,silver);
    }
    if(bay%4===0){
      for(const i of [1,9]){
        beam(x-10,12.81,z(i),x,13.18,z(i+2),.068,slate);
        beam(x,12.81,z(i),x-10,13.18,z(i+2),.068,slate);
      }
    }
    // Lamps run parallel to the long spectator rows, leaving a clear central
    // lane for the scoreboard. Each fixture hangs from the adjacent girder.
    for(const i of [2,4,6,8,10]){
      if(i===6&&Math.abs(x-42)<7)continue;
      const p=z(i),y=base(i)-.96;
      for(const dir of [-1,1])beam(x,base(i),p,x+dir*1.23,y,p,.038,slate);
      box(x,y,p,3.65,.18,.665,slate);
      for(const dir of [-1,1])box(x,y-.109,p+dir*.147,3.44,.047,.217,0xfff4d9,0,1);
    }
  }
  // Supply ducts with collar seams and downward diffusers. The rectangular
  // profile echoes the thin blue line below the gallery of windows.
  for(const side of [-1,1]){
    const p=1.2+25.8+side*20.5;
    box(centre,10.15,p,width,.64,.78,0x92a8b7);
    box(centre,10.20,p-side*.395,width,.14,.033,blue);
    for(let x=3.14;x<width;x+=5){
      box(x,10.15,p,.07,.69,.825,steel);
      if(x+2.5>width)break;
      box(x+2.5,9.778,p,1.18,.112,.63,silver);
      for(let i=-1;i<=1;i++)box(x+2.5,9.711,p+i*.13,.95,.026,.052,slate);
    }
  }
}

function clock({box,beam}){
  // LED panes at offsets ±3.15, y 9.87. Leave 5.80 × 2.96 for the
  // caller's live score surfaces. The open bottom shows the rigging above.
  const y=9.87;
  for(const d of [-1,1]){
    for(const spin of [false,true]){
      const face=(u,h,v,w,t,l,color,glow=0)=>spin?
        box(mid+d*v,h,net+u,l,t,w,color,0,glow):
        box(mid+u,h,net+d*v,w,t,l,color,0,glow);
      face(0,y,2.98,6.19,3.22,.31,ink);
      face(0,11.625,3.01,6.52,.31,.51,navy);
      face(0,11.575,3.28,6.32,.08,.051,0x67dce8,.93);
      face(0,8.17,3.03,6.52,.24,.47,navy);
      face(0,8.09,3.28,6.33,.073,.047,gold,.94);
      face(0,7.966,2.92,6.43,.185,.51,slate);
      face(0,7.86,2.92,5.98,.036,.23,0xffeec3,1);
      for(const sign of [-1,1]){
        face(0,y+sign*1.533,3.161,5.94,.072,.09,steel);
        face(sign*2.975,y,3.157,.083,3.057,.093,steel);
      }
    }
    for(const dir of [-1,1]){
      box(mid+3.083*d,y,net+3.083*dir,.302,3.35,.302,blue,Math.PI/4);
      box(mid+3.18*d,y,net+3.18*dir,.184,2.99,.184,0x8ce8ee,Math.PI/4,.91);
      beam(mid+2.84*d,11.7,net+2.84*dir,mid+5*d,16.14,net+3.2*dir,.121,steel);
      beam(mid+2.67*d,11.7,net+2.67*dir,mid+5*d,17.5,net+3.2*dir,.082,slate);
    }
    box(mid,8.11,net+d*1.31,6,.13,.09,steel);
  }
  beam(mid-2.83,8.1,net-2.83,mid+2.83,8.1,net+2.83,.115,steel);
  beam(mid+2.83,8.1,net-2.83,mid-2.83,8.1,net+2.83,.115,steel);
}

// Retractable blue seats, in three 10-place sections per row.
function stand({box,beam},lo,hi,front,rear,rows,bays,seats){
  const length=hi-lo,middle=(lo+hi)/2,dir=Math.sign(front-rear);
  front-=dir*.04; // Recess the stone behind the front kick plates.
  const rise=.338,pitch=Math.abs(front-rear)/rows,half=pitch*.5,span=length/bays;
  const width=(span-1.33)/seats;
  const color=r=>r%2===0?0x1456ac:blue;
  for(let row=0;row<rows;row++){
    const y=.184+rise*row,z=front-dir*(row+.5)*pitch;
    box(middle,y/2,z,length,y,pitch,0x929da0);
    for(let b=0;b<bays;b++){
      const center=lo+span*(b+.5);
      box(center,y-.093,z+dir*(half+.013),span-1.33,.172,.035,navy);
      box(center,y+.118,z-dir*.061,span-1.45,.214,.142,slate);
      for(let i=0;i<seats;i++){
        const x=center+(i-(seats-1)*.5)*width,shade=color(row);
        box(x,y+.272,z,width*.915,.114,.426,shade);
        box(x,y+.51,z-dir*.214,width*.904,.457,.104,shade);
      }
    }
    for(let i=0;i<=bays;i++){
      const w=(i===0||i===bays) ? .641 : 1.29;
      const x=lo+i*span+(i===0?w/2:i===bays?-w/2:0);
      // Stairs have two risers per row with a contrasting safety nosing.
      box(x,y+.008,z+dir*half*.5,w,.018,half,stone);
      box(x,y+.021,z+dir*(half-.036),w,.011,.07,gold);
      box(x,y+rise/4,z-dir*half*.5,w,rise/2,half,stone);
      box(x,y+rise/2+.008,z-dir*.037,w,.018,.067,gold);
    }
  }
  const height=.184+(rows-1)*rise;
  box(middle,height+.29,rear+dir*.095,length,.58,.13,navy);
  box(middle,height+.584,rear+dir*.095,length,.062,.178,steel);
  for(let i=0;i<=bays;i++){
    const x=lo+i*span+(i===0 ? .12 : i===bays ? -.12 : 0);
    const a=front-dir*half,b=rear+dir*half;
    for(const h of [.57,1.04])beam(x,h+.184,a,x,h+height,b,.057,h>.6?steel:silver);
    for(let j=0;j<rows;j++){
      if(j%2&&j!==rows-1)continue;
      const z=front-dir*(j+.5)*pitch,y=.184+rise*j;
      box(x,y+.52,z,.06,1.04,.06,steel);
    }
    if(i===0||i===bays){
      for(let j=0;j<rows;j++){
        const z=front-dir*(j+.5)*pitch,y=.184+rise*j;
        box(x,y*.5+.071,z,.16,y+.142,pitch,navy);
        box(x,y+.158,z,.164,.041,pitch,silver);
      }
    }
  }
}
