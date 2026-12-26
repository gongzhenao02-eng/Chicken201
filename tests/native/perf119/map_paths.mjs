// Differential test on the actual plans and collision obstacles. The gallery
// F uses a different navigator. Timings are JS-only and exclude GPU drawing.
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const [before,after,file]=process.argv.slice(2);
const load=site=>import(pathToFileURL(resolve(site,'native','plans102.mjs')).href);
const A=await load(before),B=await load(after);
const all=[],sum={};
const times={before:[],after:[]};
const digest=createHash('sha256');
for(const [id,p] of Object.entries(A.plans)){
  const [x,z,u,v]=p.bounds,starts=[p.spawn,p.exit,[x-5,v+5]];
  for(let j=z+.179;j<v;j+=2.29)for(let i=x+.11;i<u;i+=2.71)if(p.clear(i,j))starts.push([i,j]);
  let paths=0,points=0;
  for(const pos of starts)for(const goal of Object.keys(p.zones)){
    const args=[id,pos,goal],a=A.findPath(...args),b=B.findPath(...args);
    assert.deepEqual(a,b,JSON.stringify(args));
    if(a.length)paths++;
    points+=a.length;
    digest.update(JSON.stringify([args,b]));
    all.push(args);
  }
  sum[id]={starts:starts.length,paths,points};
}
function run(mod){
  const t=performance.now();
  let n=0;
  for(let i=0;i<all.length;i+=4)n+=mod.findPath(...all[i]).length;
  return [n,performance.now()-t];
}
for(let i=0;i<6;i++){
  let prev;
  for(const which of i%2?['after','before']:['before','after']){
    const [points,t]=run(which==='before'?A:B);
    if(prev!==undefined)assert.equal(prev,points);
    times[which].push(t);prev=points;
  }
}
const data={before,after,sum,pairs:all.length,perTrial:Math.ceil(all.length/4),
  digest:digest.digest('hex'),times};
if(file)writeFileSync(file,JSON.stringify(data,null,2));
console.log(data.pairs,'identical requests',data.digest);
for(const [name,arr] of Object.entries(times)){
  const m=[...arr].sort((x,y)=>x-y);
  console.log(name,'ms per',data.perTrial,'paths',...arr.map(x=>x.toFixed(2)),'median',((m[2]+m[3])/2).toFixed(2));
}
