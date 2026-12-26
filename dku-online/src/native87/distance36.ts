import {staticTrimmer} from './trim85.mjs';
import {art} from './public-assets.mjs';
import * as T from 'three';

// Switch complete building groups with hysteresis. No geometry is regenerated
// on the render thread, and no spatial queries change in the navigation layer.
export async function districts(loader,asset,data,material){
  if(!globalThis.DecompressionStream||!data.lod36)return ()=>{};
  const meta=data.lod36;
  const raw=await art('pack/horizon36.bin');
  if(!raw.ok)throw Error('Exterior data missing');
  const bytes=await raw.arrayBuffer();
  if(crypto.subtle){
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
    if(hash!==data.assets['horizon36.bin'].sha256)throw Error('Exterior checksum');
  }
  const unpacked=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  if(unpacked.byteLength!==meta.raw)throw Error('Distant geometry length');
  const layer=(await loader.parseAsync(unpacked,'')).scene;
  const roots=new Map();
  for(const node of asset.scene.children){
    const id=asset.parser.associations.get(node)?.nodes;
    if(id!==undefined)roots.set(id,node);
  }
  const entries=meta.groups.map(([id,group,items,x,y,z,r])=>{
    const far=layer.getObjectByName(id),near=new T.Group(),center=new T.Vector3(x,y,z);
    const nodes=items.map(i=>roots.get(i));
    if(!far||nodes.some(n=>!n||n.userData['Campus group']!==group))throw Error('Distant group '+group);
    far.material=material;far.visible=false;
    return {far,near,nodes,center,r};
  });
  for(const {near,nodes} of entries){
    asset.scene.add(near);
    // The exporter already fixes each building in world space. These
    // identity groups switch visibility only. Keep a movable parent or a
    // mutable descendant on Three's ordinary update path.
    if(!asset.scene.matrixAutoUpdate&&!asset.scene.matrixWorldAutoUpdate){
      near.updateMatrixWorld(true);
      near.matrixAutoUpdate=near.matrixWorldAutoUpdate=false;
    }
    near.add(...nodes);
  }
  asset.scene.add(layer);
  layer.updateMatrixWorld(true);
  if(!asset.scene.matrixAutoUpdate&&!asset.scene.matrixWorldAutoUpdate)
    layer.matrixAutoUpdate=layer.matrixWorldAutoUpdate=false;
  const trim=staticTrimmer(entries.map(e=>e.far));
  for(const o of layer.children){o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false;}
  return (eye,range,frustum)=>{
    for(const {near,far,center,r} of entries){
      const limit=range+r+(far.visible?-9:9);
      far.visible=range>0&&eye.distanceToSquared(center)>limit*limit;
      near.visible=!far.visible;
    }
    if(range&&frustum)trim(frustum);
  };
}
