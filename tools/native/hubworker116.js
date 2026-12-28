// Opt-in public desk files only. The generated prefix contains a revision and
// content digests. There is no runtime caching of arbitrary response URLs.
'use strict';
const scope=self.registration.scope, prefix='dku-desk-public:'+scope+':';
const current=prefix+revision;
const addresses=new Map(Object.entries(files).map(([name,value])=>[new URL(name,scope).href,value]));
const indexURL=new URL('index.html',scope).href;
const digest=async r=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer()))]
  .map(v=>v.toString(16).padStart(2,'0')).join('');
async function valid(response,expected){
  return response?.status===200&&!response.redirected&&await digest(response)===expected[0];
}
async function download(url,expected){
  const abort=new AbortController();
  const timer=setTimeout(()=>abort.abort(),30000);
  try{
    const res=await fetch(url,{cache:'no-cache',credentials:'omit',redirect:'error',signal:abort.signal});
    if(!await valid(res,expected))throw Error('Invalid campus file: '+new URL(url).pathname);
    return res;
  }finally{clearTimeout(timer);}
}
// Only open an existing cache while removal is excluded. Without Web Locks
// a worker can safely reuse the handle it obtained at installation, but must
// not reopen by name on a cold start.
let installedCache;
async function repairCache(){
  const locks=self.navigator?.locks;
  if(!locks?.request)return await caches.has(current)?installedCache:null;
  return locks.request(prefix,async()=>await caches.has(current)?caches.open(current):null);
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const all=await caches.keys(), existed=all.includes(current);
  const other=all.filter(n=>n!==current&&n.startsWith(prefix)).at(-1);
  const cache=await caches.open(current),todo=Array.from(addresses);
  let error,done=0;
  async function pump(){
    while(todo.length&&!error){
      const [url,expected]=todo.shift();
      try{
        let res=existed&&await cache.match(url);
        if(!await valid(res,expected)){
          res=other&&await caches.match(url,{cacheName:other});
          if(!await valid(res,expected)){
            res=await download(url,expected);
          }
          await cache.put(url,res);
        }
        done++;
        if(done%8===0||done===addresses.size){
          const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
          for(const win of windows)if(win.url.startsWith(scope))win.postMessage({type:'desk-install',done,count:addresses.size});
        }
      }catch(e){error=e;}
    }
  }
  await Promise.all([pump(),pump(),pump()]);
  if(error){if(!existed)await caches.delete(current);throw error;}
  if(!self.navigator?.locks?.request)installedCache=cache;
  // During updates, old tabs keep one coherent revision until they close.
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==current)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||req.headers.has('range'))return;
  let url=req.url;
  if(req.mode==='navigate'){
    const u=new URL(url);u.search='';u.hash='';
    if(u.href===scope||u.href===indexURL)url=indexURL;
    else if(u.href===new URL('finder113.html',scope).href)url=u.href;
    else return;
  }
  if(!addresses.has(url))return;
  // A user-initiated Cache.addAll pins the intended revision with integrity
  // metadata. It can be newer than the worker controlling this old tab.
  if(req.integrity&&req.credentials==='omit'&&req.mode==='same-origin'&&req.redirect==='error')return;
  event.respondWith((async()=>{
    const asset=await caches.match(url,{cacheName:current});
    if(asset)return asset;
    // Pin the handle before going online. Removal detaches it even if a
    // new save reuses this name while the response is still in flight.
    const cache=await repairCache();
    if(cache===null)return fetch(req);
    try{
      const res=await download(url,addresses.get(url));
      if(cache&&await caches.has(current))await cache.put(url,res.clone()).catch(()=>{});
      return res;
    }catch{
      const client=event.clientId&&await self.clients.get(event.clientId);
      client?.postMessage({type:'desk-repair'});
      return Response.error();
    }
  })());
});
self.addEventListener('message',event=>{
  if(!event.source?.url?.startsWith(scope)||!event.ports[0]||event.data!=='inspect-desk')return;
  event.waitUntil((async()=>{
    let bytes=0;
    // A named match never creates a cache, even when removal races inspection.
    const missing=new Map(addresses);
    if(await caches.has(current))await Promise.all(Array.from(addresses,async([url,info])=>{
      if(await caches.match(url,{cacheName:current})){missing.delete(url);bytes+=info[1];}
    }));
    event.ports[0].postMessage({count:addresses.size-missing.size,total:addresses.size,bytes,revision,
      missing:Array.from(missing,([url,[hex]])=>[url,hex])});
  })());
});
