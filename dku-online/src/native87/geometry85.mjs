// The shared Web/Godot plant and prop library is an uncompressed, flat GLB.
// Map attributes directly over its BIN chunk. GLTFLoader remains the fallback
// for other layouts. Never use this path for animated or authored scene graphs.
import * as T from 'three';
import {yieldRegion88} from './region-codec88.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.js';

const layouts={
  POSITION:['position','VEC3',3,5126,Float32Array],
  TEXCOORD_0:['uv','VEC2',2,5126,Float32Array],
  COLOR_0:['color','VEC4',4,5121,Uint8Array],
  indices:['index','SCALAR',1,5123,Uint16Array]
};
const requireFlat=condition=>{if(!condition)throw new Error('Not a flat DKU mesh library')};
function flat(buffer){
  const v=new DataView(buffer),word=i=>v.getUint32(i,true);
  requireFlat(word(0)===0x46546c67&&word(4)===2&&word(8)===v.byteLength&&word(16)===0x4e4f534a);
  const n=word(12),bin=28+n;
  requireFlat(word(bin-4)===0x004e4942&&word(bin-8)+bin===v.byteLength);
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
  const {nodes,meshes,buffers,bufferViews,accessors}=doc;
  requireFlat(!doc.extensionsUsed&&!doc.materials&&!doc.animations&&buffers.length===1&&
    !buffers[0].uri&&buffers[0].byteLength===word(bin-8)&&nodes.length===meshes.length);
  const order=doc.scenes[doc.scene].nodes,seen=new Set(),children=[];
  requireFlat(order.length===nodes.length);
  function attribute(id,semantic){
    const [name,type,width,component,ArrayType]=layouts[semantic];
    const a=accessors[id],s=bufferViews[a.bufferView],offset=s.byteOffset??0;
    const count=a.count*width,normalized=semantic==='COLOR_0';
    requireFlat(!a.sparse&&!a.byteOffset&&a.type===type&&a.componentType===component&&
      !!a.normalized===normalized&&!s.byteStride&&s.buffer===0&&Number.isInteger(offset)&&offset>=0&&
      Number.isInteger(a.count)&&a.count>0&&count*ArrayType.BYTES_PER_ELEMENT===s.byteLength);
    return new T.BufferAttribute(new ArrayType(buffer,bin+offset,count),width,normalized);
  }
  for(const idx of order){
    const node=nodes[idx],mesh=meshes[node.mesh],p=mesh.primitives[0],attrs=p.attributes;
    requireFlat(Object.keys(node).length===2&&/^[a-zA-Z0-9_-]+$/.test(node.name)&&!seen.has(node.name)&&
      mesh.primitives.length===1&&(p.mode??4)===4&&!p.targets&&!p.extensions&&p.material===undefined&&
      attrs.POSITION!==undefined&&attrs.COLOR_0!==undefined);
    seen.add(node.name);
    const g=new T.BufferGeometry();
    for(const semantic of Object.keys(attrs)){
      requireFlat(semantic!=='indices'&&Object.hasOwn(layouts,semantic));
      g.setAttribute(layouts[semantic][0],attribute(attrs[semantic],semantic));
    }
    g.setIndex(attribute(p.indices,'indices'));
    const {position,color,uv}=g.attributes;
    requireFlat(g.index.count%3===0&&position.count===color.count&&(!uv||uv.count===position.count));
    // Reuse accessor bounds like GLTFLoader. computeBoundingSphere will refine
    // the radius in the caller using the exact same position stream.
    const a=accessors[attrs.POSITION];
    if(a.min&&a.max)g.boundingBox=new T.Box3(new T.Vector3().fromArray(a.min),new T.Vector3().fromArray(a.max));
    children.push({name:node.name,geometry:g});
  }
  return {children};
}

export async function readLibrary(buffer,expected){
  if(expected&&buffer.byteLength!==expected)throw Error('Truncated campus mesh library');
  try{return flat(buffer)}
  catch(e){
    console.warn('Using standard glTF path for campus library',e.message);
    return (await new GLTFLoader().parseAsync(buffer,'')).scene;
  }
}

// Match removeLegacyGroves before Three creates the obsolete meshes.
// The exporter emits extensions:{} even when a grove is completely static.
// Never skip an actual extension, camera, nested hierarchy or mixed root.
function plainNode(node){
  const ext=node?.extensions;
  return node&&node.camera===undefined&&node.skin===undefined&&
    (ext===undefined||ext!==null&&typeof ext==='object'&&!Array.isArray(ext)&&!Object.keys(ext).length);
}
function obsoleteGrove(doc,id){
  const root=doc.nodes[id];
  if(!plainNode(root)||!root.name?.endsWith('campus tree instances')||
     root.mesh!==undefined||!root.children?.length)return false;
  return root.children.every(index=>{
    const leaf=doc.nodes[index];
    if(!plainNode(leaf)||leaf.children)return false;
    const mesh=doc.meshes[leaf.mesh];
    return !mesh?.extensions&&mesh?.primitives?.length&&mesh.primitives.every(p=>
      !p.extensions&&(p.mode??4)===4&&/^canopy/i.test(doc.materials[p.material]?.name||''));
  });
}
export function skipRetiredGroves(parser){
  return {name:'DKU_static_groves',beforeRoot(){
    const doc=parser.json;
    if(!doc.nodes||!doc.scenes||!doc.meshes||!doc.materials||doc.skins?.length||doc.animations?.length)return;
    // Only filter scene references. Facade and district tables use source IDs.
    for(const scene of doc.scenes)if(scene.nodes)scene.nodes=scene.nodes.filter(id=>!obsoleteGrove(doc,id));
  }};
}

// These local, uncompressed GLBs already store GPU-ready typed arrays.
// GLTFLoader normally copies the BIN chunk and then slices it into thousands
// of individual ArrayBuffers. Keep Three's scene, material, animation, skin
// and association code, but let packed accessors borrow the verified input.
// Callers surrender this buffer. Never use a mutable shared asset cache here.
const component119={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const width119={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
function layout119(bytes){
  if(!(bytes instanceof ArrayBuffer)||bytes.byteLength<28)return;
  const data=new DataView(bytes),word=i=>data.getUint32(i,true);
  if(word(0)!==0x46546c67||word(4)!==2||word(8)!==bytes.byteLength||word(16)!==0x4e4f534a)return;
  const size=word(12),base=size+28;
  if(base>bytes.byteLength||base%4||word(base-4)!==0x004e4942||word(base-8)!==bytes.byteLength-base)return;
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,size)));
  const {buffers,bufferViews:views,accessors}=doc;
  if(buffers?.length!==1||buffers[0].type||buffers[0].uri!==undefined||buffers[0].byteLength!==bytes.byteLength-base||
    !Array.isArray(views)||!Array.isArray(accessors)||
    doc.extensionsUsed?.some(name=>name==='KHR_draco_mesh_compression'||name==='EXT_meshopt_compression'))return;
  const own=new Uint8Array(views.length),seen=new Uint8Array(views.length);
  let high=0;
  for(let i=0;i<views.length;i++){
    const v=views[i],offset=v.byteOffset??0,end=offset+v.byteLength;
    if(v.buffer!==0||v.extensions||v.byteStride||!Number.isSafeInteger(offset)||offset<0||
       !Number.isSafeInteger(v.byteLength)||v.byteLength<1||end>buffers[0].byteLength)return;
    // Several wardrobe entries reuse the same byte range under distinct
    // view IDs. Preserve independent writable storage for those aliases.
    if(offset<high)own[i]=1;
    high=Math.max(end,high);
  }
  for(const a of accessors){
    const v=views[a.bufferView],size=width119[a.type],type=component119[a.componentType];
    // The uncompressed shoreline and district packs use unsigned
    // 32-bit indices. Preserve Three's fallback for non-index layouts.
    if(a.componentType===5125&&(a.type!=='SCALAR'||a.normalized))return;
    // The shoreline exporter keeps eight larger source views. The accessor
    // owns exactly count*size values, never the unused tail beyond them.
    if(!v||!Number.isInteger(a.bufferView)||seen[a.bufferView]||!type||!size||a.byteOffset||a.sparse||a.extensions||
      !Number.isSafeInteger(a.count)||a.count<1||a.count*size*type.BYTES_PER_ELEMENT>v.byteLength||
      (v.byteOffset??0)%type.BYTES_PER_ELEMENT)return;
    seen[a.bufferView]=1;
  }
  return {doc,base,views,accessors,own};
}
// Three creates the whole scene in one chain of microtasks. Let the browser
// service input, painting and streaming between groups of independent roots.
// Leave nested nodes, skeletons, animated models and image loads to Three.
function stageRoots119(parser){
  const {scenes,nodes,skins,animations,images}=parser.json;
  if(!parser.plugins.DKU_static_groves||scenes?.length!==1||!nodes||
     !(scenes[0].nodes?.length>128)||skins?.length||animations?.length||images?.length)return;
  const roots=new Set(scenes[0].nodes);
  // A child waiting on the next group would deadlock a malformed graph.
  if(nodes.some(node=>node.children?.some(id=>roots.has(id))))return;
  let batch=[],deadline=0,gate;
  async function resume(){
    if(performance.now()<deadline)return;
    await yieldRegion88();
    deadline=performance.now()+5;
  }
  return id=>{
    if(!roots.has(id))return;
    if(!gate)gate=resume();
    if(batch.length===12){
      gate=Promise.all(batch).then(resume);
      batch=[];
    }
    const next=gate.then(()=>parser.loadNode(id));
    batch.push(next);
    return next;
  };
}

// The cast libraries have one shared skeleton and hundreds of separate
// outfits. Do not gate nodes (joints and animation tracks can depend on
// them). Only the independent mesh loads, including Three's skin weight
// normalization, can wait for the previous group to finish.
function stageSkins118(parser){
  const {skins,images,meshes,buffers,extensionsUsed}=parser.json;
  if(skins?.length!==1||images?.length||extensionsUsed?.length||
     buffers[0].byteLength<4*1024*1024||!(meshes?.length>=48)||
     !meshes.every(m=>m.isSkinnedMesh))return;
  let gate,batch=[],deadline=0,groups=0,failed=false;
  async function resume(){
    // Background tabs may throttle timers for seconds. In that case or if
    // task scheduling is unavailable, keep loading with Three's usual queue.
    if(failed||globalThis.document?.hidden)return;
    // Bound the work even if the timer has coarse resolution.
    if(performance.now()<deadline&&++groups<10)return;
    try{await yieldRegion88();}
    catch{failed=true;return;}
    groups=0;
    const fastQueue=globalThis.scheduler?.postTask||globalThis.MessageChannel;
    deadline=performance.now()+(fastQueue?3.5:9);
  }
  return id=>{
    if(!gate)gate=resume();
    else if(batch.length===4){
      gate=Promise.all(batch).then(resume);
      batch=[];
    }
    const next=gate.then(()=>parser.loadMesh(id));
    batch.push(next);
    return next;
  };
}

export async function parseCampus119(loader,bytes){
  const plan=layout119(bytes);
  if(!plan||!loader.register||!loader.unregister)return loader.parseAsync(bytes,'');
  const {doc,base,views,accessors,own}=plan;
  const plugin=parser=>({
    name:'DKU_packed_accessors',
    beforeRoot(){
      this.loadNode=stageRoots119(parser);
      this.loadMesh=stageSkins118(parser);
      // Keep buffer and bufferView dependencies available to image loaders
      // and callers which inspect the parser after the initial scene.
      parser.extensions.KHR_binary_glTF={get body(){return bytes.slice(base);}};
      parser.loadAccessor=i=>{
        const a=accessors[i],id=a.bufferView,v=views[id],size=width119[a.type],Type=component119[a.componentType];
        const data=new Type(bytes,base+(v.byteOffset??0),a.count*size);
        return Promise.resolve(new T.BufferAttribute(own[id]?data.slice():data,size,a.normalized===true));
      };
    },
    loadBufferView(i){
      const v=views[i],start=base+(v.byteOffset??0);
      return Promise.resolve(bytes.slice(start,start+v.byteLength));
    }
  });
  // parseAsync installs plugins synchronously before any dependencies load.
  // The same loader is reused for the loop, shoreline and campus markers.
  loader.register(plugin);
  try{return loader.parseAsync(doc,'');}
  finally{loader.unregister(plugin);}
}
