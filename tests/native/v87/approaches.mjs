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
  check(height(-143.59+.375*(i+.5),150.9),.671);
}
// IB south flight wraps around the east corner. Sample both legs and
// the mitre, including a line beyond the old handrail.
for(let i=0;i<6;i++){
  const d=.45*(i+.5),y=.574-.106*i;
  for(const x of [-149.2,-140,-134.4+d])check(height(x,154.77+d),y);
  check(height(-134.4+d,151.5),y);
  check(height(-134.4+d,155),y);
}
for(let i=0;i<3;i++){
  check(height(-60,116.875-.5*(i+.5)),.445-.13*i);
  check(height(-203.125-.5*(i+.5),133.75),.495-.08*i);
}
for(const [x,z,h] of [
  [-204.875,133.75,.255],[-204.5,133.75,.335],[-203.105,133.75,.575],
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
const campus=JSON.parse(readFileSync(pack+'campus.json'));
// Test the release's compressed height field, which supplies the west path
// outside the procedural steps and the two parking aisles.
const samplesMm=new Map();
for(const [base,n,h] of campus.cast.ground)
  if(base< -200*4*8192 || (base>122*4*8192&&base<168*4*8192))
    for(let i=0;i<n;i++)samplesMm.set(base+i,h);
const mm=(x,z)=>samplesMm.get(Math.round(x*4)*8192+Math.round(z*4))??4;
for(const x of [-207.75,-206.25,-205]){
  assert.equal(mm(x,133.75),255);
  for(let j=114*4+1;j<=149*4;j++){
    const step=mm(x,j/4)-mm(x,(j-1)/4);
    assert.ok(Math.abs(step)<=7 && (j<=534?step>=0:step<=0),[x,j/4,step]);
  }
}
for(const d of [20.844,36.408]){
  for(let u=26;u<=94;u+=.25){
    const x=-270.708+(u-6*d)/Math.sqrt(37),z=-6.25+(6*u+d)/Math.sqrt(37);
    assert.equal(mm(x,z),72,[x,z]);
  }
}
// The cut through the north curb should sit below the entry pavement.
const northLip=campus.loop83.height[-314].find(([a,b])=>a<=-494&&b>=-494);
assert.ok(northLip && northLip[2]>=63 && northLip[2]<=79);
assert.ok(mm(-247,-158.5)>135); // the speed bump stays raised
// The west bridge and the two-sided CCTE entrance stay above the water.
assert.equal(mm(123,-7),85);
for(const [z,h] of [[-1,63],[-2.5,70],[-3.75,79]])assert.equal(mm(167.25,z),h);
for(let z=-9;z<=-3;z++){
  const row=campus.banks[z];
  for(let i=0;i<row.length;i+=2)assert.ok(row[i+1]<164 || row[i]>171,[z,row]);
}
const raw=gunzipSync(readFileSync(pack+'landmarks.bin'));
const sites=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12))).scenes[0].extras;
const {dome}=sites;
const [cx,,cz]=dome.center;
const {ground}=terrain({
  data:campus,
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
