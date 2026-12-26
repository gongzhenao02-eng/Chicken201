// Project only permanent solids, at their rendered placement. Never turn a
// tree crown, overhanging beam, event prop or retiring decoration into a wall.
// The authoritative multiplayer grid is immutable; this pass receives a copy.
export function outdoorSolids(data,graph,bits,moved){
  const objects=data.iris?.campus;
  if(!objects||!data.loop83)return;
  const [u,v,e,f]=data.anchor,S=data.meterScale,{w,h,slice:[start,end]}=data.scenes.campus;
  const changed=new Map(),reserved=new Set();
  function protect(x,y){reserved.add(Math.round(y)*w+Math.round(x));}
  for(const p of [data.spawn,...data.loop83.sites,...Object.values(data.targets),...Object.values(data.moments||{})]){
    if(p&&(!p.scene||p.scene==='campus')&&Number.isFinite(p.x+p.y))protect(p.x,p.y);
  }
  // Both lanes are authored continuous tours. Protect the intervening cells
  // as well as their sparse knots, and leave every physical doorway clear.
  for(const line of [data.loop83.path,data.loop83.carriageway]){
    for(let i=0;i<line.length;i++){
      const [x,y]=line[i],[a,b]=line[(i+1)%line.length];
      const n=Math.ceil(Math.max(Math.abs(x-a),Math.abs(y-b))*4);
      for(let j=0;j<n;j++)protect(x+(a-x)*j/n,y+(b-y)*j/n);
    }
  }
  // The Community Center guide sketches on the library apron at 10:50.
  // Keep the stepping stone immediately north of the tree, not its trunk.
  protect(1190,768);
  // The Graduate Student Center guide cuts across this corner of the walk.
  protect(913,559);
  for(const door of data.doors)if(door.active){
    const {x,y}=door.trigger;
    for(let j=-2;j<=5;j++)for(let i=-3;i<=3;i++)protect(x+j*door.dx-i*door.dy,y+j*door.dy+i*door.dx);
  }
  function block(i,j){
    const p=i+j*w,b=p>>3,bit=1<<(p&7);
    if(i<0||j<0||i>=w||j>=h||!(bits[b]&bit)||reserved.has(p))return;
    const key=Math.floor(i/20)+Math.floor(j/20)*65536;
    let bucket=changed.get(key);
    if(!bucket){bucket=[];changed.set(key,bucket);}
    bucket.push(p);bits[b]&=~bit;moved.add(p);
  }
  // A lattice cell is ~48 cm across. Include the nearest cell at centre,
  // but no extra halo beyond the player's shoulder and the actual solid.
  function stamp(x,z,a,r,h=0){
    const ox=u+(x-e)*S,oy=v+(z-f)*S,cos=Math.cos(a),sin=Math.sin(a);
    const radius=(r+.29)*S,half=h*S;
    const ex=radius+Math.abs(cos)*half,ey=radius+Math.abs(sin)*half;
    for(let i=Math.ceil(ox-ex);i<=ox+ex;i++)for(let j=Math.ceil(oy-ey);j<=oy+ey;j++){
      const dx=i-ox,dy=j-oy;
      const l=Math.max(0,Math.abs(dx*cos-dy*sin)-half),d=dx*sin+dy*cos;
      if(l*l+d*d<=radius*radius)block(i,j);
    }
  }
  for(let n=0;n<=6;n++)for(const [x,,z,k] of objects['canopy'+n]||[]){
    stamp(x,z,0,Math.min(.225,Math.max(.09,k*.112)));
  }
  // Survey dimensions from lakeshore42 and ground41. Rounded ends around
  // the seats and planters avoid snagging the avatar on their outer corners.
  for(const [name,r,half] of [
    ['fw42Column',.396,0],['fw42Light',.118,0],['fw42Lock',.065,.364],
    ['fw42Guard',.095,1.69],['fw42Litter',.24,.34],['fw42Sofa',.37,.87],
    ['fw42Planter',.51,1.43],['fwWhiteLamp',.11,0],['fw69CollegeLamp',.11,0],
    ['fw69TrackLamp',.11,0],['fwHydrant',.22,0],['bench',.32,.73],['bicycle',.16,.70]
  ])for(const [x,,z,k,a] of objects[name]||[])stamp(x,z,a,r*k,half*k);
  for(const [x,,z,k,a] of objects.fw42Trellis||[])for(const dz of [-1.944,1.944]){
    stamp(x+Math.sin(a)*dz*k,z+Math.cos(a)*dz*k,0,.138*k);
  }
  if(!changed.size)return;
  // A bench against the shore or a row of planters can leave a narrow
  // strip where an old save can stand but never get out. Probe just the
  // new margins, ignoring larger areas and all reserved destinations.
  const steps=[-w,-1,1,w];
  const free=p=>bits[p>>3]&(1<<(p&7));
  for(const p of [...changed.values()].flat())for(const d of steps){
    if(!free(p+d))continue;
    const pocket=new Set([p+d]);
    for(const i of pocket){
      if(pocket.size>16)break;
      for(const k of steps)if(free(i+k))pocket.add(i+k);
    }
    if(pocket.size<=16&&![...pocket].some(i=>reserved.has(i))){
      for(const i of pocket)block(i%w,Math.floor(i/w));
    }
  }

  // Recut only rectangles hit by a new solid. Keep all other node indices,
  // interior transitions and edge weights. No work remains per frame.
  const {tiles,coords,ports,extra}=graph,split=new Map();
  const open=(x,y)=>{const i=y*w+x;return bits[i>>3]&(1<<(i&7));};
  function cut(id){
    const t=tiles[id];if(!t)return;
    const [l,top,r,bottom]=t;
    const cells=changed.get(Math.floor(l/20)+Math.floor(top/20)*65536);
    if(!cells||!cells.some(p=>p>=top*w&&p<(bottom+1)*w&&p%w>=l&&p%w<=r))return;
    tiles[id]=null;
    const parts=[];
    split.set(id,parts);
    let prior=[];
    for(let y=top;y<=bottom;y++){
      const next=[];
      for(let x=l;x<=r;){
        if(!open(x,y)){x++;continue;}
        const a=x;
        while(x<r&&open(x+1,y))x++;
        let piece=prior.find(i=>tiles[i][0]===a&&tiles[i][2]===x);
        if(piece===undefined){
          piece=coords.length;tiles[piece]=[a,y,x,y];coords.push([(a+x)*.5,y]);
          parts.push(piece);extra.push(piece);
        }else{
          tiles[piece][3]=y;coords[piece][1]=(tiles[piece][1]+y)*.5;
        }
        next.push(piece);x++;
      }
      prior=next;
    }
  }
  const oldExtra=extra.length;
  for(let i=start;i<end;i++)cut(i);
  for(let i=0;i<oldExtra;i++)cut(extra[i]);
  if(!split.size)return;
  graph.extra=extra.filter(id=>tiles[id]);
  const arcs=[],seams=new Map(),doors=new Set(ports.map(p=>p[0]));
  function connect(i,k){
    const [x,y,z,h]=tiles[i],[a,b,c,d]=tiles[k];
    const l=Math.max(x,a),r=Math.min(z,c),top=Math.max(y,b),bottom=Math.min(h,d);
    if((l===r+1&&top<=bottom)||(top===bottom+1&&l<=r)){
      const j=coords.length;
      coords.push([(l+r)*.5,(top+bottom)*.5]);arcs.push([i,j],[j,k]);
    }
  }
  for(const parts of split.values())for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++)connect(parts[i],parts[j]);
  for(const edge of graph.arcs){
    const [a,b]=edge;
    if(split.has(a))seams.set(b,a);
    if(split.has(b))seams.set(a,b);
  }
  for(const edge of graph.arcs){
    const [a,b]=edge;
    if(!seams.has(a)&&!seams.has(b)){arcs.push(edge);continue;}
    const mid=seams.has(a)?a:b,other=mid===a?b:a,first=seams.get(mid);
    if(doors.has(mid)){
      const [x,y]=coords[mid];
      const piece=split.get(other).find(id=>{
        const [l,t,r,d]=tiles[id];return x>=l-.5&&x<=r+.5&&y>=t-.5&&y<=d+.5;
      });
      if(piece===undefined)throw Error('Lost exterior door landing '+mid);
      arcs.push([piece,mid]);continue;
    }
    if(first===other)continue;
    for(const i of split.get(first)){
      if(split.has(other))for(const j of split.get(other))connect(i,j);
      else connect(i,other);
    }
  }
  graph.arcs=arcs;
}
