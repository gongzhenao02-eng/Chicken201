// Routes starting on the outdoor grid. This fallback is only used for the
// revised loop, or an old route that would now cross a solid object.
export function approach(s,x,y){
  if(s.scene!=='campus'||!s.clear(s.x,s.y)||!s.clear(x,y))return null;
  const w=s.data.scenes.campus.w,grid=s.grids.campus;
  const sx=Math.round(s.x),sy=Math.round(s.y),gx=Math.round(x),gy=Math.round(y);
  const start=sx+sy*w,goal=gx+gy*w;
  const open=[],seen=new Map(),parents=new Map(),done=new Set();
  function enqueue(at,score){
    let n=open.length;
    while(n>0){
      const a=(n-1)>>1;
      if(open[a][0]<=score)break;
      open[n]=open[a];n=a;
    }
    open[n]=[score,at];
  }
  function poll(){
    const item=open[0],next=open.pop();
    let n=0;
    while(2*n+1<open.length){
      let c=2*n+1;
      if(c+1<open.length&&open[c+1][0]<open[c][0])c++;
      if(next[0]<=open[c][0])break;
      open[n]=open[c];n=c;
    }
    if(open.length)open[n]=next;
    return item[1];
  }
  // Clear the five stepping blocks beside the spawn. Their upper faces
  // are jump targets, not walking surfaces, despite walkable ground cells.
  const {spawn,meterScale:k,travel}=s.data;
  const props=travel.platforms.map(([u,v,w,h])=>[spawn.x+u*k,spawn.y+v*k,w*k*.5+.74,h*k*.5+.74]);
  // Portal planes stop the pilot even where the cell is physically clear.
  // Keep indoor portals available for manual entry, and approach on the outside.
  const thresholds=new Set();
  for(const id of s.data.scenes.campus.doors){
    const d=s.doors[id],p=d.trigger;
    const x=Math.round(p.x-d.dx*s.data.motion.plane);
    const y=Math.round(p.y-d.dy*s.data.motion.plane);
    const radius=Math.ceil(d.width*.5+.65);
    for(let i=-radius;i<=radius;i++)thresholds.add(x-i*d.dy+(y+i*d.dx)*w);
  }
  function ok(i){
    if(!(grid[i>>3]&(1<<(i&7))))return false;
    if(thresholds.has(i)&&i!==start&&i!==goal)return false;
    const y=Math.floor(i/w),x=i%w;
    if(y<spawn.y-14*k||x<spawn.x-6*k||x>spawn.x+2||y>spawn.y)return true;
    if(i===start||i===goal)return true;
    for(const [a,b,rx,ry] of props)if(Math.abs(a-x)<rx&&Math.abs(b-y)<ry)return false;
    return true;
  }
  const steps=[1,-1,w,-w,w+1,w-1,-w+1,-w-1];
  enqueue(start,0);seen.set(start,0);
  while(open.length&&done.size<290000){
    const i=poll();
    if(done.has(i))continue;
    done.add(i);
    if(i===goal){
      const path=[[x,y]];
      let prior=0;
      for(let a=goal;a!==start;){
        const b=parents.get(a);
        if(prior!==a-b)path.push([a%w,Math.floor(a/w)]);
        prior=a-b;a=b;
      }
      path.push([sx,sy],[s.x,s.y]);
      return path.reverse();
    }
    const a=i%w,b=Math.floor(i/w);
    for(let k=0;k<8;k++){
      const n=i+steps[k];if(!ok(n)||done.has(n))continue;
      const u=n%w,v=Math.floor(n/w);
      if(Math.abs(a-u)>1||u>s.data.bounds[0]||v>s.data.bounds[1])continue;
      if(k>=4&&(!ok(i+u-a)||!ok(i+(v-b)*w)))continue;
      const g=seen.get(i)+(k<4?1:Math.SQRT2);
      if(g>=(seen.get(n)??Infinity))continue;
      const dx=Math.abs(u-gx),dy=Math.abs(v-gy);
      seen.set(n,g);parents.set(n,i);
      enqueue(n,g+1.32*(Math.max(dx,dy)+.41421356*Math.min(dx,dy)));
    }
  }
  return null;
}
export function circuit(s,reverse=false){
  const track=s.data.loop83.path;
  let best=Infinity,first=0;
  for(let i=0;i<track.length;i++){
    const [x,y]=track[i],d=(x-s.x)**2+(y-s.y)**2;
    if(d>=best)continue;
    best=d;first=i;
  }
  const points=approach(s,...track[first]);
  if(!points)return null;
  for(let j=1;j<=track.length;j++)points.push(track[(track.length+first+(reverse?-j:j))%track.length]);
  return {points};
}
// Both lines use the same pixel coordinates as Motion. Index once so the
// location label never needs a full loop scan during a frame.
export function loopVicinity(loop,scale){
  const size=5*scale, buckets=new Map();
  for(const [points,radius] of [[loop.carriageway,3.65],[loop.path,1.37]]){
    for(const [x,y] of points){
      const key=Math.floor(x/size)+4096*Math.floor(y/size);
      if(!buckets.has(key))buckets.set(key,[]);
      buckets.get(key).push([x,y,(radius*scale)**2]);
    }
  }
  return (x,y)=>{
    const origin=Math.floor(x/size)+4096*Math.floor(y/size);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const rows=buckets.get(origin+i+4096*j);
      if(!rows)continue;
      for(const p of rows)if((x-p[0])**2+(y-p[1])**2<=p[2])return true;
    }
    return false;
  };
}

export function paintCircuit(ctx,loop,a){
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  ctx.beginPath();for(const [x,y] of loop.path)ctx.lineTo(x,y);ctx.closePath();
  ctx.strokeStyle='#fff7da';ctx.lineWidth=3.1*a;ctx.stroke();
  ctx.strokeStyle='#088173';ctx.lineWidth=1.73*a;ctx.stroke();
  for(const q of loop.sites){
    ctx.beginPath();ctx.arc(q.x,q.y,3.1*a,0,Math.PI*2);
    ctx.fillStyle=q.id.includes('pickup')?'#dc7235':q.id.includes('gate')?'#104d88':'#258376';
    ctx.fill();ctx.lineWidth=1*a;ctx.strokeStyle='#fff';ctx.stroke();
  }
  ctx.restore();
}

