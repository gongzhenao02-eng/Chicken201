'use strict';
// Continuous session. No forced GC, capture, download or snapshot during timed play.
// Every main render (including unlabelled intervals) is recorded as one float64
// timestamp. Page rAF and game submits are independent streams.
const {allocate,boot,observeGame,write,snapshot,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs');
const {chat}=require('./social.cjs'),{meter}=require('./telemetry.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function lap(d,ms){
  await d.jump('south-gate');await d.press('KeyM');
  await d.mark('route/clockwise');await d.click('[data-loop=clockwise]');await d.closed();
  const start=Date.now();
  // Poll once per second. Keep frequent sampling available to reproduce
  // the initial diagnostic trace without adding it to the acceptance run.
  const tick=process.env.LOOP_PROBE_MS?Math.max(40,+process.env.LOOP_PROBE_MS):1000;
  let previous,stuck=0;
  while(Date.now()-start<ms){
    const left=start+ms-Date.now();
    await delay(Math.max(1,Math.min(tick,left)));
    const state=await d.check('loop/path');
    if(previous&&Math.hypot(...previous.map((v,i)=>v-state.pos[i]))<.05)stuck++;
    else stuck=0;
    previous=state.pos;
    if(stuck>=2)break;
  }
  await d.press('KeyA');await d.raf(4);await d.mark('route/end');
}
async function cycle(p,d,n,full){
  await d.jump('gate');
  await d.sample('gate','south',()=>d.turn(1900));
  await d.sample('run','run',()=>d.move(4800,'KeyW',true,4));
  await d.press('KeyF');
  await d.sample('skate','skate',async()=>{
    await d.move(4500);await d.move(720,'KeyA');await d.move(760,'KeyD');await d.move(1800,'KeyS');
  });
  await d.press('KeyF');
  for(const [point,segment] of [['pitch-ramp','sports'],['brook-walk','brook'],['library','plaza'],
    ['north-stop','residence'],['food-pickup-locker','residence'],['bridge','waterfront'],['academic','AB']]){
    await d.jump(point);
    await d.sample('spin-'+point,segment,()=>d.turn(2650,2));
  }
  await d.visitAB();
  await d.sample('first-floor','AB',()=>d.turn(1850));
  for(const k of [1,2,0]){
    await d.floor(k);await d.sample('floor'+k,'AB',()=>d.turn(1500));
  }
  await d.reset();
  for(const letter of ['A','BCDEFGH'[n%7],'H']){
    await d.dorm(letter);await d.sample('hall-'+letter,'indoor',()=>d.turn(1690));
    await d.outside(letter);
  }
  await d.menu();await d.npc(n%2?'12:25':'17:22');
  await d.jump('waterfront');
  for(const [mode,rain,season] of [['gold','clear','summer'],['night','clear','winter'],
    ['noon','downpour','spring'],['neutral','clear','autumn']]){
    await d.climate(mode,rain,season);await d.sample('water-'+mode,'waterfront',()=>d.turn(2250));
  }
  await d.jump('plaza');await d.mouse();
  await d.npc('08:05');
  await lap(d,full);
}
async function main(){
  const [site,folder,seconds='1800',mode='normal']=process.argv.slice(2);
  const duration=Number(seconds);
  fs.mkdirSync(folder,{recursive:true});
  if(fs.existsSync(path.join(folder,'memory.jsonl')))throw Error('Please select a new test directory');
  const session=await allocate(site),{p,info}=session;
  const d=drive(p,mode==='smoke'?.16:1);
  let telemetry;
  const social=[];
  try{
    const start=await boot(session,{query:''});
    await observeGame(p);await hook(p);await delay(2800);
    telemetry=await meter(session,folder,duration);
    await d.jump('gate');await delay(550);
    await telemetry.read('start-gate',true);telemetry.start(mode==='smoke'?7000:20000);
    await d.mark('soak/start');
    const from=Date.now();
    social.push(await chat(p,d));
    let lapCount=0;
    while(Date.now()-from<duration*1000){
      await d.mark('cycle/'+lapCount);
      const longRoute=mode==='normal'&&lapCount===1&&duration>850;
      await cycle(p,d,lapCount,longRoute?730000:32000);
      await d.jump('gate');await delay(480);await telemetry.read('gate-'+lapCount);
      lapCount++;
      if(mode==='smoke')break;
      // The actor can be on a different leg of a scheduled walk at a
      // repeat visit. Keep this outcome in the record instead of relocating it.
      if(lapCount%3===0&&Date.now()-from<duration*1000-30000){
        try{social.push(await chat(p,d));}
        catch(e){
          social.push({error:e.message.slice(0,240)});
          console.warn('Repeat interaction',social.at(-1));
          await d.press('Escape');await d.close();await d.press('KeyA');await d.raf(4);
        }
        await d.jump('gate');await d.sleep(480);
      }
    }
    await d.mark('soak/stop');
    assert.equal((await d.check('soak/end')).scene,'campus');
    const end=await telemetry.stop();
    await telemetry.read('end-gate',true);
    const out={info,start,end,social,lapCount,loopProbeMs:Number(process.env.LOOP_PROBE_MS||1000),...await snapshot(p,false)};
    write(path.join(folder,'raw.json.gz'),out);
    console.log('completed',JSON.stringify(end),'cycles',lapCount,'interactions',social.length);
    assert(!info.errors.length&&!info.crashes.length);
    assert(!out.log.events.some(e=>e[0]==='lost'));
  }catch(e){
    await diagnostics(p,path.join(folder,'failure'));
    if(telemetry){
      await telemetry.stop().catch(()=>{});
      try{write(path.join(folder,'partial.json.gz'),{info,social,...await snapshot(p,false)})}catch{}
    }
    throw e;
  }finally{telemetry?.close();await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
