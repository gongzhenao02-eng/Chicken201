// Render policy only. The simulation, camera and input always use their own clocks.
// Probe once, and never store graphics identifiers or request additional device data.
export function adapterHints(gl,windows=false){
  let label='';
  try{
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    label=gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)||'';
  }catch{}
  const intelD3D=windows&&/\bIntel\b.*(?:D3D11|Direct3D11)/i.test(label);
  const nvidiaD3D=windows&&/\bNVIDIA\b.*(?:D3D11|Direct3D11)/i.test(label);
  // Hybrid Windows laptops can wait hundreds of ms in DXGI Present
  // after a static tablet. Only a local hint, never saved or sent.
  return {
    software:/swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render driver|lavapipe/i.test(label),
    paceTablet:intelD3D,
    warmExterior:nvidiaD3D,
    regularCrowns:intelD3D,
    // The material handover and tablet pacing are independent. Only
    // drivers with a measured post-link stall get a handover budget.
    // Limits are inclusive logical CPU counts. See the constrained CPU
    // trials in docs/web-performance11711-experiments.md.
    settleExterior:intelD3D?{fraction:.065,limit:3600,twoUpTo:6,firstSoloUpTo:0}:
      nvidiaD3D?{fraction:.03,limit:1600,twoUpTo:8,firstSoloUpTo:6}:null
  };
}
export function softwareRasterizer(gl){
  return adapterHints(gl).software;
}

// A browser can queue the first draw and stall on the next several. Do not
// replace a cheap linked shader with the full outdoor variant during that burst.
// Closing a dialog or resuming a tab restarts measurement, not the simulation.
export function pressure113(software=false){
  let pressure=software,good=0,slow=0,last=-1,settled=0;
  return {
    sample(now,enabled){
      const elapsed=last<0?0:now-last;
      last=enabled?now:-1;
      if(!enabled||elapsed<=0||elapsed>12000){slow=good=settled=0;return;}
      const ms=Math.min(elapsed,100);
      slow=elapsed>=44?slow+ms:Math.max(0,slow-ms*2);
      good=elapsed<27?good+ms:Math.max(0,good-ms*6);
      settled=elapsed<23?settled+ms:Math.max(0,settled-ms*5);
      if(!pressure&&slow>=420){pressure=true;settled=good=0;}
      if(!software&&pressure&&good>=4500){pressure=false;good=slow=0;}
    },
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
