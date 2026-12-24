// Opt-in, local rolling measurements. No timer queries, readbacks, storage,
// or per-frame layout. Long menu pauses and background tabs start a new window.
export function frameMeter(canvas){
  const panel=document.createElement('div');
  panel.id='renderStats85';panel.hidden=true;panel.setAttribute('aria-live','off');
  const top=document.createElement('strong'),bottom=document.createElement('span');
  panel.append(top,bottom);document.body.append(panel);
  const ms=new Float32Array(360),ordered=new Float32Array(360);
  let on=false,previous=-1,count=0,cursor=0,last=0;
  function reset(){previous=-1;count=cursor=last=0;panel.hidden=true;}
  function toggle(){on=!on;reset();return on;}
  document.addEventListener('visibilitychange',reset);
  function sample(now,info,visible){
    if(!on)return;
    if(!visible||document.hidden){reset();return;}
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
    panel.hidden=false;
  }
  return {toggle,reset,sample,get enabled(){return on}};
}
