// Local movement owns a 60 Hz accumulator. Multiplayer keeps its independent
// 50 ms packet clock in pond.ts. Neither is gated by the presentation clocks.
// Only coalesce sub-frame NPC deltas on high-refresh displays. A slow frame
// is handled by the existing capped time step, never replayed as a burst.
export function campusCadence117(){
  let credit=0,phase=0,previous=null,wasDisabled=true,wasPaused=true;
  let lastScene,lastShown,lastMarker,lastLang,lastProgress=-1,lastStamps=-1,lastFeed,lastMode,lastRoute;
  let dirty=true,due=-Infinity,last=-Infinity;
  const counts={npc:0,coalesced:0,hud:0,cached:0};
  function invalidate(){dirty=true;}
  function resetGuides(){credit=phase=0;previous=null;invalidate();}
  function guides(director,dt,paused,disabled,changed=false){
    if(!director){previous=null;credit=phase=0;return;}
    const transition=director!==previous||disabled!==wasDisabled||paused!==wasPaused||changed;
    if(transition&&credit&&previous===director&&!wasPaused&&!wasDisabled&&!changed){
      // Consume only elapsed, previously active time. A restore must not
      // apply ticks from the replaced save to the newly loaded roster.
      director.tick(credit,{paused:false,disabled:false});counts.npc++;
    }
    if(transition)credit=phase=0;
    previous=director;wasPaused=paused;wasDisabled=disabled;
    if(disabled&&!transition)return;
    if(!paused&&!disabled){
      credit+=dt;
      // Retain the scheduling remainder independently of elapsed simulation
      // time. A 75 Hz screen still gets about 60 updates, not 37.5.
      if(!transition){
        phase+=dt;
        if(phase+0.00025<1/60){counts.coalesced++;return;}
        phase=dt>=2/60?0:Math.min(1/60,phase-1/60);
      }
    }
    director.tick(paused||disabled?0:credit,{paused,disabled});counts.npc++;credit=0;
  }
  // Immediate feedback on navigation, language, missions and visibility.
  // Date-dependent badges and descriptive text can be checked at 10 Hz.
  // Doors, travel controls, map pointers, subtitles and shots bypass this.
  function hud(now,scene,shown,marker,lang,progress,stamps,feed,mode,route){
    const changed=dirty||now<last||scene!==lastScene||shown!==lastShown||marker!==lastMarker||
      lang!==lastLang||progress!==lastProgress||stamps!==lastStamps||feed!==lastFeed||
      mode!==lastMode||route!==lastRoute;
    last=now;
    if(!changed&&now+1e-4<due){counts.cached++;return false;}
    dirty=false;lastScene=scene;lastShown=shown;lastMarker=marker;lastLang=lang;
    lastProgress=progress;lastStamps=stamps;lastFeed=feed;lastMode=mode;lastRoute=route;
    due=now+100;counts.hud++;return true;
  }
  return {invalidate,resetGuides,guides,hud,diagnostics:()=>({...counts,pendingMs:credit*1000})};
}
