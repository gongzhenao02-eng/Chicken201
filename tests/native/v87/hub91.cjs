// Run after building the native Web pack: CHROME=/path/to/chromium node tests/native/v87/hub91.cjs
// Load the real catalogue and journal. Stop immediately before starting the 3D scene.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../../dku-online');
const point='  const id=L.target(location.search,data.targets,data.aliases);';
const main=fs.readFileSync(path.join(root,'native/main.mjs'),'utf8');
assert(main.includes(point),'journal setup marker changed');

async function exercise(browser){
  const p=await browser.newPage({serviceWorkers:'block',viewport:{width:1200,height:760},hasTouch:true});
  const errors=[],external=[];
  p.setDefaultTimeout(4500);
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
    localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:true}));
    window.openedLinks=[];
    window.open=(...args)=>{window.openedLinks.push(args);return null;};
  });
  await p.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!=='http://localhost'){external.push(url.origin);return route.abort();}
    const file=path.resolve(root,'.'+url.pathname);
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
    if(url.pathname==='/native/main.mjs')return route.fulfill({contentType:'text/javascript',
      body:main.replace(point,'  window.testHub={show,data};return;')});
    return route.fulfill({path:file});
  });
  await p.goto('http://localhost/native/index.html');
  await p.locator('button[data-lang]').first().click();
  await p.waitForFunction(()=>!!window.testHub,null,{timeout:11000}).catch(e=>{throw Error(errors.join('\n')||e.message);});
  const show=key=>p.evaluate(k=>testHub.show(k),key);
  const page=async key=>assert.equal(await p.locator('dialog[open]').getAttribute('data-page'),key);
  const button=key=>p.locator('article [data-hub="'+key+'"]');
  const keys=selector=>p.locator('article '+selector).evaluateAll(list=>list.map(b=>b.dataset.hub));
  const back=()=>p.locator('#close').click();
  const finder=p.locator('article .finder');
  const scope=async name=>assert.equal(await finder.getAttribute('data-scope'),name);
  const pressed=async value=>assert.equal(await button('bookmark').getAttribute('aria-pressed'),String(value));
  const quick=['canvas','dkuhub','student-email','calendar','room-booking','eprint','dku-databases','events-calendar'];
  const catalog=await p.evaluate(()=>testHub.data.hub91);
  assert.equal(catalog.groups.length,9);
  assert.equal(catalog.trails.length,14);
  await show('resources');
  assert.deepEqual(await keys('.rh-tab'),['home','trails','groups','near','saved']);
  assert.deepEqual(await keys('.rh-quick'),quick);
  const links=[];
  for(const key of quick){
    const id='resource:'+key;
    await button(key).click();
    await page(id);
    const url=await p.evaluate(k=>testHub.data.targets[k].guide.url,id);
    assert.match(url,/^https:\/\/(?:[\w-]+\.)*(?:duke\.edu|dku\.edu\.cn|dukekunshan\.edu\.cn)\//);
    assert.equal(await p.locator('.rh-domain strong').innerText(),new URL(url).hostname);
    assert.deepEqual(await p.evaluate(()=>openedLinks),links,'links must wait for the launch button');
    await p.locator('.rh-launch').click();
    links.push([url,'_blank','noopener,noreferrer']);
    assert.deepEqual(await p.evaluate(()=>openedLinks),links);
    await back();await scope('home');
  }
  for(const key of ['study','clubs']){
    await button(key).click();await page(key);await back();
  }
  for(const section of ['groups','trails']){
    await button(section).click();
    assert.deepEqual(await keys('.rh-card'),catalog[section].map(t=>section+'/'+t.id));
    for(const {id,items} of catalog[section]){
      await button(section+'/'+id).click();
      assert(items.length>0,id);
      assert.deepEqual(await keys('.rh-entry'),items,id);
      if(section==='trails')assert.deepEqual(await p.locator('.rh-number').allTextContents(),
        items.map((_,i)=>String(i+1).padStart(2,'0')),id);
      await button('back').click();
      await scope(section);
    }
  }
  await button('near').click();
  assert((await keys('.rh-text')).some(id=>id.startsWith('place:')));
  assert((await keys('.rh-entry')).some(id=>id.startsWith('resource:')));

  await p.setViewportSize({width:390,height:844});
  await button('home').tap();
  const fits=async()=>assert.deepEqual(await p.locator('article [data-hub]').evaluateAll(nodes=>nodes
    .filter(b=>{const r=b.getBoundingClientRect();return r.left<0||r.right>innerWidth+1||r.width===0;})
    .map(b=>b.dataset.hub)),[],'controls fit the narrow viewport');
  await fits();
  await finder.fill('我想找自习室');
  await p.locator('.rh-suggestion [data-hub="trails/room"]').tap();
  await scope('trails/room');
  assert.equal(await finder.inputValue(),'');
  const room=catalog.trails.find(t=>t.id==='room').items;
  assert.deepEqual(await keys('.rh-entry'),room);
  await fits();
  const id='resource:library-hours';
  await button(id).tap();await page(id);await fits();
  await pressed(false);await button('bookmark').tap();await pressed(true);
  await back();await scope('trails/room');
  assert.deepEqual(await keys('.rh-entry'),room);
  await button('saved').tap();assert.deepEqual(await keys('.rh-entry'),[id]);
  await button(id).tap();await pressed(true);await button('bookmark').tap();await pressed(false);
  await back();await scope('saved');assert.deepEqual(await keys('.rh-entry'),[]);

  await button('home').tap();
  await finder.fill('LIB 1124');
  await p.locator('article [data-semantic="study:lib-1124"]').tap();
  await page('study:lib-1124');await back();
  assert.equal(await finder.inputValue(),'LIB 1124');
  await finder.fill('ab-1087');
  await p.locator('article [data-semantic="resource:official-campus-map"]').waitFor({state:'visible'});
  assert.equal(await p.locator('article [data-semantic="resource:floor-plan"]').count(),0);
  for(const [target,item] of [['place:library','resource:library'],['npc:academic_1','resource:tutoring'],['place:food-pickup-locker','resource:dining'],['npc:south-guard','resource:transport']]){
    await show(target);await page(target);
    const related=p.locator('article .rh-related');
    assert.equal(await related.locator('.rh-entry').count(),0);
    await related.locator('summary').tap();
    await related.locator('[data-hub="'+item+'"]').tap();await page(item);
    await back();await page(target);
  }
  assert.deepEqual(await p.evaluate(()=>openedLinks),links);
  // Preserve the original online links and route the new service pages by target.
  async function serviceEntry(control, hash) {
    await control.first().click();
    links.push(['../hub/index.html#'+hash,'_blank','noopener,noreferrer']);
    assert.deepEqual(await p.evaluate(()=>openedLinks),links);
  }
  await show('boot');
  await serviceEntry(p.locator('[data-semantic="services92"]'),'home');
  await show('resources');
  await finder.fill('');
  await button('home').tap();
  await serviceEntry(button('services92'),'home');
  await show('study:lib-1124');
  await serviceEntry(p.getByRole('button',{name:/教室预约与计划|Book a room/}),'rooms?id=lib-1124');
  await show('club:volleyball');
  await serviceEntry(p.getByRole('button',{name:/查看社团主页|Club profile/}),'clubs?id=volleyball');
  await show('community');
  await serviceEntry(p.getByRole('button',{name:/论坛导航|Forum directory/}),'forums');
  await show('news');
  assert.equal(await p.locator('.wc-controls a[href*="hub/index.html"]').getAttribute('href'),'../hub/index.html#notices');
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  console.log('V91 resource hub passed: 9 groups, 14 tasks, 8 official links, bookmarks, Back, search, nearby, place and NPC, 390px viewport');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--mute-audio']});
  try{await exercise(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
