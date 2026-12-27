// A pass-local spatial index for the fixed, opaque campus. Never edit the
// original index, vertices, layer mask, draw order or distance-group choice.
// A mirror can have a rolled and obliquely clipped projection. Project its
// actual six planes into model space independently of the player's camera.
import * as T from 'three';
import {stride118 as stride,fan118 as fan,takeTree118} from './region-codec88.mjs';

// Keep the 16 MiB cap even while prepared survey rows await their first
// draw. The stream owns at most 6 MiB, the remaining 10 MiB are built here.
const localCap=10*1024*1024,margin=.14;
function affine(m){
  const a=m.elements;
  return a[3]===0&&a[7]===0&&a[11]===0&&a[15]===1;
}
function allowed(o){
  const m=o.material,p=m?.uniforms?.profile26?.value;
  return !o.matrixAutoUpdate&&!o.matrixWorldAutoUpdate&&!o.isSkinnedMesh&&!o.children.length&&
    !o.morphTargetInfluences?.length&&!o.isBatchedMesh&&m?.isRawShaderMaterial&&
    m.depthWrite&&m.depthTest&&!m.transparent&&!m.wireframe&&p&&
    !(p.x===24&&p.w<0)&&affine(o.matrixWorld);
}
function visible(o){
  for(let p=o.parent;p;p=p.parent)if(!p.visible)return false;
  return true;
}
function project(planes,m,a){
  const e=m.elements;
  for(let i=0;i<6;i++){
    const p=planes[i],{x,y,z}=p.normal,k=i*4;
    a[k]=e[0]*x+e[1]*y+e[2]*z;
    a[k+1]=e[4]*x+e[5]*y+e[6]*z;
    a[k+2]=e[8]*x+e[9]*y+e[10]*z;
    // Includes Float32 rounding in the camera and model matrices, and
    // the campus surface shader's under-six-centimetre paving correction.
    a[k+3]=e[12]*x+e[13]*y+e[14]*z+p.constant+margin;
  }
}
// An intersecting node passes only its boundary planes to its children.
// An outside node rejects its entire contiguous subtree in a single test.
function classify(a,x,y,z,X,Y,Z,mask){
  for(let bits=mask;bits;bits&=bits-1){
    const i=31-Math.clz32(bits&-bits),k=i*4;
    const u=a[k],v=a[k+1],w=a[k+2],d=a[k+3];
    if(u*(u>0?X:x)+v*(v>0?Y:y)+w*(w>0?Z:z)+d<0)return -1;
    if(u*(u>0?x:X)+v*(v>0?y:Y)+w*(w>0?z:Z)+d>=0)mask&=~(1<<i);
  }
  return mask;
}

// Project a conservative world box into the same shadow of an opaque wall
// as the coarse camera pass. Carry only walls whose projected rectangle
// touches the parent. To exclude a box, ONE wall must cover all eight
// corners. An overlap between different walls never seals a doorway.
function wallMask(c,bits,x,y,z,X,Y,Z){
  const e=c.transform,eye=c.camera.position;
  const u=(x+X)*.5,v=(y+Y)*.5,w=(z+Z)*.5,dx=(X-x)*.5,dy=(Y-y)*.5,dz=(Z-z)*.5;
  const cx=e[0]*u+e[4]*v+e[8]*w+e[12]-eye.x;
  const cy=e[1]*u+e[5]*v+e[9]*w+e[13]-eye.y;
  const cz=e[2]*u+e[6]*v+e[10]*w+e[14]-eye.z;
  const sx=Math.abs(e[0])*dx+Math.abs(e[4])*dy+Math.abs(e[8])*dz+margin;
  const sy=Math.abs(e[1])*dx+Math.abs(e[5])*dy+Math.abs(e[9])*dz+margin;
  const sz=Math.abs(e[2])*dx+Math.abs(e[6])*dy+Math.abs(e[10])*dz+margin;
  const bottom=cy-sy,top=cy+sy;
  // Even with a 16-bit depth buffer, require four depth steps of
  // separation. For perspective depth this follows from
  // near * (axis / wallDistance - 1) / viewDepth. The L1 distance
  // conservatively bounds viewDepth throughout this padded box.
  const depth=1+c.precision*(Math.abs(cx)+sx+Math.abs(cy)+sy+Math.abs(cz)+sz);
  for(let todo=bits;todo;todo&=todo-1){
    const bit=todo&-todo,a=c.walls[31-Math.clz32(bit)];
    const axis=(a.x?cx:cz)*(a.pos?1:-1),radius=a.x?sx:sz,lo=axis-radius,hi=axis+radius;
    const left=a.x?cz-sz:cx-sx,right=a.x?cz+sz:cx+sx;
    if(hi<=a.distance+.28||top<a.down*(a.down>0?lo:hi)||bottom>a.up*(a.up>0?hi:lo)||
       right<a.lo*(a.lo>0?lo:hi)||left>a.hi*(a.hi>0?hi:lo))bits&=~bit;
    else if(lo>a.distance*depth+.28&&bottom>a.down*(a.down>0?hi:lo)&&top<a.up*(a.up>0?lo:hi)&&
       left>a.lo*(a.lo>0?hi:lo)&&right<a.hi*(a.hi>0?lo:hi))return -1;
  }
  return bits;
}
function allocate(row,n,stats){
  const p=row.p;
  const direct=p.array instanceof Float32Array&&!p.isInterleavedBufferAttribute&&!p.normalized&&
    p.getX===T.BufferAttribute.prototype.getX&&p.getY===T.BufferAttribute.prototype.getY&&
    p.getZ===T.BufferAttribute.prototype.getZ;
  const Type=direct?Float32Array:Float64Array;
  row.flat=direct?p.array:null;
  const tree=direct&&takeTree118(row.index,p);
  const levels=[];
  let bytes=0;
  for(let count=n;count>0;count=count===1?0:Math.ceil(count/fan)){
    bytes+=count*6*Type.BYTES_PER_ELEMENT;
    levels.push(count);
  }
  if(tree&&tree.byteLength===bytes){
    let k=0;
    row.cursor=n;row.seeded=true;
    stats.bytes+=bytes;stats.seededBytes+=bytes;stats.seeded++;
    return levels.map(size=>{
      const start=k;k+=size*6;
      return tree.subarray(start,k);
    });
  }
  if(stats.bytes-stats.seededBytes+bytes>localCap)return null;
  stats.bytes+=bytes;
  return levels.map(size=>new Type(size*6));
}
function extend(row,stop){
  const {p,index,levels,flat}=row,ix=index.array;
  const leaves=levels[0],n=leaves.length/6;
  // Each finished leaf also closes any pending complete ancestor. No final
  // pass over the mesh, including for a short last group or an odd level.
  for(let i=row.cursor;i<stop;i++){
    const end=Math.min((i+1)*stride,ix.length);
    let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
    for(let j=i*stride;j<end;j++){
      const id=ix[j],u=flat?flat[id*3]:p.getX(id),v=flat?flat[id*3+1]:p.getY(id),w=flat?flat[id*3+2]:p.getZ(id);
      x=Math.min(x,u);y=Math.min(y,v);z=Math.min(z,w);
      X=Math.max(X,u);Y=Math.max(Y,v);Z=Math.max(Z,w);
    }
    let block=i;
    for(let l=0;l<levels.length;l++){
      const dst=levels[l],k=block*6;
      dst[k]=x;dst[k+1]=y;dst[k+2]=z;dst[k+3]=X;dst[k+4]=Y;dst[k+5]=Z;
      if((i!==n-1&&block%fan!==fan-1)||l+1===levels.length)break;
      block=Math.floor(block/fan);
      for(let j=block*fan*6;j<k;j+=6){
        x=Math.min(x,dst[j]);y=Math.min(y,dst[j+1]);z=Math.min(z,dst[j+2]);
        X=Math.max(X,dst[j+3]);Y=Math.max(Y,dst[j+4]);Z=Math.max(Z,dst[j+5]);
      }
    }
  }
  row.cursor=stop;
}
// Keep the three largest interior holes per mesh. These are whole culled
// subtrees in index order. Never merge over an *included* leaf or move a
// surviving triangle, including at either end of a partial input range.
const minHole=3*1280,perMesh=3;
function hole(cache,start,end){
  const cuts=cache.cuts??=[];
  const width=end-start;
  let i=cache.n;
  if(i===perMesh){
    if(width<=cuts[--i].width)return;
  }else cache.n++;
  const cut=cuts[i]||{cache};
  while(i&&cuts[i-1].width<width){cuts[i]=cuts[i-1];i--;}
  cut.start=start;cut.end=end;cut.width=width;cuts[i]=cut;
}
function touches(a,b,k,bits){
  for(;bits;bits&=bits-1){
    const off=4*(31-Math.clz32(bits&-bits)),x=a[off],y=a[off+1],z=a[off+2];
    if(x*b[k+(x>0?3:0)]+y*b[k+(y>0?4:1)]+z*b[k+(z>0?5:2)]+a[off+3]<0)return false;
  }
  return true;
}
function buried(walls,bits,b,k){
  return wallMask(walls,bits,b[k],b[k+1],b[k+2],b[k+3],b[k+4],b[k+5])<0;
}
function ranges(levels,level,node,scale,a,mask,first,end,cache,walls,bits){
  let lo=Math.max(first,node*scale),hi=Math.min(end,(node+1)*scale);
  if(hi<=lo)return;
  const b=levels[level],k=node*6;
  mask=classify(a,b[k],b[k+1],b[k+2],b[k+3],b[k+4],b[k+5],mask);
  if(mask<0)return;
  if(bits){
    bits=wallMask(walls,bits,b[k],b[k+1],b[k+2],b[k+3],b[k+4],b[k+5]);
    if(bits<0)return;
  }
  if(level<=1||!mask&&!bits){
    // A block of eight leaves cannot contain a qualifying interior hole.
    // Only refine its two frustum edges. Limit small wall tests to the
    // outer ends of the mesh, leaving interior wall tests at 256 faces.
    const boundary=bits&&(cache.right===cache.start||hi===end);
    if(level&&(mask||boundary)){
      const leaf=levels[0];
      while(lo<hi&&((mask&&!touches(a,leaf,lo*6,mask))||boundary&&buried(walls,bits,leaf,lo*6)))lo++;
      if(lo===hi)return;
      while(hi>lo+1&&((mask&&!touches(a,leaf,(hi-1)*6,mask))||boundary&&buried(walls,bits,leaf,(hi-1)*6)))hi--;
    }
    const start=Math.max(cache.start,lo*stride);
    if(cache.right===cache.start)cache.left=start;
    else if(start-cache.right>=minHole)hole(cache,cache.right,start);
    cache.right=Math.min(cache.end,hi*stride);
    return;
  }
  const child=scale/fan,left=Math.floor(lo/child),right=Math.ceil(hi/child)-1;
  for(let j=left;j<=right;j++)ranges(levels,level-1,j,child,a,mask,lo,hi,cache,walls,bits);
}
// Use Three's normal material groups. A single VAO, the same material and
// the same static element buffer serve every range. Rank cuts across the
// whole pass, so visiting many buildings cannot cause unbounded extra draws.
function split(cache){
  const {cuts,granted}=cache;
  const ordered=cache.ordered??=[],groups=cache.groups??=[];
  for(let i=0;i<granted;i++){
    const cut=cuts[i];
    let j=i;
    while(j&&ordered[j-1].start>cut.start){ordered[j]=ordered[j-1];j--;}
    ordered[j]=cut;
  }
  let start=cache.left;
  for(let i=0;i<=granted;i++){
    const group=groups[i]??={materialIndex:0};
    group.start=start;group.count=(i<granted?ordered[i].start:cache.right)-start;
    if(i<granted)start=ordered[i].end;
  }
  groups.length=granted+1;
  return groups;
}
function stamp(){
  const lens=new T.Frustum();
  let rev=0;
  return f=>{
    if(rev){
      let i=0;
      while(i<6&&lens.planes[i].equals(f.planes[i]))i++;
      if(i===6)return rev;
    }
    lens.copy(f);return ++rev;
  };
}
function attrVersion(p){return p.isInterleavedBufferAttribute?p.data.version:p.version;}

export function spatialPasses117(model,active=[],batches=null,occlusion=null){
  const fixed=[],ordered=[],seen=new WeakSet(),shared=new WeakSet();
  let rows=new WeakMap(),size=0,disposed=false,drawing=false;
  const stats={draws:0,mirrors:0,tests:0,skipped:0,savedTriangles:0,prepared:0,bytes:0,
    seeded:0,seededBytes:0,extraDraws:0,interiorTriangles:0};
  const lens=new T.Frustum(),matrix=new T.Matrix4(),pose=new T.Matrix4(),planes=new Float64Array(24);
  const mainStamp=stamp(),mirrorStamp=stamp();
  const walls={view:0,bits:0,camera:null,walls:null,transform:null,precision:0};
  function register(o){
    if(!o.isMesh)return;
    const g=o.geometry;
    if(seen.has(g))shared.add(g);
    seen.add(g);
  }
  model.traverse(o=>{
    register(o);
    if(o.isMesh&&!o.isInstancedMesh&&o.layers.mask&&allowed(o)&&
       o.geometry.index?.usage===T.StaticDrawUsage)fixed.push(o);
  });
  if(batches)for(const o of Object.values(batches))register(o);
  const ranked=[];
  let deadline=0,remaining=0,limit=0;
  function rank(cache){
    cache.granted=0;
    for(let i=0;i<cache.n;i++){
      const cut=cache.cuts[i];
      let j=ranked.length;
      if(j===limit&&ranked[--j].width>=cut.width)break;
      while(j&&ranked[j-1].width<cut.width){ranked[j]=ranked[j-1];j--;}
      ranked[j]=cut;
    }
  }
  function prepare(row,n){
    if(!remaining||performance.now()>=deadline)return false;
    if(!row.levels){
      row.levels=allocate(row,n,stats);
      if(!row.levels)return false;
    }
    while(row.cursor<n&&remaining){
      const slice=Math.min(n-row.cursor,remaining,16);
      extend(row,row.cursor+slice);remaining-=slice;
      if(row.cursor<n&&performance.now()>=deadline)return false;
    }
    if(row.cursor!==n)return false;
    stats.prepared++;
    return row.ready=true;
  }
  function select(o,f,cam,slot,revision){
    if(!o.visible||!o.layers.test(cam.layers)||!visible(o)||!allowed(o))return;
    const inst=o.isInstancedMesh;
    if(inst&&o.count!==1)return;
    const g=o.geometry,index=g.index,p=g.attributes.position,b=g.boundingBox;
    if(!index||!index.count||index.usage!==T.StaticDrawUsage||index.normalized||
       g.groups.length||g.userData.waiting86||!p||p.itemSize!==3||g.morphAttributes.position||
       !b||b.isEmpty()||o.frustumCulled&&!f.intersectsObject(o))return;
    const {start,count}=g.drawRange,end=Math.min(index.count,start+count);
    if(!(end>start)||start<0||start%3||end%3)return;
    const pv=attrVersion(p);
    let row=rows.get(o);
    if(!row||row.g!==g||row.index!==index||row.p!==p||row.version!==index.version||row.pv!==pv){
      if(row?.levels)for(const l of row.levels){
        stats.bytes-=l.byteLength;
        if(row.seeded)stats.seededBytes-=l.byteLength;
      }
      row={o,g,index,p,version:index.version,pv,cursor:0,ready:false};
      rows.set(o,row);
    }
    const current=inst?matrix.multiplyMatrices(o.matrixWorld,pose.fromArray(o.instanceMatrix.array)):o.matrixWorld;
    if(!affine(current))return;
    const cache=row[slot]??={matrix:new T.Matrix4()};
    stats.tests++;
    // The glazed AB lobby has subpixel mullions. Replaying with MSAA
    // showed coverage changes when the secondary wall test hid this
    // batch. Keep the original depth-tested samples at every viewpoint.
    // Normal frustum rejection and the independent mirror pass still apply.
    const wallView=o.name!=='fw47Lobby'&&o.material.depthFunc===T.LessEqualDepth&&
      !o.material.polygonOffset?walls.view:0;
    if(cache.rev!==revision||cache.wallView!==wallView||cache.b!==b||cache.start!==start||
       cache.end!==end||!cache.matrix.equals(current)){
      project(f.planes,current,planes);
      const a=b.min,h=b.max,mask=classify(planes,a.x,a.y,a.z,h.x,h.y,h.z,63);
      walls.transform=current.elements;
      const bits=wallView&&mask>=0?wallMask(walls,walls.bits,a.x,a.y,a.z,h.x,h.y,h.z):0;
      cache.b=b;cache.start=start;cache.end=end;cache.rev=revision;cache.matrix.copy(current);
      cache.left=start;cache.right=end;cache.n=0;cache.wallView=wallView;
      if(mask<0||bits<0)cache.right=start;
      else if((mask||bits)&&end-start>=stride*4&&!shared.has(g)&&(!inst||batches)){
        const n=Math.ceil(index.count/stride);
        if(!row.ready&&!prepare(row,n)){cache.rev=0;return;}
        const levels=row.levels,first=Math.floor(start/stride),stop=Math.ceil(end/stride);
        cache.right=start;
        ranges(levels,levels.length-1,0,fan**(levels.length-1),planes,mask,first,stop,cache,walls,bits);
      }
    }
    row.split=null;
    if(cache.n&&o.onBeforeRender===T.Object3D.prototype.onBeforeRender&&
       o.onAfterRender===T.Object3D.prototype.onAfterRender){
      rank(cache);row.split=cache;
    }
    if(!row.split&&cache.left===start&&cache.right===end)return;
    ordered[size++]=row;row.start=start;row.count=count;
    stats.savedTriangles+=(end-start-(cache.right-cache.left))/3;
    row.hidden=cache.left===cache.right;
    if(row.hidden){o.visible=false;stats.skipped++;}
    else g.setDrawRange(cache.left,cache.right-cache.left);
  }
  function draw(cam,provided,submit){
    if(disposed||drawing||!model.visible||!cam.isPerspectiveCamera)return submit();
    const mirror=!provided;
    // lookAt sets the new quaternion after updating the old world matrix.
    // As with WebGLRenderer, refresh the lens before reading its inverse.
    if(mirror&&cam.matrixWorldAutoUpdate)cam.updateMatrixWorld(true);
    const f=provided||lens.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),cam.coordinateSystem);
    if(f.intersectsBox!==T.Frustum.prototype.intersectsBox)return submit();
    const slot=mirror?'reflection':'primary',revision=(mirror?mirrorStamp:mainStamp)(f);
    const activeWalls=!mirror&&occlusion?.mask118?.(cam,f);
    walls.view=0;
    if(activeWalls&&cam.near>0&&cam.far>cam.near&&cam.projectionMatrix.elements[11]===-1){
      walls.camera=cam;walls.walls=activeWalls.walls;walls.view=activeWalls.view;
      walls.bits=(1<<activeWalls.count)-1;walls.precision=4/(65535*cam.near);
    }
    drawing=true;stats.draws++;if(mirror)stats.mirrors++;
    // Only preparation is time-sliced. Work left over from this frame
    // keeps the complete authored range until every ancestor is valid.
    limit=mirror?2:5;
    remaining=mirror?128:384;deadline=performance.now()+(mirror?.32:.72);
    try{
      for(let i=0;i<fixed.length;i++)select(fixed[i],f,cam,slot,revision);
      for(let i=0;i<active.length;i++)select(active[i],f,cam,slot,revision);
      for(const cut of ranked){
        cut.cache.granted++;
        stats.extraDraws++;
        stats.savedTriangles+=cut.width/3;
        stats.interiorTriangles+=cut.width/3;
      }
      if(ranked.length)for(let i=0;i<size;i++){
        const row=ordered[i],cache=row.split;
        if(!cache?.granted)continue;
        row.groups=row.g.groups;row.material=row.o.material;
        row.g.groups=split(cache);
        (row.materials??=[])[0]=row.material;
        row.o.material=row.materials;
      }
      return submit();
    }finally{
      ranked.length=0;
      walls.camera=walls.walls=walls.transform=null;
      while(size){
        const row=ordered[--size];ordered[size]=null;
        if(row.groups){
          row.g.groups=row.groups;row.o.material=row.material;
          row.materials[0]=null;
          row.groups=row.material=null;
        }
        if(row.hidden)row.o.visible=true;
        else row.g.setDrawRange(row.start,row.count);
      }
      drawing=false;
    }
  }
  function dispose(){disposed=true;fixed.length=0;rows=new WeakMap();stats.bytes=stats.seededBytes=0;}
  return {draw,stats:()=>({...stats}),dispose};
}
