// Run with CHROME=/path/to/chromium node tests/native/v87/resources114.cjs [path/to/hub]
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const targets=require('../../../shared/language/targets.json');
const game=require('../../../dku-online/native/pack/campus.json').targets;
const base=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../../../dku-online/hub'),'index.html')).href;
async function test(browser,lang){
  const page=await browser.newPage({offline:true,acceptDownloads:true}),errors=[];
  page.setDefaultTimeout(4000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  const summary=()=>page.evaluate(()=>Hub.resourceSummary114());
  const first=s=>page.locator(s).first();
  await page.goto(base+'?lang='+lang+'#resources');
  await page.waitForSelector('.rs-entry');
  const fit=async()=>{
    for(const width of [320,375,768,980,1200]){
      await page.setViewportSize({width,height:800});
      const [overflow,han]=await page.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,
        document.querySelector('.rs-shell').innerText.match(/[\p{Script=Han}]+/u)?.[0]]);
      assert.ok(overflow<=1,lang+' width '+width+' overflow '+overflow);
      if(lang==='en')assert.ok(!han,han);
    }
  };
  await fit();
  const report=await page.evaluate(()=>{
    const me=Hub.me,root=document.createElement('div');
    Hub.me={id:'scan'};
    const rows=Hub.data.resources.map(r=>{
      Hub.pages.resources(root,new URLSearchParams({id:r.id}));
      const get=s=>root.querySelector(s);
      if(!get('.rs-source').innerText.includes(r.reviewed))throw Error(r.id+' review');
      for(const a of root.querySelectorAll('a[target]')){
        if(a.target!=='_blank'||!a.relList.contains('noopener')||!a.relList.contains('noreferrer'))throw Error(r.id+' unsafe link');
      }
      if(get('.rs-primary')?.href!==new URL(r.url).href)throw Error(r.id+' destination');
      return {id:r.id,title:get('h1').textContent,copy:get('.rs-copy').textContent,
        places:[...root.querySelectorAll('.rs-places a')].map(a=>new URL(a.href).searchParams.get('target'))};
    });
    const links=[...document.querySelectorAll('[data-guide]')].map(a=>a.dataset.guide).filter(id=>id!=='mine');
    for(const plan of links){
      Hub.pages.resources(root,new URLSearchParams({plan}));
      const steps=root.querySelectorAll('.rs-step');
      if(steps.length<3||root.querySelectorAll('.rs-step .rs-out').length!==steps.length)throw Error(plan);
    }
    const history=Hub.resourceSummary114().recent.length;
    Hub.me=me;
    return {rows,links,history};
  });
  assert.equal(report.rows.length,157);
  assert.equal(report.links.length,12);
  assert.equal(report.history,12);
  const places=new Set();
  for(const {id,title,copy,places:refs} of report.rows){
    const expected=targets['resource:'+id];
    assert.equal(title,expected.title[lang==='en'?1:0]);
    assert.ok(copy);
    if(lang==='en')assert.equal(copy,expected.body[1]);
    for(const key of refs){assert.ok(targets[key]&&game[key],key);places.add(key);}
  }
  console.log(lang,'records',report.rows.length,'locations',places.size,'guides',report.links.length);
  assert.equal(places.size,26);
  await page.setViewportSize({width:375,height:800});
  const categories=page.locator('.rs-shell select');
  assert.equal(await categories.locator('option').count(),11);
  await categories.selectOption({index:1});
  assert.match(page.url(),/cat=/);
  await categories.selectOption({index:0});
  await page.click('[data-page="1"]');
  assert.match(page.url(),/page=2/);
  for(const query of ['选课','enrollment','ＤＫＵＨＵＢ']){
    await page.fill('#rs-search',query);
    await page.waitForSelector('[data-resource="dkuhub"]');
  }
  await page.click('[data-resource="dkuhub"] .rs-save');
  await page.click('[data-resource="dkuhub"] .rs-add');
  await page.click('[data-resource="dkuhub"] .rs-open');
  await page.waitForSelector('.rs-detail');
  await fit();
  assert.equal((await summary()).saved,1);
  assert.equal((await summary()).recent[0].href,'#resources?id=dkuhub');
  await page.click('.rs-back');
  await page.waitForSelector('#rs-search');
  assert.equal(await page.inputValue('#rs-search'),'ＤＫＵＨＵＢ');
  await page.click('[data-view="saved"]');
  assert.equal(await page.locator('.rs-entry').count(),1);
  await page.click('[data-guide="enroll"]');
  await first('.rs-step input').check();
  assert.equal((await summary()).active.done,1);
  await page.click('[data-rs=copy]');
  await page.waitForSelector('.rs-order');
  await fit();
  assert.equal(await page.locator('.rs-step').count(),5);
  await first('[data-rs=down]').click();
  assert.equal(await first('.rs-step').getAttribute('data-stop'),'calendar');
  await first('.rs-step input').check();
  const [file]=await Promise.all([page.waitForEvent('download'),page.click('[data-rs=export]')]);
  assert.match(fs.readFileSync(await file.path(),'utf8'),/\[x\] 1\./);
  await page.reload();
  await page.waitForSelector('.rs-order');
  const old=(await summary()).active.title;
  await page.click('[data-locale112]');
  await page.waitForFunction(old=>window.Hub?.resourceSummary114?.().active?.title!==old&&!!document.querySelector('.rs-order'),old);
  assert.equal((await summary()).active.done,1);
  assert.deepEqual(await page.evaluate(()=>{
    const me=Hub.me;Hub.me={id:'another'};const r=Hub.resourceSummary114();Hub.me=me;return r;
  }),{recent:[],active:null,saved:0});
  await page.click('[data-rs=reset]');
  assert.equal((await summary()).active.done,0);
  await first('[data-rs=remove]').click();
  assert.equal((await summary()).active.total,4);
  await page.evaluate(()=>location.hash='resources?view=recent');
  await page.click('.rs-history input');
  assert.equal((await summary()).recent.length,0);
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('quota')};location.hash='resources?id=canvas';});
  await page.click('.rs-detail .rs-save');
  await page.waitForSelector('.rs-limit');
  assert.equal((await summary()).saved,2);
  await page.evaluate(()=>location.hash='resources?id=invalid');
  await page.waitForSelector('.rs-entry');
  await page.evaluate(()=>location.hash='resources?q='+encodeURIComponent('<img src=broken onerror=alert(0)>'));
  await page.waitForSelector('.rs-empty:visible');
  assert.equal(await page.locator('.rs-shell img[onerror]').count(),0);
  assert.deepEqual(errors,[]);
  console.log(lang,'layout, filters, history, saves, export, reorder, local profiles, language switch and storage fallback passed');
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
  try{for(const lang of ['zh','en'])await test(browser,lang);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
