// Simulate a deployment using a local copy of the actual, generated manifest.
// No sign-in, external requests or changes to the generated files are needed.
const {chromium}=require('playwright'),fs=require('node:fs'),http=require('node:http');
const assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../../..');
const worker=fs.readFileSync(path.join(root,'build/native/worker116.js'),'utf8');
const [header,...body]=worker.split('\n');
const files=JSON.parse(header.split(',files=')[1].slice(0,-1));
const original=fs.readFileSync(path.join(root,'dku-online/hub/index.html'));
const next=Buffer.from(original.toString().replace('<body>','<body data-rollout="new">'));
let version=1,corrupt=false,visits=0,holdCatalog;
const nextManifest={...files,'index.html':[crypto.createHash('sha256').update(next).digest('hex'),next.length]};
const server=http.createServer((req,res)=>{
 const target=new URL(req.url,'http://localhost').pathname;
 if(target==='/hub/worker116.js'){
  res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-cache'});
  return res.end(version===1?worker:'const revision="rollout-'+version+'",files='+JSON.stringify(nextManifest)+';\n'+body.join('\n'));
 }
 if(target==='/wait'){res.writeHead(200,{'Content-Type':'text/html'});return res.end('<title>Waiting</title>');}
 const expected=target.startsWith('/hub/')?target.slice(5):'..'+target;
 if(!Object.hasOwn(files,expected)){res.writeHead(404);return res.end();}
 const mime={'.js':'application/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'};
 res.writeHead(200,{'Content-Type':mime[path.extname(target)],'Cache-Control':'no-cache'});
 if(target==='/hub/index.html'&&version>1)return res.end(corrupt?'wrong release':next);
 const data=fs.readFileSync(target.startsWith('/hub/finder113.')?
  path.join(root,'build/native/desk-quiz',path.basename(target)):path.join(root,'dku-online',target.slice(1)));
 if(target==='/hub/catalog.js'){
  visits++;
  if(holdCatalog){
   const paused=holdCatalog;holdCatalog=null;
   return paused({cookie:req.headers.cookie,send:(bytes=data)=>res.end(bytes)});
  }
 }
 res.end(data);
});
function pauseCatalog(){
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('Expected a catalog download')),10000);
  holdCatalog=reply=>{clearTimeout(timer);resolve(reply);};
 });
}
// Await the boolean itself. Some Playwright versions accept a pending
// Promise as a truthy waitForFunction result, even if it resolves false.
async function until(page,check,arg){
 const end=Date.now()+15000;
 while(!await page.evaluate(check,arg)){
  if(Date.now()>=end)throw Error('Timed out waiting for '+check);
  await new Promise(resolve=>setTimeout(resolve,25));
 }
}
async function removal(browser,base){
 const ctx=await browser.newContext(),a=await ctx.newPage();
 ctx.setDefaultTimeout(15000);
 const home=base+'/hub/index.html?lang=en#home',prefix='dku-desk-public:'+base+'/hub/:';
 const status=value=>a.waitForFunction(v=>document.querySelector('.of-meter b')?.textContent.includes(v),value);
 const open=async()=>{await a.click('[data-offline116]');await status('Not saved');};
 const save=async()=>{await a.click('[data-install]');await status('Ready ·');};
 const remove=async()=>{
  await a.click('[data-remove]');await a.click('[data-remove]');await status('Public files removed');
  await a.keyboard.press('Escape');
 };
 await ctx.addCookies([{url:base,name:'guest',value:'synthetic'}]);
 await a.goto(home);await open();
 const keep=['unrelated','dku-native:'+base+'/native/:r','dku-desk-public:'+base+'/other/hub/:r'];
 const agenda=JSON.stringify([{id:'1',title:'Study',starts_at:'2027-01-07T10:00'}]);
 await a.evaluate(async({keys,agenda})=>{
  for(const key of keys)await(await caches.open(key)).put('index.html',new Response(key));
  localStorage.setItem('dku.agenda15.guest',agenda);
  localStorage.setItem('dku.hub.trails.v1.guest.test','{"note":"keep"}');
 },{keys:keep,agenda});
 await save();
 const name=await a.evaluate(async p=>(await caches.keys()).find(k=>k.startsWith(p)),prefix);
 assert.ok(name);
 const b=await ctx.newPage();await b.goto(home);await b.waitForSelector('[data-offline116]');
 await b.evaluate(()=>{window.old=navigator.serviceWorker.controller;});
 const miss=()=>b.evaluate(async key=>{
  if(!await(await caches.open(key)).delete('catalog.js'))throw Error('No cached catalog');
  window.response=fetch('catalog.js',{cache:'no-store'}).then(r=>r.text());
 },name);
 const untouched=async()=>{
  const state=await b.evaluate(async()=>{
   const keys=await caches.keys();
   return [keys,await Promise.all(keys.map(async cacheName=>(await caches.match('index.html',{cacheName}))?.text())),
    localStorage.getItem('dku.agenda15.guest'),localStorage.getItem('dku.hub.trails.v1.guest.test'),
    (await navigator.serviceWorker.getRegistrations()).length];
  });
  assert.deepEqual(state,[keep,keep,agenda,'{"note":"keep"}',0]);
 };
 const pending=pauseCatalog();await miss();const slow=await pending;
 assert.equal(slow.cookie,undefined);
 await remove();await untouched();
 const count=await b.evaluate(()=>new Promise((resolve,reject)=>{
  if(!window.old||old!==navigator.serviceWorker.controller)throw Error('Expected the old controller');
  const {port1,port2}=new MessageChannel();
  const timer=setTimeout(()=>reject(Error('Missing inspection reply')),4000);
  port1.onmessage=e=>{clearTimeout(timer);port1.close();resolve(e.data.count);};
  old.postMessage('inspect-desk',[port2]);
 }));
 assert.equal(count,0);await untouched();
 assert.equal(await b.evaluate(()=>fetch('index.html',{cache:'no-store'}).then(r=>r.text())),original.toString());
 slow.send();assert(await b.evaluate(()=>window.response.then(text=>!!text)));
 await untouched();
 const fresh=await ctx.newPage(),cdp=await ctx.newCDPSession(fresh);
 await cdp.send('Network.enable');await cdp.send('Network.clearBrowserCache');await ctx.setOffline(true);
 await assert.rejects(fresh.goto(home),/ERR_INTERNET_DISCONNECTED|ERR_FAILED/);
 await ctx.setOffline(false);
 console.log('PASS removal followed by late inspection, ordinary GET and delayed repair. Other scopes and guest data retained.');

 await open();
 const bad=pauseCatalog();await a.click('[data-install]');const retry=await bad;
 assert.equal(retry.cookie,undefined);retry.send('corrupt');await status('Save incomplete');
 assert(!await a.evaluate(key=>caches.match('catalog.js',{cacheName:key}).then(Boolean),name));
 await save();
 const saved=await a.evaluate(async key=>(await(await caches.open(key)).keys()).map(r=>new URL(r.url).pathname).sort(),name);
 assert.deepEqual(saved,Object.keys(files).map(file=>new URL(file,home).pathname).sort());
 await ctx.setOffline(true);await fresh.goto(home);await fresh.waitForSelector('.td-slot');
 await ctx.setOffline(false);await fresh.close();
 console.log('PASS explicit re-save with a retained controller rejected corrupt content, restored the public set and reopened offline.');

 // Delay a real CacheStorage.open after has() succeeded. The removal must
 // wait for this open, without waiting for any network response.
 const sw=ctx.serviceWorkers().find(w=>w.url()===base+'/hub/worker116.js');
 await sw.evaluate(()=>{
  const original=caches.open.bind(caches);
  const gate=new Promise(done=>{self.resumeOpen=done;});
  caches.open=async key=>{await gate;return original(key);};
 });
 await miss();
 await until(a,async p=>(await navigator.locks.query()).held.some(l=>l.name===p),prefix);
 await a.click('[data-remove]');await a.click('[data-remove]');
 await until(a,async p=>(await navigator.locks.query()).pending.some(l=>l.name===p),prefix);
 await sw.evaluate(()=>self.resumeOpen());await status('Public files removed');
 await b.evaluate(()=>window.response);await untouched();
 console.log('PASS scope lock covers the cache existence check and open while another tab removes files.');

 // A registration can also keep a waiting worker through unregister/register.
 await a.keyboard.press('Escape');await open();await save();
 version=4;
 await a.click('[data-install]');await status('Update ready');
 await remove();await untouched();await open();
 await a.click('[data-install]');await status('Update ready');
 assert.deepEqual(await a.evaluate(()=>caches.keys()),[...keep,prefix+'rollout-4']);
 // A closed tab does not imply synchronous browser activation. Observe
 // from outside the Hub scope so the observer cannot hold the old version.
 const nextTab=await ctx.newPage();await nextTab.goto(base+'/wait');
 await ctx.setOffline(true);await a.close();await b.close();
 await until(nextTab,async()=>{
  const r=await navigator.serviceWorker.getRegistration('/hub/');
  return r?.active?.state==='activated'&&!r.waiting&&!r.installing;
 });
 await nextTab.goto(home);await nextTab.waitForSelector('body[data-rollout=new] .td-slot');
 console.log('PASS re-save restored the waiting revision and it opened offline after the old tabs closed.');
 await ctx.close();
 version=1;
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{
  const base='http://127.0.0.1:'+server.address().port;
  await removal(browser,base);
  const ctx=await browser.newContext(),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/hub/index.html?lang=en#home');await p.click('[data-offline116]');
  const message=async value=>p.waitForFunction(v=>document.querySelector('.of-meter b')?.textContent.includes(v),value);
  const install=async label=>{await p.click('[data-install]');await message(label)};
  await message('Not saved');await install('Ready ·');
  await p.waitForFunction(()=>navigator.serviceWorker.controller!=null);
  const originalKeys=await p.evaluate(()=>caches.keys());
  assert.equal(originalKeys.length,1);
  const pathName='catalog.js';
  await p.evaluate(async k=>await(await caches.open((await caches.keys())[0])).delete(k),pathName);
  const before=visits;
  assert(await p.evaluate(async k=>(await fetch(k)).ok,pathName));
  assert.equal(visits,before+1);
  assert(await p.evaluate(async k=>!!(await caches.match(k)),pathName));
  console.log('PASS missing module repaired using the active digest.');
  version=2;corrupt=true;await install('Save incomplete');
  assert.deepEqual(await p.evaluate(()=>caches.keys()),originalKeys);
  assert(!await p.evaluate(async()=> (await (await fetch('index.html')).text()).includes('data-rollout')));
  console.log('PASS invalid update rolled back, original cache preserved.');
  version=3;corrupt=false;await install('Update ready');
  assert.equal((await p.evaluate(()=>caches.keys())).length,2);
  assert(!await p.evaluate(async()=> (await (await fetch('index.html')).text()).includes('data-rollout')));
  const observer=await ctx.newPage();await observer.goto(base+'/wait');
  await p.close();
  await until(observer,async()=>{
    const keys=await caches.keys();
    return keys.length===1&&keys[0].endsWith('rollout-3');
  });
  await ctx.setOffline(true);
  await observer.goto(base+'/hub/index.html?lang=zh#home');
  await observer.waitForSelector('body[data-rollout=new] .td-slot');
  assert.deepEqual(errors,[]);
  console.log('PASS open tab stayed on previous version, new revision activated after close, offline Chinese page read from updated copy.');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
