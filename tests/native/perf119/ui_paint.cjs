'use strict';
// Observe delayed UI gaps even if no 3D frame is requested underneath a modal.
// The style switches are diagnostic ablations only and use disposable tabs.
const {allocate,boot,observeGame,snapshot,write,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function main(){
  const [site,folder,mode='normal',first='today',passes='2']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site),{p,info}=session,d=drive(p);
  try{
    if(process.env.DKU_ENTRY_CSS)await p.addInitScript(css=>{
      document.addEventListener('DOMContentLoaded',()=>{
        const style=document.createElement('style');
        style.textContent=css;document.head.append(style);
      },{once:true});
    },process.env.DKU_ENTRY_CSS);
    const launch=await boot(session,{dwell:Number(process.env.DKU_READ_BOOT)||0});
    await observeGame(p);await delay(2200);
    await p.evaluate(mode=>{
      const s=document.createElement('style');
      let paint='';
      if(['canvasCPU','canvasFlat','mapEmpty'].includes(mode)){
        const context=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(id,attrs){
          if(id==='2d'&&this.width>=1000&&this.height>=500){
            attrs={...attrs,willReadFrequently:mode==='canvasCPU'};
            if(mode==='canvasFlat')attrs.alpha=false;
            if(mode==='mapEmpty'){
              const c=context.call(this,id,attrs);
              for(const k of ['drawImage','putImageData','fill','stroke','fillRect','strokeRect','fillText'])
                c[k]=()=>{};
              return c;
            }
          }
          return context.call(this,id,attrs);
        };
      }
      if(mode==='allFlat')paint='background:#e8edf5!important;color:#333!important;border-radius:0!important;mask:none!important;clip-path:none!important;box-shadow:none!important;filter:none!important;backdrop-filter:none!important;transition:none!important;text-shadow:none!important';
      if(mode==='noGrad')paint='background-image:none!important';
      if(mode==='noBoost')paint='box-shadow:none!important;filter:none!important;backdrop-filter:none!important;transition:none!important';
      if(mode==='noFilter')paint='backdrop-filter:none!important;filter:none!important';
      if(mode==='noClip')paint='border-radius:0!important;clip-path:none!important';
      if(mode==='noPseudo')paint='box-shadow:none!important;background-image:none!important';
      if(mode==='noShadow')paint='box-shadow:none!important;text-shadow:none!important';
      if(paint){
        const selector=mode==='noPseudo'?'dialog *::before,dialog *::after':'dialog,dialog::backdrop,dialog *,dialog *::before,dialog *::after';
        s.textContent=selector+'{'+paint+'}';document.head.append(s);
      }
      if(mode==='noCanvas'||mode==='noBlur'||mode==='noSide'||mode==='noDialog'){
        s.textContent=({noCanvas:'dialog canvas{visibility:hidden!important}',
          noBlur:'dialog::backdrop{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
          noSide:'dialog .campus-nav{visibility:hidden!important}',
          noDialog:'dialog[data-page]>*{visibility:hidden!important}'})[mode];
        document.head.append(s);
      }
      if(mode==='noBackdrop'||mode==='blank'||mode==='hideField'||mode==='coldFonts'){
        s.textContent={
          noBackdrop:'dialog::backdrop{background:transparent!important;backdrop-filter:none!important}',
          blank:'dialog{opacity:0!important}dialog::backdrop{background:transparent!important;backdrop-filter:none!important}',
          hideField:'body>*:not(dialog):not(#world){visibility:hidden!important}',
          coldFonts:'dialog,dialog *{font:14px Arial!important}'
        }[mode];document.head.append(s);
      }
      if(mode.startsWith('css=')){
        s.textContent=mode.slice(4).replaceAll('~',' ');document.head.append(s);
      }
      const log=window.active104={ev:[],frames:[],marks:[],loaf:[],styles:{},meters:{},bounds:{},backdrops:{}};
      let prev=performance.now();
      function frame(){const t=performance.now();log.frames.push([t,t-prev]);prev=t;requestAnimationFrame(frame)}
      requestAnimationFrame(frame);
      if(PerformanceObserver.supportedEntryTypes.includes('event')){
        new PerformanceObserver(l=>l.getEntries().forEach(e=>log.ev.push([e.name,e.startTime,e.processingStart,e.processingEnd,e.duration,e.interactionId])))
          .observe({type:'event',durationThreshold:16});
      }
      if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
        new PerformanceObserver(l=>l.getEntries().forEach(e=>log.loaf.push([e.startTime,e.duration,e.blockingDuration,e.renderStart,e.styleAndLayoutStart])))
          .observe({type:'long-animation-frame'});
      }
    },mode);
    const mark=name=>p.evaluate(label=>active104.marks.push([label,performance.now()]),name);
    if(!process.env.FIRST_MENU){await d.jump('waterfront');await d.turn(1150);await delay(640)}
    const order=process.env.UI_ROUTE?.split(',')||[...new Set([first,'today','map','settings','climate','journal','tasks','resources','mine','mapReturn','dorm101'])];
    for(let k=0;k<+passes;k++){
      if(k>0)await delay(350);
      for(const id of order){
        await mark(k+'/'+id);
        if(id==='map'&&!await p.locator('dialog[open]').count())await d.press('KeyM');
        else if(id==='dorm101')await d.click('dialog[open] [data-semantic=dorm101]');
        else await d.dest(id==='mapReturn'?'map':id);
        await delay(380);
        const active=await p.evaluate(()=>document.querySelector('dialog[open]')?.dataset.page);
        assert(active,id);
        if(!k)await p.evaluate(id=>{
          const selectors=active104.styles[id]=[];
          const box=document.querySelector('dialog[open]');
          active104.bounds[id]=box.getBoundingClientRect().toJSON();
          active104.backdrops[id]=getComputedStyle(box,'::backdrop').backdropFilter;
          active104.meters[id]=Array.from(box.querySelectorAll('.campus-card>i'),el=>[
            getComputedStyle(el).getPropertyValue('--progress'),el.getBoundingClientRect().toJSON(),
            getComputedStyle(el,'::before').width,getComputedStyle(el,'::before').backgroundColor]);
          for(const el of [box,...box.querySelectorAll('*')]){
            const rect=el.getBoundingClientRect();
            if(!rect.width||!rect.height||rect.bottom<=0||rect.top>=innerHeight)continue;
            for(const pseudo of ['',':before',':after']){
              const s=getComputedStyle(el,pseudo||null);
              if(pseudo&&s.content==='none')continue;
              if(s.backgroundImage==='none'&&s.filter==='none'&&s.backdropFilter==='none'&&s.boxShadow==='none')continue;
              selectors.push([el.tagName,el.id,el.className,pseudo,Math.round(rect.width),Math.round(rect.height),
                s.backgroundImage.slice(0,260),s.filter,s.backdropFilter,s.boxShadow.slice(0,100)]);
            }
          }
        },id);
        if(process.env.METER_CAPTURE&&k===0&&id==='today'){
          await mark('capture/meters');
          const meter=p.locator('dialog[open] .campus-card > i').first();
          const before=await meter.evaluate(el=>el.style.getPropertyValue('--progress'));
          for(const progress of ['0','33.333','50','100']){
            await meter.evaluate((el,v)=>el.style.setProperty('--progress',v+'%'),progress);
            await meter.screenshot({path:path.join(folder,'meter-'+progress+'.png')});
          }
          await meter.evaluate((el,v)=>el.style.setProperty('--progress',v),before);
        }
        if(process.env.CAPTURE_UI&&k===0){
          await mark('capture/'+id);
          await p.screenshot({path:path.join(folder,id+'.png')});
        }
      }
      await mark(k+'/close');await d.close();await delay(500);
    }
    await mark('end');
    const log=await p.evaluate(()=>active104);
    const data=await snapshot(p);
    write(path.join(folder,'panels.json.gz'),{mode,entry:process.env.DKU_ENTRY_CSS,info,launch,ui:log,...data});
    for(let i=0;i<log.marks.length-1;i++){
      const [label,t]=log.marks[i],end=log.marks[i+1][1];
      const f=log.frames.filter(v=>v[0]>=t&&v[0]<end),events=log.ev.filter(e=>e[1]>=t&&e[1]<end);
      const max=Math.max(0,...f.map(q=>q[1]));
      if(!label.startsWith('capture'))console.log(label,max.toFixed(1),'2raf',(f[1]?.[0]-t).toFixed(1),'et',Math.max(0,...events.map(v=>v[4])));
    }
    assert(!info.errors.length&&!info.crashes.length);
  }catch(e){await diagnostics(p,path.join(folder,'failed'));throw e}finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
