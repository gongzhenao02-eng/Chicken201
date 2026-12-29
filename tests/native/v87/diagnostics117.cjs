// Exercise the shipped bundle, including keyboard activation, the visible
// Environment panel, and an actual local browser download.
const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const url=new URL(process.env.TABLET_URL||'http://127.0.0.1:8104/native/');
const k=require('../../../dku-online/native/pack/campus.json').meterScale;
url.searchParams.set('lang','en');
async function run(browser){
 const page=await browser.newPage({acceptDownloads:true,viewport:{width:980,height:660},serviceWorkers:'block'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(150000);
 const j={version:2,owner:'guest',scene:'residence-15a-102',x:0,y:-3.45*k,last:'door:undergraduate-student-residence-courtyard-i-east-1biof3v',
   avatar:'01-qinghe',lang:'en',sky:0,zoom:1,view:4,quiet:false,music:false,marker:'',progress:[],saved:[],seen:[],plans:[],stamps:[]};
 await page.addInitScript(j=>{
  localStorage.setItem('wj.lang','en');
  localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:true,quality:'dynamic',mode:'neutral',resolution:'auto'}));
  localStorage.setItem('dku.native.v2.guest',JSON.stringify(j));
 },j);
 try{
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  const en=page.locator('.welcome112 [data-lang=en]');
  await page.locator('.welcome112 [data-lang=en],#tablet.raised .put-away').first().waitFor();
  if(await en.isVisible())await en.click();
  await page.locator('#tablet.raised .put-away').click();
  await page.locator('#r101-hud:not([hidden])').waitFor();
  const overlay=page.locator('#renderStats85');
  assert(!await overlay.isVisible());
  assert(await page.evaluate(()=>!window.DKUPerformance&&!window.DKUProfile94));
  const world=page.locator('#world');await world.focus();
  await page.keyboard.press('Shift+P');await overlay.waitFor();
  assert.match(await overlay.textContent(),/P95.*P99.*CPU.*GPU/);
  await page.keyboard.press('Shift+P');await overlay.waitFor({state:'hidden'});
  await page.keyboard.press('Escape');
  await page.locator('#tablet.raised [data-launch=settings]:visible').first().click();
  await page.locator('.os-tabs').getByText('Environment',{exact:true}).click();
  const save=page.locator('[data-pref=timing117]');
  await save.waitFor();assert(await save.isEnabled());
  assert.equal(await page.locator('[data-pref=stats85]').getAttribute('aria-pressed'),'false');
  const download=page.waitForEvent('download');
  await save.click();const file=await download;
  assert.equal(file.suggestedFilename(),'DKU-Performance.json');
  const content=fs.readFileSync(await file.path(),'utf8');
  const r=JSON.parse(content),first=r.windows[0];
  assert(r.started&&!r.active&&r.frames>=2&&first.cpuMs.n>=2);
  assert(r.cadence&&r.stream&&r.spatial);
  assert(first.buffer[0]>0&&first.buffer[1]>0&&first.calls>0&&first.triangles>0);
  assert(!content.includes('01-qinghe')&&!content.includes('residence-15a-102')&&!content.includes('guest'));
  assert.deepEqual(errors,[]);
  console.log('PASS assembled Web app, restored indoor save, Shift+P, settings, JSON export, privacy',r.frames,first.buffer);
 }catch(e){
  console.error('Page errors',errors,'Visible controls',await page.locator('button:visible').allTextContents().then(a=>a.slice(0,16)).catch(()=>[]));
  throw e;
 }finally{await page.close();}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']});
 try{await run(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
