import * as T from 'three';
import {step88,clipBounds88} from './region-codec88.mjs';

// Fixed survey meshes can span a whole stand, a long bend, or several wings.
// Only trim complete, invisible runs from the two ends of the original index
// stream. No sorting, buffer edits or extra uploads on a camera turn.
// Work with the same Float32 transform as the GPU. Three's drawRange is in
// indices and does not affect material assignment or the collision grid.
export const step=step88;
function clips(g,m){
  const data=g.userData.clipBounds88||clipBounds88(g.index.array,g.attributes.position.array);
  const boxes=new Array(data.length/6);
  for(let i=0;i<data.length;i+=6){
    const b=new T.Box3();
    b.min.fromArray(data,i);b.max.fromArray(data,i+3);
    boxes[i/6]=b.applyMatrix4(m).expandByScalar(.12);
  }
  delete g.userData.clipBounds88;
  return boxes;
}
function eligible(o){
  const g=o.geometry,p=g?.attributes?.position;
  return o.layers.mask===1&&g?.index?.count>=step*6&&g.groups.length===0&&
    p?.itemSize===3&&p.array instanceof Float32Array&&!p.isInterleavedBufferAttribute&&
    !o.material.transparent&&o.material.depthWrite;
}
function narrow(o,frustum,m,cache){
  const g=o.geometry;
  let row=cache.get(o);
  if(!row||!row.matrix.equals(m)){
    if(!row&&(g.drawRange.start||g.drawRange.count!==Infinity))return;
    row={matrix:m.clone(),boxes:clips(g,m)};cache.set(o,row);
    o.userData.trim86=row.boxes;
  }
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
    for(let i=0;i<rows.length;i++){
      const o=rows[i];
      if(!o.visible||o.count!==1||o.geometry.userData.waiting86||!eligible(o))continue;
      o.getMatrixAt(0,matrix);
      narrow(o,frustum,matrix,cache);
    }
  };
}
export function staticTrimmer(objects){
  const cache=new WeakMap(),rows=objects.filter(eligible);
  return frustum=>{
    for(const o of rows)if(o.visible)narrow(o,frustum,o.matrixWorld,cache);
  };
}
