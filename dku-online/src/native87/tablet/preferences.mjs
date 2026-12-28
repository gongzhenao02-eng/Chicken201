import {AppRegistry,localize,label} from './registry.mjs';
import {icon} from './icons.mjs';
import {dockState,togglePin} from './shell.mjs';

const alphabetical=[...AppRegistry].sort((a,b)=>a.name.localeCompare(b.name));

export function preferences(shell,{launch,resume,live}){
  const get=s=>shell.querySelector(s);
  const side=get('.preferences'), search=side.querySelector('input');
  const detail=get('.app-preferences'),content=get('.os-content');
  const switcher=get('.os-switcher'),title=get('.os-title');
  let selected;
  function dismiss(){
    switcher.hidden=true;
    title.setAttribute('aria-expanded','false');
  }
  function hideDetail(){
    selected=null;
    detail.hidden=true;
    content.inert=false;
    content.hidden=false;
    side.querySelectorAll('[aria-current]').forEach(node=>node.removeAttribute('aria-current'));
  }
  function back(){
    if(!switcher.hidden){dismiss();title.focus();return true;}
    if(!selected)return false;
    const app=selected;
    hideDetail();
    side.querySelector('[data-app="'+app.id+'"]')?.focus();
    return true;
  }
  function describe(app){
    hideDetail();
    selected=app;
    content.inert=true;
    content.hidden=true;
    detail.hidden=false;
    const {pinned,full}=dockState(app);
    const tabs=app.tabs.map((tab,i)=>tab.live&&!live()?'':`<button class="os-button" data-section="${i}">${tab.name}<span>›</span></button>`).join('');
    detail.innerHTML=`<button class="os-button detail-back">‹ Settings</button>
      <div class="app-heading">${icon(app.id)}<h2>${app.name}</h2><button class="os-button open-app">Open</button></div>
      <h3>Home Screen</h3>
      <button class="os-button pin-control" role="switch" aria-checked="${!!pinned}" ${app.dockOnly||(!pinned&&full)?'disabled':''}>Show in Dock<span></span></button>
      <p role="status">${app.dockOnly?'Always available in the Dock.':!pinned&&full?'Remove another app to make room in the Dock.':''}</p>
      ${app.tabs.length>1?'<h3>Open directly</h3><div class="section-list">'+tabs+'</div>':''}`;
    localize(detail);
    side.querySelector('[data-app="'+app.id+'"]').setAttribute('aria-current','page');
    detail.querySelector('.detail-back').focus({preventScroll:true});
    detail.querySelector('.open-app').onclick=()=>resume(app);
    detail.querySelector('.detail-back').onclick=back;
    detail.querySelector('.pin-control').onclick=()=>{
      togglePin(shell,app);describe(app);
      detail.querySelector('.pin-control').focus();
    };
    for(const btn of detail.querySelectorAll('[data-section]'))btn.onclick=()=>launch(app.id,Number(btn.dataset.section));
  }
  function item(app,select){
    const button=document.createElement('button');
    button.className='os-button';
    button.dataset.app=app.id;
    button.setAttribute('aria-label',app.name);
    button.dataset.keywords=app.name;
    button.innerHTML=icon(app.id)+'<span>'+app.name+'</span>';
    button.onclick=()=>select(app);
    return button;
  }
  for(const app of alphabetical){
    side.querySelector('.app-list').append(item(app,describe));
    switcher.append(item(app,resume));
  }
  localize(side);localize(switcher);
  function filter(){
    const q=search.value.toLowerCase().trim();
    for(const btn of side.querySelectorAll('button')){
      btn.hidden=!((btn.getAttribute('aria-label')||btn.textContent)+' '+(btn.dataset.keywords||'')).toLowerCase().includes(q);
    }
    side.querySelector('h3').hidden=!side.querySelector('.app-list button:not([hidden])');
    side.querySelector('p').hidden=!!side.querySelector('button:not([hidden])');
  }
  search.oninput=filter;
  search.onkeydown=e=>{if(e.key==='Enter')side.querySelector('button:not([hidden])')?.click();};
  title.onclick=()=>{
    if(!switcher.hidden)return dismiss();
    title.setAttribute('aria-expanded','true');
    switcher.hidden=false;
    switcher.querySelector('button').focus({preventScroll:true});
  };
  shell.addEventListener('pointerdown',e=>{if(!switcher.contains(e.target)&&!title.contains(e.target))dismiss();},true);
  // Focus passes to a different browsing context when clicking a frame.
  window.addEventListener('blur',dismiss);
  function update(app){
    dismiss();
    hideDetail();
    const settings=!!app?.preferences;
    side.hidden=!settings;
    const tabs=get('.os-tabs');
    if(settings){
      side.querySelector('.preference-groups').append(tabs);
      tabs.querySelectorAll('button').forEach(btn=>{
        const tab=app.tabs.find(t=>label(t.name)===btn.textContent);
        btn.insertAdjacentHTML('afterbegin',icon(tab.icon));
        btn.dataset.keywords=tab.keywords||'';
      });
      filter();
    }else{
      search.value='';
      get('.os-toolbar').insertBefore(tabs,get('.os-mode'));
    }
  }
  return {back,update};
}
