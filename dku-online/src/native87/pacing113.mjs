// Render policy only. The simulation, camera and input always use their own clocks.
// Probe once, and never store graphics identifiers or request additional device data.
export function adapterHints(gl,windows=false){
  let label='';
  try{
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    label=gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)||'';
  }catch{}
  // Hybrid Windows laptops can wait hundreds of ms in DXGI Present
  // after a static tablet. Only a local hint, never saved or sent.
  return {
    software:/swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render driver|lavapipe/i.test(label),
    paceTablet:windows&&/\bIntel\b.*(?:D3D11|Direct3D11)/i.test(label)
  };
}
export function softwareRasterizer(gl){
  return adapterHints(gl).software;
}

// A browser can queue the first draw and stall on the next several. Do not
// replace a cheap linked shader with the full outdoor variant during that burst.
// Closing a dialog or resuming a tab restarts measurement, not the simulation.
export function pressure113(software=false){
  let severe=false,overload=0,recovery=0;
  let emergency=false,blocked=0,headroom=0;
  let pressure=software,good=0,slow=0,last=-1,settled=0;
  return {
    sample(now,enabled){
      const elapsed=last<0?0:now-last;
      last=enabled?now:-1;
      if(!enabled||elapsed<=0||elapsed>12000){blocked=headroom=overload=recovery=slow=good=settled=0;return;}
      const ms=Math.min(elapsed,100);
      // Distinguish sustained sub-18-fps walking from occasional GC,
      // streaming pauses and slower but stable 30 Hz displays.
      overload=elapsed>=56?overload+ms:Math.max(0,overload-2*ms);
      recovery=elapsed<31?recovery+ms:Math.max(0,recovery-4*ms);
      if(!severe&&overload>=650){severe=true;recovery=0;}
      if(severe&&recovery>=3600){severe=false;overload=0;}
      // Reserve the reduced-material path for devices still below
      // ~13 fps after the resolution and reflection budgets have settled.
      blocked=severe&&elapsed>=75?blocked+ms:Math.max(0,blocked-3*ms);
      headroom=elapsed<24?headroom+ms:Math.max(0,headroom-6*ms);
      if(!emergency&&blocked>=850){emergency=true;headroom=0;}
      if(emergency&&headroom>=10000){emergency=false;blocked=0;}
      slow=elapsed>=44?slow+ms:Math.max(0,slow-ms*2);
      good=elapsed<27?good+ms:Math.max(0,good-ms*6);
      settled=elapsed<23?settled+ms:Math.max(0,settled-ms*5);
      if(!pressure&&slow>=420){pressure=true;settled=good=0;}
      if(!software&&pressure&&good>=4500){pressure=false;good=slow=0;}
    },
    get emergency(){return emergency;},
    get severe(){return severe||emergency;},
    get limited(){return pressure;},
    get ready(){return !pressure&&settled>=2200;}
  };
}

// Only freeze subtrees the model loader has already marked completely
// immutable. Leave skinned, animated, subsequently inserted and moving nodes
// to Three. Visibility, instance matrices and materials remain dynamic.
export function parkTransforms113(model){
  const moving=[];
  function fixed(node){
    if(node.matrixAutoUpdate||node.matrixWorldAutoUpdate||node.isSkinnedMesh||node.isBone)return false;
    for(const c of node.children)if(!fixed(c))return false;
    return true;
  }
  model.updateMatrixWorld(true);
  const count=model.children.length,standard=model.updateMatrixWorld;
  for(const root of model.children)if(!fixed(root))moving.push(root);
  if(moving.length===count||model.matrixAutoUpdate||model.matrixWorldAutoUpdate)return;
  // A changed topology (e.g. an optional new building) opts back into the
  // regular path. All installation and reparenting precedes this call.
  function restore(){
    model.updateMatrixWorld=standard;
    model.removeEventListener?.('childadded',restore);
    model.removeEventListener?.('childremoved',restore);
  }
  model.addEventListener?.('childadded',restore);
  model.addEventListener?.('childremoved',restore);
  model.updateMatrixWorld=function(force){
    if(this.children.length!==count||this.matrixAutoUpdate||this.matrixWorldAutoUpdate||this.matrixWorldNeedsUpdate)
      return standard.call(this,force);
    for(const child of moving)child.updateMatrixWorld(force);
  };
}

// A menu still receives native DOM events and its own game/timer callbacks.
// Keep the normal loop at network rate when connected, and run at least 10 Hz
// for local saves/notifications. Any UI event forces an immediate refresh.
export function coveredFrames113(){
  let last=-Infinity,previous=null;
  return {
    invalidate(){last=-Infinity;},
    skip(now,page){
      if(page&&page===previous&&now>=last&&now-last<100)return true;
      previous=page;last=now;return false;
    }
  };
}

// Only gate the background WebGL pass. Dialogue, HUD, keyboard and world
// clocks keep running. A software driver can take longer than the throttle
// interval for *each* draw. Hold the existing canvas instead of queuing up
// another slow frame behind every click. Always redraw a changed viewport.
export function conversationFrames117(){
  let last=-Infinity,frozen=false,previous=-Infinity,width=0,height=0,ratio=0;
  return (now,dt,reading,w,h,dpr)=>{
    const gap=now-previous;
    previous=now;
    if(!reading){
      last=-Infinity;frozen=false;width=w;height=h;ratio=dpr;
      return dt;
    }
    const resized=width!==w||height!==h||ratio!==dpr;
    if(resized){width=w;height=h;ratio=dpr;}
    if(gap>250&&Number.isFinite(gap))frozen=true;
    if(!resized&&(frozen||now-last<100))return null;
    const elapsed=Number.isFinite(last)?Math.min(.12,(now-last)/1000):dt;
    last=now;
    return elapsed;
  };
}

// Limit outstanding frames on a congested GPU without blocking the event
// loop. Sync objects belong to this renderer only. A lost driver or failed
// fence must never keep a later frame, portal or context restore waiting.
export function renderQueue118(gl){
  let fence=null,submitted=0,broken=typeof gl.fenceSync!=='function';
  function clear(){
    if(!fence)return;
    try{gl.deleteSync(fence);}catch{broken=true;}
    fence=null;
  }
  function available(now,enabled){
    if(!enabled||broken){clear();return true;}
    if(!fence)return true;
    try{
      const state=gl.clientWaitSync(fence,0,0);
      if(state===gl.TIMEOUT_EXPIRED&&now>=submitted&&now-submitted<750)return false;
      if(state===gl.WAIT_FAILED||state===gl.TIMEOUT_EXPIRED)broken=true;
    }catch{broken=true;}
    clear();return true;
  }
  function mark(now,enabled){
    clear();
    if(!enabled||broken)return;
    try{
      fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
      submitted=now;
      if(!fence)broken=true;
      // The browser flushes WebGL on presentation. Never finish or read
      // pixels here, including when the document loses focus.
    }catch{broken=true;}
  }
  return {available,mark,clear};
}

// A dialog can reuse the last complete frame even across CSS resizes.
// Real scene transitions and live previews always bypass the hold.
export function backdrop118(){
  let held=false,until=-1;
  return (now,covered,changed,control)=>{
    if(changed){held=false;until=-1;return false;}
    if(covered){held=true;return true;}
    if(held){until=now+240;held=false;}
    if(control)until=-1;
    return now<until;
  };
}

export function pixelBudget118(w,h,ratio,software,severe){
  if(!software&&!severe)return ratio;
  const cap=software?280000:720000;
  return Math.min(ratio,software?.68:.84,Math.sqrt(cap/Math.max(1,w*h)));
}

// On ANGLE, even a CPU renderer can accept failIfMajorPerformanceCaveat
// and lock a canvas to 4x MSAA. Query the same WebGL2 backend before
// allocating the full-size buffer. Release the 1x1 context immediately.
export function sampleEdges118(enabled,create){
  if(!enabled)return false;
  let gl=null;
  try{
    const probe=create();
    probe.width=probe.height=1;
    gl=probe.getContext('webgl2',{antialias:false,depth:false,stencil:false});
    return !gl||!softwareRasterizer(gl);
  }catch{return true;}
  finally{
    try{gl?.getExtension('WEBGL_lose_context')?.loseContext();}catch{}
  }
}
