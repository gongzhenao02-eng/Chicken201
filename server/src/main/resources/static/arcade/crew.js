import * as T from '/vendor/three.module.js'
const supports=new WeakMap()
// Visual support follows actual upper surfaces, including thin decals, the
// coffee rim and the raised pin on a clock face. Ignore rails above ankle level.
function supportHeight(pack,s,p,rig,position){
 rig.tops.length=0
 if(pack.id==='orbit'){
  let height=.034
  for(const [,x,z] of pack.stations){
   const d=Math.hypot(p.x-x,p.z-z)
   if(d<2.32)height=Math.max(height,.034+.066*(1-T.MathUtils.smoothstep(d,1.99,2.32)))
  }
  return height
 }
 if(pack.id!=='hop')return 0
 const support=p.support&&p.slide!=null?s.players.find(q=>q.id===p.support):null
 if(support&&p.slide===0&&supports.has(support))return supports.get(support).surface
 if(!p.air)supports.set(p,rig)
 const mix=support?T.MathUtils.smoothstep(p.slide,.12,.74):1
 const x=support?T.MathUtils.lerp(support.x,p.x,mix):p.x,z=support?T.MathUtils.lerp(support.z,p.z,mix):p.z
 let top=0
 for(const [,name,cx,,cz,w] of s.props){
  const u=((p.air?x:position.x)-cx)/w,v=((p.air?z:position.z)-cz)/w,pad=(p.air?.34:.45)/w
  if(!name.startsWith('step')||Math.max(Math.abs(u),Math.abs(v))>1.4)continue
  for(const [shape,px,py,pz,dx,dy,dz,,yaw,roll] of pack.models[name]){
   const rim=shape==='t',h=py+dy*(rim?.032:.5)
   if(roll||h<=0||h>.14)continue
   const c=Math.cos(yaw),sn=Math.sin(yaw)
   const x0=Math.abs(c*(u-px)-sn*(v-pz))-.5*dx
   const z0=Math.abs(sn*(u-px)+c*(v-pz))-.5*dz
   if(Math.max(x0,z0)>pad)continue
   if(rim&&Math.abs(Math.hypot(u-px,v-pz)-dx*.468)>pad+dx*.032)continue
   if(shape==='c'&&Math.hypot(u-px,v-pz)>pad+.5*dx)continue
   if(!p.air)rig.tops.push({shape,c,sn,x:cx+px*w,z:cz+pz*w,w:dx*w,d:dz*w,h,y:py,dy})
   top=Math.max(top,h)
  }
 }
 return top
}

// A raised clock hand may run between the shoes. Project each sole sample
// onto its own surface so a nearby detail cannot levitate both feet.
function localLevel(tops,pt){
 let level=0
 for(const t of tops){
  if(t.h<=level)continue
  const dx=pt.x-t.x,dz=pt.z-t.z
  const u=(t.c*dx-t.sn*dz)/t.w,v=(t.sn*dx+t.c*dz)/t.d
  if(Math.max(Math.abs(u),Math.abs(v))>.5)continue
  if(t.shape==='b')level=t.h
  else if(t.shape==='c'){
   if(u*u+v*v<=.25)level=t.h
  }else if(t.shape==='t'||t.shape==='s'){
   const square=t.shape==='t'?.032**2-(Math.hypot(u,v)-.468)**2:.25-u*u-v*v
   if(square>0)level=Math.max(level,t.y+t.dy*Math.sqrt(square))
  }
 }
 return level
}

// +X pitch swings a hanging limb forward (towards -Z).
export function crew(pack,color,assemble,shadow){
 const node=(parent,y=0)=>{const n=new T.Group();n.position.y=y;parent?.add(n);return n}
 const root=node(),pivot=node(root,.625),body=node(pivot,.424),hat=node(body,.686)
 const limbs=[-1,1].map(side=>{
  const thigh=node(pivot),shin=node(thigh),arm=node(body)
  return {side,thigh,shin,shoe:node(shin),arm,hand:node(arm)}
 })
 root.add(shadow)
 if(pack.flightKit){
  const part=k=>assemble(pack.flightKit[k].map(row=>row.map(v=>v==='seat'?color:v)))
  body.add(part('chest'));hat.add(part('helmet'))
  if(pack.flightKit.cuff)for(const l of limbs){
   l.cuff=part('cuff')
   l.hand.add(l.cuff)
  }
 }
 const rig={pivot,body,hat,limbs,kit:true,floor:0,tops:[],localLevel,plant:1,lift:0}
 let pace=0,stride=0,work=0,bend=0,bank=0,hit=0,sway=0,rock=0,flight=0,lastTick=-1,sub=0
 return {root,rig,pose(p,t,dt,s){
  const damp=T.MathUtils.damp,hop=pack.id==='hop',walk=p.pose==='run'
  if(lastTick!==s.tick){lastTick=s.tick;sub=0}
  else sub=Math.min(1,sub+dt*20)
  const speed=p.speed==null?(walk?1:0):Math.min(1,p.speed/4.45)
  pace=damp(pace,speed,17,dt)
  const goal=p.travel==null?stride+dt*10:p.travel/3*2*Math.PI
  // Integrate the last measured velocity between 20 Hz snapshots. Phase-lock
  // to distance with a soft correction, so a late packet cannot rewind a foot.
  const suit=pack.id==='orbit'
  if(!suit||p.travel==null||Math.abs(goal-stride)>2)stride=p.travel==null||Math.abs(goal-stride)>2?goal:damp(stride,goal,28,dt)
  else{
   const rate=speed*4.45*2*Math.PI/3
   const error=goal-(1-sub)*rate/20-stride
   stride+=Math.max(0,rate*dt+error*(1-Math.exp(-11*dt)))
  }
  work=damp(work,p.pose==='carry'||s.console&&p.id===s.uid?1:0,17,dt)
  const air=p.air||0,roll=p.roll||1
  // Finish the descent at impact. The normal network lerp would otherwise
  // keep the soles in midair while knees have already begun compressing.
  if(hop){
   if(air===1)root.position.y=Math.min(root.position.y,.026+1.38*p.y*(1-sub))
   if(!air&&p.land)root.position.y=p.y
  }
  const slide=p.slide==null?0:Math.sin(Math.PI*Math.min(1,p.slide+sub/8))
  const spring=!air&&p.land?Math.max(0,(s.tick-p.land+sub)*.05):1
  const impulse=Math.min(1.17,(p.landSpeed||9)/9)
  const remaining=air-(p.glance||p.released?8:0)
  const progress=air?1-Math.max(0,remaining-sub*.5)/(p.glance||p.released?9:13):0
  const arc=Math.sin(Math.PI*progress)
  const drive=Math.sin(2*Math.PI*progress)
  flight=damp(flight,arc,33,dt)
  hit=damp(hit,p.contact||0,25,dt)
  sway=damp(sway,p.sway||0,21,dt)
  rock=damp(rock,p.rock||0,17,dt)
  // Reach for contact before impact. Arms balance the forward momentum
  // while a critically damped knee response takes the weight without rebound.
  const smooth=T.MathUtils.smoothstep
  const brace=!hop?0:air?1-smooth(Math.min(air-sub,Math.abs(remaining-sub)),.1,3.4):1-smooth(spring,.02,.31)
  const load=hop&&spring<.5?impulse*(spring/.079)*Math.exp(1-spring/.079):0
  const press=Math.sqrt((p.charge||0)/30)*.91
  const absorb=hop?(.14*brace+.56*load+.24*hit)*(1-.72*press):.93*impulse*Math.exp(-9*spring)*Math.sin(19*spring)+.185*hit
  bend=damp(bend,Math.min(1.06,press+absorb)+(p.pose==='down'?.92:0),30,dt)
  bank=damp(bank,p.bank||0,15,dt)
  const phase=stride/(2*Math.PI)+p.slot*.381966
  const wave=Math.cos(2*Math.PI*(phase-.044))*pace
  const push=Math.sin(2*Math.PI*(phase-.044))*pace
  const lift=Math.max(0,-Math.cos(4*Math.PI*(phase-.14)))
  const lean=.59*bend+.18*pace+.24*flight+.09*(p.accel||0)+.16*work-.09*slide+.16*rock
  rig.floor=supportHeight(pack,s,p,rig,root.position)
  rig.plant=1-T.MathUtils.smoothstep(Math.max(arc,slide),.01,.33)
  rig.lift=.05*pace*lift*lift
  pivot.position.set(.027*wave+.013*push,.625-.86*(1-Math.cos(bend)),.14*bend)
  pivot.rotation.set(0,.081*wave,-.027*wave+.053*bank)
  body.rotation.set(-lean,-.247*wave+.036*push,.046*wave+.13*bank-.18*slide*roll-.23*sway)
  hat.rotation.set(lean*.72-.15*work+.018*Math.cos(2.3*t+p.slot),.15*wave-.029*push,-.105*bank-.02*wave+.12*sway+.09*slide*roll)
  if(hop){
   pivot.position.x+=.034*sway+.051*slide*roll
   body.rotation.y+=.15*slide*roll-.065*sway
   body.rotation.x-=.12*load
   hat.rotation.x+=.16*brace+.1*load
  }
  if(suit){
   // Transfer weight to the supporting leg. The gaze anticipates a turn,
   // while the heavy torso follows the pelvis, counter-rotating the shoulders.
   const delta=p.yaw-root.rotation.y
   const turn=T.MathUtils.clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-.73,.73)
   const breath=Math.sin(2.27*(s.tick+sub)/20+p.slot)*(1-pace)
   const impact=Math.cos(4*Math.PI*(phase-.115))*pace
   rig.lift=.036*pace*lift*lift
   pivot.position.x=.023*wave+.019*push
   pivot.rotation.y=.092*wave-.044*push
   pivot.rotation.z=-.042*push+.063*bank
   body.rotation.set(-lean+.04*pace-.024*impact+.011*breath,
    -.221*wave+.056*push+.19*turn,.052*push+.113*bank)
   hat.rotation.set(-.81*body.rotation.x-.19*work+.013*breath,
    .122*wave-.013*push+.38*turn,-.14*bank-.014*push)
  }
  for(const l of limbs){
   const k=l.side,lead=p.slot%2?1:-1
   // The planted shoe travels exactly one stride backwards per cycle. Smooth
   // the recovery arc through toe-off and heel strike while keeping leg lengths.
   const u=(phase+(k<0?.5:0))%1
   const f=Math.max(0,(u-.28)/.72),swing=Math.sin(Math.PI*f)
   const forward=pace*(f?-.42*Math.cos(Math.PI*f)-.24*Math.sin(2*Math.PI*f):3*(.14-u))
   const rise=pace*(suit?.296:.355)*swing*swing*(1+(suit?.71:.51)*Math.cos(Math.PI*f))
   const a=l.femur||.43,b=l.tibia||.435
   const compression=suit?.096+.021*Math.cos(4*Math.PI*(phase-.115)):.09
   const drop=a+b-.029-compression*pace*pace-rise
   const reach=Math.min(a+b-.002,Math.hypot(forward,drop))
   const upper=Math.acos(T.MathUtils.clamp((a*a+reach*reach-b*b)/(2*a*reach),-1,1))*pace
   // Flexion is zero at full extension, supplementary to the interior knee angle.
   const lower=Math.acos(T.MathUtils.clamp((reach*reach-a*a-b*b)/(2*a*b),-1,1))*pace
   // The trailing leg folds on takeoff. The lead leg reaches for the
   // surface first. A spring overshoot must never bend the knee backwards.
   const side=k*lead
   const kick=flight*(.28+.51*side)+.18*slide*k*roll+.11*drive*side
   const knee=T.MathUtils.clamp(lower+2*bend+flight*(1.14+.24*side)+.46*slide-.21*drive*side,0,2.42)
   l.thigh.rotation.set(Math.atan2(forward,drop)+upper+.5*(knee-lower)+kick,0,k*.068*flight)
   l.shin.rotation.x=-knee
   l.shoe.rotation.x=-l.thigh.rotation.x+knee-pace*(.67*Math.max(0,Math.sin(f*2*Math.PI))+.16*swing)-.29*flight-.13*drive
   const swingArm=k*(.68*wave+.079*push)
   l.arm.rotation.set(-.15-.34*pace-swingArm-.91*bend+flight*(.54-.51*side)+.18*drive+1.11*work-.26*rock,0,k*(.13+.085*pace+.44*flight+.43*slide-.09*hit)-.16*sway)
   l.hand.rotation.x=.27+.83*pace-.16*k*push+.38*work+.45*hit+.33*flight+.22*slide+.14*Math.abs(rock)
   if(hop){
    // Stagger the reach just before planting. The trailing leg folds as
    // the outside arm opens in the opposite direction during a glance.
    const toe=.12*side*brace
    l.thigh.rotation.x+=toe+.12*slide*k*roll
    l.thigh.rotation.z+=.092*slide*roll+.045*k*brace
    l.shoe.rotation.x-=toe+.12*slide*k*roll
    l.arm.rotation.x+=1.18*brace+.4*load+.36*k*slide*roll+.16*hit
    l.arm.rotation.z+=k*(.16*brace+.14*hit)-.14*slide*roll
    l.hand.rotation.x+=.29*load+.29*slide-.12*brace
   }else if(suit){
    const heel=1-T.MathUtils.smoothstep(Math.min(u,1-u),0,.084)
    const toe=T.MathUtils.smoothstep(u,.185,.29)*(1-T.MathUtils.smoothstep(u,.29,.43))
    l.shoe.rotation.x+=pace*(.14*heel-.21*toe)
    l.arm.rotation.x+=.115*pace+k*(.048*wave+.079*push)-.073*k*bank
    l.arm.rotation.y=.13*k*pace-.065*push
    l.arm.rotation.z+=.025*k*push-.085*bank
    l.hand.rotation.x+=.16*pace-.157*k*wave-.062*k*push
    l.hand.rotation.z=-k*.185*pace
   }
  }
  shadow.visible=hop?p.y<.28:!pack.flightKit?.cuff
  shadow.position.y=rig.floor+.004-root.position.y
  shadow.scale.set(.88,.65,1)
 }}
}

// At a glance the player below may be charging a jump. Fit to the actual
// crouched crown, not a fixed standing capsule. Only sample active pairs.
const contactBands=new WeakMap(),sample=new T.Vector3()
function extremity(actor,crown){
 if(!actor.rig)return
 let skin=actor.rig.contactSkin
 if(!skin){
  actor.root.traverse(obj=>{if(obj.isSkinnedMesh)skin=obj})
  if(!skin)return
  actor.rig.contactSkin=skin
 }
 const geo=skin.geometry
 let bands=contactBands.get(geo)
 if(!bands){
  const pos=geo.attributes.position
  let high=-Infinity,low=Infinity
  for(let i=0;i<pos.count;i++){low=Math.min(low,pos.getY(i));high=Math.max(high,pos.getY(i))}
  bands=[[],[]]
  for(let i=0;i<pos.count;i++){
   if(pos.getY(i)<low+.018)bands[0].push(i)
   if(pos.getY(i)>high-.018)bands[1].push(i)
  }
  contactBands.set(geo,bands)
 }
 actor.root.updateMatrixWorld(true)
 const result=new T.Vector3(0,crown?-Infinity:Infinity,0)
 for(const index of bands[+crown]){
  skin.getVertexPosition(index,sample).applyMatrix4(skin.matrixWorld)
  if(crown?sample.y>result.y:sample.y<result.y)result.copy(sample)
 }
 return result
}
// Smooth network poses may pass through each other between legal snapshots.
// Project only the rendered positions. Never feed a visual correction back to scoring.
export function separate(actors,s){
 const group=[],riders=new Map(),goals=[]
 for(const p of s.players){
  const root=actors.get(p.id)?.root
  if(root?.visible){group.push(root.position);goals.push(p)}
  if(p.slide==null||p.slide>.375)continue
  const base=actors.get(p.support),actor=actors.get(p.id)
  if(!base?.root.visible||!actor?.root.visible)continue
  const pos=actor.root.position
  riders.set(pos,base.root.position)
  if(p.slide>.25)continue
  const crown=extremity(base,true),shoe=extremity(actor,false)
  if(!crown||!shoe)continue
  const gap=T.MathUtils.clamp(crown.y+.004-shoe.y,-.25,.25)
  pos.y+=gap>0?gap:gap*(1-T.MathUtils.smoothstep(p.slide,0,.33))
  if(!p.slide){
   pos.x+=T.MathUtils.clamp(crown.x-pos.x,-.19,.19)
   pos.z+=T.MathUtils.clamp(crown.z-pos.z,-.19,.19)
  }
 }
 for(let pass=0;pass<10;pass++){
  let touched=false
  for(let i=0;i<group.length;i++)for(let j=0;j<i;j++){
   const a=group[i],b=group[j],height=Math.abs(a.y-b.y)
   if(height>=1.9||riders.get(a)===b||riders.get(b)===a)continue
   const dx=a.x-b.x,dz=a.z-b.z,d=Math.hypot(dx,dz)
   // Keep clearance for the leading shoe until the whole stride clears
   // the other head. A rounded standing capsule narrows too early here.
   const radius=(1.14-.18*T.MathUtils.smoothstep(height,.55,1.26))*(1-T.MathUtils.smoothstep(height,1.56,1.9))
   if(radius-d<.0001)continue
   const split=a.y<.04?0:b.y<.04?1:riders.has(a)===riders.has(b)?.5:riders.has(a)?0:1
   // A close pack may enclose a late interpolated body on all sides.
   // Follow the separating plane of the legal snapshot toward its exit.
   const u=goals[i].x-goals[j].x,v=goals[i].z-goals[j].z,l=Math.hypot(u,v)
   const guide=pass<3&&d<radius-.09&&l>radius-.04
   const nx=guide?u/l:d<1e-5?1:dx/d,nz=guide?v/l:d<1e-5?0:dz/d
   const gap=radius-nx*dx-nz*dz,x=gap*nx,z=gap*nz
   a.x+=x*split;a.z+=z*split;b.x-=x*(1-split);b.z-=z*(1-split)
   touched=true
  }
  if(!touched)break
 }
}
