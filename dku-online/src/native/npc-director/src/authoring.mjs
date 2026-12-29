import {checkedId,normalizeConversations,normalizeMovement,createConversation} from './director.mjs';
import {normalizeProfile,expandCards} from './profiles.mjs';
const KEY='dku-npc-authoring-v1';
const GESTURES=['greet','guide','info','reminder'];
const short=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const words=(v,n)=>({en:short(v?.en,n),zh:short(v?.zh,n)});
const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2,10);
export const npcWords=(pair,locale)=>pair?.[locale]||pair?.[locale==='zh'?'en':'zh']||'';
export function createNpcAuthoring({buildings,cast,storage,defaults=[],validateNpc=()=>{}}){
 const locations=new Set(buildings.map(x=>x.id)),models=new Set(cast.map(x=>x.id));let npcs=[];
 function normalize(x){
  if(/sk-[A-Za-z0-9_-]{16,}/.test(JSON.stringify(x)))throw Error('Remove credentials from NPC data.');
  if(!x||typeof x!=='object'||!locations.has(x.place)||!models.has(x.cast))throw Error('Select a valid location and character.');
  const name=words(x.name,90),role=words(x.role,100);
  if(!name.en&&!name.zh)throw Error('Enter an NPC name.');
  const conversations=normalizeConversations(x.conversations??[]);
  if(!Array.isArray(x.lines??[])||(x.lines?.length??0)>30||(!x.lines?.length&&!conversations.length))throw Error('Give the NPC at least one dialogue option or conversation.');
  const lines=(x.lines??[]).map(line=>{
   if(!line||typeof line!=='object')throw Error('Invalid dialogue option.');
   const choice=words(line.choice,70),hint=words(line.hint,88),reply=words(line.reply,1200);
   if((!choice.en&&!choice.zh)||(!reply.en&&!reply.zh))throw Error('Every option needs a button label and something to say.');
   return {id:short(line.id,72)||id(),choice,hint,reply,gesture:GESTURES.includes(line.gesture)?line.gesture:'info'};
  });
  if(new Set(lines.map(l=>l.id)).size!==lines.length)throw Error('Duplicate dialogue IDs.');
  const npc={id:x.id==null?id():checkedId(x.id,'NPC ID'),place:x.place,cast:x.cast,name,role,lines,...(conversations.length?{conversations}:{}),...(x.movement==null?{}:{movement:normalizeMovement(x.movement)}),...(x.scene==null?{}:{scene:checkedId(x.scene,'Scene ID')})};
  if(x.profile!=null)npc.profile=normalizeProfile(x.profile);
  validateNpc(npc);return npc;
 }
 function read(data){if(![1,2].includes(data?.version)||!Array.isArray(data.npcs)||data.npcs.length>200)throw Error('Expected a version 1 or 2 pack with at most 200 NPCs.');const list=data.npcs.map(normalize);if(new Set(list.map(x=>x.id)).size!==list.length)throw Error('Duplicate NPC IDs.');return list;}
 const envelope=()=>({version:npcs.some(x=>x.movement||x.conversations)?2:1,npcs});
 // Explicit imports are atomic. Only boot/restore can salvage valid records individually.
 let rejected=[],original=null;
 function persist(){
  try{
   if(!storage)return false;
   if(original!==null){
    storage.setItem(KEY+'.recovery',original);
    original=null;
   }
   storage.setItem(KEY,JSON.stringify(envelope()));rejected=[];
   return true;
  }catch{return false;}
 }
 function restore(){
  const old=storage?.getItem(KEY);
  npcs=[];rejected=[];original=null;
  if(!old)return;
  try{
   const data=JSON.parse(old);
   if(![1,2].includes(data?.version)||!Array.isArray(data.npcs)||data.npcs.length>200)
    throw Error('Invalid saved roster.');
   const seen=new Set();
   for(const [index,row] of data.npcs.entries()){
    try{
     const n=normalize(row);
     if(seen.has(n.id))throw Error('Duplicate ID');
     seen.add(n.id);npcs.push(n);
    }catch(e){rejected.push({id:typeof row?.id==='string'?row.id.slice(0,72):'#'+(index+1),reason:e.message});}
   }
  }catch(e){rejected.push({id:'JSON',reason:e.message});}
  if(rejected.length)original=old;
 }
 function recovery(){
  let raw=original;
  try{raw??=storage?.getItem(KEY+'.recovery');}catch{}
  return {issues:rejected.slice(),raw};
 }
 try{restore()}catch{}
 return {restore,recovery,validate:normalize,at:place=>structuredClone(npcs.filter(x=>x.place===place)),get:key=>structuredClone(npcs.find(x=>x.id===key)||null),
  put(data){const npc=normalize(data),map=new Map(npcs.map(x=>[x.id,x]));map.set(npc.id,npc);if(map.size>200)throw Error('The NPC pack is full.');npcs=[...map.values()];return {npc:structuredClone(npc),saved:persist()};},
  remove(key){npcs=npcs.filter(x=>x.id!==key);return persist();},export:()=>structuredClone(envelope()),
  import(data){
   let list,conversationCount=0;
   if(data?.version===3){
    list=read({version:2,npcs:expandCards(data,[...defaults,...npcs])});
   }else if(data?.version===2&&data.npcId!=null){
    if(data.npcs!=null||data.npc!=null)throw Error('A conversation update cannot include a new roster.');
    const target=checkedId(data.npcId,'Target NPC ID');
    const npc=npcs.find(n=>n.id===target)||defaults.find(n=>n.id===target);
    if(!npc)throw Error('No custom NPC with ID '+data.npcId+'. Import that NPC first.');
    const incoming=normalizeConversations(data.conversations);
    if(!incoming.length)throw Error('Include at least one conversation.');
    const all=new Map((npc.conversations??[]).map(c=>[c.id,c]));
    for(const c of incoming)all.set(c.id,c);
    list=[normalize({...npc,conversations:[...all.values()]})];conversationCount=incoming.length;
   }else if(data?.version===2&&data.npc!=null){
    if(data.npcs!=null)throw Error('Provide either npc or npcs, not both.');
    list=read({version:2,npcs:[data.npc]});
   }else list=read(data);
   const map=new Map(npcs.map(x=>[x.id,x]));for(const npc of list)map.set(npc.id,npc);
   if(map.size>200)throw Error('The merged pack exceeds 200 NPCs.');
   npcs=[...map.values()];return {count:list.length,conversationCount,saved:persist(),ids:list.map(n=>n.id)};
  }
 };
}
export function mountNpcAuthoring({buildings,cast,storage,defaults=[],getPlace,lang,onNpc,onLine,onPlace,onStatus,onConversation,defaultNpc,validateNpc}){
 const store=createNpcAuthoring({buildings,cast,storage,defaults,validateNpc}),make=(tag,text='')=>{const el=document.createElement(tag);el.textContent=text;return el;};
 const resolve=key=>store.get(key)??defaults.find(n=>n.id===key);
 function guides(){
  const rows=new Map(defaults.map(n=>[n.id,n]));
  for(const n of store.export().npcs)rows.set(n.id,n);
  return [...rows.values()];
 }
 const tr=(en,zh)=>lang()==='zh'?zh:en;
 const pick=make('select'),picker=make('div'),buttons=make('div'),popup=make('dialog');
 picker.className='npc-picker';buttons.className='choices npc-custom-choices';buttons.hidden=true;popup.className='npc-author-dialog';
 const add=make('button'),edit=make('button'),visible=make('label');
 for(const b of [add,edit])b.type='button';visible.append(pick);picker.append(visible,add,edit);
 document.querySelector('.scene-head').after(picker);document.querySelector('.talk .bubble').after(buttons);document.body.append(popup);
 popup.innerHTML='<form class="npc-author-form"><div class="dialog-top"><h2></h2><button type="button" data-n="close" aria-label="Close">✕</button></div><p data-n="help"></p><div data-n="fields"></div><div data-n="lines"></div><button type="button" data-n="more"></button><div class="tools"><button type="button" data-n="export"></button><label class="button" data-n="importLabel"><span></span><input data-n="import" type="file" accept=".json,application/json" hidden></label><button type="button" data-n="delete" hidden></button></div><p data-n="status" role="status"></p><div class="dialog-foot"><button class="primary" data-n="save"></button></div></form>';
 const sel=k=>popup.querySelector('[data-n="'+k+'"]'),form=popup.querySelector('form'),lines=sel('lines');let active='',draft=null,activeLine='',revision=0,branch=null;
 function labelInput(group,name,value,area=false,limit=100){const label=make('label',name);const field=make(area?'textarea':'input');field.maxLength=limit;field.value=value||'';label.append(field);group.append(label);return field;}
 const readPair=pair=>({en:pair.en.value,zh:pair.zh.value});
 function option(v,t){const o=make('option',t);o.value=v;return o;}
 function pairUi(container,en,zh,pair,area=false,size=100){const cols=make('div');cols.className='editrow';container.append(cols);return {en:labelInput(cols,en,pair?.en,area,size),zh:labelInput(cols,zh,pair?.zh,area,size)};}
 function addLine(line={}){
  const field=make('fieldset'),legend=make('legend',tr('Dialogue option','对话选项'));
  field.append(legend);
  const primary=lang()==='zh'?'zh':'en',secondary=primary==='en'?'zh':'en';
  const createFields=(group,l)=>[
   labelInput(group,tr('Button label','按钮文案'),line.choice?.[l],false,70),
   labelInput(group,tr('What the NPC says','NPC 回复'),line.reply?.[l],true,1200),
   labelInput(group,tr('Short overhead bubble (optional)','短气泡（选填）'),line.hint?.[l],false,88)
  ];
  const first=createFields(field,primary);
  const extra=make('details'),summary=make('summary',tr('Add Chinese translation','添加英文翻译'));
  extra.append(summary);const second=createFields(extra,secondary);extra.open=!!(line.choice?.[secondary]||line.reply?.[secondary]);field.append(extra);
  const pairAt=i=>({[primary]:first[i].value,[secondary]:second[i].value});
  const label=make('label',tr('Gesture','手势')),g=make('select');
  [['greet','Wave','打招呼'],['guide','Point','指路'],['info','Explain','介绍'],['reminder','Nod','点头']].forEach(([v,en,zh])=>g.append(option(v,tr(en,zh))));
  g.value=line.gesture||'info';label.append(g);field.append(label);
  const remove=make('button',tr('Remove option','移除选项'));remove.type='button';remove.onclick=()=>field.remove();field.append(remove);
  field.readLine=()=>({id:line.id,choice:pairAt(0),reply:pairAt(1),hint:pairAt(2),gesture:g.value});lines.append(field);
 }
 function button(label,handler){const b=make('button',label);b.type='button';b.onclick=handler;return b;}
 function reply(npc,line){
  activeLine=line.id;
  for(const bt of buttons.children)if(bt.dataset.line)bt.setAttribute('aria-pressed',String(bt.dataset.line===activeLine));
  return onLine(npc,line);
 }
 function say(npc,node){
  return reply(npc,{...node,reply:node.id==='hello'&&npc.profile?.greeting?npc.profile.greeting:node.say});
 }
 function stop(npc,notify=true){
  branch?.close();branch=null;activeLine='';
  if(notify)onConversation?.(false,npc);
  sync();
 }
 function startBranch(npc,c){
  branch?.close();branch=createConversation(c,npc.profile);onConversation?.(true,npc);
  sync();buttons.firstElementChild?.focus();return say(npc,branch.current());
 }
 function choose(npc,session,i){
  if(session!==branch)return;
  const node=session.choose(i);
  if(!node){stop(npc);buttons.firstElementChild?.focus();return;}
  sync();buttons.firstElementChild?.focus();return say(npc,node);
 }
 function sync(){
  const list=guides().filter(n=>n.place===getPlace());if(!list.some(n=>n.id===active)){active='';activeLine='';branch=null;}
  pick.setAttribute('aria-label',tr('Choose an NPC','选择 NPC'));pick.replaceChildren(option('',tr('Classic preview','旧版预览')),...list.map(n=>option(n.id,npcWords(n.name,lang())+(npcWords(n.role,lang())?' · '+npcWords(n.role,lang()):''))));pick.value=active;
  add.textContent=tr('+ Add NPC','＋添加 NPC');edit.textContent=active?tr('Edit NPC','编辑 NPC'):tr('Edit guide','编辑向导');edit.hidden=!active&&(!defaultNpc||list.length>0);
  const npc=resolve(active);document.querySelector('.talk .choices').hidden=!!npc;buttons.hidden=!npc;
  const session=branch,node=session?.current();
  if(node){
   if(!node.choices.length){
    buttons.replaceChildren(button(tr('Continue','继续'),()=>stop(npc)));
    return;
   }
   buttons.replaceChildren(...node.choices.map((ch,i)=>button(npcWords(ch.label,lang()),()=>choose(npc,session,i))));
   return;
  }
  const opts=[...(npc?.conversations||[]).map(c=>button(npcWords(c.title,lang()),()=>startBranch(npc,c))),
   ...(npc?.lines||[]).map(line=>{const b=button(npcWords(line.choice,lang()),()=>{onConversation?.(true,npc);return reply(npc,line)});b.dataset.line=line.id;b.setAttribute('aria-pressed',String(line.id===activeLine));return b;})];
  buttons.replaceChildren(...opts);
 }
 async function activate(key,{autoReply=true}={}){
  const n=++revision;active=key;activeLine='';branch=null;sync();const npc=resolve(active);
  await onNpc(npc);
  if(n===revision&&autoReply&&npc?.lines.length&&!npc.conversations?.length&&!npc.movement)return reply(npc,npc.lines[0]);
 }
 function open(npc){
  sel('close').setAttribute('aria-label',tr('Close','关闭'));
  popup.querySelector('h2').textContent=npc?.id?tr('Edit NPC','编辑 NPC'):npc?tr('Copy default guide','复制默认向导'):tr('Add an NPC','添加 NPC');
  sel('help').textContent=tr('Choose a role and character, then write what the NPC says. One language is enough. Saving updates the campus in this browser.','选择角色和用途，再编写对话。可只填写一种语言。保存后本浏览器的校园会同步更新。');
  sel('status').textContent='';sel('more').textContent=tr('+ Add dialogue option','＋添加对话选项');sel('save').textContent=tr('Save and preview','保存并预览');sel('export').textContent=tr('Export NPCs','导出 NPC');sel('importLabel').querySelector('span').textContent=tr('Import NPCs','导入 NPC');sel('delete').textContent=tr('Delete this NPC','删除此 NPC');sel('delete').hidden=!store.get(npc?.id);
  if(defaults.some(n=>n.id===npc?.id))sel('delete').textContent=tr('Restore original guide','恢复原向导');
  const fields=sel('fields');fields.replaceChildren();
  const nm=pairUi(fields,tr('Name · EN','名称 · EN'),tr('Name · 中文','名称 · 中文'),npc?.name,false,90);
  const ro=pairUi(fields,tr('Role or purpose · EN','用途 · EN'),tr('Role or purpose · 中文','用途 · 中文'),npc?.role,false,100);
  const place=make('select'),model=make('select'),lp=make('label',tr('Location','地点')),lm=make('label',tr('Character model','角色模型'));
  for(const b of buildings)place.append(option(b.id,npcWords(b,lang())));for(const c of cast)model.append(option(c.id,npcWords(c,lang())||c.label||c.id));
  place.value=npc?.place||getPlace();if(npc)model.value=npc.cast;lp.append(place);lm.append(model);const col=make('div');col.className='editrow';col.append(lp,lm);fields.append(col);
  const advanced=make('details'),summary=make('summary',tr('Personality, routine & dialogue (JSON)','性格、日程与分支对话（JSON）'));
  advanced.append(summary);
  const profile=labelInput(advanced,tr('Personality, offline replies & schedule (JSON)','性格、离线回答与日程（JSON）'),npc?.profile?JSON.stringify(npc.profile,null,2):'',true,100000);
  profile.placeholder='{"personality":"Warm and curious"}';
  const move=labelInput(advanced,tr('Movement JSON','移动 JSON'),npc?.movement?JSON.stringify(npc.movement,null,2):'',true,50000);
  move.placeholder='{"mode":"stay","home":[0,0,0]}';
  const branches=labelInput(advanced,tr('Conversations JSON (array)','对话 JSON（数组）'),npc?.conversations?JSON.stringify(npc.conversations,null,2):'',true,16000000);
  branches.placeholder='[]';fields.append(advanced);
  const parse=(field,name)=>{if(!field.value.trim())return undefined;try{return JSON.parse(field.value);}catch(e){throw Error(name+': '+e.message);}};
  lines.replaceChildren();for(const l of (npc?.lines||[{gesture:'greet'}]))addLine(l);
  const check=button(tr('Check route','检查路线'),()=>{
   try{
    const plan=validateNpc(store.validate(draft.read()));
    sel('status').textContent=plan.length?plan.map(t=>t.at+'  '+Math.round(t.meters)+' m  '+t.minutes+tr(' campus min',' 校园分钟')).join('  /  '):tr('No scheduled travel.','没有定时出行。');
   }catch(e){sel('status').textContent=e.message;}
  });
  if(validateNpc)fields.append(check);
  draft={npc,read:()=>({id:npc?.id,scene:npc?.scene,profile:parse(profile,'Profile JSON'),place:place.value,cast:model.value,name:readPair(nm),role:readPair(ro),lines:[...lines.children].map(x=>x.readLine()),movement:parse(move,'Movement JSON'),conversations:parse(branches,'Conversations JSON')})};popup.showModal();
 }
 pick.onchange=()=>activate(pick.value);add.onclick=()=>open(null);edit.onclick=()=>{
  const guide=defaults.find(n=>n.place===getPlace());
  open(resolve(active)||store.get(guide?.id)||guide||defaultNpc?.());
 };
 sel('close').onclick=()=>popup.close();sel('more').onclick=()=>{if(lines.children.length<30)addLine()};
 form.onsubmit=async e=>{e.preventDefault();try{
  const {npc,saved}=store.put(draft.read());popup.close();if(npc.place!==getPlace())await onPlace?.(npc.place);
  await activate(npc.id);if(!saved)onStatus?.(tr('Saved for this session only. Export to keep it.','仅保存在本次会话，请导出备份。'));
 }catch(e){if(popup.open)sel('status').textContent=e.message;else onStatus?.(e.message);}};
 sel('delete').onclick=async()=>{
  const key=draft?.npc?.id,original=defaults.find(n=>n.id===key);
  if(!key||!confirm(original?tr('Restore the original guide?','恢复原向导？'):tr('Delete this custom NPC?','删除此自定义 NPC？')))return;
  const saved=store.remove(key);popup.close();
  if(original&&original.place!==getPlace())await onPlace(original.place);
  await activate(original?.id??guides().find(n=>n.place===getPlace())?.id??'');
  if(!saved)onStatus?.(tr('Changed for this session only.','仅在本次会话中生效。'));
 };
 sel('export').onclick=()=>{const uri=URL.createObjectURL(new Blob([JSON.stringify(store.export(),null,2)],{type:'application/json'})),a=make('a');a.href=uri;a.download='dku-custom-npcs.json';a.click();setTimeout(()=>URL.revokeObjectURL(uri),5000);};
 async function importFile(f){
  if(!f)return;if(f.size>16_000_000)throw Error('The NPC pack is too large.');
  const res=store.import(JSON.parse((await f.text()).replace(/^\uFEFF/,'')));
  const selected=res.ids.length===1?store.get(res.ids[0]):resolve(active);
  if(selected){
   if(selected.place!==getPlace())await onPlace?.(selected.place);
   await activate(selected.id,{autoReply:false});
  }else sync();
  return tr(res.conversationCount?'Imported '+res.conversationCount+(res.conversationCount===1?' conversation.':' conversations.'):'Imported '+res.count+(res.count===1?' NPC.':' NPCs.'),
             res.conversationCount?'已导入 '+res.conversationCount+' 段对话。':'已导入 '+res.count+' 个 NPC。')+
   (res.saved?'':tr(' Saved for this session only.',' 仅保存在本次会话。'));
 }
 sel('import').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{const msg=await importFile(f);popup.close();onStatus?.(msg);}catch(error){sel('status').textContent=error.message;}finally{e.target.value='';}};
 return {sync,importFile,guides,activate,end(){const n=resolve(active);if(n)stop(n);},
  reset(){revision++;active='';activeLine='';branch=null;sync();},
  current(){return resolve(active);},
  refresh(){sync();const n=resolve(active);if(!n)return;const node=branch?.current();if(node)return say(n,node);const line=n.lines.find(l=>l.id===activeLine);if(line)return reply(n,line);},store};
}
