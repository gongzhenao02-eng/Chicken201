import assert from 'node:assert/strict';
import {resolutions,targetRatio,outdoorHeight,appleDesktop} from '../../../dku-online/native/resolution.mjs';

for(const [width,height] of [[1920,1080],[1400,748],[390,844],[844,390],[1440,900],[1112,834]]){
  for(const value of resolutions.slice(1)){
    const ratio=targetRatio(width,height,Number(value),16384);
    assert.equal(Math.floor(Math.min(width,height)*ratio),Number(value));
  }
}
assert(targetRatio(4000,300,2160,4096)*4000<=4096);
assert(targetRatio(300,4000,2160,16384)**2*300*4000<=12000001);
const mac={platform:'MacIntel',maxTouchPoints:0};
for(const [gpu,nav,unmasked,expected] of [
  ['ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version)',mac,true,true],
  ['Apple M2 Pro',mac,true,true],['Apple GPU',mac,false,true],
  ['Apple GPU',{...mac,maxTouchPoints:5},true,false],
  ['Apple GPU',{platform:'iPhone',maxTouchPoints:5},true,false],
  ['Intel Iris',mac,true,false],['WebKit WebGL',mac,false,false]
]){
  const gl={getExtension:()=>unmasked?{UNMASKED_RENDERER_WEBGL:1}:null,RENDERER:2,
    getParameter:k=>{assert.equal(k,unmasked?1:2);return gpu}};
  assert.equal(appleDesktop(gl,nav),expected);
}
let time=0;
const sample=outdoorHeight();
function run(ms,frames,active=true){
  let v;
  while(frames--)v=sample(time+=ms,active);
  return v;
}
assert.equal(run(32,240),1080);
assert.equal(run(155,1),1080);
assert.equal(run(60,100,false),1080);
assert.equal(run(5000,1),1080);
assert.equal(run(49,34),900);
assert.equal(run(52,100),720);
assert.equal(run(16,180),720);
assert.equal(run(16,920),1080);
assert.equal(run(33,300),1080);
console.log('PASS resolution presets, device detection, sustained load and recovery');
