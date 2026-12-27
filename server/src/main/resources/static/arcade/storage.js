const cacheName='dku-arcade-1'
const url=g=>'/api/arcade/packs/'+g.id
const db=new Promise((resolve,reject)=>{
 const r=indexedDB.open(cacheName,1)
 r.onupgradeneeded=()=>r.result.createObjectStore('packs')
 r.onsuccess=()=>resolve(r.result)
 r.onerror=()=>reject(r.error)
})
async function record(g,operation,value){
 const tx=(await db).transaction('packs',operation==='get'?'readonly':'readwrite')
 const store=tx.objectStore('packs')
 const r=operation==='put'?store.put(value,g.id):store[operation](g.id)
 return new Promise((ok,fail)=>{tx.oncomplete=()=>ok(r.result);tx.onabort=()=>fail(tx.error)})
}
export async function status(g){
 const item=await record(g,'get')
 return item&&await (await caches.open(cacheName)).match(url(g))?item:null
}
export async function erase(g){
 await (await caches.open(cacheName)).delete(url(g))
 await record(g,'delete')
}
const hash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('')
export async function install(g,signal){
 if(g.runtime!==(g.id==='rush'?10:1))throw Error('请更新游乐场客户端与服务器')
 let cache=await caches.open(cacheName)
 let response=await cache.match(url(g)), bytes=response?await response.arrayBuffer():null
 const cached=bytes&&await hash(bytes)===g.hash
 if(!cached){
   response=await fetch(url(g),{cache:'no-store',signal})
   if(!response.ok)throw Error('下载失败，请重试')
   bytes=await response.arrayBuffer()
   if(bytes.byteLength!==g.bytes||await hash(bytes)!==g.hash)throw Error('资源版本已更新，请刷新重试')
 }
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 const data=await new Response(stream).json()
 if(data.schema!==1||data.id!==g.id)throw Error('资源格式不兼容')
 signal.throwIfAborted()
 if(!cached)await cache.put(url(g),new Response(bytes))
 await record(g,'put',{hash:g.hash,bytes:bytes.byteLength})
 return data
}
