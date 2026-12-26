import * as T from 'three';
import {entryShader} from './compile86.mjs';

// The colour program is expensive over many layers of surveyed glass and
// stone. An opaque, depth-only draw for large façades and the primary ground
// leaves equal-depth ties to the *unchanged* colour order. Never pre-fill
// transparent or perforated panes or the reflection passes. Save fragment
// work; it never culls an object or changes the submitted material.
export function depthProgram(source){
  const index=source.lastIndexOf('    vec3 dye=pigment26;');
  if(index<source.lastIndexOf('void main(')||index<0)return null;
  // Share the exact bank, pit, grate and below-grade clip code with main.
  // The slightly larger cutaway guard only forfeits a few early rejections.
  return entryShader(source.slice(0,index)+String.raw`
    if(campus_eye26.w>0. && coord26.y>.132 && sight26.z>-.04){
      vec2 l=sight26.xy*vec2(1.,.875);
      if(dot(l,l)<=1.01*campus_eye26.w*campus_eye26.w)discard;
    }
    surfaceColor=vec4(0.);
  }`,false);
}

export function depthSurface(world,r,vertexShader,source,eye,shore){
  // The gain was measured on Windows desktop ANGLE. Skip tile-based mobile
  // paths. renderBufferDirect is revision-dependent; no renderer patching.
  if(T.REVISION!=='180'||!r.renderLists?.get||!r.renderBufferDirect||
     !/Windows/i.test(navigator.userAgent)||matchMedia('(pointer: coarse)').matches)return null;
  const fragmentShader=depthProgram(source);
  if(!fragmentShader)return null;
  const profile={value:new T.Vector4()},instanced={value:false};
  const material=new T.RawShaderMaterial({name:'Campus coverage',glslVersion:T.GLSL3,
    side:T.DoubleSide,toneMapped:false,colorWrite:false,vertexShader,fragmentShader,
    uniforms:{campus_eye26:eye,profile26:profile,instanced26:instanced,shore26:{value:shore}}});
  material.defaultAttributeValues.detailUv26=[0,0];
  const empty=new T.BufferGeometry();
  empty.setAttribute('position',new T.BufferAttribute(new Float32Array(3),3));
  empty.setDrawRange(0,0);
  const marker=new T.Mesh(empty,material),center=new T.Vector3(),items=[];
  marker.name='Campus coverage';marker.frustumCulled=false;
  marker.renderOrder=-1000000;marker.visible=false;
  world.add(marker);
  // A broad fill can trade extra driver work for much less pixel shading
  // on integrated graphics. Do not pay it on an already fast path. Sample
  // only active exterior frames. No timer queries or hardware detection.
  let broad=false,pressure=0;
  marker.userData.sample=dt=>{
    if(dt<=0||dt>=.1)return;
    const demand=broad?dt<.013:dt>.0185;
    pressure=Math.max(0,pressure+(demand?1:-2)*Math.min(dt,.05));
    if(pressure>=(broad?1.8:.32)){broad=!broad;pressure=0;}
  };
  function covers(cam,o,g,k){
    if(!broad&&k!==1&&k!==24&&k!==38&&k!==59)return false;
    // Lawn and the broad entry paving. Clip holes exactly as in main.
    if(k===1||k===2||k===35||k===16)return true;
    // Distant mixed tags, cut-out floor decals and perforated screens
    // require a colour-dependent discard. Tags 0 and 11 cover much of
    // the brook with little overlap benefit and expensive bank tests.
    if(k===0||k===11||k===18||k===22||k===29||k<0||k>62)return false;
    // Only a cost estimate. A conservative or stale batch bound can
    // change the extra depth workload but never excludes a colour draw.
    const single=!o.isInstancedMesh||o.count===1;
    if(!broad){
      if(!single)return false;
      if(!g.boundingSphere)g.computeBoundingSphere();
    }
    const b=single?g.boundingSphere:o.boundingSphere;
    if(!b||b.radius<=0)return false;
    center.copy(b.center);
    if(single&&o.isInstancedMesh){
      const first=o.userData.slots?.[0];
      if(first)center.applyMatrix4(first);
      else if(!broad)return false;
    }
    center.applyMatrix4(o.matrixWorld);
    return center.distanceToSquared(cam.position)*(broad?.16*.16:.09)<b.radius*b.radius;
  }
  // Three r180 has populated the current opaque list but has not drawn it.
  // Use only that list, after the normal cull, LOD, trim and instance updates.
  // All extra commands stay inside the main pass and renderer.info counters.
  marker.onBeforeRender=(renderer,scene,cam)=>{
    if(scene!==world||renderer.getRenderTarget()||scene.overrideMaterial||!cam.isPerspectiveCamera)return;
    const list=renderer.renderLists.get(world,0)?.opaque;
    if(!list)return;
    let walls=0;
    for(const item of list){
      const m=item.material,p=m.uniforms?.profile26?.value;
      if(!p||m===material||!m.isRawShaderMaterial||m.vertexShader!==vertexShader||!m.colorWrite||!m.depthWrite||!m.depthTest||
         m.depthFunc!==T.LessEqualDepth||m.side!==T.DoubleSide||m.transparent||m.defines?.SPORTS_WINDOW||
         m.polygonOffset||m.wireframe||!item.object.layers.test(cam.layers))continue;
      if(!covers(cam,item.object,item.geometry,p.x))continue;
      items.push(item);
      if(p.x!==1)walls++;
    }
    try{
      if(!broad&&walls<3&&renderer.domElement.width*renderer.domElement.height<3200000)return;
      for(const item of items){
        profile.value.copy(item.material.uniforms.profile26.value);
        instanced.value=!!item.object.isInstancedMesh;
        material.uniformsNeedUpdate=true;
        renderer.renderBufferDirect(cam,world,item.geometry,material,item.object,item.group);
      }
    }finally{items.length=0;}
  };
  return marker;
}
