// Verify the rotated local coordinate system against real campus door planes.
// Run directly after a web build, or as part of the venue regression below.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {sports,installCourt,stops,stairs,balcony,groundFit,footprints} from '../../../dku-online/src/native87/playbook111.mjs';
import {doorWall} from '../../../dku-online/src/native87/hallways107.mjs';

const read=file=>readFileSync(new URL('../../../dku-online/native/pack/'+file,import.meta.url));
const data=JSON.parse(read('campus.json')),k=data.meterScale,info=data.scenes[sports];
const grids=Object.fromEntries([sports,'campus'].map(id=>[id,new Uint8Array(read(id+'.stand'))]));
const s=new Motion(data,grids),outer=info.doors.map(id=>s.doors[id]),raw=grids[sports];
const f=installCourt(s);
const point=([x,z])=>({x:x*k,y:z*k});
const stop=id=>stops.find(p=>p.id===id);
let paths=0;
function route(from,to,level){
 const line=f.guidePath(from,to,level);
 assert(line,'No route to '+JSON.stringify(to)+' on '+level+'F');
 let {x,y}=from;
 for(const [u,v] of line){
  const count=Math.max(1,Math.ceil(Math.hypot(x-u,y-v)*4));
  for(let i=1;i<=count;i++)
   assert(s.clear(x+(u-x)*i/count,y+(v-y)*i/count),'Route crosses an obstacle on '+level+'F');
  x=u;y=v;
 }
 assert.equal(x,to.x);assert.equal(y,to.y);
 paths++;
}
assert.equal(outer.length,3);
for(const old of outer){
 const d=s.doors[old.id];
 assert.deepEqual([d.dx,d.dy],[old.dx,old.dy]);
 Object.assign(s,{scene:'campus',x:d.outside.x,y:d.outside.y,last:'',lock:''});
 // Cross by walking instead of Q. A reversed plane would bounce on the
 // very next step, even if the interaction key were still working.
 for(let i=0;i<24&&s.scene==='campus';i++)s.step(-old.dx,-old.dy);
 assert.equal(s.scene,sports);assert.equal(s.last,old.id);
 assert(Math.hypot(s.facing[0]-old.dx,s.facing[1]-old.dy)<1e-6);
 const wall=doorWall(f.raw,info.w,info.h,d);
 assert(wall,'Missing door aperture for '+old.id);
 if(old.id.includes('-south-'))assert(wall.z/k<2&&wall.x/k>96&&wall.x/k<118);
 else if(old.id.includes('-east-'))assert(wall.x/k<2);
 else assert(wall.x/k>210);
 for(const dest of stops.filter(p=>(p.level||1)===1))route(s,point(dest.spot),1);
 for(let i=0;i<4;i++)s.step(old.dx,old.dy);
 assert.equal(s.scene,sports);
 for(let i=0;i<20&&s.scene===sports;i++)s.step(-old.dx,-old.dy);
 assert.equal(s.scene,'campus');assert.equal(s.last,old.id);
 assert.deepEqual(s.facing,[old.dx,old.dy]);
}
const westToEast=['pool','changing','main','arc','multi'].map(id=>stop(id).spot[0]);
for(let i=1;i<westToEast.length;i++)assert(westToEast[i]<westToEast[i-1]);
const climbing=footprints(1).find(([l,r])=>l<104&&r>104);
assert(climbing&&groundFit.some(([kind,x,z])=>kind==='bar'&&z>climbing[3]&&x>climbing[0]&&x<118));
assert(stop('rail').spot[0]>balcony[0]&&stop('rail').spot[0]<balcony[1]);
assert(stop('arc').spot[0]>balcony[0]&&stop('arc').spot[0]<balcony[1]);
for(let level=1;level<=4;level++){
 f.select(level);s.scene=sports;
 const list=stops.filter(t=>(t.level||1)===level||t===stairs);
 for(const from of list)for(const to of list)route(point(from.spot),point(to.spot),level);
}
f.setSolo(false);
assert.equal(s.grids[sports],raw);
for(const d of outer){
 assert.equal(s.doors[d.id],d);
 assert.equal(data.doors.find(p=>p.id===d.id),d);
}
console.log('PASS V119 sports door crossings on foot, directions, online restoration and',paths,'walkable routes.');
