'use strict';
// Real keyboard shortcuts, real input events and deterministic page button clicks.
// All requests target the local Web-only host. No logins and no external navigation.
const {allocate,boot,observeGame,metrics,snapshot,diagnostics,write,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');

async function test(site,folder,passes,round,baseline){
  const session=await allocate(site);
  const {p,info,dev}=session,d=drive(p);
  const out=path.join(folder,'panels-'+round);
  const batches=[];
  const measure=async(label,action,expected)=>{
    const n=await p.evaluate(()=>bench104.ui.length);
    await action();await d.raf(3);
    const view=await p.evaluate(n=>{
      const box=document.querySelector('dialog[open]');
      const events=bench104.ui.slice(n);
      return {key:events[0]?.key,page:box?.dataset.page||(document.querySelector('#tablet.raised')?'home':''),buttons:box?.querySelectorAll('button').length||0,
        nodes:document.getElementsByTagName('*').length,focus:document.hasFocus(),
        inside:box?.contains(document.activeElement)||false,events,at:performance.now()};
    },n);
    batches.push({label,...view});
    if(expected!==undefined)assert.equal(view.page,expected,label);
    return view;
  };
  const capture=async tag=>{
    await dev.send('HeapProfiler.collectGarbage');await delay(100);
    return {tag,metrics:await metrics(session),screen:await p.evaluate(()=>({
      time:performance.now(),nodes:document.getElementsByTagName('*').length,heap:performance.memory?.usedJSHeapSize,
      open:!!document.querySelector('dialog[open],#tablet.raised'),focus:document.hasFocus()
    }))};
  };
  try{
    const start=await boot(session);await observeGame(p);
    await p.evaluate(()=>{
      const log=window.bench104;
      log.loaf=[];
      if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
        new PerformanceObserver(list=>{
          for(const e of list.getEntries())log.loaf.push({t:e.startTime,dt:e.duration,block:e.blockingDuration,
            style:e.styleAndLayoutStart,render:e.renderStart,scripts:e.scripts.map(s=>[s.sourceFunctionName,s.sourceURL?.split('/').at(-1),s.duration,s.forcedStyleAndLayoutDuration])});
        }).observe({type:'long-animation-frame'});
      }
    });
    await d.press('Shift+KeyP');await d.sleep(650);await d.press('Shift+KeyP');
    await d.jump('waterfront');await d.turn(1330);await d.sleep(530);
    const marks=[await capture('begin')];
    let escaped=0;
    for(let i=0;i<passes;i++){
      if(i%4===0){await d.jump(i%8===0?'dense':'waterfront');await d.turn(810)}
      await p.locator('#world').focus();
      const open=await measure('escape',()=>d.press('Escape'));
      if(open.page==='home')escaped++;
      await d.close();
      await measure('map',()=>d.press('KeyM'),'map');
      if(i%3===0){
        await p.locator('dialog[open] .finder').fill('AB1087');
        await d.raf(3);
        assert((await p.locator('dialog[open]').textContent()).includes('AB1087'));
        await p.locator('dialog[open] .finder').fill('');await d.raf(3);
      }
      for(const page of ['settings','climate','journal','tasks','today','resources']){
        await measure('nav/'+page,()=>d.dest(page),page);
      }
      await p.locator('dialog[open] .finder').fill(i%2?'图书馆':'library');
      await d.raf(3);
      await p.locator('dialog[open] .finder').fill('');await d.raf(3);
      await measure('me',()=>d.dest('mine'),'mine');
      await d.close();
      await measure('resources',()=>d.press('KeyR'),'resources');
      await d.close();
      if(i%4===0)await d.npc();
      for(const key of ['KeyM','KeyR','KeyM','KeyR']){
        await d.press(key);await d.raf();await d.close();
      }
      await d.raf(2);
      const state=await d.check('after/'+i);
      assert(!state.paused&&state.valid&&state.scene==='campus');
      if(i===0||i===Math.floor(passes/2)||i===passes-1)marks.push(await capture('cycle/'+i));
    }
    await d.mark('end');await d.raf(3);
    const outData={info,start,passes,escaped,batches,marks,...await snapshot(p)};
    write(out+'.json.gz',outData);
    const tasks=batches.map(v=>v.events[0]?.two).filter(Number.isFinite);
    console.log(round,'pages',batches.length,'escape',escaped+'/'+passes,'max double rAF',
      Math.max(...tasks).toFixed(2),'ms','50+',tasks.filter(n=>n>50).length,'long animation frames',outData.log.loaf.length);
    if(!baseline)assert.equal(escaped,passes);
    assert.equal(info.crashes.length+info.errors.length,0);
    assert(!outData.log.events.some(row=>row[0]==='lost'));
    if(round===1){
      const dl=p.waitForEvent('download',{timeout:12000});
      await p.evaluate(()=>window.DKUProfile94.download());
      const file=await dl;
      await file.saveAs(path.join(folder,'profile94-download.json'));
    }
  }catch(e){
    write(out+'-partial.json.gz',{info,batches,...await snapshot(p).catch(()=>({}))});
    await diagnostics(p,out);throw e;
  }finally{await session.close()}
}

async function main(){
  const [site,folder,passes='16',rounds='3',baseline='']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  for(let i=1;i<=Number(rounds);i++)await test(site,folder,Number(passes),i,baseline==='baseline');
}
main().catch(e=>{console.error(e);process.exitCode=1})
