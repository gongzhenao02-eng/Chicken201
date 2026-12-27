'use strict';
// Keep an expensive campus view on screen throughout asynchronous calibration.
// This separates the first draw of the final program from indoor transitions.
// Use a new process per trial. Never infer a physical present from a GL call.
const {allocate,boot,observeGame,write,delay,snapshot,diagnostics}=require('./session.cjs');
const {track,observeDraws}=require('./mirrors.cjs');
const {drive}=require('./drive.cjs'),{hook,calibrated}=require('./scene.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');

async function run(){
  const [site,folder,spot='academic',sample='moving',resolution='1080']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const s=await allocate(site,{prefs:{resolution}}),{p,info}=s,d=drive(p);
  try{
    await p.addInitScript(track);
    const start=await boot(s);
    await observeGame(p);await hook(p);await p.evaluate(observeDraws);
    await d.sleep(1270);await d.jump(spot);
    await d.mark('play/calibration',spot==='academic'?'plaza':'waterfront');
    let n=0;
    while(n++<90){
      if(sample==='moving')await d.turn(3330);else await delay(3100);
      if(await p.evaluate(()=>mirror105.changes.some(q=>q.len>99000&&q.layer===1)))break;
    }
    const end=await calibrated(p,7000);
    await d.turn(3450);await d.mark('end');
    const log=await p.evaluate(()=>mirror105);
    const raw=await snapshot(p);
    write(path.join(folder,'activation.json.gz'),{info,start,spot,sample,end,gl:log,...raw});
    const programs=log.programs.filter(q=>q.shaders.some(a=>a.len>99000));
    console.log('calibration',Math.round(end.t-start.ready),programs.length,end.ext);
    for(const q of programs)console.log(q.id,Math.round(q.at),Math.round(q.ready),Math.round(q.firstUse));
    const rows=raw.raw.rows,fields=raw.raw.fields;
    const offset=raw.log.markers.find(m=>m.selected).t-raw.raw.events.find(e=>e.kind==='segment').atMs;
    const a=raw.log.markers.find(m=>m.name==='play/calibration').t;
    const startOf=idx=>rows[idx][0]+offset;
    const peak=(k,i)=>rows[i][fields.indexOf(k)];
    for(const k of ['callbackMs','frameCpuMs','gpuMs']){
      let i=0,v=0;
      for(let j=0;j<rows.length;j++)if(startOf(j)>=a+500&&peak(k,j)>v){v=peak(k,j);i=j}
      console.log(k,v.toFixed(1),Math.round(startOf(i)));
    }
    for(const q of log.slow.filter(q=>q.t>a+500&&q.ms>=5)){
      console.log(q.key,Math.round(q.t),q.ms.toFixed(1),q.id??'-',q.arg??'-',q.drawing?.layer??'-');
    }
    assert(programs.some(q=>q.firstUse)&&!raw.raw.overwritten);
    assert(start.focus&&!info.errors.length&&!info.crashes.length&&!raw.log.visibility.some(([t,v,f])=>t>=start.ready&&(!f||v!=='visible')));
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await s.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
