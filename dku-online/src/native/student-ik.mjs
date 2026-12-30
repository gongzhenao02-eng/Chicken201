import * as T from 'three';
import {wrap} from './stride.mjs';
import {planTread,treadHeight} from './student-treads.mjs';
const V=T.Vector3,Q=T.Quaternion,clamp=T.MathUtils.clamp,up=new V(0,1,0);
export const ease=x=>(x=clamp(x,0,1),x*x*(3-2*x));
const round=x=>Math.round(10000*x)/10000;

// All calculations use the actor's metre-space before pivot scale. The pivot,
// camera and physics point are never moved to correct a bone.
function basis(right,y){
  return new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(right,y,new V().crossVectors(right,y)));
}
function solve(a,goal){
  const delta=goal.clone().sub(a.hip);
  const d=clamp(delta.length(),.03,2*a.link-.001);
  delta.normalize();
  const knee=new V(Math.sin(a.angle*.65),0,Math.cos(a.angle*.65));
  const right=new V().crossVectors(knee,delta).normalize();
  const normal=new V().crossVectors(delta,right);
  const c=d/(2*a.link);
  const y=delta.clone().multiplyScalar(-c).addScaledVector(normal,-Math.sqrt(1-c*c));
  const thigh=basis(right,y);
  const shin=new Q().setFromAxisAngle(a.xAxis,2*Math.acos(c));
  a.upper.quaternion.copy(a.parent).invert().multiply(thigh);
  a.lower.quaternion.copy(shin);
  a.end.quaternion.copy(thigh).multiply(shin).invert().multiply(a.shoe);
  return delta.multiplyScalar(d).add(a.hip);
}
function limb(o,s){
  const b=o.joints,upper=b['Thigh'+s],lower=b['Shin'+s],end=b['Ankle'+s];
  const parent=b.Hips.quaternion;
  const hip=upper.position.clone().applyQuaternion(parent).add(b.Hips.position);
  const thigh=parent.clone().multiply(upper.quaternion),shin=thigh.clone().multiply(lower.quaternion);
  const ankle=lower.position.clone().applyQuaternion(thigh).add(end.position.clone().applyQuaternion(shin)).add(hip);
  const shoe=shin.multiply(end.quaternion);
  const e=new T.Euler().setFromQuaternion(shoe,'YXZ');
  return {upper,lower,end,hip,parent,link:lower.position.length(),ankle,shoe,angle:e.y,pitch:e.x,xAxis:new V(1,0,0)};
}
function roll(pitch){
  const reach=pitch>0?.14:-.074;
  return [.082*Math.cos(pitch)+reach*Math.sin(pitch),.082*Math.sin(pitch)+reach*(1-Math.cos(pitch))];
}
// Ground the actual sole shape, including the bent toe. Cache the tread
// samples on the geometry rather than reading back a deformed mesh each frame.
const soles=new WeakMap();
function extent(o,s,a,centre){
  const geometry=o.parts?.foot?.geometry;
  if(!geometry)return 0;
  if(!soles.has(geometry)){
    const attr=geometry.attributes,pts={L:[],R:[]};
    const toeIndices=['ToeL','ToeR'].map(k=>o.rig.bones.indexOf(o.joints[k]));
    for(let i=0;i<attr.position.count;i++){
      const v=new V().fromBufferAttribute(attr.position,i);
      if(v.y>.048)continue;
      const side=v.x>0?'L':'R';
      let influence=0;
      for(let j=0;j<4;j++)if(toeIndices.includes(attr.skinIndex.getComponent(i,j)))
        influence+=attr.skinWeight.getComponent(i,j);
      pts[side].push(v.x-(side==='L'?.091:-.091),v.y-.082,v.z,influence);
    }
    soles.set(geometry,{L:Float32Array.from(pts.L),R:Float32Array.from(pts.R)});
  }
  const pts=soles.get(geometry)[s];
  const {x,y,z,w}=a.shoe;
  const xx=2*(x*y+z*w),yy=1-2*(x*x+z*z),zz=2*(y*z-x*w);
  const toe=o.joints['Toe'+s].rotation.x,cs=Math.cos(toe)-1,sn=Math.sin(toe);
  const dy=cs*yy+sn*zz,dz=-sn*yy+cs*zz;
  // A turned or flexed toe can project beyond the nominal shoe footprint.
  // Check its posed vertices against the two adjacent risers as a final
  // constraint. The flat-ground path doesn't sample terrain per vertex.
  const f=o.treads,scale=o.pivot.scale.y;
  let h=0,rx=0,ry=0,rz=0,ty=0,tz=0,level=-Infinity;
  if(f){
    const q=new Q().setFromAxisAngle(up,o.pivot.rotation.y).multiply(a.shoe);
    rx=1-2*(q.y*q.y+q.z*q.z);ry=2*(q.x*q.y-q.z*q.w);rz=2*(q.x*q.z+q.y*q.w);
    ty=cs*ry+sn*rz;tz=-sn*ry+cs*rz;
  }
  for(let i=0;i<pts.length;i+=4){
    const py=pts[i+1],pz=pts[i+2];
    const depth=-(pts[i]*xx+py*yy+pz*zz+pts[i+3]*((py+.051)*dy+(pz-.125)*dz));
    h=Math.max(h,depth);
    if(f){
      const dx=pts[i]*rx+py*ry+pz*rz+pts[i+3]*((py+.051)*ty+(pz-.125)*tz);
      level=Math.max(level,depth+(treadHeight(f,centre+dx*scale)-o.pivot.position.y)/scale);
    }
  }
  a.minTreadY=level+.00022;
  return h+.00022;
}
function footPlan(o,s,frame,probe){
  const {phase,gait,contact,stationary,clock,release,dt,preview,reset}=frame;
  const cfg=o.profile,scale=o.pivot.scale.y,origin=o.pivot.position;
  const yaw=o.pivot.rotation.y;
  const a=limb(o,s);
  const point=a.ankle.clone().multiplyScalar(scale).applyAxisAngle(up,yaw).add(origin);
  let q=(phase+(s==='R'?.5:0))%1;
  if(q>.955)q-=1;
  let flat=stationary||gait&&q>=0&&q<=contact;
  let weight=stationary?1:gait?ease((q+.044)/.044)*(1-ease((q-contact)/.105)):0;
  if(gait&&q<0&&contact>.5)weight=Math.max(weight,ease((q+.044)/.044));
  let hx=Math.sin(yaw+a.angle),hz=Math.cos(yaw+a.angle);
  const [h,peel]=roll(a.pitch);
  const x=point.x-hx*peel*scale,z=point.z-hz*peel*scale;
  const m=o.locks[s]??={};
  // At a stop let the swing leg come home before the support foot settles.
  let step=0,from=null,remain=0;
  if(reset||!stationary||preview)m.stop=null;
  if(stationary&&!reset&&!preview&&m.last&&m.gait){
    m.stop={from:m.last.clone(),start:clock+(m.contact?.219:0),height:m.contact?.032:.057,lift:m.height};
  }
  m.gait=gait;
  if(m.stop){
    const t=(clock-m.stop.start)/.205;
    if(t<1){
      from=m.stop.from;remain=1-ease(t);
      step=m.stop.height*Math.sin(Math.PI*clamp(t,0,1));
      flat=t<=0;
    }else m.stop=null;
  }
  const anchorable=!preview&&cfg.lock&&flat&&!release;
  // Let a support foot pivot through a corner. Releasing on an angular
  // threshold used to teleport the anchor midway through a turn.
  if(reset||!anchorable||dt>.12||m.fixed&&Math.hypot(x-m.x,z-m.z)>.72*scale)m.fixed=false;
  if(anchorable&&!m.fixed){
    Object.assign(m,{fixed:true,x,z,yaw,clock,heading:yaw+a.angle});
  }
  const twist=m.fixed?clamp(wrap(m.heading-yaw-a.angle),-.62,.62):
    (reset||preview?0:(m.twist||0)*Math.exp(-dt*18));
  m.twist=twist;
  if(twist&&cfg.footIK){
    a.angle+=twist;
    hx=Math.sin(yaw+a.angle);hz=Math.cos(yaw+a.angle);
    a.shoe.premultiply(new Q().setFromAxisAngle(up,twist));
  }
  let ax=x,az=z;
  if(from){
    ax+=(from.x-x)*remain;
    az+=(from.z-z)*remain;
    m.dx=m.dz=0;
  }else if(m.fixed){
    ax=m.x;az=m.z;
    m.dx=ax-x;m.dz=az-z;
  }else{
    const decay=Math.exp(-Math.min(dt,.3)*14);
    m.dx=reset||preview?0:(m.dx||0)*decay;
    m.dz=reset||preview?0:(m.dz||0)*decay;
    ax+=m.dx;az+=m.dz;
  }
  // A planted foot cannot trail a whole stride after a dash. Unroll the
  // heel rather than dragging the pelvis through a second crouch.
  const behind=(origin.x-ax)*hx+(origin.z-az)*hz;
  if(gait&&behind>.43*scale){
    const excess=behind-.43*scale;
    ax+=hx*excess;az+=hz*excess;
    m.fixed=false;m.dx=ax-x;m.dz=az-z;
  }
  const stair=o.treads&&planTread(o.treads,origin,scale,ax,hx,q,gait);
  if(stair)ax=stair.x;
  let dh=clamp(probe(ax,az)/scale,-.21,.24);
  if(o.onSteps){
    // Test the complete sole. At a ledge, a heel still on the upper tread
    // takes support before the toe reaches the lower one. A step edge is
    // discontinuous and must never be fitted as a steep sloping surface.
    const sample=(x,z,f,r=0)=>probe(x+scale*(hx*f+hz*r),z+scale*(hz*f-hx*r))/scale;
    const tread=(x,z)=>Math.max(sample(x,z,0),sample(x,z,stair?.194:.213),sample(x,z,-.093),
      sample(x,z,.174,.058),sample(x,z,.174,-.058),sample(x,z,-.064,.05),sample(x,z,-.064,-.05));
    let floor=tread(ax,az);
    if(!stair&&floor<-.225){
      // The front of a landing may end before the next ordinary stride.
      // Shorten the step on the last *supported* cell, without moving Motion.
      for(let k=1;k<=9;k++){
        const vx=ax+(origin.x-ax)*k/10,vz=az+(origin.z-az)*k/10;
        const target=tread(vx,vz);
        if(target>-.195){ax=vx;az=vz;floor=target;break;}
      }
    }
    dh=stair?clamp(floor,-.48,.57):clamp(floor,-.21,.32);
    if(!stair&&!flat&&!from){
      const ledge=sample(ax,az,.36);
      if(ledge>dh+.05&&ledge<.32&&q>.56&&q<.93)
        dh+=Math.min(ledge-dh,.16)*ease((q-.56)/.11)*(1-ease((q-.85)/.08));
    }
  }
  const dz=clamp(probe(ax+hx*.132*scale,az+hz*.132*scale)/scale-dh,-.05,.05);
  const slope=!o.onSteps&&Math.abs(dz)<.044?Math.atan2(dz,.132):0;
  const goal=new V(ax+hx*peel*scale,point.y,az+hz*peel*scale).sub(origin).applyAxisAngle(up,-yaw).divideScalar(scale);
  const level=Math.max(h,extent(o,s,a,ax+hx*peel*scale))+dh;
  // Retain swing clearance. A tread may be above the expected landing plane.
  // A held direction can alternate between moving and blocked at a
  // bevel. Carry swing clearance once, never accumulate a new stop lift
  // on the same shoe each frame or release it above the knee.
  if(from)step+=clamp(m.stop.lift,0,.188)*remain;
  goal.y=Math.max(level,goal.y+(level-goal.y)*weight)+step;
  if(stair?.amount)goal.y+=(Math.max(level,level-dh+stair.clearance)-goal.y)*stair.amount;
  if(stair&&a.minTreadY!==undefined)goal.y=Math.max(goal.y,a.minTreadY);
  if(weight>0&&slope!==0)a.shoe.setFromEuler(new T.Euler(a.pitch-slope*weight,a.angle,0,'YXZ'));
  const reach=Math.sqrt(Math.max(.025,(2*a.link-.002)**2-(goal.x-a.hip.x)**2-(goal.z-a.hip.z)**2));
  return {a,s,m,goal,peel,hx,hz,level,weight,flat,down:a.hip.y-goal.y-reach};
}
export function groundFeet(o,frame,probe){
  const cfg=o.profile,feet={};
  if(!frame.grounded){
    o.locks={};o.drop=0;o.lastHipY=undefined;
    for(const s of ['L','R']){
      const a=limb(o,s);
      const scale=o.pivot.scale.y;
      let sole=roll(a.pitch)[0],actual=a.ankle;
      // Scrubbing includes t=0 and t=1. The game itself has already stepped
      // one physics tick by the time its first airborne pose is rendered.
      if(frame.airPreview){
        sole=extent(o,s,a,0);
        const floor=sole-frame.lift/scale;
        if(cfg.footIK&&a.ankle.y<floor)actual=solve(a,a.ankle.clone().setY(floor));
      }
      feet[s]={contact:false,lock:false,slip:0,height:round((actual.y-sole)*scale+frame.lift),
        x:actual.x,z:actual.z};
    }
    return feet;
  }
  o.locks??={};
  const plans=['L','R'].map(s=>footPlan(o,s,frame,probe));
  // Keep a planted heel where it landed even as the body turns. Move only
  // the free leg, separating the shoe boxes as they pass each other.
  for(const [i,leg] of plans.entries()){
    const other=plans[1-i];
    if(leg.flat||!other.flat)continue;
    const sign=i===0?1:-1;
    const clearance=.136-sign*(leg.goal.x-other.goal.x);
    const pass=(1-ease((Math.abs(leg.goal.z-other.goal.z)-.105)/.21))*
      (1-ease((Math.abs(leg.goal.y-other.goal.y)-.09)/.17));
    leg.goal.x+=sign*clamp(clearance,0,.205)*pass*(1-leg.weight);
  }
  const target=cfg.footIK?clamp(Math.max(...plans.map(t=>t.down*t.weight)),0,.126):0;
  o.drop=Math.max(target,(o.drop||0)*Math.exp(-frame.dt*17));
  if(frame.reset||frame.preview)o.drop=target;
  const root=o.pivot.position.y,size=o.pivot.scale.y;
  if(o.onSteps&&!frame.reset&&!frame.preview&&cfg.footIK&&o.lastHipY!==undefined){
    const rate=frame.dt*(o.treads?1.96:1.32),expected=root+(o.joints.Hips.position.y-o.drop)*size;
    const delta=expected-clamp(expected,o.lastHipY-rate,o.lastHipY+rate);
    o.drop=clamp(o.drop+delta/size,-.038,.142);
  }
  o.joints.Hips.position.y-=o.drop;
  o.lastHipY=o.joints.Hips.position.y*size+root;
  for(const {a,s,m,goal,peel,hx,hz,level,weight,flat} of plans){
    a.hip.y-=o.drop;
    if(o.treads&&cfg.footIK){
      // On a real tread, a conventional radial reach clamp pulls the heel
      // backwards through the vertical riser. Keep X/Z, constrain Y first.
      const ySpan=Math.sqrt(Math.max(.012,(2*a.link-.0015)**2-(goal.x-a.hip.x)**2-(goal.z-a.hip.z)**2));
      goal.y=Math.max(goal.y,a.hip.y-ySpan);
    }
    const actual=cfg.footIK?solve(a,goal):a.ankle;
    const scale=o.pivot.scale.y;
    const w=actual.clone().multiplyScalar(scale).applyAxisAngle(up,o.pivot.rotation.y).add(o.pivot.position);
    w.x-=hx*peel*scale;w.z-=hz*peel*scale;
    const slip=flat&&m.last&&m.contact&&!frame.reset&&!frame.preview?Math.hypot(w.x-m.last.x,w.z-m.last.z):0;
    m.last=w;m.contact=flat;m.height=actual.y-level;
    feet[s]={contact:flat,lock:!!(m.fixed&&cfg.footIK),slip:round(slip),height:round((actual.y-level)*scale),
      x:round(actual.x),z:round(actual.z),weight:round(weight)};
  }
  return feet;
}
