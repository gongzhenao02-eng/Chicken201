import * as T from 'three';

// compileAsync checks KHR completion. Three r180 reflects uniforms/attributes
// lazily on first use, which otherwise synchronizes with a busy GL queue.
// Keep the fallback for renderers without this optional program interface.
const inspected=new WeakSet();
export function reflectBindings(renderer,root){
  const debug=renderer.debug;
  const fast=T.REVISION==='180'&&debug?.checkShaderErrors&&!debug.onShaderError&&
    /Windows/i.test(globalThis.navigator?.userAgent||'')&&
    !new URLSearchParams(globalThis.location?.search).has('shaderLogs');
  const gl=fast?renderer.getContext():null;
  function read(m){
    const program=renderer.properties?.get(m)?.currentProgram;
    if(!program||inspected.has(program)||!program.isReady?.())return;
    // r180 fetches three driver logs even for a successful shader. On
    // ANGLE each can wait behind an entire frame. Only skip these reads
    // for a positively confirmed link. Restore diagnostics synchronously.
    if(gl&&program.program&&!gl.isContextLost()&&gl.getProgramParameter(program.program,gl.LINK_STATUS)){
      debug.checkShaderErrors=false;
      try{program.getUniforms?.();}
      finally{debug.checkShaderErrors=true;}
    }else program.getUniforms?.();
    inspected.add(program);
  }
  root.traverse(o=>{
    if(Array.isArray(o.material))o.material.forEach(read);
    else if(o.material)read(o.material);
  });
}

// r180 copyTextureToTexture reads five pixel-store values on *every*
// stripe. On a busy ANGLE queue each synchronous query can wait for frames
// already submitted. DKU owns this context. The renderer and other loaders
// leave WebGL2 row/image lengths and skips at their zero defaults between
// uploads. Restore them before yielding. Keep Three's binding cache in sync.
function stripeUpload(renderer,map,image){
  const state=renderer.state;
  if(T.REVISION!=='180'||!state?.activeTexture||!state.bindTexture||!state.unbindTexture||
     !/Windows/i.test(globalThis.navigator?.userAgent||''))return null;
  const texture=renderer.properties.get(map).__webglTexture;
  if(!texture)return null;
  const gl=renderer.getContext(),target=gl.TEXTURE_2D;
  return (start,end)=>{
    state.activeTexture(gl.TEXTURE0);
    state.bindTexture(target,texture,gl.TEXTURE0);
    try{
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT,map.unpackAlignment);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH,image.width);
      gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT,image.height);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS,start);
      gl.texSubImage2D(target,0,0,start,image.width,end-start,gl.RGBA,gl.UNSIGNED_BYTE,image);
      if(map.generateMipmaps)gl.generateMipmap(target);
    }finally{
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);
      gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT,0);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0);
      state.unbindTexture();
    }
  };
}

// Allocate the complete immutable level chain once. The AB art and guide
// skins are ordinary RGBA/unsigned-byte, unflipped textures. Upload the exact
// source rows (including RGB underneath transparency) without a canvas,
// readback or resample. Only the last stripe generates the final mip chain.
// The caller keeps the mesh hidden until the transfer has completed.
export async function stageMap(renderer,map,yieldTask,live){
  const image=map?.image,source=map?.source;
  if(!image||!source||!live())return;
  const {width,height}=image;
  const levels=map.generateMipmaps;
  if(!globalThis.ImageBitmap||!(image instanceof ImageBitmap)||
     !renderer.copyTextureToTexture||!source.dataReady||map.flipY||map.premultiplyAlpha||
     map.format!==T.RGBAFormat||map.type!==T.UnsignedByteType||map.mipmaps.length||
     Math.max(width,height)>renderer.capabilities.maxTextureSize||width*height<=1024*1024){
    renderer.initTexture(map);
    return;
  }
  // A separate CPU-only wrapper avoids aliasing the initialized destination.
  const origin=new T.Texture(image),region=new T.Box2(),at=new T.Vector2();
  const rows=Math.max(1,Math.floor(1024*1024/width));
  let complete=false;
  try{
    source.dataReady=false;
    try{renderer.initTexture(map);}finally{source.dataReady=true;}
    const upload=stripeUpload(renderer,map,image);
    for(let start=0;start<height;start+=rows){
      if(start)await yieldTask();
      if(!live())return;
      const end=Math.min(height,start+rows);
      region.min.set(0,start);region.max.set(width,end);
      map.generateMipmaps=levels&&end===height;
      if(upload)upload(start,end);
      else renderer.copyTextureToTexture(origin,map,region,at.set(0,start));
    }
    complete=true;
  }finally{
    map.generateMipmaps=levels;
    if(!complete)map.needsUpdate=true; // normal full upload on retry
    origin.dispose();
  }
}

// Keep program references across outfit eviction and room disposal. No
// character, CanvasTexture or real room geometry is retained by these pins.
// The probes are never added to the world or rendered. Preparation overlaps
// the ordinary campus compile and never gates input.
export function warmShared(renderer,camera,world,residences,guides,fieldProgram=null){
  if(!renderer.extensions.has('KHR_parallel_shader_compile')||(!residences&&!guides&&!fieldProgram))return;
  const set=new T.Group(),geometry=new T.BufferGeometry();
  const map=new T.Texture(),ramp=new T.Texture();
  map.colorSpace=T.SRGBColorSpace;
  if(residences){
    const kit=new T.InstancedMesh(geometry,residences.program(),1);
    kit.setColorAt(0,new T.Color());
    // The aquarium's twelve glass panes share the reef101 canvas.
    // They have a different OPAQUE define from the ordinary title cards.
    set.add(kit,new T.Mesh(geometry,new T.MeshBasicMaterial({map,toneMapped:false})),
      new T.Mesh(geometry,new T.MeshBasicMaterial({map,toneMapped:false,transparent:true,depthWrite:false})),
      new T.Points(geometry,residences.dropProgram()));
  }
  if(fieldProgram){
    const kit=new T.InstancedMesh(geometry,fieldProgram(T),1);
    kit.setColorAt(0,new T.Color());
    set.add(kit);
  }
  if(guides){
    const toon=()=>new T.MeshToonMaterial({map,gradientMap:ramp});
    // The gate guide has two animated expression targets in addition to
    // the usual skinned variant. Only the attribute counts affect this key.
    const face=new T.BufferGeometry();
    for(const key of ['position','normal'])face.morphAttributes[key]=[
      new T.Float32BufferAttribute([],3),new T.Float32BufferAttribute([],3)];
    set.add(new T.SkinnedMesh(geometry,toon()),new T.Mesh(geometry,toon()),new T.SkinnedMesh(face,toon()));
  }
  let closed=false;
  const ready=renderer.compileAsync(set,camera,world).then(()=>{
    if(!closed&&!renderer.getContext().isContextLost())reflectBindings(renderer,set);
  }).catch(e=>{if(!closed)console.warn('Optional material warmup skipped',e);});
  return ()=>{
    if(closed)return;
    closed=true;
    ready.then(()=>{
      for(const o of set.children){o.material.dispose();if(o.isInstancedMesh)o.dispose();}
      for(const g of new Set(set.children.map(o=>o.geometry)))g.dispose();
      map.dispose();ramp.dispose();
    });
  };
}

// Three r180 reads joint indices as vec4 (not uvec4). Already-normalized
// attributes, bone order and weights must not change. A raw byte/short
// conversion can compile another input layout on the player's first step.
// Convert once, only when a shared piece is actually selected. Float32
// represents every U8 and U16 value exactly, including indices above 255.
const prepareIndices=T.REVISION==='180'&&/Windows/i.test(globalThis.navigator?.userAgent||'');
export function skinLayout105(geometry){
  const a=geometry?.attributes?.skinIndex;
  if(prepareIndices&&a&&!a.normalized&&a.itemSize===4&&
     (a.array instanceof Uint8Array||a.array instanceof Uint16Array)){
    const dst=new T.Float32BufferAttribute(a.count*4,4);
    if(a.isInterleavedBufferAttribute){
      for(let i=0;i<a.count;i++)dst.setXYZW(i,a.getX(i),a.getY(i),a.getZ(i),a.getW(i));
    }else dst.array.set(a.array);
    dst.name=a.name;
    geometry.setAttribute('skinIndex',dst);
  }
  return geometry;
}
