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

function pack(group,vertices,indices){
  const g=new T.BufferGeometry();
  const p=new Float32Array(3*vertices),n=new Float32Array(3*vertices);
  const uv=new Float32Array(2*vertices),detail=new Float32Array(2*vertices);
  const source=new Uint16Array(indices),visible=new Uint16Array(indices),entries=[];
  let v=0,k=0;
  for(const node of group){
    const geo=node.geometry,a=geo.attributes,x=a.position,normal=a.normal;
    const m=node.matrixWorld.elements,scale=Math.fround(m[0]);
    const count=geo.index?geo.index.count:x.count;
    if(!geo.boundingSphere)geo.computeBoundingSphere();
    const sphere=geo.boundingSphere.clone().applyMatrix4(node.matrixWorld);
    for(let i=0;i<x.count;i++){
      const b=3*(i+v),c=2*(i+v);
      // Reproduce the source uniform's float32 scale and translation. Normals
      // need no inverse transpose because the accepted scale is uniform.
      p[b]=x.getX(i)*scale+Math.fround(m[12]);
      p[b+1]=x.getY(i)*scale+Math.fround(m[13]);
      p[b+2]=x.getZ(i)*scale+Math.fround(m[14]);
      n[b]=normal.getX(i)*scale;n[b+1]=normal.getY(i)*scale;n[b+2]=normal.getZ(i)*scale;
      if(a.uv){uv[c]=a.uv.getX(i);uv[c+1]=a.uv.getY(i);}
      if(a.detailUv26){detail[c]=a.detailUv26.getX(i);detail[c+1]=a.detailUv26.getY(i);}
    }
    for(let i=0;i<count;i++)source[k+i]=v+(geo.index?geo.index.getX(i):i);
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
  function select(frustum){
    let used=0,start=Infinity,end=0;
    for(let i=0;i<entries.length;i++){
      const entry=entries[i],node=entry.node;
      node.userData.packed86=false;
      if(!node.visible||!frustum.intersectsSphere(entry.sphere)){entry.offset=-1;continue;}
      let parent=node.parent;
      while(parent&&parent.visible)parent=parent.parent;
      if(parent){entry.offset=-1;continue;}
      // Only use a wall as an occluder when its source indices actually made this pass.
      node.userData.packed86=true;
      if(entry.offset!==used){
        entry.offset=used;
        visible.set(entry.range,used);start=Math.min(start,used);end=used+entry.range.length;
      }
      used+=entry.range.length;
    }
    mesh.visible=used!==0;
    g.setDrawRange(0,used);
    if(end>start)dirtyRange94(index,start,end-start);
  }
  return {mesh,select};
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
  for(const {mesh} of packs)layers.add(mesh);
  model.add(layers);
  return frustum=>{for(let i=0;i<packs.length;i++)packs[i].select(frustum)};
}
