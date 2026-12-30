import {pressure113,adapterHints,parkTransforms113} from './pacing113.mjs';
import {guideMotion} from './guideMotion105.mjs';
import {prepareBuffers} from './stream105.mjs';
import {prepareCrowns,warmShared,stageMap,reflectBindings,skinLayout105,guardWarmup122} from './warm105.mjs';
import {fieldHouse,fieldProgram} from './arena111.mjs';
import {approach122} from './stairs122.mjs';
import {follow122,landingView122,loadColumns122,openRoof122,shoulder122} from './camera122.mjs';
import {build119,planProgram119} from './interiors119.mjs';
import {windowView122,setGlass122} from './windows122.mjs';
import {resolveAir as outsideAir122} from './elements.mjs';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {publicInterior,publicLens122,lobbyApproach122} from './hallways107.mjs';
import {drawRoom118} from './room118.mjs';
import {rooms101} from './rooms101.mjs';
import {hall94} from './hall94.mjs';
import {profiler94} from './profile94.mjs';
import {createStarry93,skySource93} from './starry93.mjs';
import {appleDesktop,outdoorHeight,targetRatio} from './resolution.mjs';
import {installApproaches} from './approaches.mjs';
import {installWaterways,poolY} from './waterways.mjs';
import {installPools,ib} from './ib-pools.mjs';
import {sunlight92,aperture92} from './daylight.mjs';
import {campusLibrary} from './regions86.mjs';
import {spatialPasses117} from './spatial117.mjs';
import {campusOcclusion} from './occlusion86.mjs';
import {surveyTrimmer,staticTrimmer} from './trim85.mjs';
import {skipRetiredGroves,parseCampus119} from './geometry85.mjs';
import {campusBatches,exteriorBoxes121} from './blocks85.mjs';
import {nearbyPeople120} from './people120.mjs';
import {npcActors} from './npc-director/actors.mjs';
import {districts} from './distance36.mjs';
import {installLoop,primeLoop} from './loop83.mjs';
import {art,mapTexture} from './public-assets.mjs';
import {address} from './passage.mjs';
import {elements} from './elements.mjs';
import {roleItems120} from './role-items120.mjs';
import {architecture,court,removeLegacyGroves,contact} from './iris.mjs';
import {warmLeaves117} from './leaf117.mjs';
import {surfaces,primeArrival} from './surface.mjs';
import {environment,crispRatio93} from './climate.mjs';
import {thresholds} from './doors.mjs';
import {company} from './cast.mjs';
import * as T from 'three';
import {MeshoptDecoder} from '../vendor/meshopt_decoder.module.js';
import {shoreline} from './shore.mjs';
import {install,survey,primeLandmarks} from './landmarks.mjs';
import type {Motion} from './motion.mjs';
import {terrainEye} from './orbit.mjs';
import type {Journal} from './save.mjs';
// IMG_5015. Four segmented granite lips with a bevel over the riser
// and a shadow reveal below. Keep the abrasive strip and lamps exposed.
// Match innovation65.BRIDGE, including the top landing as the fourth step.
function ibNosing(material){
  const vertices:number[]=[],colours:number[]=[],indices:number[]=[];
  const section=[[.021,.002,.74],[.035,.002,.78],[.042,-.005,.87],
                 [.042,-.032,.67],[.038,-.038,.54],[.012,-.045,.36]];
  for(let j=0;j<4;j++){
    const y=.575-j*.13,z=111.125-j*.5;
    for(let i=0;i<6;i++){
      const x=-151.1+i*5.6/6;
      for(let k=1;k<section.length;k++){
        const start=vertices.length/3;
        for(const [depth,height,tone] of section.slice(k-1,k+1)){
          for(const dx of [.004,5.6/6-.004]){
            vertices.push(x+dx,y+height,z-depth);
            colours.push(tone**2.2,(tone*.994)**2.2,(tone*.959)**2.2);
          }
        }
        indices.push(start,start+1,start+2,start+2,start+1,start+3);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  g.setIndex(indices);g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);
  mesh.name='IB north · granite stair edges';
  return mesh;
}
export async function view(canvas:HTMLCanvasElement,s:Motion,j:Journal,orbit,npcDirector=null,npcCast=[],stage:(step:number)=>void=()=>{}){
  const params=new URLSearchParams(location.search);
  const safe=params.get('safe')==='1';
  // All desktop quality levels use the calibrated finish. The previous
  // diagnostic shader is only for explicit comparisons. Even async links
  // of that shader can block navigation for minutes on D3D11 drivers.
  const wantsDetail=()=>params.get('detail')==='full'&&!['mobile','low'].includes(s.prefs.quality);
  // Thin slats, handrails and mullions need edge samples even with the
  // entry shader. Keep the low-cost framebuffer on mobile / safe launches.
  const edgeSampling=!safe&&!['mobile','low'].includes(s.prefs.quality);
  const r=new T.WebGLRenderer({canvas,antialias:edgeSampling,alpha:false});
  const buildingLifetime=new AbortController();
  guardWarmup122(r,buildingLifetime.signal);
  const perf94=profiler94(s);
  perf94?.attach(r);
  const gl=r.getContext(),apple=appleDesktop(gl,navigator),adapt=outdoorHeight();
  const windows=/Windows/i.test(navigator.userAgent);
  const {software,paceTablet,regularCrowns,warmExterior,settleExterior}=adapterHints(gl,windows),pressure=pressure113(software);
  // Pick a stable shader family before the first compile. A transient
  // slow frame must not flip thousands of meshes to a new GPU program.
  const cpuAuto=()=>software&&s.prefs.quality==='dynamic'&&!wantsDetail();
  const compact=()=>safe||cpuAuto()||s.prefs.quality==='mobile'||s.prefs.quality==='low';
  const limit=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),...gl.getParameter(gl.MAX_VIEWPORT_DIMS));
  r.outputColorSpace=T.SRGBColorSpace;
  r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.035;
  const world=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,.1,1500);
  const outdoor=elements(T);
  outdoor.fields.opening122={value:new T.Vector4()};
  const exhibition=s.gallery?hall94(world,s,j,windows&&!safe&&!software?r:null):null;
  const residences=s.dorm?rooms101(world,s,j,windows&&!safe&&!software?r:null):null;
  const night93=createStarry93(s.data);
  Object.assign(outdoor.fields,night93.fields);
  world.add(night93.lamps);
  const sunlight=sunlight92(s.data,outdoor.fields,compact);
  const aperture=aperture92(world,outdoor.fields);
  const air={...outdoor.fields,zenith:{value:new T.Vector3()},horizon:{value:new T.Vector3()},sunAxis:{value:new T.Vector3()}};
  const dome=new T.Mesh(new T.SphereGeometry(336,24,12),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,toneMapped:false,uniforms:air,
    vertexShader:`varying vec3 direction;
    void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader:`varying vec3 direction;
    uniform vec4 sun28,cloud28,era28,walk28,eye28,cap28,rim28;
    uniform vec3 zenith,horizon,sunAxis;
    // DKU_SHARED_HORIZON
    ${skySource93}
    void main(){
      if(starry93>.5)gl_FragColor=vec4(firmament93(direction),1.);
      else gl_FragColor=vec4(daylight(direction,zenith,horizon,sunAxis),1.);
    }`
  }));
  dome.renderOrder=20;
  world.add(dome);
  const chase=new T.PerspectiveCamera(48,1,.09,1500);
  let cam=ortho,pull=0,distance=5.35;
  const frustum=new T.Frustum(),matrix=new T.Matrix4();
  const trail=new T.InstancedMesh(new T.OctahedronGeometry(.155,0),new T.MeshBasicMaterial({toneMapped:false}),2400);
  // Use the per-instance colour branch before the first route is requested.
  trail.setColorAt(0,new T.Color());
  trail.frustumCulled=false;trail.count=0;world.add(trail);
  const routePalette=[0xffc65c,0x8fe0c4,0xffe7a3].map(c=>new T.Color(c));
  let drawn=null;
  function trace(){
    const inAB=!!s.ab?.active();
    const path=inAB&&s.ab.wayline||s.path;
    if(drawn===path)return;
    drawn=path;let n=0;
    const m=new T.Matrix4();
    for(let i=1;i<(drawn?.length||0)&&n<2400;i++){
      const [a,b]=drawn[i-1],[x,y]=drawn[i],len=Math.hypot(x-a,y-b);
      for(let j=0;j<len&&n<2400;j+=2.3){
        const [u,v]=s.world(a+j*(x-a)/len,b+j*(y-b)/len);
        const h=s.ab?.active()?(drawn[i-1][2]||0)+((drawn[i][2]||0)-(drawn[i-1][2]||0))*(j/len):s.scene==='campus'?cast.ground(u,v):0;
        trail.setMatrixAt(n,inAB?m.makeScale(.39,.175,.39).setPosition(u,h+.088,v):m.makeTranslation(u,h+.17,v));
        trail.setColorAt(n,routePalette[n%routePalette.length]);n++;
      }
    }
    trail.count=n;trail.instanceMatrix.needsUpdate=true;if(trail.instanceColor)trail.instanceColor.needsUpdate=true;
  }
  const key=new T.DirectionalLight(),fill=new T.DirectionalLight(0x9ad8c6,.22),ambient=new T.HemisphereLight(0xfff6dd,0x75969b);
  key.position.set(90,180,65);
  fill.position.set(-80,95,-65);world.add(ambient,key,fill);
  // Overlap the shared region table with the independent indexed campus.
  const point86=s.scene==='campus'?s.world(s.x,s.y):s.world(s.data.spawn.x,s.data.spawn.y,'campus');
  const leavesReady=warmLeaves117(art);
  const prepared=campusLibrary(s.data,point86).then(lib=>{
    if(s.scene==='campus'&&j.view===4&&!s.closeup&&!s.sight&&!s.ab?.active())
      lib.stream.prime(s.data.iris.campus,orbit.yaw,orbit.elevation(j.view),innerWidth/Math.max(1,innerHeight));
    return lib;
  });
  prepared.catch(()=>{}); // rethrown by court, including early request failures
  // Submit the shared entry programs while geometry is in flight.
  // On synchronous drivers use the single ordinary compilation pass.
  const warmLinks=warmExterior&&navigator.hardwareConcurrency>8;
  // A Windows touch laptop can have the very same D3D11 driver as the
  // desktop input path. Reuse its measured warm-link policy. Keep coarse
  // controls, touch resolution and other adapters on their usual paths.
  const splitEntry=windows&&!safe&&!software&&(warmLinks||!matchMedia('(pointer: coarse)').matches)&&!params.has('noPalette');
  const arrivalPrime=!compact()&&!s.ab?.active()&&r.extensions.has('KHR_parallel_shader_compile')?primeArrival(r,chase,world,dome,splitEntry?s.data.finishes:null,warmLinks):null;
  const releaseMarks=arrivalPrime?primeLandmarks(r,chase,world,skySource93):null;
  const offscreen47=new T.WebGLRenderTarget(16,10,{depthBuffer:true});
  const releaseLoop=arrivalPrime&&windows&&!software&&!safe?
    primeLoop(r,chase,world,outdoor.fields,edgeSampling?offscreen47:null):null;
  await MeshoptDecoder.ready;
  MeshoptDecoder.useWorkers(2);
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let asset;
  try{
    const res=await art('../assets/dku-campus-geometry.glb');
    if(!res.ok)throw Error('Campus model HTTP '+res.status);
    const bytes=await res.arrayBuffer();
    if(crypto.subtle && Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')!==s.data.modelHash)throw Error('model hash');
    loader.register(skipRetiredGroves);
    try{asset=await parseCampus119(loader,bytes);}
    finally{loader.unregister(skipRetiredGroves);}
  }catch(error){
    prepared.then(lib=>lib.stream.dispose(),()=>{});
    buildingLifetime.abort();perf94?.detach();r.dispose();
    throw Object.assign(Error('Campus model unavailable: '+error.message,{cause:error}),{code:'CAMPUS_MODEL'});
  }
  const model=asset.scene;
  let field122=null;
  loadColumns122(art).then(field=>{field122=field;}).catch(()=>{
    console.warn('Using conservative stand grid for camera clearance');
  });
  stage(1);
  let indoor=null,abLoad=null,nearEye=false;
  function loadAB(){
    const {signal}=buildingLifetime;
    if(!s.ab||signal.aborted)return;
    const ab=s.ab;
    return abLoad??=import('./ab/appearance.mjs').then(x=>
      x.mount(world,loader,s,r,chase,ab,safe?null:offscreen47,night93.fields,skySource93,signal,
        ()=>ab.active()||!!document.querySelector('#tablet.raised,dialog[open]'))
    ).then(m=>{
      if(signal.aborted||s.ab!==ab){m?.dispose();abLoad=null;return;}
      return indoor=m;
    }).catch(error=>{
      if(signal.aborted)return;
      console.warn('Retaining the previous Academic Building interior',error);
      ab.failed=true;
      if(s.ab===ab)ab.detach();
      abLoad=null;scene='';
    });
  }
  // Both clients load the same decoded geometry. convert.mjs applies the
  // library pivot and scale once, before addressPanes46 and the path survey.
  removeLegacyGroves(model);
  world.add(model);
  const climate=environment(T,model,s,j,software);let scale=0,boost=false;
  const cover84={value:null};
  const lakeLayer=3,plazaLayer=4,fountainLayer=5,readingLayer=6,visitorLayer=7,canalLayer=8,galleryLayer=9;
  // The reeds and stone returns use Lambert materials. Their lights must
  // also be visible to the secondary camera, even below the waterline.
  for(const light of [ambient,key,fill]){
    light.layers.enable(lakeLayer);light.layers.enable(readingLayer);light.layers.enable(visitorLayer);light.layers.enable(canalLayer);light.layers.enable(galleryLayer);light.layers.enable(plazaLayer);light.layers.enable(fountainLayer);
  }
  const ringGeometry=installLoop(world,loader,s.data,outdoor.fields,cover84,lakeLayer,readingLayer,plazaLayer,visitorLayer,canalLayer,galleryLayer);
  // These packs and the campus map share layout119. Each decoder owns
  // its ArrayBuffer. Authored and compressed AB files keep the GLTF loader.
  const staticPacks={parseAsync:(bytes:ArrayBuffer)=>parseCampus119(loader,bytes)};
  const surveyPack=survey(staticPacks).catch(e=>{console.warn('Retaining original landmarks',e);return null;});
  const upgrade=shoreline(T,staticPacks,world,model,s.data,outdoor.fields,skySource93).catch(e=>{
    console.warn('Retaining original exterior',e);return ()=>{};
  });
  const [cast,flowers,finishes]=await Promise.all([
    company(world,s,j),court(world,s.data,outdoor.fields,prepared,leavesReady),
    surfaces(world,asset,s.data,r,outdoor.fields,compact,arrivalPrime?.palette,settleExterior,arrivalPrime?.exterior)
  ]);
  const selectPeople=npcDirector?nearbyPeople120(s,cast,T):null;
  const guides=npcDirector?npcActors({world,canvas,s,director:npcDirector,cast:npcCast,ground:cast.ground,
    decorate:(rec,scene,root)=>roleItems120(rec,scene,root,contact),
    guideMotion,previews122:true,prepareGeometry:software?null:skinLayout105,
    stageTexture:safe||software?null:(map,next,valid)=>stageMap(r,map,next,()=>valid()&&!gl.isContextLost())}):null;
  flowers.bindSurvey(finishes);
  const shore=await upgrade;
  world.getObjectByName('Waterfront')?.traverse(o=>{
    if(o.material?.isMeshStandardMaterial)openRoof122(o.material,outdoor.fields.opening122);
  });
  cover84.value=finishes.relief57.value;
  // The perimeter and the main terrain share one reflection target. Null
  // the source on both during a reflection, including the first wet frame.
  Object.assign(outdoor.fields,finishes.reflection);
  const drawLoop=await ringGeometry;
  let sites=null;
  try{sites=install(await surveyPack,world,model,s,j,shore,flowers,finishes,outdoor.fields,r,skySource93);}
  catch(e){console.warn('Could not install landmarks',e);}
  // A multi-material node may contain a child mesh whose generated name
  // collides with the name of a different tier. Select authored nodes only.
  const retired=new Set(s.data.fieldReplace);
  const obsolete=[];
  model.traverse(o=>{
    if(o.userData['Campus group']==='Athletics grandstand'&&retired.has(o.userData.name))obsolete.push(o);
  });
  if(obsolete.length!==retired.size||new Set(obsolete.map(o=>o.userData.name)).size!==retired.size)
    throw Error('Athletics name mismatch');
  for(const node of obsolete)node.removeFromParent();
  const sheet47=flowers.courtBatches.fwMirror;
  const layer47=2,profile47=s.data.court47;
  const mirror47=new T.PerspectiveCamera();
  mirror47.layers.set(layer47);
  const deleted47=new Set(profile47.retire);
  const hide47=[];
  model.traverse(o=>{
    const name=o.userData.name;
    if(!name)return;
    if(deleted47.has(name)){
      hide47.push(o);return;
    }
    if(/^(AB |IB |LIB )\|/.test(name)||['Projecting white roof with open sunshade bays','Bowed east atrium curtain wall','Lake terrace podium'].includes(name)){
      o.traverse(v=>{if(v.isMesh)v.layers.enable(layer47);});
    }
  });
  if(hide47.length!==deleted47.size)throw Error('Water court geometry mismatch');
  for(const ob of hide47)ob.traverse(v=>{v.visible=false;v.layers.disableAll();});
  dome.layers.enable(layer47);
  for(const name of ['fw47Lobby','fw47South','fwLetters','fw47Clamps','fw47Board','fw47Gate','fw47Sill','fw68AB','fw63Island','fw67Academic']){
    flowers.courtBatches[name]?.layers.enable(layer47);
  }
  const fields47={...night93.fields,sourceVP47:{value:new T.Matrix4()},reproject47:{value:false},mirror47:{value:offscreen47.texture},time47:{value:0},live47:{value:false},
    rain47:{value:0},night47:{value:0}};
  sheet47.material=new T.ShaderMaterial({uniforms:fields47,toneMapped:false,side:T.DoubleSide,
    vertexShader:`uniform mat4 sourceVP47;
    uniform bool reproject47;
    varying vec3 p47;
    varying vec4 clip47;
    void main(){
      p47=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(p47,1.);
      // The horizontal sheet uses the source camera's screen coordinates
      // with reversed Y. Keep them anchored to the pool between updates.
      clip47=reproject47?sourceVP47*vec4(p47,1.):gl_Position;
    }`,
    fragmentShader:`varying vec3 p47;
    varying vec4 clip47;
    uniform bool live47;
    uniform sampler2D mirror47;
    uniform float rain47,night47,time47;
    // DKU_SHARED_COURT
    ${skySource93}
    void main(){
      vec2 uv=clip47.xy/clip47.w*vec2(.5,-.5)+.5;
      vec3 water=court47(p47,cameraPosition,uv,night47);
      if(starry93>.5)water=ripple93(water,p47,cameraPosition,live47?.39:.77);
      gl_FragColor=vec4(water,1.);
    }`});
  const forward47=new T.Vector3(),buffer47=new T.Vector2(),last47=new T.Matrix4();
  sheet47.material.userData.affine120=true;
  const poolBounds=new T.Box3();
  const sourceEye47=new T.Vector3(),sourceAxis47=new T.Vector3();
  let then47=-1,lastFov47=0,lastAspect47=0,poolVersion=-1;
  function nearCourt47(cam){
    const eye=cam.position;
    return !safe&&model.visible&&cam.isPerspectiveCamera&&eye.y>profile47.level+.02&&
      eye.y<52&&Math.abs(eye.x+66)<95&&Math.abs(eye.z-30)<125;
  }
  function poolInView(){
    // The broad-phase plant/prop culler uses a sphere. This pool is long
    // and narrow, so its sphere can still intersect well behind the camera.
    if(poolVersion!==sheet47.instanceMatrix.version){
      sheet47.computeBoundingBox();
      poolVersion=sheet47.instanceMatrix.version;
    }
    poolBounds.copy(sheet47.boundingBox).applyMatrix4(sheet47.matrixWorld).expandByScalar(.1);
    return frustum.intersectsBox(poolBounds);
  }
  const corner47=new T.Vector3();
  let sparse47=false;
  function coverage47(cam){
    const a=poolBounds.min,b=poolBounds.max;
    let l=1,t=1,r=-1,d=-1;
    for(let i=0;i<8;i++){
      corner47.set(i&1?a.x:b.x,i&2?a.y:b.y,i&4?a.z:b.z).project(cam);
      if(corner47.z>1||corner47.z< -1)return 1;
      l=Math.min(l,corner47.x);r=Math.max(r,corner47.x);
      t=Math.min(t,corner47.y);d=Math.max(d,corner47.y);
    }
    return Math.max(0,r-l)*Math.max(0,d-t)*.25;
  }

  // Only one mirror pass is allowed. Reuse the courtyard target and its
  // temporal projection for the branching pavilion and the library view.
  const fp=s.data.sportsPool;
  const fountainBounds=new T.Box3(new T.Vector3(fp.x-fp.rx,.174,fp.z-fp.rz),
      new T.Vector3(fp.x+fp.rx,.224,fp.z+fp.rz));
  const lakeBounds=[
    new T.Box3(new T.Vector3(-236,poolY-.04,-22.7),new T.Vector3(-151,poolY+.08,85)),
    new T.Box3(new T.Vector3(-275,poolY-.04,-86),new T.Vector3(-131,poolY+.08,-22.7)),
    new T.Box3(new T.Vector3(ib.west,ib.water-.04,ib.north),new T.Vector3(ib.east,ib.water+.08,ib.south))
  ];
  const [poolX,poolZ,poolEnd,poolBack]=s.data.flightSurvey?.basin||[142.5,-10.24,172.24,-2.79];
  const plazaBounds=new T.Box3(new T.Vector3(poolX,.04,poolZ),new T.Vector3(s.data.flightSurvey?.eastBasin?.[2]??poolEnd,.062,poolBack));
  const soffitBounds=new T.Box3(new T.Vector3(121.59,8.92,28.34),new T.Vector3(126.45,8.94,76.795));
  const galleryBounds=new T.Box3(new T.Vector3(57.28,8.94,28.323),new T.Vector3(126.46,18.68,28.357));
  const visitorBounds=new T.Box3(new T.Vector3(211.39,.526,135.83),new T.Vector3(240.17,6.953,136.226));
  // F004–125. The south watercourse follows the public road and bends
  // at its eastern end. Test short reaches, not the whole bounding box.
  const banks=[[-325,261.74,269.34],[-185,252.3,261.31],[0,238.32,250.69],
    [94,233.51,245.86],[163,229.97,242.31],[245,225.78,238.10],[318,222.04,234.34],
    [362,220.31,232.08],[402,219.7,227.47],[437,215.67,223.43],[475,200.79,208.56],[519,183.57,191.33]];
  const canalBounds=banks.slice(1).map(([x,z],i)=>new T.Box3(
    new T.Vector3(banks[i][0],.019,z-.2),new T.Vector3(x,.025,banks[i][2]+.2)));
  const water=finishes.reflection;
  const unsetMirror=()=>{
    water.waterMode92.value.x=0;
    water.waterImage92.value=null;
  };
  const waterPlane=new T.Plane(),clipNormal=new T.Vector4(),opposite=new T.Vector4();
  function clipWater(level,side,wall=false){
    // Oblique near clip in mirror-camera space. Some merged concrete
    // batches contain both the site foundation at -3.606 m and real
    // parapets. Reject the underside geometrically, not by material.
    mirror47.updateMatrixWorld(true);
    // The ceiling reflects the space below its plane. Water reflects
    // the space above. Both reuse the same camera and texture target.
    if(wall)waterPlane.normal.set(0,0,side);
    else waterPlane.normal.set(0,side,0);
    waterPlane.constant=-side*level-.012;
    waterPlane.applyMatrix4(mirror47.matrixWorldInverse);
    const n=waterPlane.normal;
    clipNormal.set(n.x,n.y,n.z,waterPlane.constant);
    opposite.set(Math.sign(n.x)||1,Math.sign(n.y)||1,1,1).applyMatrix4(mirror47.projectionMatrixInverse);
    const d=clipNormal.dot(opposite);
    if(d<.0001)return;
    clipNormal.multiplyScalar(2/d);
    const a=mirror47.projectionMatrix.elements;
    a[2]=clipNormal.x;a[6]=clipNormal.y;a[10]=clipNormal.z+1;a[14]=clipNormal.w;
    mirror47.projectionMatrixInverse.copy(mirror47.projectionMatrix).invert();
  }
  let lastLayer=0;
  function waterLayer(cam){
    if(safe||!model.visible||!cam.isPerspectiveCamera||s.ab?.active())return 0;
    const eye=cam.position;
    if(eye.y<.09||eye.y>53)return 0;
    const secondary=mirrorReady&&!compact();
    // F599–622. The south glass reflects the actual stone cheek, trees
    // and arches. Only one reflector can be active in a frame.
    if(secondary&&eye.z>136.356&&eye.y<12.5&&visitorBounds.distanceToPoint(eye)<27.&&
       frustum.intersectsBox(visitorBounds))return visitorLayer;
    if(secondary&&eye.x>121.15&&eye.y<8.86&&soffitBounds.distanceToPoint(eye)<24.&&
       frustum.intersectsBox(soffitBounds))return readingLayer;
    if(secondary&&eye.y>.239&&fountainBounds.distanceToPoint(eye)<39.&&frustum.intersectsBox(fountainBounds))
      return fountainLayer;
    if(secondary&&plazaBounds.distanceToPoint(eye)<60&&frustum.intersectsBox(plazaBounds))
      return plazaLayer;
    // F778–796. The glazing faces north, across the sculpture lawn.
    // At ground level the eye usually sees only the canopy and the sky.
    if(secondary&&eye.z<27.92&&eye.z> -1.3&&eye.y>6.18&&eye.y<24&&
       galleryBounds.distanceToPoint(eye)<36&&frustum.intersectsBox(galleryBounds))
      return galleryLayer;
    // The IB canal lies to the south of the AB mirror. At the south
    // corner both can fit in the frustum. Give the nearer body priority.
    const quad=nearCourt47(cam)&&sheet47.visible&&poolInView();
    if(secondary&&eye.x< -49&&lakeBounds.some((b,i)=>
       b.distanceToPoint(eye)<(i===2?36:48)&&frustum.intersectsBox(b)&&
       (!quad||b.distanceToPoint(eye)<poolBounds.distanceToPoint(eye))))return lakeLayer;
    if(quad)return layer47;
    if(secondary&&eye.z>172&&eye.y<24&&canalBounds.some(b=>
      b.distanceToPoint(eye)<29&&frustum.intersectsBox(b)))return canalLayer;
    return 0;
  }
  function reflect47(cam,daylight,clock){
    const eye=cam.position;
    fields47.rain47.value=daylight.sky[1];
    fields47.night47.value=daylight.night;
    fields47.time47.value=clock;
    const selected=waterLayer(cam);
    // Arrival and compact surfaces only read lake, plaza and fountain.
    // The courtyard and loop sample their own layers. While the exterior
    // family is still pending, the library and two glazing passes cannot
    // contribute. Do not change priority to another pond. Reset history so
    // the first enhanced draw always includes a current reflection.
    const delayed=selected===readingLayer||selected===visitorLayer||selected===galleryLayer;
    const layer=delayed&&!finishes.enhanced?0:selected;
    if(lastLayer!==layer){then47=-1;lastLayer=layer;}
    fields47.live47.value=layer===layer47;
    if(layer===0||layer===layer47)unsetMirror();
    else water.waterMode92.value.y=clock;
    fields47.reproject47.value=false;
    if(!layer){then47=-1;return;}
    r.getDrawingBufferSize(buffer47);
    const cap=s.prefs.quality==='dynamic'&&pressure.limited&&!s.sight?480:s.prefs.quality==='high'?1120:s.prefs.quality==='mobile'?384:s.prefs.quality==='low'?480:768;
    const ratio=Math.min(1,cap/Math.max(1,buffer47.x));
    buffer47.multiplyScalar(ratio).round();
    cam.getWorldDirection(forward47);
    const sameView=last47.equals(cam.matrixWorld)&&cam.fov===lastFov47;
    // A distant stationary reflection covering under 2% can reuse its
    // last frame longer. A cut, turn, lens change or close-up still refreshes.
    const cover=layer===layer47?coverage47(cam):1;
    sparse47=cover<(sparse47?.04:.02);
    const step=sameView&&sparse47&&!s.sight&&!j.quiet&&!weatherMotion.matches?1.:sameView?(j.quiet||weatherMotion.matches?1.5:scale<.8?.8:.43):s.prefs.quality==='high'?.05:s.prefs.quality==='mobile'?.14:s.prefs.quality==='low'?.1:.067;
    // Large turns, camera cuts and lens changes need a fresh image even
    // within one interval. Static shots use the original, exact projection.
    if(then47>=0&&clock-then47<step&&cam.aspect===lastAspect47&&
       buffer47.x===offscreen47.width&&buffer47.y===offscreen47.height&&
       (sameView||(!s.sight&&clock>then47&&Math.abs(cam.fov-lastFov47)<1&&
       eye.distanceToSquared(sourceEye47)<.49&&sourceAxis47.dot(forward47)>.998))){
      fields47.reproject47.value=!sameView;
      return;
    }
    then47=clock;lastFov47=cam.fov;lastAspect47=cam.aspect;last47.copy(cam.matrixWorld);
    sourceEye47.copy(eye);sourceAxis47.copy(forward47);
    fields47.sourceVP47.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    offscreen47.setSize(Math.max(2,buffer47.x),Math.max(2,buffer47.y));
    mirror47.position.copy(eye);
    const wall=layer===visitorLayer||layer===galleryLayer;
    const level=layer===galleryLayer?28.34:wall?136.212:layer===layer47?profile47.level:layer===plazaLayer?.053:layer===fountainLayer?.19:layer===readingLayer?8.93:layer===canalLayer?.022:eye.z>89?ib.water:poolY;
    if(wall)mirror47.position.z=2*level-eye.z;
    else mirror47.position.y=2*level-eye.y;
    mirror47.layers.set(layer);
    // Reflect the lens basis too, including a rolled photographic camera.
    mirror47.up.set(0,1,0).applyQuaternion(cam.quaternion);
    mirror47.up.x*=-1;
    if(wall){mirror47.up.y*=-1;forward47.z*=-1;}
    else{mirror47.up.z*=-1;forward47.y*=-1;}
    mirror47.lookAt(forward47.add(mirror47.position));
    mirror47.fov=cam.fov;mirror47.aspect=cam.aspect;mirror47.near=.055;mirror47.far=460;
    mirror47.updateProjectionMatrix();
    if(layer!==layer47)clipWater(level,layer===readingLayer||layer===galleryLayer?-1:1,wall);
    if(layer!==layer47)flowers.reflectTrees(layer,mirror47);
    const previous=r.getRenderTarget();
    unsetMirror();
    // Move the sky with the reflected eye so its horizon stays attached.
    dome.position.copy(mirror47.position);
    try{r.setRenderTarget(offscreen47);spatial117.draw(mirror47,null,submitMirror);}
    finally{dome.position.copy(eye);r.setRenderTarget(previous);}
    if(layer!==layer47){
      water.waterMode92.value.set(layer,clock);
      water.waterVP92.value.copy(fields47.sourceVP47.value);
      water.waterImage92.value=offscreen47.texture;
    }
  }
  const cull=architecture(model,s.data.detailBands);
  const adjustDistricts=await districts(staticPacks,asset,s.data,finishes.block()).catch(e=>{
    console.warn('Retaining original district meshes',e);return ()=>{};
  });
  if(shore.pool)shore.pool.material=finishes.basin();
  for(const [mesh,kind] of shore.finish41||[])mesh.material=finishes.relief(kind);
  const regions=flowers.stream;
  perf94?.sources(regions,guides);
  const drawBlocks=campusBatches(model);
  const lips=ibNosing(finishes.relief(28));
  model.add(lips);
  const updatePools=installPools(model,finishes);
  installWaterways(model,finishes);
  installApproaches(T,model,finishes);
  const occlude=campusOcclusion(model,flowers.courtBatches,flowers.active86,true,true);
  parkTransforms113(model);
  // Register reflection layers after batching. Keep the ground, people,
  // optional interiors and all sampler-bearing water sheets out of the pass.
  for(const layer of [lakeLayer,plazaLayer,fountainLayer,readingLayer,visitorLayer,canalLayer,galleryLayer])dome.layers.enable(layer);
  model.traverse(v=>{
    if(!v.isMesh||!v.layers.isEnabled(0))return;
    const group=v.userData['Campus group']||v.parent?.userData['Campus group']||'';
    const k=v.material.uniforms?.profile26?.value.x;
    // F733. The reflected base of the library and the trees across
    // the east walk are separated by fine louvres at two different depths.
    if(k!==21&&(k===1||/^11 |^10 |^14 /.test(group)||!group))v.layers.enable(readingLayer);
    if(k!==21&&(k===1||/^07 |^08 |^10 /.test(group)||!group))v.layers.enable(visitorLayer);
    if(k!==21&&(k===1||/^(01 |03 |08 |09 |10 |13 |14 )/.test(group)||!group))v.layers.enable(galleryLayer);
    if(k!==21&&/^(10 |11 |14 |09 )/.test(group))v.layers.enable(canalLayer);
    if(k===21||(!group&&(!k||k<4)))return;
    if(/^(07|12 |13 )/.test(group)||!group)v.layers.enable(fountainLayer);
    if(group==='Water Pavilion'||/^(01 |02 |03 |04 |05 |06 |07)/.test(group)||!group)v.layers.enable(lakeLayer);
    if(/^(01 |03 |08 |09 |10 |11 |13 |14 )/.test(group)||!group)v.layers.enable(plazaLayer);
  });
  world.getObjectByName('Waterfront')?.traverse(v=>{
    if(v.isMesh&&/^(Pergola|Arrival)$/.test(v.name))v.layers.enable(visitorLayer);
    if(v.isMesh&&/^(Canopy|Zinc|Seams|PavilionGlass|NorthCourt|SouthCourt)$/.test(v.name))v.layers.enable(lakeLayer);
  });
  for(const [name,b] of Object.entries(flowers.courtBatches) as [string,T.InstancedMesh][]){
    if(/^(fw47Community|fw67WestShade|fw67NorthWing|fw62East|fw55East|v38Ground|v38Clipped|v38Hedge)/.test(name))b.layers.enable(galleryLayer);
    if(/^(fw69CourtFrame|fw69CourtVerge|fw69CourtLimes|fw79Hall|fw82020)/.test(name))b.layers.enable(fountainLayer);
    if(/^(fw49LibraryBay|fw49NorthGlass|fw67NorthWing|fw64Span|fw69Pavilion|fw69DockWall|fw69Shoal|fw69Toe|fw53Lake|fw42Lakeshore|rushes|v40Wetland|fw47Lobby|fw47IB|fw47South|fw66IB)/.test(name))b.layers.enable(lakeLayer);
    if(/^(fw47Library|fw47Community|fw68Reading|fw62East|fw55East|fw67Stacks|fw63Library|fw67ReadingLights|fw69PoolEdge|fw81063)/.test(name))b.layers.enable(plazaLayer);
    if(/^(fw47Library|fw68Reading|fw67Stacks|fw63Library|fw67ReadingLights|v38Ground|v38Clipped)/.test(name))b.layers.enable(readingLayer);
    if(/^(fw44Arrival|fw44Shrubs|bed[0-2]|v38Ground|v38Clipped|v38Hedge)/.test(name))b.layers.enable(visitorLayer);
    if(/^(fw44Arrival|fw44Shrubs|bed[0-2]|v38Hedge)/.test(name))b.layers.enable(canalLayer);
  }
  // The reflection pass has a separate view and a separate cache. Build
  // membership only after the final water and glass layers are assigned.
  const spatial117=spatialPasses117(model,flowers.active86,flowers.courtBatches,occlude);
  const submitMirror=()=>r.render(world,mirror47);
  // Gameplay, high-DPI captures and the redraw at the original resolution
  // must all submit the same packed room prefix. The CPU scene is restored
  // after each draw, while the GPU may still contain that compact prefix.
  const vistas122=windowView122(T,world,r,s);
  const borrow122=[model,drawLoop.root,world.getObjectByName('Waterfront'),world.getObjectByName('Landmarks'),
    dome,ambient,key,fill,night93.lamps];
  // Reuse the same render layers, batch lists, region stream and daylight
  // maps as a pedestrian at this entrance. Only the window lens is virtual.
  function background122(camera,weather,mode,yaw,angle,stars,dt,x,z){
    const view=vistas122.project(camera,weather,yaw,stars,x,z,aim,s.ab?.active()?indoor?.vista122:shell107?.userData.vista122);
    if(!view)return false;
    yaw=view.yaw;
    const {lens,eye,frustum:area,campus,tan,top}=view;
    const air=outsideAir122(s.data.pond,s.prefs,mode,weather.air.clock,Date.now()/1000,false,scale<.8,weather.still);
    if(stars||s.prefs.mode!==mode){
      air.sun=weather.air.sun;air.rim=weather.air.rim;air.zenith=weather.air.zenith;
    }
    const span=top?lens.top:1.6,aspect=top?lens.right/span:lens.aspect,visible=model.visible;
    model.visible=true;
    try{
      drawLoop(eye,true,scale<.8,!top,area);
      shore(eye,true,scale<.8,air.season===3);sites?.update(eye,true,scale<.8);
      cull(eye.x,eye.y,eye.z,span*aspect,span,Math.sin(angle),Math.cos(angle),Math.sin(yaw),Math.cos(yaw),area,eye,
        scale<.8?.76:1);
      adjustDistricts(eye,scale<.8?86:138,area);
      drawBlocks(area);
      flowers(campus,j,eye,span*aspect,span,angle,dt,{...weather,air,wind:air.wind},yaw,eye,top?0:.001,area,false,tan);
      const ready=regions.visible(flowers.active86,eye,!top,yaw,0);
      trimSurvey(area);trimLandmarks(area);
      finishes.update(eye.x,eye.y,eye.z,lens,h,mode,!top,true,span);
      outdoor.fields.opening122.value.w=0;
      outdoor.update(air,lens,cast,s.travel,false);
      dome.position.copy(eye);dome.visible=true;night93.lamps.visible=stars;
      sunlight.update(air);
      trimSurvey.suspendEmpty();
      vistas122.draw(borrow122,flowers.active86,ready,spatial117);
    }finally{
      trimSurvey.restoreEmpty();model.visible=visible;dome.visible=false;night93.lamps.visible=false;
    }
    return true;
  }
  const renderPrimary=()=>r.render(world,cam);
  const submitMain=()=>shell107&&cam.layers.test(shell107.layers)
    ?drawRoom118(shell107,cam,frustum,renderPrimary):renderPrimary();
  s.meter85?.connect?.(r,()=>({spatial:spatial117.stats(),stream:regions.diagnostics()}),!!perf94);
  let streaming=false,pumpPending=false;
  const message=document.createElement('div');
  message.id='regionalProgress';message.hidden=true;message.setAttribute('role','status');
  document.body.append(message);
  let notice;
  function loadingArea(active){
    if(streaming===active)return;
    streaming=active;
    clearTimeout(notice);
    if(active)notice=setTimeout(()=>{
      message.textContent=j.lang==='en'?'Loading nearby scenery…':'正在加载附近景物…';
      message.hidden=false;
    },180);
    else message.hidden=true;
  }
  const trimLandmarks=staticTrimmer(sites?.static121||[]);
  const trimBoxes=exteriorBoxes121();
  const trimSurvey=surveyTrimmer(flowers.courtBatches,flowers.active86);
  const doors=thresholds(world,s,cast,npcDirector);
  // Render the original skinned mesh against a single still illustration.
  // Keep the illustrated paving at the bottom even on ultrawide screens.
  for(const lamp of [key,ambient,fill])lamp.layers.enable(1);
  const garden=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({toneMapped:false}));
  garden.layers.set(1);garden.visible=false;world.add(garden);
  let imageRatio=0,disposed=false;
  let buffers=null;
  const bufferHints=windows&&!safe&&!software&&!matchMedia('(pointer: coarse)').matches&&
    !(navigator as any).connection?.saveData&&((navigator as any).deviceMemory??0)>=8;
  if(bufferHints)regions.complete.then(ok=>{
    if(ok&&!disposed&&!gl.isContextLost())
      buffers=prepareBuffers(world,model,drawLoop.root,shore.finish41,flowers.courtBatches,s.data);
  });
  let painting=null,artRequested=false;
  const preparePortrait=()=>mapTexture(new T.TextureLoader(),'pack/magnolia.png').then(texture=>{
    painting=texture;
    if(disposed){texture.dispose();return;}
    texture.colorSpace=T.SRGBColorSpace;
    garden.material.map=texture;garden.material.needsUpdate=true;
    imageRatio=texture.image.width/texture.image.height;
  }).catch(()=>{});
  const ring=new T.Mesh(new T.RingGeometry(2.22,2.43,64),new T.MeshBasicMaterial({color:0xffce80,side:T.DoubleSide}));
  ring.rotation.x=-Math.PI/2;
  const aura=new T.Group();
  for(const [inner,outer,color,opacity] of [[.64,.69,0xffd377,.72],[1.07,1.095,0x8ee0c5,.42]]){
    const mesh=new T.Mesh(new T.RingGeometry(inner,outer,64),new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
    // Each ring is coplanar. A single double-sided draw covers both
    // directions with no self-overlap and lets the warmup reflect the
    // exact program used on the first switch out of first-person.
    mesh.material.forceSinglePass=true;
    mesh.rotation.x=-Math.PI/2;aura.add(mesh);
  }
  const motes=new T.InstancedMesh(new T.OctahedronGeometry(.052,0),new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.78,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}),48);
  motes.frustumCulled=false;motes.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const streak=new T.Vector3();
  const motePalette=[0xffe5a6,0xa9efd3,0xffb7ad];
  for(let i=0;i<48;i++)motes.setColorAt(i,new T.Color(motePalette[i%3]));
  if(motes.instanceColor)motes.instanceColor.needsUpdate=true;
  const furniture=new T.Group();
  world.add(ring,aura,motes,furniture);
  const cube=new T.BoxGeometry(), m=new T.Matrix4();
  // Queue the outdoor programs together before movement is enabled. The
  // reflection target needs a separate sky program, but uses the exact same
  // surface program as the main camera. Restore the target before yielding.
  // The first cyclist used to compile the unskinned fabric in mid-stride.
  // This temporary mesh borrows the actual geometry and material.
  const accessory=flowers.props?.bicycle&&cast.accessoryPreview(flowers.props.bicycle);
  if(accessory){
    // Prime the driver's draw path off-screen on the first ordinary frame.
    accessory.position.y=-1e5;accessory.frustumCulled=false;
    world.add(accessory);
  }
  // Direct links can draw the room before the outdoor materials link. A
  // visitor can also choose AB while the normal home screen is still loading.
  const initialAB=s.ab;
  let leafPrograms=null,leafTimer=0;
  let queueLeaves=splitEntry&&regularCrowns&&!initialAB?.active();
  const releaseShared=!safe&&!software&&!initialAB?.active()?
    warmShared(r,chase,world,residences,guides,s.field111?fieldProgram:null,exhibition,s.atlas119?planProgram119:null):null;
  const lobby122=!safe&&!software&&r.extensions.has('KHR_parallel_shader_compile')?
    lobbyApproach122(s,program=>warmShared(r,chase,world,null,null,program)):null;
  const parallel=initialAB&&r.extensions.has('KHR_parallel_shader_compile');
  // A render target uses a different output space from the canvas.
  // Submit its variants alongside the main scene. Using a temporary
  // material prevents a pending link from becoming the current program
  // of an object already visible on a direct room entry.
  const mirrorProxies=new T.Group();
  let mirrorReady=!arrivalPrime||!edgeSampling;
  function prepareMirror(){
    // The court camera sees no campus lights. All seven secondary
    // layers do, which gives the same unlit sky a different Three key.
    // Link that key before the first canal reflection at the gate.
    const sky=dome.material;
    mirrorProxies.add(new T.Mesh(dome.geometry,new T.ShaderMaterial({
      side:sky.side,depthWrite:false,toneMapped:false,
      vertexShader:sky.vertexShader,fragmentShader:sky.fragmentShader
    })));
    const stone=world.getObjectByName('CampusLoop84')?.getObjectByProperty('isMesh',true);
    const road=stone?.parent?.children.find(o=>o.isMesh&&!o.material.transparent&&!o.material.map);
    if(road){
      const material=road.material.clone();
      material.onBeforeCompile=road.material.onBeforeCompile;
      mirrorProxies.add(new T.Mesh(road.geometry,material));
    }
    // Evergreen leaf cards, bare crowns and pavilion glass are separate
    // program keys. Pick the exact per-instance layouts, including trees
    // only visible in the reflection. The proxies own no live uniforms.
    const layout=new Set();
    for(const name of ['horizon0','ridge0','ridgebare3','farbare3','ridgebare','farbare',
                       'ridgebareOak','farbareOak','skyblossom','farblossom']){
      const tree=flowers.courtBatches[name];
      if(!tree?.geometry.attributes.position||!tree.material.isShaderMaterial)continue;
      const {defines,side,vertexColors,toneMapped,vertexShader,fragmentShader}=tree.material;
      const id=[defines.DKU_LEAF_CARDS,side,vertexColors,toneMapped,tree.geometry.attributes.color?.itemSize].join('/');
      if(layout.has(id))continue;
      layout.add(id);
      const material=new T.ShaderMaterial({defines,side,vertexColors,toneMapped,vertexShader,fragmentShader});
      mirrorProxies.add(new T.InstancedMesh(tree.geometry,material,1));
    }
    const seen=new Set();
    world.getObjectByName('Waterfront')?.traverse(o=>{
      if(!o.isMesh||!o.layers.isEnabled(lakeLayer)&&!o.layers.isEnabled(visitorLayer))return;
      const src=o.material;
      if(src.isRawShaderMaterial||seen.has(src))return;
      seen.add(src);
      const {defines,side,vertexColors,toneMapped,vertexShader,fragmentShader,transparent,forceSinglePass}=src;
      const material=src.isShaderMaterial?
        new T.ShaderMaterial({defines,side,vertexColors,toneMapped,vertexShader,fragmentShader,transparent,forceSinglePass}):
        src.clone();
      material.onBeforeCompile=src.onBeforeCompile;
      mirrorProxies.add(new T.Mesh(o.geometry,material));
    });
    const previous=r.getRenderTarget();
    mirror47.layers.set(canalLayer);
    try{
      r.setRenderTarget(offscreen47);
      r.compileAsync(mirrorProxies,mirror47,world).then(()=>{
        if(windows&&!disposed&&!gl.isContextLost())reflectBindings(r,mirrorProxies);
      }).catch(e=>console.warn('Deferred reflection',e))
        .finally(()=>{mirrorReady=true;});
    }finally{
      r.setRenderTarget(previous);
      mirror47.layers.set(layer47);
    }
  }
  // Even a low-power AB entry can use the tiny sky target. Start the
  // second sky while outdoor programs are still compiling.
  const previousTarget=r.getRenderTarget();
  let skyReady;
  try{
    r.setRenderTarget(offscreen47);
    skyReady=r.compileAsync(dome,mirror47,world);
  }finally{r.setRenderTarget(previousTarget);}
  skyReady.catch(()=>{});
  if(!mirrorReady)prepareMirror();
  let firstDraw122;
  if(!safe&&!software&&parallel&&!initialAB.active()){
    if(windows&&s.scene==='campus'){
      firstDraw122=cast.primeDraw122(flowers.props?.bicycle);
      if(firstDraw122)world.add(firstDraw122.group);
    }
    const preview=cast.previewPrograms();
    r.compileAsync(preview,chase,world).then(()=>{
      if(!disposed&&!gl.isContextLost())reflectBindings(r,preview);
    }).catch(error=>console.warn('Actor preparation skipped',error));
  }
  stage(2);
  let detailTimer=0,requestedDetail=false,detailIdle=0,lastTurn=0;
  let initialTimer=0,requestedExterior=false;
  let warmTimer=0,queuedCampus=!!parallel&&initialAB.active();
  if(!parallel)await Promise.all([r.compileAsync(world,chase),finishes.primeMaps(windows&&!safe&&!software?drawLoop.lettering:null)]);
  else{
    initialAB.warming=true;
    if(!queuedCampus){
      const visit=new Promise<void>(resolve=>{initialAB.beginVisit=resolve;});
      const campus=Promise.all([r.compileAsync(world,chase),finishes.primeMaps(windows&&!safe&&!software?drawLoop.lettering:null)]).then(()=>{
        // Query reflected uniforms only after KHR completion. This moves the
        // unavoidable driver readbacks out of the player's first rapid turn.
        if(!disposed&&!safe&&windows&&!initialAB.active()&&!gl.isContextLost())
          reflectBindings(r,world);
      }).finally(()=>{initialAB.warming=false;});
      try{await Promise.race([campus,visit]);}
      finally{initialAB.beginVisit=null;}
    }
  }
  arrivalPrime?.release();releaseMarks?.();releaseLoop?.();
  await skyReady;
  // On Direct3D the first use can still block after a successful link.
  // Draw only the sky into the initial 16 x 10 target, never onto the canvas.
  try{
    r.setRenderTarget(offscreen47);
    r.render(dome,mirror47);
  }finally{r.setRenderTarget(previousTarget);}
  // The old rooms share the cube geometry but own their instance buffers.
  // Retain at most three detached layouts. Account for matrices on both
  // sides of the GPU boundary, with an allowance for material and mesh state.
  const recentRooms=new Map(),roomLimit=6*1024*1024;
  let recentBytes=0,currentLayout=null,shell107=null;
  function discardRoom(parts){
    for(const part of parts){part.material.dispose();part.dispose();}
  }
  function furnish(layout,interior){
    if(layout===currentLayout)return;
    if(shell107?.userData.vista122)setGlass122(shell107.material.uniforms,null,null);
    shell107=null;
    if(currentLayout&&furniture.children.length){
      const parts=furniture.children.slice();
      furniture.clear();
      const bytes=parts.reduce((v,p)=>v+4096+2*p.instanceMatrix.array.byteLength+(p.userData.roomBytes||0),0);
      // A sports floor can exceed the entire cache. It cannot be reused
      // from that budget, so never evict every smaller room ahead of it.
      if(bytes>roomLimit)discardRoom(parts);
      else{recentRooms.set(currentLayout,{parts,bytes});recentBytes+=bytes;}
    }
    currentLayout=layout;
    const saved=recentRooms.get(layout);
    if(saved){
      recentRooms.delete(layout);recentBytes-=saved.bytes;
      for(const part of saved.parts){furniture.add(part);if(part.userData.roomBytes)shell107=part;}
    }
    while(recentBytes>roomLimit||recentRooms.size>3){
      const key=recentRooms.keys().next().value,entry=recentRooms.get(key);
      recentRooms.delete(key);recentBytes-=entry.bytes;discardRoom(entry.parts);
    }
    if(saved||!layout)return;
    if(s.atlas119?.current){
      shell107=build119(T,cube,s,j);furniture.add(shell107);return;
    }
    if(s.field111?.active()){
      shell107=fieldHouse(T,cube,s,j,!!guides);furniture.add(shell107);return;
    }
    if(interior){
      shell107=publicInterior(T,cube,s,s.scene,j);
      furniture.add(shell107);
    }
    for(const [color,boxes] of Object.entries(layout)){
      // The public shell supersedes the old floor, rails and free-standing gate.
      if(interior&&['ebdabc','226864','cf995f','fae4b4','173e4a','4ae4c0'].includes(color))continue;
      const mat=finishes.furnishing(color,interior);
      const mesh=new T.InstancedMesh(cube,mat,boxes.length);
      boxes.forEach(([a,b,c,u,v,t],i)=>mesh.setMatrixAt(i,m.makeScale(u,v,t).setPosition(a,b,c)));
      if(!interior){mesh.userData.fixedBoxes121=true;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);}
      furniture.add(mesh);
    }
  }
  function release(){
    discardRoom(furniture.children);furniture.clear();
    for(const entry of recentRooms.values())discardRoom(entry.parts);
    recentRooms.clear();recentBytes=0;currentLayout=null;
  }
  const aim=new T.Vector3(),focus=new T.Vector3(),follow=new T.Vector3(),offset=new T.Vector3();
  let scene='',time=0,light=-1,w=0,h=0,dpr=0,quality='',resolution='',target=0;
  const weatherMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let frozen=false,prior='',wasInAB=false;
  // Finish a cold, visible outfit while the destination is still covered.
  // Never stall walking or ordinary camera turns for an asset.
  let arriving122=true,arrivalUntil122=0;
  let trackedFlight=null,trackedBase=0;
  if(s.ab?.active())await loadAB();
  stage(3);
  const projectTag=new T.Vector3(),eyeLevel=terrainEye();
  const dialogueTarget=new T.Vector3(),dialogueOffset=new T.Vector3();
  function draw(dt:number,moving:boolean,sitting=false,displayX=s.x,displayY=s.y,displayHeight=s.travel.height,displayVelocity=s.travel.vertical,ridePose=null){
    // A modal without an active conversation freezes its backdrop. Keep
    // the network/UI loop alive and invalidate the surface on resize.
    const pause=dt===0&&(document.querySelector('dialog[aria-labelledby=heading]')?.open||document.body.classList.contains('using-tablet'))&&!streaming&&!s.focus&&!s.peers?.size;
    const planChange=!!s.atlas119?.current&&currentLayout!==s.atlas119.current;
    if(!planChange&&frozen&&pause&&resolution===s.prefs.resolution&&quality===s.prefs.quality&&w===innerWidth&&h===innerHeight&&dpr===devicePixelRatio&&scene===s.scene&&wasInAB===!!s.ab?.active())return;
    frozen=pause;
    const [x,z]=s.world(displayX,displayY);
    if(s.ab&&!abLoad&&(s.ab.active()||s.scene==='campus'&&s.ab.nearEntry()))loadAB();
    const inAB=!!s.ab?.active(),inside=inAB&&!s.closeup,first=inside&&s.ab.first;
    const riding=s.scene==='campus'&&!s.stroll&&!s.sight&&!s.closeup;
    const observing=!!s.atlas119?.observing&&s.atlas119.current?.f.dome&&!s.closeup;
    const eye=(s.eyeCamera||observing)&&!s.sight;
    const room=s.dorm?.letter()||'';
    const inHall=!!(room||s.gallery?.active())&&!s.closeup;
    orbit.inAB=inside||inHall||eye;
    const kitty=Object.hasOwn(s.data.cast.catClips,s.demo);
    const sight=s.sight,wide=j.view===1,third=!s.closeup&&!sight?.overview&&(inside||inHall||observing||j.view===4||!!sight);
    const swapped=third!==(cam===chase);
    cam=third?chase:ortho;
    const t=s.travel;
    const speed=Math.hypot(t.vx,t.vz);
    const dynamic=!j.quiet&&weatherMotion.matches===false;
    const rush=dynamic?Math.min(1.18,Math.max(0,(speed-1.45)/2.1)):0;
    pull+=((swapped||!dynamic)?1:1-Math.exp(-dt*5))*(rush-pull);
    const portrait=1-1/s.portraitZoom;
    const jumping=s.closeup&&s.demo==='jump';
    // Frame custom proportions in the portrait and fitting modes. Gameplay
    // cameras continue to follow the same unmodified Travel position.
    const lookSize=s.closeup&&!kitty?cast.people.get(j.avatar)?.profile:null;
    const growth=lookSize?.height??1,legs=(lookSize?.legs??1)-1;
    const portraitFit=growth*(1+legs*.48);
    const height=s.closeup?(kitty?.45:((.92+.85*portrait)*portraitFit+legs*.28*portrait)*s.data.cast.people[j.avatar].heightScale+(jumping?.42:0)):wide?0:third?1.42:1.18;
    const floor=room?(s.dorm.strideLevel?.(x,-z)??cast.ground(x,z)):cast.ground(x,z);
    const eyeGround=eyeLevel(floor,x,z,dt,!eye||!third||!dynamic||sitting||inAB||inHall||
      s.scene!=='campus'||scene!==s.scene||swapped||s.loopJump||streaming);
    follow.set(x,inHall?1.47+(room?floor:0):inAB?(s.closeup?height+t.floor:displayHeight+(first?1.60:1.343)):floor+height+(s.closeup?0:s.atlas119?.flight||s.field111?.spiral?displayHeight:displayHeight*.33),z);
    if(riding&&dynamic&&!wide){
      const lead=third?.11:.16;
      const velocity=ridePose??t;
      follow.x+=velocity.vx*lead;follow.z+=velocity.vz*lead;
    }
    const relocated=!!s.loopJump;
    // A new room changes the local zero at the midpoint of a continuous
    // flight. Translate the smoothed pivot to that datum without resetting
    // its velocity or extending the camera arm by a whole turn's travel.
    const run=s.atlas119?.flight,flight=run??s.field111?.spiral;
    const base=run?(s.atlas119.current.level-run.lo)*run.H:flight?.base??0;
    const crossing=flight&&flight===trackedFlight&&base!==trackedBase&&scene===s.scene&&
      !swapped&&!s.closeup&&Math.hypot(follow.x-focus.x,follow.z-focus.z)<.94;
    if(crossing)focus.y+=trackedBase-base;
    trackedBase=base;trackedFlight=flight;
    if(scene!==s.scene||relocated||planChange){arriving122=true;arrivalUntil122=0;}
    if(swapped||inAB&&s.ab.snap||s.loopJump){
      if(!crossing)focus.copy(follow);
      offset.setScalar(0);s.loopJump=false;
    }
    if(planChange||scene!==s.scene||wasInAB!==inAB||s.scene==='sports-complex'&&currentLayout!==(s.field111?.layout||s.data.scenes[s.scene].boxes)){
      wasInAB=inAB;
      scene=s.scene;
      model.visible=scene==='campus';
      furnish(inAB||inHall?null:s.atlas119?.current||s.field111?.layout|| (scene==='campus'&&sites?sites.boxes:s.data.scenes[scene].boxes),scene!=='campus');
      if(!crossing)focus.copy(follow);
      offset.set(0,0,0);
    }
    pressure.sample(performance.now(),model.visible&&dt>0&&!document.hidden&&!streaming&&!s.closeup&&!s.sight);
    const weather=climate(dt);
    const ease=s.prefs.quality==='dynamic'&&pressure.limited&&!s.sight&&!s.closeup&&model.visible;
    if(software&&ease){weather.scale=Math.min(weather.scale,.70);weather.boost=false;}
    if(s.starry93&&!night93.fields.astral93.value&&!s.pending93){
      const progress=j.progress;
      const pending=night93.ensure().catch(()=>{
        if(!disposed&&s.starry93&&progress===j.progress){
          s.starry93=false;s.gallery?.assetError('theme');
        }
      }).finally(()=>{if(s.pending93===pending)s.pending93=null;});
      s.pending93=pending;
    }
    const stars=!!s.starry93&&!s.closeup&&!!night93.fields.astral93.value;
    night93.lamps.visible=stars&&model.visible&&!inAB;
    const relight=night93.fields.starry93.value!==Number(stars);
    night93.fields.starry93.value=Number(stars);
    leafPrograms?.update(stars);
    night93.fields.starClock93.value=weather.air.clock;
    if(relight)then47=-1;
    if(safe){weather.scale=.68;weather.boost=false;}
    const automatic=apple&&s.prefs.resolution==='auto'&&s.prefs.quality==='dynamic';
    const outside=automatic&&model.visible&&!s.closeup;
    const adaptive=adapt(performance.now(),outside&&dt>0&&!document.hidden&&!streaming);
    const heightPx=outside?adaptive:Number(s.prefs.resolution)||0;
    if(boost!==weather.boost||resolution!==s.prefs.resolution||target!==heightPx||quality!==s.prefs.quality||scale!==weather.scale||w!==innerWidth||h!==innerHeight||dpr!==devicePixelRatio){
      w=innerWidth;h=innerHeight;dpr=devicePixelRatio;
      if(pumpPending&&quality!==s.prefs.quality)sunlight.start();
      scale=weather.scale;quality=s.prefs.quality;boost=weather.boost;
      resolution=s.prefs.resolution;target=heightPx;
      const ratio=safe?Math.min(scale,Math.sqrt(2600000/Math.max(1,w*h))):
        target?targetRatio(w,h,target,limit):
        cpuAuto()&&ease?Math.min(.70,Math.sqrt(384000/Math.max(1,w*h))):crispRatio93(w,h,dpr,scale,quality,boost);
      // A promotion at the pixel cap must not reallocate the same framebuffer.
      if(r.getPixelRatio()!==ratio||canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))
        r.setDrawingBufferSize(w,h,ratio);
    }
    if(s.closeup&&!artRequested){artRequested=true;preparePortrait();}
    const portraitSession=s.closeup&&s.portraitBackdrop&&imageRatio>0;
    const mode=portraitSession?'neutral':weather.mode;
    if(light!==mode||relight||prior!==s.scene){
      light=mode;cast.fill.value=light==='night'?.36:.185;
      const [sky,sun,n,x,z,zenith,horizon]=s.data.pond.modes[light];
      air.sunAxis.value.set(x,68,z);
      air.zenith.value.fromArray(new T.Color(zenith).convertLinearToSRGB().toArray());
      air.horizon.value.fromArray(new T.Color(horizon).convertLinearToSRGB().toArray());
      key.position.set(x,180,z);
      for(const m of weather.windows)m.emissive.setHex(light==='night'?0x623a14:0);
      world.background=new T.Color(sky);
      key.color.set(sun);key.intensity=n*2;
      fill.color.set(light==='night'?0x8198e7:light==='gold'?0xffb886:0x9ad8c6);fill.intensity=light==='night'?.31:.22;
      ambient.intensity=n*2.02+.36;
      if(stars){
        world.background.set('#0c2059');
        key.color.setHex(0xc3dcff);fill.color.setHex(0xffb75d);
        fill.intensity=.65;cast.fill.value=.43;ambient.intensity=.98;
      }
      if(room==='H')world.background.set('#8cd5fa');
    }
    indoor?.update(inAB&&!portraitSession,mode);
    exhibition?.update();
    residences?.update(s.closeup?'':room,dynamic?dt:0,!!room&&s.dorm.stamped);
    const daylight=weather.air;
    key.position.fromArray(daylight.sun).normalize().multiplyScalar(200);
    key.intensity=stars?1.54:s.data.pond.modes[light][2]*2*(1-.61*daylight.sky[0]);
    time+=dt;
    outdoor.fields.touch33.value.z=Math.min(100,outdoor.fields.touch33.value.z+dt);
    if(s.closeup)offset.setScalar(0);
    if(moving||orbit.yaw!==orbit.goal||orbit.pitch!==orbit.tilt)offset.multiplyScalar(Math.exp(-dt*4));
    focus.lerp(follow,!dynamic||s.closeup?1:1-Math.exp(-dt*(speed>10?52:16)));
    if(third&&!riding){
      const catchUp=1-Math.pow(.74,dt*60);
      focus.x+=(x-focus.x)*catchUp;
      focus.z+=(z-focus.z)*catchUp;
    }
    const lens=third?0:s.closeup?(kitty?.85:(jumping?1.58*Math.max(1,portraitFit):1.12*portraitFit)/s.portraitZoom/(s.dress29?.factor??1)):Math.max(2.48,(model.visible?[riding?8.1:6.85,42,19,5.8]:[s.stroll?5.8:16,26,13,5.5])[j.view]*(1+(j.view===1?0:.09*pull))/j.zoom);
    const snap=(relocated||planChange)&&!crossing||!dynamic||s.closeup||swapped||prior!==scene||dt===0||inAB&&s.ab.snap;
    let half=snap?lens:ortho.top+(lens-ortho.top)*(1-Math.exp(-dt*12));
    if(Math.abs(lens-half)<.001)half=lens;
    prior=scene;
    // A direct dialogue cut keeps the speaker and the lit canvas clear of
    // the player's shoulders. Preserve orbit, distance and the walk position.
    const guest=room&&!sight?s.dorm.visitor:null;
    const shot=guest?'visitor':inHall&&!room&&!sight?s.gallery?.stellaShot:'';
    let angle=shot?0:eye?T.MathUtils.clamp(orbit.tilt,-1.31,1.27):inHall?T.MathUtils.clamp(orbit.tilt+.095,-1.13,1.17):inside?T.MathUtils.clamp(orbit.tilt+(first?0:.137),-1.31,1.27):sight?.angle??(s.closeup?.14:s.field111?.active()&&third?T.MathUtils.clamp(orbit.tilt+.063,-1.095,1.21):stars&&third&&model.visible?Math.max(.04,orbit.elevation(j.view)-.151):orbit.elevation(j.view)),yaw=guest?guest[2]:shot==='curator'?Math.PI+.135:shot==='frame'?Math.PI/2:sight?.yaw??(s.closeup?0:orbit.yaw);
    const sin=Math.sin(yaw),cos=Math.cos(yaw);
    let reach=inAB?2.15:500;
    nearEye=false;
    aim.copy(focus);
    const speaker=s.npcContext?.active?.frame.position;
    dialogueTarget.set(0,0,0);
    if(speaker&&!sight&&!s.closeup){
      dialogueTarget.set((speaker[0]-x)*.44,0,(speaker[2]-z)*.44);
      dialogueTarget.clampLength(0,1.05);
    }
    dialogueOffset.lerp(dialogueTarget,dynamic&&dt>0?1-Math.exp(-dt*9):1);
    aim.add(dialogueOffset);
    if(sight){
      aim.fromArray(sight.aim);
      reach=sight.reach;
      if(sight.overview){
        half=sight.span*.5;
        ortho.top=half;ortho.bottom=-half;ortho.left=-half*w/h;ortho.right=-ortho.left;
        ortho.far=2400;
      }
      chase.aspect=w/h;chase.fov=sight.fov;
      // Retain centimetre seams on the distant pavement. This tightens
      // depth precision only for scenic lenses above the highest roofs.
      const altitude=aim.y+reach*Math.sin(angle);
      chase.near=.09+T.MathUtils.clamp((altitude-32.)*.023,0,1.35);
      // F060–125. A high oblique eye can see the full depth of the
      // eastern skyline. Do not cut a vertical wedge out of its far end.
      chase.far=1500+480*T.MathUtils.smoothstep(altitude,48,95);
      if(!sight.overview)half=reach*Math.tan(chase.fov*Math.PI/360);
    }else if(shot){
      const portrait=shot==='curator';
      chase.near=.038;chase.aspect=w/h;chase.fov=portrait?42:55;
      nearEye=true;
      if(guest){
        // Leave the original orbit alone. Frame the speaker beside the text
        // on wide screens, or above it when the dialogue docks at the bottom.
        const [gx,gz]=guest,side=w>=740&&w/h>=1.15;
        reach=side?1.77:Math.max(2.12,1.10/chase.aspect);
        chase.fov=side?44:49;
        const dx=side?.505*reach*Math.tan(chase.fov*Math.PI/360)*chase.aspect:0;
        aim.set(gx+cos*dx,s.dorm.elevation(gx,gz)+(side?1.256:.928),-gz-sin*dx);
      }else if(portrait){
        aim.set(-9,chase.aspect<.85?1.20:1.295,-66.1);
        reach=chase.aspect<.85?2.28:1.92;
      }else{
        aim.set(-57.79,1.24,-67.5);
        reach=Math.min(12.1,Math.max(6.75,6.45/chase.aspect));
      }
      half=reach*Math.tan(chase.fov*Math.PI/360);
    }else if(third){
      if(eye){
        // Match the AB lens and keep the player's own mesh behind the near plane.
        if(observing)aim.set(2.5,2.35,1.68);
        else aim.set(x,eyeGround+displayHeight+(sitting?1.12:1.62),z);
        reach=.001;nearEye=true;
        chase.near=.038;chase.aspect=w/h;
        chase.fov=T.MathUtils.clamp(72-Math.log2(j.zoom)*13,39,98);
        half=1.6;
      }else if(inside||inHall){
        const desired=T.MathUtils.clamp(3.48/Math.pow(j.zoom,.74),1.044,5.31);
        const stairMix=inside&&!first?indoor?.stairMix122?.(x,-z)??0:0;
        const limit=inHall?(room?s.dorm:s.gallery).boom(aim,sin,cos,angle,desired):
          first?0:indoor?.boom(aim,sin,cos,angle,desired,stairMix)??desired;
        distance=snap||first?limit:Math.min(limit,distance+(limit-distance)*(1-Math.exp(-dt*9)));
        const raised=stairMix&&distance<2.83?
          landingView122(distance,angle,(a,d)=>indoor.boom(aim,sin,cos,a,d,stairMix),stairMix):null;
        nearEye=first||!raised&&distance<1.014;
        reach=nearEye ? .001 : distance;
        if(raised){
          aim.x-=sin*raised.lead;aim.z-=cos*raised.lead;aim.y-=raised.drop;
          angle=raised.angle;reach=raised.reach;
        }else if(nearEye){
          aim.x=x;aim.z=z;
          if(!first)aim.y+=.241;
          // A standing viewer can lean over the recessed glass rail while
          // looking down at the scale model. Only the eye moves, never the feet.
          if(first&&angle>.62&&sin>.44&&t.height>4.8&&x< -10.12&&x> -10.997&&z>19.86&&z<26.52){
            const ramp=T.MathUtils.smoothstep;
            const lean=.471*ramp(angle,.62,1.146)*ramp(sin,.44,.86)*
              ramp(-x,10.12,10.68)*ramp(z,19.86,20.43)*(1-ramp(z,25.94,26.52));
            aim.x-=sin*lean;aim.z-=cos*lean;aim.y-=.44*lean*lean;
          }
        }else aim.y-=(1-stairMix)*.143*T.MathUtils.clamp((2.97-distance)/1.74,0,1);
        chase.near=.038;chase.aspect=w/h;
        chase.fov=T.MathUtils.clamp((nearEye?72:room?71:62)+Math.max(0,1.28-chase.aspect)*25+(nearEye?0:Math.max(0,2.79-distance)*7)-(first?Math.log2(j.zoom)*13:0),39,98);
        half=Math.max(.91,reach*Math.tan(chase.fov*Math.PI/360));
      }else if(shell107){
        if(!s.clear(aim.x*s.data.meterScale,aim.z*s.data.meterScale)){
          aim.x=x;aim.z=z;
        }
        const wanted=T.MathUtils.clamp(4.8/Math.pow(j.zoom,.72),2.65,8);
        const stairs=approach122(s,x,z);
        if(!stairs&&!speaker)shoulder122(s.atlas119?.current,aim,sin,cos,wanted,w/h);
        const roomLimit=(a,d)=>publicLens122(s,aim,sin,cos,a,d,stairs,shell107.userData.headerLimit,angle);
        const limit=roomLimit(angle,wanted);
        distance=snap?limit:Math.min(limit,distance+(limit-distance)*(1-Math.exp(-dt*8)));
        // Probe both elevations at the same range. Feeding the blended
        // limit back as the next range applied the landing weight twice.
        // The arm must stay raised all the way across the jamb and
        // adjoining hall. Leaving the stair blend used to drop it straight
        // to eye-height when the avatar passed the end of a partition.
        const raised=distance<2.83&&(stairs||s.atlas119?.current?.stairs.length&&!speaker&&!sight)?
          landingView122(distance,angle,(a,d)=>roomLimit(a,Math.max(wanted,d))):null;
        nearEye=!raised&&distance<1.08;
        if(raised){
          aim.x-=sin*raised.lead;aim.z-=cos*raised.lead;aim.y-=raised.drop;
          angle=raised.angle;reach=raised.reach;
        }else{
          if(nearEye){aim.x=x;aim.z=z;aim.y=1.62+t.height;}
          reach=nearEye?.001:distance;
        }
        chase.near=.036;chase.aspect=w/h;
        chase.fov=nearEye?73:T.MathUtils.clamp(56+Math.max(0,3.5-distance)*12+Math.max(0,1.24-chase.aspect)*23,56,92);
        half=Math.max(.9,reach*Math.tan(chase.fov*Math.PI/360));
      }else{
        const wheels=riding&&s.ride120?.mounted;
        const desired=T.MathUtils.clamp(((wheels?5.95:5.28)+pull*.71)/Math.pow(j.zoom,.72),3.05,10.25);
        chase.near=.054;chase.far=1500;chase.aspect=w/h;
        // Hold the avatar below centre with room for the next turn. Keep
        // the optical pivot in the player's free column at close quarters.
        aim.y-=.105;
        if(Math.hypot(aim.x-x,aim.z-z)>.08&&field122?.blocked(aim.x,aim.y,aim.z)){
          aim.x=x;aim.z=z;
        }
        const wanted=s.terrain?.cameraLimit(aim,sin,cos,angle,desired)??desired;
        const view=follow122(field122,s,aim,sin,cos,angle,wanted,distance,snap,dt);
        distance=view.depth;nearEye=view.eye;
        if(nearEye){
          aim.set(x,floor+displayHeight+1.62,z);
          reach=.001;chase.fov=73;chase.near=.038;half=1.6;
        }else{
          aim.x-=sin*view.lead;aim.z-=cos*view.lead;
          angle=Math.atan2(view.up,view.back+view.lead);
          reach=Math.hypot(view.up,view.back+view.lead);
          const fit=1.72+(wheels?.28:0)+.44*T.MathUtils.clamp(1.1-chase.aspect,0,.65);
          const lensFloor=360/Math.PI*Math.atan(fit/reach);
          chase.fov=Math.min(95,Math.max((stars&&model.visible?57:49)+pull*2.6,lensFloor));
          half=reach*Math.tan(chase.fov*Math.PI/360);
        }
      }
    }else{
      aim.add(offset);
      if(model.visible&&s.scene==='campus'&&!s.closeup&&j.view===0){
        // ~58% down the screen measured at the pelvis. Offset along
        // optical forward, independent of aspect, compass or walk intent.
        const ahead=Math.max(0,.17*half-.31*Math.cos(angle))/Math.sin(angle);
        aim.x-=sin*ahead;aim.z-=cos*ahead;
      }
      ortho.top=half;ortho.bottom=-half;ortho.left=-half*w/h;ortho.right=-ortho.left;
    }
    if(shell107){
      shell107.userData.sync?.();
      const u=shell107.material.uniforms;
      u.night.value=mode==='night'?1:0;u.stars.value=stars?1:0;
      u.cut.value=third&&!s.closeup?0:1;u.player.value.set(x,z);
    }
    cam.position.set(sin*Math.cos(angle),Math.sin(angle),cos*Math.cos(angle)).multiplyScalar(reach).add(aim);
    cam.lookAt(aim);
    updatePools(x,z);
    lips.visible=Math.abs(x+148.3)<32 && Math.abs(z-110.375)<32;
    shore(third?cam.position:aim,model.visible,scale<.8,daylight.season===3);
    sites?.update(third?cam.position:aim,model.visible,scale<.8);
    if(s.dress29&&s.closeup){
      cam.translateX(half*s.dress29.x/h);
      cam.translateY(-half*s.dress29.y/h);
    }
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    perf94?.mark('cameraMs');
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    cam.layers.set(portraitSession?1:0);
    const updatePeople122=()=>{
      cast.update(x,z,dt,moving,sitting,h*1.92*Math.max(.4,Math.cos(angle))/(2*half),weather,flowers.props,cam,frustum,displayHeight,displayVelocity,ridePose);
      if(s.ab?.snap)s.ab.snap=false;
      perf94?.mark('castMs');
      const hosts=room?residences?.residents:s.gallery?.active()?exhibition?.residents:shell107?.userData.residents;
      if(arriving122&&!arrivalUntil122)arrivalUntil122=performance.now()+270;
      const staging122=arriving122&&performance.now()<arrivalUntil122;
      guides?.update(cam,dt,{...s.npcContext,frustum,arriving:staging122,show:!s.closeup&&!sight&&s.npcContext?.show,
        locals:!s.closeup&&!sight?selectPeople(x,z,frustum,hosts):null,quiet:j.quiet});
      if(staging122&&guides?.awaiting122){loadingArea(true);frozen=false;return false;}
      arriving122=false;loadingArea(false);
      perf94?.mark('npcMs');
      if(cast.people.has(j.avatar))cast.people.get(j.avatar).pivot.visible=!(sight||nearEye||kitty);
      return true;
    };
    // A fresh room can wait on resident models. Avoid writing a naked
    // window pass to the main canvas on a frame we cannot finish.
    const loadingRoom122=arriving122&&!!s.atlas119?.current;
    if(loadingRoom122&&!updatePeople122())return false;
    const windowPass122=background122(cam,weather,mode,yaw,angle,stars,dt,x,z);
    if(shell107?.userData.vista122)setGlass122(shell107.material.uniforms,vistas122.stats,vistas122.map);
    if(windowPass122){shore(cam.position,false,scale<.8,daylight.season===3);sites?.update(cam.position,false,scale<.8);}
    drawLoop(third?cam.position:aim,model.visible,scale<.8,!!third,frustum);
    garden.visible=portraitSession;
    if(portraitSession){
      const span=Math.max(half,cam.right/imageRatio);
      garden.scale.set(2*span*imageRatio,2*span,1);
      garden.quaternion.copy(cam.quaternion);
      garden.position.set(0,span-half,-3).applyQuaternion(cam.quaternion).add(aim);
    }else{
      if(model.visible)cull(aim.x,aim.y,aim.z,half*w/h,half,Math.sin(angle),Math.cos(angle),sin,cos,third?frustum:null,cam.position,
        sight||s.prefs?.quality==='high'?1.63:s.prefs?.quality==='mobile'?.86:s.prefs?.quality==='low'?.76:ease?.84:1);
      // The airborne views approach several roofs from the outside
      // of the site. Keep their articulated edges and rooftop plant.
      const airborne=sight&&cam.position.y>33&&!safe&&!['mobile','low'].includes(s.prefs.quality);
      const limit=airborne?424:sight||s.prefs.quality==='high'?217:s.prefs.quality==='mobile'?105:s.prefs.quality==='low'?86:ease?100:134;
      adjustDistricts(cam.position,third&&model.visible?limit:0,frustum);
      if(model.visible)drawBlocks(frustum);
      flowers(s,j,aim,half*w/h,half,angle,dt,weather,yaw,sight?aim:follow,third?reach:0,third?frustum:null,nearCourt47(cam),
        eye&&third&&model.visible&&!sight&&!s.closeup&&!inAB&&s.scene==='campus'?Math.tan(chase.fov*Math.PI/360):0);
      if(!windowPass122&&!regions.visible(flowers.active86,third?cam.position:aim,!!third&&!sight&&!inAB&&!pause,yaw,speed)){
        perf94?.waiting(flowers.active86);
        loadingArea(true);frozen=false;return false;
      }
      trimSurvey(frustum);
    }
    perf94?.mark('visibilityMs');
    if(!loadingRoom122&&!updatePeople122())return false;
    finishes.update(x,floor+(s.closeup?0:displayHeight),z,cam,h,mode,portraitSession||!!sight,s.closeup||!!sight,half);
    const opening122=outdoor.fields.opening122.value;
    if(model.visible&&!third&&!sight&&!s.closeup)opening122.copy(finishes.eye.value);
    else opening122.w=0;
    aura.visible=model.visible&&!s.closeup&&!sight;aura.position.set(x,floor+t.floor+.045,z);aura.rotation.y=time*.12;
    aura.children[0].scale.setScalar(1+.035*Math.sin(time*2.1));aura.children[1].scale.setScalar(1+.06*Math.sin(time*1.35+.8));
    const land=dynamic&&t.land?Math.sin(Math.PI*t.land/t.config.landTicks):0;
    const push=dynamic&&t.dash?Math.sin(Math.PI*t.dash/t.config.dashTicks):0;
    const impact41=.38*land+.22*push;
    const weight41=third?Math.min(1,.28+1.55*impact41):
      j.view===1?.74:Math.min(.72,.265+impact41);
    aura.scale.setScalar((third?.68:j.view===1?1:.75)+impact41);
    aura.children[0].material.opacity=.72*weight41;
    aura.children[1].material.opacity=.27*weight41;
    motes.visible=model.visible&&!j.quiet&&!s.closeup&&!sight&&half<24;
    if(motes.visible){
      for(let i=0;i<48;i++){
        const u=time*.34+i*2.399,rad=2.2+(i%9)*.31,sz=.55+.5*(i%7)/6;
        if(push&&i<14){
          const trail=push*(.08+.084*i),norm=Math.max(.01,speed);
          m.makeRotationY(Math.atan2(t.vx,t.vz)).scale(streak.set(.22,.22,2.3*push+.24));
          m.setPosition(x+Math.sin(i*2.4)*.5-t.vx/norm*trail,floor+displayHeight+.3+((i*7)%13)*.08,z+Math.cos(i*2.4)*.5-t.vz/norm*trail);
        }else m.makeScale(sz,sz,sz).setPosition(x+Math.sin(u*.73)*rad,floor+.45+(i*1.73%3.8)+.25*Math.sin(u*1.7),z+Math.cos(u*.59)*rad);
        motes.setMatrixAt(i,m);
      }
      motes.instanceMatrix.needsUpdate=true;
    }
    const portal=s.data.targets['point:south-gate-space'];
    const [mx,mz]=s.world(portal.x,portal.y,'campus');
    ring.visible=model.visible&&!sight;ring.position.set(mx,.21+(s.terrain?.ground(mx,mz)||0),mz);
    ring.scale.setScalar(j.quiet?1:1+.07*Math.sin(time*2));
    doors(dt);trace();trail.visible=!sight;
    dome.visible=third&&model.visible;
    if(dome.visible)dome.position.copy(cam.position);
    outdoor.update(daylight,cam,cast,t,moving);
    sunlight.update(daylight);
    aperture(cam,model.visible&&!inAB&&!portraitSession&&!s.closeup);
    perf94?.mark('effectsMs');
    perf94?.pass('reflect47');
    reflect47(cam,daylight,time);
    perf94?.pass('floorReflection');
    if(inAB&&!portraitSession&&!safe)indoor?.reflect(cam,time,dt);
    if(inAB)indoor?.glass122(vistas122.stats,vistas122.map);
    vistas122.finishPanes();
    perf94?.pass(null);
    if(model.visible&&!portraitSession&&!inAB){
      trimLandmarks(frustum);
      trimBoxes(furniture,frustum);
    }
    try{
      if(!pause&&model.visible&&third&&!portraitSession&&!inAB)indoor?.prepare(cam);
      if(model.visible&&third&&!portraitSession&&!inAB)occlude.apply(cam,frustum);
      if(finishes.coverage)finishes.coverage.visible=model.visible&&third&&!portraitSession&&!inAB&&
        !software&&canvas.width*canvas.height>=1400000&&s.prefs.quality!=='mobile';
      if(finishes.coverage?.visible&&!streaming)finishes.coverage.userData.sample(dt);
      if(buffers&&time>1.5&&dt>0&&dt<.045&&model.visible&&third&&!inAB&&!s.closeup&&!streaming&&
         !document.hidden&&quality!=='mobile'&&quality!=='low'&&!buffers.begin()){
        buffers.dispose();buffers=null;
      }
      perf94?.pass('main');
      if(model.visible&&third&&!portraitSession&&!inAB)trimSurvey.suspendEmpty();
      if(model.visible&&third&&!portraitSession&&!inAB)spatial117.draw(cam,frustum,submitMain);
      else if(windowPass122)vistas122.present(submitMain);
      else submitMain();
    }finally{
      trimSurvey.restoreEmpty();
      buffers?.end();
      if(finishes.coverage)finishes.coverage.visible=false;
      indoor?.finish();occlude.restore();perf94?.pass(null);
    }
    perf94?.submitted(displayX,displayY,yaw);
    if(!pumpPending){
      pumpPending=true;
      // First display has priority over prefetch and offline assembly.
      setTimeout(()=>{
        if(disposed)return;
        if(!document.documentElement.hasAttribute('data-stream115'))regions.start();
        sunlight.start();
      },240);
    }
    // The boot menu may be covering the campus while an AB visit is being
    // prepared. Do not start the expensive outdoor program for that visit.
    if(Math.abs(orbit.yaw-orbit.goal)>.04||Math.abs(orbit.pitch-orbit.tilt)>.035)lastTurn=performance.now();
    // Show the interactive first frame before moving heavier wall, water
    // and terrain shading onto the asynchronous compiler. A direct visit
    // to the academic building never needs the exterior program indoors.
    // Delay elective shader upgrades until navigation and streaming settle.
    // An explicit high setting or a survey capture always takes priority.
    const upgradeReady=()=>!compact()&&(s.prefs.quality!=='dynamic'||s.sight||wantsDetail()||
      (!pressure.limited&&pressure.ready&&performance.now()-lastTurn>300));
    if(!requestedExterior&&!streaming&&!inAB&&model.visible&&!pause&&upgradeReady()){
      requestedExterior=true;
      initialTimer=setTimeout(()=>{
        if(disposed)return;
        if(s.ab?.active()||document.hidden||streaming||!upgradeReady()){requestedExterior=false;return;}
        finishes.enrich(chase).then(ok=>{
          if(ok&&!disposed)frozen=false;
        }).catch(err=>console.warn('Keeping first-frame outdoor materials',err));
      },320);
    }
    if(!requestedDetail&&!inAB&&model.visible&&!pause&&!safe&&!streaming&&wantsDetail()&&finishes.enhanced){
      requestedDetail=true;
      const queuedAt=performance.now();
      function detailWhenSettled(){
        const now=performance.now();
        if(!disposed&&now-lastTurn<280&&now-queuedAt<5000){detailTimer=setTimeout(detailWhenSettled,300);return;}
        if(disposed)return;
        if(!wantsDetail()||s.scene!=='campus'||document.hidden||document.querySelector('dialog[open]')){
          requestedDetail=false;return;
        }
        finishes.refine(chase).then(ok=>{
          if(ok&&!disposed)frozen=false;
        }).catch(err=>console.warn('Keeping the initial campus materials',err));
      }
      detailTimer=setTimeout(()=>{
        if(window.requestIdleCallback)detailIdle=window.requestIdleCallback(detailWhenSettled,{timeout:1200});
        else detailWhenSettled();
      },900);
    }
    if(lobby122&&!streaming&&!pause&&model.visible)lobby122.update();
    if(queueLeaves&&!streaming&&!pause&&!inAB&&model.visible){
      queueLeaves=false;
      leafTimer=setTimeout(()=>{
        if(disposed)return;
        if(document.hidden||streaming||!model.visible){queueLeaves=true;return;}
        leafPrograms=prepareCrowns(r,chase,world,flowers.courtBatches,offscreen47);
      },980);
    }
    if(queuedCampus){
      queuedCampus=false;
      warmTimer=setTimeout(()=>{
        if(disposed)return;
        if(accessory&&!accessory.parent)world.add(accessory);
        Promise.all([r.compileAsync(world,chase),finishes.primeMaps(windows&&!safe&&!software?drawLoop.lettering:null)]).catch(err=>console.warn('Campus shader preparation deferred',err))
          .finally(()=>{initialAB.warming=false;});
        accessory?.removeFromParent();
      },720);
    }
    if(accessory?.parent)accessory.removeFromParent();
    if(firstDraw122){firstDraw122.dispose();firstDraw122=null;}
    if(s.bubble29&&!s.bubble29.hidden){
      const o=cast.people.get(j.avatar),b=s.bubble29;
      const v=projectTag.copy(o.pivot.position);v.y+=1.86*o.pivot.scale.y;v.project(cam);
      b.style.left=T.MathUtils.clamp((1+v.x)*w/2,78,w-78)+'px';
      b.style.top=T.MathUtils.clamp((1-v.y)*h/2,62,h-10)+'px';
      b.style.visibility=Math.abs(v.z)>1?'hidden':'visible';
    }
    for(const o of cast.people.values())if(o.tag){
      if(!o.pivot.visible||o.hideTag||sight||portraitSession){
        if(!o.tag.hidden)o.tag.hidden=true;
        continue;
      }
      const p=projectTag.copy(o.pivot.position);p.y+=2.16;p.project(cam);
      const hidden=Math.abs(p.x)>1||Math.abs(p.y)>1||Math.abs(p.z)>1;
      if(o.tag.hidden!==hidden)o.tag.hidden=hidden;
      if(hidden)continue;
      const left=Math.round((1+p.x)*w/2),top=Math.round((1-p.y)*h/2);
      if(o.tagX!==left){o.tagX=left;o.tag.style.left=left+'px';}
      if(o.tagY!==top){o.tagY=top;o.tag.style.top=top+'px';}
    }
  }
  function zoom(k:number,x:number,y:number){
    if(s.closeup){
      if(!Object.hasOwn(s.data.cast.catClips,s.demo))s.portraitZoom=T.MathUtils.clamp(s.portraitZoom*k,1,3.2);
      return;
    }
    const previous=j.zoom;
    j.zoom=T.MathUtils.clamp(j.zoom*k,.5,4);
    if(j.view===4||s.ab?.active())return;
    const diff=cam.top*(1-previous/j.zoom);
    if(!diff)return;
    const dx=diff*(x*2-w)/h,dz=diff*(y*2/h-1)/Math.sin(orbit.elevation(j.view));
    offset.x+=dx*Math.cos(orbit.yaw)+dz*Math.sin(orbit.yaw);
    offset.z+=dz*Math.cos(orbit.yaw)-dx*Math.sin(orbit.yaw);
    offset.clampLength(0,cam.top*.6);
  }
  function dispose(){
    buildingLifetime.abort();indoor=abLoad=null;
    spatial117.dispose();s.meter85?.disconnect?.();
    perf94?.detach();
    buffers?.dispose();regions.dispose();clearTimeout(notice);message.remove();
    disposed=true;clearTimeout(initialTimer);clearTimeout(warmTimer);clearTimeout(detailTimer);if(detailIdle)window.cancelIdleCallback?.(detailIdle);if(!garden.material.map)painting?.dispose();
    for(const o of mirrorProxies.children){
      o.material.dispose();
      if(o.isInstancedMesh)o.dispose();
    }
    vistas122.dispose();mirrorProxies.clear();
    clearTimeout(leafTimer);leafPrograms?.dispose();flowers.disposeMasks92();
    residences?.dispose();exhibition?.dispose();night93.dispose();offscreen47.dispose();sites?.dispose();
    firstDraw122?.dispose();sunlight.dispose();cast.dispose();finishes.dispose();release();
    world.traverse(o=>{
      o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();
      for(const mat of [o.material].flat().filter(Boolean)){
        for(const val of Object.values(mat))if(val?.isTexture)val.dispose();
        mat.dispose();
      }
    });

    lobby122?.dispose();releaseShared?.();guides?.dispose();r.dispose();
  }
  function pick(x,y){
    const bounds=canvas.getBoundingClientRect(),ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2(2*(x-bounds.left)/bounds.width-1,1-2*(y-bounds.top)/bounds.height),cam);
    if(s.dorm?.active())return {residence:residences.pick(ray)};
    if(s.gallery?.active())return exhibition.pick(ray);
    if(s.ab?.active())return indoor?.pick(ray)||null;
    return address(s.data,ray.ray.origin,ray.ray.direction,sites?.pick(ray));
  }
  // Re-render from the same 3D camera. No resampling of the gameplay bitmap.
  function print(){
    const old=r.getPixelRatio(),cap=Math.min(4096,r.capabilities.maxTextureSize);
    const pixels=safe||s.prefs.quality==='mobile'?2600000:8294400;
    const dpi=Math.min(cap/Math.max(w,h),Math.sqrt(pixels/(w*h)));
    if(dpi<=old)return canvas;
    const photo=document.createElement('canvas');
    try{
      r.setDrawingBufferSize(w,h,dpi);
      submitMain();
      photo.width=canvas.width;photo.height=canvas.height;
      const ctx=photo.getContext('2d',{alpha:false});
      if(!ctx||!photo.width||r.getContext().isContextLost())return canvas;
      ctx.drawImage(canvas,0,0);return photo;
    }catch{return canvas;}
    finally{r.setDrawingBufferSize(w,h,old);submitMain();}
  }
  return {draw,zoom,regions,apple,safe,software,paceTablet,get lens122(){return {camera:cam,nearEye,field:field122,distance,guides,vistas:vistas122.stats};},get streaming(){return streaming;},stats85:r.info.render,dispose,cast,pick,print,loadAB,water:(x,z,jet)=>outdoor.fields.touch33.value.set(x,z,0,jet?1:0),center:()=>offset.setScalar(0)};
}
