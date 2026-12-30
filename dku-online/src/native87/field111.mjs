import {spiralPath122} from './spiral122.mjs';
import {installCourt,readCard,writeCard,stations,stops,venue,sports,ninth,inside,stairs,limits,footprints,balcony} from './playbook111.mjs';
import {mountRally} from './rally111.mjs';
import {mountDrill} from './drills111.mjs';

const names=[null,['攀岩中庭与主场','Atrium & arena'],['壁球与形体训练','Squash & studios'],['环廊与体能训练','Track & fitness'],['小球馆','Racket hall'],['第九泳道','Lane Nine']];
const clues=[
 ['Ivy 记得，那颗球最后停在了水边。','Ivy remembers the ball coming to rest by the water.'],
 ['Miles 说，沿着最后一条泳道看向对岸。','Miles says to look across the pool along the last lane.'],
 ['Nora 在波浪墙上看见过两条很细的铜线。','Nora saw two thin brass lines on the wave wall.']
];
const letter=[
 ['那颗签了名的球就在桌上。下面压着一张折了三次的值班表，背面有一段铅笔字。','The signed ball sits on a duty roster folded in thirds. Someone wrote on the back in pencil.'],
 ['“刚入学那阵，我每周三来这里坐十分钟。等到有人问我在等谁，我就低头看手机，装作朋友马上到。”','“In my first few weeks I sat here every Wednesday for ten minutes. If someone asked who I was waiting for, I checked my phone as if a friend was nearly here.”'],
 ['“后来有人把球传给我。我说我不会打。她说我知道啊，我是想让你帮忙把对面的灯打开。”','“One day someone passed me a ball. I said I couldn’t play. She said, I know. Could you turn on the lights on the other side?”'],
 ['“于是那天我有了一个留在场上的理由。下周三，第三片场地给一个人来的人。灯我会提前开好。——Nora”','“That gave me a reason to stay. Next Wednesday court three is for anyone who comes alone. I’ll have the lights on. — Nora”']
];
function el(parent,tag,copy,cls){
 const node=document.createElement(tag);if(copy)node.textContent=copy;if(cls)node.className=cls;parent.append(node);return node;
}
function button(parent,id,copy,fn,cls){
 const b=el(parent,'button',copy,cls);b.type='button';b.dataset.field=id;b.onclick=fn;return b;
}
// Zone centres are for identifying rooms. Each visit still lands on the
// original checked floor point, never in the water, on a net or in a void.
const zones=[null,
 [['pool',164,26.6],['changing',127,26],['cafe',108,40],['main',104,18],['arc',62,25.5],['multi',28,27]],
 [['yoga',132,35],['dojo',106,35],['dance',117,15],['squash',80.5,14]],
 [['stretch',170,35],['lift',144,35],['spin',170,15],['row',144,15],['track',99,8],['rail',63,41]],
 [['line',147,26.6],['table',47,25]]
];
function floorPaper(canvas,s,f,n,marks){
 const k=s.data.meterScale,{w,h}=s.data.scenes[sports];
 const compact=window.innerWidth<600;
 const base=document.createElement('canvas');
 let ctx=base.getContext('2d');
 const [l,r,t,b]=limits[n]||[0,213,0,54],scale=(canvas.width-144)/(r-l);
 base.width=canvas.width;base.height=canvas.height=Math.round((b-t)*scale+(compact?155:120));
 const X=x=>canvas.width/2+((l+r)/2-x)*scale,Y=z=>canvas.height/2+((t+b)/2-z)*scale;
 const ink='#31566a',light='#f9fbf7',blue='#3c83ae',green='#6ab09d';
 ctx.fillStyle='#e4ecec';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.save();ctx.translate(X(0),Y(0));ctx.scale(-scale,-scale);
 function rect(x,z,a,d,color){ctx.fillStyle=color;ctx.fillRect(x,z,a,d);}
 function edge(x,z,a,d,color=ink,width=.32,radius=0){
  ctx.beginPath();ctx.roundRect(x,z,a,d,radius);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
 }
 if(n===1){
  // The entry bays and small rooms use the actual packed standing mask.
  // Paint horizontal runs once per tab change; hovering only redraws the ink.
  const solid=(x,z)=>{const i=z*w+x;return x>=0&&x<w&&z>=0&&z<h&&!!(f.raw[i>>3]&(1<<(i&7)));};
  for(let z=0;z<h;z++){
   let start=-1;
   for(let x=0;x<=w;x++){
    if(solid(x,z)){if(start<0)start=x;}
    else if(start>=0){
     rect((start-.5)/k,(z-.5)/k,(x-start)/k,1.1/k,light);
     rect((start-.5)/k,(z-.5)/k,.51,1.1/k,ink);
     rect((x-.5)/k-.51,(z-.5)/k,.51,1.1/k,ink);
     for(let a=start;a<x;a++)if(!solid(a,z-1)||!solid(a,z+1))rect((a-.5)/k,(z-.5)/k,1.1/k,1.1/k,ink);
     start=-1;
    }
   }
  }
  rect(14.5,13.4,26.7,26.4,'#a6d2bc');
  rect(16.64,17.6,9,18,'#ebb97d');edge(16.64,17.6,9,18,light);
  edge(28.5,14,12.4,25.2,light);rect(28.5,26.4,12.4,.4,light);
  rect(44,8,37,30,'#f0e1c1');rect(97,32,18,14,'#f6dfb8');
  for(const z of [9,31])rect(118,z,20,12,'#d3e4e5');
  rect(138,9,45.5,34,'#d5eeef');
 }else{
  rect(l,t,r-l,b-t,light);edge(l,t,r-l,b-t,ink,.52);
  if(n===2){
   rect(74,9.5,13,9.75,'#b8d8da');rect(95,8.6,44,14,'#f4e2bc');
   rect(98,29.4,16,12,'#edc598');rect(119,29.4,26,12,'#c6ded2');
  }else if(n===3){
   for(const x of [132.5,158.5])for(const z of [8.4,27.8])rect(x,z,23,14,'#c6ded2');
   const loop=95+(4-Math.PI)*9;
   for(const [d,c] of [[-.74,blue],[.74,green]])edge(20-d,8-d,loop+2*d,35+2*d,c,1.38,9+d);
  }else{
   rect(24,6,52,39,'#b8d8da');
   for(let x=120;x<=175;x+=11){
    rect(x-5.36,16.9,10.72,19.4,green);edge(x-3.05,19.9,6.1,13.4,light);
   }
  }
 }
 for(const [a,c,d,e] of footprints(n)){
  const width=c-a,height=e-d;
  rect(a,d,Math.max(.5,width),Math.max(.5,height),width>30&&height>20?'#d4e5e6':ink);
 }
 if(n<5){
  ctx.beginPath();for(const p of spiralPath122)ctx.lineTo(p.x,p.z);
  ctx.lineWidth=.96;ctx.strokeStyle='#f0d597';ctx.stroke();
  rect(91.26,34.7,.99,2.4,n<4?'#239e9c':ink);
  rect(89.74,34.7,.99,2.4,n>1?'#ae7951':ink);
 }
 if(n===1){
  rect(151.5,16.6,25,20,blue);
  for(let i=1;i<8;i++)rect(151.5,16.6+i*2.5,25,.22,light);
  for(let i=1;i<6;i++)rect(51.5,8.5+i,21,.16,light);
 }else if(n===3){
  const [a,c,d,e]=balcony;edge(a,d,c-a,e-d,ink,.56);
 }
 if(n===1||n===3){
  edge(48,18,28,15,blue,.52);rect(61.8,18,.4,15,blue);
  for(const x of [48,70.2])edge(x,23.05,5.8,4.9,blue);
 }
 ctx.restore();
 ctx.fillStyle=ink;ctx.font='bold '+(compact?38:24)+'px system-ui';
 ctx.fillText('↑ N',canvas.width-(compact?95:64),compact?48:36);
 ctx.fillRect(22,canvas.height-19,10*scale,4);ctx.fillText('10 m',22,canvas.height-26);
 for(const m of marks){m.x=X(m.at[0]);m.y=Y(m.at[1]);}
 // Reuse the static drawing while previewing routes, including the same
 // stair landing on every floor. No scene, floor, save or player mutation.
 ctx=canvas.getContext('2d');
 return (chosen,path)=>{
  ctx.drawImage(base,0,0);
  if(path?.length){
   ctx.beginPath();ctx.moveTo(X(s.x/k),Y(s.y/k));
   for(const [x,z] of path)ctx.lineTo(X(x/k),Y(z/k));
   ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=12;ctx.strokeStyle='#fff';ctx.stroke();
   ctx.lineWidth=7;ctx.strokeStyle='#be4c22';ctx.stroke();
  }
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+(compact?45:27)+'px system-ui';
  for(const m of marks){
   ctx.beginPath();ctx.arc(m.x,m.y,(compact?35:22)+(chosen===m?5:0),0,Math.PI*2);
   ctx.fillStyle=chosen===m?'#ad4526':m.color;ctx.fill();
   ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();
   ctx.fillStyle='#fff';ctx.fillText(m.symbol,m.x,m.y+1);
  }
  if(n===f.level){
   ctx.save();ctx.translate(X(s.x/k),Y(s.y/k));ctx.rotate(Math.atan2(-s.facing[1],-s.facing[0]));
   if(compact)ctx.scale(1.38,1.38);
   ctx.beginPath();ctx.arc(0,0,14,.52,Math.PI*2-.52);ctx.lineTo(25,0);ctx.closePath();
   ctx.fillStyle='#eb541f';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.stroke();ctx.restore();
  }
 };
}
function directoryMap(area,s,f,say,teleport){
 const box=el(area,'div',null,'fc-plan'),tabs=el(box,'div',null,'fc-tabs');
 const title=el(box,'div',null,'fc-title'),canvas=el(box,'canvas');canvas.width=1300;
 const hint=el(box,'div',null,'fc-hint'),list=el(box,'div',null,'fc-zones');
 hint.setAttribute('role','status');
 const k=s.data.meterScale;
 function show(n){
  box.dataset.floor=n;
  for(const [i,b] of Array.from(tabs.children).entries())b.setAttribute('aria-pressed',String(n===i+1));
  list.replaceChildren();title.replaceChildren();
  el(title,'strong',n+'F  '+say(...names[n]));
  el(title,'span',n===1?say('首层按公开图简化 · 门位沿用游戏','Based on 1F plan · game exits'):say('按设施资料推定','Approximate layout'));
  const marks=zones[n].map(([id,x,z],i)=>{
   const dest=stops.find(p=>p.id===id);
   return {at:[x,z],dest,text:say(...dest.label),symbol:String(i+1),color:'#17516a'};
  });
  marks.push({at:[91,30],dest:{...stairs,level:n},text:say('旋梯平台','Landing'),symbol:'S',color:'#68588e'});
  if(n===1)for(const key of s.data.scenes[sports].doors){
   const d=s.doors[key];if(!d?.active)continue;
   const spot=[d.inside.x/k,d.inside.y/k,Math.atan2(d.dx,d.dy)];
   const name=key.includes('-south-')?say('南门','South'):key.includes('-west-')?say('西门','West'):say('东门','East');
   marks.push({at:spot,dest:{id:key,spot},text:name,symbol:'E',color:'#288063'});
  }
  canvas.setAttribute('aria-label',n+'F · '+marks.map(m=>m.symbol+' '+m.text).join(' / '));
  const paint=floorPaper(canvas,s,f,n,marks);
  function preview(m){
   let path=null,dist=0;
   if(m&&n===f.level){
    let x=s.x,y=s.y;
    path=f.guidePath(s,{x:m.dest.spot[0]*k,y:m.dest.spot[1]*k},n);
    for(const [u,v] of path||[]){dist+=Math.hypot(u-x,v-y);x=u;y=v;}
   }
   paint(m,path);
   hint.textContent=m?m.text+(path?' · '+say('步行约 ','Walk about ')+Math.ceil(dist/k)+' m':''):
    (n===f.level?say('橙点为你的位置','Orange marks your position'):say('你在','You are on'))+' '+f.level+'F · '+say('点选标记直接前往','Select a marker to visit');
  }
  for(const m of marks){
   const go=()=>teleport(m.dest);
   const b=button(list,'zone-'+m.dest.id,'',go);
   const badge=el(b,'b',m.symbol);badge.style.background=m.color;el(b,'span',m.text);
   b.onfocus=b.onmouseenter=()=>preview(m);
  }
  function nearest(e){
   const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height;
   let match=null,d=Math.min(51,Math.max(30,14*canvas.width/r.width));
   for(const m of marks){const a=Math.hypot(x-m.x,y-m.y);if(a<d){match=m;d=a;}}
   return match;
  }
  let last=null;
  canvas.onmousemove=e=>{
   const m=nearest(e);if(m!==last){preview(m);last=m;}
   canvas.style.cursor=m?'pointer':'default';
  };
  canvas.onclick=e=>{const m=nearest(e);if(m)teleport(m.dest);};
  canvas.onmouseleave=list.onmouseleave=()=>{last=null;preview(null);};
  preview(null);
 }
 for(let n=1;n<=4;n++)button(tabs,'plan-'+n,n+'F',()=>show(n));
 show(f.level);
}
export function installField(s){
 const f=installCourt(s),k=s.data.meterScale;
 const south=s.data.scenes[sports].doors.find(key=>key.includes('-south-'));
 let host,j,game,mode='map',who=0,cue='',hud,mapButton,act,region;
 const label=pair=>host.say(...pair);
 const title=()=>f.level===5?label(names[5]):f.level+'F  ·  '+label(venue);
 function bind(h){
  host=h;j=h.j;f.bindSpiral(h.steering.orbit);
  el(document.head,'style',style);
  hud=el(document.body,'div');hud.id='hud111';hud.hidden=true;
  mapButton=button(hud,'map','',()=>open('map'));
  act=button(hud,'use','',interact);
 }
 function dispose(){game?.dispose();game=null;region=null;mode='map';}
 function teleport(destination){
  if(!host.allowed())return host.toast(host.say('请先结束当前活动。','Finish your current activity first.'));
  const n=destination.level||1;
  if(n!==1&&j.progress.length>=500&&!j.progress.some(t=>/^fieldLevel111\/[2-5]$/.test(t)))
   return host.toast(host.say('进度记录已满，无法保存新楼层。','No room to save another floor.'));
  const exit=destination.id==='exit',d=s.doors[f.active()&&s.doors[s.last]?.scene===sports?s.last:south];
  const [x,z,yaw]=exit?[d.outside.x/k,d.outside.y/k,Math.atan2(d.dx,d.dy)]:destination.spot;
  const previous=f.level,scene=exit?'campus':sports;
  f.select(n);
  if(!s.clear(x*k,z*k,scene)){
   f.select(previous);return host.toast(host.say('落点被占用，请换一个位置。','Landing blocked. Try another location.'));
  }
  host.clear();s.travel.reset();
  Object.assign(s,{scene,x:x*k,y:z*k,last:d.id,lock:d.id,seatTarget:null,path:[],returnVia:null,portal:false,
   closeup:false,demo:'',pair29:false,loopJump:true,facing:[-Math.sin(yaw),-Math.cos(yaw)]});
  const tilt=destination.id==='rail'?.43:destination.id==='stairs'?-.209:destination.id==='arc'?-.163:
   destination.id==='main'?-.142:destination.id==='pool'||destination.id==='line'?.077:0;
  Object.assign(host.steering.orbit,{yaw,goal:yaw,tilt,pitch:tilt});
  if(j.marker===d.id)j.marker='';
  f.reorient=true;host.arrive();host.stop();cue='';
 }
 function target(){
  if(!f.active())return null;
  const x=s.x/k,z=s.y/k,dist=(a,b)=>Math.hypot(x-a,z-b);
  if(f.level===5){
   if(dist(187.65,35.35)<3.18)return {id:'letter',label:['读桌上的信','Read the note']};
   if(dist(178.4,35.35)<2.55)return {id:'back',label:['回到池畔','Pool deck']};
   return null;
  }
  if(f.level===1&&dist(183.33,35.35)<2.07)return ninth;
  if(f.spiral||dist(91,34.6)<3.25)return stairs;
  for(const p of stations)if((p.level||1)===f.level&&dist(...p.at)<(p.name?3.33:3.92))return p;
  return null;
 }
 function frame(visible){
  if(!f.active()||!visible||j.quiet){if(!hud.hidden)hud.hidden=true;return;}
  const t=target(),key=[j.lang,f.level,t?.id,s.prefs.bind,!!f.spiral].join('/');
  if(hud.hidden)hud.hidden=false;
  if(key===cue)return;
  cue=key;
  mapButton.textContent='M   '+(f.level===5?label(names[5]):f.level+'F  ·  '+host.say('场馆导览','Directory'));
  if(f.spiral)mapButton.textContent+=host.say(' · 沿旋梯前进或后退',' · Forward / back on stairs');
  act.hidden=!t;if(t)act.textContent=s.prefs.bind+'   '+(t.name||label(t.label));
 }
 function open(next,id=0){
  mode=next;who=id;
  host.show('field111');
 }
 function interact(){
  if(!f.active()||!host.allowed())return false;
  const t=target();if(!t)return false;
  if(t===ninth)teleport(inside);
  else if(t.id==='back')teleport(ninth);
  else if(t===stairs)open('map');
  else if(t.id==='letter')open('letter');
  else open(t.name?'talk':'service',stations.indexOf(t));
  return true;
 }
 function saveRecord(index,score){
  if(writeCard(j,index,score)){
   f.revision=(f.revision||0)+1;
   if(host.save())return;
  }
  host.toast(host.say('进度暂未写入本机。','Progress has not been saved to this device.'));
 }
 function render(body){
  game?.dispose();game=null;
  const {say,stop}=host;
  const node=el(body,'section');node.id='field111';region=node;node.dataset.mode=mode;
  const p=stations[who],card=readCard(j);
  if(mode==='game'){
   game=(who===0?mountRally:mountDrill)(node,{id:p.id,lang:j.lang,best:card.records[who],onClose:()=>open('talk',who),onFinish:score=>saveRecord(who,score)});
   return;
  }
  const top=el(node,'div',null,'fc-top');
  el(top,'span','DKU   /   ATHLETICS      '+(f.level===5?'IX':'0'+f.level));
  button(top,'language',j.lang==='zh'?'EN':'中文',host.changeLanguage);
  button(top,'close',say('关闭','Close'),stop);
  const area=el(node,'div',null,'fc-body');
  function lead(t){return el(area,'h2',t);}
  const line=text=>el(area,'p',text);
  if(mode==='talk'){
   lead(p.name+'  ·  '+label(p.role));
   for(const words of p.script)line(label(words));
   if(card.mask&(1<<who)){
    line(label(p.reply));el(area,'aside',label(clues[who]));
   }
   button(area,'start',label(p.game)+'     /     '+card.records[who]+'  →',()=>open('game',who),'fc-primary');
   button(area,'guide',say('场馆导览','Directory'),()=>open('map'));
  }else if(mode==='service'){
   lead(label(p.label));
   line(label([
    ['一楼有攀岩、球场和泳池。旋梯的入口在攀岩墙左侧，在白色扶手前互动就能选择楼层。','The arena, climbing wall and pool are on the ground floor. Use the white spiral staircase left of the climbing wall to change floors.'],
    ['器材登记册里有一行没被划掉的名字，借了一颗排球，归还地点只填了一个罗马数字 IX。','One entry in the equipment log remains open. A volleyball, with only the Roman numeral IX in the return column.'],
    ['周三开放练习。一个人来也可以，去东侧找 Miles，或者上四楼问 Nora。','Wednesday open practice. Come solo. Find Miles in the east wing or ask for Nora on the fourth floor.']
   ][who-3]));
   button(area,'guide',say('查看楼层','View levels'),()=>open('map'),'fc-primary');
  }else if(mode==='letter'){
   lead(label(names[5]));
   if(card.mask===7){
    letter.forEach(pair=>line(label(pair)));
    if(!card.letter)saveRecord(3,0);
    if(readCard(j).letter)el(area,'aside',say('已收录  ·  周三留灯','Collected  ·  Lights on Wednesday'));
   }else{
    line(label(letter[0]));
    line(say('纸角有三道折痕。每完成一场不同的练习，就能展开一道。不要求得分。','Three folds seal the note. Finish each drill once to open it. No minimum score.'));
    for(let i=0;i<3;i++)line((card.mask&(1<<i)?'✓   ':'○   ')+stations[i].name+'   /   '+label(stations[i].game));
   }
   button(area,'back',say('回到池畔','Pool deck'),()=>teleport(ninth),'fc-primary');
  }else{
   lead(label(venue));
   line(say('选择目的地前往。靠近队员或旋梯，用 '+s.prefs.bind+' 互动。','Choose a destination. Use '+s.prefs.bind+' by an athlete or the spiral staircase.'));
   if(f.level===5)button(area,'back',say('原路回到池畔','Back to the pool'),()=>teleport(ninth),'fc-primary');
   else directoryMap(area,s,f,say,teleport);
   for(let n=1;n<=4;n++){
    const band=el(area,'div',null,'fc-band');
    el(band,'strong',n+'F     '+label(names[n]));
    button(band,'stairs'+n,say('旋梯平台','Landing')+'  ›',()=>teleport({...stairs,level:n}));
    const list=el(area,'div',null,'fc-list');
    for(const v of stops)if((v.level||1)===n&&v!==stairs&&stations.indexOf(v)<3){
     const ix=stations.indexOf(v),b=button(list,v.id,(v.name?v.name+'  ·  '+label(v.game):label(v.label)),()=>teleport(v),v.name?'fc-player':'');
     if(v.name)el(b,'small',(card.mask&(1<<ix)?'✓   ':'')+card.records[ix]+' / '+v.max);
    }
   }
   const other=el(area,'div',null,'fc-row');
   for(const d of stations.slice(3))button(other,d.id,label(d.label),()=>teleport(d));
   if(card.mask||card.letter){
    const hint=el(area,'aside',card.letter?say('周三留灯   /   已读','Lights on Wednesday   /   Read'):say('器材登记册上的字迹','Notes in the equipment log'));
    clues.forEach((pair,i)=>{if(card.mask&(1<<i))el(hint,'p',label(pair));});
   }
   button(area,'exit',say('返回校园','Return to campus'),()=>teleport({id:'exit'}),'fc-primary');
  }
  body.scrollTop=0;
 }
 function key(e){
  if(game)return game.key(e);
  if(e.repeat||e.altKey||e.metaKey||e.ctrlKey)return false;
  if(e.code==='Escape'||e.code==='KeyM'){host.stop();return true;}
  if(e.code==='Key'+s.prefs.bind&&mode==='talk'){region?.querySelector('[data-field=start]')?.click();return true;}
  return false;
 }
 return Object.assign(f,{bind,render,key,dispose,frame,interact,title,enter:()=>teleport(stops[0])});
}
const style=`
dialog[aria-labelledby=heading][data-page=field111][open]:not(.wc-native){display:block;width:min(730px,96vw);height:fit-content;min-height:0;max-height:94dvh;margin:auto;padding:0;border:0;border-radius:16px;overflow:auto;background:#f3f6fa;color:#142d48}
dialog[data-page=field111]>header{display:none}
dialog[data-page=field111]>article{display:block;padding:0;max-height:inherit;overflow:auto}
#field111{margin:0;display:block;text-align:left;line-height:1.5;font-family:system-ui,sans-serif;background:#f3f6fa;color:#142d48;letter-spacing:normal}
#field111 .fc-top,#field111 .fc-band,#field111 .fc-row{display:flex;align-items:center;gap:6px}
#field111 .fc-top{background:#0b3159;color:white;padding:10px 16px;font-weight:720;font-size:13px;letter-spacing:1.4px;flex-wrap:wrap}
#field111 button,#hud111 button{box-sizing:border-box;display:inline-flex;justify-content:center;align-items:center;white-space:normal;width:auto;height:auto;min-height:38px;border:1px solid #d4e0e9;border-radius:8px;background:white;color:#163858;font:600 14px/1.24 system-ui,sans-serif;padding:9px 13px;cursor:pointer;margin:0;touch-action:manipulation;box-shadow:none}
#field111 .fc-top span,#field111 .fc-band strong{margin-right:auto}
#field111 .fc-top button,#hud111 button{background:#0b3159ed;color:white;border-color:#ffffff42}
#field111 .fc-body{padding:14px clamp(14px,3vw,26px) 22px}
#field111 h2{font:750 25px/1.2 system-ui,sans-serif;margin:4px 0 8px;color:#0c315c}
#field111 p{font:450 15px/1.57 system-ui,sans-serif;margin:6px 0 12px;color:#334d62}
#field111 .fc-band{border-top:1px solid #d4e0eb;margin:10px 0 5px;padding-top:4px}
#field111 .fc-band button,#field111 .fc-row button{font-size:13px;background:none;border:0;color:#206689}
#field111 .fc-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(144px,1fr));gap:5px}
#field111 .fc-list button{justify-content:flex-start;padding:9px;font-size:13px;text-align:left}
#field111 .fc-list .fc-player{display:block;background:#d8edea;border-color:#b0d7d4;color:#065955}
#field111 small{display:block;font:500 12px system-ui;margin-top:4px}
#field111 aside{border-left:3px solid #cf8a31;padding:10px 14px;background:#fff8e7;margin:12px 0;color:#66451a;font-size:15px}
#field111 .fc-row{margin-top:10px;flex-wrap:wrap}
#field111 .fc-top{position:sticky;top:0;z-index:1}
#field111 .fc-plan{background:white;padding:10px;border-radius:12px;border:1px solid #c8d8df;color:#123d56}
#field111 .fc-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
#field111 .fc-tabs [aria-pressed=true]{background:#115b61;color:white;border-color:#115b61}
#field111 .fc-title{display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;margin:9px 0 6px;font-size:14px}
#field111 .fc-title span,#field111 .fc-hint{font-size:12px;color:#456477}
#field111 .fc-hint{margin:5px 0 8px}
#field111 .fc-plan canvas{display:block;width:100%;height:auto;position:static;touch-action:pan-y;border-radius:7px}
#field111 .fc-zones{display:flex;flex-wrap:wrap;gap:4px}
#field111 .fc-zones button{gap:6px;min-height:36px;padding:5px 8px;font-size:13px;background:#f5f9fa;border-color:#e4ecee}
#field111 .fc-zones b{color:white;border-radius:50%;width:21px;line-height:21px;font-size:12px;text-align:center}
#field111 .fc-primary,#hud111 button[data-field=use]{background:#106c6d;color:white;margin:10px 6px 0 0;min-height:43px}
#field111 button:is(:hover,:focus-visible),#hud111 button:is(:hover,:focus-visible){border-color:#ebaa4f;outline:2px solid #d49a45}
#hud111{position:fixed;z-index:20;left:50%;bottom:max(6.2vh,26px);transform:translateX(-50%);display:flex;align-items:center;gap:6px;max-width:86vw;width:max-content;pointer-events:none}
#hud111 button{pointer-events:auto;background:#092746df;box-shadow:0 3px 14px #0b213d28}
#hud111 button[data-field=use]{margin:0}
#hud111[hidden],#hud111 button[hidden]{display:none!important}
@media(max-width:670px),(pointer:coarse){#hud111{bottom:21vh}#hud111 button{font-size:12px;padding:7px 9px}#field111 .fc-top{font-size:11px;padding:8px;letter-spacing:0}#field111 .fc-list{grid-template-columns:1fr 1fr}}
`;
