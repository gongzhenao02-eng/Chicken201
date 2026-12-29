// Check the delivered vertex buffers, including duplicate vertices at
// sharp normals. A hole in a stainless surface leaks the sky at close range.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const root=resolve(process.argv[2]||'dku-online/native');

function read(file,name){
  const bytes=readFileSync(resolve(root,file));
  const raw=bytes[0]===31?gunzipSync(bytes):bytes;
  const end=20+raw.readUInt32LE(12);
  const doc=JSON.parse(raw.toString('utf8',20,end));
  const node=doc.nodes.find(n=>n.name===name);
  assert(node,name);
  function array(id){
    const a=doc.accessors[id];
    const v=doc.bufferViews[a.bufferView];
    const offset=raw.byteOffset+end+8+(v.byteOffset||0)+(a.byteOffset||0);
    const ArrayType={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType];
    assert(ArrayType&&!v.byteStride);
    return new ArrayType(raw.buffer,offset,a.count*{SCALAR:1,VEC3:3,VEC2:2}[a.type]);
  }
  return doc.meshes[node.mesh].primitives.map(({attributes,indices})=>({
    p:array(attributes.POSITION),n:array(attributes.NORMAL),idx:array(indices),
    uv:attributes.TEXCOORD_0==null?null:array(attributes.TEXCOORD_0),
    scale:node.scale||[1,1,1],base:node.translation||[0,0,0],
  }));
}
const minus=(a,b)=>a.map((x,i)=>x-b[i]);
function mesh(parts,gate){
  const points=[],keys=new Map(),edges=new Map();
  let faces=0,boundary=0;
  for(const {p,n,idx,uv,base,scale} of parts){
    assert.equal(p.length,n.length);
    assert.equal(idx.length%3,0);
    const ids=[];
    for(let k=0;k<p.length;k+=3){
      const xyz=base.map((v,i)=>v+scale[i]*p[k+i]);
      assert(xyz.every(Number.isFinite));
      const key=xyz.map(v=>Math.round(v*1e5)).join(',');
      if(!keys.has(key)){keys.set(key,points.length);points.push(xyz);}
      ids.push(keys.get(key));
    }
    if(gate){
      const bands=new Set();
      for(let j=0;j<uv.length;j+=2)bands.add(Math.round(10*uv[j]));
      for(const flank of [1,2,3,4])assert(bands.has(flank));
    }
    function edge(i,j){
      assert.notEqual(i,j);
      const key=Math.min(i,j)*0x100000+Math.max(i,j);
      if(!edges.has(key))edges.set(key,{i,j,count:0,balance:0});
      const e=edges.get(key);
      e.count++;
      e.balance+=i<j?1:-1;
    }
    for(let k=0;k<idx.length;k+=3){
      const i=idx[k],j=idx[k+1],l=idx[k+2];
      const a=ids[i],b=ids[j],c=ids[l];
      const [x,y,z]=minus(points[b],points[a]);
      const [u,v,w]=minus(points[c],points[a]);
      const normal=[y*w-z*v,z*u-x*w,x*v-y*u];
      const cosine=normal.reduce((sum,q,m)=>sum+q*(n[3*i+m]+n[3*j+m]+n[3*l+m]),0);
      assert(cosine>0,'zero area or inverted face at triangle '+faces);
      edge(a,b);edge(b,c);edge(c,a);faces++;
    }
  }
  for(const {count,i,j,balance} of edges.values()){
    if(count===1&&gate){
      assert(Math.max(points[i][1],points[j][1])<.82,'open seam above the podium');
      boundary++;
    }else{
      assert.equal(count,2,'non-manifold edge');
      assert.equal(balance,0,'inconsistent winding');
    }
  }
  const width=points.map(p=>p[0]);
  const span=Math.max(...width)-Math.min(...width);
  if(gate)assert(span>7.67&&span<7.71&&boundary>0);
  else assert(span>22.77&&span<22.82);
  return {faces,edges:edges.size,boundary};
}
const gate=mesh(read('pack/landmarks.bin','Gate.Pleats'),true);
const relief=mesh(read('../assets/dku-campus-geometry.glb',
  'DKU South Gate | raised stainless continents, Pacific-centred'),false);
console.log('Stainless shell and coastlines',gate,relief);
