// Run after the V91 web build. Use the same module and scene as gameplay.
import {strict as assert} from 'node:assert';
import {registerHooks} from 'node:module';
import {inflateSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {detailBudget93,crispRatio93,environment,lightMode,renderRatio} from '../../../dku-online/native/climate.mjs';
const native=new URL('../../../dku-online/native/',import.meta.url);
registerHooks({resolve(id,context,next){
  if(id==='three')return {url:new URL('../vendor/three.module.js',native).href,shortCircuit:true};
  return next(id,context);
}});
const {nightField93}=await import('../../../dku-online/native/starry93.mjs');
const data=JSON.parse(readFileSync(new URL('pack/campus.json',native)));
const budget=detailBudget93();
const tick=(frames,dt,scale=1.18)=>{
  let v;
  while(frames--)v=budget(dt,'dynamic',scale,true);
  return v;
};
assert.equal(tick(200,16),false);
assert.equal(tick(40,16),true);
assert.equal(tick(1,112),true);
assert.equal(tick(6,28),false);
assert.equal(tick(600,16),false);
assert.equal(tick(500,16),true);
assert.equal(tick(1,16,.92),false);
for(const [w,h] of [[1920,1080],[1512,945],[3840,2160],[390,844]]){
  for(const d of [1,1.25,1.5,2,2.5]){
    const ratio=crispRatio93(w,h,d,1.18,'dynamic',true);
    assert(ratio>=renderRatio(w,h,d,1.18,'dynamic'));
    assert(w*h*ratio*ratio<=5760000.01);
    for(const mode of ['high','low','mobile']){
      assert.equal(crispRatio93(w,h,d,1.18,mode,true),renderRatio(w,h,d,1.18,mode));
    }
  }
}
globalThis.document={hidden:false};
globalThis.matchMedia=()=>({matches:false});
const s={data,scene:'campus',prefs:{...data.pond.prefs,mode:'gold',season:'calendar',weather:'drizzle'}};
const j={sky:1,quiet:false};
const before=JSON.stringify([j,s.prefs]);
const original=data.pond.sun.night.slice();
const env=environment(null,{updateMatrixWorld(){},traverse(){}},s,j);
assert.equal(env(.03).mode,'gold');
s.starry93=true;
const sky=env(.03);
assert.equal(sky.mode,'night');assert(sky.air.sky.every(c=>c===0));
assert.equal(sky.air.season,2);
assert.deepEqual(data.pond.sun.night,original);
j.quiet=true;
assert.equal(env(.05).air.clock,sky.air.clock);
j.quiet=false;
s.sight={light:'neutral'};assert.equal(lightMode(s,j),'night');
s.starry93=false;assert.equal(lightMode(s,j),'neutral');
s.sight=null;
const back=env(.03);
assert.equal(back.mode,'gold');assert(back.air.sky[1]>0);
assert.equal(before,JSON.stringify([j,s.prefs]));
const field=nightField93({...data.iris.campus,fwWhiteLamp:[...data.iris.campus.fwWhiteLamp,
  ...[-1.45,30.6,64.65].map(z=>[-49.94,-.25,z,1,0])]});
const baked=inflateSync(readFileSync(new URL('pack/night94.bin',native)));
assert.equal(baked.length,field.length);
assert.equal(baked.compare(field),0,'Baked night lighting must match the runtime fallback byte for byte');
assert.equal(field.length,1024*768*2);
const probe=(x,z,i)=>field[(Math.floor(z*1.25+384)*1024+Math.floor(x*1.25+512))*2+i];
for(const name of ['fw69TrackLamp','fwWhiteLamp','fw42Light','fw69CollegeLamp','lantern']){
  for(const [x,,z] of data.iris.campus[name])assert(probe(x,z,0)>125,name);
}
const [x,,z,b]=data.iris.campus.canopy0[0];
assert(probe(x-1.85*b,z+3.98*b,1)>80);
console.log('Starry night: adaptive resolution, lamp and tree map, quiet mode, camera override and weather restoration passed.');
