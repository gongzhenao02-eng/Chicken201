import {plans,findPath} from './plans102.mjs';
import {sections} from './gallery94.mjs';

// Draw from the same floor and fixture coordinates that constrain walking.
// F still uses the gallery's own album and layout. Only its tile needs an icon.
const gallery={floor:[...sections.map(([l,r,w])=>[0,(l+r)/2,w*2,r-l]),[-4.35,67.5,3.3,3.8],[-32,67.5,52,10]],blocks:[],bounds:[-58,0,6,84]};
const mapIds=['left','right','talk','back','exit','guest'];
const accent='#ffd086',water='#7edccc';
function trace(ctx,shapes){
  ctx.beginPath();
  for(const [x,z,w,d,yaw=0] of shapes){
    ctx.save();ctx.translate(x,-z);ctx.rotate(-yaw);
    if(d==null){ctx.moveTo(w,0);ctx.arc(0,0,w,0,2*Math.PI);}
    else ctx.rect(-w/2,-d/2,w,d);
    ctx.restore();
  }
}
function dot(c,x,y,r,bg,fg){
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=bg;c.fill();
  if(fg){c.strokeStyle=fg;c.lineWidth=2;c.stroke();}
}
// Keep the original outline, fixture, text and player rendering. A single
// clipped RGBA layer replaces thousands of overlapping clipped fills. On
// Windows that combination can stall the browser GPU queue for 500+ ms.
// A menu canvas owns at most one such layer, collected on dismissal.
const heights=new WeakMap();
function elevation(c,plan,canvas){
  const [l,b,r,t]=plan.bounds;
  function cells(p){
    p.fillStyle='#80cfc42d';
    for(let z=b;z<t;z+=.26)for(let x=l;x<r;x+=.26){
      const dz=plan.level(x,z);
      if(dz>0){p.globalAlpha=Math.min(1,dz*.91+.15);p.fillRect(x,-z,.28,.28);}
    }
    p.globalAlpha=1;
  }
  if(!/Windows/i.test(globalThis.navigator?.userAgent||''))return cells(c);
  let layer=heights.get(canvas);
  if(!layer||layer.plan!==plan||layer.image.width!==canvas.width||layer.image.height!==canvas.height){
    const image=document.createElement('canvas');
    image.width=canvas.width;image.height=canvas.height;
    const p=image.getContext('2d',{willReadFrequently:true});
    if(!p)return cells(c);
    p.setTransform(c.getTransform());
    cells(p);
    layer={plan,image};heights.set(canvas,layer);
  }
  c.save();c.resetTransform();c.drawImage(layer.image,0,0);c.restore();
}
export function drawPlan(canvas,a,player=null,yaw=0,selected='left',small=''){
  const plan=plans[a]||gallery;
  const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
  const [l,b,r,t]=plan.bounds,m=small?9:40;
  const k=Math.min((W-2*m)/(r-l),(H-2*m)/(t-b));
  const X=x=>W/2+(x-(l+r)*.5)*k,Y=z=>H/2-(z-(t+b)*.5)*k;
  c.clearRect(0,0,W,H);
  if(!small){
    c.fillStyle='#0d202a';c.fillRect(0,0,W,H);
    c.fillStyle='#28404c';
    for(let u=12;u<W;u+=24)for(let v=12;v<H;v+=24)c.fillRect(u,v,2,2);
  }
  c.save();c.translate(X(0),Y(0));c.scale(k,k);
  c.lineJoin='round';trace(c,plan.floor);
  c.lineWidth=(small?5:6)/k;c.strokeStyle=small||'#95bec5';c.stroke();
  c.fillStyle=small?'#537979':'#284653';c.fill();
  c.clip();
  if(!small&&plan.height)elevation(c,plan,canvas);
  trace(c,plan.blocks);c.fillStyle=small?'#132832':'#102832';c.fill();
  c.strokeStyle=small||'#7395a4';c.lineWidth=(small?1.72:2)/k;c.stroke();
  c.restore();
  if(small)return;
  if(player&&a!=='F'){
    const path=findPath(a,player,selected);
    const markers=[];
    c.beginPath();c.moveTo(X(player[0]),Y(player[1]));
    for(const [x,z] of path)c.lineTo(X(x),Y(z));
    c.lineJoin='round';c.lineCap='round';c.strokeStyle=accent;c.lineWidth=5;c.stroke();
    for(const id of mapIds){
      const [x,z]=plan.zones[id],on=selected===id;
      markers.push({id,x:X(x),y:Y(z)});
      dot(c,X(x),Y(z),on?27:23,on?accent:'#10232d',on?'#fff0bb':'#a4ced7');
    }
    const [px,pz]=player;
    c.save();c.translate(X(px),Y(pz));c.rotate(-yaw);
    dot(c,0,0,13,water,'#081e24');
    c.fillStyle=water;c.beginPath();c.moveTo(-9,-16);c.lineTo(0,-29);c.lineTo(9,-16);c.closePath();c.fill();
    c.restore();
    // Keep station numbers readable even when the arrival arrow overlaps one.
    c.textAlign='center';c.textBaseline='middle';c.font='bold 31px system-ui';
    for(const [i,{x,y,id}] of markers.entries()){
      c.fillStyle=id===selected?'#173240':'#f5f5e8';
      c.fillText(String(i+1),x,y+1);
    }
    return {markers,reachable:path.length>0};
  }
}
export function miniature(parent,a,foil){
  const canvas=document.createElement('canvas');canvas.width=156;canvas.height=156;
  canvas.setAttribute('aria-hidden','true');parent.append(canvas);
  drawPlan(canvas,a,null,0,'',foil);
}
export function showPlan(parent,a,pos,yaw,host,secrets,initial,visit){
  const {say,story}=host,p=plans[a];
  const el=(parent,tag,txt='')=>{const v=document.createElement(tag);v.textContent=txt;parent.append(v);return v;};
  const wrap=el(parent,'div');wrap.className='diagram';
  const canvas=el(wrap,'canvas');canvas.width=740;canvas.height=570;
  const menu=el(wrap,'div'),options=[];
  el(menu,'strong',say(...p.name));
  el(menu,'p',say('青色是你。点选编号或地点查看路线。','You are in teal. Choose a number or place to preview the route.'));
  const list=el(menu,'div');list.className='stops';
  const go=el(menu,'button');go.type='button';
  const owner=host.j.progress;
  let selected,route;
  const select=key=>{
    selected=key;
    route=drawPlan(canvas,a,pos,yaw,selected);
    for(const b of options)b.setAttribute('aria-pressed',String(b.dataset.map102===key));
    const index=mapIds.indexOf(key),label=options[index].textContent;
    canvas.setAttribute('aria-label',say('步行路线图','Walking route')+' · '+label);
    go.dataset.go118=key;go.disabled=!route.reachable;
    go.textContent=go.disabled?say('请先移到空地','Step into the open first'):
      say('直接前往 '+(index+1)+' 号点','Go to point '+(index+1));
    go.setAttribute('aria-label',go.textContent+' · '+label);
  };
  for(const [index,key] of mapIds.entries()){
    const name=key==='exit'?say('出口','Exit'):key==='guest'?secrets.name(a):story.label(a,key==='talk'?'npc':key);
    const suffix=a==='G'?(key==='right'?say('  ·  24 点','  ·  Make 24'):key==='left'?say('  ·  借光','  ·  Borrowed Light'):''):'';
    const b=el(list,'button',(index+1)+'　'+name+suffix);
    b.type='button';b.dataset.map102=key;b.onclick=()=>select(key);options.push(b);
  }
  // Preview only on the map. A separate action uses the existing
  // path-validated arrival and never triggers a conversation or an exit.
  const markerAt=e=>{
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const sx=rect.width/canvas.width,sy=rect.height/canvas.height;
    let best=Math.max(16,27*Math.max(sx,sy)),key;
    for(const {x,y,id} of route.markers){
      const distance=Math.hypot(e.clientX-rect.left-x*sx,e.clientY-rect.top-y*sy);
      if(distance<best){best=distance;key=id;}
    }
    return key;
  };
  canvas.onclick=e=>{const key=markerAt(e);if(key)select(key);};
  canvas.onpointermove=e=>{if(e.pointerType!=='touch')canvas.style.cursor=markerAt(e)?'pointer':'';};
  go.onclick=()=>{
    if(!go.disabled&&go.isConnected&&owner===host.j.progress)visit(a,selected);
  };
  select(initial);
}
