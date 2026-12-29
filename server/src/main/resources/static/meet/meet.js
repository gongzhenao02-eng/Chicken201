// The first request is just the account, catalogue and activity data. The game
// is a separate navigation. No client-side copies of private discussions.
const $=id=>document.getElementById(id), view=$('view'), dialog=$('dialog');
let en=(window.DKU112?.lang??localStorage.getItem('meet-language'))==='en',me={},event,detail,events=[],bookmarks=[],mine=false,clock=0,last='',toastTimer,serial=0;
const t=(cn,us)=>en?us:cn;
const query=new URL(location.href).searchParams;
const id=Number(query.get('id')),actionPath='/api/meet/'+id,apiEvent='/api/events/'+id;
const stops={room:['2F 临窗会议室','2F Window meeting room'],atrium:['1F 中庭','1F Central atrium'],wls:['2F WLS','2F WLS'],desk:['3F 窗边工位','3F Window desk']};
const resources={
 'resource:wls-writing':['WLS 写作辅导','WLS writing support','writing-coaching','写作教练与预约安排','Coaching and appointments'],
 'resource:wls-language':['WLS 语言与交流支持','Language & communication','writing-and-language-studio','口语与课堂表达练习','Speaking and presentation practice'],
 'resource:wls-materials':['WLS 写作与语言讲义','WLS writing handouts','home-2','实验报告、Word 排版与文书构思','Lab reports, Word formatting and application essays']
};
const title=k=>resources[k][+en], where=k=>stops[k]?.[+en]||'AB';
const time=a=>new Date(a).toLocaleString(en?'en-GB':'zh-CN',{timeZone:'Asia/Shanghai',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
const localDate=a=>new Date(+new Date(a)+28800000).toISOString().slice(0,16);
const newToken=()=>crypto.randomUUID();
const errorText=status=>({
 401:t('请重新登录','Sign in again'),403:t('请检查频道权限和报名状态','Check membership and registration'),
 404:t('活动不存在或仅对成员开放','Unavailable or members only'),
 409:t('状态已变化，请刷新后重试','Activity changed. Refresh to retry.'),
 400:t('请检查时间、名额与填写内容','Check times, capacity and fields')
})[status]||t('网络暂不可用，请稍后重试','Connection unavailable. Try again.');
function el(parent,tag,text='',cls=''){
 const node=document.createElement(tag);
 if(text)node.textContent=text;
 if(cls)node.className=cls;
 parent.append(node);return node;
}
const box=(p,cls='card')=>el(p,'div','',cls);
function link(p,text,href,cls='button'){
 const a=el(p,'a',text,cls);a.href=href;return a;
}
function notify(msg){
 clearTimeout(toastTimer);
 if(dialog.open){dialog.querySelector('.error').textContent=msg;return;}
 $('toast').textContent=msg;$('toast').hidden=false;
 toastTimer=setTimeout(()=>$('toast').hidden=true,3600);
}
async function run(btn,fn){
 if(btn.disabled)return;
 btn.disabled=true;
 try{await fn();}
 catch(e){
  if(e.status===401||e.status===403){
   const user=await request('/api/me').catch(()=>null);
   if(!user?.id){location.reload();return;}
  }
  notify(errorText(e.status));
  if(e.status===409&&!dialog.open&&id)await load().catch(()=>{});
 }finally{btn.disabled=false;}
}
function button(parent,text,fn,cls=''){
 const b=el(parent,'button',text,cls);b.type='button';b.onclick=()=>run(b,fn);return b;
}
function form(parent,fn){
 const f=el(parent,'form');f.onsubmit=e=>{
  e.preventDefault();run(f.querySelector('button[type=submit]'),()=>fn(Object.fromEntries(new FormData(f))));
 };return f;
}
function input(f,name,label,value='',type='text',required=true){
 const wrap=el(f,'label',label),field=el(wrap,type==='textarea'?'textarea':'input');
 if(type!=='textarea')field.type=type;
 field.name=name;field.value=value;field.required=required;return field;
}
function select(f,name,label,options,current){
 const wrap=el(f,'label',label),sel=el(wrap,'select');sel.name=name;
 for(const [value,title] of Object.entries(options))el(sel,'option',title).value=value;
 if(current!==undefined)sel.value=current;return sel;
}
function submit(f,title){const b=el(f,'button',title,'primary');b.type='submit';}
function modal(title){
 dialog.replaceChildren();el(dialog,'h2',title);
 const err=el(dialog,'p','','error');err.setAttribute('role','alert');
 if(!dialog.open)dialog.showModal();
}
function closeButton(f){button(f,t('关闭','Close'),()=>dialog.close());}
async function request(path,body,method='POST'){
 const args={cache:'no-store'};
 if(body){
  args.method=method;
  args.headers={'X-CSRF-TOKEN':me.csrf};
  if(body instanceof URLSearchParams)args.body=body;
  else{args.body=JSON.stringify(body);args.headers['Content-Type']='application/json';}
 }
 const r=await fetch(path,args);
 if(!r.ok)throw Object.assign(Error(),{status:r.status});
 const text=await r.text();
 return text?JSON.parse(text):null;
}
function login(){
 if(me.id){
  modal(me.profile.nickname);
  button(dialog,t('退出登录','Sign out'),async()=>{await request('/logout',{});location.reload();});closeButton(dialog);
  return;
 }
 modal(t('使用校园社区账号登录','Sign in with your community account'));
 const f=form(dialog,async data=>{await request('/login',new URLSearchParams(data));location.reload();});
 input(f,'username',t('用户名','Username')).autocomplete='username';
 input(f,'password',t('密码','Password'),'','password').autocomplete='current-password';
 submit(f,t('登录','Sign in'));closeButton(f);
}
function signed(fn){return ()=>me.id?fn():login();}
function navigation(){
 const nav=$('nav');nav.replaceChildren();
 link(nav,'DKU ONLINE','/meet/','');
 link(nav,t('我的活动','My events'),'/meet/?mine=1','');
 button(nav,en?'中文':'English',()=>{
  const next=en?'zh':'en';
  try{localStorage.setItem('meet-language',next);}catch{}
  if(window.DKU112)window.DKU112.choose(next);else location.reload();
 });
 button(nav,me.id?me.profile.nickname.slice(0,9):t('登录','Sign in'),login);
 const foot=$('footer');foot.replaceChildren();
 link(foot,t('返回水庭手记','Campus journal'),'/', 'text');
 link(foot,t('频道与社区','Channels & community'),'/#channels','text');
 link(foot,t('活动日历','Event calendar'),'/#events','text');
 link(foot,t('校园公告','Campus notices'),'/#notices','text');
}
function tag(parent,student=false){
 el(parent,'span',student?t('学生组织','Student-led'):t('官方资源','Official resource'),'tag'+(student?' student':''));
}
function resource(parent,key,standalone=true){
 const ref=resources[key];if(!ref)return;
 const card=box(parent,standalone?'card':'thread');
 const row=box(card,'between');tag(row);
 el(row,'small','WLS · DKU LCC');
 el(card,'h3',title(key));
 el(card,'p',ref[en?4:3],'muted');
 const actions=box(card,'row');
 const a=link(actions,t('在官网打开 ↗','Open source ↗'),'https://lcc.dukekunshan.edu.cn/'+ref[2]+'/');
 a.target='_blank';a.rel='noopener noreferrer';
 const saved=bookmarks.includes(key);
 button(actions,saved?t('已收藏 ✓','Saved ✓'):t('收藏资料','Save resource'),signed(async()=>{
  await request('/api/meet/bookmark',{meet_resource:key,saved:!saved},'PUT');
  bookmarks=saved?bookmarks.filter(k=>k!==key):[...bookmarks,key];
  if(id)renderDetail();else results();
 }));
}
function state(label){
 return ({IN:t('已报名','Registered'),WAIT:t('候补中','Waitlisted'),LEFT:t('已退出','Withdrawn'),CANCELLED:t('已取消','Cancelled')})[label];
}
function card(parent,e){
 const c=box(parent),head=box(c,'between');tag(head,true);
 el(head,'small',e.cancelled?state('CANCELLED'):state(e.state)||e.organizer);
 el(c,'h3',e.title);
 el(c,'p',time(e.starts_at)+' · AB '+where(e.meet_stop));
 if(e.confirmed_revision&&e.confirmed_revision<e.revision&&!e.cancelled)el(c,'p',t('安排已更新，请确认','New details to confirm'),'status');
 link(c,t('查看活动','View event'),'/meet/?id='+e.id,'button primary');
}
const norm=text=>text.toLowerCase().replace(/[\s·-]/g,'');
function results(){
 const q=norm($('search').value);
 const all=!!q&&['wls','论文写作','论文','写作','写作互助','essay','writing','paper','commoncore','讲义','language','handouts'].some(alias=>alias.includes(q)||q.includes(alias));
 const left=$('resources'),right=$('events');left.replaceChildren();right.replaceChildren();
 const filtered=events.filter(e=>!q||all||norm(e.title+e.organizer+where(e.meet_stop)).includes(q));
 el(left,'h2',mine?t('收藏的资料','Saved resources'):t('WLS 官方资源','Official WLS resources'));
 const keys=Object.keys(resources).filter(k=>(!mine||bookmarks.includes(k))&&(!q||all||norm(resources[k].join('')).includes(q)));
 keys.forEach(k=>resource(left,k));
 if(!keys.length)el(left,'p',t('暂无匹配资料','No matching resources'),'card');
 el(right,'h2',mine?t('我的活动','My events'):t('同学组织的活动','Student-led events'));
 filtered.forEach(e=>card(right,e));
 if(!filtered.length)el(right,'p',me.id?t('还没有匹配的活动。可换一个关键词。','No matching events. Try another search.'):t('登录后查看所在频道的活动。','Sign in to see your channel events.'),'card');
}
function home(){
 view.replaceChildren();
 const hero=box(view,'hero');el(hero,'small',t('DKU ONLINE   /   学术楼','DKU ONLINE   /   ACADEMIC BUILDING'));
 el(hero,'h1',mine?t('我的活动','My events'):t('在 AB 见','Meet in AB'));
 el(hero,'p',t('查找写作资源，约同学到游戏里的学术楼讨论。','Find writing help and meet classmates in the virtual Academic Building.'));
 const search=el(hero,'input');search.id='search';search.type='search';
 search.placeholder=t('搜索论文写作、WLS 或活动名','Search writing, WLS or events');
 search.setAttribute('aria-label',search.placeholder);
 search.oninput=e=>{if(!e.isComposing)results();};search.oncompositionend=results;
 if(me.profile?.organizes)button(box(hero,'actions'),t('发起互助活动','Host a study session'),()=>editor(), 'primary');
 else if(!me.id)button(box(hero,'actions'),t('登录看频道活动','Sign in for channel events'),login);
 const grid=box(view,'grid');box(grid,'').id='resources';box(grid,'').id='events';
 results();
}
function gateInfo(){
 return {place_id:'place:academic-building',place:'Academic Building',gate_id:'door:academic-building-west-fo8vj0',gate:'学术楼西门'};
}
const choices=Object.fromEntries(Object.keys(stops).map(k=>[k,where(k)]));
const docs=Object.fromEntries(Object.keys(resources).map(k=>[k,title(k)]));
async function editor(existing=null,cancel=false){
 const channels=(await request('/api/channels')).filter(c=>!c.archived&&c.owner_id===me.id);
 if(!channels.length){notify(t('需要频道主权限','Channel owner required'));return;}
 modal(cancel?t('取消活动','Cancel session'):existing?t('更正活动','Edit session'):t('发起学生互助','Host a student session'));
 const clientId=newToken();
 const f=form(dialog,async data=>{
  const channel=channels.find(c=>c.id===Number(data.channel_id));
  if(!existing&&!channel.public_read&&data.scope==='public'){notify(t('请选择仅限成员','Choose members only'));return;}
  const payload=cancel?{...existing,reason:data.reason,cancelled:true}:{...(existing||gateInfo()),
   ...data,channel_id:channel.id,organizer:channel.name,participation:t('游戏内学生交流','In-game student discussion'),
   mode_name:'LIMITED',members_only:data.scope!=='public',waitlist:data.wait==='yes',capacity:Number(data.capacity),
   starts_at:data.starts_at+':00+08:00',ends_at:data.ends_at+':00+08:00',deadline:data.deadline?data.deadline+':00+08:00':''};
  const row=await request(existing?apiEvent:'/api/events',{...payload,clientId},existing?'PUT':'POST');
  location.assign('/meet/?id='+row.id);
 });
 if(!cancel){
  if(!existing)input(f,'title',t('活动名称','Title')).maxLength=120;
  select(f,'channel_id',t('频道','Channel'),Object.fromEntries(channels.map(c=>[c.id,c.name])),existing?.channel_id);
  select(f,'scope',t('受众','Audience'),{members:t('仅限频道成员','Members only'),public:t('公开可见，集合限成员','Public listing, members meet')},existing&&!existing.members_only?'public':'members');
  if(existing)for(const key of ['scope','channel_id']){
   const sel=f.elements[key];sel.disabled=true;input(f,key,'',sel.value,'hidden');
  }
  select(f,'meet_stop',t('游戏内集合点','In-game location'),choices,existing?.meet_stop);
  select(f,'meet_resource',t('关联资料','Related resource'),docs,existing?.meet_resource);
  const now=Date.parse(me.now);
  for(const [key,cn,us,delay] of [['starts_at','开始','Start',0],['ends_at','结束','End',60],['deadline','报名截止（选填）','Deadline (optional)',null]]){
   const current=existing?.[key];
   input(f,key,t(cn,us)+' · Asia/Shanghai',current?localDate(current):delay===null?'':localDate(now+delay*60000),'datetime-local',delay!==null);
  }
  const n=input(f,'capacity',t('名额（不含组织者）','Seats excluding host'),existing?.capacity||8,'number');n.min=1;n.max=29;
  select(f,'wait',t('候补','Waitlist'),{yes:t('开放','Open'),no:t('关闭','Closed')},existing&&!existing.waitlist?'no':'yes');
 }
 if(existing)input(f,'reason',t('变更原因','Reason for change')).maxLength=500;
 el(f,'p',t('仅供游戏内交流。此操作不产生教室预约。','For in-game discussion only. This does not book a real room.'),'muted');
 submit(f,cancel?t('确认取消活动','Confirm cancellation'):existing?t('发布更正','Publish update'):t('发布活动','Publish session'));
 closeButton(f);dialog.scrollTop=0;
}
function calendar(){
 const stamp=d=>new Date(d).toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z');
 const clean=s=>s.replace(/\\/g,'\\\\').replace(/[;,]/g,c=>'\\'+c).replace(/[\n\r]+/g,'\\n');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//DKU Online//Meet//EN','BEGIN:VEVENT',
  'UID:meet-'+id+'@dku-online.local','SEQUENCE:'+detail.revision,'DTSTAMP:'+stamp(Date.now()),
  'DTSTART:'+stamp(event.starts_at),'DTEND:'+stamp(event.ends_at),'SUMMARY:'+clean(event.title),
  'LOCATION:DKU Online AB '+clean(where(event.meet_stop)),'URL:'+location.origin+'/meet/?id='+id,
  'END:VEVENT','END:VCALENDAR',''];
 const uri=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'}));
 const a=document.createElement('a');a.href=uri;a.download='AB-'+id+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(uri),2000);
}
async function action(action,extra={},enrol=false){
 await request(enrol?apiEvent+'/enrol':actionPath,{action,clientId:newToken(),revision:event.revision,...extra});
 if(action==='post'&&view.querySelector('textarea'))view.querySelector('textarea').value='';
 await load();
}
async function signup(){
 await action('join',{},true);
 notify(event.seat==='IN'?t('报名成功','Registered'):t('已加入候补','Added to waitlist'));
}
function renderDetail(){
 const draft=view.querySelector('textarea')?.value||'';
 view.replaceChildren();
 const hero=box(view,'hero');el(hero,'small',t('学生组织   /   游戏内互助','STUDENT-LED  /  IN-GAME SESSION'));
 el(hero,'h1',event.title);
 el(hero,'p',time(event.starts_at)+' – '+time(event.ends_at)+' · Asia/Shanghai');
 el(hero,'p','AB · '+where(detail.stop)+'  /  '+event.organizer);
 const actions=box(hero,'actions');
 if(detail.eligible){
  const go=link(actions,t('去集合','Meet in AB'),'/native/?meet='+id,'button primary');
  const lite=link(actions,t('低画质集合','Meet in low quality'),'/native/?meet='+id+'&safe=1');
  for(const entry of [go,lite])entry.addEventListener('click',()=>{
   // Match the language in which the visitor selected Meet. Preserve an
   // existing multilingual choice on a shared machine.
   try{if(!localStorage.getItem('wj.lang'))localStorage.setItem('wj.lang',en?'en':'zh');}catch{}
  });
 }
 const attending=['WAIT','IN'].includes(event.seat),finished=event.ended||event.cancelled;
 if(!detail.owner&&!finished){
  if(!attending)button(actions,t('报名','Register'),signed(signup),'primary');
  else if(detail.confirmed<event.revision)button(actions,t('确认变更','Confirm changes'),()=>action('confirm',{},true),'primary');
 }
 button(actions,event.saved?t('已收藏 ✓','Saved ✓'):t('收藏活动','Save event'),signed(async()=>{
  await request(apiEvent+'/save',{saved:!event.saved},'PUT');await load();
 }));
 if(!event.cancelled)button(actions,t('添加到日历','Calendar'),calendar);
 if(event.cancelled)el(view,'p',t('活动已取消，集合已关闭。','Cancelled. Room closed.'),'status');
 else if(event.ended)el(view,'p',t('活动已结束，可在下方回顾讨论。','Ended. Review the thread below.'),'status');
 else if(event.history.length)el(view,'p',t('活动更正 · ','Update · ')+event.history[0].reason+' → '+where(detail.stop),'status');
 const grid=box(view,'grid'),left=box(grid,''),right=box(grid,'');
 el(left,'h2',t('参加信息','Participation'));
 const details=box(left);
 const row=box(details,'between');tag(row,true);
 el(row,'strong',detail.owner?t('组织者','Host'):state(event.seat)||t('未报名','Not registered'));
 el(details,'p',event.capacity+t(' 个名额 · ',' seats · ')+(event.waitlist?t('可候补','Waitlist open'):t('无候补','No waitlist')));
 if(event.deadline)el(details,'p',t('截止 ','Deadline ')+time(event.deadline));
 el(details,'p',t('集合仅对已报名且可发言的频道成员开放。地点仅供游戏使用，不代表预约或考勤。','Meetings require active channel membership and registration. Virtual locations only, no booking or attendance.'),'muted');
 const manage=box(details,'row');
 if(attending&&!finished)button(manage,t('退出报名','Withdraw'),()=>action('leave',{},true),'danger');
 if(detail.owner&&!finished){
  button(manage,t('更正地点或时间','Change venue or time'),()=>editor(event));
  button(manage,t('取消活动','Cancel event'),()=>editor(event,true),'danger');
 }
 button(manage,t('复制活动链接','Copy link'),async()=>{
  const url=location.origin+'/meet/?id='+id;
  try{await navigator.clipboard.writeText(url);notify(t('链接已复制','Link copied'));}
  catch{modal(t('分享活动','Share link'));input(dialog,'url',t('活动链接','Link'),url).select();closeButton(dialog);}
 });
 el(left,'h2',t('关联资源','Related resource'));resource(left,event.meet_resource);
 el(right,'h2',t('活动讨论','Discussion'));
 if(!detail.thread){
  el(right,'p',t('报名成功的频道成员可在此查看讲义和留言。','Registered members can access the shared materials and thread.'),'card');
  return;
 }
 if(detail.eligible){
  const panel=box(right);
  const row=box(panel,'between');
  el(row,'strong',detail.readyCount+t(' 人准备好了',' ready'));
  el(row,'span').id='clock';tick();
  const actions=box(panel,'row');
  button(actions,detail.ready?t('取消准备','Not ready'):t('准备好了','Ready'),()=>action('ready',{ready:!detail.ready}),'primary');
  if(detail.owner&&detail.readyCount>=2&&detail.ready&&clock<=Date.now())
   button(actions,t('开始 5 分钟','Start 5 min'),()=>action('start',{seconds:300}));
  if(detail.owner){
   const f=form(panel,d=>action('share',d));select(f,'meet_resource',t('选择要分享的资料','Choose material'),docs,'resource:wls-materials');
   submit(f,t('分享给参加者','Share with participants'));
  }
 }
 const thread=box(right);
 const post=form(thread,d=>action('post',d));
 const body=input(post,'body',t('给同组同学留言','Send a message to participants'),draft,'textarea');body.maxLength=800;
 submit(post,t('发布留言','Post'));
 for(const m of detail.messages){
  const msg=box(thread,'thread');
  el(msg,'small',m.nickname+' · '+time(m.created_at));
  if(m.body)el(msg,'p',m.body);
  if(m.resource_id)resource(msg,m.resource_id,false);
 }
}
function tick(){
 if(!$('clock'))return;
 const n=Math.max(0,Math.ceil((clock-Date.now())/1000));
 $('clock').textContent=n?Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):'';
}
async function load(poll=false){
 const start=++serial;
 const data=id?await request(actionPath):null;
 const key=data&&[data.revision,data.readyCount,data.ready,data.eligible,data.thread,data.until,data.messages?.[0]?.id,data.confirmed].join(':');
 if(poll&&(last===key||view.querySelector('textarea')?.value||dialog.open))return;
 const [list,row]=await Promise.all([request('/api/meet?mine='+mine),id?request(apiEvent):null]);
 if(serial!==start)return;
 events=list.events;bookmarks=list.bookmarks;
 if(id){
  event=row;detail=data;last=key;
  clock=data.until?Date.now()+Date.parse(data.until)-Date.parse(data.now):0;
  renderDetail();
 }else home();
}
function failed(e){
 view.replaceChildren();
 const p=box(view);el(p,'h2',errorText(e.status));
 if(!me.id)button(p,t('登录','Sign in'),login,'primary');
 button(p,t('刷新','Refresh'),()=>location.reload());
 link(p,t('返回活动列表','All sessions'),'/meet/');
}
async function boot(){
 document.documentElement.lang=en?'en':'zh-CN';
 document.title=t('在 AB 见','Meet in AB')+' · DKU Online';
 mine=query.has('mine');
 try{
  me=await request('/api/me');navigation();
  if(mine&&!me.id){failed({status:401});login();return;}
  await load();
  if(id){
   setInterval(tick,500);
   setInterval(async()=>{
    if(document.hidden||dialog.open)return;
    try{await load(true);}
    catch(e){if([401,403,404].includes(e.status))failed(e);else notify(errorText(e.status));}
   },3200);
  }
 }catch(e){navigation();failed(e);}
}
boot();
