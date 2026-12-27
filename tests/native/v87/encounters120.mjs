// Standalone, no server, pack build or graphics required.
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {localRoom120,shareable120} from '../../../dku-online/src/native87/encounter-room120.mjs';
import {encounters120} from '../../../dku-online/src/native87/encounters120.mjs';

const A='aaaaaaaa00000001',B='bbbbbbbb00000002',C='cccccccc00000003';
const library='place:library',door='door:community-east',point='point:garden';
function world(x=20){
  const data={contentRevision:'fixture-120',meterScale:2,avatars:{sky:{},lake:{}},
    scenes:{campus:{},library:{},'academic-building':{},dorm:{}},
    targets:{[library]:{kind:'PLACE'},[door]:{kind:'DOOR'},[point]:{kind:'POINT'},
      removed:{kind:'POINT',retired:true},closed:{kind:'DOOR',active:false},npc:{kind:'NPC'}}};
  const s={data,peers:new Map(),scene:'campus',x,y:20,facing:[0,1],gesture:'',
    clear:(x,y)=>x>=0&&x<500&&y>=0&&y<500&&x!==33,
    travel:{vx:0,vz:0,height:0,floor:0,dash:0,vertical:0,land:0}};
  return {s,j:{lang:'zh',avatar:'sky',marker:'',secret:'do not send'},events:[]};
}
function hub(){
  const channels=new Set(),queue=[],history=[];
  let t=0;
  const open=name=>{
    const channel={name,onmessage:null,close:()=>channels.delete(channel),
      postMessage(data){
        history.push(data);
        for(const peer of channels)if(peer!==channel&&peer.name===name){
          const packet=structuredClone(data);
          queue.push(()=>peer.onmessage?.({data:packet}));
        }
      }};
    channels.add(channel);return channel;
  };
  function client(id,x=20){
    const w=world(x);
    w.room=localRoom120(w.s,w.j,{open,now:()=>t,online:()=>!!w.online,newId:()=>id,
      notify:(type,p)=>w.events.push([type,p?.key])});
    return w;
  }
  function flush(){
    let count=0;
    while(queue.length){assert(++count<512,'Broadcast echo loop');queue.shift()();}
  }
  function advance(ms,...users){
    t+=ms;
    for(const user of users)user.room.tick(ms/1000);
    flush();
    for(const user of users)user.room.tick(.016);
    flush();
  }
  const a=client(A),b=client(B,24);
  return {a,b,client,history,channels,flush,advance,
    both(){assert(a.room.enter());assert(b.room.enter());advance(1,a,b);},
    inject(message){[...channels][0].onmessage({data:message});}};
}
const paired=()=>{
  const h=hub();h.both();assert(h.a.room.invite(B));h.flush();
  const ticket=h.b.room.pending.ticket;
  assert(h.b.room.reply(ticket,true));h.flush();
  assert.deepEqual(h.a.room.team,{peer:B,ticket});
  assert.deepEqual(h.b.room.team,{peer:A,ticket});
  return h;
};
{
  const {a,b,history,both,advance,channels}=hub();
  a.room.tick(.2);assert.equal(channels.size,0);assert.equal(history.length,0);
  both();
  const peer=a.room.players.get(B);
  assert.equal(a.s.peers.get(peer.id),peer);
  assert.equal(b.s.peers.size,1);
  assert.equal(peer.name,'本机 0002');
  assert.equal(peer.a,24);
  assert(!JSON.stringify(history).includes('do not send'));
  assert.deepEqual(Object.keys(history[0]).sort(),
    ['avatar','from','kind','level','sceneId','seq','travel','x','y','yaw']);
  const count=history.length;
  for(let i=0;i<60;i++)advance(16,a,b);
  assert.equal(history.length,count,'Stationary users should not flood the channel');
  b.s.x=30;b.s.travel.vx=3;b.s.travel.height=.6;b.s.travel.vertical=1.5;
  b.s.facing=[1,0];b.j.avatar='lake';
  advance(100,a,b);
  assert(peer.walk&&peer.a>24&&peer.a<30);
  assert.equal(peer.avatar,'lake');assert.equal(peer.yaw,Math.PI/2);
  assert.equal(peer.travel[3],1.5);assert(peer.lift>0&&peer.lift<.6);
  b.s.x=33;advance(100,a,b);assert.equal(a.s.peers.size,0,'Do not draw inside blocked cells');
  b.s.x=70;advance(100,a,b);assert.equal(peer.a,70,'A teleport has no interpolation trail');
  assert(!a.room.invite(B));assert(a.room.wave());advance(100,a,b);
  assert(!b.events.some(([type])=>type==='wave'),'Out-of-range greetings are ignored');
  b.s.x=27;advance(2500,a,b);
  assert(b.room.wave());assert(!b.room.wave());advance(60,a,b);
  assert.equal(b.s.gesture,'wave');assert(peer.wave);
  assert.deepEqual(a.events,[['wave',B]]);
  advance(1540,a,b);assert(!peer.wave);
  b.room.leave();advance(20,a);assert.equal(a.room.players.size,0);assert.equal(a.s.peers.size,0);
  a.room.leave();assert.equal(channels.size,0);
}
{
  const h=hub(),{a,b,both,advance,flush}=h;
  both();assert(a.room.invite(B));assert(!a.room.invite(B));flush();
  assert(!b.room.reply(-1,true));
  assert(b.room.reply(b.room.pending.ticket,false));flush();
  assert(!a.room.team&&!b.room.team&&!a.room.pending);
  assert(a.events.some(e=>e[0]==='declined'));
  assert(!a.room.share(library));assert(!a.room.invite(B));
  for(let i=0;i<31;i++)advance(2000,a,b);
  assert(a.room.invite(B));flush();assert(a.room.end());flush();assert(!b.room.pending);
  for(let i=0;i<9;i++)advance(2000,a,b);
  assert(a.room.invite(B));flush();const old=b.room.pending.ticket;
  for(let i=0;i<16;i++)advance(2000,a,b);
  assert(!a.room.pending&&!b.room.pending);assert(!b.room.reply(old,true));
  assert(a.room.invite(B));flush();
  b.s.x=270;advance(160,a,b);
  assert(!b.room.reply(b.room.pending.ticket,true));flush();
  assert(!a.room.team&&!b.room.team);
}
{
  const {a,b,client,advance,flush}=paired();
  const c=client(C);assert(c.room.enter());advance(200,a,b,c);
  assert(c.room.invite(A));flush();assert(!c.room.pending);assert.equal(a.room.team.peer,B);
  for(const id of ['__proto__','constructor','bad',null,{},'npc','removed','closed','a'.repeat(300)]){
    assert(!shareable120(a.s,id));assert(!a.room.share(id));
  }
  assert(shareable120(a.s,door));assert(shareable120(a.s,point));
  assert(a.room.share(library));assert(!a.room.share(door));flush();
  assert.equal(b.room.players.get(A).point,library);assert.equal(b.j.marker,'');
  assert.equal(c.room.players.get(A).point,'');
  assert(b.room.share(door));flush();assert.equal(a.room.players.get(B).point,door);
  assert(b.room.end());flush();assert(!a.room.team&&!b.room.team);
  assert.equal(a.room.players.get(B).point,'');assert.equal(b.room.players.get(A).point,'');
  assert(a.room.mute(B));assert(b.room.wave());advance(300,a,b);
  assert(!a.room.players.has(B));assert.equal(a.s.peers.size,1);
}
{
  const {a,b,advance,history}=paired();
  function enter(user,level){
    user.s.scene='library';
    user.s.atlas119={current:{b:{id:'library'},level}};
  }
  enter(a,0);enter(b,2);advance(16,a,b);
  assert(!a.s.peers.size&&!b.s.peers.size);
  assert(a.room.team&&b.room.team,'A pair can walk between public floors');
  enter(a,2);advance(16,a,b);assert.equal(a.s.peers.size,1);
  for(const user of [a,b]){
    user.s.scene='academic-building';user.s.atlas119.current=null;
    user.s.ab={active:()=>user.s.scene==='academic-building',here:()=>({k:user.level})};
    user.level=user===a?1:2;
  }
  advance(80,a,b);assert(!a.s.peers.size);
  b.level=1;advance(80,a,b);assert.equal(a.s.peers.size,1);
  b.s.scene='dorm';advance(20,a,b);
  assert(!a.s.peers.size&&!a.room.team&&!b.room.team);assert(!b.room.wave());
  assert(!history.some(m=>m.sceneId==='dorm'));
  b.s.scene='campus';a.s.scene='campus';advance(300,a,b);assert.equal(a.s.peers.size,1);
  a.s.peers.set('real',{id:'real',name:'Pond'});
  a.online=true;advance(16,a,b);
  assert(!a.room.active());assert.deepEqual([...a.s.peers.keys()],['real']);
  assert(!a.room.enter());
}
{
  const {a,b,both,advance,inject,history}=hub();both();
  const sample=history.find(p=>p.from===B),original=a.room.players.get(B);
  for(const data of [{from:'bad'},{seq:0},{sceneId:'__proto__'},{x:NaN},{x:-10},{y:Infinity},
      {travel:Array(9)},{travel:[Infinity]},{avatar:'__proto__'},{yaw:Infinity},{level:-1}]){
    inject({...sample,x:111,seq:900,...data});
  }
  assert.equal(original.x,24);assert.equal(a.room.players.size,1);
  inject({...sample,seq:sample.seq,x:181});assert.equal(original.x,24);
  for(let i=0;i<30;i++)inject({...sample,from:i.toString(16).padStart(16,'0')});
  assert.equal(a.room.players.size,8,'local renderer cap');
  advance(8600,a);
  assert(!a.s.peers.size&&!a.room.players.size,'expire vanished peers without a bye');
  b.room.leave();a.room.leave();
}
{
  const {a,b,flush,both}=hub();both();
  // Two simultaneous requests are never interpreted as mutual consent.
  assert(a.room.invite(B));assert(b.room.invite(A));flush();
  assert(!a.room.team&&!b.room.team&&!a.room.pending&&!b.room.pending);
}
{
  const {s,j}=world();
  const disabled=localRoom120(s,j,{online:()=>false,notify:()=>{},newId:()=>A,open(){throw Error('blocked');}});
  assert(!disabled.enter());assert.equal(s.peers.size,0);
}

// Exercise the platform transport too, independently of the in-memory queue.
async function until(predicate){
  for(let i=0;i<100;i++){if(predicate())return;await wait(10);}
  assert.fail('Timed out waiting for BroadcastChannel delivery');
}
{
  const a=world(),b=world(22),revision='test-'+process.pid+'-'+Date.now();
  for(const w of [a,b]){
    w.s.data.contentRevision=revision;
    w.room=localRoom120(w.s,w.j,{online:()=>false,notify:e=>w.events.push(e)});
  }
  try{
    assert(a.room.enter());assert(b.room.enter());
    await until(()=>a.room.players.size&&b.room.players.size);
    assert.notEqual(a.room.id,b.room.id);
    assert(a.room.invite(b.room.id));await until(()=>b.room.pending);
    assert(b.room.reply(b.room.pending.ticket,true));await until(()=>a.room.team);
    assert(b.room.wave());await until(()=>a.events.includes('wave'));
    assert(a.room.share(point));await until(()=>b.events.includes('share'));
    b.room.leave();await until(()=>!a.room.players.size);
  }finally{a.room.leave();b.room.leave();}
}
// The same controls serve local and Pond sessions. A tiny DOM substitute
// checks the launcher contract, live controls, name hiding and stale buttons.
{
  const dialog={open:true},onHide=[];
  function element(tag='div'){
    return {tag,children:[],dataset:{},textContent:'',isConnected:true,
      append(...children){this.children.push(...children);},
      replaceChildren(){this.children=[];},setAttribute(){},
      closest(){return dialog;},contains(){return false;}};
  }
  function nodes(e){return [e,...e.children.flatMap(nodes)];}
  const body=element(),{s,j}=world(),events=[],outbound=[],stops=[];
  const control=key=>nodes(body).find(e=>e.dataset.encounter===key);
  let live=false;
  const link={active:()=>live,detailed:()=>false,wave:()=>outbound.push('wave'),
    share:id=>{outbound.push(id);return true;}};
  globalThis.window={addEventListener:(k,fn)=>{if(k==='pagehide')onHide.push(fn);}};
  globalThis.document={head:element(),body:element(),createElement:element};
  try{
    const ui=encounters120(s,j,{body,link,title:id=>id,say:zh=>zh,visible:()=>!dialog.open,
      show:id=>events.push(id),toast:text=>events.push(text),stop:()=>{dialog.open=false;},
      button:(textContent,onclick)=>Object.assign(element('button'),{textContent,onclick}),
      mark:id=>stops.push(id)});
    const launcher=ui.launcher();
    assert.equal(launcher.tag,'button');assert.equal(launcher.dataset.semantic,'encounters120');
    launcher.onclick();assert.deepEqual(events,['encounters120']);
    ui.menu();assert(control('enter')&&control('online')&&!control('wave'));
    s.data.contentRevision='control-'+process.pid+'-'+Date.now();
    control('enter').onclick();assert(control('leave')&&control('wave')&&!control('share'));
    assert(ui.wave());assert.equal(s.gesture,'wave');
    assert.deepEqual(outbound,[]);
    // Joining a remote session shuts down only the local one.
    const peer={name:'Remote',a:s.x+6,b:s.y,point:point,wave:true};
    s.peers.set('server',peer);live=true;j.marker=library;
    ui.tick(.02);body.replaceChildren();ui.menu();
    assert(!control('leave')&&!control('enter')&&control('share')&&control('mark-server'));
    assert(nodes(body).some(n=>n.textContent==='东 · 3 m'));
    assert.equal(stops.length,0);
    control('share').onclick();control('share').onclick();
    assert.deepEqual(outbound,[library],'Server sharing uses the Pond callback with a cooldown');
    const stale=control('mark-server');
    peer.point=door;stale.onclick();assert.deepEqual(stops,[]);
    control('mark-server').onclick();assert.deepEqual(stops,[door]);
    assert(ui.wave());assert(!ui.wave());assert.deepEqual(outbound,[library,'wave']);
    s.hidePeers=true;peer.point='npc';
    body.replaceChildren();ui.menu();assert(!control('mark-server'));
    assert(!nodes(body).some(n=>n.textContent.includes('Remote')));
    assert(!control('accept')&&!control('end'));
    onHide.forEach(fn=>fn());assert.equal(s.peers.get('server'),peer);
    assert.equal(onHide.length,1);
  }finally{
    onHide.forEach(fn=>fn());
    delete globalThis.document;delete globalThis.window;
  }
}
console.log('PASS encounters120 state, motion, consent, privacy, clean-up, live BroadcastChannel and Pond controls');

// Simulate a foreground timer expiring while the acceptance is in flight.
{
 const {both,a,b,advance,flush}=hub();both();
 assert(a.room.invite(B));flush();
 for(let i=0;i<14;i++)advance(2000,a,b);
 advance(1950,a,b);
 assert(b.room.reply(b.room.pending.ticket,true));
 advance(60,a);flush();
 console.log('after late reply',!!a.room.team,!!b.room.team);
 assert(!a.room.team&&!b.room.team);
}
{
 const {both,a,b,advance,flush}=hub();both();
 b.s.facing=[1,0];advance(110,a,b);
 assert.equal(a.room.players.get(B).yaw,Math.PI/2);
 assert(a.room.invite(B));flush();
 b.s.x=200;advance(160,a,b);
 assert(!b.room.reply(b.room.pending.ticket,true));flush();
 assert(!a.room.pending&&!b.room.pending);
 assert(!a.events.some(([type])=>type==='declined'));
 b.s.x=22;for(let i=0;i<8;i++)advance(2000,a,b);
 assert(a.room.invite(B));flush();assert(b.room.reply(b.room.pending.ticket,true));flush();
 assert(a.room.team&&b.room.team);
}
console.log('PASS late acceptance, stationary turning, range loss and re-invite');
