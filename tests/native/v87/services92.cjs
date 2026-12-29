// CHROME=/path/to/chrome node tests/native/v87/services92.cjs [unpacked portable root]
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

async function suite(browser) {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '../../../dku-online'));
  const home = pathToFileURL(path.join(root, 'hub/index.html')).href;
  const ctx = await browser.newContext({viewport:{width:1250,height:840}, locale:'zh-CN', offline:true});
  const errors=[];
  ctx.on('page', pg=>pg.on('pageerror',e=>errors.push(e.message)));
  ctx.on('requestfailed', req=>{if(req.url().startsWith('file:'))errors.push(req.url());});
  ctx.setDefaultTimeout(8000);
  const p=await ctx.newPage();
  const visit=async route=>{
    await p.goto(home+'#'+route);
    await p.locator('#page h1').first().waitFor();
    assert.equal(await p.locator('.h-nav [aria-current]').getAttribute('href'),'#'+route.split('?')[0]);
  };
  await visit('home');
  await p.click('.h-photo-tools button:last-child');
  assert.match(await p.innerText('.h-photo-tools'),/南门/);
  await p.click('#find');
  await p.fill('#search input','LIB1124');
  await p.click('#search a[href="#rooms?id=lib-1124"]');
  assert.match(await p.getAttribute('.rm-primary','href'),/^https:\/\/dukekunshan\.emscloudservice\.com\//);
  await p.click('[data-room=lib-2113]');
  assert.match(await p.getAttribute('.rm-primary','href'),/^mailto:space-reservation@/);
  await p.click('.rm-save');
  await p.click('.rm-save');
  assert.match(await p.innerText('.rm-error'),/冲突/);
  const [ics] = await Promise.all([p.waitForEvent('download'),p.click('[data-ics]')]);
  assert.match(fs.readFileSync(await ics.path(),'utf8'),/BEGIN:VEVENT[\s\S]*LIB 2113/);
  await p.reload();
  await p.waitForSelector('.rm-item');
  await visit('notices?compose=1');
  await p.fill('input[name=title]','测试公告');
  await p.fill('textarea[name=body]','<b>保留为纯文本</b>');
  await p.click('.nt-page [type=submit]');
  assert.equal(await p.locator('.nt-body b').count(),0);
  await p.click('[data-action=publish]');
  await p.reload();
  await p.waitForSelector('text=测试公告');
  await p.keyboard.press('Control+k');
  await p.fill('#search input','排球');
  await p.click('#search a[href="#clubs?id=volleyball"]');
  await p.click('.cl-page [data-save=volleyball]');
  await p.reload();
  await p.waitForSelector('[data-save=volleyball][aria-pressed=true]');
  await p.click('[data-forum]');
  await p.waitForSelector('a[data-board=activities]');
  await p.click('[data-tab="全部"]');
  const topics={questions:'ASK',study:'STUDY',studio:'TEAM',items:'ITEMS',activities:'LIFE'};
  const ids=await p.locator('a[data-board]').evaluateAll(as=>as.map(a=>a.dataset.board));
  assert.deepEqual(ids,[...Object.keys(topics),'projects','market','posts']);
  for(const id of ids){
    if(topics[id]){
      await p.click('a[data-board="'+id+'"]');
      await p.waitForSelector('[data-topic="'+topics[id]+'"][aria-pressed=true]');
      await p.click('.ex-hero a[href="#forums"]');
      await p.waitForSelector('a[data-board=projects]');
      continue;
    }
    const [dest]=await Promise.all([ctx.waitForEvent('page'),p.click('a[data-board="'+id+'"]')]);
    await dest.waitForLoadState();
    if(id==='projects'){
      assert.equal(new URL(dest.url()).searchParams.get('app'),'projects');
      await dest.waitForSelector('#prProject');
      await dest.locator('[data-action=pr-view][data-id=files]').click();
      await dest.locator('#prUpload').waitFor({state:'attached'});
      await dest.locator('[data-action=pr-view][data-id=members]').click();
      await dest.waitForSelector('.prk-member');
    }
    else if(id==='market')await dest.locator('#listing-form').waitFor({state:'attached'});
    else await dest.waitForSelector('.field-explore');
    assert.equal(await dest.locator('.campus-return,.campus-back,.home-link').first().evaluate(el=>el.href),home+'#forums');
    if(id==='projects'){
      await dest.locator('.campus-return').click();
      await dest.waitForSelector('a[data-board=projects]');
      assert.equal(dest.url(),home+'#forums');
    }
    console.log(id,await dest.title());
    await dest.close();
  }
  await p.click('[data-save=study]');
  await p.click('[data-tab=收藏]');
  assert.equal(await p.locator('[data-board]').count(),1);
  await p.click('[data-tab=最近访问]');
  assert.equal(await p.locator('[data-board]').count(),ids.length);
  await p.click('.f-add');
  await p.fill('.f-dialog input[name=title]','Example');
  await p.fill('.f-dialog input[name=url]','http://example.com/');
  await p.click('.f-dialog [type=submit]');
  assert.match(await p.innerText('.f-dialog [role=alert]'),/HTTPS/);
  await p.fill('.f-dialog input[name=url]','https://example.com/forum');
  await p.click('.f-dialog [type=submit]');
  await p.reload();
  await p.click('[data-tab=站外]');
  assert.equal(await p.getAttribute('[data-board]','href'),'https://example.com/forum');
  for(const width of [320,390,768,960,1440]){
    await p.setViewportSize({width,height:840});
    for(const route of ['home','rooms','notices','notices?compose=1','clubs','clubs?id=astronomy','forums']){
      await visit(route);
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+' overflows at '+width);
    }
  }
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log('PASS booking, export, local publication, cross-page search, clubs, topic boards, Projects, Explore, saved links, 35 layout checks');
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME, args:['--no-sandbox','--mute-audio','--disable-dev-shm-usage']});
  try{await suite(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
