import * as T from 'three';
import {ease} from './student-ik.mjs';

const V=T.Vector3,Q=T.Quaternion,clamp=T.MathUtils.clamp,pi=Math.PI;
const down=new V(0,-1,0),chestBind=new V(0,1.252,0);
const items={phone:'mobile',call:'mobile',read:'folio',drink:'tumbler',eat:'snack',type:'notebookPC',write:'notebook',
  door:'doorLeaf',pickup:'case',dribble:'basketball',shoot:'basketball',kick:'football'};
const work=new Set(['type','write','nap']);
const seats=new Set(['sitDown','standUp','seated','read','type','write','nap','sitLook','chatSeat']);
const specials={photo:2,holdCamera:2,holdBook:3,packWalk:5,strap:1};
export function accessories(name,gear,stage){
  const object=items[name]||'';
  let wear=specials[name]??gear;
  if((object||seats.has(name)||name==='fold'||name==='clap')&&[2,3,6].includes(wear))wear=0;
  if((seats.has(name)||name==='leanWall')&&wear===5)wear=0;
  if(work.has(name)||['dribble','shoot','pickup','kick'].includes(name))wear=0;
  return {gear:wear,item:object==='doorLeaf'&&!stage?'':object,furniture:stage&&work.has(name)?'desk':'',
    seat:stage&&seats.has(name)?'propbench':''};
}

function align(x,y){
  const z=new V().crossVectors(x,y).normalize();
  x=new V().crossVectors(y,z).normalize();
  return new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
}
function hinge(v){
  return new Q().setFromUnitVectors(v.clone().normalize(),down);
}
// Avoid a world-matrix readback between skinning and IK. The complete solution
// lives in chest space, including the shoulder animation and its width setting.
function chestFrame(b){
  const q=b.Hips.quaternion.clone().multiply(b.Spine.quaternion);
  const origin=b.Hips.position.clone().add(b.Spine.position.clone().applyQuaternion(b.Hips.quaternion))
    .add(b.Chest.position.clone().applyQuaternion(q));
  const inv=q.multiply(b.Chest.quaternion).invert();
  return {origin,inv,point:x=>x.clone().sub(origin).applyQuaternion(inv),direction:x=>x.clone().applyQuaternion(inv)};
}
function handIK(o,side,goal,heading,palm,pole,amount,grip){
  if(amount<=.0001)return 0;
  const b=o.joints,sgn=side==='L'?1:-1;
  const base=b['Shoulder'+side],upper=b['Arm'+side],lower=b['Forearm'+side],hand=b['Hand'+side];
  const start=upper.position.clone().applyQuaternion(base.quaternion).add(base.position);
  const a=lower.position.length(),c=hand.position.length();
  const line=goal.clone().sub(start),distance=line.length(),d=clamp(distance,Math.abs(a-c)+.012,a+c-.001);
  line.normalize();
  const projection=(a*a-c*c+d*d)/(2*d);
  const spread=Math.sqrt(Math.max(0,a*a-projection*projection));
  const toward=pole.addScaledVector(line,-pole.dot(line)).normalize();
  const first=line.clone().multiplyScalar(projection).addScaledVector(toward,spread);
  const second=line.clone().multiplyScalar(d).sub(first);
  const elbow=new V().crossVectors(second,first).normalize();
  const hi=align(elbow,first.normalize().negate()).multiply(hinge(lower.position));
  const fingers=heading.normalize().negate(),outside=palm.normalize().multiplyScalar(-sgn);
  const wrist=align(outside,fingers);
  const low0=align(elbow,second.normalize().negate());
  const low=low0.clone().slerp(align(outside,second),.44).multiply(hinge(hand.position));
  upper.quaternion.slerp(base.quaternion.clone().invert().multiply(hi),amount);
  lower.quaternion.slerp(hi.clone().invert().multiply(low),amount);
  hand.quaternion.slerp(low.clone().invert().multiply(wrist),amount);
  const bend=Array.isArray(grip)?grip:[grip,grip,grip,grip];
  for(const [i,digit] of ['Index','Middle','Ring','Pinky'].entries()){
    for(const j of [1,2,3]){
      const f=b[digit+j+side];
      const angle=-sgn*bend[i]*[0,.81,1.14,.64][j];
      const spread=j===1?(i-1.38)*.061*(1-bend[i]):0;
      f.quaternion.slerp(new Q().setFromEuler(new T.Euler(spread,0,angle)),amount);
    }
  }
  return Math.round(Math.max(0,distance-d)*1e4)/1e4;
}

// Compress the pleated shell against the cushion and follow the posed thighs.
// All distances are in pivot space. A tall chair can leave both ankles hanging.
function seatedCloth(o){
  if(o.parts?.legs?.geometry?.name!=='student/legs2')return;
  const b=o.joints,hip=b.Hips.position,top=o.seatHeight||.474;
  const knee=side=>new V(0,-1,0).applyQuaternion(b['Thigh'+side].quaternion).applyQuaternion(b.Hips.quaternion);
  const l=knee('L'),r=knee('R');
  const w=ease((Math.min(l.z,r.z)-.45)/.45)*ease((top+.36-hip.y)/.25);
  if(!w)return;
  const slope=clamp((l.y+r.y)/Math.max(1,l.z+r.z),-.45,.18);
  return {w,top,slope,base:hip.y-slope*hip.z};
}
export function contacts(o,name,p,blend,layerWeight,layerP,jump){
  o.lap=seats.has(name)||o.lap?seatedCloth(o):null;
  if(jump)return null;
  const b=o.joints,layer=o.layer;
  const carrying=['CAMERA','BOOK','PORTFOLIO'].includes(o.prop);
  if(!items[name]&&!seats.has(name)&&!carrying&&!layer&&!['rail','wave','strap','glasses','door','fold','think','clap','five','fiveL','salute','point'].includes(name))return null;
  const f=chestFrame(b),u=pi*2*p;
  const errors={};
  const arm=(s,target,heading,palm,grip=.2,weight=blend,root=false,pole=null)=>{
    if(!o.profile.handIK)return;
    const point=root?f.point(target):target.clone().sub(chestBind);
    errors[s]=handIK(o,s,point,root?f.direction(heading):heading,root?f.direction(palm):palm,
      pole||new V((s==='L'?1:-1)*.64,-1,-.52),weight,grip);
  };
  // An attached item and its hand targets use exactly the same transform.
  function place(center,angles=[0,0,0],root=false){
    const rotation=new Q().setFromEuler(new T.Euler(...angles));
    b.Prop.position.copy(root?f.point(center):center.clone().sub(chestBind));
    b.Prop.quaternion.copy(root?f.inv.clone().multiply(rotation):rotation);
    return (side,xyz,h,n,g,weight=blend)=>{
      const to=v=>new V(...v).applyQuaternion(rotation);
      arm(side,to(xyz).add(center),to(h),to(n),g,weight,root);
    };
  }
  if(carrying&&['idle','walk','brisk','run','sprint','slope','stairs','diagonal','wave','listen','holdBook','holdCamera','photo','door','ask','point','finish'].includes(name)){
    if(o.prop==='CAMERA'){
      const raise=name==='photo'?ease(p/.24)*(1-ease((p-.75)/.25)):0;
      const q=place(new V(0,1.224+.368*raise,.173+.035*raise),[-.04*raise,0,0]);
      for(const side of ['L','R']){
        if((name==='wave'||name==='point')&&side==='R')continue;
        const s=side==='L'?1:-1;
        q(side,[s*.124,-.038,.027],[-s*.70,.59,.66],[-s,.12,-.26],[.23,.47,.65,.61]);
      }
    }else{
      const book=o.prop==='BOOK';
      const q=place(new V(0,1.224,.161));
      q('L',[book?.169:.217,-.079,.065],[-1,.28,.05],[-.1,0,-1],.12);
    }
  }
  if(name==='wave'||layer==='wave'){
    const w=name==='wave'?blend*ease(p/.2)*(1-ease((p-.78)/.22)):layerWeight;
    const x=name==='wave'?p:layerP;
    const tilt=.45*Math.sin((x-.18)*pi*5.5);
    arm('R',new V(-.307+.042*tilt,1.486+.012*Math.cos(9*x),.219),new V(tilt,1,.09),new V(.14,0,1),.045,w,false,new V(-1,-.82,-.15));
  }
  if(name==='salute'||layer==='salute'){
    const w=name==='salute'?blend:layerWeight;
    arm('R',new V(-.19,1.562,.127),new V(1,.32,.06),new V(0,-.5,1),.03,w,false,new V(-1,-.25,.02));
  }
  if(name==='point'||layer==='point'){
    arm('R',new V(-.298,1.334,.478),new V(-.29,.07,1),new V(0,-1,0),[0,.87,.93,.95],name==='point'?blend:layerWeight);
  }
  if(name==='door'){
    const pull=ease((p-.32)/.52);
    const hinge=place(new V(-.921,1.03,.493),[0,.54*pull,0],true);
    hinge('R',[.655,.102,-.15],[.07,-.75,.64],[0,-1,-.42],.63,blend*ease(p/.28)*(1-ease((p-.82)/.18)));
  }
  if(name==='phone'||name==='call'){
    const call=name==='call';
    const hand=call?place(new V(-.139,1.551,.013),[.04,1.46,-.24]):
      place(new V(-.076,1.287,.324),[.28,-.23,-.2+.037*Math.sin(u)]);
    hand('R',[-.052,-.054,.031],[.64,.94,-.16],[.2,.08,-1],[.35,.44,.51,.63]);
  }
  if(name==='drink'||name==='eat'){
    const drink=name==='drink';
    const w=ease((p-.09)/.31)*(1-ease((p-.59)/.31));
    const h=place(new V(.148-.126*w,1.146+(drink?.317:.371)*w,.28-(drink?.114:.102)*w),
                  [drink?-.21-.54*w:.04,.08,.13*w]);
    h('L',[.059,-.031,.031],[-.78,.34,.58],[-1,.1,-.18],drink?.73:.49);
  }
  if(name==='read'){
    const h=place(new V(0,1.115+.009*Math.sin(u),.329),[-.51,.04*Math.sin(u),.008]);
    for(const s of [1,-1])h(s>0?'L':'R',[.171*s,-.013,-.052],[-.66*s,.06,1],[0,1,0],.28);
    b.Page.rotation.y=.06*Math.sin(u);
  }
  if(name==='type'||name==='write'){
    if(name==='type'){
      const key=place(new V(0,.746,.433),[0,0,0],true);
      for(const s of [1,-1])key(s>0?'L':'R',[.111*s,.047+.006*Math.sin(6*u+s),-.078],
        [-s*.28,-.16,1],[0,-1,-.1],.28+.13*Math.sin(6*u+s));
    }else{
      const page=place(new V(0,.75,.398),[0,.11,0],true);
      page('L',[.171,.05,-.063],[-.73,-.27,1],[0,-1,-.2],.16);
      page('R',[-.15+.008*Math.sin(4*u),.053,-.038],[1,-.06,.6],[1,-.78,-.27],[.64,.73,.94,.91]);
    }
  }
  if(name==='nap'){
    arm('L',new V(-.082,.796,.352),new V(-1,0,-.18),new V(0,-1,0),.25,blend,true);
    arm('R',new V(.09,.834,.302),new V(1,0,.08),new V(0,-1,.2),.26,blend,true);
  }
  if(name==='rail'){
    for(const s of [1,-1])arm(s>0?'L':'R',new V(s*.21,1.071,.436),
       new V(-s*.14,-.18,1),new V(0,-1,-.15),.43,blend,true);
  }
  if(name==='strap'){
    const v=.5-.5*Math.cos(u);
    arm('R',new V(-.132+.035*v,1.245+.072*v,.19-.013*v),new V(.86,.7,-.35),new V(0,0,-1),.39);
  }
  if(name==='glasses'){
    arm('R',new V(-.144,1.493,.172),new V(.54,1,-.42),new V(1,0,0),[.07,.13,.67,.77],blend*Math.sin(p*pi));
  }
  if(name==='think'){
    arm('R',new V(-.086,1.379,.147),new V(.48,1,.03),new V(.62,-.16,-1),[.34,.75,.94,.89]);
  }
  if(name==='fold'){
    arm('L',new V(-.077,1.202,.204),new V(-1,.19,-.48),new V(0,.23,-1),.22);
    arm('R',new V(.063,1.142,.18),new V(1,.34,-.42),new V(0,.07,-1),.24);
  }
  if(name==='clap'){
    const gap=.034+.124*(.5+.5*Math.cos(u*4));
    for(const s of [1,-1])arm(s>0?'L':'R',new V(s*gap,1.254+.014*s,.316),new V(-s*.12,1,.39),new V(-s,0,0),.11);
  }
  if(name==='five'||name==='fiveL'){
    const sign=name==='five'?-1:1;
    const target=new V(sign*.55,1.479,.077);
    arm(sign<0?'R':'L',target,new V(.12*sign,.94,.14),new V(sign,0,0),.04,blend*ease(p/.26)*(1-ease((p-.72)/.28)));
  }
  if(name==='seated'||name==='sitLook'||name==='sitDown'||name==='standUp'){
    const offset=(o.seatLift||0)+.836*(o.profile.legs-1);
    const factor=clamp((.9+offset-b.Hips.position.y)/.34,0,1)*blend;
    for(const s of [1,-1]){
      const z=.076+.017*s,lap=o.lap;
      let y=.68+offset+.344*(1-factor);
      // The fingertips land 13 cm beyond the wrist. The width slider also
      // changes the height of the fabric as the bound thigh rotates forward.
      if(lap)y+=lap.w*(lap.base+lap.slope*(z+.132)+.185+.0011*s+.073*(1-o.profile.build)-y);
      arm(s>0?'L':'R',new V(.161*s,y,z),new V(-.38*s,-.21,.91),new V(0,-1,-.18),.21,factor,true);
    }
  }
  if(name==='pickup'){
    const w=ease((p-.465)/.41);
    const approach=1-ease((p-.064)/.337);
    const key=place(new V(-.212,.033+1.04*w+.111*Math.sin(pi*w),.319-.074*w),[.14*w,0,.18*w],true);
    key('R',[-.046,.102+.876*approach,-.012-.17*approach],[.46,-1,.18],[.94,-.21,-.2],.59-.39*approach,blend*ease((p-.035)/.235));
  }
  if(name==='dribble'){
    const v=2*p-1;
    const h=.118+.841*(1-v*v);
    const w=place(new V(-.36,h,.236),[0,0,0],true);
    w('R',[-.024,Math.max(.962-h,.164),-.063],[.3,-.27,1],[0,-1,0],.35,blend*ease((h-.41)/.34));
  }
  if(name==='shoot'){
    const lift=ease((p-.20)/.42),t=clamp((p-.62)/.38,0,1);
    place(new V(-.04,1.12+.64*lift+t*2.84-1.67*t*t,.319+.023*lift+t*3.15),[0,0,0],true);
    for(const s of [-1,1])arm(s>0?'L':'R',new V(s*.126-.04,1.041+.64*lift,.256+.023*lift),
      new V(-s*.3,.9,.72),new V(-s,1,.1),.37,blend*(1-ease((p-.65)/.31)),true);
  }
  if(name==='kick'){
    const t=ease((p-.425)/.5);
    place(new V(-.095,.109+.84*Math.sin(pi*t),.382+t*3.71),[t*14,0,0],true);
  }
  return Object.keys(errors).length?errors:null;
}
