// Local coordinates are east, south and height in metres. Doorways, landings,
// collision, the cut in both slabs and the directory derive from these paths.
// Secondary flights are fitted between the registered cores and their adjacent
// rooms. Their exact widths and turns are inferred, not survey dimensions.
const fits={
 LIB:{2:[24,15,1],3:[65,15,0],4:[24,37.2,0],5:[64,35.2,-1]},
 IB:{1:[36.6,18.8,-1],2:[66,23,0],4:[124,22.7,0]},
 CCTE:{1:[54.1,21.2,0],2:[69.8,21.2,0],3:[7.65,19.5,0]},
 CCTW:{1:[5.7,8.2,-1],2:[24.4,12.3,0],3:[67.4,10.4,0]},
 AB:{1:[27,17,1]},ADB:{1:[32,48,0]},WDR:{1:[39,65.47,0]},CC:{1:[72,115,0]}
};
const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
function finish(lo,i,H,path,r,layout=null){
 const strips=[],ends=[];
 let length=0;
 for(let n=1;n<path.length;n++){
  const a=path[n-1],b=path[n],l=len(a,b),dx=(b[0]-a[0])/l,dy=(b[1]-a[1])/l;
  const dz=b[2]-a[2];
  length+=Math.hypot(l,dz);
  strips.push({a,b,l,dx,dy,dz});
  if(n===1)ends.push({p:a,dx,dy});
  if(n===path.length-1)ends.push({p:b,dx:-dx,dy:-dy});
 }
 return {lo,i,H,path,r,layout,ends,strips,length};
}
function main(b,lo,i,H){
 // The IB trim and the LIB flight models already have full-height sections.
 // Keep their exact intermediate pads, including LIB's east-facing 3F exit.
 const h=H/2;
 if(b.code==='IB')return finish(lo,i,H,[[47.7,31.5,0],[47.7,30,0],[47.7,23.7,h],
  [47.7,22.3,h],[47.7,16,H],[47.7,14.5,H]],1.03);
 if(lo===0)return finish(lo,i,H,[[34.4,29.45,0],[36,29.45,0],[42.775,29.45,h],
  [43.925,29.45,h],[50.7,29.45,H],[52.5,29.45,H]],.86);
 if(lo===1)return finish(lo,i,H,[[52.5,29.3,0],[52.5,27.9,0],[52.5,19.96,h],
  [52.5,18.75,h],[49.3,18.75,h],[49.3,19.96,h],[49.3,27.9,H],[49.3,29.1,H],[55.8,29.1,H]],.81);
 return finish(lo,i,H,[[55.8,29.3,0],[55.8,27.9,0],[55.8,23.275,h],
  [55.8,22.125,h],[55.8,17.5,H],[55.8,16,H]],.83);
}
function link(b,lo,i){
 const H=b.floors[lo].h,fit=fits[b.code]?.[i];
 if(!fit)return main(b,lo,i,H);
 const [x,y,rotation]=fit,dx=rotation,dy=rotation?0:-1,blue=b.code==='CCTW'&&i===2;
 const sep=blue?2.16:1.41,width=sep*2,pad=blue?1.54:1.42;
 // Identical footprint on all storeys of a shaft, even for different rises.
 const n=Math.ceil(Math.max(...b.floors.slice(0,-1).map(f=>f.h))/.37);
 const run=blue?3.56:n*.272,d=run+pad,lead=.77;
 const point=(t,u,h)=>[x+dx*(lead+t)-dy*u,y+dy*(lead+t)+dx*u,h];
 const a=point(0,-sep,0),z=point(d,sep,0),half=sep/2;
 const hole=[Math.min(a[0],z[0]),Math.min(a[1],z[1]),Math.max(a[0],z[0]),Math.max(a[1],z[1])];
 const path=[point(-lead,-half,0),point(0,-half,0),point(run,-half,H/2),
  point(run+pad/2,-half,H/2),point(run+pad/2,half,H/2),point(run,half,H/2),
  point(0,half,H),point(-lead,half,H)];
 return finish(lo,i,H,path,half-.246,{x,y,dx,dy,width,sep,blue,pad,run,n,point,hole});
}
export function stairs122(b,level){
 const stairs=[],cores=b.floors[level].cores?.map(([x,y,t],i)=>{
  if(t!=='stair'||!fits[b.code])return [x,y,t];
  if(level)stairs.push(link(b,level-1,i));
  if(level+1<b.floors.length)stairs.push(link(b,level,i));
  const fit=fits[b.code]?.[i];return fit?[fit[0],fit[1],t]:[x,y,t];
 })||[];
 const cuts=stairs.filter(s=>s.layout&&s.lo===Math.max(0,level-1)).map(s=>s.layout.hole);
 return {stairs,cores,cuts};
}
// Heights are continuous ramp equivalents of the treads. The channel is
// inset from both handrails. Only the flat platforms connect the two runs.
export function surface122(st,x,y,extra=0,level=null){
 const r=st.r+extra;
 // The 3F library bridge crosses the 2F intake in plan. Disambiguate
 // with the active storey, including when restoring a mid-landing save.
 const inSection=h=>level==null||(level===st.lo?h<=st.H*.61:h>=st.H*.39);
 for(const {a,b,l,dx,dy,dz} of st.strips){
  const u=x-a[0],v=y-a[1],t=u*dx+v*dy;
  if(Math.abs(v*dx-u*dy)>r+.000001)continue;
  if(t>=-1e-6&&t<=l+1e-6&&inSection(a[2]+dz*t/l))return a[2]+dz*clamp(t/l,0,1);
 }
 // Extend the outer corners of a flat landing, not the flight beneath it.
 for(let n=1;n<st.strips.length;n++){
  const {a,dx,dy,dz}=st.strips[n],p=st.strips[n-1];
  if(!dz&&!p.dz&&inSection(a[2])&&dx*p.dx+dy*p.dy===0&&Math.max(Math.abs(x-a[0]),Math.abs(y-a[1]))<=Math.min(.52+extra,r))return a[2];
 }
 return null;
}
export function route122(st,level){
 return level===st.lo?st.path:[...st.path].reverse();
}
export function landing122(st,level){return st.ends[level===st.lo?0:1];}
export function step122(s,k,g,active,dx,dy,guide,change,set){
 let x=s.x/k,y=s.y/k;
 const u=dx/k,v=dy/k;
 let st=active;
 if(!st){
  if(s.travel.vertical)return false;
  for(const run of g.stairs){
   if(guide&&(guide.lo!==run.lo||guide.i!==run.i))continue;
   const {p,dx:a,dy:b}=landing122(run,g.level),rx=x-p[0],ry=y-p[1];
   const along=u*a+v*b,t=rx*a+ry*b,side=ry*a-rx*b;
   if(along<Math.hypot(u,v)*.34||t+along<.105||t>.72||Math.abs(side)>run.r+.29)continue;
   if(Math.abs(side)>run.r){
    // A centre-line approach meets the newel. Slide towards a clear lane
    // using this substep's distance, never a snap across the balustrade.
    const slide=Math.min(Math.abs(side)-run.r+.013,Math.hypot(u,v))*Math.sign(side);
    const px=x+b*slide,py=y-a*slide;
    if(g.test(px*k,py*k)){s.x=px*k;s.y=py*k;s.slidingAtDoor=true;return true;}
    continue;
   }
   st=run;set(st);break;
  }
 }
 if(!st)return false;
 const end=landing122(st,g.level);
 if((x+u-end.p[0])*end.dx+(y+v-end.p[1])*end.dy<=.092&&
   Math.hypot(x-end.p[0],y-end.p[1])<st.r+.39&&g.test((x+u)*k,(y+v)*k)){
  s.x=(x+u)*k;s.y=(y+v)*k;set(null);
  s.travel.height=s.travel.floor=0;s.travel.vertical=0;
  return true;
 }
 // Axis separation retains tangential motion on the railing and allows
 // backing out or turning around at any point, even mid-flight.
 if(surface122(st,x+u,y,0,g.level)!==null)x+=u;
 if(surface122(st,x,y+v,0,g.level)!==null)y+=v;
 s.x=x*k;s.y=y*k;
 const h=surface122(st,x,y,0,g.level);
 if(h===null)return true;
 let level=g.level;
 // In a return stair, change sections while looking across the common
 // landing. The next room is already present when the player turns to it.
 const side=st.layout?(y-st.layout.y)*st.layout.dx-(x-st.layout.x)*st.layout.dy:0;
 const landing=Math.abs(h-st.H*.5)<.0001;
 if(level===st.lo&&(h>st.H*.515||landing&&side>.06))level++;
 else if(level>st.lo&&(h<st.H*.485||landing&&side<-.06))level--;
 const z=h-(level===st.lo?0:st.H);
 const lift=s.travel.height-s.travel.floor;
 s.travel.floor=z;s.travel.height=z+(s.travel.vertical?Math.max(0,lift):0);
 if(level!==g.level)change(level,st);
 return true;
}
// Subtract shaft apertures from the appropriate slab only. Do not split the
// whole floor grid at each cut, nor create curtain walls on internal edges.
export function trimSlab122(rect,cuts,draw){
 let batch=[rect];
 for(const [l,t,r,b] of cuts){
  const next=[];
  for(const q of batch){
   const [x,y,u,v]=q;
   if(x>=r||y>=b||l>=u||t>=v){next.push(q);continue;}
   if(x<l)next.push([x,y,l,v]);
   if(u>r)next.push([r,y,u,v]);
   if(y<t)next.push([Math.max(x,l),y,Math.min(u,r),t]);
   if(v>b)next.push([Math.max(x,l),b,Math.min(u,r),v]);
  }
  batch=next;
 }
 for(const [x,y,u,v] of batch)if(u-x>1e-5&&v-y>1e-5)draw((x+u)/2,(y+v)/2,u-x,v-y);
}

// Split the guard and fascia only across a landing. Other well edges keep
// the full-height protection, including the library's stepped seating area.
export function guard122(g,x,y,u,v){
 let pieces=[[x,y,u,v]];
 for(const st of g.stairs){
  if(st.layout||st.lo+1!==g.level)continue;
  const {p,dx,dy}=st.ends[1];
  if(dx&&x!==u||dy&&y!==v)continue;
  const t=(x-p[0])*dx+(y-p[1])*dy;
  if(t<-.1||t>2.65)continue;
  const a=dx?p[1]:p[0],w=st.r+.28;
  pieces=pieces.flatMap(([x,y,u,v])=>{
   const b=dx?y:x,c=dx?v:u;
   if(c<=a-w||b>=a+w)return [[x,y,u,v]];
   const seg=[];
   if(a-w>b+.025)seg.push(dx?[x,y,u,a-w]:[x,y,a-w,v]);
   if(a+w<c-.025)seg.push(dx?[x,a+w,u,v]:[a+w,y,u,v]);
   return seg;
  });
 }
 return pieces;
}
// One survey for the suspended sign, its supports and the follow camera.
// The first and last landings are set back from open atrium slab edges.
function mainSign122(g,st){
 const {level,b}=g,shared=b.code==='LIB'&&level>0&&level+1<b.floors.length;
 if(shared&&st.lo!==level)return null;
 const {p,dx,dy}=landing122(st,level),a=Math.atan2(dx,-dy);
 const reach=shared?1.56:.54,w=shared?3.34:2.16;
 const x=p[0]-reach*dx,y=p[1]-reach*dy,z=b.code==='IB'?3.32:3.24;
 return {x,y,z,dx,dy,w,a,shared,half:Math.min(.245,w*.09)};
}
export function stairMesh122(g,box,label,pane){
 const {level,b}=g;
 const steel=0x425464,silver=0xb7c6c8,light=0xffefd4;
 for(const st of g.stairs){
  const {lo,i,H,layout}=st,from=lo===level,z=from?0:-H;
  const first=lo===0,last=lo+2===b.floors.length;
  const floor=lo+1;
  if(!layout){
   const sign=mainSign122(g,st);
   if(!sign)continue;
   const {shared,dx,dy,x,y,z,w,a,half}=sign;
   const title=shared?['↓ '+level+'F   楼梯   '+(level+2)+'F ↑','↓ '+level+'F   Stairs   '+(level+2)+'F ↑']:from?['上行  ·  '+(floor+1)+'F','Up  ·  '+(floor+1)+'F']:['下行  ·  '+floor+'F','Down  ·  '+floor+'F'];
   label(x,y,z,w,title,a);
   const base=z+half;
   for(const m of [-1,1])box(x-dy*w*.366*m,y+dx*w*.366*m,(g.f.h+base)/2,.038,.046,g.f.h-base,steel,a,5);
   box(x,y,base+.0205,w+.05,.112,.041,silver,a,5);
   continue;
  }
  const {sep,run,pad,n,point,dx,dy,width,blue}=layout;
  // Tie the landing finish to the rest of this building. The rear light is
  // recessed in a continuous metal channel, never suspended across the view.
  const accent={LIB:0x316570,IB:0x295881,CCTE:0x31606c,CCTW:0x824932,
   AB:0x47647c,ADB:0x815e45,WDR:0x805334,CC:0x67513b}[b.code];
  const colour=blue?0x184896:accent??0x31606c;
  const oak=b.code==='LIB'||b.code==='WDR',stone=oak?0xcf9966:blue?0xe6e2d8:0xdddcd6;
  const angle=Math.atan2(dy,dx),turn=Math.atan2(dx,-dy);
  const put=(t,u,h,w,d,r,c,role=0,pitch=0)=>{
   const [x,y]=point(t,u,0);box(x,y,z+h,w,d,r,c,angle,role,pitch);
  };
  const rise=H/(2*n),tread=run/n,d=run+pad;
  const slope=Math.atan2(H*.5,run),beam=Math.hypot(run,H*.5);
  for(const side of [-1,1]){
   const lane=side*sep/2;
   const up=side<0;
   const y=up?0:H,sign=up?1:-1,tilt=up?slope:-slope;
   // Each tread has a physical riser, a contrasting anti-slip nose, and a
   // continuous stringer underneath. No hidden wall in the walking channel.
   put(run*.5,lane,y+sign*H*.25-.196,beam,sep-.053,.223,0xd6d8d6,2,tilt);
   for(let j=0;j<n;j++){
    const t=tread*(j+.5),h=y+sign*(j+.5)*rise;
    put(t,lane,h-.014,tread+.004,sep-.069,rise+.027,stone,oak?3:0);
    put(t-sign*(tread*.5-.024),lane,h+rise*.5+.003,.044,sep-.105,.011,oak?0x896245:0x83898a,5);
   }
   for(const m of [-1,1]){
    const u=lane+m*(sep/2-.063),length=beam+.066;
    put(run/2,u,y+sign*H*.25+.054,length,.083,.29,blue?colour:0xc3cbd0,0,tilt);
    put(run/2,u,y+sign*H*.25+.981,length,.064,.072,oak||blue?0xa87245:steel,oak||blue?3:5,tilt);
    put(run/2,u,y+sign*H*.25+.574,length,.025,.027,silver,5,tilt);
    const count=Math.ceil(run/1.21);
    for(let j=0;j<=count;j++){
     const t=j*run/count,h=y+sign*H*.5*j/count;
     put(t,u,h+.503,.046,.046,.957,steel,5);
    }
   }
  }
  put(run+pad/2,0,H*.5-.099,pad,width,.198,stone,oak?3:1);
  put(run+.069,0,H*.5+.004,.087,width-.193,.013,silver,5);
  put(d-.055,0,H*.5+.481,.117,width,.962,colour);
  // An exterior screen behind the return is lit at the landing. The same
  // assembly is visible from either storey, shifted by exactly one rise.
  put(d-.012,0,H*.5,.123,width,H,0xe5e9e6,2);
  put(d-.105,0,H-.33,.155,width-.1,.23,steel,5);
  put(d-.181,0,H-.396,.055,width-.24,.054,light,4);
  const trim=oak?0xa87245:steel;
  const span=Math.min(.62,H*.5-1.61),panel=H*.5+1.071+span*.5;
  put(d-.094,0,panel,.048,width*.74,span,colour,8);
  for(const m of [-1,1]){
   put(d-.104,m*width*.377,panel,.056,.036,span+.056,trim,oak?3:5);
   put(d-.104,0,panel+m*(span/2+.013),.056,width*.754,.028,trim,oak?3:5);
  }
  // Face the approaching walker. The lower lane is always on the left
  // in this local frame, including cores rotated onto an east/west axis.
  const [tx,ty]=point(d-.179,0,0),arrow='←  '+floor+'F       '+(floor+1)+'F  →';
  label(tx,ty,z+panel,Math.min(width*.693,2.70,(span-.046)/.18),[arrow,arrow],turn);
  // Match the main room, from IB timber fins to LIB oak panelling.
  const wood=oak||b.code==='IB'||b.code==='CCTW'&&!blue||b.code==='CC';
  const dividers=b.code==='IB'?11:oak?7:b.code==='AB'?4:3;
  const rail=wood?0xb77e54:blue?0x9aafd5:0xc0c9c8;
  for(let j=0;j<dividers;j++){
   const u=width*((j+.5)/dividers-.5);
   put(d-.126,u,H*.5+.498,.029,width/dividers-.024,.891,wood?rail:colour,wood?3:2);
  }
  put(d-.112,0,H*.5+.988,.124,width-.075,.073,rail,wood?3:5);
  put(d-.154,0,H*.5+.938,.029,width-.142,.023,light,4);
  for(const m of [-1,1]){
   const u=m*(sep-.061);
   put(run+pad*.5,u,H*.5+.98,pad,.064,.071,steel,5);
   put(run+pad*.5,u,H*.5+.44,pad,.059,.878,blue?colour:0xbcc7c8,5);
   if(!blue){
    put(d/2,m*sep,H/2,d,.117,H,0xe9e7de,2);
    put(d/2,m*(sep-.065),H-.23,d,.048,.37,colour);
   }else{
    put(d/2,m*sep,H*.5,d,.111,H,0x275394,2);
    put(d/2,m*(sep-.064),H*.62,d,.031,.026,0xaccaf7,4);
   }
  }
  // Approaching from the west doors, the return screens the stair
  // entrance. The side plaque points along the public corridor.
  if(from&&b.code==='CCTW'&&i===1){
   const [cx,cy]=point(1.135,-sep-.124,0);
   label(cx,cy,1.61,2.07,[(level+1)+'F  西楼梯  →',(level+1)+'F  Stairs  →'],0);
   box(cx,cy-.055,1.61,2.14,.023,.438,steel,0,5);
   put(d*.5,-sep-.079,.115,d,.036,.23,steel,5);
   put(d*.5,-sep-.066,2.346,d,.015,.053,colour);
   for(const edge of [.043,d-.043])put(edge,-sep-.074,H*.5,.084,.032,H,silver,5);
  }
  // A blank side at the bottom/top is protected by a balustrade. On a
  // through floor the second lane instead opens into the adjoining flight.
  if(first||last){
   for(const m of [-1,1])if(m>0?first:last){
    const h=m>0?0:H;
    put(0,m*sep/2,h+.463,.096,sep,.935,colour);
    put(0,m*sep/2,h+.978,.123,sep,.069,steel,5);
    if(m>0&&!from)put(d*.5,0,-.103,d,width,.192,0xc6c9c8);
   }
  }
  // Continue the enclosure around the uppermost opening. At intermediate
  // landings the outbound flight already supplies the other three sides.
  if(!from&&last){
   const top=g.f.h;
   for(const m of [-1,1]){
    put(d*.5,m*sep,H+top*.5,d,.113,top,blue?0x275394:0xe9e7de,2);
    put(d*.5,m*(sep-.077),H+1.07,d,.049,.094,colour);
    put(d*.5,m*(sep-.079),H+.094,d,.049,.188,steel,5);
   }
   put(d-.012,0,H+top*.5,.117,width,top,0xe5e9e6,2);
   put(d-.086,0,H+1.07,.059,width,.094,colour);
  }
  if(from){
   // The next room is mounted at the turn. The shared high walls and
   // soffit prevent an outdoor sky or a tree appearing above the landing.
   const top=b.floors[lo+1].h;
   for(const m of [-1,1])put(d*.5,m*sep,H+top*.5,d,.113,top,blue?0x275394:0xe9e7de,2);
   put(d-.012,0,H+top*.5,.117,width,top,0xe5e9e6,2);
   put(d*.5,0,H+top,d,width,.174,0xe1e7e6);
   put(-2.93,0,H-.098,5.86,width*2.6,.18,stone,1);
   put(-5.83,0,H+top*.5,.13,width*2.6,top,0xd9e4e6,2);
  }else{
   // Project the floor underneath the opening to the lower landing.
   put(-3.43,0,-.094,6.86,width*2.86,.18,stone,1);
   put(-6.85,0,H*.5,.102,width*2.86,H,0xdcdfda,2);
   put(-6.78,0,1.07,.078,width*2.86,.067,steel,5);
   put(-6.75,0,2.15,.083,width*.83,1.35,colour,8);
  }
  const title=from?['上行  ↑  '+(floor+1)+'F','Up  ↑  '+(floor+1)+'F']:['下行  ↓  '+floor+'F','Down  ↓  '+floor+'F'];
  const lateral=from?-sep/2:sep/2,[x,y]=point(-.19,lateral,0);
  label(x,y,3.348,sep-.115,title,turn);
  const cap=3.348+.09*(sep-.115);
  for(const m of [-1,1]){
   const [px,py]=point(-.19,lateral+m*sep*.326,0);
   box(px,py,(g.f.h+cap)/2,.035,.035,g.f.h-cap,steel,0,5);
  }
  if(from||level===b.floors.length-1){
   const [bx,by]=point(-.138,0,0);
   box(bx,by,g.f.h-.122,width+.072,.355,.244,colour,turn);
   box(bx,by,g.f.h-.255,width-.099,.116,.022,light,turn,4);
  }
 }
}
// The collision raster intentionally excludes the stairwell. Extend
// camera clearance into the hall so an exit does not teleport the camera
// from above a flight to a first-person view in the doorway.
export function approach122(s,x,z){
 const atlas=s.atlas119,field=s.field111;
 if(atlas?.flight||field?.spiral)return {flight:atlas?.flight,weight:1};
 let closest=1,flight;
 const g=atlas?.current;
 if(g?.stairs?.length){
  for(const st of g.stairs){
   const {p,dx,dy}=landing122(st,g.level),a=x-p[0],b=z-p[1];
   if(Math.abs(a)>5||Math.abs(b)>5)continue;
   const front=a*dx+b*dy;
   // Both lanes share the same approach. Do not blend back to the floor
   // raster while walking through the gap between their handrails.
   const cross=st.layout?Math.max(0,Math.abs((z-st.layout.y)*dx-(x-st.layout.x)*dy)-st.layout.sep/2):
    Math.abs(b*dx-a*dy);
   const border=st.layout?(cross-st.r-.41)/.96:(cross-st.r-.045)/.48;
   const fade=st.layout?(front-.25)/.78:(front-.82)/1.26;
   const t=Math.max(0,(-front-.27)/3.65,fade,border);
   if(t<closest){closest=t;flight=st;}
  }
 }else if(s.scene==='sports-complex'&&field?.level<5){
  const u=x-91;
  if(u<0?field.level>1:field.level<4)
   closest=Math.max(0,(z-36.14)/3.65,(35.48-z)/.69,(Math.abs(u)-1.53)/.39);
 }
 if(closest>=1)return null;
 return {flight,weight:1-closest*closest*(3-2*closest)};
}
// A flight can remain active while the room changes storeys. Resolve its
// local survey on the *current* floor. Where the library bridge meets the
// next run at right angles, both runs share one continuous camera volume.
const surrounds=new WeakMap();
function lobby122(g,st){
 const anchor=g.stairs.find(q=>q.i===st.i&&q.lo===st.lo);
 let section=surrounds.get(anchor);
 if(section)return section;
 const {p}=landing122(st,g.level),walls=[],ends=[],runs=[];
 const group=st.layout?[anchor]:g.stairs.filter(q=>
  !q.layout&&q.i===st.i&&len(landing122(q,g.level).p,p)<1);
 for(const q of group){
  ends.push(landing122(q,g.level));
  if(!q.layout)for(const r of q.strips)runs.push({
   ...r,base:r.a[2]-(q.lo===g.level?0:q.H),radius:q.r+.185,H:q.H
  });
 }
 // The navigation mask is padded and quantized. Only the physical room
 // fittings before the floor cut-outs can obstruct the lens at eye height.
 for(let i=0;i<g.solidCount;i++){
  const [x,z,w,d,deg]=g.rects[i],a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const u=p[0]-x,v=p[1]-z;
  if(Math.abs(u*c+v*s)>w/2+8.5||Math.abs(v*c-u*s)>d/2+8.5)continue;
  walls.push({x,z,c,s,r:w/2+.124,t:d/2+.124});
 }
 const sign=st.layout?null:mainSign122(g,group.find(q=>q.lo===g.level)??anchor);
 section={walls,ends,runs,sign};
 for(const q of group)surrounds.set(q,section);
 return section;
}
function gap122(walls,x,z){
 let gap=6;
 for(let i=0;i<walls.length;i++){
  const {x:a,z:b,c,s,r,t}=walls[i],u=x-a,v=z-b;
  gap=Math.min(gap,Math.max(Math.abs(u*c+v*s)-r,Math.abs(v*c-u*s)-t));
 }
 return gap;
}
// Near a corner, dividing a few centimetres by the sine of a grazing
// angle can move the lens more than half a metre per degree. Extend the
// tangent of the bound instead. It lies below the physical 1/cosine curve
// and limits the change even when a wall is just behind the shoulders.
function wall122(clear,toward){
 const gap=Math.max(.036,clear),slope=4.6,k=Math.sqrt(gap/slope);
 return toward>k?gap/toward:(2*k-toward)*slope;
}
// A one radian yaw changes a point t metres down the arm by at most t
// metres. Scale the clearance response by 1/t so a distant corner does
// not amplify a small turn. The cap also bounds the near-field response.
function airLimit122(t,gap,cap){
 return t+Math.max(0,gap)*Math.min(cap,4.55/t);
}
export function stairBoom122(s,aim,sin,cos,angle,reach,st=s.atlas119.flight){
 const g=s.atlas119.current;
 const h=g.level===st.lo?0:st.H;
 const a=sin*Math.cos(angle),b=cos*Math.cos(angle),d=Math.sin(angle);
 let limit=Math.min(reach,3.94);
 if(st.layout){
  // The walking bands exclude the centre mullion, the two edges of the
  // landing and the adjacent storey. They are not walls at eye height.
  // Cast against the actual shaft and the undersides of the two runs.
  const {walls}=lobby122(g,st);
  const {x:X,y:Y,dx,dy,run,pad,sep}=st.layout;
  const f=(aim.x-X)*dx+(aim.z-Y)*dy-.77,u=(aim.z-Y)*dx-(aim.x-X)*dy;
  const v=a*dx+b*dy,w=b*dx-a*dy,H=st.H;
  const c=Math.max(.00001,Math.cos(angle));
  const floors=g.b.floors,down=st.lo?floors[st.lo-1].h:0;
  const top=floors[st.lo+1].h,up=st.lo+2<floors.length?top:0;
  limit=Math.min(limit,wall122(run+pad-.275-f,v/c)/c);
  for(let t=.045;t<=limit+.072;t+=.045){
   const along=f+v*t,lane=u+w*t,z=aim.y+d*t+h;
   const slope=.5*clamp(along/run,0,1),low=H*slope,high=H-low;
   // Each lane has a volume above *and* below it. Both are visible
   // across the same landing. The level can change partway through a
   // turn, so measure against the two actual adjacent rises.
   // On the last floor the upward run ends at a short guard rail.
   const next=H+up*slope;
   const left=Math.min(z-low-1.073,H+top-z-.47,
    Math.max(next-z-.47,z-next-1.073,up?-1:Math.abs(along)-.19));
   const right=Math.min(z+down*slope-1.073,H+top-up*slope-z-.47,
    Math.max(z-high-1.073,high-z-.47));
   const air=Math.min(Math.max(left,lane-.151),Math.max(right,-lane-.151));
   const sign=Math.max(Math.abs(along+.19)-.21,3.036+h-z);
   const room=along<1?Math.max(along+.31,gap122(walls,aim.x+a*t,aim.z+b*t)):6;
   // The side panels begin at the first riser, not at the far side
   // of the hall. A player walking across the frontage can look back
   // into the room without hitting a continuation of the shaft wall.
   const face=Math.abs(lane)-sep,wall=Math.max(-along-.17,Math.abs(face)-.164);
   const relax=.047*(1-c);
   const gap=Math.min(air,(wall+relax)/c,Math.max(face-.17,sign),(room+relax)/c);
   limit=Math.min(limit,airLimit122(t,gap,5.2));
  }
  return limit;
 }
 // The library bridge crosses its own approach in plan. Intersect the
 // optical arm with the union of the sloped volumes over the actual flights.
 // At the two ends keep the full width of the hall through the handrails.
 const {walls,ends,runs,sign}=lobby122(g,st);
 const cosAngle=Math.max(.00001,Math.cos(angle));
 // At the lip of a flight the shoulder can be centimetres from the rail.
 // The raised arm advances less in plan. Keep the vertical bounds in
 // metres even when the horizontal projection is nearly zero.
 const horizontal=gap=>(gap+.04*(1-cosAngle))/cosAngle;
 for(let t=.045;t<=limit+.072;t+=.045){
  const x=aim.x+a*t,y=aim.z+b*t,z=aim.y+d*t;
  let open=-Infinity;
  for(const end of ends){
   const approach=(x-end.p[0])*end.dx+(y-end.p[1])*end.dy;
   const side=(y-end.p[1])*end.dx-(x-end.p[0])*end.dy;
   open=Math.max(open,Math.min(1.94-approach,4-Math.abs(side)));
  }
  let gap=Math.min(horizontal(open),z-.25,g.f.h-z-.35);
  if(gap>0)gap=Math.min(gap,horizontal(gap122(walls,x,y)));
  for(const r of runs){
   const u=x-r.a[0],v=y-r.a[1],q=clamp(u*r.dx+v*r.dy,0,r.l);
   const plane=r.base+r.dz*q/r.l;
   const side=Math.sqrt((u-q*r.dx)**2+(v-q*r.dy)**2);
   gap=Math.max(gap,Math.min(horizontal(r.radius-side),z-plane-.65,plane+r.H-z-.48));
  }
  if(g.b.code==='IB'){
   // An adjacent segment may offer more headroom than the underside
   // of the actual stepped slab. Limit the union above this tread to
   // the next flight or the bridge lintel at its foot. The two rooms
   // use one vertical datum so crossing the mid-landing is continuous.
   const H=g.b.floors[st.lo+1].h;
   const rise=.5*H*(clamp((30-y)/6.3,0,1)+clamp((22.3-y)/6.3,0,1));
   const margin=.56+.23*clamp(Math.max(y-28.46,17.54-y),0,1);
   gap=Math.min(gap,st.H+rise-margin-z-h);
  }
  if(sign){
   const u=x-sign.x,v=y-sign.y;
   gap=Math.min(gap,Math.max(Math.abs(u*sign.dx+v*sign.dy)-.195,
    Math.abs(v*sign.dx-u*sign.dy)-sign.w*.5-.153,sign.z-sign.half-.157-z));
  }
  limit=Math.min(limit,airLimit122(t,gap,4.35));
 }
 return limit;
}
