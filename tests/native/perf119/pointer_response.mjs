// Quantized mouse streams at different polling and display rates. No
// hardware claims. Also check mode changes, wraparound and immediate reversal.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [site,out]=process.argv.slice(2);
const {Orbit}=await import(pathToFileURL(resolve(site,'native/orbit.mjs')).href);
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const sd=a=>{const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)))};
const rows=[];
for(const rate of [24,30,60,72,90,120,144,165,240,360]){
  for(const mouse of new Set([60,125,rate,500,1000])){
    for(const speed of [.6,2,5]){
      const o=new Orbit(),lag=[],velocity=[];
      const r=1336/Math.PI;
      let prev=0;
      for(let i=1;i<=rate*3;i++){
        const t=i/rate,step=Math.floor(t*mouse+1e-6)/mouse;
        const dest=Math.round(step*speed*r),before=o.yaw;
        if(dest!==prev)o.drag(prev-dest,0,1336,810,4);
        prev=dest;
        o.advance(1/rate,false);
        if(i>rate/2){
          velocity.push(wrap(o.yaw-before)*rate/speed);
          lag.push(wrap(speed*t-o.yaw)*1000/speed);
        }
      }
      rows.push({rate,mouse,speed,delay:mean(lag),jitter:sd(velocity),ratio:mean(velocity)});
      assert(Math.abs(mean(velocity)-1)<.025);
    }
  }
}
const dt=[1/240,.078,1/60,1/30,1/120,.12];
let checks=0;
for(const reversed of [true,false])for(const rate of [30,60,120,240,0]){
  const o=new Orbit();
  o.yaw=o.goal=Math.PI-.03;
  for(let i=0;i<220;i++){
    if(i===0||reversed&&[2,6,9,11].includes(i))o.drag(i%3?-600:600,i%3?200:-300,1336,810,4);
    const x=wrap(o.goal-o.yaw),y=o.pitch-o.tilt;
    o.advance(rate?1/rate:dt[i%dt.length],false);
    const next=wrap(o.goal-o.yaw),pitch=o.pitch-o.tilt;
    assert(x*next>=-1e-9&&Math.abs(next)<=Math.abs(x)+1e-9);
    assert(y*pitch>=-1e-9&&Math.abs(pitch)<=Math.abs(y)+1e-9);
    checks++;
  }
  assert.equal(o.yaw,o.goal);assert.equal(o.tilt,o.pitch);
  o.drag(82,100,1336,810,4);
  o.advance(.01,true);
  assert.equal(o.yaw,o.goal);assert.equal(o.tilt,o.pitch);
  o.reset();o.advance(.02,true);
  assert.equal(o.yaw,0);assert.equal(o.tilt,0);
}
// Test uneven presentation as well. Use the actual elapsed duration for
// the mean turn rate. Averaging frame velocities without weighting time
// would overstate the influence of short frames.
const uneven=[];
for(const profile of ['cadence','alternating','drop','shift']){
  for(const rate of [30,45,60,72,90,120,144,165,240]){
    for(const mouse of new Set([60,125,rate,500,1000])){
      for(const speed of [.6,2,5])for(const start of [0,.008]){
        const o=new Orbit(),lags=[],velocity=[],r=1336/Math.PI;
        let t=start,prev=0,travel=0,duration=0;
        for(let i=1;i<=rate*4;i++){
          const d=(profile==='drop'?(i%30===6?2.8:1):
            profile==='alternating'?(i%3===1?1.5:.75):
            profile==='cadence'?1+.14*Math.sin(i*1.79)+.083*Math.cos(i*4.13):
            1+.4*Math.sin(i*10/rate))/rate;
          t+=d;
          const dest=Math.round(Math.floor(t*mouse+1e-6)/mouse*speed*r),before=o.yaw;
          if(dest!==prev)o.drag(prev-dest,0,1336,810,4);
          prev=dest;o.advance(d,false);
          if(i<=rate/2)continue;
          const dist=wrap(o.yaw-before);
          velocity.push(dist/d/speed);
          lags.push(wrap(t*speed-o.yaw)*1000/speed);
          travel+=dist;duration+=d;
        }
        const ratio=travel/(speed*duration);
        assert(Math.abs(ratio-1)<.035&&Math.min(...velocity)>=-1e-8);
        uneven.push({profile,rate,mouse,speed,start,ratio,delay:mean(lags),jitter:sd(velocity),lagVariation:sd(lags)});
      }
    }
  }
}
if(out)writeFileSync(out,JSON.stringify({site,checks,rows,uneven},null,2));
console.log(uneven.length,'uneven streams','lag',mean(uneven.map(q=>q.delay)).toFixed(3),
  'variation',mean(uneven.map(q=>q.jitter)).toFixed(4));
console.log(site,checks,'monotone steps',rows.length,'rate combinations');
for(const rate of [30,60,90,144,240]){
  const q=rows.filter(r=>r.rate===rate);
  console.log(rate,'mean lag ms',mean(q.map(r=>r.delay)).toFixed(3),'mean velocity variation',mean(q.map(r=>r.jitter)).toFixed(4));
}
