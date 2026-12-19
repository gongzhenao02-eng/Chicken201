// The photographs establish the position of the banks and the planting,
// while the actual walk mask determines whether the approaches are clear.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const pack='dku-online/native/pack/';
const data=JSON.parse(readFileSync(pack+'campus.json'));
const layout=data.iris.campus;
const bits=readFileSync(pack+'campus.stand');
const [u,v,a,b]=data.anchor,k=data.meterScale;
function walk(x,z){
  const bit=Math.round(u+(x-a)*k)+data.scenes.campus.w*Math.round(v+(z-b)*k);
  return !!(bits[bit>>3]&(1<<(bit&7)));
}

for(const label of ['SouthCheek','LectureSouth','LectureNorth','WestEnd','EastRecess',
    'AtriumNorth','AtriumSouth','CedarNorth','CedarSouth','SouthColonnade','PondBorder']){
  assert.equal(layout['fw66'+label].length,1,label);
}
for(const side of ['N','S']){
  for(let i=0;i<4;i++)assert.equal(layout['fw66Lab'+side+i].length,1);
}
assert.equal(layout.fw52Return.length,1);
assert(layout.fw52Return[0][0]<-199);
assert(!walk(-57.5,148.7));
assert(walk(-60.1,148.7));
assert.equal(layout.fw42Verge.length,9);
for(const [x,,z] of layout.fw42Verge){
  assert(x<-203 && z>118 && z<147 && (z<131.7 || z>135.8));
  assert(!walk(x,z));
}
for(const name of ['fw42Hedge','fw42Light','fw42Green','fw42Berry','lantern']){
  assert(!layout[name].some(([x,,z])=>x>-155 && x<-144 && z>151 && z<169),name);
}
const avenue=([x,,z])=>x>-198 && x<-61 && z>155 && z<168;
const southTrees=layout.canopy4.filter(avenue);
assert.equal(southTrees.length,16);
assert(!southTrees.some(([x])=>x>-155.45&&x<-143.67));
for(const kind of [0,1,5])assert(!layout['canopy'+kind].some(avenue));
for(let i=0;i<=200;i++)assert(walk(-75+.1*i,155-1.45*i/200),i);
console.log('PASS IB banks, east stair setback, clear south approach and winter planting');
