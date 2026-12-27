// Compare every cell in both event states against the actual run-time search.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
const file=n=>pathToFileURL(path.resolve(process.argv[2],'native/ab',n));
const {makeFloor}=await import(file('floor.mjs'));
const {navigatorFor}=await import(file('paths.mjs'));
assert(!readFileSync(file('paths.mjs'),'utf8').includes('const floorIndex=null;'));
const field=makeFloor();
let live=0,packed=0,count=0;
const candidate=navigatorFor(field,true);
for(const event of [true,false,true,false]){
  field.eventOn=event;
  const reference=navigatorFor(field);
  for(const layer of [2,0,1]){
    const t=performance.now(),a=reference.plane(layer),b=reference.publicPlane(layer);
    live+=performance.now()-t;
    const before=performance.now(),x=candidate.plane(layer),y=candidate.publicPlane(layer);
    packed+=performance.now()-before;
    assert.equal(candidate.plane(layer),x);
    assert.equal(candidate.publicPlane(layer),y);
    assert.deepEqual(x,a);assert.deepEqual(y,b);
    for(let i=0;i<a.length;i++){
      assert(Object.is(a[i],x[i])&&Object.is(b[i],y[i]));
      count++;
    }
  }
}
console.log('PASS AB height and reachable cells',count,'including repeated tree toggles');
for(const standard of [false,true]){
  const samples=[];
  for(let i=0;i<9;i++){
    const nav=navigatorFor(makeFloor(),standard),t=performance.now();
    for(let k=0;k<3;k++)nav.publicPlane(k);
    samples.push(performance.now()-t);
  }
  console.log(standard?'built':'live','three floors ms median',samples.sort((a,b)=>a-b)[4].toFixed(2));
}
