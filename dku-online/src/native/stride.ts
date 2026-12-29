// Gait uses post-collision distance. Translation belongs exclusively to Motion.
export const wrap=(x:number)=>Math.atan2(Math.sin(x),Math.cos(x));
export function sample(clip,p:number){
  const frame=Math.min(1,Math.max(0,p))*clip.frames,i=Math.min(clip.frames-1,Math.floor(frame)),f=frame-i;
  const result={};
  for(const [k,arr] of Object.entries(clip.keys)){
    const a=arr[i],b=arr[i+1];result[k]=a.map((x,n)=>x+(b[n]-x)*f);
  }
  return result;
}
export class Stride{
  phase=0;yaw=0;clock=0;elapsed=0;time=0;requested='';playing='idle';demo='';contacts=0;resting=false;wasMoving=false;
  spec:any;
  constructor(spec:any){this.spec=spec;}
  play(k:string){this.requested=k;this.time=0;}
  tick(dx:number,dz:number,dt:number,wants:boolean,seat:boolean,s,avatar:string,focus:string,quiet:boolean,step=(side)=>{}){
    const distance=Math.hypot(dx,dz),clips=this.spec.clips;
    this.clock+=dt;
    let name='idle';
    if(seat!==this.resting){this.play(seat?'sitDown':'standUp');this.resting=seat;}
    if(distance>1e-6&&!(seat&&s.seatTarget)){
      const angle=wrap(Math.atan2(dx,dz)-this.yaw),abs=Math.abs(angle);
      if(abs>.65&&!/^(left|right)/.test(this.requested))this.play((angle>0?'right':'left')+(abs>2.35?'180':abs>1.16?'90':'45'));
      const foot=s.ride120?.onFoot;
      // Close large changes of direction promptly, easing into the last few
      // degrees. Ignore tiny residual lateral speeds during acceleration.
      const turn=foot?Math.min(abs*(1-Math.exp(-dt*28)),18.5*dt):dt*(abs>2.35?9:15);
      this.yaw+=Math.sign(angle)*Math.min(abs,turn);
      const diagonal=foot?Math.min(Math.abs(dx),Math.abs(dz))>.28*distance:Math.abs(dx*dz)>1e-6;
      name=s.stroll?(s.running?'run':diagonal?'diagonal':'walk'):(s.running?'skate':'glide');
      if(s.stroll&&!s.running&&Math.abs(s.grade)>.025)name=Math.abs(s.grade)>.115?'stairs':'slope';
      const cfg=this.profile;
      if(cfg&&!this.wasMoving&&s.stroll)this.phase=this.phase<.5?.194:.694;
      if(cfg&&this.wasMoving&&s.stroll&&['run','walk','diagonal','slope','stairs'].includes(this.playing)){
        // Match the distance already covered by the support foot when changing
        // gait. Otherwise a run contact can overextend into a full walk stance.
        const side=this.phase>=.5?.5:0,q=this.phase-side;
        const ratio=clips.run.stride*cfg.runStride/(clips.walk.stride*cfg.stride);
        const split=Math.min(.38,.223*ratio);
        if(this.playing==='run'&&name!=='run')
          this.phase=side+(q<.223?q*split/.223:split+(q-.223)*(.5-split)/.277);
        else if(this.playing!=='run'&&name==='run')
          this.phase=side+(q<split?q*.223/split:.223+(q-split)*.277/(.5-split));
      }
      const a=this.phase;
      const size=cfg?cfg.height*cfg.legs*(name==='run'?cfg.runStride:cfg.stride):1;
      const metres=this.treadSize&&name==='stairs'?4*this.treadSize:clips[name].stride*(this.spec.people[avatar]?.heightScale??1)*size;
      this.phase=(a+(s.stroll?distance/metres:dt/clips[name].seconds))%1;
      if(s.stroll)for(const [side,k] of clips[name].events){
        if((a<k&&this.phase>=k)||(this.phase<a&&(k>a||k<=this.phase))){this.contacts++;step(side);}
      }
      if(!/^(left|right|door)/.test(this.requested)||this.advanced&&this.requested==='door')this.requested='';
    }else if(wants&&dt>0&&this.advanced&&this.playing==='stairs'&&s.travel?.land&&this.wasMoving){
      // A descending physics step occasionally spends one tick at the edge.
      // Keep the same leg in support until the lower tread accepts the step.
      this.elapsed+=dt;
      return {name:'stairs',p:this.phase};
    }else if(wants&&dt>0){name='blocked';this.requested='';}
    else if(seat)name=this.advanced?.[s.seatTarget?.pose]?.group==='seat'?s.seatTarget.pose:'seated';
    else if(this.spec.people[focus])name='listen';
    else if(this.wasMoving&&(!this.requested||s.ride120?.onFoot&&/^(left|right)/.test(this.requested)))this.play('brake');
    if(this.requested){
      this.time+=dt;
      const request=this.advanced?.[this.requested]||clips[this.requested];
      if(!request||this.time>=request.seconds)this.requested='';
      else if(distance===0||this.requested==='door'||seat&&s.seatTarget&&this.requested==='sitDown')name=this.requested;
    }
    if(name==='idle'&&!quiet&&this.clock%14>11.55)name=({'01-qinghe':'strap','03-zhenshu':'page','05-linyue':'glasses'})[avatar]||name;
    if(this.demo&&(clips[this.demo]||this.advanced?.[this.demo]))name=this.demo;
    if(this.playing!==name)this.elapsed=0;
    this.elapsed+=dt;
    const clip=this.advanced?.[name]||clips[name];
    let p=(this.elapsed/clip.seconds)%1;
    if(!this.demo&&['run','walk','diagonal','slope','stairs','skate','glide'].includes(name))p=this.phase;
    if(this.requested===name)p=this.time/clip.seconds;
    this.playing=name;this.wasMoving=distance>1e-6;
    return {name,p};
  }
}
