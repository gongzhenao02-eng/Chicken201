import {npcWords} from './world-runtime.mjs';
import {speakLine,stopSpeech} from './src/speech.mjs';
import {ask,characterContext,preference} from './src/chat.mjs';
import {routineAt} from './src/routines.mjs';

export function worldNpcUi({director,language,hud,begin=()=>{},resume=()=>{},mark,title,toast,voice,findGuide,canGuide=()=>true}) {
 const text=(en,zh)=>language()==='zh'?zh:en;
 let epoch=0,options=[],pending=null,turns=[],chatting=false,returning=false;
 function cancel(){pending?.abort();pending=null;}
 function quiet(){epoch++;voice(false);stopSpeech();}
 function isOpen(){return Boolean(director.active());}
 function close(){
  const had=isOpen();cancel();turns=[];chatting=false;quiet();director.close();options=[];hud.hidden=true;hud.replaceChildren();
  if(had)resume();
 }
 function multiple(){
  const t=director.topics();return t.branches.length+t.simple.length>1;
 }
 function previous(){
  if(!director.current())return;
  quiet();
  if(director.canBack())director.previous();
  else if(multiple())director.resetDialogue();
  render(true);
 }
 function render(focusChoice=false){
  cancel();
  const row=director.active();if(!row){close();return;}
  const n=row.n,node=director.current(),lang=language();
  hud.replaceChildren();hud.hidden=false;
  hud.setAttribute('aria-label',text('Campus conversation','校园对话'));
  const captions=document.createElement('div');captions.className='npc-talk-captions';
  const name=document.createElement('strong');name.textContent=npcWords(n.name,lang);
  const reply=document.createElement('p');reply.setAttribute('aria-live','polite');
  reply.textContent=node?npcWords(node.say,lang):text('What would you like to ask?','想问点什么？');
  const profile=n.profile??{};
  if(node?.id==='hello')reply.textContent=npcWords(returning?profile.returning:profile.greeting,lang)||reply.textContent;
  captions.append(name,reply);
  const choices=document.createElement('div');choices.className='npc-talk-choices';choices.setAttribute('role','group');choices.setAttribute('aria-label',text('Replies','回复选项'));
  const button=(target,label,fn,kind='')=>{
   const b=document.createElement('button');b.type='button';b.textContent=label;if(kind)b.className=kind;
   b.onclick=fn;target.append(b);return b;
  };
  options=[];
  const option=(label,fn)=>{
   const b=button(choices,'',fn,'npc-talk-choice'),i=options.length+1;
   const badge=document.createElement('kbd');badge.textContent=String(i);badge.setAttribute('aria-hidden','true');
   const labelEl=document.createElement('span');labelEl.textContent=label;b.append(badge,labelEl);
   if(i<=8)b.setAttribute('aria-keyshortcuts',String(i));options.push(b);return b;
  };
  const update=fn=>{quiet();fn();render(true);};
  if(node){
   for(const [i,ch] of (node.choices??[]).entries())option(npcWords(ch.label,lang),()=>{
    quiet();if(director.choose(i))render(true);else close();
   });
   if(!node.choices?.length){
    if(director.canBack()||multiple())option(text('Ask another question','继续提问'),previous);
    else option(text('Finish','结束对话'),close);
   }
  }else{
   const {branches,simple}=director.topics();
   for(const c of branches)option(npcWords(c.title,lang),()=>update(()=>director.selectTopic(c.id)));
   for(const l of simple)option(npcWords(l.choice,lang),()=>update(()=>director.selectLine(l.id)));
  }
  const tools=document.createElement('div');tools.className='npc-talk-tools';captions.append(tools);
  if(node||chatting)button(tools,text('Listen','朗读'),async()=>{
   quiet();const token=epoch,loc=chatting||node.say[lang]?lang:(lang==='en'?'zh':'en');
   const ok=await speakLine(reply.textContent,loc,{onStart(){if(token===epoch)voice(true);}});
   if(token!==epoch)return;voice(false);
   if(!ok)toast(text('No matching voice installed on this device.','当前设备未安装对应语言的语音。'));
  });
  if(!chatting&&node?.gesture==='guide')button(tools,text('Mark on map','在地图上标记'),()=>{close();mark(n.place);});
  if(!chatting&&node&&node.choices?.length&&(director.canBack()||multiple()))
   button(tools,director.canBack()?text('Previous reply','返回上句'):text('All topics','所有话题'),previous);
  button(tools,chatting?text('Back to choices','返回选项'):text('Chat','自由聊天'),()=>{
   quiet();chatting=!chatting;director.chatGesture(chatting?'listen':null);render(true);
  },'npc-chat-switch');
  button(tools,text('End conversation','结束对话'),close);
  let input;
  if(chatting){
   choices.hidden=true;options=[];
   captions.className+=' npc-chat';
   const card=characterContext(director,row,lang,title);
   const routine=document.createElement('small');routine.textContent=card.activity;name.append(routine);
   const prompt=document.createElement('div');prompt.className='npc-prompt';
   if(turns.length){prompt.textContent=turns.at(-1).question;reply.textContent=turns.at(-1).answer;}
   captions.insertBefore(prompt,reply);
   const form=document.createElement('form');form.className='npc-compose';
   input=document.createElement('input');input.type='text';input.maxLength=320;input.autocomplete='off';
   input.placeholder=text('Ask about hobbies, plans, or this place…','问问爱好、日程，或者这里的故事…');
   input.setAttribute('aria-label',text('Message to ','发消息给')+card.name);
   const send=document.createElement('button');send.type='submit';send.textContent=text('Send','发送');
   const mode=document.createElement('button');mode.type='button';mode.className='npc-mode';
   const status=document.createElement('small');status.setAttribute('role','status');
   // Only the opt-in local Python service implements this endpoint. The
   // offline bundle, static host and Spring edition never probe a provider.
   let supported=false;
   const available=()=>supported&&director.chatOnline();
   const local=text('Offline','离线');
   function describe(){
    mode.textContent=available()?text('DeepSeek on','DeepSeek 已开启'):supported?text('Enable DeepSeek','开启 DeepSeek'):local;
    mode.setAttribute('aria-pressed',String(available()));mode.disabled=!supported;
    status.textContent=available()?text('Sends your question, recent online chat, character context and preferences to DeepSeek.','将问题、最近的在线对话、角色背景和学习偏好发送至 DeepSeek。'):text('Replies stay on this device.','仅在本机回答。');
   }
   describe();
   if(profile.ai!==false&&globalThis.location?.origin==='http://127.0.0.1:8092'){
    fetch('/api/npc/status',{cache:'no-store',credentials:'omit',redirect:'error'})
      .then(r=>r.ok?r.json():null).then(config=>{
       if(config?.enabled!==true||!chatting||director.active()!==row||!mode.isConnected)return;
       supported=true;
       if(!pending&&!turns.length)describe();
       else{mode.disabled=false;mode.textContent=available()?text('DeepSeek on','DeepSeek 已开启'):text('Enable DeepSeek','开启 DeepSeek');}
      }).catch(()=>{});
   }
   mode.onclick=()=>{
    if(!supported)return;
    cancel();quiet();input.disabled=send.disabled=false;turns=[];
    director.setChatOnline(!available());
    prompt.textContent='';reply.textContent=text('What would you like to ask?','想问点什么？');
    describe();input.focus();
   };
   form.append(input,send);
   const footer=document.createElement('div');footer.className='npc-chat-state';footer.append(mode,status);
   captions.insertBefore(form,tools);captions.insertBefore(footer,tools);
   form.onsubmit=async event=>{
    event.preventDefault();
    if(!chatting||director.active()!==row)return;
    const question=input.value.trim();
    if(!question||pending)return;
    if(/sk-[a-zA-Z0-9_-]{16,}/.test(question)){
     status.textContent=text('Remove the API key before sending.','请先移除 API 密钥。');return;
    }
    quiet();
    const token=pending=new AbortController();
    director.chatGesture('listen');
    const card=characterContext(director,row,lang,title);
    input.disabled=send.disabled=true;
    prompt.textContent=question;
    status.textContent=text('Thinking…','正在思考…');
    const result=await ask({question,row,card,memory:director.memory(row),turns:turns.filter(t=>t.source==='DeepSeek').map(({question,answer})=>({question,answer})),online:available(),signal:token.signal});
    if(token!==pending||director.active()!==row)return;
    pending=null;
    director.remember(preference(question));
    director.chatGesture(/where|direction|怎么走|在哪/i.test(question)?'guide':/remember|记得/i.test(question)?'reminder':'info');
    turns=[...turns.slice(-1),{question,...result}];
    reply.textContent=result.answer;reply.scrollTop=0;
    status.textContent=result.source==='DeepSeek'?text('DeepSeek · AI reply','DeepSeek · AI 回复'):available()?text('Online service unavailable · local reply','在线服务暂不可用 · 本地回复'):text('Local reply · no API needed','本地回复 · 无需 API');
    input.disabled=send.disabled=false;input.value='';input.focus({preventScroll:true});
   };
  }
  // Choice list first in the keyboard sequence; captions remain visible underneath.
  hud.append(choices,captions);
  if(focusChoice)(input??options[0]??tools.firstElementChild)?.focus({preventScroll:true});
 }
 function open(id){
  if(!director.open(id))return false;
  cancel();turns=[];chatting=false;returning=Boolean(director.memory(director.active()).visits);
  quiet();begin();
  const {branches,simple}=director.topics();
  if(branches.length===1&&!simple.length)director.selectTopic(branches[0].id);
  else if(!branches.length&&simple.length===1)director.selectLine(simple[0].id);
  render(true);return true;
 }
 function key(e){
  if(!isOpen()||e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return false;
  if(e.code==='Escape'){if(!e.repeat)close();return true;}
  if(chatting&&e.target?.tagName==='INPUT')return false;
  if(e.repeat&&(e.code==='Enter'||e.code==='Space'))return true;
  if(chatting)return false;
  if(e.code==='Backspace'){if(!e.repeat)previous();return true;}
  const n=/^(?:Digit|Numpad)([1-8])$/.exec(e.code);
  if(n){if(!e.repeat)options[Number(n[1])-1]?.click();return true;}
  if(['ArrowUp','ArrowDown'].includes(e.code)&&options.length){
   const i=options.indexOf(document.activeElement),step=e.code==='ArrowUp'?-1:1;
   options[(i<0?(step<0?options.length-1:0):(i+step+options.length)%options.length)].focus({preventScroll:true});
   return true;
  }
  return false;
 }
 function download(value,name){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
 }
 function settings(parent){
  const el=(tag,content='')=>{const node=document.createElement(tag);node.textContent=content;return node;};
  const board=el('section');board.className='director-timetable';parent.append(board);
  const template=el('select');template.id='director-building';
  const pl=el('label',text('Daily schedule','每日行程'));pl.htmlFor=template.id;
  const current=el('small'),list=el('ol'),clock=el('div');clock.className='director-time';
  const route=el('button');route.type='button';route.setAttribute('data-guide-route','');
  const routeHint=el('small',text('This route uses the current location. The guide may continue walking.','路线按当前地点规划，向导可能继续移动。'));
  route.onclick=()=>{
   const row=director.get(template.value);
   if(row&&canGuide())findGuide?.(row);
  };
  board.append(pl,template,current,route,routeHint,list,clock);
  const sceneName=scene=>{
   if(scene==='campus')return text('Outdoors','室外');
   const place=director.scenePlace(scene);
   return place?title(place):scene;
  };
  const draw=()=>{
   const r=director.get(template.value);list.replaceChildren();current.textContent='';
   route.hidden=routeHint.hidden=!r||!findGuide||!canGuide();
   if(!r)return;
   route.textContent=r.scene==='campus'?text('Walk to current position','步行至当前位置'):text('Walk to building entrance','步行至所在楼的入口');
   route.setAttribute('data-guide-route',r.n.id);
   const schedule=r.n.profile?.schedule??[];
   const {now}=routineAt(r.n,director.clock());
   const [x,y]=director.coordinate(r.frame.position,r.scene);
   current.textContent=[director.clock(),sceneName(r.scene),Math.round(x)+', '+Math.round(y),r.n.cast].join(' · ');
   for(const stop of schedule){
    const entry=el('li'),info=el('div'),dest=stop.destination;
    if(stop===now)entry.setAttribute('aria-current','time');
    const point=dest==='home'?r.home.map:dest;
    const detail=point?[dest==='home'?title(r.n.place):sceneName(point.scene),
     Math.round(point.x)+', '+Math.round(point.y),(stop.speed??r.n.movement?.speed??1.15)+' m/s'].join(' · '):'';
    info.append(el('span',npcWords(stop.activity,language())),el('small',detail));
    entry.append(el('time',stop.at),info);list.append(entry);
   }
   if(!schedule.length)list.append(el('li',text('No scheduled stops','暂无行程')));
  };
  const populate=()=>{
   const old=template.value;template.replaceChildren();
   for(const r of director.all())template.add(new Option(npcWords(r.n.name,language())+' · '+title(r.n.place),r.n.id));
   if(director.get(old))template.value=old;
   draw();
  };
  template.onchange=draw;populate();
  const time=document.createElement('input');time.type='time';time.value=director.clock();
  time.setAttribute('aria-label',text('Campus time','校园时间'));
  const wait=document.createElement('button');wait.type='button';wait.textContent=text('Advance campus clock','推进校园时间');
  wait.onclick=()=>{director.advanceTo(time.value);director.saveLife();time.value=director.clock();draw();};
  clock.append(time,wait);
  board.append(el('small',text('Times are departures. Close this menu to resume walking.','以上为出发时间。关闭菜单后继续行走。')));
  const point=director.playerPoint();
  if(director.supportsScene(point.scene)){
   const marker=el('details');marker.append(el('summary',text('Use my position as a destination','把当前位置用作目的地')),el('code',JSON.stringify(point)));
   board.append(marker);
  }
  const top=document.createElement('p');top.textContent=text('Add NPCs or update a conversation with a Director JSON file. Changes stay on this device.','导入 Director JSON 可添加 NPC 或更新对话。改动仅保存在本机。');
  parent.append(top);
  const load=document.createElement('input');load.id='director-import';load.type='file';load.accept='.json,application/json';
  const label=document.createElement('label');label.htmlFor=load.id;label.textContent=text('Import NPC JSON','导入 NPC JSON');parent.append(label,load);
  const status=document.createElement('p');status.className='director-import-status';status.setAttribute('role','status');parent.append(status);
  load.onchange=async e=>{
   const f=e.target.files?.[0];if(!f)return;
   try{if(f.size>16_000_000)throw Error('File must be smaller than 16 MB.');
    const result=director.import(JSON.parse(await f.text()));
    populate();
    status.textContent=result.saved?text(result.conversationCount?'Conversation imported.':'NPC roster imported.',result.conversationCount?'对话已导入。':'NPC 名单已导入。'):text('Imported for this session only.','仅导入到当前会话。');
   }catch(e){status.textContent=e.message;}finally{load.value='';}
  };
  const tools=document.createElement('div');tools.className='director-tools';parent.append(tools);
  const b=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;tools.append(b);};
  b(text('Download guide JSON','下载向导 JSON'),()=>{const n=director.exportDefault(template.value);if(n)download({version:2,npc:n},n.id+'.json');});
  b(text('Export my NPCs','导出我的 NPC'),()=>download(director.export(),'dku-custom-npcs.json'));
  b(text('Download all characters','下载全部角色'),()=>download({version:2,npcs:director.all().map(r=>r.n)},'campus-characters.json'));
  const editor=document.createElement('a');editor.href='npc-director/editor.html';editor.target='_blank';editor.rel='noopener';editor.textContent=text('Open NPC Studio editor ↗','打开 NPC 编辑器 ↗');parent.append(editor);
 }
 return {settings,open,close,isOpen,key,refresh:()=>{if(isOpen())render(true);}};
}
