'use strict';
// Use only the web test's own ephemeral origin and server. No production saves.
// Exercise a real SW-only visit and the user-facing, reload-based recovery path.
const {allocate,boot,observeGame,snapshot,write,delay,diagnostics}=require('./session.cjs');
const {drive}=require('./drive.cjs');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');

async function main(){
  const [site,folder]=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site),{p,info,ctx}=session,d=drive(p);
  const logs={info};
  const local=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')||'null'));
  const confirm=async(before,label)=>{
    const next=await d.check(label);
    assert.equal(next.scene,before.scene);
    assert(Math.hypot(next.xy[0]-before.x,next.xy[1]-before.y)<.5,'position lost on '+label);
    assert(next.valid);
    const saved=await local();
    for(const k of ['owner','avatar','version','lang'])assert.equal(saved[k],before[k]);
    for(const k of ['progress','saved','seen','stamps'])for(const id of before[k]||[])assert((saved[k]||[]).includes(id),'missing '+k);
    return {xy:next.xy,scene:next.scene,progress:before.progress?.length,avatar:saved.avatar};
  };
  try{
    logs.start=await boot(session,{query:''});await observeGame(p);
    await d.jump('library');await d.turn(1900);
    await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:90000});
    const cache=logs.cache=await p.evaluate(async()=>{
      const worker=navigator.serviceWorker.controller;
      const check=await new Promise((done,reject)=>{
        const timer=setTimeout(()=>reject(Error('SW check timed out')),14000);
        const pipe=new MessageChannel();
        pipe.port1.onmessage=e=>{clearTimeout(timer);pipe.port1.close();done(e.data)};
        worker.postMessage('check',[pipe.port2]);
      });
      const keys=(await caches.keys()).filter(k=>k.startsWith('dku-native:'));
      const rows=[];
      for(const k of keys)rows.push([k,(await (await caches.open(k)).keys()).length]);
      return {check,rows,storage:await navigator.storage.estimate()};
    });
    assert(cache.check&&cache.rows.length===1);
    console.log('SW cache',cache.rows,cache.storage.usage);
    await d.sleep(5400);
    const saved=await local(),at=await d.check('saved');
    assert(saved?.owner==='guest'&&Math.hypot(at.xy[0]-saved.x,at.xy[1]-saved.y)<.5);
    await p.goto('about:blank');
    await session.stopHost();
    await ctx.setOffline(true);
    logs.offline=await boot(session,{query:''});await observeGame(p);
    assert(!await p.evaluate(()=>navigator.onLine)&&logs.offline.sw);
    logs.restore=await confirm(saved,'offline');
    await d.jump('pitch-ramp');await d.turn(1250);await d.jump('brook-walk');await d.move(750);
    await d.visitAB();await d.floor(1);await d.floor(0);await d.reset();
    await d.dorm('H');await d.outside('H');await d.npc();await d.jump('plaza');
    await d.turn(800);
    logs.beforeLoss=await snapshot(p,false);
    const current=await d.check('before loss');
    logs.extension=await p.evaluate(()=>{
      const gl=document.querySelector('#world').getContext('webgl2'),feature=gl.getExtension('WEBGL_lose_context');
      if(!feature)return false;
      feature.loseContext();return true;
    });
    if(!logs.extension){console.log('WEBGL_lose_context unavailable');return}
    await p.waitForSelector('#campusEntry.failed[open]',{timeout:7000});
    logs.lost=await p.evaluate(()=>({events:bench104.events,status:document.querySelector('#enterStatus').textContent,
      safe:document.querySelector('#enterSafe').href,btn:document.querySelector('#enterRetry').textContent}));
    assert(logs.lost.events.some(e=>e[0]==='lost')&&logs.lost.safe.includes('safe=1'));
    const guarded=await local();
    assert(Math.hypot(guarded.x-current.xy[0],guarded.y-current.xy[1])<.5);
    await Promise.all([p.waitForEvent('domcontentloaded'),p.click('#enterRetry')]);
    logs.retry=await boot(session,{reloaded:true});await observeGame(p);
    logs.recovered=await confirm(guarded,'retry');
    await d.move(800,'KeyW');await d.turn(1600);
    logs.end=await snapshot(p,false);
    console.log('offline and context retry',logs.restore,logs.recovered,logs.lost.status);
    assert(!info.crashes.length&&!info.errors.length,JSON.stringify(info.errors));
    logs.ok=true;
  }catch(e){
    await diagnostics(p,path.join(folder,'failure'));throw e;
  }finally{write(path.join(folder,'recovery.json.gz'),logs);await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
