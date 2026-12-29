// Start from dry ground alongside the aperture, within the setback
// between the crossing plane and the actual door. Never start in the wall.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {terrain} from '../../../dku-online/native/site.mjs';
import {installAB} from '../../../dku-online/native/ab/building.mjs';
import {installAtlas119} from '../../../dku-online/native/atlas119.mjs';
import {installRide120} from '../../../dku-online/native/ride120.mjs';
import {installBoundary120} from '../../../dku-online/native/boundary120.mjs';
import {blank,recoverDoors} from '../../../dku-online/native/save.mjs';
const read=file=>readFileSync(new URL('../../../dku-online/native/pack/'+file,import.meta.url));
const data=JSON.parse(read('campus.json'));
const grids=Object.fromEntries(Object.keys(data.scenes).map(id=>[id,read(id+'.stand')]));
const s=new Motion(data,grids);
installAB(s);installBoundary120(s);
s.stroll=true;s.fair=false;
const rides=installRide120(s),atlas=installAtlas119(s);
const blob=gunzipSync(read('landmarks.bin'));
const meta=JSON.parse(blob.toString('utf8',20,20+blob.readUInt32LE(12))).scenes[0].extras;
s.terrain=terrain(s,meta);s.grids.campus=s.terrain.bits;
const entries=[...data.doors.filter(t=>t.active),...data.commons55.passages.map(p=>({
  ...s.doors[p.id],side:true,trigger:p,outside:p.point,dx:p.nx,dy:p.nz,width:p.half*2
}))];
function start(x,y){
  s.travel.reset();
  Object.assign(s,{scene:'campus',x,y,last:'',lock:'',portal:false});
  s.restoreSideDoor(blank(s));atlas.arrive();
}
const doors=new Set();
let trials=0;
for(const d of entries){
  const label=d.no+(d.side?'s':'');
  for(const depth of [-1,-.6,-.3])for(const sign of [-1,1]){
    const offset=sign*(d.width/2+1.4);
    const x=d.trigger.x+d.dx*depth-d.dy*offset,y=d.trigger.y+d.dy*depth+d.dx*offset;
    if(!s.clear(x,y,'campus'))continue;
    start(x,y);
    let event='';
    for(let i=0;i<41&&!event;i++)event=rides.step(sign*d.dy,-sign*d.dx,false,0);
    for(let i=0;i<5&&!event;i++)event=rides.step(0,0,false,0);
    // Ignore an intersecting crossing or a physical obstruction on the flank.
    if(event||Math.hypot(s.x-x,s.y-y)<1.85)continue;
    const hint=s.doorHint(),at=[s.x,s.y];
    assert.equal(hint?.id,d.id,label);
    assert.equal(hint.side,!!d.side,label);
    assert.equal(s.useDoor(),d.id,label);
    assert.equal(s.scene,d.scene,label);
    start(...at);
    assert.equal(s.step(-d.dx,-d.dy,false,0,false,true),'','guided route');
    assert.equal(s.scene,'campus');
    start(...at);
    for(let i=0;i<120&&!event;i++)event=rides.step(-d.dx,-d.dy,false,0);
    assert.equal(event,d.id,label);
    assert.equal(s.scene,d.scene,label);
    assert(s.clear(s.x,s.y),label);
    doors.add(label);trials++;
  }
}
assert.equal(entries.length,68);
assert(doors.size>=53&&trials>=194);
const retired=data.doors.filter(d=>!d.active);
assert.equal(retired.length,6);
for(const d of retired){
  assert.equal(d.nav,'retired');
  assert(!data.scenes.campus.doors.includes(d.id));
  const j=recoverDoors(s,{...blank(s),last:d.id,marker:d.id});
  assert.equal(j.last,d.replacement);
  assert.equal(j.marker,d.replacement);
  assert(s.doors[j.last].active);
}
console.log('PASS lateral approach, door prompt, forward, guided route and retired links',
  {entries:entries.length,doors:doors.size,trials,retired:retired.length});
