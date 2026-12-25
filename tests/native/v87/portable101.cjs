// Offline Chromium smoke. Use the outer index, no dev server or game hooks.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const b=await chromium.launch({headless:true,executablePath:process.env.CHROME,
    args:['--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
  const errors=[];
  try{
    const ctx=await b.newContext({offline:true,viewport:{width:800,height:560},locale:'zh-CN'});
    const p=await ctx.newPage();
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400));});
    p.setDefaultTimeout(90000);
    await p.addInitScript(()=>localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:true,quality:'low',mode:'neutral'})));
    await p.goto(pathToFileURL(path.resolve(process.argv[2],'index.html')).href);
    await p.locator('button[data-lang]').first().click();
    await p.locator('[data-semantic=dorm101]').first().click();
    for(const a of 'ABCDEGHF'){
      assert.equal(await p.locator('#r101 [data-dorm=enter]').count(),8);
      await p.locator('[data-dorm=enter][data-hall='+a+']').click();
      await p.waitForFunction(a=>{
        const hud=document.querySelector('#r101-hud:not([hidden])');
        return document.querySelector('#world')?.width>310&&!document.querySelector('dialog[open]')&&
          (a==='F'?!hud:hud?.querySelector('[data-dorm=menu]')?.textContent.endsWith('/   '+a));
      },a);
      console.log('Entered',a);
      if(a==='F')break;
      await p.locator('#world').focus();
      await p.keyboard.press('KeyM');
      await p.locator('#r101 [data-dorm=outside]').waitFor();
    }
    await p.waitForFunction(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')||'{}').scene==='gallery-15f');
    assert.deepEqual(errors,[]);
    console.log('PASS offline WebGL, quick entry, M and 8 halls, persisted F');
  }finally{if(errors.length)console.error(errors.slice(0,5));await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
