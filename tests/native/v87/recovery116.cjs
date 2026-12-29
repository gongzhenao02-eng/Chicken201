// Run via desk114.py. Inject one failed request at each real generated entry.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.argv[2];
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage','--mute-audio','--enable-unsafe-swiftshader']});
 try{
  const ctx=await b.newContext({serviceWorkers:'block'});
  const p=await ctx.newPage(),failed=[],errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  for(const url of ['hub/daily116.js','hub/daily116.css','native/run116.mjs'])
   await p.route(base+'/'+url,r=>{failed.push(url);return r.abort('failed')},{times:1});
  await p.goto(base+'/hub/index.html?lang=en#home');
  await p.waitForSelector('.td-slot');await p.click('[data-custom116]');
  await p.waitForSelector('dialog.pref116[open] [data-pin=plans]');
  await p.keyboard.press('Escape');await p.click('.td-slot');await p.waitForSelector('.rm-start');
  await p.goto(base+'/native/?lang=en&album=1');
  if(await p.locator('.welcome112 [data-lang=en]').isVisible())await p.click('.welcome112 [data-lang=en]');
  const reload=p.locator('#head button');
  await reload.waitFor();
  assert.equal(await p.locator('#head a').getAttribute('href'),'../hub/index.html?lang=en#home');
  await reload.click();await p.waitForURL(/modules=raw/);
  if(await p.locator('.welcome112 [data-lang=en]').isVisible())await p.click('.welcome112 [data-lang=en]');
  await p.waitForSelector('dialog[open] article');
  assert(new URL(p.url()).searchParams.get('album')==='1');
  assert(await p.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('/native/main.mjs'))));
  assert.equal(new Set(failed).size,3);assert.deepEqual(errors,[]);
  console.log('PASS failed daily JS and CSS recovered through individual files, failed optimized native entry retried raw modules and kept album intent.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
