// A one-turn white ribbon connects the ground floor to the 6 m landing.
// The landing is a transfer point. The atrium and the upper pass share the
// exact same geometry, with the other floor's translation set by the caller.
import {gap122,treads122} from './spiral122.mjs';
const white=0xf6f5f0,snow=0xfffcf5,shadow=0xc1c9ce,stone=0xd4c8b7;
const charcoal=0x344352,rail=0x8694a0,brass=0xe6af71,warm=0xffd488;
const turn=Math.PI*2;
export function buildStair({box,beam},plinth=true){
  const cx=91,cz=30,total=treads122,dy=6/total;
  const da=(turn-2*gap122)/total;
  const pt=(t,r,y)=>[cx+Math.sin(t)*r,y,cz+Math.cos(t)*r];
  const chord=(t,r,y,h,w,color,glow=0)=>beam(...pt(t,r,y),...pt(t+da,r,y+h),w,color,glow);
  // Divide each tapered tread radially. This avoids wide gaps at the
  // outside edge and keeps the inner edge free of protruding nosings.
  const inner=1.63,outer=4.71,band=(outer-inner)/4;
  for(let i=0;i<total;i++){
    const a=gap122+i*da,t=a+da*.5,y=(i+1)*dy;
    for(let b=0;b<4;b++){
      const r=inner+band*(b+.5);
      box(...pt(t,r,y-.129),2*(r+band*.51)*Math.tan(da/2),.258,band+.005,
          i%2===0?stone:0xdfd3c1,t);
    }
    box(...pt(a,(inner+outer)/2,y+.003),.046,.008,outer-inner-.10,0xad9980,a);
    // Two continuous white balustrades. The tall outer stringer and warm
    // inset follows the changing rise without stacking horizontal ledges.
    for(const r of [inner,outer]){
      const width=2*r*Math.tan(da/2);
      box(...pt(t,r,y+.318),width+.035,1.334,.141,white,t);
      chord(a,r,y+.93,dy,.151,snow);
      const side=r>3?1:-1;
      chord(a,r+.082*side,y+.69,dy,.059,brass);
      chord(a,r+.095*side,y+.69,dy,.033,warm,1);
      chord(a,r-.118*side,y+.721,dy,.046,brass);
    }
    // A rotated square stringer can rise by half its diagonal. Allow
    // another riser at the upper end of the chord, under the stone.
    for(const r of [2.15,4.17])chord(a,r,y-.433,dy,.238,shadow);
    if(i%2===0)box(...pt(t,3.16,y-.23),.115,.148,2.4,white,t);
  }
  // Matching half landings lead outward on either side of the centre screen.
  // The supports remain inside the light well instead of crossing a tread.
  for(const side of [-1,1]){
    const y=side>0?0:6,x=cx+side*.892;
    box(x,y-.155,cz+3.54,1.79,.299,2.96,white);
    box(x,y-.014,cz+3.548,1.78,.028,2.94,stone);
    box(x,y+.463,cz+2.033,1.78,1.026,.101,white);
    box(cx+side*1.816,y+.435,cz+4.423,.089,.888,1.23,white);
    box(cx+side*1.816,y+.93,cz+4.42,.101,.088,1.24,brass);
    box(cx+side*.032,y+.433,cz+3.524,.064,.87,2.987,white);
    box(cx+side*.067,y+.958,cz+3.536,.086,.075,3.026,brass);
    box(x,y-.066,cz+5,.982,.033,.056,warm,0,.95);
    beam(cx+side*1.791,y+.946,cz+3.912,cx+side*1.98,y+.976,cz+4.251,.089,brass);
    for(let j=0;j<6;j++){
      const a=side*(j+.5)*gap122/6;
      box(...pt(a,3.172,y-.104),.36,.184,3.063,stone,a);
    }
  }
  if(!plinth)return;
  // A low annular plinth closes the open stairwell at ground level.
  for(let i=0;i<32;i++){
    const t=i*turn/32;
    box(...pt(t,.82,.074),.32,.148,1.63,white,t);
    box(...pt(t,1.57,.154),.321,.064,.071,brass,t);
  }
}

const tones=[0xadbac9,0xe2e7ec,0x96aabe,0xc6d1d9,0xe8e9e4];
const routes=[
  [0xf5429b,0x762484,0x00b9ed],
  [0xf82f29,0xff7548,0xe7f5ff],
  [0x57cf3c,0x03a77b,0x2342a6],
  [0xffcf24,0xff8d16,0x13334a]
];
// Route profiles, at the seven common fixing heights. Moving a break in the
// profile also moves all the holds, quickdraws and seams on that face.
const heights=[.22,2.15,4.32,6.48,8.82,11.37,13.93];
const faces=[
  [17.34,17.24,17.83,17.63,18.29,18.13,18.62],
  [17.15,17.69,17.87,18.62,18.15,18.37,18.49],
  [17.26,17.62,18.28,17.76,18.23,18.81,18.39],
  [17.19,17.04,17.69,17.42,17.89,18.58,18.31]
];
const frame=0x314357;
function climbingWall({box,slab,beam,ball}){
  // Neutral grey panels, blue pads and four contrasting belay lines.
  box(104,6.99,16.51,14.29,13.98,.379,0x788e9f);
  box(104,13.973,17.52,14.36,.114,2.46,frame);
  box(104,13.929,18.756,14.36,.063,.04,white);
  for(let lane=0;lane<4;lane++){
    const x=98.75+lane*3.5,profile=faces[lane],ink=routes[lane];
    box(x,.102,19.24,3.497,.204,5.01,0x18395b);
    box(x,.22,19.65,3.466,.066,4.089,0x4c6683);
    box(x,.114,21.74,2.9,.028,.015,0xeaedf2);
    box(x,13.65,16.95,3.33,.38,.91,frame);
    for(let i=0;i<profile.length-1;i++){
      const low=heights[i],high=heights[i+1];
      const back=profile[i],front=profile[i+1];
      const y=(low+high)*.5,z=(back+front)*.5,length=Math.hypot(high-low,front-back);
      const a=Math.atan2(front-back,high-low);
      const h=Math.cos(a),v=Math.sin(a);
      const point=(dx,along,above=0)=>[x+dx,y+h*along-v*above,z+v*along+h*above];
      // Two narrower bolted panels per vertical bay and folded side returns.
      for(const dir of [-1,1]){
        const edge=x+1.722*dir,depth=Math.min(back,front)-16.53;
        box(edge,y,16.5+depth*.5,.056,high-low,depth+.027,rail);
        beam(edge,low,back,edge,high,front,.136,frame);
        beam(edge,y,16.59,edge,y,z,.097,rail);
        slab(...point(dir*.871,0),1.735,length-.009,.144,tones[(lane*3+i+Number(dir>0))%5],a);
        for(const sign of [-1,1])slab(...point(dir*1.62,sign*(length*.5-.106),.08),.044,.044,.018,rail,a);
      }
      beam(x-1.734,high,front,x+1.734,high,front,.085,shadow);
      // Assign a definite attachment point to each grip. A small bolt in
      // the cap helps distinguish a rounded resin hold from a wall spot.
      for(let j=0;j<9;j++){
        const k=9*i+j,p=(j+.5)/9-.5;
        const u=.56*Math.sin(.37*k+lane*2.71)+(j%2?-.53:.53)+.19*Math.cos(k*1.725);
        const size=.067+.046*(.5+.5*Math.sin(k*4.6+lane));
        const tone=ink[k%5===0?2:k%3===0?1:0];
        const along=p*(length-.155),r=size*(j%4===0?1.52:1);
        ball(...point(u,along,.064),r,tone);
        if(k%3===1)ball(...point(u+r*.82,along+.031,.059),r*.84,tone);
        slab(...point(u,along,r+.064),.026,.029,.014,frame,a);
      }
      if((lane+i)%2===0){
        const u=lane%2?1.28:-1.28;
        const z0=point(u,0,.192),top=point(u,.296,.078),down=point(u,-.278,.078);
        // Broad pinch volumes complement the smaller holds.
        beam(...down,...z0,.193,ink[1]);
        beam(...z0,...top,.189,ink[1]);
      }
    }
    const line=x+.098,rope=0x212c38;
    beam(x,13.98,17.49,line,13.86,19.22,.119,frame);
    ball(line,13.76,19.22,.138,ink[0]);
    beam(line,13.71,19.22,line-.16,1.13,19.37,.023,rope);
    beam(line-.16,1.13,19.37,line-.121,.33,19.56,.021,ink[0]);
    box(line-.16,1.06,19.37,.084,.182,.054,0x1e323e);
    box(line-.16,1.06,19.403,.054,.101,.019,ink[0]);
    box(line,14.086,18.15,1.21,.121,.81,rail);
  }
}

export function buildAtrium(kit){
  buildStair(kit);
  climbingWall(kit);
}
