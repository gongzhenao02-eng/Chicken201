// Campus metres, +Z south. Plan from terrain.md and atmosphere.water_mask.
// IMG_5014/5015 show light through the bridge and a low steel edge rail.
// Vertical dimensions are estimates from the visible steps, not survey levels.
import * as T from 'three';
export const ib={west:-190.2,east:-74,north:93,south:109.5,left:-152.2,right:-144.6,
  walk:.004,water:-.68};
const {west,east,north,south,left,right,walk,water}=ib;

// Cut the three old ground sheets together, including earth below the street.
// The low water sheet and the replacement bridge span this whole opening.
export const poolCut=`pos.x>${west} && pos.x<${east.toFixed(1)} &&
  pos.y>${north.toFixed(1)} && pos.y<${south}`;

// Move complete survey groups, including the separate transparent channels.
// The mixed D108/D109 batch needs only its upper, channel-side clips moved.
export const sluices=new Set(['fwWeir','fw59Weir','fw63Sluices','fw67GuardSluices','fw81086']);
export const sluiceDrop=.51;

export function installPools(model,finishes){
  const sheet=new T.Mesh(new T.PlaneGeometry(east-west,south-north),finishes.basin());
  sheet.name='IB · lower water';
  sheet.rotation.x=-Math.PI/2;
  sheet.position.set((west+east)/2,water,(north+south)/2);
  model.add(sheet);

  // Merge static solids into one structural batch and one near-detail batch.
  const cube=new T.BoxGeometry(),corners=cube.attributes.position;
  const positions=[],colours=[],indices=[];
  function box(x0,x1,z0,z1,y0,y1,hex){
    const start=positions.length/3,c=new T.Color(hex);
    for(let i=0;i<corners.count;i++){
      positions.push(corners.getX(i)>0?x1:x0,corners.getY(i)>0?y1:y0,corners.getZ(i)>0?z1:z0);
      colours.push(c.r,c.g,c.b);
    }
    for(const index of cube.index.array)indices.push(index+start);
  }
  function flush(name){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
    g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
    const m=new T.Mesh(g,finishes.relief(60));m.name='IB · '+name;
    model.add(m);
    positions.length=colours.length=indices.length=0;
    return m;
  }
  const mid=(left+right)/2;
  // Slab soffit, two recessed longitudinal beams, transverse pile caps.
  box(left,right,north,south,-.204,walk,0xaaa9a1);
  for(const x of [left+.44,right-.44])
    box(x-.14,x+.14,north,south,-.329,-.2,0x515450);
  for(const z of [94.3,98.9,103.6,108.2]){
    box(left+.22,right-.22,z-.17,z+.17,-.38,-.32,0x494d4a);
    for(const x of [left+.53,mid,right-.53])
      box(x-.155,x+.155,z-.155,z+.155,water-.08,-.374,0x464b48);
  }
  // Pond returns, dark wet plinths, and the mineral beds below the colonnade.
  for(const z of [north,south]){
    const dir=z===north?1:-1;
    const edge=(a,b,d0,d1,y0,y1,c)=>box(a,b,...[z+dir*d0,z+dir*d1].sort((a,b)=>a-b),y0,y1,c);
    edge(west,east,-.06,.05,water-.09,0,0x75736b);
    edge(west,east,.05,.068,water-.07,water+.127,0x47433e);
    for(const [a,b] of [[west,left],[right,east]]){
      edge(a,b,.06,.64,water-.055,water+.047,0x706659);
      if(z===south)edge(a,b,-.15,.155,-.12,.063,0xb6b4ae);
    }
  }
  for(const x of [west,east])box(x-.09,x+.09,north,south,water-.06,.068,0x95948c);
  // IMG_5011–14: leave openings to the three flights between the four fins.
  for(const [a,b] of [[west,left],[right,-132.22],[-119.78,east]]){
    box(a,b,92.88,93.22,-.162,.103,0xb4b3ad);
    box(a,b,93.05,93.43,-.405,-.145,0x908e84);
    box(a,b,93.05,93.67,-.605,-.397,0x787366);
  }
  box(-132.21,-119.79,93.02,103.48,water-.08,-.565,0x665c50);
  // Each step is a separate solid. Keep the head level with the existing
  // north apron and close the exposed side of each mineral divider.
  for(const x of [-130,-126,-122]){
    for(let i=0;i<5;i++){
      const z=93.035+i*.477,top=.075-.131*i;
      box(x+.38,x+1.782,z,z+.477,-.57,top-.027,0x827f77);
      box(x+.371,x+1.79,z,z+.486,top-.027,top,[0xbbbab3,0xb2afa6,0xa8a397,0x979286,0x77736b][i]);
    }
    box(x+.136,x+.38,93.03,103.38,-.56,-.087,0x938d82);
    box(x+.124,x+.389,93.03,103.38,-.087,.052,0xb9b5a9);
  }
  for(const x of [left,right]){
    box(x-.093,x+.093,north,south,-.166,.113,0x9d9d96);
    box(x-.037,x+.037,north,south,.281,.344,0xa4a9a7);
    for(let i=0;i<=10;i++){
      const z=93.125+i*1.625;
      box(x-.026,x+.026,z-.028,z+.028,.11,.285,0x777e7d);
    }
  }
  flush('bridge and abutments');

  for(const x of [left,right]){
    const sign=x===left?-1:1;
    for(let j=0;j<15;j++){
      const z=north+1.1*j;
      box(x-.111,x+.111,z+.004,z+1.096,.113,.139,j%3?0xc7c6bc:0xbdbdb4);
      box(x-.097,x+.097,z+.005,z+1.095,-.184,-.012,j%4?0x989790:0x878681);
    }
    box(x-.04,x+.04,north,south,.344,.351,0xd7d8d1);
    const drain=x-sign*.19;
    box(drain-.028,drain+.028,north,south,walk,walk+.006,0x474944);
    for(let i=0;i<=10;i++){
      const z=93.125+i*1.625;
      box(x-.057,x+.057,z-.063,z+.063,.139,.154,0x535854);
    }
  }
  // Rows of cut coping with narrow joints and a shadow below the overhang.
  for(const [a,b] of [[west,left-.112],[right+.112,-132.22],[-119.78,east]]){
    const count=Math.round((b-a)/1.23),pitch=(b-a)/count;
    for(let i=0;i<count;i++)
      box(a+i*pitch+.006,a+(i+1)*pitch-.006,92.866,93.236,.103,.135,i%3?0xcac7bb:0xc0beb5);
  }
  const trim=flush('capstones and drip edges');
  cube.dispose();
  return (x,z)=>{trim.visible=x>west-45 && x<east+45 && z>north-45 && z<south+45;};
}
