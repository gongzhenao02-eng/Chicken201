'use strict';
// First-open attribution. DOM variants are temporary diagnostic styles in a
// disposable tab; never use the modified pages as a timing acceptance test.
const {allocate,boot,observeGame,write,metrics,delay,diagnostics}=require('./session.cjs');
const {drive}=require('./drive.cjs');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
function install(style){
  if(style){
    const s=document.createElement('style');
    s.textContent=style;document.head.append(s);
  }
  const pending=window.layout105={cost:[],events:[],loaf:[],frames:[]};
  let prev=performance.now();
  function tick(){
    const t=performance.now();pending.frames.push([t,t-prev]);prev=t;requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  const capture=(proto,key,kind='value')=>{
    const descriptor=Object.getOwnPropertyDescriptor(proto,key);
    const raw=descriptor?.[kind];
    if(!raw||!descriptor.configurable)return;
    const method=function(...args){
      const t=performance.now();
      try{return raw.apply(this,args)}
      finally{
        const ms=performance.now()-t;
        if(ms>=.5){
          const id=this.id||this.dataset?.page||this.tagName||'';
          pending.cost.push({key,kind,t,ms,id,stack:new Error().stack.split('\n').slice(2,6)});
        }
      }
    };
    Object.defineProperty(proto,key,{...descriptor,[kind]:method});
  };
  for(const k of ['getBoundingClientRect','getClientRects','scrollIntoView'])capture(Element.prototype,k);
  for(const k of ['scrollTop','scrollLeft']){
    capture(Element.prototype,k,'get');capture(Element.prototype,k,'set');
  }
  for(const k of ['scrollHeight','scrollWidth','clientHeight','clientWidth'])capture(Element.prototype,k,'get');
  for(const k of ['offsetWidth','offsetHeight','innerText'])capture(HTMLElement.prototype,k,'get');
  capture(HTMLElement.prototype,'focus');
  capture(HTMLDialogElement.prototype,'show');
  for(const k of ['getContext','toDataURL'])capture(HTMLCanvasElement.prototype,k);
  for(const k of ['drawImage','putImageData','fillText','measureText'])capture(CanvasRenderingContext2D.prototype,k);
  if(PerformanceObserver.supportedEntryTypes.includes('event')){
    new PerformanceObserver(list=>{
      for(const e of list.getEntries())pending.events.push([e.name,e.startTime,e.processingStart,e.processingEnd,e.duration]);
    }).observe({type:'event',durationThreshold:16});
  }
  if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
    new PerformanceObserver(list=>{
      for(const e of list.getEntries())pending.loaf.push({t:e.startTime,ms:e.duration,
        scripts:e.scripts.map(s=>[s.sourceFunctionName,s.sourceURL?.split('/').at(-1),s.duration,s.forcedStyleAndLayoutDuration])});
    }).observe({type:'long-animation-frame'});
  }
}
const options={
  plain:'',
  clearGlass:'#tablet::before,#tablet *,#tablet *:before,#tablet *:after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
  baseGlass:'#tablet::before{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
  layer:'#tablet .device{will-change:transform}#tablet::before{will-change:opacity}',
  noMove:'#tablet,#tablet *,#tablet::before{transition:none!important;animation:none!important}',
  steady:'#tablet .device{transition:none!important}',
  flat:'#tablet,#tablet *,#tablet::before,#tablet *:before,#tablet *:after{background-image:none!important;box-shadow:none!important;filter:none!important;backdrop-filter:none!important;border-radius:0!important}',
  noShadow:'#tablet *,#tablet:before,#tablet *:before,#tablet *:after{box-shadow:none!important;text-shadow:none!important}',
  frames:'#tablet .os-window{will-change:transform}',
  noSwing:'#tablet:not(.raised) .device{transform:translate(var(--offsetX),115vh) rotate(var(--rotation)) rotateX(var(--tilt))!important}',
  noTurn:'#tablet:not(.raised) .device{transform:translate(var(--offsetX),115vh) rotate(var(--rotation)) rotateX(var(--tilt)) scale(.96)!important}',
  noScale:'#tablet:not(.raised) .device{transform:translate(var(--offsetX),115vh) rotate(1.5deg)!important}',
  noBlur:'#tablet::before{backdrop-filter:none!important}#tablet .os-dock{backdrop-filter:none!important}',
  noHome:'#tablet.in-app .os-home{display:none!important}',
  roundWhole:'#tablet .glass,#tablet .device,#tablet .device:before{corner-shape:round!important}#tablet:not(.raised) .device{transform:translate(var(--offsetX),115vh) rotate(var(--rotation)) rotateX(var(--tilt))!important}',
  roundOnly:'#tablet .device,#tablet .device:before{corner-shape:round!important}',
  paintOnly:'#tablet .device{contain:layout style}#tablet .glass,#tablet .os-window{contain:layout style paint}',
  plainDock:'#tablet .os-dock{backdrop-filter:none!important}',
  noRim:'#tablet .device,#tablet .device::before,#tablet .front-lens,#tablet .device:after{background:#151719!important;box-shadow:none!important}',
  scope:'#tablet .os-content{contain:paint layout style}',
  clipShadow:'#tablet .device{box-shadow:none!important}',
  roundDevice:'#tablet .device,#tablet .device::before,#tablet .glass{corner-shape:round!important}',
  roundGlass:'#tablet .glass{corner-shape:round!important}',
  roundMotion:'#tablet .device,#tablet .device::before,#tablet .glass{corner-shape:round!important}#tablet .os-window,#tablet .device{will-change:transform}',
  steadyHome:'#tablet .os-home{transition:none!important}',
  hideHome:'#tablet.in-app .os-home{visibility:hidden!important}',
  steadyBackdrop:'#tablet::before{transition:none!important}',
  uiSimple:'#tablet dialog[data-page] *{border-radius:0!important;box-shadow:none!important}',
  tight:'#tablet *:not(.device):not(.glass){border-radius:0!important}',
  noRounding:'#tablet *,#tablet:before,#tablet *:before,#tablet *:after{border-radius:0!important}',
  warm:'',
  warmDom:'',
  noGrad:'#tablet *,#tablet:before,#tablet *:before,#tablet *:after{background-image:none!important}',
  skipRows:'#tablet dialog[data-page=map] article>.row{display:none!important}',
  lazyRows:'#tablet dialog[data-page=map] article>.row{content-visibility:auto;contain-intrinsic-size:auto 44px}',
  noArticle:'#tablet dialog[data-page=map] article{display:none!important}',
  noCanvas:'#tablet dialog[data-page=map] canvas{display:none!important}',
  font:'#tablet dialog[data-page=map] *,#tablet dialog[data-page=map] *::before{font-family:Arial,sans-serif!important}',
  direct:'#tablet,#tablet dialog[data-page] *,#tablet dialog[data-page] *::before{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei UI",system-ui,sans-serif!important}',
  ui:'#tablet {font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei UI",system-ui,sans-serif!important}',
  lazy:'#tablet dialog[data-page=map] article>.row{content-visibility:auto;contain-intrinsic-size:auto 22px}',
  clip:'#tablet .os-content{contain:strict}',
  tasks:'dialog[data-page] .campus-card>i{background:#e7eaf1!important;overflow:hidden}dialog[data-page] .campus-card>i::before{content:"";display:block;height:100%;width:var(--progress);background:var(--blue)}'
};
async function candidate(site,out,mode,round){
  const s=await allocate(site),{p,info}=s,d=drive(p);
  try{
    assert(Object.hasOwn(options,mode),mode);
    const start=await boot(s,{query:'',dwell:Number(process.env.DKU_READ_BOOT)||0});
    await observeGame(p);
    await delay(2200);
    if(mode==='warm'||mode==='warmDom'){
      const warm=await p.evaluate(dom=>{
        const t=performance.now(),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
        const base=document.createElement('section');
        base.style.cssText='visibility:hidden;position:fixed;top:0;left:0;contain:strict;width:600px;height:1px;overflow:hidden';
        const text='校园地图 进入图书馆 宿舍 选择地点后会生成步行路线 位置 加载更多  › ↗ AB1087 / IB1046 · 0.5 km';
        const faces=['-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif','-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif','system-ui,sans-serif'];
        for(const font of faces)for(const [w,h] of [[400,13],[500,14],[600,16],[400,14],[650,20],[650,14],[400,11.84]]){
          const f=w+' '+h+'px '+font;
          if(!dom){ctx.font=f;ctx.measureText(text)}
          else{const node=document.createElement('span');node.textContent=text;node.style.font=f;base.append(node)}
        }
        if(dom){document.body.append(base);base.offsetHeight;base.remove()}
        return performance.now()-t;
      },mode==='warmDom');
      console.log(mode,'warmup',warm);await delay(150);
    }
    await p.evaluate(install,options[mode]);
    if(process.env.DKU_SETTLE_MS)await delay(Math.max(Number(process.env.DKU_SETTLE_MS)-2200,0));
    const read=async()=>({metrics:await metrics(s),t:await p.evaluate(()=>performance.now())});
    const actions=[];
    const tap=async(key,fn)=>{
      const before=await read();
      await fn();await d.raf(4);
      if(process.env.DKU_SPACED)await delay(Number(process.env.DKU_SPACED));
      const after=await read();
      const state=await p.evaluate(t=>{
        const b=document.querySelector('dialog[open]'),m=bench104.ui.find(e=>e.start>=t);
        return {page:b?.dataset.page,m,focus:document.hasFocus(),
          rows:b?.querySelectorAll('article>.row').length,height:b?.querySelector('article')?.scrollHeight,
          worst:Math.max(...layout105.frames.filter(r=>r[0]>t).map(r=>r[1])),costs:layout105.cost.filter(e=>e.t>=t)};
      },before.t);
      const sum=k=>(after.metrics[k]-before.metrics[k])*1000;
      actions.push({key,before,after,state});
      console.log(mode,round,key,'two',state.m?.two?.toFixed(1),'max',state.worst?.toFixed(1),'layout',sum('LayoutDuration').toFixed(2),
         'style',sum('RecalcStyleDuration').toFixed(2),'JS',sum('ScriptDuration').toFixed(2),
         state.costs.slice(0,7).map(v=>v.key+':'+v.ms.toFixed(1)).join(' '));
    };
    for(let i=0;i<2;i++){
      await tap('map',()=>d.press('KeyM'));
      await tap('tasks',()=>d.dest('tasks'));
      await tap('today',()=>d.dest('today'));
      await d.close();await delay(400);
    }
    const raw=await p.evaluate(()=>({layout:layout105,visibility:bench104.visibility}));
    write(path.join(out,mode+'-'+round+'.json.gz'),{info,start,actions,...raw});
    assert(!info.errors.length&&!info.crashes.length);
    assert(actions.every(q=>q.state.page===q.key));
  }catch(e){await diagnostics(p,path.join(out,'failure-'+mode));throw e}
  finally{await s.close()}
}
(async()=>{
  const [site,out,modes='plain',rounds='1']=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  for(let round=0;round<+rounds;round++)for(const mode of modes.split(','))await candidate(site,out,mode,round);
})().catch(e=>{console.error(e);process.exitCode=1});
