import * as T from 'three';
import {art} from './public-assets.mjs';
import {weatherAndStride} from './surface.mjs';
import {terrain} from './site.mjs';

// A static local frame for each anchor keeps granite speckle stable on the move.
// The fragment returns display-referred colour in both the campus and the
// planar mirror. Declare the same GLSL3 interface explicitly so a target
// switch cannot link a second, otherwise identical landmark program.
const vary=(io:'in'|'out')=>`
precision highp float;
precision highp int;
precision highp sampler2D;
uniform mat4 viewMatrix;
${io} vec3 localPos,worldPos,face,tint;
${io} vec2 role;
`;
const vertexShader=vary('out')+`
uniform mat4 modelMatrix,projectionMatrix;
uniform mat3 normalMatrix;
in vec3 position,normal;
in vec4 color;
in vec2 uv;
uniform vec4 era28;
// Offsets from the ring. The hoist stays attached at both ends.
// Propagate waves away from each pole, with a short diagonal crease
// across the weave and a freer response at the trailing corner.
vec3 silkOffset92(float u,float t,float mast,float seconds){
  float phase=9.4*u+.871*mast-4.28*seconds;
  float fold=15.86*u-4.186*t-5.27*seconds+.72*mast;
  float gust=sin(phase-1.53*t);
  float corner=sin(1.61*phase+2.984*t);
  float weave=sin(fold+1.21*gust);
  float diagonal=sin(26.6*u-6.35*t-8.36*seconds+1.65*mast);
  float loose=u*(.42+.58*u);
  float roll=.192*gust+.118*corner+.067*weave+.032*diagonal;
  float z=loose*roll-.525*u+.103*u*(1.-u)*weave;
  float lift=.149*sin(phase*.76+.48*t)+.102*sin(phase*1.28-1.26*t)
             +.063*weave+.037*diagonal;
  float y=-1.107*t+u*(lift-.902+.263*t)-.124*u*u;
  float x=u*(1.565-.071*sin(phase*.57)+.103*t-.043*corner);
  return vec3(x,y,z);
}
void main(){
  vec3 pos=position;
  vec3 shadeNormal=normal;
  if(uv.x>24.99&&uv.x<25.9){
    float u=2.*(uv.x-25.), t=uv.y;
    float seconds=era28.x*min(1.4,era28.w);
    float mast=pos.x-1.792*u;
    // Remove the static drape supplied to clients without wind.
    float id=(mast-.089)/1.93;
    float r=4.9*u+1.8*id;
    vec3 rest=vec3(1.792*u,-1.107*t-.095*u*u+.028*sin(r+t)*u,
      (.113*sin(1.32*r-.95*t)+.033*sin(12.5*u+t*2.4+id))*u);
    vec3 sheet=silkOffset92(u,t,mast,seconds);
    pos+=sheet-rest;
    // Compute tangents on the continuously moving surface. Flat face
    // normals on adjacent cloth triangles produced diamond-shaped flashes.
    vec3 a=silkOffset92(u+.001,t,mast,seconds)-sheet;
    vec3 b=silkOffset92(u,t+.001,mast,seconds)-sheet;
    vec3 up=cross(b,a);
    if(dot(up,up)>1.e-15)shadeNormal=normalize(up);
  }
  vec4 world=modelMatrix*vec4(pos,1.);
  localPos=pos;
  worldPos=world.xyz;
  // Also correct for the non-rigid shear on the map's vertical edges.
  face=(vec4(normalMatrix*shadeNormal,0.)*viewMatrix).xyz;
  tint=pow(color.rgb,vec3(1./2.2));
  role=uv;
  gl_Position=projectionMatrix*viewMatrix*world;
  // Keep thin paint legible when a distant, high camera quantises both
  // the bitumen and the markings to the same depth.
  if(uv.x==35.&&pos.y<.1)gl_Position.z-=4.8e-7*gl_Position.w;
}
`;
const landmarkShader=(skySource='')=>vary('in')+`
uniform vec3 cameraPosition;
uniform bool isOrthographic;
layout(location=0) out vec4 landmarkColor;
`+skySource+`
uniform vec4 sun28,cloud28,era28,walk28,eye28,cap28,rim28,campus_eye26,campus_light26;
uniform vec4 reliefBounds;
${skySource?'uniform sampler2D pools93;':''}
uniform sampler2D coast,silk,relief57,engraving;
`+weatherAndStride+`

// DKU_SHARED_LANDMARKS
void main(){
  vec3 c=landmark58(cameraPosition,isOrthographic,vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z));
  if(c.r<-.5)discard;
  ${skySource?`
  if(starry93>.5){
    float kind=floor(role.x+.01);
    if(kind==27.)c=ripple93(c,worldPos,cameraPosition,.59);
    else if(kind<1.5||kind==29.||kind==30.){
      vec3 incident=normalize(worldPos-cameraPosition);
      vec3 n=normalize(face);
      vec3 reflected=reflect(incident,n);
      float glint=pow(1.-clamp(abs(dot(n,incident)),0.,1.),3.);
      c=mix(c,skyPaint93(reflected),.19+.35*smoothstep(.0,.49,reflected.y));
      c+=vec3(.34,.239,.063)*glint;
    }else{
      c*=vec3(.77,.87,1.07);
      if(worldPos.y<1.45)c+=vec3(.57,.297,.049)*texture(pools93,worldPos.xz*vec2(2.5/2048.,2.5/1536.)+.5).r;
    }
  }
  `:''}
  landmarkColor=vec4(c,1.);
}`;

// The small sign is geometry on the upper riser. Rasterise once, using local
// system fonts, and keep the lettering out of both the photo archive and DOM.
function flagMask(){
  const c=document.createElement('canvas');c.width=512;c.height=336;
  const ctx=c.getContext('2d');
  ctx.fillStyle='black';ctx.fillRect(0,0,c.width,c.height);
  ctx.save();ctx.translate(48,17);ctx.scale(.86,.926);
  ctx.fillStyle='white';ctx.beginPath();
  ctx.moveTo(59,209);ctx.lineTo(120,108);ctx.lineTo(181,209);ctx.closePath();ctx.fill();
  ctx.fillStyle='black';ctx.beginPath();ctx.moveTo(87,163);
  ctx.quadraticCurveTo(117,170,120,210);ctx.quadraticCurveTo(122,170,153,163);
  ctx.lineTo(155,166);ctx.quadraticCurveTo(127,176,121,211);ctx.lineTo(118,211);
  ctx.quadraticCurveTo(114,175,85,165);ctx.fill();
  ctx.fillStyle='white';ctx.font='32px "STKaiti","Microsoft YaHei",serif';
  ctx.fillText('昆 山 杜 克 大 学',194,147,226);
  ctx.font='bold 26px "Times New Roman",serif';
  ctx.fillText('DUKE KUNSHAN',194,177,224);
  ctx.font='bold 21px "Times New Roman",serif';
  ctx.fillText('U N I V E R S I T Y',194,202,212);
  ctx.restore();
  const tex=new T.CanvasTexture(c);tex.flipY=false;tex.anisotropy=4;
  return tex;
}
function makeSign(){
  const c=document.createElement('canvas');c.width=768;c.height=96;
  const g=c.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  g.fillStyle=g.strokeStyle='#000';g.lineWidth=6;
  g.beginPath();g.arc(46,48,33,0,Math.PI*2);g.stroke();
  g.beginPath();g.moveTo(23,25);g.lineTo(69,71);g.stroke();
  g.font='bold 57px "Arial", "Microsoft YaHei", sans-serif';
  g.textBaseline='middle';g.fillText('NO CLIMBING  禁止攀爬',96,54,663);
  const tex=new T.CanvasTexture(c);
  tex.flipY=false;tex.anisotropy=4;
  return tex;
}

const digest='__LANDMARKS_SHA256__';
const oldGate=new Set(['DKU South Gate | rippled reflecting water','DKU South Gate | raised campus marker letters',
  'DKU South Gate | reflecting basin coping and campus marker','East fluted shell','West fluted shell','Stone plinth',
  'DKU South Gate | panel seams, welds and shoes',
  'DKU South Gate | individually laid granite plinth pavers',
  'DKU South Gate | arch reveal trim and flush base fasteners',
  'FD2 | South | Plinth panel joints']);
const oldHill=['fwCrownSteps','fw48Dome','fw50Observatory'];

// The main east-west avenue has a separate, raised kerb and gutter.
// Ease the last six stones at the west mouth back to the new inside line.
// All changes stay inside the old bounds and affect only this one instance.
function alignJunction(s,flowers,entry){
  const key='fw49Asphalt10',placements=s.data.iris.campus[key];
  const p=flowers.courtBatches[key]?.geometry.attributes.position;
  if(!p||placements?.length!==1)return;
  const [x,,z,scale,rotation]=placements[0];
  if(scale!==1||rotation!==0)return;
  const seam=135.27;
  const shift=entry.center[0]-entry.drive.axis-entry.drive.inner+.065-seam;
  if(shift<=0||shift>=2.3)return;
  for(let i=0;i<p.count;i++){
    const east=x+p.getX(i),south=z+p.getZ(i);
    if(south<161.21||south>161.94||east<127.70||east>142.84)continue;
    const delta=shift*(1.-Math.abs(east-seam)/7.57);
    p.setX(i,p.getX(i)+delta);
  }
  p.needsUpdate=true;
}

async function readPack(loader){
  const response=await art('pack/landmarks.bin');
  if(!response.ok)throw Error('Cannot read landmark geometry');
  const bytes=await response.arrayBuffer();
  if(crypto.subtle){
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
    if(hash!==digest)throw Error('Unexpected landmark revision');
  }
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return loader.parseAsync(await new Response(stream).arrayBuffer(),'');
}
export async function survey(loader){
  if(!globalThis.DecompressionStream)return null;
  const {scene}=await readPack(loader);
  return {scene};
}

// The Pacific-centred relief already has detailed coastlines. Grade both
// that mesh and the nozzles instead of making a second set of continents.
function incline(model,grade,material){
  const roots=[];
  model.traverse(o=>{
    if(o.userData.name==='DKU South Gate | raised stainless continents, Pacific-centred'||
       o.userData.name==='DKU South Gate | fountain nozzle rows')roots.push(o);
  });
  if(roots.length!==2)throw Error('Missing entrance relief');
  const tilt=new T.Matrix4().set(1,0,0,0, 0,1,-grade,189.78*grade, 0,0,1,0, 0,0,0,1);
  // These two uncompensated meshes are direct children of the static GLB root.
  for(const part of roots){
    part.updateMatrix();
    part.matrix.premultiply(tilt);
    // environment() froze matrixWorld on every node, including the two
    // child meshes of the relief. Keep the cached and local transforms in sync.
    const map=part.userData.name.includes('raised stainless');
    let layer=0;
    part.traverse(o=>{
      if(map&&o.isMesh){
        // Preserve authored positions, indices and mesh compression. Both
        // submeshes use the same input layout as the new stone and metal.
        const g=o.geometry,count=g.attributes.position.count;
        // Match the Float32 role channel of the other entrance meshes.
        // Raw U8 (29/30, 1) made ANGLE compile another vertex layout
        // synchronously on the first raised letter. Values stay exact.
        const role=new Float32Array(count*2),kind=29+layer++;
        for(let i=0;i<count;i++){role[i*2]=kind;role[i*2+1]=1;}
        g.setAttribute('uv',new T.BufferAttribute(role,2));
        g.setAttribute('color',new T.BufferAttribute(new Uint8Array(4*count).fill(255),4,true));
        o.material=material;
      }
      o.matrixWorld.premultiply(tilt);
      o.matrixWorldNeedsUpdate=false;
    });
  }
}

function markMaterial(uniforms,steel,skySource=''){
  return new T.RawShaderMaterial({
    glslVersion:T.GLSL3,name:steel?'Gate steel':'Landmarks',vertexColors:true,side:T.DoubleSide,toneMapped:false,
    defines:{DKU_GATE_STEEL:steel?1:0},uniforms,vertexShader,fragmentShader:landmarkShader(skySource)
  });
}
// Submit the two programs with the initial sky, while geometry is still
// being decoded. The exported relief uses four-component vertex colours.
export function primeLandmarks(renderer,camera,world,skySource=''){
  const g=new T.BufferGeometry();
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(4),4));
  const markers=[false,true].map(steel=>new T.Mesh(g,markMaterial({},steel,skySource)));
  const queue=Promise.allSettled(markers.map(o=>renderer.compileAsync(o,camera,world)));
  return ()=>queue.then(()=>{g.dispose();for(const o of markers)o.material.dispose();});
}

// Landmarks are siblings of the campus model and therefore miss its static
// culling pass. Only independent, main-layer geometries can carry a private
// drawRange. The cloth role (25) moves in the vertex shader, so leave the
// entire mesh intact even when the rest pose falls outside the lens.
export function staticLandmarks121(meshes){
  const used=new Set(),shared=new Set();
  for(const o of meshes){
    if(used.has(o.geometry))shared.add(o.geometry);
    used.add(o.geometry);
  }
  return meshes.filter(o=>{
    const g=o.geometry,uv=g.attributes.uv;
    if(o.layers.mask!==1||o.isSkinnedMesh||o.isInstancedMesh||g.morphAttributes.position||
       shared.has(g)||!uv||uv.count!==g.attributes.position.count)return false;
    for(let i=0;i<uv.count;i++){
      const role=uv.getX(i);
      if(role>24.99&&role<25.9)return false;
    }
    return true;
  });
}

// A map click or interaction ray can target a triangle outside the range
// drawn by the previous frame. Always pick from the full authored mesh.
export function landmarkHit121(ray,pickables){
  const ranges=pickables.map(o=>({...o.geometry.drawRange}));
  try{
    for(const o of pickables)o.geometry.setDrawRange(0,Infinity);
    return ray.intersectObjects(pickables,false)[0];
  }finally{
    for(let i=0;i<pickables.length;i++)
      pickables[i].geometry.setDrawRange(ranges[i].start,ranges[i].count);
  }
}

export function install(pack,world,model,s,j,shore,flowers,finishes,outdoor,renderer,skySource=''){
  if(!pack||!shore.legacyDome)return null;
  const {scene}=pack,sites=scene.userData;
  const retired=[];
  model.traverse(o=>{if(oldGate.has(o.userData.name))retired.push(o);});
  if(retired.length!==oldGate.size||shore.legacyDome.length!==2||!oldHill.every(k=>flowers.courtBatches[k]))
    throw Error('Landmark anchors do not match this edition');
  const platform=terrain(s,sites);
  const engraving=makeSign(),silk=flagMask();
  const {left,top,w,h,cells}=sites.entry.relief;
  const coast=new T.DataTexture(platform.heights,w,h,T.RedFormat);
  coast.magFilter=coast.minFilter=T.LinearFilter;coast.needsUpdate=true;
  const uniforms={...outdoor,coast:{value:coast},reliefBounds:{value:new T.Vector4(left,top,cells/w,cells/h)},
      silk:{value:silk},engraving:{value:engraving},relief57:finishes.relief57,campus_eye26:finishes.eye,campus_light26:finishes.light};
  const material=markMaterial(uniforms,false,skySource),steel=markMaterial({...uniforms},true,skySource);
  if(finishes.coverage?.userData.pinLandmarks){
    // Use identical vertex positions, including lane paint and moving cloth.
    // landmark58 only cuts metal near the line of sight. On a perspective
    // camera it rejects at 0.025 / 1.05 metres. Withhold coverage from
    // the entire, slightly wider cylinder, regardless of the surface role.
    const depth=new T.RawShaderMaterial({
      name:'Landmark coverage',glslVersion:T.GLSL3,side:T.DoubleSide,
      colorWrite:false,toneMapped:false,vertexShader,
      uniforms:{campus_eye26:uniforms.campus_eye26,era28:uniforms.era28},
      fragmentShader:`precision highp float;
        uniform vec3 cameraPosition;
        uniform vec4 campus_eye26;
        in vec3 worldPos;
        layout(location=0) out vec4 c;
        void main(){
          if(campus_eye26.w>0.){
            vec3 look=normalize(cameraPosition-campus_eye26.xyz);
            vec3 rel=worldPos-campus_eye26.xyz;
            float ahead=dot(rel,look);
            if(ahead>0.&&length(rel-ahead*look)<1.10)discard;
          }
          c=vec4(0.);
        }`
    });
    finishes.coverage.userData.pinLandmarks(material,depth);
  }
  const pickables=[],zone=[];
  const sources=new Set();
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const {site,level,name}=o.userData;
    const data=sites[site];
    if(!data||!['detail','body','sign'].includes(level))throw Error('Unexpected site metadata');
    sources.add(o.material);
    o.material=name==='Gate.Pleats'?steel:material;
    o.geometry.computeBoundingSphere();o.geometry.computeBoundingBox();
    o.updateMatrix();o.matrixAutoUpdate=false;
    const long=site==='tower';
    const detail=level==='detail';
    const limit=level==='sign'?113:detail?(long?37:32):(long?570:235);
    zone.push({o,x:data.center[0],z:data.center[2],limit,detail});
    if(detail||site==='entry')return;
    o.userData.place=name==='Gate.Pleats'?'point:tower':name==='Observatory.Shutters'?'place:duke-kunshan-observatory':'';
    pickables.push(o);
  });
  if(pickables.length!==4)throw Error('Missing landmark surface');
  for(const m of sources)m.dispose();
  // Compile with the main scene and upload the samplers before gameplay.
  renderer.initTexture(silk);renderer.initTexture(engraving);
  renderer.initTexture(coast);
  incline(model,sites.entry.grade,material);
  for(const o of [...retired,...shore.legacyDome])o.removeFromParent();
  const [x,,z]=sites.entry.center;
  const apron=(a,b)=>Math.abs(a-x)>18.8&&Math.abs(a-x)<28.75&&b>z+.8&&b<z+22.11;
  const lane=(a,b)=>Math.abs(a-x)>28.8&&Math.abs(a-x)<37.91&&b>z-11.12&&b<z+41.04;
  // Retire only decorations on the new stone and tarmac. Keep the original
  // room data intact in case the user loads a different pack.
  flowers.retire(oldHill,new Map([
    ['bed0',apron],['bed2',apron],['lantern',(a,b)=>Math.abs(a-x)<28.5&&Math.abs(b-z)<.57],
    ['fwPath320',lane],['fwGrate',lane],['fwWell',lane]
  ]));
  const boxes={...s.data.scenes.campus.boxes};
  boxes.ad684b=boxes.ad684b.filter(([a,,b])=>!apron(a,b));
  scene.name='Landmarks';
  world.add(scene);scene.updateMatrixWorld(true);
  s.grids.campus=platform.bits;
  s.terrain=platform;
  alignJunction(s,flowers,sites.entry);
  finishes.entryLanes.value=true;
  platform.relocate(s);platform.relocate(j);
  function update(point,visible,eco){
    scene.visible=visible;
    if(!visible)return;
    for(const item of zone){
      const {o,x,z,limit,detail}=item;
      const radius=limit*(eco&&detail?.7:1)+(o.visible&&detail?3:0);
      o.visible=(point.x-x)**2+(point.z-z)**2<radius*radius;
    }
  }
  function pick(ray){
    const hit=landmarkHit121(ray,pickables);
    if(!hit)return {};
    return {place:hit.object.userData.place,distance:hit.distance};
  }
  const static121=staticLandmarks121(zone.map(item=>item.o));
  return {update,pick,boxes,static121,dispose(){coast.dispose();engraving.dispose();silk.dispose();}};
}
