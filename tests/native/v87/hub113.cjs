// CHROME=/path/to/chromium node tests/native/v87/hub113.cjs [extracted/hub]
const {chromium}=require('playwright');
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../../../dku-online/hub'));
const targets=JSON.parse(fs.readFileSync(path.join(__dirname,'../../../dku-online/native/pack/campus.json'))).targets;
const url=pathToFileURL(path.join(root,'index.html')).href;
async function run(browser,lang){
  const p=await browser.newPage({offline:true,viewport:{width:1190,height:900}});
  await p.addInitScript(code=>{if(!localStorage.getItem('wj.lang'))localStorage.setItem('wj.lang',code);},lang);
  p.setDefaultTimeout(7000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',request=>errors.push(request.url()));
  const visit=async(hash,sel)=>{
    await p.goto(url+'#'+hash);
    await p.locator(sel).first().waitFor();
  };
  const layout=async name=>{
    for(const width of [320,375,414,768,956,1190]){
      await p.setViewportSize({width,height:900});
      const issues=await p.evaluate(()=>[
        document.documentElement.scrollWidth-innerWidth,
        ...[...document.querySelectorAll('button,a,select,.h-nav,.tr-card,.tr-journal')].filter(el=>el.clientWidth&&el.scrollWidth-el.clientWidth>4).map(el=>el.className+' '+el.scrollWidth+' / '+el.clientWidth)
      ]);
      assert.deepEqual(issues,[0],lang+' '+name+' at '+width+' '+JSON.stringify(issues));
      if(process.env.TRAIL_SHOTS&&[375,1190].includes(width)){
        await p.evaluate(()=>Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode();})));
        await p.screenshot({path:path.join(process.env.TRAIL_SHOTS,lang+'-'+name+'-'+width+'.png'),fullPage:true});}
    }
  };
  const checkText=async()=>{
    if(lang==='en')assert.doesNotMatch(await p.innerText('#page'),/\p{Script=Han}/u);
    assert.deepEqual(errors,[]);
  };
  await visit('home','.tr-call');
  await layout('home');
  await p.click('.tr-call');
  await p.waitForSelector('.tr-card');
  await layout('catalog');await checkText();
  assert.equal(await p.locator('.tr-card').count(),9);
  const ids=await p.locator('[data-trail]').evaluateAll(rows=>rows.map(a=>a.dataset.trail));
  let links=0,game=0;
  for(const id of ids){
    await p.click('[data-trail='+id+']');
    await p.waitForSelector('.tr-journal');
    await checkText();
    assert.equal(await p.locator('.tr-journal li').count(),3);
    for(const el of await p.locator('.tr-journal li').all()){
      const hrefs=await el.locator('a').evaluateAll(list=>list.map(el=>el.getAttribute('href')));
      assert(hrefs.length,id+' has no links');
      for(const href of hrefs){
        links++;
        if(href.startsWith('../native')){
          game++;
          const target=new URL(href,url).searchParams.get('target');
          assert(Object.hasOwn(targets,target),id+' invalid game target '+target);
        }else if(href.startsWith('#clubs')){
          const cid=new URLSearchParams(href.split('?')[1]).get('id');
          assert(await p.evaluate(x=>Hub.data.clubDirectory.some(c=>c.id===x),cid));
        }else assert.match(href,/^(https:\/\/|#forums\?q=|#rooms\?id=|#notices\?compose=)/);
      }
    }
    if(['serve','mine'].includes(id))await layout(id);
    await p.click('.tr-top a:first-child');
    await p.waitForSelector('.tr-card');
  }
  await p.click('[data-trail=mine]');await p.waitForSelector('.tr-choose');
  assert.equal(await p.locator('.tr-choose').first().locator('option').count(),46);
  await p.selectOption('.tr-choose[data-stop="0"]','piano');
  await p.selectOption('.tr-choose[data-stop="1"]','piano');
  assert.equal(await p.inputValue('.tr-choose[data-stop="1"]'),'jazz');
  await p.reload();
  assert.equal(await p.inputValue('.tr-choose[data-stop="0"]'),'piano');
  await p.waitForSelector('.tr-links [href="#clubs?id=piano"]');
  await p.click('.tr-top a:first-child');
  await p.selectOption('select[name=time]','15');
  assert.equal(await p.locator('.tr-card:visible').count(),4);
  await p.selectOption('select[name=topic]','play');
  assert.equal(await p.locator('.tr-card:visible').count(),1);
  await p.click('[data-pin=serve]');await p.click('.tr-saved');
  await p.click('[data-trail=serve]');
  await p.locator('.tr-journal li label').first().click();
  const privateText='A <b>private</b> note & a question?';
  await p.fill('#tr-note',privateText);
  await p.reload();
  assert.equal(await p.inputValue('#tr-note'),privateText);
  assert.equal(await p.locator('progress').getAttribute('value'),'1');
  await p.click('.tr-top a:first-child');
  assert.equal(await p.inputValue('select[name=topic]'),'play');
  assert.equal(await p.inputValue('select[name=time]'),'15');
  await visit('home','.tr-call');
  assert.match(await p.getAttribute('.tr-call','href'),/id=serve/);
  await p.click('.tr-call');
  await p.waitForSelector('.tr-journal');
  assert.equal(await p.locator('[data-pin=serve]').getAttribute('aria-pressed'),'true');
  for(const el of await p.locator('.tr-journal li label').all())if(!await el.locator('input').isChecked())await el.click();
  assert(await p.locator('.tr-finish').isVisible());
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('.tr-export')]);
  const copy=fs.readFileSync(await file.path(),'utf8');
  assert(copy.includes(privateText));assert.equal(copy.match(/\[x\]/g).length,3);
  p.once('dialog',d=>d.accept());await p.click('.tr-reset');
  assert.equal(await p.locator('progress').getAttribute('value'),'0');
  assert.equal(await p.inputValue('#tr-note'),privateText);
  await p.click('#find');await p.fill('#search input','ｆｉｒｓｔ　ｓｅｒｖｅ');
  await p.waitForSelector('#search a[href="#trails?id=serve"]');
  await p.fill('#search input','a');
  const before=await p.locator('.h-results a').count();
  await p.locator('.h-more').first().click();
  assert(await p.locator('.h-results a').count()>before);
  await p.keyboard.press('Escape');
  await p.keyboard.press('Control+k');
  await p.fill('#search input','ＬＩＢ１１２４');
  await p.keyboard.press('ArrowDown');
  assert.equal(await p.evaluate(()=>document.activeElement.hash),'#rooms?id=lib-1124');
  await p.keyboard.press('Escape');
  await visit('clubs','.cl-card');
  await p.evaluate(()=>window.trailFirst=document.querySelector('[data-save="volleyball"]'));
  await p.fill('.cl-search input','volleyball');
  await p.click('.cl-grid [data-save="volleyball"]');
  await p.fill('.cl-search input','xxxxxxx');
  await p.waitForSelector('.cl-empty');
  await p.fill('.cl-search input','');
  assert.equal(await p.locator('.cl-card').count(),46);
  assert(await p.evaluate(()=>trailFirst===document.querySelector('[data-save="volleyball"]')&&trailFirst.getAttribute('aria-pressed')==='true'));
  await checkText();
  // Switch the language in place, then exercise storage isolation and fallback.
  await visit('trails?id=mine','.tr-choose');
  await p.fill('#tr-note',privateText);
  await p.locator('.tr-journal li label').first().click();
  await Promise.all([p.waitForEvent('load'),p.locator('[data-locale112]').click()]);
  assert.notEqual(await p.evaluate(()=>Hub.en),lang==='en');
  assert.equal(await p.inputValue('#tr-note'),privateText);
  assert.equal(await p.inputValue('.tr-choose[data-stop="0"]'),'piano');
  assert.equal(await p.locator('progress').getAttribute('value'),'1');
  await p.evaluate(()=>{Hub.me={id:49};Storage.prototype.setItem=()=>{throw Error('blocked');};});
  await p.click('.tr-top a:first-child');
  await p.click('[data-trail=mine]');
  assert.equal(await p.inputValue('#tr-note'),'');
  await p.fill('#tr-note','Session only');
  await p.click('.tr-top a:first-child');
  await p.click('[data-trail=mine]');
  assert.equal(await p.inputValue('#tr-note'),'Session only');
  assert.deepEqual(errors,[]);
  console.log('PASS',lang,ids.length,'trails, 27 stops,',links,'links including',game,'3D destinations, responsive widths, local journal, export, filters, paged search, club node reuse');
  await p.close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
  try{for(const lang of ['en','zh'])await run(browser,lang);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
