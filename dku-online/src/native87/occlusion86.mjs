import * as T from 'three';
import {dirtyRange94} from './blocks85.mjs';
import {step} from './trim85.mjs';

// Broad phase only, in world metres. This box never blocks a line of sight.
const courtGround=new T.Box3(new T.Vector3(29,-1,-216),new T.Vector3(250,4.65,-83));

// A wall here is a verified *pair of triangles*, never the footprint of a
// building. Require exact complementary corners and the very same diagonal.
// This deliberately leaves archways, setbacks and unmatched seams open.
function walls(node,box,output,arcade=false){
  const g=node.geometry,m=node.material,profile=m.uniforms?.profile26?.value;
  if(arcade){
    // Only the fixed LoopStone meshes opt in via pavingBounds. Glass,
    // perforated screens and the textured signage never cover the view.
    if(!m.isMeshLambertMaterial||m.name!=='LoopStone'||!m.colorWrite||m.map||
       m.alphaMap||m.alphaTest||m.wireframe||m.clippingPlanes||!g.index)return;
  }else if(!profile||profile.x>=18||!m.isRawShaderMaterial)return;
  if(m.transparent||!m.depthWrite||!m.depthTest||m.side!==T.DoubleSide||g.groups.length||
     g.drawRange.start||g.drawRange.count!==Infinity||box.max.y<3.5||
     box.max.y-box.min.y<2.7||Math.max(box.max.x-box.min.x,box.max.z-box.min.z)<6)return;
  const p=g.attributes.position,ids=g.index,world=node.matrixWorld.elements;
  // Only direct scale and translation: reject the tilted entrance and
  // all off-axis walls instead of rounding them onto a city grid.
  if(!p||p.count>(arcade?43000:12000)||world[1]||world[2]||world[4]||world[6]||world[8]||world[9])return;
  const n=ids?ids.count:p.count,match=new Map();
  const sx=world[0],sy=world[5],sz=world[10];
  for(let i=0;i<n;i+=3){
    const a=ids?ids.getX(i):i,b=ids?ids.getX(i+1):i+1,c=ids?ids.getX(i+2):i+2;
    const ay=p.getY(a),by=p.getY(b),cy=p.getY(c),min=Math.min(ay,by,cy),max=Math.max(ay,by,cy);
    const height=(max-min)*sy;
    if(height<2.7||max*sy+world[13]<3.5)continue;
    const ax=p.getX(a),bx=p.getX(b),cx=p.getX(c);
    const az=p.getZ(a),bz=p.getZ(b),cz=p.getZ(c);
    const x=ax===bx&&ax===cx;
    if(!x&&!(az===bz&&az===cz))continue;
    const u=x?az:ax,v=x?bz:bx,w=x?cz:cx,lo=Math.min(u,v,w),hi=Math.max(u,v,w);
    const width=(hi-lo)*(x?sz:sx);
    if(width<6||width*height<(arcade?24:38))continue;
    if(arcade&&min*sy+world[13]>1)continue;
    if((u!==lo&&u!==hi)||(v!==lo&&v!==hi)||(w!==lo&&w!==hi)||
       (ay!==min&&ay!==max)||(by!==min&&by!==max)||(cy!==min&&cy!==max))continue;
    const mask=(1<<((u===lo?0:1)+(ay===min?0:2)))|
      (1<<((v===lo?0:1)+(by===min?0:2)))|(1<<((w===lo?0:1)+(cy===min?0:2)));
    const missing=15^mask;
    if(missing!==1&&missing!==2&&missing!==4&&missing!==8)continue;
    const key=[x,x?ax:az,lo,hi,min,max].join(',');
    const prior=match.get(key),other=prior?.bits||0;
    if(!(other&(missing===1?8:missing===8?1:missing===2?4:2))){
      match.set(key,{bits:other|missing,start:prior?.start??i});
      continue;
    }
    match.delete(key);
    const at=x?ax*sx+world[12]:az*sz+world[14];
    const left=x?lo*sz+world[14]:lo*sx+world[12],right=left+width;
    // Above all fragment cut-outs on the ground plane. Also exclude a
    // margin at every edge, including below slab joints and roof seams.
    const bottom=Math.max(.11,min*sy+world[13]),top=max*sy+world[13];
    if(bottom>=top-.5)continue;
    const bounds=new T.Box3(new T.Vector3(x?at:left,bottom,x?left:at),
                            new T.Vector3(x?at:right,top,x?right:at));
    if(arcade&&!courtGround.containsBox(bounds))continue;
    output.push({node,x,at,left,right,bottom,top,bounds,area:width*height,
      start:prior.start,end:i+3,eye:m.uniforms?.campus_eye26});
  }
}
function shown(o){
  for(let p=o;p;p=p.parent)if(!p.visible)return false;
  return true;
}
// For a candidate volume strictly behind a wall, project all eight
// corners through the eye onto that wall. Testing inverse slopes gives
// the same extrema without per-box divisions or an NDC singularity.
function covered(box,eye,list,n){
  const a=box.min,b=box.max;
  return behind(a.x-eye.x,a.y-eye.y,a.z-eye.z,b.x-eye.x,b.y-eye.y,b.z-eye.z,list,n);
}
function behind(ax,ay,az,bx,by,bz,list,n){
  for(let i=0;i<n;i++){
    const v=list[i],x=v.x;
    const d0=x?ax:az,d1=x?bx:bz;
    const near=v.pos?d0:-d1,far=v.pos?d1:-d0;
    if(near<v.distance+.28)continue;
    if(ay<v.down*(v.down>0?far:near)||by>v.up*(v.up>0?near:far))continue;
    if((x?az:ax)<v.lo*(v.lo>0?far:near)||
       (x?bz:bx)>v.hi*(v.hi>0?near:far))continue;
    return true;
  }
  return false;
}

function intersects(planes,extents,k){
  for(let t=0;t<6;t++){
    const p=planes[t],n=p.normal;
    if(n.x*extents[k+(n.x>0?3:0)]+n.y*extents[k+(n.y>0?4:1)]+
       n.z*extents[k+(n.z>0?5:2)]+p.constant<0)return false;
  }
  return true;
}

// Group fixed world boxes by centre once. A union outside the camera cannot
// contain a visible member. Keep the original traversal order for shared
// geometry, and leave instanced survey objects to their live placement test.
function fixedVisibility(rows,output){
  const cells=new Map(),mask=new Uint32Array(Math.ceil(rows.length/32));
  const spans=new T.Vector3(),mid=new T.Vector3();
  for(let i=0;i<rows.length;i++){
    const box=rows[i].box;
    if(!box)continue;
    box.getSize(spans);box.getCenter(mid);
    // Separate wide objects so a single road cannot expand a block's bounds.
    const side=spans.x>40||spans.z>40?100:32;
    const key=side+':'+Math.floor(mid.x/side)+':'+Math.floor(mid.z/side);
    let cell=cells.get(key);
    if(!cell){cell={box:new T.Box3(),members:[]};cells.set(key,cell);}
    cell.box.union(box);cell.members.push(i);
  }
  const groups=[...cells.values()];
  // Contiguous box data in cell order keeps offscreen tests independent of
  // scene graph traversal. Match Three's positive-vertex plane test exactly.
  const extents=new Float64Array(rows.length*6);
  let cursor=0;
  for(const cell of groups){
    cell.first=cursor;
    for(const i of cell.members){
      const box=rows[i].box;
      box.min.toArray(extents,cursor);box.max.toArray(extents,cursor+3);
      cursor+=6;
    }
  }
  // The fixed list depends only on the six planes. We still check live
  // visibility, materials and wall cut-outs after this broad phase.
  const last=new T.Frustum();
  let previous=-1;
  return frustum=>{
    const planes=frustum.intersectsBox===T.Frustum.prototype.intersectsBox?frustum.planes:null;
    if(planes&&previous!==-1&&samePlanes(last,frustum))return previous;
    mask.fill(0);
    for(let c=0;c<groups.length;c++){
      const cell=groups[c];
      if(!frustum.intersectsBox(cell.box))continue;
      const ids=cell.members;
      for(let j=0;j<ids.length;j++){
        const i=ids[j];
        if(planes?!intersects(planes,extents,cell.first+6*j):!frustum.intersectsBox(rows[i].box))continue;
        mask[i>>>5]|=1<<(i&31);
      }
    }
    let count=0;
    for(let i=0;i<mask.length;i++){
      for(let bits=mask[i];bits;bits&=bits-1){
        const j=(i<<5)+31-Math.clz32(bits&-bits);
        output[count++]=rows[j];
      }
    }
    previous=planes?count:-1;
    if(planes)last.copy(frustum);
    return count;
  };
}

function samePlanes(a,b){
  for(let i=0;i<6;i++)if(!a.planes[i].equals(b.planes[i]))return false;
  return true;
}

// Iris placements are affine. Choose each transformed axis' two extreme
// corners directly, in Three's arithmetic order and using the actual Float32
// matrix. A reused slot needs no transform or world-space Box3 allocation.
function writeBounds(local,m,i,out,k){
  const a=local.min,b=local.max;
  for(let axis=0;axis<3;axis++,i++,k++){
    const x=m[i],y=m[i+4],z=m[i+8],t=m[i+12];
    out[k]=x*(x<0?b.x:a.x)+y*(y<0?b.y:a.y)+z*(z<0?b.z:a.z)+t-.08;
    out[k+3]=x*(x<0?a.x:b.x)+y*(y<0?a.y:b.y)+z*(z<0?a.z:b.z)+t+.08;
  }
}

// Iris stores immutable placement matrices in slots. The actual order can
// change as crowns switch LOD, and the whole set can be reused across many
// camera poses. Only compact for this draw, never edit Iris' source buffer.
// Exclude animated fauna, mirrored, translucent and per-instance-colour
// batches. For plants, reuse the wind envelope from the silhouette test.
function cameraInstances(){
  const cache=new WeakMap(),changed=[],scratch=new T.Box3();
  let changedCount=0;
  const lastEye=new T.Vector3(),lastLens=new T.Frustum(),lastWalls=[],edges=new Float64Array(48);
  let revision=0;
  // Idle animation keeps submitting frames even when the camera is still.
  // A wall can move its player cut-out independently of the camera, so
  // compare the final edges as well as the verified wall identities.
  function rememberView(frustum,eye,walls,n){
    let same=revision>0&&lastEye.equals(eye)&&lastWalls.length===n&&samePlanes(lastLens,frustum);
    for(let i=0;i<n;i++){
      const w=walls[i],k=4*i;
      if(lastWalls[i]!==w||edges[k]!==w.lo||edges[k+1]!==w.hi||
         edges[k+2]!==w.down||edges[k+3]!==w.up)same=false;
      lastWalls[i]=w;
      edges[k]=w.lo;edges[k+1]=w.hi;edges[k+2]=w.down;edges[k+3]=w.up;
    }
    if(same)return;
    lastWalls.length=n;lastLens.copy(frustum);lastEye.copy(eye);revision++;
  }
  function rowFor(o){
    const g=o.geometry,m=o.material,u=m.uniforms;
    const profile=u?.profile26?.value;
    // The sluice vertex shader drops its upper clips by half a metre.
    // Ground ramps move less than 6 cm, covered by the world-space pad.
    if(!g.boundingBox||m.transparent||!m.depthTest||!m.depthWrite||o.instanceColor||
       (profile?.x===24&&profile.w<0)||(m.name!=='Relief'&&u?.species?.value!==0))return;
    let row=cache.get(o);
    if(row&&row.geometry===g&&row.material===m&&row.bound===g.boundingBox&&
       row.original===o.instanceMatrix&&row.tiers===o.userData.tiers)return row;
    const local=g.boundingBox.clone();
    if(u?.botanical?.value){
      if(!o.userData.tiers?.length)return;
      for(const box of o.userData.tiers)local.union(box);
    }
    row={o,geometry:g,material:m,bound:g.boundingBox,tiers:o.userData.tiers,local,
      poses:[],bounds:new Float64Array(o.instanceMatrix.count*6),
      original:o.instanceMatrix,packed:null,slots:[],next:new Uint32Array(o.instanceMatrix.count),count:0};
    cache.set(o,row);
    return row;
  }
  function select(batches,frustum,eye,walls,n){
    const planes=frustum.intersectsBox===T.Frustum.prototype.intersectsBox?frustum.planes:null;
    if(planes)rememberView(frustum,eye,walls,n);
    for(let i=0;i<batches.length;i++){
      const o=batches[i];
      // Most survey batches have a single pose and a separate pass.
      if(o.instanceMatrix.count===1||!o.visible||!o.count||o.layers.mask!==1)continue;
      const g=o.geometry,slots=o.userData.slots;
      // Skip tiny batches: an extra CPU pass is rarely worth 180 triangles.
      if(!slots||slots.length<o.count||g.userData.waiting86||
         o.count*(g.index?.count??g.attributes.position?.count??0)<540)continue;
      const row=rowFor(o);
      if(!row)continue;
      if(planes&&row.view===revision&&row.version===o.instanceMatrix.version&&row.count===o.count){
        if(row.kept===o.count)continue;
        changed[changedCount++]=row;o.count=row.kept;
        if(!row.kept)o.visible=false;
        else if(row.gap)o.instanceMatrix=row.packed;
        continue;
      }
      // Keep a prefix or hide a whole batch without any buffer upload.
      let kept=0,gap=false;
      const {poses,bounds}=row;
      for(let j=0,k=0;j<o.count;j++,k+=6){
        if(poses[j]!==slots[j]){
          writeBounds(row.local,row.original.array,j*16,bounds,k);
          poses[j]=slots[j];
        }
        if(planes){
          if(!intersects(planes,bounds,k))continue;
        }else{
          scratch.min.fromArray(bounds,k);scratch.max.fromArray(bounds,k+3);
          if(!frustum.intersectsBox(scratch))continue;
        }
        if(n&&behind(bounds[k]-eye.x,bounds[k+1]-eye.y,bounds[k+2]-eye.z,
          bounds[k+3]-eye.x,bounds[k+4]-eye.y,bounds[k+5]-eye.z,walls,n))continue;
        if(kept!==j)gap=true;
        row.next[kept++]=j;
      }
      row.view=planes?revision:0;row.version=o.instanceMatrix.version;
      row.count=o.count;row.kept=kept;row.gap=gap;
      if(kept===o.count)continue;
      changed[changedCount++]=row;o.count=kept;
      if(!kept){o.visible=false;continue;}
      if(!gap)continue;
      // An interior gap needs a distinct, reusable attribute. Three tracks
      // it independently, so pending source ranges survive a skipped frame.
      if(!row.packed)row.packed=new T.InstancedBufferAttribute(
        new Float32Array(row.original.array.length),16).setUsage(T.DynamicDrawUsage);
      const src=row.original.array,dst=row.packed.array;
      let start=kept,end=0;
      for(let j=0;j<kept;j++){
        const k=row.next[j];
        if(row.slots[j]===slots[k])continue;
        row.slots[j]=slots[k];
        start=Math.min(start,j);end=j+1;
        for(let p=0;p<16;p++)dst[j*16+p]=src[k*16+p];
      }
      if(end>start)dirtyRange94(row.packed,start*16,(end-start)*16);
      o.instanceMatrix=row.packed;
    }
    // Share the exact camera and clipped wall revision with the single-
    // placement pass. Custom frustum callbacks need fresh tests each call.
    return planes?revision:0;
  }
  function restore(){
    for(let i=0;i<changedCount;i++){
      const r=changed[i];changed[i]=null;
      r.o.visible=true;r.o.count=r.count;r.o.instanceMatrix=r.original;
    }
    changedCount=0;
  }
  return {select,restore};
}

// A proxy owns only its element buffer. Three removes every attached vertex
// buffer on dispose, so release borrowed source attributes before resizing.
function releaseIndex(row){
  if(!row.proxy)return;
  row.proxy.attributes={};
  row.proxy.dispose();
  row.proxy=null;row.view=0;row.use=false;
}

// First use uploads the entire GL allocation, even if the draw uses a tiny
// prefix. Size by visible runs and grow geometrically, retaining one buffer
// per mesh. Charge the full new allocation before replacing an old buffer.
function indexCapacity(row,kept){
  const previous=row.proxy?.index.count||0;
  if(previous>=kept*step||previous===row.index.count)return previous;
  return Math.min(row.index.count,Math.max(previous*2,16*step,Math.ceil(kept*1.125)*step));
}
function allocateIndex(row,capacity){
  const g=row.geometry;
  releaseIndex(row);
  const proxy=row.proxy=new T.BufferGeometry();
  proxy.attributes=g.attributes;
  proxy.boundingBox=g.boundingBox;proxy.boundingSphere=g.boundingSphere;
  const data=new row.index.array.constructor(capacity);
  proxy.setIndex(new T.BufferAttribute(data,1).setUsage(T.DynamicDrawUsage));
  if(!row.retire){
    row.retire=()=>releaseIndex(row);
    g.addEventListener('dispose',row.retire);
  }
  row.slots=new Int32Array(Math.ceil(capacity/step)).fill(-1);
}

// Only changed slots need a CPU copy. Collapse adjacent source spans and
// request one update covering their union. Repeated views do not upload.
function packRuns(row,ids,kept,stop,budget){
  const {array:src}=row.index,bytes=src.BYTES_PER_ELEMENT;
  const capacity=indexCapacity(row,kept);
  const fresh=capacity!==row.proxy?.index.count;
  if(fresh){
    if(capacity*bytes>budget)return -1;
    allocateIndex(row,capacity);
  }
  const {slots,proxy}=row,dst=proxy.index.array;
  const count=(kept-1)*step+Math.min(step,stop-ids[kept-1]*step);
  let first=0,last=kept;
  while(first<last&&slots[first]===ids[first])first++;
  while(last>first&&slots[last-1]===ids[last-1])last--;
  const start=first*step,end=Math.min(last*step,capacity);
  let cost=fresh?capacity*bytes:0;
  if(!fresh&&first<last){
    // Debit the actual union. A skipped draw may still have a pending
    // update, and a different camera can reuse just an unchanged prefix.
    const pending=proxy.index.updateRanges[0];
    const lo=pending?Math.min(start,pending.start):start;
    const hi=pending?Math.max(end,pending.start+pending.count):end;
    if((hi-lo)*bytes>budget)return -1;
    dirtyRange94(proxy.index,start,end-start);
    cost=(hi-lo)*bytes;
  }
  for(let k=first;k<last;){
    if(slots[k]===ids[k]){k++;continue;}
    const at=k;
    do{slots[k]=ids[k];k++;}
    while(k<last&&ids[k]===ids[k-1]+1&&slots[k]!==ids[k]);
    const from=ids[at]*step,to=Math.min(src.length,ids[k-1]*step+step);
    dst.set(src.subarray(from,to),at*step);
  }
  proxy.setDrawRange(0,count);
  return cost;
}

// End trims leave invisible islands between two visible pieces of a long
// bank or facade. Use a private element buffer for substantial gaps only.
// Positions, normals, UVs and even the order of the remaining triangles are
// unchanged. Neither the streamed source index nor any shared geometry is
// written to. Mirrors run first. Restore after the main draw for picking and photos.
function interiorRuns(model){
  const fixed=[],cache=new WeakMap(),changed=[],hidden=[];
  const identity=new T.Matrix4(),bounds=new Float64Array(6);
  const maxBytes=512*1024,next=new Uint32Array(Math.ceil(maxBytes/(2*step)));
  model.traverse(o=>{
    if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&o.material.name==='Distant')fixed.push(o);
  });
  let size=0,empty=0;
  function apply(list,frustum,view){
    // A fast turn must not turn into unbounded CPU copies / GL uploads.
    let budget=maxBytes;
    for(let i=-fixed.length;i<list.length;i++){
      const o=i<0?fixed[i+fixed.length]:list[i],groups=o.userData.trim86;
      if(!o.visible||!(o.layers.mask&1)||o.children.length||o.morphTargetInfluences?.length)continue;
      const m=o.material;
      if(i<0&&m.name!=='Distant')continue;
      if(o.layers.mask!==1&&!m.userData?.affine120)continue;
      if(i>=0&&(!o.isInstancedMesh||o.count!==1||o.instanceMatrix.count!==1||
         (m.name!=='Relief'&&!m.userData?.affine120)))continue;
      const g=o.geometry,{start,count}=g.drawRange,index=g.index;
      const profile=m.uniforms?.profile26?.value;
      if(g.userData.waiting86||(profile?.x===24&&profile.w<0))continue;
      if(!count&&groups){hidden[empty++]=o;o.visible=false;continue;}

      // The streaming lens reserves objects for a possible reflection. A
      // second layer does not imply visibility to the primary camera. Only
      // reject a whole, stationary leaf here, after the reflection pass.
      // Even a two-triangle pane can otherwise link a shader during a turn.
      if(!groups){
        if(!g.boundingBox||frustum.intersectsBox!==T.Frustum.prototype.intersectsBox||
           o.isInstancedMesh&&!o.matrixWorld.equals(identity))continue;
        const matrix=o.isInstancedMesh?o.instanceMatrix.array:o.matrixWorld.elements;
        writeBounds(g.boundingBox,matrix,0,bounds,0);
        if(!intersects(frustum.planes,bounds,0)){hidden[empty++]=o;o.visible=false;}
        continue;
      }
      if(o.layers.mask!==1||!index||g.groups.length||m.transparent||!m.depthWrite)continue;
      if(!index.array||index.array.BYTES_PER_ELEMENT<2||index.array.byteLength>maxBytes||
         count<step*12||!Number.isFinite(count)||start%step||
         start<0||start+count>index.count||start+count>groups.length*step||
         !shown(o)||o.frustumCulled&&!frustum.intersectsObject(o))continue;
      let row=cache.get(o);
      if(!row||row.geometry!==g||row.index!==index){
        if(row?.retire){
          row.geometry.removeEventListener('dispose',row.retire);
          releaseIndex(row);
        }
        row={o,geometry:g,index,view:0,proxy:null,slots:null,retire:null};
        cache.set(o,row);
      }
      if(row.version!==index.version){
        row.version=index.version;row.view=0;
        row.slots?.fill(-1);
      }
      if(!view||view!==row.view||groups!==row.groups||row.start!==start||row.count!==count){
        const first=start/step,end=Math.ceil((start+count)/step);
        let kept=0;
        const limit=Math.min(end-first-8,Math.floor((end-first)*5/6));
        for(let j=first;j<end&&kept<=limit;j++)if(frustum.intersectsBox(groups[j]))next[kept++]=j;
        row.use=false;
        if(kept&&kept<=limit){
          const cost=packRuns(row,next,kept,start+count,budget);
          if(cost<0){row.view=0;continue;}
          budget-=cost;
          row.use=true;
        }
        row.view=view;row.groups=groups;row.start=start;row.count=count;
      }
      if(row.use){changed[size++]=row;o.geometry=row.proxy;}
    }
  }
  function restore(){
    for(let i=0;i<size;i++){
      const r=changed[i];changed[i]=null;r.o.geometry=r.geometry;
    }
    for(let i=0;i<empty;i++){hidden[i].visible=true;hidden[i]=null;}
    size=0;empty=0;
  }
  return {apply,restore};
}

export function campusOcclusion(model,batches,visibleBatches,filterInstances=false,compactRuns=false,loop=null){
  const runs=compactRuns&&visibleBatches?interiorRuns(model):null;
  const instances=filterInstances&&visibleBatches?cameraInstances():null;
  // The shared Iris list is filled before each call and may change across
  // mirror passes. Resolve rows lazily; never retain a frame's membership.
  const surveyRows=new WeakMap();
  const screen=[],sources=[],rows=[],active=[],changed=[];
  const instance=new T.Matrix4(),scratch=new T.Box3();
  let changedCount=0;
  function track(o,box){
    // result 0 keeps the input, 1 hides it, 2 draws [begin, begin + size).
    const row={o,box,start:0,count:0,view:0,result:0,begin:0,size:0,
      geometry:null,index:null,groups:null};
    if(!box&&visibleBatches)surveyRows.set(o,row);
    else rows.push(row);
  }
  model.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.children.length||
       !o.geometry?.attributes?.position||o.name.startsWith('Campus finish · '))return;
    const g=o.geometry;
    if(!g.boundingBox)g.computeBoundingBox();
    const box=g.boundingBox.clone().applyMatrix4(o.matrixWorld);
    const before=screen.length;
    if((o.layers.mask&1)||o.userData.packed86!==undefined)walls(o,box,screen);
    if(screen.length!==before)sources.push({o,first:before,end:screen.length,
      enabled:false,cut:false,x:0,z:0,w:0});
    else if(o.layers.mask===1)track(o,box.expandByScalar(.04));
  });
  for(const o of Object.values(batches)){
    if(o.instanceMatrix.count===1&&o.layers.mask===1&&o.material.name==='Relief'&&
       o.geometry.boundingBox&&o.geometry.boundingSphere?.radius>1)track(o,null);
  }
  // The open lower storeys have recessed walls in the static loop.
  // Register only solid pairs in the residence courts, never the outline
  // of a building, and keep the loop itself out of the list being culled.
  loop?.traverse(o=>{
    const box=o.userData.pavingBounds;
    if(!box||!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.name.startsWith('L_')||
       !courtGround.intersectsBox(box))return;
    const first=screen.length;
    walls(o,box,screen,true);
    if(screen.length!==first)sources.push({o,first,end:screen.length,enabled:false,
      arcade:true,cut:false,start:0,count:0});
  });
  const local=visibleBatches?new Array(rows.length):rows;
  const fixed=visibleBatches?fixedVisibility(rows,local):null;
  // Lend only the wall set that passed the existing source, camera clip
  // and player cut-out tests. A lens from another pass cannot borrow it.
  const mask={camera:null,frustum:null,walls:active,count:0,view:0};
  function mask118(camera,frustum){
    return camera===mask.camera&&frustum===mask.frustum&&mask.count?mask:null;
  }
  const restore=()=>{
    mask.camera=mask.frustum=null;mask.count=0;
    runs?.restore();
    instances?.restore();
    for(let i=0;i<changedCount;i++){
      const r=changed[i];changed[i]=null;
      r.o.visible=true;r.o.geometry.setDrawRange(r.start,r.count);
    }
    changedCount=0;
  };
  // The wall rectangles are fixed. While the camera rests, avoid clipping
  // and ranking them again. Still test each live source (including packed
  // and parent visibility) and the gameplay shader's independent cut-out.
  const lens=new T.Frustum(),position=new T.Vector3(),inverse=new T.Matrix4();
  let previous=-1,near=0,far=0;
  function visibleSource(o,frustum){
    return !!(((o.layers.mask&1)||o.userData.packed86)&&shown(o)&&o.material.visible&&
      (!o.frustumCulled||frustum.intersectsObject(o)));
  }
  function sameSources(frustum){
    for(let i=0;i<sources.length;i++){
      const source=sources[i];
      if(source.enabled!==visibleSource(source.o,frustum))return false;
      if(!source.enabled)continue;
      if(source.arcade){
        const range=source.o.geometry.drawRange;
        if(range.start!==source.start||range.count!==source.count)return false;
        continue;
      }
      // All verified rectangles of one source share its material uniform.
      const cut=screen[source.first].eye?.value;
      if(source.cut!==!!cut||
         (cut&&(source.x!==cut.x||source.z!==cut.z||source.w!==cut.w)))return false;
    }
    return true;
  }
  function selectWalls(cam,frustum){
    const eye=cam.position,m=cam.matrixWorldInverse.elements;
    const standard=frustum.intersectsBox===T.Frustum.prototype.intersectsBox&&
      frustum.intersectsObject===T.Frustum.prototype.intersectsObject&&
      frustum.intersectsSphere===T.Frustum.prototype.intersectsSphere;
    if(standard&&previous!==-1&&near===cam.near&&far===cam.far&&
       position.equals(eye)&&inverse.equals(cam.matrixWorldInverse)&&
       samePlanes(lens,frustum)&&sameSources(frustum))return previous;
    let n=0;
    for(let i=0;i<sources.length;i++){
      const source=sources[i],{o,first,end}=source;
      source.enabled=visibleSource(o,frustum);
      if(!source.enabled)continue;
      const cut=screen[first].eye?.value;
      if(source.arcade){
        const range=o.geometry.drawRange;
        source.start=range.start;source.count=range.count;
        if(range.start%3)continue;
      }else{
        source.cut=!!cut;
        if(!cut)continue;
        source.x=cut.x;source.z=cut.z;source.w=cut.w;
      }
      for(let j=first;j<end;j++){
        const v=screen[j],x=v.x;
        // trim85 may have removed one or both triangles on this turn.
        if(source.arcade&&(v.start<source.start||v.end>source.start+source.count))continue;
        const d=v.at-(x?eye.x:eye.z),dist=Math.abs(d),t=x?eye.z:eye.x;
        if(dist<=cam.near+.6||dist>143||!frustum.intersectsBox(v.bounds))continue;
        const pad=.09+dist*.001;
        let left=v.left+pad,right=v.right-pad;
        const bottom=v.bottom+pad,top=v.top-pad;
        // The gameplay shader can dissolve parts of a wall in front of
        // the player. Clip to its fully opaque half, with extra clearance.
        if(cut?.w>0){
          const axis=x?-m[8]:m[0],slope=x?m[0]:-m[8];
          const limit=-.55-(v.at-(x?cut.x:cut.z))*axis;
          if(Math.abs(slope)<1e-7){if(limit<.02)continue;}
          else{
            const edge=(x?cut.z:cut.x)+limit/slope;
            if(slope>0)right=Math.min(right,edge);
            else left=Math.max(left,edge);
          }
        }
        if(right<=left+.25||top<=bottom+.25)continue;
        // All points in the rectangle must survive the near/far planes.
        const axis=x?m[2]:m[10],along=x?m[10]:m[2];
        const z=axis*v.at+m[14];
        if(z+Math.max(bottom*m[6],top*m[6])+Math.max(left*along,right*along)>-cam.near-.08||
           z+Math.min(bottom*m[6],top*m[6])+Math.min(left*along,right*along)<-cam.far+.1)continue;
        v.pos=d>0;v.distance=dist;
        v.lo=(left-t)/dist;v.hi=(right-t)/dist;
        v.down=(bottom-eye.y)/dist;v.up=(top-eye.y)/dist;
        const shift=Math.max(left-t,t-right,0);
        v.score=(right-left)*(top-bottom)/(dist*dist+shift*shift);
        // Only the strongest twelve walls are ever consumed. Keep the
        // original order for ties, without sorting or allocating a list
        // of every visible facade on a wide lens.
        let k=n;
        if(k===12){
          if(v.score<=active[11].score)continue;
          k=11;
        }else n++;
        while(k>0&&active[k-1].score<v.score){
          active[k]=active[k-1];k--;
        }
        active[k]=v;
      }
    }
    if(standard){
      previous=n;near=cam.near;far=cam.far;
      lens.copy(frustum);position.copy(eye);inverse.copy(cam.matrixWorldInverse);
    }else previous=-1;
    return n;
  }
  function apply(cam,frustum){
    restore();
    const eye=cam.position;
    if(!cam.isPerspectiveCamera||!model.visible||eye.y<.68||cam.layers.mask!==1)return;
    const n=selectWalls(cam,frustum);
    const view=instances?.select(visibleBatches,frustum,eye,active,n);
    if(!n){runs?.apply(visibleBatches,frustum,view);return;}
    if(view){
      mask.camera=cam;mask.frustum=frustum;mask.count=n;mask.view=view;
    }
    const countFixed=fixed?fixed(frustum):rows.length;
    const total=countFixed+(visibleBatches?.length||0);
    for(let i=0;i<total;i++){
      const r=i<countFixed?local[i]:surveyRows.get(visibleBatches[i-countFixed]);
      if(!r)continue;
      const o=r.o,g=o.geometry;
      // A clear fixed box without trim groups cannot hide any triangles,
      // regardless of input range or visibility changes at this same eye.
      if(r.box&&view&&r.view===view&&!r.result&&!r.groups&&!o.userData.trim86)continue;
      if(!o.visible||g.userData.waiting86||!shown(o))continue;
      let box=r.box;
      if(!box){
        if(o.count!==1||!g.boundingBox)continue;
        // Streamed singles reuse a fixed pose, but can replace their
        // accessor bounds on arrival. Never cache an untracked transform.
        const pose=o.userData.slots?.[0];
        if(!pose||r.pose!==pose||r.bound!==g.boundingBox||
           r.attribute!==o.instanceMatrix||r.version!==o.instanceMatrix.version){
          o.getMatrixAt(0,instance);
          box=pose?(r.live??=new T.Box3()):scratch;
          box.copy(g.boundingBox).applyMatrix4(instance).expandByScalar(.08);
          r.view=0;r.pose=pose;r.bound=g.boundingBox;
          r.attribute=o.instanceMatrix;r.version=o.instanceMatrix.version;
        }else box=r.live;
      }
      const {start,count}=g.drawRange;
      if(!count)continue;
      const groups=o.userData.trim86;
      // Validate the input draw range on every pass. Streaming, geometry
      // preparation, or a different trim can change it between still frames.
      // Matrix-less scratch bounds and custom visibility probes never reuse.
      if(view&&r.view===view&&r.geometry===g&&r.groups===groups&&r.index===g.index&&
         r.start===start&&r.count===count){
        if(r.result){
          changed[changedCount++]=r;
          if(r.result===1)o.visible=false;
          else g.setDrawRange(r.begin,r.size);
        }
        continue;
      }
      r.view=box===scratch?0:view;
      r.start=start;r.count=count;r.geometry=g;r.groups=groups;r.index=g.index;r.result=0;
      if((!fixed||!r.box)&&!frustum.intersectsBox(box))continue;
      if(covered(box,eye,active,n)){
        changed[changedCount++]=r;r.result=1;
        o.visible=false;
      }else{
        if(!groups||!g.index||start%step||!Number.isFinite(count))continue;
        let l=start/step,h=Math.ceil((start+count)/step);
        while(l<h&&covered(groups[l],eye,active,n))l++;
        while(l<h&&covered(groups[h-1],eye,active,n))h--;
        const stop=Math.min(h*step,start+count);
        if(l*step===start&&stop===start+count)continue;
        changed[changedCount++]=r;
        if(l>=h){r.result=1;o.visible=false;}
        else{
          r.result=2;r.begin=l*step;r.size=stop-l*step;
          g.setDrawRange(r.begin,r.size);
        }
      }
    }
    runs?.apply(visibleBatches,frustum,view);
  }
  return {apply,restore,mask118};
}
