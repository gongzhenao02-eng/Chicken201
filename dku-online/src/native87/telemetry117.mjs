// Diagnostics stay local. Rolling counters never retain a world, position,
// scene content, user account, input event, GL object or network payload.
const now=()=>performance.now();
const pct=(values,p)=>values.length?+values[Math.ceil(values.length*p)-1].toFixed(2):null;
function distribution(array){
  const sorted=array.slice().sort((a,b)=>a-b);
  return {n:sorted.length,p50:pct(sorted,.5),p95:pct(sorted,.95),p99:pct(sorted,.99),
    max:pct(sorted,1),over100:sorted.filter(v=>v>100).length};
}
// Measure completed queries only. A late result, missing extension or GPU
// reset must never block the renderer, nor be counted as a zero-ms sample.
export function clock117(){
  let gl,ext,active=null,pending=[],serial=0;
  function reset(){
    if(active){gl.endQuery(ext.TIME_ELAPSED_EXT);gl.deleteQuery(active);active=null;}
    for(const q of pending)gl.deleteQuery(q);
    pending=[];serial=0;
  }
  function bind(context,occupied=false){
    reset();gl=context;ext=occupied?null:gl?.getExtension?.('EXT_disjoint_timer_query_webgl2');
    if(!gl?.createQuery)ext=null;
  }
  function begin(accept){
    if(!ext||active)return;
    if(gl.isContextLost()||gl.getParameter(ext.GPU_DISJOINT_EXT)){reset();return;}
    while(pending.length&&gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)){
      const q=pending.shift(),ms=gl.getQueryParameter(q,gl.QUERY_RESULT)*1e-6;
      gl.deleteQuery(q);if(ms>0&&Number.isFinite(ms))accept(ms);
    }
    if(pending.length>=4||serial++%4)return;
    if(gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY))return;
    active=gl.createQuery();if(active)gl.beginQuery(ext.TIME_ELAPSED_EXT,active);
  }
  function end(keep=true){
    if(!active)return;
    gl.endQuery(ext.TIME_ELAPSED_EXT);
    if(keep)pending.push(active);else gl.deleteQuery(active);
    active=null;
  }
  return {bind,begin,end,reset,get supported(){return !!ext;}};
}

// Only detailed profile sessions instrument WebGL allocation/deallocation.
// Count requested buffer capacity and known sized texture storage. The
// estimate excludes renderbuffers, driver copies and unobserved allocations.
export function trackStorage117(gl,wrap){
  let buffers=0,textures=0,peak=0,unknown=0;
  const capacity=new WeakMap(),bound=new Map(),units=new Map();
  const arrayBuffers=new WeakMap(),defaultVAO={};
  let vao=defaultVAO,unit=gl.TEXTURE0;
  function allocate(resource,size,texture){
    if(!resource||!Number.isFinite(size)||size<0)return;
    const delta=size-(capacity.get(resource)||0);
    if(texture)textures+=delta;else buffers+=delta;
    peak=Math.max(peak,buffers+textures);
    capacity.set(resource,size);
  }
  function after(name,record){
    wrap(gl,name,original=>function(...args){
      const result=original.apply(this,args);
      record(...args);return result;
    });
  }
  after('bindVertexArray',o=>{vao=o||defaultVAO;});
  after('bindBuffer',(target,o)=>{
    if(target===gl.ELEMENT_ARRAY_BUFFER)arrayBuffers.set(vao,o);
    else bound.set(target,o);
  });
  after('bufferData',(target,src,usage,offset=0,length=0)=>{
    const object=target===gl.ELEMENT_ARRAY_BUFFER?arrayBuffers.get(vao):bound.get(target);
    const unit=src?.BYTES_PER_ELEMENT||1;
    allocate(object,typeof src==='number'?src:length?length*unit:src?.byteLength-offset*unit,false);
  });
  after('deleteBuffer',o=>allocate(o,0,false));
  after('activeTexture',v=>{unit=v;});
  after('bindTexture',(target,obj)=>{
    if(!units.has(unit))units.set(unit,new Map());
    units.get(unit).set(target,obj);
  });
  const sizes=new Map();
  for(const [n,names] of [[1,['R8','R8UI']],[2,['R16F','RG8','DEPTH_COMPONENT16']],
    [3,['RGB8','SRGB8']],[4,['RGBA8','SRGB8_ALPHA8','R32F','RG16F','DEPTH24_STENCIL8','DEPTH_COMPONENT24','DEPTH_COMPONENT32F']],
    [8,['RGBA16F','RG32F']],[16,['RGBA32F']]]){
    for(const name of names)if(gl[name]!==undefined)sizes.set(gl[name],n);
  }
  function storage(target,levels,format,w,h,depth=1){
    const bytes=sizes.get(format);
    if(!bytes){unknown++;return;}
    let volume=0;
    for(let i=0;i<levels;i++){
      volume+=w*h*depth;w=Math.max(1,w>>1);h=Math.max(1,h>>1);
      if(target===gl.TEXTURE_3D)depth=Math.max(1,depth>>1);
    }
    allocate(units.get(unit)?.get(target),volume*bytes*(target===gl.TEXTURE_CUBE_MAP?6:1),true);
  }
  after('texStorage2D',storage);after('texStorage3D',storage);
  after('deleteTexture',o=>allocate(o,0,true));
  return ()=>({bufferBytes:buffers,knownTextureBytes:textures,peakTrackedBytes:peak,
    unknownStorageCalls:unknown,scope:'Observed bufferData and sized texStorage only. Not total GPU memory.'});
}

export function telemetry117(cadence=()=>({})){
  const timer=clock117();
  let renderer,sources,context,occupied=false,on=false,ever=false;
  const cpu=[],draw=[],gpu=[],intervals=[],windows=[];
  let submitted=false,frameStart=0,drawStart=0,frameId=-1,previous=-1,opened=0,started=0;
  let samples=0,totalDraws=0,tri=0,missed=0,at=0,skipped=0,stalls=0;
  const accept=ms=>gpu.push(ms);
  function clearWindow(){
    opened=0;cpu.length=draw.length=gpu.length=intervals.length=0;totalDraws=tri=0;
  }
  function connect(r,read,profile){
    renderer=r;sources=read;context=r.getContext();occupied=profile;
    if(on)timer.bind(context,occupied);
  }
  function memory(){
    const m=renderer?.info.memory;
    return {geometries:m?.geometries??null,textures:m?.textures??null,programs:renderer?.info.programs?.length??null,
      heapBytes:performance.memory?.usedJSHeapSize??null};
  }
  function summarize(){
    const elapsed=intervals.reduce((a,b)=>a+b,0);
    return {elapsedMs:Math.round(now()-started),frames:cpu.length,
      fps:elapsed?+(1000*intervals.length/elapsed).toFixed(2):null,
      intervalMs:distribution(intervals),cpuMs:distribution(cpu),submissionMs:distribution(draw),gpuMs:distribution(gpu),
      calls:cpu.length?Math.round(totalDraws/cpu.length):null,triangles:cpu.length?Math.round(tri/cpu.length):null,
      buffer:[context?.drawingBufferWidth,context?.drawingBufferHeight],memory:memory()};
  }
  function closeWindow(){
    if(cpu.length){
      if(windows.length>=360){windows.shift();skipped++;}
      windows.push(summarize());
    }
    clearWindow();
  }
  function pause(){previous=-1;timer.reset();closeWindow();}
  function enable(enabled){
    if(enabled===on)return;
    if(!enabled){pause();on=false;return;}
    on=ever=true;windows.length=0;samples=missed=skipped=stalls=0;started=now();previous=-1;
    timer.bind(context,occupied);
  }
  function begin(){frameStart=now();}
  function startDraw(){
    drawStart=now();frameId=renderer?.info.render.frame;
    timer.begin(accept);
  }
  function finishDraw(ready=true){
    submitted=ready&&(frameId===undefined||frameId!==renderer?.info.render.frame);
    timer.end(submitted);at=now();
  }
  function sample(time,info,visible){
    if(!on)return false;
    if(!visible||document.hidden){if(previous>=0)pause();return false;}
    if(!submitted){missed++;return false;}
    if(previous>=0&&time>previous){
      intervals.push(time-previous);if(time-previous>100)stalls++;
    }
    previous=time;
    if(!cpu.length)opened=time;
    cpu.push(Math.max(0,at-frameStart));draw.push(Math.max(0,at-drawStart));
    totalDraws+=info.calls;tri+=info.triangles;samples++;
    if(time-opened>=10000||cpu.length>=2400)closeWindow();
    return true;
  }
  function report(){
    const local=sources?.()||{},q=local.stream;
    return {version:1,active:on,started:ever,frames:samples,over100ms:stalls,skippedSubmissions:missed,
      timing:'Active canvas submissions. CPU includes JS and driver waits. Optional GPU timer samples one in four full draws. Null means unavailable.',
      gpuTimer:timer.supported,windowLimit:360,droppedWindows:skipped,
      windows:cpu.length?[...windows,summarize()]:windows.slice(),memory:memory(),cadence:cadence(),
      spatial:local.spatial,stream:q?{remaining:q.remaining,stagedBytes:q.stagedBytes,
        peakStagedBytes:q.peakStagedBytes,blockedMs:q.blockedMs,workers:q.workers,stagedRecords:q.stagedRecords}:null};
  }
  function disconnect(){pause();timer.bind(null);renderer=sources=context=null;}
  return {enable,begin,startDraw,finishDraw,sample,connect,disconnect,pause,report,
    current:()=>cpu.length?summarize():windows.at(-1)};
}
