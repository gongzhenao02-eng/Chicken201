// Built Web modules, real collision tables and a deterministic local transport.
// Run from the checkout root after the Web build. Real sockets are covered by
// tests/meet/wire.py and tests/meet/flight.py against a disposable combined jar.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const root='dku-online/native/';
const load=name=>import(pathToFileURL(path.resolve(root,name+'.mjs')));
const read=name=>fs.readFileSync(root+'pack/'+name);
const {Motion}=await load('motion'),{installAB}=await load('ab/building');
const {terrain}=await load('site'),{installBoundary120}=await load('boundary120');
const {pond}=await load('pond');
const model=JSON.parse(read('campus.json'));
const legacy=fs.readFileSync('server/src/main/resources/geometry/campus.stand');
const world=JSON.parse(fs.readFileSync('server/src/main/resources/geometry/pond.json'));
const ab=JSON.parse(fs.readFileSync('server/src/main/resources/ab-meet100.json'));
assert.equal(model.contentRevision,world.contentRevision);
const masks=Object.fromEntries(Object.keys(model.scenes).map(id=>[id,read(id+'.stand')]));
const web=masks.campus;
assert.equal(web.length,legacy.length);
const s=new Motion(model,masks);
installBoundary120(s);installAB(s);
const raw=gunzipSync(read('landmarks.bin'));
const extras=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12))).scenes[0].extras;
s.terrain=terrain(s,extras);s.grids.campus=s.terrain.bits;
const original=Uint8Array.from(s.grids.campus),doors=structuredClone(s.doors);
let ticket,socket,badTicket=false,create;
globalThis.window={addEventListener(){},CampusLocale:{t:k=>k}};
globalThis.document={createElement:()=>({isConnected:true})};
globalThis.location=new URL('http://127.0.0.1:1234/native/');
globalThis.fetch=async (route,init)=>{
 let result;
 if(route==='/api/me')result={id:1,csrf:'fixture'};
 else if(route==='/api/rooms')result=[{joined:true,channel_id:3,channel_name:'Example'}];
 else{
  assert.equal(route,'/api/pond/ticket');
  const body=JSON.parse(init.body);
  assert.equal(body.worldRevision,world.contentRevision);
  if(body.protocolVersion===2)assert.equal(body.abRevision,ab.revision);
  result=ticket={protocolVersion:body.protocolVersion,worldRevision:badTicket?'wrong':body.worldRevision,roomId:'example',ticket:'local'};
 }
 return {ok:true,json:async()=>result};
};
globalThis.WebSocket=class{
 constructor(){socket=this;this.readyState=1}
 close(){this.readyState=3}
 send(v){this.last=JSON.parse(v)}
 receive(patch={}){
  this.onmessage({data:JSON.stringify({protocolVersion:ticket.protocolVersion,worldRevision:ticket.worldRevision,roomId:ticket.roomId,
   abRevision:ab.revision,epoch:'sample',self:{sceneId:'campus',x:model.spawn.x,y:model.spawn.y,lock:''},seq:0,upsert:[],gone:[],...patch})});
 }
};
const controls={body:{append(){}},button(name,fn){if(name==='pond.create · Example')create=fn},line(){},toast(){},stop(){},arrive(){}};
const room=pond(s,{marker:''},controls);
async function invitation(){
 await room.menu();assert(create);await create();
}
const checkNetwork=protocol=>{
 const grid=protocol===1?legacy:web;
 if(protocol===1)assert.deepEqual(Buffer.from(s.roomGrid),legacy);
 else assert.equal(s.roomGrid,undefined);
 for(const old of world.doors){
  const d=s.roomDoors[old.id],target=protocol===2&&old.scene==='academic-building'?doors[old.id]:old;
  for(const k of ['trigger','outside','inside'])for(const axis of ['x','y'])assert.equal(d[k][axis],target[k][axis],old.id);
 }
 let bits=0;
 const {w,h}=model.scenes.campus;
 for(let i=0;i<grid.length;i++){
  let diff=web[i]^legacy[i];
  while(diff){
   const bit=diff&-diff,n=i*8+31-Math.clz32(bit),x=n%w,y=Math.floor(n/w);
   if(y<h&&x<=model.bounds[0]&&y<=model.bounds[1]){
    assert.equal(s.clear(x,y,'campus',true),!!(grid[i]&bit),'grid '+n);
    assert.equal(s.clear(x,y,'campus'),!!(original[i]&bit)&&s.inCampus120(x,y),'solo '+n);
    bits++;
   }
   diff-=bit;
  }
 }
 assert(bits>0);return bits;
};
badTicket=true;await invitation();assert(!socket&&!room.active());badTicket=false;
for(const patch of [{worldRevision:'wrong'},{protocolVersion:2},{roomId:'other'}]){
 await invitation();socket.receive(patch);assert(!room.active());assert.equal(socket.readyState,3);
}
await invitation();socket.onopen();assert.equal(socket.last.ticket,'local');socket.receive();
assert(room.active()&&!room.detailed()&&!s.ab);
const bits=checkNetwork(1);
assert(room.update(.05,0,-1,false));assert.equal(socket.last.seq,1);
socket.receive();assert(room.active());
// Move the authoritative player to a cell not valid in solo mode. A
// disconnect there must not strand the user, even when the overlay didn't
// itself close this cell.
let found=false;
const {w}=model.scenes.campus;
for(let i=0;i<legacy.length&&!found;i++)if(legacy[i]&~web[i]){
 for(let k=0;k<8;k++){
  const n=i*8+k,x=n%w,y=Math.floor(n/w);
  if(s.inCampus120(x,y)&&s.clear(x,y,'campus',true)&&!s.clear(x,y,'campus')){
   socket.receive({self:{sceneId:'campus',x,y,lock:''},seq:1});found=true;break;
  }
 }
}
assert(found);room.leave();assert(s.ab&&s.clear(s.x,s.y));assert.equal(s.roomGrid,undefined);
assert.equal(s.roomDoors,undefined);
const keep=[s.scene,s.x,s.y];
const timer=globalThis.setTimeout;
globalThis.setTimeout=(f,ms,...args)=>timer(f,ms,...args).unref();
try{
 for(const bad of [true,false]){
  const ready=room.meet(7);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(ticket.protocolVersion,2);
  socket.receive({abRevision:bad?'wrong':ab.revision});
  assert.equal(await ready,!bad);assert.equal(room.detailed(),!bad);
  if(!bad)assert.equal(checkNetwork(2),bits);
  room.leave();assert.deepEqual([s.scene,s.x,s.y],keep);
 }
}finally{globalThis.setTimeout=timer}
assert.equal(s.roomDoors,undefined);
assert.deepEqual(s.doors,doors);assert.deepEqual(Uint8Array.from(s.grids.campus),original);
assert.deepEqual(read('campus.stand'),web);
console.log('PASS Pond ticket and handshake, invitation and event prediction, leave and solo restoration',bits,'distinct grid cells',world.doors.length,'doors');
