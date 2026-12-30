import {visit118} from './walk118.mjs';
import {score118,scorePanel,programName} from './score118.mjs';
import {coveredFrames113,conversationFrames117} from './pacing113.mjs';
import {outfit120} from './people120.mjs';
import {portrait as witnessPortrait} from './npc-director/src/portrait.mjs';
import {installRide120} from './ride120.mjs';
import {installBoundary120} from './boundary120.mjs';
import {mobility120} from './mobility120.mjs';
import {encounters120} from './encounters120.mjs';
import {welcome121} from './welcome121.mjs';
import {mystery120} from './mystery120.mjs';
import {installAtlas119} from './atlas119.mjs';
import {installField} from './field111.mjs';
import {identities} from './names110.mjs';
import {paintWalkMask,warmWalkMask} from './walkmask106.mjs';
import {lobbyRelay} from './relay105.mjs';
import relayData from './relay-data105.mjs';
import {platform94} from './platform94.mjs';
import {installResidences} from './residences101.mjs';
import {installGallery} from './gallery94.mjs';
import {campusCadence117} from './cadence117.mjs';
import {profiler94} from './profile94.mjs';
import {meetings} from './meet100.mjs';
import {TabletOS} from './tablet/os.mjs';
import {resolutions} from './resolution.mjs';
import {resourceHub} from './resource-hub91.mjs';
import {campusHud} from './hud90.mjs';
import {frameMeter} from './stats85.mjs';
import {circuit,paintCircuit,loopVicinity} from './circuit83.mjs';
import {createWorldDirector,npcWords} from './npc-director/world-runtime.mjs';
import {worldNpcUi} from './npc-director/world-ui.mjs';
import {art,prepareOffline} from './public-assets.mjs';
import {prints} from './prints.mjs';
import {Passage,compass} from './passage.mjs';
import {seatPlan,nearbySeat} from './student-seat.mjs';
import {gallery} from './lookouts.mjs';
import {atelier,postcard} from './atelier.mjs';
import {travelDeck} from './deck.mjs';
import {viewChoices122,viewState122,viewBar122} from './camera122.mjs';
import {JUMP,DASH} from './travel.mjs';
import {controls,LocalPose} from './orbit.mjs';
import {climate,lightMode} from './climate.mjs';
import {pond} from './pond.mjs';
import {router,guideDestination} from './route.mjs';
import {Lap,bestTime,timeLabel} from './lap.mjs';
import {find,fold} from './design/finder.js';
import {identity,notebook} from './identity.mjs';
import {progress} from './tasks.mjs';
import {Motion} from './motion.mjs';
import {recoverDoors,blank,restore,persist,valid,settleJournal,periodicSave} from './save.mjs';
const L=window.CampusLocale;
const contentLanguage=()=>L.contentLocale()==='en'?'en':'zh';
const canvas=document.querySelector<HTMLCanvasElement>('#world')!;
const dialog=document.querySelector<HTMLDialogElement>('dialog[aria-labelledby=heading]')!,body=document.querySelector('article')!,head=document.querySelector('#head')!;
const output=document.querySelector('output')!;
// The menu can be usable seconds before the first WebGL frame. Never leave
// a player on a blank canvas with live controls, even after a failed request.
const arrival=(()=>{
  const panel=document.querySelector<HTMLDialogElement>('#campusEntry')!,heading=document.querySelector('#enterTitle')!,
    status=document.querySelector('#enterStatus')!,back=document.querySelector<HTMLButtonElement>('#enterBack')!,
    safe=document.querySelector<HTMLAnchorElement>('#enterSafe')!,retry=document.querySelector<HTMLButtonElement>('#enterRetry')!;
  const steps=panel.querySelectorAll('.enterTrack i');
  const link=new URL(location.href),compat=link.searchParams.get('safe')==='1';
  link.searchParams.set('safe','1');link.searchParams.delete('detail');
  safe.href=link.href;
  const stages=[
    ['正在读取校园模型','Reading the campus model'],
    ['正在布置建筑和人物','Placing buildings and characters'],
    ['正在准备光照和材质','Preparing lights and materials'],
    ['正在绘制第一个画面','Drawing the first frame']
  ];
  const issues={
    pack:['校园文件未能完整加载。请确认本地启动器仍在运行，然后重试。','Campus files could not load. Check the local launcher and retry.'],
    webgl:['浏览器未能启动 WebGL 2。请在 Edge 或 Chrome 中打开校园，并确认图形加速可用。','WebGL 2 could not start. Open the campus in Edge or Chrome and check graphics acceleration.'],
    render:['无法显示 3D 场景。请重试或使用兼容模式。','Could not display the 3D scene. Retry or use compatibility mode.'],
    lost:['图形设备已中断。请重新进入，或使用兼容模式。','The graphics connection was lost. Retry or use compatibility mode.']
  };
  let phase=0,problem='',timer=0,home:(()=>void)|null=null;
  function render(slow=false){
    const en=L.contentLocale()==='en',say=(zh,english)=>en?english:L.script(zh);
    panel.lang=en?'en':'zh';panel.dir='ltr';panel.classList.toggle('failed',!!problem);
    heading.textContent=problem?say('暂时无法进入','Unable to enter'):say('正在进入校园','Entering campus');
    status.textContent=problem?(compat&&problem==='render'?say('请确认浏览器支持 WebGL 2，然后重试。','Check that WebGL 2 is available, then retry.'):say(...issues[problem])):
      say(...stages[phase])+(slow?say('。首次加载可能需要更多时间。','. The first visit can take longer.'):'…');
    steps.forEach((el,i)=>el.className=i===phase?'working':i<phase?'done':'');
    back.textContent=say('返回首页','Back to menu');back.hidden=!home;
    retry.textContent=say('重新加载','Retry');retry.hidden=!problem&&!slow;
    safe.textContent=say('兼容模式','Compatibility mode');safe.hidden=compat||problem==='pack'||problem==='webgl'||(!problem&&!slow);
  }
  function show(){
    clearTimeout(timer);render();
    if(!panel.open)panel.showModal();
    if(!problem)timer=setTimeout(()=>render(true),8000);
  }
  function close(){clearTimeout(timer);panel.close();}
  function goBack(){if(home){close();home();}}
  back.onclick=goBack;
  panel.oncancel=e=>{e.preventDefault();goBack();};
  retry.onclick=()=>location.reload();
  return {show,get open(){return panel.open;},menu(fn){home=fn;},
    stage(i){phase=i;if(panel.open&&!problem)render(!safe.hidden||!retry.hidden);},
    ready(){if(!problem&&panel.open){close();canvas.focus({preventScroll:true});}},
    fail(key){problem=key;show();}
  };
})();
const sceneMeta=document.querySelector<HTMLElement>('#sceneMeta')!,sceneKicker=document.querySelector('#sceneKicker')!,sceneTitle=document.querySelector('#sceneTitle')!,sceneNote=document.querySelector('#sceneNote')!;
const contextMission=document.querySelector<HTMLButtonElement>('#contextMission')!,missionLabel=document.querySelector('#missionLabel')!,missionValue=document.querySelector('#missionValue')!;
const read=async (p:string)=>{const r=await art('pack/'+p);if(!r.ok)throw Error(p);return r;};
function digest(bytes:ArrayBuffer){
  return crypto.subtle.digest('SHA-256',bytes).then(h=>Array.from(new Uint8Array(h),b=>b.toString(16).padStart(2,'0')).join(''));
}
// On Windows the first Chinese map layout can spend 30 ms shaping
// fallback glyphs. Warm the tablet styles during load, one per idle
// callback. Never force layout or wait for the samples. Keep them
// outside the focus and accessibility trees until the first panel.
function prepareTabletLabels117(loading,phrase){
  if(!globalThis.requestIdleCallback||!/Windows/i.test(navigator.userAgent)||
    !/^zh/i.test(document.documentElement.lang)||matchMedia('(pointer: coarse)').matches)return;
  const base=document.createElement('div');
  base.setAttribute('aria-hidden','true');
  base.inert=true;
  base.style.cssText='visibility:hidden;position:fixed;inset:0;contain:strict;width:420px;height:1px;overflow:hidden;pointer-events:none';
  const faces=['-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif','system-ui,sans-serif',
    '-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif'];
  const styles=[[500,14],[600,16,2],[650,20],[500,13],[500,15],[500,15,1],[400,13],[650,14],[400,14]];
  let closed=false,pending=0,i=0,tries=0;
  function prepare(idle){
    pending=0;
    if(closed||!loading()||document.hidden||++tries>90)return;
    if(idle.timeRemaining()>=1){
      const [w,h,f=0]=styles[i++],sample=document.createElement('span');
      sample.style.font=w+' '+h+'px/1.25 '+faces[f];
      sample.style.display='block';
      sample.textContent=phrase;
      base.append(sample);
      if(!base.isConnected)document.body.append(base);
    }
    if(i<styles.length)pending=requestIdleCallback(prepare);
  }
  pending=requestIdleCallback(prepare);
  return ()=>{
    closed=true;
    if(pending)window.cancelIdleCallback?.(pending);
    base.remove();
  };
}

async function start(){
  await L.ready;
  head.textContent=L.t('ui.state.loading');
  document.title=L.t('ui.title');
  const data=await (await read('campus.json')).json();
  const loop=data.loop83;
  const onLoop=loopVicinity(loop,data.meterScale);
  for(const q of loop.sites){
    for(const field of ['title','body']){
      const key='target.place:'+q.id+'.'+field;
      if(data.words[key])window.CampusWords[key]=data.words[key];
    }
  }
  if(data.schemaVersion!==2)throw Error('schemaVersion');
  for(const [id] of data.footways){
    for(const field of ['title','body']){
      const key='target.'+id+'.'+field;
      window.CampusWords[key]=data.words[key];
    }
  }
  const lite=new URLSearchParams(location.search).get('album')==='1';
  const classic=new URLSearchParams(location.search).get('menu')==='classic';
  const grids=Object.fromEntries(await Promise.all(Object.entries(data.scenes).map(async ([id,info])=>{
    const bytes=await (await read(id+'.stand')).arrayBuffer();
    if(bytes.byteLength!==Math.ceil(info.w*info.h/8)||crypto.subtle&&await digest(bytes)!==info.sha256)throw Error(id);
    return [id,new Uint8Array(bytes)];
  })));
  const s=new Motion(data,grids);
  const pose=new LocalPose();
  const hall=installGallery(s);
  const dorm=installResidences(s);
  const arena=installField(s);
  const privateSpace=()=>hall.active()||dorm.active();
  let walkAfterLoad='',guideAfterLoad='';
  data.scenes[hall.scene]={w:12,h:84,doors:[],boxes:{},slice:[0,0]};
  const perf94=profiler94(s);
  const world94=s.world.bind(s);
  let meet=null;
  const abMode=new URLSearchParams(location.search).get('ab');
  let abUI=null,guideFactory=null,wantAB=abMode==='visit',abLanding=null;
  if(!lite&&abMode!=='legacy'){
    try{
      const [building,ui]=await Promise.all([import('./ab/building.mjs'),import('./ab/guide.mjs')]);
      building.installAB(s);guideFactory=ui.guideAB;
    }catch(err){console.warn('AB pack unavailable. Existing room retained.',err);}
  }
  let displayFair=new URLSearchParams(location.search).get('fair')==='on';
  s.fair=displayFair;
  s.pendingSites=true;
  s.stroll=true;
  const rides=installRide120(s);
  const boundary=installBoundary120(s);
  s.eyeLevel=true;
  try{s.eyeLevel=localStorage.getItem('dku.eye-level')!=='off';}catch{}
  let npcDirector=null,npcUi=null,npcNear=null,npcVoice=false,npcCast=[];
  if(new URLSearchParams(location.search).get('album')!=='1'){
    try{
      const [defaults,cast]=await Promise.all([read('npc-defaults.json').then(r=>r.json()),fetch('npc-director/assets/cast.json').then(r=>r.json())]);
      // Validate saved custom patrols only after the final walk mask is active.
      // A rejected override stays in storage for editing. Defaults keep moving.
      const local={
        getItem:(key:string)=>s.pendingSites?null:localStorage.getItem(key),
        setItem:(key:string,value:string)=>localStorage.setItem(key,value)
      };
      npcCast=cast;npcDirector=createWorldDirector({motion:s,defaults:defaults.npcs,cast,storage:local});
    }catch(error){console.warn('Campus guides unavailable',error.message);}
  }
  // The public indoor plans are client-side only. Original rooms stay available
  // for the authoritative server and the optional legacy comparison.
  const atlas=!lite&&new URLSearchParams(location.search).get('interiors')!=='legacy'?installAtlas119(s):null;
  let recovered;
  try{recovered=restore(s,localStorage);}catch{recovered={j:blank(s),blocked:true};}
  const {j}=recovered;
  j.lang=contentLanguage();
  let lap:Lap,steeringReady=false;
  const cadence=campusCadence117();
  function orientOnMat(){
    const yaw=s.porchHeading();
    if(yaw==null)return;
    s.facing=[-Math.sin(yaw),-Math.cos(yaw)];
    Object.assign(steering.orbit,{yaw,goal:yaw,tilt:0,pitch:0});
    camera?.center();
  }
  function apply(){
    s.forgetGround();cadence.resetGuides();
    lap=new Lap();
    s.travel.reset();
    arena.restore(j);
    Object.assign(s,{x:j.x,y:j.y,scene:j.scene,lock:j.last,last:j.last});
    atlas?.restore(j);
    boundary.restore(j);
    s.restoreSideDoor(j);
    if(steeringReady){hall.restore();dorm.restore();orientOnMat();walkAfterLoad=guideAfterLoad="";}
    if(s.ab?.active())s.ab.restore(j);
    else s.travel.height=s.travel.floor=s.travel.platform(s.x,s.y,s.scene);
  }
  apply();
  const tr=(k:string)=>L.t((Object.hasOwn(data.copy,k)?'ui.copy.':'ui.action.')+k);
  const local=(value:[string,string])=>L.script(value[j.lang==='zh'?0:1]);
  const title=(id:string)=>id==='track'?tr('track'):data.moments?.[id]?local(data.moments[id].title):L.t('target.'+id+'.title');
  // History outlives the panel. Retain just the values needed to restore
  // it, never a detached input or its listeners and result closures.
  type FieldState={type:string,value:string,selection:[number|null,number|null],
    finder:boolean,visible?:string,scope?:string};
  const snapshot=new Map<string,{key?:string,fields:FieldState[]}>();
  function capture(){
    if(!dialog.open||page==='mine')return;
    const fields=Array.from(body.querySelectorAll('input'),(input):FieldState=>({
      type:input.type,value:input.type==='file'?'':input.value,
      selection:[input.selectionStart,input.selectionEnd],
      finder:input.classList.contains('finder'),visible:input.dataset.visible,scope:input.dataset.scope
    }));
    const rows=body.querySelectorAll<HTMLElement>('[data-semantic]');
    let key:string|undefined;
    if(rows.length){
      const top=dialog.getBoundingClientRect().top+65;
      for(const el of rows)if(el.getBoundingClientRect().bottom>top){key=el.dataset.semantic;break;}
    }
    snapshot.set(page,{key,fields});
  }
  function recover(){
    const saved=snapshot.get(page);if(!saved)return;
    const fields=Array.from(body.querySelectorAll('input'));
    for(const [i,field] of saved.fields.entries()){
      const input=fields[i];if(!input||field.type!==input.type)continue;
      if(input.type==='file')continue;
      input.value=field.value;
      input.dispatchEvent(new Event('input'));
      if(field.selection[0]!==null)input.setSelectionRange(...field.selection);
    }
    if(saved.key!==undefined)for(const el of body.querySelectorAll<HTMLElement>('[data-semantic]')){
      if(el.dataset.semantic===saved.key){el.scrollIntoView({block:'nearest'});break;}
    }
  }
  const targets=Object.values(data.targets);
  let camera,near='',sitting=false,hidden=false,loading=true,paused=false,moving=false,ready=false,warning='',page='',timer=0;
  const keys=new Set<string>(),stack:string[]=[];
  const heldDuringTalk=new Set<string>();
  const pilot=new Passage(s);
  let steering,tablet,clearLabels;
  const panelHistory=new Map<string,{path:string[],scroll:number}>();
  function clear(keepTour=false){
    if(s.ab)s.ab.pendingExit=null;
    if(keepTour!==true||!abUI?.pauseTour())abUI?.cancel();
    pilot.cancel();keys.clear();s.travel.stop();moving=false;steering?.clear();s.foley122?.quiet();
  }
  function toast(str:string,travel=false){
    output.toggleAttribute('data-travel122',travel);output.textContent=str;clearTimeout(timer);
    timer=window.setTimeout(()=>output.textContent='',travel?1900:6000);
  }
  const autosave=periodicSave(save);
  let writeFailed=false;
  function activate(id){
    cancelAB();
    writeFailed=false;
    npcUi?.close();npcNear=null;
    panelHistory.clear();
    npcDirector?.saveLife();npcDirector?.loadLife(id);
    autosave.cancel();
    rides.select('walk');encounters.leave();link.leave();snapshot.clear();stack.length=0;source=null;changed=null;tag='';near='';sitting=false;s.portal=false;
    recovered=restore(s,notebook(id));Object.assign(j,recovered.j,{lang:contentLanguage()});apply();views.restore();
    warning=recovered.blocked?'error':'';
  }
  const account=identity({body,s,j,save,activate,show,stop,toast,title,journal:path=>tablet.journal(path),warning:()=>recovered.blocked||writeFailed});
  const link=pond(s,j,{button,line,show,stop,toast,body,title,arrive:()=>{progress(data,j,'enter:'+s.scene);save();sound();}});
  function save(){
    npcDirector?.saveLife();
    autosave.cancel();
    if(recovered.blocked||meet?.disableSave())return false;
    if(link.active()&&s.scene==='campus'&&(!boundary.inside(s.x,s.y)||!s.clear(s.x,s.y)))return false;
    try{
      arena.stamp(j);atlas?.stamp(j);persist(s,j,account.storage());
      writeFailed=false;return true;
    }catch{
      // A transient quota error may be retried. restore() still owns the
      // read-only flag and persist() validates the old journal before writing.
      writeFailed=true;return false;
    }
  }
  function stop(resume=false){
    cancelAB();
    if(page==='welcome121')welcome.dispose();
    if(page==='field111')arena.dispose();
    if(page==='secrets109')dorm.secrets?.dispose();
    tablet?.hide();
    npcUi?.close();account.hide();s.focus='';snapshot.delete("import");stack.length=0;dialog.close();hosts();
    if(resume!==true)clear();
    if(!lite&&(!camera||paused))arrival.show();
    else canvas.focus();
    save();
  }
  function back(){capture();stack.pop();if(stack.length)show(stack.pop()!);else stop();}
  if(npcDirector)npcUi=worldNpcUi({director:npcDirector,language:()=>j.lang,hud:document.getElementById('npcDialogueHud')!,
    begin:()=>{for(const key of keys)heldDuringTalk.add(key);clear();sitting=false;},
    resume:()=>{clear();canvas.focus({preventScroll:true});},
    findGuide,canGuide,mark:id=>mark(id),title,toast,voice:v=>{npcVoice=v;}});
  window.addEventListener('storage',e=>{if(e.key==='dku-npc-authoring-v1')npcChanged=true;});
  let npcChanged=false;
  const studio=atelier(s,j,L,stop,()=>camera?.cast?.stride,toast,account.id);
  // A room controller may release its target before the next frame. The
  // sitting pose belongs to the room in which the player took the seat.
  let seatedScene='';
  function settleSeat(seat){
    seatedScene=s.scene;sitting=true;s.seatTarget=seat;s.facing=[0,1];
    progress(data,j,'sit:'+s.scene);save();
  }
  function takeSeat(t,pose){
    stop();
    if(!camera?.cast.student||link.active()){settleSeat(null);return;}
    Object.assign(s,{demo:'',closeup:false,pair29:false,mood29:0});
    if(sitting&&s.seatTarget?.id===t.id){s.seatTarget.pose=pose;return;}
    const route=seatPlan(s,t,pose);
    if(!route||!pilot.start(route))return toast(say('请走到座位旁再试','Move next to the seat and try again'));
    sitting=false;s.stroll=true;
  }
  const album=prints(data.lookouts,j,{
    language:()=>L.toggle(),detail:id=>{scenes.leave();show(id);},
    canEnter:()=>!loading&&!paused&&camera&&s.scene==='campus',
    enter:i=>scenes.enter(i)
  });
  const scenes=gallery(s,j,{
    album:album.open,
    allowed(){
      if(!camera||paused||loading||s.scene!=='campus'||lap.active||link.active()||s.closeup||studio.active()){
        const msg=tr(!camera||paused||loading?'shoreWait':'shoreBusy');
        if(dialog.open){line(msg);body.lastElementChild.scrollIntoView({block:'nearest'});}else toast(msg);
        return false;
      }
      return true;
    },
    plan:planRoute,
    pause(){stop();sound();},
    resume(id){clear();if(id)mark(id);else canvas.focus();},
    pick,card(id){scenes.leave();show(id);},walk(id){scenes.leave();walk(id);},
    lang:()=>L.toggle(),
    photo(hd=false){
      camera.draw(0,false);
      const sheet=hd?camera.print():canvas;
      sheet.toBlob(blob=>{
        if(!blob)return;
        const a=document.createElement('a');a.href=URL.createObjectURL(blob);
        a.download='DKU-Campus-'+sheet.width+'x'+sheet.height+'-'+Date.now()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
      });
    }
  });
  const hud=journalOverlay(canvas,(message:string)=>action(data.actions[Number(message.split(' ')[1])-1].key),clear);
  const music=score118(s,j,()=>lightMode(s,j));
  const meter=frameMeter(canvas,()=>cadence.diagnostics());
  s.meter85=meter;
  const season=climate(s,j,music,dialog,{body,button,show,toast,sound,read});
  // Keep the avatar and travel toggle in the existing HUD's focus order.
  const field=document.getElementById('fieldbook')!,badge=field.querySelector<HTMLImageElement>('[data-action=me] img')!;
  const pace=document.createElement('button');
  pace.id='pace';pace.type='button';pace.setAttribute('aria-keyshortcuts','Shift+F');
  field.append(pace);
  let shownBadge='',shownPace='';
  pace.onclick=()=>show('rides120');
  const views=viewState122(s,j,()=>steering,()=>camera?.center(),save);
  let overview=0;
  function toggleLens(){
    if(s.ab?.visiting&&!dialog.open&&!npcUi?.isOpen())return abUI?.swap();
    if(s.closeup||dialog.open||npcUi?.isOpen())return;
    if(views.outdoors()){views.toggle();canvas.focus({preventScroll:true});return;}
    if(j.view===4)j.view=overview;
    else{overview=j.view;j.view=4;}
    j.zoom=1;steering.orbit.tilt=steering.orbit.pitch=0;
    camera?.center();canvas.focus({preventScroll:true});save();
  }
  const deck=travelDeck(s,j,()=>{
    if(!views.outdoors())return toggleLens();
    views.select('over');canvas.focus({preventScroll:true});
  },L,views);
  const viewBar=viewBar122(views,L,canvas);
  function insignia(){
    if(shownBadge!==j.avatar){
      shownBadge=j.avatar;badge.src='pack/'+j.avatar+'.png';
    }
    const key=L.state.lang+rides.mode;
    if(shownPace!==key){
      shownPace=key;
      overlay.setPace(mobility.name(),rides.mode);
      pace.title=mobility.title()+' · Shift+F';
      pace.setAttribute('aria-label',pace.title);
      pace.setAttribute('aria-pressed',String(!s.stroll));
    }
  }
  const returns=new Map();
  function sound(manual=false){
    music.sync(manual===true);
  }
  function button(label:string,fn:()=>void,row=false){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;
    if(row)b.className='row';body.append(b);return b;
  }
  function line(value:string){const p=document.createElement('p');p.textContent=value;body.append(p);}
  function feature(label:string,note:string,fn:()=>void,tone:string){
    const b=button(label,fn);b.className='arrival-card '+tone;
    const small=document.createElement('small');small.textContent=L.text(note);b.append(small);return b;
  }
  function card(kind:string,label:string,note=''){
    const section=document.createElement('section');section.className='campus-card '+kind;
    const h=document.createElement('h2');h.textContent=L.text(label);section.append(h);
    if(note){const p=document.createElement('p');p.textContent=L.text(note);section.append(p);}
    body.append(section);return section;
  }
  function cardButton(parent:HTMLElement,label:string,fn:()=>void,primary=false){
    const b=button(label,fn);b.className=primary?'card-action primary':'card-action';parent.append(b);return b;
  }
  function taskDone(task){return task.steps.filter(([key])=>j.progress.includes(task.id+'/'+key)).length;}
  function currentTask(){return data.tasks.find(q=>j.progress.includes(q.id)&&!j.stamps.includes(q.reward))||data.tasks.find(q=>!j.stamps.includes(q.reward));}
  function menu(...ids:string[]){for(const k of ids)button(tr(k),()=>action(k));}
  function external(url:string){if(/^https:\/\//.test(url))window.open(url,'_blank','noopener,noreferrer');}
  function openServices(page='home'){
    save();
    tablet.services(page);
  }
  function openLink(id:string){
    save();
    const journal=feed&&({channels:'channels',profile:'profile',world:'map'})[id];
    if(journal)return tablet.journal(journal);
    const destinations={forum:['explore',0],channels:['messages',1],profile:['profile',3],world:['map',2]};
    const destination=destinations[id];
    if(destination)tablet.open(...destination);
    else window.open('../'+data.links[id],'_blank','noopener,noreferrer');
  }
  // Only index the temporary graph if a route is requested during loading.
  // The final campus graph is prepared once the terrain is ready.
  let navigation:ReturnType<typeof router>|undefined;
  const privateEntrance=id=>id===hall.door||!!dorm.gate(id);
  function canGuide(){
    return !lite&&!paused&&s.scene==='campus'&&!link.active()&&!lap.active&&
      !s.closeup&&!studio.active()&&!scenes.active()&&!wantAB&&!s.travel.vertical;
  }
  function findGuide(row){
    if(!row||!canGuide())return toast(tr('shoreBusy'));
    if(!camera||loading||!navigation){
      guideAfterLoad=row.n.id;walkAfterLoad='';stop();return;
    }
    const dest=guideDestination(s,npcDirector,row,navigation);
    if(!dest)return toast(F('none'));
    if(typeof dest!=='string'){
      // Remove only the transient route. A saved place stays in bookmarks.
      source=changed=null;j.marker='';tag='';
    }
    walk(dest,true);
  }
  function planRoute(id){
    const started94=perf94&&performance.now();
    navigation??=router(data,boundary.graph(data.nav),privateEntrance);
    const result=atlas?.active()?atlas.plan(id):navigation.plan(s,id);
    perf94?.route(started94);
    return result;
  }
  const F=k=>L.t('find.'+k);
  const ribbon=document.createElement('div');ribbon.setAttribute('role','navigation');ribbon.id='wayfinder';ribbon.hidden=true;document.body.append(ribbon);
  let trip=null,tag='',origin=[0,0],recheck=0,collapsed=false,source=null,changed=null;
  const dial=compass(s,j,()=>show('map'),pilot);
  // A cancelled visit may share its in-flight asset load with a later
  // visit. Only the owner of the current request can move or save.
  let abRequest=0;
  function cancelAB(){
    if(!wantAB)return false;
    ++abRequest;wantAB=false;abLanding=null;abUI?.readyRoom();
    return true;
  }
  function canEnterAB(){
    return !!s.ab&&!link.active()&&!lap.active&&!studio.active()&&!paused&&!s.inMeeting?.();
  }
  async function enterAB(){
    if(wantAB||!canEnterAB())return toast(tr('shoreBusy'));
    if(!camera){
      // The camera-ready callback resumes the request. Keep the current
      // position intact so closing the tablet also cancels this early path.
      wantAB=true;
      abUI.waitingRoom(dialog);
      s.ab.beginVisit?.();
      return;
    }
    if(!s.ab.ready){
      const request=++abRequest,building=s.ab;
      wantAB=true;abUI.waitingRoom(dialog);
      try{await camera.loadAB();}
      catch{
        if(request===abRequest){cancelAB();toast(tr('shoreBusy'));}
        return;
      }
      if(request!==abRequest)return;
      wantAB=false;abUI.readyRoom();
      if(building!==s.ab||!building.ready||!canEnterAB()){
        abLanding=null;return toast(tr('shoreBusy'));
      }
    }
    const landing=abLanding;abLanding=null;
    if(!abUI.enter(landing||s.ab.stops.atrium,!!landing))return;
    progress(data,j,'enter:'+s.scene);save();sound();
  }
  function walk(id,guide=false){
    if(s.ab?.visiting&&camera&&!link.active()&&!lap.active&&!studio.active()&&!paused){
      const p=navigation.plan(s,id);
      if(!p?.points.length)return toast(F('none'));
      if(typeof id==='string')mark(id);else stop();
      pilot.start(p);sitting=false;return;
    }
    if(!camera||s.scene!=='campus'||link.active()||lap.active||s.closeup||paused||studio.active()||s.travel.vertical)return toast(tr('shoreBusy'));
    const plan=planRoute(id);
    if(!plan?.points.length)return toast(F('none'));
    if(typeof id==='string')mark(id);else stop();
    if(pilot.start(plan)&&typeof id==='string'){
      dorm.guide(guide?id:'');
      // The movement controller already owns a tested polyline. The guide
      // can consume its exact suffix until input or a scene change cancels it.
      cachedWalk94={plan,id,cursor:0,remaining:plan.cost};
    }
    sitting=false;
  }
  function pick(x,y,double=false){
    if(dorm.active()){
      if(camera&&!paused&&!dialog.open&&!s.closeup&&!studio.active()&&!arrival.open){
        const point=camera.pick(x,y)?.residence;
        if(point)dorm.interact(point);
      }
      return;
    }
    if(hall.active()){
      if(camera&&!paused&&!dialog.open&&!hall.modal&&!s.closeup&&!studio.active()&&!arrival.open)hall.pick(camera.pick(x,y)?.gallery);
      return;
    }
    if(!camera||paused||(s.scene!=='campus'&&!s.ab?.active())||s.closeup||studio.active()||dialog.open||npcUi?.isOpen()||lap.active||link.active())return;
    const hit=camera.pick(x,y);
    if(!hit)return;
    if(hit.place){
      if(scenes.active())scenes.leave();
      show(hit.place);return;
    }
    if(hit.water){
      if(!j.quiet&&!matchMedia('(prefers-reduced-motion: reduce)').matches)camera.water(hit.x,hit.z,hit.jet);
      return;
    }
    if(double&&!scenes.active()){
      if(s.ab?.active()&&hit.scene==='academic-building'){
        if(s.travel.vertical)return;
        stop();sitting=false;abUI.drive({...s.ab.asLocal(hit.x,hit.y),k:hit.abLevel});
      }else if(s.clear(hit.x,hit.y))walk(hit);
    }
  }
  let pointer=null,lastTap=null;
  canvas.addEventListener('pointerdown',e=>{
    pointer=e.isPrimary&&e.button===0?[e.clientX,e.clientY,e.pointerId]:null;
  });
  canvas.addEventListener('pointermove',e=>{
    if(pointer&&Math.hypot(e.clientX-pointer[0],e.clientY-pointer[1])>6){pointer=null;lastTap=null;}
  });
  canvas.addEventListener('pointercancel',()=>{pointer=null;lastTap=null;});
  canvas.addEventListener('pointerup',e=>{
    if(!pointer||pointer[2]!==e.pointerId)return;
    const now=performance.now();
    const twice=lastTap&&now-lastTap[2]<390&&Math.hypot(e.clientX-lastTap[0],e.clientY-lastTap[1])<18;
    lastTap=twice?null:[e.clientX,e.clientY,now];pointer=null;
    pick(e.clientX,e.clientY,twice);
  });
  function mark(id:string,event=null){
    source=event;changed=null;
    if(id===data.doors[14].id)progress(data,j,'mark:place:library');
    j.marker=id;progress(data,j,'mark:'+id);tag='';stop();
  }
  let cachedWalk94=null;
  function updateTrip(){
    if(privateSpace()){cachedWalk94=null;tag='';return trip=null;}
    const now=performance.now(),k=account.id()+'|'+s.scene+'|'+j.marker+'|'+s.last;
    if(cachedWalk94){
      const record=cachedWalk94,walk=record.plan;
      if(s.scene==='campus'&&j.marker===record.id&&pilot.route===walk){
        if(tag!==k||now>recheck&&Math.hypot(s.x-origin[0],s.y-origin[1])>7){
          const cursor=Math.min(walk.points.length-1,Math.max(1,pilot.cursor));
          for(let i=record.cursor+1;i<cursor;i++){
            const a=walk.points[i-1],b=walk.points[i];
            record.remaining-=Math.hypot(b[0]-a[0],b[1]-a[1]);
          }
          record.cursor=cursor-1;
          const start=walk.points[record.cursor];
          trip={...walk,points:[[s.x,s.y],...walk.points.slice(cursor)],
            cost:Math.max(0,record.remaining-Math.hypot(s.x-start[0],s.y-start[1]))};
          s.path=trip.points;recheck=now+400;origin[0]=s.x;origin[1]=s.y;tag=k;
        }
        return trip;
      }
      cachedWalk94=null;tag='';
    }
    if(tag!==k||j.marker&&now>recheck&&Math.hypot(origin[0]-s.x,origin[1]-s.y)>7){
      recheck=now+400;tag=k;origin=[s.x,s.y];
      trip=j.marker?planRoute(j.marker):null;
      s.path=trip?.points||[];
    }
    return trip;
  }
  function destination(){
    const t=updateTrip(),p=t?.points.at(-1);
    return p?{x:p[0],y:p[1]}:null;
  }
  function guide(){
    const folded=privateSpace()||hidden||dialog.open||!j.marker;
    if(ribbon.hidden!==folded)ribbon.hidden=folded;
    if(ribbon.hidden)return;
    let text=F('none');
    if(trip){
      const next=trip.points.find(p=>Math.hypot(p[0]-s.x,p[1]-s.y)>7);
      const dx=next?next[0]-s.x:0,dy=next?next[1]-s.y:0;
      const dir=Math.abs(dx)>Math.abs(dy)?dx>0?'east':'west':dy>0?'south':'north';
      const dest=trip.via?title(trip.via):title(j.marker);
      text=(trip.inside?F('inside'):next?F(dir)+'  ·  '+Math.ceil(trip.cost/data.meterScale)+' m':F('arrive'))+'  /  '+dest;
    }
    const signature=[L.state.lang,text,collapsed,changed?.revision,source?.id,j.marker].join('|');
    if(ribbon.dataset.key===signature)return;
    ribbon.dataset.key=signature;ribbon.replaceChildren();
    function item(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;ribbon.append(b);}
    item(collapsed?'⌖ '+title(j.marker):F('route')+'   '+text,()=>{collapsed=!collapsed;});
    if(!collapsed){
      item(tr('map'),()=>show('map'));
      if(source)item(F('back'),()=>show('events'));
      if(changed)item(F('switch'),()=>mark(changed.gate_id||changed.place_id,changed));
      item(tr('remove'),()=>mark(''));
    }
  }
  let metaKey='';
  function context(visible){
    if(sceneMeta.hidden===visible)sceneMeta.hidden=!visible;
    if(sceneMeta.hidden)return;
    const task=currentTask(),done=task?taskDone(task):0;
    const meters=trip?Math.ceil(trip.cost/data.meterScale):0;
    const modes={neutral:['花庭日光','Garden daylight'],mist:['雾色清晨','Misty morning'],gold:['金色傍晚','Golden hour'],night:['星灯夜游','Lantern night'],noon:['晴朗正午','Bright noon']};
    const mode=s.starry93?say('星月夜','Starry Night'):(data.flightSurvey?.sunField?.variants?.[lightMode(s,j)]?.label||modes[lightMode(s,j)]||modes.neutral)[j.lang==='zh'?0:1];
    const place=atlas?.active()?atlas.current.b.code+' · '+(atlas.current.level+1)+'F · '+say(...atlas.current.f.name):arena.active()?arena.title():dorm.active()?dorm.title(dorm.letter()):hall.active()?say('画框之外 · 15F',identities.F.hall+' · 15F'):s.ab?.active()?s.ab.room(undefined,j.lang):near?title(near):s.scene==='campus'?(onLoop(s.x,s.y)?say('校园环路','Campus Loop'):say('花庭中轴','Garden axis')):(data.targets[s.last]?title(s.last):tr('indoor'));
    const next=task?.steps.find(([key])=>!j.progress.includes(task.id+'/'+key));
    const note=atlas?.active()?say('M 楼层图  ·  '+s.prefs.bind+' 互动','M Plan  ·  '+s.prefs.bind+' Interact'):arena.active()?say('M 场馆导览  ·  '+s.prefs.bind+' 互动','M Directory  ·  '+s.prefs.bind+' Interact'):dorm.active()?say('M 宿舍  ·  '+s.prefs.bind+' 交互','M Halls  ·  '+s.prefs.bind+' Interact'):hall.active()?say('M 展册  ·  '+s.prefs.bind+' 交互','M Album  ·  '+s.prefs.bind+' Interact'):s.ab?.active()&&!near&&!trip?say('M 楼层图  ·  V 视角  ·  H 隐藏界面','M Map · V Camera · H Hide UI'):trip?title(j.marker)+' · '+meters+' m':near?s.prefs.bind+' · '+title(near):next?.[j.lang==='zh'?1:2]||tr('done');
    const signature=[L.state.lang,mode,place,note,task?.id,done,feed?1:0].join('|');
    if(signature===metaKey)return;
    metaKey=signature;
    sceneKicker.textContent=(feed?(j.lang==='zh'?L.script('校园在线'):L.text('CAMPUS LIVE')):(j.lang==='zh'?L.script('离线探索'):L.text('SOLO EXPLORATION')))+'  ·  '+L.text(mode);
    sceneTitle.textContent=place;sceneNote.textContent=L.text(note);
    missionLabel.textContent=task?L.text(task[j.lang]):(j.lang==='zh'?L.script('探索完成'):L.text('Journey complete'));
    missionValue.textContent=task?done+' / '+task.steps.length:'✓';
    contextMission.title=j.lang==='zh'?L.script('打开任务手记'):L.text('Open missions');
    contextMission.style.setProperty('--mission-progress',task?100*done/task.steps.length+'%':'100%');
  }
  function loopEnabled(){
    return camera&&s.scene==='campus'&&!link.active()&&!lap.active&&!s.closeup&&!paused&&!studio.active()&&!s.travel.vertical;
  }
  function followLoop(reverse){
    if(!loopEnabled())return toast(tr('shoreBusy'));
    const route=circuit(s,reverse);
    if(!route)return toast(F('none'));
    j.marker='';tag='';s.path=[];sitting=false;stop();pilot.start(route);
  }
  function placeOnLoop(q){
    if(!loopEnabled()||!s.clear(q.x,q.y))return toast(tr('shoreBusy'));
    camera.regions.nearby(...q.p);
    s.travel.reset();steering.reset();sitting=false;
    Object.assign(s,{x:q.x,y:q.y,loopJump:true,lock:'',last:'',portal:false,seatTarget:null,returnVia:null,gesture:'',demo:'',sight:null});
    pose.reset();near='';s.facing=[-Math.sin(q.yaw),-Math.cos(q.yaw)];
    j.marker='';s.path=[];tag='';
    steering.orbit.goal=steering.orbit.yaw=q.yaw;camera.center();
    stop();toast(say(q.cn,q.en));
  }
  function loopMenu(){
    const box=card('map-card',say('校园环路','Campus Loop')+' · '+(loop.walkMeters/1000).toFixed(2)+' km',
      say('绿线是环路步道。随时按方向键可以接手。','The green line follows the footpath. Move to take over.'));
    cardButton(box,say('顺时针走一圈','Clockwise walk'),()=>followLoop(false),true).dataset.loop='clockwise';
    cardButton(box,say('逆时针走一圈','Reverse walk'),()=>followLoop(true)).dataset.loop='reverse';
    const list=document.createElement('details'),head=document.createElement('summary');
    head.style.cssText='cursor:pointer;font-weight:650;padding:12px 0;';
    head.textContent=say('直达校门、外卖柜和沿途站点','Jump to gates, pick-up points and stops')+'  ·  '+loop.sites.length;
    list.append(head);box.append(list);
    const targets=document.createElement('div');
    targets.style.cssText='display:flex;gap:7px;flex-wrap:wrap;max-height:260px;overflow:auto;padding:3px';
    list.append(targets);
    for(const q of loop.sites){
      const b=cardButton(targets,say(q.cn,q.en),()=>placeOnLoop(q));
      b.dataset.loop=q.id;b.title=say(q.note,q.en);
    }
  }
  function map(){
    if(s.ab?.active()&&abUI){abUI.map(body);return;}
    updateTrip();
    if(s.scene==='campus'&&!link.active()&&!lite)loopMenu();
    const summary=card('map-card',s.scene==='campus'?(j.lang==='zh'?'校园地图':'Campus map'):tr('indoor'),j.marker?say('目的地','Destination')+' · '+title(j.marker)+(trip?' · '+Math.ceil(trip.cost/data.meterScale)+' m':''):(j.lang==='zh'?'选择地点后会生成步行路线':'Choose a place to create a walking route'));
    if(j.marker)cardButton(summary,tr('remove'),()=>mark(''));
    const m=document.createElement('canvas'),info=data.scenes[s.scene];
    m.width=info.w;m.height=info.h;
    const ctx=m.getContext('2d')!;
    ctx.drawImage(paintWalkMask(s.grids[s.scene],m.width,m.height),0,0);
    function dot(p,color,r){ctx.fillStyle=color;ctx.beginPath();ctx.arc(p.x,p.y,r,0,2*Math.PI);ctx.fill();}
    const a=Math.max(1,m.width/450);
    if(s.scene==='campus'){boundary.paint(ctx,a,j.lang);paintCircuit(ctx,loop,a);}
    for(const id of info.doors)dot(s.doors[id][s.scene==='campus'?'outside':'inside'],'#ffb43c',2*a);
    if(s.scene==='campus'){
      const views=Object.values<any>(data.moments);
      for(const v of views){dot(v,'#123b40',5.3*a);dot(v,collected(v.id)?'#66dbb6':'#fff4af',4*a);}
      const placeAt=boundary.directory(ctx,a,j.lang);
      m.style.cursor='pointer';
      m.onclick=e=>{
        const r=m.getBoundingClientRect();
        const place=placeAt((e.clientX-r.left)*m.width/r.width,(e.clientY-r.top)*m.height/r.height);
        if(place)return show(place);
        let best=16,hit='';
        for(const v of views){
          const distance=Math.hypot(e.clientX-r.left-v.x*r.width/m.width,e.clientY-r.top-v.y*r.height/m.height);
          if(distance<best){best=distance;hit=v.id;}
        }
        for(const q of [...loop.sites,...boundary.gates]){
          const distance=Math.hypot(e.clientX-r.left-q.x*r.width/m.width,e.clientY-r.top-q.y*r.height/m.height);
          if(distance<best){best=distance;hit='place:'+q.id;}
        }
        if(hit)show(hit);
      };
    }
    if(s.path.length){
      ctx.beginPath();ctx.strokeStyle='#0e5867';ctx.lineWidth=2.2*a;ctx.lineJoin='round';
      for(const [x,y] of s.path)ctx.lineTo(x,y);
      ctx.stroke();ctx.strokeStyle='#ffc85e';ctx.lineWidth=1.15*a;ctx.stroke();
    }
    if(destination())dot(destination(),'#b1403d',5*a);
    dot(s,'#04215f',4*a);body.append(m);
    const legend=document.createElement('div');legend.className='map-legend';
    for(const [color,label] of [['navy',j.lang==='zh'?'你的位置':'You'],['gold',j.lang==='zh'?'入口':'Entrance'],['coral',j.lang==='zh'?'目的地':'Destination'],['sage',j.lang==='zh'?'校园景点':'Campus view']]){const span=document.createElement('span');span.className=color;span.textContent=L.text(label);legend.append(span);}
    body.append(legend);
    if(s.scene==='campus'){
      const notes=foldout(say('楼宇、校门与可探索边界','Buildings, gates and playable area'));
      boundary.legend(notes,say,button,show);
      for(const gate of data.perimeter)if(gate.mapPoint){
        const note=document.createElement('p');note.textContent=L.t(gate.label);notes.append(note);
      }
    }
    if(j.marker)line(F(trip?'route':'none')+' · '+F('unknown')+(trip?.via?' · '+F('via')+' '+title(trip.via):''));
    if(j.marker)button(tr('remove'),()=>mark(''));
  }
  // Both indexes are immutable for the lifetime of a campus revision.
  let directoryIndex:any[];
  function list(filter:(t:any)=>boolean,includeHistory=false){
    const input=document.createElement('input');input.placeholder=tr('search');input.ariaLabel=input.placeholder;input.maxLength=120;body.append(input);
    input.className='finder';input.autocomplete='off';
    const key='dku.find9.'+account.id();
    let history=[];
    try{history=JSON.parse(localStorage.getItem(key)||'[]').filter(v=>typeof v==='string').slice(0,6);}catch{}
    const global=['map','boot','resources'].includes(page);
    if(global)input.placeholder+='   ·   AB1087 / IB1046';
    function directoryRow(label:string,open:()=>void,id:string){
      const row=button(label,open,true);
      row.dataset.semantic=id;
      row.lang=L.locale(L.contentLocale());
      row.dir='ltr';
      return row;
    }
    // recover() restores the stored query and dispatches input synchronously.
    // Reuse its first window instead of building and then removing the full list.
    let saved=snapshot.get(page)?.fields.find(field=>field.finder);
    const drawHub=page==='resources'?hub.directory(input,saved?.scope,()=>update()):null;
    let pending=0,composing=false;
    function update(more=false){
      if(pending)cancelAnimationFrame(pending);
      pending=0;
      const restored=saved?.value===input.value?Number(saved.visible)||0:0;
      saved=undefined;
      return L.withEdition(L.contentLocale(),()=>renderResults(more||restored>2,restored));
    }
    function appendRows(rows:any[],draw:(item:any)=>void,restored:number){
      // Preserve restored rows and focus while limiting the first DOM pass.
      const batch=Math.min(rows.length,40);
      let cursor=0;
      function append(count:number){
        const stop=Math.min(rows.length,cursor+count);
        while(cursor<stop)draw(rows[cursor++]);
        input.dataset.visible=String(cursor);
        if(cursor===rows.length)return;
        const next=button(say('加载更多','Load more')+' · '+(rows.length-cursor),()=>{
          const anchor=next.previousElementSibling;
          next.remove();
          L.withEdition(L.contentLocale(),()=>append(batch));
          (anchor?.nextElementSibling as HTMLElement)?.focus({preventScroll:true});
        });
      }
      append(Math.max(batch,restored));
    }
    function renderResults(more:boolean,restored:number){
      while(input.nextSibling)input.nextSibling.remove();
      delete input.dataset.visible;
      const q=input.value.trim();
      if(drawHub&&!drawHub(q))return;
      if(!q&&global&&history.length){
        for(const old of history)button('↺ '+old,()=>{input.value=old;update();});
        button(F('clear'),()=>{history=[];try{localStorage.removeItem(key);}catch{}update();});
      }
      if(!q&&page==='boot')return;
      if(!q){
        const rows=targets.filter(t=>(includeHistory||!t.retired&&t.duty!=='ambient')&&filter(t));
        appendRows(rows,t=>directoryRow(title(t.id),()=>show(t.id),t.id),restored);
        return;
      }
      const code=global&&q.toUpperCase().match(/^([A-Z]{2,4})[ -]*([0-9]{3,4})$/);
      const room=code&&data.roomCodes[code[1]];
      if(room){
        const hint=card('map-card',code[1]+code[2]+'   ·   '+title(room),tr('roomNote'));
        const study='study:lib-'+code[2];
        if(room==='place:library'&&data.targets[study])cardButton(hint,title(study),()=>show(study),true).dataset.semantic=study;
        cardButton(hint,tr('walkHere'),()=>mark(room),true).dataset.semantic='room';
        const guide=room==='place:library'?'resource:floor-plan':'resource:official-campus-map';
        cardButton(hint,title(guide),()=>show(guide)).dataset.semantic=guide;
        cardButton(hint,title(room),()=>show(room)).dataset.semantic=room;
        return;
      }
      directoryIndex??=data.finder.concat(data.footways);
      let results=find(directoryIndex,q);
      if(!global)results=results.filter(r=>r.id!=='events'&&filter(data.targets[r.id]));
      if(L.state.lang==='zh-Hant'&&/[一-鿿]/.test(q)){
        const known=new Set(results.map(r=>r.id));
        const exact=new Set<string>();
        for(const t of targets){
          if(t.retired||(!global&&!filter(t)))continue;
          const name=title(t.id);
          if(name===q)exact.add(t.id);
          if(!known.has(t.id)&&name.includes(q))results.push({id:t.id,reason:'name'});
        }
        results.sort((a,b)=>Number(exact.has(b.id))-Number(exact.has(a.id)));
      }
      if(global&&feed){
        const query=fold(q),events=[];
        for(let i=feed.events.length-1;i>=0;i--){
          const e=feed.events[i];
          if(fold(e.title+' '+e.organizer).includes(query))events.push({id:'events',event:e,reason:'event'});
        }
        if(events.length)results=events.concat(results);
      }
      if(!results.length){if(!body.querySelector('.rh-suggestion'))line(tr('empty'));return;}
      if(!feed)line(F('offline'));
      appendRows(more?results:results.slice(0,2),row=>{
        const {id,reason,event}=row,t=data.targets[id];
        const label=event?event.title+' · '+event.organizer:id==='events'?L.t('talk.today'):title(id);
        const status=event?L.t('talk.online'):id==='events'?tr('events'):t.kind==='GATE'?F('door'):t.directory?L.t('target.point:clubs.title'):F('catalog');
        const b=directoryRow(label,()=>{
          try{localStorage.setItem(key,JSON.stringify([q,...history.filter(a=>a!==q)].slice(0,6)));}catch{}
          if(id==='events'){show(event?'events':'daily');refreshEvents();}else show(id);
        },id);
        if(event)b.dir='auto';
        const note=document.createElement('small');note.textContent=F(row.photo?'photo':reason)+'   ·   '+status;b.append(note);
        if(reason==='fuzzy')b.title=F('fuzzy')+' '+label;
      },restored);
      if(!more&&results.length>2)button(F('all')+'  '+(results.length-2),()=>update(true));
    }
    function schedule(){
      if(!pending)pending=requestAnimationFrame(()=>{
        pending=0;
        if(input.isConnected&&!composing)update();
      });
    }
    input.addEventListener('compositionstart',()=>{composing=true;});
    input.addEventListener('compositionend',()=>{composing=false;schedule();});
    input.oninput=event=>{
      if(composing||(event as InputEvent).isComposing)return;
      if(event.isTrusted)schedule();else update();
    };
    if(!saved)update();
  }
  let feed=null,feedTime=0,waiting=false,localFeed=false;
  function hosts(){
    tablet?.syncConnection();
    const wanted=new Map();
    if(feed)for(const h of feed.hosts){
      const door=s.doors[h.gate],place=door?.slots[h.slot];
      if(door?.active&&place&&data.targets[h.club]?.directory)wanted.set(h.club,place);
    }
    for(const t of targets)if(t.directory){
      if(wanted.has(t.id))t.live=wanted.get(t.id);
      else if(!dialog.open||page!==t.id)delete t.live;
    }
  }
  async function refreshEvents(){
    if(navigator.onLine===false){feed=null;hosts();return;}
    if(waiting||localFeed)return;
    waiting=true;
    try{
      const res=await fetch('/api/hosts',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(5000)});
      if(res.status===204&&res.headers.get('X-DKU-Local')==='1'){
        localFeed=true;waiting=false;feed=null;hosts();return;
      }
      if(!res.ok)throw Error();
      const v=await res.json();if(!Array.isArray(v.events)||!Array.isArray(v.hosts))throw Error();
      feed=v;feedTime=Date.now();
      if(source){
        const e=v.events.find(x=>x.id===source.id);
        if(!e){source=null;changed=null;j.marker='';save();toast(F('expired'));}
        else changed=(e.gate_id||e.place_id)!==j.marker&&data.targets[e.gate_id||e.place_id]?e:null;
      }
    }catch{feed=null;}
    waiting=false;hosts();
    if(dialog.open&&['events','daily'].includes(page))show(page,true,true);
    else if(dialog.open&&page.startsWith('club:')&&!body.querySelector('.question:focus'))show(page,true,true);
  }
  setInterval(()=>{if(!document.hidden)refreshEvents();},30000);
  window.addEventListener('offline',()=>{feed=null;hosts();});
  function talk(t,repeat){
    const msg=L.t('talk.'+t.script);
    line((j.progress.some(x=>x.endsWith('/talk:'+t.id))?L.t('talk.done')+' ':repeat?L.t('talk.again')+' ':'')+msg);
    body.lastChild.className='reply';
    if(!feed)line(L.t('talk.offline'));
    for(const node of t.dialogue){
      const a=node.actionRef;
      button(a==='space'?tr('forum'):data.targets[a]?title(a):a==='group'||a==='today'||a==='map'?L.t('talk.'+(a==='map'?'space':a)):tr(a),()=>{
        if(a==='today'||a==='events'){show(a==='today'?'daily':'events');refreshEvents();}
        else if(a==='group')show('group');
        else if(a==='space')openLink('forum');
        else show(a);
      },true).dataset.semantic=node.nodeId;
    }
    button(L.t('talk.leave'),stop);
  }
  function activities(id=''){
    if(!feed){line(L.t('talk.offline'));button(L.t('talk.refresh'),refreshEvents);return;}
    const events=feed.events.filter(e=>(!id||e.club_id===id)&&(page!=='daily'||Date.parse(e.starts_at)<Date.parse(feed.today)));
    if(!events.length&&!id)line(L.t('talk.empty'));
    for(const e of events){
      if(Date.parse(e.ends_at||e.starts_at)<=Date.parse(feed.now)+Date.now()-feedTime){line(L.t('talk.expired'));continue;}
      line(e.title+' · '+e.organizer+' · '+new Date(e.starts_at).toLocaleString(j.lang,{timeZone:'Asia/Shanghai'}));
      if(e.participation)line(L.t('talk.ongoing')+' · '+e.participation);
      if(!id&&data.targets[e.club_id])button(title(e.club_id),()=>show(e.club_id));
      const key=e.gate_id||e.place_id;
      if(data.targets[key]){button(title(key),()=>show(key));button(F('walk'),()=>mark(key,e));}
    }
  }
  function dashboard(){
    const task=currentTask(),done=task?taskDone(task):0,next=task?.steps.find(([key])=>!j.progress.includes(task.id+'/'+key));
    const date=new Intl.DateTimeFormat(L.state.lang,{month:'long',day:'numeric',weekday:'long',timeZone:'Asia/Shanghai'}).format(new Date());
    const hero=card('today-card',j.lang==='zh'?'今日校园':'Today on campus',date);
    const lead=document.createElement('strong');lead.textContent=task?L.text(task[j.lang]):(j.lang==='zh'?L.script('所有探索任务已完成'):L.text('All journeys complete'));hero.append(lead);
    const sub=document.createElement('span');sub.textContent=L.text(next?.[j.lang==='zh'?1:2])||tr('done');hero.append(sub);
    const bar=document.createElement('i');bar.style.setProperty('--progress',task?100*done/task.steps.length+'%':'100%');hero.append(bar);
    cardButton(hero,tr('go'),()=>action('go'),true);cardButton(hero,tr('tasks'),()=>show('tasks'));
    const grid=document.createElement('section');grid.className='campus-grid';body.append(grid);
    const add=(label,note,key,tone)=>grid.append(feature(label,note,()=>key==='picture'?action(key):show(key),tone));
    add(tr('news'),feed?(j.lang==='zh'?'校园公告与实时更新':'Notices and live updates'):(j.lang==='zh'?'离线校园指南':'Offline campus guides'),'news','sun');
    add(tr('track'),bestTime(j)?tr('trackBest')+' · '+timeLabel(bestTime(j)):'Z  ·  '+L.text('Soccer field'),'track','water');
    add(tr('map'),j.marker?title(j.marker):(j.lang==='zh'?'寻找建筑与服务':'Find buildings and services'),'map','water');
    add(tr('community'),feed?(j.lang==='zh'?'活动服务在线':'Live events available'):(j.lang==='zh'?'浏览社团与本机内容':'Browse clubs and local content'),'community','violet');
    const views=Object.keys(data.moments).filter(id=>j.progress.includes('moment/'+id)).length;
    add(tr('moments'),L.text('Collected')+' '+views+' / 12','moments','sun');
    if(npcUi)add(j.lang==='zh'?'校园 NPC':'Campus NPCs',npcDirector.clock()+' · '+say('行程与寻人','Schedules and directions'),'npc-settings','violet');
    add(tr('picture'),j.lang==='zh'?'保存当前校园画面':'Save the current campus view','picture','coral');
    const tools=document.createElement('div');tools.className='dashboard-tools';body.append(tools);
    for(const key of ['sky','scene','diary','studio','settings'])tools.append(button(tr(key),()=>action(key)));
  }
  function taskBoard(){
    relay.banner(body);welcome.offer();
    const total=data.tasks.reduce((n,q)=>n+q.steps.length,0),complete=data.tasks.reduce((n,q)=>n+taskDone(q),0);
    const overview=card('mission-overview',j.lang==='zh'?'探索进度':'Journey progress',(j.lang==='zh'?'完成 ':L.text('Completed')+' ')+complete+' / '+total);
    const meter=document.createElement('i');meter.style.setProperty('--progress',100*complete/total+'%');overview.append(meter);
    for(const task of data.tasks){
      const done=taskDone(task),accepted=j.progress.includes(task.id),finished=j.stamps.includes(task.reward),pause='pause/'+task.id,paused=j.progress.includes(pause);
      const panel=card('mission-card'+(finished?' complete':''),task[j.lang],finished?tr('done'):(j.lang==='zh'?'已完成 ':L.text('Completed')+' ')+done+' / '+task.steps.length);
      const meter=document.createElement('i');meter.style.setProperty('--progress',100*done/task.steps.length+'%');panel.append(meter);
      const next=task.steps.find(([key])=>!j.progress.includes(task.id+'/'+key));
      if(next){const p=document.createElement('strong');p.textContent=L.text(next[j.lang==='zh'?1:2]);panel.append(p);}
      if(!accepted)cardButton(panel,tr('accept'),()=>{j.progress.push(task.id);progress(data,j,'accept');save();show('tasks',true);},true);
      else if(!finished)cardButton(panel,L.t(paused?'pond.continue':'pond.pause'),()=>{if(paused)j.progress.splice(j.progress.indexOf(pause),1);else j.progress.push(pause);progress(data,j,'accept');save();show('tasks',true);},!paused);
      const sites=foldout(say('任务地点','Stops')+' · '+task.ids.length);panel.append(sites);
      const links=document.createElement('nav');links.className='mission-links';links.lang=L.contentLocale();links.dir='ltr';sites.append(links);
      for(const id of task.ids)links.append(cardButton(links,title(id),()=>show(id)));
    }
  }
  function previewCommunity(){save();tablet.open('map');}
  function communityBoard(){
    const hero=card('community-card',feed?(j.lang==='zh'?'在线社区':'Online community'):(j.lang==='zh'?'离线社区':'Offline community'),feed?(j.lang==='zh'?'正在同步活动、社团和同行信息':'Events, club desks and co-presence are syncing'):(j.lang==='zh'?'查看社团资料、保存问题或浏览本地帖子':'Browse clubs, save questions and open local posts'));
    cardButton(hero,say('校园服务','Campus services'),()=>openServices(),true);
    cardButton(hero,say('论坛导航','Forum directory'),()=>openServices('forums'));
    cardButton(hero,say('校园公告','Notices'),()=>openServices('notices'));
    const preview=cardButton(hero,say('社区预览 · 本机示例','Community preview · local demo'),previewCommunity);
    preview.dataset.semantic='preview';
    if(feed)cardButton(hero,L.text('Open live campus'),()=>tablet.journal('channels'),true);
    const grid=document.createElement('section');grid.className='campus-grid community-grid';body.append(grid);
    for(const [key,tone,note] of [['events','sun',j.lang==='zh'?'今日活动':'Today’s events'],['clubs','water',j.lang==='zh'?'找到组织与负责人':'Find groups and organizers'],['channels','violet',j.lang==='zh'?'进入话题频道':'Enter topic channels'],['profile','coral',j.lang==='zh'?'编辑个人资料':'Edit your profile']])grid.append(feature(tr(key),note,()=>action(key),tone));
    const tools=document.createElement('div');tools.className='dashboard-tools';body.append(tools);for(const key of ['forum','ask'])tools.append(button(tr(key),()=>action(key)));
  }
  function detail(t,repaint){
    const repeat=j.seen.includes(t.id);
    if(s.ab&&(t.id==='place:academic-building'||t.id.startsWith('door:academic-building-')&&!t.retired)&&!link.active()&&!lap.active){
      const jump=button(say('进入学术楼 · AB','Enter Academic Building'),enterAB);jump.className='ab-boot';jump.dataset.semantic='ab';
    }
    const viewIndex=data.lookouts.findIndex(a=>a.place===t.id||a.to===t.id);
    if(viewIndex>=0){
      const view=data.lookouts[viewIndex];
      const chip=card('map-card',local(view.title),local(view.note));
      cardButton(chip,local(['原景环绕','Orbit view']),()=>scenes.enter(viewIndex,true),true);
      cardButton(chip,local(['去取景点','Viewpoint route']),()=>mark(view.to));
      if(t.id==='place:library')cardButton(chip,tr('study'),()=>show('study'));
    }
    if(s.scene==='campus'&&t.scene==='campus'&&'x'in t&&!t.retired&&['LANDMARK','PLACE','POINT','GATE'].includes(t.kind)&&!link.active()&&!lap.active){
      const plan=planRoute(t.id);
      if(plan?.points.length){
        const destination=plan.goal?title(plan.goal):title(t.id);
        button(local(['辅助步行 · ','Auto walk · '])+destination+'   '+Math.ceil(plan.cost/data.meterScale)+' m',()=>walk(t.id),true).dataset.semantic='pilot';
      }
    }
    const bookmark=()=>{
      if(j.saved.includes(t.id))j.saved=j.saved.filter(id=>id!==t.id);else j.saved.push(t.id);
      progress(data,j,'bookmarks');save();show(t.id,true);
    };
    hub.at(t);
    if(t.guide){
      hub.detail(t,bookmark,mark);
      if(feed)button(L.t('life.visit'),()=>tablet.journal('services/'+t.id));
    }
    if(t.directory&&feed)button(L.t('life.link'),()=>tablet.journal('place/'+t.id));
    if(t.id==='facility:library-booking'||t.id==='resource:room-booking'||t.id.startsWith('study:'))
      button(say('教室预约与计划','Book a room'),()=>openServices('rooms'+(t.id.startsWith('study:')?'?id='+encodeURIComponent(t.id.slice(6)):'')));
    if(t.id.startsWith('club:'))button(say('查看社团主页','Club profile'),()=>openServices('clubs?id='+encodeURIComponent(t.id.slice(5))));
    if(t.id.startsWith('study:')){
      line(new URL(t.resource.url).hostname);
      button(L.t('life.private'),()=>{if(!j.plans.includes(title(t.id))&&j.plans.length<500){j.plans.push(title(t.id));progress(data,j,'plan:study');save();show('diary');}});
    }
    if(data.cast.people[t.id]&&!t.directory){
      const outfit=outfit120(t.id);
      if(outfit&&npcCast.some(row=>row.id===outfit)){
        const face=witnessPortrait(outfit);
        face.style.cssText+=';display:block;width:108px;height:108px;border-radius:50%;margin:0 auto;background-color:#d6e3e0';
        body.append(face);
      }else{
        const img=new Image();img.className='cast-face';img.src='pack/'+data.cast.people[t.id].code+'.png';img.alt=title(t.id);body.append(img);
      }
    }
    if(!repaint&&near===t.id)progress(data,j,'talk:'+t.id);
    const seat=near===t.id&&nearbySeat(s,t);
    if(seat){
      button(tr('sit'),()=>takeSeat(seat,'seated')).dataset.semantic='seat';
      if(camera?.cast.student&&!link.active()){
        for(const k of ['read','sitLook','chatSeat']){
          const clip=camera.cast.student.clips[k];
          if(clip?.label)button(say(...clip.label),()=>takeSeat(seat,k)).dataset.semantic='seat-'+k;
        }
        if(sitting)button(say('起身','Stand up'),()=>{sitting=false;stop();}).dataset.semantic='stand';
      }
    }
    if(t.kind==='RESOURCE')button(L.t('pond.read'),()=>{
      progress(data,j,['resource:dining','resource:mail-center'].includes(t.id)?'read:mail':'read:'+t.id);
      save();show('tasks');
    }).dataset.semantic='confirm-read';
    if(t.id==='npc:south-guard'){
      line(L.t('pond.choices'));line(L.t('pond.help'));button(L.t('pond.short'),()=>show('resource:library'));
    }
    if(t.id==='facility:library-booking')button(title('resource:room-booking'),()=>show('resource:room-booking'));
    if(!repaint&&!j.seen.includes(t.id))j.seen.push(t.id);
    if(!repaint&&t.kind==='NPC'&&s.scene==='library'&&near===t.id&&!j.stamps.includes('library-visitor'))j.stamps.push('library-visitor');
    if(t.dialogue){
      talk(t,repeat);
      const tools=document.createElement('div');tools.className='service-tools';body.append(tools);
      tools.append(button(tr('set'),()=>mark(t.id)),button(tr(j.saved.includes(t.id)?'unstar':'star'),()=>{
        if(j.saved.includes(t.id))j.saved=j.saved.filter(k=>k!==t.id);else j.saved.push(t.id);
        progress(data,j,'bookmarks');save();show(t.id,true,true);
      }));
      return;
    }
    if(t.anchor&&!t.guide){line(F('route')+' · '+title(t.anchor));button(F('walk'),()=>mark(t.id));}
    if(t.directory){
      if(!repaint)progress(data,j,'talk:'+t.id);
      const seal=document.createElement('span');seal.textContent=t.profile.label.slice(0,3).toUpperCase();seal.className='directorySeal';body.append(seal);
      line(L.t('talk.query'));activities(t.id);
      const q=document.createElement('input');q.className='question';q.maxLength=240;q.value=L.t('talk.draft');q.ariaLabel=q.value;body.append(q);
      button(L.t('talk.keep'),()=>{const note=('✉ '+t.profile.label+' · '+q.value.trim()).slice(0,240);if(!q.value.trim()||j.plans.length>=500)return;
        if(!j.plans.includes(note))j.plans.push(note);save();toast(L.t('talk.kept'));});
    }
    if(t.id==='point:clubs'||t.id==='place:community-center-e')menu('clubs','events');
    if(!t.directory&&data.missing.includes(t.id))line('〔 '+t.profile.label.slice(0,3).toUpperCase()+' 〕 '+tr('poster'));
    const description='target.'+t.id+'.body';
    if(!t.guide&&Object.hasOwn(data.words,description))line(L.t(description));
    if(t.kind==='GATE'){line(L.t(t.retired?'door.retired':'door.game'));if(t.hint&&!t.retired)line(L.t(t.hint));}
    const url=t.resource?.url||t.source_url;
    if(!t.guide&&url?.startsWith('https://'))button(t.id.startsWith('study:')||t.id==='resource:room-booking'?L.t('ui.action.booking'):tr('visit'),()=>external(url));
    if(t.resource?.email)line(t.resource.email);
    if('x'in t&&!t.retired)button(tr('set'),()=>mark(t.id));
    if(!t.guide)button(tr(j.saved.includes(t.id)?'unstar':'star'),bookmark);
    if(t.id==='point:south-gate-space')menu('forum');
    if(t.kind==='CLUB')menu('clubs');
    if(t.id==='place:soccer-field')menu('track');
    if(t.kind==='CAT'&&near===t.id)button(tr('pet'),()=>{s.gesture='pet';stop();toast(title(t.id)+' ♡');});
    if(t.id==='point:tower'&&near===t.id)button(tr('record'),()=>{progress(data,j,'observe:'+t.id);stop();});
    if(t.id==='point:lake'&&near===t.id){
      button(tr('record'),()=>show('diary'));
      button(L.t('pond.skip'),()=>{
      progress(data,j,'observe:'+t.id);const key=j.sky===2?'night-walk':'lake-observer';if(!j.stamps.includes(key))j.stamps.push(key);stop();toast(tr('passport'));
    });}
    for(const id of t.doors||[])if(id!==t.id)button(title(id),()=>show(id),true);
  }
  function letters(k:string){
    const P=window.CampusPost;
    const selected=data.letters.guides.find(g=>g.slug===k);
    const {reading,controls}=P.layout(body,{current:selected?.slug,detail:!!selected,online:false,state:'offline',
      select:g=>g?show(g.slug):back()});
    const local=['127.0.0.1','localhost','[::1]'].includes(location.hostname);
    const endpoint=feed?'/#notices':local&&location.protocol==='http:'?'http://127.0.0.1:8080/#notices':data.services.notices;
    const online=P.link('wc-clear',endpoint,P.word('span','','letters.open'));
    online.target='_blank';online.rel='noopener noreferrer';
    const board=P.link('wc-clear','../hub/index.html#notices',say('查看与发布公告','Read and post notices'));
    board.target='_blank';board.rel='noopener noreferrer';
    controls.append(board,document.createElement('br'));
    if(feed)online.onclick=e=>{e.preventDefault();tablet.journal('notices');};
    board.onclick=e=>{e.preventDefault();openServices('notices');};
    controls.append(online);
    P.guide(reading,selected||data.letters.guides[0],a=>{
      const b=document.createElement('button');
      b.onclick=()=>{
        if(a.id.startsWith('door:')){
          j.marker=a.id;progress(data,j,'mark:'+a.id);save();show('map');
        }else if(a.id==='events'){
          show('clubs');body.prepend(P.word('p','','letters.localClubs'));
        }else if(a.id==='space')openLink('forum');
        else show(a.id);
      };
      return b;
    });
  }
  function lapPage(){
    const best=bestTime(j);
    const course=card('mission-overview',title('place:soccer-field'),tr('trackGuide'));
    if(new URLSearchParams(location.search).get('jumps')==='on'){
      line(say('沙坑与助跑道（方案示意）','Sand pit and runway (proposal)'));
    }
    if(best)line(tr('trackBest')+'    '+timeLabel(best));
    if(lap.result)line(tr('trackFinish')+'    '+timeLabel(lap.result));
    if(lap.active){
      cardButton(course,tr('go'),stop,true);
      cardButton(course,tr('trackEnd'),()=>{lap.active=false;stop();});
    }else if(link.active())line(tr('trackSolo'));
    else if(lap.near(s))cardButton(course,tr('trackStart'),()=>{
      if(!link.active()&&lap.arm(s)){
        if(j.marker==='track'){j.marker='';tag='';}
        stop();
      }
    },true).dataset.semantic='trackStart';
    else cardButton(course,tr('walkHere'),()=>mark('track'),true).dataset.semantic='trackGo';
    for(const id of ['place:soccer-field','resource:sports-hours'])button(title(id),()=>show(id));
  }
  const collected=(id:string)=>j.progress.includes('moment/'+id);
  function nextView(route:any,start=''){
    const ids:string[]=route.ids,at=ids.indexOf(start)+1;
    return ids.slice(at).concat(ids.slice(0,at)).find(id=>!collected(id));
  }
  function plate(parent:HTMLElement,route:any){
    const i=data.letters.art.indexOf(route.art),art=document.createElement('div');
    art.className='walk-art';art.style.backgroundPosition=(i%2)*100+'% '+Math.floor(i/2)*50+'%';
    parent.prepend(art);
  }
  function walks(){
    const total=Object.keys(data.moments).filter(collected).length;
    const overview=card('mission-overview',tr('walks'),total+' / 12');
    const meter=document.createElement('i');meter.style.setProperty('--progress',100*total/12+'%');overview.append(meter);
    const grid=document.createElement('div');grid.className='walk-index';body.append(grid);
    for(const route of data.walks){
      const col=card('walk-column',local(route.name),local(route.intro));
      grid.append(col);plate(col,route);
      const first=nextView(route),n=route.ids.filter(collected).length;
      cardButton(col,n+' / '+route.ids.length+'   ·   '+tr(first?'nextView':'observed'),()=>first?mark(first):show(route.ids[0]),true);
      route.ids.forEach((id:string,i:number)=>{
        const key=collected(id)?'✓':String(i+1).padStart(2,'0');
        cardButton(col,key+'    '+title(id),()=>show(id)).dataset.semantic=id;
      });
    }
  }
  function momentDetail(m:any){
    const found=collected(m.id),here=s.nearest()===m.id,route=data.walks[m.tour];
    const grid=document.createElement('div');grid.className='walk-index spread';body.append(grid);
    const left=card('walk-column',local(route.name)+'   ·   '+(route.ids.indexOf(m.id)+1)+' / '+route.ids.length,local(here||found?m.story:m.subtitle));
    plate(left,route);
    const desc=document.createElement('p');desc.textContent=local(m.body);left.append(desc);
    const right=card('walk-column',found?'✓  '+tr('observed'):tr(here?'walkField':'walkNear'));
    grid.append(left,right);
    for(const note of m.details){
      const p=document.createElement('p');p.textContent='•  '+local(note);right.append(p);
    }
    if(!found&&here)cardButton(right,tr('observe'),()=>{
      if(s.nearest()!==m.id||collected(m.id))return;
      if(recovered.blocked||j.progress.length>=500||j.stamps.length>=500){
        const error=document.createElement('p');error.role='alert';error.textContent=tr('walkFull');right.append(error);return;
      }
      j.progress.push('moment/'+m.id);
      if(Object.keys(data.moments).every(collected)&&!j.stamps.includes('campus-observer'))j.stamps.push('campus-observer');
      if(j.marker===m.id){j.marker='';tag='';}
      save();show(m.id,true);
    },true).dataset.semantic='observe';
    if(found){
      const next=nextView(route,m.id);
      if(next)cardButton(right,tr('nextView')+'   ·   '+title(next),()=>mark(next),true).dataset.semantic='nextView';
      else{const p=document.createElement('p');p.textContent=tr('walkComplete');right.append(p);}
    }
    if(!here)cardButton(right,tr('walkHere'),()=>mark(m.id),!found).dataset.semantic='walkHere';
    else cardButton(right,'P    '+L.t('atelier.card'),()=>{stop();postcard(canvas,s,j,L,camera);});
    for(const id of [m.service,m.place])cardButton(right,title(id),()=>show(id));
    const view=data.lookouts.findIndex(q=>q.to===m.id);
    if(view>=0)cardButton(right,tr('lookouts'),()=>scenes.enter(view));
    if(stack.at(-2)!=='moments')cardButton(right,tr('walks'),()=>show('moments',true));
  }
  // Campus window. Navigation and list actions share the existing page stack.
  const say=(zh:string,en:string)=>j.lang==='zh'?L.script(zh):L.text(en);
  const symbols={
    boot:['#218afa','M3 10 12 3l9 7v11h-6v-7H9v7H3Z'],
    today:['#ff9734','M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0'],
    map:['#23b879','M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2ZM9 3v15m6-12v15'],
    journal:['#ed7843','M5 3h14v18H5zM9 3v18m3-13h4'],
    resources:['#788699','M2 6h8l2 2h10v12H2ZM2 11h20'],
    community:['#6c65ee','M12 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0M2 20q0-6 7-6t7 6M16 5q5 3 0 6m1 3q5 1 5 6'],
    settings:['#777f8f','M3 6h18M3 12h18M3 18h18M8 4v4m8 2v4m-9 2v4'],
    climate:['#16a9eb','M7 19a4 4 0 1 1 0-8 6 6 0 0 1 12-1 4.6 4.6 0 0 1-1 9Z'],
    choose:['#9071f7','M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21q0-6 8-6t8 6'],
    lookouts:['#218afa','M3 4h18v16H3ZM3 17l6-7 6 7 3-4 3 4M16 8h.1'],
    album:['#189783','M2 4h17v13H2zM5 20h17V7M3 14l5-5 4 4 3-3 4 4M14 7h.1'],
    moments:['#fb9036','M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14'],
    pond:['#4e69eb','M2 12 22 3l-8 19-3-8ZM11 14 22 3'],
    tasks:['#e75a58','M9 6h12M9 12h12M9 18h12M2 6l1 1 2-2m-3 7 1 1 2-2m-3 7 1 1 2-2'],
    language:['#328dcf','M2 12h20M12 2c6 5 6 15 0 20-6-5-6-15 0-20M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0'],
    help:['#798796','M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9c0-4 6-4 6 0 0 2-3 2-3 5m0 3h.01'],
    studio:['#db568f','M2 7h6l2-3h4l2 3h6v13H2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'],
    sidebar:['','M3 4h18v16H3zM10 4v16M6 8h1m-1 4h1'],
    search:['','M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6'],
    services92:['#205ee5','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
    back:['','M15 5l-7 7 7 7']
  };
  function glyph(key:string){
    const [color,path]=symbols[key];
    const box=document.createElement('span');
    box.className=color?'app-symbol':'tool-symbol';
    box.style.backgroundColor=color;box.setAttribute('aria-hidden','true');
    box.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9"><path d="'+path+'"/></svg>';
    return box;
  }
  function labelFor(key:string){
    const labels={more:say('更多','More'),album:say('四季图集','Seasonal gallery'),boot:say('校园概览','Overview'),today:say('今日校园','Today'),map:say('校园地图','Campus map'),
      community:say('校园社区','Community'),journal:say('我的手记','Journal'),resources:say('校园资源','Resources'),
      settings:say('通用设置','General'),climate:L.t('pond.scene'),studio:say('照相馆','Photo studio'),
      mine:L.t('mine.title'),help:say('操作指南','Controls'),pond:L.t('pond.play')};
    return labels[key]||tr(key);
  }
  function group(label:string){
    const box=document.createElement('section');box.className='pref-group';
    const h=document.createElement('h3');h.textContent=L.text(label);body.append(h,box);return box;
  }
  function item(box:HTMLElement,key:string,note='',fn=()=>action(key),name=labelFor(key)){
    const b=button('',fn);b.dataset.semantic=key;
    const label=document.createElement('span');label.textContent=name;
    b.append(glyph(key),label);
    if(note){const small=document.createElement('small');small.textContent=L.text(note);b.append(small);}
    box.append(b);return b;
  }
  function foldout(title:string){
    const details=document.createElement('details');
    const heading=document.createElement('summary');heading.textContent=title;
    details.append(heading);body.append(details);return details;
  }
  function campusHome(){
    const hero=document.createElement('section');hero.className='campus-banner';
    const name=document.createElement('strong');name.textContent='DKU Online';
    const note=document.createElement('span');note.textContent=say('昆山杜克大学','Duke Kunshan University');
    const enter=button(tr('start'),()=>action('start'));enter.dataset.semantic='start';
    hero.append(note,name,enter);body.append(hero);
    if(s.ab&&!link.active()&&!lap.active){
      const abButton=button(say('进入 AB  ·  学术楼三层巡视','Enter AB  ·  Three-floor tour'),enterAB);
      abButton.className='ab-boot';abButton.dataset.semantic='ab';
    }
    if(!lite&&!link.active()&&!lap.active){
      const musicWalk=button(say('水庭回声  ·  12 站室内漫游','Courtyard Echoes  ·  12 indoor stops'),()=>openScore(true));
      musicWalk.className='ab-boot';musicWalk.dataset.semantic='walk118';
      const residence=button(say('宿舍探索  ·  A 至 H 栋','Explore residence halls  ·  A to H'),()=>show('dorm101'));
      residence.className='ab-boot';residence.dataset.semantic='dorm101';
      if(atlas&&!link.active())button(say('公共建筑  ·  楼层图与漫游','Public buildings · Floor plans'),()=>atlas.open()).dataset.semantic='plans119';
      if(atlas){mystery.offer();welcome.offer();}
      const fieldLink=button(say('综合体育馆  ·  四层探索','Sports Complex  ·  Four floors'),arena.enter);
      fieldLink.className='ab-boot';fieldLink.dataset.semantic='field111';
    }
    const explore=group(say('探索校园','Explore campus'));
    if(!lite){explore.append(mobility.launcher(),encounters.launcher());}
    item(explore,'services92',say('活动日历 · 办事指南 · 收件箱','Events · Resources · Inbox'),()=>openServices('home'),say('今日校园','Campus today'));
    const meeting=item(explore,'moments',say('对照日程 · 查找共同空档 · 教室计划','Compare schedules · Plan a room'),()=>openServices('meetup'),say('碰个面','Find a time'));
    meeting.dataset.semantic='meetup114';
    item(explore,'map',say('查找建筑与教室','Buildings and classrooms'));
    const itinerary=item(explore,'moments',say('8 条主题路线，或自选 3 个社团','8 walks or 3 clubs of your choice'),()=>openServices('trails'),say('校园路线册','Campus trails'));
    itinerary.dataset.semantic='trails113';
    const guess=item(explore,'lookouts',say('20 张游戏画面，免载入 3D','20 clues, no 3D required'),()=>window.open('finder113.html?lang='+j.lang,'_blank','noopener,noreferrer'),say('看图猜校园','Where on Campus?'));
    guess.dataset.semantic='finder113';
    const preview=item(explore,'community',say('地图与活动 · 本机示例','Map & events · local demo'),
      previewCommunity,say('社区预览','Community preview'));
    preview.dataset.semantic='preview';
    item(explore,'lookouts',say('20 个取景点','20 viewpoints'));
    item(explore,'album',say('对比四季','Compare seasons'),()=>album.open());
    item(explore,'moments',say('3 条路线 · 12 封来信','3 walks · 12 letters'));
    const personal=group(say('漫游选项','Visit options'));
    item(personal,'choose',L.t('ui.avatar.'+j.avatar));
    item(personal,'pond');
    item(personal,'help','',()=>show('help'));
  }
  const bufferSize=document.createElement('bdi');
  function measureBuffer(){
    if(bufferSize.isConnected)bufferSize.textContent=canvas.width+' × '+canvas.height;
  }
  new MutationObserver(measureBuffer).observe(canvas,{attributeFilter:['width','height']});
  function resolutionMenu(){
    const title=say('渲染分辨率','Render resolution');
    const box=group(title);
    const row=document.createElement('div');
    row.className='resolution-options';row.setAttribute('role','group');row.ariaLabel=title;
    const note=document.createElement('div');note.className='resolution-info';
    const hint=document.createElement('span');
    note.append(hint,bufferSize);box.append(row,note);
    const labels=[say('自动','Auto'),'720p','1080p','2K','4K'];
    const buttons=resolutions.map((value,i)=>{
      const b=button(labels[i],()=>{
        s.prefs.resolution=value;
        season.apply();refresh();
      });
      b.dataset.resolution=value;b.disabled=!!camera?.safe;
      row.append(b);return b;
    });
    function refresh(){
      const value=s.prefs.resolution;
      for(const b of buttons)b.setAttribute('aria-pressed',String(value===b.dataset.resolution));
      hint.textContent=camera?.safe?say('兼容模式限制了分辨率','Limited by compatibility mode'):
        value!=='auto'?say('固定短边 ','Fixed short side · ')+value+'p':
        camera?.software&&s.prefs.quality==='dynamic'
          ?say('软件渲染 · 自动控制远景和反射负载','Software rendering · Adaptive distance and reflections'):
        camera?.apple&&s.prefs.quality==='dynamic'
          ?say('Apple 芯片 · 室外优先 1080p，卡顿时自动降低','Apple silicon · Targets 1080p outdoors, adapts under load')
          :say('根据设备和画质自动调整','Adjusted for your device and graphics settings');
      measureBuffer();
    }
    refresh();
  }
  function openScore(tour=false){
    show('soundtrack');
    requestAnimationFrame(()=>{
      const album=body.querySelector<HTMLElement & {itinerary?:{open:()=>void}}>('[data-score118]');
      if(tour&&album?.itinerary){album.itinerary.open();return;}
      album?.scrollIntoView({block:'start'});
      album?.shadowRoot?.querySelector<HTMLButtonElement>('#toggle')?.focus({preventScroll:true});
    });
  }
  function playerPanel(standalone=false){
    scorePanel(body,music,s,j,say,season.apply,save,lite?null:row=>visit118(row,{
      s,j,stop,ab:enterAB,residence:dorm.arrive,sports:arena.enter,arrive:settleDoor,
      allowed:()=>!lite&&!paused&&!link.active()&&!lap.active&&!studio.active()&&!scenes.active()&&
        !s.closeup&&!wantAB&&!hall.modal&&!s.travel.vertical&&!s.inMeeting?.()
    }),standalone);
  }
  function returnToSafety(){
    if(link.active()||lap.active||s.inMeeting?.()||studio.active()||hall.modal||s.ab?.visiting||!camera||paused)
      return toast(say('请先结束当前活动。','Finish the current activity first.'));
    const {point,id,yaw}=s.safeReturn();
    if(!s.clear(point.x,point.y,'campus'))return;
    cancelAB();clear();cadence.resetGuides();rides.select('walk');s.travel.reset();
    sitting=false;near='';npcNear=null;s.seatTarget=null;s.closeup=false;
    Object.assign(s,{scene:'campus',x:point.x,y:point.y,last:id,lock:id,portal:false,returnVia:null,
      path:[],loopJump:true,facing:[-Math.sin(yaw),-Math.cos(yaw)]});
    atlas?.arrive();pose.reset();camera.center();tag='';
    Object.assign(steering.orbit,{yaw,goal:yaw,tilt:0,pitch:0});
    stop();sound();toast(say('已回到校园安全点，保留探索进度。','Back on safe ground. Progress kept.'));
  }
  function general(){
    resolutionMenu();
    const user=group(say('个人与偏好','Personal'));
    item(user,'choose',L.t('ui.avatar.'+j.avatar));
    item(user,'climate','',()=>show('climate'));
    item(user,'language',L.name(),()=>L.toggle());
    playerPanel();
    const controls=group(say('漫游','Exploration'));
    const controls122=[];
    for(const [mode,cn,en] of viewChoices122){
      const b=button(say('校园视角 · '+cn,'Campus view · '+en),()=>{
        views.select(mode);
        for(const v of controls122)v.setAttribute('aria-pressed',String(v.dataset.viewMode===mode));
      });
      b.className='pref-switch';b.dataset.viewMode=mode;
      b.setAttribute('aria-pressed',String(views.preference()===mode));controls.append(b);controls122.push(b);
    }
    const safe=button(say('回到最近的校园安全点 · Shift + Home','Return to safe ground · Shift + Home'),returnToSafety);
    safe.dataset.returnSafe='';controls.append(safe);
    for(const id of ['sky','scene','music','quiet','reset']){
      const actions={sky:'Change lighting',scene:'Switch camera view',reset:'Return to starting point'};
      const label=actions[id]?L.text(actions[id]):id==='music'?say('背景音乐','Background music'):tr(id);
      const b=button(label,()=>action(id));controls.append(b);
      if(id==='music'||id==='quiet'){
        b.className='pref-switch';b.setAttribute('aria-pressed',String(!!j[id]));
        if(id==='music')b.dataset.music118='';
        b.onclick=()=>{j[id]=!j[id];if(id==='music')sound(true);save();b.setAttribute('aria-pressed',String(!!j[id]));};
      }
    }
    const records=group(say('资料与进度','Profile and progress'));
    for(const id of ['profile','import'])records.append(button(tr(id),()=>action(id)));
  }
  const skyKey=()=>s.prefs.bind==='X'?'Shift + X':'X';
  function preferences(){
    season.menu();
    const nodes=Array.from(body.children);
    resolutionMenu();
    const sections=[
      [say('环境','Environment'),['weather','season','crowds']],
      [say('时段','Time of day'),['auto',...Object.keys(data.pond.modes),...Object.keys(data.flightSurvey?.sunField?.variants??{})]],
      [say('声音','Sound'),['mute','captions','track']],
      [say('辅助功能与控制','Accessibility & controls'),['left','contrast','large','quiet','bind']],
      [say('画质','Graphics'),['dynamic','high','low','mobile']],
      [say('性能','Performance'),['stats85','timing117']]
    ] as const;
    for(const [title,keys] of sections){
      const box=group(title);
      for(const key of keys){
        const b=nodes.find(node=>node.getAttribute('data-pref')===key);
        if(!b)continue;
        if(['season','weather','bind','track'].includes(key)){
          const [name,value]=b.textContent.split(' · ');
          if(value){
            const detail=document.createElement('small');detail.textContent=value.replace('›','').trim();
            b.textContent=name;b.append(detail);
          }
        }
        if(['crowds','mute','captions','left','contrast','large','quiet'].includes(key)){
          b.classList.add('pref-switch');b.textContent=b.textContent.replace(/^✓\s*/,'');
        }
        box.append(b);
      }
      if(keys[0]==='auto'&&hall.owned){
        const b=button(say('星月夜','Starry Night')+'  ·  '+skyKey(),()=>{
          hall.toggle();perf94?.effect();show('climate',true);
          body.querySelector('[data-pref=starry93]')?.focus();
        });
        b.dataset.pref='starry93';b.className='pref-switch';
        b.setAttribute('aria-pressed',String(!!s.starry93));box.append(b);
      }
      if(keys[0]==='mute')for(const label of nodes.filter(n=>n.tagName==='LABEL'))box.append(label);
    }
    body.append(nodes.at(-1)!);
  }
  function classicLayout(k:string){
    const header=dialog.querySelector('header')!;
    dialog.querySelector('.campus-nav')?.remove();header.querySelector('.nav-toggle')?.remove();
    dialog.classList.remove('drawer');
    if(fieldPages.has(k)||dialog.classList.contains('wc-native'))return;
    const nav=document.createElement('nav');nav.className='campus-nav';
    nav.ariaLabel=say('校园导航','Campus navigation');
    const toggle=document.createElement('button');toggle.className='nav-toggle';toggle.append(glyph('sidebar'));
    toggle.ariaLabel=nav.ariaLabel;toggle.setAttribute('aria-expanded','false');
    toggle.onclick=()=>toggle.setAttribute('aria-expanded',String(dialog.classList.toggle('drawer')));
    header.prepend(toggle);
    const close=header.querySelector<HTMLButtonElement>('#close')!;
    if(stack.length>1){close.replaceChildren(glyph('back'));close.ariaLabel=tr('back');}
    const sections=[['boot','today','map','resources','community'],['journal','tasks','studio'],['settings','climate']];
    const labels=[say('校园','Campus'),say('个人','Personal'),say('设置','Settings')];
    const active=k==='me'?'settings':k;

    function navigate(id:string){
      if(id==='boot'){stack.length=0;}
      else if(stack[0]==='boot')stack.length=1;
      else stack.length=0;
      show(id);
    }
    const search=document.createElement('input');search.type='search';
    search.placeholder=say('搜索功能或地点','Search tools or places');search.ariaLabel=search.placeholder;
    const field=document.createElement('label');field.append(glyph('search'),search);
    const profile=document.createElement('button');profile.className='campus-user';
    const avatar=new Image();avatar.src='pack/'+j.avatar+'.png';avatar.alt='';
    const text=document.createElement('span');text.textContent=labelFor('mine');
    const detail=document.createElement('small');detail.textContent=L.t('ui.avatar.'+j.avatar);
    text.append(detail);profile.append(avatar,text);profile.onclick=()=>navigate('mine');
    nav.append(field,profile);
    for(const [index,ids] of sections.entries()){
      const section=document.createElement('section');
      const h=document.createElement('h3');h.textContent=labels[index];section.append(h);
      for(const id of ids){
        const entry=document.createElement('button');entry.append(glyph(id),labelFor(id));
        entry.dataset.dest=id;entry.onclick=()=>navigate(id);
        if(id===active||(!sections.flat().includes(active)&&id===stack.at(-2)))entry.setAttribute('aria-current','page');
        section.append(entry);
      }
      nav.append(section);
    }
    const lookup=document.createElement('button');lookup.hidden=true;lookup.className='lookup';
    lookup.onclick=()=>{
      const value=search.value.trim();navigate('resources');
      const finder=body.querySelector<HTMLInputElement>('.finder')!;
      finder.value=value;finder.dispatchEvent(new Event('input'));finder.focus();
    };
    nav.append(lookup);
    search.oninput=()=>{
      const query=search.value.trim().toLocaleLowerCase();
      for(const section of nav.querySelectorAll('section')){
        for(const b of section.querySelectorAll('button'))b.hidden=!b.textContent.toLocaleLowerCase().includes(query);
        section.hidden=!section.querySelector('button:not([hidden])');
      }
      profile.hidden=!!query;lookup.hidden=!query;
      lookup.textContent=say('搜索校园：','Search campus: ')+search.value;
    };
    search.onkeydown=e=>{
      if(e.key==='Enter'){e.preventDefault();(nav.querySelector<HTMLButtonElement>('button[data-dest]:not([hidden])')||lookup).click();}
    };
    dialog.prepend(nav);
    if(k==='mine')profile.setAttribute('aria-current','page');
    if(k==='resources'||k==='map'){
      const choices=Array.from(body.querySelectorAll(':scope > button:not(.row)')).filter(b=>b.compareDocumentPosition(body.querySelector('.finder')!)&Node.DOCUMENT_POSITION_FOLLOWING);
      if(choices.length){
        const tools=document.createElement('section');tools.className='pref-group';
        choices[0].before(tools);tools.append(...choices);
      }
    }
    if(!stack.length||stack.length===1)close.title=tr('close');else close.title=tr('back');
    body.scrollTop=0;
  }
  function windowLayout(k:string){
    const header=dialog.querySelector('header')!;
    dialog.querySelector('.campus-nav')?.remove();header.querySelector('.nav-toggle')?.remove();
    dialog.classList.remove('drawer');
    if(fieldPages.has(k)||dialog.classList.contains('wc-native'))return;
    const close=header.querySelector<HTMLButtonElement>('#close')!;
    if(stack.length>1){close.replaceChildren(glyph('back'));close.ariaLabel=tr('back');}
    if(k==='resources'||k==='map'){
      const choices=Array.from(body.querySelectorAll(':scope > button:not(.row)')).filter(b=>b.compareDocumentPosition(body.querySelector('.finder')!)&Node.DOCUMENT_POSITION_FOLLOWING);
      if(choices.length){
        const tools=document.createElement('section');tools.className='pref-group';
        choices[0].before(tools);tools.append(...choices);
      }
    }
    if(!stack.length||stack.length===1)close.title=tr('close');else close.title=tr('back');
    body.scrollTop=0;
  }
  // Long-form pages share a single edition for the title, body and controls.
  const fieldPages=new Set(['plans119','field111','secrets109','mystery120','welcome121','rides120','encounters120']);
  const bilingualPages=new Set([
    ...fieldPages,
    'map','resources','study','clubs','saved','moments','track','pond',
    'passport','events','daily','group','studio','news','npc-settings',
    'dorm101','platform94','relay105'
  ]);
  function show(k:string,replace=false,repaint=false){
    if(page&&k!==page)cancelAB();
    if(steeringReady&&privateSpace()&&k==='pond')return toast(say('请先回到校园再联机','Return outside before joining a room'));
    if(steeringReady&&atlas?.active()&&k==='map')return atlas.open();
    if(steeringReady&&atlas?.active()&&k==='pond')return toast(say('请先回到校园再联机','Return outside before joining a room'));
    if(steeringReady&&arena.active()&&k==='map')k='field111';
    if(steeringReady&&arena.active()&&k==='pond')return toast(say('请先回到校园再联机','Return outside before joining a room'));
    if(page==='welcome121')welcome.dispose();
    if(page==='field111'&&k!=='field111')arena.dispose();
    if(steeringReady&&dorm.active()&&k==='map')k='dorm101';
    if(steeringReady&&hall.active()&&k==='map'){if(dialog.open)stop();hall.handle('map');return;}
    if(link.detailed()&&['import','pond'].includes(k))return toast(say('请先离开集合','Leave the meeting first'));
    if(npcUi?.isOpen())npcUi.close();
    if(dialog.open&&!replace&&page!==k)returns.set(page,[...body.querySelectorAll('button,input,a')].indexOf(document.activeElement));
    if(page==='mine')account.hide();
    if(!replace&&page!==k)capture();
    if(!tablet.openNow)clear();
    page=k;if(!replace)stack.push(k);
    document.documentElement.lang=L.locale(L.state.lang);
    const target=data.targets[k];
    const moment=data.moments?.[k];
    const mail=k==='news'||k.startsWith('guide.');
    hosts();dialog.classList.toggle('wc-native',mail);dialog.dataset.page=k;
    if(k==='welcome121'||k==='mystery120'||k==='rides120'||k==='encounters120'){
      dialog.style.setProperty('--bar','0px');
    }else dialog.style.removeProperty('--bar');
    const fallback=!!(target||moment||mail||bilingualPages.has(k));
    const language=fallback?L.contentLocale():L.state.lang;
    body.lang=L.locale(language);body.dir=language==='ar'?'rtl':'ltr';
    L.withEdition(language,()=>renderPanel(k,target,moment,mail,repaint));
    // A drill or dialogue should never inherit the OS toolbar, shortcut
    // handling or its covered-frame clock. Reuse the same live dialog for
    // the classic sidebar and reattach it on the next tablet panel.
    const direct=fieldPages.has(k)||lite||classic&&!tablet.openNow;
    if(direct){
      if(tablet.openNow)tablet.hide();
      // A previous tablet tab can leave this dialog open non-modally.
      // Reparenting it alone leaves it below the world and Escape cannot
      // dismiss it. Keep a live modal intact on story repaints.
      if(dialog.open&&(dialog.parentNode!==document.body||!dialog.matches(':modal')))dialog.close();
      if(dialog.parentNode!==document.body)document.body.append(dialog);
      dialog.inert=false;dialog.style.visibility='';
      classicLayout(k);
      if(!dialog.open)dialog.showModal();
    }else{
      windowLayout(k);
      if(!dialog.open)dialog.show();
      if(!repaint)tablet.native(k);
    }
    dialog.scrollTop=0;
    if(clearLabels){clearLabels();clearLabels=null;}
    if(k!=='climate')recover();
    if(k==='secrets109'){dorm.secrets.focus();return;}
    if(!repaint&&!body.contains(document.activeElement)){
      const focus=body.querySelectorAll('button,input,a')[returns.get(k)]||body.querySelector('button,input,a')||document.querySelector('#close');
      focus.focus({preventScroll:true});if(returns.has(k))focus.scrollIntoView({block:'nearest'});
      if(k==='dorm101'&&dorm.active()&&!repaint)body.scrollTop=0;
    }
  }
  function renderPanel(k:string,target:any,moment:any,mail:boolean,repaint:boolean){
    const pageTitle=document.querySelector('h1')!;
    pageTitle.lang=body.lang;
    pageTitle.dir=body.dir;
    if(k==='plans119')pageTitle.textContent=say('室内楼层图','Indoor floor plans');
    else if(k==='welcome121')pageTitle.textContent=welcome.title();
    else if(k==='mystery120')pageTitle.textContent=mystery.title();
    else if(k==='rides120')pageTitle.textContent=mobility.title();
    else if(k==='encounters120')pageTitle.textContent=say('同伴互动','Meet players');
    else if(k==='field111')pageTitle.textContent=arena.title();
    else if(k==='secrets109')pageTitle.textContent=say('宿舍夜话','After hours');
    else if(k==='soundtrack')pageTitle.textContent=say('水庭回声','Courtyard Echoes');
    else if(k==='dorm101')pageTitle.textContent=say('宿舍探索','Residence halls');
    else if(k==='west94')pageTitle.textContent=say('15F 西门','15F West');
    else if(k==='relay105')pageTitle.textContent=say('宿舍联动任务','Residence quest');
    else if(k==='platform94')pageTitle.textContent=say('往右一点','A Little to the Right');
    else if(k==='npc-settings')pageTitle.textContent=j.lang==='zh'?'校园 NPC':'Campus NPCs';
    else if(target||moment)pageTitle.textContent=title(k);
    else if(mail)pageTitle.textContent=L.t('letters.title');
    else if(k==='group'||k==='daily')pageTitle.textContent=L.t(k==='group'?'talk.group':'talk.today');
    else pageTitle.textContent=labelFor(k==='me'?'settings':k);
    document.querySelector('#close')!.textContent=stack.length>1?'‹ '+tr('back'):'×';
    document.querySelector('#close')!.setAttribute('aria-label',tr('close'));
    body.replaceChildren();
    if(mail)letters(k);
    else if(target)detail(target,repaint);
    else if(moment)momentDetail(moment);
    else switch(k){
      case 'npc-settings':npcUi?.settings(body);break;
      case 'mine':account.render();break;
      case 'more':{
        const visitor=group(say('校园漫游','Explore'));
        for(const name of ['boot','lookouts','moments','album','studio'])item(visitor,name);
        const controls=group(say('个人与设置','Personal & settings'));
        for(const name of ['choose','climate','settings','language','help'])item(controls,name);
        break;
      }
      case 'climate':preferences();break;
      case 'pond':encounters.launcher();link.menu();break;
      case 'encounters120':encounters.menu();break;
      case 'welcome121':welcome.render();break;
      case 'mystery120':mystery.render();break;
      case 'rides120':mobility.render();break;
      case 'boot':campusHome();break;
      case 'help':
        for(const [keys,label] of [
          ['WASD / ↑ ↓ ← →',L.text('Move')],['Shift',L.text('Run')],[s.prefs.bind,tr('interact')],
          ['L',welcome.title()],['J',mystery.title()],['K',say('同伴互动','Meet players')],['Shift + F',mobility.title()],
          ['Tab',labelFor('map')],['N',L.text('Change lighting')],['1 / 2 / 3',say('第一人称 / 跟随 / 俯视','First person / Follow / Overhead')],
          ['F8 / T',say('循环全部机位 / 俯视快切','Cycle views / Toggle overhead')],
          ['Shift + P',say('性能统计','Performance stats')],['F2',L.text('Take a photo')],['␣',say('跳跃','Jump')],['C',say('冲刺','Dash')],['O',tr('lookouts')]
        ])line(keys+' · '+label);
        line('Shift + '+s.prefs.bind+' · '+say('门旁有人或物品时，直接通过这扇门。','Use the door when a person or object is nearby.'));
        if(hall.owned)line(skyKey()+' · '+say('切换星月夜。N 切回常规时段，保留解锁。','Toggle Starry Night. N restores normal lighting and keeps your unlock.'));
        line(L.text('Drag to look around, pinch to zoom and tap the compass to reset your view. Push the stick to the edge to run.'));
        line(L.text('In a view, A shows campus, R orbits and C changes season. Tap a building for details or double-click walkable ground to start walking.'));
        break;
      case 'today':dashboard();break;
      case 'daily':case 'events':activities();break;
      case 'group':line(L.t(data.groupStudy.length?'talk.confirm':'talk.offline'));for(const id of data.groupStudy)button(title(id),()=>show(id));button(title('resource:room-booking'),()=>show('resource:room-booking'));break;
      case 'track':lapPage();break;
      case 'plans119':atlas?.show(body);break;
      case 'field111':arena.render(body);break;
      case 'dorm101':dorm.render(body);break;
      case 'secrets109':dorm.secrets.render(body);break;
      case 'map':{
        if(s.scene==='campus'&&!link.active()&&!lite){
          const dormLink=button(say('宿舍探索  ·  A 至 H 栋','Explore residence halls  ·  A to H'),()=>show('dorm101'));
          dormLink.className='ab-boot';dormLink.dataset.semantic='dorm101';
          if(atlas&&!link.active())button(say('公共建筑  ·  楼层图与漫游','Public buildings · Floor plans'),()=>atlas.open()).dataset.semantic='plans119';
          if(atlas){mystery.offer();welcome.offer();}
          const fieldLink=button(say('综合体育馆  ·  四层探索','Sports Complex  ·  Four floors'),arena.enter);
          fieldLink.className='ab-boot';fieldLink.dataset.semantic='field111';
        }
        const started94=perf94&&performance.now();
        map();
        if(s.scene==='campus'&&!link.active()){
          button(say('步行至 15F 西门','Walk to 15F west door'),()=>{stop();walk(hall.door);});
          if(feed)button(say('在 AB 见 · 活动','Meet at AB'),()=>window.open('/meet/','_blank','noopener,noreferrer'));
        }
        menu('lookouts','moments','track','forum');list(t=>'x'in t);
        perf94?.map(started94);break;
      }
      case 'west94':
        line(say('画廊是个人场景。离开在线房间后，可以从单机位置步行到西门。','The gallery is a solo room. Leave the session to walk here from your solo position.'));
        button(say('留在联机房间','Stay online'),stop);
        button(say('离开房间，步行至西门','Leave and walk to the west door'),()=>{
          if(link.detailed())meet.exit();else link.leave();
          stop();if(s.scene==='campus')walk(hall.door);
        });
        break;
      case 'relay105':relay.render(body);break;
      case 'platform94':story.render();break;
      case 'journal':{
        relay.banner(body);
        story.offer();
        if(atlas){mystery.offer();welcome.offer();}
        encounters.launcher();
        mobility.launcher();
        const history=group(say('我的记录','My records'));
        history.append(button(say('日历','Calendar'),()=>tablet.open('calendar')));
        if(feed)history.append(button(L.t('life.clock'),()=>tablet.journal('agenda')));
        for(const key of ['saved','diary','passport'])history.append(button(tr(key),()=>action(key)));
        const routes=group(say('校园探索','Explore campus'));
        for(const key of ['moments','tasks','choose'])item(routes,key);
        break;
      }
      case 'moments':walks();break;
      case 'saved':list(t=>j.saved.includes(t.id),true);break;
      case 'resources':
        if(feed)button(L.t('life.visit'),()=>tablet.journal('services'));
        list(t=>['RESOURCE','PLACE'].includes(t.kind));break;
      case 'study':
        button(say('教室预约与计划','Book a room'),()=>openServices('rooms'));
        list(t=>t.id.startsWith('study:'));break;
      case 'clubs':
        button(say('社团名录与收藏','Explore clubs'),()=>openServices('clubs'));
        if(!link.active()){
          const free=s.canOpenFair();
          const label=displayFair?(j.lang==='zh'?'收起草坪展台':'Hide fair stalls'):
            free?(j.lang==='zh'?'展开草坪展台':'Show fair stalls'):
              (j.lang==='zh'?'请先走到草坪中间的通道':'Move to the central aisle first');
          button(label,()=>{
            if(!displayFair&&!s.canOpenFair())return;
            displayFair=!displayFair;
            s.fair=displayFair;
            show('clubs',true,true);
          });
        }
        list(t=>t.kind==='CLUB');break;
      case 'community':communityBoard();break;
      case 'soundtrack':playerPanel(true);break;
      case 'me':case 'settings':general();break;
      case 'studio':{
        button('U    '+L.t('atelier.title'),()=>studio.open(false));
        button('Y    '+L.t('atelier.wheel'),()=>studio.open(true));
        button('P    '+L.t('atelier.card'),()=>{stop();postcard(canvas,s,j,L,camera);});
        button(say('人物调试台 ↗','Character lab ↗'),()=>window.open('lab/index.html?avatar='+encodeURIComponent(j.avatar),'_blank','noopener'));
        const options=Array.from(body.children);
        group(say('拍摄','Camera')).append(...options);
        const tips=foldout(say('使用说明','Instructions'));
        line(L.t('atelier.photoHint'));
        line(L.t('portrait.controls'));
        line(L.t('ui.copy.movetip'));line(mobility.name());
        tips.append(...body.querySelectorAll(':scope > p'));
        mobility.launcher();
        button(tr(s.closeup?'returnView':'closeup'),()=>{s.pair29=false;s.mood29=0;s.closeup=!s.closeup;if(!s.closeup)s.demo='';s.portraitZoom=1;s.portraitYaw=0;stop();});
        const preview=(key:string)=>{
          s.pair29=false;s.mood29=0;s.demo=key;s.closeup=!!key;s.portraitYaw=key==='door'?2.15:0;s.portraitZoom=1;
          if(camera)Object.assign(camera.cast.stride,{elapsed:0,yaw:0,requested:''});
          stop();
        };
        button(L.t(s.portraitBackdrop?'portrait.real':'portrait.court'),()=>{
          s.portraitBackdrop=!s.portraitBackdrop;
          if(!s.closeup)preview('idle');else stop();
        }).dataset.backdrop='toggle';
        button(tr('cancelPose'),()=>preview(''));
        const modes=Array.from(body.querySelectorAll(':scope > button'));
        group(say('取景与步行','Camera and movement')).append(...modes);
        if(camera?.cast.student){
          const clips=camera.cast.student.clips;
          const live=foldout(say('在校园里做动作','Perform here'));
          for(const k of ['wave','point','salute','talk','nod','shake','fold','think','clap','celebrate','phone','call','drink','eat','photo','pickup','dance','dribble','shoot','kick']){
            if(!clips[k]?.label)continue;
            live.append(button(say(...clips[k].label),()=>{
              sitting=false;Object.assign(s,{gesture:k,demo:'',closeup:false,pair29:false,mood29:0});stop();
              if(k==='wave')link.wave();
            }));
          }
          const expanded=foldout(say('新增动作近景','More close-ups'));
          const labels={sprint:['冲刺','Sprint'],jump:['跳跃','Jump'],land:['落地','Land']};
          for(const [key,clip] of Object.entries(clips)){
            if(!data.cast.clips[key])expanded.append(button(say(...(clip.label||labels[key]||[key,key])),()=>preview(key)));
          }
        }
        for(const pack of ['clips','catClips']){
          const list=foldout(pack==='catClips'?L.t('ui.copy.catMotion'):say('人物动作','Character poses'));
          for(const key of Object.keys(data.cast[pack]))list.append(button(L.t('cast.'+key),()=>preview(key)));
        }
        break;
      }
      case 'choose':
        button('U    '+L.t('atelier.title'),()=>studio.open(false));
        for(const id of Object.keys(data.avatars)){
          const b=button(L.t('ui.avatar.'+id),()=>{j.avatar=id;s.portraitYaw=0;s.portraitZoom=1;stop();});
          b.dataset.avatar=id;
          const note=document.createElement('small');note.textContent=L.t('portrait.'+id);b.append(note);
          const image=new Image();image.alt='';image.src='pack/'+id+'.png';b.prepend(image);b.setAttribute('aria-pressed',String(j.avatar===id));
        }break;
      case 'passport':relay.banner(body);story.offer();menu('moments','tasks');for(const q of data.tasks)if(j.stamps.includes(q.reward))line('❧ '+L.text(q[j.lang])+' · '+q.steps.map(x=>L.text(x[j.lang==='zh'?1:2])).join(' → '));line(j.stamps.map(k=>data.stamps[k]?.[j.lang]||k).join('\n')||tr('empty'));break;
      case 'tasks':taskBoard();break;
      case 'diary':{
        const note=document.createElement('input'),day=document.createElement('input');day.type='date';note.maxLength=240;
        note.placeholder=tr('note');note.ariaLabel=tr('note');day.ariaLabel=tr('today');body.append(day,note);
        button(tr('plan'),()=>{if(note.value.trim()&&j.plans.length<500){if(near.startsWith('seat:library-')||['facility:library-booking','npc:innovation-project'].includes(near))progress(data,j,'plan:study');
          if(near==='point:lake'){progress(data,j,'observe:point:lake');const stamp=j.sky===2?'night-walk':'lake-observer';if(!j.stamps.includes(stamp))j.stamps.push(stamp);}
          j.plans.push((day.value+' '+note.value).trim());snapshot.delete(k);save();show(k,true);}});
        for(const [i,text] of j.plans.entries())button(text,()=>{j.plans[i]=text.startsWith('✓ ')?text.slice(2):'✓ '+text;save();show(k,true);},true);
        break;
      }
      case 'import':{
        if(account.id()!=='guest'){line(L.t('mine.private'));break;}
        const input=document.createElement('input');input.type='file';input.accept='.json';input.hidden=true;body.append(input);
        const browse=button(L.text('Choose a JSON save file'),()=>input.click());
        input.onchange=async()=>{
          try{
            const f=input.files![0];if(!f||f.size>2000000||recovered.blocked)throw Error();
            const v=recoverDoors(s,JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer())));if(!valid(s,v))throw Error();
            const preview=document.createElement('p');
            L.watch(preview,()=>preview.textContent=L.t('ui.import.preview',{scene:v.scene==='campus'?tr('map'):title(v.last),avatar:L.t('ui.avatar.'+v.avatar),saved:v.saved.length,plans:v.plans.length}));
            body.append(preview);
            button(tr('import'),()=>{Object.assign(j,v,{lang:contentLanguage()});apply();stop();});
            input.disabled=true;browse.remove();
          }catch{line(tr('error'));}
        };break;
      }
      default:line(tr('locked'));
    }
    if(['today','community'].includes(k))button(L.t('pond.play'),()=>show('pond')).dataset.semantic='pond';
  }
  // The prompt is only a preview. Recheck the precise doorway on activation
  // so tapping a fading label cannot take the player to another building.
  const doorButton=document.createElement('button');
  doorButton.type='button';doorButton.id='door103';doorButton.hidden=true;
  document.body.append(doorButton);
  let shownDoor=null,doorLabel='',doorReady=0;
  function currentDoor(){
    if(!camera||camera.streaming||paused||arrival.open||dialog.open||document.hidden||
        studio.active()||scenes.active()||s.closeup||privateSpace()||npcUi?.isOpen()||
        link.active()||lap.active||pilot.route||abUI?.going()||performance.now()<doorReady)return null;
    if(arena.active()&&arena.level!==1)return null;
    return s.doorHint();
  }
  function showDoor(hint){
    shownDoor=hint;
    dorm.alternate(hint,doorButton,()=>tryDoor(hint,true));
    if(!hint){if(!doorButton.hidden)doorButton.hidden=true;return;}
    const key=(near||npcNear?'Shift + ':'')+s.prefs.bind;
    const label=[hint.id,hint.inward,hint.side,key,L.state.lang,dorm.target(hint.id)].join('|');
    if(doorLabel!==label){
      doorLabel=label;
      const letter=hint.inward&&dorm.target(hint.id);
      const place=hint.side&&hint.id.includes('undergraduate-student-residence')?
        (letter?dorm.title(letter):title(hint.id))+say(' · 庭院门',' · Courtyard'):
        hint.side?(hint.id.includes('community-center')?
        say('社区中心西楼东侧门','Community Center West · side entrance'):
        say('学生公寓南侧门','Residence Hall · south entrance')):letter?dorm.title(letter):title(hint.id);
      const verb=hint.inward?say('进入','Enter'):say('离开','Exit');
      const kbd=document.createElement('kbd');kbd.textContent=key;
      doorButton.replaceChildren(kbd,verb+'  '+place);
      doorButton.setAttribute('aria-keyshortcuts',key.replaceAll(' ',''));
    }
    if(doorButton.hidden)doorButton.hidden=false;
  }
  function settleDoor(event,inAB){
    if(!link.active()&&!event.startsWith('point:'))atlas?.arrive();
    acc=0;
    if(!event.startsWith('point:')){
      clear();pose.reset();near='';npcNear=null;s.seatTarget=null;sitting=false;
      doorReady=performance.now()+320;showDoor(null);
      if(inAB&&s.scene==='campus'&&s.doors[event]){
        const d=s.doors[event];s.facing=[d.dx,d.dy];
      }
      if(!s.ab?.active()&&!privateSpace()){
        const yaw=Math.atan2(-s.facing[0],-s.facing[1]);
        Object.assign(steering.orbit,{yaw,goal:yaw,tilt:0,pitch:0});
        s.loopJump=true;
      }
      if(s.ab&&(inAB||s.ab.active()))abUI?.transition();
    }
    progress(data,j,'enter:'+s.scene);save();
    if(event.startsWith('point:'))show('community');else sound();
  }
  function tryDoor(expected=null,alternate=false){
    const hint=currentDoor();
    if(!hint||expected&&(expected.id!==hint.id||expected.inward!==hint.inward||expected.side!==hint.side))return false;
    const inAB=s.ab?.active(),event=s.useDoor(alternate);if(!event)return false;
    settleDoor(event,inAB);canvas.focus({preventScroll:true});return true;
  }
  doorButton.onclick=()=>{if(shownDoor)tryDoor(shownDoor);};
  function action(k:string){
    if(hall.modal||hall.handle(k)||dorm.handle(k))return;
    if(npcUi?.isOpen())return;
    if(link.detailed()&&['reset','lookouts','pond'].includes(k))return toast(say('请先离开集合','Leave the meeting first'));
    if(k==='events'){show(k);refreshEvents();return;}
    if(Object.hasOwn(data.services,k)){save();if(feed)tablet.journal(k);else window.open(data.services[k],'_blank','noopener,noreferrer');return;}
    if(Object.hasOwn(data.links,k)){openLink(k==='space'?'forum':k);return;}
    switch(k){
      case 'lookouts':if(paused)album.open();else scenes.enter();break;
      case 'language':L.toggle();break;
      case 'start':case 'go':stop();sound();break;
      case 'interact':if(atlas?.interact()||arena.interact())break;else if(npcNear)npcUi?.open(npcNear.n.id);else if(near)show(near);else tryDoor();break;
      case 'sky':hall.disable();s.starry93=false;s.prefs.mode='legacy';season.apply();j.sky=(j.sky+1)%4;stop();break;
      case 'scene':if(s.ab?.visiting)abUI.swap();else if(views.outdoors())views.cycle();else{steering.orbit.tilt=steering.orbit.pitch=0;j.view=(j.view+1)%5;}stop();break;
      case 'quiet':j.quiet=!j.quiet;stop();break;
      case 'music':{
        music.toggle();stop();
        const state=music.state();
        toast(j.music?(state.muted?say('声音设置已静音','Muted in sound settings'):'♫  '+programName(state.key,say)):say('音乐已暂停','Music paused'));
        break;
      }
      case 'reset':cadence.resetGuides();s.travel.reset();steering.reset();Object.assign(s,{x:data.spawn.x,y:data.spawn.y,scene:'campus',last:'',lock:'',portal:false});stop();sound();break;
      case 'picture':if(camera){
        stop();if(camera.draw(0,false)===false)break;
        camera.print().toBlob(blob=>{
        if(!blob)return;const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='DKU-'+Date.now()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
      });}break;
      default:show(k);
    }
  }
  dialog.oncancel=e=>{
    e.preventDefault();
    if(cancelAB())return;
    if(dialog.classList.contains('drawer')&&matchMedia('(max-width:760px)').matches)dialog.querySelector<HTMLButtonElement>('.nav-toggle')?.click();
    else back();
  };
  document.querySelector('#close')!.onclick=back;
  const shortcuts={KeyO:'lookouts',F7:'studio',KeyM:'map',KeyI:'moments',KeyZ:'track',KeyB:'music',KeyN:'sky',Tab:'map',KeyR:'resources',F8:'scene',F2:'picture'};
  window.addEventListener('keydown',e=>{
    if(arrival.open||album.active())return;
    if(wantAB&&e.key==='Escape'&&!e.isComposing){
      e.preventDefault();if(!e.repeat)cancelAB();return;
    }
    if(dialog.open&&page==='welcome121')return;
    if(dialog.open&&page==='field111'){if(arena.key(e))e.preventDefault();return;}
    if(dialog.open&&page==='secrets109'){if(dorm.secrets.key(e))e.preventDefault();return;}
    if(tablet.openNow){
      if(e.key==='Escape'&&!e.isComposing&&!e.repeat){e.preventDefault();tablet.escape();}
      return;
    }
    if(hall.key(e)){e.preventDefault();return;}
    if(e.code==='KeyX'&&(s.prefs.bind==='X'?e.shiftKey:!e.shiftKey)&&!e.isComposing&&e.keyCode!==229&&!e.metaKey&&!e.altKey&&!e.ctrlKey&&
        !studio.active()&&!s.closeup&&!dialog.open&&!npcUi?.isOpen()&&!heldDuringTalk.has(e.code)&&
        !e.target?.closest?.('input,textarea,select,[contenteditable]')){
      e.preventDefault();
      if(e.repeat)return;
      if(hall.owned){hall.toggle();perf94?.effect();}
      return;
    }
    if(scenes.active()){if(scenes.key(e))e.preventDefault();return;}
    if(studio.active()||e.isComposing||e.keyCode===229||dialog.open||e.metaKey||e.altKey||e.ctrlKey)return;
    if(npcUi?.isOpen()){
      if(e.target?.closest?.('#npcDialogueHud input')&&e.code!=='Escape')return;
      if(npcUi.key(e)){e.preventDefault();return;}
      if(e.code==='Tab'||e.code==='Enter'||e.code==='Space'&&e.target?.tagName==='BUTTON')return;
      heldDuringTalk.add(e.code);e.preventDefault();return;
    }
    if(heldDuringTalk.has(e.code)){e.preventDefault();return;}
    if(e.target?.matches?.('input,textarea,select,[contenteditable]')||e.code==='Tab'&&(e.target!==canvas||e.shiftKey))return;
    if(hall.modal)return;
    if(e.code==='KeyP'&&e.shiftKey){
      e.preventDefault();if(!e.repeat)meter.toggle();return;
    }
    if(s.ab?.visiting&&!e.repeat&&e.code!=='Key'+s.prefs.bind&&abUI?.tourKey(e.code)){e.preventDefault();return;}
    if(s.ab?.visiting&&e.code==='KeyV'){if(!e.repeat)abUI.swap();e.preventDefault();return;}
    if(s.ab?.active()&&abUI?.going()&&['Escape','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowRight','ArrowDown','KeyC','Space'].includes(e.code)){
      abUI.cancel();if(e.code==='Escape')return;
    }
    if(views.outdoors()&&!s.closeup&&!s.sight&&
       (e.code==='KeyT'||e.code==='F8'||/^Digit[123]$/.test(e.code))){
      e.preventDefault();
      if(e.repeat)return;
      if(e.code==='KeyT')toggleLens();
      else if(e.code==='F8')views.cycle();
      else views.select(viewChoices122[Number(e.code.at(-1))-1][0]);
      return;
    }
    if(pilot.route&&!s.ab?.active()){pilot.cancel();if(e.code==='Escape')return;}
    if(e.code==='Key'+s.prefs.bind){
      if(!e.repeat&&!(e.shiftKey&&tryDoor()))action('interact');
      return;
    }
    if(e.code==='KeyP'){if(!e.repeat)postcard(canvas,s,j,L,camera);return;}
    if((hall.active()||s.dorm?.active())&&['KeyU','KeyY','KeyT','F7','Space','KeyC'].includes(e.code))return;
    if(e.code==='KeyU'||e.code==='KeyY'){if(!e.repeat)studio.open(e.code==='KeyY');return;}
    if(e.code==='Space'||e.code==='KeyC'){
      if(e.target?.matches?.('button'))return;
      e.preventDefault();
      if(!e.repeat&&camera&&!s.closeup){
        if(e.code==='Space'&&rides.mounted)keys.add(e.code);
        s.travel.request(e.code==='Space'?JUMP:DASH);
      }
      return;
    }
    if(e.code==='KeyT'){if(!e.repeat)toggleLens();return;}
    if(e.code==='Home'&&e.shiftKey){e.preventDefault();if(!e.repeat)returnToSafety();return;}
    if(e.code==='Home'&&!s.closeup){e.preventDefault();if(!e.repeat)steering.reset();return;}
    if(e.code==='KeyF'&&!e.repeat){e.preventDefault();if(e.shiftKey)show('rides120');else mobility.toggle();return;}
    if(e.code==='KeyK'&&!e.repeat){e.preventDefault();show('encounters120');return;}
    if(e.code==='KeyL'&&!e.repeat){e.preventDefault();welcome.open();return;}
    if(e.code==='KeyJ'&&!e.repeat&&atlas){e.preventDefault();show('mystery120');return;}
    if(e.code==='KeyV'&&!e.repeat){encounters.wave();return;}
    if(atlas&&e.code==='KeyM'&&e.shiftKey&&!link.active()){
      e.preventDefault();if(!e.repeat)atlas.open();return;
    }
    if(e.code==='KeyB'&&e.shiftKey){
      e.preventDefault();if(e.repeat)return;
      openScore();
      return;
    }
    if(e.code in shortcuts){e.preventDefault();if(!e.repeat)action(shortcuts[e.code]);return;}
    if(e.code==='F6'){e.preventDefault();hud.focus();}
    if(e.code==='KeyH'&&!e.repeat)hidden=!hidden;
    if(e.code==='Escape'&&!e.repeat){tablet.home();return;}
    if(!e.repeat)perf94?.input(e.code);
    keys.add(e.code);
  });
  window.addEventListener('keyup',e=>{perf94?.release(e.code);keys.delete(e.code);heldDuringTalk.delete(e.code);});
  window.addEventListener('blur',()=>{heldDuringTalk.clear();clear(true);});
  document.addEventListener('visibilitychange',()=>{clear(true);prev=performance.now();if(document.hidden)save();});
  window.addEventListener('pagehide',e=>{save();if(!e.persisted)camera?.dispose();});
  steering=controls(canvas,field,s,j,()=>!!camera&&!paused&&!tablet.openNow&&!hall.modal&&!scenes.active()&&!studio.active()&&!dialog.open&&!npcUi?.isOpen()&&!document.hidden,
    (k,x,y)=>{camera.zoom(k,x,y);views.zoom();},()=>camera?.center());
  const relay=lobbyRelay({data:relayData,s,j,say,save,show,stop,dorm,hall,toast});
  const changeLanguage=()=>L.choose(j.lang==='zh'?'en':'zh');
  hall.bind({s,j,canvas,steering,save,toast,clear,relay,changeLanguage});steeringReady=true;
  meet=meetings({s,j,link,steering,toast,save,canvas,pilot,stop,show});
  s.inMeeting=()=>link.detailed();
  const mobility=mobility120(rides,{button,say,body,show,stop,toast:(message)=>toast(message,true),canvas,
    heading:()=>s.eyeCamera?steering.orbit.intent(0,-1):s.facing});
  const encounters=encounters120(s,j,{link,button,line,show,stop,toast,body,title,say,save,mark,
    visible:()=>!hidden&&!paused&&!loading&&!dialog.open&&!tablet?.openNow&&!s.closeup&&!studio.active()&&!npcUi?.isOpen()});
  const mystery=mystery120({s,j,say,show,body,save,toast,atlas,portrait:witnessPortrait,
    allowed:()=>!!camera&&!lite&&!paused&&!link.active()&&!lap.active&&!studio.active()&&!scenes.active()&&!s.closeup&&!wantAB&&!s.inMeeting?.()});
  const welcome=welcome121({s,j,say,show,body,save,toast,atlas,dorm,arena,hall,canvas,stop,
    allowed:()=>!!camera&&!loading&&!lite&&!paused&&!link.active()&&!lap.active&&!studio.active()&&!scenes.active()&&!s.closeup&&!wantAB&&!s.inMeeting?.(),
    land(x,y,yaw){
      clear();s.travel.reset();steering.reset();sitting=false;
      Object.assign(s,{scene:'campus',x,y,loopJump:true,lock:'',last:'',portal:false,seatTarget:null,returnVia:null,gesture:'',demo:'',sight:null,closeup:false,path:[],facing:[-Math.sin(yaw),-Math.cos(yaw)]});
      pose.reset();near='';npcNear=null;tag='';j.view=4;j.marker='';
      Object.assign(steering.orbit,{yaw,goal:yaw,tilt:.06,pitch:.06});
      camera?.center();stop();
    }});
  const story=platform94({s,j,relay,button,line,say,save,toast,body,show,stop,walk,walkDorm:a=>dorm.route(a)});
  atlas?.bind({j,say,title,show,clear,stop,save,pilot,steering,changeLanguage,toast,
    allowed:()=>!paused&&!link.active()&&!lap.active&&!studio.active()&&!scenes.active()&&!s.closeup&&!wantAB&&!s.inMeeting?.(),
    arena:()=>s.ab?.active()?toast(say('请先离开中庭','Leave AB first')):arena.enter(),
    transition:()=>abUI?.transition(),
    back:key=>{if(!s.ab)return;abLanding=s.ab.stops[key];enterAB();},
    arrived:()=>{sitting=false;near='';npcNear=null;pose.reset();tag='';doorReady=performance.now()+320;
      progress(data,j,'enter:'+s.scene);s.loopJump=true;camera?.center?.();}
  });
  arena.bind({j,say,changeLanguage,show,save,toast,clear,steering,stop,
    arrive:()=>{near='';npcNear=null;pose.reset();sitting=false;progress(data,j,'enter:'+s.scene);},
    allowed:()=>!lite&&!paused&&!link.active()&&!lap.active&&!s.ab?.active()&&!studio.active()&&!scenes.active()&&!s.closeup&&!wantAB});
  dorm.bind({s,j,story,say,changeLanguage,show,save,toast,clear,steering,canvas,stop,allowed:()=>!lite&&!paused&&!link.active()&&!lap.active&&!s.ab?.active()&&!studio.active()&&!scenes.active()&&!s.closeup&&!wantAB,
    walkTo(id){
      if(!camera||loading){guideAfterLoad='';walkAfterLoad=id;stop();return;}
      walk(id);
    }
  });
  const hub=resourceHub({body,data,j,say,title,show,player:()=>s,openExternal:external,openServices});
  const overlay=campusHud({field,meta:sceneMeta,canvas,pace,data,locale:L,say,show,action,save,title});
  if(guideFactory&&s.ab){
    abUI=guideFactory({s,j,steering,pilot,stop,open:()=>show('map'),toast,canvas,save,onPosition(){
      tag='';near='';sitting=false;source=null;changed=null;camera?.center();
    }});
    if(wantAB){
      const id=abMode==='visit'?new URLSearchParams(location.search).get('at'):null;
      if(id&&Object.hasOwn(s.ab.stops,id))abLanding=s.ab.stops[id];
      const initial=abLanding||s.ab.stops.atrium;
      s.ab.place(initial);abUI.aim(initial,true);j.zoom=1;
    }
  }
  window.addEventListener('resize',()=>clear(true));
  arrival.menu(()=>{cancelAB();stack.length=0;tablet.home();});
  function unavailable(kind){
    paused=true;loading=false;cancelAB();clear();arrival.fail(kind);
  }
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();scenes.leave();save();unavailable('lost');
  });
  const held=(a:string,b:string)=>Number(keys.has(a)||keys.has(b));
  let stamps=j.stamps.length,readyAt=0,onlineDoor94=false;
  const dialogInterval=conversationFrames117();
  const meetingEntry113=new URL(location.href).searchParams.has("meet");
  const coverage=coveredFrames113();
  for(const name of ['resize','focus','pageshow','keydown','pointerdown','input','change','campus-language','visibilitychange'])
    window.addEventListener(name,()=>{coverage.invalidate();cadence.invalidate();},{capture:true,passive:true});
  let guideScene=s.scene;
  let prev=performance.now(),acc=0,lastSave=0;
  // Keep only the last two collision-resolved positions for local rendering.
  function frame(now:number){
    const covered=(dialog.open||tablet.openNow)&&!arrival.open&&!link.active()&&!meetingEntry113&&!lap.active&&!s.focus&&!camera?.streaming&&
      !scenes.active()&&!studio.active()&&!s.closeup&&!hall.modal&&!npcUi?.isOpen();
    if(coverage.skip(now,covered?(dialog.open?page:'tablet'):null)){
      if(meter.enabled)meter.reset();
      acc=0;prev=now;requestAnimationFrame(frame);return;
    }
    if(meter.enabled)meter.begin();
    perf94?.begin(now,!!camera,dialog.open||tablet.openNow||album.active()||scenes.active()||studio.active()||!!npcUi?.isOpen()||hall.modal||arrival.open,paused);
    try{advanceFrame(now);}
    catch(err){console.error(err);unavailable('render');}
    finally{perf94?.end();}
  }
  function advanceFrame(now){
    const dt=Math.max(0,Math.min(.12,(now-prev)/1000));prev=now;
    if(album.active()){cadence.resetGuides();if(meter.enabled)meter.reset();acc=0;pose.reset();requestAnimationFrame(frame);return;}
    if(scenes.active()){
      cadence.resetGuides();
      if(meter.enabled)meter.reset();
      acc=0;pose.reset();moving=false;
      if(!document.hidden){scenes.update(dt);season.tick();camera?.draw(dt,false,sitting);}
      requestAnimationFrame(frame);return;
    }
    const coveredByTablet=tablet.openNow;
    arena.setSolo(!link.active());
    if(s.scene!=='sports-complex'&&arena.level!==1)arena.select(1);
    const visibleWorld=!coveredByTablet&&!!camera&&!paused&&!hidden&&!dialog.open&&!arrival.open&&!s.closeup&&!scenes.active()&&!studio.active()&&!npcUi?.isOpen();
    atlas?.frame(visibleWorld,link.active());
    mystery.frame(visibleWorld);
    welcome.frame(visibleWorld&&!hall.modal);
    arena.frame(visibleWorld);
    views.sync();
    s.eyeCamera=s.eyeLevel&&!studio.active()&&!s.closeup&&s.scene==='campus'&&j.view===4;
    dorm.frame(!coveredByTablet&&!!camera&&!paused&&!hidden&&!dialog.open&&!arrival.open&&!scenes.active()&&!studio.active()&&!npcUi?.isOpen());
    hall.frame(dt,!dorm.active()&&!coveredByTablet&&!!camera&&!paused&&!hidden&&!dialog.open&&!arrival.open&&!scenes.active()&&!studio.active()&&!npcUi?.isOpen());
    const talking=Boolean(npcUi?.isOpen()||hall.modal);
    studio.tick(dt,hidden||coveredByTablet||dialog.open||talking);
    const stick=steering.update(dt,!coveredByTablet&&!studio.active()&&!hidden&&!dialog.open&&!talking);
    const keyX=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),keyY=held('KeyS','ArrowDown')-held('KeyW','ArrowUp');
    let [x,y]=keyX||keyY?steering.orbit.intent(keyX,keyY):steering.orbit.intent(stick.x,stick.y);
    const running=!!held('ShiftLeft','ShiftRight')||(!keyX&&!keyY&&stick.run);
    const active=!coveredByTablet&&!studio.active()&&!dialog.open&&!arrival.open&&!talking&&!paused&&!document.hidden&&!!camera;
    if(guideAfterLoad&&active&&!camera.streaming){
      const row=npcDirector?.get(guideAfterLoad);guideAfterLoad='';
      findGuide(row);
    }else if(walkAfterLoad&&active&&!camera.streaming){
      const target=walkAfterLoad;walkAfterLoad='';
      if(s.scene==='campus')walk(target);
    }
    if(!coveredByTablet&&(!active||x||y||s.travel.queued||lap.active||link.active())){
      if(abUI?.going()&&!(document.hidden&&abUI.pauseTour()))abUI.cancel();
      pilot.cancel();
    }
    if(!rides.mounted&&!x&&!y&&(s.travel.queued&DASH)&&!s.travel.cooldown)[x,y]=steering.orbit.intent(0,-1);
    moving=active&&!!(x||y||s.travel.moving);
    if(moving||s.travel.queued)sitting=false;
    if(!sitting||seatedScene!==s.scene){s.seatTarget=null;sitting=false;}
    if(moving&&s.closeup){s.pair29=false;s.mood29=0;s.closeup=false;s.portraitZoom=1;s.portraitYaw=0;s.demo='';}

    perf94?.sim(active,!!(x||y||pilot.route),!!camera?.streaming);
    if(meet)[x,y]=meet.tick(dt,active,x,y);
    if(active&&link.active()&&s.scene==='campus'){
      const d=s.doors[hall.door],a=s.x-d.trigger.x,b=s.y-d.trigger.y;
      if(Math.abs(a)>8||Math.abs(b)>5)onlineDoor94=false;
      else if(!onlineDoor94&&a<0&&a> -6&&Math.abs(b)<d.width*.5&&x>.35){
        onlineDoor94=true;show('west94');x=y=0;
      }
    }
    rides.sync(link.active(),!!(pilot.route||lap.active||sitting||s.closeup||studio.active()));
    const online=link.update(dt,active?x:0,active?y:0,running,!active||dialog.open);
    s.fair=displayFair||online||link.active();
    if(online){acc=0;pose.reset();}
    // Hold local simulation during an unfinished arrival. Keep the route
    // queued and service network/UI events, without walking on a stale view.
    else if(active&&!camera.streaming){
      if(!lap.active&&!link.active()&&!sitting&&!s.closeup&&!pilot.route)s.rememberGround();
      acc+=dt;
      const advanced=acc>=1/60;
      while(acc>=1/60){
        acc-=1/60;perf94?.step();
        pose.begin(s);
        if(pilot.route){
          const route=pilot.route,seat=route.seat;
          const result=pilot.tick();
          if(result==='arrived'&&route.trip119&&atlas?.advance(route))break;
          if(seat&&result==='arrived'){settleSeat(seat);continue;}
          if(result&&!(s.ab?.active()&&abUI.arrived(result)))toast(result==='arrived'?L.text('Arrived · explore freely'):L.text('Path interrupted · stopped'));
          continue;
        }
        const inAB=s.ab?.active();
        const event=(inAB&&s.ab.finishExit(x,y))||rides.step(x,y,running,s.travel.take(),keys.has('Space'));
        if(event){pose.reset();settleDoor(event,inAB);break;}
      }
      if(advanced)pose.finish(s);
    }else{acc=0;pose.reset();}
    perf94?.moved();
    moving=active&&!!(x||y||s.travel.moving);
    if(now-lastSave>5000){if(!recovered.blocked)autosave.queue();lastSave=now;}
    if(j.stamps.length>stamps){
      toast('❧  '+L.t('pond.earned')+' · '+L.t('stamp.'+j.stamps.at(-1)));
      if(!j.quiet&&!matchMedia('(prefers-reduced-motion: reduce)').matches)output.animate([{scale:'1.22',opacity:0},{scale:'.95',opacity:1},{scale:'1'}],{duration:450});
    }
    stamps=j.stamps.length;
    const lapEvent=lap.tick(s,j,now,online||link.active());
    if(lapEvent){
      toast(tr(lapEvent)+(lap.result?'   '+timeLabel(lap.result):''));
      if(lap.result)save();
    }
    near=arena.active()&&arena.level!==1?'':s.seatTarget?.id||s.nearest()||(!lap.active&&lap.near(s)?'track':'');
    encounters.tick(dt);
    const reloadingGuides=npcChanged&&!dialog.open&&!talking;
    if(reloadingGuides){
      npcChanged=false;try{npcDirector?.restoreFromStorage();}catch(error){toast(error.message);}
    }
    const disabled=!!(atlas?.active()||arena.active()&&arena.level!==1||privateSpace()||s.ab?.active()||online||link.active()||lap.active||s.closeup||studio.active()||hidden);
    perf94?.mark('stateMs');
    cadence.guides(npcDirector,dt,!active,disabled,reloadingGuides||guideScene!==s.scene||!!s.loopJump);
    guideScene=s.scene;
    npcNear=!disabled&&!dialog.open&&!talking&&!s.travel.vertical&&!s.seatTarget&&near!=='track'?npcDirector?.nearby(undefined,near):null;
    if(npcNear)near='';
    showDoor(active&&!hidden?currentDoor():null);
    perf94?.mark('npcMs');
    season.motion(dt,active&&!camera.streaming&&!sitting);
    season.tick(talking);

    const showOverlay=!coveredByTablet&&!hidden&&!talking&&!dialog.open;
    deck(active&&!hidden&&!s.closeup);
    viewBar(active&&!hidden&&!s.closeup);
    hud.update((showOverlay&&!studio.active()?1:0)|(s.starry93||j.sky===2?2:0)|(near||npcNear||shownDoor?4:0)|(j.lang==='en'?8:0)|(moving?16:0)|(j.quiet?32:0));
    abUI?.frame(active?dt:0,active&&!hidden&&!s.closeup);updateTrip();
    const showDetails=showOverlay&&!studio.active();
    if(cadence.hud(now,s.scene,showDetails,j.marker,L.state.lang,j.progress.length,j.stamps.length,
        feed,s.starry93||s.prefs.mode,trip)){
      if(!hidden)overlay.sync(feed,feedTime);
      insignia();context(showDetails);
    }
    // Direction may change between route updates even if the goal has not.
    guide();
    camera?.regions?.route?.(pilot.route?.points||s.path,pilot.route?pilot.cursor:0,world94);
    dial(active&&!hidden&&!s.closeup&&s.scene==='campus',pilot.route?.points||s.path,
      !!pilot.route,steering.orbit.yaw,now,pilot.route?pilot.cursor:0);
    const info=[link.active()?L.t('pond.play')+' · '+s.peers.size:'',(recovered.blocked||writeFailed)?tr('error'):'',paused?tr('gpu'):loading?'DKU ONLINE …':'',s.scene==='campus'||privateSpace()||atlas?.active()||arena.active()?'':tr('indoor'),
      !link.active()&&boundary.hint(say),
      npcNear?(s.prefs.bind+' · '+npcWords(npcNear.n.name,j.lang)):near?(s.prefs.bind+' · '+title(near)):'',lap.status(s,tr,now),ready&&(!readyAt||now-readyAt<3200)&&!moving&&!near&&!npcNear&&!lap.active?tr('offline'):''].filter(Boolean).join('\n');
    // Give the ready confirmation once. Keep the centre clear while exploring.
    if(ready&&!readyAt)readyAt=now;
    const hideInfo=hidden||studio.active()||talking||dialog.open&&page==='secrets109'||!info||!!s.ab?.active()&&!loading&&!paused&&!recovered.blocked&&!writeFailed;
    if(head.hidden!==hideInfo)head.hidden=hideInfo;
    if(head.textContent!==info)head.textContent=info;
    s.focus=dialog.open&&page===near?page:'';
    const witness=!hidden&&npcDirector?mystery.witness():null;
    s.npcContext={show:!disabled||!!witness,witness,near:npcNear,active:talking?npcDirector?.active():null,language:j.lang,voice:npcVoice};
    perf94?.mark('hudMs');
    // Keep input, text and network timing independent from the 3D scene.
    // On software WebGL only, leave room for the conversation UI to paint.
    const reading=camera?.software&&npcUi?.isOpen()&&!arrival.open&&!camera.streaming&&!link.active();
    const elapsed=dialogInterval(now,dt,reading&&!document.hidden&&!paused,innerWidth,innerHeight,devicePixelRatio);
    const measure=meter.enabled&&active&&!hidden&&!talking;
    if(meter.enabled&&!measure)meter.reset();
    if(camera&&!paused&&!document.hidden&&elapsed!==null&&tablet.draw(now,!coveredByTablet||camera.streaming||arrival.open||!camera.regions,camera.paceTablet)){
      if(active&&!camera.streaming)meet?.start();
      // The orbit follows every display frame, even between 60 Hz movement ticks.
      // Never interpolate a teleport, a doorway or a network correction.
      pose.sample(s,acc);
      const freeze=coveredByTablet||dialog.open&&!s.focus&&!s.npcContext.active;
      if(measure)meter.startDraw();
      try{camera.draw(freeze?0:elapsed,moving,sitting,pose.x,pose.y,pose.height,pose.vertical,pose.ride);}
      finally{if(measure)meter.finishDraw(!camera.streaming);}
      if(welcome.projector.running())welcome.projector.draw(visibleWorld&&!camera.streaming,now);
      if(camera.streaming&&shownDoor)showDoor(null);
      if(measure)meter.sample(now,camera.stats85,true);
      if(arrival.open&&!camera.streaming){arrival.ready();prev=performance.now();acc=0;pose.reset();}
    }
    requestAnimationFrame(frame);
  }
  const switcher=document.querySelector<HTMLButtonElement>('#language')!;
  switcher.onclick=L.toggle;
  L.on(lang=>{
    j.lang=contentLanguage();document.title=L.t('ui.title');if(scenes.active())scenes.render();
    if(album.active())album.draw();
    if(npcUi?.isOpen())npcUi.refresh();
    switcher.textContent=L.name()+' ▾';
    switcher.title=tr('language');
    if(dialog.open){
      capture();
      if(page==='import'&&body.querySelector('input:disabled')){
        document.querySelector('h1')!.textContent=tr('import');
        document.querySelector('#close')!.textContent=stack.length>1?'‹ '+tr('back'):'×';
        for(const b of body.querySelectorAll('button'))b.textContent=tr('import');
      }else show(page,true,true);
      save();
    }
  });
  const id=L.target(location.search,data.targets,data.aliases);
  contextMission.onclick=()=>show('tasks');
  function rememberPanel(){
    if(!dialog.open||!stack.length)return;
    capture();
    panelHistory.set(stack[0],{path:[...stack],scroll:body.scrollTop});
  }
  function openPanel(root){
    if(dialog.open&&stack[0]===root)return;
    rememberPanel();
    const previous=panelHistory.get(root);
    stack.length=0;
    if(previous)stack.push(...previous.path.slice(0,-1));
    const next=previous?.path.at(-1)||root;
    if(page===next)page='';
    show(next);
    if(previous)body.scrollTop=previous.scroll;
    if(next==='events')refreshEvents();
  }
  tablet=TabletOS({
    dialog,back,live:()=>!!feed,canBack:()=>stack.length>1,openPanel,
    cancelVisit:cancelAB,
    pause(){keys.clear();heldDuringTalk.clear();steering?.clear();},
    close(){rememberPanel();stop(true);sound();},
    target(target){
      if(!Object.hasOwn(data.targets,target))return;
      openPanel('map');
      show(target);
    },
    tour(){openPanel('map');enterAB();}
  });
  const initial=id||(location.hash==='#mine'?'mine':location.hash==='#notices'?'news':'');
  if(!initial&&!wantAB&&!lite&&!new URL(location.href).searchParams.has('meet')&&(window.openWelcome121||new URL(location.href).searchParams.get('story')==='welcome'))show('welcome121');
  else if(initial||wantAB||lite||classic)show(initial||'boot');
  else tablet.home();
  requestAnimationFrame(frame);
  if(new URL(location.href).searchParams.has('meet')&&!lite)stop();
  if(wantAB&&s.ab&&abUI)abUI.waitingRoom(dialog);
  if(lite){loading=false;paused=true;album.open();refreshEvents();return;}
  if(!wantAB&&!initial&&!classic)clearLabels=prepareTabletLabels117(()=>loading&&!camera&&!dialog.open,
    labelFor('map')+'　'+L.name()+' ▾'+' · A 1F');
  try{camera=await (await import('./view.mjs')).view(canvas,s,j,steering.orbit,npcDirector,npcCast,arrival.stage);}
  catch(err){
    clearLabels?.();
    console.error(err);
    unavailable(err.code==='CAMPUS_MODEL'?'pack':/webgl.*context/i.test(err.message)?'webgl':'render');return;
  }
  settleJournal(s,j);orientOnMat();
  if(s.terrain){
    navigation=router(data,boundary.graph(s.terrain.graph),privateEntrance);
    tag=''; // Replan any saved marker against the updated walkable areas.
  }
  navigation??=router(data,boundary.graph(data.nav),privateEntrance);
  npcDirector?.setPlanner(navigation.guides);
  npcDirector?.loadLife(account.id());
  try{npcDirector?.restoreFromStorage();}catch(error){console.warn('Using default campus guides',error.message);}
  loading=false;refreshEvents();
  warmWalkMask(s.grids.campus,data.scenes.campus.w,data.scenes.campus.h);
  if(!abUI||!canEnterAB())cancelAB();
  else if(wantAB){
    if(s.ab.ready)abUI.readyRoom();
    wantAB=false;enterAB();
  }
  camera.regions.complete.then(ok=>ok&&prepareOffline()).then(ok=>{ready=ok;}).catch(()=>{});
}
start().catch(e=>{console.error(e);head.textContent=L.t('ui.state.packError');arrival.fail('pack');});
