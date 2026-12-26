// Injected immutable manifest. The active revision remains readable throughout installation.
const prefix='dku-native:'+self.registration.scope+':';
const name=prefix+'v88:'+revision;
const localPreview=self.location.hostname==='127.0.0.1' || self.location.hostname==='localhost';
const urls=new Map(Object.entries(files).map(([k,v])=>[new URL(k,self.registration.scope).href,v]));
const media=/\.(bin|glb|wav|png|json|stand|otf|jpg|webp)$/;
const stagedName='dku-entry:'+self.registration.scope;
async function valid(response,expected){
  if(!response||!response.ok||response.redirected)return false;
  const hash=await crypto.subtle.digest('SHA-256',await response.arrayBuffer());
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')===expected;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const keys=await caches.keys(),existing=keys.includes(name);
  const cache=await caches.open(name);
  const staged=keys.includes(stagedName)?await caches.open(stagedName):null;
  // An update usually changes only a few files. The previous response can
  // come from an older release, so still check every byte before activation.
  const last=keys.find(k=>k.startsWith(prefix)&&k!==name);
  const previous=last?await caches.open(last):null;
  async function store(url,expected,r){
    if(!r||!r.ok||r.redirected)return false;
    // A worker-only update can share a live revision. Don't write unverified
    // bytes there. In a new, isolated revision, stream the response directly
    // to the cache, then verify from disk without teeing a 174 MiB response.
    if(existing&&!await valid(r.clone(),expected))return false;
    await cache.put(url,r);
    return existing||await valid(await cache.match(url),expected);
  }
  async function install([url,expected]){
    if(existing&&await valid(await cache.match(url),expected))return;
    const entry=staged&&await staged.match(url);
    let r=entry||previous&&await previous.match(url);
    // V84 didn't provide validators. Refresh a migrated local media entry
    // once so even responses too large for the HTTP cache can revalidate.
    if(localPreview&&r&&!entry&&media.test(url)&&!r.headers.has('ETag')){
      const current=await fetch(url,{cache:'no-cache',credentials:'omit',redirect:'error'}).catch(()=>null);
      if(current&&current.ok)r=current;
    }
    if(!r)r=await fetch(url,{cache:'force-cache',credentials:'omit',redirect:'error'});
    if(!await store(url,expected,r)){
      r=await fetch(url,{cache:'reload',credentials:'omit',redirect:'error'});
      if(!await store(url,expected,r))throw Error(url);
    }
    // Release temporary copies as each file is committed, not after the
    // entire 449 MiB offline pack. Never evict the previous active cache here.
    if(entry)await staged.delete(url).catch(()=>{});
  }
  try{
    // One lane for potentially large models. Keep three smaller requests in
    // flight, allowing progress even while a big asset is being verified.
    const light=[],large=[];
    for(const item of urls){
      const url=item[0];
      const smallGroup=url.includes('/npc-director/assets/models/')||url.includes('/gallery/');
      (media.test(url)&&!smallGroup?large:light).push(item);
    }
    let failure;
    async function pump(queue){
      try{while(queue.length&&!failure)await install(queue.pop());}
      catch(err){failure=err;}
    }
    await Promise.all([pump(large),pump(light),pump(light),pump(light)]);
    if(failure)throw failure;
    if(localPreview)await self.skipWaiting();
  }catch(error){if(!existing)await caches.delete(name);throw error;}
  finally{if(staged)await caches.delete(stagedName).catch(()=>{});}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const old of await caches.keys())if(old.startsWith(prefix)&&old!==name)await caches.delete(old);
  await self.clients.claim();
})()));
// Local editions are editable and may share a port across releases. Ask the
// launcher whether its file changed; on 304 stream the verified local copy.
// Explicit reloads and non-stock hosts retain ordinary HTTP revalidation.
async function preview(request,url){
  const asset=media.test(url)&&!request.headers.has('range')&&
    request.cache!=='reload'&&request.cache!=='no-store';
  let cached;
  if(asset)cached=await caches.match(url,{cacheName:name}).catch(()=>null);
  try{
    const tag=cached&&cached.headers.get('ETag');
    if(tag&&(tag.startsWith('W/"dku85-')||/^"[a-f0-9]{64}"$/.test(tag))){
      const headers=new Headers(request.headers);
      headers.set('If-None-Match',tag);
      const fresh=await fetch(request,{headers,cache:'no-store'});
      return fresh.status===304?cached:fresh;
    }
    return await fetch(request,{cache:'no-cache'});
  }catch(error){
    const fallback=cached||await caches.match(url,{cacheName:name});
    if(!fallback)throw error;
    return fallback;
  }
}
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
  if(localPreview)event.respondWith(preview(event.request,u.href));
  else event.respondWith(caches.match(u.href,{cacheName:name}).then(r=>r||fetch(event.request)));
});
self.addEventListener('message',event=>{
  if(event.data!=='check')return;
  event.waitUntil(caches.open(name).then(async c=>{
    const list=new Set((await c.keys()).map(r=>r.url));
    event.ports[0].postMessage([...urls.keys()].every(u=>list.has(u)));
  }));
});
