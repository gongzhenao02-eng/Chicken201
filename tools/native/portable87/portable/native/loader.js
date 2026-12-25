// DKU Online V88 portable asset adapter. No server, account or local file access switches.
(() => {
  'use strict';
  const base = new URL('.',document.baseURI);
  const manifest = new Map(Object.entries(window.DKU82Files).map(([name,v])=>[new URL(name,base).href,v]));
  const fetchNative = window.fetch.bind(window);
  const pending = new Map(), queue = [];
  const step = 4*1024*1024;
  let active=0;
  function drain(){
    while(active<4 && queue.length){
      active++;
      const task=queue.shift();
      load(task.key).then(task.resolve,task.reject).finally(()=>{active--;drain()});
    }
  }
  function part(key,packed=false) {
    const previous=pending.get(key);
    if(previous){
      // A content hash may also occur in another file. Never give a
      // consumer a text fragment when it expects decompressed bytes.
      return previous.packed===packed?previous.promise:previous.promise.then(()=>part(key,packed));
    }
    const record={packed};
    record.promise=new Promise((resolve,reject)=>{queue.push({key,resolve,reject})}).finally(()=>pending.delete(key));
    pending.set(key,record);
    drain();
    return record.promise;
  }
  const base64=(text)=>{
    if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text);
    const a=atob(text), b=new Uint8Array(a.length);
    for(let i=0;i<a.length;i++) b[i]=a.charCodeAt(i);
    return b;
  };
  function receive(key,data){ const entry=pending.get(key); if(entry)entry.data=data; }
  async function load(key){
    const script=document.createElement('script'), record=pending.get(key);
    script.src=new URL('data/'+key+'.js',base).href;
    try{
      await new Promise((resolve,reject)=>{
        script.onload=resolve;
        script.onerror=()=>reject(new Error('Missing file '+key));
        document.head.append(script);
      });
      if(!record.data)throw Error('Incomplete asset '+key);
      if(record.packed)return record.data;
      const bytes=base64(record.data);
      record.data=null;
      if(key[0]!=='z')return bytes;
      const out=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      return new Uint8Array(await new Response(out).arrayBuffer());
    }finally{script.remove()}
  }
  function toURL(p){
    const u=new URL(p instanceof Request?p.url:p,base);
    u.search='';u.hash='';
    return u;
  }
  // A file: worker cannot import sibling files. Read the packaged scripts
  // through the existing queue but leave inflation and assembly to the
  // region worker. The fallback and all other assets still use asset().
  async function packedRegion(path){
    const item=manifest.get(toURL(path).href);
    if(!item||!/^pack\/iris86-\d+\.bin$/.test(path))throw Error('Missing offline region');
    return Promise.all(item[2].map(async key=>[key[0]==='z',await part(key,true)]));
  }
  async function asset(path){
    const url=toURL(path), item=manifest.get(url.href);
    if(!item)throw Error('Missing offline asset '+url.pathname.split('/').pop());
    const [size,type,keys]=item;
    let result=keys.length===1?await part(keys[0]):new Uint8Array(size);
    if(keys.length>1){
      let i=0;
      async function pump(){
        while(i<keys.length){
          const idx=i++;
          const data=await part(keys[idx]);
          if(data.length!==Math.min(step,size-idx*step))throw Error('Incomplete part');
          result.set(data,idx*step);
        }
      }
      await Promise.all([pump(),pump(),pump()]);
    }
    if(result.length!==size)throw Error('Incorrect resource length');
    // Avoid copying the 174 MiB geometry buffer again through a Response.
    return { ok:true, status:200, url:url.href, type,
      arrayBuffer:async()=>result.buffer,
      blob:async()=>new Blob([result],{type}),
      json:async()=>JSON.parse(new TextDecoder().decode(result)),
      text:async()=>new TextDecoder().decode(result)
    };
  }
  window.DKU82=Object.freeze({receive,asset,packedRegion});
  window.fetch=async (input,options)=>{
    const url=toURL(input);
    if(manifest.has(url.href)){
      const a=await asset(input);
      const b=await a.arrayBuffer();
      return new Response(b,{headers:{'Content-Type':a.type,'Content-Length':String(b.byteLength)}});
    }
    if(url.protocol==='data:'||url.protocol==='blob:')return fetchNative(input,options);
    if(url.pathname.startsWith('/api/')||url.pathname==='/logout')return new Response('{"offline":true}',{status:503,headers:{'Content-Type':'application/json'}});
    if(url.protocol==='file:')throw Error('Unavailable offline file '+url.pathname.split('/').pop());
    return fetchNative(input,options);
  };
})();
