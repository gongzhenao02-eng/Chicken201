import * as T from 'three';
import {step88,clipBounds88} from './region-codec88.mjs';

// Fixed survey meshes can span a whole stand, a long bend, or several wings.
// Only trim complete, invisible runs from the two ends of the original index
// stream. No sorting, buffer edits or extra uploads on a camera turn.
// Work with the same Float32 transform as the GPU. Three's drawRange is in
// indices and does not affect material assignment or the collision grid.
export const step=step88;
// Keep the exact positive-corner order from Frustum.intersectsBox, without
// constructing and reading back a temporary vector for each tested plane.
function intersects(planes,box){
  const a=box.min,b=box.max;
  for(let i=0;i<6;i++){
    const p=planes[i],n=p.normal;
    if(n.x*(n.x>0?b.x:a.x)+n.y*(n.y>0?b.y:a.y)+n.z*(n.z>0?b.z:a.z)+p.constant<0)return false;
  }
  return true;
}

// The frustum object is mutated in place. A stamp is valid only for the
// exact six planes last submitted to this trimmer. An entry that disappeared
// from the active list and returns under a new lens must be tested anew.
function lensStamp(){
  const previous=new T.Frustum();
  let revision=0;
  return f=>{
    if(f.intersectsBox!==T.Frustum.prototype.intersectsBox)return 0;
    if(revision){
      let i=0;
      while(i<6&&previous.planes[i].equals(f.planes[i]))i++;
      if(i===6)return revision;
    }
    previous.copy(f);
    return ++revision;
  };
}
// Three tests eight corners for a general transform. For the campus'
// affine poses each axis has just two extrema. Keep the order of the
// three products and translation identical to Vector3.applyMatrix4.
function worldBox(data,i,m){
  const box=new T.Box3(),a=box.min,b=box.max;
  const x=data[i],y=data[i+1],z=data[i+2],X=data[i+3],Y=data[i+4],Z=data[i+5];
  const e=m.elements;
  if(e[3]||e[7]||e[11]||e[15]!==1||x>X||y>Y||z>Z){
    a.set(x,y,z);b.set(X,Y,Z);
    return box.applyMatrix4(m).expandByScalar(.12);
  }
  for(let j=0;j<3;j++){
    const p=e[j],q=e[j+4],r=e[j+8],t=e[j+12];
    a.setComponent(j,p*(p<0?X:x)+q*(q<0?Y:y)+r*(r<0?Z:z)+t-.12);
    b.setComponent(j,p*(p<0?x:X)+q*(q<0?y:Y)+r*(r<0?z:Z)+t+.12);
  }
  return box;
}

// A matrix or the first visit can invalidate thousands of run boxes.
// Build in tiles. The old draw range and occluders must not leak across
// transforms, and incomplete work is never used to exclude triangles.
function prepare(o,row,deadline){
  const g=o.geometry;
  if(performance.now()>=deadline)return false;
  if(!row.data){
    const n=Math.ceil(g.index.count/step);
    row.local=!g.userData.clipBounds88;
    row.data=g.userData.clipBounds88||new Float32Array(6*n);
    delete g.userData.clipBounds88;
    row.boxes=new Array(n);row.next=0;
    // One enclosing box per 16 consecutive runs. Build them in the same
    // slices as the run boxes, never in a large pass at publication time.
    row.blocks=n>=32?[]:null;
  }
  const {data,boxes,blocks,matrix}=row;
  do{
    const end=Math.min(row.next+48,boxes.length);
    if(row.local)clipBounds88(g.index.array,g.attributes.position.array,data,row.next,end);
    for(let i=row.next;i<end;i++){
      const b=boxes[i]=worldBox(data,6*i,matrix);
      if(blocks){
        if(i%16===0)blocks.push(b.clone());
        else blocks[i>>>4].union(b);
      }
    }
    row.next=end;
  }while(row.next<boxes.length&&performance.now()<deadline);
  if(row.next<boxes.length)return false;
  row.ready=true;row.data=null;
  o.userData.trim86=boxes;
  return true;
}
function eligible(o){
  const g=o.geometry,p=g?.attributes?.position;
  return o.layers.mask===1&&g?.index?.count>=step*6&&g.groups.length===0&&
    p?.itemSize===3&&p.array instanceof Float32Array&&!p.isInterleavedBufferAttribute&&
    !o.material.transparent&&o.material.depthWrite;
}
function narrow(o,frustum,m,cache,deadline,view,row){
  const g=o.geometry;
  if(!row||row.geometry!==g||row.index!==g.index||!row.matrix.equals(m)){
    if(!row&&(g.drawRange.start||g.drawRange.count!==Infinity))return;
    if(row){
      g.setDrawRange(0,Infinity);
      delete o.userData.trim86;
    }
    row={matrix:m.clone(),ready:false,geometry:g,index:g.index};cache.set(o,row);
  }
  if(!row.ready&&!prepare(o,row,deadline))return;
  if(view&&row.view===view){
    g.setDrawRange(row.start,row.count);
    return;
  }
  const {boxes,blocks}=row;
  let l=0,h=boxes.length;
  if(view){
    const planes=frustum.planes;
    if(blocks){
      let left=0,right=blocks.length;
      while(left<right&&!intersects(planes,blocks[left]))left++;
      while(right>left&&!intersects(planes,blocks[right-1]))right--;
      l=left*16;h=Math.min(h,right*16);
    }
    while(l<h&&!intersects(planes,boxes[l]))l++;
    // An intersecting union may still contain no visible run. An empty
    // range must retain the same start as a full forward scan.
    if(l>=h)l=h=boxes.length;
    while(h>l&&!intersects(planes,boxes[h-1]))h--;
  }else{
    while(l<h&&!frustum.intersectsBox(boxes[l]))l++;
    while(h>l&&!frustum.intersectsBox(boxes[h-1]))h--;
  }
  row.view=view;row.start=l*step;row.count=Math.max(0,Math.min(h*step,g.index.count)-row.start);
  g.setDrawRange(row.start,row.count);
}
export function surveyTrimmer(batches,active){
  // Iris already compacts the visible batches each frame. Keep the full
  // list as a fallback for tools and standalone callers without that list.
  // null is an eligible row awaiting geometry. undefined is not a candidate.
  const cache=new WeakMap(),matrix=new T.Matrix4(),rows=[];
  const shared=new Set(),seen=new Set();
  for(const o of Object.values(batches)){
    if(seen.has(o.geometry))shared.add(o.geometry);
    seen.add(o.geometry);
  }
  for(const o of Object.values(batches)){
    if(o.instanceMatrix.count===1&&o.material.name==='Relief'&&(o.geometry.userData.waiting86||eligible(o))&&
      !shared.has(o.geometry)&&o.geometry.boundingSphere?.radius>6){
      cache.set(o,null);
      if(!active)rows.push(o);
    }
  }
  const stamp=lensStamp(),empty=[];
  let candidates=0,hidden=0;
  function trim(frustum){
    const deadline=performance.now()+.85,view=stamp(frustum);
    const list=active||rows;
    candidates=0;
    for(let i=0;i<list.length;i++){
      const o=list[i];
      const row=cache.get(o);
      if(row===undefined)continue;
      if(!o.visible||o.count!==1||o.geometry.userData.waiting86||!eligible(o))continue;
      o.getMatrixAt(0,matrix);
      narrow(o,frustum,matrix,cache,deadline,view,row);
      if(o.geometry.drawRange.count===0)empty[candidates++]=o;
    }
  }
  // r180 still projects, sorts and binds a zero-length draw. Only bypass
  // this work for completely trimmed survey leaves on the main pass.
  // Recheck the range and visibility *after* occlusion. Neither the
  // reflection lists nor the next view should inherit a hidden leaf.
  trim.suspendEmpty=()=>{
    for(let i=0;i<candidates;i++){
      const o=empty[i];
      if(o.visible&&o.count===1&&!o.children.length&&o.layers.mask===1&&
         o.geometry.drawRange.count===0&&o.onBeforeRender===T.Object3D.prototype.onBeforeRender&&
         o.onAfterRender===T.Object3D.prototype.onAfterRender){
        o.visible=false;
        empty[hidden++]=o;
      }
    }
    candidates=0;
    return hidden;
  };
  trim.restoreEmpty=()=>{
    while(hidden)empty[--hidden].visible=true;
  };
  return trim;
}
export function staticTrimmer(objects){
  const cache=new WeakMap(),rows=objects.filter(eligible);
  const stamp=lensStamp();
  // A caller that already gathers visible static meshes can pass their
  // ordered subset. Snapshot eligibility at installation as before.
  const trim=(frustum,visible=rows,count=visible.length)=>{
    const deadline=performance.now()+.85,view=stamp(frustum);
    for(let i=0;i<count;i++){
      const o=visible[i];
      if(o.visible)narrow(o,frustum,o.matrixWorld,cache,deadline,view,cache.get(o));
    }
  };
  trim.accepts=eligible;
  return trim;
}
