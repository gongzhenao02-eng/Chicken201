// Run through desk114.py. Only the tablet container is a fixture. The
// Journal, its locale script, visitor state, API and CSP come from the JAR.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try {
  const p=await browser.newPage({locale:'en-US',serviceWorkers:'block'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(18000);
  for (const [outer,explicit,expected] of [['en','','en'],['zh','','zh'],['zh','en','en']]) {
   await p.goto(base+'/native/');
   await p.evaluate(({outer,explicit})=>{
    document.documentElement.dataset.language=outer;
    const shell=document.createElement('section');shell.id='tablet';
    const host=document.createElement('div');host.className='os-content';
    const frame=document.createElement('iframe');frame.width=990;frame.height=660;
    frame.src='/index.html?app=journal'+(explicit?'&lang='+explicit:'')+'#today';
    host.append(frame);shell.append(host);document.body.replaceChildren(shell);
   },{outer,explicit});
   const f=p.frameLocator('iframe');
   await f.locator('#page').waitFor();
   await f.locator('#page').evaluate(n=>n.ownerDocument.fonts.ready.then(()=>true));
   await p.waitForFunction(()=>document.querySelector('iframe').contentDocument.querySelector('#page')?.innerText.trim().length>30);
   assert.equal(await f.locator('.welcome112[open]').count(),0);
   assert.equal(await f.locator('html').getAttribute('data-language'),expected);
   assert.equal(await f.locator('html').evaluate(n=>n.ownerDocument.location.hash),'#today');
   console.log('PASS embedded journal',outer,'explicit',explicit||'none','result',expected,'retained deep link, no second prompt.');
  }
  await p.goto(base+'/index.html?app=journal#today');
  await p.locator('.welcome112[open]').waitFor();
  await p.locator('.welcome112 [data-lang=zh]').click();
  await p.locator('#page').waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS independent Journal still asks for language and opens normally.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
