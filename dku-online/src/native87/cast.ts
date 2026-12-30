import {parseCampus119} from './geometry85.mjs';
import {approachLevel} from './approaches.mjs';
import {art} from './public-assets.mjs';
import {overlay} from './travel.mjs';
import * as T from 'three';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {contact} from './iris.mjs';
import {Stride,sample,wrap} from './stride.mjs';
import {loadStudent,compatible} from './student.mjs';
import {animate} from './student-motion.mjs';
import {profile,applied,extendStyles} from './student-profile.mjs';
import {studentMaterial,shoeShadows} from './student-material.mjs';
import {validLook} from './atelier.mjs';
import {accessories} from './student-contact.mjs';
import {alignSeat} from './student-seat.mjs';
import {stairStrip,treadHeight} from './student-treads.mjs';
import {remoteCast} from './student-peers.mjs';
import {remember} from './student-presence.mjs';
import {rideVisuals120} from './ride-model120.mjs';
import {lanePlan122,fadeDyes122,actorPass122} from './people120.mjs';

// The exporter supplies ordered, disjoint runs of millimetre heights.
// Index those runs directly instead of expanding 368,274 individual cells.
// A page points at the first run whose exclusive end exceeds the page start.
function heightIndex118(runs){
  function expand(){
    const heights=new Map();
    for(const [base,len,y] of runs)for(let i=0;i<len;i++)heights.set(base+i,y*.001);
    return heights;
  }
  if(!Array.isArray(runs)||!runs.length||!Array.isArray(runs[0])||!Array.isArray(runs.at(-1)))return expand();
  const first=runs[0][0],last=runs.at(-1),count=runs.length;
  if(!Number.isInteger(last[0])||!Number.isInteger(last[1]))return expand();
  const end=last[0]+last[1];
  if(!Number.isInteger(first)||first< -2147483648||end>2147483647||
     end<=first||end-first>33554432)return expand();
  const pageSize=1024,head=new Uint32Array(Math.ceil((end-first)/pageSize)+1);
  const from=new Int32Array(count),to=new Int32Array(count),mm=new Int16Array(count);
  let previous=first,page=0;
  for(let i=0;i<count;i++){
    const run=runs[i];
    if(!Array.isArray(run)||!Number.isInteger(run[0])||!Number.isInteger(run[1]))return expand();
    const a=run[0],b=a+run[1],height=run[2];
    // Noncanonical data keeps the original Map semantics, including the
    // final writer at overlapping cells and values outside Int16 range.
    if(a<previous||b<=a||b>end||
       !Number.isInteger(height)||height< -32768||height>32767||Object.is(height,-0))return expand();
    from[i]=a;to[i]=b;mm[i]=height;previous=b;
    while(first+page*pageSize<b)head[page++]=i;
  }
  head[page]=count-1;
  return {get(key){
    if(!Number.isInteger(key)||key<first||key>=end)return;
    const cell=Math.floor((key-first)/pageSize);
    let lo=head[cell],hi=head[cell+1];
    while(lo<hi){
      const mid=(lo+hi)>>>1;
      if(key>=to[mid])lo=mid+1;else hi=mid;
    }
    if(key>=from[lo])return mm[lo]*.001;
  }};
}

export async function company(world,s,j,options:{lab?:boolean,classic?:boolean}={}){
  const spec=s.data.cast,lib={},people=new Map(),stride=new Stride(spec);
  const studentTask=options.classic?null:loadStudent(parseCampus119);
  const shadow=new T.PlaneGeometry(1.18,1.18),shade=contact(.38);
  const dye=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
  // Velvet rim on the silhouette, without another pass or a full-screen filter.
  const fill={value:.185};
  dye.onBeforeCompile=shader=>{
    shader.uniforms.irisFill=fill;
    shader.fragmentShader='uniform float irisFill;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=smoothstep(.45,.88,1.-abs(normal.z))*max(0.,dot(normal,vec3(.72,.69,0.)));
      float cool=1.-smoothstep(-.35,.42,dot(normal,vec3(-.51,.69,.52)));
      vec3 shade=mix(vec3(1.047,1.012,.957),vec3(.732,.844,.994),cool);
      float fabric36=pow(clamp(1.-abs(normal.z),0.,1.),3.);
      float gloss36=pow(max(.0,dot(normal,vec3(.36,.64,.675))),25.);
      outgoingLight+=vec3(.074,.057,.035)*gloss36+.042*diffuseColor.rgb*fabric36;
      outgoingLight=(diffuseColor.rgb*irisFill+outgoingLight*.86)*shade+vec3(.14,.115,.075)*rim;
      #include <opaque_fragment>`);
  };
  const localDye=dye.clone();
  localDye.customProgramCacheKey=()=>'campus-local-depth';
  localDye.onBeforeCompile=(shader,renderer)=>{
    dye.onBeforeCompile(shader,renderer);
    // Match the local depth-only offset in pigment.gdshader.
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nif(projectionMatrix[3][3]>.5){mvPosition.z+=.62;gl_Position=projectionMatrix*mvPosition;}');
  };
  const files=options.lab?['atelier29.bin']:['people05.bin','cats05.bin','atelier29.bin'];
  await Promise.all(files.map(async filename=>{
    const res=await art('pack/'+filename);
    if(!res.ok)throw Error(filename);
    const src=await parseCampus119(new GLTFLoader(),await res.arrayBuffer());
    src.scene.traverse(node=>{if(node.isSkinnedMesh){node.geometry.name=node.name;lib[node.name]=node;}});
  }));
  const student=await studentTask;
  if(student){
    extendStyles(spec.atelier);
    if(options.lab||j.avatar!=='01-qinghe')await student.expand();
  }
  let pending=false;
  const changedPreset=e=>{if(e.key?.startsWith('dku.student.1.'))pending=true;};
  if(student&&!options.lab)window.addEventListener('storage',changedPreset);
  function usePreset(o){
    const saved=options.lab?{}:applied(o.id);
    o.profile=profile(saved.profile);
    o.outfit=validLook(spec.atelier,saved.look)?saved.look:null;
    o.expression=Number.isInteger(saved.mood)&&spec.atelier.moods[saved.mood]?saved.mood:0;
    o.pivot.scale.setScalar((spec.people[o.id].heightScale||1)*o.profile.height);
    o.locks={};o.pattern='';pending=false;
  }
  const heights=heightIndex118(spec.ground);
  const vehicles=rideVisuals120(T,localDye,ground);
  function ground(x,z){
    if(s.dorm?.active())return s.dorm.elevation(x,-z);
    if(s.scene!=='campus')return 0;
    const surveyed=approachLevel(x,z)??s.terrain?.ground(x,z);
    if(surveyed!==undefined)return surveyed;
    const roadRow=s.data.loop83.height[Math.round(z*2)];
    if(roadRow){
      const q=Math.round(x*2);
      for(const [start,end,millimetres] of roadRow){
        if(q>=start&&q<=end)return millimetres*.001;
      }
    }
    const a=Math.floor(4*x),b=Math.floor(4*z),f=4*x-a,g=4*z-b,i=a*8192+b;
    const row=n=>(heights.get(n)??.004)*(1-f)+(heights.get(n+8192)??.004)*f;
    return row(i)*(1-g)+row(i+1)*g;
  }
  function spawn(key,alias=key,guest=false){
    const id=alias;
    const recipe=spec.people[id],cat=recipe.kind==='cat',src=options.lab?lib.top0:lib[recipe.code+'0'];
    const enhanced=(key===j.avatar||guest)&&!cat&&compatible(student,src);
    const skinSource=enhanced?student.source:src;
    const pivot=new T.Group(),root=skinSource.skeleton.bones[0].clone(true);
    const bones=skinSource.skeleton.bones.map(b=>root.getObjectByName(b.name));
    const rig=new T.Skeleton(bones,skinSource.skeleton.boneInverses);
    const mesh=new T.SkinnedMesh(src.geometry,key===j.avatar?localDye:dye);
    mesh.bind(rig,src.bindMatrix);mesh.frustumCulled=false;
    const spot=new T.Mesh(shadow,shade);
    spot.rotation.x=-Math.PI/2;spot.position.y=.032;
    spot.scale.set(cat?.77:.82,cat?1.38:.52,1);
    pivot.scale.setScalar(recipe.heightScale??1);
    // Layer 1 contains just the current local character and its contact shadow.
    if(key===j.avatar||key==='cat-0'){mesh.layers.enable(1);spot.layers.enable(1);}
    if(!enhanced&&!cat&&key!==j.avatar){
      // The stand-in and the compact outfit share a pivot, not a rig.
      // Three normally propagates matrices into invisible subtrees too.
      // Keep the shadow and carried objects current while the other rig
      // owns the pose, then resume before the first visible bone upload.
      const propagate=root.updateMatrixWorld;
      root.updateMatrixWorld=function(force){
        if(pivot.visible&&mesh.visible)propagate.call(this,force);
      };
    }
    pivot.add(root,mesh,spot);world.add(pivot);
    const obj={pivot,mesh,rig,spot,id,cat,enhanced,tier:0,last:'',age:0,mix:{},previous:{},seed:Number(recipe.code.slice(1))*.137,
      joints:Object.fromEntries(bones.map(b=>[b.name,b])),rest:Object.fromEntries(bones.map(b=>[b.name,b.position.clone()]))};
    if(enhanced){
      if(guest){
        obj.personal=guestMaterial();obj.profile=profile();
      }else usePreset(obj);
      obj.probe=(x,z)=>{
        if(s.closeup||!s.stroll)return 0;
        if(obj.treads&&Math.abs(z-obj.treads.z)<obj.treads.width*.5){
          return treadHeight(obj.treads,x)-pivot.position.y;
        }
        const dx=x-pivot.position.x,dz=z-pivot.position.z,u=s.data.meterScale;
        if(s.atlas119?.flight||s.field111?.spiral)
          return s.travel.platform(x*u,z*u,s.scene)-pivot.position.y;
        return ground(x,z)+s.travel.platform(s.x+dx*u,s.y+dz*u,s.scene)-pivot.position.y;
      };
    }
    people.set(key,obj);return obj;
  }
  // Keep at most one extra screen of ambient walkers, detached from the
  // scene. Only a lane with the same identity may reclaim its old skeleton.
  // Hair, bag, umbrella, bicycle and contact shadow share the distance fade.
  // Instances are allocated only for drawn neighbours and disposed with them.
  const fades=fadeDyes122(T,dye);
  function mask122(o){
    const alpha=o.fade122??1;
    if(alpha<1&&!o.dye122){
      o.dye122=fades.create();
      o.mesh.material=o.dye122;
    }
    if(o.dye122){
      o.dye122.opacity=alpha;
      if(o.extra)o.extra.material=o.dye122;
    }
    o.spot.scale.set(.82*Math.sqrt(alpha),.52*Math.sqrt(alpha),1);
  }
  function release122(o){o.dye122?.dispose();o.rig.dispose();}
  const parked=new Map();
  function clearParked(){
    for(const o of parked.values())release122(o);
    parked.clear();
  }
  function retire(key){
    if(!key.startsWith('ambient/')){drop(key);return;}
    const o=people.get(key);
    world.remove(o.pivot);people.delete(key);parked.set(key,o);
    if(parked.size>14){
      const oldest=parked.keys().next().value;
      release122(parked.get(oldest));parked.delete(oldest);
    }
  }
  function laneActor(key,look){
    if(people.has(key))return people.get(key);
    if(!parked.has(key))return spawn(key,look);
    const o=parked.get(key);
    parked.delete(key);people.set(key,o);world.add(o.pivot);o.last='';
    return o;
  }
  function drop(id){
    const o=people.get(id);o.tag?.remove();o.halo?.geometry.dispose();o.halo?.material.dispose();world.remove(o.pivot);release122(o);people.delete(id);
    o.personal?.material.dispose();
  }
  // Shared colour buffers contain neutral tints and a separately weighted hem.
  // One local material is shared across all slots. No per-frame geometry edits.
  const fabric=localDye.clone(),skin={value:new T.Color()},tint={value:new T.Color()},flutter={value:0};
  fabric.customProgramCacheKey=()=>'watercourt-atelier29';
  fabric.onBeforeCompile=(sh,r)=>{
    localDye.onBeforeCompile(sh,r);
    Object.assign(sh.uniforms,{skin29:skin,hair29:tint,hem29:flutter});
    sh.vertexShader='uniform vec3 skin29,hair29;uniform float hem29;\n'+sh.vertexShader
      .replace('#include <color_vertex>',`#include <color_vertex>
        if(abs(uv.x-.25)<.01)vColor.rgb*=2.*skin29;
        if(abs(uv.x-.5)<.01)vColor.rgb*=2.5*hair29;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        if(abs(uv.x-.25)>.01&&uv.x<.83)transformed.z+=hem29*uv.y*sin(position.x*18.+position.z*7.);`);
  };
  const fine=studentMaterial(fabric),soles=shoeShadows(shadow);
  function guestMaterial(){
    const personal=studentMaterial(fabric);
    const apply=personal.material.onBeforeCompile;
    personal.material.onBeforeCompile=(shader,r)=>{
      apply(shader,r);
      Object.assign(shader.uniforms,{skin29:personal.skin,hair29:personal.tint,hem29:personal.flutter});
    };
    personal.skin={value:new T.Color()};
    personal.tint={value:new T.Color()};
    personal.flutter={value:0};
    return personal;
  }
  function dress(o,moving,name){
    const {fields,defaults}=spec.atelier;
    const guest=o.personal;
    const look=guest?o.outfit||defaults[o.id]:s.fitting29||o.outfit||s.looks29?.[o.id]||defaults[o.id];
    const mood=guest?o.expression||0:s.mood29||o.expression||0;
    if(o.enhanced&&!guest&&!options.lab)remember(s,o,look,mood);
    (guest?.flutter||flutter).value=j.quiet?0:(moving?.021:.004)*Math.sin(stride.clock*(moving?14:3));
    const props=o.enhanced?accessories(name,look[8],!guest&&!!s.demo):{gear:look[8],item:'',seat:'',furniture:''};
    if(o.riding120&&[2,3,6].includes(props.gear))props.gear=0;
    const stage=guest?'':props.seat||spec.atelier.props[s.demo]||'';
    const faceIndex=Number(spec.people[o.id].code.slice(1));
    if(o.enhanced&&(faceIndex||look[3]||look[4]||look[5]||props.gear>=4))student.expand();
    const pattern=look.join('/')+'-'+mood+stage+props.item+props.gear+'-'+(student?.revision||0);
    if(o.pattern!==pattern){
      o.pattern=pattern;o.mesh.visible=false;
      o.parts??={};
      o.prop=['','SATCHEL','CAMERA','BOOK','SATCHEL','BACKPACK','PORTFOLIO'][props.gear];
      (guest?.skin||skin).value.set('#'+fields[2].colors[look[2]]);
      (guest?.tint||tint).value.set('#'+fields[1].colors[look[1]]);
      const names={stage,face:'face'+faceIndex+'m'+mood};
      for(const i of [0,3,4,5,6,7,8,9])names[fields[i].key]=fields[i].key+look[i];
      if(o.riding120)names.gear='gear'+props.gear;
      if(look[7])names.hair='capHair'+look[0];
      if(o.enhanced){
        const parts=student.parts;
        names.item=props.item;names.furniture=props.furniture;names.gear='gear'+props.gear;
        names.head='head'+faceIndex;
        if(!parts[names.top]&&!lib[names.top])names.top='top0';
        names.palms=parts[names.top]?'palms':'';
        names.devices=parts[names.top]?'devices':'';
        if(student.revision){
          names.legs=[2,6].includes(look[4])?'legs2':look[4]>=7?'legs7':'legs0';
          names.foot=[2,5,6].includes(look[5])?'foot2':'foot0';
        }
        o.look=look;
      }
      if(!lib[names.legs]&&!student?.parts[names.legs])names.legs='legs0';
      if(!o.enhanced&&!lib[names.top])names.top='top0';
      for(const [slot,id] of Object.entries(names)){
        let mesh=o.parts[slot];
        const piece=(o.enhanced&&student.parts[id])||lib[id];
        if(!piece){if(mesh)mesh.visible=false;continue;}
        if(!mesh){
          mesh=o.parts[slot]=new T.SkinnedMesh(piece.geometry,guest?.material||(o.enhanced?fine.material:fabric));
          mesh.bind(o.rig,o.mesh.bindMatrix);mesh.frustumCulled=false;if(!guest||o.partner)mesh.layers.enable(1);
          o.pivot.add(mesh);
        }
        mesh.geometry=piece.geometry;mesh.visible=true;
      }
    }
    if(['BOOK','PORTFOLIO'].includes(o.prop))o.parts.gear.visible=['idle','page','walk','brisk','run','sprint','diagonal','stairs','slope','wave','read','listen','ask','holdBook'].includes(name);
  }
  // Two 418 mm links in bind space. Sampling never changes Travel or collision.
  function groundPose(o,keys){
    if(s.scene!=='campus')return;
    const u=s.data.meterScale,size=o.pivot.scale.y;
    const floor=(x,z)=>ground(px+x,pz+z)+s.travel.platform(s.x+x*u,s.y+z*u,s.scene);
    const base=floor(0,0),fx=Math.sin(stride.yaw),fz=Math.cos(stride.yaw);
    for(const side of ['L','R']){
      const hip=keys['Thigh'+side]||[0,0,0],knee=keys['Shin'+side]||[0,0,0],ankle=keys['Ankle'+side]||[0,0,0];
      const dz=-.418*(Math.sin(hip[0])+Math.sin(hip[0]+knee[0])),dx=side==='L'?.091:-.091;
      const down=.418*(Math.cos(hip[0])+Math.cos(hip[0]+knee[0]));
      const x=(fx*dz+fz*dx)*size,z=(fz*dz-fx*dx)*size;
      const dh=T.MathUtils.clamp((floor(x,z)-base)/size,-.12,.145);
      const slope=T.MathUtils.clamp((floor(x+fx*.16,z+fz*.16)-base)/size-dh,-.044,.044);
      if(Math.abs(dh)<.002&&Math.abs(slope)<.002)continue;
      const bend=Math.acos(Math.min(1,Math.hypot(down-dh,dz)/.836));
      hip[0]=-Math.atan2(dz,down-dh)-bend;knee[0]=2*bend;ankle[0]=-hip[0]-knee[0]-Math.atan2(slope,.16);
      keys['Thigh'+side]=hip;keys['Shin'+side]=knee;keys['Ankle'+side]=ankle;
    }
  }
  function paint(o,name,p,dt,pixels){
    if(o.enhanced){
      animate(o,name,p,dt,{s,j,stride,student,probe:o.probe});
      (o.personal||fine).set(o.profile,o.look,o.speech||0,o.lap);
      if(!o.personal)soles.update(o);
      return;
    }
    const recipe=spec.people[o.id],style=recipe.style,clips=o.cat?spec.catClips:spec.clips;
    const tier=Math.min(recipe.triangles.length-1,pixels>(o.tier===2?105:131)?2:pixels>(o.tier>0?24:32)?1:0);
    if(tier!==o.tier&&!options.lab){o.tier=tier;o.mesh.geometry=lib[recipe.code+tier].geometry;}
    const clip=o.remote?.[name]||clips[name];
    let keys=sample(clip,p);
    if(name==='idle'&&!o.remote?.idle)for(const [k,offset] of Object.entries(recipe.idlePose||{})){
      keys[k]=keys[k].map((v,i)=>v+offset[i]);
    }
    if(!o.cat&&['walk','run','idle','diagonal','slope','stairs','glide','skate','listen','wave','ask','point','door','finish'].includes(name)){
      const prop=o.prop??style[7];
      const hold=prop==='CAMERA'?'holdCamera':['BOOK','PORTFOLIO','NOTES','TABLET','LAPTOP'].includes(prop)?'holdBook':'';
      if(hold){
        const overlay=sample(clips[hold],p);
        const twoHands=hold==='holdCamera'&&!['wave','ask','point','door','finish'].includes(name);
        for(const k of ['ArmL','ForearmL','ArmR','ForearmR'])if(twoHands||k.endsWith('L'))keys[k]=overlay[k];
        if(overlay.HandL)keys.HandL=overlay.HandL;
      }
    }
    if(o.ride)Object.assign(keys,sample(s.data.cyclePose,p));
    if(o.rain){
      keys.ShoulderR=[0,0,0];keys.ArmR=[-.08,0,0];keys.ForearmR=[-1.54,0,0];keys.HandR=[0,0,0];
    }
    if(!o.riding120&&!o.remote&&o.id===j.avatar&&!stride.demo&&/^(left|right)/.test(stride.requested)){
      const key=stride.requested,twist=sample(clips[key],stride.time/clips[key].seconds);
      for(const k of ['Head','Chest'])keys[k]=twist[k];
    }
    if(o.remote?.wave&&o.wave){
      const wave=sample(o.remote.wave,(stride.clock-o.waveStart)/o.remote.wave.seconds%1);
      for(const k in wave)if(/^(ArmR|ForearmR|HandR|ShoulderR|Chest|Neck|Head)$/.test(k))keys[k]=wave[k];
    }
    if(o.remote?.jump&&o.travel?.vertical){
      keys=sample(o.remote.jump,.5*(1-o.travel.vertical/s.data.travel.launch));
    }else if(o.travel)overlay(keys,s.data.travelClips,o.travel,s.data.travel,sample,o.board);
    if(o.bank&&keys.Spine)keys.Spine[2]+=o.bank;
    if(o.parts&&!s.closeup&&s.stroll){
      const vertical=o.travel?.vertical??s.travel.vertical;
      if(o.vaulting)keys=sample(clips.vault,(1-vertical/s.travel.config.launch)*.5);
      else if(!vertical&&['walk','diagonal','run','slope','stairs','idle'].includes(name)){
        const f=(stride.clock-o.liftOff)/.12;
        if(f<1&&name!=='idle'){
          const start=sample(clips.start,f);
          for(const k of ['Chest','Spine','ArmL','ArmR'])if(start[k])keys[k]=start[k].map((v,i)=>v*(1-f)+(keys[k]?.[i]||0)*f);
        }
        groundPose(o,keys);
      }
    }
    if(o.last!==name){o.mix=o.previous;o.age=0;o.last=name;}
    o.age+=dt;
    const t=Math.min(1,o.age/(name==='run'?.18:name==='walk'?.12:.165));
    const fade=t*t*(3-2*t);
    for(const joint of o.rig.bones){
      joint.position.copy(o.rest[joint.name]);joint.quaternion.identity();joint.scale.setScalar(1);
    }
    if(fade<1)for(const k of Object.keys(o.mix))if(!keys[k])keys[k]=k.endsWith('#')?[1,1,1]:[0,0,0];
    for(const k of Object.keys(keys)){
      const bone=o.joints[k.replace(/[@#]$/,'')];
      const from=o.mix[k]||(k.endsWith('#')?[1,1,1]:[0,0,0]);
      const v=keys[k]=fade<1?keys[k].map((x,i)=>from[i]+(x-from[i])*fade):keys[k];
      if(k.endsWith('@'))bone.position.add(new T.Vector3(...v));
      else if(k.endsWith('#'))bone.scale.set(...v);
      else bone.rotation.set(...v,'XYZ');
    }
    o.previous=keys;
  }
  const locals=Object.entries(spec.people).filter(([k])=>s.data.targets[k]);
  let scene='',id='',px=0,pz=0;
  // Only local neighbours get skeletons. Their clock and paths
  // never enter the player simulation, target registry or peer collection.
  const crowdFrustum=new T.Frustum(),crowdMatrix=new T.Matrix4(),localBounds=new T.Sphere(new T.Vector3(),2.35);
  const walks122=lanePlan122(s.data.lanes||[]);
  function promenade(keep,dt,pixels,weather,props,cam){
    if(!weather||!props||scene!=='campus'||s.closeup||s.prefs?.crowds===false||j.quiet||weather.still)return;
    const eco=weather.scale<.8,rain=weather.air.sky[1]>.18,time=weather.air.clock,k=s.data.meterScale;
    // Prewarm from behind the camera too. The absolute population and
    // walking clock do not depend on scene order or on a transient GPU dip.
    const small=['low','mobile'].includes(s.prefs?.quality);
    const radius=small?49:61;
    if(cam)crowdFrustum.setFromProjectionMatrix(crowdMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    for(const [i,lane] of walks122.entries()){
      const {x,y,dx,dy,length,speed,role}=lane;
      if(!lane.modes.includes(weather.mode)||rain&&role!=='w')continue;
      const duration=length/(k*speed);
      let a,b,leg,yaw;
      if(lane.loop){
        const path=lane.loop;
        leg=(time+duration*lane.phase)%duration;
        const u=leg/duration*path.length,i=Math.floor(u);
        const p=path[i],q=path[(i+1)%path.length];
        [a,b]=s.world(p[0]+(q[0]-p[0])*(u-i),p[1]+(q[1]-p[1])*(u-i));
        yaw=Math.atan2(q[0]-p[0],q[1]-p[1]);
      }else{
        if(Math.abs(x+dx*length/2-s.x)>(radius+7)*k+Math.abs(dx)*length/2||
           Math.abs(y+dy*length/2-s.y)>(radius+7)*k+Math.abs(dy)*length/2)continue;
        const period=duration+1.8,u=(time+2*period*lane.phase)%(2*period),back=u>=period;
        leg=u%period;
        const q=Math.min(1,leg/duration),walk=length*(back?1-q:q);
        [a,b]=s.world(x+dx*walk,y+dy*walk);
        const turn=Math.min(1,Math.max(0,(leg-duration-.15)/1.5));
        yaw=Math.atan2(dx,dy)+Math.PI*((back?1:0)+turn*turn*(3-2*turn));
      }
      const d=Math.hypot(a-px,b-pz);
      const key='ambient/'+i;
      if(d>radius+(people.has(key)?7:3))continue;
      const h=ground(a,b);
      const o=laneActor(key,lane.look);
      // Projection decides drawing only, never identity or residency.
      o.fade122=1-T.MathUtils.smoothstep(d,radius-5,radius+2);
      localBounds.center.set(a,h+1,b);
      o.pivot.visible=o.fade122>0&&(!cam||cam.layers.isEnabled(0)&&
        crowdFrustum.intersectsSphere(localBounds));
      o.pivot.userData.actor122=key;
      keep.add(key);
      o.pivot.position.set(a,h,b);
      o.pivot.rotation.y=yaw;
      o.ride=role==='b';o.rain=rain;
      const accessory=o.ride?'bicycle':rain?(i%2?'parasol':'saffron'):'';
      if(accessory){
        if(!o.extra){o.extra=new T.Mesh(props[accessory],dye);o.pivot.add(o.extra);}
        o.extra.geometry=props[accessory];o.extra.visible=true;
        if(o.ride){o.extra.rotation.y=-Math.PI/2;o.extra.position.z=.176;}
      }else if(o.extra)o.extra.visible=false;
      mask122(o);
      const act=leg>=duration?(role==='r'?'stretchUp':'idle'):role==='r'?'run':'walk';
      const phase=lane.loop?time*speed/(spec.clips.run.seconds*3.54):o.ride?Math.min(leg,duration)*1.34:leg>=duration?(leg-duration)/1.8:leg/spec.clips[act].seconds;
      // Once the outfit rig takes over, leave the stand-in parked in its
      // current pose instead of paying for two moving skeletons.
      if(!o.mesh.visible||!o.pivot.visible){o.last=act;continue;}
      if(o.last!==act||o.wet!==rain||d<12||!o.stepped||time-o.stepped>(eco?.135:.069)){
        paint(o,act,phase%1,o.last?Math.max(dt,time-o.stepped):1,Math.min(pixels,eco?20:550/d));
        o.stepped=time;o.wet=rain;
      }
    }
  }
  const peers=remoteCast({s,j,world,people,spawn,drop,paint,dress,ground,stride,student,mask122});
  const localLayer={vertical:0,dash:0,land:0};
  function update(x,z,dt,moving,sitting,pixels,weather=null,props=null,cam=null,frustum=null,
                  displayHeight=s.travel.height,displayVelocity=s.travel.vertical,ridePose=null){
    const changed=scene!==s.scene||id!==j.avatar;
    if(changed){
      clearParked();
      for(const k of people.keys())drop(k);
      const crossed=scene&&scene!==s.scene;
      if(crossed)stride.play('door');
      id=j.avatar;scene=s.scene;px=x;pz=z;stride.phase=0;stride.wasMoving=false;
      spawn(id);
      if(crossed||s.field111?.active()||s.ab?.active()||s.dorm?.active()||s.gallery?.active())stride.yaw=Math.atan2(s.facing[0],s.facing[1]);
    }else if(s.ab?.snap&&s.ab.active()||s.field111?.active()&&s.field111.reorient){
      px=x;pz=z;stride.wasMoving=false;stride.phase=0;
      stride.yaw=Math.atan2(s.facing[0],s.facing[1]);
    }
    if(s.field111?.reorient)s.field111.reorient=false;
    const obj=people.get(id);
    if(obj.enhanced&&(pending||s.reloadStudent)){usePreset(obj);s.reloadStudent=false;}
    if(options.lab&&s.lab){
      const test=obj.preview=s.lab;
      obj.profile=test.profile;
      obj.pivot.scale.setScalar((spec.people[id].heightScale||1)*(obj.enhanced?test.profile.height:1));
      obj.pivot.position.set(x,test.lift,z);obj.pivot.rotation.set(0,0,0);
      obj.spot.position.y=.024-test.lift/obj.pivot.scale.y;
      obj.ride=obj.rain=obj.board=false;
      stride.clock=test.time;
      const active=obj.enhanced?test.name:test.classic;
      obj.travel=obj.enhanced?null:test.travel;
      obj.layer=test.layer||'';obj.layerStart=test.time-test.p*(spec.clips[test.layer]?.seconds||1);
      s.demo=active;
      dress(obj,!!test.speed,active);
      paint(obj,active,test.p,!obj.enhanced&&test.reset?1:dt,180);
      return;
    }
    if(moving)s.demo='';
    stride.demo=s.demo||'';
    if(s.gesture){
      if(s.shareStudent&&!s.closeup&&!s.fitting29)s.studentEvent=s.gesture;
      if(obj.enhanced&&['wave','salute','point'].includes(s.gesture)&&!s.closeup){
        obj.layer=s.gesture;obj.layerStart=stride.clock;
      }else stride.play(s.gesture);
      s.gesture='';
    }
    const ride=s.ride120?.mounted&&!s.closeup&&!sitting?(ridePose??s.ride120):null;
    if(obj.riding120&&!ride){
      obj.pivot.rotation.set(0,stride.yaw,0,'XYZ');
      obj.spot.scale.set(.82,.52,1);
      obj.last='';obj.locks={};stride.wasMoving=false;stride.phase=0;
    }
    obj.riding120=!!ride;
    const ax=.24*Math.sin(stride.yaw),az=.24*Math.cos(stride.yaw);
    s.grade=ground(x+ax,z+az)-ground(x-ax,z-az);
    const roomFloor=!s.closeup&&s.dorm?.active()?s.dorm.strideLevel?.(x,-z):undefined;
    obj.onSteps=roomFloor!==undefined;
    const onIndoorStair=s.atlas119?.flight||s.field111?.spiral;
    const datum=s.atlas119?.current||s.field111?.layout||(s.dorm?.active()?s.scene:null);
    if(obj.datum122!==datum){
      obj.locks={};obj.lastHipY=obj.floorY=undefined;
      obj.stepOffset=obj.drop=0;obj.datum122=datum;
    }
    obj.treads=s.ab?.active()&&obj.enhanced&&s.stroll&&!s.closeup?stairStrip(s.ab.treads,x,z,s.travel.floor):null;
    stride.treadSize=obj.treads?.depth||0;
    if(s.ab?.active()||obj.enhanced&&s.stroll&&!s.closeup&&(s.scene==='campus'||onIndoorStair)){
      const k=s.data.meterScale;
      const at=(f)=>s.travel.platform(s.x+ax*k*f,s.y+az*k*f,scene);
      const rise=at(1)-at(-1);
      if(s.ab?.active()||onIndoorStair)s.grade=rise;
      if(obj.enhanced&&s.stroll&&!s.closeup){
        const ahead=at(3.1),behind=at(-2.65),base=s.travel.floor;
        const grade=[rise,ahead-base,base-behind].find(h=>Math.abs(h)>.056&&Math.abs(h)<.55);
        obj.onSteps=!!obj.treads||!!grade||base>0&&s.scene==='campus';
        if(grade)s.grade=Math.sign(grade)*Math.max(Math.abs(grade),.12);
      }
    }
    obj.pivot.rotation.x=s.closeup||obj.enhanced?0:T.MathUtils.clamp(-s.grade/.95,-.09,.09);
    if(!stride.wasMoving&&moving)obj.liftOff=stride.clock;
    const travel=s.travel,step=.12*s.data.meterScale;
    if(!displayVelocity||s.closeup||!s.stroll)obj.vaulting=false;
    else if(displayVelocity>0&&travel.platform(s.x+travel.vx*step,s.y+travel.vz*step,s.scene)>.28)obj.vaulting=true;
    const oldYaw=stride.yaw;
    obj.speed=dt>0?Math.hypot(x-px,z-pz)/dt:0;
    stride.profile=obj.profile;
    stride.advanced=obj.enhanced?student.clips:null;
    let {name,p}=stride.tick(x-px,z-pz,dt,moving&&!changed,sitting,s,id,s.focus,j.quiet,
      side=>!s.travel.vertical&&!s.travel.dash&&window.dispatchEvent(new CustomEvent('campus-footstep',{detail:side})));
    // An idle walking clip folds the board bone to zero. Keep the
    // authored glide stance through stops, kick turns and airborne frames.
    if(s.ride120?.localBoard&&!s.closeup&&!sitting){
      name=s.running&&moving&&!travel.vertical?'skate':'glide';
      p=stride.phase;stride.requested='';stride.yaw=s.ride120.yaw;
    }
    if(ride){
      stride.yaw=ride.yaw;stride.requested='';name='idle';p=stride.clock%1;
    }
    if(s.shutter29&&s.demo){p=.5;dt=1;}
    px=x;pz=z;
    const jumpLift=s.closeup&&s.demo==='jump'?2*s.data.travel.launch**2/s.data.travel.gravity*p*(1-p):0;
    const flight=s.closeup?(s.ab?.active()?s.travel.floor:0)+jumpLift:displayHeight;
    const lean=j.quiet||s.closeup||!moving?0:T.MathUtils.clamp(-wrap(stride.yaw-oldYaw)/Math.max(.001,dt)*.022,-.21,.21);
    obj.bank=(obj.bank||0)+(lean-(obj.bank||0))*(1-Math.exp(-dt*14));
    localLayer.vertical=displayVelocity;localLayer.dash=travel.dash;localLayer.land=travel.land;
    obj.travel=s.closeup||ride?null:localLayer;obj.board=!s.stroll;
    const floorY=ground(x,z),strideY=roomFloor??floorY;
    obj.spot.position.y=.032+(s.closeup?-jumpLift:s.travel.floor-flight+floorY-strideY)/obj.pivot.scale.y;
    obj.pivot.position.set(x,strideY+flight,z);obj.pivot.rotation.y=stride.yaw+(s.closeup?s.portraitYaw:0);
    if(obj.enhanced)alignSeat(obj,s,stride,sitting,name,p,dt);
    dress(obj,moving,name);
    paint(obj,name,p,changed?1:dt,pixels);
    vehicles.update(obj,ride,j.quiet);
    const keep=new Set([id]);
    if(s.pair29&&s.closeup&&spec.atelier.pairs.includes(name)){
      const k='studio-partner',peer=people.get(k)||spawn(k,id==='04-xingran'?'05-linyue':'04-xingran',true);
      keep.add(k);peer.mesh.layers.enable(1);peer.spot.layers.enable(1);
      peer.pivot.scale.copy(obj.pivot.scale);peer.pivot.rotation.y=s.portraitYaw;
      const gap=(name==='five'?.575:name==='wave'?.367:.251)*obj.pivot.scale.x;
      const off=new T.Vector3(gap,0,0).applyAxisAngle(new T.Vector3(0,1,0),s.portraitYaw);
      peer.pivot.position.copy(obj.pivot.position).sub(off);
      obj.pivot.position.add(off);
      const partnerAction=name==='five'?'fiveL':name==='duo'?'salute':'wave';
      if(peer.enhanced){
        peer.partner=true;
        dress(peer,false,partnerAction);
        // Give both palms the same centre line and keep a clear camera-side arm.
      }
      paint(peer,partnerAction,p,peer.last?dt:1,pixels);
    }
    if(!obj.halo){
      obj.halo=new T.Mesh(new T.RingGeometry(.38,.44,36),new T.MeshBasicMaterial({color:0xffd592,side:T.DoubleSide}));
      obj.halo.rotation.x=-Math.PI/2;obj.halo.position.y=.04;obj.pivot.add(obj.halo);
    }
    obj.halo.visible=!!s.peers?.size;
    peers(keep,x,z,cam,dt,pixels);
    const catShow=Object.hasOwn(spec.catClips,s.demo);
    obj.pivot.visible=!catShow;
    if(!catShow&&people.has('cat-0')){
      const cat=people.get('cat-0');cat.mesh.layers.disable(1);cat.spot.layers.disable(1);
    }
    if(catShow){
      const cat=people.get('cat-0')||spawn('cat-0');
      cat.mesh.layers.enable(1);cat.spot.layers.enable(1);
      keep.add('cat-0');cat.pivot.position.copy(obj.pivot.position);cat.pivot.rotation.y=.51+s.portraitYaw;
      paint(cat,s.demo,stride.clock/spec.catClips[s.demo].seconds%1,dt,160);
    }
    for(const [key,recipe] of locals){
      if(catShow&&key==='cat-0')continue;
      const pt=s.data.targets[key];
      if(!pt||pt.scene!==scene||s.atlas119?.active()&&!s.atlas119.current.anchors[key]||s.field111?.active()&&s.field111.level!==1||pt.directory&&!pt.live)continue;
      let [a,b]=s.world(pt.live?.x??pt.x,pt.live?.y??pt.y);
      const d=Math.hypot(x-a,z-b);
      const limit=recipe.kind==='cat'?Math.max(25,Math.min(115,760/Math.max(pixels,1)*3.4)):
        s.scene==='campus'?(['low','mobile'].includes(s.prefs.quality)?43:58):37;
      if(d>limit+(people.has(key)?5:0)&&key!==s.focus)continue;
      const active=key===s.focus;
      // Keep a warm rig while it is within range. A camera pan should not
      // allocate or dispose a skeleton at each crossing of the screen edge.
      // Cats roam away from the anchor and must keep their simulation alive.
      if(frustum&&!active&&recipe.kind!=='cat'&&d>6){
        localBounds.center.set(a,ground(a,b)+1,b);
      }
      const o=people.get(key)||spawn(key),t=stride.clock+o.seed*7;
      keep.add(key);
      if(!o.cat){o.fade122=active?1:1-T.MathUtils.smoothstep(d,limit-6,limit);mask122(o);}
      o.pivot.visible=o.cat||o.fade122>0&&(!frustum||active||d<=6||frustum.intersectsSphere(localBounds));
      if(!o.pivot.visible){o.pivot.position.set(a,ground(a,b),b);continue;}
      let act=active?'ask':'idle',turn=d<10||active?Math.atan2(x-a,z-b):Math.sin(o.seed)*1.22;
      if(o.cat){
        act=stride.requested==='pet'&&d<8?'interact':j.quiet?'tail':['pace','turn','sit','stretch','tail','leave'][Math.floor(t/3)%6];

        const breed=Number(key.slice(-1))%4;
        const roam=(!active||d>2.2)&&!j.quiet&&['pace','leave'].includes(act);
        const f=((t+3)%18)*Math.PI/3;
        const x0=o.roamX||0,z0=o.roamZ||0;
        const rx=[1.56,1.27,1.02,1.39][breed],rz=[.816,-.77,.62,-.689][breed];
        const dx=(roam?rx*Math.sin(f):0)-x0,dz=(roam?rz*(breed===2?Math.sin(2*f):1-Math.cos(f)):0)-z0;
        const step=Math.min(1,Math.min(dt,.08)*2.42/Math.max(.00001,Math.hypot(dx,dz)));
        const nx=x0+dx*step,nz=z0+dz*step;
        if(s.clear((pt.live?.x??pt.x)+nx*s.data.meterScale,(pt.live?.y??pt.y)+nz*s.data.meterScale)){
          if((dx*dx+dz*dz)*step*step>.000001)turn=Math.atan2(dx,dz);
          o.roamX=nx;o.roamZ=nz;
        }
        a+=o.roamX||0;b+=o.roamZ||0;
      }else if(pt.idle)act=pt.idle;
      else if(recipe.role==='skater')act='skate';
      else if(o.last==='ask'||o.last==='finish'&&o.age<1.2)act='finish';
      o.pivot.position.set(a,ground(a,b),b);
      const diff=wrap(turn-o.pivot.rotation.y);
      o.pivot.rotation.y+=Math.sign(diff)*Math.min(Math.abs(diff),4*dt);
      const clip=(o.cat?spec.catClips:spec.clips)[act];
      if(o.mesh.visible)paint(o,act,t/clip.seconds%1,dt,pixels);
    }
    promenade(keep,dt,pixels,weather,props,cam);
    for(const k of people.keys())if(!keep.has(k))retire(k);
  }
  // Bicycles and umbrellas share the fabric shader, without skinning.
  // They are attached lazily as a walker comes into view.
  function accessoryPreview(geometry){return new T.Mesh(geometry,dye);}
  // Compile only. These stand-ins borrow cast-owned geometry and materials,
  // need no pose or skeleton and must never be attached to the scene.
  function previewPrograms(){
    const group=new T.Group();
    const src=lib[spec.people[j.avatar]?.code+'0']||lib.top0;
    if(src){
      group.add(new T.SkinnedMesh(src.geometry,dye));
      fades.preview(group,src.geometry);
      const enhanced=compatible(student,src);
      group.add(new T.SkinnedMesh(enhanced?student.source.geometry:lib.top0.geometry,enhanced?fine.material:fabric));
    }
    group.add(new T.Mesh(shadow,shade));
    return group;
  }
  // ANGLE can defer vertex-layout compilation until the first actual
  // draw. Use one authored mesh per layout, never a live player's rig.
  function primeDraw122(bike){
    const src=lib[spec.people[j.avatar]?.code+'0'];
    if(!src)return;
    const modern=compatible(student,src),body=modern?student.source:lib.top0;
    return actorPass122(T,fades,src,bike,body,modern?fine.material:fabric);
  }
  return {update,stride,people,ground,fill,accessoryPreview,previewPrograms,primeDraw122,student,dispose(){
    vehicles.dispose();
    if(student&&!options.lab)window.removeEventListener('storage',changedPreset);
    if(student)student.disposed=true;
    clearParked();
    for(const k of people.keys())drop(k);
    for(const node of Object.values(lib)){node.geometry.dispose();node.material.dispose();}
    for(const node of Object.values(student?.parts||{})){node.geometry.dispose();node.material.dispose();}
    soles.dispose();fine.material.dispose();
    fades.dispose();fabric.dispose();shadow.dispose();shade.dispose();dye.dispose();localDye.dispose();
  }};
}
