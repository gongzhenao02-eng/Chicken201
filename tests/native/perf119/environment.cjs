'use strict';
// Supplemental tests for every planar pass. Distinct from the walking benchmark.
// Off-menu waypoints use a temporary copy of the South Stop destination. Gallery
// is an elevated photographer's lens. No manual layer selection or forced draws.
const {allocate,boot,observeGame,metrics,snapshot,diagnostics,write,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook,calibrated}=require('./scene.cjs'),{guest}=require('./visual.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');

const scenes=[
  ['quad','waterfront',null,4],
  ['lake','bridge',[-170,-24,0],8],
  ['basin','plaza',[143,-1,0],16],
  ['pool','fountain',[371,6,0],32],
  ['library','library',[124,51,0],64],
  ['visitor','visitor',[225,145,0],128],
  ['canal','gate',[166,242.45,0],256],
  ['gallery','lens',[94,18,0],512],
  ['sunset','pond',null,8,['gold','clear','summer']],
  ['night','academic',[-113,22,0],8,['night','clear','winter']],
  ['downpour','bridge',[-170,-24,0],8,['noon','downpour','spring']],
  ['starry','gate',null,256,['neutral','clear','autumn']]
];
function watch(){
  const {r,world}=inspect104,render=r.render;
  const rec=window.env105={counts:{},first:{},x:0};
  r.render=function(scene,cam){
    if(scene===world&&r.getRenderTarget()){
      const n=cam.layers.mask;
      rec.counts[n]=(rec.counts[n]||0)+1;
      rec.first[n]??={t:performance.now(),pos:cam.position.toArray(),size:[r.getRenderTarget().width,r.getRenderTarget().height]};
    }
    return render.apply(this,arguments);
  };
}
async function run(session,duration){
  const {p,info,folder}=session,d=drive(p);
  const {spawn}=JSON.parse(fs.readFileSync(path.join(folder,'native/pack/campus.json')));
  await p.addInitScript(guest,{spawn,exact:false});
  const start=await boot(session),metrics0=await metrics(session),passes={};
  await observeGame(p);await hook(p);
  start.calibration=await calibrated(p);
  const target=Number(process.env.DKU_SETTLE_MS||90000);
  await delay(Math.max(0,target-start.calibration.t+start.ready));
  await p.evaluate(watch);
  for(const [name,spot,position,mask,climate] of scenes){
    if(climate)await d.climate(...climate);
    await d.jump(spot,position);
    if(name==='starry'){
      await d.mark('stars/enable');
      await d.press('KeyX');
      await p.waitForFunction(()=>game104.s.starry93&&!game104.s.pending93,null,{timeout:30000});
    }
    if(name==='gallery'){
      await p.evaluate(()=>{
        const q=game104.s.data.lookouts[0];
        env105.old={eye:q.eye,at:q.at,fov:q.fov};
        Object.assign(q,{eye:[94,11,14],at:[94,12,31],fov:54});
      });
      await d.press('KeyO');
      await p.waitForFunction(()=>game104.s.sight);
      await d.raf(4);
    }
    await p.evaluate(()=>{env105.counts={};env105.first={}});
    const end=await d.sample('env-'+name,'waterfront',name==='gallery'?()=>d.sleep(duration):()=>d.turn(duration));
    const capture=await p.evaluate(()=>({counts:env105.counts,first:env105.first}));
    passes[name]={mask,...capture};
    console.log(name,mask,capture.counts);
    if(name==='gallery'){
      await d.press('Escape');
      await p.evaluate(()=>Object.assign(game104.s.data.lookouts[0],env105.old));
    }
    if(name==='starry'){
      assert(end.stars);await d.press('KeyX');
      await p.waitForFunction(()=>!game104.s.starry93&&!game104.s.pending93);
    }
    await d.raf(3);
  }
  await d.mark('end');
  return {info,start,passes,scenes,metrics0,metrics1:await metrics(session),...await snapshot(p)};
}
async function main(){
  const [folder,out,rounds='1',duration='3800',resolution='1080',quality='dynamic']=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  for(let i=1;i<=Number(rounds);i++){
    const base=path.join(out,'environment-'+i);
    if(fs.existsSync(base+'.json.gz'))continue;
    const session=await allocate(folder,{prefs:{resolution,quality}});
    try{
      session.folder=folder;
      const result=await run(session,+duration);
      assert(!result.info.crashes.length&&!result.info.errors.length);
      const missing=Object.entries(result.passes).filter(([,q])=>!q.counts[q.mask]).map(([k])=>k);
      if(missing.length)write(base+'-review.json.gz',result);
      assert(!missing.length,'Review viewpoints '+missing.join(', '));
      write(base+'.json.gz',result);
    }catch(e){await diagnostics(session.p,base+'-failure');throw e}
    finally{await session.close()}
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
