import {frameBudget,renderRatio} from '../../../dku-online/native/climate.mjs';
import assert from 'node:assert/strict';
const level=frameBudget(),run=(dt,n,q='dynamic')=>{let v;while(n--)v=level(dt,q);return v};
assert.equal(run(90,1),1);assert.equal(run(16,25),1);
assert.equal(run(34,260),.53);assert.equal(run(16,10),.53);assert.equal(run(16,2100),1.18);
assert.equal(run(70,120,'high'),1.5);assert.equal(run(74,160,'low'),.68);
for(const [w,h] of [[390,844],[1440,900],[1920,1080],[3840,2160]]){
 for(const d of [1,1.25,1.5,2,2.5,3]){
  let last=0;
  for(const tier of [.53,.61,.7,.79,.92,1,1.18]){
   const px=renderRatio(w,h,d,tier,'dynamic');
   assert(px>=last&&w*h*px*px<=4096000.001);last=px;
  }
  assert.equal(renderRatio(w,h,d,1.5,'high'),Math.min(Math.max(1,Math.min(d,2.5))*1.5,Math.sqrt(8294400/(w*h))));
 }
}
console.log('Budget: 168 dynamic combinations, 24 high resolutions and sustained load/recovery passed.');
import {defaultQuality} from '../../../dku-online/native/climate.mjs';
for(const [saved,coarse,side,target] of [[undefined,true,390,'mobile'],['high',true,390,'high'],['low',true,360,'low'],['dynamic',true,412,'dynamic'],[undefined,false,390,'dynamic'],['invalid',true,960,'dynamic'],['mobile',false,960,'mobile']]){
 assert.equal(defaultQuality(saved,coarse,side,'dynamic'),target);
}
assert.equal(run(94,1,'mobile'),.78);
assert.equal(run(40,220,'mobile'),.55);
assert.equal(level(400,'mobile',false),.55);
assert.equal(run(18,1600,'mobile'),.9);
assert.equal(run(18,1,'dynamic'),1.18);
for(const [w,h] of [[390,844],[844,390],[1440,900],[1536,2048],[1920,1080],[3840,2160]]){
 for(const d of [1,1.25,1.5,2,2.5,3]){
  let last=0;
  for(const tier of [.55,.63,.71,.78,.90]){
   const px=renderRatio(w,h,d,tier,'mobile');
   assert(px>last&&w*h*px*px<=1100000.001);last=px;
  }
 }
}
for(const [mode,tier] of [['mobile',.78],['dynamic',1]]){
 const p=renderRatio(390,844,3,tier,mode);
 console.log(mode,Math.floor(p*390),Math.floor(p*844),Math.floor(p*390)*Math.floor(p*844));
}
console.log('180 mobile combinations, persistence, automatic selection, load and recovery passed.');
