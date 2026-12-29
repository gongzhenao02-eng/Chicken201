// All ordered pairs of ordinary public rooms, saved positions, actual exits,
// blocked entrances, and handoffs to the existing special room controllers.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {persist,restore,blank} from '../../../dku-online/native/save.mjs';
import {installGallery} from '../../../dku-online/native/gallery94.mjs';
import {installResidences} from '../../../dku-online/native/residences101.mjs';
import {installField} from '../../../dku-online/native/field111.mjs';
import {installAB} from '../../../dku-online/native/ab/building.mjs';
import {invitations,visit118} from '../../../dku-online/src/native87/walk118.mjs';
import {cueFor} from '../../../dku-online/src/native87/score118.mjs';
const read=name=>readFileSync(new URL('../../../dku-online/native/pack/'+name,import.meta.url));
const data=JSON.parse(read('campus.json'));
const grids=Object.fromEntries(Object.keys(data.scenes).map(id=>[id,read(id+'.stand')]));
const stamps=['walk-retained'],story=['gallery94/1/0','field111/1/0/0/1/0'];
const scenes=new Set(invitations.map(row=>row[0]));
assert.equal(scenes.size,12);
const cues=new Set([...scenes].map(scene=>cueFor(scene,'neutral',false,'auto')));
assert.deepEqual([...cues].sort(),['day','lake','laps','pages','stars']);
const destinations=invitations.filter(([scene,,,,,letter])=>!letter&&!['sports-complex','academic-building'].includes(scene));
assert.equal(destinations.length,7);
let n=0,exits=0;
for(const start of [null,...destinations]){
 for(const target of invitations){
   const s=new Motion(data,grids),j=blank(s),store=new Map(),events=[];
   Object.assign(j,{stamps:[...stamps],progress:[...story],music:true,marker:'track'});
   const journal={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
   const host={s,j,allowed:()=>true,stop:()=>events.push('stop'),arrive:id=>events.push(id),
    ab:()=>events.push('ab'),sports:()=>events.push('gym'),residence:letter=>events.push(letter)};
   if(start)assert.equal(visit118(start,host),'public');
   events.length=0;
   const pos=[s.scene,s.x,s.y];
   assert.equal(visit118(target,{...host,allowed:()=>false}),'busy');
   assert.equal(visit118([...target],host),'busy');
   assert.deepEqual(events,[]);assert.deepEqual([s.scene,s.x,s.y],pos);
   const result=visit118(target,host);
   if(target===start){assert.equal(result,'here');assert.deepEqual(events,['stop']);}
   else if(target[5])assert.deepEqual(events,[target[5]]);
   else if(target[0]==='academic-building'){assert.equal(result,'closed');s.ab={active:()=>false};assert.equal(visit118(target,host),'ab');assert.deepEqual(events,['ab']);}
   else if(target[0]==='sports-complex')assert.deepEqual(events,['gym']);
   else{
     assert.equal(result,'public');
     assert.deepEqual(events,[s.last,'stop']);
     assert.equal(s.scene,target[0]);assert.equal(s.last,s.lock);
     const door=s.doors[s.last];assert(door.active&&s.clear(s.x,s.y));
     assert.deepEqual(s.facing,[-door.dx,-door.dy]);assert(s.loopJump&&!s.portal);
     persist(s,j,journal);const saved=restore(s,journal);assert(!saved.blocked);
     for(const field of ['x','y','scene','last'])assert.equal(saved.j[field],s[field]);
     for(const field of ['marker','music','progress','stamps'])assert.deepEqual(saved.j[field],j[field]);
     assert.equal(s.crossSolo(door),door.id);
     assert.equal(s.scene,'campus');assert(s.clear(s.x,s.y));exits++;
   }
   assert.deepEqual(j.progress,story);assert.deepEqual(j.stamps,stamps);
   n++;
 }
}
const s=new Motion(data,grids),j=blank(s);
for(const row of destinations){
 const old=[s.scene,s.x,s.y];
 const doors=data.scenes[row[0]].doors.map(id=>s.doors[id]);
 const active=doors.map(d=>d.active);
 doors.forEach(d=>d.active=false);
 assert.equal(visit118(row,{s,j,allowed:()=>true}),'closed');
 assert.deepEqual([s.scene,s.x,s.y],old);
 doors.forEach((d,i)=>d.active=active[i]);
}
console.log('PASS',n,'indoor itinerary choices,',exits,'public landings, saved routes, valid returns, special handoffs, disabled gates and all five automatic cues.');

// Replay all ordered pairs with the release room controllers and stand
// masks. Fake only the DOM, the 3D loader and the AB presentation layer.
class Element {
 dataset={};style={setProperty(){}};isConnected=true;
 append(){} replaceChildren(){} setAttribute(){} focus(){} animate(){}
}
globalThis.document={body:new Element(),head:new Element(),getElementById(){},createElement:()=>new Element()};
globalThis.matchMedia=()=>({matches:false});
globalThis.fetch=async()=>new Response(readFileSync(new URL('../../../dku-online/native/gallery94/catalog.json',import.meta.url)));
const live=new Motion(data,grids),hall=installGallery(live),dorm=installResidences(live),arena=installField(live);
live.prefs={bind:'Q'};live.stroll=true;
data.scenes[hall.scene]={w:12,h:84,doors:[],boxes:{},slice:[0,0]};
installAB(live);live.ab.ready=true;
const journal={...blank(live),stamps:[...stamps],progress:[...story],music:true};
const memory=new Map(),store={setItem:(k,v)=>memory.set(k,v),getItem:k=>memory.get(k)??null};
const save=()=>{arena.stamp(journal);persist(live,journal,store);};
const clear=()=>live.travel.stop(),stop=()=>{controls.cancelAB();clear();save();};
let waiting=false,entered=0,busy=false;
const abUI={
 waitingRoom(){waiting=true;},readyRoom(){waiting=false;},
 enter(p){
   if(!live.ab.place(p))return false;
   entered++;journal.marker='';controls.arrive();stop();return true;
 }
};

// Run the actual main-loop handoff and seat lifetime without a renderer.
const main=readFileSync(new URL('../../../dku-online/src/native87/main.ts',import.meta.url),'utf8');
function fragment(start,end){
 const a=main.indexOf(start),b=main.indexOf(end,a);
 assert(a>=0&&b>a,start);return main.slice(a,b);
}
const create=new Function('env',`
 const {s,j,data,abUI,save,link}=env;
 const lap={active:false},studio={active:()=>false},dialog={};
 const tr=k=>k,toast=()=>{},progress=()=>{},sound=()=>{};
 let camera={},wantAB=false,abLanding=null,paused=false,sitting=false;
 ${fragment("let seatedScene='';",'function takeSeat(')}
 ${fragment('let abRequest=0;','function walk(')}
 return {
   enterAB,cancelAB,settleSeat,arrive(){sitting=false;},
   frame(moving=false){
     ${fragment('if(moving||s.travel.queued)sitting=false;','if(moving&&s.closeup)')}
     return sitting;
   },
   setCamera(next){
     camera=next;if(!next)return;
     ${fragment('if(!abUI||!canEnterAB())cancelAB();','camera.regions.complete.then(')}
   }
 };
`);
const controls=create({s:live,j:journal,abUI,save,data,link:{active:()=>busy}});
const host={s:live,j:journal,clear,stop,save,arrive:controls.arrive,canvas:new Element(),steering:{orbit:{yaw:0}},
 say:a=>a,allowed:()=>!live.ab.active(),toast:assert.fail};
hall.bind(host);dorm.bind(host);arena.bind(host);
const route={...host,allowed:()=>!busy,ab:controls.enterAB,residence:dorm.arrive,sports:arena.enter};
function visit(row){
 const result=visit118(row,route);
 if(live.scene!=='sports-complex'&&arena.level!==1)arena.select(1);
 controls.frame();return result;
}
const [visitor,academic,,library]=invitations;
const counts={};
for(const from of invitations)for(const to of invitations){
 visit(visitor);visit(from);assert.equal(live.scene,from[0]);
 const result=visit(to);
 counts[result]=(counts[result]||0)+1;
 const leave=from===academic&&!!(to[5]||to[0]==='sports-complex');
 assert.equal(result==='leave',leave);
 assert.equal(live.scene,(leave?from:to)[0]);
 assert(live.clear(live.x,live.y));
 const restored=restore(live,store);assert(!restored.blocked);
 for(const key of ['scene','last'])assert.equal(restored.j[key],live[key]);
 assert.deepEqual(restored.j.progress,story);assert.deepEqual(restored.j.stamps,stamps);
 assert.equal(restored.j.music,true);
}
assert.deepEqual(counts,{here:12,ab:11,public:77,private:40,leave:4});
for(const to of invitations){
 visit(library);controls.settleSeat({scene:library[0]});
 visit(to);assert.equal(controls.frame(),to===library,to[0]);
 if(to!==library)assert.equal(live.seatTarget,null);
}
console.log('PASS 144 room-to-room stops, restored journals and seated departures',counts);

// Before view() returns, cancellation must leave the old journal intact.
visit(library);
const original=entered,before=[...memory];
controls.setCamera(null);await controls.enterAB();
assert(waiting);assert.equal(live.scene,library[0]);assert(controls.cancelAB());
controls.setCamera({});assert(!waiting);assert.equal(entered,original);
assert.deepEqual([...memory],before);

// The old and new requests can share the exact same loading promise.
// Cancellation must never dismiss the newer wait or save a stale arrival.
live.ab.ready=false;
let pending;
controls.setCamera({loadAB:()=>pending.promise});
pending=Promise.withResolvers();
const abandoned=controls.enterAB();
assert(waiting);controls.cancelAB();visit(visitor);pending.resolve();
await abandoned;
assert(!waiting);assert.equal(entered,original);assert.equal(restore(live,store).j.scene,visitor[0]);
pending=Promise.withResolvers();
const denied=controls.enterAB();
busy=true;live.ab.ready=true;pending.resolve();await denied;busy=false;
assert(!waiting);assert.equal(entered,original);
live.ab.ready=false;pending=Promise.withResolvers();
const failed=controls.enterAB();pending.reject(new Error('absent'));await failed;
assert(!waiting);assert.equal(entered,original);
const stale=pending=Promise.withResolvers();
const old=controls.enterAB();controls.cancelAB();pending=Promise.withResolvers();
const newer=controls.enterAB();stale.resolve();await old;
assert(waiting);assert.equal(entered,original);
controls.cancelAB();pending.resolve();await newer;assert(!waiting);
pending=Promise.withResolvers();
const first=controls.enterAB();controls.cancelAB();const second=controls.enterAB();
live.ab.ready=true;pending.resolve();await Promise.all([first,second]);
assert(!waiting);assert.equal(entered,original+1);assert.equal(restore(live,store).j.scene,academic[0]);
console.log('PASS AB cancellation before camera readiness, busy and failed loads, and shared-load retry.');
