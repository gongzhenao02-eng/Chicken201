import {staticTrimmer} from './trim85.mjs';
import * as T from 'three';
import {art} from './public-assets.mjs';

// Reuse the campus height field. Shadows on aggregate, lines, soil and the
// raised curb are all evaluated in metres, even across sector boundaries.
const common=`
varying vec3 loopPosition;
uniform vec4 sun28,cloud28,cap28,rim28,era28;
uniform sampler2D relief57,pools93;
uniform float starry93;
float speck84(vec2 cell){
  vec3 q=fract(cell.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float mottled84(vec2 p){
  vec2 a=floor(p),t=fract(p);
  t=t*t*(3.-2.*t);
  return mix(mix(speck84(a),speck84(a+vec2(1.,0.)),t.x),
    mix(speck84(a+vec2(0.,1.)),speck84(a+1.),t.x),t.y)-.5;
}
`;
const materialField=`
  vec2 ground84=loopPosition.xz;
  float footprint84=length(fwidth(ground84));
  float depth84=length(cameraPosition-loopPosition);
  // Only the new canal sheet, never the neighbouring paving, gets ripples.
  if(ground84.y>281. && abs(loopPosition.y-.039)<.00013){
    float ix87=mottled84(ground84*vec2(.67,3.8)+vec2(.05,-.31)*era28.x);
    float streak87=mottled84(ground84*vec2(.16,1.3)+vec2(.08,.18)*era28.x);
    float reflect87=smoothstep(.12,.57,ix87+.48*streak87);
    float bank87=smoothstep(286.,299.,ground84.y);
    float glare87=reflect87*(.055+.065*bank87)+.063*bank87;
    diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.69,.777,.892),rim28.rgb,glare87);
  }
  else if(loopPosition.y<1.53 && depth84<145.){
    vec3 albedo84=diffuseColor.rgb;
    bool leaf84=albedo84.g>albedo84.r*1.029&&albedo84.g>albedo84.b*1.45;
    float close84=1.-smoothstep(30.,84.,depth84);
    if(close84>.001){
      float grain84=speck84(floor(ground84*39.))-.5;
      float cloud84=mottled84(ground84*.67);
      float chalk84=mottled84(ground84*5.29);
      float fine84=1.-smoothstep(.016,.076,footprint84);
      float detail84=.105*cloud84+.104*chalk84+.27*grain84*fine84;
      if(leaf84){
        vec2 curl=ground84+loopPosition.y*vec2(.731,-.624);
        detail84=.485*cloud84+.46*chalk84+.584*mottled84(curl*17.2)*fine84;
        diffuseColor.rgb+=vec3(.025,.017,.008)*cloud84*close84;
      }
      diffuseColor.rgb*=1.+detail84*close84;
    }
    vec2 projected84=ground84+sun28.xz*min(11.,4.1/max(.25,sun28.y));
    vec4 occ84=textureLod(relief57,projected84*vec2(3./2560.,3./1920.)+.5,1.28);
    float shade84=smoothstep(.027,.168,occ84.g);
    if(shade84>.01 && close84>.01)
      shade84*=.85+close84*(.65*mottled84(projected84*3.86)+.43*mottled84(projected84*10.8));
    float cover84=(.432*shade84+.277*smoothstep(.013,.236,occ84.r))
      *(1.-smoothstep(91.,145.,depth84))*(1.-cap28.w)*(1.-cloud28.x*.8);
    diffuseColor.rgb*=vec3(1.)-vec3(.99,.84,.67)*cover84;
  }
`;
const haze=`
  if(starry93>.5){
    vec2 shade93=texture2D(pools93,loopPosition.xz*vec2(2.5/2048.,2.5/1536.)+.5).rg;
    gl_FragColor.rgb=gl_FragColor.rgb*vec3(.67,.78,1.08)*(1.-.48*shade93.g)+vec3(.59,.354,.11)*shade93.r;
  }
  float dist84=length(cameraPosition-loopPosition);
  vec3 mist84=mix(vec3(.734,.813,.859),rim28.rgb,.43+.46*max(cap28.w,rim28.w));
  float veil84=.39*smoothstep(41.,286.,dist84)+.32*smoothstep(160.,633.,dist84);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,mist84,clamp(veil84+cloud28.w*.59*smoothstep(14.,194.,dist84),0.,.91));
`;
function weatherStone(shader,air,relief){
  for(const k of ['sun28','cloud28','cap28','rim28','era28','starry93','pools93'])shader.uniforms[k]=air[k];
  shader.uniforms.relief57=relief;
  shader.vertexShader='varying vec3 loopPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nloopPosition=position;');
  shader.fragmentShader=common+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+materialField)
    .replace('#include <colorspace_fragment>','#include <colorspace_fragment>\n'+haze);
}

export async function installLoop(world,loader,data,air,relief){
  const file=await art('pack/loop83.bin');
  if(!file.ok)throw Error('Campus loop '+file.status);
  const bytes=await file.arrayBuffer();
  const expected=data.assets['loop83.bin'];
  if(bytes.byteLength!==expected.bytes)throw Error('Truncated campus loop');
  if(crypto.subtle){
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
    if(hash!==expected.sha256)throw Error('Campus loop revision mismatch');
  }
  const {scene}=await loader.parseAsync(bytes,'');
  const list=[],materials=new Map();
  scene.name='CampusLoop84';
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry;
    g.computeBoundingSphere();
    if(!g.boundingBox)g.computeBoundingBox();
    const {radius,center}=g.boundingSphere;
    const layer=o.name[0];
    list.push({o,radius,center,background:layer==='H',far:layer==='L'?230:layer==='M'?102:46});
    const input=o.material;
    if(!materials.has(input)){
      const mat=new T.MeshLambertMaterial({name:input.name,side:T.DoubleSide,vertexColors:true,
        color:input.color,map:input.map,transparent:input.transparent,opacity:input.opacity,depthWrite:!input.transparent});
      if(!input.map&&!input.transparent)mat.onBeforeCompile=shader=>weatherStone(shader,air,relief);
      materials.set(input,mat);
    }
    o.material=materials.get(input);
    o.matrixAutoUpdate=false;o.updateMatrix();o.castShadow=false;o.receiveShadow=false;
  });
  for(const input of materials.keys())input.dispose();
  world.add(scene);
  // A road tile can be 150 m long but only a few metres wide. A sphere
  // alone reaches far across the lens. Cache the distance band separately
  // and test the actual world bounds on *every* turn, even when stationary.
  scene.updateMatrixWorld(true);
  scene.traverse(node=>{node.matrixAutoUpdate=false;node.matrixWorldAutoUpdate=false;});
  for(const item of list){
    const {o}=item;
    item.box=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).expandByScalar(.04);
    o.frustumCulled=false;
  }
  const trim=staticTrimmer(list.map(item=>item.o));
  let lastX=Infinity,lastZ=Infinity,prior,sky;
  return (eye,active,low,perspective,frustum)=>{
    scene.visible=active;
    if(!active)return;
    if(prior!==low||sky!==perspective||(lastX-eye.x)**2+(lastZ-eye.z)**2>=.8){
      lastX=eye.x;lastZ=eye.z;prior=low;sky=perspective;
      for(const item of list){
        const {center,radius,far,background}=item;
        const x=eye.x-center.x,z=eye.z-center.z,r=radius+far*(low?.71:1);
        item.near=background?perspective:x*x+z*z<r*r;
      }
    }
    for(let i=0;i<list.length;i++){
      const item=list[i];
      item.o.visible=item.near&&(!frustum||frustum.intersectsBox(item.box));
    }
    if(frustum)trim(frustum);
  };
}
