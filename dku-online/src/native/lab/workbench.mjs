import {stage} from './stage.mjs';
import {profile,defaults,limits,applied,publish} from '../student-profile.mjs';
import {validLook} from '../atelier.mjs';

const $=id=>document.getElementById(id);
const glyph={
  undo:'M9 4 3 10l6 6M3 10h11a6 6 0 0 1 0 12h-3',redo:'m15 4 6 6-6 6m6-6H10a6 6 0 0 0 0 12h3',
  archive:'M3 4h18v5H3zM5 9v11h14V9m-9 4h4',check:'m4 12 5 5L20 6',
  split:'M3 4h18v16H3zM12 2v20',camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  expand:'M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6',face:'M3 8V4h5m8 0h5v4M3 16v4h5m8 0h5v-4M9 9v1m6-1v1m-6 5q3 3 6 0',
  fit:'M3 12h4m10 0h4M12 3v4m0 10v4M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
  grid:'M3 3h18v18H3zM9 3v18m6-18v18M3 9h18M3 15h18',rig:'M15 4a3 3 0 1 1-6 0 3 3 0 1 1 6 0M4 9l8 1 8-1m-8 1v5l5 7m-5-7-5 7',
  play:'M7 4v16l13-8z',pause:'M8 5v14M16 5v14',restart:'M4 4v6h6m-6 0a8 8 0 1 1 1 7',
  prev:'M6 5v14m13-14V5l-9 7 9 7z',next:'M18 5v14M5 5v14l9-7z',loop:'M4 11V8q0-2 2-2h13l-3-3m3 3-3 3m4 4v3q0 2-2 2H5l3 3m-3-3 3-3',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',upload:'M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5'
};
function icon(button,key){
  const ns='http://www.w3.org/2000/svg';
  button.querySelector('svg')?.remove();
  const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const attrs={d:glyph[key],fill:key==='play'?'currentColor':'none',stroke:'currentColor','stroke-width':key==='pause'?3:1.7,'stroke-linejoin':'round','stroke-linecap':'round'};
  for(const [k,v] of Object.entries(attrs))path.setAttribute(k,v);
  svg.append(path);button.prepend(svg);
}
document.querySelectorAll('[data-i]').forEach(b=>icon(b,b.dataset.i));
function node(parent,tag,text='',cls=''){
  const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;parent.append(el);return el;
}
let noticeTimer;
function notice(message){
  const dest=$('library').open?$('library'):document.body;
  dest.append($('notice'));$('notice').textContent=message;$('notice').hidden=false;
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,2900);
}
function choose(parent,values,value){
  parent.replaceChildren();
  for(const [k,v] of Object.entries(values))parent.add(new Option(v,k));
  parent.value=String(value);
}
function setPressed(id,x){$(id).setAttribute('aria-pressed',String(x));}
function download(blob,file){
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.download=file;a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const store=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{notice('本机存储不可用，请导出 JSON');return false;}};
const shots={
  idle:'自然待机',walk:'步行',run:'跑步',sprint:'冲刺',jump:'起跳与腾空',land:'落地缓冲',
  stairs:'跨阶',slope:'斜坡',start:'起步',brake:'收步',slow:'减速',diagonal:'斜向行走',reverse:'后退',
  door:'开门',sitDown:'坐下',seated:'坐姿',standUp:'起身',read:'阅读',phone:'看手机',listen:'倾听',
  wave:'挥手',point:'指引',photo:'合影',pet:'逗猫',blocked:'遇阻',skate:'滑板加速',glide:'滑行',
  ask:'提问',finish:'结束交谈',strap:'整理肩带',page:'翻页',glasses:'扶眼镜',holdCamera:'持相机',
  holdBook:'抱书',stretchUp:'伸懒腰',tidy:'整理衣服',leanWall:'靠墙',rail:'倚栏',vault:'翻越',
  five:'击掌 · 右',fiveL:'击掌 · 左',duo:'双人合影',salute:'致意',air:'腾空',fall:'下落'
};
for(const d of [45,90,180])for(const side of ['left','right'])shots[side+d]=(side==='left'?'左转 ':'右转 ')+d+'°';
const ui={tab:'style',palette:'court',light:'day',ortho:false,split:false,bones:false,cage:false,contacts:false,grid:true,traveling:true,layer:'',loop:true,play:true};
const slot='dku.lab.draft.1.',bank='dku.lab.presets.1';
let data,lab,wardrobe,all,doc,clip='idle',elapsed=0,clock=0,reset=true,previous,frames=0,lastStats=0,stats={},action='',history=[],future=[],readouts={},snapshot,recordTime=0;
const standardPreview={clip:'idle',layer:'',rate:'1',traveling:true,loop:true};
const layers={'':'无',wave:'挥手',point:'指引',salute:'致意'};
function fresh(avatar){
  return {schema:'dku.student/1',avatar,profile:{...defaults},look:[...wardrobe.defaults[avatar]],mood:0,preview:{...standardPreview}};
}
function validate(value){
  if(value?.schema!=='dku.student/1'||!Object.hasOwn(data.avatars,value.avatar)||!validLook(wardrobe,value.look)||
     !Number.isInteger(value.mood)||!wardrobe.moods[value.mood]||typeof value.profile!=='object'||!value.profile)
    throw Error('预设格式不匹配，请使用调试台导出的 JSON');
  for(const [key,x] of Object.entries(value.profile)){
    if(!Object.hasOwn(defaults,key)||typeof x!==typeof defaults[key]||
       (limits[key]&&(!Number.isFinite(x)||x<limits[key][0]||x>limits[key][1]))||
       (typeof x==='string'&&x&&!/^#[a-f0-9]{6}$/i.test(x)))throw Error('参数超出范围 · '+key);
  }
  const preview={...standardPreview};
  if(value.preview!==undefined){
    const p=value.preview;
    if(!p||typeof p.clip!=='string'||!Object.hasOwn(all,p.clip)||
       typeof p.layer!=='string'||!Object.hasOwn(layers,p.layer)||
       ![...$('rate').options].some(x=>x.value===p.rate)||
       typeof p.traveling!=='boolean'||typeof p.loop!=='boolean')throw Error('动作预设格式无效');
    for(const k in preview)preview[k]=p[k];
  }
  return {...fresh(value.avatar),profile:profile(value.profile),look:[...value.look],mood:value.mood,preview};
}
function draft(avatar){
  const preset=read(slot+avatar,null)||applied(avatar);
  try{return validate(preset);}catch{return fresh(avatar);}
}
function commit(){
  const p=doc.preview;
  if(p.clip!==clip||!$('source').textContent.trim())change(p.clip);
  ui.layer=p.layer;ui.traveling=p.traveling;ui.loop=p.loop;
  $('rate').value=p.rate;setPressed('loop',p.loop);
  $('avatar').value=doc.avatar;
  $('actorName').textContent=data.avatars[doc.avatar];
  $('undo').disabled=!history.length;$('redo').disabled=!future.length;
  $('saved').textContent=store(slot+doc.avatar,doc)?'已自动保存':'仅本次有效';
}
function update(fn,key='',rerender=false,transition=false){
  const old=structuredClone(doc);fn();
  if(JSON.stringify(old)===JSON.stringify(doc))return;
  const now=performance.now();
  if(!key||action!==key||now-recordTime>550)history.push(old);
  if(history.length>96)history.shift();
  future=[];action=key;recordTime=now;
  reset=!transition;commit();if(rerender)controls();
}
function undo(source,destination){
  if(!source.length)return;
  destination.push(structuredClone(doc));doc=source.pop();
  action='';reset=true;commit();controls();
}
function switchActor(value){
  doc=value;history=[];future=[];reset=true;commit();controls(true);
}
function presetList(){
  const area=$('presets');area.replaceChildren();
  const items=read(bank,[]);
  if(!items.length)node(area,'p','还没有保存的预设。');
  for(const [i,item] of items.entries()){
    const row=node(area,'div','','preset');
    const preset=node(row,'span','');
    node(preset,'span',item.label).dataset.userText='';
    preset.append(' · ',node(document.createDocumentFragment(),'span',data.avatars[item.value?.avatar]||'—'));
    node(row,'button','载入').onclick=()=>{
      try{const dst=validate(item.value);update(()=>doc=dst,'',true);$('library').close();}
      catch(e){notice(e.message);}
    };
    node(row,'button','删除').onclick=()=>{
      items.splice(i,1);store(bank,items);presetList();
    };
  }
}
function storage(){
  $('save').onclick=()=>{presetList();$('library').showModal();};
  $('newPreset').onclick=()=>{
    const items=read(bank,[]);
    const label=$('presetName').value.trim()||data.avatars[doc.avatar]+' '+(items.length+1);
    items.unshift({label,value:doc});
    if(store(bank,items)){$('presetName').value='';presetList();}
  };
  $('export').onclick=()=>download(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}),doc.avatar+'.json');
  $('import').onclick=()=>$('upload').click();
  $('upload').onchange=async()=>{
    const file=$('upload').files[0];if(!file)return;
    try{
      if(file.size>64000)throw Error('人物预设应小于 64 KB');
      const next=validate(JSON.parse(await file.text()));
      update(()=>doc=next,'',true);$('library').close();notice('已导入 · '+data.avatars[next.avatar]);
    }catch(e){notice(e instanceof SyntaxError?'JSON 格式无效':e.message);}
    $('upload').value='';
  };
  $('apply').onclick=()=>{
    try{publish(doc.avatar,doc);notice('已应用到 '+data.avatars[doc.avatar]+'。切回校园或刷新生效');}
    catch{notice('写入失败，请检查浏览器存储');}
  };
  $('unpublish').onclick=()=>{
    try{publish(doc.avatar,null);$('library').close();notice('已恢复校园的原有换装设置');}
    catch{notice('无法修改当前浏览器的存储');}
  };
  $('undo').onclick=()=>undo(history,future);
  $('redo').onclick=()=>undo(future,history);
  $('reset').onclick=()=>update(()=>doc=fresh(doc.avatar),'',true);
}


function controls(top=false){
  const area=$('controls'),scroll=top?0:area.scrollTop;
  area.replaceChildren();readouts={};
  for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-selected',String(b.dataset.tab===ui.tab));
  const group=name=>{const box=node(area,'fieldset');node(box,'h3',name);return box;};
  const hint=(parent,t)=>node(parent,'p',t,'hint');
  const row=(parent,name)=>{
    const wrap=node(parent,'label','','field');node(wrap,'span',name);return wrap;
  };
  const meter=(parent,name,key)=>{
    const el=node(parent,'div','','meter');node(el,'span',name);
    readouts[key]=node(el,'b',stats[key]??'—');
  };
  const slider=(parent,name,k,unit='')=>{
    const el=row(parent,name),input=node(el,'input'),value=node(el,'output','','value');
    input.id='cfg-'+k;input.type='range';input.min=limits[k][0];input.max=limits[k][1];
    input.step=k==='lean'?.1:k==='legs'?.005:.01;input.value=doc.profile[k];
    function show(){
      const v=+input.value;
      value.textContent=unit==='°'?v.toFixed(1)+'°':unit==='s'?v.toFixed(2)+' s':+(v*100).toFixed(1)+'%';
    }
    input.oninput=()=>{update(()=>doc.profile[k]=+input.value,k);show();};
    input.onchange=()=>action='';
    show();
  };
  const toggle=(parent,name,k,local=false)=>{
    const el=row(parent,name),i=node(el,'input');i.type='checkbox';i.id='cfg-'+k;
    i.checked=(local?ui:doc.profile)[k];
    i.onchange=()=>{
      if(k==='traveling')update(()=>doc.preview.traveling=i.checked);
      else if(local){ui[k]=i.checked;reset=true;if($(k))setPressed(k,i.checked);}
      else update(()=>doc.profile[k]=i.checked);
    };
  };
  const select=(parent,caption,list,current,change)=>{
    const el=row(parent,caption),s=node(el,'select');s.setAttribute('aria-label',caption);
    choose(s,list,current);s.onchange=()=>change(s.value);return s;
  };
  function wardrobeField(box,i){
    const f=wardrobe.fields[i];
    if(f.colors){
      node(box,'div',f.label[0]+' · '+f.names[doc.look[i]][0],'hint');
      const row=node(box,'div','','swatches');
      f.colors.forEach((hex,index)=>{
        const b=node(row,'button');b.style.setProperty('--swatch','#'+hex);b.title=f.names[index][0];
        b.setAttribute('aria-label',f.label[0]+' '+b.title);b.setAttribute('aria-pressed',String(doc.look[i]===index));
        b.onclick=()=>update(()=>doc.look[i]=index,'',true);
      });return;
    }
    const input=select(box,f.label[0],f.names.map(x=>x[0]),doc.look[i],v=>update(()=>doc.look[i]=+v,'',true));
    input.id='look-'+i;
  }
  function color(box,k,name,base){
    const el=row(box,name),c=node(el,'input');
    c.type='color';c.value=doc.profile[k]||base;c.id='cfg-'+k;
    c.oninput=()=>update(()=>doc.profile[k]=c.value,k);
    node(el,'button','原色').onclick=e=>{e.preventDefault();update(()=>doc.profile[k]='','',true);};
  }
  if(ui.tab==='style'){
    const head=group('头发与表情');
    wardrobeField(head,0);wardrobeField(head,1);wardrobeField(head,2);
    select(head,'表情',wardrobe.moods.map(x=>x[0]),doc.mood,x=>update(()=>doc.mood=+x));
    const wear=group('校园穿搭');
    for(const i of [3,4,5,8,6,7,9])wardrobeField(wear,i);
    const size=group('体型比例');
    for(const [k,label] of Object.entries({height:'身高',head:'头部',shoulders:'肩宽',legs:'腿长',build:'体型',eyes:'双眼',nose:'鼻梁起伏',mouth:'嘴部宽度'}))slider(size,label,k);
    hint(size,'体型、鼻梁和唇形在当前模型上实时调整。交谈动作可在「动作」中调节开口幅度。');
  }else if(ui.tab==='motion'){
    const body=group('步态与过渡');
    slider(body,'混合时长','blend','s');slider(body,'步幅','stride');slider(body,'跑步步幅','runStride');
    slider(body,'摆臂幅度','arm');slider(body,'躯干前倾','lean','°');
    toggle(body,'脚部 IK','footIK');toggle(body,'支撑脚锁定','lock');toggle(body,'模拟前进','traveling',true);
    toggle(body,'手部 IK','handIK');
    hint(body,'校园位移由移动控制器负责，动作无根位移。模拟前进时地面按照实际步幅向后移动，关闭后原地检查姿势。');
    const upper=group('上身叠加');
    select(upper,'动作层',layers,ui.layer,v=>update(()=>doc.preview.layer=v));
    slider(upper,'叠加权重','upper');
    const idle=group('呼吸与细节');
    for(const [k,label] of Object.entries({breath:'呼吸幅度',frequency:'呼吸频率',follow:'头部跟随',secondary:'发梢与配饰',voice:'交谈开口幅度'}))slider(idle,label,k);
    toggle(idle,'自然眨眼','blink');
  }else if(ui.tab==='surface'){
    const env=group('预览环境');
    select(env,'背景',{court:'雾绿',paper:'米白',mist:'湖蓝',dark:'深灰'},ui.palette,v=>ui.palette=v);
    select(env,'灯光',{day:'日光',overcast:'阴天',warm:'斜阳',night:'夜间'},ui.light,v=>ui.light=v);
    const s=group('布料与五金');
    color(s,'topColor','针织上装','#206d68');color(s,'pantsColor','下装主色','#33455d');
    for(const [k,label] of Object.entries({roughness:'粗糙度',metal:'金属高光',fiber:'织物纹理',edge:'轮廓明暗',shadow:'接触阴影'}))slider(s,label,k);
    hint(s,'配色作用于带对应标记的衣料。织纹使用模型坐标生成，在远处淡出。金属高光只作用于五金，轮廓控制边缘明暗。');
  }else{
    const view=group('辅助显示');
    for(const [k,name] of Object.entries({grid:'25 cm 网格',bones:'骨骼',cage:'传送触发半径',contacts:'支撑脚标记'}))toggle(view,name,k,true);
    hint(view,'校园通行使用位置网格，教学楼使用分层导航。圆柱仅标示入口检测的半径参数。绿圈为支撑脚，橙圈为摆动脚。');
    const state=group('动作与接地');
    for(const [k,n] of Object.entries({state:'当前状态',transition:'过渡权重',layer:'上身权重',speed:'模拟速度',phase:'播放进度',left:'左脚 · 高度 / 滑动',right:'右脚 · 高度 / 滑动',drop:'骨盆补偿'}))meter(state,n,k);
    meter(state,'手腕目标超出臂长','reach');
    hint(state,'高度相对地面，滑动为相邻更新间的支撑点位移。暂停、拖动及原地检查时不累计滑动。');
    const perf=group('预览性能');
    for(const [k,n] of Object.entries({fps:'预览帧率',calls:'绘制调用',triangles:'场景三角面',avatarTriangles:'角色三角面',bones:'角色骨骼',materials:'服装材质',texture:'角色贴图',shadow:'阴影缓冲估算'}))meter(perf,n,k);
    hint(perf,'场景计数包含灯光阴影和并排对照。角色使用顶点色，无外部贴图。校园性能以主场景实测为准。');
  }
  area.scrollTop=scroll;
}
function statsUpdate(result,test,now){
  const {o}=result,d=o.debug||{};
  if(now-lastStats>430){
    stats.fps=Math.round(frames*1000/(now-lastStats))+' FPS';
    $('fps').textContent=stats.fps;lastStats=now;frames=0;
  }
  const pieces=Object.values(o.parts).filter(x=>x.visible);
  const feet=side=>{
    const f=d.feet?.[side];
    if(!f)return '—';
    return (1000*f.height).toFixed(1)+' / '+(ui.traveling&&f.contact?(1000*f.slip).toFixed(1):'—')+' mm';
  };
  const state=window.DKU112.translate(shots[d.state]||shots[clip]||clip);
  const speed=test.speed.toFixed(2)+' m/s';
  const bones=o.rig.bones.length;
  Object.assign(stats,{
    reach:d.hands?(Math.max(...Object.values(d.hands))*1000).toFixed(1)+' mm':'—',
    state,speed,bones,transition:Math.round((d.blend??1)*100)+'%',layer:Math.round((d.layerWeight||0)*100)+'%',
    phase:(test.p*100).toFixed(1)+'%',left:feet('L'),right:feet('R'),drop:((d.drop||0)*1e3).toFixed(1)+' mm',
    calls:result.calls,triangles:result.faces.toLocaleString(),materials:new Set(pieces.map(m=>m.material)).size,
    avatarTriangles:pieces.reduce((sum,m)=>sum+(m.geometry.index?.count||m.geometry.attributes.position.count)/3,0).toLocaleString(),
    texture:'0 MiB',shadow:result.shadowMapBytes/1048576+' MiB'
  });
  for(const [k,x] of Object.entries(readouts))x.textContent=stats[k]??'—';
  $('state').textContent=state+'  ·  '+speed;
  $('rig').textContent=bones+(window.DKU112.lang==='zh'?' 骨骼':' bones');
}


function play(on){
  ui.play=on;
  if(on&&elapsed>=all[clip].seconds){elapsed=0;reset=true;}
  icon($('play'),on?'pause':'play');$('play').setAttribute('aria-label',on?'暂停':'播放');
}
function seek(v){
  play(false);reset=true;
  elapsed=Math.min(all[clip].seconds,Math.max(0,v));
  clock=elapsed;
}
function change(k){
  const previousClip=clip,ref=all[k],air=k==='jump',prevAir=clip==='jump';
  clip=k;elapsed=clock=0;$('clip').value=k;
  const repeats=Array.isArray(ref.loop)?ref.loop.length>0:!!ref.loop;
  $('source').textContent=(ref.source||'DKU Online · 原有动作')+'  /  '+(repeats?'循环':'单段')+'  /  原地';
  if(k==='door')lab.view('door');
  else if(air!==prevAir||previousClip==='door')lab.view('reset',air);
  play(true);
}
function playback(){
  const options={};
  for(const name of [...new Set([...Object.keys(lab.clips),...Object.keys(data.cast.clips)])]){
    const v=all[name];
    options[name]=(v.label?.[0]||shots[name]||name)+(lab.clips[name]?'  ·':'');
    if(v.label)shots[name]=v.label[0];
  }
  choose($('clip'),options,clip);
  $('clip').onchange=e=>e.target.value===clip?change(clip):update(()=>doc.preview.clip=e.target.value,'',false,true);
  $('rate').onchange=e=>update(()=>doc.preview.rate=e.target.value);
  $('timeline').oninput=e=>seek(+e.target.value*all[clip].seconds);
  $('restart').onclick=()=>seek(0);
  $('prev').onclick=()=>seek(elapsed-1/60);
  $('next').onclick=()=>seek(elapsed+1/60);
  $('play').onclick=()=>play(!ui.play);
  $('loop').onclick=()=>update(()=>doc.preview.loop=!ui.loop);
  $('photo').onclick=()=>snapshot=doc.avatar+'-'+clip+'-'+Math.round(elapsed*60)+'.png';
  $('expand').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await $('viewport').requestFullscreen();}
    catch{notice('浏览器当前不允许全屏');}
  };
  for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>lab.view(b.dataset.view,clip==='jump');
  for(const k of ['grid','bones','split','ortho'])$(k).onclick=async()=>{
    if(k==='split'&&!ui.split){
      $('split').disabled=true;
      try{await lab.compare();}finally{$('split').disabled=false;}
      reset=true;
    }
    ui[k]=!ui[k];setPressed(k,ui[k]);
    if(k==='split')$('comparison').hidden=!ui[k];
    if(k==='ortho'){lab.projection(ui.ortho);$('ortho').textContent=ui.ortho?'正交':'透视';}
    if($('cfg-'+k))$('cfg-'+k).checked=ui[k];
  };
  for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>{ui.tab=b.dataset.tab;controls(true);};
  $('avatar').onchange=()=>switchActor(draft($('avatar').value));
  window.addEventListener('keydown',e=>{
    if($('library').open||e.target.matches('input,select,textarea')||e.isComposing)return;
    if(e.metaKey||e.ctrlKey){
      if(!['KeyZ','KeyY'].includes(e.code))return;
      $(e.code==='KeyY'||e.shiftKey?'redo':'undo').click();
    }else if(e.code==='Space')play(!ui.play);
    else if(e.code==='ArrowLeft')$('prev').click();
    else if(e.code==='ArrowRight')$('next').click();
    else return;
    e.preventDefault();
  });
}
function draw(now){
  const ref=all[clip],len=ref.seconds,delta=Math.max(0,Math.min(.055,(now-(previous??now))/1000));
  const dt=ui.play?delta*Number($('rate').value):0;
  previous=now;
  clock+=dt;elapsed+=dt;
  if(elapsed>=len&&ui.play){
    if(ui.loop)elapsed%=len;else{elapsed=len;play(false);}
  }
  const p=Math.min(1,elapsed/len);
  const raw=ref.classic||(Object.hasOwn(data.cast.clips,clip)?clip:({sprint:'run',jump:'run',land:'brake'})[clip]||'idle');
  const cfg=doc.profile;
  const stride=(ref.stride||0)*data.cast.people[doc.avatar].heightScale*cfg.height*cfg.legs*
     (['sprint','run'].includes(clip)?cfg.runStride:cfg.stride);
  const speed=ui.traveling&&(ref.group==='locomotion'||['slope','diagonal'].includes(clip))?stride/len:0;
  const [dx,dz]=ref.direction||[0,1];
  const lift=clip==='jump'?2*data.travel.launch**2/data.travel.gravity*p*(1-p):0;
  const test={name:clip,classic:raw,p,reset,profile:cfg,time:clock,lift,x:dx*speed*clock,z:dz*speed*clock,speed,traveling:!!speed,layer:ui.layer,
    travel:clip==='jump'?{vertical:(1-p*2)*data.travel.launch||.0001}:clip==='land'?{land:(1-p)*data.travel.landTicks}:null};
  const result=lab.render(doc,ui,test,dt);
  reset=false;frames++;
  if(result){
    $('timeline').value=p;
    $('time').textContent=elapsed.toFixed(2)+' / '+len.toFixed(2)+' s   ·   '+Math.round(elapsed*60)+' / '+Math.round(len*60)+(window.DKU112.lang==='zh'?' 帧':' frames');
    statsUpdate(result,test,now);
    if(snapshot){
      const file=snapshot;snapshot='';
      $('render').toBlob(blob=>blob?download(blob,file):notice('当前无法生成截图'),'image/png');
    }
  }
  requestAnimationFrame(draw);
}
async function boot(){
  data=await fetch('pack/campus.json').then(r=>r.json());
  wardrobe=data.cast.atelier;
  const id=new URLSearchParams(location.search).get('avatar');
  const initial=Object.hasOwn(data.avatars,id)?id:'01-qinghe';
  choose($('avatar'),data.avatars,initial);
  lab=await stage($('render'),data);
  all={...data.cast.clips,...lab.clips};
  // Extend the lab's own bilingual dictionary after optional styles load.
  const labels=[...wardrobe.moods,...wardrobe.fields.flatMap(f=>[f.label,...f.names]),
   ...Object.values(all).map(v=>v.label)].filter(v=>Array.isArray(v)&&v[0]&&v[1]);
  window.DKU112?.labLabels(labels);
  doc=draft(initial);
  storage();playback();change(doc.preview.clip);commit();controls(true);
  $('loading').hidden=true;
  if(lab.limited)notice('扩展衣柜读取失败，暂时使用基础服装。重新加载后可重试。');
  lastStats=performance.now();draw(lastStats);
}
boot().catch(e=>{console.error(e);$('loading').hidden=false;$('loading').textContent='加载失败 · '+e.message;});
