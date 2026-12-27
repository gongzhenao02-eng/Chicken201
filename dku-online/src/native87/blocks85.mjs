import * as T from 'three';

// Three consumes and clears updateRanges on bufferSubData. A streaming
// gate can return before render(), leaving the previous write outstanding.
// Keep one union until the renderer consumes it, including across mirrors.
export function dirtyRange94(attribute,start,count){
  if(!count)return;
  const ranges=attribute.updateRanges;
  if(!ranges.length)attribute.addUpdateRange(start,count);
  else{
    let end=start+count;
    for(let i=0;i<ranges.length;i++){
      const r=ranges[i];
      start=Math.min(start,r.start);end=Math.max(end,r.start+r.count);
    }
    ranges.length=1;ranges[0].start=start;ranges[0].count=end-start;
  }
  attribute.needsUpdate=true;
}

// Only for a completely assembled, non-moving branch of the scene. Three's
// matrixAutoUpdate=false still recurses through every descendant on *each*
// render pass. LOD, visibility, index ranges and materials can change without
// invalidating the transforms. Mount animated objects on a separate root.
// A new direct child or reparenting opts the branch back into normal updates.
export function pinStaticTree(root){
  const update=root.updateMatrixWorld;
  update.call(root,true);
  function unlock(){
    root.updateMatrixWorld=update;
    root.removeEventListener('childadded',unlock);
    root.removeEventListener('added',unlock);
  }
  root.updateMatrixWorld=skipWorldUpdate;
  root.addEventListener('childadded',unlock);
  root.addEventListener('added',unlock);
}
function skipWorldUpdate(){}

// The campus exporter emits many independent pieces of the same finish.
// Preserve their individual visibility rules and LOD parents, but draw visible
// indices together. Limit this to small, fixed, opaque parts of the outdoor
// shader. Mirrors (layer 2), interactive, translucent and skinned objects
// must retain their original render passes and order.
function eligible(node) {
  if(!node.isMesh || node.isInstancedMesh || node.isSkinnedMesh || node.layers.mask!==1 ||
     node.renderOrder || node.matrixAutoUpdate || node.matrixWorldAutoUpdate || node.children.length)return false;
  const g=node.geometry,m=node.material;
  if(!m.isRawShaderMaterial || !m.uniforms?.profile26 || m.uniforms.profile26.value.x>=22 ||
     m.transparent || !m.depthWrite || m.side!==T.DoubleSide || !m.depthTest || g.groups.length ||
     g.drawRange.start || g.drawRange.count!==Infinity || Object.keys(g.morphAttributes).length)return false;
  const {position:p,normal:n,uv,color,detailUv26:detail}=g.attributes;
  if(!p||!n||color||p.count>4096||p.itemSize!==3||n.itemSize!==3||
     (uv&&uv.itemSize!==2)||(detail&&detail.itemSize!==2))return false;
  const a=node.matrixWorld.elements;
  return a[0]>0 && a[0]===a[5] && a[5]===a[10] &&
    !(a[1]||a[2]||a[3]||a[4]||a[6]||a[7]||a[8]||a[9]||a[11]);
}

// The campus GLB uses tightly packed float attributes. Keep the normal
// Three accessor path for interleaved, normalized or custom attributes.
function plain(attribute){
  return attribute?.array instanceof Float32Array&&!attribute.isInterleavedBufferAttribute&&
    !attribute.normalized&&attribute.getX===T.BufferAttribute.prototype.getX&&
    attribute.getY===T.BufferAttribute.prototype.getY&&attribute.getZ===T.BufferAttribute.prototype.getZ;
}
function copyUV(src,dst,offset,count){
  if(!src)return;
  if(plain(src)&&src.count===count){
    dst.set(src.array,offset);
    return;
  }
  for(let i=0;i<count;i++){
    dst[offset++]=src.getX(i);
    dst[offset++]=src.getY(i);
  }
}

// A material can span the entire map. Bin all packed facade centres once
// across finish boundaries. Keep the strongest and weakest sphere threshold
// separate to match Three even at tangencies or under non-unit planes.
function facadeCells(packs){
  const index=new Map();
  for(const {bounds,candidates} of packs){
    for(let j=0;j<bounds.length;j+=4){
      const x=bounds[j],y=bounds[j+1],z=bounds[j+2],r=bounds[j+3];
      const size=r< -40?128:48;
      const key=size+':'+Math.floor(x/size)+':'+Math.floor(z/size);
      let cell=index.get(key);
      if(!cell)index.set(key,cell={x,y,z,X:x,Y:y,Z:z,lo:r,hi:r,items:[]});
      else{
        cell.x=Math.min(cell.x,x);cell.X=Math.max(cell.X,x);
        cell.y=Math.min(cell.y,y);cell.Y=Math.max(cell.Y,y);
        cell.z=Math.min(cell.z,z);cell.Z=Math.max(cell.Z,z);
        cell.lo=Math.min(cell.lo,r);cell.hi=Math.max(cell.hi,r);
      }
      cell.items.push({x,y,z,r,candidates,page:j>>>7,bit:1<<((j>>>2)&31)});
    }
  }
  const cells=[...index.values()];
  return planes=>{
    for(let i=0;i<packs.length;i++)packs[i].candidates.fill(0);
    next:for(let i=0;i<cells.length;i++){
      const {x,y,z,X,Y,Z,lo,hi,items}=cells[i];
      let mask=0;
      for(let k=0;k<6;k++){
        const p=planes[k],n=p.normal;
        if(n.x*(n.x>0?X:x)+n.y*(n.y>0?Y:y)+n.z*(n.z>0?Z:z)+p.constant<lo)continue next;
        if(n.x*(n.x>0?x:X)+n.y*(n.y>0?y:Y)+n.z*(n.z>0?z:Z)+p.constant<hi)mask|=1<<k;
      }
      leaf:for(let j=0;j<items.length;j++){
        const e=items[j];
        for(let bits=mask;bits;bits&=bits-1){
          const p=planes[31-Math.clz32(bits&-bits)],n=p.normal;
          if(n.x*e.x+n.y*e.y+n.z*e.z+p.constant<e.r)continue leaf;
        }
        e.candidates[e.page]|=e.bit;
      }
    }
  };
}
function pack(group,vertices,indices){
  const g=new T.BufferGeometry();
  const p=new Float32Array(3*vertices),n=new Float32Array(3*vertices);
  const uv=new Float32Array(2*vertices),detail=new Float32Array(2*vertices);
  const source=new Uint16Array(indices),visible=new Uint16Array(indices),entries=[];
  // The accepted transforms are frozen. Keep world bounds adjacent in the
  // hot loop, so a rejected sphere never needs to visit its Three.js node.
  // Doubles and plane evaluation order match Frustum.intersectsSphere.
  const bounds=new Float64Array(group.length*4);
  let v=0,k=0;
  for(const node of group){
    const geo=node.geometry,a=geo.attributes,x=a.position,normal=a.normal;
    const m=node.matrixWorld.elements,scale=Math.fround(m[0]);
    const count=geo.index?geo.index.count:x.count;
    if(!geo.boundingSphere)geo.computeBoundingSphere();
    const sphere=geo.boundingSphere.clone().applyMatrix4(node.matrixWorld);
    // Reproduce the source uniform's float32 scale and translation. Normals
    // need no inverse transpose because the accepted scale is uniform.
    const tx=Math.fround(m[12]),ty=Math.fround(m[13]),tz=Math.fround(m[14]);
    if(plain(x)&&plain(normal)&&normal.count===x.count){
      const src=x.array,dst=3*v;
      for(let i=0;i<src.length;i+=3){
        p[dst+i]=src[i]*scale+tx;
        p[dst+i+1]=src[i+1]*scale+ty;
        p[dst+i+2]=src[i+2]*scale+tz;
      }
      if(scale===1)n.set(normal.array,dst);
      else for(let i=0;i<normal.array.length;i++)n[dst+i]=normal.array[i]*scale;
    }else for(let i=0;i<x.count;i++){
      const b=3*(i+v);
      p[b]=x.getX(i)*scale+tx;
      p[b+1]=x.getY(i)*scale+ty;
      p[b+2]=x.getZ(i)*scale+tz;
      n[b]=normal.getX(i)*scale;n[b+1]=normal.getY(i)*scale;n[b+2]=normal.getZ(i)*scale;
    }
    copyUV(a.uv,uv,v*2,x.count);
    copyUV(a.detailUv26,detail,v*2,x.count);
    for(let i=0;i<count;i++)source[k+i]=v+(geo.index?geo.index.getX(i):i);
    const j=entries.length*4;
    sphere.center.toArray(bounds,j);
    bounds[j+3]=-sphere.radius;
    entries.push({node,sphere,range:source.subarray(k,k+count),offset:-1});
    k+=count;v+=x.count;
  }
  const index=new T.BufferAttribute(visible,1).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',new T.BufferAttribute(p,3));
  g.setAttribute('normal',new T.BufferAttribute(n,3));
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setAttribute('detailUv26',new T.BufferAttribute(detail,2));
  g.setIndex(index);g.setDrawRange(0,0);g.computeBoundingSphere();
  const mesh=new T.Mesh(g,group[0].material);
  mesh.name='Campus finish · '+mesh.material.name;
  mesh.matrixAutoUpdate=mesh.matrixWorldAutoUpdate=mesh.frustumCulled=mesh.visible=false;
  // Retain source nodes for the existing architecture culler. Exclude their
  // original draws only after all attributes and ranges have been built.
  for(const node of group){
    node.layers.disableAll();
    node.userData.packed86=false;
  }
  // Reuse only the sphere shortlist. Keep checking every accepted node's
  // current parent chain, since district visibility can switch at a fixed
  // eye. Visit candidates in source order to preserve contiguous indices.
  const admitted=new Uint32Array(Math.ceil(entries.length/32));
  const candidates=new Uint32Array(admitted.length);
  function select(frustum,same){
    const planes=frustum.intersectsSphere===T.Frustum.prototype.intersectsSphere?frustum.planes:null;
    let used=0,start=Infinity,end=0;
    for(let page=0;page<admitted.length;page++){
      const first=page<<5;
      let mask=admitted[page];
      if(!same){
        const stop=Math.min(first+32,entries.length);
        let next=planes?candidates[page]:0;
        if(!planes)for(let i=first;i<stop;i++){
          if(frustum.intersectsSphere(entries[i].sphere))next|=1<<(i-first);
        }
        // Clear only nodes leaving the shortlist. Any rejected earlier
        // already have offset -1, so inactive entries need no traversal.
        for(let lost=mask&~next;lost;lost&=lost-1){
          const entry=entries[first+31-Math.clz32(lost&-lost)];
          if(entry.offset>=0){
            entry.node.userData.packed86=false;
            entry.offset=-1;
          }
        }
        mask=admitted[page]=next;
      }
      for(;mask;mask&=mask-1){
        const entry=entries[first+31-Math.clz32(mask&-mask)];
        let parent=entry.node;
        while(parent&&parent.visible)parent=parent.parent;
        if(parent){
          if(entry.offset>=0){
            entry.node.userData.packed86=false;
            entry.offset=-1;
          }
          continue;
        }
        if(entry.offset<0)entry.node.userData.packed86=true;
        if(entry.offset!==used){
          entry.offset=used;
          visible.set(entry.range,used);start=Math.min(start,used);end=used+entry.range.length;
        }
        used+=entry.range.length;
      }
    }
    mesh.visible=used!==0;
    g.setDrawRange(0,used);
    if(end>start)dirtyRange94(index,start,end-start);
  }
  return {mesh,select,bounds,candidates};
}

export function campusBatches(model){
  const byFinish=new Map(),packs=[];
  model.traverse(node=>{
    if(!eligible(node))return;
    let row=byFinish.get(node.material);
    if(!row)byFinish.set(node.material,row=[]);
    row.push(node);
  });
  for(const list of byFinish.values()){
    let chunk=[],v=0,n=0;
    for(const node of list){
      const geo=node.geometry,size=geo.attributes.position.count;
      if(v+size>65534){
        if(chunk.length>=3)packs.push(pack(chunk,v,n));
        chunk=[];v=0;n=0;
      }
      chunk.push(node);v+=size;n+=geo.index?.count??size;
    }
    if(chunk.length>=3)packs.push(pack(chunk,v,n));
  }
  const layers=new T.Group();
  layers.name='Campus opaque finishes';
  model.add(layers);
  // The packed positions are already world-space. Only draw ranges and
  // indices change. Let parkTransforms113 recognise this immutable group.
  if(!model.matrixAutoUpdate&&!model.matrixWorldAutoUpdate){
    layers.updateMatrixWorld(true);
    layers.matrixAutoUpdate=layers.matrixWorldAutoUpdate=false;
  }
  for(const {mesh} of packs)layers.add(mesh);
  const previous=new T.Frustum(),query=facadeCells(packs);
  let valid=false;
  return frustum=>{
    let same=false;
    if(frustum.intersectsSphere===T.Frustum.prototype.intersectsSphere){
      let i=0;
      if(valid)while(i<6&&previous.planes[i].equals(frustum.planes[i]))i++;
      same=i===6;
      if(!same){previous.copy(frustum);query(frustum.planes);}
      valid=true;
    }else valid=false;
    for(let i=0;i<packs.length;i++)packs[i].select(frustum,same);
  };
}

// The outdoor furnishings are fixed unit cubes, grouped by colour. A single
// batch spans several buildings. Keep one immutable CPU source and one GPU
// attribute per batch, retaining the source order and the original sort sphere.
// Only layer-zero boxes created in furnish() participate, never room geometry,
// picking meshes, animated objects or objects shared by a mirror pass.
export function exteriorBoxes121(){
  const cache=new WeakMap(),last=new T.Frustum(),identity=new T.Matrix4();
  let revision=0;
  function create(mesh){
    const attr=mesh.instanceMatrix,boxes=[],cells=[];
    const temp=new T.Matrix4();
    if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
    for(let i=0;i<attr.count;i++){
      temp.fromArray(attr.array,i*16);
      const box=mesh.geometry.boundingBox.clone().applyMatrix4(temp).expandByScalar(.05);
      boxes.push(box);
      if(!(i%16))cells.push(box.clone());
      else cells[i>>>4].union(box);
    }
    if(!mesh.boundingSphere)mesh.computeBoundingSphere();
    const row={attr,boxes,cells,rev:0,source:attr.array.slice(),
      slots:Int32Array.from({length:attr.count},(_,i)=>i)};
    cache.set(mesh,row);
    return row;
  }
  function select(mesh,row,frustum){
    const {boxes,cells,source,slots,attr}=row;
    let kept=0,lo=boxes.length,hi=0;
    for(let c=0;c<cells.length;c++){
      if(frustum&&!frustum.intersectsBox(cells[c]))continue;
      const stop=Math.min((c+1)*16,boxes.length);
      for(let i=c*16;i<stop;i++){
        if(frustum&&!frustum.intersectsBox(boxes[i]))continue;
        if(slots[kept]!==i){
          slots[kept]=i;lo=Math.min(lo,kept);hi=kept+1;
          for(let j=0;j<16;j++)attr.array[kept*16+j]=source[i*16+j];
        }
        kept++;
      }
    }
    if(hi>lo)dirtyRange94(attr,lo*16,(hi-lo)*16);
    mesh.visible=kept>0;
    mesh.count=kept;
    row.rev=frustum?revision:0;
  }
  function sameLens(frustum){
    for(let i=0;i<6;i++)if(!last.planes[i].equals(frustum.planes[i]))return false;
    return true;
  }
  return (group,frustum)=>{
    if(frustum&&(!revision||!sameLens(frustum))){
      revision++;
      last.copy(frustum);
    }
    for(const mesh of group.children){
      if(!mesh.userData.fixedBoxes121)continue;
      const row=cache.get(mesh)||create(mesh);
      if(!frustum||mesh.layers.mask!==1||!mesh.matrixWorld.equals(identity)){
        if(row.rev)select(mesh,row,null);
      }else if(row.rev!==revision)select(mesh,row,frustum);
    }
  };
}
