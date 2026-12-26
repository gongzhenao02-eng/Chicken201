'use strict';
// Instrument actor template acquisition, fitting, texture staging and eviction
// only in this browser. The uninstrumented route is the performance comparison.
const {allocate,boot,observeGame,write,snapshot,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function instrument(site){
  let text=fs.readFileSync(path.join(site,'native/npc-director/actors.mjs'),'utf8');
  function splice(a,b){
    assert.equal(text.split(a).length,2,'Unexpected actor implementation at '+a);
    text=text.replace(a,b);
  }
  splice(' const cache=new Map(),queue=[];',String.raw` const cache=new Map(),queue=[];
 const t=()=>performance.now(),events=[];
 const record=(kind,key,data={})=>events.push({t:t(),kind,key,...data});
 window.guides105={events,get stats(){return stats},async survey(all){
   for(const row of cast)if(all||director.all().some(r=>r.n.cast===row.id)){
     const start=t();
     const e=acquire(row);const model=await e.task;
     if(!model)throw Error('Actor unavailable '+row.id);
     const holder=copyGuide(model);
     record('test',row.id,{bytes:model.bytes,duration:t()-start,clips:model.clips.length,
        gaits:Object.fromEntries(Object.entries(model.gaits).map(([k,v])=>[k,v?.forwardPerCycleSecond]))});
     release(e);
     await new Promise(requestAnimationFrame);
   }
 }};`);
  splice('stats.evictions++;','stats.evictions++;record("evict",e.key);');
  splice('  let entry=cache.get(key);','  let entry=cache.get(key);record(entry?"hit":"ask",key);');
  splice('  if(!entry||--entry.refs)return;','  if(!entry||--entry.refs)return;record("release",entry.key);');
  splice('   const before=performance.now();','   const which=String(task.prepare).slice(0,110);const before=performance.now();');
  splice('   stats.stages++;','   record("stage","",{which,ms:t()-before});stats.stages++;');
  splice('  const valid=()=>entry.refs>0','  const start=t();const valid=()=>entry.refs>0');
  splice('  let saved=false;','  record("parsed",row.id,{ms:t()-start});let saved=false;');
  splice('   saved=true;entry.model=base;','   saved=true;entry.model=base;record("ready",row.id,{ms:t()-start,bytes:base.bytes});');
  return text;
}
async function main(){
  const [site,folder,kind='route']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const s=await allocate(site,{context:{serviceWorkers:'block'}}),{p,info}=s,d=drive(p);
  try{
    const src=instrument(site);
    await p.route(s.url+'npc-director/actors.mjs',r=>r.fulfill({body:src,contentType:'text/javascript'}));
    if(process.env.DKU_BIND==='fallback')await p.route('**/pack/guides105/*.bin',q=>q.fulfill({status:200,body:'invalid'}));
    const start=await boot(s,{query:'?modules=raw&profile=1'});await observeGame(p);
    await delay(1750);
    if(kind==='route')for(let i=0;i<2;i++){
      await d.mark('lap/'+i);
      await d.move(3560,'KeyW',true);
      for(const key of ['plaza','academic','library','academic','plaza','waterfront','north-stop','pitch-ramp','north-stop','gate']){
        await d.jump(key);await d.turn(1240);
      }
    }
    else await p.evaluate(all=>guides105.survey(all),kind==='all');
    await d.mark('end');await d.sleep(340);
    const {events,stats}=await p.evaluate(()=>({events:guides105.events,stats:guides105.stats}));
    write(path.join(folder,'guides.json.gz'),{kind,start,info,events,stats,...await snapshot(p)});
    console.log('Loaded fitted vs solver, max stage ms',stats.fitted,stats.retargeted,stats.maxStageMs);
    const select=k=>events.filter(r=>r.kind===k);
    console.log('asks hits releases evictions',...['ask','hit','release','evict'].map(k=>select(k).length));
    console.log('peak model MiB',Math.max(...select('ready').map(q=>q.bytes/1048576)));
    assert(select('ready').length>0&&!info.errors.length&&!info.crashes.length);
    if(kind==='survey')assert.equal(select('test').length,26);
    if(kind==='all')assert.equal(select('test').length,45);
    if(process.env.DKU_BIND==='fitted')assert(stats.fitted>0&&stats.retargeted===0,'Unexpected runtime retarget');
    if(process.env.DKU_BIND==='fallback')assert(stats.retargeted>0&&stats.fitted===0,'Missing runtime fallback');
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await s.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={instrument};
