// Walk every public flight through the same Travel and Passage substeps as the game.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {LocalPose} from '../../../dku-online/native/orbit.mjs';
import {Passage} from '../../../dku-online/native/passage.mjs';

import {installAB} from '../../../dku-online/native/ab/building.mjs';
import {blank,persist,restore,valid} from '../../../dku-online/native/save.mjs';
import {installAtlas119,buildings119} from '../../../dku-online/src/native87/atlas119.mjs';
import {structure119,signLayout119} from '../../../dku-online/src/native87/interiors119.mjs';

const read=name=>readFileSync(new URL('../../../dku-online/native/pack/'+name,import.meta.url));
const data=JSON.parse(read('campus.json')),k=data.meterScale;
const grids=Object.fromEntries(Object.keys(data.scenes).map(id=>[id,read(id+'.stand')]));
const s=new Motion(data,grids),pilot=new Passage(s),j=blank(s);
const ab=installAB(s),atlas=installAtlas119(s);
const storage=new Map();
const journal={getItem:key=>storage.get(key)??null,setItem:(key,v)=>storage.set(key,v)};
const existing=['field111/1/0/0/1/0','gallery94/1/0'];
j.progress.push(...existing);
function save(){
  atlas.stamp(j);
  persist(s,j,journal);
}

const noop=()=>{};
// Binding creates the plan button. The tests never open a graphical window.
const elt=()=>({append:noop,dataset:{}});
globalThis.document={head:elt(),body:elt(),createElement:elt};
try{
  atlas.bind({allowed:()=>true,say:zh=>zh,j,pilot,steering:{orbit:{}},save,
    clear:()=>pilot.cancel(),arrived:noop,stop:noop,transition:noop,
    toast:message=>assert.fail(message),back:key=>{
      assert(ab.place(ab.stops[key]),key);
      save();
    }});
}finally{delete globalThis.document;}


import {prepare} from '../../../dku-online/src/native87/footprint119.mjs';
import * as T from '../../../dku-online/vendor/three.module.js';
import {build119} from '../../../dku-online/src/native87/interiors119.mjs';
import {publicLens122} from '../../../dku-online/src/native87/hallways107.mjs';
import {shoulder122} from '../../../dku-online/src/native87/camera122.mjs';
import {landingView122} from '../../../dku-online/src/native87/camera122.mjs';
import {stairBoom122,approach122,landing122} from '../../../dku-online/src/native87/stairs122.mjs';
const lens={samples:0,maxDelta:0,raised:0,approaches:0,gates:0,maxGate:0,transverse:0,maxTransverse:0,seams:0,maxSeam:0,steepest:0,headerViews:0,releases:0};
function testApproach(g,st){
 const {p,dx,dy}=landing122(st,g.level);
 const sim={atlas119:{current:{level:g.level,stairs:[st]}}};
 for(const side of [-st.r,0,st.r]){
  let prev=0;
  for(let i=-410;i<=20;i++){
   const x=p[0]+dx*i/100-dy*side,z=p[1]+dy*i/100+dx*side;
   const v=approach122(sim,x,z);
   if(v)assert.equal(v.flight,st);
   const w=v?.weight??0;
   assert(w>=prev-1e-6&&w-prev<.0042,'landing blend '+[g.b.code,st.i,i,w]);
   if(i===-410)assert.equal(w,0);
   if(i>=-26)assert.equal(w,1);
   prev=w;lens.approaches++;
  }
 }
 const at=approach122({atlas119:{current:g}},p[0],p[1]);
 assert.equal(at?.weight,1);
}
// Walk both landings with the camera facing in and out. The navigation
// mask has a half-cell of rounding and an extra margin around floor openings.
// Treating it as a wall was enough to cut to the player's face for 40 ms.
function thresholdCamera(g,st){
 const sim={atlas119:{current:g,flight:st}};
 const {p,dx,dy}=landing122(st,g.level),yaw=Math.atan2(dx,dy);
 const check=(x,z,turn,pitch,old)=>{
  const aim={x,y:1.42,z},sin=Math.sin(turn),cos=Math.cos(turn);
  const probe=(a,d)=>stairBoom122(sim,aim,sin,cos,a,Math.max(d,4.8));
  const range=probe(pitch,4.8);
  const look=range<2.83?landingView122(range,pitch,probe):null;
  const name=[g.b.code,g.level+1,st.i,st.lo,x,z,turn,pitch];
  assert(look||range>=1.08,'eye cut at threshold '+name);
  const v=look?look.reach*Math.cos(look.angle)-look.lead:range*Math.cos(pitch);
  const y=look?look.reach*Math.sin(look.angle)-look.drop:range*Math.sin(pitch);
  const pt=[x+sin*v,y,z+cos*v];
  if(old){
   const d=Math.hypot(pt[0]-old[0],pt[1]-old[1],pt[2]-old[2]);
   assert(d<.32,'abrupt landing camera '+d+' at '+name);
   lens.maxGate=Math.max(lens.maxGate,d);
  }
  lens.gates++;return pt;
 };
 for(const pitch of [.198,.379]){
  for(const offset of [0,.28,-.28]){
   const x=p[0]-dy*offset,z=p[1]+dx*offset;
   let old;
   for(let n=0;n<=360;n++)old=check(x,z,yaw+n*Math.PI/180,pitch,old);
   for(const t of [0,Math.PI]){
    old=null;
    for(let i=0;i<=73;i++)old=check(x+dx*i/100,z+dy*i/100,yaw+t,pitch,old);
   }
  }
 }
}
// At a shared landing, stepping off one flight must not change the arm
// to that of the other run. Also exercise the flight object kept from the
// previous storey by the movement controller.
function releaseCamera(g,st){
 const {p,dx,dy}=landing122(st,g.level),on=g.level===st.lo;
 const prior=atlas.floor(g.b.id,on?g.level+1:g.level-1);
 const cross=prior.stairs.find(t=>t.i===st.i&&t.lo===st.lo);
 assert(cross&&cross!==st);
 const sim={atlas119:{current:g,flight:cross}};
 for(const side of [-.23,0,.23]){
  const x=p[0]+dx*.08-dy*side,z=p[1]+dy*.08+dx*side;
  const after=approach122({atlas119:{current:g}},x,z);
  assert.equal(after?.weight,1);
  const aim={x,y:1.42,z};
  for(const a of [.198,.379])for(let i=0;i<360;i+=2){
   const yaw=i*Math.PI/180,sin=Math.sin(yaw),cos=Math.cos(yaw);
   const lensFor=t=>stairBoom122(sim,aim,sin,cos,a,4.8,t);
   const original=lensFor(st),released=lensFor(after.flight);
   assert(Math.abs(original-released)<1e-6,'shared landing '+[g.b.code,g.level,st.i,yaw,original,released]);
   assert(Math.abs(original-lensFor(cross))<1e-6,'stale floor '+[g.b.code,g.level,st.i,yaw]);
   lens.releases++;
  }
 }
}
// Sweep the full-width sill including the centre-line, not just the
// navigation path on either side. Compare looking out across the lobby,
// looking back into either run, and glancing past the landing newel.
function transverseCamera(g,st){
 if(!st.layout||g.stairs.find(q=>q.i===st.i)!==st)return;
 const {x:X,y:Z,dx,dy,sep}=st.layout,sim={atlas119:{current:g}};
 const yaw=Math.atan2(dx,dy),width=sep+2*st.r,slices=2*Math.ceil(width/.032);
 for(const pitch of [.198,.311,.379])for(let j=-180;j<180;j+=15){
  const turn=yaw+j*Math.PI/180,sin=Math.sin(turn),cos=Math.cos(turn);
  let prior;
  for(let m=0;m<=slices;m++){
   const t=(m/slices-.5)*width,x=X-dy*t,z=Z+dx*t;
   const approach=approach122(sim,x,z);
   assert(approach?.weight===1);
   const aim={x,y:1.42,z};
   const probe=(a,d)=>stairBoom122(sim,aim,sin,cos,a,Math.max(d,4.8),approach.flight);
   const range=probe(pitch,4.8);
   const shot=range<2.83?landingView122(range,pitch,probe):null;
   const tag=[g.b.code,g.level,st.i,pitch,j,m];
   assert(shot||range>=1.08,'eye cut between lanes '+tag);
   const theta=shot?.angle??pitch;
   const v=(shot?.reach??range)*Math.cos(theta)-(shot?.lead??0);
   const h=(shot?.reach??range)*Math.sin(theta)-(shot?.drop??0);
   const delta=prior?Math.hypot(v-prior.v,h-prior.h):0;
   assert(delta<.32,'camera jump '+delta+' between lanes '+tag);
   lens.transverse++;lens.maxTransverse=Math.max(lens.maxTransverse,delta);
   lens.steepest=Math.max(lens.steepest,theta);
   prior={v,h};
  }
 }
}
// The DDA sees the stair opening as blocked. In the band where the hall
// and shaft both constrain the camera, walk across each grid edge. Include
// the corner by the blue wall, and the centre seam of the AB through floor.
function edgeCamera(g,st){
 if(!(g.b.code==='AB'&&g.level===1&&st.lo===0||
      g.b.code==='CCTW'&&!g.level&&[1,2].includes(st.i)||
      g.b.code==='LIB'&&g.level===2&&st.i===6&&st.lo===1))return;
 const sim={atlas119:{current:g},scene:'lobby',grids:{lobby:g.mask},
  data:{meterScale:g.k,scenes:{lobby:g}}};
 const end=landing122(st,g.level);
 const {x:X,y:Z,dx,dy}=st.layout??{...end,x:end.p[0],y:end.p[1]};
 // Use the rendered instance transforms. Mock only the two canvas calls
 // needed to paint the sign atlas, with no WebGL context.
 const cube=new T.BoxGeometry(),ctx={fillRect:noop,fillText:noop};
 let mesh;
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 try{mesh=build119(T,cube,sim,{lang:'zh'});}finally{delete globalThis.document;}
 const header=mesh.userData.headerLimit;
 assert.equal(typeof header,'function');
 for(const forward of [-1.5,-.9,-.4,0,.2])for(let j=-180;j<180;j+=10){
  const yaw=Math.atan2(dx,dy)+j*Math.PI/180,sin=Math.sin(yaw),cos=Math.cos(yaw);
  let prior;
  for(let i=-130;i<=130;i++){
   const side=i*.02,x=X+dx*forward-dy*side,z=Z+dy*forward+dx*side;
   if(!g.test(x*g.k,z*g.k)){prior=null;continue;}
   const v=approach122(sim,x,z),aim={x,y:1.42,z};
   if(!v)shoulder122(g,aim,sin,cos,4.8,1280/760);
   const probe=(a,d)=>publicLens122(sim,aim,sin,cos,a,Math.max(d,4.8),v,header,pitch);
   const pitch=.311,depth=probe(pitch,4.8);
   const pose=depth<2.83?landingView122(depth,pitch,probe):null;
   const r=pose?.reach??depth,a=pose?.angle??pitch;
   const h=r*Math.sin(a)-(pose?.drop??0),u=r*Math.cos(a)-(pose?.lead??0);
   const change=prior?Math.hypot(h-prior.h,u-prior.u):0;
   assert(pose||depth>=1.08,'camera cut by lobby grid');
   assert(change<.32,'sharp grid transition '+[g.b.code,forward,side,j,change]);
   prior={h,u};lens.seams++;lens.maxSeam=Math.max(lens.maxSeam,change);
  }
 }
 mesh.material.dispose();mesh.dispose();cube.dispose();
}
function landingCamera(g,st){
 if(!st.layout)return;
 const sim={atlas119:{current:g,flight:st}},l=st.layout;
 for(const side of [-.5,0,.5])for(const f of [-.16,0,.16]){
  const [x,z]=l.point(l.run+l.pad*.5+f,side*l.sep);
  const aim={x,z,y:1.42+st.H*(g.level===st.lo?.5:-.5)};
  let prev;
  for(let n=0;n<=360;n++){
   const sin=Math.sin(n*Math.PI/180),cos=Math.cos(n*Math.PI/180);
   const probe=(a,d)=>stairBoom122(sim,aim,sin,cos,a,Math.max(d,4.8));
   const pitch=.32,depth=probe(pitch,4.8);
   const pose=depth<2.83?landingView122(depth,pitch,probe):null;
   assert(pose||depth>=1.08,'cut to eye at '+[g.b.code,st.i,n]);
   const r=pose?.reach??depth,a=pose?.angle??pitch;
   const horiz=r*Math.cos(a)-(pose?.lead??0),y=r*Math.sin(a)-(pose?.drop??0);
   const dx=horiz*sin,dz=horiz*cos;
   if(prev){
    const delta=Math.hypot(dx-prev[0],y-prev[1],dz-prev[2]);
    assert(delta<.32,'view jump '+[g.b.code,st.i,delta]);
    lens.maxDelta=Math.max(lens.maxDelta,delta);
   }
   assert(f+(dx*l.dx+dz*l.dy)<l.pad*.5-.13);
   assert(Math.abs(side*l.sep+dz*l.dx-dx*l.dy)<l.sep-.11);
   prev=[dx,y,dz];lens.samples++;if(pose)lens.raised++;
  }
 }
}
const evidence=[],floors=[],signs=[],view=new LocalPose();
let smooth=0,throughCuts=0;
function height(){
 return atlas.current.b.floors.slice(0,atlas.current.level).reduce((n,f)=>n+f.h,0)+s.travel.height;
}
function roundTrip(tag){
 const want=[s.x,s.y,atlas.current,atlas.flight?.i,height()];
 save();const {blocked,j:v}=restore(s,journal);
 assert(!blocked&&valid(s,v),tag+' save rejected');
 s.travel.reset();Object.assign(s,{x:v.x,y:v.y});atlas.restore(v);
 s.travel.height=s.travel.floor=s.travel.platform(s.x,s.y,s.scene);
 assert.deepEqual([s.x,s.y,atlas.current,atlas.flight?.i,height()],want,tag+' invalid resume');
 assert(existing.every(t=>v.progress.includes(t)));
}
function followPath(g,st,run,back){
 const path=back?[...st.path].reverse():st.path;
 const tag=[g.b.code,g.level+1,st.i,run?'run':'walk',back?'down':'up'].join('/');
 assert(atlas.relocate(g,path[0]),tag);
 let ticks=0,swaps=0,air=0,max=0,progress=0,last=g.level;
 const origin=height();
 for(const [idx,point] of path.entries()){
  if(!idx)continue;
  for(let n=0;n<650;n++){
   const a=point[0]-s.x/k,b=point[1]-s.y/k,d=Math.hypot(a,b);
   if(d<(run?.073:.032))break;
   const f=height(),px=s.x,py=s.y,old=atlas.flight;
   s.loopJump=false;
   view.begin(s);
   const event=s.travel.step(s,a/d,b/d,run,0,true);
   view.finish(s);
   for(const q of [.25,.5,.75]){
    view.sample(s,q/60);
    if(last!==atlas.current.level){
     assert(old&&old===atlas.flight,tag+' disconnected before landing');
     // The lower and upper models have different height origins. A render
     // frame between ticks must still move along the same physical tread.
     const base=height()-s.travel.height,delta=height()-f;
     assert(Math.hypot(view.x-px-(s.x-px)*q,view.y-py-(s.y-py)*q)<1e-5,tag+' stalled at storey change');
     assert(Math.abs(base+view.height-f-q*delta)<.001,tag+' incorrect floor reference');
     assert(Math.abs(view.height-atlas.stairHeight(view.x,view.y))<1e-6,tag+' wrong flight');
     switches++;
    }else if(old&&old===atlas.flight&&Math.abs(f-height())>.001){
     assert(Math.hypot(view.x-px-(s.x-px)*q,view.y-py-(s.y-py)*q)<1e-5,tag+' single-tick brake');
     assert(Math.abs(view.height-atlas.stairHeight(view.x,view.y))<1e-6,tag+' floating pose');
     if(!s.clear(view.x,view.y))throughCuts++;
     smooth++;
    }
   }
   assert.equal(event,'',tag+' portal');
   if(s.travel.vertical)air++;
   assert(Math.hypot(s.x-px,s.y-py)/k<.12,tag+' position jumped');
   const delta=Math.abs(height()-f);
   assert(delta<.15,tag+' height jumped '+delta);max=Math.max(max,delta);ticks++;
   if(last!==atlas.current.level){swaps++;last=atlas.current.level;}
   assert(n<649,tag+' blocked at '+[s.x/k,s.y/k,height(),idx,point,last]);
   if(!run&&idx===2&&n===12)roundTrip(tag);
  }
  if(!run&&[3,4].includes(idx)&&atlas.flight)roundTrip(tag);
  if(atlas.flight)progress++;
 }
 assert.equal(atlas.current.level,g.level+(back?-1:1),tag);
 assert.equal(swaps,1,tag);assert(!atlas.flight,tag+' not released');
 assert.equal(air,0,tag+' no airborne steps');
 assert(Math.abs(Math.abs(height()-origin)-st.H)<.0001,tag);
 assert(progress>=3&&atlas.current.test(s.x,s.y),tag);
 roundTrip(tag);
 evidence.push({tag,rise:st.H,ticks,maxY:+max.toFixed(4),swaps,air});
}
// Each plate's upward edge meets its hangers. Exclude face contact, not
// positive volume. The instance transform has two tilt axes and a yaw.
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
function solid([x,y,z,w,d,h,,yaw=0,,pitch=0,roll=0]){
 const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(pitch),v=Math.sin(pitch),r=Math.cos(roll),t=Math.sin(roll);
 return {p:[x,y,z],bound:(w+d+h)*.5,r:[w*.5,d*.5,h*.5],axes:[[c*u,s*u,v],[c*v*t-s*r,s*v*t+c*r,-u*t],[-c*v*r-s*t,-s*v*r+c*t,u*r]]};
}
function inPlate(p,q){
 const d=q.p.map((x,i)=>x-p.p[i]);
 if(Math.max(Math.abs(d[0]),Math.abs(d[1]),Math.abs(d[2]))>=p.bound+q.bound)return false;
 function outside(a){
  const norm=dot(a,a);
  if(norm<1e-11)return false;
  let margin=Math.abs(dot(d,a))+.0005*Math.sqrt(norm);
  for(let i=0;i<3;i++)margin-=Math.abs(dot(p.axes[i],a))*p.r[i]+Math.abs(dot(q.axes[i],a))*q.r[i];
  return margin>=0;
 }
 if(p.axes.some(outside)||q.axes.some(outside))return false;
 for(const a of p.axes)for(const b of q.axes){
  if(outside([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]))return false;
 }
 return true;
}
function plateSolid([x,y,z,w,,a=0]){return solid([x,y,z,w,.086,Math.min(.49,w*.18),0,a])}
// Segment vs oriented box. A plate can clear a beam and still be unreadable
// from its aisle. Trace the middle of the text band from both approaches.
function crossesTextRay(p,q,b){
 let lo=.00001,hi=.99999;
 const offset=p.map((x,i)=>x-b.p[i]),delta=q.map((x,i)=>x-p[i]);
 for(const [i,a] of b.axes.entries()){
  const u=dot(offset,a),d=dot(delta,a),r=b.r[i];
  if(Math.abs(d)<1e-7){if(Math.abs(u)>r)return false;continue;}
  const m=(-r-u)/d,n=(r-u)/d;
  lo=Math.max(lo,Math.min(m,n));hi=Math.min(hi,Math.max(m,n));
  if(lo>hi)return false;
 }
 return true;
}
// Suspended stair signs must stay out of the line from the chase lens
// to the head when leaving the entrance and climbing the first metres.
function signCamera(g,st,cards){
 const sim={atlas119:{current:g,flight:st}};
 const {dx,dy}=landing122(st,g.level),sin=-dx,cos=-dy;
 const forward=g.level===st.lo,way=forward?st.path:[...st.path].reverse();
 for(const pitch of [.175,.255,.379,.56]){
  let distance=0;
  for(let k=1;k<way.length&&distance<4.35;k++){
   const a=way[k-1],b=way[k],span=Math.hypot(b[0]-a[0],b[1]-a[1]);
   for(let i=.008;i<span&&distance+i<4.35;i+=.041){
    const [x,z,h]=a.map((u,j)=>u+(b[j]-u)*i/span),height=h-(forward?0:st.H);
    const aim={x,z,y:height+1.42};
    const probe=(e,d)=>stairBoom122(sim,aim,sin,cos,e,Math.max(4.8,d));
    const depth=probe(pitch,4.8);
    const pose=depth<2.83?landingView122(depth,pitch,probe):null;
    const r=pose?.reach??depth,angle=pose?.angle??pitch;
    const back=r*Math.cos(angle)-(pose?.lead??0);
    const y=r*Math.sin(angle)-(pose?.drop??0);
    const eye=[x+sin*back,z+cos*back,aim.y+y];
    for(const card of cards){
     if(crossesTextRay(eye,[x,z,height+1.73],card))
      assert.fail('camera through stair sign '+[g.b.code,g.level+1,st.i,pitch,...eye,...card.p]);
    }
    lens.headerViews++;
   }
   distance+=span;
  }
 }
}
// Validate the central text field on both sides of each new opening.
let doorFaces=0;
function checkFaces(g,plate,others,boxes,tag){
 const [x,y,z]=plate.p,[ax,ay]=plate.axes[0];
 const upright=plate.axes[2],w=plate.r[0];
 for(const dir of [-1,1]){
  let found=false;
  face:for(const angle of [0,Math.PI/15,-Math.PI/15])for(const d of [3.6,2.8,4.4,5.2,2.15,1.65]){
   // At ADB 3209 a reading desk faces the door. Use the aisle to its
   // side, with the same ten text probes as the direct viewing positions.
   const offset=d*Math.sin(angle),head=d*Math.cos(angle)*dir;
   const a=x+ax*offset-ay*head,b=y+ay*offset+ax*head;
   if(!g.test(a*g.k,b*g.k))continue;
   const eye=[a,b,1.62];
   let clear=true;
   for(const u of [-.8,-.4,0,.4,.8])for(const h of [-.09,.09]){
    const p=plate.p.map((v,j)=>v+plate.axes[0][j]*w*u+upright[j]*h);
    if(boxes.some(q=>crossesTextRay(eye,p,q))||
     others.some(q=>q!==plate&&crossesTextRay(eye,p,q)))clear=false;
   }
   if(clear){found=true;break face;}
  }
  assert(found,'missing approach to '+tag+' on side '+dir);
  doorFaces++;
 }
}
let textRays=0;
function readAisle(card,eyes,solids,cards,what){
 for(const [x,y] of eyes)for(const z of [1.52,1.76,2.07]){
  const eye=[x,y,z];
  for(const u of [-.43,0,.43])for(const h of [-.075,.075]){
   const point=card.p.map((v,i)=>v+card.axes[0][i]*card.r[0]*u+card.axes[2][i]*h);
   for(const b of [solids,cards])for(const item of b){
    if(item!==card&&crossesTextRay(eye,point,item))assert.fail(what+' obscured from '+eye+' by '+item.p);
   }
   textRays++;
  }
 }
}
let migrations=0,numPlates=0,switches=0;
for(const b of buildings119)for(const [n,f] of b.floors.entries()){
 const g=atlas.floor(b.id,n);
 assert(!g.unreachable&&!g.adjustments.length,[b.code,n,'walk mask']);
 let boxes=[],plates=[],panes=0;
 structure119(g,(...a)=>boxes.push(a),(...a)=>plates.push(a),()=>panes++);
 floors.push([b.code,n+1,g.stairs.length,boxes.length,plates.length,panes]);
 const solids=boxes.map(solid),cards=plates.map(plateSolid);
 for(const [i,plate] of cards.entries()){
  const name=b.code+' '+(n+1)+'F '+plates[i][4][0];
  for(let j=0;j<i;j++)assert(!inPlate(plate,cards[j]),name+' crosses '+plates[j][4][0]);
  for(let j=0;j<solids.length;j++){
   const other=solids[j];
   if(Math.abs(plate.p[0]-other.p[0])+Math.abs(plate.p[1]-other.p[1])>2*(plate.bound+other.bound))continue;
   if(inPlate(plate,other))assert.fail(name+' intersects '+boxes[j].slice(0,6));
  }
  const caption=plates[i][4][1];
  if(plates[i][2]===2.969||/^Service 0/.test(caption))
   checkFaces(g,plate,cards,solids,name);
  if(caption==='Community Café'){
   // Two separate wood-mounted headers. The west stair's solid return
   // hides the middle of the back fascia from the aisle beside the flight.
   const eyes=plate.p[1]<4.6?[[25.6,2.58],[24.5,2.45],[26.55,2.6],[25.1,2.25]]:
    [[27.8,8],[27.4,9.2],[28.3,8.4],[28.62,6.51]];
   for(const [x,y] of eyes)assert(g.test(x*g.k,y*g.k),name+' test point outside public aisle '+[x,y]);
   readAisle(plate,eyes,solids,cards,name);
  }
  if(caption==='Lake tables')readAisle(plate,[[9.78,6],[8.2,6],[7.58,4.11],[3.05,4.35]],solids,cards,name);
  if(caption==='Family Mart'||caption==='Gift shop')readAisle(plate,[[16.3,16],[15.2,19.2],[15,13.2],[10,16]],solids,cards,name);
  numPlates++;
 }
 for(const [i,[,,cn,en]]of g.poi.entries()){
  if(f.omitSigns?.includes(i)||f.dome||i>30)continue;
  const {x,y,angle,width}=signLayout119(g,i);
  assert(plates.some(([u,v,z,w,[a,c],t=0])=>a===cn&&c===en&&u===x&&v===y&&t===angle&&w===width),cn);
  if(en==='Family Mart'||en==='Gift shop'){
   assert(x>13.2&&Math.abs(y-16)<.01&&width<3.6&&angle===Math.PI/2);
   for(const side of [-1,1])assert(boxes.some(([X,Y,z,w,d,h])=>Math.abs(X-x)<.01&&Math.abs(Y-y-side*.35*width)<.01&&h>.99&&w<.05&&z>3.2));
   signs.push([cn,en,x,y,angle,width]);
  }
 }
 for(const st of g.stairs){
  testApproach(g,st);landingCamera(g,st);thresholdCamera(g,st);releaseCamera(g,st);transverseCamera(g,st);edgeCamera(g,st);
  signCamera(g,st,cards);
  // Check 1.96 m of head and shoulder clearance in both room sections.
  for(const {a,b:end,l,dx,dy,dz} of st.strips)for(let t=0;t<=l;t+=.13){
   const z=a[2]+t/l*dz;if(n===st.lo?z>st.H*.6:z<st.H*.4)continue;
   const X=a[0]+t*dx,Y=a[1]+t*dy,Z=z-(n===st.lo?0:st.H);
   for(const [x,y,h,w,d,r,c,angle=0,role=0,pitch=0] of boxes){
    if(Math.abs(X-x)+Math.abs(Y-y)>w+d+1)continue;
    const u=(X-x)*Math.cos(angle)+(Y-y)*Math.sin(angle),v=(Y-y)*Math.cos(angle)-(X-x)*Math.sin(angle);
    if(Math.abs(u)>w/2+.18||Math.abs(v)>d/2+.18)continue;
    const H=h+u*Math.tan(pitch);
    if(H+r*.5<Z+.475||H-r*.5>Z+1.96)continue;
    assert.fail('head/torso obstructed '+[b.code,n,st.i,X,Y,Z,x,y,h,w,d,r]);
   }
  }
  for(const fast of [false,true])followPath(g,st,fast,n!==st.lo);
 }
 if(g.cuts.length||g.cores.some(q=>q[2]==='lift')){
  const floors=b.floors.map(f=>f.legacyWell?{...f,voids:[...f.voids,f.legacyWell]}:f);
  const old=prepare({...b,floors},n,k,true);
  for(let p=0;p<old.w*old.h;p++){
   const x=p%old.w,y=Math.floor(p/old.w);
   if(!old.test(x,y)||g.test(x,y))continue;
   const v={scene:b.id,x,y,progress:['floor119/'+b.id+'/'+(n+1)]};
   atlas.migrate(v);assert(g.test(v.x,v.y),'old save '+[b.code,n,x,y]);migrations++;
  }
 }
}
assert.equal(signs.length,2);
assert.equal(floors.length,32);
assert(evidence.length>=180);
let guided=0;
for(const b of buildings119)for(const [n] of b.floors.entries())for(const [end] of b.floors.entries()){
 if(n===end)continue;
 const g=atlas.floor(b.id,n),dest=atlas.floor(b.id,end),target=dest.poi.at(-1);
 assert(atlas.relocate(g,g.poi[0]));
 const trip=atlas.journey(dest,target,'stairs'),tag=b.code+' '+n+' to '+end;
 assert.equal(trip.trips.filter(t=>t.via==='stair').length,Math.abs(end-n));
 assert(atlas.follow(trip));
 let changes=0;
 for(let tick=0;tick<60*300&&pilot.route;tick++){
  const prior=atlas.current,route=pilot.route;
  const result=pilot.tick();
  if(atlas.current!==prior){changes++;assert(atlas.flight);}
  assert.notEqual(result,'blocked',tag+' at '+[s.x/k,s.y/k,route.cursor]);
  if(result==='arrived')atlas.advance(route);
 }
 assert.equal(changes,Math.abs(end-n),tag);
 assert.equal(atlas.current,dest);
 assert(Math.hypot(s.x/k-target[0],s.y/k-target[1])<.02,tag);
 guided++;
}
assert(throughCuts>1000);
assert(lens.samples>250000);
assert(lens.seams>80000&&lens.transverse>630000);
assert(numPlates>450);
assert.equal(textRays,360);
assert.equal(doorFaces,106);
assert.equal(switches,evidence.length*3);
const report={numPlates,doorFaces,textRays,switches,lens,floors,signs,migrations,guided,smooth,throughCuts,flights:evidence.length/4,cases:evidence.length,evidence};
if(process.env.STAIRS_REPORT)writeFileSync(process.env.STAIRS_REPORT,JSON.stringify(report,null,2));
console.log('Pass',report.flights,'up/down links',evidence.length,'walk+run tests',migrations,'prior cells migrated',guided,'stairs routes');
