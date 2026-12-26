// Verify the real file:// Studio page with the browser entirely offline.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
async function exercise(browser,root){
 const page=await browser.newPage({offline:true,locale:'en-US',viewport:{width:390,height:844}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('requestfailed',r=>errors.push(r.url()+' '+r.failure()?.errorText));
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('NPC navigation unavailable'))errors.push(m.text())});
 const url=pathToFileURL(path.resolve(root,'native/npc-director/editor.html'));
 url.searchParams.set('guide','guide-south-gate');url.searchParams.set('lang','zh');
 await page.goto(url.href);
 await page.waitForFunction(()=>document.getElementById('modelStatus')?.dataset.label==='ready',null,{timeout:60000})
   .catch(async e=>{throw Error((await page.locator('body').innerText()).slice(0,280)+' '+errors.join(' | ')+' '+e.message)});
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
 assert.equal(await page.locator('#guide-schedule time').count(),5);
 assert(await page.locator('#error').isHidden());
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.locator('.npc-custom-choices button').first().click();
 const line=page.locator('#line');
 await line.filter({hasText:/[\u3400-\u9fff]/}).waitFor();
 await page.locator('#language').click();
 await line.filter({hasText:'First time here'}).waitFor();
 assert.equal(await page.evaluate(()=>localStorage.getItem('wj.lang')),'en');
 assert.equal(await page.locator('#guide-schedule time').count(),5);
 assert.match(await page.locator('#name').innerText(),/Mei/);
 await page.locator('.npc-picker button').last().click();
 const form=page.locator('.npc-author-dialog');
 await form.getByText('Check route',{exact:true}).click();
 assert.match(await form.locator('[data-n=status]').innerText(),/10:00/);
 assert.deepEqual(errors,[]);
 console.log('PASS file Studio on mobile viewport, offline model, schedule, active bilingual replies and route check');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{await exercise(browser,process.argv[2]||'portable');}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
