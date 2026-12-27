// Check the real offline manifest on a private, throwaway origin. No saved profile.
// node worker_update.cjs <before> <after> <output.json>
'use strict';
const { chromium }=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {once}=require('node:events');
const assert=require('node:assert/strict');

function release(folder) {
  const base=path.resolve(folder), worker=fs.readFileSync(path.join(base,'native','sw.js'),'utf8');
  const first=worker.split('\n')[0].trim();
  const files=JSON.parse(first.split(' files=')[1].slice(0,-1));
  const data=new Map();
  for(const [name,hash] of Object.entries(files)){
    const file=path.resolve(base,'native',name);
    assert(file.startsWith(base+path.sep) && /^[a-f0-9]{64}$/.test(hash));
    const url=new URL(name,'http://localhost/native/').pathname;
    assert(!data.has(url));data.set(url,{hash,file});
  }
  return {worker, revision:first.match(/revision="(\w+)"/)[1], data};
}
async function main() {
  const [before,after,out]=process.argv.slice(2);
  const a=release(before),b=release(after);
  assert.notEqual(a.revision,b.revision);
  const changed='/native/main.mjs', stable='/assets/dku-campus-geometry.glb';
  assert.notEqual(a.data.get(changed).hash,b.data.get(changed).hash);
  assert.equal(a.data.get(stable).hash,b.data.get(stable).hash);
  const rec=[],err=[];
  let current=a, offline=false, corrupt=false, phase;
  const server=http.createServer((req,res)=>{
    if(offline){req.socket.destroy();return}
    const p=new URL(req.url,'http://localhost').pathname;
    if(p==='/native/installer'){
      res.writeHead(200,{'Content-Type':'text/html'});
      return res.end('<title>Offline check</title><link rel="icon" href="data:,">');
    }
    if(p==='/native/sw.js'){
      res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-store'});
      return res.end(current.worker);
    }
    if(p==='/api/me'){
      res.writeHead(401,{'Cache-Control':'no-store'});return res.end();
    }
    const entry=current.data.get(p);
    if(!entry){res.writeHead(404);return res.end()}
    const tag='"'+entry.hash+'"';
    const bad=corrupt && p===changed;
    phase.requests++;
    if(p===stable)phase.unchanged++;
    if(p===changed)phase.changed++;
    if(req.headers['if-none-match']===tag&&!bad){
      phase.notModified++;
      res.writeHead(304,{'ETag':tag});return res.end();
    }
    const size=bad?7:fs.statSync(entry.file).size;
    phase.bytes+=size;
    const mime={'.mjs':'application/javascript','.js':'application/javascript','.html':'text/html','.json':'application/json'};
    res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream',
        'Cache-Control':'no-cache','ETag':tag,'Content-Length':size});
    if(bad)return res.end('missing');
    const src=fs.createReadStream(entry.file);
    res.on('close',()=>src.destroy());
    src.on('error',e=>res.destroy(e)).pipe(res);
  });
  let browser;
  try{
    server.listen(0,'127.0.0.1');await once(server,'listening');
    const base='http://127.0.0.1:'+server.address().port;
    browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--disable-gpu']});
    const ctx=await browser.newContext({serviceWorkers:'allow'}),page=await ctx.newPage();
    page.on('pageerror',e=>err.push(String(e)));
    await page.goto(base+'/native/installer');
    const install=async (mode,want)=>{
      phase={mode,requests:0,bytes:0,notModified:0,unchanged:0,changed:0};rec.push(phase);
      const info=await page.evaluate(async mode=>{
        const start=performance.now();
        const reg=await navigator.serviceWorker.register('sw.js?case='+mode,{updateViaCache:'none'});
        const worker=reg.installing||reg.waiting||reg.active;
        const state=await new Promise((resolve,reject)=>{
          const id=setTimeout(()=>reject(Error('install timeout '+mode)),140000);
          const check=()=>{
            if(!['activated','redundant'].includes(worker.state))return;
            clearTimeout(id);worker.removeEventListener('statechange',check);resolve(worker.state);
          };
          worker.addEventListener('statechange',check);check();
        });
        if(state==='activated')await navigator.serviceWorker.ready;
        const ms=performance.now()-start;
        const keys=await caches.keys();
        const live=keys.filter(s=>s.startsWith('dku-native:'));
        const cached=live.length===1?await (await caches.open(live[0])).keys():[];
        const urls=cached.map(e=>new URL(e.url).pathname).sort();
        return {state,ms,live,urls,staged:keys.filter(s=>s.startsWith('dku-entry:'))};
      },mode);
      Object.assign(phase,{ms:info.ms,state:info.state,files:info.urls.length});
      console.log(mode,Math.round(info.ms),'ms',info.state,info.urls.length,'verified URLs',phase.requests,'reads');
      assert.equal(info.state,corrupt?'redundant':'activated');
      assert.equal(info.live.length,1);assert(info.live[0].endsWith(want.revision));
      assert.deepEqual(info.staged,[]);
      assert.deepEqual(info.urls,[...want.data.keys()].sort());
    };
    const verify=async want=>{
      offline=true;
      try{
        const keys=['/native/index.html',changed,'/native/pack/campus.json','/native/pack/iris86-00.gz.bin'];
        const hashes=await page.evaluate(async keys=>{
          if(!navigator.serviceWorker.controller)throw Error('No active controller');
          const channel=new MessageChannel();
          const valid=await new Promise((resolve,reject)=>{
            const id=setTimeout(()=>reject(Error('check timeout')),12000);
            channel.port1.onmessage=e=>{clearTimeout(id);channel.port1.close();resolve(e.data)};
            navigator.serviceWorker.controller.postMessage('check',[channel.port2]);
          });
          if(!valid)throw Error('membership check failed');
          const result=[];
          for(const key of keys){
            const response=await fetch(key,{cache:'reload'});
            if(!response.ok)throw Error('offline status '+response.status);
            const hash=await crypto.subtle.digest('SHA-256',await response.arrayBuffer());
            result.push(Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join(''));
          }
          return result;
        },keys);
        assert.deepEqual(hashes,keys.map(k=>want.data.get(k).hash));
        phase.offline=keys;
      }finally{offline=false}
    };
    await page.evaluate(async ()=>{
      const url=new URL('./',location.href);
      const stage=await caches.open('dku-entry:'+url);
      await stage.put(new URL('pack/campus.json',url),new Response('bad stage'));
      localStorage.setItem('test-sentinel','unchanged');
    });
    await install('cold',a);
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    await verify(a);
    current=b;corrupt=true;
    await install('broken',a);
    assert(phase.changed>0);
    await verify(a);
    corrupt=false;await install('refresh',b);
    assert.equal(phase.unchanged,0);
    await verify(b);
    const state=await page.evaluate(async()=>{
      const status=(await fetch('/api/me')).status;
      const req=await fetch('pack/campus.json');
      return [localStorage.getItem('test-sentinel'),status,req.ok];
    });
    assert.deepEqual(state,['unchanged',401,true]);assert.equal(phase.notModified,1);
    assert.deepEqual(err,[]);
    fs.mkdirSync(path.dirname(out),{recursive:true});
    fs.writeFileSync(out,JSON.stringify({before:a.revision,after:b.revision,browser:browser.version(),rec},null,2));
    console.log('PASS damaged stage, failed new revision, active rollback, verified upgrade, revalidation, offline and storage');
  }finally{
    await browser?.close();server.closeAllConnections();server.close();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
