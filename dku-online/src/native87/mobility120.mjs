// A single language-aware source for the HUD, keyboard and touch controls.
const modes={
  walk:['步行','Walk','室内外 · 轻推摇杆慢走，按住 Shift 跑步。','Indoor and outdoor. Tilt gently to walk, Shift to run.'],
  board:['滑板','Board','长距离通勤 · F 快速切换步行。','For long trips. F to return to walking.'],
  bike:['自行车','Bicycle','长直路 · 踩踏提速，急转时减速。','Open roads. Pedal up to speed and ease off in turns.'],
  scooter:['滑板车','Scooter','短途 · 起步快，转弯半径小。','Short trips. Quick starts and tight turns.']
};
const problems={
  indoor:['出楼后再上车。','Leave the building to ride.'],
  online:['服务器房间支持步行和滑板。','Server rooms support walking and boarding.'],
  blocked:['请在平坦开阔处站稳，结束导航后再上车。','Stand on open ground and finish navigation before riding.'],
  air:['落地后再上车。','Land before mounting.']
};
export function mobility120(rides,{button,say,body,show,stop,toast,canvas,heading}){
  const name=(mode=rides.mode)=>say(modes[mode][0],modes[mode][1]);
  const title=()=>say('出行方式','Getting around');
  function choose(mode,status){
    const reason=rides.select(mode,heading());
    if(reason){
      const text=say(...problems[reason]);
      if(status)status.textContent=text;else toast(text);
      return;
    }
    if(status)stop();else canvas.focus({preventScroll:true});
    toast(name()+(rides.mounted?say('  ·  空格刹车  /  F 下车','  ·  Space to brake  /  F to dismount'):''));
  }
  function launcher(){
    const b=button(title()+'  ·  Shift + F',()=>show('rides120'));
    b.dataset.semantic='rides120';return b;
  }
  function render(){
    const panel=document.createElement('section'),note=document.createElement('p');
    panel.style.cssText='display:grid;gap:10px;width:100%;padding:4px 0 8px';
    note.setAttribute('role','status');note.setAttribute('aria-live','polite');
    note.textContent=say('骑行时按住空格持续刹车，Shift 提速，C 短加速。进楼自动下车。','Hold Space to brake, Shift for speed, C for a short boost. Dismount automatically on entry.');
    for(const [id,entry] of Object.entries(modes)){
      const active=id===rides.mode;
      const row=button('',()=>choose(id,note)),text=document.createElement('span'),cap=document.createElement('strong');
      row.dataset.ride=id;row.setAttribute('aria-pressed',String(active));
      row.style.cssText='display:grid;gap:4px;width:100%;white-space:normal;text-align:left;border-radius:15px;padding:12px 16px;line-height:1.5;border:1px solid #a9c9bd;'+(active?'background:#133f46;color:#ffedbd':'background:#f3f7f3;color:#143d42');
      cap.textContent=name(id)+(active?'  ✓':'');text.style.cssText='font-size:13px;font-weight:400';
      text.textContent=say(entry[2],entry[3]);row.append(cap,text);panel.append(row);
    }
    panel.append(note);body.append(panel);
  }
  return {name,title,launcher,render,toggle:()=>choose(rides.mode==='walk'?'board':'walk')};
}
