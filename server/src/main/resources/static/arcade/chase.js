import * as T from '/vendor/three.module.js'

// Sweep from the player along the camera arm, including clearance for the lens.
export function wallDistance(walls,x,z,sin,cos,max,spread=0){
 // The swept segment grows a square margin of spread * length. Solve its
 // separating axes (X, Z and the segment normal) for the first contact.
 // A nonzero spread anticipates corners without a bank of discrete rays.
 const ax=Math.abs(sin),az=Math.abs(cos)
 let near=max
 for(const [cx,cz,w,d] of walls){
  const u=cx-x,v=cz-z,a=w*.5+.16,b=d*.5+.16
  const gx=Math.abs(u)-a,gz=Math.abs(v)-b
  if(gx>(ax+spread)*near||gz>(az+spread)*near)continue
  const gap=Math.abs(u*cos-v*sin)-a*az-b*ax
  if(gap>(ax+az)*spread*near)continue
  const reachX=(u*sin>0?ax:0)+spread,reachZ=(v*cos>0?az:0)+spread
  if(gx>near*reachX||gz>near*reachZ)continue
  near=Math.min(near,Math.max(gx>0?gx/reachX:0,gz>0?gz/reachZ:0,gap>0?gap/((ax+az)*spread):0))
 }
 return near
}
export class Chase{
 yaw=0
 pitch=0
 manual=0
 reset(){this.manual=0;this.started=false;this.pitch=this.yaw=0}
 drag(dx,dy){
  this.yaw-=dx*.006
  this.pitch=T.MathUtils.clamp(this.pitch+dy*.009,-.63,2.65)
  this.manual=1.75
 }
 draw(cam,player,s,pack,foot,zoom,dt){
  const snap=!this.started||this.center.distanceTo(foot)>4,heading=player.yaw||0
  const scale=T.MathUtils.clamp(zoom,.8,1.34)
  this.manual=Math.max(0,this.manual-dt)
  if(snap){this.yaw=heading;this.center=foot.clone();this.started=true}
  if(!this.manual){
   // A long boom sweeps a wider arc. Keep its lateral speed bounded.
   const diff=heading-this.yaw,turn=3.4*dt/Math.max(1,scale)
   this.yaw+=T.MathUtils.clamp(Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-5.8*dt)),-turn,turn)
   this.pitch=T.MathUtils.damp(this.pitch,0,5,dt)
  }
  let sn=Math.sin(this.yaw),cs=Math.cos(this.yaw)
  // At maximum zoom the tapered arm covers <8 m. Cache a 3 m movement
  // allowance so the two per-frame sweeps need only inspect nearby rooms.
  const bounds=pack.scenes[0].bounds||pack.scenes[0].walls
  if(snap||bounds!==this.bounds||Math.abs(foot.x-this.x)>3||Math.abs(foot.z-this.z)>3){
   this.bounds=bounds;this.x=foot.x;this.z=foot.z
   this.local=bounds.filter(([x,z,w,d])=>Math.abs(x-this.x)<=11+w*.5&&Math.abs(z-this.z)<=11+d*.5)
  }
  const walls=this.local
  this.speed=snap?0:T.MathUtils.damp(this.speed,Math.min(1,(player.speed||0)/4.45),6,dt)
  const distance=(4.54+.26*this.speed)*scale
  this.action=snap?0:T.MathUtils.damp(this.action,s.console?1:0,6,dt)
  this.center.lerp(foot,1-Math.exp(-dt*14))
  // Limit trailing motion to the camera axis so a strafe never swaps shoulders.
  const trail=T.MathUtils.clamp((this.center.x-foot.x)*sn+(this.center.z-foot.z)*cs,-.22,.22)
  const back=distance*(1-.093*this.action)+trail,side=.72+.34*this.action
  let dx=sn*back+cs*side,dz=cs*back-sn*side
  const len=Math.hypot(dx,dz)
  const goal=wallDistance(walls,foot.x,foot.z,dx/len,dz/len,len,.13)
  let safe=Math.max(0,wallDistance(walls,foot.x,foot.z,dx/len,dz/len,len+.06)-.06)
  const limit=snap?0:Math.min(len,this.reach-10*dt)
  // Turning into an inside corner can cut a metre off the arm in one frame.
  // Pull along the previous sight line first, then finish the turn. Retest
  // from the *new* player position since a doorway may have closed that line.
  if(!this.manual&&safe<limit){
   const x=this.eyeX-foot.x,z=this.eyeZ-foot.z,d=Math.hypot(x,z)
   if(d>.05){
    const a=x/d,b=z/d,clear=wallDistance(walls,foot.x,foot.z,a,b,limit+.06)-.06
    if(clear>safe){
     safe=clear;dx=a*len;dz=b*len
     sn=(a*back-b*side)/len;cs=(b*back+a*side)/len
     this.yaw=Math.atan2(sn,cs)
    }
   }
  }
  // Ease back out of tight spaces, but never damp through the hard limit.
  const eased=snap?goal:T.MathUtils.damp(this.reach,goal,goal<this.reach?10:5,dt)
  this.reach=Math.min(safe,Math.max(limit,eased))
  const k=this.reach/len,raise=1-T.MathUtils.smoothstep(k,.05,.9)
  const lead=1.19+.31*this.speed-.58*raise
  const up=3.37*scale+this.pitch+1.42*raise
  cam.position.set(foot.x+dx*k,foot.y+up,foot.z+dz*k)
  this.eyeX=cam.position.x;this.eyeZ=cam.position.z
  cam.lookAt(foot.x-sn*lead+cs*side*k,foot.y+.92,foot.z-cs*lead-sn*side*k)
 }
}
