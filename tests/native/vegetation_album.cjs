// Browser-side V38 vegetation review. Run against a local unpacked Web build.
const {chromium}=require('playwright');
const fs=require('node:fs');
const out=process.argv[2];
if(!out||!process.env.NATIVE_BASE)throw Error('output and NATIVE_BASE required');
fs.mkdirSync(out,{recursive:true});

(async()=>{
  const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
  page.setDefaultTimeout(120000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.NATIVE_BASE+'native/?album=1');
  await page.locator('.wj-gate[open]').waitFor();
  await page.locator('[data-lang=zh]').click();
  await page.getByRole('button',{name:'游客进入'}).click();
  await page.waitForFunction(()=>document.querySelector('#head').textContent.includes('离线包已校验'));
  await page.locator('#world').focus();
  await page.keyboard.press('KeyO');
  await page.locator('#lookouts:not([hidden])').waitFor();
  const canvas=page.locator('#world');
  async function capture(index,name){
    while(Number((await page.locator('.shoreKicker b').textContent()).split('/')[0].trim())!==index)
      await page.locator('[data-view=next]').click();
    await page.waitForTimeout(1600);
    await canvas.screenshot({path:out+'/'+name+'.png'});
  }
  await capture(2,'V38-Waterside-Vegetation');
  await capture(4,'V38-Academic-Vegetation');
  await capture(6,'V38-Observatory-Vegetation');
  await capture(16,'V38-Residence-Vegetation');
  if(errors.length)throw Error(errors.join('\n'));
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
