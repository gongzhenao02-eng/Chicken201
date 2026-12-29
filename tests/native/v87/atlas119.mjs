// Run after the normal --v117 web build. Use the live floor definitions and
// the same compiled movement, journal and seat controllers as the web client.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {Passage} from '../../../dku-online/native/passage.mjs';
import {seatPlan} from '../../../dku-online/native/student-seat.mjs';
import {installAB} from '../../../dku-online/native/ab/building.mjs';
import {blank,persist,restore,valid} from '../../../dku-online/native/save.mjs';
import {installAtlas119,buildings119} from '../../../dku-online/src/native87/atlas119.mjs';
import {structure119} from '../../../dku-online/src/native87/interiors119.mjs';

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
const counts={buildings:0,floors:0,doors:0,walks:0,anchors:0,seats:0,saves:0,bridges:0,abLinks:0};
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

function place([x,y]){
  s.travel.reset();
  s.x=x*k;s.y=y*k;
  assert(s.clear(s.x,s.y),'Blocked starting point '+[s.scene,x,y]);
}
function at(p){
  assert(Math.hypot(s.x/k-p[0],s.y/k-p[1])<.02,'Position '+[s.scene,s.x/k,s.y/k]+' expected '+p);
}
function finish(what){
  for(let tick=0;tick<data.motion.hz*180;tick++){
    const event=pilot.tick();
    if(event){
      assert.equal(event,'arrived',what+' stopped at '+[s.x/k,s.y/k]);
      return;
    }
  }
  assert.fail('Timed out walking '+what);
}
function walk(g,a,b){
  place(a);
  const desc=g.b.code+' '+(g.level+1)+'F '+a+' → '+b;
  assert(atlas.walk(b),'Route missing '+desc);
  finish(desc);
  assert.equal(atlas.current,g,'Crossed an unintended portal '+desc);
  at(b);counts.walks++;
}

// Door interaction must replace the original interior coordinates on entry
// and give the untouched door and walk mask back to campus on exit.
function doors(g){
  const id=g.b.id,mask=grids[id],scene=data.scenes[id];
  assert.equal(g.entries.length,g.doors.length,g.b.code+' entrance count');
  for(const [i,d] of g.doors.entries()){
    s.travel.reset();
    Object.assign(s,{scene:'campus',x:d.trigger.x,y:d.trigger.y,last:'',lock:''});
    assert.equal(s.useDoor(),d.id,'Entering '+d.id);
    atlas.arrive();
    assert.equal(atlas.current,g);at(g.entries[i]);
    assert.equal(s.useDoor(),d.id,'Leaving '+d.id);
    atlas.arrive();
    assert.equal(s.scene,'campus');assert(!atlas.active());
    assert.equal(grids[id],mask);assert.equal(data.scenes[id],scene);
    assert.equal(s.doors[d.id],d);
    counts.doors++;
  }
}
function roundTrip(g,origin){
  assert(atlas.relocate(g,origin));
  const {j:v,blocked}=restore(s,journal);
  assert(!blocked&&valid(s,v));
  assert.deepEqual(v.progress.filter(p=>!p.startsWith('floor119/')),existing);
  assert.equal(v.scene,g.b.id);
  for(const key of ['x','y','last'])assert.equal(v[key],s[key]);
  // Drop the mounted floor before reapplying the journal so a stale
  // in-memory floor cannot make the restore test pass.
  atlas.leave();
  assert(!atlas.active());
  s.travel.reset();
  Object.assign(s,{scene:v.scene,x:v.x,y:v.y,last:v.last,lock:v.last});
  Object.assign(j,v);
  atlas.restore(j);
  assert.equal(atlas.current,g);at(origin);
  assert.equal(grids[s.scene],g.mask);
  counts.saves++;
}
function checkPlan(g){
  const tag=g.b.code+' '+(g.level+1)+'F';
  assert.deepEqual(g.adjustments,[],tag+' relocated points');
  assert.equal(g.unreachable,0,tag+' disconnected cells');
  const points=[...g.entries,...g.cores,...g.poi,...Object.values(g.anchors)];
  if(g.bridge)points.push(g.bridge);
  assert(points.length,tag);
  for(const p of points)assert(g.test(p[0]*k,p[1]*k),'Blocked '+tag+' '+p);
  for(const [x,y,X,Y] of g.f.voids||[])assert(!g.test((x+X)*k/2,(y+Y)*k/2),tag+' walkable void');
  structure119(g,(x,y,z,w,d,h,c)=>{
    if(![x,y,z,w,d,h,c].every(Number.isFinite)||Math.min(w,d,h)<=0)
      assert.fail(tag+' bad geometry '+[x,y,z,w,d,h,c]);
  },noop);
  return points;
}
function checkTargets(g){
  for(const [id,p] of Object.entries(g.anchors)){
    const target=data.targets[id];
    place(p);
    assert.equal(target.scene,s.scene);
    if(!target.silent)assert.equal(s.nearest(),id,'Wrong interaction for '+id);
    counts.anchors++;
    if(target.kind==='SEAT'){
      const route=seatPlan(s,target);
      assert.equal(route?.seat?.id,id);
      assert(pilot.start(route));
      finish(id);
      assert.equal(s.nearest(),id,'Lost seat on approach '+id);
      counts.seats++;
    }
  }
}
function links(g){
  if(g.bridge){
    assert(atlas.relocate(g,g.bridge));
    atlas.cross();
    const other=atlas.current;
    assert.equal(other?.b.id,g.bridge[2]);
    assert.equal(other.level,g.level);at(other.bridge);
    atlas.cross();assert.equal(atlas.current,g);at(g.bridge);
    counts.bridges++;
  }
  atlas.leave();
  if(g.f.join){
    assert(ab.active());
    assert.equal(ab.here()?.k,g.level);
    assert(atlas.connect(g.level));
    assert.equal(atlas.current,g);at(g.f.join);
    atlas.leave();assert(ab.active());
    counts.abLinks++;
  }else assert.equal(s.scene,'campus');
  assert.deepEqual(j.progress,existing);
}

for(const code of ['AB','IB','CCTE','CCTW','LIB'])assert(buildings119.some(b=>b.code===code),code);
for(const b of buildings119){
  counts.buildings++;
  const original=Object.values(data.targets).filter(t=>t.scene===b.id);
  const positions=original.map(t=>[t.x,t.y]);
  assert.deepEqual(b.floors.flatMap(f=>Object.keys(f.anchors||{})).sort(),original.map(t=>t.id).sort(),b.code+' targets');
  const first=atlas.floor(b.id);
  doors(first);
  for(const [level] of b.floors.entries()){
    const g=atlas.floor(b.id,level);
    const points=checkPlan(g);
    roundTrip(g,points[0]);
    // Direction matters. Door planes can stop a guided trip in one direction
    // even though the path through the underlying mask is connected both ways.
    for(const a of points)for(const p of points)if(a!==p)walk(g,a,p);
    checkTargets(g);
    links(g);
    counts.floors++;
  }
  assert.deepEqual(original.map(t=>[t.x,t.y]),positions,b.code+' modified legacy targets');
}
// Follow the same controller used after a Passage arrival. No test teleports
// the avatar during a leg or advances it after a manual cancellation.
let journeys=0,multi=0;
for(const src of buildings119)for(const dest of buildings119){
 if(src!==dest&&!(src.code.startsWith('CCT')&&dest.code.startsWith('CCT')))continue;
 for(const [i] of src.floors.entries())for(const [q] of dest.floors.entries()){
  if(src===dest&&i===q)continue;
  const a=atlas.floor(src.id,i),b=atlas.floor(dest.id,q);
  const target=b.poi.at(-1);
  for(const liftOnly of [false,true]){
   assert(atlas.relocate(a,a.poi[0]));
   const tour=atlas.journey(b,target,liftOnly);
   assert(tour,src.code+(i+1)+' → '+dest.code+(q+1));
   if(liftOnly)assert(!tour.trips.some(t=>t.via==='stair'));
   if(src!==dest)assert.equal(tour.trips.filter(t=>t.via==='bridge').length,1);
   assert(atlas.follow(tour));
   for(const [idx,leg] of tour.trips.entries()){
    assert.equal(atlas.current,leg.g);
    const route=pilot.route;assert.equal(route.index119,idx);
    finish('guided walk');at(leg.end);
    assert.equal(atlas.advance(route),idx<tour.trips.length-1);
   }
   assert.equal(atlas.current,b);at(target);assert(!pilot.route);
   if(src!==dest)multi++;
   journeys++;atlas.leave();
  }
 }
}
const l1=atlas.floor('library',0),l4=atlas.floor('library',3);
assert(atlas.relocate(l1,l1.entries[0]));
assert.equal(atlas.journey(atlas.floor('innovation-building'),[51,38]),null);
assert(atlas.follow(atlas.journey(l4,l4.poi[0])));
pilot.cancel();assert.equal(pilot.tick(),'');assert.equal(atlas.current,l1);
atlas.leave();
console.log('Guided journeys',journeys,'including bridge',multi);

let shifts=0;
for(const b of buildings119)for(const [i,f] of b.floors.entries()){
 if(!f.previous)continue;
 const g=atlas.floor(b.id,i);
 const probe={scene:b.id,progress:['floor119/'+b.id+'/'+(i+1)],x:0,y:0};
 atlas.migrate(probe);
 assert(g.before&&!g.test(0,0));
 for(let y=0;y<g.h;y++)for(let x=0;x<g.w;x++){
  if(!g.before(x,y)||g.test(x,y))continue;
  const v={...probe,x,y};atlas.migrate(v);assert(g.test(v.x,v.y));shifts++;
 }
}
assert(shifts>0);
console.log('Moved positions from V117.9 masks',shifts);
let migrated=0;
for(let n=0;n<3;n++){
 const g=atlas.floor('innovation-building',n);
 assert(atlas.relocate(g,g.cores[0]));
 const original=JSON.parse(storage.get('dku.native.v2.guest'));
 for(const x of [90,91])for(let y=33;y<=63;y++){
  const old={...original,x,y};
  assert.equal(valid(s,old),false);
  const {j:v,blocked}=restore(s,{getItem:()=>JSON.stringify(old)});
  assert(!blocked);assert.equal(v.scene,g.b.id);
  assert.equal(v.x,x===90?89:92);assert.equal(v.y,y);
  assert.deepEqual(v.progress,original.progress);
  assert(g.test(v.x,v.y));migrated++;
 }
 const invalid={...original,x:0,y:0};atlas.migrate(invalid);
 assert.equal(valid(s,invalid),false);
 atlas.leave();
}
console.log('Saved positions recovered along the IB wall',migrated);
assert.equal(counts.bridges,2);
assert.equal(counts.abLinks,3);
assert.equal(counts.saves,counts.floors);
console.log('Public interior tests passed',counts);
