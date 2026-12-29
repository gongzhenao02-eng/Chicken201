// Install before any feature-specific dictionaries. Only authored text is
// relabelled. Source ids, URLs, field values and stored records are left intact.
(()=>{
 'use strict';
 if(window.DKU112)return;
 const script=document.currentScript, scope=script.dataset.surface||'';
 const key='wj.lang',toEdition=code=>/^zh(?:-|$)/i.test(code)?'zh':'en';
 const selectCode=()=>{
  const engine=window.CampusLocale;
  if(engine?.state)return engine.state.lang;
  try{return localStorage.getItem(key)||navigator.language||'en';}catch{return navigator.language||'en';}
 };
 const content=new Map(),rules=new Map(),attrs=['aria-label','aria-description','aria-placeholder','title','alt','placeholder','data-tooltip'];
 const original=new WeakMap();
 const excluded='script,style,noscript,template,code,pre,svg:not([data-translate]),[contenteditable]:not([contenteditable=false]),[data-user-text],[data-no-i18n],[translate=no],.wj-gate,[data-locale112]';
 const mapFor=l=>{if(!content.has(l))content.set(l,new Map());return content.get(l);};
 const rulesFor=l=>{if(!rules.has(l))rules.set(l,[]);return rules.get(l);};
 let language=toEdition(selectCode()),fullCode=selectCode(),observing=false,scheduled=false;
 const native=scope==='native',lab=scope==='lab';
 function translate(s){
  if(typeof s!=='string'||!s.trim())return s;
  const d=mapFor(language),base=s.trim();
  let label=d.get(base);
  if(label==null)for(const fn of rulesFor(language)){
   const v=fn(base);
   if(typeof v==='string'&&v!==base){label=v;break;}
  }
  if(label==null||base===label)return s;
  return s.slice(0,s.indexOf(base))+label+s.slice(s.indexOf(base)+base.length);
 }
 function apply(node,name){
  const text=!name,el=text?node.parentElement:node;
  if(!el||el.closest(excluded)||!node.isConnected)return;
  // Translate author-supplied hints, never the user's typed text or default value.
  if(text&&el.tagName==='TEXTAREA')return;
  const raw=text?node.nodeValue:el.getAttribute(name);
  if(!raw||!raw.trim())return;
  let mem=original.get(node);
  const prev=mem?.[name],source=prev&&prev.out===raw?prev.source:raw;
  const value=translate(source);
  if(value===raw)return;
  if(!mem){mem=Object.create(null);original.set(node,mem);}
  mem[name]={source,out:value};
  if(text){
   // A translated option without an explicit value must keep its original form value.
   if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.value=el.textContent;
   node.nodeValue=value;
  }else el.setAttribute(name,value);
 }
 function visit(node){
  if(node.nodeType===3){apply(node,'');return;}
  if(node.nodeType!==1||node.matches(excluded))return;
  for(const a of attrs)if(node.hasAttribute(a))apply(node,a);
  for(let child=node.firstChild;child;child=child.nextSibling)visit(child);
 }
 function refresh(){
  if(!observing||scheduled)return;
  scheduled=true;queueMicrotask(()=>{scheduled=false;visit(document.documentElement);});
 }
 function monitor(){
  if(observing||scope==='hub'||scope==='native')return;
  observing=true;
  const roots=new Set();
  const obs=new MutationObserver(list=>{
   for(const m of list){
    if(m.type==='attributes'){apply(m.target,m.attributeName);continue;}
    if(m.type==='characterData')roots.add(m.target);
    else for(const n of m.addedNodes)roots.add(n);
   }
   for(const n of roots)if(n.isConnected&&!roots.has(n.parentNode))visit(n);
   roots.clear();
  });
  obs.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
 }
 function update(code){
  const old=language;fullCode=code;language=toEdition(code);
  if(!window.CampusLocale?.state){
   document.documentElement.lang=language==='zh'?'zh-CN':'en';
   document.documentElement.dataset.language=language;
  }
  for(const btn of document.querySelectorAll('button[data-locale112]')){
   btn.textContent=language==='en'?'中文':'English';
   btn.lang=language==='en'?'zh-CN':'en';
   btn.title=language==='en'?'切换至简体中文':'Switch to English';
   btn.setAttribute('aria-label',btn.title);
  }
  if(old!==language){
   refresh();
   window.dispatchEvent(new CustomEvent('dku112-change',{detail:language}));
  }
 }
 function choose(code,settings={}){
  if(!['zh','en'].includes(code))return;
  const engine=window.CampusLocale;
  if(engine?.choose){engine.choose(code);return;}
  try{localStorage.setItem(key,code);}catch{}
  if(settings.reload===false||lab||scope==='community'){
   try{
    const uri=new URL(location.href);
    if(uri.searchParams.has('lang')){uri.searchParams.delete('lang');history.replaceState(history.state,'',uri.href);}
   }catch{}
  }
  update(code);
  if(settings.reload!==false&&!lab&&scope!=='community'){
   // In storage-restricted contexts the query is a single-use fallback.
   const url=new URL(location.href);
   let saved=false;try{saved=localStorage.getItem(key)===code;}catch{}
   if(!saved){url.searchParams.set('lang',code);location.replace(url.href);}
   else if(url.searchParams.has('lang')){
    url.searchParams.delete('lang');location.replace(url.href);
   }else location.reload();
  }
 }
 function register(entries,lang='en'){
  const d=mapFor(lang);
  for(const [key,val] of entries instanceof Map||Array.isArray(entries)?entries:Object.entries(entries))
   if(typeof val==='string'&&key?.trim())d.set(key.trim(),val);
  monitor();refresh();
 }
 function rule(fn,lang='en'){
  rulesFor(lang).push(fn);monitor();refresh();
 }
 window.DKU112={choose,register,rule,translate,refresh,get lang(){return language;},get code(){return fullCode;},scope};
 const param=new URL(location.href).searchParams.get('lang');
 if(['en','zh'].includes(param)&&!window.CampusLocale?.state){
  try{localStorage.setItem(key,param);}catch{}
  update(param);
 }
 window.addEventListener('campus-language',e=>update(e.detail));
 window.addEventListener('pageshow',e=>{if(e.persisted&&!window.CampusLocale?.state)update(selectCode());});
 function setup(){
  if(['hub','market','lab','community'].includes(scope)&&!document.querySelector('[data-locale112]')){
   const b=document.createElement('button');
   b.type='button';b.dataset.locale112=scope;
   b.onclick=()=>choose(language==='en'?'zh':'en');
   const slot=lab?document.querySelector('.header-actions'):null;
   if(slot)slot.prepend(b);else document.body.append(b);
  }
  update(window.CampusLocale?.state?.lang||fullCode);refresh();
 }
 update(fullCode);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})();
