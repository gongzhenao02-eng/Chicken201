// DOM-free so the worker and the file:// fallback use the same algorithm.
// Retain the last face of each reverse-wound cluster in the original order.
export function compactIndices88(ix,scratch){
  let n=0;
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i],b=ix[i+1],c=ix[i+2];
    if((i+14<ix.length&&a===ix[i+12]&&b===ix[i+14]&&c===ix[i+13])||
       (i+8<ix.length&&a===ix[i+8]&&b===ix[i+7]&&c===ix[i+6])||
       (i+5<ix.length&&a===ix[i+3]&&b===ix[i+5]&&c===ix[i+4]))continue;
    scratch[n++]=a;scratch[n++]=b;scratch[n++]=c;
  }
  return n===ix.length?null:scratch.slice(0,n);
}

// Keep the 96-triangle groups used by both the trimmer and wall occlusion.
// Extrema are selected from Float32 position values without rounding them.
export const step88=3*96;
export function clipBounds88(ix,p){
  const boxes=new Float32Array(6*Math.ceil(ix.length/step88));
  for(let i=0,w=0;i<ix.length;i+=step88,w+=6){
    const end=Math.min(i+step88,ix.length);
    let l=Infinity,b=Infinity,n=Infinity,r=-Infinity,t=-Infinity,f=-Infinity;
    for(let j=i;j<end;j++){
      const k=3*ix[j],x=p[k],y=p[k+1],z=p[k+2];
      l=Math.min(l,x);b=Math.min(b,y);n=Math.min(n,z);
      r=Math.max(r,x);t=Math.max(t,y);f=Math.max(f,z);
    }
    boxes[w]=l;boxes[w+1]=b;boxes[w+2]=n;
    boxes[w+3]=r;boxes[w+4]=t;boxes[w+5]=f;
  }
  return boxes;
}

export async function decodeRegion88(wire,meta,runs){
  const {file,bytes,wireBytes,encoding,sha256}=meta;
  if(wire.byteLength!==(wireBytes??bytes))throw Error('Incomplete region '+file);
  let buffer=wire;
  if(encoding){
    if(encoding!=='gzip'||!globalThis.DecompressionStream)
      throw Error('This build needs browser gzip support. Use a current browser or rebuild with --raw-regions.');
    const stream=new Response(wire).body.pipeThrough(new DecompressionStream('gzip'));
    buffer=await new Response(stream).arrayBuffer();
  }
  if(buffer.byteLength!==bytes)throw Error('Invalid region length '+file);
  if(globalThis.crypto?.subtle){
    const hash=await crypto.subtle.digest('SHA-256',buffer);
    const hex=Array.from(new Uint8Array(hash),a=>a.toString(16).padStart(2,'0')).join('');
    if(hex!==sha256)throw Error('Region revision mismatch '+file);
  }
  const indices=[];
  let scratch=new Uint16Array(0);
  for(const [i,start,count,pos,size] of runs){
    const ix=new Uint16Array(buffer,start,count);
    if(count>scratch.length)scratch=new Uint16Array(count);
    const reduced=compactIndices88(ix,scratch),rendered=reduced||ix;
    const bounds=pos>=0&&rendered.length>=step88*6
      ?clipBounds88(rendered,new Float32Array(buffer,pos,size)):null;
    indices.push([i,reduced,bounds]);
  }
  return {buffer,indices};
}

// No nested workers, network fetches or separate caches. The owner transfers
// each page once in each direction and shuts down this worker on completion.
if(typeof DedicatedWorkerGlobalScope!=='undefined'&&globalThis instanceof DedicatedWorkerGlobalScope){
  globalThis.onmessage=async({data:{id,wire,meta,runs}})=>{
    try{
      const result=await decodeRegion88(wire,meta,runs);
      const transfer=[result.buffer];
      for(const [,ix,boxes] of result.indices){
        if(ix)transfer.push(ix.buffer);
        if(boxes)transfer.push(boxes.buffer);
      }
      postMessage({id,result},transfer);
    }catch(e){postMessage({id,error:String(e.message||e)});}
  };
}
