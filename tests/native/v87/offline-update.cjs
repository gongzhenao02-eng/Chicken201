// Chromium treats subdomains of localhost as secure. They exercise the
// production worker policy without contacting a public host or CDN.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {createServer}=require('node:http'),{once}=require('node:events');
const {readFileSync}=require('node:fs'),{createHash}=require('node:crypto');
const hash=value=>createHash('sha256').update(value).digest('hex');
const client=readFileSync('dku-online/native/public-assets.mjs');
const worker=readFileSync('tools/native/worker87.js','utf8');
const page='<!doctype html><link rel="icon" href="data:,"><title>S01</title>';
let revision='A',hold=false,corrupt=false;
const held=new Set();
const server=createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(req.url==='/native/sw.js'){
    const files={'index.html':hash(page),'public-assets.mjs':hash(client),'pack/version.txt':hash(revision)};
    res.setHeader('Content-Type','text/javascript');
    return res.end('const revision="'+revision+'", files='+JSON.stringify(files)+';\n'+worker);
  }
  if(req.url==='/native/public-assets.mjs'){
    res.setHeader('Content-Type','text/javascript');return res.end(client);
  }
  if(req.url==='/native/pack/version.txt'){
    if(hold)return held.add(res);
    return res.end(corrupt?'damaged':revision);
  }
  res.setHeader('Content-Type','text/html');res.end(page);
});
const prepare=p=>p.evaluate(async()=>{
  const {prepareOffline}=await import('./public-assets.mjs');
  let timer;
  try{
    return await Promise.race([prepareOffline(),new Promise((_,fail)=>{
      timer=setTimeout(()=>fail(Error('offline probe stalled')),8000);
    })]);
  }finally{clearTimeout(timer);}
});
const version=p=>p.evaluate(async()=>(await fetch('pack/version.txt',{cache:'no-store'})).text());
const revisions=p=>p.evaluate(async()=>(await caches.keys()).filter(k=>k.startsWith('dku-native:'))
  .map(k=>k.split(':').at(-1)).sort());

(async()=>{
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-proxy-server']});
  try{
    const ctx=await browser.newContext();
    ctx.setDefaultTimeout(12000);
    const root=host=>'http://'+host+':'+server.address().port;
    const site=root('campus.localhost');
    const p=await ctx.newPage(),monitor=await ctx.newPage();
    await monitor.goto(site+'/outside-scope');
    await p.goto(site+'/native/');
    assert.equal(await prepare(p),true);
    await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
    assert.equal(await version(p),'A');
    for(const tab of [p,monitor])await tab.evaluate(async()=>{
      window.campusReg=await navigator.serviceWorker.getRegistration('/native/');
    });

    // Force a network navigation while p keeps A alive. The new tab can see
    // A's registration even though A does not control its initial document.
    const reload=await ctx.newPage(),dev=await ctx.newCDPSession(reload);
    await dev.send('Network.enable');
    await dev.send('Network.setBypassServiceWorker',{bypass:true});
    await reload.goto(site+'/native/');
    await dev.send('Network.setBypassServiceWorker',{bypass:false});
    assert.equal(await reload.evaluate(()=>!!navigator.serviceWorker.controller),false);
    revision='B';hold=true;
    assert.equal(await prepare(reload),false,'online revisit must discover B');
    await reload.close();
    await p.waitForFunction(()=>window.campusReg.installing?.state==='installing');
    assert.equal(await prepare(p),false,'A must not confirm an installation in progress');
    hold=false;for(const response of held)response.end(revision);
    await p.waitForFunction(()=>window.campusReg.waiting?.state==='installed');
    assert.equal(await prepare(p),false,'A must not confirm a waiting B');
    assert.deepEqual(await revisions(p),['A','B']);
    await ctx.setOffline(true);
    assert.equal(await version(p),'A','the current session keeps its old cache');
    await ctx.setOffline(false);
    await p.close();
    await monitor.waitForFunction(()=>{
      const r=window.campusReg;
      return r.active?.state==='activated'&&!r.waiting&&!r.installing;
    });
    const next=await ctx.newPage();
    await next.goto(site+'/native/');
    assert.equal(await prepare(next),true);
    assert.equal(await version(next),'B');
    assert.deepEqual(await revisions(next),['B']);

    // Invalid replacement bytes must leave B intact and never confirm C.
    revision='C';corrupt=true;
    assert.equal(await prepare(next),false,'broken update');
    await monitor.waitForFunction(()=>!window.campusReg.installing&&!window.campusReg.waiting);
    assert.deepEqual(await revisions(next),['B']);
    assert.equal(await version(next),'B');

    const retry=await ctx.newPage();
    await retry.goto(root('first.localhost')+'/native/');
    assert.equal(await prepare(retry),false,'first install failed');
    assert.deepEqual(await revisions(retry),[]);
    corrupt=false;
    assert.equal(await prepare(retry),true,'first install retry');
    const local=await ctx.newPage();
    await local.goto(root('127.0.0.1')+'/native/');
    assert.equal(await prepare(local),true);
    revision='D';
    assert.equal(await prepare(local),true,'local replacement activates with its tab open');
    assert.deepEqual(await revisions(local),['D']);
    console.log('PASS local fixture: production update, offline fallback, activation, failed install, retry and loopback');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{
  server.closeAllConnections();server.close();
});
