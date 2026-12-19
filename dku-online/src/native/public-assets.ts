// Share the first traversal with the offline installer. Only explicit, public,
// same-origin art requests enter this transient cache. The installer verifies
// each digest again before a response is promoted into its immutable revision.
const tasks=new Set<Promise<any>>();
const web=typeof document!=='undefined'&&typeof window!=='undefined';
const base=web?new URL('./',import.meta.url).href:'';
const name='dku-entry:'+base;
let pack=null,open=true;
function canStage(){
  try{return web&&open&&!!navigator.serviceWorker&&!navigator.serviceWorker.controller&&!!window.caches;}
  catch{return false;}
}
export async function art(path:string){
  if(!/^(?:pack\/[a-zA-Z0-9_.-]+\.(?:json|bin|png|stand)|\.\.\/assets\/dku-campus-geometry\.glb)$/.test(path))throw Error('Unknown public file');
  const response=await fetch(path);
  if(response.ok&&canStage()&&!response.redirected&&response.url===new URL(path,base).href){
    const copy=response.clone();
    if(!pack)pack=caches.open(name);
    const pending=pack.then(c=>c.put(response.url,copy)).catch(()=>{});
    tasks.add(pending);
    pending.finally(()=>tasks.delete(pending));
  }
  return response;
}
export async function mapTexture(loader,path){
  if(!web)return loader.loadAsync(path);
  const response=await art(path);
  if(!response.ok)throw Error(path);
  const url=URL.createObjectURL(await response.blob());
  try{return await loader.loadAsync(url);}
  finally{URL.revokeObjectURL(url);}
}
export async function prepareOffline(){
  open=false;
  if(!web||!('serviceWorker' in navigator))return false;
  await Promise.all([...tasks]);
  try{
    await navigator.serviceWorker.register('sw.js');
    const reg=await navigator.serviceWorker.ready;
    return await new Promise<boolean>(resolve=>{
      const channel=new MessageChannel();
      const tid=setTimeout(()=>{channel.port1.close();resolve(false);},10000);
      channel.port1.onmessage=e=>{clearTimeout(tid);resolve(e.data===true);channel.port1.close();};
      reg.active?.postMessage('check',[channel.port2]);
    });
  }finally{
    if(pack)try{await caches.delete(name);}catch{}
  }
}
