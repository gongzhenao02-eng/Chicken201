import {portrait} from './portrait.mjs';
import {createMovement,routeProjection} from './director.mjs';
import {mountNpcAuthoring,npcWords} from './authoring.mjs';
import {createNpcSystem,mountNpcSystem} from './npc-system.mjs';
import {createCastDefaults} from './cast-defaults.mjs';
import {speakLine,stopSpeech} from './speech.mjs';
const $=id=>document.getElementById(id);
const by=(en,zh)=>({en,zh});
const strings={
 importScript:by('Import NPC JSON','导入 NPC JSON'),stay:by('Stay at home','原地停留'),roam:by('Roam a route','沿路线巡游'),wander:by('Wander nearby','在附近漫游'),moving:by('Walking','行走中'),waiting:by('At rest','停留中'),paused:by('Paused for conversation','对话时暂停'),moveMap:by('Top-down NPC movement preview','NPC 移动俯视预览'),chooseTopic:by('Choose something to talk about.','选择一个话题开始对话。'),
 lab:by('NPC Studio','向导工作室'),standalone:by('Browser workspace','本机工作区'),eyebrow:by('CAMPUS COMPANIONS','校园伙伴'), heading:by('Campus guides','校园向导'),intro:by('Choose a guide to preview their motion and dialogue. Saved edits apply to the campus in this browser.','选择向导预览动作和对话。保存后，当前浏览器里的校园将同步更新。'),
 directory:by('Campus directory','校园地点'),search:by('Find a guide or place…','搜索向导或地点…'),station:by('Home station','向导站'),edit:by('Customize','自定义'),anime:by('Anime','动漫'),original:by('Original','原始材质'),motion:by('Motion','动作'),asset:by('Character preview','角色预览'),talk:by('Conversation','对话'),talkTitle:by('Dialogue preview','对话预览'),
 greet:by('Say hello','打个招呼'),guide:by('Show me the way','帮我找路'),info:by('What’s here?','这里有什么？'),reminder:by('Any reminders?','有什么提醒？'),listen:by('Listen','听语音'),marker:by('Show marker','查看标记'),editHelp:by('Edit this building’s guide. Changes stay in this browser until exported.','编辑这栋建筑的向导。修改保存在当前浏览器，可单独导出。'),cast:by('Character','角色'),advanced:by('Placement & exchange','放置位置与导入导出'),anchor:by('NPC anchor (x, y, z; blank keeps default)','向导坐标（x, y, z；留空用默认值）'),export:by('Export overrides','导出修改'),import:by('Import overrides','导入修改'),reset:by('Reset this guide','重置此向导'),save:by('Save changes','保存修改'),name:by('Display name','显示名称'),
 loading:by('Loading character…','正在加载角色…'),no3d:by('3D preview unavailable on this device','此设备暂不支持 3D 预览'),noCast:by('No packaged character at this stop','此处暂无角色资源'),closeTalk:by('End conversation','结束对话'),greeting:by('Greeting','打招呼'),guiding:by('Giving directions','指路中'),explaining:by('Explaining','介绍中'),reminding:by('Giving a reminder','提醒中'),listening:by('Listening','倾听中'),speaking:by('Speaking','说话中'),voiceFail:by('No installed voice for this language. The caption is still available.','设备没有安装此语言的语音，仍可阅读字幕。'),voiceWait:by('Reading aloud…','正在朗读…'),default:by('Use building default','跟随建筑默认值'),saved:by('Changes saved.','已保存。'),memoryOnly:by('Browser storage unavailable. Export to keep the changes.','浏览器无法保存，请导出以保留修改。'),imported:by('Overrides loaded and saved.','已导入并保存修改。'),noResults:by('No buildings match.','未找到建筑。'),ready:by('Live 3D preview','实时 3D 预览'),static:by('Static character','静态角色'),rig:by('Preview only · rig not matched','仅预览 · 骨骼未匹配'),motionFallback:by('Preview only · motions failed to load','仅预览 · 动作加载失败'),source:by('Campus reference ↗','校园资料 ↗'), schematic:by('Campus location sketch, not a walking route','校园地点示意图，非步行路线'),arrival:by('Show reminder on first arrival','首次到达时显示提醒'),
 'Idle':by('Idle','待机'),'Walk forward':by('Walk','行走'),'Run forward':by('Run','跑步'),'Sit down':by('Sit down','坐下'),'Bench idle':by('Seated idle','坐姿待机'),'Stand up':by('Stand up','起身'),'Idle fidget':by('Idle fidget','待机小动作')
};
let movePreview=null,moveEpoch=0,isConversing=false;
let locale='en',current='',intent='greet',currentResponse,view=null,modelToken=0,castIndex=[], rows=[],system,controller,previewCast='',anime=true,talkToken=0,physicalCue='',author=null,authoredNpc=null;
locale=window.DKU112?.lang||locale;
const t=k=>strings[k]?.[locale]||k;
const label=b=>b?.[locale]||b?.en||'';
const intents=['greet','guide','info','reminder'];
const motionLabels={greet:'greeting',guide:'guiding',info:'explaining',reminder:'reminding',listen:'listening',talk:'speaking'};
function updateCue(cue){physicalCue=cue;const node=$('gestureStatus');node.textContent=motionLabels[cue]?t(motionLabels[cue]):'';node.hidden=!cue;}
function resetVoice(){talkToken++;view?.speak(false);stopSpeech();}

function setBehavior(m,modelId){
 const epoch=++moveEpoch;movePreview=null;isConversing=false;
 view?.travel(null);$('behavior').hidden=!m;
 if(!m)return;
 const {project}=routeProjection(m),movement=createMovement(m,modelId);
 const svg=$('behaviorMap'),el=(name,attributes)=>{
  const e=document.createElementNS('http://www.w3.org/2000/svg',name);
  for(const [k,v] of Object.entries(attributes))e.setAttribute(k,String(v));
  return e;
 };
 const map=p=>{const [x,z]=project(p);return [80+x*34,44+z*34];};
 const draw=[];
 if(m.mode==='wander')draw.push(el('circle',{cx:80,cy:44,r:34,class:'move-boundary'}));
 if(m.mode==='roam'){
  const route=[m.home,...m.waypoints,...(m.loop?[m.home]:[])];
  draw.push(el('polyline',{points:route.map(p=>map(p).join(',')).join(' '),class:'move-path'}));
  for(const p of m.waypoints){const [cx,cy]=map(p);draw.push(el('circle',{cx,cy,r:2.7,class:'move-point'}));}
 }
 const origin=el('circle',{cx:80,cy:44,r:6,class:'move-origin'});
 const marker=el('circle',{cx:80,cy:44,r:3.5,class:'move-npc'});
 svg.replaceChildren(...draw,origin,marker);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let last=performance.now(),status='',lastMode='',lastX,lastY;
 function frame(now){
  if(epoch!==moveEpoch)return;
  const sample=movement.sample(document.hidden?0:(now-last)/1000,isConversing||reduced.matches);last=now;
  const [cx,cy]=map(sample.position);
  if(cx!==lastX){marker.setAttribute('cx',cx);lastX=cx;}
  if(cy!==lastY){marker.setAttribute('cy',cy);lastY=cy;}
  const mode=t(m.mode);
  if(lastMode!==mode){$('behaviorMode').textContent=mode;lastMode=mode;}
  const state=t(isConversing?'paused':sample.moving?'moving':'waiting');
  if(status!==state){$('behaviorState').textContent=state;status=state;}
  const [x,z]=project(sample.position);
  if(previewCast&&movePreview)view?.travel({x:x*.57,z:z*.21,heading:sample.heading,moving:sample.moving,paused:isConversing||reduced.matches});
  requestAnimationFrame(frame);
 }
 movePreview={m};requestAnimationFrame(frame);
}
function translate(){
 document.documentElement.lang=locale==='zh'?'zh-CN':'en';
 document.title='DKU Online · '+t('lab');
 document.querySelectorAll('[data-t]').forEach(x=>x.textContent=t(x.dataset.t));
 document.querySelectorAll('button[data-intent]').forEach(x=>x.textContent=t(x.dataset.intent));
 const zh=locale==='zh';
 $('language').textContent=zh?'English':'中文';
 $('language').setAttribute('aria-label',zh?'切换至英文':'Switch to Chinese');
 $('close').setAttribute('aria-label',zh?'关闭':'Close');
 $('list').setAttribute('aria-label',t('directory'));
 $('behaviorMap').setAttribute('aria-label',t('moveMap'));
 document.querySelector('.card.scene').setAttribute('aria-label',t('asset'));
 $('search').placeholder=t('search');
}
function renderList(){
 const q=$('search').value.trim().toLocaleLowerCase(),guides=author?.guides()??[];
 const visible=rows.flatMap(b=>{
  const people=guides.filter(n=>n.place===b.id);
  return (people.length?people:[null]).filter(n=>[b.id,b.en,b.zh,n?.name.en,n?.name.zh,n?.cast].some(v=>v?.toLocaleLowerCase().includes(q))).map(n=>({b,n}));
 });
 $('list').replaceChildren(...visible.map(({b,n})=>{
  const bt=document.createElement('button');bt.type='button';bt.className='building';bt.dataset.id=b.id;
  if(n){
   const words=document.createElement('span'),home=document.createElement('small');
   words.textContent=npcWords(n.name,locale);home.textContent=label(b);words.append(home);
   bt.append(portrait(n.cast),words);
  }else bt.textContent=label(b);
  bt.setAttribute('aria-pressed',String(b.id===current&&(!authoredNpc||n?.id===authoredNpc.id)));
  bt.onclick=()=>selectBuilding(b.id,true,n?.id);return bt;
 }));
 const chosen=$('list').querySelector('[aria-pressed=true]');
 if(chosen){
  const box=chosen.getBoundingClientRect(),view=$('list').getBoundingClientRect();
  if(box.top<view.top||box.bottom>view.bottom)$('list').scrollTop+=box.top-view.top-6;
  if(box.left<view.left||box.right>view.right)$('list').scrollLeft+=box.left-view.left-6;
 }
 $('count').textContent=visible.length?(locale==='en'?visible.length+' results':visible.length+' 个结果'):t('noResults');
}
function renderSchedule(npc){
 const schedule=npc?.profile?.schedule??[],panel=$('guide-schedule');
 panel.hidden=!schedule.length;
 const heading=document.createElement('h3');heading.textContent=locale==='zh'?'每日行程':'Daily schedule';
 panel.replaceChildren(heading,...schedule.map(stop=>{
  const row=document.createElement('div'),time=document.createElement('time');
  time.textContent=stop.at;row.append(time,npcWords(stop.activity,locale));return row;
 }));
}
function renderDialogue(r){
 currentResponse=r;const hint=$('guideHint');hint.hidden=!r.hint;hint.firstElementChild.textContent=r.hint;hint.dataset.intent=r.intent;$('speaker').textContent=r.speaker;$('line').textContent=r.text;
 $('pin').hidden=!r.waypoint;$('notice').textContent='';$('map').hidden=true;
 const src=system.resolve(r.id).building.source;$('sourceLink').hidden=r.intent!=='info'||!src;if(src){$('sourceLink').href=src;$('sourceLink').textContent=t('source');}
 document.querySelectorAll('button[data-intent]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.intent===intent)));
 $('endTalk').hidden=false;view?.interact(r.intent);return r;
}
async function selectIntent(k){resetVoice();intent=k;await controller.talk(current,k,locale);}
function options(clips){
 $('motion').replaceChildren(...clips.map(v=>new Option(t(v),v)));
}
async function selectBuilding(id,focus,guideId){
 if(!id)return;setBehavior(null);current=id;author?.reset();authoredNpc=null;$('edit').hidden=false;intent='greet';renderList();const npc=system.resolve(id);
 $('building').textContent=label(npc.building);$('name').textContent=npc.name[locale];if(focus)$('list').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
 const guide=author?.guides().find(n=>n.place===id&&(!guideId||guideId===n.id));
 if(guide){
  await author.activate(guide.id,{autoReply:false});
  if(focus)$('list').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  return;
 }
 await selectIntent('greet');const alert=system.arrivalReminder(id,locale);if(alert)$('notice').textContent=alert.text;await showCast(npc.cast);
}
async function showCast(id){
 const c=castIndex.find(x=>x.id===id);const token=++modelToken;
 $('lookName').textContent=c?.[locale]||c?.en||c?.label||'';
 if(!c){previewCast='';view?.clear();$('motionGroup').hidden=true;$('fallback').hidden=false;$('modelStatus').textContent=t('noCast');return}
 if(view&&previewCast===c.id){
   const selection=$('motion').value;
   $('motionGroup').hidden=!$('motion').options.length||Boolean(authoredNpc?.movement&&authoredNpc.movement.mode!=='stay');
   options([...$('motion').options].map(o=>o.value));$('motion').value=selection;
   $('modelStatus').textContent=t($('modelStatus').dataset.label||'ready');return;
 }
 $('motionGroup').hidden=true;$('modelStatus').dataset.label='loading';$('modelStatus').textContent=t('loading');$('fallback').hidden=false;previewCast='';
 try{
  if(!view){const mod=await import('./viewer.mjs');if(token!==modelToken)return;view=mod.createViewer($('viewer'),updateCue);}
  if(token!==modelToken)return;view.setAnime(anime);view.clear();
  const url=new URL('../assets/'+c.file,import.meta.url).href;
  const result=await view.load(url,c);
  if(token!==modelToken||!result)return;
  previewCast=c.id;options(result.clips);$('fallback').hidden=true;$('motionGroup').hidden=!result.clips.length||Boolean(authoredNpc?.movement&&authoredNpc.movement.mode!=='stay');
  if(!authoredNpc||isConversing) view.interact(intent);
  const status=result.warning==='rig'?'rig':result.warning?'motionFallback':result.clips.length?'ready':'static';
  $('modelStatus').dataset.label=status;$('modelStatus').textContent=t(status);
 }catch(e){if(token===modelToken){console.warn('Character preview:',e.message);$('modelStatus').textContent=t('no3d');}}
}
function drawMap(p){
 const svg=$('map'),plots=rows.filter(r=>r.navigation?.mapPoint);if(!plots.length)return;
 const points=plots.map(b=>b.navigation.mapPoint),xs=points.map(a=>a[0]),ys=points.map(a=>a[1]);
 const axis=(n,v,r)=>n+(v-Math.min(...r))* (n===16?188:92)/(Math.max(...r)-Math.min(...r)||1);
 svg.setAttribute('aria-label',t('schematic')+': '+p.label);svg.replaceChildren(...plots.map(b=>{const c=document.createElementNS('http://www.w3.org/2000/svg','circle');const [x,y]=b.navigation.mapPoint;c.setAttribute('cx',axis(16,x,xs));c.setAttribute('cy',axis(15,y,ys));const selected=b.id===p.id;c.setAttribute('r',selected?6:2.7);c.setAttribute('fill',selected?'#106586':'#84bace');const name=document.createElementNS(c.namespaceURI,'title');name.textContent=label(b);c.append(name);return c}));svg.hidden=false;
}
function edit(){
 const n=system.resolve(current);const e=system.exportEdits()[current]||{};
 $('cast').replaceChildren(new Option(t('default'),''),
  ...castIndex.map(c=>new Option(c[locale]||c.en||c.id,c.id)));
 $('cast').value=e.cast||'';$('arrival').checked=n.remindOnArrival;$('anchor').value=e.anchor?.join(', ')||'';$('editStatus').textContent='';
 $('fields').replaceChildren(...['name',...intents].map(key=>{const row=document.createElement('div');row.className='editrow';for(const lang of ['en','zh']){const holder=document.createElement('div'),l=document.createElement('label'),f=document.createElement(key==='name'?'input':'textarea');f.id=key+'-'+lang;f.name=f.id;f.maxLength=1200;f.value=e[key]?.[lang]||'';f.placeholder=key==='name'?n.name[lang]:system.interact(current,key,lang).text;l.htmlFor=f.id;l.textContent=t(key)+' · '+(lang==='en'?'EN':'中文');holder.append(l,f);row.append(holder)}return row}));
 $('editor').showModal();
}
async function start(){
 translate();
 const mod=await import('../integration/buildings.mjs');
 const buildings=mod.buildings;
 let storage=null;try{storage=localStorage}catch{}
 try{const p=await fetch(new URL('../assets/cast.json',import.meta.url));if(p.ok){const json=await p.json();castIndex=Array.isArray(json)?json:json.cast||[]}}catch{}
 const defaults=createCastDefaults(buildings,castIndex);
 let guides=[];
 try{
  const res=await fetch(new URL('../../pack/npc-defaults.json',import.meta.url));
  if(res.ok)guides=(await res.json()).npcs;
 }catch{} // Standalone editor bundles can omit the campus pack.
 let validateNpc;
 if(guides.length){
  try{validateNpc=await (await import('./studio-routes.mjs')).studioRoutes(guides,castIndex);}
  catch(error){
   console.warn('NPC navigation unavailable',error.message);
   $('error').hidden=false;
   $('error').textContent=locale==='zh'?'地图未加载，无法验证或保存。请重新打开工作室。':'The campus map did not load. Reopen Studio to validate and save guides.';
   validateNpc=()=>{throw Error($('error').textContent);};
  }
 }
 system=createNpcSystem({buildings,defaults,storage,storageKey:'dku-npc-character-edition-v1'});rows=system.buildings;
 controller=mountNpcSystem({showDialogue:renderDialogue,setWaypoint(p){$('notice').textContent=t('schematic')+' · '+p.label;drawMap(p);return true}},system);
 if(document.body&&document.querySelector)author=mountNpcAuthoring({
  buildings,cast:castIndex,storage,defaults:guides,validateNpc,getPlace:()=>current,lang:()=>locale,onPlace:selectBuilding,
  onStatus:message=>{$('notice').textContent=message;},
  defaultNpc(){
   const n=system.resolve(current);
   return {place:current,cast:n.cast,name:n.name,role:by('Custom guide','自定义向导'),
    lines:intents.map(k=>{const en=system.interact(current,k,'en'),zh=system.interact(current,k,'zh');
      return {choice:strings[k],hint:by(en.hint,zh.hint),reply:by(en.text,zh.text),gesture:k};
    })};
  },
  async onNpc(npc){
   resetVoice();authoredNpc=npc;renderList();renderSchedule(npc);setBehavior(npc?.movement,npc?.id);$('edit').hidden=!!npc;
   if(!npc){const n=system.resolve(current);$('name').textContent=n.name[locale];await selectIntent('greet');await showCast(n.cast);return;}
   $('name').textContent=[npcWords(npc.name,locale),npcWords(npc.role,locale)].filter(Boolean).join(' · ');
   $('pin').hidden=true;$('sourceLink').hidden=true;$('map').hidden=true;
   currentResponse=null;$('line').textContent=t('chooseTopic');$('speaker').textContent='';$('guideHint').hidden=true;$('endTalk').hidden=true;
   await showCast(npc.cast);
  },
  onConversation(open){
   isConversing=open;
   if(!open){resetVoice();view?.closeTalk();currentResponse=null;$('line').textContent=t('chooseTopic');$('speaker').textContent='';$('guideHint').hidden=true;$('endTalk').hidden=true;}
  },
  onLine(npc,line){
   if(authoredNpc?.id!==npc.id)return;
   resetVoice();
   // A single-language line uses its own installed voice even when the UI language differs.
   const voiceLocale=line.reply[locale]?locale:(locale==='zh'?'en':'zh');
   intent=intents.includes(line.gesture)?line.gesture:'info';
   currentResponse={id:current,intent,locale:voiceLocale,speaker:npcWords(npc.name,locale),text:npcWords(line.reply,locale),hint:npcWords(line.hint,locale),waypoint:null};
   const h=$('guideHint');h.hidden=!currentResponse.hint;h.firstElementChild.textContent=currentResponse.hint;h.dataset.intent=intent;
   $('name').textContent=[currentResponse.speaker,npcWords(npc.role,locale)].filter(Boolean).join(' · ');
   $('speaker').textContent=currentResponse.speaker;$('line').textContent=currentResponse.text;$('endTalk').hidden=false;
   $('pin').hidden=true;$('sourceLink').hidden=true;$('map').hidden=true;$('notice').textContent='';view?.interact(intent);
  }
 });
 if(author){
  const issues=author.store.recovery().issues;
  if(issues.length&&$('error').hidden){
   $('error').hidden=false;
   $('error').textContent=(locale==='zh'?'已跳过无效记录。请在校园中下载备份。':'Invalid changes skipped. Download a backup in Campus NPCs. ')+issues.map(i=>i.id).join(', ');
  }
  $('scriptLabel').hidden=false;
  $('npcScript').onchange=async e=>{
   try{const msg=await author.importFile(e.target.files?.[0]);if(msg)$('notice').textContent=msg;}
   catch(error){$('notice').textContent=error.message;}
   finally{e.target.value='';}
  };
 }
 $('search').oninput=renderList;
 $('look').onclick=()=>{anime=!anime;view?.setAnime(anime);$('look').dataset.t=anime?'anime':'original';$('look').textContent=t($('look').dataset.t);$('look').setAttribute('aria-pressed',String(anime));};
 $('language').onclick=async()=>{locale=locale==='en'?'zh':'en';window.DKU112?.choose(locale,{reload:false});translate();updateCue(physicalCue);renderList();renderSchedule(authoredNpc);if(authoredNpc){$('building').textContent=label(system.resolve(current).building);$('name').textContent=[npcWords(authoredNpc.name,locale),npcWords(authoredNpc.role,locale)].filter(Boolean).join(' · ');if(!currentResponse)$('line').textContent=t('chooseTopic');author?.refresh();await showCast(authoredNpc.cast);return}author?.sync();$('building').textContent=label(system.resolve(current).building);$('name').textContent=system.resolve(current).name[locale];await selectIntent(intent);await showCast(system.resolve(current).cast)};
 document.querySelectorAll('button[data-intent]').forEach(x=>x.onclick=()=>selectIntent(x.dataset.intent));
 $('read').onclick=async()=>{
  if(!currentResponse)return;
  resetVoice();const token=talkToken,r=currentResponse;
  $('notice').textContent=t('voiceWait');
  const ok=await speakLine(r.text,r.locale,{
    onStart(){if(token===talkToken)view?.speak(true)},
    onBoundary(){if(token===talkToken)view?.beat()},
  });
  if(token===talkToken){view?.speak(false);$('notice').textContent=ok?'':t('voiceFail');}
 };
 $('endTalk').onclick=()=>{if(authoredNpc)author?.end();resetVoice();view?.closeTalk();$('guideHint').hidden=true;$('endTalk').hidden=true;$('notice').textContent='';};
 $('pin').onclick=()=>controller.mark(current,locale);
 $('motion').onchange=()=>view?.play($('motion').value);
 $('edit').onclick=edit;$('close').onclick=()=>$('editor').close();
 $('form').onsubmit=async e=>{e.preventDefault();try{
  const out={remindOnArrival:$('arrival').checked};if($('cast').value)out.cast=$('cast').value;
  const raw=$('anchor').value.trim();if(raw)out.anchor=raw.split(',').map(s=>s.trim()===''?NaN:Number(s.trim()));
  for(const k of ['name',...intents])out[k]={en:$(k+'-en').value,zh:$(k+'-zh').value};
  const stored=system.override(current,out);$('editor').close();await selectBuilding(current);$('notice').textContent=t(stored?'saved':'memoryOnly');
 }catch(error){$('editStatus').textContent=error.message}};
 $('reset').onclick=async()=>{const ok=system.reset(current);$('editor').close();await selectBuilding(current);$('notice').textContent=t(ok?'saved':'memoryOnly')};
 $('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(system.exportEdits(),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='dku-npc-overrides.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)};
 $('import').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>1048576)throw Error('Override file must be under 1 MB.');const remembered=system.importEdits(JSON.parse(await f.text()));$('editor').close();await selectBuilding(current);$('notice').textContent=t(remembered?'imported':'memoryOnly')}catch(error){$('editStatus').textContent=error.message}finally{e.target.value=''}};
 const id=new URLSearchParams(location.search).get('guide');
 const selected=author?.guides().find(n=>n.id===id);
 await selectBuilding(selected?.place??rows.find(b=>/academic/i.test(b.id+' '+b.en))?.id??rows[0]?.id,false,selected?.id);

}
start().catch(error=>{console.error(error);$('error').hidden=false;$('error').textContent='Could not start the NPC demo. '+error.message;});
