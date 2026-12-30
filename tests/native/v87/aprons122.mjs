// Run on the built Web assets. Keep the original approach normal and
// verify the independent solo exit direction against the walkable ground.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {Passage} from '../../../dku-online/native/passage.mjs';
import {blank,persist,restore} from '../../../dku-online/native/save.mjs';
import {terrain} from '../../../dku-online/native/site.mjs';
import {installRide120} from '../../../dku-online/native/ride120.mjs';
import {installBoundary120} from '../../../dku-online/native/boundary120.mjs';
import {installResidences} from '../../../dku-online/native/residences101.mjs';
import {installAtlas119} from '../../../dku-online/native/atlas119.mjs';
import {installAB} from '../../../dku-online/native/ab/building.mjs';

const read=file=>readFileSync(new URL('../../../dku-online/native/pack/'+file,import.meta.url));
const data=JSON.parse(read('campus.json')),k=data.meterScale;
const masks=Object.fromEntries(Object.keys(data.scenes).map(id=>[id,read(id+'.stand')]));
const mesh=gunzipSync(read('landmarks.bin'));
const sites=JSON.parse(mesh.toString('utf8',20,20+mesh.readUInt32LE(12))).scenes[0].extras;
const s=new Motion(data,masks);
s.terrain=terrain(s,sites);s.grids.campus=s.terrain.bits;s.stroll=true;
installBoundary120(s);
const ride=installRide120(s);
const checks=[],routes=[];
function start(door,point){
  s.travel.reset();
  Object.assign(s,{x:point.x,y:point.y,scene:'campus',lock:'',last:'',portal:false,returnVia:null});
  ride.sync(false);ride.select('walk');
  assert(s.clear(s.x,s.y),door.id);
}
function forward(nx,nz){
  const x=s.x,y=s.y;
  ride.sync(false,false);
  for(let i=0;i<132;i++)assert.equal(ride.step(nx,nz,false,0),'');
  assert.equal(s.scene,'campus');assert(s.clear(s.x,s.y));
  const dist=((s.x-x)*nx+(s.y-y)*nz)/k;
  assert(dist>3.5&&dist<4.1,'short exit '+s.last+' '+dist);
  return dist;
}
installResidences(s);
const doors=data.doors.filter(d=>d.active);
const aprons=[...doors.map(d=>[d,null]),...s.passages.map(p=>[s.doors[p.id],p])];
assert.equal(aprons.length,76);
for(const fair of [true,false])for(const [d,via]of aprons){
  s.fair=fair;
  const p=via?.point??d.outside;
  start(d,p);
  s.lock=s.last=d.id;
  const {nx,nz,point}=s.landing(d,via);
  assert.deepEqual(point,p);
  const key=via?(via.letter?'court-'+via.letter:'S'+d.no):String(d.no);
  const x=via?.nx??d.dx,z=via?.nz??d.dy;
  const dir=['17','35','42','46','71','S52'].includes(key)?[z,-x]:key==='72'?[-z,x]:[x,z];
  assert(nx*dir[0]+nz*dir[1]>.999,key);
  assert(Math.cos(s.porchHeading()-Math.atan2(-nx,-nz))>.999,key);
  checks.push({fair,key,point:s.world(p.x,p.y),nx,nz,distance:forward(nx,nz)});
}

// Walk out, interact with the door, and use the floor-map shortcut.
// All three exits must agree with a saved return to the same point.
installAB(s);
const atlas=installAtlas119(s),pilot=new Passage(s),j=blank(s),orbit={};
const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
const save=()=>{atlas.stamp(j);persist(s,j,storage);};
const noop=()=>{},element=()=>({append:noop,dataset:{}});
globalThis.document={head:element(),body:element(),createElement:element};
atlas.bind({allowed:()=>true,say:x=>x,j,pilot,steering:{orbit},save,clear:()=>pilot.cancel(),
  arrived:noop,stop:noop,transition:noop,toast:x=>assert.fail(x)});
function walk(x,z){
  for(let i=0;i<260;i++){
    const result=ride.step(x,z,false,0);
    if(result)return result;
  }
  return '';
}
for(const [d,via]of aprons.filter(([d])=>atlas.buildings.has(d.scene))){
  const p=via?.point??d.outside,x=via?.nx??d.dx,z=via?.nz??d.dy;
  for(const method of ['walk','hint','map']){
    start(d,p);s.facing=[-x,-z];
    assert.equal(method==='hint'?s.useDoor():walk(-x,-z),d.id);
    atlas.arrive();
    assert(s.scene===d.scene&&s.clear(s.x,s.y)&&atlas.active());
    if(method==='map')atlas.leave();
    else{
      assert.equal(method==='hint'?s.useDoor():walk(d.dx,d.dy),d.id);
      atlas.arrive();
    }
    assert(s.scene==='campus'&&s.last===d.id&&s.clear(s.x,s.y)&&!atlas.active());
    assert(Math.hypot(s.x-p.x,s.y-p.y)<.001,d.id+' '+method);
    const [nx,nz]=s.facing,yaw=Math.atan2(-nx,-nz);
    if(method==='map')assert(Math.cos(orbit.yaw-yaw)>.999);
    save();
    const distance=forward(nx,nz),{j:v,blocked}=restore(s,storage);
    assert(!blocked&&v.scene==='campus'&&v.last===d.id);
    Object.assign(s,{scene:v.scene,x:v.x,y:v.y,last:v.last,lock:v.last,returnVia:null});
    s.restoreSideDoor(v);
    assert(Math.cos(s.porchHeading()-yaw)>.999);
    routes.push({id:d.id,no:d.no,side:!!via,method,yaw,distance});
  }
}
assert.equal(routes.length,87);
if(process.env.APRON_REPORT)writeFileSync(process.env.APRON_REPORT,JSON.stringify({checks,routes}));
console.log('PASS 76 campus exits in both fair states, 29 public entrances by 3 methods with journal restore');
