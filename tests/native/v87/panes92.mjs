// The browser addresses the UV stream by primitive and vertex. A model
// with correct topology can still be unplayable if the stream is stale.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

const root=resolve(process.argv[2]||'dku-online/native');
const bytes=readFileSync(resolve(root,'../assets/dku-campus-geometry.glb'));
const bin=28+bytes.readUInt32LE(12);
const glb=JSON.parse(bytes.toString('utf8',20,bin-8));
const uv=readFileSync(resolve(root,'pack/panes46.bin'));
const campus=JSON.parse(readFileSync(resolve(root,'pack/campus.json')));
assert.equal(uv.toString('ascii',0,4),'F046');
const found=new Set();
let end=4;
function source(i){
  const a=glb.accessors[i],b=glb.bufferViews[a.bufferView];
  assert(!b.byteStride);
  assert.equal(a.componentType,5126);
  return (b.byteOffset||0)+(a.byteOffset||0)+bin;
}
while(end<uv.length){
  const m=uv.readUInt32LE(end),p=uv.readUInt32LE(end+4),n=uv.readUInt32LE(end+8);
  end+=12;
  const key=m+'/'+p;
  assert(!found.has(key),key);
  found.add(key);
  const a=glb.meshes[m].primitives[p].attributes;
  assert.equal(n,glb.accessors[a.POSITION].count,'Facade vertex order '+key);
  for(const channel of ['TEXCOORD_0','TEXCOORD_1']){
    const acc=glb.accessors[a[channel]];
    assert.equal(acc.type,'VEC2');
    assert.equal(acc.count,n);
    const start=source(a[channel]);
    assert(uv.subarray(end,end+8*n).equals(bytes.subarray(start,start+8*n)),key+' '+channel);
    end+=8*n;
  }
}
assert.equal(end,uv.length);
assert.equal(found.size,campus.facades46.parts);
const library=glb.nodes.find(o=>o.name==='LIB | Upper | individually glazed curtain wall');
const bays=new Array(33).fill(0);
glb.meshes[library.mesh].primitives.forEach(({attributes,indices,material},i)=>{
  // Indigo spandrels share the module but carry no vision glass UVs.
  assert.equal(found.has(library.mesh+'/'+i),campus.finishes[material][1]===9);
  const start=source(attributes.POSITION);
  const idx=glb.accessors[indices],v=glb.bufferViews[idx.bufferView];
  const off=bin+(v.byteOffset||0)+(idx.byteOffset||0);
  assert([5123,5125].includes(idx.componentType));
  assert.equal(idx.count%6,0);
  for(let k=0;k<idx.count;k+=6){
    const pts=[];
    for(let j=k;j<k+6;j++){
      const id=idx.componentType===5123?bytes.readUInt16LE(off+2*j):bytes.readUInt32LE(off+4*j);
      pts.push(library.translation.map((x,b)=>x+library.scale[b]*bytes.readFloatLE(start+12*id+4*b)));
    }
    if(pts.some(p=>Math.abs(p[0]-126.45)>.01))continue;
    const z=pts.map(p=>p[2]),a=Math.min(...z),b=Math.max(...z);
    const pitch=48.455/33;
    const row=Math.round((a-28.34)/pitch);
    assert(row>=0&&row<33);
    assert(Math.abs(a-28.34-row*pitch)<.016);
    assert(Math.abs(b-28.34-(row+1)*pitch)<.016);
    bays[row]++;
  }
});
assert.deepEqual(bays,new Array(33).fill(9));
// The legacy east-door lintel used to protrude through the screen.
// Include all eight seam covers in the same clearance check.
const surrounds=campus.scenes.campus.boxes;
const head=[...surrounds.e4e0d4,...surrounds.a0a3a0].filter(([x,y,z])=>
    Math.abs(y-2.858)<.001&&x>121.31&&x<122.4&&Math.abs(z-51.8847)<2.55);
assert.equal(head.length,9);
for(const [x,y,,width,height] of head){
  assert(x-width*.5>121.64,'east door head crosses the transom');
  assert(y+height*.5<3.386-.4,'east door head overlaps the projecting screen');
}
assert(!surrounds.e4e0d4.some(([x,y,z])=>x>121&&x<122.5&&Math.abs(z-51.8847)<.01&&y>3&&y<4),
  'duplicate high lintel');
// The four passes over each blade are the lid, lower face and two
// cheeks. Check the actual asset in the web payload. An even split
// into six looked plausible from outside, but occluded the inner run.
const canopy=glb.nodes.find(o=>o.name==='AB | Roof | transverse open-bay baffles');
assert.deepEqual(canopy.translation,[0,0,0]);
assert.deepEqual(canopy.scale,[1,1,1]);
const [{attributes}]=glb.meshes[canopy.mesh].primitives;
const base=source(attributes.POSITION);
const blades=new Map();
const vertex=i=>[0,4,8].map(k=>bytes.readFloatLE(base+12*i+k));
assert.equal(glb.accessors[attributes.POSITION].count,36*16);
for(let i=0;i<36;i++){
  const v=Array.from({length:8},(_,j)=>vertex(i*16+j));
  const z=v[0][2];
  if(!blades.has(z))blades.set(z,[]);
  const group=blades.get(z);
  const last=group.at(-1);
  group.push(v);
  assert(v[1][2]-z>11.69&&v[1][2]-z<13.9);
  for(const [a,b] of [[0,3],[1,2],[5,6],[4,7]]){
    const l=Math.min(v[a][0],v[b][0]),r=Math.max(v[a][0],v[b][0]);
    assert(Math.abs(r-l-.528)<.001);
    assert(r< -62.50);
    if(last)assert(l>Math.max(last[a][0],last[b][0])+.45,'Open gap between roof blades');
  }
  for(let j=0;j<4;j++){
    const bottom=v[7-j],top=v[j];
    assert(top[0]>bottom[0]+.15&&top[0]<bottom[0]+.685);
    assert(top[1]>bottom[1]+.70&&top[1]<bottom[1]+1.17);
    assert.equal(top[2],bottom[2]);
  }
}
const rows=[...blades].sort((a,b)=>a[0]-b[0]);
assert.deepEqual(rows.map(([,v])=>v.length),[3,4,5,6,6,5,4,3]);
for(let i=1;i<rows.length;i++){
  assert(Math.abs(rows[i][0]-rows[i-1][1][0][1][2]-2.214)<.001);
}
console.log('Measured',rows.length,'roof bays and 36 sloping blades');
console.log('Matched both glass UV streams for',found.size,'primitives, library east',bays.length,'bays x 9 lights');

// IMG_3568. The opaque centre strip belongs only in the high north
// windows, above the unbroken clerestory. Validate the exported quads.
const hall=glb.nodes.find(n=>n.name==='SC | Upper halls | full-height glazing');
const strip=glb.meshes[hall.mesh].primitives.find(p=>glb.materials[p.material].name==='SC | blue spandrel');
const pos=strip.attributes.POSITION,offset=source(pos);
const sections=[];
for(let i=0;i<glb.accessors[pos].count;i+=4){
  const corners=Array.from({length:4},(_,j)=>[0,4,8].map(k=>bytes.readFloatLE(offset+12*(i+j)+k)));
  if(!corners.every(([x,,z])=>x>264.98&&x<322.97&&Math.abs(z+47.332)<.001))continue;
  const xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1]);
  assert(Math.abs(Math.min(...ys)-17.49)<.001&&Math.abs(Math.max(...ys)-19.12)<.001);
  sections.push([Math.min(...xs),Math.max(...xs)]);
}
sections.sort((a,b)=>a[0]-b[0]);
assert.equal(sections.length,39);
for(let i=1;i<sections.length;i++)assert.equal(sections[i-1][1],sections[i][0]);
console.log('Track-facing spandrel spans',sections.length,'contiguous modules');
