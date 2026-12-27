import {tour,places,stops} from './places.mjs';
import {floorOf} from './floor.mjs';
import g from './plan.mjs';
const make=(tag,cls,text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e};
const btn=(txt,fn,cls='')=>{const el=make('button',cls,txt);el.type='button';el.onclick=fn;return el};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
export function guideAB({s,j,steering,pilot,stop,open,toast,canvas,save,onPosition}){
 const ab=s.ab,orbit=steering.orbit;
 const lang=()=>j.lang==='zh'?'zh':'en',say=(c,e)=>lang()==='zh'?c:e;
 const sheet=make('link','');sheet.rel='stylesheet';sheet.href=new URL('guide.css',import.meta.url);document.head.append(sheet);
 const panel=make('aside','ab-tools');panel.hidden=true;document.body.append(panel);
 let cursor=-1,hold=0,target=null,following=false,fast=false,last='',direct=false,restoreZoom=null;
 let waiting=null,inside=false,round=tour;
 function waitingRoom(dialog){
  if(waiting||!dialog.open)return;
  waiting=make('section','ab-arriving');waiting.setAttribute('role','status');
  const panel=make('div','ab-launch-info');
  panel.append(make('small','','DKU  ONLINE     /     AB'),make('strong','',say('学术楼','Academic Building')),
   make('p','',say('正在加载校园和三层室内…','Loading the campus and all three floors…')),
   make('div','ab-track'),make('span','',say('入楼后按 M 打开楼层图，或点「自动巡视」走完三层。','Once inside, press M for the floor map or choose Tour.')));
  waiting.append(panel);dialog.classList.add('ab-wait');dialog.append(waiting);
  dialog.addEventListener('close',readyRoom,{once:true});
 }
 function readyRoom(){if(waiting){waiting.parentElement?.classList.remove('ab-wait');waiting.remove();waiting=null;}}
 const steps=btn('',open,'ab-place'),lens=btn('',swap,'ab-eye');
 const play=btn('',toggle,'ab-go'),browse=make('div','ab-stepper');
 const prevStop=btn('‹',()=>step(-1),'ab-prev'),nextStop=btn('›',()=>step(1),'ab-next');
 const leave=btn('',()=>{cancel();save();refocus()},'ab-end');
 browse.hidden=true;browse.append(prevStop,leave,nextStop);
 let inspecting=false;
 const indicator=make('div','ab-footnote');panel.append(steps,play,browse,lens,indicator);
 function refocus(){canvas.focus({preventScroll:true})}
 function aim(p,instant=false){
  orbit.goal=p.yaw;orbit.pitch=p.pitch-(ab.first?0:.137);
  if(instant){orbit.yaw=orbit.goal;orbit.tilt=orbit.pitch;}
 }
 function swap(){
  if(!ab.active())return;
  ab.first=!ab.first;j.zoom=1;
  orbit.tilt=orbit.pitch=Math.min(1.22,orbit.pitch+(ab.first?.137:-.137));
  last='';refocus();
 }
 function going(){return !!(pilot.route?.ab||following||cursor>=0||hold)}
 function toggle(){
  if(cursor<0){
   if(going()){cancel();refocus()}else startTour();
   return;
  }
  if(!inspecting)pauseTour();
  else{
   inspecting=false;last='';
   if(!hold)drive(stops[round[cursor]]);
  }
  refocus();
 }
 function pauseTour(){
  if(cursor<0||!ab.active())return false;
  if(!inspecting){
   if(pilot.route?.ab)pilot.cancel();
   following=false;ab.wayline=null;ab.driving=false;
   inspecting=true;s.travel.stop();last='';save();
  }
  return true;
 }
 function step(delta){
  if(cursor<0||!pauseTour())return;
  const next=cursor+delta;
  if(next<0||next>=round.length)return;
  const p=stops[round[next]];
  if(!ab.place(p))return;
  cursor=next;target=p;hold=fast?1.04:2.1;j.zoom=1;
  aim(p,true);onPosition();last='';save();refocus();
 }
 function tourKey(code){
  if(cursor<0||!['KeyJ','BracketLeft','BracketRight'].includes(code))return false;
  if(code==='KeyJ')toggle();else step(code==='BracketLeft'?-1:1);
  return true;
 }
 function cancel(){
  inspecting=false;
  if(pilot.route?.ab)pilot.cancel();
  cursor=-1;hold=0;target=null;following=false;ab.driving=false;ab.wayline=null;last='';
 }
 function enter(p=stops.atrium,first=false){
  if(s.inMeeting?.()){toast(say("集合中请使用带路按钮","Use meeting guidance"));return false;}
  cancel();if(!ab.place(p))return false;
  ab.first=first;aim(p,true);j.zoom=1;
  j.marker='';onPosition();stop();refocus();return true;
 }
 function startTour(){beginTour(tour)}
 function startLevel(k){
  const ids=[...new Set(tour.filter(id=>stops[id].k===k))];
  const p=ab.here();
  // On the selected floor, begin at the closest sight and preserve the walking order.
  if(p?.k===k){
   let first=0;
   for(let i=1;i<ids.length;i++)if(distance(p,stops[ids[i]])<distance(p,stops[ids[first]]))first=i;
   ids.push(...ids.splice(0,first));
  }
  beginTour(ids);
 }
 function beginTour(ids){
  if(s.inMeeting?.()){toast(say("集合中请使用带路按钮","Use meeting guidance"));return false;}
  stop();cancel();round=ids;cursor=0;ab.first=true;j.zoom=1;drive(stops[round[cursor]]);
 }
 function drive(p){
  if(s.inMeeting?.()){toast(say("集合中请使用带路按钮","Use meeting guidance"));return false;}
  const route=ab.trip(p);
  if(!route?.points.length){cancel();toast(say('这里没有连续步道','No connected path'));return;}
  j.marker='';ab.wayline=route.points;
  route.speed=fast?4.54:cursor>=0?3.22:2.86;
  if(!pilot.start(route)){cancel();return;}
  target=p;hold=0;following=true;ab.driving=true;last='';refocus();
 }
 function select(p){
  if(direct){enter(p,ab.first);return;}
  stop();drive(p);
 }
 function arrived(result){
  if(!following)return false;
  if(result!=='arrived'){cancel();return false;}
  following=false;ab.wayline=null;
  if(target&&Number.isFinite(target.yaw))aim(target);
  if(cursor<0){
   toast(target?.[lang()]||say('已到达','Arrived'));cancel();save();
  }else{
   hold=fast?1.04:2.1;
  }
  last='';return true;
 }
 function transition(){
  if(ab.active()){
   restoreZoom=j.zoom;j.zoom=1;
   orbit.yaw=orbit.goal=s.last===ab.entries.east.id?Math.PI/2:-Math.PI/2;
   orbit.tilt=orbit.pitch=-.051;
  }else{
   if(restoreZoom!==null)j.zoom=restoreZoom;
   restoreZoom=null;orbit.pitch=orbit.tilt=0;cancel();
  }
 }
 function frame(dt,visible){
  const now=s.ab===ab&&ab.active();
  if(now!==inside){
   inside=now;
   if(!now)backgrounds.length=0;
   document.body.classList.toggle('ab-inside-game',now);
  }
  if(!now){if(!panel.hidden)panel.hidden=true;return;}
  if(visible===panel.hidden)panel.hidden=!visible;
  if(hold>0&&dt&&!inspecting){
   hold=Math.max(0,hold-dt);
   if(!hold){
    cursor++;
    if(cursor>=round.length){
     cancel();save();
     toast(round===tour?say('巡视结束 · 已回到中庭','Tour complete · Atrium'):say('本层巡视结束','Floor tour complete'));
    }
    else drive(stops[round[cursor]]);
   }
  }
  if(following&&!pilot.route)cancel();
  if(following&&pilot.route){
   const {points}=pilot.route;
   const p=ab.here();
   let goal;
   for(let i=pilot.cursor;i<points.length;i++){
    const [x,y,z]=points[i],t={...ab.asLocal(x,y),z};
    goal=t;if(distance(p,t)>.635)break;
   }
   if(goal&&p){
    const distanceTo=distance(p,goal);
    if(distanceTo>.12){
     const yaw=Math.atan2(p.x-goal.x,goal.y-p.y);
     const u=wrap(yaw-orbit.goal);
     orbit.goal=wrap(orbit.goal+u*(1-Math.exp(-dt*7)));
     const slope=(goal.z-p.z)/distanceTo;
     const pitch=.102-Math.atan(slope)*.735-(ab.first?0:.137);
     orbit.pitch+=(pitch-orbit.pitch)*(1-Math.exp(-dt*5.6));
    }
   }
  }
  if(!visible)return;
  const p=ab.here();if(!p)return;
  const k=p.k<3?(p.k+1)+'F':p.k===3?'1–2F':'2–3F';
  const gate=p.k===0&&(p.x< -12.21&&Math.abs(p.y+1.2)<1.29?'west':p.x>24.32&&Math.abs(p.y+2.6)<1.29?'east':'');
  const sign=[k,lang(),ab.first,going(),inspecting,cursor,target?.id,hold>0,ab.ready,gate,ab.warming,ab.pendingExit?.id].join('/');
  if(last===sign)return;last=sign;
  steps.textContent='AB '+k+'  ·  '+say('楼层图','Map');
  steps.title=say('打开楼层图和巡视点  M','Floor map & stops  M');
  play.textContent=inspecting?say('继续巡视','Resume'):cursor>=0?say('暂停巡视','Pause'):going()?say('停止行走','Stop'):say('自动巡视','Tour');
  play.title=cursor>=0?say('暂停或继续巡视  J','Pause or resume  J'):play.textContent;
  browse.hidden=!inspecting;panel.classList.toggle('ab-paused',inspecting);
  if(inspecting){
   leave.textContent=say('结束','End');
   for(const [b,label] of [[prevStop,say('上一处  [','Previous stop  [')],[nextStop,say('下一处  ]','Next stop  ]')],[leave,say('结束巡视  Esc','End tour  Esc')]]){
    b.title=label;b.setAttribute('aria-label',label);
   }
   prevStop.disabled=cursor===0;nextStop.disabled=cursor===round.length-1;
  }
  play.classList.toggle('active',going());
  lens.textContent=ab.first?say('跟随视角','Follow'):say('第一人称','First person');
  lens.title=say('切换视角  V','Camera  V');
  const name=target?.[lang()]||say('所选位置','Destination');
  indicator.textContent=!ab.ready?say('正在载入室内…','Loading…'):going()?(cursor>=0?(cursor+1)+' / '+round.length+'   ':'')+name:gate?(ab.warming?say('正在准备门外校园…','Preparing the campus…'):gate==='west'?say('向西出门 · 返回校园','West exit · Campus'):say('向东出门 · 返回校园','East exit · Campus')):'';
  if(ab.pendingExit)indicator.textContent=say('室外加载中，准备好会自动出门。后退可取消。','Loading campus. You will exit automatically. Step back to cancel.');
  indicator.hidden=!indicator.textContent;
 }
 // One opaque map per immutable floor layout, including both states of the
 // holiday tree on 1F. Drop all four on exit. Keep the player marker, focus,
 // language, dimmed controls and hit tests live.
 const backgrounds=[];
 function map(body){
  const here=ab.here();if(!here)return;
  let layer=floorOf(here.k);
  const paper=make('section','ab-guide'),header=make('div','ab-header'),tabs=make('div','ab-tabs'),tools=make('div','ab-options');
  const contents=make('div','ab-inside'),side=make('div','ab-legend'),list=make('div','ab-list');
  const map=make('canvas','ab-map');map.width=452;map.height=806;map.tabIndex=0;
  const intro=make('p','ab-caption',say('点击地点自动步行。拖动画面环顾，按方向键可随时接管。','Select a stop to walk. Drag to look around. Move to take control.'));
  const tree=btn('',()=>{
   if(!ab.field.eventOn&&here.k===0&&Math.hypot(here.x-.1,here.y+2.17)<1.38){
    intro.textContent=say('请先走出树的位置再开启布置。','Step clear of the tree first.');return
   }
   ab.field.eventOn=!ab.field.eventOn;render()
  });
  const option=btn('',()=>{direct=!direct;render()});
  const speed=btn('',()=>{fast=!fast;render()});
  const loop=btn(say('全楼巡视','Start tour'),startTour,'ab-primary');
  const floorLoop=btn('',()=>startLevel(layer),'ab-floor-go');
  // A mounted exhibition is optional. Keep the tour numbering intact and
  // let the same walk/instant setting govern this floor's side visit.
  const exhibit=btn('',()=>{
   const p=ab.exhibitViews?.[layer];
   if(p&&ab.active())select(p);
  },'ab-exhibit');
  tools.append(option,tree,speed,floorLoop,loop);
  if(s.atlas119){
   const wing=btn(say('教学翼 · 同层相连','Teaching wing'),()=>s.atlas119.connect(layer),'ab-primary');
   wing.dataset.plan='ab-wing';tools.append(wing);
   const lift=btn(say('乘电梯到本层','Lift to floor'),()=>enter(stops[['lift1','lift2','lift'][layer]],ab.first));
   lift.dataset.plan='ab-lift';tools.append(lift);
  }
  const note=make('small','ab-note',say('实心点是当前位置，圆圈是可到达的巡视点。楼层连接按实拍估算，仅供游戏探索。','The filled marker is you. Numbers are tour stops. Estimated layout for game use.'));
  header.append(make('strong','',say('学术楼 · AB','Academic Building')),tabs);
  const hint=make('small','ab-hover');
  side.append(map,hint,note);contents.append(side,list);paper.append(header,intro,tools,contents);body.append(paper);
  const buttons=[0,1,2].map(k=>btn((k+1)+'F',()=>{layer=k;render()}));tabs.append(...buttons);
  const clean=make('canvas','');clean.width=map.width;clean.height=map.height;
  const copy=clean.getContext('2d');
  let hovered=-1;
  function pointAt(e){
   const r=map.getBoundingClientRect();
   const x=((e.clientX-r.left)/r.width*map.width-(layer===2?159:180))/9;
   const y=(462-(e.clientY-r.top)/r.height*map.height)/9;
   let d=1.58,idx=-1;
   const points=places[layer];
   for(let i=0;i<points.length;i++){
    const delta=distance(points[i],{x,y});
    if(delta<d){d=delta;idx=i;}
   }
   return {x,y,idx};
  }
  function highlight(idx,origin){
   if(idx===hovered&&origin!=='map')return;
   if(idx===hovered&&idx<0)return;
   if(hovered>=0)list.children[hovered]?.classList.remove('ab-highlight');
   if(hovered!==-2)ctx.drawImage(clean,0,0);
   hovered=idx;
   const row=list.children[idx],p=places[layer][idx];
   hint.textContent=p?(idx+1)+'　'+p[lang()]:say((layer+1)+'F · '+places[layer].length+' 个地点',(layer+1)+'F · '+places[layer].length+' stops');
   if(!p)return;
   row.classList.add('ab-highlight');
   if(origin==='map'&&list.scrollHeight>list.clientHeight){
    const a=row.getBoundingClientRect(),b=list.getBoundingClientRect();
    list.scrollTop+=Math.min(0,a.top-b.top-3)+Math.max(0,a.bottom-b.bottom+3);
   }
   ctx.save();ctx.beginPath();ctx.arc(xx(p.x),yy(p.y),17,0,2*Math.PI);
   ctx.fillStyle='#b04922';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=3;ctx.stroke();
   ctx.font='750 21px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white';
   ctx.fillText(idx+1,xx(p.x),yy(p.y));ctx.restore();
  }
  map.onpointermove=e=>{if(e.pointerType!=='touch')highlight(pointAt(e).idx,'map')};
  map.onpointerleave=()=>highlight(-1);
  list.onpointerleave=()=>highlight(-1);
  list.onfocusout=()=>highlight(-1);
  const ctx=map.getContext('2d'),xx=x=>(layer===2?159:180)+9*x,yy=y=>462-9*y;
  function render(){
   for(let i=0;i<3;i++)buttons[i].setAttribute('aria-pressed',String(layer===i));
   const view=ab.exhibitViews?.[layer];
   if(view){
    exhibit.dataset.exhibit=view.id;
    exhibit.textContent=say('看展 · ','Art · ')+view[lang()];
    exhibit.title=(direct?say('直接到达','Go directly to'):say('步行至','Walk to'))+' · '+view[lang()];
    side.insertBefore(exhibit,note);
   }else if(exhibit.parentElement)exhibit.remove();
   floorLoop.textContent=say('只巡 '+(layer+1)+'F','Tour '+(layer+1)+'F');
   floorLoop.title=say('步行到所选楼层并巡视全部 '+places[layer].length+' 个地点','Visit all '+places[layer].length+' stops on this floor');
   tree.textContent=ab.field.eventOn?say('隐藏圣诞树','Hide tree'):say('显示圣诞树','Show tree');
   option.textContent=direct?say('直接到达','Instant'):say('步行到达','Walk');
   option.setAttribute('aria-pressed',String(direct));
   speed.textContent=fast?say('快速','Fast'):say('常速','Normal');
   intro.textContent=direct?say('点选位置直接到达，保留当前视角模式。','Pick a destination to go there immediately.'):say('点选位置自动步行。可切换为直接到达，或按方向键接管。','Select a place to walk. Change to instant mode to jump, or move to take control.');
   const {graph}=ab,index=layer===0&&!ab.field.eventOn?3:layer;
   function dot(x,y,r,c,edge='#fff'){
    ctx.fillStyle=c;ctx.strokeStyle=edge;ctx.lineWidth=2.3;ctx.beginPath();ctx.arc(xx(x),yy(y),r,0,7);ctx.fill();ctx.stroke();
   }
   let base=backgrounds[index];
   if(base&&!base.getContext('2d').isContextLost?.())ctx.drawImage(base,0,0);
   else{
    const plane=graph.publicPlane(layer);
    ctx.fillStyle='#e9f0f3';ctx.fillRect(0,0,map.width,map.height);
    ctx.fillStyle='#b6d3d5';
    for(let n=0;n<plane.length;n++)if(Number.isFinite(plane[n])){
     const [x,y]=graph.pos(n);ctx.fillRect(xx(x)-1.05,yy(y)-1.05,2.36,2.36);
    }
    for(const b of g.blocks[layer]){
     ctx.fillStyle='#85a6ad';
     if(b.length===3){ctx.beginPath();ctx.arc(xx(b[0]),yy(b[1]),b[2]*9,0,7);ctx.fill()}
     else ctx.fillRect(xx(b[0]),yy(b[3]),Math.max(1,(b[2]-b[0])*9),Math.max(1,(b[3]-b[1])*9));
    }
    for(let i=0;i<2;i++)if(layer===i||layer===i+1){
     ctx.fillStyle='#b58448';ctx.fillRect(xx(g.start),yy(i?g.Y2:g.Y1)-7,(g.A-g.start)*9,14);
     ctx.fillStyle='#fff2d9';for(let k=0;k<29;k++)ctx.fillRect(xx(g.start)+k*3.5,yy(i?g.Y2:g.Y1)-6,1,12);
    }
    ctx.font='700 16px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    places[layer].forEach((p,i)=>{
     dot(p.x,p.y,11,'#16485e');ctx.fillStyle='#fff';ctx.fillText(i+1,xx(p.x),yy(p.y));
    });
    base=make('canvas','');base.width=map.width;base.height=map.height;
    base.getContext('2d').drawImage(map,0,0);
    backgrounds[index]=base;
   }
   ctx.textBaseline='middle';list.replaceChildren();
   places[layer].forEach((p,i)=>{
    const b=btn('',()=>select(p),'ab-row');b.dataset.ab=p.id;
    b.onpointerenter=e=>{if(e.pointerType!=='touch')highlight(i)};
    b.onfocus=()=>highlight(i);
    if(here.k===layer&&distance(here,p)<.65)b.setAttribute('aria-current','location');
    b.append(make('b','',String(i+1)),make('span','',p[lang()]));list.append(b);
   });
   if(layer===floorOf(here.k)){
    dot(here.x,here.y,6.1,'#ff8359');
    ctx.save();ctx.translate(xx(here.x),yy(here.y));ctx.rotate(-orbit.yaw);
    ctx.fillStyle='#bf4b21';ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(-4,-8);ctx.lineTo(4,-8);ctx.closePath();ctx.fill();ctx.restore();
   }
   ctx.textAlign='left';ctx.font='bold 21px system-ui';ctx.fillStyle='#194254';ctx.fillText('AB  /  '+(layer+1)+'F',19,layer===2?792:32);
   copy.drawImage(map,0,0);
   hovered=-2;highlight(-1);
   map.setAttribute('aria-label',say('可通行平面','Floor map')+' '+(layer+1)+'F');
  }
  map.onclick=e=>{
   const {x,y,idx}=pointAt(e);
   if(idx!==-1){select(places[layer][idx]);return;}
   const p=ab.field.nearest(x,y,layer,.39);
   if(!p||!ab.trip(p)){intro.textContent=say('此处不可达，请点选通道或编号。','Choose the accessible floor or a numbered point.');return;}
   if(direct)enter({...p,yaw:orbit.yaw,pitch:.082},ab.first);else{stop();drive(p)}
  };
  render();
 }
 return {map,frame,cancel,pauseTour,tourKey,waitingRoom,readyRoom,enter,transition,select,drive,going,swap,arrived,startTour,aim};
}
