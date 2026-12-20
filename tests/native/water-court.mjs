// Exercise actual client movement, including both pairs in the wide surround.
// The island, the fixed glass and the south return do not add door IDs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Motion} from '../../dku-online/native/motion.mjs';
const pack='dku-online/native/pack/';
const data=JSON.parse(fs.readFileSync(pack+'campus.json'));
const grids=Object.fromEntries(Object.keys(data.scenes).map(k=>[k,fs.readFileSync(pack+k+'.stand')]));
const [u,v,x0,z0]=data.anchor, k=data.meterScale;
function start(x,z) {
  const s=new Motion(data,grids);
  s.x=u+k*(x-x0);s.y=v+k*(z-z0);
  assert(s.clear(s.x,s.y),`obstructed start at ${x}, ${z}`);
  return s;
}
function approach(x,z,dx,dz,no) {
  const s=start(x,z);
  let id;
  for(let i=0;i<1000 && s.scene==='campus';i++)id=s.step(dx,dz,false,k*2.5);
  const door=data.doors.find(d=>d.no===no);
  assert.equal(id,door.id,`blocked approach from ${x},${z}`);
  assert.equal(s.scene,door.scene);
}
const [lobby,island]=data.court47.portalZ;
for(const delta of [-1.201,1.201])approach(-49,lobby+delta,-1,0,6);
approach(-149.547,161.03,0,-1,9);
// The new west door is roughly 6 m forward of the old facade. The
// earlier start at -110 is behind its trigger, within the closed leaf.
const [westX,,westZ]=data.doors.find(d=>d.no===5).localAnchor;
assert(!new Motion(data,grids).clear(u+k*(-110-x0),v+k*(21.844-z0)));
approach(westX-6.13,westZ,1,0,5);
approach(179.28,-3.25,0,-1,53);
approach(281.514,-3.1,0,-1,66);
approach(218.26,-21.064,1,0,67);
approach(384.49,-20.064,-1,0,68);
const side=start(-74.5,89);
for(let i=0;i<500;i++)side.step(0,-1,false,k*2.5);
const stop=z0+(side.y-v)/k;
assert.equal(side.scene,'campus');
assert(stop>71.7 && stop<73.2,`unexpected stop at ${stop}`);
for(const speed of [false,true]) {
  for(const z of [-14.5,-3,10,21,island,54,66.3,75.95]){
    const s=start(-57.4,z);
    for(let i=0;i<75;i++)s.step(-1,0,speed);
    const x=x0+(s.x-u)/k;
    assert.equal(s.scene,'campus');
    assert(x>data.court47.edge && x<data.court47.edge+.99,`water edge at ${x},${z}`);
  }
}
console.log('PASS Court walk: 6 approaches, 16 walk/run bank stops and south landing without a teleport');
