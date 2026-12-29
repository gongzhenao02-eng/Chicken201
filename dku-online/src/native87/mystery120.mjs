import {acts120,arguments120,endings120,title120,intro120,prefix120,
 advance120,live120,near120,pack120,unpack120,puzzle120,pickSpec120} from './mystery-case120.mjs';
import {skin120,panorama120,align120} from './mystery-art120.mjs';

function add(parent,tag,text='',cls=''){
 const n=document.createElement(tag);
 n.className=cls;n.textContent=text;parent.append(n);return n;
}
const owns=x=>typeof x==='string'&&x.startsWith(prefix120);
// A recurring witness keeps the same model in the photograph lab and
// dispatch office, and the same portrait when a conversation is recalled.
const people120=['sol','seed','mimo','music','seed','sol'];
const arrivalYaw120=[1.19,0,Math.PI,0,-Math.PI/4,.27];
export function witness120(g,index){
 const site=acts120[index]?.site;
 if(!g||!site||g.b.id!==site[0]||g.level!==site[1])return null;
 const [x,y]=g.poi[site[2]],a=arrivalYaw120[index];
 // Pick a short unobstructed sight line beside the clue. No additional
 // collider can obstruct an existing POI, guided route or old save.
 for(const forward of [1.57,1.19,.79,.35,0])for(const side of [1.19,-1.19,.88,-.88,1.55,-1.55,.61,-.61,.37,-.37]){
   const dx=Math.cos(a)*side-Math.sin(a)*forward,dy=-Math.sin(a)*side-Math.cos(a)*forward;
   if(Math.hypot(dx,dy)<1.16)continue;
   let free=true;
   for(let j=1;j<=12;j++)if(!g.test((x+j*dx/12)*g.k,(y+j*dy/12)*g.k)){free=false;break;}
   if(free)return {n:{cast:people120[index],id:'case120-'+index},scene:site[0],
     frame:{position:[x+dx,0,y+dy],heading:Math.atan2(-dx,-dy),moving:false}};
 }
 return null;
}
export function mystery120({s,j,say,show,body,save,toast,atlas,portrait,allowed=()=>true}){
 const L=pair=>say(pair[0],pair[1]),title=()=>L(title120);
 let lastRows=null,token,index=-1,count=-1,state;
 function read(){
  const rows=j.progress;
  if(lastRows!==rows||count!==rows.length||(index>=0&&rows[index]!==token)){
   lastRows=rows;count=rows.length;index=rows.findIndex(owns);
   token=index<0?'':rows[index];state=unpack120(token);
  }
  return state;
 }
 function write(v){
  const rows=j.progress,i=rows.findIndex(owns),before=rows[i],record=pack120(v);
  if(i<0&&rows.length>=(rows.some(x=>x.startsWith('floor119/'))?500:499))
   return say('手记空间不足，请先备份并整理存档。','Your journal is full. Back it up before making space.');
  if(i<0)rows.push(record);else rows[i]=record;
  lastRows=null;
  let ok=false;
  try{ok=save()!==false;}catch{}
  if(ok)return '';
  const at=rows.indexOf(record);
  if(at>=0){if(i<0)rows.splice(at,1);else rows[at]=before;}
  lastRows=null;
  return say('这一步没有保存，进度已退回。请检查存档空间后重试。','Could not save that step. The previous checkpoint is intact. Check storage and retry.');
 }
 const near=()=>!!atlas&&allowed()&&near120(s,atlas.current,read().replies.length);
 const open=()=>show('mystery120');
 function status(){
  const v=read();return {phase:v.phase,chapter:v.replies.length,proof:v.proof,ending:v.end,seen:v.seen};
 }
 function offer(){
  const v=read(),label=v.phase==='intro'?say('悬疑主线','Mystery'):v.phase==='ended'?say('结局回看','Endings'):
   v.replies.length===6?say('推理','Caseboard')+' '+v.proof+'/3':say('调查','Case')+' '+v.replies.length+'/6';
  const b=add(body,'button',label+'  ·  '+title()+'   J','ab-boot');b.type='button';
  b.dataset.semantic='mystery120';b.onclick=open;return b;
 }
 let lastFloor,lastIndex=-1,guest=null;
 function witness(){
   const g=atlas?.current;
   if(!g){lastFloor=null;guest=null;return null;}
   if(!allowed())return null;
   const v=read(),idx=v.replies.length;
   if(v.phase!=='travel'&&v.phase!=='search'&&v.phase!=='talk')return null;
   if(g!==lastFloor||idx!==lastIndex){
     lastFloor=g;lastIndex=idx;guest=witness120(g,idx);
   }
   return guest;
 }
 let hud,checked=0,styled=false;
 function styles(){
  if(!styled){add(document.head,'style',skin120);styled=true;}
 }
 function frame(visible){
  if(!visible||!atlas?.current||j.quiet||!allowed()){
   if(hud&&!hud.hidden)hud.hidden=true;
   checked=0;return;
  }
  const now=performance.now();if(now<checked)return;
  checked=now+135;
  const v=read();
  if((v.phase!=='travel'&&v.phase!=='search'&&v.phase!=='talk')||!near()){
   if(hud)hud.hidden=true;return;
  }
  if(!hud){
   // A restored journal can arrive here before a panel has ever been opened.
   styles();
   hud=add(document.body,'button');hud.id='caseCall120';hud.type='button';
   hud.onclick=()=>{if(near()){hud.hidden=true;open();}};
  }
  const text='J   '+(v.phase==='talk'?say('继续对话','Continue interview'):say('现场调查','Inspect'))+'  ·  '+L(acts120[v.replies.length].name);
  if(hud.textContent!==text)hud.textContent=text;
  if(hud.hidden)hud.hidden=false;
 }
 // No modal, keys, intervals or level masks are created at startup.
 function render(){
  styles();
  const owner=j.progress;
  const root=add(body,'section');root.id='mystery120';
  let paper,book=false,rewind=-1,warning='',v,idx,act;
  const row=()=>add(paper,'div','','m-row');
  const text=(str,cls='')=>add(paper,'p',str,cls);
  const note=str=>text(str,'m-note');
  const heading=str=>add(paper,'h2',str);
  const tag=str=>add(paper,'small',str,'m-badge');
  function picture(url,alt){
   const img=add(paper,'img');img.alt=alt;img.src=url;return img;
  }
  function button(holder,id,name,fn,cls=''){
   const b=add(holder,'button',name,cls);b.type='button';b.dataset.mystery=id;
   b.onclick=()=>{
    if(owner!==j.progress||!b.isConnected||b.disabled)return;
    if(read()!==v){draw();return;}
    warning='';fn();
   };
   return b;
  }
  function saveAction(action,arg,key=''){
   // Only on-site actions need the floor ray test. Recheck at click time:
   // the player may have moved since the current controls were drawn.
   const onsite=action==='inspect'||v.phase==='search'&&action!=='rewind';
   if(onsite&&!near()){
    warning=say('请回到调查点，之前的选择已保留。','Return to the scene. Your selections are saved.');
    draw();return;
   }
   const next=advance120(v,action,arg,onsite);
   if(next===v){
    const solving=v.phase==='match';
    if(action==='pick')warning=say('已选满。再点一次已选项即可撤回。','Selection full. Tap a selected item to remove it.');
    else if(action==='verify'&&solving){
     const p=puzzle120(v);
     warning=([...v.parts].sort().join('')===p.pair)?
      say('两件物证相符，再琢磨它们支持哪一种结论。','Those exhibits fit. Reconsider which claim they support.'):
      say('这两件物证不能同时证明你的判断。','Both exhibits need to support the same claim.');
    }else if(action==='verify'&&v.phase==='search')warning=say('还有一处矛盾。','Something does not fit. ')+L(act.hint);
    else warning=say('请回到本章所在位置。','Return to the chapter location.');
   }else warning=write(next);
   if(!warning){book=false;rewind=-1;}
   draw(key);
  }
  function navigate(direct){
   if(!atlas||!allowed()){warning=say('请回到单人漫游，待场景加载完再试。','Return to solo exploration and wait for the scene to load.');draw();return;}
   if(!idx&&!s.ab?.entries?.west){
    warning=say('学术楼新版资源暂不可用。请用标准校园模式重新加载后再来。','The Academic Building is unavailable. Reload the standard campus view and try again.');
    draw();return;
   }
   const [id,floor,i]=act.site,g=atlas.floor(id,floor),p=g?.poi[i];
   let ok=false;
   if(p&&direct)ok=atlas.relocate(g,p,arrivalYaw120[idx]);
   else if(p){
    let plan=atlas.current?atlas.journey(g,p):null;
    // The atlas can route between E and W through the real skybridge.
    // Unconnected buildings use an explicit transfer to the public entrance.
    if(!plan){
     const entry=atlas.floor(id,0),start=entry?.entries[0]||entry?.f.join||entry?.cores[0];
     if(start&&atlas.relocate(entry,start))plan=atlas.journey(g,p);
    }
    if(plan)ok=atlas.follow(plan);
   }
   if(ok){
    toast(say('到达后点「现场调查」或按 J。','On arrival, tap Inspect or press J.'));
   }else{
    warning=say('这次导航未能开始。请在单人漫游中重开主线，或使用楼层图。','Navigation unavailable. Reopen the case in solo mode or use the floor plan.');
    if(root.isConnected)draw();else toast(warning);
   }
  }
  function destination(a){
   const [id,floor,i,code]=a.site,p=atlas?.buildings.get(id)?.floors[floor]?.poi[i];
   return code+'  ·  '+(floor+1)+'F'+(p?'  /  '+say(p[2],p[3]):'');
  }
  function travel(){
   if(idx>0){
    const prev=acts120[idx-1],answer=prev.lines[+v.replies[idx-1]];
    speaker(idx-1);text(L(answer[1]),'m-quote');note(L(prev.next));
   }
   tag(say('下一站','Next stop')+'   /   '+destination(act));heading(L(act.name));
   if(near()){
    text(say('已到达调查点。','You are at the scene.'),'m-result');
    button(row(),'inspect',say('查看现场物证','Examine the scene'),()=>saveAction('inspect'),'m-go');
   }else{
    note(say('直达会把你送到调查点。步行导航从本楼入口出发，同楼或连桥两侧从当前位置出发。','Jump to the clue or walk from the building entrance. Within a connected building, walking starts where you stand.'));
    const choices=row();
    if(v.phase==='search'&&v.parts&&!warning)text(say('已保留现场选择，回到调查点即可继续。','Your selections are saved. Return to the scene to continue.'),'m-result');
    button(choices,'jump',say('直达调查点','Jump to clue'),()=>navigate(true),'m-go');
    button(choices,'walk',say('步行导航','Guided walk'),()=>navigate(false));
    if(atlas)button(row(),'map',say('自己探索 · 楼层图','Explore · Floor plans'),()=>atlas.open());
    note(say('到达后点现场提示或按 J 继续。只有到达目标楼层并靠近调查点才能搜证。','Use the prompt or J on arrival. Evidence is available only near the marked spot on its floor.'));
   }
  }
  function clues(parent,n){
   const a=acts120[n];
   const d=add(parent,'details');
   add(d,'summary',String(n+1).padStart(2,'0')+'  /  '+L(a.clue)+'  ·  '+a.site[3]);
   add(d,'small',destination(a));
   add(d,'p',L(a.finding));
   if(n<v.replies.length){
    const [question,reply]=a.lines[+v.replies[n]];
    add(d,'small',L(a.voice));
    add(d,'p',L(question));add(d,'p',L(reply),'m-quote');
    if(book){
     if(rewind===n){
      add(d,'p',say('本章及以后进度会重置，已收集结局保留。','Replay from here? Later progress resets. Collected endings stay.'));
      button(d,'confirm'+n,say('确认从本章重玩','Confirm replay'),()=>saveAction('rewind',n));
     }else button(d,'rewind'+n,say('从这里重玩','Replay from here'),()=>{rewind=n;draw('confirm'+n);});
     if(rewind===n)d.open=true;
    }
   }
  }
  function notebook(){
   heading(say('调查手记','Case notes'));
   const available=idx+Number(v.phase==='talk');
   if(!available)note(say('调查现场后，你的物证、对话和推断会收录在这里。','Your evidence, interviews and deductions will appear here.'));
   for(let i=0;i<available;i++)clues(paper,i);
   if(v.proof){
    add(paper,'h3',say('已证实的推断','Proven claims'));
    for(const p of arguments120.slice(0,v.proof))text(L(p.result),'m-result');
   }
   if(v.seen){
    add(paper,'h3',say('已收集结局','Collected endings'));
    for(const [i,e] of endings120.entries())if(v.seen&1<<i){
     const d=add(paper,'details');add(d,'summary',L(e.title));add(d,'p',L(e.story));
    }
   }
   button(row(),'resume',say('继续主线','Resume case'),()=>{book=false;rewind=-1;draw();},'m-go');
  }
  function align(){
   const pos=+(v.parts||0);
   const pictureNode=picture(align120(pos),say('蓝色定位孔在 5、9，橙色在 1、5 加偏移量。','Blue holes at 5 and 9. Amber holes at 1 and 5 plus shift.'));
   const report=note(''),slider=add(paper,'input');
   slider.type='range';slider.min='0';slider.max='6';slider.step='1';slider.value=String(pos);
   slider.dataset.mystery='offset';slider.setAttribute('aria-label',say('上片偏移量','Top sheet offset'));
   const describe=p=>{
    report.textContent=say('蓝孔 5 / 9　橙孔 ','Blue 5 / 9　Amber ')+(p+1)+' / '+(p+5);
    const url=align120(p);if(pictureNode.src!==url)pictureNode.src=url;
   };
   describe(pos);
   slider.oninput=()=>describe(+slider.value);
   slider.onchange=()=>{if(owner===j.progress&&slider.isConnected&&read()===v)saveAction('pick',+slider.value,'offset');};
   const controls=row();
   for(const step of [-1,1]){
    const key=step===1?'right':'left';
    button(controls,key,step>0?say('右移一格 →','Right →'):say('← 左移一格','← Left'),()=>saveAction('pick',pos+step,key)).disabled=pos+step<0||pos+step>6;
   }
  }
  // Present the recorded findings without revealing whether a pair is right.
  function compareEvidence(){
   if(!v.parts)return;
   const group=add(paper,'div','','m-comparison');
   group.setAttribute('role','group');
   group.setAttribute('aria-label',say('所选物证对照','Selected evidence'));
   for(const digit of v.parts){
    const a=acts120[+digit],card=add(group,'section');
    card.dataset.exhibit=a.site[3];
    add(card,'small',a.site[3]+'  /  '+L(a.clue),'m-badge');
    add(card,'p',L(a.finding));
   }
  }
  function play(){
   const proof=v.phase==='match',p=puzzle120(v),spec=pickSpec120(v);
   if(proof){
    if(!v.proof)text(L(acts120[5].lines[+v.replies[5]][1]),'m-quote');
    else text(L(arguments120[v.proof-1].result),'m-result');
    tag(say('推理桌','Caseboard')+'   '+(v.proof+1)+' / 3');heading(L(p.question));
    note(say('选择两件物证，在下方对照现场记录后提出结论。问话原文见手记。','Select two exhibits to compare their findings below, then choose a claim. See Notes for the interviews.'));
   }else{
    tag(destination(act));heading(L(act.name));
    text(L(act.lead));
    if(!idx)picture(panorama120(v.parts),say('从左至右编号 1 至 7 的人物，袖口特征见下方。','Figures 1–7, from left to right. Cuff details below.'));
    add(paper,'h3',L(p.task));
   }
   if(spec.kind==='align')align();
   else{
    const order=spec.kind==='order',list=proof?acts120.map(a=>a.clue):p.cards;
    const group=add(paper,'div','',order?'m-stack':'m-options');
    for(const [i,card] of list.entries()){
     const key='pick'+i,rank=v.parts.indexOf(i),selected=rank!==-1;
     const prefix=order?(selected?'['+(rank+1)+']   ':'[  ]   '):(selected?'✓  ':'')+(i+1)+'  ·  ';
     const name=proof?prefix+L(card)+'  /  '+acts120[i].site[3]:prefix+L(card);
     button(group,key,name,()=>saveAction('pick',i,key)).setAttribute('aria-pressed',String(selected));
    }
    if(order&&v.parts)note([...v.parts].map(i=>L(list[+i])).join('  →  '));
    if(p.clock){
     const time=4+[...v.parts].reduce((sum,i)=>sum+p.clock[+i],0);
     text(say('入镜时刻　','Exposure time　')+time+' s   /   26 s','m-result');
    }else note(say('已选 ','Selected ')+v.parts.length+' / '+spec.count+say('  ·  再按一次撤回','  ·  Tap again to undo'));
   }
   if(proof){
    compareEvidence();
    add(paper,'h3',say('你的结论','Your claim'));
    const choices=add(paper,'div','','m-stack');
    for(const [i,pair] of p.options.entries()){
     button(choices,'claim'+i,L(pair),()=>saveAction('opinion',i,'claim'+i)).setAttribute('aria-pressed',String(v.opinion===String(i)));
    }
   }
   const actions=row();
   button(actions,'clear',say('重置本题','Clear'),()=>saveAction('clear',null,'clear'));
   const verify=button(actions,'verify',proof?say('交叉核对','Test claim'):say('核验物证','Check evidence'),()=>saveAction('verify'),'m-go');
   verify.disabled=spec.kind!=='align'&&v.parts.length!==spec.count||proof&&v.opinion==='';
   const hint=add(paper,'details');
   add(hint,'summary',say('需要提示','Need a hint?'));add(hint,'p',L(proof?p.help:p.hint));
  }
  function speaker(i){
   const strip=add(paper,'div','','m-witness');
   if(portrait)strip.append(portrait(people120[i]));
   add(strip,'strong',L(acts120[i].voice));
  }
  function interview(){
   tag(destination(act));heading(L(act.clue));text(L(act.finding),'m-result');
   speaker(idx);
   note(say('选择你的问法。对方的回答将记入手记，也可能影响开幕方式。','Choose a question. Their answer goes into Notes and may change how the exhibition opens.'));
   const choices=add(paper,'div','','m-stack');
   for(const [i,[line]] of act.lines.entries())button(choices,'reply'+i,L(line),()=>saveAction('reply',i));
  }
  function decide(){
   text(L(arguments120.at(-1).result),'m-result');
   heading(say('明天，谁来开幕？','Who opens the show tomorrow?'));
   text(say('芦灯打来最后一通电话。“我只想让他们知道，摇柄那头也有人。”','Reed calls one last time. “I only wanted them to know someone was holding the crank.”'),'m-quote');
   for(const [n,end] of endings120.entries()){
    const locked=n===2&&!live120(v);
    add(paper,'h3',L(end.title));
    note(L(end.note));
    if(locked){
     text(say('现场重演需要三个人点头。回看手记，可从任一调查点重玩。','A live show needs three people on board. Replay from any stop in Notes.'));
     for(const [i,choice,zh,en] of [[2,'0','LIB · 尊重芦灯的笔名','LIB · Respect Reed’s alias'],[3,'1','CCTE · 听灰鹭回忆奔跑','CCTE · Hear Heron’s memory of the run'],[5,'1','CC · 请纸舟亲自更正','CC · Invite Skiff to correct the label']])
      note((v.replies[i]===choice?'✓   ':'○   ')+say(zh,en));
    }else button(row(),'ending'+n,L(end.label),()=>saveAction('decide',n),'m-go');
   }
  }
  function finale(){
   const a=endings120[v.end-1];
   tag(say('结局','Ending')+'  0'+v.end+'   /   '+say('已收集','Collected')+' '+v.seen.toString(2).replace(/0/g,'').length+' / 3');
   heading(L(a.title));
   picture(panorama120('06',true),say('首尾两处袖口和扫描方向','The matching cuffs and direction of the scan'));
   text(L(a.story));
   if(v.replies[1]==='1')text(say('栗壳画的扫描图随着节目单一起发出。','Burr’s sketch of the scan is tucked into every programme.'),'m-result');
   if(v.replies[4]==='0')text(say('那七张车票后来退了。纸舟把退款单也贴上了展板。','The seven tickets were refunded. Skiff pinned that receipt to the board too.'),'m-result');
   const actions=row();
   button(actions,'reconsider',say('重选结局','Revisit the decision'),()=>saveAction('reconsider'));
   button(actions,'review',say('手记与重玩','Notes and replay'),()=>{book=true;draw();},'m-go');
  }
  function draw(key=''){
   const previous=body.scrollTop,again=root.childElementCount>0;
   root.replaceChildren();
   v=read();idx=v.replies.length;act=acts120[idx];
   const bar=add(root,'div','','m-bar');
   add(bar,'small',say('悬疑主线　/　虚构故事','MYSTERY　/　FICTION'));
   button(bar,'book',book?say('返回主线','Back to case'):say('调查手记','Case notes'),()=>{book=!book;rewind=-1;draw();});
   paper=add(root,'div','','m-paper');paper.tabIndex=-1;
   const meter=add(paper,'div','','m-meter');
   for(const [i,a] of acts120.entries()){
    const mark=add(meter,'span',a.site[3],i<idx?'m-filled':'');
    if(i===idx&&v.phase!=='intro')mark.setAttribute('aria-current','step');
   }
   if(warning)text(warning,'m-warning').setAttribute('role','alert');
   if(book)notebook();
   else if(v.phase==='intro'){
    tag(say('六处现场　·　三次推理　·　三种结局','6 scenes  ·  3 deductions  ·  3 endings'));
    heading(title());
    picture(panorama120(),say('一张七人合影','A group portrait of seven'));
    for(const [i,line] of intro120.entries())text(L(line),i?'m-quote':'');
    button(row(),'begin',say('接下调查　→','Take the case　→'),()=>saveAction('begin'),'m-go');
    note(say('故事中的人物、剧团、文件与事件均属虚构。进度跟随本地手记。随时按 J 重开。','All characters, the company, records and events are fictional. Progress follows your local journal. Press J to reopen.'));
   }else if(v.phase==='travel'||v.phase==='search'&&!near())travel();
   else if(v.phase==='talk')interview();
   else if(v.phase==='decision')decide();
   else if(v.phase==='ended')finale();
   else play();
   if(again){
    const target=key&&!warning?root.querySelector('[data-mystery="'+key+'"]'):null;
    body.scrollTop=target?previous:0;
    (target||paper).focus({preventScroll:true});
    if(target&&key.startsWith('confirm'))target.scrollIntoView({block:'nearest'});
   }
  }
  draw();
 }
 return {title,offer,status,render,frame,witness};
}
