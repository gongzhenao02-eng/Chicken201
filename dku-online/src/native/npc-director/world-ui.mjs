import {npcWords} from './world-runtime.mjs';
import {speakLine,stopSpeech} from './src/speech.mjs';

export function worldNpcUi({director,language,hud,begin=()=>{},resume=()=>{},mark,title,toast,voice}) {
 const text=(en,zh)=>language()==='zh'?zh:en;
 let epoch=0,options=[];
 function quiet(){epoch++;voice(false);stopSpeech();}
 function isOpen(){return Boolean(director.active());}
 function close(){
  const had=isOpen();quiet();director.close();options=[];hud.hidden=true;hud.replaceChildren();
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
  const name=document.createElement('strong');name.textContent=npcWords(n.name,lang);
  const reply=document.createElement('p');reply.setAttribute('aria-live','polite');
  reply.textContent=node?npcWords(node.say,lang):text('What would you like to ask?','想问点什么？');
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
  if(node)button(tools,text('Listen','朗读'),async()=>{
   quiet();const token=epoch,loc=node.say[lang]?lang:(lang==='en'?'zh':'en');
   const ok=await speakLine(reply.textContent,loc,{onStart(){if(token===epoch)voice(true);}});
   if(token!==epoch)return;voice(false);
   if(!ok)toast(text('No matching voice installed on this device.','当前设备未安装对应语言的语音。'));
  });
  if(node?.gesture==='guide')button(tools,text('Mark on map','在地图上标记'),()=>{close();mark(n.place);});
  if(node&&node.choices?.length&&(director.canBack()||multiple()))
   button(tools,director.canBack()?text('Previous reply','返回上句'):text('All topics','所有话题'),previous);
  button(tools,text('End conversation','结束对话'),close);
  // Choice list first in the keyboard sequence; captions remain visible underneath.
  hud.append(choices,captions);
  if(focusChoice)(options[0]??tools.firstElementChild)?.focus({preventScroll:true});
 }
 function open(id){
  if(!director.open(id))return false;
  quiet();begin();
  const {branches,simple}=director.topics();
  if(branches.length===1&&!simple.length)director.selectTopic(branches[0].id);
  else if(!branches.length&&simple.length===1)director.selectLine(simple[0].id);
  render(true);return true;
 }
 function key(e){
  if(!isOpen()||e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return false;
  if(e.code==='Backspace'){if(!e.repeat)previous();return true;}
  if(e.repeat&&(e.code==='Enter'||e.code==='Space'))return true;
  if(e.code==='Escape'){if(!e.repeat)close();return true;}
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
  const top=document.createElement('p');top.textContent=text('Add NPCs or update a conversation with a Director JSON file. Changes stay on this device.','导入 Director JSON 可添加 NPC 或更新对话。改动仅保存在本机。');
  parent.append(top);
  const load=document.createElement('input');load.id='director-import';load.type='file';load.accept='.json,application/json';
  const label=document.createElement('label');label.htmlFor=load.id;label.textContent=text('Import NPC JSON','导入 NPC JSON');parent.append(label,load);
  const status=document.createElement('p');status.className='director-import-status';status.setAttribute('role','status');parent.append(status);
  load.onchange=async e=>{
   const f=e.target.files?.[0];if(!f)return;
   try{if(f.size>16_000_000)throw Error('File must be smaller than 16 MB.');
    const result=director.import(JSON.parse(await f.text()));
    status.textContent=result.saved?text(result.conversationCount?'Conversation imported.':'NPC roster imported.',result.conversationCount?'对话已导入。':'NPC 名单已导入。'):text('Imported for this session only.','仅导入到当前会话。');
   }catch(e){status.textContent=e.message;}finally{load.value='';}
  };
  const template=document.createElement('select');template.id='director-building';
  for(const r of director.all())if(r.n.id.startsWith('guide-'))template.add(new Option(title(r.n.place),r.n.id));
  const pl=document.createElement('label');pl.htmlFor=template.id;pl.textContent=text('Copy a guide to edit its placement, route, or lines','复制向导以修改位置、路线或台词');
  parent.append(pl,template);
  const tools=document.createElement('div');tools.className='director-tools';parent.append(tools);
  const b=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;tools.append(b);};
  b(text('Download guide JSON','下载向导 JSON'),()=>{const n=director.exportDefault(template.value);if(n)download({version:2,npc:n},n.id+'.json');});
  b(text('Export my NPCs','导出我的 NPC'),()=>download(director.export(),'dku-custom-npcs.json'));
  const editor=document.createElement('a');editor.href='npc-director/editor.html';editor.target='_blank';editor.rel='noopener';editor.textContent=text('Open NPC Studio editor ↗','打开 NPC 编辑器 ↗');parent.append(editor);
 }
 return {settings,open,close,isOpen,key,refresh:()=>{if(isOpen())render(true);}};
}
