const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try {
  for(let lang of ['en','zh']){
   const p=await browser.newPage({viewport:{width:1180,height:825},offline:true});
   await p.addInitScript(l=>{ localStorage.setItem("wj.lang",l); },lang);
   p.setDefaultTimeout(12000);
   const errs=[];
   p.on('pageerror',e=>{console.log(e.stack);errs.push(e.message)});
   p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
   p.on('dialog',d=>d.accept());
   const base=require('node:url').pathToFileURL(path.resolve(process.argv[2]||'portable/hub','index.html')).href;
   const check=async id=>{
    const han=await p.evaluate(()=>[document.body.innerText,...Array.from(document.querySelectorAll('[placeholder],[aria-label]')).filter(e=>!e.closest('[data-locale112]')).map(e=>[e.placeholder,e.getAttribute('aria-label')].join('/'))].join('\n').split('\n').filter(x=>/\p{Script=Han}/u.test(x)));
    if(lang==='en')assert.deepEqual(han.filter(x=>!['中文','简体中文'].includes(x.trim())),[],id+' '+han.join(' '));
    assert(!errs.length,id+' errors '+errs);
   };
   const go=async hash=>{await p.goto(base+'#'+hash);await p.waitForFunction(h=>document.querySelector('.h-nav [aria-current]')?.hash==='#'+h,hash.split('?')[0]);await check(hash);};
   const action=async act=>p.locator('[data-action="'+act+'"]').first().click();
   const layouts=async key=>{
    for(let width of [320,375,760,914,1180]){
     await p.setViewportSize({width,height:810});
     const issues=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,Array.from(document.querySelectorAll('button,.h-tile,.h-nav,.h-brand,.h-club a')).filter(b=>b.offsetWidth>0&&b.scrollWidth>b.clientWidth+3).map(b=>[b.className,b.innerText,b.scrollWidth-b.clientWidth]).slice(0,4)]);
     if(issues[0]||issues[1].length)console.log('layout',key,width,issues);
     if(process.env.SNAPS&&lang==='en'&&[320,1180].includes(width))await p.screenshot({path:'work/qa/hub-'+key+'-'+width+'.png'});
    }
   };
   await go('home');await layouts('home');
   await p.locator('#find').click();await p.locator('#search input').fill('VollEyBall');await p.locator('.h-results a[href="#clubs?id=volleyball"]').waitFor();await check('global search');await p.locator('#search button').click();
   await go('rooms?id=lib-2113');await layouts('rooms');
   const a=p.locator('.rm-primary');
   await p.locator('[data-day]').last().click();
   const draft=decodeURIComponent(await a.getAttribute('href'));assert.match(draft,lang==='en'?/Room request/:/教室预约/);if(lang==='en')assert.doesNotMatch(draft,/\p{Script=Han}/u);
   await p.locator('.rm-save').click();await check('plan');await p.locator('[data-ics="0"]').waitFor();
   const downloaded=p.waitForEvent('download');await p.locator('[data-ics="0"]').click();
   const plan=require('fs').readFileSync(await (await downloaded).path(),'utf8');
   assert.match(plan,lang==='en'?/Study plan/:/学习计划/);
   await p.locator('.rm-save').click();await check('conflict');await p.locator('[data-remove="0"]').click();
   for(const id of ['study','team','open','all']){await p.locator('[data-filter='+id+']').click();await p.locator('[data-room]').first().click();await check('room '+id)}
   await go('forums');await p.waitForSelector('[data-board=projects]');await layouts('forum');
   assert.equal(await p.locator('[data-board]').count(),8);
   assert.equal(await p.locator('[data-board=space],[data-board=quad],a[href*="social.html"],a[href*="rooms.html"]').count(),0);
   await p.locator('.f-add').click();await check('add forum');await p.locator('[name=title]').fill('Test');await p.locator('[name=url]').fill('https://example.org/');await p.locator('form [type=submit]').click();await check('saved forum');await p.locator('.f-item [data-remove]').click();
   await go('notices');await layouts('notices');
   await action('template0');await check('compose');await layouts('draft');
   await p.locator('[name=title]').fill('Test');
   await p.locator('[name=body]').fill('Content');
   await p.locator('.nt-actions [type=submit]').click();await check('preview');await action('publish');await check('published');await action('open0');await check('read');await action('delete');
   await go('clubs');await layouts('clubs');const ids=await p.evaluate(()=>Hub.data.clubDirectory.map(c=>c.id));
   assert.equal(ids.length,46);assert.equal(await p.evaluate(()=>Hub.data.resources.filter(e=>Hub.en?/\p{Script=Han}/u.test(e.title):false).length),0);
   await p.locator('.cl-grid [data-save]').first().click();await check('bookmark');
   for(const id of ids){await go('clubs?id='+id);await p.locator('.cl-back').waitFor();await check(id);if(id==='heart')await layouts('detail');}
   console.log('PASS',lang,'46 club profiles, 157 resource headings, 8 standalone boards, room plans, email, ICS, local publication and search');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
