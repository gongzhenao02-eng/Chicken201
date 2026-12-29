// Region records are slices of the same GLB, not replacement LODs. Store the
// node order and local bounds up front so all scene and placement IDs survive
// streaming, including the objects with off-centre pivots.
import * as T from 'three';
import {decodeRegion88,decodeField105,yieldRegion88,recordWidth117,stageTree118} from './region-codec88.mjs';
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
async function timedRead(file,read,active){
  const controller=new AbortController();
  const {signal}=controller;
  active?.add(controller);
  let timer,onAbort;
  try{
    const cancelled=new Promise((_,reject)=>{
      onAbort=()=>reject(signal.reason||Error('Region read cancelled '+file));
      signal.addEventListener('abort',onAbort,{once:true});
      timer=setTimeout(()=>controller.abort(Error('Region read timed out '+file)),45000);
    });
    return await Promise.race([read(signal),cancelled]);
  }finally{
    active?.delete(controller);
    signal.removeEventListener('abort',onAbort);
    clearTimeout(timer);
  }
}
function decoder(field=false){
  let worker=null,sequence=0,localURL=null;
  const pending=new Map(),reads=new Set(),lifetime=new AbortController();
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
      worker=new Worker(localURL||new URL('./region-codec88.mjs',import.meta.url),{type:localURL?'classic':'module',name:field?'Outdoor lighting':'Campus regions'});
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
  function close(){
    // stop() alone also runs when falling back from a refused worker.
    // Only final shutdown cancels unrelated transport jobs.
    lifetime.abort();
    for(const controller of reads)controller.abort();
    reads.clear();stop();
  }
  async function get(c,runs=[],directory){
    const path='pack/'+c.file,times=c.times,start=performance.now();
    times.attempts++;
    const wire=await timedRead(c.file,async signal=>{
      if(bundledRegionCodec&&globalThis.DKU82?.packedRegion&&!c.encoding)
        return globalThis.DKU82.packedRegion(path);
      const response=await art(path,signal);
      if(!response.ok)throw Error(c.file+' unavailable');
      return response.arrayBuffer();
    },reads);
    c.privatePage=Array.isArray(wire)||c.encoding==='gzip';
    times.readMs+=performance.now()-start;
    times.inputBytes=Array.isArray(wire)?wire.reduce((n,[,part])=>n+part.length,0):wire.byteLength;
    times.worker=!!worker;
    const {file,bytes,encoding,wireBytes,sha256}=c;
    const meta={file,bytes,encoding,wireBytes,sha256,directory,prepareTrees:true};
    const local=()=>field?decodeField105(wire,meta,true,lifetime.signal):
      decodeRegion88(wire,meta,runs,times,true,lifetime.signal);
    if(!worker)return local();
    return new Promise((resolve,reject)=>{
      const id=++sequence;
      pending.set(id,{resolve,reject,times,timer:setTimeout(stop,30000)});
      try{worker.postMessage({id,wire,meta,runs,field},Array.isArray(wire)?[]:[wire]);}
      catch(error){
        // A synchronous failure normally leaves the transfer attached.
        // Reuse it instead of stalling for another fetch of the same page.
        clearTimeout(pending.get(id)?.timer);pending.delete(id);stop();
        if(!Array.isArray(wire)&&!wire.byteLength){reject(error);return;}
        times.worker=false;
        resolve(local());
      }
    });
  }
  return {get,stop,close,get active(){return !!worker;}};
}
// A short-lived queue for both outdoor fields. Keep the full page
// priority and cancellation budget available to the campus stream.
export function fieldReader105(){
  let closed=false;
  const codec=decoder(true);
  return {
    async read(entry,size){
      if(closed)throw Error("Outdoor reader closed");
      const c={file:entry.file,wireBytes:entry.bytes,sha256:entry.sha256,bytes:size,
        encoding:'gzip',times:{attempts:0,readMs:0}};
      try{return new Uint8Array((await codec.get(c)).buffer);}
      catch(error){
        if(closed||!c.times.worker||codec.active)throw error;
        codec.stop(); // A transfer may have detached the original buffer.
        return new Uint8Array((await codec.get(c)).buffer);
      }
    },
    close(){closed=true;codec.close();}
  };
}
export async function campusLibrary(data,point){
  const m=await timedRead('iris86.json',async signal=>{
    const file=await art('pack/iris86.json',signal);
    if(!file.ok)throw Error('Missing region index');
    return file.json();
  }),source=data.assets['iris.bin'];
  if(m.version!==1||m.sha256!==source.sha256||m.length!==source.bytes)throw Error('Campus regions do not match this version');
  const pages=m.chunks.map((chunk,id)=>({...chunk,id,records:[],state:0,urgent:false,onscreen:false,
    times:{attempts:0,readMs:0,publishMs:0,slices:0}}));
  // Send a small numeric lookup rather than cloning the nested manifest.
  const slots=new Uint32Array(m.slots.length*2);
  for(let i=0;i<m.slots.length;i++){
    const [owner,start]=m.slots[i];
    if(!Number.isInteger(owner)||!pages[owner]||!Number.isInteger(start)||start<0||start>=pages[owner].bytes)
      throw Error('Invalid region slot '+i);
    slots[i*2]=owner;slots[i*2+1]=start;
  }
  if(m.nodes.some(id=>!Number.isInteger(id)||!pages[id]))throw Error('Invalid region owner');
  const nodes=Uint32Array.from(m.nodes);
  const directory={header:m.header,nodes,slots,sizes:pages.map(p=>p.bytes)};
  const decode=decoder();
  let root;
  try{root=await decode.get(pages[0],[],directory);}
  catch(error){
    // A CSP or worker startup failure may occur after the transfer.
    // Retry once with a fresh response on the compatible local path.
    decode.stop();
    root=await decode.get(pages[0],[],directory);
  }
  pages[0].state=2;
  try{return await assemble(nodes,pages,point,root,decode,data.iris?.campus);}
  catch(error){decode.close();throw error;}
}
async function assemble(nodes,pages,point,root,decode,places){
  let {buffer:shared,directory:{names,bounds,records}}=root;
  const sharedRuns=new Map(root.indices.map(row=>[row[0],row]));
  root=null;
  const children=[],earlyIndices=new Map(),earlyBounds=[];
  let reusedIndexBytes=0,reusedIndices=0,preparedTreeBytes=0;
  function keepBounds(g,bounds,tree){
    g.userData.clipBounds88=bounds;
    if(tree&&preparedTreeBytes+tree.byteLength<=6*1024*1024){
      stageTree118(g,tree);
      preparedTreeBytes+=tree.byteLength;
    }
  }
  function attach(entry,bytes,g=entry.geometry){
    const row=entry.row;
    function bind(at,Type,size,norm=false){
      const k=row+at;
      const array=new Type(records[k]?bytes:shared,records[k+1],records[k+2]*size);
      return new T.BufferAttribute(array,size,norm);
    }
    g.setAttribute('position',bind(0,Float32Array,3));
    g.setAttribute('color',bind(3,Uint8Array,4,true));
    if(records[row+8])g.setAttribute('uv',bind(6,Float32Array,2));
    const indices=bind(9,Uint16Array,1);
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
  for(let i=0;i<nodes.length;i++){
    // Creating all shared buffers and placement boxes can block the loading
    // screen for a full frame on mobile. No geometry is exposed until done.
    if(i&&i%32===0&&performance.now()>=setupDeadline){
      await yieldRegion88();
      setupDeadline=performance.now()+2;
    }
    const page=pages[nodes[i]],g=new T.BufferGeometry(),name=names[i];
    g.boundingBox=new T.Box3(new T.Vector3().fromArray(bounds,i*6),new T.Vector3().fromArray(bounds,i*6+3));
    const entry={geometry:g,name,page,row:i*recordWidth117};
    children.push(entry);
    if(page.id===0){
      attach(entry,shared);
      const row=sharedRuns.get(i);
      if(row){
        earlyIndices.set(g,row[1]);
        if(row[2])earlyBounds.push([g,row[1],row[2],null,row[3]]);
        sharedRuns.delete(i);
      }
    }else{
      g.userData.waiting86=page.id;page.records.push(entry);
      const site=places?.[name]?.[0];
      if(site){
        const [u,h,v,k,yaw]=site;
        transform.makeRotationY(yaw).scale(scale.setScalar(k)).setPosition(u,h,v);
        placed.copy(g.boundingBox).applyMatrix4(transform).expandByScalar(2);
        entry.bounds=[placed.min.x,placed.min.z,placed.max.x,placed.max.z];
      }
    }
  }
  // Bounds now live on their geometries, so only the compact attachment
  // records need to survive while the remaining pages stream.
  names=bounds=nodes=null;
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
  let hintRevision=0,hintScans=0,hintX,hintZ,aheadX,aheadZ;
  const staging=[];
  let stagingCount=0,stagedRecords=0;
  let backgroundTimer=0;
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
  async function work(p){
    p.state=1;workers++;
    p.times.queueMs=p.queued===undefined?0:stamp()-p.queued;
    try{
      // Prepare only page-local index candidates. The basketball fences
      // have a separate filter and shared data cannot be transferred away.
      const runs=[];
      for(let i=0;i<p.records.length;i++){
        const e=p.records[i],r=e.row;
        if(records[r+9]===p.id&&records[r+11]>=6&&(!batches||batches[e.name].material.name==='Relief')&&
           e.name!=='fw44Sport'&&e.name!=='farfw44Sport'){
          const {boundingSphere:s,boundingBox:b}=e.geometry;
          const warm=records[r]===p.id&&(s?s.radius>6:b.min.distanceToSquared(b.max)>12**2);
          runs.push([i,records[r+10],records[r+11],warm?records[r+1]:-1,records[r+2]*3]);
        }
      }
      let decoded;
      try{decoded=await decode.get(p,runs)}catch{
        if(disposed)return;
        await pause(150);
        if(disposed)return;
        decoded=await decode.get(p,runs);
      }
      if(disposed)return;
      // A decoded page retains its slot until commit. Thus at most two
      // decoded pages can be staged, even while bind() waits for shaders.
      let size=decoded.buffer.byteLength;
      for(const [,ix,boxes,tree] of decoded.indices)
        size+=(ix?.byteLength||0)+(boxes?.byteLength||0)+(tree?.byteLength||0);
      stagedBytes+=size;peakStagedBytes=Math.max(peakStagedBytes,stagedBytes);
      try{
        if(priming&&!cut)await bound;
        if(!disposed&&background&&!p.urgent&&!p.onscreen&&globalThis.requestIdleCallback)
          await hold(p,true);
        if(!disposed)await publish(p,decoded);
      }finally{stagedBytes-=size;}
    }catch(e){
      if(!disposed){
        // Failed validation or compaction may leave a partial attribute
        // table in the scratch pool. Never lend that table to a retry.
        staging.length=0;
        error=p.error=Error(p.file+': '+(e.message||e.name||String(e)),{cause:e});
        p.state=3;resolve(false);
      }
    }finally{
      workers--;
      if(!remaining&&!workers&&!disposed){
        // Resolve only once the final staging slot and worker are gone.
        releaseDirectory();
        globalThis.document?.removeEventListener?.('visibilitychange',pump);
        decode.close();clearTimeout(backgroundTimer);resolve(true);
        return;
      }
      // Throttle discretionary transfers without holding a critical slot.
      if(background&&remaining&&!p.urgent&&!p.onscreen&&!disposed&&!backgroundTimer)
        backgroundTimer=setTimeout(()=>{backgroundTimer=0;pump();},20);
      pump();
    }
  }
  function installCandidate(index,ix,raw){
    if(ix&&index.array!==ix)return false;
    if(ix&&raw&&ix.length<=raw.length){
      // Only an accepted reduction on an unaliased, newly inflated slot
      // qualifies. That page already stays alive through its vertex views.
      // Reuse the slot before its first GPU upload instead of retaining an
      // extra private index buffer for the rest of the session.
      raw.set(ix);
      index.array=raw.subarray(0,ix.length);
      reusedIndexBytes+=ix.byteLength;reusedIndices++;
    }
    return true;
  }
  function releaseDirectory(){
    records=shared=null;sharedRuns.clear();staging.length=0;
    if(cut||disposed)for(const p of zones)p.records.length=0;
  }
  async function publish(p,decoded){
    const ready=[],candidates=[];
    for(const item of decoded.indices)candidates[item[0]]=item;
    let i=0,deadline=stamp()+(p.urgent||p.onscreen?1.6:1);
    while(i<p.records.length){
      const start=stamp();
      const slice=[],reduced=cut?new Map():earlyIndices,first=ready.length;
      do{
        const entry=p.records[i],node=entry.row/recordWidth117;
        const row=candidates[i++]||sharedRuns.get(node);
        // The compact pass is synchronous and only replaces a slice's
        // index. Borrow detached geometries for this slice, never across
        // an await. Only the final attributes survive to the atomic commit.
        const slot=ready.length-first,target=entry.geometry;
        if(!staging[slot]){staging[slot]=new T.BufferGeometry();stagingCount++;}
        const g=staging[slot];
        g.groups=target.groups;g.drawRange=target.drawRange;
        attach(entry,decoded.buffer,g);
        if(row)reduced.set(cut?g:target,row[1]);
        if(cut)slice.push({geometry:g,material:batches[entry.name].material});
        const raw=row?.[1]&&p.privatePage&&records[entry.row+12]?g.index.array:null;
        ready.push({target,row,node,raw,attributes:g.attributes,index:null});
      }while(i<p.records.length&&ready.length-first<16&&stamp()<deadline);
      if(cut)cut(slice,reduced);
      for(let k=first;k<ready.length;k++){
        const g=staging[k-first];
        const rec=ready[k];
        rec.index=g.index;
        if(cut&&rec.row)rec.accepted=installCandidate(g.index,rec.row[1],rec.raw);
        g.attributes={};g.setIndex(null);
      }
      stagedRecords+=ready.length-first;
      p.times.slices++;
      p.times.publishMs+=stamp()-start;
      if(i<p.records.length&&stamp()>=deadline){
        await hold(p,false);
        if(disposed)return;
        deadline=stamp()+(p.urgent||p.onscreen?1.6:1);
      }
    }
    const commit=stamp();
    for(const {target,attributes,index,row,node,raw,accepted} of ready){
      target.attributes=attributes;target.setIndex(index);
      if(row){
        const [,ix,boxes,tree]=row;
        sharedRuns.delete(node);
        if(!cut&&(boxes||raw))earlyBounds.push([target,ix,boxes,raw,tree]);
        else if(accepted&&boxes)keepBounds(target,boxes,tree);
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
  }
  // Rank pages lazily when the original V117 background slot opens.
  // Repeated turns while both slots are in use need no region scans.
  function idleRank(p){
    if(!hintRevision)return distance(p,x,z);
    if(p.hintRevision!==hintRevision){
      let hint=Math.min(nearest(p,hintX,hintZ)+1600,nearest(p,aheadX,aheadZ));
      if(routeStart)hint=Math.min(hint,nearest(p,...routeStart)+400,nearest(p,...routeEnd)+4200);
      p.hint=hint;p.hintRevision=hintRevision;hintScans++;
    }
    return p.hint;
  }
  function pump(){
    if(disposed)return;
    // Background staging may resume on visibilitychange. Urgent geometry
    // still gates movement and door jumps, including across a tab switch.
    const idleAllowed=background&&!globalThis.document?.hidden&&!backgroundTimer;
    while(workers<width){
      let best=null,value=Infinity;
      for(const p of zones){
        if(p.state||(!p.urgent&&!p.onscreen))continue;
        const score=nearest(p,x,z)+p.bytes/8192-(p.onscreen?2e8:1e8);
        if(score<value){value=score;best=p;}
      }
      // Reserve the second slot for a turn or a map jump instead of
      // letting two far-away requests delay the new point of interest.
      if(!best&&idleAllowed&&!workers){
        for(const p of zones){
          if(p.state)continue;
          const score=idleRank(p)+p.bytes/8192;
          if(score<value){value=score;best=p;}
        }
      }
      if(!best)break;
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
    if(tick&&elapsed<130&&Math.abs(turn)<.18)return;
    const angle=yaw+(tick?Math.max(-.8,Math.min(.8,turn*180/Math.max(elapsed,32))):0);
    heading=yaw;tick=now;
    const lead=52+Math.min(58,Math.abs(speed||0)*4);
    const u=x-Math.sin(angle)*lead,v=z-Math.cos(angle)*lead;
    if(hintX===x&&hintZ===z&&aheadX===u&&aheadZ===v)return;
    hintX=x;hintZ=z;aheadX=u;aheadZ=v;hintRevision++;
  }
  function route(points,cursor,world){
    if(!remaining||disposed||width===1||points===routePath&&cursor===routeCursor)return;
    routePath=points;routeCursor=cursor;tick=0;
    if(hintRevision)hintRevision++;
    const last=points?.length-1;
    if(!(last>=0)){routeStart=routeEnd=null;return;}
    const at=i=>world(points[i][0],points[i][1],'campus');
    routeStart=at(Math.min(last,Math.max(0,cursor+3)));
    routeEnd=at(last);
  }
  function nearby(u,v,radius=32){
    x=u;z=v;requireFull=true;tick=0;routePath=routeStart=routeEnd=null;
    hintRevision=0;hintX=undefined;
    for(const p of zones){
      p.onscreen=false;
      p.hintRevision=0;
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
  if(!remaining){releaseDirectory();decode.stop();resolve(true);}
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
      for(const [g,ix,bounds,raw,tree] of earlyBounds){
        if(installCandidate(g.index,ix,raw)&&bounds)keepBounds(g,bounds,tree);
      }
      if(!remaining)releaseDirectory();
      earlyBounds.length=0;earlyIndices.clear();
      wakeBind();
    },
    nearby,prime,route,
    diagnostics(){
      return {remaining,workers,width,background,disposed,stagedBytes,peakStagedBytes,
        hintScans,stagingCount,stagedRecords,reusedIndices,reusedIndexBytes,preparedTreeBytes,
        directoryBytes:records?.byteLength??0,sharedCandidates:sharedRuns.size,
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
      globalThis.document?.removeEventListener?.('visibilitychange',pump);disposed=true;decode.close();wakeBind();clearTimeout(backgroundTimer);
      for(const p of zones){p.resume?.();p.hidden?.clear();}
      releaseDirectory();earlyBounds.length=0;earlyIndices.clear();
      routePath=routeStart=routeEnd=batches=cut=null;
      resolve(false);
    }
  };
  return {children,stream};
}
