// Run on compiled assets. Use the web controller at 60 Hz from the approach,
// across the actual threshold, and back out after a journal round trip.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {terrain} from '../../../dku-online/native/site.mjs';
import {blank,persist,restore} from '../../../dku-online/native/save.mjs';
import {installGallery} from '../../../dku-online/native/gallery94.mjs';
import {installResidences,letters} from '../../../dku-online/native/residences101.mjs';
import {installRide120} from '../../../dku-online/native/ride120.mjs';
import {installBoundary120} from '../../../dku-online/native/boundary120.mjs';
import {courts,courtRecovery} from '../../../dku-online/native/courts122.mjs';

const read=file=>readFileSync(new URL('../../../dku-online/native/pack/'+file,import.meta.url));
const data=JSON.parse(read('campus.json')),k=data.meterScale;
const grids=Object.fromEntries(Object.keys(data.scenes).map(id=>[id,read(id+'.stand')]));
const mesh=gunzipSync(read('landmarks.bin'));
const sites=JSON.parse(mesh.toString('utf8',20,20+mesh.readUInt32LE(12))).scenes[0].extras;
class El {
  style={setProperty(){}};dataset={};isConnected=true;append(){} replaceChildren(){} setAttribute(){} focus(){}
}
globalThis.document={body:new El(),head:new El(),createElement:()=>new El(),getElementById(){}};
globalThis.matchMedia=()=>({matches:false});
globalThis.fetch=async()=>new Response(read('../gallery94/catalog.json'));
const s=new Motion(data,grids),j={...blank(s),quiet:true,lang:'zh',progress:['story/120'],saved:['place:library']};
const hall=installGallery(s),dorm=installResidences(s);
data.scenes[hall.scene]={w:12,h:84,doors:[],boxes:{},slice:[0,0]};
installBoundary120(s);
s.terrain=terrain(s,sites);s.grids.campus=s.terrain.bits;s.fair=false;s.stroll=true;s.prefs={bind:'Q'};
const r=installRide120(s);
const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
const host={j,say:a=>a,allowed:()=>true,canvas:new El(),steering:{orbit:{}},toast(){},
  clear:()=>s.travel.stop(),save:()=>persist(s,j,storage),stop:()=>host.save()};
hall.bind(host);dorm.bind(host);
function reload(){
  host.save();const {j:v,blocked}=restore(s,storage);
  assert(!blocked);assert.equal(v.scene,s.scene);assert.equal(v.last,s.last);
  assert(v.progress.includes('story/120'));assert.deepEqual(v.saved,j.saved);
  s.travel.reset();
  Object.assign(s,{scene:v.scene,x:v.x,y:v.y,last:v.last,lock:v.last,returnVia:null});
  s.restoreSideDoor(v);dorm.restore();hall.restore();
}
for(const [a,n,other] of [['A',48,49],['B',49,48]]){
 const historic={scene:dorm.scene(a),last:data.doors.find(d=>d.no===n).id,x:0,y:-3.45*k};
 dorm.migrate(historic);
 assert.equal(historic.scene,dorm.scene(a));
 assert.equal(historic.last,data.doors.find(d=>d.no===other).id);
 dorm.migrate(historic);
 assert.equal(historic.last,dorm.entries[a].id);
}
const results=[],errors=[];
function trial(a,via,mode,lobby){
  const d=via==='street'?dorm.entries[a]:dorm.fronts[a],side=via==='court'?courts(data).find(p=>p.letter===a):null;
  const target=side??d.trigger,landing=side?.point??d.outside,dx=side?.nx??d.dx,dy=side?.nz??d.dy;
  const at=(depth,offset)=>[target.x+dx*depth-dy*offset,target.y+dy*depth+dx*offset];
  const width=side?.half??d.width/2;
  const edge=mode.includes('edge'),diagonal=mode.includes('diagonal');
  const sign=mode.endsWith('L')?-1:1;
  let depth=3.8,off=sign*(edge?width*.87:diagonal?1.65:0);
  // Some forecourts have trees and a narrow apron. Start on dry raster.
  while(!s.clear(...at(depth,off),'campus')&&depth>.9)depth-=.2;
  while(!s.clear(...at(depth,off),'campus')&&Math.abs(off)>.1)off*=.91;
  const [x,y]=at(depth,off);
  assert(s.clear(x,y,'campus'),'no approach '+[x,y]);
  s.travel.reset();Object.assign(s,{x,y,scene:'campus',lock:'',last:'',returnVia:null,portal:false});
  const vx=-dx*depth+(diagonal?dy*off:0),vy=-dy*depth-(diagonal?dx*off:0),m=Math.hypot(vx,vy);
  s.facing=[vx/m,vy/m];r.sync(false,false);
  assert.equal(r.select(['bike','scooter','board'].includes(mode)?mode:'walk'),'','cannot mount');
  if(mode==='reload')reload();
  let event='';
  if(lobby){j.marker=d.id;dorm.guide(d.id);}
  else{j.marker='';dorm.guide('');}
  for(let i=0;i<175&&!event;i++)event=r.step(vx/m,vy/m,edge,0);
  assert.equal(event,d.id,'entry at '+[s.x,s.y]+' hint '+s.doorHint()?.id+' from '+[depth,off]);
  assert.equal(s.scene,lobby?d.scene:dorm.scene(a));assert.equal(r.mode,'walk');
  assert(s.clear(s.x,s.y),'spawn');
  const inside=[s.x,s.y,s.scene];
  const yaw=host.steering.orbit.yaw;
  reload();assert(s.clear(s.x,s.y),'reload');
  const heading=host.steering.orbit.yaw;
  if(!lobby)assert.equal(heading,yaw,'same doorway heading after reload');
  else assert(Math.sin(heading)*d.dx+Math.cos(heading)*d.dy>.999,'restored lobby heading');
  const expected=s.safeReturn();
  assert(Math.hypot(expected.point.x-landing.x,expected.point.y-landing.y)<.001,'safe return');
  let exit='';
  if(lobby&&mode!=='reload'){
    // The reload variation turns back immediately, the others step inside.
    for(let i=0;i<15;i++)r.step(-d.dx,-d.dy,false,0);
  }
  // S is camera-relative. World +Z can pass even when the authored
  // view sends a player diagonally into the dining room's glazed wall.
  const reverse=heading+(mode.startsWith('diagonal')?sign*.14:0);
  for(let i=0;i<250&&!exit;i++)exit=r.step(Math.sin(reverse),Math.cos(reverse),false,0);
  assert.equal(exit,d.id,'exit '+[s.x,s.y,s.scene]);
  assert.equal(s.scene,'campus');assert(s.clear(s.x,s.y),'return');
  assert(Math.hypot(s.x-landing.x,s.y-landing.y)<.001,'wrong apron');
  const sideways=via==='front'&&'BFG'.includes(a);
  const [ax,az]=sideways?[dy,-dx]:[dx,dy];
  assert(s.facing[0]*ax+s.facing[1]*az>.999,'wrong return direction');
  assert(Math.cos(expected.yaw-Math.atan2(-ax,-az))>.999,'safe point faces a wall');
  const outside=[s.x,s.y],depart=Math.atan2(-s.facing[0],-s.facing[1]);
  if(mode==='reload'){
    reload();assert.equal(s.scene,'campus');
    if(via!=='street')assert(Math.cos(s.porchHeading()-depart)>.999,'restored heading');
  }
  // Check that W leads out of the recess, not just through the portal.
  // Freeze inputs across the scene cut, then take a fresh forward step.
  r.sync(false,false);
  for(let i=0;i<200;i++)assert.equal(r.step(ax,az,false,0),'','bounced back');
  const walked=Math.hypot(s.x-outside[0],s.y-outside[1])/k;
  assert(s.scene==='campus'&&s.clear(s.x,s.y)&&walked>5.9,'blocked after exit '+walked);
  results.push({a,via,door:d.no,mode,lobby,from:[x,y],offset:off,yaw:heading,inside,outside,depart,walked});
}
for(const a of letters)for(const via of ['front','street','court']){
  for(const lobby of via==='street'?[false]:[false,true]){
    for(const mode of ['walk','diagonalL','diagonalR','edgeL','edgeR','board','bike','scooter','reload']){
      try{trial(a,via,mode,lobby);}catch(e){errors.push({a,via,mode,lobby,msg:e.message.split('\n')[0]});}
    }
  }
}
const [u,v,e,f]=data.anchor;
const legacy={...j,scene:'campus',x:u+(81-e)*k,y:v+(-197.05-f)*k,last:''};
assert(!s.clear(legacy.x,legacy.y));assert(s.clear(legacy.x,legacy.y,'campus',true));
storage.setItem('dku.native.v2.guest',JSON.stringify(legacy));
const recovered=restore(s,storage);
assert(!recovered.blocked);assert(s.clear(recovered.j.x,recovered.j.y));
assert(recovered.j.progress.includes('story/120'));
assert(Math.hypot(legacy.x-recovered.j.x,legacy.y-recovered.j.y)<k*8);
assert(Math.hypot(recovered.j.x-courts(data)[7].point.x,recovered.j.y-courts(data)[7].point.y)<.001);
// Approach from an old pocket at either jamb. Never require the player
// to be able to see through a fixed glass pane to find the doorway.
let mats=0;
for(const bay of courts(data)){
 const letter=bay.letter;
 for(const lateral of [-.38,0,.38]){
  const d=dorm.fronts[letter],save={...bay.at(bay.span*lateral,bay.leaf-1.7),last:d.id,lock:d.id};
  assert(courtRecovery(data,save,(x,y)=>s.clear(x,y,'campus')));
  assert.equal(save.last,'');assert.equal(save.lock,'');
  Object.assign(s,save,{scene:'campus',portal:false,returnVia:null});
  s.travel.reset();r.sync(false,false);r.select('walk');j.marker='';dorm.guide('');
  const yaw=s.porchHeading();
  assert(Number.isFinite(yaw),letter+' mat');
  assert.equal(s.doorHint()?.id,d.id);
  const step=(x,y)=>{
   let event='';
   for(let i=0;i<190&&!event;i++)event=r.step(x,y,false,0);
   assert.equal(event,d.id,letter+' passage');
  };
  step(-Math.sin(yaw),-Math.cos(yaw));
  assert.equal(s.scene,dorm.scene(letter));reload();
  const angle=host.steering.orbit.yaw;
  step(Math.sin(angle),Math.cos(angle));
  assert.equal(s.scene,'campus');
  assert(Math.cos(s.porchHeading()-yaw)<-.999,letter+' restored exit');
  mats++;
 }
}
let closed=0;
for(const bay of courts(data)){
 for(let u=-bay.span/2;u<=bay.span/2;u+=.1){
  const {x,y}=bay.at(u,bay.leaf-.1);assert(!s.clear(x,y,'campus'),'glass '+[bay.letter,u]);closed++;
 }
}
const summary={passed:results.length,failed:errors.length,closed,mats,recovery:s.world(recovered.j.x,recovered.j.y,'campus')};
if(process.env.COURT_REPORT)writeFileSync(process.env.COURT_REPORT,JSON.stringify({summary,results,errors},null,2));
console.log(summary,errors.slice(0,4));
assert.equal(errors.length,0);assert.equal(results.length,360);
