// CHROME=/path/to/chromium node tests/native/v87/portable110.cjs <extracted portable>
// Start on the shipped language chooser. No seeded journals or gameplay APIs.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

(async()=>{
 const {identities}=await import('../../../dku-online/src/native87/names110.mjs');
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME,
  args:['--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
 try{
  const ctx=await browser.newContext({offline:true,locale:'zh-CN',reducedMotion:'reduce',viewport:{width:960,height:670}});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(35000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240));});
  const directory=p.locator('#r101'),hud=p.locator('#r101-hud'),view=p.locator('dialog[open] #secrets109');
  const card=a=>directory.locator('[data-dorm=enter][data-hall='+a+']');
  const press=k=>p.keyboard.press(k);
  const shot=async name=>{
   if(process.env.DKU_SCREENSHOTS)await p.screenshot({path:path.join(process.env.DKU_SCREENSHOTS,name+'.png')});
  };
  const world=async k=>{await p.locator('#world').focus();await press('Key'+k);};
  const act=id=>p.locator('dialog[open] [data-secret='+id+']').click();
  const kind=k=>p.locator('dialog[open] #secrets109[data-kind='+k+']').waitFor();
  const paper=view.locator('.paper');
  const journal=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')));
  // Inspect the visible panel itself, including labels and artwork alt text.
  // Dialogue, objects and both arcade cabinets live inside an open shadow root.
  async function english(panel,...expected){
   const {copy,labels}=await panel.evaluate(el=>({
    copy:el.innerText.replace(/\s+/g,' ').trim(),
    labels:[el,...el.querySelectorAll('[aria-label],[title],[alt]')]
     .filter(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden')
     .flatMap(n=>['aria-label','title','alt'].map(attr=>n.getAttribute(attr))).filter(Boolean).join(' ')
   }));
   assert.match(copy,/[a-z]/i,String(panel)+' is empty');
   const leak=(copy+' '+labels).match(/.{0,45}\p{Script=Han}.{0,45}/u);
   assert(!leak,String(panel)+' leaked untranslated copy: '+leak?.[0]);
   for(const name of expected)assert(name&&copy.includes(name),String(panel)+' missing "'+name+'" in '+copy.slice(0,400));
  }
  async function map(){
   await world('M');await directory.locator('.secrets109').waitFor();
   await english(directory);
  }
  async function checkHud(a){
   await hud.waitFor();await english(hud);
   const title=p.locator('#sceneTitle');
   if(await title.isVisible())await english(title,identities[a].hall);
   const status=p.locator('#head:visible,#sceneKicker:visible,#sceneNote:visible,#contextMission:visible');
   assert.doesNotMatch((await status.allInnerTexts()).join(' '),/\p{Script=Han}/u);
  }
  async function visit(name){
   await act('visit');
   const target=hud.locator('[data-dorm=point]');
   await (name?target.filter({hasText:name}):target).waitFor();
   await english(hud);await world('Q');
  }
  async function read(from,to){
   for(let n=from;n<=to;n++){
    if(n!==from)await press('ArrowRight');
    assert.equal(await view.getAttribute('data-page'),String(n));
    await english(paper);
    assert.match(await paper.locator('.words').innerText(),/[a-z]/i);
   }
  }
  async function mirrors(){
   await act('light');await kind('light');
   const game=view.locator('.arc109');
   for(const count of [1,3,5]){
    await english(game);
    for(let i=0;i<count;i++)await press('KeyH');
    await view.locator('.arc109[data-lit="1"]').waitFor();
    await english(game);await press('Enter');
   }
   await kind('beam');await english(paper);await act('close');await map();
  }
  async function make24(){
   const game=view.locator('.cab24');
   const tap=id=>game.locator('[data-t24='+id+']').click();
   await english(game,'24');await shot('G-00');await tap('hint');await english(game);await tap('reset');
   for(const k of ['2','/','1','1','+','3','1','*','2'])await press(k);
   await english(game);await tap('next');await english(game);
   for(const id of ['tile2','op3','tile1','tile2','op1','tile0','tile0','op3','tile1'])await tap(id);
   await english(game);await tap('win');
  }
  async function finish(a){
   const {guest,prize}=identities[a];
   for(let n=1;n<=3;n++){
    await map();await visit();
    const prop=p.locator('dialog[open] #platform94');
    await prop.locator('[data-secret=inspect]').waitFor();
    await english(prop,guest);
    await act('inspect');await kind('trace');await read(n,n);
    if(n<3)await act('close');
   }
   await act('next');await kind('object');
   if(a==='G')await make24();
   else{
    const object=view.locator('.obj109');
    const moves={A:['plus','plus'],B:['flip','right'],C:['next','next'],D:['cw','cw'],E:['wood','metal'],H:['arrive','return']};
    await english(object,identities[a].hall);
    for(const id of [...moves[a],'win']){
     await english(object);await object.locator('[data-object='+id+']').click();
    }
   }
   await kind('prize');await english(paper,prize);
   const img=paper.locator('img');
   await img.evaluate(im=>im.decode());assert.equal(await img.getAttribute('alt'),prize);
   await act('next');await english(paper);await act('close');
   await map();await visit(guest);await kind('ending');await read(1,5);
   await english(paper,prize);await act('close');
  }
  async function gallery(){
   const panel=p.locator('#beyond94 section'),target=p.locator('#beyond94 .target');
   const open=async()=>{
    await p.locator('#beyond94 nav button').first().waitFor();
    await world('M');await panel.locator('[data-work=W01]').waitFor();
    assert.equal(await panel.locator('[data-work]').count(),16);
    await english(panel,identities.F.hall,identities.F.main);
   };
   const travel=async selector=>{
    await panel.locator(selector).first().click();
    await target.waitFor();await english(target);await world('Q');await panel.waitFor();
   };
   await card('F').click();await open();await travel('[data-stella=travel]');
   assert.equal(await panel.getAttribute('data-scene'),'stella-read');
   await english(panel,identities.F.guest,identities.F.tale);
   for(let n=2;n<=6;n++){await press('KeyQ');await english(panel);}
   assert.equal(await panel.locator('.choices button').count(),3);
   await press('Digit2');assert.equal(await panel.getAttribute('data-page'),'7');
   await shot('F');
   const locale=panel.locator('.locale110');
   await locale.click();await panel.locator('.byline').filter({hasText:'留灯的人'}).waitFor();
   assert.equal(await panel.getAttribute('data-page'),'7');
   await locale.click();await panel.locator('.byline').filter({hasText:identities.F.tale}).waitFor();
   assert.equal(await panel.getAttribute('data-page'),'7');
   await english(panel);await press('Escape');await open();await travel('[data-work=W01]');
   const art=panel.locator('.stage img');
   await p.waitForFunction(()=>{
    const im=document.querySelector('#beyond94 .stage img');
    return im?.complete&&im.naturalWidth>0;
   });
   await english(panel,'W01');
   assert((await art.getAttribute('alt'))?.trim());
   console.log('PASS F west wing, Stella dialogue, choice and W01 painting');
  }
  try{
   await p.addInitScript(()=>localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:true,quality:'low',mode:'neutral'})));
   await p.goto(pathToFileURL(path.resolve(process.argv[2],'index.html')).href);
   await p.locator('button[data-lang=en]').click();
   await p.locator('[data-semantic=dorm101]').first().click();
   await directory.waitFor();await english(directory);await english(p.locator('#heading'));
   for(const a of 'ABCDEFGH')await english(card(a),identities[a].hall,identities[a].main);
   const order='GABCDEH';
   for(const [i,a] of [...order].entries()){
    const {guest,keeper,tale}=identities[a];
    if(i)await map();
    await card(a).click();await checkHud(a);
    await map();await english(directory.locator('.secrets109'),guest,tale);
    await english(directory.locator('[data-map102=talk]'),keeper);
    await english(directory.locator('[data-map102=guest]'),guest);
    if(a==='G')await mirrors();
    await visit(guest);await kind('intro');await english(paper,guest,tale);
    await shot(a);
    assert(await view.evaluate(el=>el.scrollWidth<=el.clientWidth+2),'reader width '+a);
    await read(1,6);assert.equal(await paper.locator('.answer').count(),3);
    await press('Digit'+(i%3+1));
    if(a==='G'){
     const before=(await journal()).progress;
     await act('language');await paper.locator('h2').filter({hasText:'先别擦掉'}).waitFor();
     assert.equal(await view.getAttribute('data-page'),'7');
     await act('language');await english(paper,tale,guest);
     assert.deepEqual((await journal()).progress,before);
    }
    await read(7,16);await act('close');await finish(a);
    console.log('PASS',a,guest,'complete story and keepsake');
   }
   await map();await act('shelf');await kind('shelf');
   await english(paper,...Object.values(identities).map(h=>h.guest));
   assert.deepEqual(await paper.locator('.album img').evaluateAll(ims=>ims.map(im=>im.alt)),[...'ABCDEGH'].map(a=>identities[a].prize));
   await shot('Album');await act('close');await map();await gallery();
   const j=await journal(),records=j.progress.filter(v=>v.startsWith('secrets109/'));
   assert.equal(j.lang,'en');assert.equal(records.length,1);
   assert(j.progress.includes('stella108/6/1/0'));assert(j.progress.includes('gallery94/W01'));
   const [,data,mask,light]=records[0].split('/');
   assert.equal(mask,'3');assert.equal(light,'1');
   for(const [i,a] of [...order].entries()){
    const at='ABCDEGH'.indexOf(a)*4;
    assert.equal(data.slice(at,at+4),'f'+i%3+'64',a+' bookmark');
   }
   assert.deepEqual(errors,[]);
   console.log('PASS offline English, all 8 halls, G mirrors + Make 24, 6 mechanisms, album and saved choices');
  }catch(e){
   console.error('UI',errors,await p.locator('body').innerText({timeout:2000}).then(s=>s.slice(-600)).catch(()=>''));
   throw e;
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
