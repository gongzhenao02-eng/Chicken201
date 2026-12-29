import {npcWords} from './authoring.mjs';
import {routineAt} from './routines.mjs';
import {fields} from './memory.mjs';
import {portrait} from './portrait.mjs';

function download(value,name){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([typeof value==='string'?value:JSON.stringify(value,null,2)],{type:'application/json'}));
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
 }
function el(tag,content='',kind=''){
 const node=document.createElement(tag);node.textContent=content;
 if(kind)node.className=kind;
 return node;
}
function button(label,fn,kind){
 const b=el('button',label,kind);b.type='button';b.onclick=fn;return b;
}

export function createTimetable({director,text,language,title,findGuide,canGuide}){
 let selected='';
 const words=pair=>npcWords(pair,language());
 function sceneName(scene){
  if(scene==='campus')return text('Outdoors','室外');
  const place=director.scenePlace(scene);
  return place?title(place):scene;
 }
 return function settings(parent){
  const board=el('section','','director-timetable'),header=el('div','','guide-cover');
  parent.append(board);
  const picker=el('select'),identity=el('div','','guide-identity'),face=el('div','','guide-photo');
  picker.id='director-building';picker.setAttribute('aria-label',text('Choose a guide','选择向导'));
  const location=el('div','','guide-location'),display=el('time'),station=el('span');
  location.setAttribute('role','status');
  const change=step=>{
   picker.selectedIndex=(picker.selectedIndex+step+picker.length)%picker.length;
   draw();
  };
  function arrow(label,step){
   const b=button(step===1?'›':'‹',()=>change(step),'guide-step');
   b.setAttribute('aria-label',label);b.title=label;return b;
  }
  const controls=el('div','','guide-picker');
  controls.append(picker,arrow(text('Previous guide','上一位向导'),-1),arrow(text('Next guide','下一位向导'),1));
  identity.append(controls,location);header.append(face,identity);
  const navigation=el('div','','guide-nav'),daily=el('div'),files=el('div','','guide-files');
  const memories=el('div','','guide-files guide-memory');
  const scheduleTab=button(text('Daily schedule','每日行程'),()=>toggle('day'));
  const memoryTab=button(text('Memory','记忆'),()=>toggle('memory'));
  const editTab=button(text('Edit & import','编辑与导入'),()=>toggle('files'));
  const stamp=el('span',text('Campus time ','校园时间 '));stamp.append(display);
  navigation.append(scheduleTab,memoryTab,editTab,stamp);
  board.append(header,navigation,daily,memories,files);
  function toggle(which){
   for(const [id,b,panel] of [['day',scheduleTab,daily],['memory',memoryTab,memories],['files',editTab,files]]){
    b.setAttribute('aria-pressed',String(which===id));panel.hidden=which!==id;
   }
  }
  toggle('day');
  function showMemory(r){
   const m=director.memory(r);
   memories.replaceChildren();
   if(r.n.profile?.memory===false){
    memories.append(el('div',text('Memory is disabled for this guide.','这位向导的记忆已关闭。')));return;
   }
   const help=el('div',text('Try “Call me Kai”.','试试说“叫我小凯”。'));
   if(!m.visits){memories.append(help);return;}
   const name=words(r.n.name),summary=el('div',name+text(' remembers ',' 记得与你的 ')+m.visits+text(m.visits===1?' conversation.':' conversations.',' 次对话。'));
   if(m.scene)summary.append(el('small',text('Last conversation at ','上次对话时间 ')+m.time+' · '+sceneName(m.scene)));
   memories.append(summary);
   function edit(field){
    const saved=director.editMemory(r.n.id,field);showMemory(r);
    if(!saved)memories.append(el('strong',text('Storage unavailable. Change applies to this session only.','无法写入存储，改动仅在本次会话生效。')));
   }
   const labels={nickname:text('Nickname','昵称'),place:text('Favorite place','最喜欢的地点'),subject:text('Major','专业'),hobby:text('Hobby','爱好'),preference:text('Study style','学习偏好')};
   for(const field of fields)if(m[field]){
    const item=el('div','','guide-fact'),value=el('div'),forget=button(text('Forget','忘记'),()=>edit(field));
    forget.setAttribute('aria-label',text('Forget ','忘记')+labels[field]);
    const pref=m.preference==='quiet'?text('Quiet study','安静自习'):text('Group study','小组学习');
    value.append(el('small',labels[field]),el('strong',field==='preference'?pref:m[field]));
    item.append(value,forget);memories.append(item);
   }
   const clear=button(text('Clear memory','清空记忆'),()=>{
    if(confirm(text('Forget every saved fact and visit with '+name+'?', '确认清除与'+name+'的全部记忆和对话次数？')))edit('clear');
   });
   memories.append(clear);
  }
  const list=el('ol'),clock=el('form','','director-time'),time=el('input');
  time.type='time';time.value=director.clock();time.required=true;
  time.setAttribute('aria-label',text('Campus time','校园时间'));
  const advance=el('button',text('Advance campus clock','推进校园时间'));
  const skip=button(text('Next stop','下一站'),()=>{time.value=next.at;clock.requestSubmit();});
  let next;
  clock.onsubmit=e=>{e.preventDefault();director.advanceTo(time.value);director.saveLife();draw();};
  clock.append(time,advance,skip);
  if(findGuide&&canGuide())clock.append(button(text('Find guide','寻找向导'),()=>findGuide(director.get(selected))));
  daily.append(list,clock,el('small',text('Times show departures. Close this menu to resume walking.','行程显示出发时间。关闭菜单后继续行走。'),'guide-note'));
  const current=el('div','','guide-coordinates'),details=el('details');
  details.append(el('summary',text('Route coordinates and speeds','路线坐标与速度')),current);
  const editor=el('a',text('Open NPC Studio ↗','打开 NPC 编辑器 ↗'));
  editor.target='_blank';editor.rel='noopener';
  // A route audit walks every scheduled leg. Browsing guides or advancing
  // time never needs it until the user expands the coordinate inspector.
  function drawLegs(){
   const r=director.get(picker.value);if(!r)return;
   const [x,y]=director.coordinate(r.frame.position,r.scene);
   current.replaceChildren(el('code',r.n.cast+' / '+r.scene+' ('+Math.round(x)+', '+Math.round(y)+')'));
   try{
    for(const leg of director.validateNpc(r.n))if(leg.meters>0)
     current.append(el('code',leg.at+'   '+Math.round(leg.meters)+' m   '+leg.minutes+text(' campus min',' 校园分钟')));
   }catch(error){current.append(el('div',error.message));}
   for(const item of r.n.profile?.schedule??[]){
    const dest=item.destination;
    const point=dest==='home'?r.home.map:dest;
    if(point)current.append(el('code',item.at+'  '+point.scene+' ('+Math.round(point.x)+', '+Math.round(point.y)+')  '+(item.speed??r.n.movement?.speed??1.15)+' m/s'));
   }
  }
  details.ontoggle=()=>{if(details.open)drawLegs();};
  function draw(){
   const r=director.get(picker.value);if(!r)return;
   selected=r.n.id;showMemory(r);
   const schedule=r.n.profile?.schedule??[],now=director.clock();
   const routine=routineAt(r.n,now);next=routine.next;skip.disabled=!next||next===routine.now;
   display.textContent=now;display.dateTime=now;
   const atHome=Math.hypot(r.frame.position[0]-r.home.position[0],r.frame.position[2]-r.home.position[2])<1&&r.scene===r.home.scene;
   const here=atHome?title(r.n.place):sceneName(r.scene);
   const destination=stop=>stop?.destination==='home'?title(r.n.place):stop?.destination?sceneName(stop.destination.scene):'';
   const stop=r.stops.findLast(p=>p.at<=now)??r.stops.at(-1);
   const travel=stop&&(!r.route?.done||r.route.goal!==(stop.destination==='home'?r.home.map:stop.destination));
   const going=travel&&!(stop.destination==='home'&&atHome);
   station.textContent=here;
   location.replaceChildren(station);
   if(going)location.append(el('span',' → '+destination(stop)));
   if(r.waiting&&r.stop===stop)location.append(el('span',text(' (waiting for space)','（等待通行）')));
   if(r.retry&&r.stop===stop)location.append(el('span',text(' (waiting for a path)','（等待路线）')));
   face.replaceChildren(portrait(r.n.cast));
   editor.href='npc-director/editor.html?guide='+encodeURIComponent(selected)+'&lang='+(language()==='zh'?'zh':'en');
   if(details.open)drawLegs();
   list.replaceChildren();
   for(const item of schedule){
    const entry=el('li'),info=el('div'),place=destination(item);
    if(item===routine.now)entry.setAttribute('aria-current','time');
    info.append(el('span',words(item.activity)));
    if(place)info.append(el('small',place));
    entry.append(el('time',item.at),info);list.append(entry);
   }
   if(!schedule.length)list.append(el('li',text('No scheduled stops','暂无行程'),'guide-empty'));
  }
  function populate(id){
   picker.replaceChildren();
   for(const r of director.all())picker.add(new Option(words(r.n.name)+' · '+title(r.n.place),r.n.id));
   if(director.get(id))picker.value=id;
   draw();
  }
  picker.onchange=draw;populate(selected);
  const load=el('input');load.id='director-import';load.type='file';load.accept='.json,application/json';load.hidden=true;
  const upload=button(text('Import NPC JSON','导入 NPC JSON'),()=>load.click(),'guide-upload');
  const status=el('div','','director-import-status');status.setAttribute('role','status');
  load.onchange=async()=>{
   const f=load.files?.[0];if(!f)return;
   upload.disabled=true;
   try{
    if(f.size>16_000_000)throw Error(text('Choose a file under 16 MB.','请选择小于 16 MB 的文件。'));
    const result=director.import(JSON.parse((await f.text()).replace(/^\uFEFF/,'')));
    populate(result.ids.length===1?result.ids[0]:selected);
    status.textContent=result.saved?text(result.conversationCount?'Conversation imported.':'NPC roster imported.',result.conversationCount?'对话已导入。':'NPC 名单已导入。'):text('Imported for this session only.','仅导入到当前会话。');
   }catch(error){
    status.textContent=error instanceof SyntaxError?text('Check the JSON syntax and try again.','请检查 JSON 格式后重试。'):error.message;
   }finally{load.value='';upload.disabled=false;}
  };
  const actions=el('div','','director-tools');
  actions.append(upload,load,button(text('Download guide JSON','下载向导 JSON'),()=>{
   const n=director.exportDefault(selected);if(n)download({version:2,npc:n},n.id+'.json');
  }),button(text('Download all characters','下载全部角色'),()=>download({version:2,npcs:director.all().map(r=>r.n)},'campus-characters.json')),
  button(text('Export my NPCs','导出我的 NPC'),()=>download(director.export(),'dku-custom-npcs.json')));
  files.append(editor,actions,status,details);
  const recovery=director.recovery();
  if(recovery.issues.length){
   const warning=el('div',text('Skipped invalid saved changes. ','已跳过无效存档。')+recovery.issues.map(i=>i.id+' — '+i.reason).join(' / '));
   warning.setAttribute('role','alert');board.append(warning);
  }
  if(recovery.raw)files.append(button(text('Download original saved roster','下载原始存档'),()=>download(recovery.raw,'npc-recovery.json')));
  const point=director.playerPoint();
  if(director.supportsScene(point.scene)){
   const marker=el('details'),code=el('code',JSON.stringify(point));
   marker.append(el('summary',text('Use my position as a destination','把当前位置用作目的地')),code);
   if(navigator.clipboard)marker.append(button(text('Copy position','复制位置'),async()=>{
    try{await navigator.clipboard.writeText(code.textContent);status.textContent=text('Position copied.','已复制坐标。');}
    catch{status.textContent=text('Select the coordinates to copy them.','选中坐标即可复制。');}
   }));
   files.append(marker);
  }
 };
}
