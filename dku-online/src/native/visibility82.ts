// Spatial broad phase for the campus instance stream. Numbers are eye-space
// metres [low, dynamic, high]. Resolve string rules once at load, never per leaf.
function thresholds(kind:string,alternate:boolean){
  if(kind==='fwSedge')return [11,23,23];
  if(/^(fw67Sedge|fw69BridgeTuft|fw69StandGrass|fw69RearVerge)/.test(kind)||kind==='fwFluted'||kind==='fw69Toe')return [9,16,24];
  if(alternate&&/^fw69(Court|EastBeds|GalleryOak)/.test(kind))return [14,24,38];
  if(kind.startsWith('fwTier'))return [17,32,49];
  if(kind.startsWith('fw42'))return [15,23,33];
  if(kind.startsWith('fw43'))return [13,20,28];
  if(kind.startsWith('fw55Club'))return [16,26,36];
  if(kind.startsWith('fw44')||kind.startsWith('fw45'))return [21,34,48];
  return [36,62,110];
}

export function classify(kind:string,alternate:boolean){
  const field=kind.startsWith('fw');
  return {
    field,
    shortRange:/^fw8[12]/.test(kind),
    fine:!alternate&&kind.startsWith('fwFine'),
    fairOnly:kind==='fw47Board'||kind==='fw69FairNotice',
    event:kind==='fw55Commons'||/^fw55(Club|Pennon|Welcome)/.test(kind),
    summer:kind==='fw45Raft'||kind.startsWith('waterRose'),
    winter:kind==='fw64Shelf'||kind==='fw69Shoal',
    limits:field?thresholds(kind,alternate):null
  };
}

// One sector covers the centres plus the maximum radius of all child tiles.
// Keep large spans separate so a bridge cannot make a whole grove visible.
// A reusable bitset restores author order even when multiple sectors feed
// the same translucent batch. The caller still performs exact tile tests.
export function sectorIndex(sets){
  const grid=new Map(),entries=[];
  for(const group of sets){
    for(const tile of group.tiles){
      const {x,y,z}=tile.center;
      const key=Math.floor(x/48)+Math.floor(z/48)*65536+(tile.radius>32?1e9:0);
      let cell=grid.get(key);
      if(!cell){
        cell={x:0,y:0,z:0,r:0,minX:x,minY:y,minZ:z,maxX:x,maxY:y,maxZ:z,indices:[]};
        grid.set(key,cell);
      }
      cell.minX=Math.min(cell.minX,x);cell.maxX=Math.max(cell.maxX,x);
      cell.minY=Math.min(cell.minY,y);cell.maxY=Math.max(cell.maxY,y);
      cell.minZ=Math.min(cell.minZ,z);cell.maxZ=Math.max(cell.maxZ,z);
      cell.r=Math.max(cell.r,tile.radius);
      cell.indices.push(entries.length);
      entries.push({group,tile});
    }
  }
  const cells=[...grid.values()],bits=new Uint32Array(Math.ceil(entries.length/32));
  for(const c of cells){
    c.x=(c.maxX+c.minX)*.5;c.y=(c.maxY+c.minY)*.5;c.z=(c.maxZ+c.minZ)*.5;
    c.r+=Math.hypot(c.maxX-c.x,c.maxY-c.y,c.maxZ-c.z)+.01;
    // Tile indices are increasing. Collapse the writes for each 32-tile
    // page once, while the survey index is built.
    const spans=[];
    for(const id of c.indices){
      const page=id>>>5;
      if(!spans.length||page!==spans[spans.length-2])spans.push(page,0);
      spans[spans.length-1]|=1<<(id&31);
    }
    c.indices=spans;
  }
  function select(x,y,z,sin,cos,sa,ca,rx,ry,reach,margin,slope,far=210){
    bits.fill(0);
    for(let j=0;j<cells.length;j++){
      const c=cells[j],u=c.x-x,v=c.z-z,t=c.y-y,along=u*sin+v*cos;
      const depth=reach-t*sa-along*ca;
      const extent=c.r+margin+slope*(Math.abs(depth)+c.r);
      if(reach&&(depth< -extent||depth>far+c.r))continue;
      const span=reach?(depth+extent)/reach:1;
      if(Math.abs(u*cos-v*sin)>rx*span+extent||Math.abs(t*ca-along*sa)>ry*span+extent)continue;
      const ids=c.indices;
      for(let i=0;i<ids.length;i+=2)bits[ids[i]]|=ids[i+1];
    }
    return bits;
  }
  return {entries,select};
}
