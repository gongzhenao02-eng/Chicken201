import assert from 'node:assert/strict';
import {clearHall,installGallery} from '../../../dku-online/native/gallery94.mjs';
import {annexClear,westPoint} from '../../../dku-online/native/annex108.mjs';

globalThis.matchMedia=()=>({matches:false});
const k=2.09,s={data:{meterScale:k},scene:'gallery-15f',x:0,y:-67.5*k};
const g=installGallery(s);
for(let i=0;i<=556;i++)assert(clearHall(-i/10,67.5));
for(const sign of [-1,1]){
  g.advance(sign*55.6*k,0);assert(Math.abs(s.x/k-(sign<0?-55.6:0))<1e-6);
}
for(let i=1;i<=16;i++){
  const [x,z]=westPoint('W'+String(i).padStart(2,'0'));
  assert(!clearHall(x,z));
  for(let j=0;j<40;j++)assert(clearHall(x,67.5+Math.sign(z-67.5)*j/10));
}
for(const [x,z] of [westPoint('stella'),westPoint('empty'),[-3.12,65.54],[-3.12,69.46],[-6,71.45],[-12,72.35],[-58,67.5]])
  assert(!clearHall(x,z));
for(const [x,z] of [[-9,68.2],[-55.6,67.5],[-5.3,71.45],[-6.6,71.45],[-2.1,67.5]])
  assert(clearHall(x,z));
assert(!annexClear(-11.2,67.5,.09,3.95));
assert(g.boom({x:-5,y:1.5,z:-67.5},1,0,0,5)>4.9);
assert(g.boom({x:-5,y:1.5,z:-67.5},0,1,0,5)<2);
assert(g.boom({x:-9,y:1.5,z:-68.2},0,1,0,5)<2);
console.log('PASS F west opening, uninterrupted 55.6 m round trip, 16 display approaches, Stella, hidden frame, camera and shared terminal wall');
