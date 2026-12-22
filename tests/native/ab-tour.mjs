import {readFileSync as r} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const root=process.argv[2]?resolve(process.argv[2]):fileURLToPath(new URL('../../dku-online/native/',import.meta.url));
const imp=x=>import(pathToFileURL(resolve(root,x)).href);
const {Motion}=await imp('motion.mjs'),{Passage}=await imp('passage.mjs'),{router}=await imp('route.mjs'),{installAB,AB}=await imp('ab/building.mjs');
const {valid,restore,blank,persist,mainKey,recoverDoors}=await imp('save.mjs'),{places,stops,tour}=await imp('ab/places.mjs');
const data=JSON.parse(r(resolve(root,'pack/campus.json'))),grids=Object.fromEntries(Object.keys(data.scenes).map(name=>[name,r(resolve(root,'pack/'+name+'.stand'))]));
const s=new Motion(data,grids);s.stroll=true;
const map=new Map(),store={setItem:(k,v)=>map.set(k,v),getItem:k=>map.get(k)??null},game=blank(s),nav=router(data),pilot=new Passage(s);
const older=s.doors[data.scenes[AB].doors[0]];
const original={...game,scene:AB,last:older.id,x:older.inside.x,y:older.inside.y,plans:['preserve'],sky:2};
assert(valid(s,original));
store.setItem(mainKey,JSON.stringify(original));
const ab=installAB(s);
assert.deepEqual(places.map(row=>row.length),[26,30,19]);
assert.equal(new Set(tour).size,75);
assert.equal(tour.at(-1),'atrium');
assert(!restore(s,store).blocked);assert.deepEqual(restore(s,store).j.plans,['preserve']);
const old=recoverDoors(s,original);assert(valid(s,old));
assert(ab.decode(old));assert.equal(old.sky,2);
function checkSave(){
 try{persist(s,game,store)}catch(e){console.error("journal write failed",ab.here(),ab.savePoint(),ab.decode(ab.savePoint()),s.travel.floor,game.x,game.y);throw e;}
 const {j,blocked}=restore(s,store);assert(!blocked);assert(valid(s,j));
 if(ab.active()){
  const a=ab.here(),q=ab.decode(j);assert(q&&a);assert(Math.hypot(a.x-q.x,a.y-q.y,a.z-q.z)<.001);
 }
}
let ticks=0,dist=0,segments=0,saves=0,accepted=new Set(),jump=0;
function follow(p,speed){
 const plan=ab.trip(p);
 assert(plan,'unreachable '+p.id+JSON.stringify(ab.here()));
 plan.speed=speed;
 assert(pilot.start(plan),'start '+p.id);let count=0;
 while(pilot.route){
  const last=ab.here();assert(last);const state=pilot.tick(),q=ab.here();ticks++;count++;
  assert(q&&ab.active());
  assert.notEqual(state,'blocked',p.id+JSON.stringify({point:last,next:plan.points[pilot.cursor]}));
  assert(count<15000,p.id+' stalled');
  const step=Math.hypot(last.x-q.x,last.y-q.y);
  assert(step<speed/60+.001);dist+=step;
  assert(Math.abs(q.z-last.z)<.2);assert(Math.abs(s.travel.height-q.z)<.001);
  accepted.add(q.k);
  if(ticks%217===0){checkSave();saves++}
 }
 const q=ab.here();
 assert(Math.hypot(p.x-q.x,p.y-q.y)<.02,p.id+' miss '+JSON.stringify(q));
 assert.equal(q.k,p.k,p.id);segments++;checkSave();saves++;
}
function outside(side){
 const d=ab.entries[side];s.travel.reset();
 Object.assign(s,{scene:'campus',last:'',lock:'',x:d.outside.x,y:d.outside.y});
 assert(s.clear(s.x,s.y));
 const tt=nav.plan(s,'npc:indoor_Academic_Building_565_0');assert(tt?.via);
 let event;
 for(let t=0;t<170&&s.scene==='campus';t++)event=s.travel.step(s,-d.dx,0,true,0,true);
 assert.equal(s.scene,AB,side+' failed entry');assert.equal(event,d.id);
 assert.equal(ab.here()?.k,0);checkSave();
}
function exit(side){
 const d=ab.entries[side];
 const route=nav.plan(s,d.id);assert(route&&route.via===d.id);
 const [x,y]=route.points.at(-1);follow({...ab.asLocal(x,y),id:'leave '+side,k:0},3.4);
 for(let i=0;i<45&&ab.active();i++)s.travel.step(s,d.dx,0,true,0,true);
 assert.equal(s.scene,'campus','failed exit '+side);assert.equal(s.last,d.id);assert(s.clear(s.x,s.y));checkSave();
}
for(const side of ['west','east']){
 outside(side);
 const target=side==='west'?'east':'west';
 const straight=nav.plan(s,ab.entries[target].id);assert(straight&&straight.via===ab.entries[target].id);
 const npc=nav.plan(s,'npc:indoor_Academic_Building_565_0');assert(npc?.points.length&&!npc.via);
 for(const p of places.flat())assert(ab.field.point(p.x,p.y,p.k),p.id);
 for(const name of side==='west'?tour:[...tour].reverse()){
  try{follow(stops[name],side==='west'?2.8:3.65)}catch(e){console.log('On leg',name,'from',ab.here());throw e}
 }
 follow(stops['3030'],2.45);
 assert(nav.plan(s,'place:library')?.via);
 assert(nav.plan(s,'place:academic-building').inside);
 exit(target);
}
outside('west');
for(const test of [true,false]){
 ab.field.eventOn=test;
 for(const id of ['atrium','steps','landing','upper','3030','annex','model','east'])follow(stops[id],3.21);
}
for(let reps=0;reps<3;reps++){
 const way=reps%2?'east':'west';exit(way);outside(way);
}
ab.place(stops.steps);
for(let i=0;i<600;i++){
 s.travel.step(s,1,0,false,i===62?2:0,true);
 const p=ab.here();assert(p);if(p.k===1)break;
}
assert.equal(ab.here()?.k,1);
const seed=ab.here();
for(let i=0;i<90;i++){s.travel.step(s,0,0,false,i===6?1:0,true);jump=Math.max(jump,s.travel.height-seed.z);}
assert(jump>.75);
s.travel.reset();ab.place(stops['3030']);checkSave();
const prior=JSON.parse(store.getItem(mainKey));
// A Pond snapshot must restore the original inside positions and roster.
// Leaving that session at an AB door must put the player on the local floor.
const resume=ab.suspend();
assert.equal(s.ab,null);
assert.deepEqual(s.doors[older.id].inside,older.inside);
assert(s.clear(s.x,s.y));assert(!ab.active());
resume();
assert(ab.active());assert.equal(ab.here().k,0);checkSave();
assert(ab.restore(prior));assert.equal(ab.here().k,2);

// When outdoor shaders are still linking, a door can be cancelled or completed
// without further input. Standing inside on a stair cannot queue a door.
ab.warming=true;
for(const side of ['east','west']){
 const d=ab.entries[side];ab.place(stops[side]);
 for(let i=0;i<120&&!ab.pendingExit;i++)s.travel.step(s,d.dx,0,false,0,true);
 assert.equal(ab.pendingExit?.id,d.id);
 assert.equal(ab.finishExit(0,0),'');assert(ab.active());checkSave();
 if(side==='east'){
  ab.finishExit(-d.dx,0);
  assert.equal(ab.pendingExit,null);assert(ab.active());
 }else{
  ab.warming=false;
  assert.equal(ab.finishExit(0,0),d.id);
  assert.equal(s.scene,'campus');assert(s.clear(s.x,s.y));checkSave();
 }
}
ab.place(stops['3030']);
ab.detach();assert(valid(s,recoverDoors(s,prior)));assert.equal(recoverDoors(s,prior).scene,AB);
console.log(JSON.stringify({stops:places.flat().length,segments,ticks,metres:Math.round(dist),roundtripSaves:saves,layers:[...accepted],jump,doors:6,pass:true}));
