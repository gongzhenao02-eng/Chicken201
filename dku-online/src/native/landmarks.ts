import * as T from 'three';
import {art} from './public-assets.mjs';
import {weatherAndStride} from './surface.mjs';
import {terrain} from './site.mjs';

// A static local frame for each anchor keeps granite speckle stable on the move.
// All colour calculations use the same display-referred space as the campus.
const vary=`
varying vec3 localPos,worldPos,face,tint;
varying vec2 role;
`;
const vertexShader=vary+`
uniform vec4 era28;
void main(){
  vec3 pos=position;
  if(uv.x>24.99&&uv.x<25.9){
    float u=2.*(uv.x-25.), t=uv.y;
    float seconds=era28.x*min(1.4,era28.w);
    float phase=7.8*u+pos.x*.23-3.61*seconds;
    pos.z+=u*(.091*sin(phase-1.31*t)+.063*sin(phase*1.72+2.76*t));
    pos.y+=u*(.055*sin(phase*.71+.48*t)+.041*sin(phase*1.25-1.36*t));
    pos.x-=u*u*(.067+.045*sin(phase*.51));
  }
  vec4 world=modelMatrix*vec4(pos,1.);
  localPos=pos;
  worldPos=world.xyz;
  // Also correct for the non-rigid shear on the map's vertical edges.
  face=(vec4(normalMatrix*normal,0.)*viewMatrix).xyz;
  tint=pow(color.rgb,vec3(1./2.2));
  role=uv;
  gl_Position=projectionMatrix*viewMatrix*world;
  // Keep thin paint legible when a distant, high camera quantises both
  // the bitumen and the markings to the same depth.
  if(uv.x==35.&&pos.y<.1)gl_Position.z-=4.8e-7*gl_Position.w;
}
`;
const landmarkShader=(skySource='')=>skySource+vary+`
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
  gl_FragColor=vec4(c,1.);
}`;

// The small sign is geometry on the upper riser. Rasterise once, using local
// system fonts, and keep the lettering out of both the photo archive and DOM.
function flagMask(){
  const c=document.createElement('canvas');c.width=512;c.height=336;
  const ctx=c.getContext('2d');
  ctx.fillStyle='black';ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle='white';ctx.beginPath();
  ctx.moveTo(59,209);ctx.lineTo(120,108);ctx.lineTo(181,209);ctx.closePath();ctx.fill();
  ctx.fillStyle='black';ctx.beginPath();ctx.moveTo(87,163);
  ctx.quadraticCurveTo(117,170,120,210);ctx.quadraticCurveTo(122,170,153,163);
  ctx.lineTo(155,166);ctx.quadraticCurveTo(127,176,121,211);ctx.lineTo(118,211);
  ctx.quadraticCurveTo(114,175,85,165);ctx.fill();
  ctx.fillStyle='white';ctx.font='bold 38px "STKaiti","Microsoft YaHei",serif';
  ctx.fillText('昆 山 杜 克 大 学',204,162,258);
  ctx.font='bold 19px "Times New Roman",serif';ctx.fillText('DUKE KUNSHAN UNIVERSITY',204,195,258);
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
        const role=new Uint8Array(count*2),kind=29+layer++;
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
  const material=new T.ShaderMaterial({
    name:'Landmarks',vertexColors:true,side:T.DoubleSide,toneMapped:false,
    uniforms:{...outdoor,coast:{value:coast},reliefBounds:{value:new T.Vector4(left,top,cells/w,cells/h)},silk:{value:silk},engraving:{value:engraving},
      relief57:finishes.relief57,campus_eye26:finishes.eye,campus_light26:finishes.light},
    vertexShader,fragmentShader:landmarkShader(skySource)
  });
  const pickables=[],zone=[];
  const sources=new Set();
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const {site,level,name}=o.userData;
    const data=sites[site];
    if(!data||!['detail','body','sign'].includes(level))throw Error('Unexpected site metadata');
    sources.add(o.material);
    o.material=material;o.geometry.computeBoundingSphere();o.geometry.computeBoundingBox();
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
    const hit=ray.intersectObjects(pickables,false)[0];
    if(!hit)return {};
    return {place:hit.object.userData.place,distance:hit.distance};
  }
  return {update,pick,boxes,dispose(){coast.dispose();engraving.dispose();silk.dispose();}};
}
