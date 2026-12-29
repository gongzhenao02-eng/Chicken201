const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try {
  for(let online of [false,true]) {
   const p=await browser.newPage({viewport:{width:320,height:850},offline:!online});
   const root=path.resolve(process.argv[2]||'portable/hub');
   const home=online?'https://campus.test/hub/index.html':'file://'+root+'/index.html';
   const me={id:5,role:'DEVELOPER',profile:{nickname:'我'},csrf:'mocked'},notices=[];
   const errors=[];
   p.on('pageerror',e=>errors.push(e.stack));
   p.setDefaultTimeout(18000);
   if(online)await p.route('**/*',route=>{
    const u=new URL(route.request().url()), a=u.pathname.slice('/api/'.length);
    if(u.hostname!=='campus.test')return route.abort();
    if(!u.pathname.startsWith('/api/'))return route.fulfill({path:path.join(root,'..',u.pathname)});
    if(a==='me')return route.fulfill({json:me});
    if(a==='channels')return route.fulfill({json:[]});
    if(a==='notices')return route.fulfill({json:notices});
    if(a==='notices/11')return route.fulfill({json:notices[0]});
    if(a==='desk/notices'){
     const fields=route.request().postDataJSON();
     notices.push({fields,seen:true,revision:1,id:11,state:'PUBLISHED',nickname:me.profile.nickname});
     return route.fulfill({json:notices[0]});
    }
    errors.push('unknown '+a);return route.abort();
   });
   await p.addInitScript(()=>{if(!localStorage.getItem('wj.lang'))localStorage.setItem('wj.lang','en')});
   const action=name=>p.locator('[data-action="'+name+'"]').first().click();
   const field=name=>p.locator('[name="'+name+'"]');
   const change=async lang=>{await Promise.all([p.waitForEvent('load'),p.locator('[data-locale112]').click()]);assert.equal(await p.evaluate(()=>localStorage.getItem('wj.lang')),lang)};
   await p.goto(home+'#notices?compose=1');
   await field('title').fill('Sky');
   await field('body').fill('Find your star <example>');
   if(online)await field('scope').selectOption('platform');
   await p.locator('.nt-translation summary').click();
   await field('alternate_title').fill('天空');
   await p.locator('.nt-actions [type=submit]').click();
   assert(await field('alternate_body').evaluate(e=>!e.checkValidity()));
   await field('alternate_body').fill('今晚的星星 <b>真实</b>');
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
   await change('zh');await action('drafts');await action('edit0');
   assert.equal(await field('title').inputValue(),'Sky');
   assert.equal(await field('original_language').inputValue(),'en');
   assert.equal(await field('alternate_title').inputValue(),'天空');
   assert.equal(await field('alternate_body').inputValue(),'今晚的星星 <b>真实</b>');
   await p.locator('.nt-actions [type=submit]').click();
   assert.equal(await p.locator('.nt-article h2').textContent(),'Sky');
   await action('language');assert.equal(await p.locator('.nt-article h2').textContent(),'天空');
   assert.equal(await p.locator('.nt-body b').count(),0);
   await action('publish');await action('open0');
   assert.equal(await p.locator('.nt-article h2').textContent(),'天空');
   await change('en');await action('open0');
   assert.equal(await p.locator('.nt-article h2').textContent(),'Sky');
   assert.match(await p.locator('.nt-meta').textContent(),online?/我/:/Me/);
   await action('language');assert.equal(await p.locator('.nt-article h2').textContent(),'天空');
   await p.goto(home+'#forums?q=集市');await p.locator('a[data-board=market]').waitFor();
   if(online)assert.equal(notices[0].fields.original_language,'en');
   assert.deepEqual(errors,[]);
   console.log('PASS',online?'mocked server':'local','Bilingual notices, draft retention, preview, validation, title selection, byline, English route with Chinese search');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
