// CHROME=/path/to/chromium SHOTS=/optional/folder node tests/native/v87/clubs115.cjs [hub folder]
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../../../dku-online/hub'));
const base=pathToFileURL(path.join(root,'index.html')).href;
async function test(browser,lang){
 const page=await browser.newPage({offline:true,viewport:{width:1190,height:900}});
 const errors=[];
 page.setDefaultTimeout(8500);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 await page.addInitScript(l=>{if(!localStorage.getItem('wj.lang'))localStorage.setItem('wj.lang',l);},lang);
 const click=sel=>page.locator(sel).first().click();
 const count=sel=>page.locator(sel).count();
 const wait=sel=>page.waitForSelector(sel);
 const summary=()=>page.evaluate(()=>Hub.clubSummary115());
 const fit=async (kind,activeLanguage=lang)=>{
   for(const width of [320,375,720,768,970,1190]){
     await page.setViewportSize({width,height:900});
     const [overflow,wide,han]=await page.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,
       [...document.querySelectorAll('.cl-page button,.cl-page select')].filter(b=>b.offsetWidth&&b.scrollWidth>b.clientWidth+3).map(b=>b.className+' '+b.textContent.slice(0,40)),
       document.querySelector('.cl-page').innerText.match(/\p{Script=Han}/u)?.[0]]);
     assert.ok(overflow<=1,kind+' at '+width+' overflow '+overflow);
     assert.deepEqual(wide,[],kind+' '+width+' '+wide);
     if(activeLanguage==='en')assert.ok(!han,kind+' Chinese label '+han);
     if(process.env.SHOTS&&[375,1190].includes(width)){
       await page.screenshot({style:'#toast{visibility:hidden}',path:path.join(process.env.SHOTS,'clubs-'+activeLanguage+'-'+kind+'-'+width+'.png'),fullPage:kind==='compare'||kind==='follow'});
     }
   }
 };
 await page.goto(base+'#clubs');
 await wait('.cl-card');
 assert.equal(await count('.cl-card'),46);
 await fit('directory');
 await click('[data-save=heart]');
 await click('[data-compare=heart]');
 await page.fill('.cl-search input','piano');
 await click('[data-compare=piano]');
 await click('[data-drop=heart]');
 await page.fill('.cl-search input','');
 assert.equal(await page.getAttribute('[data-compare=heart]','aria-pressed'),'false');
 await click('[data-compare=heart]');
 await click('[data-compare=wildlife]');
 await click('[data-compare=volleyball]');
 assert.deepEqual(await summary(),{compared:3,tracked:0,due:0});
 await click('.cl-open');
 await wait('.cl-col');
 assert.equal(await count('.cl-col'),3);
 assert.equal(await count('.cl-col a[href*="club%3A"]'),3);
 assert.ok(await page.isDisabled('[data-add]'));
 await fit('compare');
 await click('[data-drop=wildlife]');
 await page.selectOption('[data-add]','jazz');
 await click('[data-club=jazz]');
 await wait('.cl-location');
 await click('.cl-back');
 await wait('[data-column=jazz]');
 await click('[data-edit=jazz]');
 await wait('.cl-editor[open]');
 await click('.cl-editor summary');
 await fit('editor');
 const note=lang==='en'?'Ask about rehearsals & check the Friday schedule <Music Night>.':'确认排练时间，周五再问问《音乐之夜》的安排。';
 await page.selectOption('[name=status]','contacted');
 await page.fill('[name=note]',note);
 await page.fill('[name=date]','2024-02-20');
 await click('.cl-editor [type=submit]');
 await wait('.cl-note-line');
 assert.equal(await page.textContent('.cl-note-line p'),note);
 assert.equal(await count('.cl-note-line p *'),0);
 assert.deepEqual(await summary(),{compared:3,tracked:1,due:1});
 await click('[data-view=follow]');
 await wait('.cl-log');
 assert.equal(await count('.cl-log article'),2);
 await fit('follow');
 await click('[data-phase=due]');
 assert.equal(await count('.cl-log article'),1);
 await click('[data-club=jazz]');
 await wait('.cl-profile-note p');
 assert.equal(await page.textContent('.cl-profile-note p'),note);
 await Promise.all([page.waitForEvent('load'),click('button[data-locale112]')]);
 // Language reloads the document. Wait for the new localized route's DOM,
 // which renders asynchronously after the document load event.
 await wait((lang==='en'?'html[lang=zh-CN]':'html[lang=en]')+' .cl-profile-note p');
 assert.equal(await page.evaluate(()=>Hub.en),lang!=='en');
 assert.equal(await page.textContent('.cl-profile-note p'),note);
 await click('.cl-back');
 await wait('[data-phase=due][aria-pressed=true]');
 const isolated=await page.evaluate(()=>{
   const old=Hub.me;
   Hub.me={id:'other'};
   const result=[Hub.clubSummary115(),Hub.savedClubs114().length];
   Hub.me=old;return result;
 });
 assert.deepEqual(isolated,[{compared:0,tracked:0,due:0},0]);
 await click('[data-edit=jazz]');
 await click('[data-delete]');
 assert.equal((await summary()).tracked,0);
 await click('[data-view=discover]');
 await wait('[data-facet]');
 await click('[data-facet=tech]');await click('[data-facet=team]');
 assert.ok(await count('.cl-card')<46);
 assert.equal(await page.locator('.cl-card').first().locator('.cl-reasons span').count(),2);
 await fit('discover',lang==='en'?'zh':'en');
 await click('[data-all]');
 assert.equal(await count('.cl-card'),46);
 await click('[data-view=compare]');
 await click('[data-clear]');
 assert.equal((await summary()).compared,0);
 assert.equal(await page.evaluate(()=>Hub.savedClubs114().length),1);
 await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('quota')};Storage.prototype.getItem=()=>{throw Error('blocked')};location.hash='clubs?id=tennis';});
 await wait('[data-edit=tennis]');
 await click('[data-edit=tennis]');
 await page.fill('[name=note]','Temporary local text');
 await click('.cl-editor [type=submit]');
 await wait('.cl-warning');
 await click('[data-view=follow]');
 await wait('[data-entry=tennis]');
 assert.equal(await page.textContent('[data-entry=tennis] .cl-note-line p'),'Temporary local text');
 assert.deepEqual(errors,[]);
 console.log(lang,'46 club cards, filters, cached cards, three-way comparison, map links, notes, dates, language switch, account isolation, interests and storage failure passed');
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{await Promise.all(['en','zh'].map(lang=>test(browser,lang)));}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
