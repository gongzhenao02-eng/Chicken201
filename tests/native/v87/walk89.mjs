// Run against the installed pack after all outdoor and tree collision passes.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {loopVicinity} from '../../../dku-online/native/circuit83.mjs';
import {lightMode} from '../../../dku-online/native/climate.mjs';
const file=name=>readFileSync('dku-online/native/pack/'+name);
const data=JSON.parse(file('campus.json')),grid=file('campus.stand');
const loop=data.loop83,scale=data.meterScale,[u,v,x0,z0]=data.anchor;
const point=(x,z)=>[u+(x-x0)*scale,v+(z-z0)*scale];
function open(x,y){
  const i=Math.round(x)+data.scenes.campus.w*Math.round(y);
  return !!(grid[i>>3]&(1<<(i&7)));
}
const location=loopVicinity(loop,scale);
for(const [x,z] of [[101.15,-234.01],[-337.93,-151.24]]){
  assert(location(...point(x,z)) && open(...point(x,z)));
}
assert(!location(...point(0,0)));
let length=0;
for(let i=0;i<loop.path.length;i++){
  const [x,y]=loop.path[i],[a,b]=loop.path[(i+1)%loop.path.length];
  length+=Math.hypot(x-a,y-b)/scale;
  assert(location(x,y)&&open(x,y),'walk sample '+i);
  assert(location(...loop.carriageway[i])&&open(...loop.carriageway[i]),'drive sample '+i);
}
assert(Math.abs(length-loop.walkMeters)<.02 && Math.abs(length-loop.meters)<100);
const hoops=data.iris.campus.fwHoop;
assert.equal(hoops.length,5);
for(const [x,,z] of hoops){
  assert(!open(...point(x,z)) && z>=-145.26 && z<=-145.24);
  assert(open(...point(x,-147.3)),'access past racks');
}
const d=data.pond,s={data,prefs:{mode:'legacy'}};
assert.equal(lightMode(s,{sky:1}),d.legacy[1]);
s.prefs.mode='gold';assert.equal(lightMode(s,{}),'gold');
s.sight={light:'night'};assert.equal(lightMode(s,{}),'night');
assert.equal(loop.counts.speedTables,14);
// Both approaches at the north field are now marked. The return
// shares the service road's existing flush kerbs.
assert.equal(loop.counts.crossings,26);
assert.equal(loop.counts.paintedCrossings,25);
assert.equal(loop.counts.unmarkedDropOff,1);
assert.equal(loop.counts.paintedCrossings+loop.counts.unmarkedDropOff,loop.counts.crossings);
assert.equal(loop.counts.curbRamps84,50);
console.log('V89 route, parking, scene labels and lighting passed',loop.walkMeters);

// Relocate only saves that were walkable before the V89 fixture changes.
// Run the real migration and guest validator, preserving task state.
import {blank,recoverDoors,valid} from '../../../dku-online/native/save.mjs';
const motion={data,clear:open,doors:Object.fromEntries(data.doors.map(d=>[d.id,d]))};
const rows=JSON.parse(readFileSync('tools/native/closed89.json'));
let recovered=0;
for(const [y,l,r] of rows)for(let x=l;x<=r;x++){
  const guest={...blank(motion),x,y,progress:['keep']};
  const result=recoverDoors(motion,guest);
  assert(valid(motion,result)&&open(result.x,result.y));
  assert.deepEqual(result.progress,guest.progress);
  if(open(x,y))assert.deepEqual([result.x,result.y],[x,y]);
  else recovered++;
}
assert.equal(recovered,76);
console.log('V88 guest save relocations passed',recovered);
