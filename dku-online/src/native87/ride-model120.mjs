// All joints and components are in the student's bind space (+Z forward).
// Batch a complete rigid part on first use, with one shared colour shader.
const pi=Math.PI,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const steel=0xb6cacc,rubber=0x162334,navy=0x204061,ivory=0xfff0c5,
  teal=0x0ab5ac,orange=0xff7931,gold=0xf9b03a,red=0xff4036;
const frames={
  bike:{rear:-.44,front:.62,radius:.327,bars:.477,grip:1.097},
  scooter:{rear:-.43,front:.47,radius:.122,bars:.411,grip:1.092}
};
function assemble(T,material,kind){
  const bike=kind==='bike',spec=frames[kind],{rear,front,radius:r,bars,grip}=spec;
  const root=new T.Group(),fork=new T.Group(),V=T.Vector3;
  root.name=kind==='bike'?'Campus bicycle':'Campus scooter';
  root.add(fork);fork.position.z=front;
  const xyz=[],rgb=[],normals=[],indices=[],geometries=new Set();
  const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,8);
  function piece(g,c){
    const start=xyz.length/3,col=new T.Color(c);
    const {position,normal}=g.attributes;
    for(let i=0;i<position.count;i++){
      xyz.push(position.getX(i),position.getY(i),position.getZ(i));
      normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
      rgb.push(col.r,col.g,col.b);
    }
    for(const n of g.index.array)indices.push(start+n);
    g.dispose();
  }
  function box(x,y,z,w,h,d,c){
    piece(cube.clone().scale(w,h,d).translate(x,y,z),c);
  }
  function rod(x,y,z,a,b,d,radius,c){
    const dir=new V(a-x,b-y,d-z);
    const g=tube.clone().scale(radius,dir.length(),radius);
    const q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),dir.normalize());
    piece(g.applyQuaternion(q).translate((x+a)/2,(y+b)/2,(z+d)/2),c);
  }
  function batch(parent,name){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    g.setIndex(indices);g.computeBoundingSphere();geometries.add(g);
    xyz.length=rgb.length=normals.length=indices.length=0;
    const mesh=new T.Mesh(g,material);
    mesh.name=name;mesh.layers.enable(1);parent.add(mesh);
    return mesh;
  }

  const width=bike?.023:.032;
  piece(new T.TorusGeometry(r-width,width,8,28).rotateY(pi/2),rubber);
  piece(new T.TorusGeometry(r-2*width,.009,5,28).rotateY(pi/2),bike?ivory:orange);
  rod(-.052,0,0,.052,0,0,bike?.033:.065,navy);
  const spokes=bike?12:5;
  for(let i=0;i<spokes;i++){
    const a=i*2*pi/spokes,y=Math.cos(a),z=Math.sin(a);
    rod(i%2?.026:-.026,0,0,0,y*(r-2*width),z*(r-2*width),bike?.0038:.011,steel);
    if(bike&&i%6===0)box(0,y*.22,z*.22,.023,.076,.025,gold);
  }
  const back=batch(root,'Driven wheel'),wheel=back.clone();
  wheel.name='Steering wheel';fork.add(wheel);
  back.position.set(0,r,rear);wheel.position.y=r;
  let crank;
  if(bike){
    // Chain wheel and crank arms share the same angle as the leg solver.
    rod(-.037,0,0,.037,0,0,.055,steel);
    for(const sign of [-1,1]){
      rod(sign*.049,0,0,sign*.049,sign*.156,0,.017,navy);
      rod(sign*.042,sign*.156,0,sign*.158,sign*.156,0,.017,rubber);
    }
    crank=batch(root,'Pedals');crank.position.set(0,.303,.135);
    for(const sign of [-1,1]){
      rod(sign*.042,r,rear,sign*.04,.303,.135,.015,teal);
      rod(sign*.042,r,rear,sign*.023,.796,.023,.014,teal);
      rod(sign*.067,.714,rear-.085,sign*.05,r,rear,.011,steel);
    }
    rod(.046,r+.026,rear,.046,.367,.135,.007,rubber);
    rod(.046,r-.026,rear,.046,.241,.135,.007,rubber);
    rod(0,.303,.135,0,.803,.022,.03,teal);
    rod(0,.339,.126,0,.661,.527,.033,teal);
    rod(0,.585,.076,0,.826,.516,.022,teal);
    rod(0,.738,.353,0,.805,.48,.023,ivory);
    rod(0,.803,.022,0,.925,-.008,.022,steel);
    box(0,.902,-.04,.181,.054,.19,navy);
    box(0,.9,.074,.085,.044,.092,navy);
    box(0,.712,rear,.155,.027,.375,steel);
    box(0,.697,rear-.185,.111,.042,.024,red);
  }else{
    // Low standing deck, grippy centre strip, kick tail and folding hinge.
    box(0,.08,-.012,.264,.074,.719,orange);
    box(0,.119,-.012,.259,.012,.698,navy);
    for(const sign of [-1,1]){
      rod(sign*.066,r,rear,sign*.066,.08,-.285,.026,steel);
      box(sign*.104,.126,-.012,.009,.004,.645,steel);
      box(sign*.134,.087,-.012,.006,.014,.52,ivory);
    }
    box(0,.267,rear,.095,.031,.137,navy);
    box(0,.262,rear-.073,.079,.023,.013,red);
    rod(0,.086,.294,0,.324,.45,.049,orange);
    rod(-.062,.282,.419,.062,.282,.419,.05,steel);
  }
  batch(root,'Frame');
  const offset=bars-front;
  for(const sign of [-1,1]){
    rod(sign*.056,r,0,sign*.031,bike?.677:.311,offset*.57,.021,bike?steel:navy);
    const x=sign*.22;
    rod(x-sign*.079,grip,offset,x+sign*.063,grip,offset,.023,rubber);
    rod(x-sign*.072,grip-.017,offset+.025,x+sign*.038,grip-.032,offset+.054,.006,steel);
  }
  rod(0,bike?.663:.272,offset*.57,0,grip,offset,.031,bike?teal:orange);
  rod(-.245,grip,offset,.245,grip,offset,.013,steel);
  box(0,grip,offset,.093,.065,.067,navy);
  box(0,grip+.034,offset,.071,.005,.046,0x76e3da);
  box(0,grip-.075,offset+.025,.086,.058,.059,navy);
  box(0,grip-.075,offset+.057,.065,.044,.008,ivory);
  if(bike){
    // Open wire basket, with a pair of pale book spines visible through it.
    box(0,.726,.11,.351,.036,.23,navy);
    for(const y of [.796,.914]){
      for(const z of [-.005,.226])box(0,y,z,.36,.012,.012,navy);
      for(const x of [-.174,.174])box(x,y,.11,.012,.012,.235,navy);
    }
    for(const x of [-.174,-.089,0,.089,.174])for(const z of [-.005,.226])box(x,.823,z,.009,.194,.009,navy);
    box(-.017,.764,.112,.234,.044,.163,ivory);
    box(-.017,.782,.112,.243,.009,.172,gold);
    box(.014,.811,.116,.26,.046,.142,0x658ac4);
  }
  batch(fork,'Fork and handlebar');
  cube.dispose();tube.dispose();
  const sideAxis=new V(1,0,0),up=new V(0,1,0),rotation=new T.Quaternion();
  return {spec,root,fork,crank,back,wheel,sideAxis,up,rotation,dispose(){
    root.removeFromParent();
    for(const g of geometries)g.dispose();
  }};
}

// Two-link sagittal IK. The wrist follows the turning grip and the shoe sole
// meets the rotating pedal. Recompute for the active leg length and torso.
function rider(o,ride,model,quiet){
  const b=o.joints,c=model.spec,bike=!!model.crank;
  const turn=ride.steer,travel=ride.distance/o.pivot.scale.y;
  const angle=ride.pedals/(o.pivot.scale.y*.73);
  model.fork.rotation.y=turn;
  model.back.rotation.x=model.wheel.rotation.x=travel/c.radius;
  if(bike)model.crank.rotation.x=angle;
  const legs=o.profile?.legs||1,leg=.418*legs;
  const hipY=bike?.989:.995+.836*(legs-1);
  const bend=(bike?.279:.122)+(ride.braking?.061:ride.boosting?.032:0);
  const pitch=bend+(bike?.112:.071);
  b.Hips.position.set(0,hipY,0);b.Hips.quaternion.identity();
  b.Spine.rotation.set(bend,0,0);b.Chest.rotation.set(pitch-bend,0,0);
  b.Neck.rotation.set(-pitch*.48,0,0);
  b.Head.rotation.set(-pitch*.41,quiet?0:turn*.76,0);
  b.Board.scale.setScalar(.0001);b.Device.scale.setScalar(.0001);
  for(const side of ['L','R']){
    const sign=side==='L'?1:-1;
    const ankleHeight=bike?.303+sign*.156*Math.cos(angle)+.098:.207;
    const ankleZ=bike?.135+sign*.156*Math.sin(angle)-.06:sign*.155-.06;
    const down=hipY-ankleHeight;
    const knee=Math.acos(clamp(Math.hypot(ankleZ,down)/(2*leg),0,1));
    const thigh=-Math.atan2(ankleZ,down)-knee;
    b['Thigh'+side].rotation.set(thigh,0,0);
    b['Shin'+side].rotation.set(2*knee,0,0);
    b['Ankle'+side].rotation.set(-thigh-2*knee,0,0);
    b['Toe'+side].rotation.set(0,0,0);

    const shoulder=b['Shoulder'+side],arm=b['Arm'+side];
    shoulder.rotation.set(0,0,0);shoulder.position.copy(o.rest[shoulder.name]);
    const wristX=sign*.217*Math.cos(turn)+(c.bars-c.front)*Math.sin(turn);
    const wristY=c.grip+.035;
    const wristZ=c.front+(c.bars-c.front)*Math.cos(turn)-sign*.217*Math.sin(turn)-.044;
    const drop=hipY+.147+.187*Math.cos(bend)+.113*Math.cos(pitch)-wristY;
    const dx=wristX-arm.position.x-shoulder.position.x;
    const dz=wristZ-.187*Math.sin(bend)-.113*Math.sin(pitch);
    const reach=Math.sqrt(Math.max(.0001,dx*dx+dz*dz-.035*.035));
    const swivel=Math.atan2(dx,dz)-Math.atan2(sign*.035,reach);
    const upper=.265,lower=Math.hypot(.233,.025),d=clamp(Math.hypot(drop,reach),.06,upper+lower-.001);
    const axis=Math.atan2(reach,drop);
    const alpha=axis-Math.acos(clamp((d*d+upper*upper-lower*lower)/(2*d*upper),-1,1));
    const beta=axis+Math.acos(clamp((d*d+lower*lower-upper*upper)/(2*d*lower),-1,1)) - Math.atan2(.025,.233);
    arm.quaternion.setFromAxisAngle(model.sideAxis,-pitch)
      .multiply(model.rotation.setFromAxisAngle(model.up,swivel))
      .multiply(model.rotation.setFromAxisAngle(model.sideAxis,-alpha));
    b['Forearm'+side].rotation.set(alpha-beta,0,0);
    b['Hand'+side].rotation.set(beta-.48,turn,0);
    if(o.enhanced)for(const digit of ['Index','Middle','Ring','Pinky'])for(let i=1;i<=3;i++){
      const joint=b[digit+i+side];if(joint)joint.rotation.z=-sign*(i===2?1.06:.68);
    }
  }
}

export function rideVisuals120(T,material,ground){
  const cache=new Map();
  let active=null;
  return {
    update(o,ride,quiet=false){
      if(active&&(!ride||active!==cache.get(ride.mode)||active.root.parent!==o.pivot)){
        active.root.removeFromParent();active=null;
      }
      if(!ride)return;
      if(!active){
        if(!cache.has(ride.mode))cache.set(ride.mode,assemble(T,material,ride.mode));
        active=cache.get(ride.mode);o.pivot.add(active.root);
      }
      const pivot=o.pivot,{x,z}=pivot.position,{front,rear}=active.spec;
      const size=pivot.scale.y,u=Math.sin(ride.yaw)*size,v=Math.cos(ride.yaw)*size;
      const a=ground(x+u*rear,z+v*rear),b=ground(x+u*front,z+v*front);
      const pitch=clamp(-Math.atan2(b-a,(front-rear)*size),-.25,.25);
      const lean=quiet?0:-ride.steer*clamp(o.speed*.1,0,.64);
      pivot.rotation.set(pitch,ride.yaw,lean,'YXZ');
      pivot.position.y=(a*front-b*rear)/(front-rear);
      o.spot.scale.set(.58,1.53,1);
      for(const shoe of o.shoes||[])shoe.visible=false;
      rider(o,ride,active,quiet);
      return active;
    },
    dispose(){for(const item of cache.values())item.dispose();cache.clear();active=null;}
  };
}
