import * as T from 'three';
import {sample,wrap} from './stride.mjs';
import {overlay} from './travel.mjs';
import {groundFeet,ease} from './student-ik.mjs';
import {contacts} from './student-contact.mjs';

const clamp=T.MathUtils.clamp,pi=Math.PI,D=pi/180;
const zero=[0,0,0],one=[1,1,1],neutral=k=>k.endsWith('#')?one:zero;
const walks=['walk','diagonal','slope','stairs','run','sprint','brisk','packWalk','reverse','strafeR','strafeL'];
const add=(a,k,i,x)=>{(a[k]??=[...neutral(k)])[i]+=x;};
const vector=(a,b,u)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u];
const round=x=>Math.round(1000*x)/1000;
function mix(a,b,t,mask=null){
  if(t>=1&&!mask)return b;
  if(t<=0)return a;
  const out={...a};
  for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
    if(mask&&!mask.test(k))continue;
    out[k]=vector(a[k]||neutral(k),b[k]||neutral(k),t);
  }
  return out;
}
function mirror(pose){
  const out={};
  for(const [k,v] of Object.entries(pose)){
    const b=k.replace(/[LR](?=[#@]?$)/,s=>s==='R'?'L':'R');
    out[b]=k.endsWith('@')?[-v[0],v[1],v[2]]:k.endsWith('#')?v:[v[0],-v[1],-v[2]];
  }
  return out;
}
function shape(o){
  const cfg=o.profile,b=o.joints;
  b.Hips.position.y+=.836*(cfg.legs-1);
  b.Head.scale.multiplyScalar(cfg.head);
  for(const side of ['L','R']){
    b['Arm'+side].position.x+=(side==='L'?1:-1)*.18*(cfg.shoulders-1);
    b['Shin'+side].position.y*=cfg.legs;
    b['Ankle'+side].position.y*=cfg.legs;
  }
}
function pose(o,keys,state,duration,dt,reset){
  // Capture the actually displayed pose, including a transition interrupted
  // midway. Never crossfade raw wrapped Euler angles at +/- pi.
  if(o.last!==state||reset){
    o.age=0;o.last=state;o.duration=duration;
    o.from=reset?null:o.rig.bones.map(b=>{
      // The next pass computes its own step and IK corrections. Do not
      // capture them twice when a state changes halfway down a stair.
      const pos=b.position.clone();
      if(b.name==='Hips')pos.y+=o.correction||0;
      return [pos,b.quaternion.clone(),b.scale.clone()];
    });
  }
  o.age+=dt;
  const weight=o.from?ease(o.age/Math.max(.001,o.duration)):1;
  if(weight===1)o.from=null;
  for(const b of o.rig.bones){
    const k=b.name,r=keys[k],t=keys[k+'@'],s=keys[k+'#'];
    b.position.copy(o.rest[k]);
    if(t){b.position.x+=t[0];b.position.y+=t[1];b.position.z+=t[2];}
    if(s)b.scale.set(...s);else b.scale.setScalar(1);
    if(r)b.rotation.set(...r,'XYZ');else b.quaternion.identity();
  }
  shape(o);
  if(o.from)o.rig.bones.forEach((b,i)=>{
    const [p,q,s]=o.from[i];
    const alpha=weight;
    b.position.lerp(p,1-alpha);b.quaternion.slerp(q,1-alpha);b.scale.lerp(s,1-alpha);
  });
  return weight;
}
function idleBreath(keys,cfg,clock,quiet){
  const u=Math.sin(clock*2*pi*cfg.frequency/4.45);
  const a=(quiet?0:cfg.breath)*u;
  add(keys,'Chest',0,-a*.009);
  add(keys,'Neck',0,a*.006);
  add(keys,'Chest@',1,a*.003);
  for(const side of ['L','R'])add(keys,'Shoulder'+side+'@',1,.002*a);
}
function secondary(keys,o,t,gait,quiet,jump,demo){
  const amount=o.profile.secondary*(quiet?0:1);
  const stride=gait?Math.sin(2*pi*(t-.088)):0;
  const bank=demo?0:o.bank||0,drag=demo?0:o.inertia||0;
  const air=jump?Math.sin(pi*t):0;
  // Hair is independent from the bag. Damp head impacts, and bias the
  // longer strands away from the collar while the student runs.
  add(keys,'HairTail',0,amount*(.047*stride+.034*(gait?1:0)+.62*drag+.126*air));
  add(keys,'HairTail',2,amount*(.028*stride-.33*bank));
  add(keys,'HairTail',1,amount*(.045*stride-.24*bank));
  if(!['SATCHEL','BACKPACK'].includes(o.prop))return;
  const leg=keys.ThighL?.[0]||0;
  const raise=clamp((-leg-.12)/1.1,0,1);
  if(o.prop==='SATCHEL'){
    add(keys,'Bag@',0,.012+raise*.014);
    add(keys,'Bag@',2,.007+raise*.058);
    add(keys,'Bag@',1,raise*.016);
    add(keys,'Bag',0,-.14*raise);
  }
  add(keys,'Bag@',1,amount*(gait?.009*Math.cos(4*pi*(t-.061)):0));
  add(keys,'Bag',2,-stride*.066*amount);
  add(keys,'Bag',1,.084*amount*stride);
  add(keys,'Bag',0,amount*(.81*drag+.078*air));
  add(keys,'Bag',2,-.41*amount*bank);
}
function hold(keys,o,name,p,clips){
  if(![...walks,'idle','glide','skate','listen','wave','ask','point','door','finish'].includes(name))return;
  const k=o.prop==='CAMERA'?'holdCamera':['BOOK','PORTFOLIO','NOTES','TABLET','LAPTOP'].includes(o.prop)?'holdBook':'';
  if(!k)return;
  const a=sample(clips[k],p);
  for(const b of ['ArmL','ForearmL','HandL','ArmR','ForearmR','HandR']){
    if(a[b]&&(b.endsWith('L')||(k==='holdCamera'&&!['wave','ask','point','door','finish'].includes(name))))keys[b]=a[b];
  }
}
function misc(o,name,t,cfg,keys,quiet,p,s,demo,dt){
  // A short authored speech envelope, in clip time. No microphone or audio
  // dependency. The endpoints match so switching out cannot leave a lip open.
  const speaking=['talk','chatSeat','call'].includes(name);
  const curve=[0,.12,.74,.21,.32,.91,.48,.11,0,.42,.58,.1,.82,.37,.02,.05,.73,.35,.66,.08,0,.35,.17,0];
  const f=clamp(p,0,.99999)*(curve.length-1),a=Math.floor(f);
  const mouth=quiet||!speaking?0:cfg.voice*(curve[a]+(curve[a+1]-curve[a])*ease(f-a));
  o.speech=demo?mouth:(o.speech||0)+(mouth-(o.speech||0))*(1-Math.exp(-dt*29));
  if(!demo&&!quiet&&cfg.follow){
    let yaw=0,tilt=0;
    const target=s.focus&&s.data.targets[s.focus];
    if(target?.scene===s.scene&&s.data.cast.people[s.focus]&&!s.closeup){
      const dx=(target.live?.x??target.x)-s.x,dz=(target.live?.y??target.y)-s.y;
      const angle=wrap(Math.atan2(dx,dz)-o.pivot.rotation.y);
      if(Math.abs(angle)<1.54){
        yaw=clamp(angle,-.67,.67)*cfg.follow;
        const delta=1.59*(o.pivot.scale.y-s.data.cast.people[s.focus].heightScale);
        tilt=clamp(Math.atan2(delta,Math.hypot(dx,dz)/s.data.meterScale),-.16,.16)*cfg.follow;
      }
    }
    const k=1-Math.exp(-dt*6.7);
    o.gaze=(o.gaze||0)+(yaw-(o.gaze||0))*k;
    o.nod=(o.nod||0)+(tilt-(o.nod||0))*k;
    add(keys,'Neck',1,.36*o.gaze);add(keys,'Head',1,.64*o.gaze);
    add(keys,'Eyes@',0,.003*o.gaze);add(keys,'Head',0,o.nod);
    add(keys,'Eyes@',2,.0015*Math.abs(o.gaze));
  }
  if(!quiet&&cfg.blink){
    const b=(t+o.seed*2.2)%7.85;
    const fade=Math.min(Math.abs(b-2.19),Math.abs(b-5.81),Math.abs(b-6.11));
    if(fade<.095)(keys['Eyes#']??=[1,1,1])[1]*=.075+.925*ease(fade/.095);
  }
  if(!quiet&&name==='idle'){
    const u=(t+1.8)%10.7;
    const look=ease((u-3.18)/.32)*(1-ease((u-4.32)/.58))-.66*ease((u-8.23)/.43)*(1-ease((u-9.13)/.66));
    add(keys,'Head',1,-.205*look*cfg.follow);
    add(keys,'Neck',1,-.108*look*cfg.follow);
    add(keys,'Head',2,-.043*look*cfg.follow);
    add(keys,'Eyes@',0,-.0016*look*cfg.follow);
  }
}

export function animate(o,name,p,dt,{s,j,stride,student,probe}){
  const cfg=o.profile,raw=s.data.cast.clips,clips=student.clips,t=o.travel;
  const demo=!!(s.demo&&!o.remote)||!!o.preview,clock=o.preview?.time??stride.clock;
  const reset=!o.last||!!o.preview?.reset||dt>=.55||!o.preview&&clock<(o.clock??-1);
  if(o.preview&&o.preview.name!==o.previewName){o.locks={};o.previewName=o.preview.name;}
  const quiet=j.quiet,groundMove=walks.includes(name),board=o.board&&!demo;
  const gait=groundMove&&!board;
  if(reset||demo||board||t?.vertical>0)o.descendUntil=-1;
  if(!t?.vertical||demo||board)o.rising=false;
  if(!demo&&!board&&t?.vertical>0)o.rising=true;
  const steppingDown=!demo&&!board&&t?.vertical<0&&!o.rising&&t.height-t.floor<=.195&&o.onSteps;
  if(steppingDown)o.descendUntil=clock+.25;
  const inAir=!!(t?.vertical&&!board&&!demo&&!steppingDown);
  const impact=!inAir&&!!(t?.land&&!board&&!demo&&(o.descendUntil??-1)<clock);
  const jump=inAir||demo&&name==='jump';
  const stop=['brake','blocked'].includes(name)&&!demo;
  const rest=name==='idle'||stop;
  const burst=gait&&(name==='sprint'||!demo&&t?.dash>0);
  const run=gait&&(name==='run'||burst);
  let type=burst?'sprint':run?'run':gait?(clips[name]?name:'walk'):rest?'idle':name;
  const take=clips[type]||raw[type];
  if(rest&&!demo)p=clock*cfg.frequency/take.seconds%1;
  let keys=sample(take,p);
  let phase=take.phaseOffset?(p+take.phaseOffset)%1:p,state=type,duration=cfg.blend,airPhase=0,landing=0;
  if(!keys.Index1L){
    const fingers=clips.idle.keys;
    for(const k in fingers)if(/^(Index|Middle|Thumb|Ring|Pinky)/.test(k))keys[k]=[...fingers[k][0]];
  }
  const speed=o.preview?.speed??(demo?(take.stride||0)/take.seconds:o.speed||0);
  if(gait){
    duration=cfg.blend*(run?1.1:.9);
    if(!demo&&o.last==='idle')duration=cfg.blend*.86;
    add(keys,'Spine',0,cfg.lean*D);
    add(keys,'Neck',0,-cfg.lean*D*.65);
    for(const side of ['L','R']){
      const a=keys['Arm'+side];
      a[0]=(a[0]-(run?.33:.07))*cfg.arm+(run?.33:.07);
      keys['Forearm'+side][0]*=.63+cfg.arm*.37;
    }
  }else if(rest){
    duration=cfg.blend*1.36;
    idleBreath(keys,cfg,clock,quiet);
  }
  hold(keys,o,name,p,raw);
  if(board&&t)overlay(keys,s.data.travelClips,t,s.data.travel,sample,true);
  if(!demo&&!quiet){
    const bank=o.bank||0,torso=gait?1:.55;
    add(keys,'Spine',2,bank*.56*torso);
    add(keys,'Chest',2,bank*.34*torso);
    add(keys,'Neck',2,-bank*.48*torso);
    add(keys,'Head',1,-bank*1.25*cfg.follow);
    add(keys,'Chest',1,-bank*.65*cfg.follow);
    const dv=dt>0&&!reset?(speed-(o.lastSpeed??speed))/dt:0;
    o.inertia=(o.inertia||0)+(clamp(dv*.005,-.07,.096)-(o.inertia||0))*(1-Math.exp(-dt*16));
    if(rest||gait){
      add(keys,'Spine',0,o.inertia);
      add(keys,'Head',0,-o.inertia*.6);
    }
  }
  if(jump){
    const a=airPhase=demo?p:clamp(.5*(1-t.vertical/s.data.travel.launch),0,1);
    if(!o.airborne||reset)o.flip=!demo&&((phase+.034)%1>=.21&&(phase+.034)%1<.71);
    let flight=sample(clips.jump,a);
    if(o.flip)flight=mirror(flight);
    if(o.vaulting&&!demo)flight=mix(flight,sample(raw.vault,a),.56,/^(Arm|Forearm|Shoulder|Spine|Chest|Head)/);
    keys=demo?flight:mix(keys,flight,1-ease((a-.79)/.23)*.82);
    state='air';duration=.097;phase=a;
    o.sinceLand=1;
  }else{
    if(impact&&(o.airborne||!o.landed))o.sinceLand=0;
    const u=clamp((o.sinceLand??1)/clips.land.seconds,0,1);
    if(!demo&&u<1&&(rest||gait||impact)){
      landing=1-ease((u-.27)/.73);
      const a=sample(clips.land,u);
      if(!gait)keys=mix(keys,a,landing);
      else{
        keys=mix(keys,a,.67*landing,/^(Spine|Chest|Head|Neck|Shoulder|Arm|Forearm)/);
        add(keys,'Hips@',1,Math.min(0,a['Hips@'][1]+.022)*.77*landing);
        add(keys,'Hips@',2,-.019*landing);
      }
    }
    o.sinceLand=(o.sinceLand??1)+dt;
    if(o.last==='air')duration=.066;
  }
  o.airborne=jump;o.landed=impact;
  o.clock=clock;o.lastSpeed=speed;
  let layerWeight=0,layerP=0;
  if(!jump&&o.layer){
    const layer=clips[o.layer]||raw[o.layer],u=o.preview?.p??((clock-o.layerStart)/layer.seconds);
    layerP=u;
    if(u>=1||u<0)o.layer='';
    else{
      const w=ease(u/.14)*(1-ease((u-.83)/.17))*cfg.upper;
      layerWeight=w;
      keys=mix(keys,sample(layer,u),w,/^(ArmR|ForearmR|HandR|ShoulderR|Head|Neck|(?:Thumb|Index|Middle|Ring|Pinky)\dR)$/);
    }
  }
  secondary(keys,o,phase,gait&&!jump,quiet,jump,demo);
  o.seatLift=0;
  if(take.group==='seat'){
    const depth=clamp((-(keys['Hips@']?.[1]||0)-.014)/.345,0,1);
    o.seatLift=((o.seatHeight||.474)-.474-.836*(cfg.legs-1))*depth;
    add(keys,'Hips@',1,o.seatLift);
  }
  if(take.group==='seat'&&o.prop==='SATCHEL'){
    const sitting=clamp((-(keys['Hips@']?.[1]||0)-.02)/.315,0,1);
    add(keys,'Bag@',0,.157*sitting);
    add(keys,'Bag@',1,-.044*sitting);
    add(keys,'Bag@',2,-.117*sitting);
    add(keys,'Bag',1,.71*sitting);
  }
  keys['Device#']??=[.0001,.0001,.0001];
  if(o.parts?.item?.visible)keys['Device#']=[.0001,.0001,.0001];
  keys['Board#']??=[.0001,.0001,.0001];
  misc(o,type,clock,cfg,keys,quiet,p,s,demo,dt);
  const blend=pose(o,keys,state,duration,dt,reset);
  // Physics climbs a riser in a single simulation tick. Absorb that impulse
  // in the legs, then recover the standing height over the next few frames.
  const floorY=o.pivot.position.y;
  if(reset||demo||jump||!o.onSteps||o.treads)o.stepOffset=0;
  else{
    const delta=floorY-(o.floorY??floorY);
    const correction=(o.stepOffset||0)+clamp(delta,-.2,.2)/o.pivot.scale.y;
    o.stepOffset=clamp(correction,-.15,.16)*Math.exp(-dt*9);
    o.joints.Hips.position.y-=o.stepOffset;
  }
  o.floorY=floorY;
  const stationary=rest||['land','strap','wave','point','phone','glasses','ask','listen','finish','photo','salute','page','tidy','stretchUp','door'].includes(type);
  const grounded=!jump&&!board&&(gait||stationary||take.group==='seat'||take.group==='social'||['rail','drink','eat','pickup','dribble','shoot','fold','five','fiveL'].includes(type));
  const contact=take.contact?.L?.[1]??.525;
  const feet=groundFeet(o,{phase,gait,contact,stationary,grounded,dt,clock,reset,preview:demo&&!o.preview?.traveling,
    airPreview:jump&&demo,release:blend<.55&&!gait,
    lift:o.preview?.lift??(demo?jump?2*s.data.travel.launch**2/s.data.travel.gravity*p*(1-p):0:(t?.height||0)-(t?.floor||0))},probe);
  o.correction=(o.stepOffset||0)+(o.drop||0);
  const label=jump?(airPhase<.28?'jump':airPhase<.55?'air':'fall'):landing>.05?'land':stop?'brake':state;
  const hands=contacts(o,type,p,blend,layerWeight,layerP,jump);
  o.debug={state:label,layer:o.layer||'',layerWeight:round(layerWeight),phase:round(phase),speed:round(speed),blend:round(blend),landing:round(landing),drop:round(o.drop||0),feet,hands};
}
