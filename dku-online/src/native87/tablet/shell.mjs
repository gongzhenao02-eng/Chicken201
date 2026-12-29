import {AppRegistry, settings, chinese, localize, label} from './registry.mjs';
import {icon} from './icons.mjs';

function shortcut(app, dock=false) {
  return `<button class="os-button shortcut" data-launch="${app.id}" aria-label="${app.name}" title="${app.name}">
    ${icon(app.id)}${dock?'':`<span>${app.name}</span>`}
  </button>`;
}
function AppLauncher(){
  return `<div class="launcher" aria-label="Applications">${AppRegistry.filter(a=>!a.dockOnly).map(a=>shortcut(a)).join('')}</div>`;
}
const pins=AppRegistry.filter(a=>a.dock&&!a.dockOnly).sort((a,b)=>a.dock-b.dock).map(a=>a.id);
const key='dku.os.dock.v1';
try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(saved))pins.splice(0,pins.length,...[...new Set(saved)].filter(id=>AppRegistry.some(a=>a.id===id&&!a.dockOnly)).slice(0,6));
}catch{}
function Dock(){
  const items=[...pins.map(id=>AppRegistry.find(app=>app.id===id)),...AppRegistry.filter(a=>a.dockOnly)];
  return `<nav class="os-dock" aria-label="Dock">${items.map(a=>shortcut(a,true)).join('')}</nav>`;
}
export function dockState(app){
  return {pinned:app.dockOnly||pins.includes(app.id),full:pins.length>=6};
}
export function togglePin(shell,app){
  if(app.dockOnly)return;
  const index=pins.indexOf(app.id);
  if(index>=0)pins.splice(index,1);
  else if(pins.length<6)pins.push(app.id);
  try{localStorage.setItem(key,JSON.stringify(pins));}catch{}
  shell.querySelector('.os-dock').outerHTML=Dock();
  localize(shell.querySelector('.os-dock'));
  shell.dispatchEvent(new Event('dock-change'));
}

function StatusBar(shell){
  const clock = shell.querySelector('time');
  const date = shell.querySelector('.os-date');
  const network = shell.querySelector('.os-network');
  const format = options => new Intl.DateTimeFormat(chinese()?'zh-CN':'en-US',{timeZone:'Asia/Shanghai',...options});
  let timer;
  function configure(){
    clearTimeout(timer);
    const time = format({hour:'numeric',minute:'2-digit'});
    const day = format({weekday:'short',month:'short',day:'numeric'});
    const weekday = format({weekday:'short'});
    const number = format({day:'numeric'});
    function tick(){
      const now = new Date();
      clock.textContent=time.format(now);
      date.textContent=day.format(now);
      shell.querySelectorAll('[data-weekday]').forEach(el=>el.textContent=weekday.format(now).toUpperCase());
      shell.querySelectorAll('[data-date]').forEach(el=>el.textContent=number.format(now));
      timer=setTimeout(tick,60010-Date.now()%60000);
    }
    tick();
  }
  function connect(){
    network.classList.toggle('offline',!navigator.onLine);
    network.setAttribute('aria-label',label(navigator.onLine?'Network online':'Offline'));
    network.title=network.getAttribute('aria-label');
  }
  configure();
  shell.addEventListener('dock-change',configure);
  window.addEventListener('campus-language',configure);
  window.addEventListener('online',connect);
  window.addEventListener('offline',connect);
  connect();
}

export function TabletShell(){
  const css = document.createElement('link');
  css.rel='stylesheet';
  css.href=new URL('tablet.css',import.meta.url);
  const handset=document.createElement('link');
  handset.rel='stylesheet';
  handset.href=new URL('handset118.css',import.meta.url);
  document.head.append(css,handset);
  const shell=document.createElement('div');
  shell.id='tablet';
  shell.dir='ltr';
  shell.lang='en';
  shell.inert=true;
  for(const [key,value] of Object.entries(settings)) shell.style.setProperty('--'+key,value);
  shell.innerHTML=`
    <section class="device" aria-label="DKU OS" role="dialog" aria-modal="true">
      <div class="case-keys" aria-hidden="true"></div>
      <div class="front-lens" aria-hidden="true"></div>
      <div class="glass">
        <div class="status-bar">
          <time title="Kunshan time"></time><span class="os-date"></span>
          <span class="os-brand">DKU OS</span>
          <span class="os-network" role="img"><svg viewBox="0 0 20 16" width="18" fill="currentColor"><path d="M0 5Q10-4 20 5l-2.2 2.2Q10 .4 2.2 7.2Zm4 4q6-5.6 12 0l-2.2 2.2q-3.8-3.4-7.6 0Zm4 4q2-2 4 0l-2 2Z"/></svg></span>
          <button class="os-button put-away" data-semantic="start" title="Put away tablet (Esc)">Campus <svg width="14" viewBox="0 0 16 12"><path d="m2 3 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
        </div>
        <div class="os-home">${AppLauncher()}${Dock()}</div>
        <div class="os-window" hidden>
          <div class="os-toolbar">
            <button class="os-button os-back" aria-label="Home" title="Home (Esc)">
              <svg width="19" viewBox="0 0 20 20" fill="currentColor"><rect x="1" y="1" width="8" height="8" rx="2"/><rect x="11" y="1" width="8" height="8" rx="2"/><rect x="1" y="11" width="8" height="8" rx="2"/><rect x="11" y="11" width="8" height="8" rx="2"/></svg>
            </button>
            <button class="os-button os-previous" aria-label="Back" title="Back" hidden>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3 6 9l6 6"/></svg>
            </button>
            <button class="os-button os-title" aria-label="Switch application" aria-expanded="false"></button>
            <div class="os-tabs"></div>
            <span class="os-mode"></span>
            <button class="os-button os-share" aria-label="Share with another app" aria-expanded="false" title="Share with another app">
              <svg width="21" height="23" viewBox="0 0 24 26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V12a2 2 0 0 0-2-2h-2M12 16V2m-5 5 5-5 5 5"/></svg>
            </button>
          </div>
          <aside class="preferences" aria-label="Settings sidebar" hidden>
            <label><svg viewBox="0 0 24 24" width="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
            <input type="search" placeholder="Search settings and apps" aria-label="Search settings and apps"></label>
            <div class="preference-groups"></div>
            <h3>Apps</h3><div class="app-list"></div>
            <p hidden>No matches</p>
          </aside>
          <div class="os-content"></div>
          <section class="app-preferences" aria-label="App settings" hidden></section>
          <section class="os-sheet" aria-label="Share with another app" hidden>
            <h2>Share with another app</h2>
            <textarea maxlength="500" aria-label="Text to share"></textarea>
            <div class="os-receivers"></div>
            <button class="os-button os-copy" type="button">Copy text</button>
            <p aria-live="polite">Review your draft in the destination app.</p>
          </section>
          <nav class="os-switcher" aria-label="Switch application" hidden></nav>
        </div>
        <button class="os-button home-indicator" aria-label="Return home"></button>
      </div>
    </section>`;
  const wake=document.createElement('button');
  wake.id='os-wake';
  wake.title='Open tablet (Esc)';
  wake.innerHTML='<svg width="21" viewBox="0 0 24 20" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="1" y="1" width="22" height="18" rx="3"/><path d="M9 16h6"/></svg> DKU OS';
  document.body.append(shell,wake);
  const translate=()=>{shell.lang=chinese()?'zh-CN':'en';localize(shell);localize(wake);};
  translate();
  window.addEventListener('campus-language',translate);
  StatusBar(shell);
  return {shell,wake};
}

export function TabletController(shell,wake,onOpen){
  let open=false;
  function set(value){
    if(open===value)return;
    open=value;
    if(open)onOpen();
    shell.inert=!open;
    wake.hidden=open;
    shell.classList.toggle('raised',open);
    document.body.classList.toggle('using-tablet',open);
    // home() and present() both set the final keyboard target after updating
    // the shell. An intermediate focus here forced layout of the hidden app.
  }
  return {set,get open(){return open;}};
}
