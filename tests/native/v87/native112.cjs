const {chromium}=require('playwright');
const path=require('node:path'), assert=require('node:assert/strict');
const entry=path.resolve(process.argv[2]||'portable','index.html')+'?menu=classic';
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--enable-unsafe-swiftshader','--mute-audio','--disable-dev-shm-usage']});
try {
 const errors=[];
 const p=await browser.newPage({viewport:{width:934,height:690},locale:'zh-CN',offline:true});
 p.on('pageerror',e=>errors.push(e.stack.slice(0,220)));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,190));});
 p.setDefaultTimeout(30000);
 await p.goto('file://'+entry);
 const gate=p.locator('dialog.welcome112[open]');
 await gate.waitFor();await p.locator('.more112').click();await p.locator('button[data-lang=ko]').waitFor({state:'attached'});
 await p.keyboard.press('Escape');await gate.waitFor();
 await p.locator('button[data-lang=en]').click();
 const dlg=p.locator('dialog[open][aria-labelledby=heading]');
 await dlg.waitFor();
 const boot=dlg.locator('[data-semantic=start]');
 await boot.waitFor();
 const tabs=await p.locator('.campus-nav [data-dest]').evaluateAll(nodes=>nodes.map(el=>el.dataset.dest));
 const pages=await p.locator('[data-semantic]').evaluateAll(nodes=>nodes.map(el=>el.dataset.semantic).filter(Boolean));
 async function audit(i,lang){
  const words=await dlg.evaluate(n=>[...new Set(n.innerText.split('\n').concat([...n.querySelectorAll('[title],[aria-label],[placeholder]')].map(t=>t.title||t.getAttribute('aria-label')||t.placeholder)).filter(Boolean))]);
  const bad=lang==='en'?words.filter(x=>/\p{Script=Han}/u.test(x)):words.filter(x=>/\b[A-Za-z]{3,} [a-zA-Z]{2,}/.test(x)&&!/DKU On|Duke Kunshan|\p{Script=Han}/u.test(x));
  console.log(lang,i,words.length,'unmatched',bad.length,JSON.stringify(bad.slice(0,8)).slice(0,190));
  if(lang==='en')assert.equal(bad.length,0,'Han in '+i);
 }
 for (const lang of ['en','zh']){
  if(lang==='zh'){await p.locator('#language').click();await p.locator('button[data-lang=zh]').click();}
  for(const t of tabs){
    const tab=p.locator('.campus-nav [data-dest="'+t+'"]');
    if(!await tab.isVisible())continue;
    await tab.click();await p.waitForTimeout(120);await audit(t,lang);
  }
  for(const t of ['choose','moments','help','dorm101']){
   const back=p.locator('.campus-nav [data-dest=boot]');if(!await back.isVisible())break;
   await back.click();const btn=p.locator('[data-semantic="'+t+'"]').first();if(!await btn.isVisible())continue;
   await btn.click();await p.waitForTimeout(120);await audit(t,lang);
  }
  await p.locator('.campus-nav [data-dest=boot]').click();
 }
 await p.reload();await gate.waitFor();
 assert.equal(await gate.locator('[data-lang=zh]').getAttribute('aria-pressed'),'true');
 await gate.locator('[data-lang=en]').click();await boot.waitFor();
 assert.equal(await p.evaluate(()=>localStorage.getItem('wj.lang')),'en');assert.deepEqual(errors,[]);
 await p.goto('file://'+entry+'&lang=zh');
 await boot.waitFor();assert.equal(await gate.count(),0);
 assert.equal(await p.evaluate(()=>localStorage.getItem('wj.lang')),'zh');
 await p.locator('#language').click();await p.locator('button[data-lang=en]').click();
 await p.reload();await gate.waitFor();
 assert.equal(await gate.locator('[data-lang=en]').getAttribute('aria-pressed'),'true');
 console.log('PASS fresh install, repeat launch, extra languages and live toggle');
}finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,490));process.exitCode=1});
