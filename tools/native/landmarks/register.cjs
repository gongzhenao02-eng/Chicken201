// Run on the assembled web files, before hashing the service worker inputs.
const fs=require('node:fs'),path=require('node:path');
const native=path.resolve(__dirname,'../../../dku-online/native');
require('./bake107.cjs')(native);
const read=p=>fs.readFileSync(path.join(native,p),'utf8');
const save=(p,v)=>fs.writeFileSync(path.join(native,p),v);
// Preserve the v1 wire format and the v2 event grid. Only changed bytes
// and relocated portals are needed by the Web invitation predictor.
function registerPond(){
  const geometry=path.resolve(native,'../../server/src/main/resources/geometry');
  const web=fs.readFileSync(path.join(native,'pack/campus.stand'));
  const server=fs.readFileSync(path.join(geometry,'campus.stand'));
  const world=JSON.parse(fs.readFileSync(path.join(geometry,'pond.json')));
  const pack=JSON.parse(read('pack/campus.json'));
  if(web.length!==server.length||web.length>0x1000000||world.contentRevision!==pack.contentRevision)
    throw Error('Unexpected Pond world or mask length');
  const bytes=[],positions=[];
  for(let i=0;i<web.length;i++)if(web[i]!==server[i])bytes.push(i>>16,i>>8&255,i&255,web[i]^server[i]);
  for(const base of world.doors){
    const d=pack.doors.find(t=>t.id===base.id&&t.active);
    if(!d||d.scene!==base.scene||d.width!==base.width||d.dx!==base.dx||d.dy!==base.dy||
        d.inside.x!==base.inside.x||d.inside.y!==base.inside.y)throw Error('Unexpected Pond door '+base.id);
    const {trigger:t,outside:p}=base;
    if(t.x!==d.trigger.x||t.y!==d.trigger.y||p.x!==d.outside.x||p.y!==d.outside.y)
      positions.push([d.id,t.x,t.y,p.x,p.y]);
  }
  const source=read('pond.mjs'),mask="const invitationDelta='';",doors='const roomPositions=[];';
  if(!source.includes(mask)||!source.includes(doors))throw Error('Missing Pond prediction placeholders');
  save('pond.mjs',source.replace(mask,"const invitationDelta='"+Buffer.from(bytes).toString('base64')+"';")
    .replace(doors,'const roomPositions='+JSON.stringify(positions)+';'));
}
registerPond();

// A journal may be restored before the model is ready. Generate a compact
// list of *only* the walkable cells that were blocked in the shipping grid.
function openings(){
  const {Motion}=require(path.join(native,'motion.mjs'));
  const {terrain}=require(path.join(native,'site.mjs'));
  const data=JSON.parse(read('pack/campus.json')),grid=fs.readFileSync(path.join(native,'pack/campus.stand'));
  const raw=require('node:zlib').gunzipSync(fs.readFileSync(path.join(native,'pack/landmarks.bin')));
  const meta=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12))).scenes[0].extras;
  const s=new Motion(data,{campus:grid});
  const site=terrain(s,meta),after=site.bits,{w,h}=data.scenes.campus;
  exportNative(data,meta,grid,site,raw);
  const added=i=>!!((after[i>>3]&~grid[i>>3])&(1<<(i&7)));
  const runs=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(!added(x+w*y))continue;
    const start=x;
    while(x+1<w&&added(x+1+w*y))x++;
    const prev=runs.find(r=>r[0]===start&&r[2]===x&&r[3]===y-1);
    if(prev)prev[3]=y;
    else runs.push([start,y,x,y]);
  }
  return runs;
}
const journal=read('save.mjs'),cells=/^const openings\s*=\[\];$/m;
if(!cells.test(journal))throw Error('Missing journal cache in save.mjs');
save('save.mjs',journal.replace(cells,'const openings='+JSON.stringify(openings())+';'));
// Bake the dock's original stroke colours into small SVGs. This avoids
// making the compositor build a filter graph on the first walking frame.
// The avatar is dynamic and continues to use its own picture.
const strokes={sun:'#ff5f08',map:'#1c6e6b',book:'#2850a6',leaf:'#1c6e6b',
               orbit:'#ff3b72',bell:'#040b10',hand:'#ffffff'};
const icons={};
for(const [name,colour] of Object.entries(strokes)){
  const vector=read('design/'+name+'.svg').trim();
  if(!vector.includes('stroke="#102E42"'))throw Error('Review icon '+name);
  icons[name]='data:image/svg+xml,'+encodeURIComponent(vector.replace('stroke="#102E42"','stroke="'+colour+'"'));
}
const hud=read('design/hud.js'),palette=/^  const colouredIcons=\{\};$/m;
if(!palette.test(hud))throw Error('Missing dock icon palette');
save('design/hud.js',hud.replace(palette,'  const colouredIcons='+JSON.stringify(icons)+';'));

// Compile the same survey for Godot. Keep the server mask and the canonical
// campus revision intact. Only the 3 upgraded locations require extra data.
function exportNative(data,meta,grid,site,raw){
  const out=path.resolve(native,'../../build/native/app/pack');
  const put=(key,bytes)=>fs.writeFileSync(path.join(out,key),bytes);
  const sha=bytes=>require('node:crypto').createHash('sha256').update(bytes).digest('hex');
  const model=fs.readFileSync(path.join(native,'pack/landmarks.bin'));
  const graph=site.graph,replace=[],retired=[],extra=[];
  for(let i=0;i<grid.length;i++)if(grid[i]!==site.bits[i])replace.push([i,site.bits[i]]);
  for(let i=0;i<data.nav.tiles.length;i++)if(data.nav.tiles[i]&&!graph.tiles[i])retired.push(i);
  for(const index of graph.extra)extra.push([index,graph.tiles[index]]);
  // Interpolate the same smooth stair nosings as the JS walking model.
  // Heights are mm above datum. Zero is reserved for the base campus.
  const fields=[],blocks=[];
  for(const [x,z,w,h,density] of [[158,138,16,14,32],[-252,156,30,30,16],[115,156,102,64,16]]){
    const cols=w*density+1,rows=h*density+1;
    const block=Buffer.alloc(cols*rows*2);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const y=site.ground(x+i/density,z+j/density);
      if(Number.isFinite(y))block.writeUInt16LE(Math.round(y*1000)+1,2*(i+cols*j));
    }
    fields.push([x,z,cols,rows,density,blocks.reduce((n,b)=>n+b.length,0)]);
    blocks.push(block);
  }
  const bytes=Buffer.concat(blocks),elevations=require('node:zlib').deflateSync(bytes,{level:9});
  const overlay={revision:data.contentRevision,modelHash:sha(model),raw:raw.length,fields,
    heightSize:bytes.length,heightHash:sha(elevations),meta,replace,retired,extra,
    coords:graph.coords.slice(data.nav.coords.length),arcs:graph.arcs};
  put('sites58.json',JSON.stringify(overlay));
  put('elevations58.bytes',elevations);
  put('landmarks.bin.bytes',model);
}
