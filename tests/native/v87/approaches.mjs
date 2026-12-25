import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {terrain} from '../../../dku-online/native/site.mjs';
import * as T from '../../../dku-online/vendor/three.module.js';
import {approachLevel as height,installApproaches} from '../../../dku-online/native/approaches.mjs';

const scene=new T.Scene();
installApproaches(T,scene,{relief:k=>{
  assert.equal(k,62);
  return new T.MeshBasicMaterial({side:T.DoubleSide});
}});
scene.updateMatrixWorld();
const check=(a,b)=>assert.ok(Math.abs(a-b)<.0001,`sole ${a}, surface ${b}`);
const down=new T.Vector3(0,-1,0);
let samples=0;
for(const m of scene.children){
  const {min,max}=new T.Box3().setFromObject(m);
  for(const t of [.05,.5,.95]){
    const x=min.x+t*(max.x-min.x);
    for(let i=0;i<31;i++){
      const z=min.z+(i+.5)*(max.z-min.z)/31;
      const ray=new T.Raycaster(new T.Vector3(x,1,z),down);
      const hit=ray.intersectObject(m)[0];
      assert.ok(hit,m.name);
      check(height(x,z),hit.point.y);
      samples++;
    }
  }
}
assert.equal(samples,744);
for(let i=0;i<4;i++){
  check(height(-59.16+1.4*(i+.5),-21.5),.49-.15*i);
  check(height(-73,75.36+.7*(i+.5)),.49-.15*i);
  check(height(-143.59+.375*(i+.5),150.9),.555-.125*i);
}
for(let i=0;i<6;i++)check(height(-149.2,154.77+.45*(i+.5)),.574-.106*i);
for(let i=0;i<3;i++){
  check(height(-60,116.875-.5*(i+.5)),.445-.13*i);
  check(height(-203.125-.5*(i+.5),133.75),.445-.13*i);
}
for(const [x,z,h] of [
  [-55,148.756,.059],[-148,169,.077],[-56.9,32,.022],[-115,114,.077],[-130,113,.077],[-59.8,115,.069],[-59.8,118.4,.595],
  [-80.5,80.75,.047],[-80.5,81.51,.004],[-73,80,.004],[-73,78.16,.041],
  [-149.5,151.5,.696],[-149.5,153.4,.671],[-149.5,159,.045],[-202,146.625,.055]
])check(height(x,z),h);
// Avoid routing paths on the lake, inside the building or over adjacent lawns.
for(const [x,z] of [[-115,109],[-149,115],[-115,117],[-237,161],[-57,85],[0,0]])
  assert.equal(height(x,z),undefined);
// The observatory ramp uses the same chord across the full walking lane.
// Reconstruct its survey stations from the shipped mesh metadata.
const pack='dku-online/native/pack/';
const raw=gunzipSync(readFileSync(pack+'landmarks.bin'));
const sites=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12))).scenes[0].extras;
const {dome}=sites;
const [cx,,cz]=dome.center;
const {ground}=terrain({
  data:JSON.parse(readFileSync(pack+'campus.json')),
  grids:{campus:readFileSync(pack+'campus.stand')}
},sites);
const station=r=>cz-Math.sqrt(r*r-dome.lane**2);
for(const offset of [-.96,0,.96]){
  const x=cx+offset;
  check(ground(x,station(dome.drain)),dome.walk);
  check(ground(x,station(dome.bank)),dome.curb);
  check(ground(x,station(dome.crest)),dome.base);
  for(let j=1;j<14;j++){
    const t=j/14;
    const z=station(dome.crest+t*(dome.bank-dome.crest));
    check(ground(x,z),dome.base+(dome.curb-dome.base)*t*(.44+.56*t));
  }
}
console.log('Entrance grades, flights, mats and arcade passed,',samples,'mesh probes');
