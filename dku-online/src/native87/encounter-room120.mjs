// Same-origin, explicitly opt-in local co-presence. Do not send any of these
// messages to Pond. Its map is used only as the live renderer input.
const TTL=8500, INVITE=30000, RANGE=15, CAP=8;
const validID=id=>typeof id==='string'&&/^[0-9a-f]{16}$/.test(id);
const nowMs=()=>performance.now();

export function shareable120(s,id){
  if(typeof id!=='string'||id.length>180||!Object.hasOwn(s.data.targets,id))return false;
  const t=s.data.targets[id];
  return !t.retired&&t.active!==false&&['POINT','PLACE','DOOR'].includes(t.kind);
}

function identity(){
  const bytes=crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join('');
}

function floor(s){
  if(s.scene==='campus')return 0;
  if(s.ab?.active())return s.ab.here()?.k??null;
  const g=s.atlas119?.current;
  return g?.b.id===s.scene ? g.level : null;
}

function poseOK(s,m){
  if(!Array.isArray(m.travel)||m.travel.length!==9)return false;
  for(let i=0;i<9;i++)if(!Number.isFinite(m.travel[i])||Math.abs(m.travel[i])>256)return false;
  return typeof m.sceneId==='string'&&Object.hasOwn(s.data.scenes,m.sceneId)&&
    Number.isInteger(m.level)&&m.level>=0&&m.level<=16&&
    typeof m.avatar==='string'&&Object.hasOwn(s.data.avatars,m.avatar)&&
    Number.isFinite(m.x)&&m.x>=0&&m.x<16384&&Number.isFinite(m.y)&&m.y>=0&&m.y<16384&&
    Number.isFinite(m.yaw)&&Math.abs(m.yaw)<4;
}

export function localRoom120(s,j,{
  online,notify,now=nowMs,open=key=>new BroadcastChannel(key),newId=identity
}){
  let channel=null,id='',seq=0,lastTime=-Infinity,lastState=null;
  let waveAt=-Infinity,pointAt=-Infinity,requestedAt=-Infinity;
  let pending=null,team=null;
  const players=new Map(),muted=new Set();
  const active=()=>channel!==null;
  const onMap=p=>p.sceneId===s.scene&&p.level===floor(s);
  const distance=p=>onMap(p)?Math.hypot(s.x-p.x,s.y-p.y)/s.data.meterScale:Infinity;
  const near=p=>distance(p)<=RANGE;
  const name=p=>(j.lang==='zh'?'本机 ':'Local ')+p.key.slice(-4).toUpperCase();
  function send(kind,fields={}){
    if(!channel)return false;
    try{channel.postMessage({kind,from:id,seq:++seq,...fields});return true;}
    catch{shutdown();notify('lost');return false;}
  }
  function detach(p){
    // A late local disconnect must not remove a live server player.
    if(s.peers.get(p.id)===p)s.peers.delete(p.id);
  }
  function unpair(){
    const partner=players.get(team?.peer);
    if(partner)partner.point='';
    team=null;
  }
  function remove(p){
    if(team?.peer===p.key){unpair();notify('gone',p);}
    if(pending?.peer===p.key)pending=null;
    detach(p);players.delete(p.key);
  }
  function clear(){
    pending=team=lastState=null;
    for(const p of players.values())detach(p);
    players.clear();lastTime=-Infinity;
  }
  function shutdown(){
    clear();muted.clear();
    if(channel){channel.onmessage=null;channel.close();}
    channel=null;id='';
  }
  function leave(){
    if(channel&&lastState)send('bye');
    shutdown();
  }
  function publish(force=false){
    if(!channel)return;
    if(online()){leave();return;}
    const t=now();
    const level=floor(s);
    if(level===null){
      if(lastState){send('bye');clear();}
      return;
    }
    if(!force&&t-lastTime<85&&lastState?.sceneId===s.scene&&lastState.level===level)return;
    const v=s.travel,yaw=Math.atan2(s.facing[0],s.facing[1]);
    if(!force&&lastState&&t-lastTime<1350&&lastState.sceneId===s.scene&&lastState.level===level&&
      yaw===lastState.yaw&&s.x===lastState.x&&s.y===lastState.y&&v.height===lastState.travel[2]&&
      v.vx===lastState.travel[0]&&v.vz===lastState.travel[1]&&lastState.avatar===j.avatar)return;
    const state={sceneId:s.scene,level,x:s.x,y:s.y,avatar:j.avatar,
      yaw,
      travel:[v.vx,v.vz,v.height,v.vertical,v.dash,0,v.land,0,v.floor]};
    if(!poseOK(s,state))return;
    const join=!lastState;
    lastState=state;lastTime=t;
    send(join?'join':'pose',state);
  }
  function enter(){
    if(channel||online()||floor(s)===null)return false;
    try{
      id=newId();
      if(!validID(id))return false;
      const bus=open('dku-local-120/'+s.data.contentRevision);
      channel=bus;seq=0;
      channel.onmessage=e=>{if(channel===bus)receive(e.data);};
      waveAt=pointAt=requestedAt=-Infinity;
      publish(true);
      if(!lastState)shutdown();
      return !!channel;
    }catch{shutdown();return false;}
  }
  function present(m,t,p){
    if(!poseOK(s,m)||p&&t-p.last<30&&m.kind==='pose'&&p.sceneId===m.sceneId&&p.level===m.level)return;
    if(!p){
      if(players.size>=CAP)return;
      p={key:m.from,id:'local120-'+m.from,wave:false,waveAt:-Infinity,inviteAt:-Infinity,
        shareAt:-Infinity,ackAt:-Infinity,point:'',walk:false,action:null,blockedUntil:0};
      p.name=name(p);players.set(m.from,p);
    }
    const snap=p.sceneId!==m.sceneId||p.level!==m.level||
      Math.hypot(p.a-m.x,p.b-m.y)>s.data.meterScale*6;
    // Never spread an inbound frame into a render subject.
    p.seq=m.seq;p.last=t;p.sceneId=m.sceneId;p.level=m.level;p.avatar=m.avatar;
    p.x=m.x;p.y=m.y;p.travel=m.travel.slice();p.yaw=m.yaw;
    if(snap){p.a=m.x;p.b=m.y;p.lift=m.travel[2];p.walk=false;}
    if(m.kind==='join'&&t-p.ackAt>=1500){p.ackAt=t;publish(true);}
  }
  function receive(m){
    if(!channel||online()||floor(s)===null||!m||!validID(m.from)||m.from===id||
       muted.has(m.from)||!Number.isSafeInteger(m.seq)||m.seq<1)return;
    const p=players.get(m.from),t=now();
    if(p&&m.seq<=p.seq)return;
    if(m.kind==='join'||m.kind==='pose')return present(m,t,p);
    if(!p)return;
    if(m.kind==='bye'){remove(p);return;}
    if(m.kind==='wave'){
      if(!near(p)||t-p.waveAt<2200)return;
      p.seq=m.seq;p.waveAt=t;p.wave=true;
      notify('wave',p);return;
    }
    if(m.to!==id)return;
    p.seq=m.seq;
    if(m.kind==='ask'){
      if(!near(p)||t-p.inviteAt<15000||t<p.blockedUntil)return;
      p.inviteAt=t;
      if(pending||team){send('no',{to:p.key,ticket:m.seq});return;}
      pending={peer:p.key,ticket:m.seq,incoming:true,until:t+INVITE};
      notify('ask',p);return;
    }
    if(m.kind==='end'){
      if(team?.peer===p.key&&m.ticket===team.ticket){unpair();notify('ended',p);}
      if(pending?.peer===p.key&&pending.ticket===m.ticket)pending=null;
    }else if(m.kind==='share'){
      if(team?.peer!==p.key||team.ticket!==m.ticket||t-p.shareAt<3500||!shareable120(s,m.point))return;
      p.shareAt=t;p.point=m.point;notify('share',p);
    }else if(m.kind==='yes'||m.kind==='no'){
      if(pending?.peer!==p.key||pending.incoming||pending.ticket!==m.ticket){
        // A delayed acceptance may arrive after local expiry or cancellation.
        // Close only that ticket, never a newer or already confirmed pair.
        if(m.kind==='yes'&&Number.isSafeInteger(m.ticket)&&
           !(team?.peer===p.key&&team.ticket===m.ticket))
          send('end',{to:p.key,ticket:m.ticket});
        return;
      }
      const expired=t>=pending.until;
      pending=null;
      if(m.kind==='no'){p.blockedUntil=t+60000;notify('declined',p);return;}
      if(expired||!near(p)){send('end',{to:p.key,ticket:m.ticket});return;}
      team={peer:p.key,ticket:m.ticket};notify('joined',p);
    }
  }
  function canInvite(p){
    const t=now();
    return p&&players.get(p.key)===p&&!pending&&!team&&!online()&&near(p)&&t-p.last<TTL&&
      t>=p.blockedUntil&&t-requestedAt>=15000;
  }
  function invite(key){
    const p=players.get(key);
    if(!canInvite(p))return false;
    const t=now();
    pending={peer:key,ticket:seq+1,incoming:false,until:t+INVITE};requestedAt=t;
    return send('ask',{to:key});
  }
  function reply(ticket,accept){
    const p=players.get(pending?.peer);
    if(!p||!pending.incoming||pending.ticket!==ticket||online())return false;
    const t=now(),ok=t<pending.until&&t-p.last<TTL&&near(p);
    pending=null;
    if(accept&&ok){
      team={peer:p.key,ticket};s.gesture='nod';
      return send('yes',{to:p.key,ticket});
    }
    // Losing proximity is not an explicit decline.
    if(accept){send('end',{to:p.key,ticket});return false;}
    p.blockedUntil=t+60000;
    return send('no',{to:p.key,ticket});
  }
  function end(){
    const q=team||pending;
    if(!q)return false;
    unpair();pending=null;
    return send('end',{to:q.peer,ticket:q.ticket});
  }
  function mute(key){
    const p=players.get(key);
    if(!p||muted.size>=64)return false;
    if(team?.peer===key||pending?.peer===key)end();
    muted.add(key);remove(p);return true;
  }
  function wave(){
    const t=now();
    if(!channel||online()||t-waveAt<2300||floor(s)===null)return false;
    waveAt=t;s.gesture='wave';publish(true);return send('wave');
  }
  function share(point){
    if(!team||online()||floor(s)===null||!shareable120(s,point)||now()-pointAt<4000)return false;
    pointAt=now();
    return send('share',{to:team.peer,ticket:team.ticket,point});
  }
  function tick(dt){
    if(!channel)return;
    if(online()){leave();return;}
    publish();
    const t=now();
    if(pending&&t>=pending.until){pending=null;notify('expired');}
    const blend=1-Math.exp(-Math.min(.2,dt)*16);
    for(const p of players.values()){
      if(t-p.last>=TTL){remove(p);continue;}
      if(!onMap(p)||!s.clear(p.x,p.y)){detach(p);continue;}
      const dx=p.x-p.a,dy=p.y-p.b;
      p.walk=Math.hypot(dx,dy)>.105;
      const a=p.a+dx*blend,b=p.b+dy*blend;
      if(s.clear(a,b)){p.a=a;p.b=b;}else{p.a=p.x;p.b=p.y;}
      p.lift+=(p.travel[2]-p.lift)*blend;
      p.wave=t-p.waveAt<=1450;
      p.name=name(p);
      if(s.peers.get(p.id)!==p)s.peers.set(p.id,p);
    }
  }
  return {active,enter,leave,publish,tick,wave,invite,canInvite,reply,end,mute,share,
    players,distance,near,get id(){return id;},get pending(){return pending;},get team(){return team;}};
}
