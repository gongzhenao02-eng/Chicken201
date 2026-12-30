// 60 Hz, in metres. One network frame replays three of these same steps.
// Only input bits cross the wire. Resolve collisions through Motion's substeps.
export const JUMP=1,DASH=2,HALT=4;
export class Travel {
  sportsPlatform?:(x:number,y:number,scene:string)=>number|null;
  publicPlatform?:(x:number,y:number,scene:string)=>number|null;
  localPlatform?:(x:number,y:number,scene:string)=>number|null;
  vx=0;vz=0;height=0;vertical=0;dash=0;cooldown=0;land=0;buffer=0;floor=0;
  queued=0;config:any;scale:number;origin:any;
  constructor(data){
    this.config=data.travel;this.scale=data.meterScale;this.origin=data.spawn;
  }
  restore(a=[0,0,0,0,0,0,0,0,0]){
    [this.vx,this.vz,this.height,this.vertical,this.dash,this.cooldown,this.land,this.buffer,this.floor]=a;
  }
  request(bit:number){this.queued|=bit;}
  take(){const bits=this.queued;this.queued=0;return bits;}
  stop(){
    this.queued=this.buffer=this.vx=this.vz=this.dash=0;
  }
  reset(){this.stop();this.restore();}
  get moving(){return !!(this.vx||this.vz);}
  platform(x:number,y:number,scene:string){
    if(scene!=='campus')return this.publicPlatform?.(x,y,scene)??this.sportsPlatform?.(x,y,scene)??this.localPlatform?.(x,y,scene)??0;
    const a=(x-this.origin.x)/this.scale,b=(y-this.origin.y)/this.scale;
    if(a>0||a< -5||b>0||b< -12)return 0;
    let top=0;
    for(const [u,v,w,d,h] of this.config.platforms)if(Math.abs(a-u)<=w/2&&Math.abs(b-v)<=d/2)top=Math.max(top,h);
    return top;
  }
  canStep(x:number,y:number,scene:string){
    return this.platform(x,y,scene)<=this.height+(this.vertical===0?this.config.step:.001);
  }
  step(s,x:number,z:number,run:boolean,bits:number,stroll:boolean,network=false){
    const c=this.config,hz=s.data.motion.hz;
    if(bits&HALT){this.stop();x=z=bits=0;}
    if(this.cooldown>0)this.cooldown--;
    if(this.land>0)this.land--;
    if(bits&JUMP)this.buffer=c.jumpBuffer;
    const grounded=this.vertical===0;
    if(grounded&&this.buffer){
      this.vertical=c.launch;this.land=this.buffer=0;
    }else if(this.buffer)this.buffer--;
    const len=Math.hypot(x,z);
    const board=!network&&!stroll&&s.ride120?.localBoard;
    if(board)s.ride120.driveBoard(x,z,run,bits);
    else if((bits&DASH)&&!this.cooldown&&len>0){
      const burst=s.ab?.active()?6.1:stroll?c.dashSpeed:s.data.motion.run/this.scale;
      this.dash=c.dashTicks;this.cooldown=c.cooldown;
      this.vx=x*burst/len;this.vz=z*burst/len;
    }
    // Keep Pond frame replay, authored tours and timed laps on their
    // original rules. Only local roaming uses the display/menu SI table.
    const foot=stroll&&!network&&s.ride120?.onFoot,walk=foot&&s.ride120.walkSpec;
    if(!board&&!this.dash){
      // Release a burst at running speed. Switching travel modes cannot
      // carry a board's velocity into the walking controller.
      const indoors=s.ab?.active();
      const cap=foot?(s.scene==='campus'?walk.fast:3.68):s.data.cast.gaits.run,current=Math.hypot(this.vx,this.vz);
      if(stroll&&current>cap){this.vx*=cap/current;this.vz*=cap/current;}
      const pace=run?'run':'walk';
      const base=indoors?(stroll?(run?3.68:1.86):(run?5:3.54)):stroll?s.data.cast.gaits[pace]:s.data.motion[pace]/this.scale;
      const speed=(foot?(run?cap:walk.pace):base)/Math.max(1,len);
      const dx=x*speed-this.vx,dz=z*speed-this.vz;
      const reverse=this.vx*x+this.vz*z<0;
      const rate=!grounded?c.airControl:foot?(!len?walk.drag:reverse?walk.brake:walk.accel):!len?c.stop:reverse?c.turn:c.accel;
      const weight=stroll?Math.min(1,rate/hz/Math.max(1e-9,Math.hypot(dx,dz))):1;
      this.vx+=dx*weight;this.vz+=dz*weight;
    }
    if(this.vertical!==0){
      this.height+=(this.vertical-.5*c.gravity/hz)/hz;
      this.vertical-=c.gravity/hz;
    }
    const oldX=s.x,oldY=s.y,speed=Math.hypot(this.vx,this.vz);
    // A little hysteresis keeps the support foot through a change of speed.
    const fast=foot?speed>(s.running?2.18:2.54):run;
    const event=speed?s.step(this.vx/speed,this.vz/speed,fast||this.dash>0,speed*this.scale,network):'';
    if(foot&&!speed)s.running=false;
    if(event){this.reset();return event;}
    if(this.dash)this.dash--;
    // Local doorway guidance spends forward speed on sideways movement.
    if(!s.slidingAtDoor){
      if(Math.abs(s.x-oldX)<1e-9)this.vx=0;
      if(Math.abs(s.y-oldY)<1e-9)this.vz=0;
    }
    if(!this.moving)this.dash=0;
    this.floor=this.platform(s.x,s.y,s.scene);
    // Reprojecting a stair tread through grid coordinates can differ by
    // a few ULPs. Keep a supported stride instead of scheduling a fall.
    if(this.height<=this.floor||!network&&s.atlas119?.flight&&!this.vertical&&this.height-this.floor<1e-6){
      if(this.vertical< -2.2)this.land=c.landTicks;
      this.height=this.floor;this.vertical=0;
    }else if(!this.vertical)this.vertical=-c.gravity/hz;
    return '';
  }
}

// Additional skeletal layers are sampled on top of the distance-matched gait.
export function overlay(keys,clips,t,c,sample,board=false){
  let pose='',p=0,weight=0;
  if(t.vertical){
    pose='jump';p=Math.max(0,Math.min(1,(1-t.vertical/c.launch)*.5));
    weight=Math.min(1,(p+.04)*8,Math.max(.4,(1-p)*8));
  }else if(t.land){
    pose='land';p=1-t.land/c.landTicks;weight=Math.sin(p*Math.PI);
  }else if(t.dash){
    pose='dash';p=1-t.dash/c.dashTicks;weight=Math.min(1,Math.sin(p*Math.PI)*1.55);
  }
  if(!pose)return;
  for(const [bone,target] of Object.entries(sample(clips[pose],p))){
    if(board&&/^(Thigh|Shin|Ankle|Hips)/.test(bone))continue;
    const prev=keys[bone]||[0,0,0];
    keys[bone]=prev.map((v,i)=>v+(target[i]-v)*weight);
  }
}
