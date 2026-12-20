// Injected immutable manifest. Failed installs leave the active cache in place.
const prefix='dku-native:'+self.registration.scope+':';
const name=prefix+revision;
const localPreview=self.location.hostname==='127.0.0.1' || self.location.hostname==='localhost';
const urls=new Map(Object.entries(files).map(([k,v])=>[new URL(k,self.registration.scope).href,v]));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(name);
  const stagedName='dku-entry:'+self.registration.scope;
  const keys=await caches.keys();
  const staged=keys.includes(stagedName)?await caches.open(stagedName):null;
  // A local update normally changes a handful of scripts. Reuse the earlier
  // model and texture responses, still verifying every byte against this build.
  const last=localPreview&&keys.find(k=>k.startsWith(prefix)&&k!==name);
  const previous=last?await caches.open(last):null;
  async function valid(response,expected){
    if(!response||!response.ok||response.redirected)return false;
    const hash=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
    return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')===expected;
  }
  // Keep heavy responses sequential on small devices. Queue small assets in
  // groups so manifest validation does not require hundreds of network RTTs.
  async function install([url,expected]){
    let r=staged&&await staged.match(url);
    if(!r&&previous)r=await previous.match(url);
    if(!r)r=await fetch(url,{cache:'force-cache',credentials:'omit',redirect:'error'});
    if(!await valid(r,expected)){
      r=await fetch(url,{cache:'reload',credentials:'omit',redirect:'error'});
      if(!await valid(r,expected))throw Error(url);
    }
    await cache.put(url,r);
  }
  try{
    const light=[],large=[];
    for(const item of urls)(/\.(bin|glb|wav|png|json|otf)$/.test(item[0])?large:light).push(item);
    for(const item of large)await install(item);
    for(let i=0;i<light.length;i+=5)await Promise.all(light.slice(i,i+5).map(install));
    if(localPreview)await self.skipWaiting();
  }catch(error){await caches.delete(name);throw error;}
  finally{if(staged)await caches.delete(stagedName).catch(()=>{});}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const old of await caches.keys())if(old.startsWith(prefix)&&old!==name)await caches.delete(old);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const u=new URL(event.request.url);
  if(u.origin!==self.location.origin)return;
  if(event.request.mode==='navigate'){
    u.search='';
    if(u.href===self.registration.scope)u.pathname+='index.html';
    if(u.href===self.registration.scope+'lab/')u.pathname+='index.html';
  }
  if(!urls.has(u.href))return;
  // Prefer the current local build, even while another preview tab is open.
  const cached=()=>caches.open(name).then(c=>c.match(u.href));
  if(localPreview){
    event.respondWith(fetch(event.request,{cache:'no-cache'}).catch(async error=>{
      const response=await cached();
      if(!response)throw error;
      return response;
    }));
  }else event.respondWith(cached().then(r=>r||fetch(event.request)));
});
self.addEventListener('message',event=>{
  if(event.data!=='check')return;
  event.waitUntil(caches.open(name).then(async c=>{
    const list=new Set((await c.keys()).map(r=>r.url));
    event.ports[0].postMessage([...urls.keys()].every(u=>list.has(u)));
  }));
});
