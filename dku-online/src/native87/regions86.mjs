// Region records are slices of the same GLB, not replacement LODs. Store the
// node order and local bounds up front so all scene and placement IDs survive
// streaming, including the objects with off-centre pivots.
import * as T from 'three';
import {decodeRegion88} from './region-codec88.mjs';
import {art} from './public-assets.mjs';

const pause=ms=>new Promise(done=>setTimeout(done,ms));
function distance(g,x,z){
  const [l,b,r,t]=g.bounds;
  return Math.max(0,l-x,x-r)**2+Math.max(0,b-z,z-t)**2;
}
function decoder(){
  let worker=null,sequence=0;
  const pending=new Map();
  function stop(){
    worker?.terminate();worker=null;
    for(const job of pending.values()){
      clearTimeout(job.timer);job.reject(Error('Region worker stopped'));
    }
    pending.clear();
  }
  if(typeof Worker==='function'&&globalThis.location?.protocol!=='file:'){
    try{
      worker=new Worker(new URL('./region-codec88.mjs',import.meta.url),{type:'module',name:'Campus regions'});
      worker.onerror=event=>{event.preventDefault();stop();};
      worker.onmessageerror=stop;
      worker.onmessage=({data:{id,result,error}})=>{
        const job=pending.get(id);
        if(!job)return;
        clearTimeout(job.timer);pending.delete(id);
        if(error)job.reject(Error(error));else job.resolve(result);
      };
    }catch{stop();}
  }
  async function get(c,runs=[]){
    const response=await art('pack/'+c.file);
    if(!response.ok)throw Error(c.file+' unavailable');
    const wire=await response.arrayBuffer();
    // Local file adapters already decompress their own independent pieces.
    // Retain the original in-thread compactRelief pass if workers are blocked.
    if(!worker)return decodeRegion88(wire,c,[]);
    const {file,bytes,encoding,wireBytes,sha256}=c;
    return new Promise((resolve,reject)=>{
      const id=++sequence;
      pending.set(id,{resolve,reject,timer:setTimeout(stop,30000)});
      try{worker.postMessage({id,wire,meta:{file,bytes,encoding,wireBytes,sha256},runs},[wire]);}
      catch{stop();}
    });
  }
  return {get,stop};
}
export async function campusLibrary(data,point){
  const file=await art('pack/iris86.json');
  if(!file.ok)throw Error('Missing region index');
  const m=await file.json(),source=data.assets['iris.bin'];
  if(m.version!==1||m.sha256!==source.sha256||m.length!==source.bytes)throw Error('Campus regions do not match this version');
  const pages=m.chunks.map((chunk,id)=>({...chunk,id,records:[],state:0,urgent:false}));
  const decode=decoder();
  let shared;
  try{({buffer:shared}=await decode.get(pages[0]));}
  catch(error){
    // A CSP or worker startup failure may occur after the transfer.
    // Retry once with a fresh response on the compatible local path.
    decode.stop();
    ({buffer:shared}=await decode.get(pages[0]));
  }
  try{return await assemble(m,pages,point,shared,decode);}
  catch(error){decode.stop();throw error;}
}
async function assemble(m,pages,point,shared,decode){
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(shared,20,m.header-28)));
  if(doc.nodes.length!==m.nodes.length||doc.bufferViews.length!==m.slots.length)throw Error('Mismatch in campus node table');
  const children=[];
  function attach(entry,bytes){
    const {geometry:g,primitive:p,page}=entry;
    function bind(key,arrayType,size,norm=false){
      const a=doc.accessors[key],id=a.bufferView,v=doc.bufferViews[id],slot=m.slots[id];
      if(slot[0]!==0&&slot[0]!==page.id||v.byteLength!==a.count*size*arrayType.BYTES_PER_ELEMENT)
        throw Error('Invalid region attribute '+id);
      return new T.BufferAttribute(new arrayType(slot[0]?bytes:shared,slot[1],a.count*size),size,norm);
    }
    g.setAttribute('position',bind(p.attributes.POSITION,Float32Array,3));
    g.setAttribute('color',bind(p.attributes.COLOR_0,Uint8Array,4,true));
    if(p.attributes.TEXCOORD_0!==undefined)g.setAttribute('uv',bind(p.attributes.TEXCOORD_0,Float32Array,2));
    const indices=bind(p.indices,Uint16Array,1);
    // The six low nets are part of two fence prototypes. Filter the immutable
    // stream once after verification, leaving light poles and perimeter intact.
    if(entry.name==='fw44Sport'||entry.name==='farfw44Sport'){
      const xyz=g.attributes.position.array,inside=new Uint8Array(xyz.length/3);
      for(let k=0;k<inside.length;k++){
        const x=xyz[3*k],z=xyz[3*k+2];
        inside[k]=+(Math.abs(Math.abs(.9794*x-.2018*z)-6.916)<.7 && Math.abs(.174*x+.9845*z)<15);
      }
      const old=indices.array,kept=new Uint16Array(old.length);let n=0;
      for(let k=0;k<old.length;k+=3){
        const a=old[k],b=old[k+1],c=old[k+2];
        if(inside[a]&&inside[b]&&inside[c])continue;
        kept[n++]=a;kept[n++]=b;kept[n++]=c;
      }
      if(n!==(entry.name==='fw44Sport'?3766:3494)*3)throw Error('Unexpected court geometry');
      g.setIndex(new T.BufferAttribute(kept.subarray(0,n),1));
    }else g.setIndex(indices);
    g.userData.waiting86=0;
  }
  for(const [i,node] of doc.nodes.entries()){
    const page=pages[m.nodes[i]],g=new T.BufferGeometry(),p=doc.meshes[node.mesh].primitives[0];
    const a=doc.accessors[p.attributes.POSITION];
    g.boundingBox=new T.Box3(new T.Vector3().fromArray(a.min),new T.Vector3().fromArray(a.max));
    const entry={geometry:g,name:node.name,page,primitive:p};
    children.push(entry);
    if(page.id===0)attach(entry,shared);
    else{g.userData.waiting86=page.id;page.records.push(entry);}
  }
  const zones=pages.slice(1);
  let [x,z]=point,remaining=zones.length,workers=0,disposed=false,background=false,error=null;
  let resolve,cut=null,batches=null,requireFull=true;
  const complete=new Promise(done=>{resolve=done});
  // Two concurrent responses at most. Explicit travel can jump the queue,
  // even while offline staging is working through distant map regions.
  const width=navigator.connection?.saveData?1:2;
  let priming=false;
  async function work(p){
    p.state=1;workers++;
    try{
      // Prepare only page-local index candidates. The basketball fences
      // have a separate filter and shared data cannot be transferred away.
      const runs=[];
      if(cut||priming)for(let i=0;i<p.records.length;i++){
        const e=p.records[i],a=doc.accessors[e.primitive.indices],slot=m.slots[a.bufferView];
        if(slot[0]===p.id&&a.count>=6&&(!batches||batches[e.name].material.name==='Relief')&&
           e.name!=='fw44Sport'&&e.name!=='farfw44Sport'){
          const pos=doc.accessors[e.primitive.attributes.POSITION],v=m.slots[pos.bufferView];
          const warm=v[0]===p.id&&(e.geometry.boundingSphere?.radius??Infinity)>6;
          runs.push([i,slot[1],a.count,warm?v[1]:-1,pos.count*3]);
        }
      }
      let decoded;
      try{decoded=await decode.get(p,runs)}catch{
        await pause(150);
        if(disposed)return;
        decoded=await decode.get(p,runs);
      }
      // Leave background decompression and index compaction away from
      // pointer events. Never delay work that is needed by this camera.
      if(background&&!p.urgent&&!p.onscreen&&globalThis.requestIdleCallback)
        await new Promise(done=>requestIdleCallback(done,{timeout:60}));
      if(disposed)return;
      // Early pages can finish while materials are still being assembled.
      // Defer publishing these attributes until bind has all final batches.
      if(priming&&!cut)p.staged=decoded;
      else publish(p,decoded);
    }catch(e){error=p.error=e;p.state=3;resolve(false);}
    finally{
      if(background&&!p.urgent&&!p.onscreen&&!disposed)await pause(20);
      workers--;pump();
    }
  }
  function publish(p,decoded){
    for(const entry of p.records)attach(entry,decoded.buffer);
    if(cut){
      const reduced=new Map();
      for(const [i,ix] of decoded.indices)reduced.set(p.records[i].geometry,ix);
      cut(p.records.map(e=>batches[e.name]),reduced);
      for(const [i,ix,bounds] of decoded.indices){
        const g=p.records[i].geometry;
        if(bounds&&(!ix||g.index.array===ix))g.userData.clipBounds88=bounds;
      }
    }
    // The visibility cache may reuse the previous instance list while
    // the camera is stationary. Restore just the suppressed active meshes.
    if(p.hidden){
      for(const o of p.hidden)if(o.count>0)o.visible=true;
      p.hidden.clear();
    }
    p.state=2;remaining--;
    if(!remaining){decode.stop();resolve(true);}
  }
  function pump(){
    if(disposed)return;
    while(workers<width){
      let best=null,value=Infinity;
      for(const p of zones){
        if(p.state||(!p.urgent&&!p.onscreen&&!background))continue;
        const score=distance(p,x,z)-(p.onscreen?2e8:p.urgent?1e8:0);
        if(score<value){value=score;best=p;}
      }
      // Reserve the second slot for a turn or a map jump instead of
      // letting two far-away requests delay the new point of interest.
      if(!best||(!best.urgent&&!best.onscreen&&workers))break;
      work(best);
    }
  }
  // The first lens can see far beyond the guaranteed circle. Request only
  // the pages that intersect its forward cone while other models and shaders
  // are being prepared. These are hints, never a substitute for visible().
  function prime(places,yaw,angle,aspect){
    if(disposed||navigator.connection?.saveData)return;
    priming=true;
    const bound=new T.Sphere();
    const sin=Math.sin(yaw),cos=Math.cos(yaw),ca=Math.cos(angle),sa=Math.sin(angle);
    const tan=Math.tan(24*Math.PI/180)*aspect;
    for(const p of zones){
      if(p.state)continue;
      for(const e of p.records){
        const site=places[e.name]?.[0],sphere=e.geometry.boundingSphere||e.geometry.boundingBox.getBoundingSphere(bound);
        if(!site||!sphere)continue;
        const [a,h,b,k,rotation]=site,c=sphere.center;
        const co=Math.cos(rotation),si=Math.sin(rotation);
        const dx=a+(c.x*co+c.z*si)*k-x,dz=b+(-c.x*si+c.z*co)*k-z;
        const radius=sphere.radius*Math.abs(k)+2;
        const depth=5.35-(dx*sin+dz*cos)*ca-(h+c.y*k-1)*sa;
        if(depth< -radius||depth>210+radius)continue;
        if(Math.abs(dx*cos-dz*sin)>tan*(depth+radius)+radius)continue;
        p.onscreen=true;
        break;
      }
    }
    pump();
  }
  function nearby(u,v,radius=125){
    x=u;z=v;requireFull=true;
    for(const p of zones)p.onscreen=false;
    for(const p of zones)if(p.state===0)p.urgent=distance(p,x,z)<=radius**2;
    pump();
  }
  // Start with common objects and a small guaranteed area around the saved
  // player position. The actual frustum promotes any additional visible zone.
  const nearbyFirst=zones.filter(p=>distance(p,x,z)<125**2);
  for(let i=0;i<nearbyFirst.length;i+=width){
    await Promise.all(nearbyFirst.slice(i,i+width).map(work));
    if(error)throw error;
  }
  const stream={
    complete,
    bind(groups,compact){
      batches=groups;cut=compact;priming=false;
      for(const p of zones)for(const entry of p.records){
        const mesh=batches[entry.name];
        if(!mesh||mesh.instanceMatrix.count!==1)throw Error('Region layout changed '+entry.name);
      }
      for(const p of zones)if(p.staged){
        publish(p,p.staged);p.staged=null;
      }
    },
    nearby,prime,
    visible(active,eye,walking=false){
      if(!remaining||disposed)return true;
      x=eye.x;z=eye.z;
      // Promote only this camera's requests. Old turns must not keep
      // priority over an explicit jump or the current near field.
      for(const p of zones)p.onscreen=false;
      let ready=true,waiting=false;
      for(let i=0;i<active.length;i++){
        const o=active[i],id=o.geometry.userData.waiting86;
        if(!id)continue;
        const p=pages[id];
        if(p.error)throw p.error;
        waiting=p.onscreen=true;
        // Gate spawn, jumps and near geometry exactly as before. If only
        // distant props are missing, continue drawing the resident campus.
        // The normal visibility pass restores each batch next frame.
        if(walking&&!requireFull&&distance(p,x,z)>90*90){
          (p.hidden??=new Set()).add(o);o.visible=false;
        }
        else ready=false;
      }
      if(waiting)pump();
      if(ready)requireFull=false;
      return ready;
    },
    start(){if(!background){background=true;pump();}return complete;},
    dispose(){disposed=true;decode.stop();resolve(false);}
  };
  return {children,stream};
}
