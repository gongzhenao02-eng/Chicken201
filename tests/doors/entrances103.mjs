// Run after the Web build. Pass a directory as argv[2] to keep both reports.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {Motion} from '../../dku-online/native/motion.mjs';
import {router} from '../../dku-online/native/route.mjs';
import {Passage} from '../../dku-online/native/passage.mjs';
import {blank,persist,restore,mainKey} from '../../dku-online/native/save.mjs';
import {installAB} from '../../dku-online/native/ab/building.mjs';
import {installGallery} from '../../dku-online/native/gallery94.mjs';
import {installResidences} from '../../dku-online/native/residences101.mjs';
import {terrain} from '../../dku-online/native/site.mjs';
const read=n=>readFileSync(new URL('../../dku-online/native/pack/'+n,import.meta.url));
const data=JSON.parse(read('campus.json'));
const grids=Object.fromEntries(Object.keys(data.scenes).map(k=>[k,read(k+'.stand')]));
const glb=gunzipSync(read('landmarks.bin'));
const sites=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12))).scenes[0].extras;
const s=new Motion(data,{...grids}),ab=installAB(s),base=new Motion(data,grids);
s.terrain=terrain(s,sites);s.grids.campus=s.terrain.bits;
s.fair=false;
const nav=router(data,s.terrain.graph),pilot=new Passage(s);
const halls=new Map(),letters='ABCDEFGH';
// conference48.BAYS and the numbered entrance plaques. Court I alone has
// a southern WEST door and northern EAST door. Pin both numbers per wing
// independently of the game's prefix lookup.
const schedule=[[47,49],[46,48],[39,41],[38,40],[43,45],[42,44],[35,37],[34,36]];
for(const [i,pair] of schedule.entries())for(const no of pair){
 const d=data.doors.find(q=>q.active&&q.no===no);
 assert(d);assert.match(d.title,i%2?/北/:/南/);halls.set(d.id,letters[i]);
}
assert.equal(halls.size,16);
const active=data.doors.filter(d=>d.active);
const rows=[],errors=[];
function check(row,test,pass){
 row.tests[test]=!!pass;
 if(!pass)errors.push([row.no,test]);
}
function place(m,p){
 Object.assign(m,{x:p.x,y:p.y,scene:'campus',last:'',lock:'',returnVia:null,portal:false,stroll:true});
 m.travel.reset();
}
function move(m,x,y,run=false,network=false){
 for(let i=0;i<155;i++){
  const e=m.travel.step(m,x,y,run,0,true,network);if(e)return e;
 }
 return '';
}
function equal(m,p){return Math.hypot(m.x-p.x,m.y-p.y)<.001;}
function face(m,x,y){return m.facing[0]*x+m.facing[1]*y>.999;}
function record(d,pass){
 const target=d.active?d:s.doors[d.replacement];
 const group=pass?'side':d.active?'open':'retired';
 const row={no:pass?'S'+d.no:d.no,id:d.id,building:d.buildingId,title:pass?(d.no===52?'社区中心西楼东侧门':'学生公寓侧门'):d.title,
   group,scene:d.scene,soloHall:pass?'':halls.get(d.id)||'',redirect:d.replacement,normal:pass?[pass.nx,pass.nz]:d.normal,
   x:pass?.x??d.trigger.x,y:pass?.y??d.trigger.y,tests:{}};
 rows.push(row);
 const outside=pass?.point??target.outside,[nx,ny]=row.normal;
 // Keep the plane normal for entry. Expect the clear tangent on exits
 // at the seven shallow aprons (including the east CCTW side passage).
 const turn=pass?d.no===52:[17,35,42,46,71].includes(d.no);
 const [ex,ey]=turn?[ny,-nx]:!pass&&d.no===72?[-ny,nx]:[nx,ny];
 place(s,data.spawn);
 if(!pass){
   const route=nav.plan(s,d.id);
   check(row,'mappedTo',route?.goal===target.id);
   let state='',ticks=0;
   if(route&&pilot.start(route))while(++ticks<35000&&!(state=pilot.tick())){}
   row.routeTicks=ticks;check(row,'walkFromSpawn',state==='arrived'&&s.scene==='campus'&&Math.hypot(s.x-outside.x,s.y-outside.y)<.03);
   check(row,'arrivalHint',s.doorHint()?.id===target.id);
 }
 if(!d.active){
   check(row,'retiredNotInActiveSets',!data.scenes.campus.doors.includes(d.id)&&!data.scenes[d.scene].doors.includes(d.id));
   return;
 }
 place(s,outside);
 check(row,'canonicalLanding',s.clear(s.x,s.y)&&s.clear(s.doors[d.id].inside.x,s.doors[d.id].inside.y,d.scene));
 check(row,'hint',s.doorHint()?.id===d.id&&s.doorHint().inward&&s.doorHint().side===!!pass);
 check(row,'useIn',s.useDoor()===d.id&&s.scene===d.scene&&face(s,-d.dx,-d.dy));
 check(row,'exitHint',s.doorHint()?.id===d.id&&!s.doorHint().inward&&s.doorHint().side===!!pass);
 if(pass){
  const j=blank(s),mem=new Map(),storage={setItem:(k,v)=>mem.set(k,v),getItem:k=>mem.get(k)??null};
  j.progress.push('gallery94/1/2026-12-25/1');persist(s,j,storage);
  const loaded=restore(s,storage);
  place(s,data.spawn);Object.assign(s,{x:loaded.j.x,y:loaded.j.y,scene:loaded.j.scene,last:loaded.j.last});
  s.restoreSideDoor(loaded.j);
  check(row,'restoreSideExit',!loaded.blocked&&s.doorHint()?.side&&loaded.j.progress.includes(j.progress[0]));
  check(row,'restoreUseOut',s.useDoor()===d.id&&equal(s,outside)&&face(s,ex,ey));
  persist(s,loaded.j,storage);
  check(row,'clearReturnRecord',!JSON.parse(mem.get(mainKey)).progress.some(k=>k.startsWith('sideDoor103/')));
 }else check(row,'useOut',s.useDoor()===d.id&&s.scene==='campus'&&equal(s,outside)&&face(s,ex,ey));
 for(const run of [false,true]){
   const profile=run?'sprint':'walk';
   place(s,outside);
   check(row,profile+'In',move(s,-nx,-ny,run)===d.id&&s.scene===d.scene&&face(s,-d.dx,-d.dy));
   check(row,profile+'Reverse',move(s,d.dx,d.dy,run)===d.id&&s.scene==='campus'&&equal(s,outside)&&face(s,ex,ey));
   check(row,profile+'Reenter',move(s,-nx,-ny,run)===d.id&&s.scene===d.scene);
   check(row,profile+'Stationary',s.travel.step(s,0,0,run,0,true)===''&&s.scene===d.scene);
 }
 place(base,outside);
 check(row,'baseMaskHint',base.doorHint()?.id===d.id&&base.doorHint().side===!!pass);
 const net=move(base,-nx,-ny,true,true);
 check(row,'onlinePrediction',pass?!net&&base.scene==='campus':net===d.id&&base.scene===d.scene);
 place(base,outside);
 for(let i=0;i<20;i++)base.step(-nx,-ny,false,0,true,true);
 check(row,'assistedNoCrossing',base.scene==='campus');
 if(!pass)for(const offset of [-2,2]){
   // Five outermost starting tiles are occupied by scenery. Record the
   // actual lateral offset and drive from the first walkable tile inside it.
   let span=offset;
   while(Math.abs(span)>.25&&!s.clear(outside.x+ny*span,outside.y-nx*span,'campus'))span-=Math.sign(span)*.25;
   place(s,{x:outside.x+ny*span,y:outside.y-nx*span});
   const name=offset<0?'edgeL':'edgeR';
   row[name+'Offset']=span;
   check(row,name,s.clear(s.x,s.y)&&move(s,-nx,-ny,true)===d.id);
 }
}
for(const d of data.doors)record(d);
for(const p of data.commons55.passages)record(s.doors[p.id],p);
// Repeat the eight fronts and eight original shortcuts with their room hooks
// installed. A private scene must not inherit ordinary indoor door prompts.
class El {
  style={setProperty(){}};dataset={};isConnected=true;
  append(){} setAttribute(){} replaceChildren(){} focus(){}
}
globalThis.document={body:new El(),head:new El(),createElement:()=>new El(),getElementById(){}};
globalThis.matchMedia=()=>({matches:false});
globalThis.fetch=async()=>new Response(read('../gallery94/catalog.json'));
const host={j:{...blank(s),quiet:true},steering:{orbit:{}},allowed:()=>true,canvas:new El(),save(){},toast(){},clear(){s.travel.stop();}};
const rooms=installResidences(s),gallery=installGallery(s);
rooms.bind(host);gallery.bind(host);
for(const row of rows.filter(r=>r.soloHall)){
 const d=s.doors[row.id],a=row.soloHall;
 place(s,d.outside);
 const target=a==='F'?gallery.scene:rooms.scene(a);
 row.privateScene=target;
 check(row,'themeEntry',s.useDoor()===d.id&&s.scene===target&&s.last===d.id);
 check(row,'themeFocus',s.doorHint()===null&&s.useDoor()===''&&s.scene===target);
 const exit=a==='F'?move(s,0,1,true):rooms.leave();
 // The original door plane still controls entry. Only the three shallow
 // fronts (B/F/G) must look down the open lane on a local return.
 const tight=[46,42,35].includes(d.no),[x,y]=tight?[d.dy,-d.dx]:[d.dx,d.dy];
 const open=Array.from({length:20},(_,i)=>(i+1)*.15*data.meterScale)
   .every(offset=>s.clear(s.x+x*offset,s.y+y*offset,'campus'));
 check(row,'themeExit',exit===d.id&&s.scene==='campus'&&equal(s,d.outside)&&face(s,x,y)&&open);
}
const report={buildings:new Set(active.map(d=>d.buildingId)).size,open:active.length,retired:data.doors.length-active.length,
 side:data.commons55.passages.length,checks:rows.reduce((n,r)=>n+Object.keys(r.tests).length,0),errors,rows};
const {rows:_,...summary}=report;
console.log(JSON.stringify(summary));
if(process.argv[2]){
 const dir=process.argv[2];mkdirSync(dir,{recursive:true});
 writeFileSync(join(dir,'doors103.json'),JSON.stringify(report,null,2));
 const csv=[['编号','游戏门名','状态','室内','主题馆','指向的门','通过','未通过','左侧起步偏移量','右侧起步偏移量','门标识']];
 for(const row of rows){
   const tests=Object.values(row.tests);
   csv.push([row.no,row.title,({open:'开放',side:'单机侧门',retired:'改道'})[row.group],row.scene,row.soloHall,s.doors[row.redirect]?.title??'',tests.filter(Boolean).length,tests.filter(v=>v===false).length,row.edgeLOffset??'',row.edgeROffset??'',row.id]);
 }
 writeFileSync(join(dir,'doors103.csv'),'\uFEFF'+csv.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n');
}
assert.deepEqual(errors,[]);
