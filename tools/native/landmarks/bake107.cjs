// Compile the expensive footprint and seam search on the build host. The
// public module contains only integer deltas and the small applicator below.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function applyPatch(p,data,graph,bits,moved){
  if(data.contentRevision!==p.revision||graph.coords.length!==p.origin||graph.arcs.length!==p.edges)throw Error('Unexpected campus navigation revision');
  for(const [start,end] of p.open)for(let i=start;i<=end;i++)bits[i>>>3]|=1<<(i&7);
  for(const cell of p.blocked){bits[cell>>>3]&=~(1<<(cell&7));moved.add(cell);}
  for(const i of p.retire)graph.tiles[i]=null;
  graph.extra=graph.extra.filter(i=>graph.tiles[i]);
  for(const tile of p.tiles){
    const i=graph.coords.length;
    graph.extra.push(i);graph.tiles[i]=tile;
    graph.coords.push([(tile[0]+tile[2])*.5,(tile[1]+tile[3])*.5]);
  }
  // Two arcs share one seam. Store only its adjacent rectangles and
  // insertion offset. This preserves shortest-path ties without shipping
  // duplicate coordinates, arc endpoints or absolute seam indices.
  const joined=[];
  let drop=0,insert=0;
  for(let n=0;n<=graph.arcs.length;n++){
    while(p.links[insert]===joined.length){
      const a=p.links[insert+1],b=p.links[insert+2];
      insert+=3;
      if(b<0){joined.push([a,-b]);continue;}
      const [l,t,r,d]=graph.tiles[a],[x,y,z,h]=graph.tiles[b],m=graph.coords.length;
      graph.coords.push([(Math.max(x,l)+Math.min(z,r))*.5,(Math.max(y,t)+Math.min(h,d))*.5]);
      joined.push([a,m],[m,b]);
    }
    if(n===graph.arcs.length)break;
    if(p.remove[drop]===n)drop++;
    else joined.push(graph.arcs[n]);
  }
  graph.arcs=joined;
}
function bake(folder){
  const native=path.resolve(folder),read=name=>fs.readFileSync(path.join(native,'pack',name));
  const data=JSON.parse(read('campus.json'));
  if(!data.loop83)return;
  const {terrain}=require(path.join(native,'site.mjs'));
  const {outdoorSolids}=require(path.resolve(__dirname,'../../../dku-online/src/native/outdoor107.mjs'));
  const raw=require('node:zlib').gunzipSync(read('landmarks.bin'));
  const meta=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12))).scenes[0].extras;
  const s={data,grids:{campus:read('campus.stand')}};
  let p;
  const expected=terrain(s,meta,(d,g,b,m)=>{
    const origin=g.coords.length,prior=g.arcs,tiles=g.tiles.slice(),before=new Set(m),original=b.slice();
    outdoorSolids(d,g,b,m);
    // The mask is a local copy. Preserve the incoming grid for server
    // prediction, cache only the newly usable runs for solo movement.
    const open=[];
    for(let j=0;j<b.length;j++){
      const added=b[j]&~original[j];
      if(!added)continue;
      for(let bit=0;bit<8;bit++)if(added&(1<<bit)){
        const i=8*j+bit,last=open.at(-1);
        if(last&&last[1]===i-1)last[1]=i;
        else open.push([i,i]);
      }
    }
    const kept=new Set(g.arcs),old=new Set(prior);
    const fresh=[],at=[],remove=[],retire=[];
    for(let i=0;i<g.arcs.length;i++)if(!old.has(g.arcs[i])){at.push(i);fresh.push(g.arcs[i]);}
    for(let i=0;i<prior.length;i++)if(!kept.has(prior[i]))remove.push(i);
    for(let i=0;i<tiles.length;i++)if(tiles[i]&&!g.tiles[i])retire.push(i);
    const links=[];
    for(let i=0;i<fresh.length;i++){
      const [a,b]=fresh[i];
      if(b<origin){links.push(at[i],a,-b);continue;}
      assert.equal(fresh[i+1][0],b);
      links.push(at[i],a,fresh[++i][1]);
    }
    p={revision:d.contentRevision,origin,edges:prior.length,open,blocked:[...m].filter(i=>!before.has(i)),retire,
       tiles:g.tiles.slice(origin),remove,links};
  });
  const encoded=JSON.stringify(p);
  const check=terrain(s,meta,(...args)=>applyPatch(JSON.parse(encoded),...args));
  assert.deepEqual(check.bits,expected.bits);
  for(const key of ['coords','arcs','tiles','ports','extra'])assert.deepEqual(check.graph[key],expected.graph[key],key);
  const body=applyPatch.toString()+'\nexport function outdoorSolids(...args){applyPatch(JSON.parse('+JSON.stringify(encoded)+'),...args);}\n';
  fs.writeFileSync(path.join(native,'outdoor107.mjs'),body);
  console.log('Verified outdoor collision overlay',p.blocked.length,'cells,',p.retire.length,'split tiles,',Buffer.byteLength(body),'bytes');
}
if(require.main===module)bake(process.argv[2]||'dku-online/native');
module.exports=bake;
