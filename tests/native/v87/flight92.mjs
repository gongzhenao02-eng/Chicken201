// Release test. Pass the new native directory and, optionally, an unpacked
// V91 native directory to exercise every previously traversable changed cell.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const root=resolve(process.argv[2]||'dku-online/native');
const load=id=>import(pathToFileURL(resolve(root,id+'.mjs')).href);
const {Motion}=await load('motion');
const {blank,recoverDoors,restore,valid,mainKey}=await load('save');
const {terrain}=await load('site');
function campus(dir){
  const file=name=>readFileSync(resolve(dir,'pack',name));
  const data=JSON.parse(file('campus.json'));
  const s=new Motion(data,Object.fromEntries(Object.keys(data.scenes).map(id=>[id,file(id+'.stand')])));
  const raw=gunzipSync(file('landmarks.bin'));
  const info=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12))).scenes[0].extras;
  const site=terrain(s,info);
  s.fair=true;
  return {file,data,s,site};
}
const {file,s,data,site}=campus(root);
const proof=data.flightSurvey;
assert.equal(proof.frames,1450);
const {sunField,surround}=proof;
for(const [field,channels] of [[sunField,sunField.modes.length],[surround,4*surround.points.length]]){
  const bytes=file(field.file);
  assert.equal(bytes.length,field.bytes);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),field.sha256);
  assert.equal(gunzipSync(bytes).length,field.height*field.width*channels);
}
assert.deepEqual(sunField.modes,['neutral','mist','gold','noon','sunrise','sunset']);
for(const [name,preset] of Object.entries(sunField.variants)){
  assert(sunField.modes.includes(name)&&data.pond.modes[preset.base]);
  assert.equal(preset.label.length,2);
  assert(preset.sun.length===3&&preset.sun.every(Number.isFinite)&&preset.sun[1]>0);
}
// Keep the uploaded layers, baked probe order and compiled array size in
// sync. The east stair, field frontage and north court each use a local view.
const shader=readFileSync(resolve(root,'surface.mjs'),'utf8');
const count=Number(shader.match(/uniform vec3 anchors92\[(\d+)\]/)?.[1]);
assert.equal(surround.points.length,count);
assert.deepEqual(surround.points.slice(15,18),[
  [219.904,12.062,-69.473],[264.389,11.57,-127.861],[253.182,13.892,-211.767],
]);
for(const p of surround.points)assert(p.length===3&&p.every(Number.isFinite));
assert.equal(s.doors[proof.portal].trigger.east,proof.doorEast);
assert.equal(-s.doors[proof.academic.portal].trigger.north,proof.academic.eastZ);
const {w,h,boxes}=data.scenes.campus;
assert(s.clear(data.spawn.x,data.spawn.y,'campus'));
const grid=(x,z)=>[data.anchor[0]+(x-data.anchor[2])*data.meterScale,
  data.anchor[1]+(z-data.anchor[3])*data.meterScale];
const open=(bits,i)=>!!(bits[i>>3]&(1<<(i&7)));
const stand=(x,z)=>s.clear(...grid(x,z),'campus');
// F035/F353. The bench was standing in the middle of the diagonal path.
// Keep the whole 14.4 m approach clear in both directions, including the
// former seat position. Check the three solid fixtures on the verge.
{
  const c=Math.cos(.742),d=Math.sin(.742);
  for(let i=-80;i<=80;i++)for(const off of [-.36,0,.36]){
    const x=107.707+c*i*.09-d*off,z=125.232+d*i*.09+c*off;
    assert(stand(x,z),'grove approach at '+[x,z]);
  }
  assert(stand(107.985,124.899));
  for(const [x,z] of [[104.846,145.146],[110.67,136.29],[109.362,123.425]])
    assert(!stand(x,z),'grove fixture at '+[x,z]);
  const path=data.iris.campus.fwPath275.find(([x,,z])=>x===107.707&&z===125.232);
  assert(path&&path[3]===1.598&&path[4]===-.742,'diagonal paving');
}
assert.equal(data.doors.length,72);
assert.equal(data.scenes.campus.doors.length,66);
for(const d of data.doors){
  assert(s.clear(d.inside.x,d.inside.y,d.scene),d.id);
  assert(s.clear(d.outside.x,d.outside.y,'campus'),d.id);
  if(!d.active)continue;
  for(const p of d.slots||[])assert(s.clear(p.x,p.y,'campus'),d.id+' slot');
}
for(const [x,z,u,v] of [proof.basin,proof.eastBasin]){
  // The dry central walk must not leak onto either water sheet.
  for(let a=x+.51;a<u-.51;a+=.27)
    for(let b=z+.51;b<v-.51;b+=.27)assert(!stand(a,b),[a,b].join(','));
}
const bridge=boxes.c5c1af[0];
for(let z=216;z<242.7;z+=.2)assert(stand(bridge[0],z),'bridge at '+z);
assert(bridge[2]+bridge[5]*.5>242.3);
for(const x of [150,181]){
  for(let z=232;z<239;z+=.25)assert(!stand(x,z),'open canal edge');
}
// The shorter west elevation leaves a paved approach at both ends.
// Probe across the old wall and right up to the new entrance in both
// versions of the outdoor collision field. Leave the old sill as history.
const west=s.doors['door:graduate-student-center-west-17sbx18'];
const retired=west.oldSill;
assert(Math.abs(west.sill.east+24.912)<.015);
assert(Math.abs(west.sill.east-retired.east-10.587)<.015);
assert(Math.abs(west.sill.north-retired.north)<.001);
assert.deepEqual(west.sill,west.worldSill);
assert.equal(west.localAnchor[0],west.sill.east);
assert.equal(data.targets[west.id].x,west.outside.x);
assert(boxes['638c89'].some(([x,,z])=>Math.hypot(x-west.sill.east+.52,z+west.sill.north)<.006));
const hall=s.doors['door:sports-complex-west-ril4bo'];
assert.deepEqual(hall.worldSill,hall.sill);
assert.equal(hall.arrivalAxis.x,hall.sill.east);
assert.equal(hall.localAnchor[0],hall.sill.east);
assert.equal(data.targets[hall.id].x,hall.outside.x);
assert(Math.abs(hall.sill.east-229.402)<.001);
assert(Math.abs(hall.sill.north-21.064)<.001);
assert(boxes['638c89'].some(([x,,z])=>Math.hypot(x-hall.sill.east+.52,z+hall.sill.north)<.006));
function checkWest(){
  for(let z=-86.34;z< -64.1;z+=.19){
    for(let x=-36.7;x< -26.25;x+=.39)assert(stand(x,z),'retired graduate wall '+x+','+z);
    if(z> -85&&z< -65.64)assert(!stand(-24.54,z),'graduate west wall '+z);
  }
  assert(stand(west.trigger.east,-west.trigger.north));
  assert(stand(hall.trigger.east,-hall.trigger.north));
  for(let x=215.71;x<hall.sill.east-.93;x+=.18){
    for(let z=-22.9;z< -19.71;z+=.26)assert(stand(x,z),'sports approach '+x+','+z);
    if(x>216.95)for(const z of [-24.1,-18.4])assert(!stand(x,z),'sports planter '+x+','+z);
  }
  assert(!stand(hall.sill.east+.77,-hall.sill.north));
}
const table=new Set();
for(const rows of [data.siteRecovery77,data.parkingRecovery80])
  for(const [y,l,r] of rows)for(let x=l;x<=r;x++)table.add(y*w+x);
const former=process.argv[3]?campus(resolve(process.argv[3])):null;
const seq=['inside','inner','id','scene','replacement','active','legacyAliases'];
const history=new Set();
let unknown=-1;
if(former){
  const old=former.data;
  assert.deepEqual(old.anchor,data.anchor);
  assert.equal(old.meterScale,data.meterScale);
  assert.equal(old.scenes.campus.w,w);
  assert.equal(old.scenes.campus.h,h);
  assert.deepEqual(Object.keys(old.targets).sort(),Object.keys(data.targets).sort());
  assert.deepEqual(old.travel,data.travel);
  for(const d of old.doors){
    for(const k of seq)assert.deepEqual(s.doors[d.id][k],d[k],d.id+' '+k);
  }
  for(const name of Object.keys(old.scenes)){
    if(name!=='campus')assert.deepEqual(former.s.grids[name],s.grids[name],name+' interior');
  }
  for(let i=0;i<w*h;i++){
    if(open(former.s.grids.campus,i)&&!open(s.grids.campus,i)){
      assert(table.has(i),'missing V91 migration '+i);
      history.add(i);
    }
    if(!open(former.s.grids.campus,i)&&!open(s.grids.campus,i)&&!table.has(i)&&
       i%w>1185&&i%w<1330&&i/w>656&&i/w<679)unknown=i;
  }
  for(const [key,t] of Object.entries(old.targets)){
    if(t.scene!=='campus'||!Number.isFinite(t.x+t.y)||!former.s.clear(t.x,t.y))continue;
    const q=data.targets[key];
    assert(s.clear(q.x,q.y),key);
  }
}
const guest={...blank(s),progress:['first'],saved:['resource:library'],stamps:['first-footsteps'],
  plans:['study'],seen:['resource:it-help'],last:proof.portal,marker:proof.academic.portal};
const stats={v91Closed:former?history.size:null,recorded:table.size,records:0,unchanged:0,relocated:0,maxMetres:0};
for(const installed of [false,true]){
  if(installed){s.terrain=site;s.grids.campus=site.bits;}
  checkWest();
  s.pendingSites=!installed;
  for(const id of table){
    const x=id%w,y=Math.floor(id/w);
    const pos={...guest,x:x+.23,y:y-.24};
    const source=JSON.stringify(pos);
    const files={getItem:key=>key===mainKey?source:null};
    const result=restore(s,files);
    const {j}=result;
    assert(!result.blocked&&valid(s,j)&&s.clear(j.x,j.y),JSON.stringify({x,y,installed}));
    assert.deepEqual(j,{...pos,x:j.x,y:j.y});
    assert.deepEqual(recoverDoors(s,j),j,'second read');
    assert.equal(files.getItem(mainKey),source);
    stats.records++;
    if(s.clear(pos.x,pos.y)){
      assert.deepEqual(j,pos);
      stats.unchanged++;
    }else{
      stats.relocated++;
      const gap=Math.hypot(j.x-pos.x,j.y-pos.y)/data.meterScale;
      stats.maxMetres=Math.max(stats.maxMetres,gap);
    }
  }
  if(unknown>=0){
    const value=JSON.stringify({...guest,x:unknown%w,y:Math.floor(unknown/w)});
    assert(restore(s,{getItem:k=>k===mainKey?value:null}).blocked,'unrelated invalid save accepted');
  }
}
console.log('Flight fields, forecourt pools, arrival, service access and guest recovery',JSON.stringify(stats));
