const abRevision='c9b832b1f8c1da4b256f0183';
import {feature,presence,readPresence} from './student-presence.mjs';
const L=k=>window.CampusLocale.t('pond.'+k);
// Filled from the actual Web pack and Pond resources by register.cjs.
// Decode only after a successful handshake, never on the solo loading path.
const invitationDelta='';
const roomPositions=[];
function bindRoom(s,detailed){
 if(!detailed){
   const bytes=atob(invitationDelta);
   const grid=new Uint8Array(s.terrain?.original??s.grids.campus);
   for(let i=0;i<bytes.length;i+=4){
     const offset=bytes.charCodeAt(i)*65536+bytes.charCodeAt(i+1)*256+bytes.charCodeAt(i+2);
     grid[offset]^=bytes.charCodeAt(i+3);
   }
   s.roomGrid=grid;
 }
 const doors={...s.doors};
 for(const [id,tx,ty,x,y] of roomPositions){
   const door=doors[id];
   // The server uses the Web AB thresholds only during v2 events.
   if(detailed&&door.scene==='academic-building')continue;
   doors[id]={...door,trigger:{x:tx,y:ty},outside:{x,y}};
 }
 s.roomDoors=doors;
}
// A valid v1 position can be occupied by a fixture on the solo campus.
// Keep valid exits in place. Resolve only positions the solo mask rejects.
function leaveInvitation(s){
 s.terrain?.relocate(s);
 if(s.scene!=='campus'||s.clear(s.x,s.y))return;
 const cx=Math.round(s.x),cy=Math.round(s.y);
 let best=Infinity,x=s.data.spawn.x,y=s.data.spawn.y;
 for(let i=cx-16;i<=cx+16;i++)for(let j=cy-16;j<=cy+16;j++){
   const d=(i-s.x)**2+(j-s.y)**2;
   if(d<best&&s.clear(i,j)){best=d;x=i;y=j;}
 }
 Object.assign(s,{x,y,last:'',lock:'',portal:false,returnVia:null});
}
export function pond(s,j,ctx){
 let socket,session='',room='',sequence=0,pending=[],elapsed=0,invite='',wave=false,point='',last=0,round=0;
 const peers=new Map();
 let resumeAB=null,meeting=0,solo=null,finish=null;
 // Never persist the host's server spawn over the solo journal.
 function rememberSolo(){
   solo={x:s.x,y:s.y,scene:s.scene,last:s.last,lock:s.lock,returnVia:s.returnVia,
     portal:s.portal,stroll:s.ride120?.mounted?true:s.stroll,facing:s.facing,floor:s.travel.floor};
 }
 s.peers=peers;
 const panel=()=>ctx.show('pond',true);
 function leave(notify=false){
   s.roomGrid=undefined;s.roomDoors=undefined;
   if(session&&!meeting)leaveInvitation(s);
   s.meetIntent=null;
   const restore=solo;solo=null;meeting=0;
   finish?.(false);finish=null;
   if(restore){
     const {floor,...fields}=restore;
     Object.assign(s,fields);s.travel.floor=floor;
     if(s.ab){s.ab.pendingExit=null;s.ab.snap=true;}
   }
   if(session&&s.scene==='campus'&&s.inCampus120&&!s.inCampus120(s.x,s.y)){
     Object.assign(s,{x:s.data.spawn.x,y:s.data.spawn.y,last:'',lock:''});
   }
   resumeAB?.();resumeAB=null;
   round++;session='';room='';pending=[];elapsed=0;sequence=0;wave=false;point='';peers.clear();
   s.shareStudent=false;s.studentEvent='';s.sentStudent=s.studentLook=null;
   // pagehide runs here before the local journal is written. End movement
   // without losing the storey under a visitor in the Academic Building.
   const floor=s.ab?.active()?s.travel.floor:0;
   s.travel.reset();s.travel.height=s.travel.floor=floor;
   const old=socket;socket=null;old?.close();
   if(restore)ctx.arrive();
   if(notify)ctx.toast(L('lost'));
 }
 function play(frame){
   for(let i=0;i<3;i++)if(s.travel.step(s,frame.x,frame.y,frame.run,i===0?frame.act:0,frame.stroll,true))break;
 }
 function snapshot(m){
   if(!session){
     if(m.worldRevision!==s.data.contentRevision||m.protocolVersion!==(meeting?2:1)||m.roomId!==room||meeting&&(!s.ab||m.abRevision!==abRevision))return leave(true);
     s.shareStudent=Array.isArray(m.features)&&m.features.includes(feature);
     session=m.epoch;ctx.stop();
     if(meeting){rememberSolo();s.returnVia=null;s.ab.field.eventOn=true;}
     else resumeAB=s.ab?.suspend();
     bindRoom(s,!!meeting);
     ctx.toast(L('live'));
   }
   if(m.epoch!==session)return;
   pending=pending.filter(f=>f.seq>m.seq);
   const a=m.self,was=s.scene;
   Object.assign(s,{x:a.x,y:a.y,scene:a.sceneId,lock:a.lock,last:a.sceneId==='campus'?'':a.lastDoor||s.last});
   s.travel.restore(a.travel);
   for(const f of pending)play(f);
   if(was!==s.scene)ctx.arrive();
   for(const id of m.gone)peers.delete(id);
   for(const p of m.upsert){
     const prev=peers.get(p.id);
     const same=prev?.sceneId===p.sceneId&&prev?.level===p.level;
     peers.set(p.id,{...p,action:null,costume:null,...readPresence(s,p,prev,same),a:same?prev.a:p.x,b:same?prev.b:p.y,yaw:prev?.yaw??0,
       lift:same?prev.lift:p.travel[2]});
   }
   last=performance.now();finish?.(true);finish=null;
 }
 async function meet(eventId){
   if(!Number.isSafeInteger(eventId)||eventId<=0||!s.ab)return false;
   let me;
   try{me=await fetch('/api/me',{cache:'no-store'}).then(r=>r.json());}
   catch{return false;}
   if(!me?.id)return false;
   return new Promise<boolean>(resolve=>connect(me,0,'',eventId,resolve));
 }
 async function connect(me,channel,invite,eventId=0,done=null){
   leave();const token=round;meeting=eventId;finish=done;
   if(meeting)setTimeout(()=>{if(round===token&&!session)leave(true);},12500);
   try{
     const response=await fetch('/api/pond/ticket',{method:'POST',headers:{'X-CSRF-TOKEN':me.csrf,'Content-Type':'application/json'},body:JSON.stringify(eventId?{protocolVersion:2,worldRevision:s.data.contentRevision,abRevision,eventId}:{protocolVersion:1,worldRevision:s.data.contentRevision,channel,invite})});
     if(!response.ok)throw Error();
     const ticket=await response.json();if(token!==round)return;
     if(ticket.worldRevision!==s.data.contentRevision||ticket.protocolVersion!==(eventId?2:1)||
       !ticket.roomId||!ticket.ticket)throw Error('Incompatible Pond ticket');
     room=ticket.roomId;ctx.toast(L('wait'));
     const u=new URL('/api/pond/ws',location.href);u.protocol=u.protocol==='https:'?'wss:':'ws:';
     const ws=socket=new WebSocket(u);
     ws.onopen=()=>{if(socket===ws)ws.send(JSON.stringify({ticket:ticket.ticket}));};
     ws.onmessage=e=>{if(socket===ws)snapshot(JSON.parse(e.data));};
     ws.onclose=()=>{if(socket===ws)leave(true);};
   }catch{if(token===round){leave();ctx.toast(L('unavailable'));}}
 }
 async function menu(){
   const {line,button,body,show}=ctx;
   line(L('privacy'));
   if(session){
      if(!meeting)line(L('invite')+' · '+room);
      else button('AB · '+meeting,()=>window.open('/meet/?id='+meeting,'_blank','noopener,noreferrer'));
      button(L('wave'),()=>{wave=true;ctx.stop();});
      if(s.data.targets[j.marker]&&['POINT','PLACE','DOOR'].includes(s.data.targets[j.marker].kind))button(L('share'),()=>{point=j.marker;ctx.stop();});
      for(const p of peers.values())if(p.point)button(L('go')+' · '+ctx.title(p.point),()=>show(p.point));
      button((s.hidePeers?'✓ ':'')+L('hide'),()=>{s.hidePeers=!s.hidePeers;panel();});
      button(L('leave'),()=>{leave();ctx.stop();});
   }else{
     const target=document.createElement('div');target.className='pondControls';body.append(target);
     button(L('solo'),ctx.stop);
     try{
       const me=await fetch('/api/me',{cache:'no-store'}).then(r=>r.json());
       if(!target.isConnected)return;
       if(!me.id){button(L('unavailable'),()=>show('mine'));return;}
       const rooms=await fetch('/api/rooms',{cache:'no-store'}).then(r=>r.json());
       if(!target.isConnected)return;
       const channels=new Map(rooms.filter(r=>r.joined).map(r=>[r.channel_id,r.channel_name]));
       for(const [id,name] of channels)button(L('create')+' · '+name,()=>connect(me,id,''));
       if(!channels.size)line(L('unavailable'));
       const code=document.createElement('input');code.maxLength=12;code.placeholder=L('invite');code.ariaLabel=code.placeholder;
       body.append(code);button(L('join'),()=>{if(code.value.trim())connect(me,0,code.value.trim());});
     }catch{if(target.isConnected)line(L('unavailable'));}
   }
   button(L('block'),()=>window.open('/#reports','_blank','noopener,noreferrer'));
 }
 function update(dt,x,y,run,halt=false){
   if(!session)return false;
   if(performance.now()-last>(meeting?16500:2800)||pending.length>35||socket.readyState!==1){leave(true);return false;}
   for(const p of peers.values()){
     const dx=p.x-p.a,dy=p.y-p.b;
     p.lift+=(p.travel[2]-p.lift)*(1-Math.exp(-dt/.06));
     p.walk=Math.hypot(dx,dy)>.15;p.a+=dx*(1-Math.exp(-dt/.12));p.b+=dy*(1-Math.exp(-dt/.12));
     if(p.walk)p.yaw=Math.atan2(dx,dy);
     if(p.action)p.action.age+=dt;
   }
   elapsed+=Math.min(dt,.25);
   while(elapsed>=.05){
      elapsed-=.05;
      if(meeting&&s.meetIntent&&!halt)[x,y]=s.meetIntent();
      const act=halt?4:s.travel.take();
      const f={act,epoch:session,seq:++sequence,x,y,run,stroll:s.stroll,wave,point};
      presence(s,f);
      socket.send(JSON.stringify(f));pending.push(f);wave=false;point='';
      const was=s.scene;play(f);if(was!==s.scene){ctx.arrive();elapsed=0;break;}
   }
   return true;
 }
 window.addEventListener('pagehide',()=>leave());
 window.addEventListener('blur',()=>{const token=round;setTimeout(()=>{if(round===token&&socket&&!meeting&&!document.hasFocus())leave(true);},2200);});
 function share(id:string){
   if(!session||!Object.hasOwn(s.data.targets,id)||!['POINT','PLACE','DOOR'].includes(s.data.targets[id].kind))return false;
   point=id;return true;
 }
 return {menu,update,leave,meet,share,detailed:()=>!!meeting&&!!session,wave:()=>{if(session){wave=true;s.gesture='wave';}},active:()=>!!session};
}
