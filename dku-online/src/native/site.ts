import {courtRecovery} from './courts122.mjs';
import {outdoorSolids} from './outdoor107.mjs';
// The overlay is prepared only after both the model and finishes have loaded.
// The shipped grids, file digests, and non-campus scenes keep their original IDs.
const sat=x=>Math.max(0,Math.min(1,x));
const ease=x=>x*x*(3-2*x);
const blend=(a,b,t)=>a+(b-a)*t;
const stepAt=(distance,spread)=>ease(sat(.5+.5*distance/spread));

export function terrain(s,{tower,dome,entry},refine=outdoorSolids){
  const {data}=s,scale=data.meterScale,[u,v,e,f]=data.anchor;
  const [tx,,tz]=tower.center,[dx,,dz]=dome.center;
  const [wx,,wz]=entry.center,relief=entry.relief;
  const map=Uint8Array.from(atob(relief.values),c=>c.charCodeAt(0));
  if(map.length!==relief.w*relief.h)throw Error('Invalid map heights');
  const [nx,nz]=tower.tiles,px=nx*tower.pitch*.5,pz=nz*tower.pitch*.5;
  const cx=u+(tx-e)*scale,cy=v+(tz-f)*scale;
  const original=s.terrain?.original??s.grids.campus;
  const w=data.scenes.campus.w,bits=new Uint8Array(original),moved=new Set();
  const footprint=[Math.ceil(cx-12.55),Math.ceil(cy-7.01),Math.floor(cx+12.55),Math.floor(cy+7.01)];
  const [l,t,r,b]=footprint;
  // Two old solid wings become four feet. Leave shoulder clearance beneath
  // the sloping cut. Narrower sides of the vault open to the transverse walk.
  for(let j=t;j<=b;j++)for(let i=l;i<=r;i++){
    const ax=Math.abs(i-cx)/scale,az=Math.abs(j-cy)/scale;
    const solid=ax>tower.arch[0]-.92&&ax<tower.outer[0]+.62&&
                az>tower.arch[1]-.77&&az<tower.outer[1]+.58;
    const index=i+w*j,mask=1<<(index&7),byte=index>>3;
    if(solid){
      if(bits[byte]&mask)moved.add(index);
      bits[byte]&=~mask;
    }else if(Math.abs(j-cy)<4.1)bits[byte]|=mask;
  }
  const clear=(x,y)=>{
    const i=w*y+x;
    return !!(bits[i>>3]&(1<<(i&7)));
  };
  const i0=u+(wx-e)*scale,j0=v+(wz-f)*scale;
  const {approach,drive}=entry;
  const [house,island]=approach;
  const extent=house[0]+house[2]+.55;
  const wall=[Math.ceil(i0-extent*scale),Math.ceil(j0+(entry.flagZ-.69)*scale),
              Math.floor(i0+extent*scale),Math.floor(j0+22.11*scale)];
  for(let j=wall[1];j<=wall[3];j++)for(let i=wall[0];i<=wall[2];i++){
    const local=(i-i0)/scale,depth=(j-j0)/scale;
    const mast=Math.round(local/entry.pitch);
    const side=Math.abs(local);
    const obstruction=(side<entry.half+.34&&depth>=-.85&&depth<=1.71/scale)||
      (Math.abs(mast)<=1&&Math.hypot(local-mast*entry.pitch,depth-entry.flagZ)<=.54)||
      approach.some(([cx,cz,rx,rz])=>Math.abs(side-cx)<rx+.39&&Math.abs(depth-cz)<rz+.39);
    const index=i+w*j,mask=1<<(index&7),byte=index>>3;
    if(obstruction){
      if(bits[byte]&mask)moved.add(index);
      bits[byte]&=~mask;
    }else if(side>18.8&&side<entry.half+.24&&depth>.8){
      // The two side aprons replace obsolete pots, a tree grate and
      // wooden boxes. Release only the cells under these new paving runs.
      bits[byte]|=mask;
    }
  }
  const towerNav=patchNetwork(data,footprint,clear);
  const graph=patchNetwork(data,wall,clear,towerNav);
  refine(data,graph,bits,moved);
  // Include the approach from the spawn. Stopping at the wall should
  // never walk to the centre of the next paving tile and turn back.
  graph.local=(x,y)=>Math.abs(x-i0)<53*scale&&y>cy-29*scale&&y<j0+74*scale;

  function relocate(save){
    if(save.scene!=='campus'||!Number.isFinite(save.x)||!Number.isFinite(save.y))return;
    const x=Math.round(save.x),y=Math.round(save.y);
    if(x<0||x>=w||y<0||y>=data.scenes.campus.h||!moved.has(x+w*y))return;
    if(courtRecovery(data,save,clear))return;
    let d=Infinity,a=x,best=y;
    const reach=Math.ceil(3.9*scale);
    for(let j=y-reach;j<=y+reach;j++)for(let i=x-reach;i<=x+reach;i++){
      const dd=(save.x-i)**2+(save.y-j)**2;
      if(dd<d&&clear(i,j)){d=dd;a=i;best=j;}
    }
    save.x=a;save.y=best;
  }
  function ground(x,z){
    if(x>=-334.47&&x<=-326.81&&Math.abs(z+74.99)<=1.116){
      return .021+.182*Math.min(1,(x+334.47)/4.64,(-326.81-x)/1.62);
    }
    let a=Math.abs(x-tx),c=Math.abs(z-tz);
    if(a<px+.72&&c<pz+.72){
      const i=(px-a)/tower.pitch,j=(pz-c)/tower.pitch;
      const k=Math.max(0,Math.floor(i+.15)),h=Math.max(0,Math.floor(j+.15));
      // The course corners and the soft foot transitions use the same
      // integer grid as the bevelled granite. No per-frame ray casts.
      const ia=k?stepAt(i-k,.15):1,ib=h?stepAt(j-h,.15):1;
      const low=k+h-1;
      const A=blend(Math.min(5,low),Math.min(5,low+1),ia);
      const B=blend(Math.min(5,low+1),Math.min(5,low+2),ia);
      const level=blend(A,B,ib);
      const top=tower.floor+level*tower.rise;
      const span=.11+.087*level;
      return blend(.004,top,stepAt(Math.min(px-a,pz-c)+.32*span,span));
    }
    if(Math.abs(x-wx)<entry.half+.1&&Math.abs(z-wz)<.43){
      const end=(Math.abs(x-wx)-entry.flat)/.687;
      return blend(entry.high,entry.low,sat(end));
    }
    if(Math.abs(x-wx+.04)<20.66&&z>wz+.34&&z<wz+drive.apron){
      const side=Math.abs(x-wx+.04),back=179.48,front=189.78;
      const hi=.075+entry.grade*(front-back);
      if(z<back-3.55)return .053;
      if(z>front){
        const a=z-front;
        // The capstone and the band of small pavers slope gently down to
        // the approach. Bridge the 47 mm slot with the sole of the shoe.
        if(a<=.264)return .075;
        if(a<=1.43)return blend(.076,.061,(a-.264)/1.166);
        if(a<=3.55)return blend(.061,.060,(a-1.43)/2.12);
        return blend(.060,.054,sat((a-3.55)/.89));
      }
      const grade=z<back?blend(.053,hi+.012,sat((z-back+3.55)/3.4)):.075+entry.grade*(front-z);
      if(side>19.7)return blend(grade,.044,sat((side-19.87)/.79));
      if(z<back)return grade;
      const r=(x-relief.left)*relief.cells,c=(z-relief.top)*relief.cells;
      const i=Math.floor(r),j=Math.floor(c),a=i+relief.w*j;
      const y=blend(map[a],map[a+1],r-i),n=blend(map[a+relief.w],map[a+relief.w+1],r-i);
      return grade+Math.max(0,blend(y,n,c-j)*.002-.075);
    }
    const lateral=Math.abs(x-wx),along=z-wz;
    if(along>drive.start&&along<drive.turn+drive.outer+.26&&lateral<47.46){
      // Two straight approaches meet a pair of tangent bends and the
      // crosswalk. Use the same radii for the character and the steel kerb.
      const f=lateral-drive.axis,v=along-drive.turn;
      const distance=v<=0?f:f<=0?v:Math.hypot(f,v);
      if(distance>=drive.inner&&distance<drive.outer)
        return along>=19.121&&along<=19.393 ? .044 : .043;
      if(distance>=drive.outer&&distance<drive.outer+.26)return .053;
      if(distance>=drive.inner-drive.kerb&&distance<drive.inner&&along>.277)return .062;
      if(distance<drive.inner&&(along>=drive.apron||(Math.abs(x-wx+.04)>=20.66&&along>.277)))return .054;
      if(lateral>=38.09&&along>-3.78&&along<drive.apron&&(lateral<40.76||along<10.78))return .052;
    }
    a=Math.abs(x-dx);c=Math.abs(z-dz);
    if(a>dome.outer+.16||c>dome.outer+.16)return;
    // The front approach in observatory.py consists of straight
    // transverse bands cut at the chord ends. Its grade is constant
    // across the lane, even at the drain and the lower stone sill.
    const lane=z<dz && a<=dome.lane;
    const radius=Math.hypot(lane?dome.lane:a,c);
    if(radius>dome.outer+.16)return;
    if(radius>dome.outer-.05){
      if(z<dz&&a<dome.lane+.48)return dome.walk;
      return blend(dome.walk,.025,stepAt(radius-dome.outer,.14));
    }
    const q=sat((radius-dome.crest)/(dome.bank-dome.crest));
    const y=blend(dome.base,dome.curb,q*(.44+q*.56));
    if(lane){
      const sill=dome.curb-.104*sat((radius-dome.bank)/(dome.edge-dome.bank));
      const approach=radius<=dome.bank?y:sill;
      return blend(approach,dome.walk,stepAt(radius-dome.edge,.054));
    }
    const lip=stepAt(radius-dome.bank,.088)*.034*stepAt(a-dome.lane,.08);
    // At the approach the sill and two adjacent shoulders sit 104 mm
    // below the tall coping. Follow the grade toward the granite strips.
    const shoulder=z<dz?1-sat((a-dome.lane-.305)/.665):0;
    const drop=.104*shoulder*sat((radius-dome.bank)/(dome.edge-dome.bank));
    const inner=y+lip-drop;
    return blend(inner,dome.walk,stepAt(radius-dome.edge,.174));
  }
  // A short horizontal boom can miss an overhanging arch and the upper
  // part of the dome. Test the actual sloping eye line, fading the restriction
  // towards the silhouette so that turning past a pier does not snap the lens.
  function cameraLimit(eye,sin,cos,angle,desired){
    const gate=Math.abs(eye.x-tx)<16&&Math.abs(eye.z-tz)<16;
    const entrance=Math.abs(eye.x-wx)<59&&Math.abs(eye.z-wz)<15;
    if(!gate&&!entrance&&(Math.abs(eye.x-dx)>14||Math.abs(eye.z-dz)>14))return desired;
    const x=eye.x-(gate?tx:dx),z=eye.z-(gate?tz:dz);
    const ax=sin*Math.cos(angle),az=cos*Math.cos(angle),ay=Math.sin(angle);
    let limit=desired;
    for(let d=.25;d<desired+.36;d+=.145){
      const xx=Math.abs(x+ax*d),zz=Math.abs(z+az*d);
      const h=eye.y+d*ay;
      let margin;
      if(entrance){
        const side=Math.abs(eye.x-wx+ax*d),localZ=eye.z-wz+az*d,back=Math.abs(localZ);
        const top=side<entry.flat+.44?entry.high:entry.low;
        margin=Math.max(side-entry.half,back-.32,h-top);
        if(side>30){
          const roof=h>3.07;
          const booth=Math.max(Math.abs(side-house[0]+(roof ? .385 : 0))-house[2]-(roof ? .754 : 0),
            Math.abs(localZ-house[1])-house[3]-(roof ? .528 : 0),h-house[4]);
          const median=Math.max(Math.abs(side-island[0])-island[2],Math.abs(localZ-island[1])-island[3],h-island[4]);
          margin=Math.min(margin,booth,median);
        }
      }else if(gate){
        const a=Math.max(0,h-tower.deck);
        const l=Math.sqrt(Math.max(0,1-(a/2.51)**2));
        const width=tower.outer[0]-.183*a,depth=tower.outer[1]-.145*a;
        margin=Math.max(xx-width,zz-depth,tower.arch[0]*l-xx,tower.arch[1]*l-zz);
      }else{
        margin=Math.sqrt(xx*xx+zz*zz+Math.max(0,h-dome.axis)**2)-2.64;
      }
      if(margin>.6)continue;
      // Leave a full head-to-foot frame at the closest part of a wall.
      const cap=Math.max(1.79,d-.28);
      limit=Math.min(limit,blend(cap,desired,stepAt(margin-.31,.27)));
    }
    return limit;
  }
  return {ground,graph,relocate,original,bits,cameraLimit,heights:map};
}

// Only split rectangles meeting the new footprint. Existing paths in rooms,
// doorway transition indices and scores stay untouched. Shared boundary nodes
// keep every route segment inside a walkable rectangle.
function patchNetwork(data,footprint,clear,old=data.nav){
  const [l,t,r,b]=footprint;
  const [start,end]=data.scenes.campus.slice;
  const tiles=old.tiles.slice(),coords=old.coords.slice();
  const dropped=new Set(),near=[],extra=[];
  const add=(x,y,z,h)=>{
    if(x>z||y>h)return;
    const id=coords.length;
    tiles[id]=[x,y,z,h];coords.push([(x+z)*.5,(y+h)*.5]);extra.push(id);
  };
  for(let i=start;i<end;i++){
    if(!tiles[i])continue;
    const [x,y,z,h]=tiles[i];
    if(z<l||x>r||h<t||y>b)continue;
    dropped.add(i);tiles[i]=null;
    add(x,y,z,Math.min(h,t-1));add(x,Math.max(y,b+1),z,h);
    add(x,Math.max(t,y),Math.min(z,l-1),Math.min(b,h));
    add(Math.max(x,r+1),Math.max(t,y),z,Math.min(b,h));
  }
  let runs=new Map();
  function flush(rect){add(...rect);}
  for(let j=t;j<=b;j++){
    const next=new Map();
    for(let i=l;i<=r;){
      if(!clear(i,j)){i++;continue;}
      const a=i;
      while(i<r&&(i+1)%20&&clear(i+1,j))i++;
      const id=a+65536*i;
      const last=j%20?runs.get(id):null;
      if(last){last[3]=j;runs.delete(id);next.set(id,last);}
      else next.set(id,[a,j,i,j]);
      i++;
    }
    for(const rect of runs.values())flush(rect);
    runs=next;
  }
  for(const rect of runs.values())flush(rect);
  if(old.ports.some(([a,b])=>dropped.has(a)||dropped.has(b)))throw Error('A doorway crosses a new footing');
  const seams=new Set();
  for(const [a,b] of old.arcs){
    if(dropped.has(a))seams.add(b);if(dropped.has(b))seams.add(a);
  }
  const arcs=old.arcs.filter(([a,b])=>!dropped.has(a)&&!dropped.has(b)&&!seams.has(a)&&!seams.has(b));
  for(let i=start;i<end;i++){
    if(!tiles[i])continue;
    const [x,y,z,h]=tiles[i];
    if(z>=l-21&&x<=r+21&&h>=t-21&&y<=b+21)near.push(i);
  }
  for(const i of extra){
    const [x,y,z,h]=tiles[i];
    for(const k of near){
      const [a,c,d,f]=tiles[k];
      const lx=Math.max(a,x),rx=Math.min(z,d),ly=Math.max(y,c),ry=Math.min(f,h);
      if(!((lx===rx+1&&ly<=ry)||(ly===ry+1&&lx<=rx)))continue;
      const n=coords.length;
      coords.push([(lx+rx)*.5,(ly+ry)*.5]);arcs.push([i,n],[n,k]);
    }
    near.push(i);
  }
  return {tiles,coords,arcs,ports:old.ports,extra:(old.extra||[]).concat(extra)};
}
