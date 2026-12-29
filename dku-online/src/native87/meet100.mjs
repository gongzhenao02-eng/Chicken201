import {approach} from './circuit83.mjs';

// Send bounded 20 Hz inputs through Pond, including while guiding. Never assign
// a scene, position, height, save marker or velocity from the activity UI.
export function meetings({s,j,link,steering,toast,save,canvas}){
 const params=new URL(location.href).searchParams,id=Number(params.get('meet'));
 const inert={start(){},tick:(dt,active,x,y)=>[x,y],disableSave:()=>false};
 if(!Number.isSafeInteger(id)||id<1)return inert;
 const path='/api/meet/'+id,back='/meet/?id='+id;
 const t=(zh,en)=>j.lang==='zh'?zh:en;
 const label=k=>s.ab?.stops[k]?.[j.lang==='zh'?'zh':'en']?.split(' · ')[0]||k;
 const style=document.createElement('style');
 style.textContent=`
 #meet100{position:fixed;z-index:32;left:50%;transform:translateX(-50%);top:max(54px,env(safe-area-inset-top));max-width:min(calc(100vw - 22px),525px);width:max-content;color:#f8f9ed;border:1px solid #d1f0e336;border-radius:19px;background:#0a2834f2;box-shadow:0 8px 26px #04162830;padding:7px 10px;font:500 13px/1.5 system-ui;overflow-wrap:anywhere}
 #meet100>*{display:flex;align-items:center;gap:5px;flex-wrap:wrap;justify-content:center}
 #meet100 strong{color:#a5eed8;font-weight:650}
 #meet100 button,#meet100 a{min-height:34px;display:inline-flex;align-items:center;background:#264956;color:white;text-decoration:none;box-sizing:border-box;border:0;padding:5px 10px;cursor:pointer;border-radius:11px;font:inherit;touch-action:manipulation}
 #meet100 button:first-of-type{background:#bfebd1;color:#083345}
 #meet100 button:hover,#meet100 a:hover{filter:brightness(1.17)}
 #meet100>div+div:not(:empty){margin-top:6px}
 #meet100 [hidden]{display:none}
 @media(max-height:480px){#meet100{top:7px;max-width:64vw}}
 @media(max-width:530px){#meet100{font-size:12px;top:63px}#meet100 button,#meet100 a{padding:5px 8px}}
 `;
 const panel=document.createElement('section');panel.id='meet100';panel.hidden=true;
 function make(tag,parent,text=''){const node=document.createElement(tag);parent.append(node);node.textContent=text;return node;}
 const meta=make('div',panel),headline=make('strong',meta),count=make('span',meta);
 const controls=make('div',panel),extras=make('div',panel),hint=make('div',panel);
 hint.setAttribute('aria-live','polite');
 let event,csrf,account,open=false,closed=false,connecting=false,guide=false,changed=false;
 let way=[],scene='',cursor=0,side='west',wantAtrium=true,target='',prior=0,stall=0,refresh=0,poll,version=0;
 let key='',until=0,pace=null,busy=false;
 const button=(text,fn,parent=controls)=>{
  const b=make('button',parent,text);b.type='button';b.onclick=async()=>{
   b.disabled=true;
   try{await fn();}catch{toast(t('操作未完成，请重试','Could not complete. Try again.'));await sync();}
   finally{b.disabled=false;}
  };return b;
 };
 function stop(){
  guide=false;s.meetIntent=null;way=[];
  if(pace!==null)s.stroll=pace;
  pace=null;target='';key='';
 }
 function exit(){
  closed=true;clearInterval(poll);stop();link.leave();panel.hidden=true;
  const url=new URL(location.href);url.searchParams.delete('meet');history.replaceState(null,'',url);
  save();
 }
 async function request(endpoint,body,method='POST'){
  const r=await fetch(endpoint,body?{method,headers:{'Content-Type':'application/json','X-CSRF-TOKEN':csrf},body:JSON.stringify(body)}:{cache:'no-store'});
  if(!r.ok)throw Object.assign(Error(),{status:r.status});
  return r.status===204?null:r.text().then(s=>s&&JSON.parse(s));
 }
 async function act(action,extra){
  if(busy)return;
  busy=true;
  try{
   const b={action,revision:event.revision,clientId:crypto.randomUUID(),...extra};
   if(action==='move'){
    const old=await request('/api/events/'+id);
    if(old.revision!==event.revision)throw Error();
    await request('/api/events/'+id,{...old,...b,reason:t('集合改到三楼窗边工位','Move to the third floor window desk')},'PUT');
   }else await request(path,b);
   await sync();
  }finally{busy=false;}
 }
 function paint(force=false){
  const live=link.detailed(),left=Math.max(0,Math.ceil((until-performance.now())/1000));
  const here=s.ab?.active()?s.ab.here():null;
  const z=here?(here.k<3?(here.k+1)+'F':here.k===3?'1F ↔ 2F':'2F ↔ 3F'):t('室外','Outside');
  const dest=event&&s.ab?.stops[event.stop];
  const lead=changed?t('已改址','Moved'):event?.arrived?t('已抵达','Here'):guide&&here&&target==='atrium'?t('经过中庭','Via atrium'):z;
  headline.textContent=dest?lead+' → AB '+(dest.k+1)+'F '+label(event.stop):t('在 AB 见','Meet in AB');
  count.textContent=(live?t('附近 ','Nearby ')+s.peers.size:'')+(left?' · '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'');
  const shared=event?.messages?.find(m=>m.resource_id);
  const next=[live,connecting,guide,side,open,!!left,changed,event?.ready,event?.readyCount,shared?.id,event?.eligible,event?.arrived,!!here,j.lang].join('|');
  if(!force&&key===next)return;
  key=next;controls.replaceChildren();extras.replaceChildren();
  if(live&&event?.eligible){
   button(guide?t('停止带路','Stop'):changed?t('按新地点带路','New route'):t('带路','Guide'),()=>guide?stop():begin());
   if(!here&&!guide)button(side==='west'?t('经西门','West gate'):t('经东门','East gate'),()=>{side=side==='west'?'east':'west';});
   button(t('挥手','Wave'),()=>link.wave());
   button(open?t('收起','Less'):t('互动','Discuss')+(shared?' •':''),()=>{open=!open;});
   if(open){
    if(!left){
     button((event.ready?'✓ ':'')+t('准备好了','Ready')+' '+event.readyCount,()=>act('ready',{ready:!event.ready}),extras);
     if(event.owner&&event.readyCount>=2&&event.ready)button(t('开始 5 分钟','Start 5 min'),()=>act('start',{seconds:300}),extras);
    }
    if(event.owner){
     button(t('分享 WLS 讲义','Share handouts'),()=>act('share',{meet_resource:'resource:wls-materials'}),extras);
     if(event.stop!=='desk')button(t('改到三楼工位','Move to 3F'),()=>act('move',{meet_stop:'desk'}),extras);
    }
    if(shared)button(t('收藏讲义','Save handout'),async()=>{
     await request('/api/meet/bookmark',{meet_resource:shared.resource_id,saved:true},'PUT');
     toast(t('已收藏，可在我的活动找回','Saved to My events'));
    },extras);
    button(t('返回单机','Solo'),exit,extras);
   }
  }else if(!connecting){
   if(!event||event.eligible)button(t('重新连接','Reconnect'),join);
   button(t('返回单机','Solo'),exit);
  }
  const a=make('a',controls,t('活动','Event'));a.href=back;a.rel='noopener noreferrer';a.target='_blank';
 }
 function route(){
  scene=s.scene;cursor=0;stall=0;prior=Infinity;way=[];
  if(s.ab.active()){
   const from=s.ab.here();
   if(from?.k!==0)wantAtrium=false;
   target=wantAtrium?'atrium':event.stop;
   way=s.ab.trip(s.ab.stops[target])?.points||[];
   if(way.length<2&&target==='atrium'&&event.stop!=='atrium'){wantAtrium=false;return route();}
  }else if(s.scene==='campus'){
   const d=s.ab.entries[side];
   const proxy=Object.create(s);
   if(s.terrain?.original)proxy.grids={...s.grids,campus:s.terrain.original};
   proxy.clear=(x,y)=>s.clear(x,y,'campus',true);
   way=approach(proxy,d.outside.x,d.outside.y)||[];
   if(way.length)way.push([d.trigger.x-d.dx*.75,d.trigger.y]);
  }
  if(!way.length){stop();toast(t('路线中断，请回到校园重试','No path. Return to campus and retry.'));}
 }
 function begin(){
  if(!link.detailed())return;
  changed=false;guide=true;pace=s.stroll;s.stroll=false;
  route();if(guide)s.meetIntent=intent;
  canvas.focus({preventScroll:true});
 }
 function intent(){
  if(!guide)return [0,0];
  if(scene!==s.scene)route();
  if(!guide)return [0,0];
  const indoor=s.ab.active();
  while(cursor<way.length){
   const [x,y]=way[cursor],u=x-s.x,v=y-s.y,d=Math.hypot(u,v);
   if(d<.012){cursor++;prior=Infinity;continue;}
   if(d<prior-.001){stall=0;prior=d;}
   if(++stall>22){stop();toast(t('前方有障碍，可重新带路','Obstacle ahead. Retry guidance.'));return [0,0];}
   const step=.05*(indoor?3.54*s.data.meterScale:s.data.motion.walk);
   const k=1/Math.max(d,step);
   if(indoor&&d>.4){steering.orbit.goal=Math.atan2(-u,-v);steering.orbit.pitch=.12;}
   return [u*k,v*k];
  }
  if(indoor&&target==='atrium'&&event.stop!=='atrium'){
   wantAtrium=false;route();return [0,0];
  }
  if(indoor)steering.orbit.goal=s.ab.stops[event.stop].yaw;
  stop();sync();return [0,0];
 }
 async function sync(){
  if(closed)return;
  const ticket=++version;
  try{
   const data=await request(path);
   if(ticket!==version||closed)return;
   const revision=event?.revision;
   event=data;until=data.until?performance.now()+Date.parse(data.until)-Date.parse(data.now):0;
   if(!data.eligible){
    stop();if(link.detailed())link.leave();
    hint.textContent=data.cancelled?t('活动已取消','Cancelled'):t('请检查报名、频道权限和结束时间','Check registration, channel and end time');
   }else{
    if(revision&&revision!==data.revision){stop();wantAtrium=false;changed=true;}
    hint.textContent=changed?t('集合点已更新，原路线已撤销','Location updated. Previous route cleared.'):
     data.messages?.[0]?.resource_id?t('已共享 WLS 资料，见活动讨论','WLS resource in event discussion'):'';
   }
   paint();
  }catch(e){
   if([401,403,404].includes(e.status)){event=null;stop();if(link.detailed())link.leave();}
   hint.textContent=t('请检查网络和登录状态','Check connection and login');paint();
  }
 }
 async function join(){
  if(connecting||closed)return;
  connecting=true;paint();
  try{
   const me=await request('/api/me');
   if(!me.id||account&&account!==me.id)throw Error();
   account=me.id;csrf=me.csrf;
   await sync();
   if(event?.eligible&&!closed&&await link.meet(id)){
    if(closed)return link.leave();
    hint.textContent='';wantAtrium=!s.ab.active();
   }else if(!event||event.eligible)throw Error();
  }catch{
   hint.textContent=t('请检查登录或刷新模型，也可返回单机','Sign in or refresh model. Solo is available.');
  }finally{connecting=false;paint();}
 }
 function start(){
  if(!panel.hidden||closed)return;
  document.head.append(style);document.body.append(panel);panel.hidden=false;
  poll=setInterval(()=>{if(!document.hidden&&!connecting&&!busy)sync();},2200);
  join();
 }
 function tick(dt,active,x,y){
  if(closed||panel.hidden)return [x,y];
  if(guide&&(!link.detailed()||x||y||s.travel.queued))stop();
  refresh-=dt;
  if(refresh<=0){paint();refresh=.15;}
  if(guide&&active)return intentPreview();
  return [x,y];
 }
 function intentPreview(){
  if(scene!==s.scene)route();
  const goal=way[cursor];if(!goal)return [0,0];
  const a=goal[0]-s.x,b=goal[1]-s.y,d=Math.max(1,Math.hypot(a,b));
  return [a/d,b/d];
 }
 return {start,tick,exit,disableSave:()=>connecting||link.detailed()};
}
