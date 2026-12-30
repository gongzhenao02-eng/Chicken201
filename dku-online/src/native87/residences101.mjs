import {ninthButton} from './ninth113.mjs';
import {identities} from './names110.mjs';
import {createSecrets} from './secrets109.mjs';
import {plans,findPath,onFloor,canCross,targetAt,outDoor,blocksView} from './plans102.mjs';
import {showPlan,miniature} from './wayfinding102.mjs';
// The boarding point is a physical campus door. The room id is private to
// solo play and cannot change the server's set of valid scenes or door ids.
const rows=[
 ['A','银杏邮局',identities.A.hall,'退回了七次的信',identities.A.main,'#9d5528','#f8d89c'],
 ['B','深海水族馆',identities.B.hall,'请勿敲击玻璃',identities.B.main,'#095872','#8ce5e5'],
 ['C','时光电影院',identities.C.hall,'请把第九排留着',identities.C.main,'#702c39','#ffc9a9'],
 ['D','颠倒钟楼',identities.D.hall,'十一秒的近路',identities.D.main,'#614438','#e8ce8c'],
 ['E','午夜食堂',identities.E.hall,'两碗面，一张桌',identities.E.main,'#8d3922','#ffc887'],
 ['F','世界艺术长廊',identities.F.hall,'画框之外',identities.F.main,'#183f76','#f4d481'],
 ['G','霓虹游戏厅',identities.G.hall,'请松开二号手柄',identities.G.main,'#413569','#d4bdfe'],
 ['H','云端车站',identities.H.hall,'有人买了一张半的票',identities.H.main,'#305862','#e5efdd']
];
export const letters=rows.map(r=>r[0]);
const roman=['I','II','III','IV'];
const collection=new Map(rows.map(row=>[row[0],row]));
const oldId=a=>'residence-15'+a.toLowerCase();
const sceneId=a=>oldId(a)+'-102';
export function installResidences(s){
  const entries={},fronts={},scenes=new Map(),gates=new Map(),lobbies=new Map(),scale=s.data.meterScale;
  for(const [index,a] of letters.entries()){
    // Measured public thresholds 47/46, 39/38, 43/42 and 35/34 in
    // conference48.BAYS. Keep the original east/west shortcuts and saves.
    const prefix='door:undergraduate-student-residence-courtyard-'+roman[index>>1].toLowerCase()+'-';
    const find=side=>s.data.doors.find(d=>d.active&&d.id.startsWith(prefix+side+'-'));
    // Court I is mirrored. Its east gate is on the north wing (B),
    // confirmed by both the entrance plaques and conference48.BAYS.
    const west=index<2?index===0:index%2===1;
    const front=find(index%2?'north':'south'),shortcut=find(west?'west':'east');
    const door=shortcut||front;
    if(!door)continue;
    entries[a]=door;
    fronts[a]=front||door;
    if(front)lobbies.set(front.id,a);
    if(a==='F')continue;
    if(shortcut)gates.set(shortcut.id,a);
    const name=sceneId(a);
    scenes.set(name,a);
    const [l,b,r,t]=plans[a].bounds;
    s.data.scenes[name]={w:Math.ceil(r-l),h:Math.ceil(t-b),doors:[],boxes:{},slice:[0,0]};
  }
  s.registerCourts?.(fronts);
  let host,root,target,info,menu,prev='',lastHint='',lastFocus='',epoch=0;
  const active=()=>scenes.has(s.scene),letter=()=>scenes.get(s.scene)||'';
  const pos=()=>[s.x/scale,-s.y/scale];
  const current=()=>letter()||(s.gallery?.active()?'F':'');
  const title=a=>a+'  ·  '+host.say(collection.get(a)[1],collection.get(a)[2]);
  const label=a=>{
    const i=letters.indexOf(a),court=roman[i>>1];
    const west=entries[a].dx<0;
    return host.say('庭院 '+court+(i%2?' · 北正门':' · 南正门')+(west?' / 西门':' / 东门')+' / 庭院门',
      'Court '+court+(i%2?' · North':' · South')+(west?' / West':' / East')+' / Courtyard');
  };
  // Only east/west shortcuts are private-only. A guided walk to a resident
  // visiting the commons must still enter the shared building by default.
  let guided='',second;
  function guide(id){guided=lobbies.has(id)?id:'';}
  function destination(id,other=false){
    const a=lobbies.get(id);
    if(!a)return id===s.gallery?.door?'F':gates.get(id);
    const commons=guided===id&&host?.j.marker===id;
    return commons!==other?undefined:a;
  }
  function alternate(hint,primary,click){
    const id=hint?.inward&&hint.id;
    if(!lobbies.has(id)){if(second&&!second.hidden)second.hidden=true;return;}
    if(!second){
      second=document.createElement('button');second.type='button';second.id='lobby105';
      primary.after(second);
    }
    const a=destination(id,true);
    const caption=a?host.say('进入 ','Enter ')+title(a):host.say('进入公共大厅','Enter shared lobby');
    if(second.textContent!==caption)second.textContent=caption;
    second.onclick=click;
    if(second.hidden)second.hidden=false;
  }
  function face(yaw){
    Object.assign(host.steering.orbit,{goal:yaw,yaw,tilt:0,pitch:0});
    s.facing=[-Math.sin(yaw),-Math.cos(yaw)];s.loopJump=true;
  }
  function reset(){
    guided='';
    epoch++;prev=lastFocus=lastHint='';if(root)root.hidden=true;
    host.clear();s.travel.reset();s.path=[];s.returnVia=null;s.portal=false;
    s.closeup=false;s.seatTarget=null;s.demo='';s.pair29=false;
  }
  function enter(a,id=entries[a]?.id){
    const d=id===fronts[a]?.id?fronts[a]:id===entries[a]?.id?entries[a]:null;
    if(!d||!host||!host.allowed())return '';
    if(a==='F'&&!s.gallery)return '';
    reset();
    if(host.j.marker===d.id)host.j.marker='';
    if(a==='F')return s.gallery.enter(d.id);
    const [x,z,yaw]=plans[a].spawn;
    Object.assign(s,{scene:sceneId(a),x:x*scale,y:-z*scale,last:d.id,lock:d.id});
    face(yaw);
    return d.id;
  }
  function leave(ordinary=false){
    const a=letter(),d=fronts[a]?.id===s.last?fronts[a]:entries[a];if(!d)return '';
    const via=s.returnVia,landing=s.landing(d);
    const dest=ordinary?d.inside:landing.point,name=ordinary?d.scene:'campus';
    if(!s.clear(dest.x,dest.y,name))return '';
    reset();
    Object.assign(s,{scene:name,x:dest.x,y:dest.y,last:d.id,lock:d.id});
    if(ordinary)s.returnVia=via;
    face(ordinary?Math.atan2(d.dx,d.dy):Math.atan2(-landing.nx,-landing.nz));
    host.save();return d.id;
  }
  function advance(dx,dy){
    const plan=plans[letter()];
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(.12*scale)));
    const sx=dx/n/scale,sz=-dy/n/scale;
    let x=s.x/scale,z=-s.y/scale;
    for(let i=0;i<n;i++){
      if(outDoor(plan,x+sx,z+sz,sx,sz))return leave();
      if(canCross(plan,x,z,x+sx,z+sz)){x+=sx;z+=sz;}
      else if(canCross(plan,x,z,x+sx,z))x+=sx;
      else if(canCross(plan,x,z,x,z+sz))z+=sz;
    }
    s.x=x*scale;s.y=-z*scale;
    return '';
  }
  // V101 used the same corridor coordinates for all halls. Retain the
  // player's progress but never restore their feet inside a new obstacle.
  // Only move a previously valid coordinate that a new physical prop now
  // covers. A malformed save or a mismatched door remains invalid.
  function recoverContact(j){
    if(!Number.isFinite(j.x)||!Number.isFinite(j.y))return;
    const a=scenes.get(j.scene),hall=s.gallery;
    const x=j.x/scale,z=-j.y/scale;
    let valid;
    if(a&&(entries[a].id===j.last||fronts[a].id===j.last)){
      const plan=plans[a],height=plan.level(x,z);
      if(plan.clear(x,z)||!plan.wasClear(x,z))return;
      valid=(u,v)=>plan.clear(u,v)&&Math.abs(plan.level(u,v)-height)<.305;
    }else if(hall&&j.scene===hall.scene&&(j.last===hall.door||j.last===fronts.F?.id)){
      if(hall.valid(j.x,j.y)||!hall.wasClear?.(x,z))return;
      valid=(u,v)=>hall.valid(u*scale,-v*scale);
    }else return;
    for(let n=1;n<=(a==='C'?48:24);n++)for(let i=0;i<32;i++){
      const u=x+Math.sin(i*Math.PI/16)*n*.1,v=z+Math.cos(i*Math.PI/16)*n*.1;
      if(valid(u,v)){j.x=u*scale;j.y=-v*scale;return;}
    }
  }
  function migrate(j){
    // Preserve old A/B room identities when remapping the two shortcuts.
    for(const a of ['A','B'])if(entries[a]&&j.last===entries[a==='A'?'B':'A']?.id&&
        (j.scene===sceneId(a)||j.scene===oldId(a)))j.last=entries[a].id;
    recoverContact(j);
    if(typeof j.scene!=='string'||!j.scene.startsWith('residence-15'))return;
    const a=gates.get(j.last);
    if(!a||oldId(a)!==j.scene||!Number.isFinite(j.x)||!Number.isFinite(j.y))return;
    const x=j.x/scale,z=-j.y/scale;
    if(Math.abs(x)>4.45||z<.4||z>20.6||(x-1.7)**2+(z-17.8)**2<=.65**2)return;
    const [u,v]=plans[a].spawn;
    Object.assign(j,{scene:sceneId(a),x:u*scale,y:-v*scale});
  }
  function boom(aim,sin,cos,angle,length){
    return blocksView(letter(),aim,sin,cos,angle,length);
  }
  function bind(h){
    host=h;installCss();
    api.secrets=createSecrets(host,letter,visit);
    root=element(document.body,'div');root.id='r101-hud';root.hidden=true;
    menu=control(root,'',()=>host.show('dorm101'),'menu');
    info=element(root,'span');info.className='info';
    target=control(root,'',()=>interact(),'point');
    target.hidden=true;
    restore();
  }
  function restore(){
    guided='';
    epoch++;prev=lastHint=lastFocus='';if(root)root.hidden=true;
    if(active())face(plans[letter()].spawn[2]);
    else if(lobbies.has(s.last)){
      // The north and south portals share a lobby. Restoring the default
      // north-facing camera at both landings reverses S at the north one.
      const d=s.doors[s.last];
      if(s.scene===d.scene&&Math.hypot(s.x-d.inside.x,s.y-d.inside.y)<scale*2.6)
        face(Math.atan2(d.dx,d.dy));
    }
  }
  function visit(a,key){
    if(!active()||letter()!==a||!host.allowed()||!plans[a].zones[key])return;
    const plan=plans[a],path=findPath(a,pos(),key);
    if(!path.length)return host.toast(host.say('向空地移动一步再试。','Step into the open and try again.'));
    const [x,z]=path.at(-1),[u,v]=plan.zones[key],yaw=Math.atan2(x-u,v-z);
    if(!plan.clear(x,z)||targetAt(a,x,z,yaw)!==key)
      return host.toast(host.say('向空地移动一步再试。','Step into the open and try again.'));
    const via=s.returnVia;reset();s.returnVia=via;s.x=x*scale;s.y=-z*scale;face(yaw);host.stop();
  }
  function interact(pick=''){
    if(!active())return false;
    const a=letter(),p=targetAt(a,...pos(),host.steering.orbit.yaw,pick);
    if(p==='exit')leave();
    else if(p==='guest')api.secrets.meet(a);
    else if(p)host.story.open(a,p==='talk'?'npc':p);
    else host.toast(host.say('按 M 查看平面图，靠近菱形标记后再互动。','Press M for a floor plan. Move closer to a diamond marker.'));
    return true;
  }
  function handle(k){
    if(!active())return false;
    if(k==='interact')return interact();
    if(k==='map'){host.show('dorm101');return true;}
    return ['lookouts','scene','pond','studio','reset'].includes(k);
  }
  function route(a){
    if(!fronts[a]||!host.allowed())return;
    if(s.scene!=='campus')return host.toast(host.say('先回到校园，再开始带路。','Return outside before starting a walk.'));
    guided='';host.walkTo(fronts[a].id);
  }
  function arrive(a){
    if(!entries[a]||!host.allowed())return host.toast(host.say('请先结束当前活动。','Finish your current activity first.'));
    if(current()!==a&&!enter(a,fronts[a].id))return;
    host.stop();
  }
  function isDone(a){return a==='F'?s.gallery.owned:!!host.story.status(a).done;}
  // One recommendation for the HUD and the M map. A guest who hasn't
  // been met yet has a possible destination but no active quest hint.
  let suggestion;
  function objective(a,status){
    const lead=api.secrets.hint(a),relay=lead?'':host.story.relay?.hint(a);
    const lang=host.j.lang;
    if(suggestion&&suggestion.a===a&&suggestion.lang===lang&&suggestion.status===status&&
       suggestion.lead===lead&&suggestion.relay===relay)return suggestion;
    const point=lead?api.secrets.goal(a):relay?'talk':status.done?'exit':!status.clue?'left':!status.solved?'right':'talk';
    const hint=lead||relay||(status.done?host.say('印章已收录 · M 查看路线','Stamped · M for routes'):
      host.say('寻找  ·  ','Find  ·  ')+host.story.label(a,point==='talk'?'npc':point));
    suggestion={a,lang,status,lead,relay,point,hint};
    return suggestion;
  }
  function frame(visible){
    const a=letter();
    if(!visible||!a){if(!root.hidden)root.hidden=true;return;}
    if(root.hidden)root.hidden=false;
    const status=host.story.status(a),completed=status.done;
    const id=a+host.j.lang+completed+epoch;
    if(id!==prev){
      menu.textContent=host.say('M  ·  宿舍','M  ·  Halls')+'   /   '+a+(completed?'   ✓':'');
      const c=collection.get(a);
      root.style.setProperty('--ink',c[5]);root.style.setProperty('--foil',c[6]);
      prev=id;
    }
    const [x,z]=pos();
    const point=targetAt(a,x,z,host.steering.orbit.yaw);
    const hint=point?'':objective(a,status).hint;
    if(lastHint!==hint)info.textContent=lastHint=hint;
    if(info.hidden!==!!point)info.hidden=!!point;
    const prompt=point?s.prefs.bind+'  ·  '+(point==='exit'?host.say('回到校园','Return outside'):point==='guest'?api.secrets.name(a):host.story.label(a,point==='talk'?'npc':point)):'';
    if(lastFocus!==prompt)target.textContent=lastFocus=prompt;
    if(target.hidden===!!point)target.hidden=!point;
  }
  function render(parent){
    const say=host.say,at=current();
    const list=element(parent,'section');list.id='r101';
    if(!host.allowed()){
      element(list,'p',say('宿舍是个人场景。请先回到单机校园。','Return to solo campus to visit the halls.'));return;
    }
    const row=element(list,'header');
    element(row,'strong',say('往右一点','A Little to the Right'));
    element(row,'span',letters.filter(isDone).length+' / 8   '+say('印章','stamps'));

    if(host.changeLanguage)control(row,say('English','ZH'),host.changeLanguage,'language');
    if(active()){
      const group=element(list,'div');group.className='options';
      control(group,say('回到校园','Return outside'),()=>{leave();host.stop();},'outside');
      control(group,say('进入公共大厅','Enter shared lobby'),()=>{leave(true);host.stop();},'ordinary');
      control(group,say('翻开手记','Open journal'),()=>host.show('platform94'),'journal');
      ninthButton(group,list,at,host);
      api.secrets.banner(list,at);
      showPlan(list,at,pos(),host.steering.orbit.yaw,host,api.secrets,objective(at,host.story.status(at)).point,visit);
    }
    host.story.relay?.banner(list,at);
    element(list,'p',s.scene!=='campus'?say('选择另一栋直接进入。返回校园后可开启步行带路。','Switch halls here. Return outside for walking directions.'):say('选择一栋直接进入，或跟着路线走到对应的门口。','Enter a hall or follow a walking route to its door.'));
    const grid=element(list,'div');grid.className='tiles';
    for(const [a,cn,en,story,caption,ink,foil] of rows){
      if(!entries[a])continue;
      const block=element(grid,'article');
      block.style.setProperty('--ink',ink);block.style.setProperty('--foil',foil);
      const direct=control(block,'',()=>arrive(a),'enter');direct.dataset.hall=a;
      direct.onpointerenter=direct.onfocus=()=>api.preview?.(a);
      direct.onpointerleave=direct.onblur=()=>api.preview?.('');
      element(direct,'b',a);
      const copy=element(direct,'span');element(copy,'strong',say(cn,en));
      if(host.j.lang==='zh')element(copy,'small',en);
      element(copy,'small',say(story,caption));
      miniature(direct,a,foil);
      if(isDone(a))element(direct,'i','✓').setAttribute('aria-label',say('已盖章','Stamped'));
      const footer=element(block,'div');element(footer,'small',label(a));
      if(s.scene==='campus')control(footer,say('带路','Walk'),()=>route(a),'walk').dataset.hall=a;
      else if(at===a)element(footer,'em',say('在这里','Here'));
    }
  }
  const api={secrets:null,
    get visitor(){return api.secrets?.speaking&&active()?plans[letter()].points.guest:null;},
    entries,fronts,active,letter,enter,leave,bind,frame,restore,advance,boom,handle,interact,render,route,arrive,title,
    guide,target:destination,alternate,
    gate:id=>gates.get(id),scene:a=>a==='F'?s.gallery.scene:sceneId(a),isRoom:name=>scenes.has(name),
    matches:(scene,door)=>scenes.has(scene)?[entries[scenes.get(scene)].id,fronts[scenes.get(scene)].id].includes(door):
      !!s.gallery&&scene===s.gallery.scene&&door===fronts.F?.id,
    migrate,valid:(x,y,scene=s.scene)=>onFloor(scenes.get(scene),x/scale,-y/scale),
    strideLevel:(x,z)=>plans[letter()]?.strideLevel?.(x,z),
    elevation:(x,z)=>plans[letter()]?.level(x,z)??0,get stamped(){return active()&&isDone(letter());}};
  s.dorm=api;return api;
}
function element(parent,type,txt=''){
  const el=document.createElement(type);if(txt)el.textContent=txt;parent.append(el);return el;
}
function control(parent,text,click,key){
  const el=element(parent,'button',text);el.type='button';el.dataset.dorm=key;
  el.onclick=()=>{if(el.isConnected)click();};return el;
}
function installCss(){
  if(document.getElementById('roomStyles101'))return;
  const css=element(document.head,'style');css.id='roomStyles101';
  css.textContent=`
/* Stack both entrance actions above the bottom-centre tablet launcher. */
#door103:not([hidden]):has(+ #lobby105:not([hidden])){bottom:calc(max(12px,env(safe-area-inset-bottom)) + 136px)}
#lobby105:not([hidden]){position:fixed;left:50%;transform:translateX(-50%);z-index:3;bottom:calc(max(env(safe-area-inset-bottom),12px) + 84px);min-height:44px;max-width:80vw;width:max-content;padding:8px 15px;border:1px solid #b5d7dc91;border-radius:16px;background:#172f3dea;color:#e1f6fc;cursor:pointer;font:600 .86rem/1.35 system-ui}
#lobby105:is(:hover,:focus-visible){background:#254857;outline:2px solid #f0d491}
@media(max-width:630px),(pointer:coarse){#lobby105:not([hidden]){max-width:68vw;font-size:.8rem}}
#r101{padding:0 0 24px;color:#173638;line-height:1.45;container-type:inline-size}
#r101 .secrets109{display:block;background:var(--ink);color:white;padding:14px;border-radius:12px;margin-top:10px}
#r101 .secrets109 strong{color:var(--foil);font:600 17px/1.45 Georgia,serif}
#r101 .secrets109 p{color:white;font:14px/1.5 system-ui;margin:6px 0 9px}
#r101 .secrets109 button{display:inline-block;background:#ffffff18;color:white;white-space:normal;min-height:42px;padding:8px 12px;margin:3px;border-radius:9px;border:1px solid #ffffff56}
#r101 .secrets109 button:first-of-type{color:#182630;background:var(--foil)}
#r101 .secrets109 button:hover{outline:2px solid var(--foil)}
#r101 header{position:static;background:transparent;box-shadow:none;padding:0;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;min-height:0;border:0}
#r101 header [data-dorm=language]{color:#246150;font-size:13px;background:#ffffffaa;padding:6px 12px;border:1px solid #24615066;border-radius:8px;min-height:34px;white-space:nowrap}
#r101 header strong{color:#123c39;font:600 22px/1.4 Georgia,"Songti SC",serif}
#r101 header span,#r101 em{font:600 12px/1.5 system-ui;color:#2c735f}
#r101 p{padding:0;margin:10px 0 15px;color:#536766;font-size:13px}
#r101 .tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
#r101 article{padding:0;margin:0;display:block;box-shadow:none;border:1px solid #cbd6cf;background:#fffdf8;border-radius:13px;overflow:hidden;min-width:0}
#r101 [data-dorm=enter]{display:flex;gap:12px;align-items:center;justify-content:flex-start;min-height:94px;margin:0;width:100%;padding:13px;border:0;border-radius:0;position:relative;text-align:left;color:#fffef4;background:radial-gradient(ellipse at 10% 140%,#ffffff23,transparent 65%),var(--ink);box-shadow:none}
#r101 [data-dorm=enter]:hover{filter:brightness(1.13)}
#r101 [data-dorm=enter] b{color:var(--foil);border:1px solid currentColor;outline:1px solid color-mix(in srgb,var(--foil) 45%,transparent);outline-offset:-4px;border-radius:32px 32px 4px 4px;padding-top:9px;width:42px;flex:0 0 42px;height:55px;font:500 29px Georgia;text-align:center;line-height:1.36}
#r101 [data-dorm=enter] span{display:flex;flex-direction:column;gap:5px;min-width:0;white-space:normal;overflow-wrap:anywhere}
#r101 [data-dorm=enter] canvas{margin-left:auto;flex:0 0 auto;width:60px;height:60px}
#r101 .diagram{border-radius:12px;background:#10242d;color:#fffdf4;padding:15px;margin:14px 0;display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);align-items:center;gap:14px}
#r101 .diagram canvas{width:100%;height:auto;border-radius:7px;display:block;touch-action:manipulation}
#r101 .diagram p{color:#a9c8d1;font:12px/1.4 system-ui;margin:6px 0}
#r101 .diagram strong{color:#fff4d8;font:600 17px/1.38 system-ui}
#r101 .diagram .stops{display:grid;gap:5px;margin:8px 0}
#r101 .diagram button{margin:0;padding:5px 9px;min-height:36px;width:100%;text-align:left;font-size:13px;color:#eaf3f3;background:#203943;border:none;box-shadow:none;white-space:normal;overflow-wrap:anywhere;border-radius:7px}
#r101 .diagram button[aria-pressed=true]{background:#f6cf86;color:#1c323b}
#r101 .diagram button[data-go118]{min-height:42px;color:#10242d;background:#7edccc;text-align:center;font-weight:650}
#r101 .diagram button:focus-visible{outline:2px solid #ffe4ac;outline-offset:2px}
#r101 .diagram button:disabled{opacity:.55}
@container(max-width:590px){#r101 .diagram{grid-template-columns:minmax(0,1fr);gap:9px;padding:11px}#r101 .diagram canvas{max-width:360px;justify-self:center}#r101 .diagram .stops{grid-template-columns:repeat(2,minmax(0,1fr))}#r101 .diagram button{min-height:40px}}
@container(max-width:558px) and (min-width:471px){#r101 [data-dorm=enter] canvas{display:none}}
@container(max-width:286px){#r101 [data-dorm=enter] canvas{display:none}}
#r101 [data-dorm=enter] strong{font:650 16px/1.25 system-ui;color:inherit}
#r101 [data-dorm=enter] small{color:var(--foil);font-size:12px}
#r101 [data-dorm=enter] i{color:var(--foil);font-weight:bold;position:absolute;right:8px;top:4px}
#r101 article>div,#r101 .options{display:flex;justify-content:space-between;align-items:center;padding:5px 11px;gap:4px;flex-wrap:wrap}
#r101 article>div{min-height:31px;color:#3b5454;font-size:13px}
#r101 .options{padding:12px 0 0;justify-content:flex-start}
#r101 article>div button,#r101 .options button{display:inline-flex;min-height:35px;width:auto;justify-content:center;margin:0;border:0;padding:5px 12px;background:#e6f0e9;color:#194d45;font-size:13px;box-shadow:none;border-radius:8px}
#r101 .options button:first-child{background:#134941;color:white}
@container (max-width:470px){#r101 .tiles{grid-template-columns:1fr}#r101 [data-dorm=enter]{min-height:80px}}
#r101-hud{position:fixed;z-index:29;display:flex;flex-direction:column;align-items:center;gap:8px;top:max(13px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);pointer-events:none;max-width:66vw}
#r101-hud[hidden],#r101-hud [hidden]{display:none!important}
#r101-hud button,#r101-hud span{width:max-content;max-width:100%;font:600 13px/1.42 system-ui;letter-spacing:.02em;background:var(--ink);color:#fff;border:1px solid #ffffff44;box-shadow:0 3px 12px #07141d42;border-radius:17px;padding:8px 15px}
#r101-hud button{cursor:pointer;pointer-events:auto;min-height:40px;touch-action:manipulation}
#r101-hud span{background:#071621d9;color:var(--foil);font-weight:500}
#r101-hud [data-dorm=point]{background:var(--foil);color:#101c21;font-size:15px}
/* Use the space between the notice board and the compass, whether the
   board is open or folded. Keep the menu and the current action tappable. */
@media(max-width:740px){
  #r101-hud{top:var(--top90);left:calc(var(--left90) + var(--panel90) + 6px);right:calc(var(--right90) + var(--rail90) + 6px);transform:none;max-width:none;gap:5px}
  #r101-hud button,#r101-hud span{padding:7px 6px;font-size:12px;letter-spacing:0;white-space:normal;overflow-wrap:anywhere;text-align:center;text-wrap:balance;border-radius:13px}
  #r101-hud [data-dorm=point]{font-size:13px}
}
@media(max-width:740px) and (max-height:580px) and (orientation:landscape){
  #r101-hud{top:calc(var(--top90) + var(--tool90) + 6px)}
}
`;
}
