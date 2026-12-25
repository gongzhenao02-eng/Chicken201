// Deterministic guided input replay through each real threshold and both ramps.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Motion} from '../../dku-online/native/motion.mjs';
import {installAB} from '../../dku-online/native/ab/building.mjs';
import {approach} from '../../dku-online/native/circuit83.mjs';
const dir='dku-online/native/pack/';
const data=JSON.parse(readFileSync(dir+'campus.json'));
const grids=Object.fromEntries(Object.keys(data.scenes).map(k=>[k,readFileSync(dir+k+'.stand')]));
const recording={};
for(const side of ['west','east']){
 const controls=recording[side]=[];
 const s=new Motion(data,grids);installAB(s);
 const d=s.ab.entries[side];
 let n=0;
 function walk(way){
  assert.ok(way?.length,'missing path');
  for(const [x,y] of way){
   let count=0;
   while(++count<=1000){
    const a=x-s.x,b=y-s.y,r=Math.hypot(a,b);
    if(r<.012)break;
    const k=1/Math.max(r,.05*(s.ab.active()?3.54*data.meterScale:data.motion.walk));
    n++;controls.push([a*k,b*k]);
    let crossed=false;
    for(let i=0;i<3;i++)if(s.travel.step(s,a*k,b*k,false,0,false,true)){crossed=true;break;}
    controls.at(-1).push(s.x,s.y);
    if(crossed)return;
   }
   assert.ok(count<1000,'stuck '+[side,s.x,s.y,x,y]);
  }
 }
 const path=approach(s,d.outside.x,d.outside.y);
 assert.ok(path);path.push([d.trigger.x-d.dx*.75,d.trigger.y]);walk(path);
 assert.ok(s.ab.active()&&s.last===d.id);
 for(const k of (process.argv.includes('--frames')?['atrium','room','desk']:['atrium','wls','room','desk','room'])){
  const target=s.ab.stops[k];
  walk(s.ab.trip(target).points);
  if(process.argv.includes('--frames'))controls.push(k);
  const p=s.ab.here();assert.equal(p.k,target.k);assert.ok(Math.hypot(p.x-target.x,p.y-target.y)<1.5);
 }
 if(!process.argv.includes('--frames'))console.log('PASS',side,n,'input frames through both stairways');
}
if(process.argv.includes('--frames'))console.log(JSON.stringify(recording));
