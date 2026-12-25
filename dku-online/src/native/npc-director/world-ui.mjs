import {npcWords} from './world-runtime.mjs';
import {speakLine,stopSpeech} from './src/speech.mjs';
import {chatTurn,characterContext,ask} from './src/chat.mjs';
import {createTimetable} from './src/timetable.mjs';
import {portrait} from './src/portrait.mjs';

export function worldNpcUi({director,language,hud,begin=()=>{},resume=()=>{},mark,title,toast,voice,findGuide,canGuide=()=>true}) {
 const text=(en,zh)=>language()==='zh'?zh:en;
 let epoch=0,options=[],turns=[],chatting=false,draft='',returning=false;
 let pending=null;
 function quiet(){pending?.abort();pending=null;epoch++;voice(false);stopSpeech();}
 function isOpen(){return Boolean(director.active());}
 function close(){
  const had=isOpen();turns=[];chatting=false;draft='';quiet();director.close();options=[];hud.hidden=true;hud.replaceChildren();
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
  const row=director.active();if(!row){close();return;}
  const n=row.n,node=director.current(),lang=language();
  hud.replaceChildren();hud.hidden=false;
  hud.setAttribute('aria-label',text('Campus conversation','校园对话'));
  const captions=document.createElement('div');captions.className='npc-talk-captions';
  const name=document.createElement('strong');const identity=document.createElement('span');
  identity.textContent=npcWords(n.name,lang);name.append(portrait(n.cast),identity);
  const reply=document.createElement('p');reply.setAttribute('aria-live','polite');
  reply.textContent=node?npcWords(node.say,lang):text('Ask away.','想聊什么？');
  const profile=n.profile??{},memory=director.memory(row);
  if(node?.id==='hello')reply.textContent=npcWords(returning?profile.returning:profile.greeting,lang)||reply.textContent;
  if(node?.id==='hello'&&memory.nickname)reply.textContent=memory.nickname+(lang==='zh'?'，':', ')+reply.textContent;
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
    option(text('Continue','继续'),close);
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
   if(!ok)toast(text('Voice unavailable','暂无语音'));
  });
  if(!chatting&&node?.gesture==='guide')button(tools,text('Map','地图'),()=>{close();mark(n.place);});
  if(!chatting&&node&&node.choices?.length&&(director.canBack()||multiple()))
   button(tools,director.canBack()?text('Previous reply','返回上句'):text('All topics','所有话题'),previous);
  button(tools,chatting?text('Topics','话题'):text('Chat','聊天'),()=>{
   quiet();chatting=!chatting;director.chatGesture(chatting?'listen':null);render(true);
  },'npc-chat-switch');
  button(tools,'×',close,'npc-close').setAttribute('aria-label',text('Close','关闭'));
  let input;
  if(chatting){
   choices.hidden=true;options=[];
   captions.className+=' npc-chat';
   const prompt=document.createElement('div');prompt.className='npc-prompt';
   const history=document.createElement('div');history.className='npc-history';
   const greeting=reply.textContent;
   function transcript(){
    history.replaceChildren();
    for(const exchange of turns.slice(0,-1)){
     const q=document.createElement('div'),a=document.createElement('div');
     q.className='npc-prompt';q.textContent=exchange.question;a.textContent=exchange.answer;
     history.append(q,a);
    }
    prompt.textContent=turns.at(-1)?.question??'';
    reply.textContent=turns.at(-1)?.answer??greeting;
    reply.scrollTop=0;
   }
   transcript();

   const log=document.createElement('div');log.className='npc-log';
   captions.insertBefore(log,reply);log.append(history,prompt,reply);
   function latest(){log.scrollTop=log.scrollHeight;}
   const form=document.createElement('form');form.className='npc-compose';
   input=document.createElement('input');input.type='text';input.maxLength=320;input.autocomplete='off';
   input.value=draft;input.oninput=()=>{draft=input.value;};
   input.placeholder=text('Say something…','聊点什么…');
   input.setAttribute('aria-label',text('Message to ','发消息给')+identity.textContent);
   const send=document.createElement('button');send.type='submit';send.textContent='↑';
   send.setAttribute('aria-label',text('Send','发送'));
   form.append(input,send);
   const suggestions=document.createElement('div');suggestions.className='npc-suggestions';
   if(!turns.length)for(const r of profile.replies?.filter(r=>r.label).slice(0,2)??[]){
    const label=npcWords(r.label,lang);
    button(suggestions,label,()=>submit(label));
   }
   captions.append(suggestions,form);
   const mode=document.createElement('button');
   mode.type='button';mode.className='npc-mode';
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
    quiet();input.disabled=send.disabled=false;turns=[];
    director.setChatOnline(!available());
    prompt.textContent='';reply.textContent=text('What would you like to ask?','想问点什么？');
    transcript();describe();input.focus();
   };
   const footer=document.createElement('div');footer.className='npc-chat-state';
   footer.append(mode,status);
   if(profile.ai!==false&&globalThis.location?.origin==='http://127.0.0.1:8092')captions.append(footer);
   async function submit(question){
    if(!question||pending||director.active()!==row)return;
    if(available()&&/sk-[a-zA-Z0-9_-]{16,}/.test(question)){
     status.textContent=text('Remove the API key before sending.','请先移除 API 密钥。');return;
    }
    quiet();
    const time=director.clock(),memory=director.memory(row);
    let {answer,facts}=chatTurn(question,row,lang,time,memory),source='local';
    if(available()){
     const token=pending=new AbortController();
     director.chatGesture('listen');
     const card=characterContext(director,row,lang,title);
     input.disabled=send.disabled=true;
     prompt.textContent=question;
     status.textContent=text('Thinking…','正在思考…');
     const result=await ask({question,row,card,memory,time,turns:turns.filter(t=>t.source==='DeepSeek').map(({question,answer})=>({question,answer})),online:true,signal:token.signal});
     if(token!==pending||director.active()!==row)return;
     pending=null;input.disabled=send.disabled=false;
     ({answer,source}=result);
     status.textContent=source==='DeepSeek'?text('DeepSeek · AI reply','DeepSeek · AI 回复'):text('Online service unavailable · local reply','在线服务暂不可用 · 本地回复');
    }
    const saved=director.remember(facts);
    if(!saved&&profile.memory!==false&&facts&&Object.keys(facts).length)
     toast(text('Saved for this session only','仅本次有效'));
    director.chatGesture(/where|direction|怎么走|在哪/i.test(question)?'guide':/remember|记得/i.test(question)?'reminder':'info');
    turns=[...turns.slice(-11),{question,answer,source}];
    suggestions.replaceChildren();transcript();latest();input.focus({preventScroll:true});
   }
   form.onsubmit=event=>{
    event.preventDefault();
    const question=input.value.trim();
    input.value=draft='';submit(question);
   };
   requestAnimationFrame(()=>{if(log.isConnected)latest();});
  }
  hud.append(captions,choices);
  if(focusChoice)(input??options[0]??tools.firstElementChild)?.focus({preventScroll:true});
 }
 function open(id){
  if(!director.open(id))return false;
  returning=!!director.memory(director.active()).visits;
  turns=[];chatting=false;draft='';quiet();begin();
  const {branches,simple}=director.topics();
  if(branches.length===1&&!simple.length)director.selectTopic(branches[0].id);
  else if(!branches.length&&simple.length===1)director.selectLine(simple[0].id);
  render(true);return true;
 }
 function key(e){
  if(!isOpen()||e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return false;
  if(e.code==='Escape'){if(!e.repeat)close();return true;}
  if(chatting)return false;
  if(e.repeat&&(e.code==='Enter'||e.code==='Space'))return true;
  if(e.code==='Backspace'){if(!e.repeat)previous();return true;}
  const n=/^(?:Digit|Numpad)([1-8])$/.exec(e.code);
  if(n){if(!e.repeat)options[Number(n[1])-1]?.click();return true;}
  if(['ArrowUp','ArrowDown'].includes(e.code)&&options.length){
   const i=options.indexOf(document.activeElement),step=e.code==='ArrowUp'?-1:1;
   const target=options[(i<0?(step<0?options.length-1:0):(i+step+options.length)%options.length)];
   target.focus({preventScroll:true});target.scrollIntoView?.({block:'nearest'});
   return true;
  }
  return false;
 }
 const settings=createTimetable({director,text,language,title,findGuide,canGuide});
 return {settings,open,close,isOpen,key,refresh:()=>{if(isOpen())render(true);}};
}
