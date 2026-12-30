import {gsc119} from './gsc119.mjs';
import {library119} from './lib119.mjs';
import {ib119} from './ib119.mjs';
import {community119} from './community119.mjs';
import {campus119} from './campus119.mjs';
import {surface122,route122,step122,landing122} from './stairs122.mjs';
import {prepare,trace119} from './footprint119.mjs';
import {directory119} from './map119.mjs';

export const buildings119=[library119,ib119,...community119,...campus119,gsc119];
const wing='academic-annex119',academic='academic-building';
const record='floor119/';
export function installAtlas119(s){
 const k=s.data.meterScale,buildings=new Map(buildings119.map(b=>[b.id,b])),cache=new Map();
 let current=null,backup=null,ui=null,host=null,flight=null;
 const setFlight=st=>{flight=st;};
 function stairHeight(x,y){
  if(!flight||current?.b.id!==s.scene)return null;
  const h=surface122(flight,x/k,y/k,0,current.level);
  return h===null?null:h-(current.level===flight.lo?0:flight.H);
 }
 s.travel.publicPlatform=(x,y,scene)=>{
  if(!flight||current?.b.id!==scene)return null;
  return stairHeight(x,y)??s.travel.floor;
 };
 const {scenes,targets}=s.data;
 scenes[wing]={w:1,h:1,doors:[],rooms:[],boxes:{},slice:[0,0],floor:1};
 s.grids[wing]=new Uint8Array(1);
 function floor(id,n=0){
  const b=buildings.get(id);if(!Number.isInteger(n)||!b?.floors[n])return null;
  const key=id+'/'+n;
  if(!cache.has(key)){
   const g=prepare(b,n,k);
   const keys=(backup?.id===id?backup.info:scenes[id]).doors;
   g.doors=keys.map(id=>s.doors[id]).filter(d=>d.active);
   cache.set(key,g);
  }
  return cache.get(key);
 }
 function unmount(){
  flight=null;
  if(!backup)return;
  const {id,info,mask,near,originals,doors}=backup;
  scenes[id]=info;s.grids[id]=mask;
  if(near)s.nearby.set(id,near);else s.nearby.delete(id);
  for(const [t,x,y] of originals){t.x=x;t.y=y;}
  for(const door of doors)s.doors[door.id]=door;
  backup=current=null;api.observing=false;
 }
 function mount(g){
  if(current===g)return;
  unmount();
  const id=g.b.id,info=scenes[id],near=s.nearby.get(id);
  backup={id,info,mask:s.grids[id],near,originals:[],doors:info.doors.map(key=>s.doors[key])};
  const doors=[];
  if(!g.level)for(const [i,d] of g.doors.entries()){
   const pos=g.entries[i];if(!pos)continue;
   doors.push(d.id);
   s.doors[d.id]={...d,inside:{...d.inside,x:pos[0]*k,y:pos[1]*k}};
  }
  scenes[id]={...info,w:g.w,h:g.h,doors,boxes:{chairs:g.seats},floor:g.level+1,rooms:[]};
  s.grids[id]=g.mask;
  const now=[];
  for(const t of near||[]){
   const p=g.anchors[t.id];if(!p)continue;
   backup.originals.push([t,t.x,t.y]);t.x=p[0]*k;t.y=p[1]*k;now.push(t);
  }
  s.nearby.set(id,now);current=g;
 }
 function stairStep(dx,dy,guide){
  if(!current||current.b.id!==s.scene||!current.stairs.length)return false;
  return step122(s,k,current,flight,dx,dy,guide,(n,st)=>{
   mount(floor(s.scene,n));flight=st;
   s.seatTarget=null;s.loopJump=true;
  },setFlight);
 }
 function arrive(){
  flight=null;
  if(!buildings.has(s.scene)){unmount();return;}
  const g=floor(s.scene);
  mount(g);
  const d=s.doors[s.last],p=d?.scene===s.scene&&scenes[s.scene].doors.includes(d.id)?d.inside:null;
  if(p){s.x=p.x;s.y=p.y;}
  else [s.x,s.y]=(g.entries[0]||g.f.join||g.cores[0]).slice(0,2).map(x=>x*k);
 }
 function saved(v){
  const r=Array.isArray(v.progress)&&v.progress.find(t=>typeof t==='string'&&t.startsWith(record));
  if(!r)return null;
  return r.slice(record.length).startsWith(v.scene+'/')?floor(v.scene,Number(r.split('/')[2])-1):null;
 }
 function savedFlight(v,g){
  const key=v.progress.find(p=>typeof p==='string'&&p.startsWith(record))?.split('/');
  if(!key||key.length!==5)return null;
  const st=g.stairs.find(s=>s.lo===Number(key[3])&&s.i===Number(key[4]));
  if(!st)return null;
  const h=surface122(st,v.x/k,v.y/k,0,g.level);
  if(h===null||(g.level===st.lo?h>st.H*.516:h<st.H*.484))return null;
  return st;
 }
 // V117.8 marked the narrow strip beneath the IB timber lining as open.
 // Only repair those cells, on the original floor, leaving all unrelated
 // invalid or corrupt saves to the ordinary schema and position checks.
 function migrate(v){
  if(!buildings.has(v.scene)||!Number.isFinite(v.x+v.y))return;
  const g=saved(v);
  if(!g||g.test(v.x,v.y)||savedFlight(v,g))return;
  // Only migrate a verified old walkable cell consumed by a larger shaft
  // or by the newly solid approach to a projecting lift door.
  const landing=g.cores.some(([x,y,t])=>t==='lift'&&Math.abs(v.x/k-x)<1.79&&v.y/k>y-.81&&v.y/k<y);
  if(landing||g.cuts.some(([x,y,u,d])=>v.x/k>x-.66&&v.y/k>y-.66&&v.x/k<u+.66&&v.y/k<d+.66)){
   if(!g.before122){
    const floors=g.b.floors.map(f=>f.legacyWell?{...f,voids:[...f.voids,f.legacyWell]}:f);
    g.before122=prepare({...g.b,floors},g.level,k,true).test;
   }
   if(g.before122(v.x,v.y)){
    const [x,y]=g.closestWalkable(v.x/k,v.y/k);v.x=x*k;v.y=y*k;return;
   }
  }
  if(g.f.previous){
   // Reconstruct V117.9 only on a blocked save. Do not accept arbitrary
   // out-of-bounds, wall, furniture or void coordinates.
   const p=g.f.previous;
   if(!g.before){
    const floors=g.b.floors.slice();
    floors[g.level]={...g.f,props:g.f.props.slice(0,p.props),walls:g.f.walls.slice(0,p.walls),poi:[]};
    g.before=prepare({...g.b,floors},g.level,k).test;
   }
   if(!g.before(v.x,v.y))return;
   const q=g.closestWalkable(v.x/k,v.y/k);
   v.x=q[0]*k;v.y=q[1]*k;return;
  }
  if(v.scene!=='innovation-building')return;
  const x=Math.round(v.x),y=Math.round(v.y);
  const left=Math.ceil((43.2-.32)*k),right=Math.floor((43.55+.32)*k);
  if(x<left||x>right||y<(16.03-.32)*k||y>(29.97+.32)*k)return;
  const sides=x-left<right-x?[left-1,right+1]:[right+1,left-1];
  for(const sx of sides)if(g.test(sx,v.y)){v.x=sx;return;}
 }
 function valid(v){
  const g=saved(v);
  if(g)return g.test(v.x,v.y)||!!savedFlight(v,g);
  if(v.scene===wing||!Number.isFinite(v.x+v.y)||v.x<0||v.y<0)return false;
  const old=backup?.id===v.scene?backup:null,info=old?.info||scenes[v.scene],mask=old?.mask||s.grids[v.scene];
  const i=Math.round(v.x)+info.w*Math.round(v.y);
  return v.x<=info.w-1&&v.y<=info.h-1&&!!(mask[i>>3]&(1<<(i&7)));
 }
 function restore(v){
  unmount();
  if(!buildings.has(v.scene))return;
  const g=saved(v);
  if(g){mount(g);flight=savedFlight(v,g);}else arrive();
 }
 function stamp(j){
  if(current&&current.b.id!==s.scene)unmount();
  const index=j.progress.findIndex(t=>t.startsWith(record));
  if(current){
   const r=record+current.b.id+'/'+(current.level+1)+(flight?'/'+flight.lo+'/'+flight.i:'');
   if(index!==-1)j.progress[index]=r;
   else if(j.progress.length<500)j.progress.push(r);
   else throw Error('No journal space for level');
  }else if(index!==-1)j.progress.splice(index,1);
 }
 function relocate(g,p,yaw=0,transfer=false){
  if(!host.allowed()||!p||!g?.test(p[0]*k,p[1]*k))return false;
  const id=g.b.id,fromAB=s.ab?.active(),same=id===s.scene;
  const door=id===wing?s.ab.entries.west:same?s.doors[s.last]:g.doors[0];
  if(!door)return false;
  host.clear();s.travel.reset();flight=null;mount(g);
  Object.assign(s,{scene:id,x:p[0]*k,y:p[1]*k,last:door.id,lock:door.id,seatTarget:null,path:[],portal:false,loopJump:true,
   closeup:false,sight:null,facing:[-Math.sin(yaw),-Math.cos(yaw)]});
  if(!same)s.returnVia=null;
  host.j.marker='';host.j.view=4;
  if(fromAB)host.transition();
  Object.assign(host.steering.orbit,{yaw,goal:yaw,tilt:.015,pitch:.015});
  host.arrived();if(!transfer)host.stop();host.save();return true;
 }
 function leave(i){
  if(!host.allowed())return;
  if(current.b.id===wing)return host.back(current.f.join[2]);
  // The floor map has one exit shortcut. Follow the current building's
  // saved entry (including side passages) unless an exit was requested.
  const g=current,d=(i==null?g.doors.find(d=>d.id===s.last):g.doors[i])||g.doors[0];
  const {point:p,nx,nz}=s.landing(d);
  if(!s.clear(p.x,p.y,'campus'))return host.toast(host.say('请换一个出口','Try a different exit'));
  host.clear();s.travel.reset();unmount();
  Object.assign(s,{scene:'campus',x:p.x,y:p.y,last:d.id,lock:d.id,seatTarget:null,path:[],portal:false,returnVia:null,loopJump:true,facing:[nx,nz]});
  const yaw=Math.atan2(-nx,-nz);
  Object.assign(host.steering.orbit,{yaw,goal:yaw,tilt:0,pitch:0});
  host.arrived();host.stop();host.save();
 }
 function cross(){
  const g=floor(current.bridge[2],current.level);
  if(g?.bridge)relocate(g,g.bridge,g.b.code==='CCTE'?-Math.PI/2:Math.PI/2);
 }
 function trace(g,start,end){
  if(!flight||g!==current||Math.hypot(start[0]-s.x,start[1]-s.y)>.01)return trace119(g,start,end);
  // If navigation starts between floors, first walk back to this level's
  // landing. Find the closest point on the same run, not a shortcut across it.
  const path=route122(flight,g.level);
  let at=0,min=Infinity,probe;
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i];
   const x=Math.min(Math.max(start[0]/k,Math.min(a[0],b[0])),Math.max(a[0],b[0]));
   const y=Math.min(Math.max(start[1]/k,Math.min(a[1],b[1])),Math.max(a[1],b[1]));
   const d=Math.hypot(x*k-start[0],y*k-start[1]);
   if(d<min){min=d;at=i;probe=[x*k,y*k];}
  }
  const back=path.slice(0,at).reverse().map(([x,y])=>[x*k,y*k]);
  const tail=trace119(g,back.at(-1),end);
  return tail?[start,probe,...back,...tail]:null;
 }
 function path(p){
  if(!current)return null;
  const points=trace(current,[s.x,s.y],[p[0]*k,p[1]*k]);
  if(!points)return null;
  return {points,indoor119:s.scene,via:'',all:[],transfers:[],speed:3.3,
   cost:points.reduce((v,t,i)=>v+(i?Math.hypot(t[0]-points[i-1][0],t[1]-points[i-1][1]):0),0)};
 }
 function walk(p){
  const r=path(p);
  if(!host.allowed()||!r)return false;
  host.stop();host.j.marker='';s.path=[];s.seatTarget=null;host.arrived();return host.pilot.start(r);
 }
 // A journey holds only floor references and local targets. Every walking
 // segment is routed over its own mask. Only matched lifts, stairs or the
 // linked third-floor bridge transfer between scene coordinate systems.
 function journey(dest,target,mode=false){
  const liftOnly=mode===true,stairOnly=mode==='stairs';
  const from=api.current;
  if(!from||!dest||!target||!dest.test(target[0]*k,target[1]*k))return null;
  const trips=[];
  function segment(g,start,end){
   const points=trace(g,[start[0]*k,start[1]*k],[end[0]*k,end[1]*k]);
   if(!points)return null;
   let length=0;
   for(let i=1;i<points.length;i++)length+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
   return {g,start,end,length:length/k,points};
  }
  function same(g,start,z,end){
   if(g===z){
    const leg=segment(g,start,end);
    if(!leg)return false;
    trips.push(leg);return true;
   }
   // An explicit stairs route can continue through successive landings.
   // Re-route on each intervening mask (LIB changes axes, IB crosses a bridge).
   if(stairOnly&&Math.abs(g.level-z.level)>1){
    const next=floor(g.b.id,g.level+Math.sign(z.level-g.level));
    const options=next.stairs.filter(st=>st.lo===Math.min(g.level,next.level));
    let choice=null;
    for(const st of options){
     const path=route122(st,g.level);
     const leg=segment(g,start,path[0]);
     if(!leg)continue;
     const length=leg.length+st.length;
     if(!choice||length<choice.length)choice={length,st,path,leg};
    }
    if(!choice)return false;
    const {st,path,leg,length}=choice;
    leg.stair={start:leg.points.length,lo:st.lo,i:st.i};
    leg.points.push(...path.slice(1).map(([x,y])=>[x*k,y*k]));
    leg.end=path.at(-1);leg.length=length;leg.via='stair';trips.push(leg);
    return same(next,leg.end,z,end);
   }
   let best=null;
   for(const [i,origin] of g.cores.entries()){
    const landing=z.cores[i],type=origin[2];
    if(liftOnly&&type!=='lift'||stairOnly&&type!=='stair'||!landing||landing[2]!==type)continue;
    if(type!=='lift'&&Math.abs(g.level-z.level)>1)continue;
    const st=type==='stair'?g.stairs.find(t=>t.i===i&&t.lo===Math.min(g.level,z.level)):null;
    if(type==='stair'&&!st)continue;
    const path=st?route122(st,g.level):null;
    const a=segment(g,start,path?path[0]:origin),b=segment(z,path?path.at(-1):landing,end);
    if(!a||!b)continue;
    if(path){
     a.stair={start:a.points.length,lo:st.lo,i};
     a.points.push(...path.slice(1).map(([x,y])=>[x*k,y*k]));
     a.end=path.at(-1);a.length+=st.length;
    }
    const distance=a.length+b.length;
    if(!best||best.distance>distance)best={distance,a,b,type};
   }
   if(!best)return false;
   best.a.via=best.type;trips.push(best.a,best.b);return true;
  }
  const origin=[s.x/k,s.y/k];
  if(from.b===dest.b){
   if(!same(from,origin,dest,target))return null;
  }else{
   const a=floor(from.b.id,2),b=floor(dest.b.id,2);
   if(a?.bridge?.[2]!==dest.b.id||b?.bridge?.[2]!==from.b.id)return null;
   if(!same(from,origin,a,a.bridge))return null;
   trips[trips.length-1].via='bridge';
   if(!same(b,b.bridge,dest,target))return null;
  }
  return {trips,target,length:trips.reduce((v,t)=>v+t.length,0)};
 }
 function follow(plan,index=0){
  const leg=plan?.trips[index];
  if(!leg||!host.allowed())return false;
  if(index===0){
   if(leg.g!==api.current||Math.hypot(s.x/k-leg.start[0],s.y/k-leg.start[1])>.05)return false;
   host.stop();host.j.marker='';s.path=[];s.seatTarget=null;host.arrived();
  }else if(plan.trips[index-1].stair){
   if(api.current!==leg.g||flight||Math.hypot(s.x/k-leg.start[0],s.y/k-leg.start[1])>.03)return false;
   host.save();
  }else{
   if(api.current!==plan.trips[index-1].g)return false;
   const yaw=leg.start===leg.g.bridge?(leg.g.b.code==='CCTE'?-Math.PI/2:Math.PI/2):0;
   if(!relocate(leg.g,leg.start,yaw,true))return false;
  }
  const route={points:leg.points,indoor119:leg.g.b.id,via:'',all:[],transfers:[],speed:3.3,
    cost:leg.length*k,trip119:plan,index119:index,stair119:leg.stair};
  return host.pilot.start(route);
 }
 function advance(route){
  const plan=route?.trip119,next=route?.index119+1;
  if(!plan)return false;
  if(next===plan.trips.length){host.save();return false;}
  if(!follow(plan,next))host.toast(host.say('路线已暂停，请重新选点。','Route paused. Choose a stop again.'));
  return true;
 }
 function plan(id){
  const key=typeof id==='string'?id:id?.id;
  const target=targets[key];
  if(current.anchors[key])return path(current.anchors[key]);
  if(target?.scene===s.scene&&key)return null;
  const p=current.level?current.cores[0]:current.entries[0]||current.f.join;
  const route=p&&path(p);
  if(route)route.via=s.last;
  return route;
 }
 function action(){
  if(!current)return null;
  const near=p=>p&&Math.hypot(s.x/k-p[0],s.y/k-p[1])<1.88;
  if(near(current.bridge))return {name:host.say('通过三层连桥','Cross the bridge'),run:cross};
  if(near(current.f.join))return {name:host.say('返回中庭侧','Return to atrium'),run:()=>leave()};
  const core=flight?.i??current.cores.findIndex((p,i)=>near(p)||current.stairs.some(st=>st.i===i&&near(landing122(st,current.level).p)));
  if(core>=0)return {name:host.say('切换楼层','Change floor'),run:()=>ui.open(core)};
  return null;
 }
 function frame(visible,online){
  if(current&&(s.scene!==current.b.id||online))unmount();
  ui.frame(visible&&!!current,action());
 }
 const api={stairStep,stairHeight,get flight(){return flight;},journey,follow,advance,observing:false,floor,restore,stamp,valid,migrate,arrive,frame,leave,walk,path,plan,relocate,cross,buildings,
  supports:id=>buildings.has(id),active:()=>current?.b.id===s.scene,
  inWing:(scene,door)=>scene===wing&&door?.scene===academic,
  get current(){return current?.b.id===s.scene?current:null;},
  bind(h){host=h;ui=directory119(s,api,h);},
  open(){ui.open(-1);},
  show(body){ui.show(body);},
  connect(n){const g=floor(wing,n);return relocate(g,g.f.join);},
  interact(){const choice=action();if(!choice||!host.allowed())return false;choice.run();return true;}
 };
 return s.atlas119=api;
}
