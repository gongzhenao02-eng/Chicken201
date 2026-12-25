const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({offline:true,locale:'en-US',viewport:{width:1280,height:800},reducedMotion:'reduce'});
  p.setDefaultTimeout(45000);
  const errors=[];
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))});
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
  p.on('requestfailed',r=>errors.push('Failed '+r.url().slice(-95)));
  await p.goto(pathToFileURL(path.resolve(process.argv[2],'index.html')).href,{waitUntil:'domcontentloaded'});
  await p.locator('button[data-lang]').first().click();
  try{await p.waitForSelector('#tablet.raised');}
  catch(e){console.log(p.url(),(await p.locator('body').innerText()).slice(0,260));throw e;}
  console.log('Home ready');
  const frame=p.frameLocator('.os-content iframe:not([inert])');
  for(const [app,selector] of [['explore','.photo-cell img'],['projects','#prChat input'],['messages','.dm-panel'],['professors','#profResults .prof-row'],['events','#eventFeed .rn-tile'],['calendar','.cal-cell'],['profile','.profileHero'],['map','#pin-library']]){
   await p.locator('[data-launch='+app+']').first().click();
   await frame.locator(selector).first().waitFor();
   if(app==='explore')assert(await frame.locator(selector).first().evaluate(img=>img.decode().then(()=>img.naturalWidth>0)));
   console.log('PASS',app);
   await p.locator('.home-indicator').click();
  }
  await p.locator('[data-launch=guides]').click();
  await p.locator('.director-timetable').waitFor();
  console.log('PASS guides');
  await p.locator('.home-indicator').click();
  await p.locator('[data-launch=settings]').click();
  await p.locator('.preferences .app-list button').first().waitFor();
  console.log('PASS settings');
  assert.deepEqual(errors,[]);
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
