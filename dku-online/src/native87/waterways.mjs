// Exterior only. World metres. Keep the authored pedestrian heights and
// depress the two channels independently. The freeboard is photo-estimated.
// IMG 5051, 5084, 5091, 5095, 5102 and 5127 (00:53, 01:22–01:34).
import * as T from 'three';
import {lake,creek,posts} from './water-lines.mjs';
import {ib} from './ib-pools.mjs';

export const poolY=-.49,streamY=-.235;

// Both the ground and the retaining faces use the same two rings. Pack two
// points per vec4 to keep the uniform footprint small on mobile GPUs. The
// crossing test runs only inside a basin bounding box, on the old terrain.
const outline=[...lake,...creek].flat();
export const boundary=new Float32Array(4*Math.ceil(outline.length/4));
boundary.set(outline);
const bounds=ring=>{
  const x=ring.map(p=>p[0]),z=ring.map(p=>p[1]);
  return 'vec4('+[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)].map(t=>t.toFixed(5)).join(',')+')';
};
// List only edges which could cross a fragment's horizontal ray. The
// original positions, half-open crossing rule and boundary uniforms remain
// unchanged. Six one-based 6-bit indices fit in two highp ints, zero ends
// a row. For a new outline outside these limits, use the full ring walk.
export function bankRows(lakeRing,creekRing){
  if(lakeRing.length+creekRing.length>63)return null;
  const bins=[],counts=[];
  let offset=0;
  for(const ring of [lakeRing,creekRing]){
    const y=ring.map(p=>Math.fround(p[1]));
    if(y.length<3||y.some(t=>!Number.isFinite(t)||Math.abs(t)>2048))return null;
    // Match the five-decimal literal in limits.y. Include both neighbours
    // within 1 cm of the band boundary to cover float32 rounding.
    const lo=Math.fround(+Math.min(...ring.map(p=>p[1])).toFixed(5));
    const count=Math.max(1,Math.ceil((Math.max(...y)-lo)/16));
    if(count>32)return null;
    counts.push(count);
    for(let k=0;k<count;k++){
      const row=[0,0],z=lo+16*k;
      let n=0;
      for(let j=0;j<y.length;j++){
        const a=y[j?j-1:y.length-1],b=y[j];
        if(a===b||Math.max(a,b)<z-.01||Math.min(a,b)>z+16.01)continue;
        if(n>=6)return null;
        row[n<3?0:1]|=(j+offset+1)<<((n%3)*6);
        n++;
      }
      bins.push(row);
    }
    offset+=ring.length;
  }
  return {bins,counts};
}

const rows=bankRows(lake,creek);
export const waterCuts=`
  uniform vec4 shore26[${boundary.length/4}];
  vec2 bankPoint(int i){
    vec4 pair=shore26[i/2];
    return (i%2==0)?pair.xy:pair.zw;
  }
  bool bankOpening(vec2 p){
    bool brook=p.x< -285.;
    vec4 limits=brook?${bounds(creek)}:${bounds(lake)};
    if(any(lessThan(p,limits.xy)) || any(greaterThan(p,limits.zw)))return false;
    int start=brook?${lake.length}:0;
    int end=brook?${lake.length+creek.length}:${lake.length};
    bool wet=false;
    ${rows?`
    const ivec2 bins[${rows.bins.length}]=ivec2[${rows.bins.length}](${rows.bins.map(r=>'ivec2('+r+')').join(',')});
    int band=int(max(p.y-limits.y,0.)*.0625);
    ivec2 flags=bins[brook?${rows.counts[0]}+min(band,${rows.counts[1]-1}):min(band,${rows.counts[0]-1})];
    for(int n=0;n<6;n++){
      int i=(((n<3?flags.x:flags.y)>>((n%3)*6))&63)-1;
      if(i<0)break;`:`
    for(int i=start;i<end;i++){`}
      vec2 a=bankPoint(i==start?end-1:i-1),b=bankPoint(i);
      if((a.y>p.y)!=(b.y>p.y)){
        if(p.x<a.x+(p.y-a.y)*(b.x-a.x)/(b.y-a.y))wet=!wet;
      }
    }
    return wet;
  }
`;

// Adjust whole groups, before computing the spatial index. Do not stretch
// vegetation or drag bridge hardware down with the floating leaves.
const wet=new Set(['fw45Raft','fw69Shoal','fw64Shelf','fw79WaterGarden','fw82091','fw82092',
  'waterRose0','waterRose1','waterRose2','v40Wetland','shoreIris','duck']);
export function waterOffset(kind,x,z){
  if(kind==='fw45Brook')return streamY-.032;
  if(!wet.has(kind))return 0;
  if(kind==='duck'&&z>ib.north&&z<ib.south)return ib.water;
  return poolY;
}

export function installWaterways(model,finishes){
  // The existing creek mesh follows the survey ribbon. The lake used to
  // exist only as a coverage colour, including under the unsupported spans.
  const points=lake.map(([x,z])=>new T.Vector2(x,z));
  const sheet=new T.ShapeGeometry(new T.Shape(points));
  sheet.rotateX(Math.PI/2);
  const pool=new T.Mesh(sheet,finishes.basin());
  pool.position.y=poolY;
  pool.name='Lake · water below crossings';
  model.add(pool);

  const pos=[],rgb=[],indices=[];
  function quad(a,b,c,d,tint){
    const n=pos.length/3,colour=new T.Color(tint);
    for(const p of [a,b,c,d]){
      pos.push(...p);rgb.push(colour.r,colour.g,colour.b);
    }
    indices.push(n,n+1,n+2,n,n+2,n+3);
  }
  function box(x,X,z,Z,y,Y,tint){
    const a=[x,y,z],b=[X,y,z],c=[X,y,Z],d=[x,y,Z];
    const e=[x,Y,z],f=[X,Y,z],g=[X,Y,Z],h=[x,Y,Z];
    quad(a,e,f,b,tint);quad(b,f,g,c,tint);quad(c,g,h,d,tint);
    quad(d,h,e,a,tint);quad(e,h,g,f,tint);quad(a,b,c,d,tint);
  }
  function flush(name){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
    const mesh=new T.Mesh(g,finishes.relief(61));mesh.name=name;model.add(mesh);
    pos.length=rgb.length=indices.length=0;
  }
  function banks(ring,level,creekBank){
    for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length];
      const floor=level-.12;
      quad([x,floor,z],[x,.002,z],[u,.002,v],[u,floor,v],creekBank?0x564638:0x827d70);
      // Shelves turn inward with the channel. A narrow wet toe closes the
      // gap under the original roots and stones on the winding brook.
      const length=Math.hypot(u-x,v-z);
      const k=(creekBank?-.32:.115)/length;
      const dx=(z-v)*k,dz=(u-x)*k;
      quad([x,level+.08,z],[u,level+.08,v],[u+dx,level-.022,v+dz],[x+dx,level-.022,z+dz],0x554c3e);
    }
  }
  banks(creek,streamY,true);
  // Continue the original foot blocks under the water, centred on the
  // curved boardwalk guard posts. These are independent of the arch.
  for(const [x,z] of posts)box(x-.074,x+.074,z-.074,z+.074,streamY-.082,.051,0x49362e);
  flush('Creek · banks');
  banks(lake,poolY,false);
  // The northern crossing is a clear span on repeated transverse caps.
  // Extend its abutment under the entire stone terrace, including the step
  // in the western plan. Stop below the original coping and stair flights.
  box(-223.604,-212.71,-62.01,-43.99,poolY-.1,.067,0x90897c);
  box(-212.74,-198.77,-63.66,-43.20,poolY-.1,.067,0x90897c);
  box(-213.015,-209.89,-86.22,-63.63,-.137,-.117,0x6b655e);
  for(const z of [-83.88,-79.19,-74.5,-69.81,-65.12,-41.45]){
    box(-212.94,-209.96,z-.193,z+.193,-.218,-.108,0x5c5852);
    for(const x of [-212.57,-210.33])
      box(x-.15,x+.15,z-.156,z+.156,poolY-.13,-.207,0x494841);
  }
  // Load-bearing return between the tree court and the sloped spine.
  box(-213.025,-209.87,-43.24,-40.21,-.158,.005,0x736e64);
  // Granite base of the pavilion. Hold back from the glass returns.
  box(-212.04,-188.14,-23.46,-8.04,poolY-.09,.331,0x777872);
  // Timber decks retain the original individual planks and four entrances.
  // Fascias, inner piles and a dark inset beam are visible from across the lake.
  for(const [a,b,z,back] of [[-267.4,-237.7,-79.24,-82.95],[-183.05,-152.15,-79.96,-83.3]]){
    box(a+.048,b-.048,back,z-.068,-.175,-.105,0x4c3930);
    box(a+.12,b-.12,z-.51,z-.27,-.26,-.158,0x402d27);
    for(const x of [a+.082,b-.082])box(x-.068,x+.068,back,z,-.214,.072,0x714737);
    for(let x=a+.58;x<b;x+=1.51){
      for(const t of [z-.39,back+.31])box(x-.096,x+.096,t-.118,t+.118,poolY-.1,-.131,0x3e332d);
    }
  }
  for(const [a,b] of [[-263.6,-258.3],[-248.9,-243.25],[-179.3,-174.2],[-163.65,-157.4]]){
    const z=a< -200?-82.95:-83.30;
    box(a,b,-86.23,z,-.134,-.045,0x654434);
    for(const x of [a+.28,b-.28])box(x-.12,x+.12,-84.87,-84.59,poolY-.09,-.13,0x44372f);
  }
  for(const x of [-231.29,-229.796])for(const z of [3.54,6.182])
    box(x-.068,x+.068,z-.07,z+.07,poolY-.07,-.302,0x443932);
  flush('Lake · retaining walls and bearing piles');
}
