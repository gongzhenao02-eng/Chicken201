// Region records are slices of the same GLB, not replacement LODs. Store the
// node order and local bounds up front so all scene and placement IDs survive
// streaming, including the objects with off-centre pivots.
import * as T from 'three';
import {art} from './public-assets.mjs';

const pause=ms=>new Promise(done=>setTimeout(done,ms));
function distance(g,x,z){
  const [l,b,r,t]=g.bounds;
  return Math.max(0,l-x,x-r)**2+Math.max(0,b-z,z-t)**2;
}
async function getBytes(c){
  const response=await art('pack/'+c.file);
  if(!response.ok)throw Error(c.file+' unavailable');
  const buf=await response.arrayBuffer();
  if(buf.byteLength!==c.bytes)throw Error('Incomplete region '+c.file);
  if(globalThis.crypto?.subtle){
    const hash=await crypto.subtle.digest('SHA-256',buf);
    const hex=Array.from(new Uint8Array(hash),a=>a.toString(16).padStart(2,'0')).join('');
    if(hex!==c.sha256)throw Error('Region revision mismatch '+c.file);
  }
  return buf;
}
export async function campusLibrary(data,point){
  const file=await art('pack/iris86.json');
  if(!file.ok)throw Error('Missing region index');
  const m=await file.json(),source=data.assets['iris.bin'];
  if(m.version!==1||m.sha256!==source.sha256||m.length!==source.bytes)throw Error('Campus regions do not match this version');
  const pages=m.chunks.map((chunk,id)=>({...chunk,id,records:[],state:0,urgent:false}));
  const shared=await getBytes(pages[0]);
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(shared,20,m.header-28)));
  if(doc.nodes.length!==m.nodes.length||doc.bufferViews.length!==m.slots.length)throw Error('Mismatch in campus node table');
  const children=[];
  function attach(entry,bytes){
    const {geometry:g,primitive:p,page}=entry;
    function bind(key,arrayType,size,norm=false){
      const a=doc.accessors[key],id=a.bufferView,v=doc.bufferViews[id],slot=m.slots[id];
      if(slot[0]!==0&&slot[0]!==page.id||v.byteLength!==a.count*size*arrayType.BYTES_PER_ELEMENT)
        throw Error('Invalid region attribute '+id);
      return new T.BufferAttribute(new arrayType(slot[0]?bytes:shared,slot[1],a.count*size),size,norm);
    }
    g.setAttribute('position',bind(p.attributes.POSITION,Float32Array,3));
    g.setAttribute('color',bind(p.attributes.COLOR_0,Uint8Array,4,true));
    if(p.attributes.TEXCOORD_0!==undefined)g.setAttribute('uv',bind(p.attributes.TEXCOORD_0,Float32Array,2));
    const indices=bind(p.indices,Uint16Array,1);
    // The six low nets are part of two fence prototypes. Filter the immutable
    // stream once after verification, leaving light poles and perimeter intact.
    if(entry.name==='fw44Sport'||entry.name==='farfw44Sport'){
      const xyz=g.attributes.position.array,inside=new Uint8Array(xyz.length/3);
      for(let k=0;k<inside.length;k++){
        const x=xyz[3*k],z=xyz[3*k+2];
        inside[k]=+(Math.abs(Math.abs(.9794*x-.2018*z)-6.916)<.7 && Math.abs(.174*x+.9845*z)<15);
      }
      const old=indices.array,kept=new Uint16Array(old.length);let n=0;
      for(let k=0;k<old.length;k+=3){
        const a=old[k],b=old[k+1],c=old[k+2];
        if(inside[a]&&inside[b]&&inside[c])continue;
        kept[n++]=a;kept[n++]=b;kept[n++]=c;
      }
      if(n!==(entry.name==='fw44Sport'?3766:3494)*3)throw Error('Unexpected court geometry');
      g.setIndex(new T.BufferAttribute(kept.subarray(0,n),1));
    }else g.setIndex(indices);
    g.userData.waiting86=0;
  }
  for(const [i,node] of doc.nodes.entries()){
    const page=pages[m.nodes[i]],g=new T.BufferGeometry(),p=doc.meshes[node.mesh].primitives[0];
    const a=doc.accessors[p.attributes.POSITION];
    g.boundingBox=new T.Box3(new T.Vector3().fromArray(a.min),new T.Vector3().fromArray(a.max));
    const entry={geometry:g,name:node.name,page,primitive:p};
    children.push(entry);
    if(page.id===0)attach(entry,shared);
    else{g.userData.waiting86=page.id;page.records.push(entry);}
  }
  const zones=pages.slice(1);
  let [x,z]=point,remaining=zones.length,workers=0,disposed=false,background=false,error=null;
  let resolve,cut=null,batches=null;
  const complete=new Promise(done=>{resolve=done});
  // Two concurrent responses at most. Explicit travel can jump the queue,
  // even while offline staging is working through distant map regions.
  const width=navigator.connection?.saveData?1:2;
  async function work(p){
    p.state=1;workers++;
    try{
      let buf;
      try{buf=await getBytes(p)}catch{
        await pause(150);
        if(disposed)return;
        buf=await getBytes(p);
      }
      // Leave background decompression and index compaction away from
      // pointer events. Never delay work that is needed by this camera.
      if(background&&!p.urgent&&globalThis.requestIdleCallback)
        await new Promise(done=>requestIdleCallback(done,{timeout:60}));
      if(disposed)return;
      for(const entry of p.records)attach(entry,buf);
      if(cut)cut(p.records.map(e=>batches[e.name]));
      p.state=2;remaining--;
      if(!remaining)resolve(true);
    }catch(e){error=p.error=e;p.state=3;resolve(false);}
    finally{
      if(background&&!p.urgent&&!disposed)await pause(20);
      workers--;pump();
    }
  }
  function pump(){
    if(disposed)return;
    while(workers<width){
      let best=null,value=Infinity;
      for(const p of zones){
        if(p.state||(!p.urgent&&!background))continue;
        const score=distance(p,x,z)-(p.urgent?1e8:0);
        if(score<value){value=score;best=p;}
      }
      // Reserve the second slot for a turn or a map jump instead of
      // letting two far-away requests delay the new point of interest.
      if(!best||(!best.urgent&&workers))break;
      work(best);
    }
  }
  function nearby(u,v,radius=125){
    x=u;z=v;
    for(const p of zones)if(p.state===0)p.urgent=distance(p,x,z)<=radius**2;
    pump();
  }
  // Start with common objects and a small guaranteed area around the saved
  // player position. The actual frustum promotes any additional visible zone.
  const nearbyFirst=zones.filter(p=>distance(p,x,z)<125**2);
  for(let i=0;i<nearbyFirst.length;i+=width){
    await Promise.all(nearbyFirst.slice(i,i+width).map(work));
    if(error)throw error;
  }
  const stream={
    complete,
    bind(groups,compact){
      batches=groups;cut=compact;
      for(const p of zones)for(const entry of p.records){
        const mesh=batches[entry.name];
        if(!mesh||mesh.instanceMatrix.count!==1)throw Error('Region layout changed '+entry.name);
      }
    },
    nearby,
    visible(active,eye){
      if(!remaining||disposed)return true;
      x=eye.x;z=eye.z;
      let ready=true;
      for(let i=0;i<active.length;i++){
        const o=active[i],id=o.geometry.userData.waiting86;
        if(id){if(pages[id].error)throw pages[id].error;pages[id].urgent=true;ready=false;}
      }
      if(!ready)pump();
      return ready;
    },
    start(){if(!background){background=true;pump();}return complete;},
    dispose(){disposed=true;resolve(false);}
  };
  return {children,stream};
}
