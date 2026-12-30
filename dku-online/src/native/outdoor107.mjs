import {courtSolids} from './courts122.mjs';
// V117.11 model sections at 0.31, 0.76 and 1.41 m, rounded to centimetres.
// These old tree sites also intersect the brook rails, perimeter posts,
// bike hardware or planted beds. Retain their masks pending a separate
// survey of those fixtures. Coordinates use east / south, in metres.
const sharedSites=[
  [-329.28,38.4],[341.9,176.74],[-352.95,-153.07],[-227.76,-111.51],[-197.78,-119.93],
  [-297.72,-157.27],[170.95,-150.44],[-245.12,160.43],[-235.65,-164.64],[140.97,-78.9],
  [-318.76,-156.75],[92.05,97.31],[-97.31,160.43],[158.85,-62.07],[-84.69,160.43],
  [332.43,177.26],[-345.06,-48.92],[-309.29,56.28],[-314.55,110.99],[-318.23,89.42],
  [-325.07,63.12],[-337.69,106.25],[-218.29,189.36],[102.57,93.63],[190.94,-175.68],
  [-339.27,95.73],[116.77,94.68],[220.39,-189.89],[253.53,172],[173.58,-191.99],
  [165.16,-241.43],[-314.02,124.14],[339.27,-244.06],[309.81,176.21],[-332.96,-155.7],
  [-178.84,160.96],[236.7,-115.72],[-144.65,-162.53],[-342.95,-154.64],[245.12,-62.59],
  [396.6,73.11],[-274.57,-180.94],[-226.18,-94.15],[-321.91,-14.2],[160.43,-191.46],
  [242.49,-185.68],[223.55,-204.61],[397.13,118.35],[-333.48,14.73],[-203.56,-159.38],
  [397.13,106.78],[395.55,62.07],[-189.36,158.85],[-183.57,-159.38],[-51.02,164.64],
  [395.55,48.39],[-225.13,-159.38],[185.15,-150.44],[396.6,83.11],[-133.6,-162.01],
  [145.7,-168.85],[315.6,-248.27],[119.4,169.9],[218.29,-175.68],[113.09,163.06],
  [395.55,33.14],[28.93,-196.72]
];

// Recover only complete, isolated legacy tree footprints. The original
// raster used a 7–8 cell square with clipped corners, even where later
// planting passes removed the tree. Any connection to another solid, a
// larger component or an off-centre anchor disqualifies the whole site.
function oldTreeCells(data,bits){
  const {w,h}=data.scenes.campus,[u,v,e,f]=data.anchor,S=data.meterScale;
  const vacant=new Set(),blocked=p=>!(bits[p>>3]&(1<<(p&7)));
  for(const [type,points] of data.furniture??[]){
    if(type!=='tree'||points.length!==1)continue;
    const [[x,north]]=points,z=-north;
    // The faculty courtyard has no exterior walk-in gate. Its floor
    // belongs to the disconnected island removed by boundary120.
    if(x> -344.53&&x< -318.23&&z> -128.87&&z< -103.096)continue;
    if(sharedSites.some(([a,b])=>Math.abs(a-x)<.02&&Math.abs(b-z)<.02))continue;
    const a=u+(x-e)*S,b=v+(z-f)*S,seed=Math.round(b)*w+Math.round(a);
    if(a<8||a>w-9||b<8||b>h-9||!blocked(seed))continue;
    const cells=new Set([seed]);
    let l=w,r=0,t=h,d=0,sx=0,sy=0;
    for(const p of cells){
      const i=p%w,j=Math.floor(p/w);
      l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,j);d=Math.max(d,j);
      sx+=i;sy+=j;
      if(r-l>7||d-t>7||cells.size>55)break;
      for(const q of [p-1,p+1,p-w,p+w])if(blocked(q))cells.add(q);
    }
    const count=cells.size;
    if(count<44||count>55||r-l<6||r-l>7||d-t<6||d-t>7||Math.hypot(sx/count-a,sy/count-b)>.61)continue;
    for(const p of cells)vacant.add(p);
  }
  return vacant;
}

// Project only permanent solids, at their rendered placement. Never turn a
// tree crown, overhanging beam, event prop or retiring decoration into a wall.
// The authoritative multiplayer grid is immutable; this pass receives a copy.
export function outdoorSolids(data,graph,bits,moved){
  const objects=data.iris?.campus;
  if(!objects||!data.loop83)return;
  const [u,v,e,f]=data.anchor,S=data.meterScale,{w,h,slice:[start,end]}=data.scenes.campus;
  const changed=new Map(),reserved=new Set();
  const vacant=oldTreeCells(data,bits);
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
    vacant.delete(p);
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
  // Preserve the original topology of unreachable islands already filtered
  // by boundary120 (one isolated grid cell behind B). Don't create a route
  // from these excluded cells to a live path in the terrain overlay.
  const isolated=new Set();
  courtSolids(data,(x,y)=>{
    const p=x+w*y;
    if(![p-w,p+w,p-1,p+1].some(i=>bits[i>>3]&(1<<(i&7))))isolated.add(p);
  });
  courtSolids(data,(x,y)=>{if(!isolated.has(x+w*y))block(x,y);});
  if(!changed.size&&!vacant.size)return;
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
  if(!split.size&&!vacant.size)return;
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
  // Add only the pieces uncovered between the old tree footprint and
  // the new trunk. Match 20-cell navigation partitions, then form seams
  // with their neighbours. All work here runs during bake107, never per tick.
  if(vacant.size){
    const buckets=new Map();
    const cell=(x,y)=>Math.floor(x/20)+65536*Math.floor(y/20);
    function index(id){
      if(!tiles[id])return;
      const [x,y]=tiles[id],key=cell(x,y);
      if(!buckets.has(key))buckets.set(key,[]);
      buckets.get(key).push(id);
    }
    for(let i=start;i<end;i++)index(i);
    for(const i of graph.extra)index(i);
    const first=coords.length,prior=new Map();
    for(const p of [...vacant].sort((a,b)=>a-b)){
      bits[p>>3]|=1<<(p&7);
      const x=p%w,y=Math.floor(p/w);
      if(x%20&&vacant.has(p-1))continue;
      let r=x;
      while((r+1)%20&&vacant.has(p+r-x+1))r++;
      const key=x+w*r,id=prior.get(key);
      if(y%20&&id!==undefined&&tiles[id][3]===y-1){
        tiles[id][3]=y;coords[id][1]=(tiles[id][1]+y)/2;
      }else{
        const next=coords.length;
        tiles[next]=[x,y,r,y];coords.push([(x+r)/2,y]);graph.extra.push(next);prior.set(key,next);
      }
    }
    const last=coords.length;
    for(let i=first;i<last;i++){
      const [x,y,r,b]=tiles[i];
      for(let j=Math.floor((y-1)/20);j<=Math.floor((b+1)/20);j++)
        for(let col=Math.floor((x-1)/20);col<=Math.floor((r+1)/20);col++)
          for(const k of buckets.get(col+65536*j)??[])connect(i,k);
      index(i);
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
