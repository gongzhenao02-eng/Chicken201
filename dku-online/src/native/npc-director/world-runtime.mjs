import {routeInspector} from './src/journey.mjs';
import {createNpcAuthoring,npcWords} from './src/authoring.mjs';
import {createConversation,createMovement} from './src/director.mjs';
import {createRoutines} from './src/routines.mjs';

export {npcWords};
export function createWorldDirector({motion,defaults,cast,storage}){
 // The gym has one public floor and separate solo practice floors. A
 // player's stairs must never change the grid used to validate a roster.
 // Inherit the live motion and terrain, overriding only the gym mask.
 const s=motion.field111?.guideFloor?Object.create(motion):motion;
 if(s!==motion){
  s.grids=Object.create(motion.grids);
  s.grids['sports-complex']=motion.field111.guideFloor;
 }
 const scale=s.data.meterScale,base=new Map(defaults.map(n=>[n.id,n]));
 // Only used synchronously by the director and crowd index. Callers unpack
 // both values immediately, without retaining a pair for each guide/sample.
 const tile=[0,0],radius=scale*.22;
 function mapPoint(east,south,scene){
  if(scene==='campus'){
   const [u,v,x,z]=s.data.anchor;
   tile[0]=u+(east-x)*scale;tile[1]=v+(south-z)*scale;
  }else{tile[0]=east*scale;tile[1]=south*scale;}
  return tile;
 }
 const coordinate=(p,scene)=>mapPoint(p[0],p[2],scene);
 function clearAt(east,south,scene){
  const [x,y]=mapPoint(east,south,scene);
  return s.clear(x,y,scene)&&s.clear(x-radius,y,scene)&&s.clear(x+radius,y,scene)
   &&s.clear(x,y+radius,scene)&&s.clear(x,y-radius,scene);
 }
 const clear=(p,scene)=>clearAt(p[0],p[2],scene);
 function clearSegment(a,b,scene){
  const d=Math.hypot(b[0]-a[0],b[2]-a[2]);if(d>110)return false;
  const n=Math.max(1,Math.ceil(d/.12));
  for(let i=0;i<=n;i++){
   if(!clearAt(a[0]+(b[0]-a[0])*i/n,a[2]+(b[2]-a[2])*i/n,scene))return false;
  }
  return true;
 }
 const defaultFor=place=>defaults.find(n=>n.place===place);
 function positionFor(n){
  const scene=n.scene??(n.movement?'campus':defaultFor(n.place)?.scene??'campus');
  return {scene,move:n.movement??defaultFor(n.place)?.movement};
 }
 const supportsScene=scene=>Object.hasOwn(s.data.scenes,scene)&&scene!=='academic-building'&&!s.dorm?.isRoom(scene)&&scene!==s.gallery?.scene;
 let inspect;
 function validateNpc(n){
  const {scene,move}=positionFor(n);
  if(!supportsScene(scene)||!move||!clear(move.home,scene))throw Error(n.id+': home is not on a walkable floor in '+scene+'.');
  for(const stop of n.profile?.schedule??[]){
   const p=stop.destination;
   // Migrate only the shipped pre-court waypoint. Keep custom stops,
   // dialogue and memory. The replacement still has to pass validation.
   if(n.id==='guide-north-gate'&&stop.at==='08:05'&&p?.scene==='sports-complex'&&p.x===327&&p.y===59){
    const revised=base.get(n.id)?.profile?.schedule?.find(t=>t.at===stop.at)?.destination;
    if(revised?.scene===p.scene&&revised.x===310&&revised.y===59)p.x=revised.x;
   }
   if(p&&p!=='home'&&(!supportsScene(p.scene)||!s.clear(p.x,p.y,p.scene)))
    throw Error(n.id+': invalid destination at '+stop.at);
  }
  if(move.mode==='roam'){
   const path=[move.home,...move.waypoints,...(move.loop?[move.home]:[])];
   for(let i=1;i<path.length;i++)if(!clearSegment(path[i-1],path[i],scene))throw Error(n.id+': patrol segment '+i+' crosses an obstacle. Add intermediate waypoints.');
  }
  if(inspect){
   const [x,y]=coordinate(move.home,scene);
   return inspect(n,{scene,x,y},move.speed);
  }
  return [];
 }
 // Only validated records enter local storage; no external commands, events, or scripts.
 const store=createNpcAuthoring({buildings:defaults.map(n=>({id:n.place})),cast,storage,defaults,validateNpc});
 const life=createRoutines(s,storage,coordinate,supportsScene);
 let answered=false,chatCue=null;
 let npcs=new Map(),rows=[],active=null,session=null,line=null,tip='',asleep=false;
 // Separate duplicate posts once, keeping the authored coordinates in exports.
 function freeHome(move,scene){
  const occupied=p=>{
   for(const r of npcs.values())if(r.home.scene===scene&&
    Math.hypot(p[0]-r.home.position[0],p[2]-r.home.position[2])<.64)return true;
   return false;
  };
  if(!occupied(move.home))return move;
  for(let ring=1;ring<=5;ring++)for(let i=0;i<6*ring;i++){
   const a=i*Math.PI/(3*ring),[x,y,z]=move.home;
   const home=[x+Math.cos(a)*.8*ring,y,z+Math.sin(a)*.8*ring];
   if(occupied(home)||!clearSegment(move.home,home,scene))continue;
   if(move.mode==='roam'&&(!clearSegment(home,move.waypoints[0],scene)||
     move.loop&&!clearSegment(move.waypoints.at(-1),home,scene)))continue;
   return {...move,home};
  }
  return move;
 }
 function sync(){
  const list=new Map([...base,...store.export().npcs.map(n=>[n.id,n])]);
  const previous=npcs;npcs=new Map();
  for(const [id,n] of list){
   const old=previous.get(id);
   if(old&&JSON.stringify(old.n)===JSON.stringify(n)){npcs.set(id,old);continue;}
   const {scene,move:requested}=positionFor(n);if(!requested)continue;
   const move=freeHome(requested,scene);
   const newPatrol=()=>createMovement(move,id,(a,b)=>clearSegment(a,b,scene));
   const path=newPatrol(),stops=(n.profile?.schedule??[]).filter(p=>p.destination);
   const [x,y]=coordinate(move.home,scene);
   const row={n,scene,path,newPatrol,stops,frame:path.sample(),height:1.72,home:{scene,position:move.home,map:{scene,x,y}}};
   if(old&&JSON.stringify(positionFor(old.n))===JSON.stringify({scene,move:requested})){
    // A dialogue or outfit edit must not rewind a walk to the last autosave.
    if(stops.length&&old.stops.length){
     row.scene=old.scene;row.frame=old.frame;
     if(JSON.stringify(stops)===JSON.stringify(old.stops)){
      row.path=old.path;row.route=old.route;row.stops=old.stops;row.home=old.home;
     }
    }else if(!stops.length&&!old.stops.length){row.path=old.path;row.frame=old.frame;}
   }else if(!old)life.restorePosition(row);
   npcs.set(id,row);
  }
  for(const [id,old] of previous)if(npcs.get(id)!==old)life.release(id);
  rows=Object.freeze([...npcs.values()]);
  for(const r of rows)if(r.n.profile?.memory===false)life.editMemory(r.n.id,'clear');
  if(active&&!npcs.has(active))close();
 }
 function close(){active=null;session=null;line=null;tip='';answered=false;chatCue=null;}
 function remember(facts){
  const r=npcs.get(active);if(!r)return;
  life.remember(r,!answered,facts);answered=true;return life.save(rows);
 }
 function tick(dt,{paused=false,disabled=false}={}){
  asleep=disabled;
  if(disabled)return;
  const [x,z]=s.world(s.x,s.y);
  if(!paused&&!active)life.tick(rows,dt);
  for(const r of rows){
   if(r.scene!==s.scene||!life.canPatrol(r))continue;
   const dx=r.frame.position[0]-x,dz=r.frame.position[2]-z;
   if(Math.abs(dx)<42&&Math.abs(dz)<42&&Math.hypot(dx,dz)<42)
    r.frame=r.path.sample(dt,paused||!!active,r.patrol??=p=>life.patrol(r,p));
  }
 }
 function nearby(max=2.35,nearest){
  if(asleep)return null;
  const [x,z]=s.world(s.x,s.y);
  let best=null,dist=max;
  for(const r of rows){
   if(r.scene!==s.scene)continue;
   const dx=r.frame.position[0]-x,dz=r.frame.position[2]-z;
   if(Math.abs(dx)>dist||Math.abs(dz)>dist)continue;
   const d=Math.hypot(dx,dz);
   if(d<=dist&&clearSegment([x,0,z],r.frame.position,r.scene)){best=r;dist=d;}
  }
  if(!best)return null;
  // Honor the host's target arbitration when an existing interaction is at least as close.
  const existing=nearest??s.nearest();
  const t=s.data.targets[existing]??s.data.moments?.[existing]??s.data.commons55?.clubs?.find(o=>o.id===existing);
  if(t&&Math.hypot((t.live?.x??t.x)-s.x,(t.live?.y??t.y)-s.y)/scale<=dist+.18)return null;
  return best;
 }
 function open(id){if(!npcs.has(id))return false;close();active=id;return true;}
 function selectTopic(id){const c=npcs.get(active)?.n.conversations?.find(v=>v.id===id);if(!c)return;
  session=createConversation(c,npcs.get(active).n.profile);line=session.current();return line;}
 function selectLine(id){const l=npcs.get(active)?.n.lines?.find(v=>v.id===id);if(!l)return;
  session=null;line={...l,say:l.reply,choices:[]};remember();return line;}
 function choose(i){if(!session)return null;line=session.choose(i);remember();if(!line)session=null;return line;}
 let consentKey='',online=false;
 function loadLife(id){
  // Logout passes an empty ID. Cold starts and logouts must use the same guest.
  const owner=id||'guest';
  consentKey='dku.npc.online.v1.'+owner;
  online=false;
  try{online=storage?.getItem(consentKey)==='yes';}catch{}
  life.restore(owner,rows);
 }
 function setChatOnline(enabled){
  online=enabled===true;
  try{storage?.setItem(consentKey,online?'yes':'no');}catch{}
 }
 sync();loadLife('guest');
 return {supportsScene,
  forEachTraveler(visit){if(!asleep)for(const r of rows)if(r.stops.length&&r.scene===s.scene)visit(r.frame.position[0],r.frame.position[2]);},
  roster:()=>rows,all:()=>rows.slice(),get:id=>npcs.get(id),active:()=>npcs.get(active),current:()=>line,nearby,tick,open,close,choose,selectTopic,selectLine,
  clock:life.clock,advanceTo:life.advanceTo,validateNpc,
  setPlanner(value){life.setPlanner(value);inspect=value?routeInspector(s,value):null;},memory:life.memory,remember,
  editMemory(id,action){life.editMemory(id,action);return life.save(rows);},
  performance:()=>chatCue??line,
  chatGesture:gesture=>{chatCue=gesture?{gesture,hint:{}}:null;},
  saveLife:()=>life.save(npcs.values()),loadLife,chatOnline:()=>online,setChatOnline,
  playerPoint:()=>({scene:s.scene,x:+s.x.toFixed(2),y:+s.y.toFixed(2)}),
  scenePlace:scene=>s.doors[s.data.scenes[scene]?.doors[0]]?.placeId,
  travelers:()=>asleep?[]:[...npcs.values()].filter(r=>r.stops.length&&r.scene===s.scene),
  topics(){const a=npcs.get(active)?.n;return {branches:a?.conversations??[],simple:a?.lines??[]};},
  canBack:()=>!!session?.canBack(),
  previous(){if(session?.canBack())line=session.previous();return line;},
  resetDialogue(){session=null;line=null;},
  selectedTip:()=>tip,setTip:s=>{tip=s;},coordinate:(p,scene)=>coordinate(p,scene).slice(),clear,clearSegment,
  import(data){const result=store.import(data);sync();return result;},
  recovery:store.recovery,export:()=>store.export(),
  exportDefault:id=>npcs.get(id)?.n,
  restoreFromStorage(){store.restore();sync();}
 };
}
