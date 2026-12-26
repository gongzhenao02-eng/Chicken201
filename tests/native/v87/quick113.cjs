// Test the self-contained edition from file: and reject external assets.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const src=path.resolve(process.argv[2]||'build/native/release/DKU-V113-Quick-Play.html');
const campus=require('../../../dku-online/native/pack/campus.json');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{
 const p=await browser.newPage({offline:true,locale:'zh-CN',viewport:{width:360,height:820},reducedMotion:'reduce'});
 const issues=[],url=pathToFileURL(src).href;
 p.setDefaultTimeout(16000);
 p.on('pageerror',e=>issues.push(e.message));
 p.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('data:'))issues.push(r.url().slice(0,135));});
 await p.goto(url);
 await p.click('#trail');
 assert.equal(await p.locator('#roll button').count(),0);await p.click('#returned');
 for(let i=0;i<20;i++){
   if(i===10)await p.click('#lang');
   const id=Number((await p.textContent('#caption')).slice(-2));
   assert.ok(id>0&&id<=20);
   const title=campus.lookouts[id-1].title[Number(i>=10)];
   await p.locator('#frame').evaluate(img=>img.decode());
   await p.locator('#choices button').filter({hasText:new RegExp('^[0-9]{2}'+title+'$')}).first().click();
   assert.equal(await p.textContent('#caption'),title);
   if(i<19)await p.keyboard.press('Enter');
 }
 assert.match(await p.textContent('#total'),/20 \/ 20.*20 pts/);
 await p.reload();await p.waitForSelector('#bonus');
 await p.click('#trail');assert.equal(await p.locator('#roll button').count(),20);
 await p.locator('#roll button').first().click();await p.locator('#large').evaluate(img=>img.decode());
 assert.equal(await p.textContent('#locationName'),'South Gate');
 assert.ok(await p.locator('#album').evaluate(d=>d.scrollWidth<=d.clientWidth+1));
 await p.setViewportSize({width:1210,height:940});await p.click('#returned');
 await p.click('#lang');await p.click('#trail');
 assert.equal(await p.textContent('#albumName'),'我的相册  ·  20 / 20');
 if(process.env.DKU_SCREENSHOTS)await p.screenshot({path:path.join(process.env.DKU_SCREENSHOTS,'album.jpg'),quality:88});
 await p.keyboard.press('Escape');await p.waitForSelector('#album',{state:'hidden'});
 for(let i=0;i<4;i++){
   await p.selectOption('#afterSelect',String(i));
   await p.locator('#after').evaluate(img=>img.decode());
 }
 assert.deepEqual(issues,[]);
 console.log('PASS offline single file: 24 pictures, perfect 20/20, mobile album and review, English, Chinese, reload, season slider and no external requests.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
