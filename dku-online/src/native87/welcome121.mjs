import {project121} from './welcome121-watch.mjs';
import {stops121 as stops} from './welcome121-content.mjs';
import {photo121,plate121} from './welcome121-art.mjs';
import {lake121} from './welcome121-signal.mjs';
import {lamps121} from './welcome121-lamps.mjs';
import {read121,persist121,stage121,count121,logs121,oldest121,sequence121,prefix121} from './welcome121-journal.mjs';
import {reel121,shot121} from './welcome121-entry.mjs';
import {route121} from './welcome121-route.mjs';
import {style121} from './welcome121-style.mjs';

const titles=[
 ['隔窗见鬼','Ghosts in the windows'],['十二则校园夜谈','Twelve campus stories'],['空位的行程','A route for an empty space'],
 ['八栋楼的旁证','Eight corroborating accounts'],['站不到的地方','Where no one can stand'],['在湖面上回信','Write back on the lake'],
 ['版主可见','Moderators only'],['欢迎回来','Welcome back']
];
const num=n=>String(n).padStart(2,'0');
const index=id=>stops.findIndex(t=>t.id===id);
const own=(v,i)=>!!(v.sites&(1<<i));
function add(p,type,cls='',text=''){
 const n=document.createElement(type);if(cls)n.className=cls;if(text)n.textContent=text;p.append(n);return n;
}
function img(p,url,alt){const el=add(p,'img','w-image');el.alt=alt;el.src=url;return el;}
function button(p,key,label,fn,cls=''){
 const n=add(p,'button','w-btn '+cls,label);n.dataset.w=key;n.type='button';
 n.onclick=()=>{if(n.isConnected&&!n.disabled)fn(n);};return n;
}
export function welcome121(host){
 const {j,say,show,body,save,toast,desk=false}=host;
 const route=desk?null:route121(host),projector=desk?null:project121(host);
 if(!document.getElementById('style121'))add(document.head,'style','',style121).id='style121';
 const L=pair=>say(...pair),title=()=>say('迎新 · 校园夜谈','Orientation · Night forum');
 let root,cleanup,owner,v,picked='',active=false,lastId='',seenAt=0,stamp='',hud;
 const text=(s,p=root)=>add(p,'p','w-text',s),note=(s,p=root)=>add(p,'p','w-note',s);
 const sub=(s,p=root)=>add(p,'h3','w-sub',s),quote=s=>add(root,'p','w-quote w-fade',s);
 const tag=(s,p=root)=>add(p,'span','w-tag',s),line=()=>add(root,'div','w-line'),grid=()=>add(root,'div','w-grid');
 const call=(key,name,fn,p=root)=>button(p,key,name,fn,'w-cta');
 const solved=()=>count121(v.sites);
 const ticks=()=>[num(solved())+'/20',num(count121(v.shots))+'/07'].join('    ·    ');
 const read=()=>read121(j.progress);
 function dispose(){const fn=cleanup;cleanup=null;fn?.();active=false;}
 function change(obj){
  if(owner!==j.progress||!active||!root?.isConnected)return false;
  const next={...v,...obj};
  if(!persist121(owner,next,save)){
   const error=say('手记无法写入，上一处进度已保留。请检查存储空间或退出只读模式后重试。','Journal unavailable. Previous progress retained. Check storage or leave read-only mode and retry.');
   if(!root.querySelector('[role=alert]')){const p=quote(error);p.setAttribute('role','alert');button(root,'retry',say('返回上个存档点','Return to last save'),home);}
   toast(error);return false;
  }
  v=next;return true;
 }
 function screen(name,chapter,heading,back=home){
  dispose();active=true;root.replaceChildren();root.dataset.screen=name;
  const parent=body.closest('dialog');if(parent)parent.scrollTop=0;
  body.scrollTop=0;if(desk)window.scrollTo(0,0);
  const top=add(root,'div','w-nav');
  if(back)button(top,'back',back===home?say('‹  夜谈目录','‹  Index'):say('‹  返回','‹  Back'),back,'w-small');
  tag(chapter,top);tag(ticks(),top);
  if(heading){const h=add(root,'h2','w-title',heading);h.tabIndex=-1;h.focus({preventScroll:true});}
 }
 function card(p,id,kicker,name,desc,fn,photo){
  const b=button(p,id,'',fn,'w-card');if(photo)img(b,photo,'');
  tag(kicker,b);sub(name,b);if(desc)note(desc,b);return b;
 }
 function open(id=''){picked=id;show('welcome121');}
 function offer(){
  const a=read();button(body,'offer','◌   '+title()+'  ·  '+L(titles[stage121(a)])+'   →',()=>open(),'row').className='row';
 }
 function render(){
  dispose();
  if(hud)hud.hidden=true;
  lastId='';seenAt=0;
  owner=j.progress;v=read();root=add(body,'div');root.id='w121';
  const id=picked;picked='';
  if(id==='lake'&&stage121(v)===5)lake();else if(id&&index(id)>=0&&stage121(v)>=1)site(index(id));else home();
 }
 function frame(visible){
  if(desk)return;
  if(!visible||j.quiet||!host.allowed()){if(hud)hud.hidden=true;lastId='';return;}
  const now=performance.now();if(now<seenAt)return;seenAt=now+240;
  const id=route.here(),key=id+'/'+j.lang+'/'+j.progress.length+'/'+j.progress.find(x=>x.startsWith(prefix121));
  if(key===stamp&&lastId===id&&hud&&!hud.hidden)return;
  stamp=key;lastId=id;
  if(!id){if(hud)hud.hidden=true;return;}
  const state=read(),i=index(id),stage=stage121(state);
  if(i<0||(!stage&&!['gate','lib','F'].includes(id))||(i>=12&&stage>0&&stage<3)||
   (own(state,i)&&(!state.end||state.again&(1<<i))&&!(stage===5&&id==='lake'))){
   if(hud)hud.hidden=true;return;
  }
  if(!hud)hud=button(document.body,'here','',()=>{if(route.here()===lastId&&host.allowed())open(lastId);},'w-hud121');
  hud.hidden=false;
  hud.textContent='◌   '+say('迎新','Orientation')+'   /   '+(stage===5&&id==='lake'?L(titles[5]):!stage?L(titles[0]):L(stops[i].title))+'   ›';
 }
 function launch(i){
  if(i===0)return guides();
  if(i===1||i===3)return list(i===3);
  if(i===2)return sort();
  if(i===4)return survey();
  if(i===5)return lake();
  if(i===6)return log();
  return epilogue();
 }
 function home(){
  const st=stage121(v);
  screen('index',say('Web118    /    校园夜谈    /    剧情存档','Web118    /    NIGHT FORUM    /    FICTION'),say('迎新','Orientation'),null);
  const banner=add(root,'div','w-scene');const hero=add(banner,'img');hero.alt='';hero.src=shot121(st===0?2:st%7);
  add(banner,'strong','',say('欢迎回来。','Welcome back.'));
  text(!st?say('22:00，F 栋和图书馆同时有人发帖。两边都说，自己终于拍到了对面的鬼。','At 22:00 two posts arrive, one from Hall F and one from the library. Both claim to have caught the ghost across the way on camera.'):
   st===7?say('迎新队又在排班。现在回去，有些人会多说一句。','The welcome team is making a new roster. Go back. Some people have more to say.'):
   say('手记夹着一张旧迎新单。每查清一处，就有一块空白可以填上。','There is an old orientation sheet in your journal. Each finding fills another blank.'));
  const meter=add(root,'div','w-strip');add(meter,'i').style.width=(100*(solved()+count121(v.shots)+count121(v.faces&3)+v.sorted+Number(!!v.signal)+v.logs+Number(!!v.end))/40)+'%';
  const row=line();
  call('continue',(st===7?say('再看结尾','View the ending'):say('进入','Open')+'   '+num(st+1)+'   /   '+L(titles[st]))+'   →',()=>launch(st),row);
  if(st===7)button(row,'returns',say('重访校园','Revisit')+'  '+count121(v.again)+'/20',()=>list(false));
  if(st>0){
   const group=grid();
   for(let i=0;i<Math.min(st,7);i++)card(group,'chapter'+i,'✓   '+num(i+1),L(titles[i]),i===0&&!(v.faces&4)?say('还有一条迟到的回复','One late reply remains'):i===3&&v.end?say('八封回信','Eight replies'):'',()=>launch(i));
  }
  note(say('剧情论坛 · 仅供游戏内阅读。任意时间都能调查，退出保留已完成的步骤。','Fictional forum. Investigate at any hour. Completed steps are saved.'));
  if(!desk&&typeof BroadcastChannel==='function'&&host.s.scene==='campus'){
   const more=add(root,'details');add(more,'summary','w-note',say('志愿者值班   /   本机双窗放映','Volunteer   /   Local projection'));
   note(say('自愿将本窗口的室外 3D 画面放到同一浏览器、同一来源的开场页。仅在两个窗口都可见时放映，不传手记、聊天或桌面。离开室外或按顶部停止按钮即结束。','Opt in to show this outdoor 3D view on a title screen in another visible window of this browser and origin. No desktop, chat or journal. Enter a building or press Stop to end.'),more);
   button(more,'project',projector.running()?say('停止放映','Stop'):say('开始本机放映','Start local projection'),()=>{
    if(projector.running()){projector.off();home();return;}
    if(!host.allowed()){note(say('等待校园载入后，在单人漫游中重试。','Wait for solo exploration to load, then try again.'),more);return;}
    projector.on();host.stop();
   });
  }
  if(!desk)note(say('漫游时按 L 可打开手记。也可以从平板的「发现」或任务列表进入。','Press L while roaming, or use Explore on the tablet or the missions list.'));
 }
 function guides(){
  screen('guides','01   /   22:00',L(titles[0]));
  text(say('两条帖子的发布时间相同。点开一篇，在窗口照着试一次。再换到对面。','Both posts have the same timestamp. Try one set of instructions at the window, then cross over.'));
  const g=grid();
  for(const [i,side] of ['F','LIB'].entries()){
   card(g,'guide'+side,'22:00    ·    '+side+((v.faces&(1<<i))?'    ✓':''),
    i?say('图书馆三楼','Library, third floor'):say('F 栋红窗','The red window in Hall F'),
    i?say('“看见两次闪光以后，把对面的空椅子拉开。”','“After two flashes, pull out the empty chair.”'):say('“关灯以后立刻离开。别留在窗前。”','“Leave when the light goes out. Don’t stay at the window.”'),
    ()=>lamp(side,i),photo121(i?'lib':'F',0));
  }
  if((v.faces&3)===3){
   quote(say('我把两段时间轴叠起来。她说鬼站起来的那一秒，我的椅脚在响。我说鬼离开的那一秒，她把手电塞回了口袋。','I overlay the timelines. The second she saw the ghost stand, my chair scraped. The second I saw the ghost leave, she pocketed her flashlight.'));
   text(say('发帖人互相道了歉。六分钟后，第三个人跟帖。','The two posters apologized to each other. Six minutes later, a third person replied.'));
   quote(say('“那你们两个都走了以后，谁还在替我扶门？”','“Then after you both left, who was still holding the door for me?”'));
   call('public',say('读同一晚的十二篇帖子  →','Read twelve posts from that night  →'),()=>list(false));
  }
  if(v.faces&4)note(say('补记 · 对岸有人举过手。我在另一篇攻略里找到了自己的动作。','Addendum · Someone waved across the way. I found my own gestures in the other guide.'));
 }
 function lamp(side,i){
  screen('lamp','01    /    '+side,'',guides);
  cleanup=lamps121(add(root,'div'),{say,side,back:guides,done:waved=>{
   if(change({faces:v.faces|(1<<i)|(waved?4:0)}))guides();
  }});
 }
 function list(halls){
  const first=halls?12:0,last=halls?20:12;
  const amount=stops.slice(first,last).filter((_,n)=>own(v,n+first)).length;
  const chap=halls?3:1;
  screen(halls?'halls':'posts',num(chap+1)+'    /    '+amount+' · '+(last-first),L(titles[chap]));
  if(v.end){
   text(say('翻开旧帖，再听一次当事人的说法。','Open an old post to hear the witness again.'));
   button(root,'other',halls?say('回到公共地点','Public places'):say('去八栋宿舍','Residence halls'),()=>list(!halls));
  }else if(amount===last-first){
   call('advance',L(titles[chap+1])+'   →',()=>launch(chap+1));
  }else text(halls?say('把六张照片送回宿舍。八位值班的人，都在替同一个人留位置。','Return the six prints to the halls. Eight people have been saving a place for the same person.'):
   say('按任意次序查证。每篇帖子附有三格现场底片，检查细节后再回答。','Investigate in any order. Examine three frames from each location before answering.'));
  const g=grid();
  for(let i=first;i<last;i++){
   const t=stops[i],got=own(v,i),again=v.again&(1<<i);
   card(g,'site'+t.id,(got?'✓  ':num(i+1)+'   ')+L(t.place),L(t.title),
    got?(v.end?(again?'✓   ': '◌   ')+say('回访','Return visit'):L(t.token)):L(t.rumor),()=>site(i));
  }
 }
 function site(i,inspect=false){
  const t=stops[i],got=own(v,i),here=route?.here()===t.id,back=()=>list(i>=12);
  if(i>=12&&stage121(v)<3)return home();
  screen('site',num(i+1)+'  /  '+L(t.place),L(t.title),back);
  if(t.id==='lake'&&stage121(v)===5)call('lake',L(titles[5])+'   →',lake);
  quote(L(t.rumor));
  if(!got&&!here&&!desk&&!inspect){
   text(say('这篇帖子附了一个地点。到现场后，点画面上方的「迎新」，或在这里调阅底片。','The post has a location. Go there and tap Orientation at the top of the scene, or inspect the plates here.'));
   const row=line();
   call('travel',say('前往现场','Go there')+'   ↗',()=>{
    if(hud)hud.hidden=true;lastId='';seenAt=0;
    if(!route.go(t.id)){
     const msg=say('暂时不能转场。请等待校园加载完成并结束当前活动，或直接查看底片。','Travel unavailable. Wait for loading and finish any activity, or inspect the plates here.');
     if(!root.querySelector('[role=status]'))note(msg).setAttribute('role','status');
    }
   },row);
   button(row,'inspect',say('调阅现场底片','View field plates'),()=>site(i,true));
   img(root,photo121(t.id,0),L(t.place));return;
  }
  text(L(t.scene));
  const frame=add(root,'div'),replies=add(root,'div');
  const ask=()=>{
   replies.replaceChildren();sub(L(t.question),replies);
   const hint=note('',replies);hint.setAttribute('role','status');
   const answers=add(replies,'div','w-grid');
   t.options.forEach((opt,n)=>button(answers,'answer'+n,L(opt),b=>{
    if(n!==t.correct){b.disabled=true;hint.textContent=L(t.hint);return;}
    if(change({sites:v.sites|1<<i})){
     site(i);root.querySelector('.w-result')?.scrollIntoView({block:'nearest'});
    }
   }));
  };
  cleanup=plate121(frame,{id:t.id,say,revealed:got,done:ask});
  if(!got){
   note(say('把底片看到第三格，问题会出现在下方。','Inspect the third frame for the question.'),replies);return;
  }
  sub('✓    '+L(t.token)).classList.add('w-result');
  text(L(t.finding));
  if(v.end){
   if(!(v.again&(1<<i)))change({again:v.again|1<<i});
   tag(say('后来    /    回访','LATER    /    RETURN VISIT'));quote(L(t.after));
  }
  const row=line(),first=i>=12?12:0,n=i>=12?8:12;
  const next=Array.from({length:n},(_,k)=>first+((i-first+1+k)%n)).find(idx=>v.end?!(v.again&(1<<idx)):!own(v,idx));
  if(next!==undefined)call('next',L(stops[next].place)+'   →',()=>site(next),row);
  else if(!v.end)call('advance',L(titles[i>=12?4:2])+'   →',()=>launch(i>=12?4:2),row);
  else if(v.again!==0xfffff)call('other',say('换一组回访','Other return visits'),()=>list(i<12),row);
  else call('finish',L(titles[7])+'   →',epilogue,row);
  button(row,'list',say('回到帖子列表','All posts'),back);
 }
 function sort(replay=false){
  screen('sort','03    /    IB',L(titles[2]));
  text(say('摄影社把六张连拍寄了过来。底片上没有日期，只有东西在换手。照着照片背面的铅笔字，按先后顺序把它们排好。','The photography club mailed six undated prints. Follow the objects that change hands, using the pencil marks on the backs. Select the prints in order.'));
  const stack=add(root,'div','w-line'),clue=note('');clue.setAttribute('role','status');
  const g=grid(),thumbs=[];
  let n=0;
  function put(i){
   const [id,z,e]=sequence121[i];
   if(i!==n){clue.textContent=say('接不上。看看哪一样东西刚从上一张照片传过来。','That does not follow. Which object just changed hands?');return;}
   if(n===5&&!v.sorted&&!change({sorted:1}))return;
   tag(num(i+1)+' · '+say(z,e),stack);thumbs[i].disabled=true;thumbs[i].hidden=true;n++;
   clue.textContent=n===6?'':say('下一张接过了什么？','What appears in the next shot?');
   if(n===6){
    g.replaceChildren();g.hidden=true;const row=grid();
    for(const [sid,z1,e1] of sequence121)img(row,photo121(sid),say(z1,e1));
    quote(say('接行李、让路、扶门、拉椅子、挪餐盘、撑伞。每一张照片里都有人在接待新生。六张照片里，一次也没拍到新生。','Take the case, make way, hold the door, offer a chair, slide a tray aside, share an umbrella. Everyone is welcoming a new student. In six pictures the student never appears.'));
    text(say('最后一张背后有八个收件地址。第一封信的邮戳比注册日期早。','Eight return addresses on the last print. The first postmark predates registration.'));
    const r=line();call('advance',L(titles[3])+'    →',()=>list(true),r);
    button(r,'repeat',say('重排一次','Rearrange'),()=>sort(true));
   }
  }
  for(const i of [3,1,5,0,4,2]){
   const [id,z,e,h,k]=sequence121[i];thumbs[i]=card(g,'photo'+id,L(stops[index(id)].place),say(z,e),say(h,k),()=>put(i),photo121(id));
  }
  if(v.sorted&&!replay)sequence121.forEach((_,i)=>put(i));
 }
 function survey(){
  screen('survey','05    /    '+count121(v.shots)+' · 07',L(titles[4]));
  text(say('我把每个人望向的地方连成一条线。交点有七个。有的在水里，有的悬在半空，有的紧贴一堵没有窗的墙。孟姐给我七张重影。','I trace each person’s gaze. Seven intersections. Some in the water, some in midair, one flush against a blank wall. Meng hands me seven double exposures.'));
  if(v.shots===127){
   quote(say('七个机位，次序也一样。我见过这段片子。就在我选语言之前。','Seven viewpoints, even the order is the same. I saw this sequence before I chose a language.'));
   text(say('小唐把一人局的纸带铺在屏幕下。方向键全空，鼠标走了一圈。直到第一下点击，右边才多出一个能走路的人。','Tang lays the single-player tape below the screen. No directional keys. The mouse travels in a circle. Only at the first click does a person appear on the right, able to walk.'));
   call('advance',L(titles[5])+'  →',lake);
  }else note(say('选择一张，移动叠片让两层轮廓重合。每次对准都能还原一段视线。','Choose a print and slide the two outlines together. Each alignment restores a sightline.'));
  const g=grid();
  reel121.forEach((item,i)=>card(g,'shot'+i,(v.shots&1<<i?'✓   ':'')+num(i+1),say(item[2],item[3]),v.shots&1<<i?say(item[6],item[7]):'',()=>expose(i),shot121(i)));
 }
 function expose(i){
  const item=reel121[i],got=!!(v.shots&1<<i);
  screen('exposure','05    /    '+num(i+1)+' · 07',say(item[2],item[3]),survey);
  const box=add(root,'div','w-scene');const base=add(box,'img');base.src=shot121(i);base.alt=say(item[4],item[5]);
  const top=add(box,'img','w-slide');top.src=base.src;top.alt='';
  const follow=add(root,'div');
  function aligned(){
   follow.replaceChildren();top.remove();base.style.opacity='.95';add(box,'strong','w-fade','DKU Online');
   quote(say(item[6],item[7]));
   const next=reel121.findIndex((_,n)=>!(v.shots&1<<n));
   call('next',next===-1?say('把机位连起来','Connect the viewpoints'):say('下一张','Next exposure')+'   →',()=>next===-1?survey():expose(next));
  }
  if(got){aligned();return;}
  const offset=[68,36,79,24,61,31,74][i];
  const range=add(follow,'input','w-slidebar');range.type='range';range.min='0';range.max='100';range.value=offset>50?'20':'82';
  range.setAttribute('aria-label',say('移动叠片','Slide overlay'));range.dataset.w='range';
  const hint=note('',follow);hint.setAttribute('role','status');
  const r=add(follow,'div','w-line');
  const test=call('align',say('确认重合','Register exposure'),()=>{if(change({shots:v.shots|1<<i}))aligned();},r);
  function draw(){
   const d=Number(range.value)-offset;
   top.style.transform='translateX('+(d*.47)+'%)';test.disabled=Math.abs(d)>2;
   hint.textContent=say('对照','Reference')+' · '+say(item[4],item[5])+'    /    '+(!test.disabled?say('轮廓已合拢','Aligned'):d<0?say('向右移','Slide right'):say('向左移','Slide left'))+'   '+Math.abs(d);
  }
  range.oninput=draw;draw();
  button(r,'assist',say('辅助对齐','Assist alignment'),()=>{range.value=String(offset);draw();});
 }
 function lake(){
  screen('lake','06    /    '+L(stops[8].place),L(titles[5]));
  text(say('亭里的人隔着水抬起手。你也可以在另一个标签页停在开场，选「停在湖边」，从那一头回应。','A person inside the pavilion raises a hand. In another tab, choose “Stay by the lake” on the title screen to answer from outside.'));
  cleanup=lake121(add(root,'div'),{say,mode:'inside',back:home,done:()=>{
   if(change({signal:1}))afterLake();
  }});
 }
 function afterLake(){
  screen('reply','06    /    01 + 01',say('湖面退潮以后','When the water recedes'));
  quote(say('你也是来找它的吗？','Are you looking for it too?'));
  text(say('我以为它在找我。可那句话里还有一个“它”。小睿把画翻回来，纸背粘着一张很旧的论坛打印件。右上角印着“新生观察”。','I thought it was looking for me. But there is another “it” in that sentence. Rui turns the sketch over. An old forum printout clings to the paper. In the corner, “Observations on newcomers.”'));
  call('advance',say('展开打印件  →','Unfold the printout  →'),log);
 }
 function log(){
  screen('log','07    /    '+num(v.logs)+' · 08',say('关于新生的行为习惯','On the habits of newcomers'));
  note(say('版主可见    /    手写编号有缺页    /    剧情档案','Moderators only    /    Missing leaves    /    Fictional archive'));
  const pile=add(root,'div');
  function append(i){
   const [n,z,e]=logs121[i],p=add(pile,'div','w-log w-fade');tag(n,p);text(say(z,e),p);
  }
  for(let i=0;i<v.logs;i++)append(i);
  const row=line();
  function controls(){
   row.replaceChildren();
   if(v.logs<8){
    call('read',say('翻页','Turn page')+'    /    '+logs121[v.logs][0],()=>{
     const i=v.logs;
     if(!change({logs:i+1}))return;
     append(i);root.querySelector('.w-nav .w-tag').textContent='07    /    '+num(v.logs)+' · 08';
     controls();row.scrollIntoView({block:'nearest'});
    },row);
   }else{
    note(say('页脚还印着论坛原来的排序按钮。','The old forum sort controls are still printed in the footer.'),row);
    button(row,'latest',say('最近回复','Latest replies'),()=>{
     if(!row.querySelector('[role=status]'))note(say('第 57 号。此后没有公开回复。','No. 57. No public replies since.'),row).setAttribute('role','status');
    });
    call('oldest',say('最早发布 ↑','Oldest first ↑'),oldest,row);
   }
  }
  controls();
 }
 function oldest(){
  screen('oldest','00   /   '+say('早于所有可查的校园版本','Before every accessible campus build'),say('我们应该怎样吸引它们进来？','How do we get them to come in?'),log);
  for(const pair of oldest121)text(L(pair)).classList.add('w-fade');
  const shot=add(root,'div','w-scene');img(shot,shot121(0),'');add(shot,'strong','','DKU Online');
  note(say('南门的志愿者把一张值班表递给你。下一位还在门外。','The volunteer hands you a roster at the gate. The next visitor is still outside.'));
  const row=line();
  for(const [n,z,e] of [[1,'挥手','Wave'],[2,'静静等候','Wait quietly']]){
   button(row,'end'+n,say(z,e),()=>{if(change({end:v.end|n}))epilogue(n);});
  }
 }
 function epilogue(n=0){
  screen('end','07    /    '+say('下一班','Next shift'),'',home);
  const box=add(root,'div','w-scene');
  const p=add(box,'img');p.src=shot121(0);p.alt=L(stops[0].place);add(box,'strong','w-fade','DKU Online');
  const last=n||v.end;
  if(last&1)text(say('值班表背面多了一行铅笔字。“今天第一次上岗的那个，没等我们教，第四声就举起了手。”','Penciled on the roster. “The new one waved on the fourth click today. We hadn’t taught them yet.”'));
  if(last&2)text(say('值班表背面多了一行铅笔字。“今天第一次上岗的那个没有招手。外面的白点也没动。我们把这一段多留了十一秒。”','Penciled on the roster. “The new one didn’t wave. The white dot outside stayed still too. We held this shot eleven seconds longer.”'));
  if(v.again===0xfffff)note(say('二十处回访收齐。最后一张半票还在，姓名那一栏没有填。','Twenty return visits. The last half-ticket is still here. The name is blank.'));
  const row=line();button(row,'return',say('回访二十处','Revisit witnesses'),()=>list(false));button(row,'again',say('重读原帖','Read the first post again'),oldest);
  quote('Welcome back to DKU.\n欢迎回来。');
 }
 return {render,title,offer,dispose,open,frame,projector};
}
