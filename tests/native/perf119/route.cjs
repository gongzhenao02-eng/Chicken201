'use strict';
const {allocate,boot,observeGame,snapshot,write,metrics,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');

// Read only this disposable browser's processes, once after the route and
// before serialising a large profile into the JS heap. No intervals, forced
// GCs or system-wide memory attribution in the timed drive.
async function footprint(session){
  const {spawnSync}=require('node:child_process');
  try{
    const list=(await session.top.send('SystemInfo.getProcessInfo')).processInfo;
    const ids=list.map(p=>p.id);
    const p=spawnSync(process.env.PYTHON||'python',['-B','-u',path.join(__dirname,'memory.py')],
      {input:JSON.stringify(ids)+'\n',encoding:'utf8',timeout:6000,windowsHide:true});
    if(p.status!==0)throw p.error||Error(p.stderr.slice(-200));
    const os=JSON.parse(p.stdout);
    const gpu=Object.values(os.gpu);
    const sum=(rows,k)=>rows.length&&rows.every(v=>Number.isFinite(v[k]))?
      rows.reduce((a,b)=>a+b[k],0):null;
    const complete=os.processes.length===ids.length;
    return {os,list,complete,rss:complete?sum(os.processes,'rss'):null,
      private:complete?sum(os.processes,'private'):null,dedicated:sum(gpu,'dedicated'),shared:sum(gpu,'shared')};
  }catch(e){
    console.warn('Browser footprint not available:',String(e));
    return null;
  }
}
async function park(d,name,segment,point,ms,action='turn'){
  await d.jump(point);
  await d.sample(name,segment,()=>action==='turn'?d.turn(ms):action==='stay'?d.sleep(ms):d.move(ms,'KeyW',action==='run'));
}
// A 17 ms wall-clock discrepancy on the board can put the next turn on
// opposite sides of a curb. Count completed physical steps for these five
// key holds. No position, velocity, simulation time or input vector is set.
// Key events go through the same handler as the real-key trials. If the
// game batches ticks, handle transitions within the current batch only.
async function boardSteps(p){
  return p.evaluate(()=>new Promise((resolve,reject)=>{
    const {s}=game104,travel=s.travel,old=travel.step,canvas=document.querySelector('#world');
    const rows=bench104.boardSteps=[];
    // Return along the middle of the gate. The outer lane can hit the
    // island after just one extra D tick when there are two steps per frame.
    const plan=[['KeyW',168],['KeyA',40],['KeyD',40],['KeyS',72,true],['KeyW',56]]
      .flatMap(r=>[r,['',14]]);
    const own=Object.hasOwn(travel,'step');
    let phase=-1,elapsed=0,withinFrame=false,replayed=0,done=false;
    const event=(code,down,shift=false)=>canvas.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{
      code,key:code==='ShiftLeft'?'Shift':code.slice(-1).toLowerCase(),bubbles:true,cancelable:true,shiftKey:shift
    }));
    const press=([key,,run],down)=>{
      if(run&&down)event('ShiftLeft',true,true);
      if(key)event(key,down,!!run);
      if(run&&!down)event('ShiftLeft',false);
    };
    function stop(error){
      if(done)return;
      done=true;clearTimeout(timer);
      if(own)travel.step=old;else delete travel.step;
      if(error){
        if(plan[phase])press(plan[phase],false);
        reject(error);
      }else resolve(rows);
    }
    const timer=setTimeout(()=>stop(Error('Board trial timed out')),20000);
    function next(){
      if(done)return;
      if(phase>=0){
        const cur=plan[phase];
        press(cur,false);
        rows.push({key:cur[0],wanted:cur[1],ticks:elapsed,replayed,t:performance.now(),pos:s.world(s.x,s.y),valid:s.clear(s.x,s.y)});
      }
      elapsed=0;replayed=0;
      if(++phase===plan.length){stop();return}
      press(plan[phase],true);
    }
    // The production loop reads input once per frame. During a multi-tick
    // frame a queued key transition otherwise misses by 1..7 ticks on a
    // slower GPU. Replay *only the input* on remaining ticks of that frame.
    // Never override positions, collisions, clocks or any profiling values.
    // motion.cjs separately measures real keyboard latency and skating.
    travel.step=function(...args){
      if(withinFrame){
        const [key,,run]=plan[phase];
        const dx=Number(key==='KeyD')-Number(key==='KeyA');
        const dy=Number(key==='KeyS')-Number(key==='KeyW');
        [args[1],args[2]]=game104.orbit.intent(dx,dy);args[3]=!!run;
        replayed++;
      }
      const result=old.apply(this,args);
      if(++elapsed===plan[phase][1]){
        next();withinFrame=true;
        queueMicrotask(()=>{withinFrame=false});
      }
      return result;
    };
    next();
  }));
}

// Isolated stream test: start with the same walking budget, then enter each
// destination cold once and repeat both the track and the creek.
async function stream(session,speed){
  const d=drive(session.p,speed);
  await d.sample('walk','walk',()=>d.move(3800));
  await d.sample('run-jump','run',()=>d.move(4000,'KeyW',true,3));
  await d.sample('turn','south',()=>d.turn(3200,2));
  const spots=['pitch-ramp','brook-walk','plaza','library','waterfront','bridge','academic',
    'north-stop','forest','dense','gate','pitch-ramp','brook-walk'];
  for(const [n,point] of spots.entries())await park(d,point+(n>10?'-return':''),'tour',point,1190);
}

// Resolve running-distance drift and the first-visit cost independently.
// Return to the same measured turn location, then repeat a stationary arc.
async function spin(session,speed){
  const d=drive(session.p,speed);
  await d.sample('walk','walk',()=>d.move(3800));
  await d.sample('run-jump','run',()=>d.move(4000,'KeyW',true,3));
  await d.sample('turn','south',()=>d.turn(3200,2));
  for(const [place,key] of [['spin-gate','south'],['dense','tour'],['brook-walk','brook'],['waterfront','waterfront']]){
    await d.jump(place,place==='spin-gate'?[166.111,222.6,0]:null);
    await d.sleep(620);
    for(const part of ['first','repeat'])
      await d.sample(place+'-'+part,key,()=>d.turn(4800,3));
  }
}
// Separate floors and early visits from the point at which the full outdoor
// program may first take over, about halfway through the long campus route.
// Both laps use normal controls and real map buttons, including the return.
async function interiors(session,speed){
  const d=drive(session.p,speed);
  await d.mark('approach/entry');
  await d.move(2750);
  for(const pass of ['first','repeat']){
    const name=pass==='first'?'ab':'ab2';
    await d.visitAB(name);
    await d.sample('atrium-'+pass,'AB',()=>d.turn(5100,2));
    for(const k of [1,2,0]){
      await d.floor(k);
      await d.sample('level'+(k+1)+'-'+pass,'AB',()=>d.turn(3650));
    }
    await d.reset(name);
    await d.raf(5);
    for(const hall of ['A','H']){
      await d.dorm(hall);
      await d.sample('hall'+hall+'-'+pass,'indoor',()=>d.turn(3900));
    }
    await d.outside('H');
    await d.jump('academic');
    await d.mark('approach/'+pass);
    await d.turn(4300);
  }
}
async function normal(session,speed,short){
  const {p}=session,d=drive(p,speed);
  await d.sample('spawn','south',()=>d.sleep(1200));
  await d.sample('walk','walk',()=>d.move(3850));
  await d.sample('run-jump','run',()=>d.move(4200,'KeyW',true,3));
  await d.sample('turn','south',()=>d.turn(3200,2));
  await d.sample('pointer','south',()=>d.mouse());
  await park(d,'sports','sports','pitch-ramp',4000);
  await park(d,'brook','brook','brook-walk',4000);
  await park(d,'plaza','plaza','plaza',3600);
  await park(d,'library','library','library',3600);
  await park(d,'waterfront','waterfront','waterfront',4450);
  await park(d,'mirror','waterfront','waterfront',2400,'walk');
  await park(d,'bridge','waterfront','bridge',3700);
  await park(d,'academic','plaza','academic',3600);
  await d.visitAB();
  await d.sample('ab-atrium','AB',()=>d.turn(3620));
  if(!short)for(const k of [1,2,0]){
    await d.floor(k);await d.sample('ab-'+(k+1),'AB',()=>d.turn(2570));
  }
  await d.reset();await d.sleep(260);
  await d.dorm('A');await d.sample('dorm-a','indoor',()=>d.turn(3020));
  if(!short){await d.dorm('H');await d.sample('dorm-h','indoor',()=>d.turn(2950))}
  await d.outside(short?'A':'H');
  await d.menu();
  if(short)return;
  await park(d,'residence','residence','north-stop',3500);
  await park(d,'pickup','residence','food-pickup-locker',3300);
  await park(d,'forest','south','sw-turn',3500);
  await park(d,'dense','plaza','dense',4800);
  await d.jump('gate');await d.press('KeyF');
  assert(!(await d.check('board')).pace);
  await d.sample('skate','skate',async()=>{
    if(speed===1&&process.env.REALTIME_BOARD!=='1'){
      const rows=await boardSteps(p);
      console.log('board ticks',rows.map(q=>q.ticks).join('/'));
      assert(rows.every(q=>q.valid&&q.ticks===q.wanted));
      return;
    }
    await d.move(2800,'KeyW');await d.move(670,'KeyA');await d.move(720,'KeyD');
    await d.move(1200,'KeyS',true);await d.move(930,'KeyW');
  });
  await d.press('KeyF');
  await park(d,'sports-2','sports','pitch-ramp',4000);
  await park(d,'brook-2','brook','brook-walk',4000);
  await d.jump('waterfront');
  for(const [name,mode,rain,season] of [
    ['gold','gold','clear','summer'],['night','night','clear','winter'],
    ['storm','noon','downpour','spring'],['clearing','neutral','clear','autumn']
  ]){
    await d.climate(mode,rain,season);
    await d.sample(name,'waterfront',()=>d.turn(3600));
  }
  await d.visitAB('ab2');await d.sample('ab-revisit','AB',()=>d.turn(2800));await d.reset('ab2');
  await d.npc('08:05');
  await d.sample('schedules','south',()=>d.turn(4800));
  await d.jump('south-gate');
  await d.mark('menu/loop');
  await d.press('KeyM');await d.click('[data-loop=clockwise]');await d.closed();
  await d.sample('loop','tour',()=>d.sleep(5300));await d.press('KeyA');
  await d.menu();
}
async function sizes(session,speed){
  const {p}=session,d=drive(p,speed);
  await d.sleep(500);
  for(const k of ['1080','auto','720','1440','2160','1080']){
    const dimensions=await d.resolution(k);console.log(k,dimensions);
    await d.jump('plaza');
    await d.sample('size-'+k,'plaza',()=>d.turn(5000));
    await p.evaluate(k=>observe104(k),k);
  }
}
async function main(){
  const [folder,out,kind='normal',rounds='1',speed='1',resolution='1080',quality='dynamic']=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  for(let i=1;i<=Number(rounds);i++){
    const base=path.join(out,kind+'-'+i);
    if(fs.existsSync(base+'.json.gz')){
      assert(fs.existsSync(base+'-warm.json.gz'),'Partial recording. Archive it before repeating the pair at '+base);
      console.log('exists',base);continue;
    }
    console.log('round',i,folder,kind,new Date().toISOString());
    const session=await allocate(folder,{prefs:{resolution,quality}});
    const {p,info,dev}=session;
    try{
      const start=await boot(session);
      const metrics0=await metrics(session);
      await observeGame(p);
      const {hook,calibrated,watchPasses}=require('./scene.cjs');
      await hook(p);await watchPasses(p);
      if(kind==='settled'||kind==='sizes'){
        start.settled=await calibrated(p);
        const target=Number(process.env.DKU_SETTLE_MS||90000);
        await delay(Math.max(0,target-start.settled.t+start.ready));
        start.exploration=await p.evaluate(()=>performance.now());
        console.log('Calibrated materials, delay since active',start.settled,start.exploration-start.ready);
      }
      if(kind==='sizes')await sizes(session,+speed);
      else if(kind==='spin')await spin(session,+speed);
      else if(kind==='interiors')await interiors(session,+speed);
      else if(kind==='stream')await stream(session,+speed);
      else await normal(session,+speed,kind==='short');
      await p.evaluate(()=>{mark104('end');observe104('route')});
      const metrics1=await metrics(session);
      metrics1.processMemory=await footprint(session);
      const data=await snapshot(p);
      const {raw}=data;
      console.log('finish',raw.rows.length,raw.gpu,raw.regions?.remaining,raw.guides,info.errors.length);
      assert(raw.overwritten<=0&&raw.regions.remaining===0);
      assert.equal(info.errors.length,0);
      write(base+'.json.gz',{info,start,metrics0,metrics1,...data});
      await p.waitForFunction(()=>!!navigator.serviceWorker?.controller,null,{timeout:70000});
      // Warm reload with the previous guest's progress intact. Record the actual
      // saved position separately; align all timed route activity on fresh boots.
      const prior=await p.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')));
      await p.goto('about:blank');
      const warm=await boot(session);
      await observeGame(p);
      const resumed=await p.evaluate(()=>check104('restore'));
      console.log('restored',prior.scene,prior.x,prior.y,resumed.xy);
      assert.equal(resumed.scene,prior.scene);
      assert(Math.hypot(resumed.xy[0]-prior.x,resumed.xy[1]-prior.y)<.5);
      await delay(2100);
      write(base+'-warm.json.gz',{info,start:warm,prior:{scene:prior.scene,x:prior.x,y:prior.y},...await snapshot(p)});
    }catch(e){
      console.error('FAIL',e);await diagnostics(p,base);
      write(base+'-partial.json.gz',{info,...await snapshot(p).catch(()=>({}))});
      throw e;
    }finally{await session.close()}
    await delay(650);
  }
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={normal,sizes,park,boardSteps,footprint};
