'use strict';
// DevTools Timeline capture for scene changes. Separate from untraced comparisons.
// Only the disposable, dedicated local test browser is traced. No screen captures.
const {allocate,boot,observeGame,write,diagnostics,delay,snapshot}=require('./session.cjs');
const {hook}=require('./scene.cjs'),{drive}=require('./drive.cjs');
const {once}=require('node:events'),path=require('node:path'),fs=require('node:fs');

async function main(){
  const [site,folder,mode='switch']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const target=path.join(folder,'timeline.json.gz');
  const session=await allocate(site);
  const {p,top,info}=session,d=drive(p);
  let trace=false;
  async function start(){
    // Display feedback is available independently of the expensive timeline.
    // Several swaps can be acknowledged at the same VSync on Windows.
    const includedCategories=mode==='compile'?
      ['blink.user_timing','gpu','renderer.scheduler','viz','devtools.timeline','disabled-by-default-display.framedisplayed']:
      mode==='display'?['disabled-by-default-display.framedisplayed','blink.user_timing']:
      ['devtools.timeline','disabled-by-default-devtools.timeline',
      'blink.user_timing','renderer.scheduler','v8','disabled-by-default-v8.gc','gpu','cc','viz','benchmark','latencyInfo'];
    if(mode.startsWith('first-')||mode==='dorm')includedCategories.push('disabled-by-default-skia','skia','blink','disabled-by-default-display.framedisplayed');
    await top.send('Tracing.start',{transferMode:'ReturnAsStream',streamFormat:'json',streamCompression:'gzip',
      traceConfig:{recordMode:'recordContinuously',includedCategories,excludedCategories:['*']}});
    trace=true;
  }
  async function end(){
    const pending=once(top,'Tracing.tracingComplete');await top.send('Tracing.end');trace=false;
    const [event]=await pending;
    const fd=fs.openSync(target,'w');
    try{
      while(true){
        const part=await top.send('IO.read',{handle:event.stream,size:1024*1024});
        fs.writeSync(fd,Buffer.from(part.data,part.base64Encoded?'base64':'utf8'));
        if(part.eof)break;
      }
    }finally{fs.closeSync(fd);await top.send('IO.close',{handle:event.stream})}
    console.log('captured',fs.statSync(target).size,'bytes lost?',event.dataLossOccurred);
    return event.dataLossOccurred;
  }
  try{
    if(mode==='cold'){
      await p.addInitScript(()=>{
        if(window!==window.top)return;
        document.addEventListener('DOMContentLoaded',async()=>{
          const stamp=window.mark104;
          window.mark104=(name,segment)=>{performance.mark('dku104/'+name);stamp(name,segment)};
          mark104('trace-begin','cold');
          bench104.submits=[];bench104.loaf=[];bench104.callbacks=[];
          const sample=()=>{bench104.callbacks.push(performance.now());requestAnimationFrame(sample)};
          requestAnimationFrame(sample);
          const T=await import('three');
          const proto=T.Scene.prototype,previous=proto.onAfterRender;
          proto.onAfterRender=function(r,...rest){
            if(r.domElement.id==='world'&&!r.getRenderTarget())
              bench104.submits.push([performance.now(),'startup']);
            return previous.call(this,r,...rest);
          };
        },{once:true});
      });
      await start();
      const launch=await boot(session,{query:''});
      await p.evaluate(()=>mark104('active','play'));
      await delay(1930);
      await p.evaluate(()=>mark104('trace-end'));
      const lost=await end(),{log}=await snapshot(p,false);
      write(path.join(folder,'timings.json.gz'),{info,launch,lost,log});
      console.log('first submits',log.submits.slice(0,8).map(q=>Math.round(q[0])));
      console.log('long',log.long.map(([t,ms])=>[Math.round(t),Math.round(ms)]));
      return;
    }
    if(mode==='compile')await p.addInitScript(require('./mirrors.cjs').track);
    const launch=await boot(session,{query:''});
    await observeGame(p);await hook(p);
    if(mode==='compile')await p.evaluate(require('./mirrors.cjs').observeDraws);
    await delay(2200);
    await p.evaluate(()=>{
      const {world}=inspect104;
      const base=world.onAfterRender,stamp=window.mark104;
      bench104.submits=[];bench104.loaf=[];
      world.onAfterRender=function(r,...rest){
        base.call(this,r,...rest);
        if(!r.getRenderTarget())bench104.submits.push([performance.now(),game104.s.scene]);
      };
      window.mark104=(name,segment)=>{performance.mark('dku104/'+name);stamp(name,segment)};
      if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
        new PerformanceObserver(list=>{
          for(const e of list.getEntries())bench104.loaf.push({start:e.startTime,end:e.startTime+e.duration,
            layout:e.styleAndLayoutStart,render:e.renderStart,forced:e.scripts.reduce((n,q)=>n+q.forcedStyleAndLayoutDuration,0),
            scripts:e.scripts.map(q=>[q.sourceFunctionName,q.sourceURL?.split('/').at(-1),q.duration])});
        }).observe({type:'long-animation-frame'});
      }
    });
    if(mode==='display'||mode==='dorm'||mode.startsWith('first-')){
      await p.evaluate(()=>{
        const times=bench104.callbacks=[];
        const sample=()=>{times.push(performance.now());requestAnimationFrame(sample)};
        requestAnimationFrame(sample);
      });
    }else if(mode==='compile'){
      await d.jump('academic');
      await d.turn(24800,7);
    }else if(!mode.startsWith('first-')&&mode!=='panels')await d.jump(mode==='switch'?'academic':'waterfront');
    await delay(2300);
    await start();await d.mark('trace-begin');
    if(mode==='compile'){
      for(let i=0;i<42;i++){
        await d.mark('compile-spin/'+i);
        await d.turn(2900);
        if(await p.evaluate(()=>mirror105.changes.some(row=>row.len>99000&&row.layer===1))){
          await d.turn(5200,2);break;
        }
      }
    }else if(mode==='first-sports'){
      const {enter,walkTo,interact}=require('./sports.cjs');
      await p.evaluate(()=>{
        window.games119=[];
        let prev=performance.now();
        requestAnimationFrame(function game(){
          const now=performance.now();
          if(window.practice119)games119.push([now,now-prev]);
          prev=now;requestAnimationFrame(game);
        });
      });
      await enter(d);await d.turn(750);await walkTo(d,'volley');
      await interact(p,d,'volley');await walkTo(d,'exit');await d.turn(850);
    }else if(mode==='first-settings'||mode==='first-settings-loop'){
      const presets=mode==='first-settings'?['low']:['low','dynamic','low'];
      for(const [i,name] of presets.entries()){
        await d.mark('raise/'+i);await d.press('Escape');await delay(745);
        await d.mark('settings/'+i);await p.locator('#tablet.raised .shortcut[data-launch=settings]').click();
        await delay(655);await d.mark('climate/'+i);
        await p.locator('#tablet .os-tabs button').nth(1).click();
        await delay(660);await d.mark('choose/'+i);
        await p.locator('[data-pref='+name+']').click();await delay(640);
        await d.mark('close/'+i);await d.close();await d.raf(4);await d.turn(915,.3);
      }
    }else if(mode==='first-low'){
      for(const name of ['low','high','low']){
        await d.mark('open-'+name);
        await d.panel('climate');
        await d.mark('choose-'+name);
        await d.click('[data-pref="'+name+'"]');await d.raf(3);await d.mark('close-'+name);
        await d.close();await d.raf(6);await d.turn(870,.28);
      }
    }else if(mode==='first-map'||mode==='first-esc'){
      for(let i=0;i<3;i++){
        await d.mark('open-'+i);await d.press(mode==='first-map'?'KeyM':'Escape');await delay(790);
        await d.mark('close-'+i);await d.close();await delay(640);
      }
    }else if(mode==='approach'||mode==='switch'){
      if(mode==='approach'){
        await d.jump('academic');
        await d.sample('academic','plaza',()=>d.turn(3580));
      }
      await d.visitAB();await delay(480);
      await d.floor(1);await delay(340);await d.reset();await delay(220);
      await d.dorm('A');await delay(440);await d.outside('A');await delay(230);
      await d.dorm('A');await delay(350);await d.outside('A');await delay(250);
      await d.dorm('H');await delay(350);await d.outside('H');await delay(280);
      await d.menu();
    }else if(mode==='dorm'){
      for(let i=0;i<2;i++){
        await d.mark('lap/'+i);
        await d.dorm('A');await d.sample('roomA'+i,'indoor',()=>d.turn(720));
        await d.dorm('H');await d.sample('roomH'+i,'indoor',()=>d.turn(660));
        await d.outside('H');await d.sample('outsideH'+i,'residence',()=>d.turn(650));
      }
    }else if(mode==='tour'){
      await d.turn(1150);await d.jump('pitch-ramp');await d.turn(900);
      await d.jump('brook-walk');await d.turn(1250);await d.jump('dense');await d.turn(1100);
    }else if(mode==='panels'){
      for(let i=0;i<3;i++){
        await d.mark('open/'+i+'/tablet');await p.locator('#world').focus();
        await d.press('Escape');await d.raf(4);await d.close();
        await d.mark('open/'+i+'/map');await d.press('KeyM');await d.raf(5);
        for(const id of ['settings','climate','journal','tasks','today','resources','mine']){
          await d.mark('open/'+i+'/'+id);
          await d.dest(id);await d.raf(5);
        }
        await d.mark('return/'+i);await d.close();await d.turn(600,1);
      }
    }else if(mode==='ui'){
      for(let i=0;i<5;i++){await d.menu();await d.turn(540,1)}
    }else if(mode==='display'){
      await d.sample('run','run',()=>d.move(4800,'KeyW',true,3));
      await d.sample('turn','south',()=>d.turn(3400,2));
      for(const [id,segment] of [['pitch-ramp','sports'],['brook-walk','brook'],['waterfront','waterfront'],
        ['library','library'],['dense','plaza'],['academic','plaza']]){
        await d.jump(id);await d.sample(id,segment,()=>d.turn(3900));
      }
      await d.visitAB();await d.sample('atrium','AB',()=>d.turn(3300));await d.reset();
      await d.dorm('A');await d.sample('hall','indoor',()=>d.turn(3300));await d.outside('A');
      await d.menu();
    }else throw Error('switch, approach, tour, dorm, first-map, first-esc, display, compile or ui expected');
    await d.mark('trace-end');await delay(220);
    const lost=await end();
    const {log}=await snapshot(p,false);
    const programs=mode==='compile'?await p.evaluate(()=>mirror105):undefined;
    write(path.join(folder,'timings.json.gz'),{info,launch,lost,log,programs});
    if(programs){
      console.log('shaders',programs.changes.map(m=>[m.len,Math.round(m.t)]));
      console.log('observed waits',programs.slow.filter(o=>o.ms>=15).map(o=>[o.key,Math.round(o.t),Math.round(o.ms)]));
      if(!programs.changes.some(row=>row.len>99000&&row.layer===1))throw Error('No exterior calibration');
    }
    console.log('long',log.long.filter(([t])=>t>launch.ready).map(([t,ms])=>[Math.round(t),Math.round(ms)]),'loaf',log.loaf.length);
  }catch(e){
    if(trace)await end().catch(()=>{});
    await diagnostics(p,path.join(folder,'failure'));throw e;
  }finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
