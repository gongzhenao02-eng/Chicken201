'use strict';
const {delay}=require('./session.cjs');
const assert=require('node:assert/strict');

// [east, south, yaw]. Only non-menu locations use surveyed, checked test fixtures.
// Reuse the same jump handler and placement checks; normal loop stops are unmodified.
const points={
  gate:[166.111,242.45,0],plaza:[166.1,174,0],library:[124.429,51.885,1.571],
  academic:[-112.989,21.844,-1.571],waterfront:[-65,103,0],bridge:[-170.7,-24.14,1.57],
  forest:[155,180,.27],dense:[-39,85,.56],north:[148.1,-237.1,0],
  sports:[306,-99,-1.57],pond:[-228,12.3,-.8],guide:[166.111,240.275,0]
};
function drive(p,speed=1){
  const sleep=ms=>delay(Math.max(40,Math.round(ms*speed)));
  const press=key=>p.keyboard.press(key);
  const mark=(name,segment='warm')=>p.evaluate(([n,g])=>mark104(n,g),[name,segment]);
  const check=name=>p.evaluate(n=>check104(n),name);
  const click=sel=>p.evaluate(selector=>{
    const b=document.querySelector(selector);
    if(!b||b.disabled)throw Error('Missing or disabled '+selector);
    b.click();
  },sel);
  // Use the production registry and the same app launch and tab controls as touch.
  const dest=id=>p.evaluate(async id=>{
    const {AppRegistry}=await import('./tablet/registry.mjs');
    const app=AppRegistry.find(a=>a.tabs.some(t=>t.panel===id));
    if(!app)throw Error('No tablet panel '+id);
    const index=app.tabs.findIndex(t=>t.panel===id);
    const get=s=>document.querySelector(s);
    if(!get('#tablet.raised'))get('#os-wake').click();
    if(!get('#tablet.in-app .os-window[data-app="'+app.id+'"]')){
      if(get('#tablet.in-app'))get('.os-back').click();
      get('.shortcut[data-launch="'+app.id+'"]').click();
    }
    const tab=document.querySelectorAll('.os-tabs button')[index];
    if(tab&&tab.getAttribute('aria-pressed')!=='true')tab.click();
  },id);
  const closed=()=>p.waitForFunction(()=>!document.querySelector('dialog[open],#tablet.raised')&&!document.querySelector('#campusEntry.failed'),null,{timeout:90000});
  const raf=async(n=2)=>p.evaluate(n=>new Promise(done=>{
    function tick(){if(--n>0)requestAnimationFrame(tick);else done()} requestAnimationFrame(tick);
  }),n);
  async function close(){
    if(await p.locator('#tablet.raised').count())await click('#tablet.raised .put-away');
    for(let i=0;i<5&&await p.locator('dialog[open]').count();i++)await press('Escape');
    await closed();await p.locator('#world').focus();
  }
  async function panel(id){
    if(id==='map'||id==='resources')await press(id==='map'?'KeyM':'KeyR');
    else await dest(id);
  }
  async function jump(id,fixture=null){
    await mark('map/'+id);
    await press('KeyM');
    // A retained ElementHandle owns the old map's button closures across GC.
    await p.locator('dialog[open] [data-loop=clockwise]').waitFor({state:'attached',timeout:6000});
    await raf(2);
    const point=fixture||points[id]||null;
    const actual=await p.evaluate(({id,point})=>{
      const {s}=game104;
      const key=point?'south-stop':id;
      const b=document.querySelector('[data-loop="'+key+'"]');
      const q=s.data.loop83.sites.find(t=>t.id===key);
      if(!q||!b)throw Error('Unknown campus point '+id);
      const old={...q};
      if(point){
        const [e,z,yaw]=point,[u,v,x,y]=s.data.anchor,k=s.data.meterScale;
        let r=0,found=false;
        for(;r<22&&!found;r+=.25){
          for(let i=0;i<32;i++){
            const a=e+Math.cos(i*Math.PI/16)*r,c=z+Math.sin(i*Math.PI/16)*r;
            const px=u+(a-x)*k,py=v+(c-y)*k;
            if(s.clear(px,py,'campus')){
              Object.assign(q,{x:px,y:py,p:[a,c],yaw});found=true;break;
            }
          }
        }
        if(!found)throw Error('No walkable ground for '+id);
      }
      try{
        mark104('jump/'+id,'tour');
        b.click();return [q.x,q.y];
      }finally{Object.assign(q,old)}
    },{id,point});
    await closed();
    await raf(2);
    await p.waitForFunction(()=>document.querySelector('#regionalProgress')?.hidden,null,{timeout:60000});
    const at=await check('arrival/'+id);
    assert(at.scene==='campus'&&Math.hypot(at.xy[0]-actual[0],at.xy[1]-actual[1])<.1,'jump '+id+' '+JSON.stringify(at));
    await sleep(350);
    return at;
  }
  async function move(ms,key='KeyW',run=false,jumps=0){
    if(run)await p.keyboard.down('Shift');
    await p.keyboard.down(key);
    for(let i=0;i<jumps;i++){
      await sleep(ms/(jumps+1));await press('Space');
    }
    await sleep(ms/(jumps+1));
    await p.keyboard.up(key);
    if(run)await p.keyboard.up('Shift');
    await sleep(240);
  }
  // A time-based drag on the same Orbit API as pointermove. Independent of
  // monitor refresh. Real pointer input is also covered separately by mouse().
  async function turn(ms,loops=1){
    await p.evaluate(({ms,loops})=>new Promise(done=>{
      const {orbit}=game104;
      const width=Math.min(innerWidth,innerHeight*1.65);
      let prev=0,base;
      function tick(t){
        base??=t;
        const f=Math.min((t-base)/ms,1);
        orbit.drag(-(f-prev)*width*2*loops,0,innerWidth,innerHeight,4);
        prev=f;
        if(f<1)requestAnimationFrame(tick);else done();
      }
      requestAnimationFrame(tick);
    }),{ms:Math.max(460,Math.round(ms*speed)),loops});
  }
  async function mouse(){
    const {width,height}=p.viewportSize();
    await p.mouse.move(width*.79,height*.47);await p.mouse.down();
    await p.mouse.move(width*.25,height*.48,{steps:22});await p.mouse.up();
    await p.mouse.move(width*.25,height*.48);await p.mouse.down();
    await p.mouse.move(width*.79,height*.47,{steps:22});await p.mouse.up();
  }
  async function visitAB(label='ab'){
    await mark('menu/'+label);
    await panel('boot');
    await raf();
    await mark('enter/'+label,'AB');
    await click('dialog[open] [data-semantic=ab]');
    await closed();await p.locator('.ab-tools:not([hidden])').first().waitFor();
    await raf();const at=await check('entered/'+label);assert.equal(at.scene,'academic-building');
  }
  async function floor(k){
    await mark('floor-map/'+k,'AB');await press('KeyM');
    await click('.ab-tabs button:nth-child('+(k+1)+')');
    if(await p.locator('.ab-options button').first().getAttribute('aria-pressed')!=='true')
      await click('.ab-options button');
    await raf();await mark('floor/'+k,'AB');await click('.ab-row');await closed();await raf();
    const at=await check('floor/'+k);assert.equal(at.floor,k);
  }
  async function reset(label='ab'){
    await mark('menu/return-'+label);
    await panel('settings');await raf();
    await mark('exit/'+label,'south');
    await p.evaluate(()=>{
      const controls=document.querySelectorAll('dialog[open] article .pref-group');
      controls[2].querySelector('button:last-child').click();
    });
    await closed();await raf(3);assert.equal((await check('exit/'+label)).scene,'campus');
  }
  async function dorm(letter){
    await mark('menu/dorm-'+letter);
    await press('KeyM');
    if(!await p.locator('dialog[open] #r101').count())await click('dialog[open] [data-semantic=dorm101]');
    await raf();await mark('enter/dorm-'+letter,'indoor');
    await click('[data-dorm=enter][data-hall='+letter+']');
    await closed();await raf(3);
    assert.notEqual((await check('entered/dorm-'+letter)).scene,'campus');
  }
  async function outside(letter){
    await mark('menu/leave-'+letter);
    await press('KeyM');await raf();await mark('exit/dorm-'+letter,'residence');
    if(letter==='F'){
      // 15F owns its album and exit button. Its M key never opens the dorm map.
      await p.locator('#beyond94 section footer button').filter({hasText:/^(回到校园|Return to campus)$/}).click({timeout:4000});
    }else await click('[data-dorm=outside]');
    await closed();await raf(3);
    assert.equal((await check('outside/'+letter)).scene,'campus');
  }
  async function climate(mode,weather,season){
    await mark('menu/environment');
    await panel('climate');
    await click('[data-pref='+mode+']');
    for(const [key,val] of Object.entries({season,weather})){
      if(!val)continue;
      for(let i=0;i<8;i++){
        if(await p.evaluate(({key,val})=>game104.s.prefs[key]===val,{key,val}))break;
        await click('[data-pref='+key+']');
      }
    }
    await close();await raf(3);const state=await check(mode);
    assert.equal(state.mode,mode);if(weather)assert.equal(state.weather,weather);if(season)assert.equal(state.season,season);
  }
  async function npc(advance=false){
    await mark('menu/npc');
    await panel('npc-settings');
    const sel=p.locator('#director-building');
    assert.equal(await sel.locator('option').count(),26);
    await sel.selectOption('guide-library');
    assert.equal(await sel.inputValue(),'guide-library');
    assert(await p.locator('.director-timetable ol li').count()>0,'Guide schedule missing');
    await sel.selectOption('guide-south-gate');
    if(advance){
      await p.locator('.director-time input').fill(typeof advance==='string'?advance:'08:05');
      await click('.director-time button');
    }
    await raf();await close();
  }
  async function menu(){
    await mark('menu/stress');
    await panel('today');
    for(const k of ['map','resources','settings','climate','journal','today']){
      await dest(k);await raf();
    }
    await dest('mine');await raf();await close();
    for(const k of ['KeyR','KeyM','KeyR','KeyM']){await press(k);await raf();await close()}
    await npc();
  }
  async function resolution(value){
    await mark('menu/size-'+value);
    await panel('settings');await click('[data-resolution="'+value+'"]');await raf(4);
    await close();await raf(4);
    const dims=await p.evaluate(()=>[world.width,world.height]);
    if(value!=='auto')assert.equal(Math.min(...dims),+value);
    return dims;
  }
  async function sample(name,segment,work){
    const start=await check('start/'+name);await mark('play/'+name,segment);
    await work();
    const end=await check('end/'+name);await mark('tail/'+name,segment);
    console.log('play',name,(end.t-start.t).toFixed(0),end.scene,end.pos.map(v=>v.toFixed(1)).join(','),end.valid?'':'invalid');
    assert(!end.paused,'menu open after '+name);
    return end;
  }
  return {sleep,press,click,mark,check,dest,closed,raf,close,panel,jump,move,turn,mouse,visitAB,floor,reset,dorm,outside,climate,npc,menu,resolution,sample};
}
module.exports={points,drive};
