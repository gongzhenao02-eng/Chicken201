// Closed-loop signal test for the real V119 budget functions. A synthetic
// GPU cost scales with the requested pixel count, with deterministic jitter,
// a fixed CPU floor and refresh quantisation. These are not device results.
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const [site,out]=process.argv.slice(2);
const native=file=>pathToFileURL(resolve(site,'native',file));
const {frameBudget,detailBudget93,crispRatio93}=await import(native('climate.mjs'));
const {targetRatio,outdoorHeight}=await import(native('resolution.mjs'));
const source={
  desktop:{w:1600,h:900,dpr:1,quality:'dynamic',hz:60,base:5.5,slope:7.3},
  dense:{w:1440,h:810,dpr:2,quality:'dynamic',hz:60,base:6,slope:4.1},
  boost:{w:1920,h:1080,dpr:1,quality:'dynamic',hz:60,base:4.2,slope:3.65},
  mobile:{w:390,h:844,dpr:3,quality:'mobile',hz:60,base:4,slope:56},
  fast:{w:2560,h:1440,dpr:1.5,quality:'dynamic',hz:144,base:2.7,slope:.46},
  overhead:{w:1366,h:768,dpr:1,quality:'dynamic',hz:120,base:28,slope:.7},
  limited:{w:1600,h:900,dpr:1.25,quality:'dynamic',hz:60,base:9,slope:15},
  recovery:{w:1440,h:810,dpr:2,quality:'dynamic',hz:60,base:5,slope:4.5,recover:65000},
  spike:{w:1600,h:900,dpr:1,quality:'dynamic',hz:60,base:3,slope:1,stalls:true},
  high:{w:1920,h:1080,dpr:2,quality:'high',hz:60,base:9,slope:7},
  low:{w:1920,h:1080,dpr:2,quality:'low',hz:60,base:9,slope:7}
};
function simulate({w,h,dpr,quality,hz,base,slope,recover=Infinity,stalls=false}){
  const level=frameBudget(),extra=detailBudget93();
  const vsync=1000/hz;
  let t=0,dt=0,pixels=0,total=0,fast=0,count=0,expected=0,stable=0,last=0;
  const events=[];
  while(t<120000){
    const scale=level(dt,quality,true);
    const boost=extra(dt,quality,scale,true);
    const ratio=crispRatio93(w,h,dpr,scale,quality,boost);
    const target=Math.floor(w*ratio)*Math.floor(h*ratio);
    if(target!==pixels){
      events.push({at:Math.round(t),scale,boost,pixels:target});
      pixels=target;
    }
    const ms=base+(t<recover?slope:.9)*pixels/1e6+.17*Math.sin(count*.137);
    dt=stalls&&count%359===281?164:vsync*Math.ceil(ms/vsync);
    if(t>=10000){
      total+=dt;
      if(dt<=1000/60+.01)fast+=dt;
      expected+=pixels*dt;
      if(dt>35)stable+=dt;
      last=pixels;
    }
    count++;
    t+=dt;
  }
  return {changes:events.length-1,changesAfter10:events.filter(e=>e.at>=10000).length,
    timeAt60Pct:100*fast/total,msOver35:Math.round(stable),
    meanPixels:Math.round(expected/total),finalPixels:last,events};
}
const records={};
for(const [label,caseData] of Object.entries(source)){
  const result=records[label]=simulate(caseData);
  console.log(label,'size changes',result.changes,'after 10s',result.changesAfter10,
    'model 60+ time%',result.timeAt60Pct.toFixed(1),'mean px',result.meanPixels,'end',result.finalPixels);
}
assert.equal(records.spike.changes,records.spike.events.filter(e=>e.pixels>records.spike.events[0].pixels).length);
for(const key of ['high','low'])assert.equal(records[key].changes,0);
assert(records.recovery.finalPixels>=4095000);
const fixed=[];
for(const [w,h] of [[1920,1080],[390,844],[1440,900],[1080,1920],[2560,1600]]){
  for(const target of [720,1080,1440,2160]){
    const r=targetRatio(w,h,target,16384),width=Math.floor(w*r),height=Math.floor(h*r);
    fixed.push({w,h,target,width,height});
    assert.equal(Math.min(width,height),target);
    assert(width*height<=12e6);
  }
}
// Explicit presets must survive pauses, hidden pages, long stalls and
// returning to the exact same display. Test both directions in portrait.
const adapt=outdoorHeight();
assert.equal(adapt(1,true),1080);
assert.equal(adapt(7500,false),1080);
assert.equal(adapt(9000,true),1080);
assert.equal(adapt(12400,true),1080);
let tier;
for(let t=12450;t<30000;t+=50)tier=adapt(t,true);
assert.equal(tier,720);
for(let t=30000;t<54000;t+=16.66)tier=adapt(t,true);
assert.equal(tier,1080);
if(out)writeFileSync(out,JSON.stringify({site,source,records,fixed},null,2));
