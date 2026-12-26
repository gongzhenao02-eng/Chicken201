'use strict';
// Performance profile for graphics controls and the asynchronous exterior shaders.
// Cold calibration is a distinct activity; never include it in normal FPS.
const {allocate,boot,observeGame,write,snapshot,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{programs}=require('./diagnose.cjs'),{hook}=require('./scene.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function main(){
  const [site,folder,resolution='1080',wait='120',sequence='cycle']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site,{prefs:{resolution}});
  const {p,info}=session,d=drive(p);
  const checks=[];
  async function record(label){
    const row=await p.evaluate(label=>{
      const {r,world}=inspect104;
      const items=r.renderLists.get(world,0).opaque;
      const surface=items.find(q=>q.material.uniforms?.pigment26&&!q.material.defines?.SPORTS_WINDOW);
      const tag=surface?.material?.fragmentShader?.length;
      const exterior=items.some(q=>q.material.uniforms?.pigment26&&q.material.fragmentShader.includes('c=facade92(dye,p,n,span)'));
      const complete=items.some(q=>q.material.uniforms?.pigment26&&!q.material.defines?.SPORTS_WINDOW&&
        q.material.fragmentShader.includes('pathFinish(result,coord26,profile36.x)'));
      return {label,t:performance.now(),quality:game104.s.prefs.quality,tag,exterior,complete,
        programs:r.info.programs.length,buffer:[r.domElement.width,r.domElement.height],
        render:r.info.render,focus:document.hasFocus(),hidden:document.hidden};
    },label);
    checks.push(row);
    console.log(label,Math.round(row.t),row.quality,row.tag,row.programs,row.buffer.join('x'));
    return row;
  }
  async function set(value){
    await d.mark('quality/'+value);
    await d.panel('climate');
    await d.click('[data-pref="'+value+'"]');await d.raf(3);await d.close();await d.raf(6);
    const settings=await p.evaluate(()=>JSON.parse(localStorage.getItem('dku.pond21.prefs')));
    assert.equal(settings.quality,value);
    const check=await record('set-'+value);
    assert.equal(check.quality,value);
    if(resolution!=='auto')assert.equal(Math.min(...check.buffer),+resolution);
  }
  try{
    await p.addInitScript(programs);
    const start=await boot(session);
    await observeGame(p);await hook(p);await delay(3200);
    await record('entry');
    if(sequence==='hold'){
      // Request Low once, keep moving and count frames until the permanent
      // paving and paint are present. Returning to High early hides that delay.
      const at=await p.evaluate(()=>performance.now());
      await set('low');
      let row=checks.at(-1);
      const limit=at+1000*Number(wait);
      while(!row.complete&&row.t<limit){
        await d.turn(1100,.38);
        row=await record('low-probe');
      }
      const data=await snapshot(p);
      const shaders=await p.evaluate(()=>driver104.filter(e=>e.shaders.some(s=>s.kind==='campus')));
      write(path.join(folder,'hold.json.gz'),{info,start,checks,shaders,at,...data});
      const f=data.raw.fields;
      const request=data.log.markers.findIndex(q=>q.name==='quality/low');
      const event=data.raw.events.filter(q=>q.kind==='segment')[request];
      assert(event&&request>=0);
      // A segment number counts every callback, including rows older than
      // the ring. Work on retained callbacks aligned to the request event.
      const periods=data.raw.rows.filter(r=>r[f.indexOf('atMs')]>=event.atMs)
        .map(r=>r[f.indexOf('submitIntervalMs')]).filter(Boolean);
      assert(periods.length>0,'No submits retained for the request');
      console.log('switch through first confirmed paving (+ up to 1.1s polling)',Math.round(row.t-at),'ms',
        'samples',periods.length,'max submit gap',Math.max(...periods),'ms','long tasks',
        data.log.long.filter(([t])=>t>at).slice(0,12));
      assert(row.complete&&!row.exterior&&row.quality==='low','Low preset paving missing');
      assert(!info.errors.length&&!info.crashes.length);
      return;
    }
    for(const value of ['low','mobile','dynamic','high']){
      await set(value);
      await d.sample('before-'+value,'south',()=>d.turn(2100));
    }
    await d.mark('high-link','south');
    let full=await record('high-request');
    const stop=Date.now()+Number(wait)*1000;
    while(!(full.exterior)&&Date.now()<stop){
      await d.sleep(1200);
      if(checks.length%3===0)await d.turn(1600);
      full=await record('poll');
    }
    const loaded=full.exterior;
    for(const [spot,segment] of [['gate','south'],['academic','plaza'],['waterfront','waterfront'],['brook-walk','brook']]){
      await d.jump(spot);
      await d.sample('settled-'+spot,segment,()=>d.turn(3800));
      await record(spot);
    }
    for(const quality of ['mobile','high','low','dynamic']){
      await set(quality);await d.sample('return-'+quality,'brook',()=>d.turn(3000));
      await record('return-'+quality);
    }
    await d.mark('end');
    const shaders=await p.evaluate(()=>driver104.filter(e=>e.shaders.some(s=>s.kind==='campus')));
    const raw=await snapshot(p);
    write(path.join(folder,'quality.json.gz'),{info,start,checks,shaders,loaded,...raw});
    for(const e of shaders)console.log('program',e.id,e.shaders.map(s=>s.length).join('/'),
      'link',Math.round(e.ready-e.at),'first use',Math.round(e.firstUse-e.at),'sync',JSON.stringify(e.wait||[]).slice(0,80));
    console.log('full path',loaded,'long tasks',raw.log.long.filter(([t])=>t>start.ready).slice(0,12));
    assert(loaded,'Calibrated facade did not become active');
    assert(!info.errors.length&&!info.crashes.length);
    for(const quality of ['mobile','low'])assert(!checks.find(q=>q.label==='return-'+quality).exterior);
    for(const quality of ['dynamic','high'])assert(checks.find(q=>q.label==='return-'+quality).exterior);
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
