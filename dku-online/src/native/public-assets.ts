// Share the first traversal with the offline installer. Only explicit, public,
// same-origin art requests enter this transient cache. The installer verifies
// each digest again before a response is promoted into its immutable revision.
const tasks=new Set<Promise<any>>();
const web=typeof document!=='undefined'&&typeof window!=='undefined';
const base=web?new URL('./',import.meta.url).href:'';
const name='dku-entry:'+base;
let pack=null,open=true;
function canStage(){
  try{return web&&open&&!document.documentElement?.hasAttribute?.('data-stream115')&&!!navigator.serviceWorker&&!navigator.serviceWorker.controller&&!!window.caches;}
  catch{return false;}
}
export async function art(path:string,signal?:AbortSignal){
  if(path!=='starry93.webp'&&!/^gallery94\/(?:catalog\.json|(?:restore|s10|[0-9]{2}(?:-s)?)\.webp)$/.test(path)&&!/^(?:pack\/[a-zA-Z0-9_.-]+\.(?:json|bin|png|stand)|\.\.\/assets\/dku-campus-geometry\.glb)$/.test(path))throw Error('Unknown public file');
  const response=await fetch(path,signal?{signal}:undefined);
  if(response.ok&&canStage()&&!response.redirected&&response.url===new URL(path,base).href){
    const copy=response.clone();
    if(!pack)pack=caches.open(name);
    const pending=pack.then(c=>c.put(response.url,copy)).catch(()=>{});
    tasks.add(pending);
    pending.finally(()=>tasks.delete(pending));
  }
  return response;
}
export async function mapTexture(loader,path,decode=null){
  if(!web)return loader.loadAsync(path);
  const response=await art(path);
  if(!response.ok)throw Error(path);
  const blob=await response.blob();
  if(decode){
    const texture=await decode(blob).catch(()=>null);
    if(texture)return texture;
  }
  const url=URL.createObjectURL(blob);
  try{return await loader.loadAsync(url);}
  finally{URL.revokeObjectURL(url);}
}
// serviceWorker.ready can resolve to an old revision or never settle after
// a failed first install. Bound the UI probe without cancelling the install.
const installMs=300000;
async function bounded<T>(work:Promise<T>,ms=10000){
  let timer;
  try{
    const timeout=new Promise<never>((_,reject)=>{
      timer=setTimeout(()=>reject(Error('Offline check timed out')),ms);
    });
    return await Promise.race([work,timeout]);
  }finally{clearTimeout(timer);}
}
async function activated(worker:ServiceWorker){
  let check;
  try{
    return await bounded(new Promise<boolean>(resolve=>{
      check=()=>{
        if(worker.state==='activated'||worker.state==='redundant')resolve(worker.state==='activated');
      };
      worker.addEventListener('statechange',check);check();
    }),installMs);
  }finally{worker.removeEventListener('statechange',check);}
}
export async function prepareOffline(){
  open=false;
  if(!web||!('serviceWorker' in navigator)||document.documentElement?.hasAttribute?.('data-stream115'))return false;
  // A failed install can disappear from both slots before update() returns
  // or while the old worker's reply is in flight. Remember it for this probe.
  const updates=new AbortController();
  // undefined means no update was seen. An event with empty slots is inconclusive.
  let candidate:ServiceWorker|null|undefined;
  function watch(reg:ServiceWorkerRegistration){
    const found=()=>{candidate=reg.installing||reg.waiting;};
    if(reg.installing||reg.waiting)found();
    reg.addEventListener('updatefound',found,{signal:updates.signal});
  }
  let current:()=>boolean;
  try{
    const local=location.hostname==='127.0.0.1'||location.hostname==='localhost';
    const sw=navigator.serviceWorker;
    // A hard reload can have an active registration but no controller.
    // Re-registering can queue behind an install or skip the script check.
    const prior=sw.getRegistration?await bounded(sw.getRegistration(base)):null;
    if(prior?.scope===base)watch(prior);
    await bounded(Promise.all([...tasks]),installMs);
    const known=prior?.scope===base&&prior.active?.scriptURL===base+'sw.js';
    const reg=known?prior:await bounded(sw.register('sw.js'));
    if(reg!==prior)watch(reg);
    if(known&&!reg.installing&&!reg.waiting&&navigator.onLine){
      // A stopped local launcher must still allow the cached edition to open.
      const update=reg.update();
      await bounded(local?update.catch(()=>{}):update);
    }
    // Production keeps the prior cache in use until its clients close.
    // Only the loopback worker skips waiting during an update.
    const worker=reg.installing||reg.waiting||reg.active;
    if(!worker||(!local&&reg.active&&worker!==reg.active))return false;
    current=()=>(candidate===undefined||candidate===worker)&&worker===reg.active&&
      worker.state==='activated'&&!reg.installing&&!reg.waiting;
    if(!await activated(worker)||!current())return false;
    const channel=new MessageChannel();
    try{
      const verified=new Promise<boolean>(resolve=>{
        channel.port1.onmessage=e=>resolve(e.data===true);
        channel.port1.onmessageerror=()=>resolve(false);
        worker.postMessage('check',[channel.port2]);
      });
      if(!await bounded(verified))return false;
    }finally{channel.port1.close();channel.port2.close();}
  }catch{return false;}
  finally{
    if(pack)try{await bounded(caches.delete(name));}catch{}
    updates.abort();
  }
  return current();
}
