'use strict';
// Exercise the real sports directory, the four public floors,
// 3 conversation panels and interactive games. Do not move objects via CDP.
// Game canvas callbacks are a separate timeline from the campus WebGL loop.
const {allocate,boot,observeGame,snapshot,diagnostics,metrics,write,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');

async function enter(d){
  await d.mark('menu/gym');
  await d.panel('boot');await d.raf();
  await d.mark('enter/gym','indoor');
  await d.click('dialog[open] [data-semantic=field111]');
  await d.closed();await d.raf(5);
  assert.equal((await d.check('arrived/gym')).scene,'sports-complex');
}
async function walkTo(d,name){
  await d.mark('menu/gym-'+name);
  await d.press('KeyM');await d.raf(3);
  await d.mark((name==='exit'?'exit/':'floor/')+'gym-'+name,'indoor');
  await d.click('#field111 [data-field="'+name+'"]');
  await d.closed();await d.raf(5);
  const point=await d.check('arrived/gym-'+name);
  assert.equal(point.scene,name==='exit'?'campus':'sports-complex');
  assert(point.valid);
}
async function interact(p,d,name,seconds=2,posture=0){
  await d.mark('menu/minigame-'+name);
  const start=await p.evaluate(()=>{window.practice119=true;return performance.now()});
  const key=await p.evaluate(()=>game104.s.prefs.bind);
  await d.press('Key'+key);await d.raf(2);
  await d.click('#field111 [data-field=start]');
  await p.locator('#field111[data-mode=game] '+(name==='volley'?'canvas':'#drills111[data-id="'+name+'"]')).first().waitFor({state:'visible',timeout:6000});
  const ready=await p.evaluate(()=>performance.now());
  if(typeof posture==='function')await posture();
  else if(posture)await delay(posture);
  await d.press('Space');
  if(name==='volley'){
    await p.keyboard.down('ArrowLeft');await delay(225);await p.keyboard.up('ArrowLeft');
    await delay(seconds*250);await d.press('Space');
    await p.keyboard.down('ArrowRight');await delay(130);await p.keyboard.up('ArrowRight');
    await delay(seconds*650);
  }else if(name==='hoops'){
    await delay(540);await d.press('Space');await delay(1200);await d.press('Space');
  }else{
    await delay(1900);for(const k of ['Digit2','Digit4','Digit3']){await d.press(k);await delay(180)}
  }
  await d.press('Escape');await d.raf(2);await d.click('#field111 [data-field=close]');
  await d.closed();await d.raf(3);
  const result=await p.evaluate(({start,ready,name})=>{
    window.practice119=false;
    const stop=performance.now(),gaps=games119.filter(x=>x[0]>=start&&x[0]<=stop);
    return {start,ready,stop,name,ms:ready-start,n:gaps.length,peak:Math.max(...gaps.map(x=>x[1])),gaps};
  },{start,ready,name});
  console.log('minigame',name,'ready',Math.round(result.ms),'peak',Math.round(result.peak),'callbacks',result.n);
  return result;
}
async function exercise(session,duration,practice=true){
  const {p,info}=session,d=drive(p);
  const diagnostic=!!process.env.DKU_TRACE_SPORTS;
  if(diagnostic)await p.addInitScript(require('./mirrors.cjs').track);
  const start=await boot(session),metrics0=await metrics(session);
  await observeGame(p);
  if(diagnostic){
    await require('./scene.cjs').hook(p);
    await p.evaluate(require('./mirrors.cjs').observeDraws);
  }
  await p.evaluate(()=>{
    window.games119=[];let previous=performance.now();
    requestAnimationFrame(function record(){
      const now=performance.now();
      if(window.practice119)games119.push([now,now-previous]);
      previous=now;requestAnimationFrame(record);
    });
  });
  const apps=[];
  await enter(d);
  for(const name of ['main','arc','pool','stairs2','squash','dance','track','rail','row','stairs4',
                      'line','table','volley','hoops','flight','main-again']){
    if(name!=='main')await walkTo(d,name==='main-again'?'main':name);
    const at=await d.sample('gym-'+name,'indoor',()=>d.turn(duration));
    assert(at.valid);
    if(practice&&['volley','hoops','flight'].includes(name))apps.push(await interact(p,d,name));
  }
  await walkTo(d,'exit');
  await d.sample('gym-exit','south',()=>d.turn(duration));
  await d.mark('end');
  const mirrors=diagnostic?await p.evaluate(()=>mirror105):undefined;
  return {start,info,apps,mirrors,metrics0,metrics1:await metrics(session),...await snapshot(p)};
}
async function main(){
  const [site,out,rounds='1',duration='2200']=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  for(let i=1;i<=Number(rounds);i++){
    const file=path.join(out,'sports-'+i+'.json.gz');
    if(fs.existsSync(file))continue;
    const session=await allocate(site);
    try{
      const r=await exercise(session,+duration);
      assert(!r.info.crashes.length&&!r.info.errors.length&&!r.raw.overwritten);
      assert.equal(r.apps.length,3);
      write(file,r);
    }catch(e){await diagnostics(session.p,path.join(out,'failure'));throw e}
    finally{await session.close()}
  }
}
module.exports={enter,walkTo,interact,exercise};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
