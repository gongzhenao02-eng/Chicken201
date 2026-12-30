// Camera angles are local presentation state. Pond only sees the resulting
// world-space intent. Positive yaw places the camera east of its target.
const presets=[Math.PI/4,1.53,.79,.307,.255];
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(x,hi));
export class Orbit {
  inAB=false;
  yaw=0;goal=0;tilt=0;pitch=0;
  private following=false;
  private yawRate=0;private tiltRate=0;
  drag(dx:number,dy:number,width:number,height:number,view:number){
    this.following=true;
    this.goal=wrap(this.goal-Math.PI*dx/Math.max(1,Math.min(width,height*1.65)));
    if(this.inAB){this.pitch=clamp(this.pitch-dy*2.32/Math.max(1,height),-1.369,1.235);return;}
    const base=presets[view];
    this.pitch=clamp(this.pitch-dy*1.25/Math.max(1,height),(view===4?.075:.24)-base,(view===4?1.26:1.53)-base);
  }
  reset(){this.goal=this.pitch=0;this.following=false;this.yawRate=this.tiltRate=0;}
  // Exact critically damped response over one variable display step. A
  // single fast exponential amplifies quantized mouse events. Two coupled
  // stages keep their high-frequency noise out of the camera while closing
  // a deliberate turn faster. Never coast past a reversal or the tilt limit.
  private residual(delta:number,axis:'yawRate'|'tiltRate',dt:number,w:number,decay:number){
    if(Math.abs(delta)<.0002){this[axis]=0;return 0;}
    // Starting from zero can cost an entire display interval at ~45 Hz
    // and makes a short flick feel delayed on a high refresh screen.
    // Only on start or reversal, seed at most 1/4 of the speed bound.
    // Blend across 0.004 to 0.024 rad so tiny finger tremors keep their
    // original damping. Never inject extra speed during a steady drag.
    const speed=delta*(this[axis]*delta<=0
      ?w*.25*clamp((Math.abs(delta)-.004)*50,0,1)
      :Math.min(this[axis]/delta,w));
    const ramp=(w*delta-speed)*dt;
    const left=(delta+ramp)*decay;
    if(Math.abs(left)<.0002){this[axis]=0;return 0;}
    this[axis]=(speed+w*ramp)*decay;
    return left;
  }
  advance(dt:number,quiet:boolean){
    if(this.following&&!quiet){
      // A step applies the newest sample for the whole display interval.
      // Account for sample age without making a slow frame feel sticky.
      // A bounded 40% of the display step keeps drag response comparable
      // from 30 to 240 Hz, including uneven frame and pointer cadences.
      const w=2/(.0195+Math.min(.015,dt*.4)),decay=Math.exp(-w*dt);
      const x=this.residual(wrap(this.goal-this.yaw),'yawRate',dt,w,decay);
      const y=this.residual(this.pitch-this.tilt,'tiltRate',dt,w,decay);
      this.yaw=x?wrap(this.goal-x):this.goal;
      this.tilt=this.pitch-y;
      this.following=!!(x||y);
      return;
    }
    if(quiet){this.following=false;this.yawRate=this.tiltRate=0;}
    const weight=quiet?1:1-Math.exp(-32*dt);
    const d=wrap(this.goal-this.yaw);
    this.yaw=Math.abs(d)<.0002||quiet?this.goal:wrap(this.yaw+d*weight);
    this.tilt=Math.abs(this.pitch-this.tilt)<.0002||quiet?this.pitch:this.tilt+(this.pitch-this.tilt)*weight;
  }
  elevation(view:number){return clamp(presets[view]+this.tilt,view===4?.075:.24,view===4?1.26:1.53);}
  boom(s,wanted:number,angle:number,x=s.x,y=s.y){
    const step=s.data.meterScale*Math.cos(angle);
    const dx=step*Math.sin(this.yaw),dy=step*Math.cos(this.yaw);
    // A first hit used to snap by the 20 cm probe spacing plus the whole
    // 25 cm wall clearance. Sweep one interval past that clearance and
    // refine only the first hit. Keep instant contraction and the lens floor.
    const spacing=.2,clearance=.25,minimum=3.48;
    for(let d=.35;d<wanted+clearance+spacing;d+=spacing){
      if(s.clear(x+dx*d,y+dy*d))continue;
      if(d<=minimum+clearance)return minimum;
      let lo=d-spacing,hi=d;
      for(let i=0;i<7;i++){
        const mid=(lo+hi)*.5;
        if(s.clear(x+dx*mid,y+dy*mid))lo=mid;
        else hi=mid;
      }
      return Math.min(wanted,Math.max(minimum,hi-clearance));
    }
    return wanted;
  }
  intent(x:number,y:number){
    // Normalise before rotation: even a diagonal must fit the server's [-1,1] axes.
    const k=1/Math.max(1,Math.hypot(x,y)),c=Math.cos(this.yaw),s=Math.sin(this.yaw);
    return [clamp((c*x+s*y)*k,-1,1),clamp((c*y-s*x)*k,-1,1)];
  }
}

// Keep the first-person eye from tracking every small ridge of the
// surveyed stone relief. Integrate a linear ramp between ground samples
// instead of a frame-rate-dependent per-frame fraction. Only the ground
// term changes. Pointer, horizontal motion and jump height stay current.
export function terrainEye(){
  let before=0,offset=0,px=0,pz=0,valid=false;
  return (floor:number,x:number,z:number,dt:number,reset:boolean)=>{
    if(!valid||reset||dt<=0||dt>.12||Math.abs(floor-before)>1.5||
        (x-px)**2+(z-pz)**2>Math.max(4,(80*dt)**2))offset=0;
    else if(offset||floor!==before){
      const t=dt/.0375,gain=-Math.expm1(-t);
      offset=clamp(offset*(1-gain)+(before-floor)*gain/t,-.09,.09);
      if(Math.abs(offset)<.00001)offset=0;
    }
    before=floor;px=x;pz=z;valid=true;
    return floor+offset;
  };
}

// Presentation only. A valid pair always came from one completed local
// simulation step. Never interpolate across a correction, teleport, loading
// gate or a change of floor. No prediction is fed back into Motion or saves.
export class LocalPose {
  x=0;y=0;height=0;vertical=0;
  private scene='';
  private ax=0;private ay=0;private ah=0;private floor=0;private av=0;
  private bx=0;private by=0;private bh=0;
  private flight=null;private spiral=null;private base=0;
  // Visual state only. Steering, braking, jumps, input and the journal read
  // the authoritative motion. Reuse the two poses even at high refresh rates.
  private oldRide={mode:'',yaw:0,steer:0,distance:0,pedals:0,vx:0,vz:0};
  private wheel={mode:'',yaw:0,steer:0,distance:0,pedals:0,vx:0,vz:0,braking:false,boosting:false};
  ride:typeof this.wheel|null=null;
  reset(){this.scene='';this.ride=null;this.flight=this.spiral=null;}
  begin(s){
    const t=s.travel;
    this.scene=s.scene;this.ax=s.x;this.ay=s.y;
    this.ah=t.height;this.av=t.vertical;this.floor=t.floor;
    this.flight=s.atlas119?.flight;this.spiral=s.field111?.spiral;
    this.base=this.flight?(s.atlas119.current.level-this.flight.lo)*this.flight.H:this.spiral?.base??0;
    const r=s.ride120,a=this.oldRide;
    a.mode=r?.mounted?r.mode:'';
    if(a.mode){
      a.yaw=r.yaw;a.steer=r.steer;a.distance=r.distance;a.pedals=r.pedals;
      a.vx=t.vx;a.vz=t.vz;
    }
  }
  finish(s){this.bx=s.x;this.by=s.y;this.bh=s.travel.height;}
  sample(s,seconds:number){
    this.ride=null;
    const t=s.travel,m=s.data.motion;
    this.x=s.x;this.y=s.y;this.height=t.height;this.vertical=t.vertical;
    // Crossing the middle of a flight rebuilds the room and sets loopJump.
    // Rebase the earlier pose into the new storey. Only a short physical
    // step on the exact same link may survive the discontinuity guard.
    const stair=this.flight&&this.flight===s.atlas119?.flight;
    const spiral=this.spiral&&this.spiral===s.field111?.spiral;
    const offset=stair?this.base-(s.atlas119.current.level-this.flight.lo)*this.flight.H:
      spiral?this.base-this.spiral.base:0;
    const continuous=(stair||spiral)&&Math.abs(this.floor+offset-t.floor)<.35;
    if(this.scene!==s.scene||s.loopJump&&(!continuous||
       Math.hypot(s.x-this.ax,s.y-this.ay)>.14*s.data.meterScale)||s.ab?.snap||s.seatTarget||s.closeup||
       this.bx!==s.x||this.by!==s.y||this.bh!==t.height){
      this.reset();return;
    }
    const dx=this.ax-s.x,dy=this.ay-s.y,d2=dx*dx+dy*dy;
    // A sprinting board advances 135/60 map units per tick (>1 metre).
    // Derive its bound from the game's speed, with a rounding allowance.
    const limit=s.stroll?s.data.meterScale:Math.max(s.data.meterScale,m.run/m.hz+.00001);
    if(d2>limit*limit){this.reset();return;}
    const blend=clamp(1-seconds*m.hz,0,1);
    if(d2){
      const x=s.x+dx*blend,y=s.y+dy*blend;
      // A fast turn can span several collision substeps. A straight chord
      // must not put the visible actor in a blocked grid cell at a corner.
      // A stairwell is deliberately absent from the flat walk mask.
      // Re-check the same strip that accepted the step so a 120/240 Hz
      // renderer never inserts a false brake between two simulation ticks.
      if(stair&&continuous){
        const ground=s.atlas119.stairHeight(x,y);
        if(ground==null)return;
        this.height=ground+Math.max(0,t.height-t.floor+(this.ah-this.floor-t.height+t.floor)*blend);
      }else if(spiral&&continuous){
        // Consecutive samples belong to one constrained arc, even where
        // the horizontal floor underneath is closed.
        this.height=t.height+(this.ah+offset-t.height)*blend;
      }else if(!s.clear(x,y))return;
      this.x=x;this.y=y;
    }
    const r=s.ride120,a=this.oldRide;
    if(r?.mounted&&a.mode===r.mode&&r.distance>=a.distance){
      // ride120 integrates a continuous heading, not a wrapped angle.
      const yaw=r.yaw+(a.yaw-r.yaw)*blend;
      if(!r.fits(this.x,this.y,yaw)){
        this.x=s.x;this.y=s.y;
        return;
      }
      const out=this.wheel;
      out.mode=r.mode;out.braking=r.braking;out.boosting=r.boosting;
      out.yaw=yaw;out.steer=r.steer+(a.steer-r.steer)*blend;
      out.distance=r.distance+(a.distance-r.distance)*blend;
      out.pedals=r.pedals+(a.pedals-r.pedals)*blend;
      out.vx=t.vx+(a.vx-t.vx)*blend;out.vz=t.vz+(a.vz-t.vz)*blend;
      this.ride=out;
    }
    // In-place jumping has no horizontal velocity. Use the same phase for
    // the avatar, follow camera, streaks, cutaway and contact shadow.
    if((this.av||t.vertical)&&this.floor===t.floor){
      const floor=d2?t.platform(this.x,this.y,s.scene):t.floor;
      // Travel integrates constant gravity exactly. Evaluate that same arc
      // inside the completed step, including two equal heights at the apex.
      const g=t.config.gravity,dt=(1-blend)/m.hz,v=this.av||t.config.launch;
      if(Math.abs(v-g/m.hz-t.vertical)<1e-6||(this.av<0&&!t.vertical)){
        this.height=Math.max(floor,this.ah+(v-.5*g*dt)*dt);
        // Animation uses zero to mean grounded, even at the exact summit.
        this.vertical=this.height>floor?(v-g*dt)||Number.EPSILON:0;
      }
    }
  }
}

export function stick(x:number,y:number,wasRunning=false){
  const r=Math.hypot(x,y);
  if(r<=.14)return {x:0,y:0,run:false};
  const gain=Math.min(1,(r-.14)/.53)/r;
  // Require a deliberate pull inwards to drop out of a sprint.
  return {x:x*gain,y:y*gain,run:r>=(wasRunning ? .90 : 1.05)};
}

export function controls(canvas,field,s,j,enabled,zoom,center){
  const orbit=new Orbit(),pad=document.getElementById('pad')!;
  const compass=document.createElement('button');
  compass.id='compass';compass.type='button';compass.setAttribute('aria-keyshortcuts','Home');
  compass.innerHTML='<span aria-hidden="true">N</span>';
  compass.onclick=()=>{reset();canvas.focus({preventScroll:true});};
  field.append(compass);
  const pointers=new Map<number,{x:number,y:number,started:boolean}>();
  let owner=-1,centerX=0,centerY=0,radius=1,axis=stick(0,0);
  const quiet=matchMedia('(prefers-reduced-motion: reduce)');
  const release=(node,id)=>{if(node.hasPointerCapture(id))node.releasePointerCapture(id);};
  function stopStick(){
    const id=owner;owner=-1;axis=stick(0,0);
    if(id!==-1)release(pad,id);
    pad.style.removeProperty('--knob');pad.classList.remove('running');
  }
  function clear(){
    for(const id of pointers.keys())release(canvas,id);
    pointers.clear();stopStick();canvas.classList.remove('looking');
  }
  function reset(){clear();orbit.reset();center();j.zoom=1;}
  function moveStick(e){
    const x=(e.clientX-centerX)/radius,y=(e.clientY-centerY)/radius;
    const scale=radius*.76/Math.max(1,Math.hypot(x,y));
    axis=stick(x,y,axis.run);
    pad.style.setProperty('--knob','translate('+x*scale+'px,'+y*scale+'px)');
    pad.classList.toggle('running',axis.run);
  }
  pad.onpointerdown=e=>{
    if(!enabled()||owner!==-1||e.button!==0)return;
    const box=pad.getBoundingClientRect();
    centerX=box.left+box.width/2;centerY=box.top+box.height/2;radius=box.width*.44;
    owner=e.pointerId;pad.setPointerCapture(owner);moveStick(e);e.preventDefault();
  };
  pad.onpointermove=e=>{if(e.pointerId===owner)moveStick(e);};
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===owner)stopStick();};
  canvas.onwheel=e=>{if(enabled()){e.preventDefault();zoom(Math.exp(-e.deltaY*.001),e.clientX,e.clientY);}};
  canvas.onpointerdown=e=>{
    if(!enabled()||e.button!==0||pointers.size>=2)return;
    canvas.focus({preventScroll:true});
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,started:false});
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(!pointers.delete(e.pointerId))return;
    for(const p of pointers.values())p.started=false;
    if(!pointers.size)canvas.classList.remove('looking');
  };
  canvas.onpointermove=e=>{
    const p=pointers.get(e.pointerId);
    if(!p||!enabled())return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(pointers.size===2){
      const other=[...pointers.values()].find(v=>v!==p)!;
      const old=Math.hypot(other.x-p.x,other.y-p.y),now=Math.hypot(other.x-e.clientX,other.y-e.clientY);
      if(old>4&&now>4)zoom(now/old,(other.x+e.clientX)/2,(other.y+e.clientY)/2);
    }else{
      if(!p.started&&dx*dx+dy*dy<(e.pointerType==='touch'?25:9))return;
      p.started=true;canvas.classList.add('looking');
      if(s.closeup)s.portraitYaw+=dx*.012;
      else orbit.drag(dx,dy,canvas.clientWidth,canvas.clientHeight,j.view);
    }
    p.x=e.clientX;p.y=e.clientY;
  };
  let lastLang='',lastYaw=NaN;
  function update(dt,visible){
    if(!visible&&owner!==-1)stopStick();
    if(enabled()&&!s.closeup)orbit.advance(dt,j.quiet||quiet.matches);
    compass.hidden=s.closeup;
    pad.hidden=!visible;
    if(j.lang!==lastLang){
      lastLang=j.lang;
      compass.title=j.lang==='zh'?'拖动画面转向 · 点此朝北复位 (Home)':'Drag to look around · Reset north (Home)';
      compass.setAttribute('aria-label',compass.title);
      pad.setAttribute('aria-label',j.lang==='zh'?'拖动移动，推到底奔跑':'Drag to move, push to the edge to run');
    }
    if(lastYaw!==orbit.yaw){
      lastYaw=orbit.yaw;
      (compass.firstElementChild as HTMLElement).style.transform='rotate('+lastYaw+'rad)';
    }
    return axis;
  }
  return {orbit,update,clear,reset};
}
