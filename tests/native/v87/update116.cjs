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
let version=1,corrupt=false,visits=0;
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
 if(target==='/hub/catalog.js')visits++;
 res.end(fs.readFileSync(target.startsWith('/hub/finder113.')?
  path.join(root,'build/native/desk-quiz',path.basename(target)):path.join(root,'dku-online',target.slice(1))));
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{
  const base='http://127.0.0.1:'+server.address().port;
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
  await observer.waitForFunction(async()=>{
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
