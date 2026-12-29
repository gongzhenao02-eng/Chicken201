// Run with desk114.py and the packaged JAR. Exercise the real WebGL entry without
// mocking the module loader, network or scene. The album run never boots WebGL.
const {chromium}=require('playwright');
const path=require('node:path'),assert=require('node:assert/strict');
const base=process.argv[2];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader','--mute-audio','--disable-dev-shm-usage']});
 try{
  const p=await browser.newPage({viewport:{width:950,height:680},locale:'en-US'});
  const requests=[],errors=[];
  p.on('request',r=>requests.push(new URL(r.url()).pathname));
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)});
  p.on('console',m=>{if(m.type()==='error')console.log('browser',m.text().slice(0,230))});
  p.setDefaultTimeout(75000);
  const box=p.locator('.stream115 input');
  await p.goto(base+'/native/');
  await box.waitFor();await box.check();
  await p.reload();await box.waitFor();assert(await box.isChecked());
  for(const [width,height] of [[320,570],[375,840],[844,390],[950,680]]){
   await p.setViewportSize({width,height});
   await box.scrollIntoViewIfNeeded();
   assert(await box.evaluate(n=>n.getBoundingClientRect().left>=0&&n.getBoundingClientRect().right<=innerWidth&&n.getBoundingClientRect().bottom<=innerHeight+1));
  }
  assert(!requests.some(f=>/(main\.mjs|run116\.mjs|campus\.json|three\.module\.js|\.bin)$/.test(f)));
  await p.locator('.welcome112 [data-lang=en]').click();
  await p.locator('[data-semantic=start]').waitFor();
  assert(await p.evaluate(()=>document.documentElement.hasAttribute('data-stream115')));
  await p.locator('[data-semantic=start]').first().click();
  await p.waitForFunction(()=>document.querySelector('canvas#world')?.width>300&&!document.querySelector('#campusEntry[open],dialog[open][aria-labelledby=heading]'),null,{timeout:100000});
  await p.waitForTimeout(1500);
  const stats=await p.evaluate(async()=>({registrations:(await navigator.serviceWorker.getRegistrations()).length,
   caches:await caches.keys(),ready:document.querySelector('canvas#world').width,
   files:performance.getEntriesByType('resource').filter(r=>r.name.includes('pack/iris86-')).length}));
  assert.equal(stats.registrations,0);assert.deepEqual(stats.caches,[]);
  assert(stats.files>0&&stats.files<37);
  assert.equal(requests.filter(f=>f.endsWith('/pack/campus.json')).length,1);
  assert.deepEqual(errors,[]);console.log('PASS WebGL via HTTP with data saver, foreground regions only, index read once.',stats);
  await p.goto(base+'/native/');
  await box.uncheck();requests.length=0;
  await p.locator('.welcome112 [data-lang=zh]').click();await p.locator('[data-semantic=start]').waitFor();
  assert(!await p.evaluate(()=>document.documentElement.hasAttribute('data-stream115')));
  assert.equal(requests.filter(f=>f.endsWith('/pack/campus.json')).length,1);
  for(const name of [requests.some(f=>f.endsWith('/run116.mjs'))?'lens116.mjs':'view.mjs','three.module.js'])assert.equal(requests.filter(f=>f.endsWith('/'+name)).length,1,name);
  assert.deepEqual(errors,[]);
  console.log('PASS toggling back to normal, view and Three.js preloaded exactly once after entry.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
