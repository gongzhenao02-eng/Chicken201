// Lake Circuit presentation. The network simulation owns the sweep angle and collisions.
import * as T from '/vendor/three.module.js'
const {damp,clamp}=T.MathUtils
const coral='fa3052'
const teamColors=[coral,'00caa9','3370ff','ffb718','875deb','fa48a8','82cb2c','ff6520','495ad0','20c7d5','f49228','7951b1','dc347b','18a276','bc628f','cebd26']
const skyShader={
 uniforms:{zenith:{value:new T.Color()},horizon:{value:new T.Color()},glare:{value:new T.Color()}},
 side:T.BackSide,depthWrite:false,fog:false,
 vertexShader:`varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 dir;uniform vec3 zenith,horizon,glare;
 void main(){
  vec3 d=normalize(dir);
  float h=smoothstep(-.08,.29,d.y);
  vec3 c=mix(horizon,zenith,h);
  float sun=max(0.,dot(d,normalize(vec3(-.54,.23,-1.))));
  c+=glare*(.37*pow(sun,24.)+.64*pow(sun,260.)+1.6*smoothstep(.997,.998,sun));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`
}
const skyGeo=new T.SphereGeometry(175,28,16),skyMat=new T.ShaderMaterial(skyShader)
export function raceLighting(scene,sun,theme){
 const [skyline,haze,warm]=theme.map(hex=>new T.Color('#'+hex))
 const skyU=skyMat.uniforms
 skyU.zenith.value.copy(skyline);skyU.horizon.value.copy(haze);skyU.glare.value.copy(warm)
 scene.fog=new T.Fog(haze,21,99)
 const sky=new T.Mesh(skyGeo,skyMat)
 sky.renderOrder=-100;scene.add(sky)
 const fill=new T.DirectionalLight(0x91e7ff,.94)
 fill.position.set(4,5,-11);scene.add(fill)
 const bounce=new T.DirectionalLight(0xffedda,.51)
 bounce.position.set(5,2,8);scene.add(bounce)
 sun.intensity=2.36;sun.color.set(0xfff8ef).lerp(warm,.32)
 sun.shadow.radius=3;sun.shadow.normalBias=.014
 return sky
}
export function raceShapes(){
 const x=new T.CylinderGeometry(.5,.5,1,28)
 x.rotateZ(Math.PI/2)
 const a=new T.TorusGeometry(.468,.032,8,40)
 const t=a.clone();t.rotateX(-Math.PI/2)
 return {x,a,t,helmet:new T.SphereGeometry(.5,36,24)}
}
export function raceShader(material,kind){
 // Vertex-local markings repeat at every deck. No texture atlas or cube map.
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 panel;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n panel=position;')
  if(kind==='helmet')shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float stripe=abs(panel.x);
   float paint=1.-smoothstep(.108,.117,stripe);
   paint+=smoothstep(.132,.138,stripe)*(1.-smoothstep(.151,.158,stripe));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.98,.964,.84),paint);
  `)
  shader.fragmentShader='varying vec3 panel;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 eyeDir=normalize(vViewPosition);
    float rim=1.-clamp(dot(eyeDir,normal),0.,1.);
    float band=smoothstep(.27,.45,reflect(-eyeDir,normal).y);
    outgoingLight += vec3(.15,.22,.31)*rim*rim*rim + .032*band;
    ${kind==='f'?`
    vec2 edge=abs(panel.xz);
    float seam=smoothstep(.001,.003,abs(max(edge.x,edge.y)-.452));
    float dotGrid=1.-smoothstep(.13,.19,length(fract(panel.xz*vec2(64.,36.))-.5));
    float inner=1.-smoothstep(.42,.51,max(edge.x,edge.y));
    float quilting=sin(panel.z*44.)*.5+.5;
    float side=abs(panel.x);
    float grip=smoothstep(.325,.35,side)*(1.-smoothstep(.414,.43,side));
    float rib=smoothstep(.78,.91,cos((panel.z+side*.6)*94.));
    float groove=1.-smoothstep(.001,.005,abs(side-.318));
    outgoingLight*=(.64+.36*inner)*(.93+.06*quilting+.06*panel.z);
    outgoingLight*=1.-.16*grip-.16*groove;
    float border=1.-smoothstep(.001,.004,abs(side-.423));
    float ribs=.5+.5*cos(210.*panel.z);
    outgoingLight+=.092*grip*rib+.086*border+.015*grip*ribs;
    outgoingLight*=.93+.075*smoothstep(-.48,.18,panel.z);
    outgoingLight+=.024*dotGrid*(1.-smoothstep(6.,16.,length(vViewPosition)))+.055*(1.-seam);
    `:`
    float streak=smoothstep(.89,.993,dot(normal,normalize(vec3(-.44,.75,.54))));
    float gloss=smoothstep(.87,.986,reflect(-eyeDir,normal).y);
    float sky=smoothstep(.32,.44,reflect(-eyeDir,normal).y);
    outgoingLight*=mix(vec3(.67,.74,.88),vec3(1.),smoothstep(-.69,.45,normal.y));
    outgoingLight+=vec3(.055,.038,.018)*sky+vec3(.11,.16,.19)*pow(rim,4.);
    outgoingLight+=vec3(.275,.24,.19)*streak+vec3(.06,.095,.12)*gloss;
    `}
    #include <opaque_fragment>
  `)
 }
 material.customProgramCacheKey=()=>kind
 return material
}
const softMat=new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:`varying vec2 coord; void main(){coord=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 coord; void main(){
 gl_FragColor=vec4(.025,.08,.26,.47*pow(max(0.,1.-dot(coord,coord)),2.));}`})
const shadowShape=new T.PlaneGeometry(2,1.64)
const puffGeometry=new T.SphereGeometry(1,7,5)
const puffMaterial=new T.MeshBasicMaterial({color:0xc6fffc,transparent:true,opacity:.82})
const local=new T.Object3D()
const push=(a,b,k,dt)=>damp(a,b,k,dt)
// Decode the authoritative physical pose only when the network tick changes.
// The rig frame is independent of rendering scale and of any imported skin.
function physicalPose(pivot,hat,limbs,root){
 const points=Array.from({length:15},()=>new T.Vector3())
 const x=new T.Vector3(),y=x.clone(),z=x.clone(),tmp=x.clone(),down=new T.Vector3(0,-1,0)
 const inv=new T.Quaternion(),world=inv.clone(),q=inv.clone(),m=new T.Matrix4()
 let last='',previous=null,fade=0
 const nodes=[pivot,hat,...limbs.flatMap(l=>[l.thigh,l.shin,l.shoe,l.arm,l.hand])]
 const memory=nodes.map(()=>new T.Quaternion())
 let height=0
 function aim(node,a,b,parent){
  tmp.subVectors(points[b],points[a]).normalize().applyQuaternion(inv.copy(parent).invert())
  node.quaternion.setFromUnitVectors(down,tmp)
 }
 return (p,dt)=>{
  if(p.rag){
   if(last!==p.rag){
    last=p.rag
    const raw=atob(last)
    const val=i=>((raw.charCodeAt(i)+128)%256-128)/64
    points.forEach((v,i)=>v.set(val(i*3),val(i*3+1),val(i*3+2)))
   }
   y.subVectors(points[1],points[0]).normalize()
   x.subVectors(points[12],points[6]).normalize()
   z.crossVectors(x,y).normalize();x.crossVectors(y,z)
   world.setFromRotationMatrix(m.makeBasis(x,y,z))
   pivot.quaternion.copy(root.quaternion).invert().multiply(world)
   pivot.position.y=points[0].y
   pivot.scale.setScalar(1)
   tmp.subVectors(points[2],points[1]).normalize().applyQuaternion(inv.copy(world).invert())
   hat.quaternion.setFromUnitVectors(y.set(0,1,0),tmp)
   for(const {side,thigh,shin,shoe,arm,hand} of limbs){
    const i=side<0?3:9
    aim(thigh,i,i+1,world);aim(shin,i+1,i+2,q.multiplyQuaternions(world,thigh.quaternion))
    shoe.rotation.set(-.11,0,0)
    aim(arm,i+3,i+4,world);aim(hand,i+4,i+5,q.multiplyQuaternions(world,arm.quaternion))
   }
  }
  // A short crossfade both ways avoids a snap at handoff to the run cycle.
  if(p.rag)fade=.18;else fade-=dt
  const k=previous===null?1:p.rag?1-Math.exp(-dt*33):fade>0?1-Math.exp(-dt*19):1
  for(let i=0;i<nodes.length;i++)nodes[i].quaternion.copy(memory[i].slerp(nodes[i].quaternion,k))
  height+=(pivot.position.y-height)*k;pivot.position.y=height
  previous=!!p.rag
 }
}
export function racer(kit,p,team,assemble){
 const root=new T.Group(),pivot=new T.Group(),hat=new T.Group()
 const main=team?['1666f5','ff7431'][p.team]:teamColors[p.slot]
 const trim=['ffd23a','eff6f7','6cf6ef','ff4659'][p.slot%4]
 const piece=(name,parent,x,y,z,mirror=1)=>{
  const group=assemble(kit[name].map(r=>{let a=r.slice();if(a[7]==='team')a[7]=main;if(a[7]==='trim')a[7]=trim;return a}),true)
  group.position.set(x,y,z);group.scale.x=mirror;parent.add(group);return group
 }
 root.add(pivot);pivot.position.y=.625
 const body=piece('torso',pivot,0,-.625,0)
 pivot.add(hat);hat.position.y=.93;piece('head',hat,0,0,0)
 const scarf=piece('scarf',pivot,.214,.557,.273)
 const limbs=[-1,1].map(side=>{
  const thigh=piece('thigh',pivot,side*.171,-.048,0)
  const shin=piece('shin',thigh,0,-.25,0)
  const shoe=piece('shoe',shin,0,-.2,0)
  const arm=piece('arm',pivot,side*.377,.441,0)
  const hand=piece('hand',arm,0,-.237,0)
  return {side,thigh,shin,shoe,arm,hand}
 })
 const physics=physicalPose(pivot,hat,limbs,root)
 const shadow=new T.Mesh(shadowShape,softMat)
 shadow.rotation.x=-Math.PI/2;root.add(shadow)
 const puffs=new T.InstancedMesh(puffGeometry,puffMaterial,12)
 puffs.frustumCulled=false;puffs.count=0;root.add(puffs)
 const rotationAxis=new T.Vector3(),tilt=new T.Quaternion()
 let roll=0,axis=0,hit=false,fin=0,groundHit=0,landForce=0
 let metres=0,air=0,speed=0,prone=0,lean=0,impact=0,burst=0,init=true
 return {root,rig:{pivot,body,hat,limbs},pose(p,t,dt,s){
  const down=p.pose==='down',dive=p.dive>0,jump=p.pose==='jump'||dive
  const running=p.pose==='run'&&!p.finish
  if(p.land&&groundHit!==p.land){
   groundHit=p.land;landForce=clamp(p.impact/9,0,1.15)
   if(landForce>.24){impact=1;burst=1}
  }
  if(down&&p.hit&&hit!==p.hit){
   burst=1;hit=p.hit;roll=0;axis=p.axis||0
  }
  if(!down)hit=false
  if(p.finish&&!fin)burst=1
  fin=p.finish
  // Local foot targets follow distance travelled, independent of frame rate.
  if(init||p.travel<metres)metres=p.travel
  metres=push(metres,p.travel,29,dt)
  const phase=metres*2.64+p.slot*2.41
  const v=running?clamp(p.speed/6,0,1.33):0
  speed=init?v:push(speed,v,19,dt);air=init?+jump:push(air,+jump,24,dt)
  prone=init?+dive:push(prone,+dive,17,dt)
  const rise=down&&p.ground?T.MathUtils.smoothstep(p.down,0,6):1
  lean=push(lean,down?rise:0,20,dt)
  const raw=down&&!p.rag?(p.roll??1.42):0
  const rest=Math.round(raw/(2*Math.PI))*(2*Math.PI)
  const desired=rest+(raw-rest)*rise
  roll+=Math.atan2(Math.sin(desired-roll),Math.cos(desired-roll))*(1-Math.exp(-dt*32))
  if(!down&&Math.abs(Math.sin(roll*.5))<.005)roll=0
  const contact=impact*Math.sin((1-impact)*Math.PI)*landForce
  const stride=Math.sin(phase),move=Math.min(speed,1)*(1-air)*(1-lean)
  const swim=clamp(p.vy*.137,-1,1),tuck=(1-Math.abs(swim))*air
  const idle=Math.sin(t*3.5+p.slot)*.011*(1-move)
  const flail=lean*Math.sin(roll*1.37)
  const inverted=Math.max(0,-Math.cos(roll))
  const bounce=fin?.5+.5*Math.sin(t*8):0
  const hip=.637+.039*move*(-Math.cos(phase*2))+.14*bounce+idle-.083*contact
  pivot.position.y=hip+.77*inverted-.104*lean*Math.abs(Math.sin(roll))
  pivot.scale.set(1+.085*contact,1-.112*contact+.04*air,1+.085*contact)
  const pitch=-.184*speed-.15*air-.99*prone-.29*contact
  pivot.rotation.set(pitch,.15*stride*move,.062*stride*move,'YXZ')
  rotationAxis.set(Math.cos(axis),0,-Math.sin(axis))
  pivot.quaternion.premultiply(tilt.setFromAxisAngle(rotationAxis,roll))
  body.rotation.y=-stride*move*.09
  hat.rotation.set(.125*speed+.42*prone+.12*swim-.24*flail,-.135*move*stride,.052*stride+.2*flail)
  scarf.rotation.set(.68-.56*speed-.6*air+.14*Math.sin(phase+t*8),.54+Math.cos(phase)*.23,.21)
  for(const {side,thigh,shin,shoe,arm,hand} of limbs){
   const f=side*stride,g=side*Math.cos(phase)
   // Solve two segment legs for a planted ankle. Swing foot folds on the way forward.
   const lift=Math.max(0,g)*move
   const forward=.272*f*move+.05*contact
   const drop=clamp(hip-.19-.217*lift-.054*contact,.164,.45)
   const length=clamp(Math.hypot(forward,drop),.07,.45)
   const knee=Math.acos(clamp((length*length-.1025)/.1,-1,1))
   const hipAngle=Math.atan2(forward,drop)+Math.atan2(.2*Math.sin(knee),.25+.2*Math.cos(knee))
   const gait=(1-air)*(1-lean)
   thigh.rotation.x=(hipAngle-pitch)*gait+air*(.54+side*.55+swim*.23+tuck*.45)-prone*.74+lean*(.57+side*.58*flail)
   thigh.rotation.z=side*(.055+.205*air+.24*lean)
   shin.rotation.x=-knee*gait-air*(.72+side*.21+.44*tuck)-lean*(.77-side*.52*flail)
   shoe.rotation.x=(knee-hipAngle-.28*lift)*gait-.27*air-.37*lean
   arm.rotation.x=(-f*.92-.18)*move+.28*air+1.72*prone+side*flail*1.19-.57*contact
   arm.rotation.z=side*(.26+(fin?2.07+.22*bounce:0)+.19*move+(1.57+.36*swim)*air-1.41*prone+lean*(1.26+.54*flail))
   hand.rotation.x=.18+.88*move+.32*air-.32*prone+.62*lean
  }
  const sidePush=(p.pushX||0)*Math.cos(p.yaw)-(p.pushZ||0)*Math.sin(p.yaw)
  const forwardPush=(p.pushZ||0)*Math.cos(p.yaw)+(p.pushX||0)*Math.sin(p.yaw)
  if(!p.rag){
   pivot.rotation.z-=.38*sidePush;pivot.rotation.x+=.32*forwardPush
   pivot.scale.y-=.09*Math.hypot(sidePush,forwardPush)
   for(const l of limbs)l.arm.rotation.z+=l.side*.57*Math.abs(sidePush)
  }
  physics(p,dt)
  const deck=p.surface==null&&s.props.find(a=>a[1]==='deck'&&Math.abs(p.z-a[4])<a[7]/2&&Math.abs(p.x-a[2])<a[5]/2)
  const slope=deck?deck[9]:0
  const ground=p.surface??(deck?deck[3]+Math.tan(slope)*(p.x-deck[2]):0)
  shadow.visible=p.surface!=null?p.surface> -10:p.y>-.15+ground&&(!!deck||s.level===5||Math.abs(p.z)<4||Math.abs(p.z+(s.span||60))<4)
  // Align the contact patch to the bridge, independent of the runner's yaw.
  shadow.rotation.set(-Math.PI/2,-root.rotation.y,slope,'YZX')
  shadow.position.y=.061+ground-root.position.y
  shadow.scale.set(1+lean*.39+air*.16,.88+air*.19+lean*.4,1)
  if(p.rag)shadow.position.y+=.01
  if(burst>0){
   puffs.count=12
   for(let j=0;j<12;j++){
    const a=j*2.4,r=.29+(1-burst)*(.76+j*.046)
    const h=hit||fin?.74+.86*Math.sin(burst*2.95):.09+.19*Math.sin(burst*3.14)
    local.position.set(Math.cos(a)*r,h*(1+.35*Math.cos(j)),Math.sin(a)*r)
    local.scale.set(.085,hit||fin?.23:.078,.091).multiplyScalar(burst)
    local.rotation.set(a,0,-a+burst*3.4)
    local.updateMatrix();puffs.setMatrixAt(j,local.matrix)
    puffs.setColorAt(j,new T.Color(hit||fin?[0xffcb24,0xff3384,0xffffff][j%3]:0xffffff))
   }
   puffs.instanceColor.needsUpdate=true
   puffs.instanceMatrix.needsUpdate=true
  }else puffs.count=0
  impact=Math.max(0,impact-dt*4.3);burst=Math.max(0,burst-dt*2.9);init=false
 }}
}
export function modelKey(kind,key,level){
 if(kind==='bar')return key[0]==='h'?'fence':'spinner'
 if(kind==='deck'&&level>=15){
  if(+key.slice(4)%5===0)return 'circuit'
  return ['deck9','deck10','deck11','deck12','deck13','drum'][level-15]
 }
 if(kind==='deck'&&key.startsWith('gold'))return 'gold'
 if(kind==='deck'&&key.startsWith('azure'))return 'azure'
 if(kind==='deck')return key.startsWith('live')?'live':key.startsWith('warn')?'warn':'deck'+level
 return kind
}
export function animateObstacle(obj,key,kind,s,dt,angle){
 // Keep render transforms on the same sweep as the authoritative collision shape.
 if(kind==='bar'||kind==='fruit'){
  const axis=kind==='bar'?'y':'z'
  let r=obj.rotation[axis],delta=Math.atan2(Math.sin(angle-r),Math.cos(angle-r))
  obj.rotation[axis]=Math.abs(delta)>.45?angle:r+delta*(1-Math.exp(-dt*52))
 }
 if(kind==='deck'&&s.level===3){
  const age=s.sinking?.[+key.slice(1)]||0
  obj.rotation.x=age>0&&age<22?.032*Math.sin(age*1.3):0
 }
 if(kind==='pad'){
  const compressed=s.players.some(p=>Math.abs(p.y-obj.position.y)<.24&&Math.hypot(p.x-obj.position.x,p.z-obj.position.z)<1.5)
  obj.scale.y=compressed?.1:.19
 }
 if(kind==='belt'){
  const arrows=obj.getObjectByName('b')
  if(arrows)arrows.position.z=.09-((s.courseTick||0)%10)*.018
 }
}
