// Run after the regular --v117 build. No browser or server process required.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {terrain} from '../../../dku-online/native/site.mjs';
import {find} from '../../../dku-online/native/design/finder.js';
import {router} from '../../../dku-online/native/route.mjs';
import {blank,mainKey,restore,persist,valid} from '../../../dku-online/native/save.mjs';
import {installBoundary120} from '../../../dku-online/src/native87/boundary120.mjs';

const read=name=>readFileSync(new URL('../../../dku-online/native/pack/'+name,import.meta.url));
const data=JSON.parse(read('campus.json'));
const grids=Object.fromEntries(Object.keys(data.scenes).map(id=>[id,read(id+'.stand')]));
const base=Buffer.from(grids.campus),s=new Motion(data,grids);
const boundary=installBoundary120(s),{inside}=boundary;
const {w,h,slice:[lo,hi]}=data.scenes.campus;
const {spawn,doors,loop83}=data;
const targets=Object.values(data.targets).filter(t=>t.scene==='campus');
const xy=({x,y})=>[x,y];
const oldCell=i=>!!(base[i>>3]&(1<<(i&7)));
const home=()=>Object.assign(s,{x:spawn.x,y:spawn.y,scene:'campus',last:'',lock:''});
const active=doors.filter(d=>d.active);
assert.equal(targets.length,264);
const court=data.targets['place:outdoor-basketball-court'];
assert.deepEqual(xy(court),[345.27,951.52]);
for(const q of ['匹克球','一期匹克球场','Pickleball Courts','篮球场','Outdoor Basketball Court']){
  assert.equal(find(data.finder,q)[0]?.id,court.id,q);
}
const cage=data.targets['point:media-arts-cage'];
assert.equal(cage.kind,'POINT');
assert.equal(cage.scene,'campus');
assert.deepEqual(cage.doors,[]);
for(const q of ['15B 1003','15B1003','Media Arts Equipment Cage','媒体艺术设备室']){
  assert.equal(find(data.finder,q)[0]?.id,cage.id,q);
}
const services=['resource:media-loans','resource:media-catalog'];
for(const id of services){
  const item=data.targets[id];
  assert.equal(item.anchor,cage.id);
  assert.equal(item.guide.anchor,cage.id);
  assert.equal(item.guide.url,item.resource.url);
}
assert.equal(doors.length,72);
assert.equal(active.length,66);
for(const t of targets)assert(inside(t.x,t.y),'Target outside boundary '+t.id);
for(const g of boundary.gates){
  assert(inside(g.x,g.y)&&s.clear(g.x,g.y),g.id);
  assert(data.targets['place:'+g.id]);
}
assert.equal(boundary.gates.length,3);
assert(inside(spawn.x,spawn.y)&&s.clear(spawn.x,spawn.y));
for(const p of [[NaN,10],[123,Infinity],[0,0],[-1,0],[w,h]])assert(!inside(...p));

// Find valid pre-boundary cells for each edge. An old out-of-bounds journal
// must be migrated *before* the normal validity check, preserving progress.
const legacy=new Map();
for(let i=0;i<w*h;i++){
  const x=i%w,y=Math.floor(i/w);
  if(!oldCell(i)||inside(x,y)||x>data.bounds[0]||y>data.bounds[1])continue;
  const key=y<130?'north':y>1250?'south':x<97?'west':x>1800?'east':'';
  if(key&&!legacy.has(key))legacy.set(key,[x,y]);
}
assert.equal(legacy.size,4);
// The north-west strip is inside the visual outline but disconnected
// from campus after clipping. It used to be a valid saved position.
assert(oldCell(98+315*w)&&!inside(98,315));
legacy.set('isolated strip',[98,315]);
function journalAt(x,y){
  return {...blank(s),x,y,last:active[0].id,marker:'place:library',
    progress:['field111/1/0/0/1/0','story/120'],saved:['place:library'],seen:['place:library']};
}
function migration(x,y){
  const v=journalAt(x,y),expected={...v,x:spawn.x,y:spawn.y,last:''};
  const entries=new Map([[mainKey,JSON.stringify(v)]]);
  const store={getItem:key=>entries.get(key)??null,setItem:(key,val)=>entries.set(key,val)};
  const {blocked,j}=restore(s,store);
  assert(!blocked,'Did not recover '+[x,y]);assert.deepEqual(j,expected);
  // Also exercise the in-memory fallback used for imported saves.
  Object.assign(s,{x,y,last:v.last,lock:v.last});
  const direct=structuredClone(v);
  boundary.restore(direct);
  assert.deepEqual(direct,expected);assert.deepEqual(xy(s),xy(spawn));assert.equal(s.lock,'');
  persist(s,j,store);
  assert.deepEqual(JSON.parse(entries.get(mainKey+'.bak')),v);
  assert.deepEqual(restore(s,store).j,expected);
}
for(const point of legacy.values())migration(...point);
// A former 118 walk became an isolated one-cell island in the new survey.
// Both the normal journal and imported files pass through recoverDoors.
for(const [x,y] of [[921,461],[921.26,460.77],[920.69,461.36]]){
  assert(oldCell(921+461*w)&&!inside(x,y)&&s.clear(920,462,'campus'));
  const v=journalAt(x,y),raw=JSON.stringify(v);
  const {j,blocked}=restore(s,{getItem:k=>k===mainKey?raw:null});
  assert(!blocked);
  assert.deepEqual(j,{...v,x:920,y:462,last:''});
  assert(Math.hypot(x-j.x,y-j.y)<data.meterScale);
  assert(s.clear(j.x,j.y,'campus'));
}
for(const bad of [journalAt(-100,20),journalAt(0,0),{...journalAt(...legacy.get('north')),avatar:'__invalid__'}]){
  assert(restore(s,{getItem:k=>k===mainKey?JSON.stringify(bad):null}).blocked);
}
for(const v of [journalAt(...xy(spawn)),{...journalAt(...xy(active[0].inside)),scene:active[0].scene}]){
  const copy=structuredClone(v);assert(valid(s,v));boundary.restore(v);assert.deepEqual(v,copy);
}
home();

// Connected walking cells give an independent check on routing: an arc can
// survive trimming while the ground at its door has become an isolated island.
function reachable(){
  const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);
  let l=0,r=0;
  function visit(i){
    if(seen[i]||!s.clear(i%w,Math.floor(i/w),'campus'))return;
    seen[i]=1;queue[r++]=i;
  }
  visit(Math.round(spawn.y)*w+Math.round(spawn.x));
  while(l<r){
    const i=queue[l++];
    visit(i-1);visit(i+1);visit(i-w);visit(i+w);
  }
  assert(r>1000000,'Unexpectedly small connected campus '+r);
  for(let i=0;i<w*h;i++)if(!seen[i]&&s.clear(i%w,Math.floor(i/w),'campus')){
    assert.fail('Isolated walkable cell '+[i%w,Math.floor(i/w)]);
  }
  return (x,y)=>seen[Math.round(y)*w+Math.round(x)]===1;
}
function segment([x,y],[u,v],ok){
  const n=Math.max(1,Math.ceil(4*Math.hypot(x-u,y-v)));
  for(let i=0;i<=n;i++)if(!ok(x+(u-x)*i/n,y+(v-y)*i/n))return false;
  return true;
}
function checkGround(){
  const connected=reachable();
  for(const t of targets)if(s.clear(t.x,t.y))assert(connected(t.x,t.y),'Isolated target '+t.id);
  for(const g of boundary.gates)assert(connected(g.x,g.y),'Gate cut off '+g.id);
  for(const route of [loop83.path,loop83.carriageway]){
    assert.equal(route.length,2392);
    for(let i=0;i<route.length;i++){
      assert(segment(route[i],route[(i+1)%route.length],connected),'Loop gap at '+route[i]);
    }
  }
  for(const d of doors){
    assert(inside(...xy(d.sill)),d.id);
    for(const p of [d.trigger,d.outside])assert(connected(p.x,p.y),'Door cut off '+d.id);
    if(!d.active){assert(s.doors[d.replacement]?.active);continue;}
    assert(s.clear(d.inside.x,d.inside.y,d.scene));
    s.x=d.trigger.x;s.y=d.trigger.y;
    assert.equal(s.doorHint()?.id,d.id);
    assert.equal(s.useDoor(),d.id);assert.equal(s.scene,d.scene);
    assert.equal(s.useDoor(),d.id);assert.equal(s.scene,'campus');
    assert.deepEqual(xy(s),xy(d.outside));
    home();
  }
}
// Infer ownership from ordinary arcs only. Tile indices omit auxiliary
// centre/door nodes, and many valid indoor points look outside in campus XY.
function components(graph){
  const parent=Int32Array.from({length:graph.coords.length},(_,i)=>i);
  function root(i){
    while(i!==parent[i]){parent[i]=parent[parent[i]];i=parent[i];}
    return i;
  }
  for(const [a,b] of graph.arcs)parent[root(b)]=root(a);
  return root;
}
function checkGraph(raw,name){
  const oldRoot=components(raw),outdoor=new Set();
  for(let i=lo;i<hi;i++)outdoor.add(oldRoot(i));
  for(const i of raw.extra??[])outdoor.add(oldRoot(i));
  for(const [i] of raw.ports)outdoor.add(oldRoot(i));
  const campus=i=>outdoor.has(oldRoot(i));
  const was=raw.tiles.slice(),oldArcs=raw.arcs.slice();
  const g=boundary.graph(raw),root=components(g),main=root(g.ports[0][0]);
  assert.deepEqual(raw.tiles,was);assert.deepEqual(raw.arcs,oldArcs);
  assert.deepEqual(g.coords,raw.coords);assert.deepEqual(g.ports,raw.ports);
  assert.deepEqual(g.extra,raw.extra);
  assert.deepEqual(g.arcs.filter(([i])=>!campus(i)),oldArcs.filter(([i])=>!campus(i)));
  let removed=0,midpoints=0,indoor=0;
  for(let i=0;i<g.coords.length;i++){
    if(!campus(i)){assert.deepEqual(g.tiles[i],was[i]);if(was[i])indoor++;continue;}
    if(was[i]&&!inside(...g.coords[i])){assert(!g.tiles[i]);removed++;}
    if(!was[i]&&!inside(...g.coords[i]))midpoints++;
  }
  assert(removed&&midpoints&&indoor);
  for(const [a,b] of g.arcs){
    if(!campus(a))continue;
    assert(campus(b));assert(segment(g.coords[a],g.coords[b],inside),'Clipped arc '+[a,b]);
  }
  assert.equal(g.ports.length,active.length);
  for(const [a,b,id] of g.ports){
    assert(campus(a)&&!campus(b));assert(s.doors[id].active);
    assert.equal(root(a),main,'Isolated exterior door '+id);
    assert.deepEqual(g.coords[a],xy(s.doors[id].outside));
    assert.deepEqual(g.coords[b],xy(s.doors[id].inside));
  }
  const nav=router(data,g),missing=[];
  for(const t of targets){
    const route=nav.plan(s,t.id);
    if(!route){missing.push(t.id);continue;}
    assert(route.points.length>0&&Number.isFinite(route.cost),t.id);
    if(t.id==='place:tennis-courts'){
      // Keep the marker on the courts. Stop on the accessible south edge.
      const [x,y]=route.points.at(-1);
      assert(s.clear(x,y)&&Math.hypot(t.x-x,t.y-y)<2*data.meterScale);
      assert.deepEqual(xy(t),[1460.48,255.32]);
    }
    for(let i=1;i<route.points.length;i++){
      assert(segment(route.points[i-1],route.points[i],inside),'Route leaves campus '+t.id);
    }
  }
  assert.deepEqual(missing,[],name+' unreachable targets');
  const sports=nav.plan(s,court.id);
  assert.deepEqual(sports.points.at(-1),xy(court));
  assert.deepEqual(sports.transfers,[]);
  assert(s.clear(court.x,court.y));
  const pickup=nav.plan(s,cage.id);
  assert.deepEqual(pickup.points.at(-1),xy(cage));
  assert.deepEqual(pickup.transfers,[]);
  for(const id of services)assert.deepEqual(nav.plan(s,id).points,pickup.points);
  assert(s.clear(cage.x,cage.y));
  console.log(name,targets.length+' routes, '+g.ports.length+' connected ports, '+indoor+' unchanged indoor tiles');
}
checkGround();
checkGraph(data.nav,'Base');

const packed=gunzipSync(read('landmarks.bin'));
const model=JSON.parse(packed.toString('utf8',20,20+packed.readUInt32LE(12))).scenes[0].extras;
s.terrain=terrain(s,model);
s.grids.campus=s.terrain.bits;
checkGround();
checkGraph(s.terrain.graph,'Refined');
for(const point of legacy.values())migration(...point);
assert.deepEqual(Buffer.from(s.terrain.original),base);
// All server walk predictions must match the uncut grid, even on former
// approach cells and despite optional fair fixtures or landmark refinements.
s.fair=false;
let cropped=0,differences=0;
for(let i=0;i<w*h;i++){
  const x=i%w,y=Math.floor(i/w);
  const expected=x<=data.bounds[0]&&y<=data.bounds[1]&&oldCell(i);
  if(s.clear(x,y,'campus',true)!==expected)assert.fail('Network prediction changed '+[x,y]);
  if(!inside(x,y)){
    if(s.clear(x,y))assert.fail('Playable outside '+[x,y]);
    if(expected)cropped++;
  }else if(expected!==s.clear(x,y))differences++;
}
assert(cropped>1000&&differences>0);
console.log('PASS boundary120',targets.length,'targets',doors.length,'doors',loop83.path.length,'loop pairs',
  legacy.size,'edge recoveries',w*h,'network checks');
