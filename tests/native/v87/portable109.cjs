// Real packaged game. No injected positions, journal edits or hidden game APIs.
// Approach each star or prop through the production M map. Q must resolve it.
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME,
  args:['--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
 const dir=process.env.DKU_SCREENSHOTS;
 const ctx=await b.newContext({offline:true,viewport:{width:960,height:670},locale:'zh-CN',reducedMotion:'reduce'});
 const p=await ctx.newPage(),errors=[];
 p.setDefaultTimeout(35000);
 p.on('pageerror',e=>{errors.push(e.message);console.error('JS',e.message.slice(0,200),e.stack?.slice(0,230));});
 p.on('requestfailed',r=>{console.log('REQUEST',r.url().slice(-110),r.failure().errorText);});
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log('Console',m.text().slice(0,120),m.location().url?.slice(-95));}});
 const secret=id=>p.locator('[data-secret="'+id+'"]').first();
 const view=p.locator('dialog[open] #secrets109');
 const act=async id=>{await secret(id).click();};
 const key=async k=>{await p.locator('#world').focus();await p.keyboard.press('Key'+k);};
 const map=async()=>{await key('M');await p.locator('#r101 .secrets109').waitFor();};
 const visit=async()=>{
  await act('visit');await p.locator('#r101-hud [data-dorm=point]').waitFor();await key('Q');
 };
 const kind=async what=>{await p.locator('dialog[open] #secrets109[data-kind='+what+']').waitFor();};
 const shot=async name=>{if(dir)await p.screenshot({path:path.join(dir,name+'.png')});};
 const check=async()=>{assert(await view.evaluate(x=>x.scrollWidth<=x.clientWidth+2),'layout overflow');};
 const read=async n=>{for(let i=0;i<n;i++)await p.keyboard.press('ArrowRight');};
 const journal=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')).progress);
 const objects={A:['plus','plus'],B:['flip','right'],C:['next','next'],D:['cw','cw'],E:['wood','metal'],H:['arrive','return']};
 try{
  await p.addInitScript(()=>localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:true,quality:'low',mode:'neutral'})));
  await p.goto(pathToFileURL(path.resolve(process.argv[2],'index.html')).href);
  await p.locator('button[data-lang]').first().click();
  await p.locator('[data-semantic=dorm101]').first().click();
  for(const [i,a] of [...(process.env.DKU_HALLS||'GABCDEH')].entries()){
   if(i)await map();
   await p.locator('[data-dorm=enter][data-hall='+a+']').click();
   await p.locator('#r101-hud:not([hidden])').waitFor();
   console.log('Enter',a);
   await map();
   if(a==='G'){
    await shot('G-map');
    await act('light');await kind('light');
    for(const presses of [1,3,5]){
     for(let k=0;k<presses;k++)await p.keyboard.press('KeyH');
     await p.locator('.arc109[data-lit="1"]').waitFor();
     await p.keyboard.press('Enter');
    }
    await kind('beam');await act('close');await map();
    console.log('PASS 3-stage G-02 via keys');
   }
   await visit();await kind('intro');await check();
   if(a==='G'){
    await read(3);await p.keyboard.press('Escape');await key('Q');await kind('intro');
    assert.equal(await view.getAttribute('data-page'),'4');await read(2);
   }else await read(5);
   await shot(a+'-guest');
   await p.keyboard.press('Digit'+(i%3+1));await read(9);
   assert.equal(await view.getAttribute('data-page'),'16');
   await act('close');
   console.log(a,'intro saved');
   for(let n=0;n<3;n++){
    await map();await visit();
    await act('inspect');await kind('trace');
    assert.equal(await view.getAttribute('data-page'),String(n+1));
    if(n<2)await act('close');
   }
   await act('next');await kind('object');
   if(a==='G'){
    await p.setViewportSize({width:390,height:790});await check();
    const tap=id=>p.locator('[data-t24="'+id+'"]').click();
    await shot('G-24');await tap('tile0');await tap('op0');await tap('tile1');await tap('undo');await tap('hint');await tap('reset');
    for(const k of ['2','/','1','1','+','3','1','*','2'])await p.keyboard.press(k);
    await tap('next');
    for(const k of ['tile2','op3','tile1','tile2','op1','tile0','tile0','op3','tile1'])await tap(k);
    await tap('win');
    console.log('PASS 7 3 3 7 with keys, 1 4 5 6 via taps, hint, undo, exact fractions');
   }else{
    if(a==='C')await p.setViewportSize({width:390,height:790});
    await check();await shot(a+'-object');
    for(const id of [...objects[a],'win'])await p.locator('[data-object="'+id+'"]').click();
   }
   await kind('prize');await check();
   await view.locator('img').evaluate(img=>img.decode());
   await shot(a+'-keepsake');
   await act('next');await act('close');await map();await visit();
   await kind('ending');await read(4);assert.equal(await view.getAttribute('data-page'),'5');
   await act('close');
   const row=(await journal()).find(v=>v.startsWith('secrets109/'));
   const at=4*'ABCDEGH'.indexOf(a);assert.equal(row.split('/')[1].slice(at,at+4),'f'+i%3+'64');
   if(a==='G')assert(row.endsWith('/3/1'));
   console.log('PASS',a,'M + Q first meeting, 3 distinct props, mechanism, keepsake and 5-page return saved');
   if(a==='G'||a==='C')await p.setViewportSize({width:960,height:670});
  }
  await map();await act('shelf');await kind('shelf');
  const n=(process.env.DKU_HALLS||'GABCDEH').length;
  assert.equal(await view.locator('.album img').count(),n);await shot('album');
  await act('close');await map();await p.locator('[data-dorm=outside]').click();
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')).scene==='campus');
  assert.equal((await journal()).filter(x=>x.startsWith('secrets109/')).length,1);
  assert.deepEqual(errors,[]);
  console.log('PASS offline V109, all selected stories and album, returned to campus');
 }catch(e){
  console.log('UI',await p.evaluate(()=>[document.querySelector('dialog[open]')?.dataset.page,document.querySelector('#r101-hud')?.innerText,document.querySelector('#secrets109')?.shadowRoot?.textContent.slice(-220),document.querySelector('dialog[open] article')?.innerText.slice(0,260)]).catch(()=>null));
  throw e;
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
