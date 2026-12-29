import {localRoom120,shareable120} from './encounter-room120.mjs';

// A single presence UI over two distinct transports. Pond is authoritative
// online. A local companion request never leaves this browser.
const style120=`
#encounter120{position:fixed;z-index:5;left:50%;transform:translateX(-50%);bottom:var(--bottom90,16px);background:#152f42ef;color:#faf9ed;border:1px solid #8ac8c578;box-shadow:0 6px 24px #07182636;max-width:min(42vw,30rem);font:600 13px/1.4 var(--wj-body,system-ui);border-radius:19px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:7px 15px}
#encounter120[data-invite=yes]{background:#ffe1a1;color:#1c3c44}
#encounter120[hidden]{display:none}
@media(max-width:710px){#encounter120{bottom:auto;top:calc(var(--top90,12px) + 56px);max-width:55vw;font-size:11px;padding:7px 9px;min-height:34px}}
.meet120{width:100%;display:grid;gap:12px;color:#153e47}
.meet120 section{padding:14px 15px;display:flex;align-items:center;flex-wrap:wrap;gap:8px;border-radius:17px;border:1px solid #c6dbd7;background:#f5faf7}
.meet120 section:first-child{background:#143b48;color:#f9f7ed;border-color:#163244}
.meet120 h3,.meet120 p,.meet120 small,.meet120 strong{width:100%;margin:0;color:inherit;line-height:1.55}
.meet120 h3{font-size:16px}.meet120 p{font-size:14px}.meet120 small{font-size:13px;font-weight:500}
.meet120 button{font:600 13px/1.45 var(--wj-body,system-ui);padding:8px 12px;min-height:39px;border-radius:13px}
.meet120 button[data-tone=light]{background:#d6eae4;color:#183f48}
.meet120 button[data-tone=quiet]{background:#f6e3da;color:#753c33}
.meet120 button[data-tone=gold]{background:#ffe2a4;color:#12394b}
.meet120 button:disabled{opacity:.63;cursor:default}.meet120 button:not(:disabled):hover{filter:brightness(1.09)}
.meet120 section[data-pair=yes]{border-color:#78bfa9;background:#edf8ed}
.meet120 section[data-pair=ask]{border-color:#d5ae67;background:#fff4d8}
.meet120 [role=status]:empty{display:none}.meet120 [role=status]{background:#fbebcc;padding:9px 15px;border-radius:12px}
`;

export function encounters120(s,j,ctx){
  const {link,say,title,show,body,toast}=ctx;
  const online=()=>link.active(),clock=()=>performance.now();
  let timer=null,panel=null,status=null,lastNote='',noteUntil=0,nextToast=0;
  let chip=null,style=null,signature=null,lastUI=-Infinity;
  let lastWave=-Infinity,lastShare=-Infinity,server=false;
  const remoteWaves=new Set(),remotePoints=new Map(),distanceLabels=new Map();
  // Main keeps the previous article mounted when the dialog closes.
  const reading=()=>panel?.isConnected&&panel.closest('dialog')?.open!==false;
  function alert(message,quiet=false){
    const t=clock();
    if(quiet&&t<nextToast)return;
    nextToast=t+2300;lastNote=message;noteUntil=t+6800;
    if(reading()&&status?.isConnected)status.textContent=message;
    else toast(message);
  }
  function notify(event,p){
    const n=p?.name||'';
    switch(event){
      case 'lost':alert(say('本机连接已关闭。','Local connection closed.'));break;
      case 'wave':alert(n+say(' 向你挥手。按 V 回应。',' waved. Press V to wave back.'),true);break;
      case 'ask':alert(n+say(' 邀请你结伴。按 K 查看。',' invited you to pair up. Press K to review.'));break;
      case 'share':alert(n+say(' 分享了目的地。按 K 查看。',' shared a stop. Press K to view it.'));break;
      case 'joined':alert(n+say(' 接受了结伴邀请。',' accepted your invitation.'));break;
      case 'declined':alert(say('对方未接受邀请。','Invitation declined.'));break;
      case 'expired':alert(say('邀请已过期。','Invitation expired.'));break;
      case 'ended':alert(say('已结束结伴。','Pairing ended.'));break;
      case 'gone':alert(say('同伴已离开。','Your companion left.'));break;
    }
  }
  const local=localRoom120(s,j,{online,notify});
  const name=p=>online()?(s.hidePeers?say('玩家','Player'):String(p.name||'').slice(0,42)):p.name;
  const target=id=>shareable120(s,id)?id:'';
  const peerList=()=>online()?s.peers:local.players;
  function leave(){
    if(timer!==null){clearInterval(timer);timer=null;}
    local.leave();remoteWaves.clear();remotePoints.clear();
    if(chip)chip.hidden=true;
    lastNote='';lastShare=lastWave=-Infinity;signature=null;
  }
  function enter(){
    if(!local.enter()){
      alert(say('请先到室外校园或公共楼层，并使用支持同源通信的浏览器。','Go outdoors or to a public floor in a browser supporting same-origin messaging.'));
      return false;
    }
    // requestAnimationFrame pauses in a background tab. Keep only a small
    // heartbeat alive. Movement is still read from the real game simulation.
    timer=setInterval(()=>local.publish(),1500);
    alert(say('本机相遇已开启。另一个标签页也需开启。','Local play is on. Enable it in the other tab too.'));
    return true;
  }
  function wave(){
    if(online()){
      if(clock()-lastWave<2450)return false;
      lastWave=clock();link.wave();return true;
    }
    return local.wave();
  }
  function share(){
    const point=target(j.marker);
    if(!point)return false;
    if(online()){
      if(clock()-lastShare<2700||!link.share?.(point))return false;
      lastShare=clock();return true;
    }
    return local.share(point);
  }
  function usePoint(key,id){
    const p=peerList().get(key);
    if(!p||p.point!==id||!target(id)||(!online()&&local.team?.peer!==key))return false;
    ctx.mark(id);return true; // Main's marker callback closes and saves.
  }
  function place(p){
    const same=online()||Number.isFinite(local.distance(p));
    if(!same){
      const b=s.atlas119?.buildings?.get(p.sceneId);
      if(p.sceneId==='campus')return say('室外校园','Campus');
      const label=b?.code||(p.sceneId==='academic-building'?'AB':say('其他楼层','Another floor'));
      return label+' · '+(p.level+1)+'F';
    }
    const x=p.a-s.x,y=p.b-s.y,d=Math.round(Math.hypot(x,y)/s.data.meterScale);
    if(d<1)return say('在你身边','Beside you');
    const i=(Math.round(Math.atan2(x,-y)*4/Math.PI)+8)%8;
    const dir=(j.lang==='zh'?['北','东北','东','东南','南','西南','西','西北']:['N','NE','E','SE','S','SW','W','NW'])[i];
    return dir+' · '+d+' m';
  }
  function launcher(){
    const button=ctx.button(say('同伴互动 · K','Meet players · K'),()=>show('encounters120'));
    button.dataset.semantic='encounters120';return button;
  }
  function make(parent,tag,text=''){
    const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
  }
  function installStyle(){
    if(!style){style=make(document.head,'style',style120);}
  }
  function action(host,key,label,handler,tone=''){
    const b=make(host,'button',label);
    b.type='button';b.dataset.encounter=key;b.dataset.tone=tone;
    b.onclick=()=>{
      if(handler()===false)alert(say('暂时无法操作，请稍后再试。','Unavailable just now. Try again shortly.'));
      refresh(true);
    };
    return b;
  }
  function drawPanel(rows){
    const focus=panel.contains(document.activeElement)?document.activeElement.dataset.encounter:null;
    panel.replaceChildren();distanceLabels.clear();
    const serverMode=online(),localMode=!serverMode&&local.active();
    const top=make(panel,'section');
    make(top,'h3',serverMode?say('服务器房间','Server room'):localMode?
      say('本机相遇 · ','Local play · ')+local.id.slice(-4).toUpperCase():say('单人探索','Solo exploration'));
    if(!localMode&&!serverMode){
      make(top,'p',say('在同一浏览器、同一网址打开两页。两边都开启后，就能在校园或同一公共楼层看到彼此。','Open the same game URL in two tabs of this browser. Enable local play in both to meet outside or on the same public floor.'));
      make(top,'small',say('开启后，同源标签页可收到你的临时编号、角色、游戏坐标和动作。宿舍等私人场景暂停同步。关闭页面即退出。','Other tabs on this origin can receive your temporary ID, avatar, game position and actions. Sharing pauses in private scenes. Closing the tab disconnects it.'));
      action(top,'enter',say('开启本机相遇','Enable local play'),()=>{enter();},'gold');
      if(s.scene==='campus')action(top,'online',say('进入联机房间','Server rooms'),()=>show('pond'),'light');
    }else{
      make(top,'p',serverMode?say('同房间附近的玩家可看到挥手和你主动分享的地点。','Waves and shared stops are visible to nearby players in this room.'):
        say('按 V 向附近玩家挥手。相距 15 米内可以邀请结伴，对方接受后才可分享地点。','Press V to wave nearby. Invite a player within 15 m. Share a stop after they accept.'));
      action(top,'wave',say('挥手 · V','Wave · V'),()=>{if(!wave())return false;ctx.stop();},'gold');
      if(serverMode){
        if(!link.detailed())action(top,'online',say('房间设置','Room settings'),()=>show('pond'),'light');
      }else action(top,'leave',say('退出本机相遇','Leave local play'),leave,'light');
      if(serverMode||local.team){
        if(target(j.marker)){
          action(top,'share',say('分享 · ','Share · ')+title(j.marker),()=>{
            if(!share())return false;
            alert(say('已分享目的地。','Destination shared.'));
          },'light');
        }else make(top,'small',say('在校园地图标记公共地点后，可回到这里分享。','Mark a public destination on the campus map, then return here to share it.'));
      }
    }
    status=make(panel,'p',clock()<noteUntil?lastNote:'');status.setAttribute('role','status');
    if((serverMode||localMode)&&!rows.length)make(panel,'p',serverMode?
      say('当前房间附近没有其他玩家。','No other players nearby in this room.'):
      say('等待另一个标签页开启本机相遇。可按 K 随时回来。','Waiting for another local tab. Return with K at any time.'));
    for(const [key,p] of rows){
      const item=make(panel,'section'),q=local.pending;
      const pending=!serverMode&&q?.peer===key,paired=!serverMode&&local.team?.peer===key;
      item.dataset.pair=paired?'yes':pending?'ask':'';
      make(item,'strong',name(p)+(paired?say(' · 同伴',' · Companion'):''));
      distanceLabels.set(key,make(item,'small',place(p)));
      if(pending&&q.incoming){
        make(item,'p',say('邀请你结伴。接受后可互发地点，随时可以结束。','Pair up to exchange stops. You can end the pairing at any time.'));
        const respond=accept=>local.pending===q&&local.reply(q.ticket,accept);
        if(local.near(p))action(item,'accept',say('接受','Accept'),()=>respond(true));
        else make(item,'small',say('回到同层 15 米内即可接受。','Return within 15 m on the same floor to accept.'));
        action(item,'decline',say('谢绝','Decline'),()=>respond(false),'light');
      }else if(pending){
        action(item,'cancel',say('撤回邀请','Cancel invite'),()=>local.pending===q&&local.end(),'light');
      }else if(paired){
        action(item,'end',say('结束结伴','End pairing'),()=>local.team?.peer===key&&local.end(),'light');
      }else if(localMode&&!local.pending&&!local.team){
        if(local.canInvite(p))action(item,'invite-'+key,say('邀请结伴','Invite to pair'),()=>local.invite(key));
        else if(!local.near(p))make(item,'small',say('走近至同层 15 米内可邀请。','Move within 15 m on the same floor to invite.'));
      }
      const id=target(p.point);
      if(id&&(serverMode||paired)){
        action(item,'mark-'+key,say('标记对方分享的地点 · ','Mark shared stop · ')+title(id),()=>usePoint(key,id));
      }
      if(localMode)action(item,'mute-'+key,say('本次忽略','Mute this session'),()=>local.mute(key),'quiet');
    }
    if(localMode)make(panel,'small',say('忽略后本页不再显示该玩家。要停止共享你的位置，请退出本机相遇。','Muting hides that player in this tab. Leave local play to stop sharing your position.'));
    if(focus){
      const buttons=Array.from(panel.querySelectorAll('button'));
      (buttons.find(b=>b.dataset.encounter===focus)||buttons[0])?.focus({preventScroll:true});
    }
  }
  function menu(){
    installStyle();
    panel=make(body,'div');panel.className='meet120';signature=null;
    refresh(true);
  }
  function refresh(force=false){
    if(!panel?.isConnected||!force&&!reading())return;
    const rows=Array.from(peerList()).slice(0,24);
    // Do not replace controls under a moving pointer or reset keyboard focus
    // when only the compass or distance changed.
    const sig=JSON.stringify([j.lang,online(),local.active(),target(j.marker),s.hidePeers,local.pending,local.team,
      rows.map(([key,p])=>[key,name(p),target(p.point),!online()&&local.canInvite(p),!online()&&local.near(p)])]);
    if(force||sig!==signature){signature=sig;drawPanel(rows);}
    else{
      for(const [key,p] of rows){
        const label=distanceLabels.get(key),v=place(p);
        if(label&&label.textContent!==v)label.textContent=v;
      }
      if(status?.textContent&&clock()>=noteUntil)status.textContent='';
    }
  }
  function headsUp(){
    const visible=(online()||local.active())&&peerList().size&&(ctx.visible?.()??!reading());
    if(!visible){if(chip)chip.hidden=true;return;}
    const invite=local.pending?.incoming;
    const chosen=peerList().get(local.pending?.peer||local.team?.peer);
    let p=chosen,best=Infinity;
    if(!p)for(const q of peerList().values()){
      const d=online()?Math.hypot(q.a-s.x,q.b-s.y):local.distance(q);
      if(d<best){p=q;best=d;}
    }
    if(!p){if(chip)chip.hidden=true;return;}
    if(!chip){
      installStyle();chip=make(document.body,'button');chip.type='button';chip.id='encounter120';
      chip.setAttribute('aria-keyshortcuts','K');chip.onclick=()=>show('encounters120');
    }
    chip.hidden=false;
    const v=(online()?say('联机 · ','Online · '):'')+name(p)+' · '+
      (invite?say('结伴邀请','Pair request'):place(p))+'  K';
    if(chip.textContent!==v)chip.textContent=v;
    chip.dataset.invite=invite?'yes':'no';
  }
  function tick(dt){
    const live=online();
    if(live!==server){leave();server=live;}
    if(!local.active()&&timer!==null){clearInterval(timer);timer=null;if(chip)chip.hidden=true;}
    if(!live&&!local.active()&&!reading())return;
    if(local.active())local.tick(dt);
    const t=clock();
    if(t-lastUI<180)return;
    lastUI=t;
    if(live){
      for(const id of remoteWaves)if(!s.peers.get(id)?.wave)remoteWaves.delete(id);
      for(const id of remotePoints.keys())if(!target(s.peers.get(id)?.point))remotePoints.delete(id);
      if(!s.hidePeers)for(const [id,p] of s.peers){
        const point=target(p.point);
        if(point&&remotePoints.get(id)!==point){
          remotePoints.set(id,point);
          alert(name(p)+say(' 分享了地点。按 K 查看。',' shared a stop. Press K to view it.'),true);
        }
        if(p.wave&&!remoteWaves.has(id)){remoteWaves.add(id);notify('wave',p);}
      }
    }
    refresh();headsUp();
  }
  window.addEventListener('pagehide',leave);
  return {launcher,menu,tick,wave,leave};
}
