'use strict';
// Time the normal path through the physical tablet separately from the burst
// case (wake + app + tab in one browser turn). Optional CSS masks are only
// used for diagnostics, never for reported release performance.
const {allocate,boot,observeGame,diagnostics,snapshot,write,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const mask={
  'normal':'',
  'signal':'#tablet.raised .os-network{animation:live105 2s steps(10,end) infinite alternate}@keyframes live105{from{opacity:.84}to{opacity:1}}',
  'tick6':'','tick10':'','tick15':'',
  'layer':'#world{will-change:transform;transform:translateZ(0)}',
  'held':'#world{will-change:filter;contain:paint}',
  'plain':'#world{filter:none!important}',
  'steady':'#tablet::before{transition:none!important}',
  'noBlur':'#tablet::before{backdrop-filter:none!important}',
  'noLift':'#tablet .device,#tablet,#tablet::before{transition:none!important}',
  'under':'#tablet{isolation:auto!important}#world{isolation:isolate}',
  'clear':'#tablet::before{backdrop-filter:none!important;transition:none!important}',
  'match':'#tablet.raised::before{opacity:.9999!important}',
  'paper':'#tablet .os-home{background-image:none!important}',
  'dock':'#tablet .os-dock,#tablet .os-dock::before{backdrop-filter:none!important;filter:none!important}',
  'home':'#tablet.in-app .os-home{transition:none!important}',
  'shapes':'#tablet .device,#tablet .device::before,#tablet .glass,#tablet .os-icon{corner-shape:round!important}',
  'icons':'#tablet .os-icon{visibility:hidden!important}',
  'blank':'#tablet .os-home{visibility:hidden!important}',
  'noApp':'','noRadii':'','fade':'','shape':'','fixedRadius':'',
  'clip':'','clipHome':'#tablet .os-home{transition:opacity var(--expand)!important;transform:none!important}',
  'clipFlat':'#tablet .os-home{transition:none!important}',
  'noRadiusHome':'#tablet .os-home{transition:opacity var(--expand)!important;transform:none!important}',
  'noRadiusFlat':'#tablet .os-home{transition:none!important}',
  'lift':'#tablet .os-home,#tablet .os-window{will-change:transform,opacity}',
  'fadeOnly':'#tablet .os-home{transition:opacity var(--expand)!important;transform:none!important}',
  'clipLayer':'#tablet .os-home,#tablet .os-window{will-change:transform,opacity}',
  'clipLite':'#tablet .os-icon{box-shadow:none!important}#tablet .os-dock{backdrop-filter:none!important}',
  'clipMask':'#tablet .os-home{visibility:visible}#tablet .os-window{contain:paint}',
  'flatMain':'#tablet .os-home{transition:opacity var(--expand)!important}#tablet.in-app .os-home{transform:none!important}',
  'simple':'#tablet .os-window,#tablet .os-window *{backdrop-filter:none!important;filter:none!important;box-shadow:none!important;text-shadow:none!important;border-radius:0!important}',
  'glass':'#tablet .glass,#tablet .device{border-radius:0!important;backdrop-filter:none!important}#tablet::before{backdrop-filter:none!important}',
  'none':'#tablet{visibility:hidden!important}',
};
function setup(){
  const state=window.reading105={frames:[],open:[],moves:[]};
  let t=performance.now();
  const tab=document.getElementById('tablet');
  function frame(){
    const n=performance.now();
    state.frames.push([n,n-t]);t=n;requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  new MutationObserver(()=>state.moves.push([performance.now(),tab.className])).observe(tab,{attributes:true,attributeFilter:['class']});
  for(const kind of ['transitionstart','transitionend','transitioncancel']){
    tab.addEventListener(kind,e=>{
      if(e.target===tab||e.target.classList?.contains('device'))
        state.moves.push([performance.now(),kind,e.propertyName,e.pseudoElement]);
    },true);
  }
  window.stamp105=k=>{mark104(k);state.open.push({k,t:performance.now()});};
}
function stats(m){
  const {frames,open}=m;
  const stats=[];
  for(let i=0;i+1<open.length;i++){
    const {k,t}=open[i],end=open[i+1].t;
    const f=frames.filter(([x,ms])=>x>t&&x-ms<=end);
    const delays=f.map(([x,ms])=>ms);
    // A long frame that crosses an input boundary is present in both
    // neighbouring rows. Do not sum per-stage counts.
    const row={k,first:f[0]?.[0]-t,two:f[1]?.[0]-t,peak:Math.max(0,...delays),slow:delays.filter(dt=>dt>50).length};
    console.log(k,...['first','two','peak','slow'].map(q=>Math.round(row[q])));
    stats.push(row);
  }
  return stats;
}
async function main(){
  const [site,out,flow='paced',mode='normal',cycles='2']=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  const gate=process.env.DKU_GATE;
  const session=await allocate(site,gate?{context:{serviceWorkers:'block'}}:{}),{p,info}=session,d=drive(p);
  try{
    assert(Object.hasOwn(mask,mode)||mode==='decode');
    if(gate){
      let source=fs.readFileSync(path.join(site,'native/view.mjs'),'utf8');
      function sub(a,b){assert.equal(source.split(a).length,2);source=source.replace(a,b)}
      if(gate==='noLink')sub('if(!requestedExterior&&!safe','if(false&&!requestedExterior&&!safe');
      if(gate.startsWith('rate')){
        const ms=+gate.slice(4);assert(Number.isInteger(ms)&&ms>=0);
        sub('if(frozen&&pause&&resolution===','if(frozen&&pause&&performance.now()-last105<'+ms+'&&resolution===');
        sub('    frozen=pause;', '    frozen=pause;last105=performance.now();');
        sub('  const projectTag=', '  let last105=0;const projectTag=');
      }
      await p.route(session.url+'view.mjs',q=>q.fulfill({body:source,contentType:'text/javascript'}));
    }
    if(mask[mode])await p.addInitScript(css=>{
      addEventListener('DOMContentLoaded',()=>{
        const style=document.createElement('style');style.textContent=css;document.head.append(style);
      },{once:true});
    },mask[mode]);
    if(mode.startsWith('tick'))await p.addInitScript(mode=>{
      const hz=+mode.slice(4);
      setInterval(()=>{
        const icon=document.querySelector('#tablet.raised .os-network');
        if(!icon||document.hidden)return;
        icon.style.opacity=String(.92+.08*Math.cos(performance.now()*.0021));
      },1000/hz);
    },mode);
    if(mode!=='normal'&&!mode.startsWith('tick')&&mode!=='signal')await p.addInitScript(mode=>{
      const old=Element.prototype.animate;
      Element.prototype.animate=function(keyframes,...rest){
        if(this.classList?.contains('os-window')&&Array.isArray(keyframes)){
          if(mode==='noApp')return old.call(this,[],{duration:1});
          keyframes=keyframes.map(a=>{
            const o={...a};
            if(mode.startsWith('clip')&&o.borderRadius){
              o.clipPath='inset(0 round '+o.borderRadius+')';delete o.borderRadius;
            }
            if(mode==='noRadii'||mode.startsWith('noRadius'))delete o.borderRadius;
            if(mode==='fixedRadius')o.borderRadius='30px';
            if(mode==='fade'){delete o.transform;delete o.borderRadius}
            if(mode==='shape')delete o.transform;
            return o;
          });
        }
        return old.call(this,keyframes,...rest);
      };
    },mode);
    const start=await boot(session,gate?{query:'?modules=raw&profile=1'}:{});
    await observeGame(p);await p.evaluate(setup);
    if(mode==='decode'){
      await p.evaluate(async()=>{
        const img=new Image();img.src=new URL('tablet/water-pavilion.png',location.href);
        await img.decode();window.wall105=img;
      });
    }
    await delay(Number(process.env.DKU_FIRST_MS||2450));
    const selections=(process.env.DKU_PRESETS||'low,dynamic').split(',');
    const mark=k=>p.evaluate(k=>stamp105(k),k);
    const resources=[];
    const counters=async()=>{
      const t=await p.evaluate(()=>performance.now());
      const {processInfo}=await session.top.send('SystemInfo.getProcessInfo');
      const {metrics}=await session.dev.send('Performance.getMetrics');
      resources.push({t,processInfo,metrics});
    };
    for(let i=0;i<Number(cycles);i++){
      if(flow==='home'||flow==='map'){
        await mark('raise/'+i);await d.press(flow==='map'?'KeyM':'Escape');
        const held=Number(process.env.DKU_HELD_MS||2830);
        if(held>=10000){
          await delay(2000);await counters();await delay(held-2100);await counters();await delay(100);
        }else await delay(held);
        await mark('close/'+i);await d.close();await d.raf(4);await d.turn(915,.3);
        continue;
      }
      if(flow==='paced'){
        await mark('raise/'+i);await d.press('Escape');await delay(745);
        await mark('settings/'+i);
        await p.locator('#tablet.raised .shortcut[data-launch=settings]').click({timeout:7000});
        await delay(655);
        await mark('climate/'+i);
        await p.locator('#tablet .os-tabs button').nth(1).click({timeout:7000});
        await delay(660);
      }else{
        await mark('burst/'+i);
        await d.panel('climate');
      }
      await mark('choose/'+i);
      const name=selections[i%selections.length];
      if(flow==='paced'){
        if(name!=='stay')await p.locator('[data-pref="'+name+'"]').click({timeout:7000});
        await delay(640);
      }else{await d.click('[data-pref="'+name+'"]');await d.raf(3);}
      await mark('close/'+i);
      await d.close();await d.raf(4);
      await d.turn(915,.3);
      if(name!=='stay')assert.equal(await p.evaluate(()=>game104.s.prefs.quality),name);
    }
    await mark('end');await delay(180);
    const read=await p.evaluate(()=>reading105);
    const rows=stats(read);
    const data=await snapshot(p);
    write(path.join(out,'settings.json.gz'),{start,flow,mode,cycles,selections,gate,read,info,resources,rows,...data});
    assert(!info.errors.length&&!info.crashes.length&&!data.raw.overwritten);
  }catch(e){await diagnostics(p,path.join(out,'failed'));throw e}
  finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
