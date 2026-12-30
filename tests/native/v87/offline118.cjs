// Start on a lightweight, local static page so the HTTP cache and the
// in-memory 3D scene cannot supply responses on the offline half of this test.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=new URL(process.argv[2]||'http://127.0.0.1:8200');
assert(['127.0.0.1','localhost','[::1]'].includes(base.hostname));
const origin=new URL('/native/',base);
(async()=>{
 // Optional third argument is an unpacked Web release. A page-only
 // offline switch can leave the worker connected to its local server.
 // Own the launcher in this mode and stop it before any offline fetch.
 const root=process.argv[3];
 let child;
 const {once}=require('node:events');
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
  args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']});
 try{
  if(root){
    assert.equal(base.hostname,'127.0.0.1');
    assert(Number(base.port)>=1024);
    child=require('node:child_process').fork(require('node:path').resolve(root,'Start-DKU.cjs'),[],{
      silent:true,windowsHide:true,env:{...process.env,DKU_PORT:base.port}});
    await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('Launcher failed')})]);
  }
  const ctx=await browser.newContext({locale:'en-US'}),page=await ctx.newPage();
  const errors=[];
  page.setDefaultTimeout(125000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(new URL('finder113.html',origin).href,{waitUntil:'domcontentloaded'});
  const count=await page.evaluate(async()=>{
    const r=await navigator.serviceWorker.register('sw.js');
    const state=r.installing||r.waiting||r.active;
    await new Promise((resolve,reject)=>{
      const handle=setTimeout(()=>reject(Error('Worker activation timeout')),245000);
      function listen(){
        if(state.state==='activated'){clearTimeout(handle);resolve();}
        if(state.state==='redundant'){clearTimeout(handle);reject(Error('Installation failed'));}
      }
      state.addEventListener('statechange',listen);listen();
    });
    const {port1,port2}=new MessageChannel();
    const ok=await new Promise(resolve=>{port1.onmessage=e=>resolve(e.data);state.postMessage('check',[port2]);});
    if(!ok)throw Error('Missing install entries');
    const names=(await caches.keys()).filter(n=>n.startsWith('dku-native:'));
    if(names.length!==1)throw Error('Unexpected active revision count');
    const db=await caches.open(names[0]),keys=await db.keys();
    if(keys.some(k=>k.url.includes('/api/')))throw Error('Dynamic URL cached');
    return keys.length;
  });
  const resources=require('../../../build/native/static.json').files;
  assert.equal(count,Object.keys(resources).length);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  console.log('PASS complete install',count,'resources, excluded API');
  if(child){
    const closed=once(child,'exit');
    child.kill();
    await closed;
    child=null;
    await assert.rejects(fetch(origin), e=>e.cause?.code==='ECONNREFUSED');
    console.log('PASS local host stopped before offline verification');
  }
  await ctx.setOffline(true);
  const files=['score118/day.mp3','score118/pages.mp3','score118/lake.mp3','score118/laps.mp3','score118/stars.mp3','pack/carefree.wav','pack/dream-culture.wav'];
  // Rapid zone changes may cancel a pending media read. Exercise the
  // actual indoor and outdoor tracks after shutting down the origin.
  for(const name of 'court grass hall indoor key pages path rain sports stone turf water wood board122 scooter122 bike122'.split(' ')){
    files.push('pack/pond-'+name+'.wav');
  }
  for(const rel of files){
    const info=await page.evaluate(async rel=>{
      // A short request, a suffix, and one invalid position.
      const read=async range=>fetch(rel,{headers:{Range:range},cache:'no-store'});
      const full=await fetch(rel,{cache:'no-store'});
      if(!full.ok)throw Error('Full audio unavailable '+rel);
      const data=new Uint8Array(await full.arrayBuffer()),n=data.length;
      for(const [field,start,end] of [['bytes=1400-1549',1400,1549],['bytes=-604',n-604,n-1]]){
        const part=await read(field);
        const bytes=new Uint8Array(await part.arrayBuffer());
        if(part.status!==206||part.headers.get('content-range')!=='bytes '+start+'-'+end+'/'+n||
          bytes.length!==end-start+1||!bytes.every((x,i)=>x===data[start+i]))throw Error('Content range '+rel+' '+field);
      }
      const bad=await read('bytes='+n+'-');
      if(bad.status!==416||bad.headers.get('content-range')!=='bytes */'+n)throw Error('Missing end range');
      if(rel.startsWith('pack/pond-')){
        const offline=new OfflineAudioContext(1,1,44100);
        const decoded=await offline.decodeAudioData(data.buffer.slice(0));
        if(!(decoded.duration>0&&decoded.numberOfChannels>0))throw Error('Silent decode failure '+rel);
      }
      const checksum=await crypto.subtle.digest('SHA-256',data);
      return [...new Uint8Array(checksum)].map(b=>b.toString(16).padStart(2,'0')).join('');
    },rel);
    assert.equal(info,resources[rel]);
    console.log('PASS offline digest + 206×2 + 416',rel);
  }
  await page.goto(new URL('index.html?lang=en&album=1',origin).href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.CampusLocale?.contentLocale?.()==='en'&&document.querySelector('dialog[open] article')?.innerText.length>20);
  assert.deepEqual(errors,[]);
  console.log('PASS cold offline navigation and application module graph.');
 }finally{if(child)child.kill();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
