// A ray through the existing campus footprints. An inner courtyard is an opening,
// even on a roof. Points are converted exactly once from east/north to east/south.
export function address(data,o,v,exact){
  let limit=v.y<-.00001?(0.14-o.y)/v.y:Infinity;
  if(exact?.distance>.01)limit=exact.distance;
  const floor=limit;
  let place=exact?.place||'';
  for(const p of data.plans){
    if(exact&&(p.place==='point:tower'||p.place==='place:duke-kunshan-observatory'))continue;
    const [cx,cz,k]=p.transform, x=(o.x-cx)/k, y=(cz-o.z)/k, u=v.x/k, w=-v.z/k;
    const roof=(p.height-o.y)/v.y;
    const rx=x+u*roof,ry=y+w*roof;
    let inside=false;
    for(const loop of p.rings){
      let [a,b]=loop.at(-1);
      for(const [c,d] of loop){
        const dx=c-a,dy=d-b,den=u*dy-w*dx;
        if(Math.abs(den)>1e-9){
          const t=((a-x)*dy-(b-y)*dx)/den, edge=((a-x)*w-(b-y)*u)/den;
          const h=o.y+t*v.y;
          if(t>.01&&t<limit&&edge>=0&&edge<=1&&h>=0&&h<=p.height){place=p.place;limit=t;}
        }
        if((b>ry)!==(d>ry)&&rx<a+(ry-b)*dx/dy)inside=!inside;
        a=c;b=d;
      }
    }
    if(inside&&roof>.01&&roof<limit){limit=roof;place=p.place;}
  }
  if(place)return {place};
  if(!(floor>0&&floor<1600))return null;
  const x=o.x+floor*v.x,z=o.z+floor*v.z;
  const pool=data.sportsPool;
  const row=data.banks[Math.round(z)]||[];
  const jet=!!pool&&Math.abs(x-pool.x)<pool.rx-.1&&Math.abs(z-pool.z)<pool.rz-.1;
  if(jet||row.filter(a=>x>=a-.5).length%2)return {water:true,x,z,jet};
  const [u,b,e,q]=data.anchor;
  return {kind:'LANDMARK',scene:'campus',x:u+(x-e)*data.meterScale,y:b+(z-q)*data.meterScale};
}

// Advance one 60 Hz simulation tick, testing the same substeps and thresholds
// as manual input. The route never writes a position or invokes an entrance.
export class Passage {
  route=null; cursor=0; stalled=0;changed=null;
  s;
  constructor(s){this.s=s;}
  start(route){
    this.cancel();
    if(!route?.points.length||(this.s.scene!=='campus'&&!(this.s.ab?.active()&&route.ab)&&route.indoor119!==this.s.scene&&route.seat?.scene!==this.s.scene)||this.s.travel.vertical)return false;
    this.s.travel.stop();this.route=route;this.cursor=0;this.stalled=0;this.changed?.(true);return true;
  }
  cancel(){
    if(this.route){this.s.travel.stop();this.changed?.(false);}
    this.route=null;
  }
  tick(){
    if(!this.route)return '';
    const s=this.s,hz=s.data.motion.hz,k=s.data.meterScale;
    while(this.cursor<this.route.points.length){
      const [x,y]=this.route.points[this.cursor],u=x-s.x,v=y-s.y,n=Math.hypot(u,v);
      if(n<(this.route.ab ? .00003 : .018)){this.cursor++;continue;}
      const speed=Math.min((this.route.seat||this.route.indoor119?this.route.speed:this.route.ab?(this.route.speed||2.8):3.65)*k,n*hz),a=u/n,b=v/n;
      const ox=s.x,oy=s.y;
      s.travel.vx=a*speed/k;s.travel.vz=b*speed/k;
      const stair=this.route.stair119;
      s.step(a,b,false,speed,true,true,stair&&this.cursor>=stair.start?stair:null);
      s.travel.height=s.travel.floor=s.travel.platform(s.x,s.y,s.scene);
      if(s.travel.cooldown>0)s.travel.cooldown--;
      if(s.travel.land>0)s.travel.land--;
      this.stalled=Math.hypot(s.x-ox,s.y-oy)<.0001?this.stalled+1:0;
      if(this.stalled<5)return '';
      this.cancel();return 'blocked';
    }
    this.cancel();return 'arrived';
  }
}

export function compass(s,j,open,pilot){
  const tray=document.createElement('div'),map=document.createElement('button'),toggle=document.createElement('button'),stop=document.createElement('button');
  tray.id='shoreDial';tray.hidden=true;
  const image=new Image(),paper=document.createElement('canvas');
  image.src='pack/atlas.png';paper.width=paper.height=256;
  const ctx=paper.getContext('2d');
  // Cull the complete path only when none of its spans reach the dial.
  // Keeping the original closed stroke preserves joins and antialiasing.
  const road=new Path2D(),spans=[],path=s.data.loop83.path;
  if(path.length){
    const [gx,gy]=path.at(-1);
    let [a,b]=s.world(gx,gy,'campus'),span;
    for(let i=0;i<path.length;i++){
      const [x,z]=s.world(path[i][0],path[i][1],'campus');
      if(i%48===0){
        span={left:a,right:a,top:b,bottom:b};spans.push(span);
      }
      span.left=Math.min(span.left,x);span.right=Math.max(span.right,x);
      span.top=Math.min(span.top,z);span.bottom=Math.max(span.bottom,z);
      road.lineTo(2*x,2*z);a=x;b=z;
    }
    road.closePath();
  }
  map.append(paper);map.onclick=open;stop.onclick=()=>pilot.cancel();stop.hidden=true;
  pilot.changed=active=>{stop.hidden=!active;};
  tray.append(map,toggle,stop);document.body.append(tray);
  let prev=-Infinity,language='',lastRoute,lastCursor=-1,px=NaN,pz=NaN,heading=NaN;
  toggle.onclick=()=>{map.hidden=!map.hidden;prev=-Infinity;language='';};
  // The dial is north-up. During a turn only the arrow moves. Save its
  // opaque underlay on the first turn, so walking never needs a canvas copy.
  const patch=document.createElement('canvas');patch.width=patch.height=80;
  let saved=false;
  function paint(x,z,route,cursor){
    ctx.fillStyle='#0f4146';ctx.fillRect(0,0,256,256);
    ctx.drawImage(image,-722-2*x,-432-2*z);
    ctx.save();ctx.translate(128-2*x,128-2*z);
    // 64 m from centre to edge plus 12 m for stroke width and miters.
    for(const span of spans){
      if(x+76<span.left||x-76>span.right||z+76<span.top||z-76>span.bottom)continue;
      ctx.strokeStyle='#125e5f';ctx.lineWidth=3.7;ctx.stroke(road);break;
    }
    for(const q of s.data.loop83.sites){
      const [a,b]=q.p;if(Math.abs(x-a)>65||Math.abs(z-b)>65)continue;
      ctx.beginPath();ctx.arc(2*a,2*b,5,0,Math.PI*2);
      ctx.fillStyle=q.id.includes('pickup')?'#d86431':'#20577c';ctx.fill();
      ctx.strokeStyle='#fff4dd';ctx.lineWidth=1.9;ctx.stroke();
    }
    ctx.restore();
    if(route?.length){
      ctx.lineCap=ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(128,128);
      for(let i=cursor;i<route.length&&i<cursor+192;i++){
        const [a,b]=route[i];
        const [m,n]=s.world(a,b);
        ctx.lineTo(128+2*(m-x),128+2*(n-z));
      }
      ctx.strokeStyle='#fff2cd';ctx.lineWidth=10;ctx.stroke();
      ctx.strokeStyle='#bc502f';ctx.lineWidth=6;ctx.stroke();
    }
    ctx.font='bold 20px sans-serif';ctx.fillStyle='#0c414a';ctx.fillText('N',120,29);
  }
  return (visible,route,active,yaw,now,cursor=0)=>{
    if(tray.hidden===visible)tray.hidden=!visible;
    if(stop.hidden===active)stop.hidden=!active;
    if(!visible||now-prev<90)return;
    prev=now;
    if(language!==window.CampusLocale.state.lang){
      language=window.CampusLocale.state.lang;
      const text=window.CampusLocale.text;
      stop.textContent=text('Stop walk');
      toggle.textContent=map.hidden?text('Mini map'):'−';
      toggle.ariaLabel=map.hidden?toggle.textContent:text('Fold map');
      map.ariaLabel=text('Open campus map');
    }
    if(map.hidden||!image.naturalWidth)return;
    const [x,z]=s.world(s.x,s.y);
    const turning=x===px&&z===pz&&lastRoute===route&&lastCursor===cursor;
    if(turning&&yaw===heading)return;
    px=x;pz=z;heading=yaw;lastRoute=route;lastCursor=cursor;
    if(turning&&saved)ctx.drawImage(patch,88,88);
    else{
      paint(x,z,route,cursor);saved=turning;
      if(turning)patch.getContext('2d').drawImage(paper,88,88,80,80,0,0,80,80);
    }
    ctx.save();ctx.translate(128,128);ctx.rotate(-yaw);
    ctx.beginPath();ctx.moveTo(0,-22);ctx.lineTo(14,15);ctx.lineTo(0,10);ctx.lineTo(-14,15);ctx.closePath();
    ctx.strokeStyle='white';ctx.lineWidth=6;ctx.stroke();ctx.fillStyle='#103e53';ctx.fill();ctx.restore();
  };
}
