import {trace119} from './footprint119.mjs';
function el(parent,tag,text,cls){
 const e=document.createElement(tag);if(cls)e.className=cls;
 if(text)e.textContent=text;parent.append(e);return e;
}
function button(parent,key,name,action){
 const b=el(parent,'button',name);b.type='button';b.dataset.plan=key;b.onclick=action;return b;
}
export function paint119(canvas,g,here,points,route=[],sel=-1,camera=null){
 const ctx=canvas.getContext('2d');
 const w=g.w/g.k,h=g.h/g.k;
 const k=Math.min((canvas.width-96)/w,(canvas.height-96)/h)*(camera?.zoom||1);
 const ox=canvas.width/2-(camera?.x??w/2)*k,oy=canvas.height/2-(camera?.y??h/2)*k;
 ctx.fillStyle='#e4ecec';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.save();ctx.translate(ox,oy);ctx.scale(k,k);
 ctx.fillStyle='#fbfcfa';
 for(const [a,b,c,d] of g.cells)ctx.fillRect(a,b,c-a+.03,d-b+.03);
 for(const [a,b,c,d] of g.f.voids||[]){
  ctx.fillStyle=g.f.court?'#a5c7ab':'#bad7da';ctx.fillRect(a,b,c-a,d-b);
  ctx.strokeStyle='#d8eeee';ctx.lineWidth=1.8/k;
  for(let t=a+.3;t<c;t+=.8){ctx.beginPath();ctx.moveTo(t,b);ctx.lineTo(t,d);ctx.stroke();}
 }
 for(const [a,b,c,d] of g.f.outdoor||[]){ctx.fillStyle='#d8e7c7';ctx.fillRect(a,b,c-a,d-b);}
 for(const [a,b,c,d] of g.f.blocks||[]){ctx.fillStyle='#ced7d8';ctx.fillRect(a,b,c-a,d-b);}
 for(const [type,x,y,u,v,r=0] of g.f.props||[]){
  ctx.save();ctx.translate(x,y);ctx.rotate(r*Math.PI/180);
  ctx.fillStyle=type==='plant'?'#7d9b62':/table|counter|desk|study|shelf/.test(type)?'#cfa977':'#94abb0';
  ctx.fillRect(-u/2,-v/2,u,v);ctx.restore();
 }
 if(g.f.dome){
  ctx.beginPath();ctx.arc(2.5,2.5,2.5,0,Math.PI*2);ctx.strokeStyle='#1e4053';ctx.lineWidth=4/k;ctx.stroke();
 }else for(const [a,b,c,d,t] of [...g.edges,...g.f.walls||[]]){
  ctx.strokeStyle=t==='glass'?'#428698':t==='rail'?'#6997a1':'#1c4254';
  ctx.lineWidth=(t==='edge'?4.9:3.3)/k;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke();
 }
 // Draw the actual ascent including half-landings and the return lane.
 for(const {layout,path,lo,ends} of g.stairs){
  if(layout){
   const [a,z,c,d]=layout.hole;
   ctx.fillStyle='#68588e18';ctx.fillRect(a,z,c-a,d-z);
  }
  ctx.strokeStyle=lo===g.level?'#47778b':'#9181aa';ctx.lineWidth=Math.max(.139,2.6/k);
  ctx.beginPath();for(const [x,y]of path)ctx.lineTo(x,y);ctx.stroke();
  const {p,dx,dy}=ends[lo===g.level?0:1];
  const a=p[0]+dx*2.21,b=p[1]+dy*2.21;
  ctx.beginPath();ctx.moveTo(a-dx*.55-dy*.37,b-dy*.55+dx*.37);ctx.lineTo(a,b);
  ctx.lineTo(a-dx*.55+dy*.37,b-dy*.55-dx*.37);ctx.stroke();
 }
 if(route?.length){
  ctx.lineCap=ctx.lineJoin='round';ctx.beginPath();
  for(const [x,y] of route)ctx.lineTo(x/g.k,y/g.k);
  ctx.strokeStyle='#fff';ctx.lineWidth=10/k;ctx.stroke();ctx.strokeStyle='#c55222';ctx.lineWidth=6/k;ctx.stroke();
 }
 function dot(x,y,r,color,txt){
  ctx.beginPath();ctx.fillStyle=color;ctx.arc(x,y,r/k,0,2*Math.PI);ctx.fill();
  ctx.strokeStyle='#fff';ctx.lineWidth=2.4/k;ctx.stroke();
  if(txt){ctx.font='bold '+(21/k)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.fillText(txt,x,y);}
 }
 for(const [x,y,t] of g.cores)dot(x,y,15,'#68588e',t==='lift'?'L':'S');
 for(const [x,y] of g.entries)dot(x,y,14,'#288063','E');
 if(g.bridge)dot(...g.bridge.slice(0,2),17,'#845013','B');
 points.forEach(([x,y],i)=>{if(i!==sel)dot(x,y,17,'#17516a',String(i+1));});
 if(sel>=0)dot(...points[sel].slice(0,2),21,'#bb4b21',String(sel+1));
 if(here)dot(here[0],here[1],11,'#e75421');
 ctx.restore();
 ctx.fillStyle='#294758';ctx.font='bold 22px system-ui';ctx.fillText('↑ N',canvas.width-59,32);
 const m=[10,5,2,1,.5,.25].find(m=>m*k<canvas.width*.2)||.1;ctx.fillRect(22,canvas.height-20,m*k,4);ctx.fillText(m+' m',22,canvas.height-27);
 return (event)=>{
  const r=canvas.getBoundingClientRect();
  return [((event.clientX-r.left)/r.width*canvas.width-ox)/k,((event.clientY-r.top)/r.height*canvas.height-oy)/k];
 };
}
// Use the floor descriptions only. Typing a query must not instantiate 32
// occupancy masks or displace the current indoor scene.
const tidy=s=>s.normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/gu,'');
export function planIndex119(buildings){
 const rows=[];
 for(const b of buildings){
  for(const [level,f] of b.floors.entries()){
   const code=tidy(b.code),floor=(level+1)+'f',prefix=[code,floor,...b.name,...f.name].map(tidy);
   for(const [i,point] of f.poi.entries()){
    const names=point.slice(2,4),words=names.map(tidy);
    const rooms=names.join(' ').normalize('NFKC').toLowerCase().match(/(?:[ew]?\d{4}[a-z]?|\d[a-z]\d{2})/g)||[];
    const ids=rooms.flatMap(t=>[t,t.replace(/^[ew]/,''),code+t,code+t.replace(/^[ew]/,'')]);
    const keys=[...words,...ids,...prefix.slice(0,4),...words.map(t=>code+t),code+floor];
    rows.push({b,level,i,names,ids,keys});
   }
  }
 }
 return rows;
}
export function search119(rows,q){
 const bits=q.normalize('NFKC').toLowerCase().trim().split(/[\s/·-]+/).map(tidy).filter(Boolean);
 const full=bits.join('');
 if(!full)return [];
 const out=[];
 for(const row of rows){
  const {keys,ids}=row;
  const rank=ids.includes(full)?0:keys.includes(full)?1:keys.some(w=>w.startsWith(full))?2:
   keys.some(w=>w.includes(full))?3:bits.every(t=>keys.some(w=>w.includes(t)))?4:-1;
  if(rank>=0)out.push({row,rank});
 }
 return out.sort((a,b)=>a.rank-b.rank).map(r=>r.row);
}
export function directory119(s,api,h){
 const {say,j}=h,L=a=>say(a[0],a[1]);
 el(document.head,'style',skin);
 const hud=el(document.body,'aside');hud.id='planHUD119';hud.hidden=true;
 // The descriptions are immutable. Keep one bilingual search index per
 // directory. Losing the AB extension changes the available buildings.
 let index=null,withAB=false;
 let floorIndex=0,core=-1,selected=-1,instant=false,lastText='',currentBuilding=null;
 const mapButton=button(hud,'map','',()=>open(-1)),use=button(hud,'use','',()=>api.interact());
 let skyReturn;
 const skyView=button(hud,'observe','',()=>{
  api.observing=!api.observing;
  skyView.setAttribute('aria-pressed',String(api.observing));
  const lens=h.steering.orbit;
  if(api.observing){
   const {goal,yaw,pitch,tilt}=lens;
   skyReturn={goal,yaw,pitch,tilt};
   Object.assign(lens,{goal:.20,yaw:.20,pitch:-.475,tilt:-.475});
  }else if(skyReturn)Object.assign(lens,skyReturn);
 });
 function frame(visible,action){
  const hide=!visible||!!j.quiet;
  if(hud.hidden!==hide)hud.hidden=hide;
  if(hide)return;
  const g=api.current,route=h.pilot?.route,trip=route?.trip119;
  const txt='M   '+g.b.code+'   /   '+(g.level+1)+'F   '+(trip?
    (route.index119+1)+'/'+trip.trips.length+'  '+L(trip.target.slice(2)):say('楼层图','Plan'));
  if(skyView.hidden!==!g.f.dome)skyView.hidden=!g.f.dome;
  if(g.f.dome){
   const name=api.observing?say('退出观星','Leave sky view'):say('模拟星空','Star preview');
   if(skyView.textContent!==name){
    skyView.textContent=name;skyView.setAttribute('aria-pressed',String(api.observing));
   }
  }
  if(txt!==lastText)mapButton.textContent=lastText=txt;
  if(use.hidden!==!action)use.hidden=!action;
  if(action){
   const prompt=s.prefs.bind+'   '+action.name;
   if(use.textContent!==prompt)use.textContent=prompt;
  }
 }
 function open(idx){
  core=idx;currentBuilding=api.current?.b||api.buildings.get('library');
  floorIndex=api.current?.level||0;selected=-1;h.show('plans119');
 }
 function show(body){
  if(!currentBuilding)currentBuilding=api.current?.b||api.buildings.get('library');
  const panel=el(body,'section');panel.id='plans119';
  const bar=el(panel,'div',null,'pl-top');
  el(bar,'b','DKU　 /　'+say('室内地图','FLOOR PLANS'));
  button(bar,'lang',say('EN','中文'),h.changeLanguage);
  button(bar,'close',say('关闭','Close'),()=>h.stop());
  const main=el(panel,'div',null,'pl-main');
  const picker=el(main,'div',null,'pl-picker');
  const select=el(picker,'select');select.setAttribute('aria-label',say('选择建筑','Choose a building'));
  for(const b of api.buildings.values()){
   if(b.id==='academic-annex119'&&!s.ab)continue;
   const opt=el(select,'option',b.code+'　'+L(b.name));opt.value=b.id;
  }
  const searchBox=el(picker,'div',null,'pl-search');
  const input=el(searchBox,'input');input.type='search';input.autocomplete='off';
  input.placeholder=say('搜房间或地点　如 IB1046、蓝厅、茶室','Find a room or place, e.g. IB1046, Blue Room, Tea');
  input.maxLength=64;input.setAttribute('aria-label',say('跨楼查找房间或地点','Search all floor plans'));
  const found=el(searchBox,'div',null,'pl-found');found.hidden=true;
  const count=el(found,'div',null,'pl-count');count.setAttribute('role','status');
  const results=el(found,'div',null,'pl-results');
  if(!index||withAB!==!!s.ab){
   withAB=!!s.ab;
   index=planIndex119([...api.buildings.values()].filter(b=>withAB||b.id!=='academic-annex119'));
  }
  const rows=index;
  function dismiss(){
   input.value='';found.hidden=true;results.replaceChildren();
  }
  function lookup(){
   results.replaceChildren();
   found.hidden=!tidy(input.value);
   if(found.hidden)return;
   const hits=search119(rows,input.value);
   count.textContent=hits.length?say('匹配 '+hits.length+' 处　·　选择后预览楼层',hits.length+' matches · Select to preview'):
    say('没有匹配地点，试试楼名或房号。','No matches. Try a building or room number.');
   for(const [k,{b,level,i,names}] of hits.entries()){
    const text=b.code+'   '+(level+1)+'F    ·    '+L(names);
    const btn=button(results,'hit-'+k,text,()=>{
     currentBuilding=b;floorIndex=level;select.value=b.id;
     core=-1;selected=i;dismiss();render();
     const dest=panel.querySelector('[data-plan=target]');
     dest?.focus({preventScroll:true});
     dest?.scrollIntoView({block:'nearest'});
    });
    btn.onkeydown=e=>{
     if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();
      (e.key==='ArrowDown'?btn.nextElementSibling:btn.previousElementSibling||input)?.focus();
     }
    };
   }
   results.scrollTop=0;
  }
  input.addEventListener('input',lookup);
  input.onkeydown=e=>{
   if(e.isComposing||e.keyCode===229||found.hidden)return;
   if(e.key==='Enter'||e.key==='ArrowDown'){
    e.preventDefault();
    if(e.key==='ArrowDown')results.firstElementChild?.focus();
    else results.firstElementChild?.click();
   }
  };
  searchBox.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!e.isComposing&&!found.hidden){e.preventDefault();e.stopPropagation();dismiss();input.focus();}
  });
  select.value=currentBuilding.id;
  select.onchange=()=>{currentBuilding=api.buildings.get(select.value);floorIndex=0;core=selected=-1;render();};
  const tabs=el(main,'div',null,'pl-tabs'),title=el(main,'div',null,'pl-title');
  const frame=el(main,'div',null,'pl-frame');
  const paper=el(frame,'div'),canvas=el(paper,'canvas');canvas.width=1200;
  const key=el(paper,'p',say('橙点  当前位置　 E  出入口　 L  电梯　 S  楼梯　 B  连桥','Orange  You　 E  Exit　 L  Lift　 S  Stairs　 B  Bridge'));
  const actions=el(paper,'div',null,'pl-actions');
  const hint=el(paper,'p');hint.setAttribute('role','status');
  const boxes=el(frame,'div',null,'pl-boxes');
  const foot=el(main,'div',null,'pl-bottom');
  button(foot,'ab',say('AB 中庭与主楼梯','AB · Central atrium'),()=>h.back('atrium'));
  button(foot,'gym',say('综合体育馆','Sports Complex'),()=>h.arena());
  if(!api.active())button(foot,'outside',say('校园地图','Campus map'),()=>h.show('map'));
  function render(){
   dismiss();
   const b=currentBuilding,g=api.floor(b.id,floorIndex),here=g===api.current;
   const pts=g.poi.slice(),inferred=g.f.certainty!=='plan';
   tabs.replaceChildren();actions.replaceChildren();boxes.replaceChildren();title.replaceChildren();hint.textContent='';
   for(const [n] of b.floors.entries()){
    const tab=button(tabs,'level-'+(n+1),(n+1)+'F',()=>{selected=-1;floorIndex=n;render()});
    tab.setAttribute('aria-pressed',String(n===floorIndex));
   }
   el(title,'strong',L(g.f.name));
   el(title,'span',inferred?say('功能与轮廓推定','Approximate layout'):say('依据公开平面图简化','From published plans'));
   canvas.height=Math.round(Math.min(1260,Math.max(490,g.h/g.w*1120+58)));
   let pick,lastRoute=[],drag=null,dragged=false;
   const w=g.w/g.k,d=g.h/g.k,camera={zoom:1,x:w/2,y:d/2};
   const tools=el(tabs,'div',null,'pl-zoom');
   const smaller=button(tools,'smaller','−',()=>zoom(camera.zoom/1.65));
   const reset=button(tools,'reset','100%',()=>zoom(1));
   const larger=button(tools,'larger','+',()=>zoom(camera.zoom*1.65));
   for(const [btn,name] of [[smaller,say('缩小','Zoom out')],[larger,say('放大','Zoom in')],[reset,say('重置地图','Reset map')]])btn.setAttribute('aria-label',name);
   const paint=(route=[])=>{
    lastRoute=route||[];
    camera.x=Math.min(w,Math.max(0,camera.x));camera.y=Math.min(d,Math.max(0,camera.y));
    pick=paint119(canvas,g,here?[s.x/g.k,s.y/g.k]:null,pts,lastRoute,selected,camera);
   };
   function zoom(v){
    if(camera.zoom===1&&v>1&&pts[selected]){
     camera.x=pts[selected][0];camera.y=pts[selected][1];
    }
    camera.zoom=Math.max(1,Math.min(6,v));
    if(camera.zoom===1){camera.x=w/2;camera.y=d/2;}
    smaller.disabled=camera.zoom===1;larger.disabled=camera.zoom===6;
    reset.textContent=Math.round(camera.zoom*100)+'%';
    canvas.style.touchAction=camera.zoom===1?'pan-y':'none';
    canvas.style.cursor=camera.zoom===1?'crosshair':'grab';
    paint(lastRoute);
   }
   smaller.disabled=true;canvas.style.touchAction='pan-y';canvas.style.cursor='crosshair';
   canvas.onpointerdown=e=>{
    dragged=false;if(camera.zoom===1||!e.isPrimary)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,anchor:pick(e)};
    canvas.setPointerCapture(e.pointerId);
   };
   canvas.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(!dragged&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
    dragged=true;
    const [x,y]=pick(e);camera.x+=drag.anchor[0]-x;camera.y+=drag.anchor[1]-y;
    paint(lastRoute);
   };
   canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
   function enter(p){
    const yaw=p===g.bridge?(b.code==='CCTE'?Math.PI/2:-Math.PI/2):p===g.entries[0]&&g.doors[0]?Math.atan2(g.doors[0].dx,g.doors[0].dy):0;
    if(!api.relocate(g,p,yaw))hint.textContent=say('当前无法进入，请先结束活动。','Finish your current activity first.');
   }
   function preview(p,idx=-1){
    if(!p)return;
    selected=idx;
    if(camera.zoom>1){camera.x=p[0];camera.y=p[1];}
    const line=here?api.path(p):null;
    paint(line?.points);
    hint.textContent=line?say('本层步行约 ','Walk about ')+Math.ceil(line.cost/g.k)+' m':L(g.f.name);
   }
   function commit(p){
    if(here&&!instant){
     if(!api.walk(p))hint.textContent=say('请点选可行走的地面。','Choose a clear floor position.');
    }else enter(p);
   }
   if(here){
    const mode=button(actions,'mode','',()=>{instant=!instant;refresh();});
    const refresh=()=>{mode.textContent=instant?say('到达方式 · 直接','Mode · Instant'):say('到达方式 · 步行','Mode · Walk');};
    refresh();
   }
   const landing=g.cores[core]||g.cores[0]||g.entries[0]||g.f.join;
   const arrival=core>=0?landing:g.entries[0]||g.f.join||landing;
   if(!here||!g.level&&g.entries.length)button(actions,'arrive',here?say('回到入口','Entrance'):say('到达本层','Enter floor'),()=>enter(arrival));
   if(here&&g.bridge)button(actions,'bridge',say('通过连桥','Cross bridge'),()=>{if(Math.hypot(s.x/g.k-g.bridge[0],s.y/g.k-g.bridge[1])<1.88)api.cross();else commit(g.bridge)});
   if(api.active())button(actions,'exit',api.current.f.join?say('回中庭侧','To atrium'):say('离开本楼','Exit building'),()=>api.leave());
   hint.textContent=here?say('点选地点或平面图上的通道。','Choose a stop or a walkable point.'):say('选一处地点直接到达。图示仅供游戏使用。','Select a stop to visit. Game layout only.');
   const row=(p,id,name,no)=>{
    const btn=button(boxes,id,'',()=>commit(p));
    el(btn,'b',no);el(btn,'span',name);
    btn.onmouseenter=btn.onfocus=()=>preview(p,id.startsWith('poi-')?Number(id.slice(4)):-1);
    if(!here&&api.active()&&id.startsWith('poi-')&&
      (api.current.b===b||['CCTE','CCTW'].includes(b.code)&&['CCTE','CCTW'].includes(api.current.b.code))){
     btn.onclick=()=>{selected=Number(id.slice(4));render();panel.querySelector('[data-plan=guide]')?.focus();};
    }
   };
   pts.forEach((p,i)=>row(p,'poi-'+i,L(p.slice(2)),String(i+1)));
   if(g.bridge)row(g.bridge,'span',say('三层连桥入口','Skybridge landing'),'B');
   for(const [i,p] of g.cores.entries())row(p,'core-'+i,(p[2]==='lift'?say('电梯','Lift'):say('楼梯','Stair'))+' '+(i+1),p[2]==='lift'?'L':'S');
   for(const [i,p] of g.entries.entries())row(p,'door-'+i,g.doors[i]?h.title(g.doors[i].id):say('入口','Entrance'),'E');
   for(const [id,p] of Object.entries(g.anchors))row(p,id,h.title(id),'•');
   canvas.onclick=e=>{
    if(dragged){dragged=false;return;}
    const p=pick(e);
    const all=[...pts,...g.cores,...g.entries,...(g.bridge?[g.bridge]:[])];
    const q=all.sort((a,b)=>Math.hypot(a[0]-p[0],a[1]-p[1])-Math.hypot(b[0]-p[0],b[1]-p[1]))[0];
    if(q&&Math.hypot(q[0]-p[0],q[1]-p[1])<Math.max(.17,Math.max(g.w,g.h)/g.k*.023/camera.zoom))commit(q);
    else if(g.test(p[0]*g.k,p[1]*g.k))commit(p);
    else hint.textContent=say('这里是墙体、家具或挑空。','This point is on a wall, object or void.');
   };
   if(selected>=0&&pts[selected]){
    const target=pts[selected];
    boxes.querySelector('[data-plan="poi-'+selected+'"]')?.setAttribute('aria-current','true');
    const go=button(actions,'target','',()=>commit(target));
    // Search results are previews. Never move a player while typing.
    const describe=()=>{
     go.textContent=(here&&!instant?say('步行至 ','Walk to '):say('前往 ','Visit '))+L(target.slice(2));
    };
    actions.prepend(go);
    const mode=actions.querySelector('[data-plan=mode]');
    mode?.addEventListener('click',describe);
    describe();
    go.onfocus=go.onmouseenter=()=>preview(target,pts.indexOf(target));
    preview(target,selected);
    if(!here&&api.active()){
     const trip=api.journey(g,target);
     if(trip){
      const name=part=>part.g.b.code+' '+(part.g.level+1)+'F';
      const decode=t=>t==='bridge'?say('连桥','bridge'):t==='lift'?say('电梯','lift'):say('楼梯','stairs');
      const run=button(actions,'guide',say('沿路线走','Follow route'),()=>start(trip));
      function start(plan){
       if(!api.follow(plan))hint.textContent=say('当前位置改变，请重新选点。','Position changed. Select again.');
      }
      const showRoute=plan=>{
       paint(plan.trips.at(-1).points);
       hint.textContent=plan.trips.map(t=>name(t)+(t.via?' · '+decode(t.via):'')).join(' → ')+
          say('　步行约 ','　Walk ')+Math.ceil(plan.length)+' m';
      };
      const viaStair=trip.trips.some(t=>t.via==='lift')&&api.journey(g,target,'stairs');
      if(viaStair){
       const alt=button(actions,'stair-guide',say('全程走楼梯','Take the stairs'),()=>start(viaStair));
       alt.onfocus=alt.onmouseenter=()=>showRoute(viaStair);
      }
      const viaLift=trip.trips.some(t=>t.via==='stair')&&api.journey(g,target,true);
      if(viaLift){
       const alt=button(actions,'lift-guide',say('优先电梯','Use lifts'),()=>start(viaLift));
       alt.onfocus=alt.onmouseenter=()=>showRoute(viaLift);
      }
      go.onfocus=go.onmouseenter=run.onfocus=run.onmouseenter=()=>showRoute(trip);
      showRoute(trip);
     }
    }

   }else paint();
  }
  render();
 }
 return {show,frame,open};
}
const skin=`
#planHUD119{position:fixed;left:50%;bottom:max(138px,20vh);transform:translateX(-50%);z-index:9;pointer-events:none;white-space:nowrap}
#planHUD119 button,#plans119 button,#plans119 select{pointer-events:auto;font:600 14px/1.35 system-ui;box-sizing:border-box;text-align:left;padding:10px 14px;border-radius:9px;border:1px solid #ccd9da;cursor:pointer;background:white;color:#123645;min-height:40px;width:auto;min-width:0;margin:0;box-shadow:none}
#planHUD119 button,#plans119 .pl-top button{color:white;background:#0c3649ed;border:1px solid #ffffff49;margin:2px;letter-spacing:.3px}
#planHUD119 [data-plan=use]{background:#087b6a}#planHUD119 [hidden],#planHUD119[hidden]{display:none}
dialog[data-page=plans119][open]:not(.wc-native){display:block;width:min(1060px,96vw);max-height:92dvh;height:auto;border:0;border-radius:15px;padding:0;margin:auto;overflow:auto;color:#163447;background:#f6f8f9}
dialog[data-page=plans119]>header{display:none}dialog[data-page=plans119]>article{display:block;max-height:none;padding:0;overflow:visible}
#plans119{font:15px/1.45 system-ui;display:block;text-align:left;margin:0;background:#f6f8f9;color:#163447}
#plans119 .pl-top,#plans119 .pl-tabs,#plans119 .pl-actions,#plans119 .pl-bottom,#plans119 .pl-title{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
#plans119 .pl-top{background:#103849;color:white;padding:10px 18px;position:sticky;top:0;z-index:2;letter-spacing:2px}
#plans119 .pl-top b{margin-right:auto}#plans119 .pl-main{padding:14px clamp(10px,2vw,24px)}
#plans119 .pl-tabs{margin-top:10px}#plans119 select{width:100%;font-size:17px}
#plans119 .pl-tabs button{font-size:16px;min-width:56px;text-align:center}
#plans119 button[aria-pressed=true],#plans119 .pl-actions button:first-child{background:#115b61;color:white;border-color:#115b61}
#plans119 .pl-title{margin:13px 0;justify-content:space-between}#plans119 strong{color:#103849;font-size:18px}
#plans119 .pl-title span,#plans119 p{color:#536b78;font:13px/1.5 system-ui;margin:7px 0}
#plans119 .pl-frame{display:grid;grid-template-columns:minmax(0,1fr) minmax(230px,32%);gap:16px}
#plans119 canvas{display:block;max-width:100%;max-height:clamp(156px,calc(90dvh - 354px),46vh);margin:auto;cursor:crosshair;width:auto;height:auto;border-radius:9px}
#plans119 .pl-boxes{display:flex;flex-direction:column;gap:6px;max-height:max(201px,calc(90dvh - 294px));overflow:auto}
#plans119 .pl-boxes button{display:flex;gap:11px;align-items:center;flex-shrink:0;white-space:normal}
#plans119 .pl-boxes button b{color:#11746b;min-width:20px;text-align:center}
#plans119 button:is(:hover,:focus-visible){outline:2px solid #e18f54;outline-offset:-2px}
#plans119 .pl-bottom{padding:12px 0;border-top:1px solid #d8e1e6;margin-top:8px}
#plans119 .pl-picker{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.22fr);gap:9px;align-items:center}
#plans119 .pl-search{position:relative;min-width:0}
#plans119 .pl-search input{box-sizing:border-box;background:white;color:#103849;border-radius:9px;border:1px solid #bdcfd4;display:block;font:15px/1.4 system-ui;padding:10px 13px;width:100%;margin:0}
#plans119 .pl-search input:focus{outline:2px solid #1a837c;outline-offset:-2px}
#plans119 .pl-found{position:absolute;top:calc(100% + 5px);left:0;right:0;background:#fff;box-shadow:0 15px 34px #0d334134;z-index:3;border-radius:10px;overflow:hidden;border:1px solid #b7ccce}
#plans119 .pl-count{background:#e0eeec;color:#0c5b57;font:600 13px/1.5 system-ui;padding:10px 14px}
#plans119 .pl-results{overflow:auto;max-height:min(310px,42dvh);overscroll-behavior:contain}
#plans119 .pl-results button{white-space:normal;border-width:0 0 1px;border-radius:0;display:block;width:100%}
#plans119 .pl-boxes button[aria-current=true],#plans119 .pl-results button:hover{background:#e1eeec}
#plans119 .pl-zoom{margin-left:auto;display:flex;gap:3px}
#plans119 .pl-zoom button{padding:5px 8px;min-width:34px;font-size:14px;min-height:36px}
#plans119 .pl-zoom button:disabled{opacity:.48;cursor:default}
@media(max-width:700px){#plans119 .pl-tabs button{min-width:33px;font-size:13px}}
#plans119 [data-plan=guide]{background:#93411e;color:white}
#planHUD119 [data-plan=observe]{background:#314374}
/* Keep landing feet visible between the touch and OS controls. */
@media(min-width:940px) and (min-height:570px) and (pointer:fine){
 #planHUD119{bottom:max(22px,3.4vh);left:18px;transform:none;max-width:calc(50vw - 124px);display:flex}
 #planHUD119 [data-plan=map]{flex:0 1 auto}
 #planHUD119 [data-plan=use]{flex:0 1 auto;max-width:28vw;overflow:hidden;text-overflow:ellipsis}
}
#planHUD119 [data-plan=map]{max-width:55vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#plans119 [data-plan=target]{background:#0c6b62;color:white;white-space:normal}
@media(max-width:700px){#plans119 .pl-picker{grid-template-columns:100%}#plans119 .pl-search input{font-size:16px}}
@media(max-width:700px){#plans119 .pl-frame{display:block}#planHUD119{bottom:auto;top:max(86px,16vh)}#planHUD119 button{font-size:12px;padding:9px}#plans119 .pl-boxes{max-height:none}#plans119 .pl-top{font-size:13px;padding:6px 10px}#plans119 button{padding:8px 10px}#plans119 canvas{max-height:37vh;min-height:0}}
`;
