const {chromium}=require("playwright");
const assert=require("node:assert/strict");
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
try {
const page=await b.newPage({viewport:{width:1280,height:720},locale:"en-US",serviceWorkers:'block'});
page.setDefaultTimeout(75000);
page.on('pageerror',e=>console.error(e.message));
await page.addInitScript(()=>localStorage.setItem('wj.lang','en'));
await page.goto(process.env.DKU_ORIGIN||process.argv[2]||'http://127.0.0.1:8105/',{waitUntil:'domcontentloaded'});
await page.waitForURL('**/native/');
    if(await page.locator('.welcome112 [data-lang=en]').count())await page.locator('.welcome112 [data-lang=en]').click();
await page.waitForSelector('#tablet.raised');
await page.waitForFunction(()=>document.querySelector('#world').width>320);
const handle=await page.locator('#world').elementHandle();
console.log('PASS combined root opened tablet');
await page.locator('[data-launch=guides]').click();
await page.getByRole('button',{name:'Find guide',exact:true}).click();
await page.locator('#os-wake').waitFor();
await page.waitForTimeout(1800);
await page.keyboard.down('w');await page.waitForTimeout(700);await page.keyboard.up('w');
await page.keyboard.press('Escape');
await page.waitForSelector('#tablet.raised');
assert(await handle.evaluate(n=>n===document.querySelector('#world')));
console.log('PASS find guide returns to walk mode and preserves the same world canvas through reopen');
await page.locator('[data-launch=journal]').click();
await page.getByRole('button',{name:'Live campus',exact:true}).click();
const frame=page.frameLocator('.os-content iframe:not([inert])');
await frame.locator('#page').waitFor();
await page.waitForTimeout(1500);
console.log('Journal', (await frame.locator('#page').innerText()).slice(0,160));
assert((await frame.locator('#page').innerText()).length>20);
console.log('PASS live journal and same-origin guest');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
