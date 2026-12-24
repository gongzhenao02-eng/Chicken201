// The shared Web/Godot plant and prop library is an uncompressed, flat GLB.
// Map attributes directly over its BIN chunk. GLTFLoader remains the fallback
// for other layouts. Never use this path for animated or authored scene graphs.
import * as T from 'three';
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

// Avoid instantiating the retired two-material grove nodes, then deleting
// thousands of clones just before the seasonal tree library takes over.
// Node/mesh IDs stay intact for the facade and district association tables.
export function skipRetiredGroves(parser){
  return {name:'DKU_static_groves',beforeRoot(){
    const {nodes,meshes,scenes,materials,skins,animations}=parser.json;
    if(!nodes||!scenes||!meshes||!materials||skins?.length||animations?.length)return;
    const retired=i=>{
      const root=nodes[i];
      if(!root?.name?.endsWith('campus tree instances')||root.mesh!==undefined||
         !root.children?.length||root.extensions)return false;
      return root.children.every(id=>{
        const child=nodes[id],parts=meshes[child?.mesh]?.primitives;
        return !child?.children&&!child?.extensions&&child?.camera===undefined&&parts?.length&&
          parts.every(p=>/^canopy/i.test(materials[p.material]?.name||''));
      });
    };
    for(const scene of scenes)if(scene.nodes)scene.nodes=scene.nodes.filter(id=>!retired(id));
  }};
}
