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
export function clipBounds88(ix,p,boxes=new Float32Array(6*Math.ceil(ix.length/step88)),first=0,last=boxes.length/6){
  for(let i=first*step88,w=first*6;i<last*step88&&i<ix.length;i+=step88,w+=6){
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

// Normal priority matters here. A chain of boosted scheduler.yield()
// continuations can still run ahead of animation and timer callbacks.
export async function yieldRegion88(budget){
  if(globalThis.scheduler?.postTask)await globalThis.scheduler.postTask(()=>{});
  else if(globalThis.MessageChannel)await new Promise(done=>{
    const {port1,port2}=new MessageChannel();
    port1.onmessage=()=>{port1.close();port2.close();done();};
    port2.postMessage(null);
  });
  else await new Promise(done=>setTimeout(done,0));
  if(budget)budget.deadline=performance.now()+1.25;
}
// Feeding an entire compressed page to one transform can synchronously
// inflate tens of MiB before the consumer can read the first bytes. Apply
// backpressure at the input, and keep the main-thread fallback interruptible.
async function inflate(input,output,file,budget){
  if(!globalThis.DecompressionStream)
    throw Error('This build needs browser gzip support. Use a current browser or rebuild with --raw-regions.');
  const stride=budget?64*1024:256*1024;
  let cursor=0;
  const stream=new ReadableStream({async pull(controller){
    if(budget&&performance.now()>=budget.deadline)await yieldRegion88(budget);
    const end=Math.min(cursor+stride,input.length);
    controller.enqueue(input.subarray(cursor,end));cursor=end;
    if(cursor===input.length)controller.close();
  }}).pipeThrough(new DecompressionStream('gzip'));
  const reader=stream.getReader();
  let offset=0;
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    if(offset+value.length>output.length){
      await reader.cancel();
      throw Error('Invalid region length '+file);
    }
    output.set(value,offset);
    offset+=value.length;
    if(budget&&performance.now()>=budget.deadline)await yieldRegion88(budget);
  }
  if(offset!==output.length)throw Error('Invalid region length '+file);
}
function from64(text){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text);
  const raw=atob(text),a=new Uint8Array(raw.length);
  for(let i=0;i<a.length;i++)a[i]=raw.charCodeAt(i);
  return a;
}
// The portable writer emits contiguous, padded base64. Split on complete
// quartets so older browsers never need a multi-MiB temporary atob string.
async function portablePart(text,out,file,budget){
  const stride=128*1024;
  if(!budget||text.length<=stride){
    const bytes=from64(text);
    if(!out)return bytes;
    if(bytes.length!==out.length)throw Error('Invalid region length '+file);
    out.set(bytes);return;
  }
  const dest=out||new Uint8Array(Math.ceil(text.length/4)*3);
  let offset=0;
  for(let i=0;i<text.length;i+=stride){
    if(performance.now()>=budget.deadline)await yieldRegion88(budget);
    const bytes=from64(text.slice(i,i+stride));
    if(offset+bytes.length>dest.length||i+stride<text.length&&bytes.length!==stride*3/4)
      throw Error('Invalid region length '+file);
    dest.set(bytes,offset);offset+=bytes.length;
  }
  if(out&&offset!==out.length)throw Error('Invalid region length '+file);
  return dest.subarray(0,offset);
}
async function unpack(wire,{file,bytes,wireBytes,encoding},budget){
  if(Array.isArray(wire)){
    // The portable packer splits uncompressed files at four MiB.
    const step=4*1024*1024;
    if(encoding||wire.length!==Math.ceil(bytes/step))throw Error('Incomplete region '+file);
    const dest=new Uint8Array(bytes);
    for(let i=0;i<wire.length;i++){
      const [gzip,data]=wire[i],out=dest.subarray(i*step,(i+1)*step);
      const part=await portablePart(data,gzip?null:out,file,budget);
      if(gzip)await inflate(part,out,file,budget);
    }
    return dest.buffer;
  }
  if(wire.byteLength!==(wireBytes??bytes))throw Error('Incomplete region '+file);
  if(!encoding)return wire;
  if(encoding!=='gzip')throw Error('Unsupported encoding '+file);
  const dest=new Uint8Array(bytes);
  await inflate(wire instanceof ArrayBuffer?new Uint8Array(wire):wire,dest,file,budget);
  return dest.buffer;
}
export async function decodeRegion88(wire,meta,runs,times=null,cooperative=false){
  const {file,bytes,sha256}=meta;
  const start=performance.now();
  const budget=cooperative?{deadline:start+1.25}:null;
  const buffer=await unpack(wire,meta,budget);
  const unpacked=performance.now();
  if(buffer.byteLength!==bytes)throw Error('Invalid region length '+file);
  if(globalThis.crypto?.subtle){
    const hash=await crypto.subtle.digest('SHA-256',buffer);
    const hex=Array.from(new Uint8Array(hash),a=>a.toString(16).padStart(2,'0')).join('');
    if(hex!==sha256)throw Error('Region revision mismatch '+file);
  }
  const verified=performance.now(),indices=[];
  if(budget)budget.deadline=verified+1.25;
  let scratch=new Uint16Array(0);
  for(const [i,start,count,pos,size] of runs){
    const ix=new Uint16Array(buffer,start,count);
    if(count>scratch.length)scratch=new Uint16Array(count);
    const reduced=compactIndices88(ix,scratch),rendered=reduced||ix;
    const bounds=pos>=0&&rendered.length>=step88*6
      ?clipBounds88(rendered,new Float32Array(buffer,pos,size)):null;
    indices.push([i,reduced,bounds]);
    // In the CSP fallback keep the same index candidates and clip data.
    // Yield between complete records, never in the middle of an index run.
    if(budget&&performance.now()>=budget.deadline)await yieldRegion88(budget);
  }
  if(times){
    times.unpackMs=unpacked-start;
    times.verifyMs=verified-unpacked;
    times.prepareMs=performance.now()-verified;
  }
  return {buffer,indices};
}

// Daylight hashes cover the compressed file, unlike geometry page hashes.
// Verify that exact representation before allocating the fixed-size output.
export async function decodeField105(wire,meta,cooperative=false){
  const {file,wireBytes,sha256,bytes}=meta;
  if(wire.byteLength!==wireBytes)throw Error('Incomplete outdoor field '+file);
  if(globalThis.crypto?.subtle){
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',wire));
    const hash=Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');
    if(hash!==sha256)throw Error('Outdoor field revision mismatch '+file);
  }
  const dest=new Uint8Array(bytes);
  await inflate(new Uint8Array(wire),dest,file,cooperative?{deadline:performance.now()+1.25}:null);
  return {buffer:dest.buffer,indices:[]};
}

// No nested workers, network fetches or separate caches. The owner transfers
// each page once in each direction and shuts down this worker on completion.
if(typeof DedicatedWorkerGlobalScope!=='undefined'&&globalThis instanceof DedicatedWorkerGlobalScope){
  globalThis.onmessage=async({data:{id,wire,meta,runs,field}})=>{
    try{
      const times={},result=field?await decodeField105(wire,meta):await decodeRegion88(wire,meta,runs,times);
      const transfer=[result.buffer];
      for(const [,ix,boxes] of result.indices){
        if(ix)transfer.push(ix.buffer);
        if(boxes)transfer.push(boxes.buffer);
      }
      postMessage({id,result,times},transfer);
    }catch(e){postMessage({id,error:String(e.message||e)});}
  };
}
