// Exercise the real doors with both solo overlays installed, including the
// alternate shared-lobby action and a saved return to the same threshold.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {Passage} from '../../../dku-online/native/passage.mjs';
import {router} from '../../../dku-online/native/route.mjs';
import {terrain} from '../../../dku-online/native/site.mjs';
import {blank,persist,restore,valid} from '../../../dku-online/native/save.mjs';
import {installGallery} from '../../../dku-online/native/gallery94.mjs';
import {installResidences,letters} from '../../../dku-online/native/residences101.mjs';
const read=file=>readFileSync(new URL('../../../dku-online/native/pack/'+file,import.meta.url));
const data=JSON.parse(read('campus.json'));
const grids=Object.fromEntries(Object.keys(data.scenes).map(k=>[k,read(k+'.stand')]));
const mesh=gunzipSync(read('landmarks.bin'));
const sites=JSON.parse(mesh.toString('utf8',20,20+mesh.readUInt32LE(12))).scenes[0].extras;
class El {
  style={setProperty(){}};dataset={};children=[];isConnected=true;
  append(child){this.children.push(child);}
  after(child){this.second=child;}
  replaceChildren(){this.children=[];}
  setAttribute(k,v){this[k]=v;}
  focus(){}
  get all(){return [this,...this.children.flatMap(c=>c.all)];}
  press(name){
    const b=this.all.find(e=>e.textContent===name||e['data-painter']===name);
    assert(b,'missing '+name);b.onclick({stopPropagation(){}});
  }
}
globalThis.document={body:new El(),head:new El(),createElement:()=>new El(),getElementById(){}};
globalThis.matchMedia=()=>({matches:false});
globalThis.fetch=async()=>new Response(read('../gallery94/catalog.json'));
const s=new Motion(data,grids),j={...blank(s),quiet:true,lang:'zh'};
s.terrain=terrain(s,sites);s.grids.campus=s.terrain.bits;s.fair=false;s.stroll=true;s.prefs={bind:'Q'};
const hall=installGallery(s),dorm=installResidences(s);
data.scenes[hall.scene]={w:12,h:84,doors:[],boxes:{},slice:[0,0]};
const nav=router(data,s.terrain.graph,id=>id===hall.door||!!dorm.gate(id)),pilot=new Passage(s);
const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
const primary=new El();
let goal='',talked='',album='';
const host={j,say:a=>a,allowed:()=>true,canvas:new El(),steering:{orbit:{}},toast(){},clear:()=>s.travel.stop(),
  save:()=>persist(s,j,storage),stop:()=>host.save(),walkTo:id=>goal=id,
  relay:{label:a=>a+' relay',talk:a=>talked=a,banner:(p,a)=>album=a}};
hall.bind(host);dorm.bind(host);
function walkThrough(d,online=false){
  for(let i=0;i<160;i++){
    const result=s.travel.step(s,-d.dx,-d.dy,true,0,true,online);
    if(result)return result;
  }
}
function outside(d){
  assert.equal(s.scene,'campus');assert.equal(s.last,d.id);
  // B, F and G open onto shallow alleys. Check the clear exit axis
  // independently of the plane normal used to enter the building.
  const tight=[46,42,35].includes(d.no);
  const [x,y]=tight?[d.dy,-d.dx]:[d.dx,d.dy];
  assert(s.facing[0]*x+s.facing[1]*y>.999);
  assert(s.clear(s.x+x*3*data.meterScale,s.y+y*3*data.meterScale));
  assert(Math.hypot(s.x-d.outside.x,s.y-d.outside.y)<.001);
  assert.equal(s.doorHint()?.id,d.id);
}
function returnOutside(a){
  if(a==='F'){hall.handle('map');document.body.press('回到校园');}
  else dorm.leave();
}
for(const [i,a] of letters.entries()){
  const d=dorm.fronts[a];
  // Door numbers originate in conference48.BAYS, not the room registry.
  assert.equal(d.no,[47,46,39,38,43,42,35,34][i]);
  assert(!dorm.gate(d.id)&&d.id!==hall.door);
  assert.equal(dorm.target(d.id),a);
  Object.assign(s,{scene:'campus',x:data.spawn.x,y:data.spawn.y,last:'',lock:''});s.travel.reset();
  dorm.route(a);assert.equal(goal,d.id);
  assert(pilot.start(nav.plan(s,goal)));
  let result='';
  for(let n=0;n<35000&&!result;n++)result=pilot.tick();
  assert.equal(result,'arrived',a);assert.equal(s.doorHint()?.id,d.id);
  assert.equal(walkThrough(d),d.id);assert.equal(s.scene,dorm.scene(a));
  host.save();const loaded=restore(s,storage);
  assert(!loaded.blocked);assert.equal(loaded.j.last,d.id);
  assert.equal(loaded.j.scene,dorm.scene(a));
  assert(!valid(s,{...loaded.j,last:dorm.fronts[letters[(i+1)%8]].id}));
  Object.assign(s,{scene:loaded.j.scene,x:loaded.j.x,y:loaded.j.y,last:loaded.j.last});
  dorm.restore();hall.restore();
  if(a==='F'){
    hall.pick('talk');document.body.press('relay');
    assert.equal(talked,'F');assert(!hall.modal);assert(!hall.owned);
    s.y=-73*data.meterScale;hall.handle('map');assert.equal(album,'F');
    document.body.press('回到门厅');assert.equal(s.last,d.id);
  }
  returnOutside(a);outside(d);
  // Tap the alternate action for the commons, then immediately go back.
  dorm.alternate(s.doorHint(),primary,()=>s.useDoor(true));
  assert.equal(primary.second.textContent,'进入公共大厅');
  primary.second.onclick();assert.equal(s.scene,d.scene);
  dorm.alternate(s.doorHint(),primary,()=>{});assert(primary.second.hidden);
  assert.equal(s.useDoor(),d.id);outside(d);
  // Following a guide defaults to the common space, while its second
  // button still lets the player enter the personal story at this door.
  j.marker=d.id;dorm.guide(d.id);
  assert.equal(dorm.target(d.id),undefined);
  assert.equal(walkThrough(d),d.id);assert.equal(s.scene,d.scene);
  assert.equal(s.useDoor(),d.id);outside(d);
  assert.equal(dorm.target(d.id),a);
  dorm.guide(d.id);dorm.alternate(s.doorHint(),primary,()=>s.useDoor(true));
  assert(primary.second.textContent.includes(a));primary.second.onclick();
  assert.equal(s.scene,dorm.scene(a));
  if(a==='F'){hall.handle('map');document.body.press('进入公共大厅');}
  else dorm.leave(true);
  assert.equal(s.scene,d.scene);assert.equal(s.useDoor(),d.id);outside(d);
  dorm.arrive(a);assert.equal(s.scene,dorm.scene(a));returnOutside(a);outside(d);
  s.lock='';assert.equal(walkThrough(d,true),d.id);assert.equal(s.scene,d.scene);
}
console.log('PASS A–H front routes, walk, alternate tap, summons, same-door save/return, commons, network, F foyer and relay');
