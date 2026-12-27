'use strict';
// Mobile here means emulated touch / viewport / DPR in desktop Chrome.
// CPU slowdown affects the renderer only. Never pool these runs with desktop.
const {allocate,boot,observeGame,write,snapshot,delay,diagnostics}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{park}=require('./route.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');

async function touch(session,d,out){
  const {p,dev}=session;
  async function contact(type,x,y){
    await dev.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1,radiusX:4,radiusY:4,force:1}]});
  }
  await p.locator('#pad').waitFor({state:'visible',timeout:5000});
  const box=await p.locator('#pad').boundingBox();
  const x=box.x+box.width/2,y=box.y+box.height/2;
  const start=await d.check('pad-start');
  await d.sample('touch-run','run',async()=>{
    await contact('touchStart',x,y);
    for(let i=1;i<=12;i++){await contact('touchMove',x,y-i*box.height/22);await delay(18)}
    await delay(2600);await contact('touchEnd');await delay(180);
  });
  const moved=await d.check('pad-stop');
  assert(Math.hypot(moved.pos[0]-start.pos[0],moved.pos[1]-start.pos[1])>1,'Joystick failed to move');
  const point=await p.evaluate(()=>{
    for(const y of [.52,.46,.34,.56])for(const x of [.66,.72,.57,.62]){
      const a=x*innerWidth,b=y*innerHeight;if(document.elementFromPoint(a,b)?.id==='world')return [a,b,innerWidth];
    }
  });
  assert(point,'No exposed input area on the canvas');
  await d.sample('touch-look','south',async()=>{
    const [x0,y0,w]=point;
    await contact('touchStart',x0,y0);
    for(let i=1;i<=50;i++){await contact('touchMove',x0-i*w*.38/50,y0);await delay(18)}
    await contact('touchEnd');await delay(480);
  });
  assert(Math.abs((await d.check('dragged')).yaw-moved.yaw)>.05,'Touch camera drag failed');
  await p.locator('#compass').tap();await d.raf(4);
  await p.screenshot({path:out+'-landscape.png'});
  await p.setViewportSize({width:390,height:844});await delay(650);
  const portrait=await p.evaluate(()=>{const c=document.querySelector('#world');return [innerWidth,innerHeight,c.width,c.height]});
  assert(portrait[3]>portrait[2]&&portrait[2]>100,'portrait buffer');
  await p.screenshot({path:out+'-portrait.png'});
  await p.setViewportSize({width:844,height:390});await delay(600);
  return {box,portrait};
}

async function main(){
  const [site,folder,mode='cpu4',runs='1']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  assert(['cpu4','cpu6','touch','retina','retina4'].includes(mode));
  const mobile=mode==='touch',highDpr=mode.startsWith('retina');
  const viewport=mobile?{width:844,height:390}:{width:1440,height:810};
  const context=mobile?{isMobile:true,hasTouch:true,deviceScaleFactor:3}:highDpr?{deviceScaleFactor:2}:{};
  const prefs={resolution:(highDpr||mobile)?'auto':'1080',quality:mobile?'mobile':'dynamic'};
  const rate=mode.endsWith('4')?4:mode==='cpu6'?6:1;
  for(let k=1;k<=+runs;k++){
    const out=path.join(folder,mode+'-'+k);
    if(fs.existsSync(out+'.json.gz'))continue;
    const session=await allocate(site,{context,viewport,prefs});
    const {p,dev,info}=session,d=drive(p);
    try{
      if(rate!==1)await dev.send('Emulation.setCPUThrottlingRate',{rate});
      const start=await boot(session);
      await observeGame(p);await delay(1600);
      await p.evaluate(()=>{
        bench104.dimensions=[];
        const canvas=document.querySelector('#world');let last='';
        function tick(){
          const size=canvas.width+'/'+canvas.height;
          if(size!==last){bench104.dimensions.push([performance.now(),innerWidth,innerHeight,canvas.width,canvas.height]);last=size}
          requestAnimationFrame(tick);
        }
        tick();
      });
      const touchInfo=mobile?await touch(session,d,out):null;
      await d.jump('gate');
      await d.sample('run-jump','run',()=>d.move(4600,'KeyW',true,3));
      await d.sample('turn','south',()=>d.turn(3300,2));
      for(const [area,segment] of [['pitch-ramp','sports'],['brook-walk','brook'],['library','library'],
        ['bridge','waterfront'],['waterfront','waterfront'],['dense','plaza'],['academic','plaza']])
        await park(d,area,segment,area,3350);
      await d.visitAB();await d.sample('atrium','AB',()=>d.turn(3150));await d.reset();
      await d.dorm('A');await d.sample('dorm-a','indoor',()=>d.turn(3100));await d.outside('A');
      await d.menu();
      await d.mark('end');
      const data=await snapshot(p);
      const devices=await p.evaluate(()=>({coarse:matchMedia('(pointer: coarse)').matches,touch:navigator.maxTouchPoints,
        dpr:devicePixelRatio,deviceMemory:navigator.deviceMemory,concurrency:navigator.hardwareConcurrency}));
      console.log(mode,k,'losses',data.raw.overwritten,'sizes',data.log.dimensions,'emulation',devices);
      assert(!info.crashes.length&&!info.errors.length&&!data.raw.overwritten);
      if(mobile)assert(devices.coarse&&devices.touch>=1);
      write(out+'.json.gz',{info,start,mode,rate,devices,touchInfo,...data});
    }catch(e){
      await diagnostics(p,out+'-failed');throw e;
    }finally{await session.close()}
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
