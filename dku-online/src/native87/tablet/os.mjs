import {AppRegistry,settings,chinese,label} from './registry.mjs';
import {preferences} from './preferences.mjs';
import {icon} from './icons.mjs';
import {TabletShell,TabletController} from './shell.mjs';

const routes=AppRegistry.flatMap(app=>app.tabs.map((tab,index)=>({app,tab,index})));
const findScreen=screen=>routes.find(r=>r.tab.screen===screen);
const findPanel=panel=>routes.find(r=>r.tab.panel===panel);

// The world owns all movement, saves, permissions and native panel rendering.
function WorldBridge(world){
  let lastDraw=-Infinity;
  return {
    enter(tab){world.openPanel(tab.panel);},
    visit(link){
      if(link.hasAttribute('data-ab-visit'))world.tour();
      else world.target(new URL(link.href).searchParams.get('target'));
    },
    draw(now,busy){
      if(!busy && now-lastDraw<1000/settings.coveredFps)return false;
      lastDraw=now;
      return true;
    }
  };
}

function AppContainer(host,world,bridge,actions){
  // Keep each app's document alive, including its modal stack, inputs and scroll.
  const frames=new Map();
  host.append(world.dialog);
  let current;
  function attach(frame,tab){
    const doc=frame.contentDocument;
    if(!doc)return;
    if(!tab.screen&&!tab.live){
      const style=doc.createElement('link');
      style.rel='stylesheet';
      style.href=new URL('apps.css',import.meta.url);
      doc.head.append(style);
      doc.documentElement.dataset.tablet='original';
    }
    doc.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&!event.defaultPrevented&&!doc.querySelector('dialog[open],[aria-modal=true]:not([hidden])')){
        event.preventDefault();
        actions.home();
      }
    });
    doc.addEventListener('click',event=>{
      const link=event.target.closest('a[href]');
      if(!link||event.defaultPrevented||event.ctrlKey||event.metaKey)return;
      const url=new URL(link.href);
      if(url.origin===location.origin&&url.pathname.endsWith('/hub/index.html')&&url.hash){
        event.preventDefault();
        actions.services(url.hash.slice(1));
      }else if(url.origin===location.origin&&url.pathname.endsWith('/native/community.html')){
        event.preventDefault();
        actions.navigate(findScreen(url.searchParams.get('app'))||findScreen('home'));
      }else if(link.matches('[data-campus-place],[data-ab-visit]')){
        event.preventDefault();
        bridge.visit(link);
      }else if(link.matches('.home-link,.campus-back')||link.href===new URL('../',location.href).href){
        event.preventDefault();
        actions.home();
      }else if(url.origin===location.origin&&(url.pathname.replace(/index\.html$/,'')===new URL('./',location.href).pathname||url.pathname.endsWith('/walk.html')&&world.live())){
        event.preventDefault();
        if(url.searchParams.has('target'))world.target(url.searchParams.get('target'));
        else actions.close();
      }
    },true);
    if(current===frame)resumeFrame(frame);
  }
  function resumeFrame(frame){
    frame.dataset.live=String(world.live());
    if(frame.contentDocument?.defaultView?.DKU112?.scope==='community')
      frame.contentDocument.defaultView.dispatchEvent(new CustomEvent('campus-language',{detail:document.documentElement.lang}));
    frame.contentWindow?.dispatchEvent(new Event('tablet-resume'));
  }
  function show(tab){
    if(tab&&current&&current===frames.get(tab))return;
    if(current){
      current.inert=true;
      current.style.visibility='hidden';
      current.contentWindow?.dispatchEvent(new Event('tablet-pause'));
    }
    current=null;
    if(!tab)return;
    if(tab.panel){
      current=world.dialog;
      if(current.parentNode!==host){
        const visible=current.open;
        if(visible)current.close();
        host.append(current);
        if(visible)current.show();
      }
    }else{
      if(!frames.has(tab)){
        const frame=document.createElement('iframe');
        frame.title=label(tab.name);
        frame.addEventListener('load',()=>attach(frame,tab));
        frame.src=tab.url || './community.html?app='+encodeURIComponent(tab.screen);
        host.append(frame);
        frames.set(tab,frame);
      }
      current=frames.get(tab);
    }
    current.inert=false;
    current.style.visibility='visible';
    resumeFrame(current);
  }
  function preview(){
    const doc=current?.contentDocument;
    const root=doc||current;
    const selection=(doc||document).getSelection()?.toString().trim();
    const heading=root?.querySelector('dialog[open] h2, dialog[open] h1, .map-detail-panel:not([hidden]) h2, .project-name strong, .cal-side h3')
      ||root?.querySelector('h1');
    return selection||heading?.textContent.trim();
  }
  function syncConnection(){
    if(current?.contentWindow&&current.dataset.live!==String(world.live()))resumeFrame(current);
  }
  return {show,preview,syncConnection, busy:tab=>!!frames.get(tab)?.contentDocument?.querySelector('dialog[open] form'),owns:win=>current?.contentWindow===win};
}

export function TabletOS(world){
  const {shell,wake}=TabletShell();
  window.addEventListener('keydown',e=>{if(e.key==='Tab')shell.classList.add('keyboard');});
  shell.addEventListener('pointerdown',()=>shell.classList.remove('keyboard'),true);
  const controller=TabletController(shell,wake,world.pause);
  const bridge=WorldBridge(world);
  const get=selector=>shell.querySelector(selector);
  const status=get('.os-network'),reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const homeScreen=get('.os-home'),appWindow=get('.os-window');
  const container=AppContainer(get('.os-content'),world,bridge,{home,close:world.close,navigate:launch,services});
  const last=new Map();
  let active,origin,launching=false;
  function resume(app){
    const button=get('.shortcut[data-launch="'+app.id+'"]');
    launch(last.get(app)||{app,tab:app.tabs[0],index:0},active?null:button);
  }
  const prefs=preferences(shell,{launch:open,resume,live:world.live});
  const sheet=get('.os-sheet'),share=get('.os-share'),text=sheet.querySelector('textarea');
  function dismissShare(){
    sheet.hidden=true;
    text.value='';
    share.setAttribute('aria-expanded','false');
  }
  share.onpointerdown=e=>e.preventDefault();
  share.onclick=()=>{
    if(!sheet.hidden)return dismissShare();
    const title=container.preview()||label(active.tab.name);
    text.value=(title===label(active.app.name)?title:title+' · '+label(active.app.name)).slice(0,500);
    sheet.querySelector('p').textContent=label('Review your draft in the destination app.');
    sheet.hidden=false;
    share.setAttribute('aria-expanded','true');
    for(const button of sheet.querySelectorAll('button'))button.hidden=button.dataset.receive===active.app.id;
    text.focus();
  };
  get('.os-copy').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(text.value);
      sheet.querySelector('p').textContent=label('Copied. Paste in any app.');
    }catch{
      text.select();
      sheet.querySelector('p').textContent=label('Use your copy shortcut to copy the selected text.');
    }
  };
  for(const app of AppRegistry.filter(app=>app.receive)){
    const button=document.createElement('button');
    button.className='os-button';
    button.dataset.receive=app.id;
    button.innerHTML=icon(app.id)+'<span>'+label(app.receive)+'</span>';
    button.onclick=()=>{
      const shared=text.value.trim();
      if(!shared)return text.focus();
      if(container.busy(app.tabs[0])){
        sheet.querySelector('p').textContent=chinese()?'请先完成「'+label(app.name)+'」中的草稿。':'Finish your open draft in '+app.name+' first.';
        return;
      }
      const limit={projects:100,calendar:90,events:80}[app.id]||500;
      if(shared.length>limit){
        sheet.querySelector('p').textContent=chinese()?'「'+label(app.name)+'」最多可填写 '+limit+' 个字符。请缩短内容。':app.name+' accepts up to '+limit+' characters. Shorten this text first.';
        text.focus();return;
      }
      dismissShare();
      deliver(findScreen(app.tabs[0].screen),{shared});
    };
    get('.os-receivers').append(button);
  }
  shell.addEventListener('pointerdown',e=>{
    if(!sheet.hidden&&!sheet.contains(e.target)&&!share.contains(e.target))dismissShare();
  },true);
  window.addEventListener('blur',dismissShare);
  function home(){
    world.cancelVisit?.();
    homeScreen.style.removeProperty('transition');
    controller.set(true);
    dismissShare();
    prefs.update(null);
    active=null;
    container.show(null);
    shell.classList.remove('in-app');
    appWindow.hidden=true;
    homeScreen.inert=false;
    (origin?.isConnected?origin:get('.shortcut')).focus({preventScroll:true});
    badges();
  }
  let badgeDirty=true;
  window.addEventListener('storage',e=>{
    if(e.key!==null&&e.key!=='dku-social-v3')return;
    badgeDirty=true;
    if(controller.open&&!active)badges();
  });
  shell.addEventListener('dock-change',()=>{badgeDirty=true;});
  function badges(){
    if(!badgeDirty)return;
    badgeDirty=false;
    let count=0;
    try{
      const data=JSON.parse(localStorage.getItem('dku-social-v3')||'{}');
      count=Object.values(data.unread||{}).filter(Boolean).length;
    }catch{}
    for(const button of shell.querySelectorAll('[data-launch=messages]')){
      if(count)button.dataset.unread=count;
      else delete button.dataset.unread;
    }
  }
  function present(route,source){
    dismissShare();
    const {app,tab,index}=route;
    // A shortcut from the campus raises an already opaque app. Do not
    // animate the wallpaper, icons and blurred dock *behind* that app.
    // Normal launches from home (and returning home) retain the animation.
    if(!source&&!controller.open)homeScreen.style.transition='none';
    else homeScreen.style.removeProperty('transition');
    controller.set(true);
    last.set(app,route);
    active=route;
    homeScreen.inert=true;
    appWindow.hidden=false;
    appWindow.dataset.app=app.id;
    appWindow.classList.toggle('split-settings',!!app.preferences);
    get('.os-title').innerHTML=icon(app.id)+'<span>'+label(app.name)+'</span><svg width="13" viewBox="0 0 16 10" fill="none" stroke="currentColor" stroke-width="2"><path d="m2 2 6 6 6-6"/></svg>';
    get('.os-title').title=label('Switch app');
    get('.os-mode').textContent=tab.screen?label('Local demo'):'';
    const tabs=get('.os-tabs');
    tabs.replaceChildren();
    if(app.tabs.length>1)app.tabs.forEach((item,i)=>{
      if(item.live&&!world.live())return;
      const button=document.createElement('button');
      button.className='os-button';
      button.textContent=label(item.name);
      button.setAttribute('aria-pressed',String(index===i));
      button.onclick=()=>launch({app,tab:item,index:i});
      tabs.append(button);
    });
    prefs.update(app);
    if(!app.preferences&&app.tabs.length>1)tabs.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
    if(source&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
      const box=source.querySelector('.os-icon').getBoundingClientRect();
      const bounds=appWindow.getBoundingClientRect();
      appWindow.style.transformOrigin=`${box.x+box.width/2-bounds.x}px ${box.y+box.height/2-bounds.y}px`;
      const from={transform:'scale(.15)',opacity:.25},to={transform:'scale(1)',opacity:1};
      // Animating a full-size rounded clip can rerasterise every child
      // of the app on Windows. Keep the same origin, scale, fade, easing
      // and final tablet corners using compositor-friendly keyframes.
      if(!/Windows/i.test(navigator.userAgent)||matchMedia('(pointer: coarse)').matches){
        from.borderRadius='60px';to.borderRadius='0';
      }
      appWindow.animate([from,to],{duration:parseFloat(settings.expand),easing:'cubic-bezier(.2,.78,.25,1)'});
    }
    shell.classList.add('in-app');
    container.show(tab);
    get('.os-back').focus({preventScroll:true});
  }
  function launch(route,source){
    if(!route)return;
    world.cancelVisit?.();
    if(source)origin=source;
    present(route,source);
    if(route.tab.panel){
      launching=true;
      try{bridge.enter(route.tab);}finally{launching=false;}
    }
  }
  function native(panel){
    if(launching)return;
    if(active?.tab.panel&&controller.open)return;
    const route=findPanel(panel)||findPanel('map');
    present(route);
  }
  function open(id,index=0){
    launch(routes.find(r=>r.app.id===id&&r.index===index));
  }
  shell.addEventListener('click',e=>{
    const button=e.target.closest('[data-launch]');
    if(!button)return;
    const app=AppRegistry.find(a=>a.id===button.dataset.launch);
    launch(last.get(app)||{app,tab:app.tabs[0],index:0},button);
  });
  // Only the foreground, same-origin community document can request navigation.
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin||!container.owns(event.source)||!controller.open)return;
    const {screen,context={}}=event.data||{};
    if(event.data?.type!=='dku:navigate'||!context)return;
    if(screen==='rooms'&&/^lib-(?:\d+|open-tables)$/.test(context.room))return services('rooms?id='+context.room);
    if(screen==='journal'&&/^\d{4}-\d\d-\d\d$/.test(context.date)){
      return context.guest===true?services('events?day='+context.date+'&view=mine'):journal('agenda/'+context.date);
    }
    const route=screen&&findScreen(screen);
    if(route)deliver(route,context);
  });
  function deliver(route,context){
    launch(route);
    const target=get('.os-content iframe:not([inert])');
    const send=()=>{if(container.owns(target.contentWindow))target.contentWindow.postMessage({type:'dku:context',context},location.origin);};
    if(target.contentWindow.location.pathname.endsWith('/community.html')&&target.contentDocument?.querySelector('#main>*'))send();
    else target.addEventListener('load',send,{once:true});
  }
  function services(path){
    const section=path.split('?')[0];
    const route=routes.find(r=>r.tab.url?.endsWith('#'+section));
    if(route)visitDocument(route,path);
  }
  function journal(path){
    if(world.live())visitDocument(routes.find(r=>r.tab.live),path);
  }
  function visitDocument(route,path){
    launch(route);
    const frame=get('.os-content iframe:not([inert])');
    const visit=()=>{frame.contentWindow.location.hash=path;};
    if(frame.contentWindow.location.pathname.endsWith('/index.html'))visit();
    else frame.addEventListener('load',visit,{once:true});
  }
  function escape(){
    if(!sheet.hidden){dismissShare();share.focus();return;}
    if(prefs.back())return;
    if(!active)world.close();
    else if(active.tab.panel&&world.canBack())world.back();
    else home();
  }
  get('.put-away').onclick=world.close;
  get('.os-back').onclick=home;
  get('.home-indicator').onclick=()=>active?home():world.close();
  wake.onclick=home;
  return {
    home,open,native,escape,journal,services,syncConnection:container.syncConnection,
    hide(){dismissShare();prefs.update(null);container.show(null);controller.set(false);},
    get openNow(){return controller.open;},
    draw(now,busy,pace){
      if(!bridge.draw(now,busy))return false;
      // A small live status indicator lets the Windows compositor update
      // the glass at the existing 5 Hz tablet cadence. Keep the much more
      // expensive WebGL backdrop frozen. No extra timer or animation loop.
      if(pace&&!busy)status.style.opacity=reduceMotion.matches?'':String(.94+.06*Math.cos(now*.0021));
      return true;
    }
  };
}
