// Travel toward actual walk-mask boundaries at constant speed, camera behind
// the player facing a wall. Sampling focuses on the contracting arm; the
// existing exponential release is intentionally left out of the test.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const url=(p,name)=>pathToFileURL(resolve(p,'native',name));
const [original,candidate,dest,probe]=process.argv.slice(2);
const {Motion}=await import(url(original,'motion.mjs'));
const {Orbit:oldOrbit}=await import(url(original,'orbit.mjs'));
const {Orbit:newOrbit}=await import(url(candidate,'orbit.mjs'));
const data=JSON.parse(readFileSync(url(original,'pack/campus.json')));
const grids={campus:readFileSync(url(original,'pack/campus.stand'))},s=new Motion(data,grids);
const a=new oldOrbit(),b=new newOrbit();
if(probe)b.boom=(await import(pathToFileURL(resolve(probe)))).boom;
const grid=data.scenes.campus,scale=data.meterScale;
const yaw=[0,Math.PI*.5,Math.PI,Math.PI*1.5],paths=[];
for(let y=30;y<grid.h-30;y+=43)for(let x=30;x<grid.w-30;x+=47){
  if(s.clear(x,y))continue;
  for(const angle of yaw){
    let u=x,v=y;
    const dx=Math.round(Math.sin(angle)),dy=Math.round(Math.cos(angle));
    for(let m=0;m<25&&!s.clear(u,v);m++){u-=dx;v-=dy}
    let ok=true;
    for(let i=0;i<15&&ok;i++)ok=s.clear(u-i*dx,v-i*dy);
    if(ok)paths.push({x:u+.5*dx,y:v+.5*dy,dx,dy,angle});
  }
}
assert(paths.length>20);
const set=paths.filter((q,i)=>!(i%Math.max(1,Math.floor(paths.length/240))));
const wanted=5.35,tilt=.255;
const rows=[];
for(const rate of [30,60,90,120,144,165,240]){
  let count=0,peakA=0,peakB=0,largeA=0,largeB=0,stillA=0,stillB=0;
  const speed=1.8,expected=speed/rate/Math.cos(tilt);
  for(const {x,y,dx,dy,angle} of set){
    a.yaw=b.yaw=angle;let prevA,prevB;
    for(let j=0;j<=rate;j++){
      const back=5.55-speed*j/rate;
      s.x=x-dx*back*scale;s.y=y-dy*back*scale;
      assert(s.clear(s.x,s.y));
      const v=a.boom(s,wanted,tilt),w=b.boom(s,wanted,tilt);
      assert(w<=v+1e-6&&w>=3.48,'extended into a previously rejected interval');
      if(j&&w>3.53&&w<wanted-.05&&prevB<wanted){
        const pa=Math.abs(v-prevA),pb=Math.abs(w-prevB);
        if(pa>1.5*expected)largeA++;
        if(pb>1.5*expected)largeB++;
        if(pa<1e-6)stillA++;
        if(pb<1e-6)stillB++;
        peakA=Math.max(peakA,pa);peakB=Math.max(peakB,pb);count++;
      }
      prevA=v;prevB=w;
    }
  }
  assert(count>0&&peakB<expected+.00157);
  rows.push({rate,count,paths:set.length,expected,peakA,peakB,largeA,largeB,stillA,stillB});
  console.log(rate,'samples',count,'peak',peakA.toFixed(4),peakB.toFixed(4),'overshoots',largeA,largeB,'still',stillA,stillB);
}
// Grid corners, oblique views, varied zoom and the 3.48 m safety floor.
let n=0,different=0,shorter=0;
for(const {x,y,dx,dy} of set)for(let j=0;j<360;j++){
  s.x=x-dx*(1.05+j%16*.255)*scale;
  s.y=y-dy*(1.05+j%16*.255)*scale;
  a.yaw=b.yaw=j*Math.PI/180;
  const distance=3.55+(j%29)*.23,angle=.075+(j%24)*.049;
  const old=a.boom(s,distance,angle),next=b.boom(s,distance,angle);
  assert(Number.isFinite(next)&&next<=old+1e-6&&next>=3.48);
  if(next!==old)different++;
  shorter=Math.max(shorter,old-next);
  n++;
}
console.log('extra views',n,'changed',different,'max contraction',shorter);
writeFileSync(dest,JSON.stringify({rows,n,different,shorter},null,2));
