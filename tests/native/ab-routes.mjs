// Run all ordered pairs of named stops, independent of the two predefined tours.
import {readFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const root=process.argv[2]?resolve(process.argv[2]):fileURLToPath(new URL('../../dku-online/native/',import.meta.url));
const imp=x=>import(pathToFileURL(resolve(root,x)).href);
const {Motion}=await imp('motion.mjs'),{Passage}=await imp('passage.mjs'),{installAB}=await imp('ab/building.mjs'),{default:g}=await imp('ab/plan.mjs');
const data=JSON.parse(readFileSync(resolve(root,'pack/campus.json'))),grids=Object.fromEntries(Object.keys(data.scenes).map(name=>[name,readFileSync(resolve(root,'pack/'+name+'.stand'))]));
const s=new Motion(data,grids);s.stroll=true;
const ab=installAB(s),pilot=new Passage(s),all=ab.places.flat(),errors=[];
let pairs=0,ticks=0,tests=0,restores=0,hardest=0;
function roundtrip(p){
 if(!p)return;
 const game=ab.xy(p.x,p.y);Object.assign(s,game);
 s.travel.floor=s.travel.height=p.z;
 const a=ab.here(),encoded=ab.savePoint(),b=ab.decode(encoded);tests++;
 if(!a||!b||Math.hypot(p.x-b.x,p.y-b.y,p.z-b.z)>.0001){errors.push(['decode',p,a,b]);return}
 if(!ab.restore(encoded)||!ab.here()||Math.abs(s.travel.floor-p.z)>.0001){errors.push(['restore',p,a,b]);return}
 restores++;
}
const modes=process.argv.includes('--quick')?[true]:[true,false];
for(const eventOn of modes){
 ab.field.eventOn=eventOn;
 for(const a of all)for(const b of all){
  if(a===b)continue;
  assert(ab.place(a));
  const route=ab.trip(b);pairs++;
  if(!route){errors.push(['no route',a.id,b.id,eventOn]);continue;}
  route.speed=eventOn?2.86:4.54;
  if(!pilot.start(route)){errors.push(['no start',a.id,b.id,eventOn]);continue}
  let n=0,failed=false,prev=ab.here();
  while(pilot.route&&n<12000){
   const state=pilot.tick(),q=ab.here();ticks++;n++;
   if(!q||state==='blocked'||Math.abs(q.z-prev.z)>.205||Math.hypot(q.x-prev.x,q.y-prev.y)>route.speed/60+.0001){
    errors.push(['motion',a.id,b.id,eventOn,n,prev,q,route.points[pilot.cursor]]);failed=true;break;
   }
   if(ticks%173===1){
    const save=ab.savePoint(),b=ab.decode(save);tests++;
    if(!b||Math.hypot(q.x-b.x,q.y-b.y,q.z-b.z)>.0001)errors.push(['sample',q,b]);else restores++;
   }
   prev=q;
  }
  hardest=Math.max(n,hardest);
  if(!failed&&(prev.k!==b.k||Math.hypot(prev.x-b.x,prev.y-b.y)>.01))errors.push(['miss',a.id,b.id,prev]);
 }
 console.log('walked',pairs,'errors',errors.length);
 for(let k=3;k<=4;k++){
  for(const [x] of g.stairs[k-3])for(const y of [-.48,0,.48]){
   for(const e of [-.001,0,.001])roundtrip(ab.field.point(x+e,(k===3?g.Y1:g.Y2)+y,k));
  }
 }
 for(let i=0;i<3;i++){
  const plane=ab.graph.plane(i);
  for(let n=7;n<plane.length;n+=73)if(Number.isFinite(plane[n]))roundtrip(ab.field.point(...ab.graph.pos(n),i));
 }
}
const result={stops:all.length,pairs,ticks,hardest,tests,restores,errors:errors.length,log:errors.slice(0,16)};
console.log(JSON.stringify(result));
assert.equal(errors.length,0);
