// Live panel and opt-in, local diagnostics. No network or persistent storage.
import {telemetry117} from './telemetry117.mjs';
export function frameMeter(canvas,cadence){
  const monitor=telemetry117(cadence);
  const panel=document.createElement('div');
  panel.id='renderStats85';panel.hidden=true;panel.setAttribute('aria-live','off');
  const top=document.createElement('strong'),bottom=document.createElement('span');
  const detail=document.createElement('span');
  panel.append(top,bottom,detail);document.body.append(panel);
  const ms=new Float32Array(360),ordered=new Float32Array(360);
  let on=false,previous=-1,count=0,cursor=0,last=0;
  function reset(){
    if(on&&previous>=0)monitor.pause();
    previous=-1;count=cursor=last=0;
    if(!panel.hidden)panel.hidden=true;
  }
  function toggle(){on=!on;monitor.enable(on);reset();return on;}
  document.addEventListener('visibilitychange',reset);
  function sample(now,info,visible){
    if(!on)return;
    if(!visible||document.hidden){if(previous>=0)reset();return;}
    if(!monitor.sample(now,info,visible))return;
    if(previous<0||now<=previous){previous=now;last=now;return;}
    ms[cursor]=now-previous;previous=now;
    cursor=(cursor+1)%ms.length;count=Math.min(count+1,ms.length);
    if(now-last<600)return;
    last=now;
    let total=0,n=0;
    for(let i=0;i<count&&total<4000;i++){
      const t=ms[(cursor+ms.length-i-1)%ms.length];
      total+=t;ordered[n++]=t;
    }
    ordered.subarray(0,n).sort();
    const fps=n*1000/total,p95=ordered[Math.ceil(.95*n)-1];
    top.textContent=fps.toFixed(1)+' FPS   ·   P95 '+p95.toFixed(1)+' ms';
    bottom.textContent=canvas.width+' × '+canvas.height+'   /   '+info.calls+' DC   /   '+(info.triangles/1000).toFixed(0)+'k △';
    const current=monitor.current(),fmt=v=>v==null?'—':v.toFixed(1);
    detail.textContent='P99 '+fmt(ordered[Math.ceil(.99*n)-1])+' ms   ·   CPU '+fmt(current?.cpuMs.p50)+'   GPU '+fmt(current?.gpuMs.p50)+' ms';
    panel.hidden=false;
  }
  function report(){return {...monitor.report(),trackedStorage:globalThis.DKUProfile94?.storage?.()};}
  function download(){
    const url=URL.createObjectURL(new Blob([JSON.stringify(report(),null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='DKU-Performance.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  if(new URLSearchParams(location.search).get('diagnostics')==='1'){
    toggle();globalThis.DKUPerformance=Object.freeze({report,download});
  }
  return {toggle,reset,sample,download,report,begin:monitor.begin,startDraw:monitor.startDraw,
    finishDraw:monitor.finishDraw,connect:monitor.connect,disconnect:monitor.disconnect,get enabled(){return on;}};
}
