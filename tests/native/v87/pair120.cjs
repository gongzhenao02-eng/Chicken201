// Two real Chromium tabs, one origin, no server credentials. Exercise the
// built peer UI and BroadcastChannel in isolation from GPU frame pacing.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage','--disable-background-timer-throttling']});
 try{
  const context=await browser.newContext({viewport:{width:632,height:742},serviceWorkers:'block'});
  const errors=[];
  async function start(dx,lang){
   const p=await context.newPage();
   p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(18000);
   await p.goto(new URL('style.css',process.env.TABLET_URL).href);
   await p.evaluate(async({dx,lang})=>{
    document.body.replaceChildren();
    const {encounters120}=await import('./encounters120.mjs');
    const {Motion}=await import('./motion.mjs');
    const data=await (await fetch('pack/campus.json')).json();
    const grids={campus:new Uint8Array(await (await fetch('pack/campus.stand')).arrayBuffer())};
    const s=new Motion(data,grids);
    s.x+=dx;s.peers=new Map();
    const j={lang,avatar:Object.keys(data.avatars)[dx?1:0],marker:dx?'':'place:library'};
    const body=document.createElement('article');
    document.body.append(body);
    const game=encounters120(s,j,{link:{active:()=>false},visible:()=>false,
     title:id=>data.targets[id].title,body,say:(zh,en)=>lang==='zh'?zh:en,toast:()=>{},
     stop:()=>{},mark:id=>{j.marker=id;}});
    window.test={game,s,j};game.menu();
    setInterval(()=>game.tick(.12),120);
   },{dx,lang});
   await p.locator('[data-encounter=enter]').click();
   return p;
  }
  const a=await start(0,'zh'),b=await start(4,'en');
  const action=(p,name)=>p.locator('[data-encounter^="'+name+'"]').first();
  await action(a,'invite-').waitFor();
  assert.equal(await a.evaluate(()=>test.s.peers.size),1);
  await action(a,'invite-').click();await action(b,'decline').click();
  await action(a,'cancel').waitFor({state:'hidden'});assert.equal(await action(a,'invite-').count(),0);
  // Respect the 60 second cooling off interval on both sides.
  await action(b,'invite-').waitFor({timeout:84000});
  await action(b,'invite-').click();await action(a,'accept').click();
  await action(b,'end').waitFor();await action(a,'share').click();
  await action(b,'mark-').click();
  assert.equal(await b.evaluate(()=>test.j.marker),'place:library');
  await action(b,'wave').click();await a.waitForFunction(()=>[...test.s.peers.values()].some(p=>p.wave),null,{polling:55});
  await action(a,'end').click();await action(b,'end').waitFor({state:'hidden'});
  await action(b,'mute-').click();await b.waitForFunction(()=>test.s.peers.size===0);
  await action(a,'leave').click();await action(b,'leave').click();
  assert.equal(await a.evaluate(()=>test.s.peers.size),0);
  assert.deepEqual(errors,[]);
  console.log('PASS two Chromium tabs, bilingual opt-in, decline/accept, public waypoint, wave, end, mute, leave');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
