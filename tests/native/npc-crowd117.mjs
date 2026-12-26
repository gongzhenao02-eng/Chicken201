// Run with --compare in a Git checkout to replay the incoming implementation.
// The same iteration order matters: a different first neighbour can change the walk.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createCrowd} from '../../dku-online/src/native/npc-director/src/crowd.mjs';
const coord=p=>[p[0],p[2]];
const actor=(x,y,scene='campus')=>({scene,frame:{position:[x,0,y]}});
const crowd=createCrowd({data:{meterScale:1},clear:()=>true},coord);
const a=actor(-.14,1.96),b=actor(.52,2.02),c=actor(.52,2.02,'library');
crowd.begin([a,b,c],.1);
assert.equal(crowd.blocker(a,.11,2.01),b);
assert.equal(crowd.blocker(a,.11,2.01,'library'),c);
a.scene='library';
crowd.put(a,10,3);
assert.equal(crowd.blocker(b,-.05,1.96),null);
assert.equal(crowd.blocker(c,10.1,3),a);
crowd.begin([a,b],.1);
assert.equal(crowd.blocker(a,.11,2.01,'library'),null);
for(let i=0;i<120;i++){
 b.frame.position=[i*8,0,-i*3];
 crowd.begin([a,b],.12);
 assert.equal(crowd.blocker(a,i*8,-i*3,'campus'),b);
}
console.log('PASS crowd cell boundaries, changing floors, removing and re-indexing guides');
function run(make,count,mode,steps,record){
 let seed=12345;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const s={data:{meterScale:1},clear:(x,y,scene)=>!((x>0.45&&x<.77&&y<2.37&&y>0.16)||(x>1&&x<1.35&&y<1.97&&y>-.26))};
 const crowd=make(s,coord),rows=Array.from({length:count},(_,i)=>({n:{id:i},scene:i%3?'campus':'indoor',frame:{position:[(random()-.5)*12,0,(random()-.5)*12]}})),out=[];
 const start=performance.now();
 for(let step=0;step<steps;step++){
  const n=step%17===0&&record?count>>1:count;
  crowd.begin(n===count?rows:rows.slice(0,n),1.5);
  for(let i=0;i<n;i++){
   const r=rows[i],x=r.cx+(random()-.5)*.35,y=r.cy+(random()-.5)*.35;
   if(i===0&&mode==='detour'){
     const route={points:[[step%2===0?12:-9,step%3===0?1:-2],[0,0]],index:0};
     crowd.bypass(r,route);
     if(record)out.push(route.points);
   }
   const other=crowd.blocker(r,x,y);
   if(record)out.push(other?.n.id);
   if(other)continue;
   if(random()<.04)r.scene=r.scene==='campus'?'indoor':'campus';
   crowd.put(r,x,y);r.frame.position=[x,0,y];
  }
 }
 return record?out:performance.now()-start;
}

if(process.argv.includes('--compare')){
 const ref='db9d895620e07a5c11b51de7fda7fbfdd64981d9';
 const source=execFileSync('git',['show',ref+':dku-online/src/native/npc-director/src/crowd.mjs'],{encoding:'utf8'});
 const before=(await import('data:text/javascript,'+encodeURIComponent(source))).createCrowd;
 const after=createCrowd;
 for(const count of [26,50,100]){
  const reference=run(before,count,'detour',120,true);
  assert.deepEqual(run(after,count,'detour',120,true),reference);
  console.log('PASS deterministic '+count+' guides, mixed scenes, removals, repeated detours');
 }
 for(const [count,mode,steps] of [[26,'walk',4000],[50,'walk',2000],[100,'walk',1000],[26,'detour',70]]){
  const times=[[],[]];
  for(let round=0;round<8;round++){
   for(const f of round%2?[after,before]:[before,after]){
    const ms=run(f,count,mode,steps,false);
    if(round)times[+(f===after)].push(ms);
   }
  }
  const [oldMs,newMs]=times.map(xs=>xs.sort((a,b)=>a-b)[3]);
  console.log(JSON.stringify({count,mode,steps,medianOf:7,oldMs,newMs,savedPercent:100*(1-newMs/oldMs)}));
 }
}
