import {courts} from './courts122.mjs';
import {Travel} from './travel.mjs';
type Point={x:number,y:number};
type Door={id:string,active:boolean,dx:number,dy:number,trigger:Point,sill?:Point,width:number,inside:Point,outside:Point,scene:string};
type SideExit=Point & {id:string,letter?:string,nx:number,nz:number,half:number,point:Point};
type Data={commons55?:{clubs:(Point & {id:string})[],passages:SideExit[],temporary?:number[][]},anchor:number[],meterScale:number,bounds:number[],spawn:Point,scenes:Record<string,{w:number,h:number,doors:string[]}>,doors:Door[],motion:Record<string,number>,portal:number[],targets:Record<string,Point & {id:string,scene:string,kind:string}>,moments:Record<string,Point & {id:string,scene:string,radius:number}>};
const emptyDoors:string[]=[];
export class Motion {
  slidingAtDoor=false;
  returnVia:SideExit|null=null;
  private passages:SideExit[]=[];
  registerCourts(fronts){
    this.passages=[...(this.data.commons55?.passages??[])];
    for(const bay of courts(this.data)){
      const id=fronts[bay.letter]?.id;
      if(id)this.passages.push({...bay,id});
    }
  }
  private acceptsReturn(id:string){
    return this.last===id&&(this.doors[id]?.scene===this.scene||this.dorm?.matches(this.scene,id)||this.gallery?.active()&&this.gallery.door===id);
  }
  // Recheck the exit at the moment of use, in case a local overlay changed.
  landing(d:Door,via:SideExit|null=this.returnVia){
    const side=via?.id===d.id&&this.clear(via.point.x,via.point.y,'campus')?via:null;
    const point=side?.point??d.outside,nx=side?.nx??d.dx,nz=side?.nz??d.dy;
    // A narrow lane, railing or water may be directly across from a door.
    // Only adjust the solo exit heading. Keep the point, entry plane and
    // network prediction unchanged. Prefer an open, full-width tangent.
    if(this.terrain){
      const k=this.data.meterScale;
      const open=(dx:number,dz:number,steps:number)=>{
        for(let i=1;i<=steps;i++){
          const x=point.x+dx*i*.16*k,y=point.y+dz*i*.16*k;
          if(!this.clear(x,y,'campus')||!this.clear(x-dz*.18*k,y+dx*.18*k,'campus')||
             !this.clear(x+dz*.18*k,y-dx*.18*k,'campus'))return false;
        }
        return true;
      };
      if(!open(nx,nz,16)){
        if(open(nz,-nx,32))return {point,nx:nz,nz:-nx};
        if(open(-nz,nx,32))return {point,nx:-nz,nz:nx};
      }
    }
    return {point,nx,nz};
  }
  // Store identifiers, never Door objects. The AB overlay can swap its two
  // entries at runtime and Pond restores the original single-storey ones.
  private approachCells=new Map<number,string[]>();
  private checkpoints:Point[]=[];
  rememberGround(){
    if(this.scene!=='campus'||this.travel.vertical||this.travel.height>.15)return;
    const last=this.checkpoints.at(-1);
    if(last&&(last.x-this.x)**2+(last.y-this.y)**2<9)return;
    // A clear shoulder in all directions, outside any door recess.
    if(this.doorHint()||!this.clear(this.x,this.y)||!this.clear(this.x-1,this.y)||!this.clear(this.x+1,this.y)||
        !this.clear(this.x,this.y+1)||!this.clear(this.x,this.y-1))return;
    this.checkpoints.push({x:this.x,y:this.y});
    if(this.checkpoints.length>10)this.checkpoints.shift();
  }
  forgetGround(){this.checkpoints.length=0;}
  // Restoring a recovered journal faces the doorway. A normal exit or a
  // manual return to this exact mat keeps facing back out into the court.
  porchHeading(){
    if(this.scene!=='campus')return;
    const p=this.passages.find(p=>Math.hypot(p.point.x-this.x,p.point.y-this.y)<.002);
    if(p?.letter&&this.last!==p.id)return Math.atan2(p.nx,p.nz);
    const d=this.doors[this.last];
    if(d&&(p?.id===d.id||Math.hypot(d.outside.x-this.x,d.outside.y-this.y)<.002)){
      const {nx,nz}=this.landing(d,p??null);
      return Math.atan2(-nx,-nz);
    }
  }
  safeReturn(){
    const d=this.doors[this.last];
    const door=d&&this.scene!=='campus'&&this.acceptsReturn(this.last)?this.landing(d):null;
    if(door&&this.clear(door.point.x,door.point.y,'campus'))return {point:door.point,id:d.id,yaw:Math.atan2(-door.nx,-door.nz)};
    for(let i=this.checkpoints.length-1;i>=0;i--){
      const point=this.checkpoints[i];
      if(this.clear(point.x,point.y,'campus')&&(this.scene!=='campus'||(point.x-this.x)**2+(point.y-this.y)**2>4))
        return {point,id:'',yaw:0};
    }
    // A fresh session has no previous footsteps. Find a nearby public apron.
    if(this.scene==='campus'){
      const local=this.passages.find(p=>p.letter&&Math.hypot(p.x-this.x,p.y-this.y)<12*this.data.meterScale);
      if(local&&this.clear(local.point.x,local.point.y,'campus'))
        return {point:local.point,id:local.id,yaw:Math.atan2(-local.nx,-local.nz)};
      for(let r=3;r<=16;r++)for(let i=0;i<24;i++){
        const x=this.x+r*Math.sin(i*Math.PI/12),y=this.y+r*Math.cos(i*Math.PI/12);
        if(this.clear(x,y)&&this.clear(x+1,y)&&this.clear(x-1,y)&&this.clear(x,y-1)&&this.clear(x,y+1))
          return {point:{x,y},id:'',yaw:0};
      }
    }
    return {point:this.data.spawn,id:'',yaw:0};
  }
  private static cell(x:number,y:number){return Math.floor(x/20)+65536*Math.floor(y/20);}
  private nearbyDoors(){
    return this.scene==='campus'?(this.approachCells.get(Motion.cell(this.x,this.y))??emptyDoors):this.data.scenes[this.scene]?.doors??emptyDoors;
  }
  ab?:ReturnType<typeof import('./ab/building.mjs').installAB>;
  dorm?:ReturnType<typeof import('../native87/residences101.mjs').installResidences>;
  inCampus120?:(x:number,y:number)=>boolean;
  // The invitation server uses the original campus grid. Meeting rooms use
  // the Web pack's base grid, while solo exploration uses the terrain overlay.
  roomGrid?:Uint8Array;
  roomDoors?:Record<string,Door>;
  pendingSites=false;
  fair=true;
  // Toggling stalls must not strand a player inside a counter. Network
  // play always uses the authoritative footprint and event arrangement.
  canOpenFair(){
    if(this.scene!=='campus')return true;
    const i=Math.round(this.y)*this.data.scenes.campus.w+Math.round(this.x);
    return !!(this.grids.campus[i>>3]&(1<<(i&7)));
  }
  terrain?:ReturnType<typeof import('./site.mjs').terrain>;
  sight=null;
  starry93=false;
  travel:Travel;
  private nearby=new Map<string,any[]>();
  private views:Data['moments'][string][];
  data:Data; grids:Record<string,Uint8Array>; doors:Record<string,Door>;
  stroll=false;running=false;closeup=false;focus='';demo='';gesture='';
  portraitYaw=0;portraitZoom=1;portraitBackdrop=true;
  scene='campus'; x:number; y:number; lock=''; last=''; portal=false; facing=[0,1];
  constructor(data:Data,grids:Record<string,Uint8Array>){
    this.passages=data.commons55?.passages??[];
    this.travel=new Travel(data);
    this.data=data;this.grids=grids;this.x=data.spawn.x;this.y=data.spawn.y;
    this.doors=Object.fromEntries(data.doors.map(d=>[d.id,d]));
    for(const id of data.scenes.campus.doors){
      const d=this.doors[id];
      if(!d?.active)continue;
      const {x,y}=d.trigger,reach=Math.max(6,d.width*.5+1);
      for(let c=Math.floor((x-reach)/20);c<=Math.floor((x+reach)/20);c++)
        for(let r=Math.floor((y-reach)/20);r<=Math.floor((y+reach)/20);r++){
          const key=c+65536*r;
          if(!this.approachCells.has(key))this.approachCells.set(key,[]);
          this.approachCells.get(key)!.push(id);
        }
    }
    this.views=Object.values(data.moments||{});
    for(const t of Object.values(data.targets)){
      if(!t.scene||!['NPC','CAT','POINT','SEAT','CLUB','FACILITY'].includes(t.kind))continue;
      if(!this.nearby.has(t.scene))this.nearby.set(t.scene,[]);
      this.nearby.get(t.scene)!.push(t);
    }
  }
  world(x:number,y:number,scene=this.scene){
    if(scene==='academic-building'&&this.ab)return this.ab.world(x,y);
    const [u,v,e,s]=this.data.anchor,k=this.data.meterScale;
    return scene==='campus'?[(x-u)/k+e,(y-v)/k+s]:[x/k,y/k];
  }
  clear(x:number,y:number,scene=this.scene,network=false){
    if(this.dorm?.isRoom(scene))return !network&&this.dorm.valid(x,y,scene);
    if(this.gallery&&scene===this.gallery.scene)return this.gallery.valid(x,y);
    if(scene==='academic-building'&&this.ab)return !!this.ab.atGame(x,y,this.ab.active()?this.travel.floor:0);
    const m=this.data.scenes[scene];
    if(!m||!Number.isFinite(x+y)||x<0||y<0||x>m.w-1||y>m.h-1)return false;
    if(scene==='campus'&&(x>this.data.bounds[0]||y>this.data.bounds[1]))return false;
    if(!network&&scene==='campus'&&this.inCampus120&&!this.inCampus120(x,y))return false;
    const i=Math.round(y)*m.w+Math.round(x);
    // Online prediction must use the same grid as the authoritative server.
    if(!this.fair&&!network&&scene==='campus'){
      const [east,south]=this.world(x,y);
      if(east>-34&&east<7&&south>-53&&south<-17){
        // Round each corner just as in campus55.obstacles. Never clear a
        // corridor through the rest of the scene for a hidden fixture.
        for(const [a,b,w,h] of this.data.commons55?.temporary??[]){
          const u=Math.max(0,Math.abs(east-a)-w),v=Math.max(0,Math.abs(south-b)-h);
          if(u*u+v*v<.83*.83)return true;
        }
      }
    }
    const grid=network&&scene==='campus'?(this.roomGrid??this.terrain?.original??this.grids.campus):this.grids[scene];
    return !!(grid[i>>3]&(1<<(i&7)));
  }
  // Side passages and courtyard doors share an interior threshold. The
  // journal stores the door identity, never arbitrary exit coordinates.
  restoreSideDoor(j){
    this.returnVia=null;
    if(this.scene==='campus'||!this.acceptsReturn(this.last))return;
    if(j.progress.includes('sideDoor103/'+this.last))
      this.returnVia=this.passages.find(p=>p.id===this.last)??null;
  }
  sideDoorSave(j){
    const id=this.returnVia?.id;
    const record=id&&this.acceptsReturn(id)?'sideDoor103/'+id:'';
    if(!record&&!j.progress.some(k=>k.startsWith('sideDoor103/')))return j;
    const progress=j.progress.filter(k=>!k.startsWith('sideDoor103/'));
    if(record&&progress.length<500)progress.push(record);
    return {...j,progress};
  }
  // Q/tap rechecks both the actual jamb and the walk mask. The narrow
  // crossings use their own aperture, not the width of the room they share.
  doorHint(){
    const inward=this.scene==='campus';
    if(this.closeup||this.dorm?.active()||this.gallery?.active()||
       this.travel.vertical||this.travel.dash||this.travel.height>this.travel.floor+.04)return null;
    const ab=!!this.ab?.active();
    if(ab&&(this.ab.warming||this.ab.here()?.k!==0))return null;
    let found:{id:string,side:boolean,inward:boolean,yaw:number}|null=null;
    let best=Infinity;
    const check=(d:Door,pass?:SideExit)=>{
      const p=inward?(pass??d.trigger):d.inside;
      const u=this.x-p.x,v=this.y-p.y;
      // Solo public halls have a short recess behind the crossing plane.
      // Q remains usable up to the door leaf if a player walked round a jamb.
      const recess=!inward&&!ab,reach=recess?7:5;
      if(Math.abs(u)>reach||Math.abs(v)>reach)return;
      const dx=inward&&pass?pass.nx:d.dx,dy=inward&&pass?pass.nz:d.dy;
      const depth=(inward?1:-1)*(u*dx+v*dy),side=Math.abs(v*dx-u*dy);
      const half=ab?1.27*this.data.meterScale:pass&&inward?pass.half:d.width/2;
      // The crossing plane sits in front of the actual door. A player
      // approaching along the facade can enter the recess sideways without
      // ever crossing that plane. Let Q reach the leaf from the dry side,
      // with the same lateral aperture, line of sight and destination tests.
      // Half a grid cell accounts for the rounded standing raster at a sill.
      const behind=inward?(pass?1.1*this.data.meterScale :
        d.sill?Math.max(this.data.motion.plane,(p.x-d.sill.x)*dx+(p.y-d.sill.y)*dy+.5):this.data.motion.plane)
        :recess?7:4.4;
      if(depth< -behind||depth>4.4||side>half)return;
      // The two teacher-housing approaches overlap (24 and 31). At their
      // mapped landing, honour the selected door rather than an adjacent wall.
      const landing=pass?.point??d.outside;
      let distance=inward?Math.min(u*u+v*v,(landing.x-this.x)**2+(landing.y-this.y)**2):u*u+v*v;
      if(inward&&distance>.16)distance+=Math.max(0,1+this.facing[0]*dx+this.facing[1]*dy)*4;
      if(distance>=best)return;
      // The displayed landing must be reachable without crossing a wall.
      for(let i=0;i<=8;i++)if(!this.clear(p.x+u*i/8,p.y+v*i/8))return;
      const dest=inward?d.inside:pass?.point??d.outside;
      if(!this.clear(dest.x,dest.y,inward?d.scene:'campus'))return;
      best=distance;found={id:d.id,side:!!pass,inward,yaw:Math.atan2(inward?dx:-dx,inward?dy:-dy)};
    };
    if(inward)for(const p of this.passages){
      const d=this.doors[p.id];if(d?.active)check(d,p);
    }
    for(const key of this.nearbyDoors()){
      const d=this.doors[key];if(!d?.active)continue;
      check(d,!inward&&this.returnVia?.id===key?this.returnVia:undefined);
    }
    return found;
  }
  useDoor(alternate=false){
    const hint=this.doorHint();if(!hint)return '';
    const passage=hint.side?this.passages.find(p=>p.id===hint.id):undefined;
    return this.crossSolo(this.doors[hint.id],passage,alternate);
  }
  private crossSolo(d:Door,pass?:SideExit,alternate=false){
    const inward=this.scene==='campus';
    const dest=inward?d.inside:pass?.point??d.outside,to=inward?d.scene:'campus';
    if(!d.active||!this.clear(dest.x,dest.y,to))return '';
    if(inward){
      if(d.id===this.gallery?.door)return this.gallery.enter();
      const letter=this.dorm?.target(d.id,alternate);
      this.dorm?.guide('');
      if(letter){
        const entered=this.dorm.enter(letter,d.id);
        if(entered){this.returnVia=pass??null;return entered;}
      }
    }else if(this.ab?.active())this.ab.pendingExit=null;
    this.returnVia=inward?pass??null:null;
    this.travel.reset();
    this.x=dest.x;this.y=dest.y;this.scene=to;this.lock=this.last=d.id;
    this.portal=false;
    if(inward)this.facing=[-d.dx,-d.dy];
    else{
      const {nx,nz}=this.landing(d,pass??null);
      this.facing=[nx,nz];
    }
    return d.id;
  }
  nearest(){
    if(this.ab?.active()&&this.travel.floor>1)return '';
    let best='',distance=Infinity;
    for(const t of this.nearby.get(this.scene)??[]){
      if(!this.fair&&t.kind==="CLUB")continue;
      if(t.silent&&!t.live)continue;
      const dx=(t.live?.x??t.x)-this.x,dy=(t.live?.y??t.y)-this.y;
      const r=dx*dx+dy*dy,limit=this.ab?.active()?this.data.meterScale*2.36:t.kind==='CAT'?this.data.motion.cat:this.data.motion.reach;
      if(this.atlas119?.active()){
        if(r>=(this.data.meterScale*2.5)**2)continue;
        if(![.18,.36,.54,.72,.9].every(f=>this.clear(this.x+dx*f,this.y+dy*f)))continue;
      }
      if(t.kind==='CAT' && r<=limit*limit && ![.2,.4,.6,.8].every(f=>this.clear(this.x+dx*f,this.y+dy*f)))continue;
      if(r<distance&&r<=limit*limit){
        best=t.id;distance=r;
      }
    }
    for(const m of this.views){
      if(m.scene!==this.scene)continue;
      const dx=m.x-this.x,dy=m.y-this.y,r=dx*dx+dy*dy;
      if(r<distance&&r<=m.radius*m.radius){best=m.id;distance=r;}
    }
    if(this.scene==='campus'&&this.fair){
      let reach=(1.95*this.data.meterScale)**2;
      for(const stall of this.data.commons55?.clubs??[]){
        const r=(stall.x-this.x)**2+(stall.y-this.y)**2;
        if(r<reach){best=stall.id;reach=r;}
      }
    }
    return best;
  }
  step(ax:number,ay:number,run=false,rate=0,network=false,assist=false,stairGuide=null){
    this.slidingAtDoor=false;
    const c=this.data.motion, length=Math.hypot(ax,ay);
    if(!length)return '';
    this.facing=[ax/length,ay/length];
    this.running=run;
    const speed=(rate||(this.stroll?this.data.meterScale*this.data.cast.gaits[run?"run":"walk"]:(run?c.run:c.walk)))/c.hz, n=Math.ceil(speed/c.substep);
    const dx=ax*speed/Math.max(1,length)/n,dy=ay*speed/Math.max(1,length)/n;
    if(this.dorm?.active())return this.dorm.advance(dx*n,dy*n);
    if(this.gallery?.active())return this.gallery.advance(dx*n,dy*n);
    if(this.ab?.active()){
      const event=this.ab.advance(dx*n,dy*n,assist);
      if(event&&this.doors[event])this.facing=[this.doors[event].dx,this.doors[event].dy];
      return event;
    }
    // Guided walks also suppress portals but use the local landmark paths.
    const outside=this.scene==='campus',online=network&&!assist;
    const portals=online&&this.roomDoors?this.roomDoors:this.doors;
    substep:for(let i=0;i<n;i++){
      if(!outside&&!network&&this.field111?.advanceSpiral?.(dx,dy))continue;
      if(!outside&&!online&&(!assist||stairGuide||this.atlas119?.flight)&&this.atlas119?.stairStep(dx,dy,stairGuide))continue;

      // A player may already be between the trigger and door leaf after a
      // lateral approach. Accept a deliberate inward step just like Q.
      // Require a clear sight line now, before another step into the recess
      // can put a projecting jamb between the player and the trigger.
      if(outside&&!network&&!assist&&i===0&&(this.nearbyDoors().length||
        this.passages.some(p=>Math.abs(this.x-p.x)<5&&Math.abs(this.y-p.y)<5))){
        const hint=this.doorHint();
        if(hint&&dx*Math.sin(hint.yaw)+dy*Math.cos(hint.yaw)< -.9*Math.hypot(dx,dy)){
          const door=this.doors[hint.id];
          const pass=hint.side?this.passages.find(p=>p.id===hint.id):undefined;
          const p=pass??door.trigger;
          if((this.x-p.x)*(pass?.nx??door.dx)+(this.y-p.y)*(pass?.nz??door.dy)< -c.plane){
            const result=this.crossSolo(door,pass);
            if(result)return result;
          }
        }
      }
      // Two additional local entrances reuse the existing interior and
      // exit at the same jamb. Authoritative multiplayer retains its portals.
      if(outside&&!network&&!assist)for(const p of this.passages){
        const u=this.x-p.x,v=this.y-p.y,depth=u*p.nx+v*p.nz;
        const change=dx*p.nx+dy*p.nz;
        if(p.letter){
          if(Math.abs(u)>6||Math.abs(v)>6||change>=-1e-7||this.travel.vertical)continue;
          // A diagonal or tangent approach may arrive behind the crossing
          // plane. Permit another inward step until the solid leaf.
          if(depth+change>0||depth<-.85*this.data.meterScale)continue;
          const side=v*p.nx-u*p.nz;
          const f=Math.max(0,-depth/change);
          if(Math.abs(side+f*(dy*p.nx-dx*p.nz))>p.half)continue;
          const result=this.crossSolo(this.doors[p.id],p);
          if(result)return result;
          continue;
        }
        if(depth<0||depth+change>=0)continue;
        const f=-depth/change;
        if(Math.abs((v+dy*f)*p.nx-(u+dx*f)*p.nz)>p.half||!this.clear(this.x+dx*f,this.y+dy*f))continue;
        const result=this.crossSolo(this.doors[p.id],p);
        if(result)return result;
      }
      // The authoritative replay protocol keeps its exact old lock rules.
      // In solo play a crossing requires negative normal motion. Remaining
      // stationary and continuing into the room cannot bounce the player.
      if(this.lock&&!online){
        const prev=this.doors[this.lock],p=outside?prev?.trigger:prev?.inside;
        if(!p||(this.x-p.x)**2+(this.y-p.y)**2>=c.release*c.release)this.lock='';
      }
      for(const id of online?this.data.scenes[this.scene].doors:this.nearbyDoors()){
        const door=portals[id], p=outside?door.trigger:door.inside;
        const u=this.x-p.x,v=this.y-p.y;
        if(online&&id===this.lock){
          if(u*u+v*v>=c.release*c.release)this.lock='';
          else continue;
        }
        if(Math.abs(u)>5||Math.abs(v)>5)continue;
        const side=outside?1:-1;
        const a=(u*door.dx+v*door.dy)*side,b=(dx*door.dx+dy*door.dy)*side;
        if(a<=-c.plane||b>=0)continue;
        if(outside&&!network&&!assist&&a<=4.4){
          // A few photographed apertures are narrower than the six-unit
          // logical plane. Slide along a clear jamb toward its centre, only
          // when a forward move is obstructed. Never cut a hole in the mask.
          const offset=u*door.dy-v*door.dx,span=Math.abs(offset);
          if(span>.01&&span<=door.width*.5&&Math.abs(dx*door.dy-dy*door.dx)<-b*.5&&
              !this.clear(this.x+dx,this.y+dy)){
            const slide=Math.sign(offset)*Math.min(span,Math.hypot(dx,dy));
            const x=this.x-door.dy*slide,y=this.y+door.dx*slide;
            if(this.clear(x,y)&&(!rate||this.travel.canStep(x,y,this.scene))){
              this.x=x;this.y=y;this.slidingAtDoor=true;continue substep;
            }
          }
        }
        if(a+b> -c.plane)continue;
        const f=(-c.plane-a)/b;
        const cx=u+dx*f,cy=v+dy*f;
        if(Math.abs(cx*door.dy-cy*door.dx)>door.width/2||!this.clear(p.x+cx,p.y+cy,this.scene,online))continue;
        const dest=outside?door.inside:(!network&&this.returnVia?.id===id?this.returnVia.point:door.outside),to=outside?door.scene:'campus';
        if(!this.clear(dest.x,dest.y,to,online))continue;
        // A floor route may pass across an exit trigger without leaving the building.
        if(assist&&this.atlas119?.active())continue;
        if(assist)return '';
        if(!network)return this.crossSolo(door,!outside&&this.returnVia?.id===id?this.returnVia:undefined);
        this.returnVia=null;this.x=dest.x;this.y=dest.y;this.scene=to;this.lock=id;this.last=id;
        return id;
      }
      if(this.clear(this.x+dx,this.y,this.scene,online)&&(!rate||this.travel.canStep(this.x+dx,this.y,this.scene)))this.x+=dx;
      if(this.clear(this.x,this.y+dy,this.scene,online)&&(!rate||this.travel.canStep(this.x,this.y+dy,this.scene)))this.y+=dy;
      if(outside&&!network){
        const p=this.data.targets['point:south-gate-space'],[a,b,extra]=this.data.portal;
        const margin=c.radius+(this.portal?extra:0);
        const inside=((this.x-p.x)/(a+margin))**2+((this.y-p.y)/(b+margin))**2<=1;
        const trigger=inside&&!this.portal;
        this.portal=inside;
        if(trigger)return p.id;
      }
    }
    return '';
  }
}
