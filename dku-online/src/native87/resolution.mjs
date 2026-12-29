// Resolution controls the WebGL buffer only. Geometry, lighting and the HUD
// retain their own budgets. Values refer to the short side, even in portrait.
export const resolutions=['auto','720','1080','1440','2160'];

export function appleDesktop(gl,nav){
  if(!/Mac/i.test(nav.platform)||nav.maxTouchPoints>1)return false;
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  const gpu=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
  return /\bApple (?:M\d+|GPU)\b/i.test(gpu);
}

export function targetRatio(w,h,height,limit){
  // Avoid rounding the requested short side down by a pixel. Bound extreme
  // aspect ratios and unsupported sizes before allocating a drawing buffer.
  const a=Math.max(1,w),b=Math.max(1,h);
  return Math.min((height+1e-7)/Math.min(a,b),limit/Math.max(a,b),Math.sqrt(12e6/(a*b)));
}

// Independent of frameBudget: first let distant detail and reflections ease
// off. Ignore loading, pauses and isolated stalls, then recover gradually.
export function outdoorHeight(){
  const tiers=[720,900,1080];
  let level=2,slow=0,fast=0,settle=1800,last=null,elapsed=0,frames=0;
  return (now,active)=>{
    const dt=last===null?0:now-last;
    last=active?now:null;
    if(dt<=0||dt>250){
      slow=fast=elapsed=frames=0;
    }else if(settle>0){
      settle-=dt;
    }else{
      // A 60 Hz display can alternate 33 and 50 ms frames. Use the mean
      // over a half second instead of counting individual late frames.
      elapsed+=dt;frames++;
      if(elapsed>=500){
        const fps=frames*1000/elapsed;
        slow=fps<28&&level>0?slow+elapsed:0;
        fast=fps>39&&level<2?fast+elapsed:0;
        elapsed=frames=0;
        if(slow>=1500||fast>=4500){
          level+=slow>=1500?-1:1;
          slow=fast=0;settle=2500;
        }
      }
    }
    return tiers[level];
  };
}
