import * as T from 'three';
import {contact} from './iris.mjs';
import {trouserPalette,trainerPalette} from './student-profile.mjs';

// One shared shader for the modular wardrobe. UV.x classifies the surface;
// UV.y remains available for the original hem animation. The grain uses bind
// coordinates so it stays on the clothing when a joint rotates.
export function studentMaterial(fabric){
  const material=fabric.clone();
  const u={
    clothDye:{value:new T.Color()},denimDye:{value:new T.Color()},weave:{value:new T.Vector4()},lap:{value:new T.Vector4(0,0,0,0)},
    features:{value:new T.Vector4()},bodyWidth:{value:1},dyes:{value:new T.Vector3()},trainerDye:{value:new T.Color()}
  };
  material.name='Student / campus daylight';
  material.customProgramCacheKey=()=>'student-surface-v3';
  material.onBeforeCompile=(sh,r)=>{
    fabric.onBeforeCompile(sh,r);
    Object.assign(sh.uniforms,u);
    sh.vertexShader='varying vec3 clothPos; varying float surfaceID; uniform vec3 clothDye,denimDye,trainerDye; uniform float bodyWidth; uniform vec4 features,lap; uniform vec3 dyes;\n'+sh.vertexShader
      .replace('#include <skinning_vertex>',`#include <skinning_vertex>
        // Only the pleated outer panels and their two embroidered borders
        // have a hem weight in this height range in the extended wardrobe.
        if(lap.x>0. && uv.y>.001 && uv.x<.83 && position.y>.49 && position.y<.926){
          float frontQ=smoothstep(.0,.118,position.z);
          vec3 fittedQ=transformed;
          fittedQ.z+=.026*uv.y*frontQ;
          float thighQ=lap.z+fittedQ.z*lap.w;
          float fallQ=.06*smoothstep(.15,.265,fittedQ.z);
          float kneeQ=thighQ+.78*position.z+.003;
          fittedQ.y=mix(fittedQ.y,min(fittedQ.y,kneeQ),frontQ);
          fittedQ.y=max(fittedQ.y,lap.y+.002-fallQ);
          transformed=mix(transformed,fittedQ,lap.x);
        }`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        clothPos=position;
        surfaceID=uv.x;
        if(abs(uv.x-.25)<.01&&position.y>1.49)transformed.z+=features.x*uv.y/60.;
        if(abs(uv.x-.875)<.009||abs(uv.x-.841)<.009){
          float centerQ=.038*sign(position.x);
          transformed.xy+=(position.xy-vec2(centerQ,1.59))*features.w;
          transformed.z+=features.w*(uv.y-.50)/6.+abs(features.w)*.004;
          if(uv.x<.85)vColor.rgb*=2.*skin29;
        }
        if(abs(uv.x-.981)<.007){
          transformed.x*=features.y;
          transformed.z+=.0003+5.4*(position.x*position.x-transformed.x*transformed.x);
          transformed.y-=features.z*.0068*uv.y;
          transformed.z-=features.z*.0016*uv.y;
        }
        float torsoZone=smoothstep(.54,.91,position.y)*(1.-smoothstep(1.33,1.43,position.y));
        transformed.x*=1.+(bodyWidth-1.)*torsoZone;
        transformed.z*=1.+(bodyWidth-1.)*torsoZone;
        float top=1.-step(.012,abs(uv.x-.75));
        float leg=1.-step(.012,abs(uv.x-.81));
        float lum=dot(vColor.rgb,vec3(.24,.66,.10));
        vColor.rgb=mix(vColor.rgb,clothDye*clamp(lum/.118,.17,2.45),top*dyes.x);
        float upperQ=(1.-step(.012,abs(uv.x-.93)))*step(.035,position.y)*step(.28,lum);
        vColor.rgb=mix(vColor.rgb,trainerDye*lum*1.63,upperQ*dyes.z);
        vColor.rgb=mix(vColor.rgb,denimDye*clamp(lum/.057,.11,2.42),leg*dyes.y);`);
    sh.fragmentShader='varying vec3 clothPos; varying float surfaceID; uniform vec4 weave;\n'+sh.fragmentShader
      .replace('#include <opaque_fragment>',`
        float skinQ=1.-step(.015,abs(surfaceID-.25));
        float hairQ=1.-step(.015,abs(surfaceID-.50));
        float metalQ=1.-step(.015,abs(surfaceID-.625));
        float leatherQ=1.-step(.015,abs(surfaceID-.69));
        float knitQ=1.-step(.015,abs(surfaceID-.75));
        float denimQ=1.-step(.015,abs(surfaceID-.81));
        float eyeQ=1.-step(.015,abs(surfaceID-.875));
        float soleQ=1.-step(.015,abs(surfaceID-.93));
        vec3 baseQ=diffuseColor.rgb;
        float nDotVQ=clamp(abs(normal.z),0.,1.);
        float fuzzQ=pow(1.-nDotVQ,3.);
        float glossQ=max(0.,dot(normal,normalize(vec3(-.32,.52,.85))));
        float rimQ=smoothstep(.18,.88,1.-nDotVQ)*max(.0,dot(normal,vec3(-.74,.67,0.)));
        vec3 bouncedQ=vec3(.025,.033,.051)*max(0.,-normal.y);
        // Skin has warm, diffuse bounce and a broad cheek highlight. Preserve
        // painted occlusion under the fringe and under the shirt cuffs.
        vec3 warmQ=(outgoingLight*.86+baseQ*vec3(.18,.142,.136)+bouncedQ);
        warmQ+=vec3(.041,.024,.018)*pow(glossQ,10.);
        outgoingLight=mix(outgoingLight,warmQ,skinQ);
        // Narrow, curved sheen through the hair layers, broken up by strand IDs.
        float fringeQ=clothPos.y+abs(clothPos.x)*.27+clothPos.z*.08;
        float bandQ=exp(-pow(abs(fringeQ-1.681)*74.,2.))*.49+.51*pow(glossQ,14.);
        float locksQ=1.+.16*sin(642.*clothPos.x+371.*clothPos.z+13.*clothPos.y);
        outgoingLight+=hairQ*((baseQ+vec3(.065,.049,.028))*bandQ*locksQ*.69+rimQ*vec3(.081,.048,.021));
        float specQ=pow(glossQ,mix(82.,9.,weave.x));
        vec3 lampQ=vec3(.94,.83,.62);
        outgoingLight+=metalQ*weave.y*(lampQ*(.14+specQ*1.25)+.48*fuzzQ);
        outgoingLight+=(.08*leatherQ+.048*soleQ)*(1.42-weave.x)*specQ*lampQ;
        outgoingLight+=eyeQ*(.075*baseQ+.041*pow(glossQ,85.));
        // Screen derivative filtering fades micro-weave out before it aliases.
        vec2 threadQ=vec2(clothPos.x+clothPos.z*.69,clothPos.y+clothPos.z*.38);
        float freqQ=mix(785.,1120.,denimQ);
        vec2 angleQ=freqQ*threadQ;
        vec2 footprintQ=fwidth(angleQ);
        float visibilityQ=1.-smoothstep(.93,2.4,max(footprintQ.x,footprintQ.y));
        float fiberQ=.046*sin(angleQ.x*1.1+sin(angleQ.y))+.033*cos(angleQ.y-angleQ.x*denimQ);
        outgoingLight*=1.+(denimQ+knitQ)*weave.z*visibilityQ*fiberQ;
        outgoingLight+=(knitQ+denimQ)*(.039*fuzzQ*baseQ+.013*specQ*lampQ);
        outgoingLight*=1.-weave.w*smoothstep(.17,.92,1.-nDotVQ)*.40;
        #include <opaque_fragment>`);
  };
  function set(cfg,look,speech,lap){
    if(lap)u.lap.value.set(lap.w,lap.top,lap.base,lap.slope);
    else u.lap.value.set(0,0,0,0);
    u.features.value.set(cfg.nose-1,cfg.mouth,speech,cfg.eyes-1);
    const leg=cfg.pantsColor||trouserPalette[look[4]],shoe=trainerPalette[look[5]];
    u.weave.value.set(cfg.roughness,cfg.metal,cfg.fiber,cfg.edge);
    u.dyes.value.set(cfg.topColor?1:0,leg?1:0,shoe?1:0);
    if(shoe)u.trainerDye.value.set(shoe);
    if(cfg.topColor)u.clothDye.value.set(cfg.topColor);
    if(leg)u.denimDye.value.set(leg);
    u.bodyWidth.value=cfg.build;
  }
  return {material,set};
}

export function shoeShadows(plane){
  const shadows=['L','R'].map(side=>{
    const m=new T.Mesh(plane,contact(.61));
    m.layers.enable(1);m.name='Ground / '+side;
    m.rotation.x=-Math.PI/2;
    return m;
  });
  function update(o){
    if(!o.shoes){o.shoes=shadows;o.pivot.add(...shadows);}
    const amount=o.profile.shadow,feet=o.debug.feet;
    for(let i=0;i<2;i++){
      const m=shadows[i],side=i?'R':'L',foot=feet[side];
      const height=Math.max(0,foot.height);
      m.visible=amount>0&&height<.19&&o.debug.state!=='glide'&&o.debug.state!=='skate';
      if(!m.visible)continue;
      const size=o.pivot.scale.y;
      const c=o.pivot.rotation.y;
      const x=(foot.x*Math.cos(c)+foot.z*Math.sin(c))*size+o.pivot.position.x;
      const z=(foot.z*Math.cos(c)-foot.x*Math.sin(c))*size+o.pivot.position.z;
      const h=o.probe(x,z)/size;
      m.position.set(foot.x,h+.018,foot.z+.044);
      m.rotation.z=side==='L'?.06:-.06;
      m.scale.set(.172+.47*height,.352+.42*height,1);
      m.material.uniforms.opacity.value=.71*amount*Math.exp(-height*18);
    }
  }
  return {update,dispose(){for(const o of shadows)o.material.dispose();}};
}
