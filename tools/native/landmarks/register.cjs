// Run on the assembled web files, before hashing the service worker inputs.
const fs=require('node:fs'),path=require('node:path');
const native=path.resolve(__dirname,'../../../dku-online/native');
const read=p=>fs.readFileSync(path.join(native,p),'utf8');
const save=(p,v)=>fs.writeFileSync(path.join(native,p),v);
// A journal may be restored before the model is ready. Generate a compact
// list of *only* the walkable cells that were blocked in the shipping grid.
function openings(){
  const {Motion}=require(path.join(native,'motion.mjs'));
  const {terrain}=require(path.join(native,'site.mjs'));
  const data=JSON.parse(read('pack/campus.json')),grid=fs.readFileSync(path.join(native,'pack/campus.stand'));
  const raw=require('node:zlib').gunzipSync(fs.readFileSync(path.join(native,'pack/landmarks.bin')));
  const meta=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12))).scenes[0].extras;
  const s=new Motion(data,{campus:grid});
  const after=terrain(s,meta).bits,{w,h}=data.scenes.campus;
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
