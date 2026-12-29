// After generating the service catalog, run node tests/native/v87/tablet-hub118.cjs.
// A same-origin frame with no WebGL dependency exercises the hub side of DKU OS.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'../../../dku-online');
const base='http://127.0.0.1:8105';

async function check(browser,lang){
  const page=await browser.newPage({viewport:{width:1024,height:768}});
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',route=>{
    const {origin,pathname}=new URL(route.request().url());
    if(origin!==base)return route.abort();
    if(pathname==='/')return route.fulfill({contentType:'text/html',body:`
      <style>body{margin:0}iframe{display:block;width:100%;height:100%;border:0}</style>
      <div class="os-content"><iframe title="Hub"></iframe></div>
      <script>window.received=[];onmessage=e=>received.push(e.data)</script>`});
    const file=path.join(root,pathname);
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.fulfill({status:404,body:''});
    return route.fulfill({path:file});
  });
  const hub=base+'/hub/index.html?lang='+lang+'#';
  await page.goto(hub+'forums');
  await page.waitForSelector('.h-nav a[aria-current]');
  await page.waitForSelector('[data-board=posts]');
  assert.match(await page.getAttribute('[data-board=posts]','href'),/native\/\?app=explore/);
  assert.equal(await page.locator('a[href*="social.html"],a[href*="rooms.html"],[data-board=space]').count(),0);

  await page.goto(base);
  const frame=page.frames()[1];
  async function visit(section,ready){
    await frame.goto('about:blank');
    await frame.goto(hub+section);
    await frame.addStyleTag({path:path.join(root,'src/native87/tablet/apps.css')});
    await frame.waitForSelector(ready);
    assert.equal(await frame.locator('.h-nav a,.h-brand:visible,.h-campus:visible').count(),0);
    assert(await frame.locator('#find').isVisible());
    for(const width of [375,768,1024]){
      await page.setViewportSize({width,height:768});
      assert(await frame.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),section+' overflows at '+width);
    }
    if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,lang+'-'+section+'.png')});
  }
  async function checkMessage(expected){
    await page.waitForFunction(()=>received.length);
    assert.deepEqual(await page.evaluate(()=>received.splice(0)),[{type:'dku:navigate',screen:'hub',context:{path:expected}}]);
  }
  await visit('atlas','#at-b');
  await frame.selectOption('#at-a','place:south-gate');
  await frame.selectOption('#at-b','place:library');
  await frame.fill('.at-picker input','LIB');
  assert(await frame.locator('.at-picker > .at-results button').count()>0);
  await frame.click('[data-zoom="1"]');
  await frame.click('[data-zoom="1"]');
  const readView=()=>frame.evaluate(()=>{
    const view=document.querySelector('#at-viewport');
    return {x:view.scrollLeft,y:view.scrollTop,zoom:document.querySelector('[data-zoom="0"]').textContent};
  });
  const original=await readView();
  assert.equal(original.zoom,'200%');
  const rect=await frame.locator('#at-viewport').boundingBox();
  await page.mouse.move(rect.x+10,rect.y+10);
  await page.mouse.down();
  await page.mouse.move(rect.x+80,rect.y+60);
  await page.mouse.up();
  const panned=await readView();
  assert.notEqual(panned.x,original.x);
  assert.notEqual(panned.y,original.y);
  const line=()=>frame.locator('#at-line polyline').first().getAttribute('points');
  const forward=await line();
  await frame.click('#at-swap');
  assert.equal(await frame.inputValue('#at-a'),'place:library');
  assert.equal(await frame.inputValue('#at-b'),'place:south-gate');
  assert.equal(await frame.inputValue('.at-picker input'),'LIB');
  assert.equal(await line(),forward.split(' ').reverse().join(' '));
  assert.deepEqual(await readView(),panned);
  assert.equal(new URL(frame.url()).hash,'#atlas?from=place%3Alibrary&to=place%3Asouth-gate');
  for(const action of ['directions','trails','tours']){
    await frame.click('.h-tool[href="#'+action+'"]');
    await checkMessage(action);
    assert.deepEqual(await readView(),panned);
  }
  await frame.click('[data-zoom="0"]');
  assert.equal((await readView()).zoom,'100%');
  await visit('forums','[data-board=study]');
  assert.equal(await frame.locator('[data-board]').count(),6);
  assert.equal(await frame.locator('[data-tab]').count(),4);
  assert.match(await frame.getAttribute('[data-board=projects]','href'),/native\/\?app=projects/);
  await frame.click('[data-save=study]');
  await frame.click('[data-board=study]');
  await checkMessage('commons?topic=STUDY');
  assert.equal(await frame.getAttribute('[data-save=study]','aria-pressed'),'true');
  await visit('rooms','.rm-start');
  await frame.fill('.rm-purpose input','Draft preserved');
  await frame.click('a.rm-guide[href^="#atlas"]');
  await checkMessage('atlas?to=place%3Alibrary');
  assert.equal(await frame.inputValue('.rm-purpose input'),'Draft preserved');
  await frame.click('#find');
  await frame.waitForSelector('.h-results p');
  assert.equal(await frame.locator('.h-results a').count(),0);
  await frame.fill('#search input','LIB1124');
  await frame.waitForSelector('#search a[href="#rooms?id=lib-1124"]');
  await frame.click('.h-query button');
  await frame.click('.h-tool[href="#study"]');
  await checkMessage('study');
  for(const [section,selector,destination] of [
    ['trails','.tr-card','atlas'],['resources','#rs-search','directory'],
    ['clubs','.cl-card','fair'],['notices','.nt-heading','inbox'],['inbox','.td-box','notices']
  ]){
    await visit(section,selector);
    await frame.click('.h-tool[href="#'+destination+'"]');
    await checkMessage(destination);
    if(section==='clubs'){
      await frame.evaluate(()=>Hub.go('forums',{q:'Clubs'}));
      await checkMessage('forums?q=Clubs');
    }
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS',lang,'hub handoffs, compact tablet controls, boards, map search, pan, swap and zoom');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{for(const lang of ['en','zh'])await check(browser,lang);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
