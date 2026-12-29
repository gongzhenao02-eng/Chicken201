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
export function clipBounds88(ix,p,boxes=new Float32Array(6*Math.ceil(ix.length/step88)),first=0,last=boxes.length/6,step=step88){
  for(let i=first*step,w=first*6;i<last*step&&i<ix.length;i+=step,w+=6){
    const end=Math.min(i+step,ix.length);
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

// The regular trimmer consumes a box per 96 faces. The finer spatial pass
// consumes three consecutive 32-face boxes over exactly the same indices.
// Read each vertex once in the decoder, and union exact Float32 extrema for
// both users. Send the whole tree as one transfer, without per-level copies.
export const stride118=step88/3,fan118=8;
function combine(out,src,width){
  for(let k=0,i=0;k<out.length;k+=6,i+=width*6){
    const stop=Math.min(src.length,i+width*6);
    let x=src[i],y=src[i+1],z=src[i+2],X=src[i+3],Y=src[i+4],Z=src[i+5];
    for(let j=i+6;j<stop;j+=6){
      x=Math.min(x,src[j]);y=Math.min(y,src[j+1]);z=Math.min(z,src[j+2]);
      X=Math.max(X,src[j+3]);Y=Math.max(Y,src[j+4]);Z=Math.max(Z,src[j+5]);
    }
    out[k]=x;out[k+1]=y;out[k+2]=z;out[k+3]=X;out[k+4]=Y;out[k+5]=Z;
  }
}
function prepareTree(ix,p,bounds){
  const n=Math.ceil(ix.length/stride118);
  let count=n;
  for(let k=n;k>1;){
    k=Math.ceil(k/fan118);
    count+=k;
  }
  const tree=new Float32Array(6*count);
  let offset=n*6,src=tree.subarray(0,offset);
  clipBounds88(ix,p,src,0,n,stride118);
  combine(bounds,src,3);
  while(offset<tree.length){
    const end=offset+6*Math.ceil(src.length/(6*fan118)),dst=tree.subarray(offset,end);
    combine(dst,src,fan118);
    src=dst;offset=end;
  }
  return tree;
}

// Keep transient bounds out of geometry cloning and serialization. Only an
// accepted and unmodified index/position pair may adopt a prepared tree.
const preparedTrees=new WeakMap();
export function stageTree118(g,tree){
  const index=g.index,p=g.attributes.position;
  if(index.version===0&&p.version===0)preparedTrees.set(index,{p,tree});
}
export function takeTree118(index,p){
  const seed=preparedTrees.get(index);
  if(!seed)return;
  preparedTrees.delete(index);
  if(seed.p===p&&index.version===0&&p.version===0)return seed.tree;
}

function checkActive(signal){
  if(signal?.aborted)throw signal.reason||Error('Region decode cancelled');
}
// Normal priority matters here. A chain of boosted scheduler.yield()
// continuations can still run ahead of animation and timer callbacks.
export async function yieldRegion88(budget){
  checkActive(budget?.signal);
  if(globalThis.scheduler?.postTask)await globalThis.scheduler.postTask(()=>{});
  else if(globalThis.MessageChannel)await new Promise(done=>{
    const {port1,port2}=new MessageChannel();
    port1.onmessage=()=>{port1.close();port2.close();done();};
    port2.postMessage(null);
  });
  else await new Promise(done=>setTimeout(done,0));
  if(budget){
    checkActive(budget.signal);
    budget.deadline=performance.now()+1.25;
  }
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
  try{
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      checkActive(budget?.signal);
      if(offset+value.length>output.length)throw Error('Invalid region length '+file);
      output.set(value,offset);
      offset+=value.length;
      if(budget&&performance.now()>=budget.deadline)await yieldRegion88(budget);
    }
  }catch(error){
    // Release both transform queues when a fallback is cancelled mid-yield.
    await reader.cancel().catch(()=>{});
    throw error;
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
// The shared page contains a large glTF JSON header. Parse it once in the
// decoder, then transfer numeric records instead of cloning thousands of
// temporary mesh, accessor, view and primitive objects onto the UI thread.
// Each row is [page, byte offset, count] × (position, color, uv, index),
// followed by a bit proving the index range is exclusive to that mesh.
export const recordWidth117=13;
async function directory117(buffer,{header,nodes,slots,sizes},budget,runs){
  if(!Number.isSafeInteger(header)||header<28||header>buffer.byteLength)
    throw Error('Invalid region header');
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,header-28)));
  const n=nodes.length,names=new Array(n),bounds=new Float64Array(n*6);
  const records=new Uint32Array(n*recordWidth117);
  if(doc.nodes.length!==n||doc.bufferViews.length!==slots.length/2)
    throw Error('Mismatch in campus node table');
  const spans=Array.from({length:sizes.length},()=>[]);
  function field(row,page,id,at,stride,alignment){
    const a=doc.accessors[id],key=a?.bufferView,v=doc.bufferViews[key];
    const owner=slots[2*key],start=slots[2*key+1];
    if(!v||!Number.isSafeInteger(a.count)||a.count<1||owner!==0&&owner!==page||
       start%alignment||v.byteLength!==a.count*stride||start+v.byteLength>sizes[owner])
      throw Error('Invalid region attribute '+key);
    records[row+at]=owner;
    records[row+at+1]=start;
    records[row+at+2]=a.count;
    if(owner)spans[owner].push({start,end:start+v.byteLength,index:at===9?row+12:-1});
    return a;
  }
  for(let i=0;i<n;i++){
    const node=doc.nodes[i],p=doc.meshes[node.mesh].primitives[0],row=i*recordWidth117,page=nodes[i];
    const a=field(row,page,p.attributes.POSITION,0,12,4);
    const color=field(row,page,p.attributes.COLOR_0,3,4,1);
    const uv=p.attributes.TEXCOORD_0===undefined?a:field(row,page,p.attributes.TEXCOORD_0,6,8,4);
    const ix=field(row,page,p.indices,9,2,2);
    if(color.count!==a.count||uv.count!==a.count||ix.count%3||a.min?.length!==3||a.max?.length!==3)
      throw Error('Invalid region mesh '+node.name);
    names[i]=node.name;
    bounds.set(a.min,i*6);bounds.set(a.max,i*6+3);
    // Shared survey indices are not transferred again with a deferred
    // page. Prepare their candidates here. The material gate still owns
    // acceptance, so glass, shared geometry and animated plants keep their
    // original attributes even if their names resemble a static surface.
    if(!records[row+9]&&ix.count>=6&&/^(far)?fw/.test(node.name)&&
       node.name!=='fw44Sport'&&node.name!=='farfw44Sport'){
      const warm=!records[row]&&((a.max[0]-a.min[0])**2+(a.max[1]-a.min[1])**2+(a.max[2]-a.min[2])**2>144);
      runs.push([i,records[row+10],ix.count,warm?records[row+1]:-1,a.count*3]);
    }
    if(budget&&!(i%64)&&performance.now()>=budget.deadline)await yieldRegion88(budget);
  }
  // The exporter deduplicates identical spans, including between nodes in
  // a single page. Neither a shared slice nor a partial overlap may ever be
  // reused as scratch storage. Use the highest earlier end, not just i - 1.
  for(const group of spans){
    group.sort((a,b)=>a.start-b.start);
    let high=0;
    for(let i=0;i<group.length;i++){
      const {start,end,index}=group[i];
      if(index>=0&&start>=high&&end<=(group[i+1]?.start??Infinity))records[index]=1;
      high=Math.max(high,end);
    }
  }
  return {names,bounds,records};
}

export async function decodeRegion88(wire,meta,runs,times=null,cooperative=false,signal){
  checkActive(signal);
  const {file,bytes,sha256}=meta;
  const start=performance.now();
  const budget=cooperative?{deadline:start+1.25,signal}:null;
  const buffer=await unpack(wire,meta,budget);
  checkActive(signal);
  const unpacked=performance.now();
  if(buffer.byteLength!==bytes)throw Error('Invalid region length '+file);
  if(globalThis.crypto?.subtle){
    const hash=await crypto.subtle.digest('SHA-256',buffer);
    checkActive(signal);
    const hex=Array.from(new Uint8Array(hash),a=>a.toString(16).padStart(2,'0')).join('');
    if(hex!==sha256)throw Error('Region revision mismatch '+file);
  }
  const verified=performance.now(),indices=[];
  if(budget)budget.deadline=verified+1.25;
  let directory;
  if(meta.directory){
    runs=runs.slice();
    directory=await directory117(buffer,meta.directory,budget,runs);
    if(times){
      times.directoryMs=performance.now()-verified;
      times.directoryBytes=directory.records.byteLength+directory.bounds.byteLength;
      times.sharedRuns=runs.length;
    }
  }
  let scratch=new Uint16Array(0);
  for(const [i,start,count,pos,size] of runs){
    const ix=new Uint16Array(buffer,start,count);
    if(count>scratch.length)scratch=new Uint16Array(count);
    const reduced=compactIndices88(ix,scratch),rendered=reduced||ix;
    let bounds=null,tree=null;
    if(pos>=0&&rendered.length>=step88*6){
      const p=new Float32Array(buffer,pos,size);
      if(meta.prepareTrees){
        bounds=new Float32Array(6*Math.ceil(rendered.length/step88));
        tree=prepareTree(rendered,p,bounds);
      }else bounds=clipBounds88(rendered,p);
    }
    indices.push(tree?[i,reduced,bounds,tree]:[i,reduced,bounds]);
    // In the CSP fallback keep the same index candidates and clip data.
    // Yield between complete records, never in the middle of an index run.
    if(budget&&performance.now()>=budget.deadline)await yieldRegion88(budget);
  }
  if(times){
    times.unpackMs=unpacked-start;
    times.verifyMs=verified-unpacked;
    times.prepareMs=performance.now()-verified;
  }
  return directory?{buffer,indices,directory}:{buffer,indices};
}

// The outdoor lighting manifest hashes compressed bytes. Verify that
// distinct contract before sharing the region inflater and its yield points.
export async function decodeField105(wire,meta,cooperative=false,signal){
  checkActive(signal);
  const {file,wireBytes,sha256,bytes}=meta;
  if(wire.byteLength!==wireBytes)throw Error('Incomplete outdoor field '+file);
  if(globalThis.crypto?.subtle){
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',wire));
    const hash=Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');
    if(hash!==sha256)throw Error('Outdoor field revision mismatch '+file);
  }
  checkActive(signal);
  const dest=new Uint8Array(bytes);
  await inflate(new Uint8Array(wire),dest,file,cooperative?{deadline:performance.now()+1.25,signal}:null);
  checkActive(signal);
  return {buffer:dest.buffer,indices:[]};
}

// No nested workers, network fetches or separate caches. The owner transfers
// each page once in each direction and shuts down this worker on completion.
if(typeof DedicatedWorkerGlobalScope!=='undefined'&&globalThis instanceof DedicatedWorkerGlobalScope){
  globalThis.onmessage=async({data:{id,wire,meta,runs,field}})=>{
    try{
      const times={},result=field?await decodeField105(wire,meta):await decodeRegion88(wire,meta,runs,times);
      const transfer=[result.buffer];
      if(result.directory)transfer.push(result.directory.records.buffer,result.directory.bounds.buffer);
      for(const [,ix,boxes,tree] of result.indices){
        if(ix)transfer.push(ix.buffer);
        if(boxes)transfer.push(boxes.buffer);
        if(tree)transfer.push(tree.buffer);
      }
      postMessage({id,result,times},transfer);
    }catch(e){postMessage({id,error:String(e.message||e)});}
  };
}
