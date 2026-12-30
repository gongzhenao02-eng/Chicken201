import * as T from 'three';

// r180's compileAsync schedules independent material lookups. On a quick
// reload or a room handoff an old material can be disposed while another
// program is still linking. Do not recreate empty property records or poll
// programs belonging to the previous renderer. Keep the normal compile,
// KHR readiness checks and profiler interface on this renderer instance.
export function guardWarmup122(renderer,signal){
  if(T.REVISION!=='180'||!renderer.compile||!renderer.properties?.has||
     !renderer.properties.get||!renderer.extensions?.get)return;
  const cancel=new Set(),gl=renderer.getContext();
  signal.addEventListener('abort',()=>{
    for(const stop of cancel)stop();
  },{once:true});
  renderer.compileAsync=function(scene,camera,target=null){
    if(signal.aborted||gl.isContextLost())return Promise.resolve(scene);
    const pending=renderer.compile(scene,camera,target);
    return new Promise((resolve,reject)=>{
      let timer;
      function stop(error){
        if(!cancel.delete(stop))return;
        clearTimeout(timer);
        if(error)reject(error);else resolve(scene);
      }
      function poll(){
        timer=undefined;
        if(!cancel.has(stop))return;
        try{
          if(signal.aborted||gl.isContextLost())return stop();
          for(const mat of pending){
            const program=renderer.properties.has(mat)?renderer.properties.get(mat).currentProgram:null;
            if(!program||program.isReady())pending.delete(mat);
          }
          if(pending.size)timer=setTimeout(poll,10);
          else stop();
        }catch(error){stop(error);}
      }
      cancel.add(stop);
      if(renderer.extensions.get('KHR_parallel_shader_compile'))poll();
      else timer=setTimeout(poll,10);
    });
  };
}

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
  // Some D3D11 drivers round the lower mip levels differently after
  // sub-uploads on rectangular maps. Only split the verified square atlases.
  if(width!==height||!globalThis.ImageBitmap||!(image instanceof ImageBitmap)||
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

// A single normal-weather variant serves all leaf cards. Keep the full
// program for the painted sky. Never duplicate geometry or change draw order.
export function prepareCrowns(r,cam,world,batches,target){
  if(T.REVISION!=='180'||!r.extensions.has('KHR_parallel_shader_compile'))return null;
  const entries=new Map();
  let tree;
  for(const o of Object.values(batches)){
    const m=o.material;
    if(!o.isInstancedMesh||!m?.defines?.DKU_LEAF_CARDS||entries.has(m)||o.instanceColor)continue;
    if(o.geometry.attributes.color?.itemSize!==4||!m.vertexColors||m.toneMapped||
       m.side!==T.DoubleSide||Object.keys(m.defines).length!==1)continue;
    tree??=o;
    if(tree.material.vertexShader!==m.vertexShader||tree.material.fragmentShader!==m.fragmentShader)continue;
    entries.set(m,{painted:m.defines,regular:{...m.defines,DKU_REGULAR_CROWN:1}});
  }
  if(!tree)return null;
  let ready=false,closed=false,painted=true;
  const {vertexShader,fragmentShader:original,vertexColors,toneMapped,side}=tree.material;
  // Only the two linked normal-weather variants see this block. Keep the
  // unmodified mainline source on all other paths and the painted frame.
  const glint='uniform float family41,starry93;\n        varying vec2 glint93;\n';
  const at=original.indexOf(glint);
  if(at<0||at!==original.lastIndexOf(glint))return null;
  const fragmentShader=original.replace(glint,glint+`        // A regular sky always has zero glint. Keep the original program
        // resident for the exact frame when the painted sky is selected.
        #ifdef DKU_REGULAR_CROWN
          #define starry93 0.
          #define glint93 vec2(0.)
        #endif
`);
  const defines=entries.get(tree.material).regular;
  const templates=[];
  async function warm(pass){
    // sRGB main buffer and linear mirror use different program keys.
    const group=new T.Group();
    const copy=new T.ShaderMaterial({defines,vertexShader,fragmentShader,vertexColors,toneMapped,side});
    const proxy=new T.InstancedMesh(tree.geometry,copy,1);
    templates.push(proxy);
    group.add(proxy);
    const previous=r.getRenderTarget();
    let linked;
    try{
      r.setRenderTarget(pass);
      linked=r.compileAsync(group,cam,world);
    }finally{r.setRenderTarget(previous);}
    await linked;
    const gl=r.getContext();
    if(closed||gl.isContextLost())return false;
    reflectBindings(r,group);
    const p=r.properties.get(copy)?.currentProgram;
    return p?.program&&gl.getProgramParameter(p.program,gl.LINK_STATUS);
  }
  const work=Promise.allSettled([warm(null),warm(target)]).then(results=>{
    ready=!closed&&results.every(x=>x.status==='fulfilled'&&x.value);
  });
  return {
    update(next){
      if(!ready||painted===next)return;
      painted=next;
      for(const [m,options]of entries){
        m.defines=painted?options.painted:options.regular;
        m.fragmentShader=painted?original:fragmentShader;
        m.needsUpdate=true;
      }
    },
    dispose(){
      if(closed)return;
      closed=true;ready=false;entries.clear();
      // The real tree owns its geometry. These two proxies pin only the
      // program references, including across weather changes.
      work.then(()=>{for(const o of templates){o.material.dispose();o.dispose();}});
    }
  };
}

// Keep program references across outfit eviction and room disposal. No
// character, CanvasTexture or real room geometry is retained by these pins.
// The probes are never added to the world or rendered. Preparation overlaps
// the ordinary campus compile and never gates input.
export function warmShared(renderer,camera,world,residences,guides,fieldProgram=null,exhibition=null,planProgram=null){
  if(!renderer.extensions.has('KHR_parallel_shader_compile')||(!residences&&!guides&&!fieldProgram&&!exhibition&&!planProgram))return;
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
  if(exhibition){
    const kit=new T.InstancedMesh(geometry,exhibition.program(),1);
    kit.setColorAt(0,new T.Color());
    set.add(kit,new T.Mesh(geometry,new T.MeshBasicMaterial({toneMapped:false})));
  }
  // The 14 floor plans share the same instanced shader. Keep only its
  // program alive across floor changes, with no rooms or label textures.
  for(const create of [fieldProgram,planProgram]){
    if(!create)continue;
    const kit=new T.InstancedMesh(geometry,create(T),1);
    kit.setColorAt(0,new T.Color());
    set.add(kit);
  }
  if(guides){
    // actors.mjs uses alpha hashing on the skinned outfit, including
    // expression rigs. Pin that exact variant across campus / room swaps.
    // Static mascots retain their unmodified shader. Role props use RGB.
    const toon=(alphaHash=false)=>new T.MeshToonMaterial({map,gradientMap:ramp,alphaHash});
    // The gate guide has two animated expression targets in addition to
    // the usual skinned variant. Only the attribute counts affect this key.
    const face=new T.BufferGeometry();
    for(const key of ['position','normal'])face.morphAttributes[key]=[
      new T.Float32BufferAttribute([],3),new T.Float32BufferAttribute([],3)];
    set.add(new T.SkinnedMesh(geometry,toon(true)),new T.Mesh(geometry,toon()),new T.SkinnedMesh(face,toon(true)),
      new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true})));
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
