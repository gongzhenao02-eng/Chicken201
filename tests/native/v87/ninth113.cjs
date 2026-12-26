// node tests/native/v87/ninth113.cjs [path/to/extracted/portable]
// No journal injection. Hints are exercised from the visible map controls.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const {shots,hint113,timeline,read113,mark113}=await import('../../../dku-online/src/native87/ninth113.mjs');
 const journal=['platform94/untouched','secrets109/unchanged','stella108/kept'];
 assert.equal(timeline,'ABDFCGEH');
 let outcomes=0;
 const expected={A:5,B:6,C:4,D:5,E:3,F:11,G:8,H:6};
 for(const [a,p] of Object.entries(shots)){
  // Enumerate reachable boards once. All non-rail mechanisms must be
  // recoverable by ordinary moves. Rail tickets may need Undo.
  const states=new Set([p.start]),wins=new Set(),parents=new Map();
  for(const st of states){
   if(p.goal(st)){wins.add(st);continue;}
   for(let i=0;i<p.n;i++){
    const target=p.step(st,i);
    if(st===target)continue;
    states.add(target);
    assert(states.size<=1000,a+' exceeded its hint budget');
    const list=parents.get(target)||[];
    list.push(st);parents.set(target,list);
   }
  }
  for(const st of wins)for(const prev of parents.get(st)||[])wins.add(prev);
  for(const st of states)if(!wins.has(st)){
   assert.equal(a,'H');assert.equal(hint113(a,st),-1);
  }
  outcomes+=states.size;
  let s=p.start;
  for(let k=0;k<expected[a];k++){
   const i=hint113(a,s);assert(i>=0&&i<p.n);
   s=p.step(s,i);
  }
  assert(p.goal(s),a);assert(mark113(journal,a));assert(mark113(journal,a));
 }
 assert.equal(hint113('H','12467'),-1);
 assert.equal(read113(journal).bits,255);assert.equal(journal.length,4);
 assert(mark113(journal,'',1));assert(mark113(journal,'',2));
 assert.equal(read113(journal).end,3);
 assert.deepEqual(journal.slice(0,3),['platform94/untouched','secrets109/unchanged','stella108/kept']);
 assert.equal(mark113(Array(499).fill('kept'),'F'),false);
 assert.equal(mark113(Array(500).fill('kept'),'F'),false);
 assert.equal(mark113([],'',1),false);
 assert.deepEqual(read113(['ninth113/00/3']),{bits:0,end:0});
 assert.deepEqual(read113(['ninth113/bad/33']),{bits:0,end:0});
 console.log('PASS',outcomes,'reachable boards, eight mechanisms, hints, dead end, two endings, slot limit and journal isolation');
 if(!process.argv[2])return;
 const browser=await require('playwright').chromium.launch({headless:true,executablePath:process.env.CHROME,args:['--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
 const p=await browser.newPage({offline:true,viewport:{width:1024,height:720},reducedMotion:'reduce'});
 const errors=[];
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
 p.setDefaultTimeout(35000);
 const ctl=id=>p.locator('[data-ninth='+id+']:visible').first(),tap=id=>ctl(id).click();
 const ui=p.locator('.app[data-screen]:visible');
 const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')).progress.filter(s=>s.startsWith('ninth113/')));
 const shot=async name=>{if(process.env.DKU_SCREENSHOTS)await p.screenshot({path:path.join(process.env.DKU_SCREENSHOTS,name+'.png')});};
 const check=async()=>assert(await ui.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'horizontal overflow');
 try{
  await p.addInitScript(()=>localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:true,quality:'low',mode:'neutral'})));
  await p.goto(pathToFileURL(path.resolve(process.argv[2],'index.html')).href);
  await p.locator('button[data-lang=en]').click();
  await p.locator('[data-semantic=dorm101]').first().click();
  for(const a of 'ABCDEGHF'){
   await p.locator('[data-dorm=enter][data-hall='+a+']').click();
   await p.locator(a==='F'?'#beyond94 nav button':'#r101-hud:not([hidden])').first().waitFor();
   await p.locator('#world').focus();await p.keyboard.press('KeyM');await tap('open');
   console.log('OPEN',a);
   assert((await ui.innerText()).includes(shots[a].title[1]));
   if(a==='B'||a==='F')await p.setViewportSize({width:390,height:760});
   await check();
   await tap('lang');assert((await ui.innerText()).includes(shots[a].title[0]));await check();
   await shot('board'+a);
   if(a==='A'){
    await tap('step2');await p.keyboard.press('KeyZ');await tap('hint');
    assert(await ctl('step2').evaluate(el=>el.classList.contains('tip')));
    await p.keyboard.press('Escape');await tap('open');
   }
   for(let k=0;k<expected[a];k++){
    await tap('hint');
    await p.locator('.app[data-screen] button.tip:visible').click();
   }
   await tap('snap');await ctl('book').waitFor();
   assert((await ui.innerText()).includes(shots[a].line[a==='A'?1:0]));
   assert.equal((await save()).length,1);
   if(a!=='F'){
    await tap('back');
    await p.setViewportSize({width:1024,height:720});
   }
   console.log('PASS',a);
  }
  await tap('order');await tap('stampH');
  assert((await ui.innerText()).includes('时间接不上'));await shot('order');
  await check();
  for(const a of timeline)await tap('stamp'+a);
  await tap('wall');await shot('ending');await tap('alternate');await tap('post');
  assert.deepEqual(await save(),['ninth113/ff/3']);await tap('book');await tap('ending1');
  await tap('back');await p.locator('[data-stella=travel]:visible').waitFor();
  await p.reload();assert.deepEqual(await save(),['ninth113/ff/3']);
  assert.deepEqual(errors,[]);console.log('PASS bilingual maps, narrow layout, timeline, both endings, reload');
 }catch(e){await shot('error');throw e;}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
