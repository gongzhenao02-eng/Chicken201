import {createNpcAuthoring,npcWords} from './src/authoring.mjs';
import {createConversation,createMovement} from './src/director.mjs';
import {createRoutines} from './src/routines.mjs';

export {npcWords};
export function createWorldDirector({motion:s,defaults,cast,storage}){
 const scale=s.data.meterScale,base=new Map(defaults.map(n=>[n.id,n]));
 const coordinate=(p,scene)=>{
  if(scene!=='campus')return [p[0]*scale,p[2]*scale];
  const [u,v,x,z]=s.data.anchor;return [u+(p[0]-x)*scale,v+(p[2]-z)*scale];
 };
 const clear=(p,scene)=>{const [x,y]=coordinate(p,scene),r=scale*.22;
  return [[0,0],[-r,0],[r,0],[0,r],[0,-r]].every(([a,b])=>s.clear(x+a,y+b,scene));};
 function clearSegment(a,b,scene){
  const d=Math.hypot(b[0]-a[0],b[2]-a[2]);if(d>110)return false;
  const n=Math.max(1,Math.ceil(d/.12));
  for(let i=0;i<=n;i++){
   if(!clear([a[0]+(b[0]-a[0])*i/n,0,a[2]+(b[2]-a[2])*i/n],scene))return false;
  }
  return true;
 }
 const defaultFor=place=>defaults.find(n=>n.place===place);
 function positionFor(n){
  const scene=n.scene??(n.movement?'campus':defaultFor(n.place)?.scene??'campus');
  return {scene,move:n.movement??defaultFor(n.place)?.movement};
 }
 const supportsScene=scene=>Object.hasOwn(s.data.scenes,scene)&&scene!=='academic-building'&&
   !s.dorm?.isRoom(scene)&&scene!==s.gallery?.scene;
 function validateNpc(n){
  const {scene,move}=positionFor(n);
  if(!supportsScene(scene)||!move||!clear(move.home,scene))throw Error(n.id+': home is not on a walkable floor in '+scene+'.');
  for(const stop of n.profile?.schedule??[]){
   const p=stop.destination;
   if(p&&p!=='home'&&(!supportsScene(p.scene)||!s.clear(p.x,p.y,p.scene)))
    throw Error(n.id+': invalid destination at '+stop.at);
  }
  if(move.mode==='roam'){
   const path=[move.home,...move.waypoints,...(move.loop?[move.home]:[])];
   for(let i=1;i<path.length;i++)if(!clearSegment(path[i-1],path[i],scene))throw Error(n.id+': patrol segment '+i+' crosses an obstacle. Add intermediate waypoints.');
  }
 }
 // Only validated records enter local storage; no external commands, events, or scripts.
 const store=createNpcAuthoring({buildings:defaults.map(n=>({id:n.place})),cast,storage,defaults,validateNpc});
 const life=createRoutines(s,storage,coordinate,supportsScene);
 let answered=false,chatCue=null;
 let npcs=new Map(),roster=[],active=null,session=null,line=null,tip='',asleep=false;
 let consentKey='',online=false;
 function loadLife(id){
  // Logout passes an empty ID. Cold starts and logouts must use the same guest.
  const owner=id||'guest';
  consentKey='dku.npc.online.v1.'+owner;
  online=false;
  try{online=storage?.getItem(consentKey)==='yes';}catch{}
  life.restore(owner,roster);
 }
 function setChatOnline(enabled){
  online=enabled===true;
  try{storage?.setItem(consentKey,online?'yes':'no');}catch{}
 }
 function sync(){
  const list=new Map([...base,...store.export().npcs.map(n=>[n.id,n])]);
  const previous=npcs;npcs=new Map();
  for(const [id,n] of list){
   const old=previous.get(id);
   if(old&&JSON.stringify(old.n)===JSON.stringify(n)){npcs.set(id,old);continue;}
   const {scene,move}=positionFor(n);if(!move)continue;
   const newPatrol=()=>createMovement(move,id,(a,b)=>clearSegment(a,b,scene));
   const path=newPatrol(),stops=(n.profile?.schedule??[]).filter(p=>p.destination);
   const [x,y]=coordinate(move.home,scene);
   const row={n,scene,path,newPatrol,stops,frame:path.sample(),height:1.72,home:{scene,position:move.home,map:{scene,x,y}}};
   life.restorePosition(row);
   npcs.set(id,row);
  }
  roster=Array.from(npcs.values());
  if(active&&previous.get(active)!==npcs.get(active))close();
 }
 function close(){active=null;session=null;line=null;tip='';answered=false;chatCue=null;}
 function remember(preference){
  const r=npcs.get(active);if(!r)return;
  if(answered&&!preference)return;
  life.remember(r,!answered,preference);answered=true;life.save(roster);
 }
 function tick(dt,{paused=false,disabled=false}={}){
  asleep=disabled;
  if(disabled)return;
  const [x,z]=s.world(s.x,s.y);
  if(!paused&&!active)life.tick(roster,dt);
  for(const r of roster)if(life.canPatrol(r)&&r.scene===s.scene&&Math.hypot(r.frame.position[0]-x,r.frame.position[2]-z)<42)
   r.frame=r.path.sample(dt,paused||r.n.id===active);
 }
 function nearby(max=2.35){
  if(asleep)return null;
  const [x,z]=s.world(s.x,s.y);
  let best=null,dist=max;
  for(const r of roster){
   if(r.scene!==s.scene)continue;
   const [u,,v]=r.frame.position,d=Math.hypot(u-x,v-z);
   if(d<=dist&&clearSegment([x,0,z],r.frame.position,r.scene)){best=r;dist=d;}
  }
  if(!best)return null;
  // Honor the host's target arbitration when an existing interaction is at least as close.
  const existing=s.nearest();
  const t=s.data.targets[existing]??s.data.moments?.[existing]??s.data.commons55?.clubs?.find(o=>o.id===existing);
  if(t&&Math.hypot((t.live?.x??t.x)-s.x,(t.live?.y??t.y)-s.y)/scale<=dist+.18)return null;
  return best;
 }
 function open(id){if(!npcs.has(id))return false;close();active=id;return true;}
 function selectTopic(id){const c=npcs.get(active)?.n.conversations?.find(v=>v.id===id);if(!c)return;
  session=createConversation(c);line=session.current();return line;}
 function selectLine(id){const l=npcs.get(active)?.n.lines?.find(v=>v.id===id);if(!l)return;
  session=null;line={...l,say:l.reply,choices:[]};return line;}
 function choose(i){if(!session)return null;line=session.choose(i);remember();if(!line)session=null;return line;}
 function forEachTraveler(visit){
  if(asleep)return;
  for(const r of roster)if(r.stops.length&&r.scene===s.scene)visit(r.frame.position[0],r.frame.position[2]);
 }
 sync();loadLife('guest');
 return {all:()=>roster.slice(),get:id=>npcs.get(id),active:()=>npcs.get(active),current:()=>line,nearby,tick,open,close,choose,selectTopic,selectLine,
  clock:life.clock,advanceTo:life.advanceTo,setPlanner:life.setPlanner,memory:life.memory,remember,
  performance:()=>chatCue??line,
  chatGesture:gesture=>{chatCue=gesture?{gesture,hint:{}}:null;},
  saveLife:()=>life.save(roster),loadLife,supportsScene,chatOnline:()=>online,setChatOnline,forEachTraveler,
  playerPoint:()=>({scene:s.scene,x:+s.x.toFixed(2),y:+s.y.toFixed(2)}),
  scenePlace:scene=>s.doors[s.data.scenes[scene]?.doors[0]]?.placeId,
  travelers:()=>asleep?[]:roster.filter(r=>r.stops.length&&r.scene===s.scene),
  topics(){const a=npcs.get(active)?.n;return {branches:a?.conversations??[],simple:a?.lines??[]};},
  canBack:()=>!!session?.canBack(),
  previous(){if(session?.canBack())line=session.previous();return line;},
  resetDialogue(){session=null;line=null;},
  selectedTip:()=>tip,setTip:s=>{tip=s;},coordinate,clear,clearSegment,
  import(data){const result=store.import(data);sync();return result;},
  export:()=>store.export(),
  exportDefault:id=>npcs.get(id)?.n,
  restoreFromStorage(){store.restore();sync();}
 };
}
