// Run from the repo root with Node 24 after a Web build. Only replace the
// director and routine modules. Both versions see the same cast and masks.
import {readFileSync as read} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {createWorldDirector as after} from '../../../dku-online/src/native/npc-director/world-runtime.mjs';
const source='dku-online/src/native/npc-director/',base=new URL('../../../'+source,import.meta.url).href;
const hooks=registerHooks({
 resolve(specifier,context,next){
  const result=next(specifier,context);
  if(context.parentURL?.endsWith('?v118')&&result.url===base+'src/routines.mjs')result.url+='?v118';
  return result;
 },
 load(url,context,next){
  if(!url.startsWith(base)||!url.endsWith('?v118'))return next(url,context);
  const name=url.slice(base.length,-5);
  return {format:'module',source:execFileSync('git',['show','92e2767ab0fd564e5f0ff837e72c7534099d82c1:'+source+name]),shortCircuit:true};
 }
});
const {createWorldDirector:before}=await import(base+'world-runtime.mjs?v118');
hooks.deregister();
const pack='dku-online/native/',json=f=>JSON.parse(read(pack+f));
const data=json('pack/campus.json'),cast=json('npc-director/assets/cast.json'),defaults=json('pack/npc-defaults.json').npcs;
const bits=Object.fromEntries(Object.keys(data.scenes).map(k=>[k,read(pack+'pack/'+k+'.stand')]));
const [u,v,e,s]=data.anchor,k=data.meterScale;
function exercise(create){
 const motion=new Motion(data,bits),d=create({motion,defaults,cast});
 const roster=d.all(),n=roster.length*96;
 const first=d.coordinate(roster[0].frame.position,roster[0].scene),snapshot=first.slice();
 let checks=0,scans=0;
 const originalClear=motion.clear.bind(motion),originalNearest=motion.nearest.bind(motion);
 motion.clear=(...args)=>{checks++;return originalClear(...args);};
 motion.nearest=()=>{scans++;return originalNearest();};
 const samples=[],time=performance.now();
 // Walk around each guide for 96 ticks, sometimes beyond talk range.
 for(let i=0;i<n;i++){
  const r=roster[Math.floor(i/96)],[x,,z]=r.frame.position,t=i*.1;
  motion.scene=r.scene;
  motion.x=(r.scene==='campus'?u+(x-e)*k:x*k)+k*Math.sin(t)*2.6;
  motion.y=(r.scene==='campus'?v+(z-s)*k:z*k)+k*Math.cos(t)*1.6;
  const nearest=motion.nearest();
  d.tick(1/60);
  const near=d.nearby(undefined,nearest);
  samples.push(near?.n.id||'');
 }
 const ms=performance.now()-time;
 assert.deepEqual(first,snapshot,'public coordinates must remain independent of later probes');
 return {ms,scans,frames:n,checks,samples,state:roster.map(r=>[r.n.id,r.scene,r.frame])};
}
const runs=[];
for(let i=0;i<(process.env.BENCHMARK?11:1);i++){
 const [a,b]=i%2?[exercise(before),exercise(after)]:[exercise(after),exercise(before)].reverse();
 assert.deepEqual(a.state,b.state);assert.deepEqual(a.samples,b.samples);assert.equal(a.checks,b.checks);
 assert.equal(b.scans,b.frames);assert.ok(a.scans>b.scans);
 if(!i)console.log('Matched',a.frames,'frames,',a.checks,'mask probes,',a.samples.filter(Boolean).length,'guide selections, target scans',a.scans,'=>',b.scans);
 if(i>2)runs.push([a.ms,b.ms]);
}
if(runs.length){
 const median=i=>{const t=runs.map(v=>v[i]).sort((a,b)=>a-b);return (t[3]+t[4])/2;};
 console.log('Median ms per run over 8 alternating pairs',median(0),'=>',median(1));
}
