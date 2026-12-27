'use strict';
// Distinguish retention by the app from retention by automation ElementHandles.
// Run on an isolated test origin. Never hold nodes while measuring gameplay.
const {allocate,boot,observeGame,metrics,write,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs');
const assert=require('node:assert/strict'),path=require('node:path');

async function main(){
  const [site,folder]=process.argv.slice(2);
  const session=await allocate(site),{p,dev,info}=session,d=drive(p);
  const snapshots=[],retained=[];
  async function capture(label){
    await delay(200);
    for(let i=0;i<2;i++){
      await dev.send('HeapProfiler.collectGarbage');
      await d.raf(4);
    }
    const cdp=await metrics(session);
    const visible=await p.evaluate(()=>document.getElementsByTagName('*').length);
    snapshots.push({label,cdp,visible});
    console.log(label,visible,cdp.nodes,cdp.jsEventListeners,Math.round(cdp.JSHeapUsedSize/1048576));
    return cdp;
  }
  async function pages(mode){
    for(let i=0;i<8;i++){
      await d.press('KeyM');
      const sel='dialog[open] [data-loop=clockwise]';
      if(mode==='control')retained.push(await p.waitForSelector(sel,{state:'attached'}));
      else await p.locator(sel).waitFor({state:'attached'});
      await d.raf();await d.click('[data-loop=south-gate]');await d.closed();await d.raf(2);
    }
    await d.press('KeyR');await d.raf(2);await d.close();
  }
  try{
    const start=await boot(session,{query:''});await observeGame(p);await delay(2600);
    await pages();await capture('warm');
    await pages();const before=await capture('locator');
    await pages('control');await capture('held');
    for(const el of retained)await el.dispose();
    const after=await capture('released');
    await pages();await capture('locator-2');
    await pages();await capture('locator-3');
    await d.jump('gate');await d.menu();await capture('ui-1');
    await d.jump('gate');await d.menu();await capture('ui-2');
    await d.jump('gate');await d.menu();await capture('ui-3');
    write(path.join(folder,'dom.json'),{info,start,snapshots});
    console.log('retained listeners after disposing handles',after.jsEventListeners-before.jsEventListeners);
    assert.equal(info.errors.length+info.crashes.length,0);
  }finally{for(const el of retained)await el.dispose().catch(()=>{});await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
