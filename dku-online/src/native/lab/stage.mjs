import * as T from 'three';
import {OrbitControls} from '../../vendor/OrbitControls.js';
import {company} from '../cast.mjs';

const palettes={
  court:['#dde9e4','#cad7d0','#648d81'],paper:['#f6f0e3','#eee2cf','#967859'],
  dark:['#23343c','#1e2d34','#83a5a9'],mist:['#dce4ee','#b9cad9','#4c6b83']
};
const lights={
  day:[0xfff5dd,0xe2efff,0xa2abb4,2.24,1.49],warm:[0xffc98e,0xffe1bc,0x918191,2.63,1.17],
  overcast:[0xe7f4ff,0xfafcff,0x9ba4a0,1.35,1.78],night:[0x99baff,0xbaceee,0x947d75,.85,.89]
};
function createFloor(scene){
  const floor=new T.Mesh(new T.PlaneGeometry(150,150),new T.MeshBasicMaterial({color:0xffffff}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-.006;scene.add(floor);
  const shadow=new T.Mesh(floor.geometry,new T.ShadowMaterial({opacity:.155,transparent:true,depthWrite:false}));
  shadow.position.y=-.003;shadow.rotation.copy(floor.rotation);shadow.receiveShadow=true;scene.add(shadow);
  const grid=new T.GridHelper(32,128,0xffffff,0xffffff);
  grid.material.transparent=true;grid.material.opacity=.31;grid.material.depthWrite=false;grid.material.vertexColors=false;
  grid.position.y=-.001;scene.add(grid);
  return {grid,shadow,floor};
}
async function actor(data,classic){
  const scene=new T.Scene(),group=new T.Group(),stage=createFloor(scene);
  scene.add(group);
  const key=new T.DirectionalLight(0xffffff,2),sky=new T.HemisphereLight(0xf8ffff,0xababa8,1.6);
  const bounce=new T.DirectionalLight(0xfff0d1,.72);
  key.position.set(-3,5,3.5);bounce.position.set(2.1,2,-3);
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-2,right:2,top:2.6,bottom:-2,near:.3,far:14});
  key.shadow.bias=-.0004;key.shadow.normalBias=.013;
  scene.add(key,bounce,sky);
  scene.background=new T.Color();scene.fog=new T.FogExp2(0xffffff,.15);
  const s={data:{...data,targets:{}},scene:'lab',stroll:true,closeup:true,looks29:{},mood29:0,
    travel:{height:0,vertical:0,land:0,config:data.travel,platform:()=>0},prefs:{crowds:false},portraitYaw:0};
  const j={avatar:'01-qinghe',quiet:false};
  const cast=await company(group,s,j,{classic,lab:true});
  let previous,helper,cylinder,markers=[];
  function releaseHelper(){
    if(!helper)return;
    for(const item of [helper,cylinder,...markers]){
      item.removeFromParent();item.geometry.dispose();item.material.dispose();
    }
    helper=cylinder=null;markers=[];
  }
  function debug(o){
    if(previous===o)return;
    releaseHelper();
    previous=o;
    helper=new T.SkeletonHelper(o.joints.Root);
    helper.material.depthTest=false;helper.material.transparent=true;helper.renderOrder=10;
    if(helper.setColors)helper.setColors(new T.Color(0xff824d),new T.Color(0x1e9fd7));
    scene.add(helper);
    // The campus uses a walkability grid. Show the radius term of the gate
    // trigger here, only as a reference for scale.
    const rad=data.motion.radius/data.meterScale;
    const cage=new T.CylinderGeometry(rad,rad,1.73,36,1,true);
    cylinder=new T.LineSegments(new T.EdgesGeometry(cage,30),new T.LineBasicMaterial({color:0xd77740,transparent:true,opacity:.83}));
    cage.dispose();cylinder.position.y=.865;scene.add(cylinder);
    for(let i=0;i<2;i++){
      const ring=new T.Mesh(new T.RingGeometry(.074,.081,38),new T.MeshBasicMaterial({side:T.DoubleSide,depthTest:false,transparent:true,opacity:.85}));
      ring.rotation.x=-Math.PI/2;ring.renderOrder=9;scene.add(ring);markers.push(ring);
    }
  }
  let palette,lighting;
  function update(doc,ui,test,dt){
    const {avatar,look,mood,profile}=doc;
    if(palette!==ui.palette){
      palette=ui.palette;
      const [bg,floor,line]=palettes[palette];
      scene.fog.color.set(bg);scene.background.set(bg);
      stage.floor.material.color.set(floor);stage.grid.material.color.set(line);
    }
    if(lighting!==ui.light){
      lighting=ui.light;
      const [main,upper,lower,d,h]=lights[lighting];
      key.color.set(main);key.intensity=d;
      sky.color.set(upper);sky.groundColor.set(lower);sky.intensity=h;
      bounce.intensity=lighting==='night'?.42:.62;
    }
    stage.grid.visible=ui.grid;
    stage.grid.position.x=-(test.x%1);stage.grid.position.z=-(test.z%1);
    stage.shadow.visible=profile.shadow>0;
    stage.shadow.material.opacity=.18*profile.shadow;
    j.avatar=avatar;s.mood29=mood;
    s.looks29[avatar]=classic?data.cast.atelier.defaults[avatar]:look;
    s.lab=test;
    cast.fill.value=ui.light==='night'?.087:.17;
    group.position.set(-test.x,0,-test.z);
    cast.update(test.x,test.z,dt,false,false,200);
    const o=cast.people.get(avatar);
    debug(o);
    helper.visible=ui.bones;cylinder.visible=ui.cage;
    for(const m of Object.values(o.parts)){m.castShadow=true;m.material.fog=false;}
    for(let i=0;i<2;i++){
      const side=i?'R':'L',state=o.debug?.feet?.[side];
      markers[i].visible=!!(ui.contacts&&state);
      if(markers[i].visible){
        const ring=markers[i];
        ring.position.set(state.x*o.pivot.scale.y,.009,state.z*o.pivot.scale.y);
        ring.material.color.set(state.contact?0x008160:0xe68532);
      }
    }
    return o;
  }
  function dispose(){
    releaseHelper();cast.dispose();
    for(const item of Object.values(stage)){
      item.geometry.dispose();item.material.dispose();
    }
    key.shadow.dispose();
  }
  return {scene,cast,update,dispose};
}

export async function stage(canvas,data){
  const r=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  r.setPixelRatio(Math.min(devicePixelRatio,2));
  r.outputColorSpace=T.SRGBColorSpace;
  r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
  r.info.autoReset=false;
  const main=await actor(data,false);
  if(!main.cast.student)throw Error('精调资源读取失败，请检查本机资源清单。');
  let old=null,loading;
  const camera=new T.PerspectiveCamera(31,1,.012,100);
  const orthographic=new T.OrthographicCamera(-1,1,1,-1,.01,100);
  let current=camera,controls,rect=[0,0,false],faceAnchor=null,faceScale=1;
  let bodyScale=1;
  const headPosition=new T.Vector3();
  function projection(ortho=false){
    const next=ortho?orthographic:camera;
    const target=controls?.target.clone()||new T.Vector3(0,.87,0);
    const dist=controls?current.position.distanceTo(target):4.15;
    if(next!==current){
      next.position.copy(current.position);
      if(ortho)next.zoom=4.15/dist;
      else next.position.sub(target).setLength(4.15/current.zoom).add(target);
    }
    controls?.dispose();
    current=next;
    controls=new OrbitControls(current,canvas);
    controls.target.copy(target);
    controls.enableDamping=true;controls.dampingFactor=.14;controls.zoomSpeed=.9;
    controls.minDistance=.45;controls.maxDistance=13;controls.minZoom=.33;controls.maxZoom=8;
    controls.maxPolarAngle=Math.PI*.554;controls.minPolarAngle=.03;
    current.updateProjectionMatrix();controls.update();
  }
  camera.position.set(1.64,1.23,3.82);projection();
  function view(which,air=false){
    controls.enableDamping=false;controls.update();
    const face=which==='face',yaw=({front:0,side:1.571,back:Math.PI,face:.095,door:-2.15,reset:.46})[which];
    const d=face?1.09*faceScale:(air?5.84:4.12)*bodyScale;
    controls.target.set(0,face?1.55:(air?1.29:.87)*bodyScale,0);
    faceAnchor=face?controls.target.clone():null;
    current.position.set(Math.sin(yaw)*d,face?1.582:(air?1.58:which==='reset'?1.34:1.07)*bodyScale,Math.cos(yaw)*d);
    if(current===orthographic)current.zoom=4.15/d;
    controls.enableDamping=true;
    current.updateProjectionMatrix();controls.update();
  }
  async function compare(){
    if(!loading)loading=actor(data,true);
    old=await loading;
  }
  function render(doc,ui,test,dt){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!height||!width)return;
    const both=!!(ui.split&&old);
    if(rect[0]!==width||rect[1]!==height||rect[2]!==both){
      rect=[width,height,both];
      const aspect=width/height/(both?2:1);
      r.setSize(width,height,false);
      camera.aspect=aspect;camera.updateProjectionMatrix();
      const size=4.15*Math.tan(camera.fov*Math.PI/360);
      Object.assign(orthographic,{left:-size*aspect,right:size*aspect,top:size,bottom:-size});
      orthographic.updateProjectionMatrix();
    }
    controls.update();r.info.reset();
    const o=main.update(doc,ui,test,dt);
    faceScale=o.pivot.scale.y*doc.profile.head;
    // Keep tall combinations of hair, hat, head and leg length inside the
    // frame. Fit from the rest dimensions only, without following every step.
    const crown=(doc.look[7]||[2,3,6].includes(doc.look[0])) ? .11 : 0;
    const stature=o.pivot.scale.y*(1.79+.836*(doc.profile.legs-1)+.31*(doc.profile.head-1)+crown);
    const scale=Math.max(1,stature/1.86);
    if(!faceAnchor&&scale!==bodyScale){
      const ratio=scale/bodyScale;
      controls.target.multiplyScalar(ratio);
      current.position.multiplyScalar(ratio);
      if(current===orthographic){
        current.zoom/=ratio;
        current.updateProjectionMatrix();
      }
      controls.update();
    }
    bodyScale=scale;
    if(faceAnchor){
      // Follow the actual head joint through height changes and seated poses.
      // Translate camera and target together to preserve a manual pan or orbit.
      o.joints.Head.getWorldPosition(headPosition);
      headPosition.y+=.054*faceScale;
      headPosition.sub(faceAnchor);
      current.position.add(headPosition);controls.target.add(headPosition);
      faceAnchor.add(headPosition);
    }
    if(both){
      old.update(doc,ui,test,dt);
      r.setScissorTest(true);
      const half=Math.floor(width/2);
      for(const [x,w,world] of [[0,half,old.scene],[half,width-half,main.scene]]){
        r.setViewport(x,0,w,height);r.setScissor(x,0,w,height);r.render(world,current);
      }
      r.setScissorTest(false);
    }else{
      r.setViewport(0,0,width,height);r.render(main.scene,current);
    }
    return {o,calls:r.info.render.calls,faces:r.info.render.triangles,textures:r.info.memory.textures,
      shadowMapBytes:1024*1024*8*(both?2:1)};
  }
  return {render,compare,view,projection,limited:!main.cast.student.revision,clips:main.cast.student.clips,dispose(){
    old?.dispose();main.dispose();controls.dispose();r.dispose();
  }};
}
