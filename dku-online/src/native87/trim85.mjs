import * as T from 'three';
import {step88,clipBounds88} from './region-codec88.mjs';

// Fixed survey meshes can span a whole stand, a long bend, or several wings.
// Only trim complete, invisible runs from the two ends of the original index
// stream. No sorting, buffer edits or extra uploads on a camera turn.
// Work with the same Float32 transform as the GPU. Three's drawRange is in
// indices and does not affect material assignment or the collision grid.
export const step=step88;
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
  }
  const {data,boxes,matrix}=row;
  do{
    const end=Math.min(row.next+48,boxes.length);
    if(row.local)clipBounds88(g.index.array,g.attributes.position.array,data,row.next,end);
    for(let i=row.next;i<end;i++){
      const b=boxes[i]=new T.Box3();
      b.min.fromArray(data,6*i);b.max.fromArray(data,6*i+3);
      b.applyMatrix4(matrix).expandByScalar(.12);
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
function narrow(o,frustum,m,cache,deadline){
  const g=o.geometry;
  let row=cache.get(o);
  if(!row||!row.matrix.equals(m)){
    if(!row&&(g.drawRange.start||g.drawRange.count!==Infinity))return;
    if(row){
      g.setDrawRange(0,Infinity);
      delete o.userData.trim86;
    }
    row={matrix:m.clone(),ready:false};cache.set(o,row);
  }
  if(!row.ready&&!prepare(o,row,deadline))return;
  const boxes=row.boxes;
  let l=0,h=boxes.length;
  while(l<h&&!frustum.intersectsBox(boxes[l]))l++;
  while(h>l&&!frustum.intersectsBox(boxes[h-1]))h--;
  g.setDrawRange(l*step,Math.max(0,Math.min(h*step,g.index.count)-l*step));
}
export function surveyTrimmer(batches){
  const cache=new WeakMap(),matrix=new T.Matrix4(),rows=[];
  const shared=new Set(),seen=new Set();
  for(const o of Object.values(batches)){
    if(seen.has(o.geometry))shared.add(o.geometry);
    seen.add(o.geometry);
  }
  for(const o of Object.values(batches)){
    if(o.instanceMatrix.count===1&&o.material.name==='Relief'&&(o.geometry.userData.waiting86||eligible(o))&&
      !shared.has(o.geometry)&&o.geometry.boundingSphere?.radius>6)rows.push(o);
  }
  return frustum=>{
    const deadline=performance.now()+.85;
    for(let i=0;i<rows.length;i++){
      const o=rows[i];
      if(!o.visible||o.count!==1||o.geometry.userData.waiting86||!eligible(o))continue;
      o.getMatrixAt(0,matrix);
      narrow(o,frustum,matrix,cache,deadline);
    }
  };
}
export function staticTrimmer(objects){
  const cache=new WeakMap(),rows=objects.filter(eligible);
  return frustum=>{
    const deadline=performance.now()+.85;
    for(const o of rows)if(o.visible)narrow(o,frustum,o.matrixWorld,cache,deadline);
  };
}
