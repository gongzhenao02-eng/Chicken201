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
  const foley=/^pack\/pond-(?:stone|turf|wood|hall|board122|bike122|scooter122)\.wav$/.test(path);
  if(!foley&&path!=='starry93.webp'&&!/^gallery94\/(?:catalog\.json|(?:restore|s10|[0-9]{2}(?:-s)?)\.webp)$/.test(path)&&!/^(?:pack\/[a-zA-Z0-9_.-]+\.(?:json|bin|png|stand)|\.\.\/assets\/dku-campus-geometry\.glb)$/.test(path))throw Error('Unknown public file');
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
// serviceWorker.ready may point at the previous campus during an update.
// The local worker skips waiting, so wait for that exact install to finish
// before offering offline play. This runs independently of the render loop.
function activated(worker){
  if(!worker)return Promise.resolve(false);
  return new Promise(resolve=>{
    const check=()=>{
      if(worker.state!=='activated'&&worker.state!=='redundant')return;
      worker.removeEventListener('statechange',check);
      resolve(worker.state==='activated');
    };
    worker.addEventListener('statechange',check);check();
  });
}
export async function prepareOffline(){
  open=false;
  if(!web||!('serviceWorker' in navigator)||document.documentElement?.hasAttribute?.('data-stream115'))return false;
  await Promise.all([...tasks]);
  try{
    const local=location.hostname==='127.0.0.1'||location.hostname==='localhost';
    const returning=!!navigator.serviceWorker.controller;
    const reg=await navigator.serviceWorker.register('sw.js');
    if(local&&returning&&!reg.installing&&!reg.waiting&&navigator.onLine){
      // The loopback server can already have stopped on an offline revisit.
      try{await reg.update();}catch{}
    }
    const worker=local?(reg.installing||reg.waiting||reg.active):(await navigator.serviceWorker.ready).active;
    if(!await activated(worker))return false;
    return await new Promise(resolve=>{
      const channel=new MessageChannel();
      const tid=setTimeout(()=>{channel.port1.close();resolve(false);},10000);
      channel.port1.onmessage=e=>{
        clearTimeout(tid);channel.port1.close();
        resolve(e.data===true&&worker===reg.active&&(!local||(!reg.installing&&!reg.waiting)));
      };
      worker.postMessage('check',[channel.port2]);
    });
  }finally{
    if(pack)try{await caches.delete(name);}catch{}
  }
}
