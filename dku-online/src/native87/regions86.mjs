// Region records are slices of the same GLB, not replacement LODs. Store the
// node order and local bounds up front so all scene and placement IDs survive
// streaming, including the objects with off-centre pivots.
import * as T from 'three';
import {decodeRegion88,yieldRegion88,decodeField105} from './region-codec88.mjs';
import {art} from './public-assets.mjs';

// The portable packer embeds the self-contained worker module here.
const bundledRegionCodec=null;
const pause=ms=>new Promise(done=>setTimeout(done,ms));
function distance(g,x,z){
  const [l,b,r,t]=g.bounds;
  return Math.max(0,l-x,x-r)**2+Math.max(0,b-z,z-t)**2;
}
// A broad page bounds several disjoint buildings. Rank spawn and route
// candidates by their placed geometry. Keep the original page rectangle for
// the 90 m safety test: hints are never authority for visibility.
function nearest(p,x,z){
  let best=Infinity;
  for(const e of p.records){
    if(!e.bounds)return distance(p,x,z);
    best=Math.min(best,distance(e,x,z));
  }
  return best;
}
async function timedRead(file,read){
  let timer;
  try{
    return await Promise.race([read(),new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Error('Region read timed out '+file)),45000);
    })]);
  }finally{clearTimeout(timer);}
}
function decoder(field=false,closed=null){
  let worker=null,sequence=0,localURL=null;
  const pending=new Map();
  function revoke(){
    if(localURL){URL.revokeObjectURL(localURL);localURL=null;}
  }
  function stop(){
    revoke();
    worker?.terminate();worker=null;
    for(const job of pending.values()){
      clearTimeout(job.timer);job.reject(Error('Region worker stopped'));
    }
    pending.clear();
  }
  if(typeof Worker==='function'&&(bundledRegionCodec||globalThis.location?.protocol!=='file:')){
    try{
      if(bundledRegionCodec)localURL=URL.createObjectURL(new Blob([bundledRegionCodec],{type:'text/javascript'}));
      worker=new Worker(localURL||new URL('./region-codec88.mjs',import.meta.url),{type:localURL?'classic':'module',name:field?'Campus lighting':'Campus regions'});
      worker.onerror=event=>{event.preventDefault();stop();};
      worker.onmessageerror=stop;
      worker.onmessage=({data:{id,result,error,times}})=>{
        revoke();
        const job=pending.get(id);
        if(!job)return;
        clearTimeout(job.timer);pending.delete(id);
        if(error)job.reject(Error(error));
        else{Object.assign(job.times,times);job.resolve(result);}
      };
    }catch{stop();}
  }
  async function get(c,runs=[]){
    const path='pack/'+c.file,times=c.times,start=performance.now();
    times.attempts++;
    const wire=await timedRead(c.file,async()=>{
      if(bundledRegionCodec&&globalThis.DKU82?.packedRegion&&!c.encoding)
        return globalThis.DKU82.packedRegion(path);
      const response=await art(path);
      if(!response.ok)throw Error(c.file+' unavailable');
      return response.arrayBuffer();
    });
    if(closed?.())throw Error('Field load cancelled');
    times.readMs+=performance.now()-start;
    times.inputBytes=Array.isArray(wire)?wire.reduce((n,[,part])=>n+part.length,0):wire.byteLength;
    times.worker=!!worker;
    if(!worker)return field?decodeField105(wire,c,true):decodeRegion88(wire,c,runs,times,true);
    const {file,bytes,encoding,wireBytes,sha256}=c;
    return new Promise((resolve,reject)=>{
      const id=++sequence;
      pending.set(id,{resolve,reject,times,timer:setTimeout(stop,30000)});
      try{worker.postMessage({id,wire,field,meta:{file,bytes,encoding,wireBytes,sha256},runs},Array.isArray(wire)?[]:[wire]);}
      catch(error){
        // A synchronous failure normally leaves the transfer attached.
        // Reuse it instead of stalling for another fetch of the same page.
        clearTimeout(pending.get(id)?.timer);pending.delete(id);stop();
        if(!Array.isArray(wire)&&!wire.byteLength){reject(error);return;}
        times.worker=false;
        resolve(field?decodeField105(wire,c,true):decodeRegion88(wire,c,runs,times,true));
      }
    });
  }
  return {get,stop,get active(){return !!worker;}};
}
// Keep the 6 shadow maps and 18 reflection probes off the region queue.
// One short-lived worker services both via transferable buffers. If module
// workers are blocked the same decoder runs cooperatively on the main thread.
export function fieldReader105(){
  let closed=false;
  const codec=decoder(true,()=>closed);
  return {
    async read(entry,size){
      const c={file:entry.file,wireBytes:entry.bytes,sha256:entry.sha256,bytes:size,
        encoding:'gzip',times:{attempts:0,readMs:0}};
      try{return new Uint8Array((await codec.get(c)).buffer);}
      catch(error){
        if(closed||!c.times.worker||codec.active)throw error;
        codec.stop(); // A transfer may have detached the original buffer.
        return new Uint8Array((await codec.get(c)).buffer);
      }
    },
    close(){closed=true;codec.stop();}
  };
}
export async function campusLibrary(data,point){
  const m=await timedRead('iris86.json',async()=>{
    const file=await art('pack/iris86.json');
    if(!file.ok)throw Error('Missing region index');
    return file.json();
  }),source=data.assets['iris.bin'];
  if(m.version!==1||m.sha256!==source.sha256||m.length!==source.bytes)throw Error('Campus regions do not match this version');
  const pages=m.chunks.map((chunk,id)=>({...chunk,id,records:[],state:0,urgent:false,onscreen:false,
    times:{attempts:0,readMs:0,publishMs:0,slices:0}}));
  const decode=decoder();
  let shared;
  try{({buffer:shared}=await decode.get(pages[0]));}
  catch(error){
    // A CSP or worker startup failure may occur after the transfer.
    // Retry once with a fresh response on the compatible local path.
    decode.stop();
    ({buffer:shared}=await decode.get(pages[0]));
  }
  pages[0].state=2;
  try{return await assemble(m,pages,point,shared,decode,data.iris?.campus);}
  catch(error){decode.stop();throw error;}
}
async function assemble(m,pages,point,shared,decode,places){
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(shared,20,m.header-28)));
  if(doc.nodes.length!==m.nodes.length||doc.bufferViews.length!==m.slots.length)throw Error('Mismatch in campus node table');
  const children=[];
  function attach(entry,bytes,g=entry.geometry){
    const {primitive:p,page}=entry;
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
  const transform=new T.Matrix4(),scale=new T.Vector3(),placed=new T.Box3();
  let setupDeadline=performance.now()+2;
  for(const [i,node] of doc.nodes.entries()){
    // Creating all shared buffers and placement boxes can block the loading
    // screen for a full frame on mobile. No geometry is exposed until done.
    if(i&&i%32===0&&performance.now()>=setupDeadline){
      await yieldRegion88();
      setupDeadline=performance.now()+2;
    }
    const page=pages[m.nodes[i]],g=new T.BufferGeometry(),p=doc.meshes[node.mesh].primitives[0];
    const a=doc.accessors[p.attributes.POSITION];
    g.boundingBox=new T.Box3(new T.Vector3().fromArray(a.min),new T.Vector3().fromArray(a.max));
    const entry={geometry:g,name:node.name,page,primitive:p};
    children.push(entry);
    if(page.id===0)attach(entry,shared);
    else{
      g.userData.waiting86=page.id;page.records.push(entry);
      const site=places?.[node.name]?.[0];
      if(site){
        const [u,h,v,k,yaw]=site;
        transform.makeRotationY(yaw).scale(scale.setScalar(k)).setPosition(u,h,v);
        placed.copy(g.boundingBox).applyMatrix4(transform).expandByScalar(2);
        entry.bounds=[placed.min.x,placed.min.z,placed.max.x,placed.max.z];
      }
    }
  }
  const zones=pages.slice(1);
  let [x,z]=point,remaining=zones.length,workers=0,disposed=false,background=false,error=null;
  let resolve,cut=null,batches=null,requireFull=true;
  const complete=new Promise(done=>{resolve=done});
  // Two concurrent responses at most. Explicit travel can jump the queue,
  // even while offline staging is working through distant map regions.
  const saver=globalThis.document?.documentElement?.hasAttribute?.('data-stream115')??navigator.connection?.saveData;
  const width=saver?1:2;
  let priming=false,stagedBytes=0,peakStagedBytes=0,blockedAt=0,blockedMs=0;
  let wakeBind;
  const bound=new Promise(resolve=>{wakeBind=resolve;});
  let tick=0,heading=0,routeStart=null,routeEnd=null,routePath=null,routeCursor=-1;
  let backgroundTimer=0,quietUntil=0,idleDeadline=0;
  const cold=[0];
  const stamp=()=>performance.now();
  function hold(p,idle){
    return new Promise(done=>{
      let handle,timer;
      const resume=()=>{
        clearTimeout(timer);
        if(idle)globalThis.cancelIdleCallback?.(handle);
        else globalThis.cancelAnimationFrame?.(handle);
        p.resume=null;done();
      };
      p.resume=resume;
      if(idle)handle=requestIdleCallback(resume,{timeout:60});
      else if(globalThis.requestAnimationFrame&&!globalThis.document?.hidden){
        handle=requestAnimationFrame(resume);
        timer=setTimeout(resume,55);
      }else timer=setTimeout(resume,0);
    });
  }
  const earlyIndices=new Map(),earlyBounds=[];
  async function work(p){
    p.state=1;workers++;
    p.times.queueMs=p.queued===undefined?0:stamp()-p.queued;
    try{
      // Prepare only page-local index candidates. The basketball fences
      // have a separate filter and shared data cannot be transferred away.
      const runs=[];
      for(let i=0;i<p.records.length;i++){
        const e=p.records[i],a=doc.accessors[e.primitive.indices],slot=m.slots[a.bufferView];
        if(slot[0]===p.id&&a.count>=6&&(!batches||batches[e.name].material.name==='Relief')&&
           e.name!=='fw44Sport'&&e.name!=='farfw44Sport'){
          const pos=doc.accessors[e.primitive.attributes.POSITION],v=m.slots[pos.bufferView];
          const {boundingSphere:s,boundingBox:b}=e.geometry;
          const warm=v[0]===p.id&&(s?s.radius>6:b.min.distanceToSquared(b.max)>12**2);
          runs.push([i,slot[1],a.count,warm?v[1]:-1,pos.count*3]);
        }
      }
      let decoded;
      try{decoded=await decode.get(p,runs)}catch{
        await pause(150);
        if(disposed)return;
        decoded=await decode.get(p,runs);
      }
      if(disposed)return;
      // A decoded page retains its slot until commit. Thus at most two
      // decoded pages can be staged, even while bind() waits for shaders.
      let size=decoded.buffer.byteLength;
      for(const [,ix,boxes] of decoded.indices)size+=(ix?.byteLength||0)+(boxes?.byteLength||0);
      stagedBytes+=size;peakStagedBytes=Math.max(peakStagedBytes,stagedBytes);
      try{
        if(priming&&!cut)await bound;
        if(!disposed&&background&&!p.urgent&&!p.onscreen&&globalThis.requestIdleCallback)
          await hold(p,true);
        if(!disposed)await publish(p,decoded);
      }finally{stagedBytes-=size;}
    }catch(e){
      if(!disposed){
        error=p.error=Error(p.file+': '+(e.message||e.name||String(e)),{cause:e});
        p.state=3;resolve(false);
      }
    }finally{
      workers--;
      // Throttle discretionary transfers without holding a critical slot.
      if(background&&remaining&&!p.urgent&&!p.onscreen&&!disposed&&!backgroundTimer)
        backgroundTimer=setTimeout(()=>{backgroundTimer=0;pump();},20);
      pump();
    }
  }
  async function publish(p,decoded){
    const ready=[],candidates=new Map();
    for(const item of decoded.indices)candidates.set(item[0],item);
    let i=0,deadline=stamp()+(p.urgent||p.onscreen?1.6:1);
    while(i<p.records.length){
      const start=stamp();
      const slice=[],reduced=cut?new Map():earlyIndices;
      do{
        const entry=p.records[i],row=candidates.get(i++);
        // Prepare pending attributes on a detached geometry. Even an
        // exception or disposal between slices cannot expose half a page.
        const g=new T.BufferGeometry(),target=entry.geometry;
        g.groups=target.groups;g.drawRange=target.drawRange;
        attach(entry,decoded.buffer,g);
        if(row)reduced.set(cut?g:target,row[1]);
        if(cut)slice.push({geometry:g,material:batches[entry.name].material});
        ready.push({target,g,row});
      }while(i<p.records.length&&slice.length<16&&stamp()<deadline);
      if(cut)cut(slice,reduced);
      p.times.slices++;
      p.times.publishMs+=stamp()-start;
      if(i<p.records.length&&stamp()>=deadline){
        await hold(p,false);
        if(disposed)return;
        deadline=stamp()+(p.urgent||p.onscreen?1.6:1);
      }
    }
    const commit=stamp();
    for(const {target,g,row} of ready){
      target.attributes=g.attributes;target.setIndex(g.index);
      if(row?.[2]){
        const [,ix,boxes]=row;
        if(!cut)earlyBounds.push([target,ix,boxes]);
        else if(!ix||g.index.array===ix)target.userData.clipBounds88=boxes;
      }
      target.userData.waiting86=0;
    }
    p.times.publishMs+=stamp()-commit;
    // The visibility cache may reuse the previous instance list while
    // the camera is stationary. Restore just the suppressed active meshes.
    if(p.hidden){
      for(const o of p.hidden)if(o.count>0)o.visible=true;
      p.hidden.clear();
    }
    p.state=2;remaining--;
    if(!remaining){globalThis.document?.removeEventListener?.('visibilitychange',pump);decode.stop();clearTimeout(backgroundTimer);resolve(true);}
  }
  function pump(){
    if(disposed)return;
    // Background staging may resume on visibilitychange. Urgent geometry
    // still gates movement and door jumps, including across a tab switch.
    let idleAllowed=background&&!globalThis.document?.hidden&&!backgroundTimer;
    if(idleAllowed&&!workers&&remaining){
      // Give a burst of motion time to reveal its actual destination. Never
      // defer visible requests, and keep offline staging moving on long walks.
      const now=stamp();
      if(!idleDeadline)idleDeadline=now+500;
      const delay=Math.min(quietUntil,idleDeadline)-now;
      if(delay>0){
        idleAllowed=false;
        backgroundTimer=setTimeout(()=>{backgroundTimer=0;pump();},Math.ceil(delay));
      }
    }
    while(workers<width){
      let best=null,value=Infinity;
      for(const p of zones){
        if(p.state||(!p.urgent&&!p.onscreen&&!idleAllowed))continue;
        const score=(p.onscreen||p.urgent?nearest(p,x,z):p.hint??distance(p,x,z))
          +p.bytes/8192-(p.onscreen?2e8:p.urgent?1e8:0);
        if(score<value){value=score;best=p;}
      }
      // Reserve the second slot for a turn or a map jump instead of
      // letting two far-away requests delay the new point of interest.
      if(!best||(!best.urgent&&!best.onscreen&&workers))break;
      if(!best.urgent&&!best.onscreen)idleDeadline=0;
      work(best);
    }
  }
  // The first lens can see far beyond the guaranteed circle. Request only
  // the pages that intersect its forward cone while other models and shaders
  // are being prepared. These are hints, never a substitute for visible().
  function prime(places,yaw,angle,aspect){
    if(disposed||saver)return;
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
        p.onscreen=true;p.queued??=stamp();
        break;
      }
    }
    pump();
  }
  // Angle and route hints affect the idle slot only. Re-evaluate on a
  // quick turn without doing a full placement walk on every frame.
  function predict(yaw,speed){
    if(!Number.isFinite(yaw)||width===1)return;
    const now=stamp(),elapsed=now-tick,turn=Math.atan2(Math.sin(yaw-heading),Math.cos(yaw-heading));
    if(Math.abs(speed)>.15||tick&&Math.abs(turn)>.04)quietUntil=now+160;
    if(tick&&elapsed<130&&Math.abs(turn)<.18)return;
    const angle=yaw+(tick?Math.max(-.8,Math.min(.8,turn*180/Math.max(elapsed,32))):0);
    heading=yaw;tick=now;
    const lead=52+Math.min(58,Math.abs(speed||0)*4);
    const u=x-Math.sin(angle)*lead,v=z-Math.cos(angle)*lead;
    for(const p of zones){
      if(p.state)continue;
      let hint=Math.min(nearest(p,x,z)+1600,nearest(p,u,v));
      if(routeStart)hint=Math.min(hint,nearest(p,...routeStart)+400,nearest(p,...routeEnd)+4200);
      p.hint=hint;
    }
  }
  function route(points,cursor,world){
    if(!remaining||disposed||width===1||points===routePath&&cursor===routeCursor)return;
    routePath=points;routeCursor=cursor;tick=0;
    const last=points?.length-1;
    if(!(last>=0)){routeStart=routeEnd=null;return;}
    const at=i=>world(points[i][0],points[i][1],'campus');
    routeStart=at(Math.min(last,Math.max(0,cursor+3)));
    routeEnd=at(last);
  }
  function nearby(u,v,radius=32){
    x=u;z=v;requireFull=true;tick=0;routePath=routeStart=routeEnd=null;
    for(const p of zones){
      p.onscreen=false;
      p.hint=undefined;
      p.urgent=p.state<2&&nearest(p,x,z)<=radius**2;
      if(p.urgent){p.queued??=stamp();p.resume?.();}
    }
    pump();
  }
  // Start with common objects and a small guaranteed area around the saved
  // player position. The actual frustum promotes any additional visible zone.
  const nearbyFirst=zones.filter(p=>nearest(p,x,z)<32**2)
    .sort((a,b)=>nearest(a,x,z)-nearest(b,x,z)||a.bytes-b.bytes);
  for(const p of nearbyFirst){cold.push(p.id);p.queued=stamp();}
  let next=0;
  async function fill(){
    // A small adjacent page can finish much earlier than its neighbour.
    // Keep both slots occupied without waiting at a per-pair barrier.
    while(!error&&next<nearbyFirst.length)await work(nearbyFirst[next++]);
  }
  await Promise.all(Array.from({length:width},fill));
  if(error)throw error;
  if(!remaining){decode.stop();resolve(true);}
  const stream={
    complete,earlyIndices,
    bind(groups,compact){
      batches=groups;cut=compact;priming=false;
      for(const p of zones)for(const entry of p.records){
        const mesh=batches[entry.name];
        if(!mesh||mesh.instanceMatrix.count!==1)throw Error('Region layout changed '+entry.name);
      }
      // A non-Relief material may have rejected its worker candidate.
      // Cache clipping bounds only for the actual final index ordering.
      for(const [g,ix,bounds] of earlyBounds){
        if(!ix||g.index.array===ix)g.userData.clipBounds88=bounds;
      }
      earlyBounds.length=0;earlyIndices.clear();
      wakeBind();
    },
    nearby,prime,route,
    diagnostics(){
      return {remaining,workers,width,background,disposed,stagedBytes,peakStagedBytes,
        blockedMs:blockedMs+(blockedAt?stamp()-blockedAt:0),cold:cold.slice(),
        pages:pages.map(p=>({id:p.id,file:p.file,state:p.state,bytes:p.bytes,
          error:p.error?.message,urgent:p.urgent,onscreen:p.onscreen,...p.times}))};
    },
    visible(active,eye,walking=false,yaw,speed=0){
      if(!remaining||disposed){
        if(blockedAt){blockedMs+=stamp()-blockedAt;blockedAt=0;}
        return true;
      }
      x=eye.x;z=eye.z;
      // Promote only this camera's requests. Old turns must not keep
      // priority over an explicit jump or the current near field.
      predict(yaw,speed);
      for(const p of zones){p.onscreen=false;p.urgent=false;}
      let ready=true,waiting=false;
      for(let i=0;i<active.length;i++){
        const o=active[i],id=o.geometry.userData.waiting86;
        if(!id)continue;
        const p=pages[id];
        if(p.error)throw p.error;
        if(!p.onscreen){
          waiting=p.onscreen=true;p.queued??=stamp();
          p.resume?.();
        }
        // Gate spawn, jumps and near geometry exactly as before. If only
        // distant props are missing, continue drawing the resident campus.
        // The normal visibility pass restores each batch next frame.
        if(walking&&!requireFull&&distance(p,x,z)>90*90){
          (p.hidden??=new Set()).add(o);o.visible=false;
        }
        else ready=false;
      }
      if(waiting)pump();
      if(ready){
        requireFull=false;
        if(blockedAt){blockedMs+=stamp()-blockedAt;blockedAt=0;}
      }else if(!blockedAt)blockedAt=stamp();
      return ready;
    },
    start(){
      if(!background&&!disposed){
        background=true;
        if(remaining)globalThis.document?.addEventListener?.('visibilitychange',pump);
        // Headless consumers can request the full scene without materials.
        if(priming&&!cut){priming=false;wakeBind();}
        for(const p of zones)if(!p.state)p.queued??=stamp();
        pump();
      }
      return complete;
    },
    dispose(){
      globalThis.document?.removeEventListener?.('visibilitychange',pump);disposed=true;decode.stop();wakeBind();clearTimeout(backgroundTimer);
      for(const p of zones){p.resume?.();p.hidden?.clear();}
      earlyBounds.length=0;earlyIndices.clear();
      resolve(false);
    }
  };
  return {children,stream};
}
