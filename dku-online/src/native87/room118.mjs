// Public rooms and sports floors own immutable instance layouts. Only the
// renderer sees a compact prefix. Keep original attributes, VAOs, child
// hierarchy, shared textures, sort bounds and CPU instance order intact.
import * as T from 'three';
import {dirtyRange94} from './blocks85.mjs';

const layouts=new WeakMap(),identity=new T.Matrix4();
const block=16,turn=.08,move=.7,pad=.07;

function eligible(o){
  const {instanceMatrix:m,instanceColor:c,geometry:g,material:s}=o;
  return o.isInstancedMesh&&o.count>0&&o.count===m.count&&m.count===c?.count&&
    m.itemSize===16&&c.itemSize===3&&m.array instanceof Float32Array&&
    c.array instanceof Float32Array&&!o.morphTexture&&s.isShaderMaterial&&
    (s.uniforms.labelCount||s.uniforms.level)&&
    (g.type==='BoxGeometry'&&g.parameters.width===1&&g.parameters.height===1&&g.parameters.depth===1||
     g.type==='SphereGeometry'&&g.parameters.radius===1||
     g.type==='CylinderGeometry'&&g.parameters.radiusTop===1&&g.parameters.radiusBottom===1&&g.parameters.height===1);
}
function create(o){
  const {instanceMatrix:m,instanceColor:c,geometry:g,count,material}=o;
  const source=m.array,rgb=c.array,radius=g.type==='BoxGeometry'?.5:1;
  // Three must compute its object culling and sort sphere over the original
  // layout. A floor with no visible boxes can still contain visible balls.
  if(!o.boundingSphere)o.computeBoundingSphere();
  const boxes=new Float32Array(count*6),blocks=new Float32Array(Math.ceil(count/block)*6);
  for(let i=0;i<count;i++){
    const first=i%block===0,k=Math.floor(i/block)*6;
    for(let j=0;j<3;j++){
      const n=i*16+j;
      // World extents of an arbitrarily rotated box (or the full local
      // cube around a ball). Include subpixel/Float32 transform clearance.
      const size=(Math.abs(source[n])+Math.abs(source[n+4])+Math.abs(source[n+8]))*radius;
      let lo=source[n+12]-size,hi=source[n+12]+size;
      // The public-room cutaway shader remaps role 1 to [0, .86]. Other
      // roles can disappear or clip, but never move beyond their own box.
      if(j===1&&material.uniforms.labelCount&&rgb[i*3]===1){
        lo=Math.min(lo,0);hi=Math.max(hi,.86);
      }
      const a=boxes[i*6+j]=lo-pad,b=boxes[i*6+j+3]=hi+pad;
      blocks[k+j]=first?a:Math.min(blocks[k+j],a);
      blocks[k+j+3]=first?b:Math.max(blocks[k+j+3],b);
    }
  }
  const slots=Int32Array.from({length:count},(_,i)=>i);
  return {o,m,c,g,count,material,vertex:material.vertexShader,source,rgb,boxes,blocks,slots,
    matrices:source.slice(),colors:rgb.slice(),kept:count,mv:m.version,cv:c.version,
    bytes:source.byteLength+rgb.byteLength+boxes.byteLength+blocks.byteLength+slots.byteLength};
}
function current(row){
  const {o,m,c,material}=row;
  return o.count===row.count&&o.geometry===row.g&&o.material===material&&
    material.vertexShader===row.vertex&&o.matrixWorld.equals(identity)&&
    o.instanceMatrix===m&&o.instanceColor===c&&m.version===row.mv&&c.version===row.cv&&
    m.array===row.source&&c.array===row.rgb;
}

// With O the old camera position, a point's signed distance to a plane can
// change by at most |deltaNormal| * |point-O| + |deltaDistanceAtO|. Cull
// beyond that envelope only. This lets a short pan reuse the exact packed
// attributes without another CPU scan or matrix/color upload.
function reusable(state,f){
  const {lens,origin}=state;
  if(!state.ready)return false;
  for(let i=0;i<6;i++){
    const a=lens.planes[i],b=f.planes[i];
    if(a.normal.distanceToSquared(b.normal)>turn*turn||
       Math.abs(a.distanceToPoint(origin)-b.distanceToPoint(origin))>move)return false;
  }
  return true;
}
function classify(planes,origin,b,k,mask){
  const x=b[k],y=b[k+1],z=b[k+2],X=b[k+3],Y=b[k+4],Z=b[k+5];
  const u=Math.max(origin.x-x,X-origin.x),v=Math.max(origin.y-y,Y-origin.y),w=Math.max(origin.z-z,Z-origin.z);
  const margin=move+turn*Math.sqrt(u*u+v*v+w*w);
  for(let bits=mask;bits;bits&=bits-1){
    const bit=bits&-bits,a=planes[31-Math.clz32(bit)],n=a.normal;
    if(n.x*(n.x>0?X:x)+n.y*(n.y>0?Y:y)+n.z*(n.z>0?Z:z)+a.constant< -margin)return -1;
    if(n.x*(n.x>0?x:X)+n.y*(n.y>0?y:Y)+n.z*(n.z>0?z:Z)+a.constant>=0)mask&=~bit;
  }
  return mask;
}
function select(row,planes,origin){
  const {count,boxes,blocks,slots,source,rgb,matrices,colors,m,c}=row;
  let kept=0,first=count,last=0;
  for(let j=0,start=0;start<count;start+=block,j+=6){
    const mask=classify(planes,origin,blocks,j,63);
    if(mask<0)continue;
    const end=Math.min(start+block,count);
    for(let i=start;i<end;i++){
      if(mask&&classify(planes,origin,boxes,i*6,mask)<0)continue;
      if(slots[kept]!==i){
        slots[kept]=i;first=Math.min(first,kept);last=kept+1;
        for(let a=0;a<16;a++)matrices[kept*16+a]=source[i*16+a];
        const d=kept*3,s=i*3;
        colors[d]=rgb[s];colors[d+1]=rgb[s+1];colors[d+2]=rgb[s+2];
      }
      kept++;
    }
  }
  row.kept=kept;
  if(last>first){
    // Merge with unconsumed requests if a render was skipped or failed.
    dirtyRange94(m,first*16,(last-first)*16);
    dirtyRange94(c,first*3,(last-first)*3);
    row.mv=m.version;row.cv=c.version;
  }
}
function attach(shell){
  const rows=[create(shell)];
  for(const child of shell.children)if(eligible(child))rows.push(create(child));
  const bytes=rows.reduce((total,r)=>total+r.bytes,0);
  const state={rows,lens:new T.Frustum(),origin:new T.Vector3(),ready:false,dispose};
  function dispose(){
    shell.removeEventListener('dispose',dispose);
    layouts.delete(shell);shell.userData.roomBytes-=bytes;
  }
  shell.addEventListener('dispose',dispose);
  shell.userData.roomBytes+=bytes;
  layouts.set(shell,state);
  return state;
}

export function drawRoom118(shell,cam,f,submit){
  let state=layouts.get(shell);
  if(!state){
    if(!eligible(shell)||!shell.userData.roomBytes||shell.count<256)return submit();
    state=attach(shell);
  }
  if(!state.rows.every(current)||f.intersectsBox!==T.Frustum.prototype.intersectsBox){
    // An edited layout or unexpected transform returns to normal rendering.
    // Restore all GPU slots since a previous submission may have used only
    // a compact prefix. The immutable CPU arrays are always in place here.
    for(const {m,c} of state.rows){
      dirtyRange94(m,0,m.array.length);dirtyRange94(c,0,c.array.length);
    }
    state.dispose();
    return submit();
  }
  if(!reusable(state,f)){
    state.lens.copy(f);state.origin.copy(cam.position);
    for(const row of state.rows)select(row,f.planes,state.origin);
    state.ready=true;
  }
  for(const r of state.rows){
    r.m.array=r.matrices;r.c.array=r.colors;r.o.count=r.kept;
  }
  try{return submit();}
  finally{
    for(const r of state.rows){
      r.m.array=r.source;r.c.array=r.rgb;r.o.count=r.count;
    }
  }
}
