// Compare route completeness, sequence, transfer order and exact floating
// costs. Alternate package order to limit warm-up / CPU clock bias.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';

const [first,second,dest]=process.argv.slice(2);
assert(first&&second,'usage: node navigation.mjs baseline candidate [results.json]');
globalThis.matchMedia=()=>({matches:false});
function base(folder){return pathToFileURL(resolve(folder,'native')+'/')}
const use=(name,folder=first)=>import(new URL(name+'.mjs',base(folder)));
const read=id=>readFileSync(new URL('pack/'+id,base(first)));
const {Motion}=await use('motion'),{terrain}=await use('site');
const data=JSON.parse(read('campus.json')),raw=gunzipSync(read('landmarks.bin'));
const m=new Motion(data,Object.fromEntries(Object.keys(data.scenes).map(s=>[s,new Uint8Array(read(s+'.stand'))])));
m.terrain=terrain(m,JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12))).scenes[0].extras);
m.grids.campus=m.terrain.bits;
const art=(await use('gallery94')).installGallery(m);
const dorm=(await use('residences101')).installResidences(m);
const exclusive=k=>art.door===k||!!dorm.gate(k);
const routers=await Promise.all([first,second].map(async root=>(await use('route',root)).router(data,m.terrain.graph,exclusive)));
const origins=[];
function place(scene,pos,last=''){
  if(!pos||!Number.isFinite(pos.x)||!Number.isFinite(pos.y))return;
  const {x,y}=pos;
  if(!m.clear(x,y,scene))return;
  origins.push({scene,x,y,last,clear:(a,b)=>m.clear(a,b,scene),doors:m.doors,data,grids:m.grids});
}
place('campus',data.spawn);
for(const k of data.doors.map(e=>e.id)){
  const door=m.doors[k];
  if(!door||door.active===false)continue;
  place('campus',door.outside);place(door.scene,door.inside,k);
}
assert(origins.length>50);
const goals=Object.keys(data.targets);
for(const n of JSON.parse(read('npc-defaults.json')).npcs){
  for(const stop of n.profile.schedule)if(typeof stop.destination==='object')goals.push(stop.destination);
}
const jobs=[];
for(let i=0;i<goals.length;i++){
  const at=j=>origins[(i*47+j*23)%origins.length];
  // Interleave repeated goal queries, scene changes and player/guide rules.
  for(const [p,guide] of [[at(0),false],[at(1),true],[at(1),true],[at(2),true],[origins[0],false]])
    jobs.push([p,goals[i],guide]);
}
function query(nav,[p,g,guide]){return (guide?nav.guides:nav).plan(p,g)}
const verified={origins:origins.length,goals:goals.length,n:jobs.length,found:0,inside:0,doors:0,points:0};
for(const job of jobs){
  const a=query(routers[0],job),b=query(routers[1],job);
  assert.deepEqual(b,a);
  if(!b)continue;
  verified.found++;verified.points+=b.points.length;
  if(b.inside)verified.inside++;
  if(b.transfers?.length)verified.doors++;
}
console.log('exact route results',verified);
function run(k){
  const nav=routers[k];
  const start=performance.now();
  let count=0;
  for(const job of jobs)count+=query(nav,job)?.points.length||0;
  const ms=performance.now()-start;
  assert.equal(count,verified.points);
  return ms;
}
const pairs=[];
for(const order of [[0,1],[1,0],[0,1],[1,0],[0,1],[1,0]]){
  const pair=[];
  for(const k of order)pair[k]=run(k);
  pairs.push(pair);
  console.log('elapsed ms',...pair.map(n=>n.toFixed(2)));
}
function median(a){a.sort((x,y)=>x-y);return (a[2]+a[3])/2}
const ms=[0,1].map(k=>median(pairs.map(a=>a[k])));
console.log('median',ms,'candidate / baseline',ms[1]/ms[0]);
if(dest)writeFileSync(dest,JSON.stringify({first,second,verified,pairs,ms},null,2));
