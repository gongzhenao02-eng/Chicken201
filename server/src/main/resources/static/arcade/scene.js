import * as T from '/vendor/three.module.js'
import {raceShapes,raceLighting,raceShader,racer,animateObstacle,modelKey} from './race.js'
import {Chase} from './chase.js'
import {crew,separate} from './crew.js'
import {hullMaterial,wallTrim,canopy,porthole,deckMesh,illuminate} from './hull.js'
import {visor} from './uniform.js'
import {thresholds} from './wayfinding.js'
import {campusAthlete} from './campus-athlete.js'
import {scout} from './scout.js'
import {attachAthlete} from './athlete-skin.js'
const colors=['ff612f','15aa95','387def','f4b221','ae77e4','ff7595','5fae47','cf5332','6484cb','0ba3b9','e08335','8144bb','bf385f','427844','9b6243','f1d64c']
const v=new T.Vector3(),mat=new T.Matrix4(),dummy=new T.Object3D()
function rounded(){
 const geo=new T.BoxGeometry(1,1,1,4,4,4),p=geo.attributes.position,n=geo.attributes.normal
 const a=new T.Vector3(),b=new T.Vector3()
 for(let i=0;i<p.count;i++){
  a.fromBufferAttribute(p,i);b.copy(a).clampScalar(-.44,.44);a.sub(b).normalize()
  n.setXYZ(i,a.x,a.y,a.z);b.addScaledVector(a,.06);p.setXYZ(i,b.x,b.y,b.z)
 }
 return geo
}
const shapes={b:rounded(),s:new T.SphereGeometry(.5,18,12),c:new T.CylinderGeometry(.5,.5,1,24),l:new T.BoxGeometry(),w:new T.BoxGeometry()}
Object.assign(shapes,raceShapes(),{glass:shapes.l,panel:shapes.l,v:shapes.b,f:shapes.b,visor:new T.SphereGeometry(.5,32,24)})
const vinyl=raceShader(new T.MeshStandardMaterial({roughness:.3,metalness:.02}),'v')
const helmet=raceShader(new T.MeshStandardMaterial({roughness:.31,metalness:.03}),'helmet')
const floorMat=raceShader(new T.MeshStandardMaterial({roughness:.72,metalness:.01}),'f')
const lake=new T.ShaderMaterial({
 uniforms:{deep:{value:new T.Color()},shoal:{value:new T.Color()},haze:{value:new T.Color()},seconds:{value:0}},
 vertexShader:`varying vec3 surface;
 void main(){
  vec4 pos=modelMatrix*instanceMatrix*vec4(position,1.);
  surface=pos.xyz;gl_Position=projectionMatrix*viewMatrix*pos;
 }`,
 fragmentShader:`uniform float seconds;uniform vec3 deep,shoal,haze;varying vec3 surface;
 void main(){
  vec2 p=surface.xz;
  p+=.24*vec2(sin(p.y*1.53+seconds),cos(.97*p.x+seconds));
  float f=sin(.88*p.x+sin(p.y*.83+seconds))*cos(p.y*1.93+seconds);
  float h=sin(p.y*6.3+p.x+seconds*1.6+f*4.);
  vec2 away=surface.xz-cameraPosition.xz;
  float dist=length(away);
  float ripples=sin(p.x*2.1+sin(p.y*2.+seconds)+seconds*.56)+cos(p.y*3.7-f*4.+seconds*.81);
  float lines=1.-smoothstep(.02,.14,abs(ripples));
  float glint=smoothstep(1.31,1.85,f+h);
  float foam=1.-smoothstep(.04,.135,abs(abs(surface.x)-5.23+.135*h));
  vec3 c=mix(deep,shoal,.51+.31*f+.083*h);
  float star=pow(max(0.,.5+.25*cos(p.x*7.+f*4.)+.25*sin(p.y*12.+seconds*2.)),24.);
  c+=.105*foam+.42*glint+.035*lines+vec3(.86,.94,1.)*star*.51;
  float shimmer=pow(max(0.,dot(normalize(away+vec2(.0001)),normalize(vec2(-.52,-1.)))),22.);
  c+=vec3(1.,.77,.35)*shimmer*(.067+.29*smoothstep(.68,1.55,ripples));
  c*=.63+.37*smoothstep(3.4,7.6,abs(surface.x));
  gl_FragColor=vec4(mix(c,haze,smoothstep(21.,84.,dist)),1.);
  #include <colorspace_fragment>
 }`
})
const shade=new T.MeshStandardMaterial({roughness:.71,metalness:.035}),glow=new T.MeshBasicMaterial()
const cloudSky=new T.ShaderMaterial({
 depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:`varying vec2 coord;
 void main(){
  vec3 c=mix(vec3(1.,.803,.72),vec3(.236,.639,1.),smoothstep(.03,.96,coord.y));
  c+=vec3(.27,.17,.086)*exp(-5.*distance(coord,vec2(.2,.7)));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`
})
const starSky=new T.ShaderMaterial({
 depthTest:false,depthWrite:false,uniforms:{angle:{value:0}},
 vertexShader:cloudSky.vertexShader,
 fragmentShader:`varying vec2 coord;
 uniform float angle;
 void main(){
  vec2 p=coord+vec2(-angle*.65,0.);
  vec2 u=p*vec2(114.,67.),cell=floor(u);
  float h=fract(sin(dot(cell,vec2(17.31,119.17)))*9221.276);
  float st=smoothstep(.93,1.,h)*(1.-smoothstep(.016,.135,length(fract(u)-.5)));
  vec3 c=mix(vec3(.002,.007,.02),vec3(.04,.109,.186),1.-smoothstep(.5,1.1,coord.y));
  c+=vec3(.045,.026,.09)*exp(-8.*abs(coord.y-.86+.12*sin(6.*p.x)));
  gl_FragColor=vec4(c+st*vec3(.6,.88,1.),1.);
  #include <colorspace_fragment>
 }`
})
const skyQuad=new T.PlaneGeometry(2,2)
const blobMat=new T.MeshBasicMaterial({color:0x102d4a,transparent:true,opacity:.21,depthWrite:false})
const blobGeo=new T.CircleGeometry(.45,30)
const point=new T.Vector3()
// A distant screw or column is only a few pixels across. Share the coarse
// geometry across all instances, keeping the original paint and transforms.
const farShaft=new T.CylinderGeometry(.5,.5,1,10).rotateZ(-Math.PI/2)
const distant={b:shapes.l,v:shapes.l,f:shapes.l,x:farShaft,c:new T.CylinderGeometry(.5,.5,1,10),s:new T.SphereGeometry(.5,9,6)}
function detail(group,distance,low){
 group.visible=distance<91&&distance> -16
 if(!group.visible)return
 const coarse=distance>(low?22:group.userData.tileModel?27:37)
 if(group.userData.coarse===coarse)return
 group.userData.coarse=coarse
 for(const m of group.children){
  if(!m.isInstancedMesh)continue
  m.geometry=coarse&&distant[m.name]||shapes[m.name]
  m.castShadow=!coarse&&m.name!=='l'&&m.name!=='w'
  m.receiveShadow=m.castShadow
 }
}
function assemble(parts,race=false){
 const group=new T.Group()
 for(const kind in shapes){
  const subset=parts.filter(a=>a[0]===kind)
  if(!subset.length)continue
  const mesh=new T.InstancedMesh(shapes[kind],kind==='glass'?porthole:kind==='visor'?visor:kind==='w'?lake:kind==='l'?glow:kind==='f'?floorMat:kind==='helmet'?helmet:race&&kind!=='b'?vinyl:shade,subset.length)
  subset.forEach(([,x,y,z,w,h,d,c,ry,rz],idx)=>{
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,ry,rz,'YXZ');dummy.updateMatrix()
   mesh.setMatrixAt(idx,mat.copy(dummy.matrix));mesh.setColorAt(idx,new T.Color('#'+c))
  })
  mesh.name=kind
  mesh.castShadow=mesh.receiveShadow=kind!=='l'&&kind!=='w'
  group.add(mesh)
 }
 return group
}
function remove(obj){obj.removeFromParent();obj.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.isSkinnedMesh)m.skeleton.dispose()})}
// Avatar contract: local origin below shoes, -Z forward, 1.65 m including helmet.
export function student(color){
 const root=new T.Group(),body=new T.Group()
 root.add(body)
 const model=assemble([
 ['s',0,.94,0,.69,.82,.55,color,0,0],['b',0,1.02,.27,.48,.46,.19,'153648',0,0],
 ['b',0,1.41,0,.81,.68,.69,'fff7e3',0,0],['b',0,1.41,-.322,.68,.37,.15,'122d46',0,0],
 ['b',0,1.736,0,.18,.05,.52,color,0,0],['b',0,1,-.269,.27,.09,.042,'fffbdd',0,0],
 ...[-1,1].flatMap(s=>[['s',s*.135,1.42,-.397,.064,.13,.027,'acfff8',0,0],['c',s*.398,1.4,0,.23,.091,.23,color,0,1.571]])])
 body.add(model)
 const legs=[],arms=[]
 for(let i of [-1,1]){
  const leg=assemble([['c',0,-.22,0,.21,.38,.21,'1e3544',0,0],['b',0,-.42,-.04,.261,.209,.396,'fff5dc',0,0]])
  leg.position.set(i*.17,.54,0);body.add(leg);legs.push(leg)
  const arm=assemble([['s',0,-.163,0,.232,.46,.257,color,0,0],['s',0,-.36,0,.226,.21,.217,'fff8eb',0,0]])
  arm.position.set(i*.354,1.077,0);body.add(arm);arms.push(arm)
 }
 const shadow=new T.Mesh(blobGeo,blobMat);shadow.rotation.x=-Math.PI/2;root.add(shadow)
 return {root,pose(p,t,dt,s){
  const run=p.pose==='run',jump=p.pose==='jump',walk=run?Math.sin(t*13):0
  body.rotation.z=T.MathUtils.damp(body.rotation.z,p.pose==='down'?1.35:0,15,dt)
  body.scale.y=T.MathUtils.damp(body.scale.y,p.pose==='charge'?.73:1,12,dt)
  body.position.y=Math.abs(walk)*.085
  shadow.position.y=.094-Math.max(0,root.position.y)
  shadow.scale.setScalar(1.12+Math.max(0,p.y)*.23)
  for(let i=0;i<2;i++){
   let sign=i?1:-1
   arms[i].rotation.x=p.pose==='carry'?1.48:sign*walk*.75
   arms[i].rotation.z=sign*(jump?2.12:.21)
   legs[i].rotation.x=jump?sign*.72:-sign*walk*.85
  }
  if(s.game==='hop'){
   const compression=(p.charge||0)/30
   const lift=jump?Math.sin((13-p.air)*Math.PI/13):0
   const settle=p.land?Math.sin(Math.PI*(s.tick-p.land)/10):0
   const stretch=1-.31*compression+.07*lift-.18*settle
   body.scale.y=T.MathUtils.damp(body.scale.y,stretch,34,dt)
   body.scale.x=body.scale.z=1+.14*compression+.1*settle
   body.rotation.x=-.15*compression-.22*lift
   for(let i=0;i<2;i++){
    arms[i].rotation.x=.24-.98*compression+.65*lift
    arms[i].rotation.z=(i?1:-1)*(.22+1.68*lift+.35*compression)
    legs[i].rotation.x=(i?1:-1)*lift*.86
   }
   shadow.visible=!jump||p.y<.23
   shadow.scale.setScalar(1.12+.12*compression)
  }
 }}
}
export class Stage{
 constructor(canvas,tags){
  this.r=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  this.tags=tags;this.camera=new T.PerspectiveCamera(48,1,.075,230)
  this.iso=new T.OrthographicCamera(-10,10,10,-10,.05,260)
  this.chase=new Chase()
  this.focus=new T.Vector3()
  this.r.shadowMap.type=T.PCFSoftShadowMap
  this.quality(false)
 }
 async loadPresets(signal){
  if(!this.presets)this.presets=await campusAthlete(signal)
 }
 quality(low){
  this.low=low;this.r.shadowMap.enabled=!low;this.r.setPixelRatio(Math.min(low?.82:1.45,devicePixelRatio));this.width=0
 }
 clear(){
  for(const surface of [this.roof,this.deck,this.signs])if(surface){surface.geometry.dispose();surface.material.dispose()}
  this.roof=this.trim=this.deck=this.signs=null
  this.hull?.dispose();this.hull=null
  if(this.world)remove(this.world)
  if(this.tilePool)for(const bucket of this.tilePool.values())for(const tile of bucket)remove(tile)
  this.tilePool=new Map([['live',[]],['warn',[]],['ghost',[]]])
  this.chase.reset()
  this.tags.replaceChildren();this.actors=new Map();this.objects=new Map();this.world=null;this.pack=null
  this.plane=null;this.clouds=null;this.markers=null;this.motion=null;this.sky=null;this.r.renderLists.dispose()
 }
 init(pack,level){
  this.clear();this.pack=pack;this.level=level
  const space=pack.id==='orbit',hop=pack.id==='hop',move=pack.id==='move'
  const scene=this.world=new T.Scene()
  scene.background=new T.Color(space?0x091926:hop?0x9dd8d7:move?0x97c6aa:0xa6def5)
  scene.fog=new T.Fog(scene.background,space?8:24,space?19:115)
  scene.add(new T.HemisphereLight(space?0xaabfd8:pack.id==='rush'?0xfffbfc:0xfff7ed,space?0x516579:0x8fa1ac,space?1.47:pack.id==='rush'?1.58:1.88))
  const sun=this.sun=new T.DirectionalLight(space?0xb3d5ff:0xffedd2,space?1.92:2.26)
  sun.castShadow=true;sun.shadow.mapSize.set(1536,1536)
  const span=move?16:hop?10:18
  Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:.5,far:90});sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.022;sun.shadow.bias=-.0002
  const race=pack.id==='rush'
  const field=assemble(pack.scenes[level].parts,race)
  if(space){
   this.hull=hullMaterial(pack.scenes[level])
   this.roof=canopy(this.hull.userData.power,pack.scenes[level])
   this.trim=assemble(wallTrim(pack.scenes[level]))
   for(const batch of this.trim.children)batch.castShadow=false
   this.deck=deckMesh(pack.scenes[level],this.hull)
   if(this.deck)scene.add(this.deck,this.roof)
   this.signs=thresholds(pack.scenes[level])
   if(this.signs)scene.add(this.signs)
   scene.add(this.trim)
   for(const m of field.children)if(m.name==='b'||m.name==='c')m.material=this.hull
  }
  scene.add(sun,sun.target,field)
  if(race){
   const theme=pack.scenes[level].theme
   this.sky=raceLighting(scene,sun,theme)
   lake.uniforms.deep.value.set('#'+theme[3])
   lake.uniforms.shoal.value.set('#'+theme[4])
   lake.uniforms.haze.value.set('#'+theme[1])
   this.motion=(level>=9?[]:pack.motion).map(parts=>{
    const batch=assemble(parts,true)
    for(const part of batch.children)part.castShadow=false
    scene.add(batch);return batch
   })
   const backdrop=assemble(level>=15?[['w',0,-2.45,-52,410,.5,410,'40c5e3',0,0]]:level>=9?pack.expertVista:pack.vista,true)
   for(const part of backdrop.children)part.castShadow=false
   scene.add(backdrop)
   if(level!==5){
    if(level<15)scene.add(assemble(level>=9?pack.expertLanes:pack.lanes,true))
    this.markers=[]
    const spec=pack.scenes[level]
    const positions=spec.placements||[-18,-42,-72,-96].flatMap(z=>[-1,1].map(d=>[d*8.4,4.46,z+.6,0,1]))
    for(const [x,y,z,yaw,size] of positions){
     const marker=assemble(pack.scenes[spec.district??level].marker,true)
     marker.position.set(x,y,z);marker.rotation.y=yaw;marker.scale.setScalar(size)
     scene.add(marker);this.markers.push(marker)
    }
   }
  }
  if(hop&&pack.clouds){
   const sky=new T.Mesh(skyQuad,cloudSky)
   sky.frustumCulled=false;sky.renderOrder=-100;scene.add(sky)
   this.clouds=assemble(pack.clouds)
   for(const part of this.clouds.children)part.castShadow=part.receiveShadow=false
   scene.add(this.clouds)
   if(pack.models.plane){
    this.plane=assemble(pack.models.plane)
    this.plane.children.forEach(part=>part.castShadow=false)
    scene.add(this.plane)
   }
   const fill=new T.DirectionalLight(0xc9eaff,.87)
   fill.position.set(4,6,-6);scene.add(fill)
   sun.color.set(0xfff1da)
  }
  if(space){
   const dome=new T.Mesh(skyQuad,starSky)
   dome.frustumCulled=false;dome.renderOrder=-100;scene.add(dome)
   this.wrist=pack.models.wrist?assemble(pack.models.wrist):null
   if(this.wrist){scene.add(this.wrist);this.wrist.scale.setScalar(.01)}
   this.panels=pack.instruments?.map((parts,i)=>{
    const podium=assemble(parts)
    podium.position.set(pack.stations[i][1],0,pack.stations[i][2]);scene.add(podium);return podium
   })
   const rim=new T.DirectionalLight(0x9adcff,1.54)
   rim.position.set(3,4,-6);scene.add(rim)
   this.lamp=new T.PointLight(0x66efff,28,8);scene.add(this.lamp)
   this.bayLight=new T.PointLight(0x81cdff,9,8)
   scene.add(this.bayLight)
   // Only the closest terminals can affect a visible surface in the station.
   this.terminals=[0,1].map(()=>{const lamp=new T.PointLight(0x89dff9,13,7);scene.add(lamp);return lamp})
  }
  this.arm=0;this.fresh=true
 }
 draw(pack,s,dt,t,input){
  if(pack!==this.pack||this.level!==s.level)this.init(pack,s.level)
  const room=s.game,hop=room==='hop',move=room==='move',space=room==='orbit'
  const rush=room==='rush'
  const chase=space&&!this.overhead&&s.phase==='play'&&!s.players.find(p=>p.id===s.uid)?.waiting
  const iso=move||hop,cam=this.activeCamera=iso?this.iso:this.camera
  if(this.width!==innerWidth||this.height!==innerHeight){
   this.width=innerWidth;this.height=innerHeight;this.r.setSize(innerWidth,innerHeight,false)
  }
  let ratio=this.width/this.height
  this.camera.fov=chase?57:rush&&!this.lockCamera?53:48
  this.camera.aspect=ratio;this.camera.updateProjectionMatrix()
  const span=(move?10.9:5.18)*(this.zoom||1)*Math.max(1,1/ratio)
  Object.assign(this.iso,{left:-span*ratio,right:span*ratio,top:span,bottom:-span});this.iso.updateProjectionMatrix()
  const me=s.players.find(p=>p.id===s.uid)
  const circuit=rush&&s.bearing!=null
  const dist=(x,z)=>circuit?Math.hypot(x-me.x,z-me.z):(me.z??0)-z
  const cos=Math.cos(s.bearing||0),sin=Math.sin(s.bearing||0)
  lake.uniforms.seconds.value=t
  this.motion?.forEach((group,i)=>group.position.set(.37*Math.cos(.66*t+i),.36*Math.sin(.85*t+i*3),0))
  this.markers?.forEach((group,i)=>{
   detail(group,dist(group.position.x,group.position.z),this.low||s.level>=9)
   const sign=i%2?-1:1
   if(s.level===0)group.rotation.z=sign*(.46*t+i*.44)
   if(s.level===1)group.rotation.z=sign*.37*Math.sin(t*2+i*.27)
   if(s.level===2)group.rotation.z=sign*.3*Math.cos(t*1.44+i)
   if(s.level===3)group.rotation.z=sign*.21*t
   if(s.level===4)group.position.y=4.46+.29*Math.sin(t*3.4)
  })
  const keys=new Set()
  for(const [key,kind,x,y,z,w,h,d,ry,rz] of s.props){
   if(move&&!key.startsWith('door')&&!key.startsWith('m'+me.team+'-'))continue
   keys.add(key)
   let mesh=this.objects.get(key)
   if(!mesh){
    const model=rush?modelKey(kind,key,s.level):kind
    const bucket=rush&&this.tilePool.get(model)
    mesh=(bucket&&bucket.pop())||assemble(pack.models[model],rush)
    if(bucket)mesh.userData.tileModel=model
    this.world.add(mesh);this.objects.set(key,mesh)
    mesh.position.set(x,y,z);mesh.rotation.set(0,ry,rz,'YXZ')
   }
   mesh.position.lerp(v.set(x,y,z),hop&&(kind==='bead'||kind==='landing'||kind==='aim')?1:1-Math.exp(-dt*27))
   mesh.scale.set(w,h,d)
   if(hop){
    if(kind==='aim'||kind==='landing'){
     mesh.visible=!s.players.some(o=>o.x!=null&&o.y<.25&&Math.hypot(o.x-x,o.z-z)<.81)
     if(kind==='landing')mesh.scale.setScalar(s.power>=s.band[0]&&s.power<=s.band[1]?.76:.47)
    }
    // Keep the first landing pulse and burst outside the planted shoes.
    if(kind==='echo'){
     const span=1.12+w*(s.padScale>1?.25:.58)
     mesh.scale.set(span,.49,span)
    }
    if(kind==='confetti')mesh.scale.set(.54+.6*w,h,.54+.6*d)
   }
   if(kind!=='bar')mesh.rotation.y=ry
   if(kind!=='fruit')mesh.rotation.z=rz
   if(rush){
    if(s.level!==5&&me.z!=null)detail(mesh,dist(x,z),this.low||circuit&&dist(x,z)>24)
    if(kind==='wall'&&z>me.z+1.15)mesh.visible=false
    if(mesh.visible)animateObstacle(mesh,key,kind,s,dt,kind==='fruit'?rz:ry)
   }
  }
  for(let [key,obj] of this.objects)if(!keys.has(key)){
   // Reuse the three tidal tile states instead of rebuilding meshes at every change.
   const bucket=this.tilePool.get(obj.userData.tileModel)
   if(bucket){obj.removeFromParent();bucket.push(obj)}
   else remove(obj)
   this.objects.delete(key)
  }
  for(let a of this.actors.values()){a.root.visible=false;a.tag.hidden=true}
  for(const p of s.players){
   if(p.x===undefined||p.out&&space||move&&p.team!==me.team)continue
   let a=this.actors.get(p.id)
   if(!a){
    const team=s.game==='rush'&&s.mode===2
    if(rush)a=racer(pack.athlete,p,team,assemble)
    else if(this.presets||this.avatar){
     const shadow=new T.Mesh(blobGeo,blobMat);shadow.rotation.x=-Math.PI/2
     a=crew(pack,colors[p.slot],assemble,shadow)
    }else if(pack.scout){
     const shadow=new T.Mesh(blobGeo,blobMat);shadow.rotation.x=-Math.PI/2
     a=scout(pack.scout,colors[p.slot],assemble,shadow)
    }else a=student(colors[p.slot])
    a.tag=document.createElement('span')
    if(this.presets||this.avatar||rush&&this.rushAvatar){
     const custom=this.avatar||(rush&&this.rushAvatar)
     const tint=team?(p.team?'ff783d':'3288fe'):colors[p.slot]
     if(custom)try{
      const spec=custom(p,pack.id,tint)
      if(spec)a.skin=attachAthlete(a,pack.humanoid||{},spec)
     }catch(e){console.warn('Unsupported custom avatar',e)}
     if(!a.skin&&this.presets)a.skin=attachAthlete(a,pack.humanoid||{},this.presets(p,pack.id,tint))
    }
    this.tags.append(a.tag);this.world.add(a.root);this.actors.set(p.id,a);a.root.position.set(p.x,p.y,p.z);a.root.rotation.y=p.yaw
    if(p===me)a.tag.className='self'
   }
   if(rush&&s.level>=9&&p!==me&&(circuit?dist(p.x,p.z)>66:p.z-me.z>14||me.z-p.z>70))continue
   a.root.visible=true
   const prediction=!(rush&&(p.pushX!==undefined||p.pushZ!==undefined))&&p===me&&!hop&&!space&&s.phase==='play'&&p.pose!=='down'?.16:0
   const peer=hop&&p!==me
   v.set(p.x+(input.x*cos+input.z*sin)*prediction,p.y,p.z+(input.z*cos-input.x*sin)*prediction)
   const returned=rush&&(p.respawns||0)!==(a.respawns||0)
   a.respawns=p.respawns||0
   if(returned&&p===me)this.fresh=true
   if(returned||a.root.position.distanceTo(v)>5)a.root.position.copy(v)
   else a.root.position.lerp(v,1-Math.exp(-dt*(hop?31:space?22:p===me?26:16)))
   // At the apex of a head landing the server provides an explicit support
   // height. Excess vertical lag here would leave the sole hovering above it.
   if(hop&&p.slide===0)a.root.position.lerp(v,1-Math.exp(-dt*76))
   a.root.rotation.y+=Math.atan2(Math.sin(p.yaw-a.root.rotation.y),Math.cos(p.yaw-a.root.rotation.y))*(space?1-Math.exp(-dt*15):Math.min(1,dt*24))
   a.pose(p,t,dt,s);a.skin?.()
   const mark=hop&&s.padScale>1&&!peer&&!p.fx
   a.tag.textContent=mark?'▼':p.fx||p.name
   a.tag.classList.toggle('hopMe',mark)
   const covered=hop&&!peer&&s.players.some(o=>o.glance&&o.y>p.y+.48&&Math.hypot(o.x-p.x,o.z-p.z)<1)
   a.hideName=peer||covered||hop&&!p.fx&&!mark
  }
  if(hop&&s.padScale>1)separate(this.actors,s)
  const follow=this.actors.get(me.id)?.root.position||new T.Vector3()
  point.copy(follow);point.y=rush?T.MathUtils.clamp(follow.y*(s.level>=9?.79:.173),-.16,s.level>=9?4.36:.4):0
  if(circuit){
   point.y=me.surface> -10?me.surface+Math.max(0,follow.y-me.surface)*.54:follow.y-.56
   const delta=s.bearing-(this.heading||0)
   this.heading=this.fresh||this.heading==null?s.bearing:this.heading+Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*12))
  }else this.heading=null
  if(hop&&s.target){
   const origin=s.origin||[point.x,point.z]
   point.set(origin[0]*.52+s.target[0]*.48,s.padScale>1?.85:0,origin[1]*.52+s.target[1]*.48)
  }
  if(move)point.set(0,0,0)
  this.focus.lerp(point,this.fresh||rush&&point.distanceTo(this.focus)>7?1:1-Math.exp(-dt*(hop?6.5:9)));this.fresh=false
  const f=this.focus
  if(this.plane){
   const u=((t*1.68+5)%26)-13,b=-9.55+.38*Math.cos(t*.74)
   this.plane.position.set(f.x+.707*u+b,-6.26+.18*Math.sin(t*2),f.z-.707*u+b)
   this.plane.rotation.set(.11*Math.cos(t*1.7),Math.PI/4,.08*Math.sin(t*2))
   this.plane.scale.setScalar(.72)
  }
  if(this.clouds)this.clouds.position.set(f.x+.26*Math.sin(t*.41)-.51*Math.sin((f.x-f.z)*.104),.16*Math.cos(t*.68),f.z+.29*Math.sin((f.x-f.z)*.104))
  this.sun.position.copy(f).add(rush?v.set(-14,18,-8):v.set(-13,24,9));this.sun.target.position.copy(f)
  if(space){
   if(this.wrist){
    const panel=this.wrist,angle=this.actors.get(me.id)?.root.rotation.y||0
    const shown=s.console&&!me.out&&s.phase==='play'
    const k=T.MathUtils.damp(panel.scale.x,shown?1:.001,21,dt)
    panel.visible=k>.03;panel.scale.setScalar(k)
    panel.position.set(.7,1.29+.023*Math.sin(5*t),-.83).applyAxisAngle(T.Object3D.DEFAULT_UP,angle).add(follow)
    panel.rotation.set(-.33,angle-.24,.053,'YXZ')
   }
   this.trim.visible=chase
   if(this.roof)this.roof.visible=chase
   starSky.uniforms.angle.value=chase?this.chase.yaw:0
   this.panels?.forEach((panel,index)=>{
    let dist=Infinity
    for(const a of this.actors.values())if(a.root.visible){
     const pos=a.root.position
     dist=Math.min(dist,Math.hypot(pos.x-panel.position.x,pos.z-panel.position.z))
    }
    panel.position.y=-1.56*(1-T.MathUtils.smoothstep(dist,.88,1.54))
    for(const kind of ['checked','warning']){
     const marker=this.objects.get('station'+index+kind)
     if(marker){
      // Keep the overhead station icon clear of helmets. The HUD still shows the state.
      marker.visible=dist>1.16
      marker.rotation.y=chase?this.chase.yaw:0
     }
    }
   })
   this.lamp.position.copy(f).add(v.set(-1.1,4.18,.47));this.lamp.intensity=s.alarm===1?2.8:6.2
   this.lamp.color.set(s.alarm>=0?0xff724e:0xffeed7)
   illuminate(this.bayLight,pack.scenes[0],f,dt,s.alarm===1)
   let i1=-1,i2=-1,first=Infinity,second=Infinity
   for(let i=0;i<pack.stations.length;i++){
    const [,x,z]=pack.stations[i],d=(x-f.x)**2+(z-f.z)**2
    if(d<first){second=first;i2=i1;first=d;i1=i}
    else if(d<second){second=d;i2=i}
   }
   for(let j=0;j<2;j++){
    const k=j?i2:i1,lamp=this.terminals[j],station=pack.stations[k]
    lamp.position.set(station[1],3.48,station[2])
    lamp.color.set(k===s.alarm?0xff5430:s.tasks?.includes(k)?0x49ffac:'#'+pack.scenes[0].cells[k][4])
    lamp.intensity=s.alarm===1?1.4:(k===s.alarm?26+6*Math.sin(t*5):s.near===k&&s.console?20+4*Math.sin(t*5):14)*Math.max(0,1-(j?second:first)/88)
   }
   if(this.signs)this.signs.material.opacity=s.alarm===1?.28:.88
   this.hull.userData.power.value=s.alarm===1?.25:1
   this.world.fog.far=s.alarm===1&&s.role==='科研员'?10:24
   // Maintain emergency strips during a blackout. Never flash the entire deck.
   this.sun.intensity=s.alarm===1?.58:1.55
   this.lamp.intensity+=s.alarm>=0?1.7+1.6*Math.sin(t*4):s.console?4:0
  }
  const zoom=this.zoom||1
  if(chase)this.chase.draw(cam,me,s,pack,follow,zoom,dt)
  else if(hop)cam.position.copy(f).add(v.set(14,16,14))
  else if(move)cam.position.set(2,27,16)
  else if(circuit&&!this.lockCamera)cam.position.copy(f).add(v.set(7.4*Math.sin(this.heading),5.24,7.4*Math.cos(this.heading)).multiplyScalar(zoom))
  else if(rush&&!this.lockCamera)cam.position.copy(f).add(v.set(0,s.level===5?6.95*zoom:s.level>=9?4.65*zoom:Math.min(4.32,3.83*zoom),(s.level===5?9.8:6.7)*zoom))
  else{
   const back=space?4.55:8.5
   cam.position.copy(f).add(v.set(0,space?7.83:5.65,back).multiplyScalar(zoom))
   if(space){
    // Close the camera arm before the wall reaches the player, keeping the yaw fixed.
    let backLimit=back*zoom
    for(const [x,z,w,d] of pack.scenes[0].walls){
     const gap=z-d/2-f.z
     if(gap<=0||gap>2.55)continue
     const along=T.MathUtils.smoothstep(Math.abs(f.x-x)-w/2,0,.75)
     backLimit=Math.min(backLimit,back*zoom*(.24+.76*Math.max(along,T.MathUtils.smoothstep(gap,.62,2.55))))
    }
    this.arm=this.arm?T.MathUtils.damp(this.arm,backLimit,15,dt):backLimit
    cam.position.z=f.z+this.arm
   }
  }
  if(!chase&&rush&&!this.lockCamera){
   if(circuit)cam.lookAt(f.x-2.7*Math.sin(this.heading),f.y+1.04,f.z-2.7*Math.cos(this.heading))
   else if(s.level===5)cam.lookAt(f.x,0,f.z-1.8)
   else cam.lookAt(f.x,1.21+f.y,f.z-2.55)
  }else if(!chase)cam.lookAt(f.x,space?.65:hop?f.y:0,f.z-(iso?0:space?.76:3.2))
  this.sky?.position.copy(cam.position);cam.updateMatrixWorld()
  const labels=[]
  const actors=rush?[...this.actors.values()].sort((a,b)=>Number(b.tag.classList.contains('self'))-Number(a.tag.classList.contains('self'))):this.actors.values()
  for(let a of actors)if(a.root.visible){
   if(chase&&space&&!a.tag.classList.contains('self')){
    const rel=v.copy(a.root.position).sub(follow)
    const behind=rel.x*Math.sin(this.chase.yaw)+rel.z*Math.cos(this.chase.yaw)
    if(behind>.32&&Math.abs(rel.x*Math.cos(this.chase.yaw)-rel.z*Math.sin(this.chase.yaw))<.73){
     a.root.visible=false;continue
    }
   }
   v.copy(a.root.position);v.y+=rush?2.29:hop?2.16:pack.scout?2.23:2.1;v.project(cam)
   a.tag.hidden=a.hideName||v.z>1||v.z< -1||s.phase!=='play'
   if((rush||space)&&!a.tag.hidden){
    const mark=rush&&a.tag.classList.contains('self')
    if(mark&&!me.fx){a.tag.textContent='▼';a.tag.title=me.name}
    a.tag.classList.toggle('pointer',mark&&!me.fx)
    const x=(1+v.x)*.5*this.width,y=(1-v.y)*.5*this.height
    if(a.tag.classList.contains('self'))labels.unshift([x,y])
    else{
     if(labels.some(([u,w])=>Math.abs(u-x)<77&&Math.abs(w-y)<25)||y<82||x<30||x>this.width-30)a.tag.hidden=true
     else labels.push([x,y])
    }
   }
   a.tag.style.left=(1+v.x)*50+'%';a.tag.style.top=(1-v.y)*50+'%'
  }
  this.r.render(this.world,cam)
 }
}
