// Check actual Web-only walking lines after all the survey bakes. The
// network keeps its original lane data and does not simulate these actors.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {terrain} from '../../../dku-online/native/site.mjs';
import {installBoundary120} from '../../../dku-online/native/boundary120.mjs';
import {columns122} from '../../../dku-online/src/native87/camera122.mjs';
import {laneLook122,lanePlan122} from '../../../dku-online/src/native87/people120.mjs';
const read=file=>readFileSync(new URL('../../../dku-online/native/pack/'+file,import.meta.url));
const data=JSON.parse(read('campus.json'));
const grids=Object.fromEntries(Object.keys(data.scenes).map(id=>[id,read(id+'.stand')]));
const mesh=gunzipSync(read('landmarks.bin'));
const sites=JSON.parse(mesh.toString('utf8',20,20+mesh.readUInt32LE(12))).scenes[0].extras;
const s=new Motion(data,grids);installBoundary120(s);
s.terrain=terrain(s,sites);s.grids.campus=s.terrain.bits;
const blob=gunzipSync(read('camera122.bin'));
const survey=columns122(blob.buffer.slice(blob.byteOffset,blob.byteOffset+blob.byteLength));
const source=structuredClone(data.lanes),lanes=lanePlan122(data.lanes);
assert.deepEqual(data.lanes,source);
assert.equal(lanes.length,65);
assert.equal(new Set(lanes.map(o=>o.zone)).size,24);
const rows=[];
for(const [i,l] of lanes.entries()){
 const old=source[i],changed=l!==data.lanes[i];
 if(l.loop)assert.equal(l,data.lanes[i]);
 assert.equal(laneLook122(i,old),laneLook122(i,l));
 for(const key of ['zone','look','role','modes','phase','speed'])assert.deepEqual(old[key],l[key]);
 if(i!==3)assert.equal(l.length,old.length);
 if(!l.loop)assert(Math.abs(Math.hypot(l.dx,l.dy)-1)<1e-8);
 const n=Math.ceil(l.length*10);
 let walls=0,blocked=0,wasBlocked=0;
 function at(l,u){
   if(!l.loop)return [l.x+l.dx*u*l.length,l.y+l.dy*u*l.length];
   const a=u*l.loop.length,j=Math.floor(a),p=l.loop[j%l.loop.length],q=l.loop[(j+1)%l.loop.length];
   return [p[0]+(q[0]-p[0])*(a-j),p[1]+(q[1]-p[1])*(a-j)];
 }
 for(let j=0;j<=n;j++){
  const [x,y]=at(l,j/n),[e,z]=s.world(x,y),h=s.terrain.ground(e,z);
  if(!s.clear(x,y))blocked++;
  if(!s.clear(...at(old,j/n)))wasBlocked++;
  for(const r of [.53,.89,1.45])for(const [dx,dz] of [[0,0],[-.22,0],[.22,0],[0,-.22],[0,.22]])
    if(survey.blocked(e+dx,h+r,z+dz))walls++;
 }
 rows.push({i,changed,n,wasBlocked,blocked,walls,from:at(l,0),to:at(l,1)});
}
assert.equal(rows.filter(r=>r.changed).length,16);
assert.deepEqual(rows.filter(r=>r.blocked||r.walls),[]);
if(process.env.LANE_REPORT)writeFileSync(process.env.LANE_REPORT,JSON.stringify(rows,null,1));
console.log('PASS',lanes.length,'lanes, 24 zones, 16 realignments,',rows.reduce((n,r)=>n+r.n+1,0),'probes × 15 body offsets');
