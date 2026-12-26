import {makeFloor,levels,floorOf} from './floor.mjs';
import {navigatorFor} from './paths.mjs';
import {stops,places} from './places.mjs';
import g from './plan.mjs';
export const AB='academic-building';
const ORIGIN=512, spacing=512;
export function installAB(s){
 const field=makeFloor(),graph=navigatorFor(field,true);
 const scale=s.data.meterScale, entries={},roster=[],doors=[];
 const world=(x,y)=>[(x-ORIGIN)/scale,(y-ORIGIN)/scale];
 const screen=(x,y)=>[ORIGIN+scale*x,ORIGIN-scale*y];
 const xy=(x,y)=>{const [a,b]=screen(x,y);return {x:a,y:b}};
 const asLocal=(x,y)=>({x:(x-ORIGIN)/scale,y:(ORIGIN-y)/scale});
 const atGame=(x,y,last)=>field.sample((x-ORIGIN)/scale,(ORIGIN-y)/scale,last);
 const here=()=>atGame(s.x,s.y,s.travel.floor);
 const active=()=>s.ab===api&&s.scene===AB;
 const nearEntry=()=>doors.some(d=>Math.hypot(s.x-d.outside.x,s.y-d.outside.y)<42);
 const resolve=p=>field.nearest(p.x,p.y,p.k);
 function migrate(v){
  if(v?.scene!==AB||!Number.isFinite(v.x+v.y))return;
  if(v.x<380){
   const old=s.data.scenes[AB],grid=s.grids[AB];
   const i=Math.round(v.y)*old.w+Math.round(v.x);
   if(v.x<0||v.y<0||v.x>old.w-1||v.y>old.h-1||!(grid[i>>3]&(1<<(i&7))))return;
   const d=s.doors[v.last];if(d?.scene===AB)Object.assign(v,s.doors[d.replacement||d.id].inside);
  }else if(s.doors[v.last]?.scene===AB){
   // A new partition can enclose an old standing point even if its floor is
   // still clear. Recover to a connected point on the original level.
   const now=decode(v);
   if(now&&(now.k>=3||graph.connected(now)))return;
   const k=Math.round((v.x-ORIGIN)/spacing),q=asLocal(v.x-k*spacing,v.y);
   const p=field.priorPoint(q.x,q.y,k,graph.connected);
   if(p){const safe=xy(p.x,p.y);v.x=safe.x+k*spacing;v.y=safe.y;}
  }
 }
 function decode(v){
  if(!Number.isFinite(v.x+v.y))return null;
  const k=Math.round((v.x-ORIGIN)/spacing);
  const {x,y}=asLocal(v.x-k*spacing,v.y);
  if(k===0&&field.eventOn&&Math.hypot(x-.1,y+2.17)<1.36)return field.nearest(x,y,0,1.75);
  const p=field.point(x,y,k);
  if(p)return p;
  // Removing the v2 floor offset can shift an exact stair edge a few ULPs.
  // Resolve only a submillimetre rounding error, never another floor or room.
  if(!Number.isInteger(k)||k<0||k>4)return null;
  for(const dx of [0,-1e-6,1e-6])for(const dy of [0,-1e-6,1e-6]){
   const q=field.point(x+dx,y+dy,k);
   if(q&&atGame(...screen(q.x,q.y),q.z))return q;
  }
  return null;
 }
 function savePoint(){
  const p=here();
  return {x:s.x+(p?.k??0)*spacing,y:s.y};
 }
 function restore(v){
  const p=decode(v);
  if(!p)return false;
  Object.assign(s,xy(p.x,p.y));
  s.travel.height=s.travel.floor=p.z;
  if(Math.abs(p.x)<15&&Math.abs(p.x)>12||p.k>0)s.lock='';
  return true;
 }
 function place(p){
  const q=resolve(p);if(!q)return false;
  api.pendingExit=null;
  s.travel.reset();Object.assign(s,xy(q.x,q.y),{scene:AB,lock:'',portal:false,last:entries.west.id,closeup:false,running:false,stroll:true});
  s.travel.height=s.travel.floor=q.z;
  s.facing=[-Math.sin(p.yaw),-Math.cos(p.yaw)];api.snap=true;
  return true;
 }
 function leave(d){
  api.pendingExit=null;
  Object.assign(s,{scene:'campus',x:d.outside.x,y:d.outside.y,last:d.id,lock:d.id,portal:false});
  s.travel.reset();return d.id;
 }
 // A direct visit can reach the west door before the outdoor shaders link.
 // Keep drawing the lobby while waiting. A step back cancels the crossing.
 function finishExit(x,y){
  const d=api.pendingExit;
  if(!d)return '';
  if(!active()||x*d.dx<0||Math.abs(y)>.55||s.travel.queued){
   api.pendingExit=null;
   return '';
  }
  return api.warming?'':leave(d);
 }
 function advance(dx,dy,assist){
  const t=s.travel;
  const a=here();if(!a)return '';
  const b=field.move(a,dx/scale,-dy/scale);
  for(const d of doors){
   const [gate,y]=g.portal[d.dx<0?'west':'east'];
   if(s.lock===d.id){
    if(Math.hypot(a.x-gate,a.y-y)>1.13)s.lock='';
    else continue;
   }
   if(assist||a.k!==0||Math.abs(b.y-y)>1.27||d.dx*dx<=0)continue;
   if((b.x-gate)*d.dx<0)continue;
   if(!s.clear(d.outside.x,d.outside.y,'campus'))continue;
   if(api.warming){
    api.pendingExit=d;
    t.stop();return '';
   }
   return leave(d);
  }
  Object.assign(s,xy(b.x,b.y));t.floor=b.z;
  if(!t.vertical||t.height<b.z){t.height=b.z;if(t.vertical<0)t.vertical=0;}
  return '';
 }
 const toGameRoute=path=>{
  if(!path)return null;
  const points=path.map(p=>[...screen(p.x,p.y),p.z,p.k]);
  let cost=0;
  for(let i=1;i<points.length;i++){
   const [x,y,h]=points[i-1],[u,v,z]=points[i];cost+=Math.hypot(x-u,y-v,(h-z)*scale);
  }
  return {points,ab:true,cost,via:'',all:[],transfers:[]};
 };
 function trip(p){return toGameRoute(graph.path(here(),resolve(p)))}
 function plan(id,baseline){
  let t=typeof id==='object'?id:id==='track'?s.data.startLine:s.data.targets[id]||s.data.moments?.[id];
  if(!t)return null;
  if(t.anchor)t=s.data.targets[t.anchor];
  if(t.retired)t=s.data.targets[s.doors[t.id].replacement];
  if(!active()){
   if(t.scene!==AB)return baseline(s,id);
   let best;
   for(const door of doors){
    const first=baseline(s,door.id);
    if(!first)continue;
    const target={...asLocal(t.x,t.y),k:t.abLevel||0};
    const inner=toGameRoute(graph.path(atGame(door.inside.x,door.inside.y,0),resolve(target)));
    if(!inner)continue;
    const total=inner.cost+first.cost;
    if(!best||best.cost>total)best={...first,cost:total,via:first.via||door.id};
   }
   return best||null;
  }
  if(t.id==='place:academic-building')return {points:[],via:'',cost:0,inside:true,all:[]};
  if(t.scene===AB)return trip({...asLocal(t.x,t.y),k:t.abLevel||0});
  let best;
  for(const door of doors){
   const exact=t.kind==='GATE'&&s.doors[t.id]?.scene===AB;
   if(exact&&t.id!==door.id)continue;
   const tail=exact?{cost:0}:baseline({scene:'campus',last:door.id,x:door.outside.x,y:door.outside.y,clear:(x,y)=>s.clear(x,y,'campus')},id);
   if(!tail)continue;
   const gate=door.dx<0?'west':'east',[x,y]=g.portal[gate];
   const inside=trip({x:x-door.dx*.13,y,k:0});if(!inside)continue;
   inside.cost+=tail.cost;inside.via=door.id;inside.transfers=[door.id];
   if(!best||best.cost>inside.cost)best=inside;
  }
  return best||null;
 }
 function room(p=here(),lang='zh'){
  if(!p)return 'AB';
  if(p.k>=3)return 'AB  ·  '+(p.k===3?'1F ↔ 2F':'2F ↔ 3F');
  let nearest=null,d=Infinity;
  for(const stop of places[p.k]){
   const v=(p.x-stop.x)**2+(p.y-stop.y)**2;
   if(v<d){nearest=stop;d=v;}
  }
  const short=lang==='zh'?'走廊':'Corridor';
  return 'AB  '+(p.k+1)+'F  ·  '+(d<34?nearest[lang].split(' · ')[0]:short);
 }
 // While in a Pond session both movement and rendering must use the server's
 // single-storey room. Only swap the client overlay, never the shared grid.
 function suspend(){
  const relocated=roster.map(([t])=>[t,t.x,t.y]);
  detach();
  return ()=>{
   if(api.failed||s.ab)return;
   for(const d of doors)s.doors[d.id]=d;
   for(const [t,x,y] of relocated)Object.assign(t,{x,y});
   s.ab=api;
   if(active()){
    const d=s.doors[s.last]?.scene===AB?s.doors[s.last]:entries.west;
    Object.assign(s,{x:d.inside.x,y:d.inside.y,lock:d.id,last:d.id});
    s.travel.reset();api.snap=true;
   }
  };
 }
 function detach(){
  api.pendingExit=null;
  for(const id of s.data.scenes[AB].doors)s.doors[id]=s.data.doors.find(d=>d.id===id);
  for(const [t,x,y] of roster)Object.assign(t,{x,y});
  if(active()){
   const d=s.doors[s.last]?.scene===AB?s.doors[s.last]:s.doors[entries.west.id];
   Object.assign(s,{x:d.inside.x,y:d.inside.y,lock:d.id,last:d.id});s.travel.reset();
  }
  s.ab=null;
 }
 for(const id of s.data.scenes[AB].doors){
  const door=s.doors[id],side=door.dx<0?'west':'east';
  const [x,y]=g.portal[side];
  // Players are placed inside the vestibule with room to immediately turn back.
  const changed={...door,inside:xy(x-door.dx*1.57,y)};
  if(!atGame(changed.inside.x,changed.inside.y,0))throw Error('AB threshold '+side);
  s.doors[id]=entries[side]=changed;doors.push(changed);
 }
 for(const t of s.nearby.get(AB)||[]){
  const dest=t.silent?[22.23,-7.646]:[14.757,11.602];
  const p=field.nearest(...dest,0);roster.push([t,t.x,t.y]);
  if(p)Object.assign(t,xy(p.x,p.y));
 }
 const api={active,nearEntry,suspend,failed:false,field,graph,world,here,entries,atGame,asLocal,xy,screen,place,savePoint,migrate,decode,restore,advance,trip,plan,room,detach,stops,places,resolve,levels,floorOf,
  // Read-only dimensions from the same Blender export as the rendered treads.
  // Navigation keeps the continuous ramp in floor.mjs.
  treads:g.stairs.map((path,i)=>({path,z:-(i?g.Y2:g.Y1),width:g.W,count:g.stepCount,depth:g.run/g.stepCount,dir:i?-1:1})),
  get visiting(){return active()&&!s.closeup},
  snap:false,first:false,ready:false,driving:false,warming:false,beginVisit:null,pendingExit:null,finishExit};
 s.travel.localPlatform=(x,y,scene)=>s.ab&&scene===AB?s.ab.atGame(x,y,s.travel.floor)?.z??s.travel.floor:null;
 return s.ab=api;
}
