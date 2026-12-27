'use strict';
// Measure a whole DKU OS cycle in a disposable, offline-only guest. Never submit
// forms, send messages or follow links to other sites. Use the visible controls.
const {allocate,boot,observeGame,write,delay,metrics,diagnostics,snapshot}=require('./session.cjs');
const {drive}=require('./drive.cjs');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');

function listen(){
  const log=window.os105={actions:[],frames:[],events:[],loaf:[],motion:[]};
  let last=performance.now();
  function loop(){
    const t=performance.now();
    log.frames.push([t,t-last]);last=t;requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  for(const k of ['transitionstart','transitionend','transitioncancel','animationstart','animationend']){
    document.addEventListener(k,e=>{
      if(e.target.matches?.('#tablet,.device,.os-window'))log.motion.push([k,performance.now(),e.target.className,e.propertyName,e.pseudoElement]);
    },true);
  }
  for(const type of ['keydown','click']){
    document.addEventListener(type,e=>{
      const a=log.pending;if(!a||a.t)return;
      a.t=performance.now();a.event=e.timeStamp;a.type=type;a.trusted=e.isTrusted;
      a.target=e.code||e.target.closest('button')?.title||e.target.closest('button')?.textContent?.trim().slice(0,26)||'';
      function ready(){
        const t=performance.now();
        a.raf??=t-a.t;
        const shell=document.querySelector('#tablet'),app=shell.querySelector('.os-window');
        const active=shell.classList.contains('raised')&&!app.hidden;
        const panel=shell.querySelector('dialog[open]:not([inert])');
        const frame=shell.querySelector('iframe:not([inert])');
        let content=false;
        if(a.kind==='close')content=!shell.classList.contains('raised');
        else if(a.kind==='home')content=shell.classList.contains('raised')&&app.hidden;
        else if(active&&app.dataset.app===a.id){
          const doc=frame?.contentDocument;
          if(doc&&doc.location.pathname!=='blank'&&doc.location.href!=='about:blank'){
            content=!!(doc.readyState!=='loading'&&(doc.querySelector('#main>*')||(!doc.location.pathname.endsWith('community.html')&&doc.body?.childElementCount)));
          }else if(panel)content=!!panel.dataset.page;
        }
        if(content){
          a.content=t-a.t;a.page=panel?.dataset.page||frame?.title||a.kind;
          a.iframes=shell.querySelectorAll('iframe').length;
          a.nodes=document.getElementsByTagName('*').length;
          requestAnimationFrame(()=>a.two=performance.now()-a.t);
        }else if(t-a.t<6500)requestAnimationFrame(ready);
      }
      requestAnimationFrame(ready);
      setTimeout(()=>a.task=performance.now()-a.t,0);
    },true);
  }
  if(PerformanceObserver.supportedEntryTypes.includes('event')){
    new PerformanceObserver(l=>l.getEntries().forEach(e=>log.events.push([e.name,e.startTime,e.processingStart,e.processingEnd,e.duration,e.interactionId])))
      .observe({type:'event',durationThreshold:16});
  }
  if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
    new PerformanceObserver(l=>l.getEntries().forEach(e=>log.loaf.push([e.startTime,e.duration,e.blockingDuration,e.renderStart,e.styleAndLayoutStart,
      e.scripts.map(s=>[s.sourceFunctionName,s.sourceURL.split('/').pop(),s.duration,s.forcedStyleAndLayoutDuration])])))
      .observe({type:'long-animation-frame'});
  }
}
async function main(){
  const [site,folder,cycles='3',kind='all']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site),{p,info,dev}=session,d=drive(p);
  const readings=[];
  try{
    const start=await boot(session);
    await observeGame(p);
    const apps=await p.evaluate(async()=>{const {AppRegistry}=await import('./tablet/registry.mjs');
      return AppRegistry.map(app=>[app.id,app.tabs.map(t=>t.panel||t.screen||t.url)])});
    await p.evaluate(listen);
    async function read(label){
      await dev.send('HeapProfiler.collectGarbage');
      await delay(240);
      readings.push({label,counters:await metrics(session),...await p.evaluate(()=>({
        t:performance.now(),iframes:document.querySelectorAll('#tablet iframe').length,
        active:document.querySelectorAll('#tablet.raised iframe:not([inert])').length,
        display:[world.width,world.height],lost:world.getContext('webgl2').isContextLost()
      }))});
    }
    async function press(label,kind,id,action,wait=245){
      await p.evaluate(args=>{
        const a=os105.pending={...args,start:performance.now()};os105.actions.push(a);
      },{label,kind,id});
      await action();
      await delay(wait);
      const item=await p.evaluate(()=>os105.pending);
      if(!item.two)await p.waitForFunction(()=>os105.pending.two>0,null,{timeout:6900});
      const done=await p.evaluate(()=>{
        const a=os105.pending;
        a.end=performance.now();
        a.maxGap=Math.max(0,...os105.frames.filter(([t])=>t>=a.t&&t<=a.end).map(x=>x[1]));
        os105.pending=null;return a;
      });
      assert(done.trusted,'Synthetic click '+label);
      console.log(label,done.page,Math.round(done.two),Math.round(done.maxGap),done.iframes);
      return done;
    }
    await d.jump('waterfront');await d.turn(1200);
    await read('start');
    for(let i=0;i<Number(cycles);i++){
      await d.mark('tablet/'+i);
      const tag=i+'/';
      await press(tag+'esc','home','',()=>p.keyboard.press('Escape'),480);
      for(const [id,tabs] of apps){
        if(kind==='native'&&!['settings','guides','journal','services'].includes(id))continue;
        await press(tag+'app/'+id,'app',id,()=>p.locator('.shortcut[data-launch="'+id+'"]').first().click({timeout:4800}));
        if(['settings','map','profile','journal'].includes(id)){
          const choices={settings:[1,2,0],map:[1,0],profile:[1,2,0],journal:[1,4,5,0]}[id];
          for(const n of choices){
            const done=await press(tag+'tab/'+id+'/'+n,'app',id,()=>p.locator('.os-tabs button').nth(n).click({timeout:4800}),175);
            if(done.page!=='Campus'&&done.page!=='Profile')assert.equal(done.page,tabs[n],id);
          }
        }
        await press(tag+'home/'+id,'home','',()=>p.locator('.os-back').click({timeout:4800}),115);
      }
      await press(tag+'back','close','',()=>p.locator('.put-away').click({timeout:4800}),480);
      for(const [key,id] of [['KeyM','map'],['KeyR','services']]){
        await press(tag+key,'app',id,()=>p.keyboard.press(key),460);
        await press(tag+key+'close','close','',()=>p.locator('.put-away').click({timeout:4800}),460);
      }
      await d.closed();assert(!(await d.check('after/'+i)).paused);
      await d.turn(1250);await read('cycle/'+i);
    }
    const log=await p.evaluate(()=>os105);
    write(path.join(folder,'tablet.json.gz'),{info,start,readings,apps,os:log,...await snapshot(p)});
    assert(!info.errors.length&&!info.crashes.length);
    assert(!readings.some(q=>q.active||q.lost));
    assert.equal(readings.at(-1).iframes,readings[1].iframes,'Unbounded documents');
  }catch(e){
    const log=await p.evaluate(()=>os105).catch(()=>null);
    write(path.join(folder,'partial.json.gz'),{info,readings,os:log});
    await diagnostics(p,path.join(folder,'failure'));throw e;
  }finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
