// Approach the surveyed facades on foot using the built Web118 masks.
// Coordinates are in metres, +z south. The pond bridge is a solo side door.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {terrain} from '../../../dku-online/native/site.mjs';
import {installAtlas119} from '../../../dku-online/native/atlas119.mjs';
import {installBoundary120} from '../../../dku-online/native/boundary120.mjs';

const read=name=>readFileSync(new URL('../../../dku-online/native/pack/'+name,import.meta.url));
const data=JSON.parse(read('campus.json'));
const grids=Object.fromEntries(Object.keys(data.scenes).map(id=>[id,read(id+'.stand')]));
const s=new Motion(data,grids);
installBoundary120(s);
const atlas=installAtlas119(s);
const blob=gunzipSync(read('landmarks.bin'));
s.terrain=terrain(s,JSON.parse(blob.toString('utf8',20,20+blob.readUInt32LE(12))).scenes[0].extras);
s.grids.campus=s.terrain.bits;
s.fair=false;
s.stroll=true;
const [u,v,e,b]=data.anchor,k=data.meterScale;
const point=(x,z)=>({x:u+(x-e)*k,y:v+(z-b)*k});
function start(x,z){
  Object.assign(s,point(x,z));
  assert.equal(s.scene,'campus');
  assert(s.clear(s.x,s.y));
}
function walk(x,z){
  const p=point(x,z);
  for(let i=0;i<3000;i++){
    const dx=p.x-s.x,dy=p.y-s.y;
    if(Math.hypot(dx,dy)<.1)return;
    assert.equal(s.step(dx,dy),'');
    assert(s.clear(s.x,s.y));
  }
  assert.fail('blocked before '+[x,z]+' at '+s.world(s.x,s.y));
}
const [sign]=data.iris.campus.fw65NorthDirectory;
assert.equal(data.iris.campus.fw65NorthDirectory.length,1);
for(let i=-9;i<=9;i++){
  const p=point(sign[0]+i*.1,sign[2]);
  assert(!s.clear(p.x,p.y),'walkable sign footprint');
  assert(!s.clear(p.x,p.y,'campus',true),'sign outside original planting bed');
  const saved={scene:'campus',...p};
  s.terrain.relocate(saved);
  assert(s.clear(saved.x,saved.y)&&Math.hypot(p.x-saved.x,p.y-saved.y)<k);
}
for(const [no,waypoints] of [
  [9,[[-152,165],[-152,153],[-149.55,152.73]]],
  [9,[[-140.6,163],[-140.6,152.4],[-149.55,152.73]]],
  [11,[[-202,149],[-202,133.79],[-202.7,133.79]]],
  [66,[[310,0],[281.514,0],[281.514,-6.65]]],
  [66,[[310,13],[273,13],[273,0],[281.514,0],[281.514,-6.65]]],
  [67,[[212,-21.064],[226.05,-21.064]]],
  [50,[[69.599,3],[69.599,-9.801]]],
  [53,[[167.2,4],[167.2,-7.17]]],
  [51,[[60,-55],[60,-39.12]]],
  [4,[[-235,12],[-235,-1],[-239,-15.12],[-242.4,-15.12]]],
  [38,[[205.5,-235],[205.5,-227.74]]],
  [32,[[-5.17,-55],[-5.17,-61.91]]],
  [33,[[-34,-75],[-28.26,-75]]],
  [10,[[-148.2,67],[-148.2,112.8]]],
  [15,[[142,51.885],[124.43,51.885]]],
  [57,[[164,52.78],[205.47,52.78]]],
  [27,[[-211.45,-68.35],[-211.45,-88],[-213.23,-96],[-213.23,-118.69]]],
]){
  const door=data.doors.find(d=>d.no===no);
  const side=no===27?data.commons55.passages.find(p=>p.id===door.id):null;
  if(no===27)assert(side);
  const dest=side?.point??door.outside;
  start(...waypoints[0]);
  for(const p of waypoints.slice(1))walk(...p);
  assert.equal(s.doorHint()?.id,door.id);
  assert.equal(s.doorHint().side,!!side);
  for(let i=0;i<120&&s.scene==='campus';i++)s.step(-(side?.nx??door.dx),-(side?.nz??door.dy));
  assert.equal(s.scene,door.scene);
  assert.equal(s.last,door.id);
  atlas.arrive();
  assert(s.clear(s.x,s.y));
  for(let i=0;i<120&&s.scene!=='campus';i++)s.step(door.dx,door.dy);
  assert.equal(s.scene,'campus');
  atlas.arrive();
  assert(Math.hypot(s.x-dest.x,s.y-dest.y)<.01);
  assert(s.clear(s.x,s.y));
  for(const p of waypoints.slice(0,-1).reverse())walk(...p);
  console.log('PASS',door.id,side?'side':'main',s.world(dest.x,dest.y));
}
start(280,-65);
walk(344,-65);
walk(280,-65);
console.log('PASS track approach in both directions');

start(261,-235);
walk(212,-235);
walk(159,-235);
walk(212,-235);
walk(261,-235);
console.log('PASS northern ring road in both directions');
// The north recess has no portal. The two active GSC doors are tested above.
start(13.61,-95.4);
walk(13.61,-87.5);
assert(!s.doorHint());
walk(13.61,-95.4);
console.log('PASS graduate center north approach');
// The CCTW slots, conference folds and GSC window pair are solid in both masks.
for(const [x,z] of [[42.2,-34.3],[55,-35.9],[-244.32,-9.23],[-240.59,8],[10.43,-85.8],[7.76,-85.8]]){
  const p=point(x,z);
  assert(!s.clear(p.x,p.y),'walkable facade at '+[x,z]);
  assert(!s.clear(p.x,p.y,'campus',true),'walkable server facade at '+[x,z]);
}
console.log('PASS six solid facade samples');

// From the striped court, pass the D service doors and turn between
// columns. Stay inside the tennis fence and return the same way.
const arcade=[[232,-199],[237,-199],[240.5,-199],[240.5,-204.3],[248.5,-204.3]];
start(...arcade[0]);
for(const p of [...arcade.slice(1),...arcade.slice(0,-1).reverse()])walk(...p);
for(const [x,z] of [[236.385,-201.842],[243.183,-201.842],[248.061,-206.587],[238.784,-197.231],[242,-208.3],[250.6,-204.3],[232,-207.4],[201,-224.5],[-140.63,150.309],[-137.1,150.309]]){
  const p=point(x,z);
  assert(!s.clear(p.x,p.y),'solid post or wall at '+[x,z]);
  assert(!s.clear(p.x,p.y,'campus',true),'server post or wall at '+[x,z]);
}
start(-130.5,155.25);
walk(-140,155.25);
walk(-130.5,155.25);
console.log('PASS D courtyard colonnade, closed walls and IB east return');

// IMG_3862. The campus stop ends on the apron, outside the glass.
const cage=data.targets['point:media-arts-cage'];
const [east,south]=s.world(cage.x,cage.y);
assert(Math.abs(east-205.496)<.15 && south>-151.5 && south< -149.5);
start(205.6,-146.43);
walk(east,south);
assert(!s.doorHint());
const facade=point(205.496,-153.744);
assert(!s.clear(facade.x,facade.y)&&!s.clear(facade.x,facade.y,'campus',true));
walk(205.6,-146.43);
console.log('PASS 15B 1003 outdoor pickup and return',east,south);
for(const path of [
  [[71.85,-5.921],[71.85,-1],[68.32,-4.4],[71.58,-4.22]],
  [[-330.9,-10],[-331.93,-13.1],[-332.02,-18.8],[-333.85,-38.95],[-339.76,-55.64],[-351.28,-75.87]],
]){
  start(...path[0]);
  for(const p of [...path.slice(1),...path.slice(0,-1).reverse()])walk(...p);
}
console.log('PASS Community Center south sign and West Gate bend in both directions');

// B13 and D05. Stay on the east-link axis to the cross street, then
// check both sides of the dry aisle beside the reflecting pools.
for(const path of [
  [[-210,-117],[-175.42,-117],[-155,-117],[-126,-117]],
  [[121.5,3],[121.5,-45]],
  [[123.4,3],[123.4,-43]],
]){
  start(...path[0]);
  for(const p of [...path.slice(1),...path.slice(0,-1).reverse()])walk(...p);
}
for(const [x,z] of [[127.68,-20.65],[145,-6]]){
  const p=point(x,z);
  assert(!s.clear(p.x,p.y),'walkable basin at '+[x,z]);
  assert(!s.clear(p.x,p.y,'campus',true),'walkable server basin at '+[x,z]);
}
console.log('PASS residence link, Community Center passage and pool boundaries');

// 4013/4014. The blue service door has steps but no public interior.
start(36,-202);
walk(36,-185.114);
walk(28,-185.114);
assert(!s.doorHint());
for(const [x,z] of [[26.096,-185.114],[26,-190.3]]){
  const p=point(x,z);
  assert(!s.clear(p.x,p.y) && !s.clear(p.x,p.y,'campus',true));
}
walk(36,-185.114);
walk(36,-176);
walk(36,-202);
console.log('PASS service lane, closed side door and equipment wing');

// IMG_3629. Enter from the track past the equipment, visit the original
// passage marker, and walk back from the east path through the centre.
const passage=data.targets['path:stand-passage'];
const stop=s.world(passage.x,passage.y);
assert(Math.hypot(stop[0]-371,stop[1]+142.5)<.2);
start(355,-142.5);
walk(...stop);
walk(382,-142.5);
walk(382,-140);
walk(363,-140);
walk(363,-142.5);
walk(355,-142.5);
for(const sign of [-1,1]){
  start(364.9,-140+sign*4);
  walk(364.9,-140+sign*10.5);
  walk(364.9,-140+sign*4);
}
console.log('PASS east stand passage, original marker and both stair approaches');
