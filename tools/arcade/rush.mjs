// Lake Circuit. Data only. Model-space colliders stay in ArcadeMatch.Rush.
// x = transverse barrel, t = flat ring, a = vertical ring, f = rubber, v = vinyl.
export function buildRush({box:b,tube:c,ball:s,light:l,shape,group,pack}){
 const white='fffaf1',blue='1764df',navy='10295e',ink='18244a',red='ff226a',orange='ff7141',
       sun='ffca10',lemon='fff05d',foam='80fff2',aqua='08bad2',mint='00cba6',pink='ff2682',rubber='343065'
 const both=[-1,1],pi=Math.PI,sin=Math.sin,cos=Math.cos
 const barrel=(...args)=>shape('x',...args),vinyl=(...args)=>shape('v',...args)
 const mat=(...args)=>shape('f',...args),ring=(...args)=>shape('t',...args),halo=(...args)=>shape('a',...args)
 const stripes=(x,y,z,sz,dir,paint)=>{
  for(let sign of both)b(x,y+.21*sign*sz,z,.63*sz,.225*sz,.07*sz,paint,0,-sign*dir*.82)
 }
 const arrow=(x,y,z,w,d,col)=>{
  for(let side of both)b(x+side*w*.22,y,z,w*.56,.015,d,col,-side*.52)
 }
 function word(str,y,z,k,paint){
  const font={D:[14,9,9,9,14],K:[9,10,12,10,9],U:[9,9,9,9,6],1:[2,6,2,2,7],2:[14,1,6,8,15],3:[14,1,6,1,14],0:[6,9,9,9,6]}
  for(let i=0;i<str.length;i++)font[str[i]].forEach((mask,j)=>{
   for(let n=0;n<4;n++)if(mask&(8>>n))l((i*5+n-(str.length*5-2)*.5)*k,y+(2-j)*k,z,k*.95,k*.95,.06,paint)
  })
 }
 // Open lake. Only the course uses strong contrast. No spectator stands or billboards.
 const motion=[[],[]]
 const vista=group(()=>{
  shape('w',0,-2.45,-25,255,.5,225,'40c5e3')
  for(let j=0;j<29;j++){
   const angle=j*2*pi/29,x=sin(angle)*(53+j%5*4),z=-29+cos(angle)*61
   const high=9+(j*7%11)*1.4
   s(x,-4,z,18+j%6,high*1.9,19,['86dccc','88c8fc','a3c4f9'][j%3])
   if(j%3!==1){
    for(let i=-2;i<=2;i++){
     const size=6.8-1.2*Math.abs(i)
     s(x+i*3.18,high*.73+4+size*.38,z+cos(i)*2,size*1.68,size,size*1.3,'fffdfa')
    }
   }
  }
  // Low, distant islets leave clear space on both sides of the deck.
  for(let side of both){
   for(let j=0;j<5;j++){
    const z=6-j*17,x=side*(27+j%3*3)
    s(x,-2.45,z,14,2,10,'ffe4ad')
    s(x,-1.9,z,12.4,1.7,9,'85e6aa')
    for(let k=-1;k<=1;k++){
     const X=x+k*2.38,H=2.8+(k+1+j)%3*1.24
     c(X,-.2,z,.29,2.2,.29,'b87b61')
     s(X,H*.39,z,2.56,H,2.73,k===0?'48d4bf':'8ae79a')
    }
   }
   for(let j=0;j<3;j++){
    const x=side*(18+j%2*5),y=6.8+(j+1)%2*3.4,z=-27-j*22
    const color=[pink,'6364ff',orange,mint][j+(side>0?1:0)]
    motion[j%2].push(...group(()=>{
     for(let k=0;k<10;k++){
      let a=k*pi/5
      s(x+cos(a)*1.6,y,z+sin(a)*1.6,1.78,4.95,1.78,k%2?color:white)
     }
     s(x,y+.36,z,3.84,4.94,3.84,color)
     c(x,y-2.1,z,1.58,.52,1.58,color)
     for(let dx of both)c(x+dx*.48,y-2.86,z,.067,1.2,.067,rubber)
     vinyl(x,y-3.61,z,1.43,.82,1.13,sun)
    }))
   }
  }
  // A loose flock of gliders at two altitudes. Keep the racing line unobstructed.
  for(let i=0;i<8;i++){
   const x=(i%2?1:-1)*(7+i*1.36),y=5.7+1.32*sin(i*2.3),z=-26-6*i
   motion[i%2].push(...group(()=>{
    for(let d of both){
     vinyl(x+d*.88,y+.24,z,1.94,.16,.88,white,d*.34,d*.34)
     vinyl(x+d*1.62,y+.51,z+.27,.44,.17,.9,i%3?pink:orange,d*.34,d*.34)
    }
    s(x,y,z,.49,.48,2.1,i%3?lemon:mint)
   }))
  }
  // A single campus landmark beyond the finish line.
  c(0,-1,-83,29,2.13,26,'78d9c0')
  c(0,1.8,-83,15,4.6,14,'b8edfa')
  for(let y of [.36,2,3.68])c(0,y,-83,15.8,.28,14.7,white)
  s(0,3.92,-83,13,11,13,'7bcfee')
  halo(0,10,-83,6,6,1.86,sun,.6,.15)
 })
 // Thick rounded sails, alternating colours and a sun-shaped axle.
 const wheel=group(()=>{
  for(let i=0;i<6;i++){
   const a=pi*i/3, x=cos(a),y=sin(a)
   barrel(x*1.45,y*1.45,0,2.66,.32,.34,white,0,a)
   vinyl(x*1.93,y*1.93,.01,2.52,.87,.57,i%2?pink:sun,0,a+.16)
   s(x*3.09-y*.18,y*3.09+x*.18,.01,.69,.87,.58,i%2?pink:sun,0,a+.16)
   vinyl(x*2.73-y*.13,y*2.73+x*.13,.01,.23,.89,.60,white,0,a+.16)
  }
  s(0,0,0,1.81,1.81,.98,'6438bb')
  halo(0,0,.31,1.49,1.49,3,white)
  s(0,0,.44,1.28,1.28,.56,sun)
  s(-.14,.16,.694,.23,.19,.07,lemon)
 })
 // Separate silhouettes above the water, outside the play and collision areas.
 const balance=group(()=>{
  barrel(0,0,0,5.6,.45,.48,'792ecf')
  for(const side of both){
   s(2.72*side,.09,0,.67,.67,.67,sun)
   s(2.52*side,.96,0,1.54,1.54,1.54,side<0?mint:pink)
   ring(2.52*side,.96,.01,1.59,1.9,1.59,white,0,side*.36)
  }
  s(0,0,.12,1.51,1.51,1,sun)
  halo(0,0,.48,1.05,1.05,2.7,white)
 })
 const lunch=group(()=>{
  // Big citrus slice on a stick, with a pair of fresh leaves.
  s(0,0,0,4.53,4.53,1.17,orange)
  s(0,0,.23,4.17,4.17,1,white)
  s(0,0,.4,3.79,3.79,.91,sun)
  for(let j=0;j<8;j++){
   const a=j*pi/4
   vinyl(.89*cos(a),.89*sin(a),.75,1.88,.095,.22,white,0,a)
  }
  s(0,0,.87,.53,.53,.19,white)
  for(let side of both)s(.7*side,2.1,.1,1.93,.72,.59,side>0?mint:'a5f04c',0,.39*side)
 })
 const lotus=group(()=>{
  for(let j=0;j<8;j++){
   let a=j*pi/4
   s(cos(a)*1.39,sin(a)*1.39,0,2.76,1.19,.73,j%2?'ffc6ea':'fffaf6',0,a)
  }
  s(0,0,.29,2.33,2.33,1.2,'ff8a15')
  s(0,0,.59,1.93,1.93,.97,lemon)
  for(let side of both)s(side*.366,.08,1.041,.146,.391,.12,ink)
 })
 const relay=group(()=>{
  halo(0,0,0,5.76,5.76,13,pink)
  halo(0,0,.12,4.71,4.71,9,lemon)
  for(let j=0;j<12;j++){
   let a=j*pi/6
   s(2.7*cos(a),2.7*sin(a),.1,.31,.31,.31,white)
  }
  for(let i of both)for(let y of [-.48,.52])
   vinyl(.68*i,y,0,1.73,.49,.34,foam,0,-i*.55)
 })
 const markers=[wheel,balance,lunch,lotus,relay]
 function banner(z,which){
  const end=which===3
  for(let side of both){
   const x=side*(end?6.4:8.4)
   c(x,1.1,z,1.03,6.8,1.03,end?pink:'7b65f5')
   for(let y of [-1,.2,1.4,2.6,3.8])c(x,y,z,1.044,.42,1.044,white)
   c(x,-1.73,z,2,1.1,2,sun)
   ring(x,-1.35,z,2.19,3.55,2.19,orange)
   s(x,4.5,z,1.12,1.12,1.12,end?sun:white)
  }
  if(!end)return
  barrel(0,4.84,z,12.91,1.47,1.46,'6236cd')
  for(let i=-9;i<=9;i++)for(let k=0;k<2;k++){
   if(Math.abs(i)<3)continue
   b(i*.63,4.52+.63*k,z+.68,.63,.63,.11,(i+k)%2?white:ink)
  }
  word('DKU',4.85,z+.81,.235,white)
 }
 const lanes=group(()=>{
  for(let z of [0,-60]){
   vinyl(0,-.67,z,13.14,1.12,8.15,navy)
   mat(0,-.16,z,13,.32,8,'168eff')
   for(let side of both){
    barrel(side*6.15,.15,z,7.55,.77,.77,sun,pi/2)
    for(let end of both)s(side*6.15,.15,z+end*3.76,.77,.77,.77,sun)
    for(let j of both)barrel(side*6.15,.15,z+j*2.9,.43,.79,.79,white,pi/2)
   }
   for(let j=0;j<22;j++)for(let k=0;k<2;k++)b(j*.53-5.565,.017,z-k*.53-2,.53,.024,.53,(j+k)%2?white:ink)
   for(let x of [-4,-2,0,2,4])arrow(x,.027,z+.8,1.32,.22,white)
  }
  for(let j=1;j<=3;j++)banner([0,-18,-42,-60][j],j)
 })
 const platforms=['0786eb','7048de','00aeb9','19a6f4','444bd1','2f8cd8']
 const models={}
 for(let i=0;i<5;i++){
  models['deck'+i]=group(()=>{
   vinyl(0,-.55,0,.991,.71,.998,'5439cc')
   mat(0,-.184,0,1,.368,1,platforms[i])
   for(let side of both){
    const col=i===3?pink:sun,w=i===3?.111:.073
    barrel(side*.475,.012,0,.861,.58,w,col,pi/2)
    b(side*.421,.009,0,.008,.012,.887,white)
    for(let j of [-1,1]){
     s(side*.475,.012,j*.43,w,.58,.107,col)
     barrel(side*.475,.012,j*.307,.064,.592,w*1.022,white,pi/2)
     barrel(side*.475,.012,j*.234,.025,.592,w*1.022,white,pi/2)
    }
   }
   // Stitched rubber pads and small moulded fasteners beside the rail.
   for(const side of both)for(const sign of both){
    c(side*.391,.014,sign*.369,.027,.02,.052,'17479f')
    c(side*.391,.026,sign*.369,.016,.016,.031,foam)
   }
   if(i===3||i===1){
    for(let j=0;j<3;j++)for(let side of both)b(side*(.18+j*.069),.015,0,.033,.018,.26,white,side*.18)
    ring(0,.015,0,.25,.12,.42,white)
    if(i===1)barrel(0,-.8,0,.42,.61,.17,orange)
   }else if(i===4){
    for(const side of both)for(let k=0;k<4;k++)b(side*.33,.014,.225-k*.15,.07,.012,.058,lemon,side*.32)
   }else{
    for(let a of [-1,1])arrow(0,.016,.105*a,.301,.088,a>0?'67dfff':white)
   }
  })
 }
 models.spinner=group(()=>{
  // Physical shaft, hub, outboard collars and striped padding.
  barrel(0,0,0,.965,1,1,pink)
  for(let side of both){
   for(let i=0;i<4;i++){
    let x=side*(.127+i*.097)
    barrel(x,0,0,.039,1.018,1.018,white)
    barrel(x+side*.022,0,0,.008,1.025,1.025,'c91877')
   }
   barrel(side*.46,0,0,.054,1.1,1.08,rubber)
   barrel(side*.48,0,0,.012,1.14,1.1,lemon)
   s(side*.49,0,0,.046,1.14,1.14,sun)
  }
  for(let side of both){
   barrel(.103*side,0,0,.027,1.12,1.12,rubber)
   barrel(.105*side,0,0,.009,1.15,1.15,sun)
  }
  c(0,-.48,0,.115,1.56,2.21,navy)
  c(0,-.8,0,.137,.38,2.64,'2667ba')
  c(0,.31,0,.122,1.13,2.34,sun)
  c(0,.92,0,.105,.14,2.02,navy)
  c(0,1.04,0,.084,.15,1.615,white)
  c(0,1.16,0,.052,.09,1,red)
  for(let i of both)b(i*.029,.36,1.065,.013,.44,.16,navy)
 })
 models.fruit=group(()=>{
  s(0,0,0,.96,1,.96,'ff5537')
  for(let i=0;i<7;i++)s(.34*sin(i*.898),.004,.34*cos(i*.898),.33,.88,.33,i%2?'ff7630':'ff5127')
  c(0,.51,0,.087,.24,.087,'624028',0,.25)
  for(let side of both)s(.14*side,.56,0,.35,.124,.24,mint,0,.34*side)
  halo(0,-.06,.48,.37,.34,.09,white)
 })
 models.cart=group(()=>{
  vinyl(0,.02,0,.94,.64,.94,red);b(0,.3,0,1,.114,1,white)
  b(0,-.16,.48,.77,.19,.056,navy)
  for(let j of [-1,0,1])s(j*.26,.42,0,.31,.27,.41,sun)
  for(let i of both){
   b(i*.3,.08,.482,.16,.14,.045,lemon)
   for(let j of both)barrel(i*.39,-.349,j*.29,.18,.26,.26,ink)
  }
 })
 models.pad=group(()=>{
  c(0,-.15,0,1,1.04,1,navy);ring(0,.27,0,1,3,1,orange)
  c(0,.409,0,.84,.32,.84,pink);ring(0,.56,0,.71,.88,.71,white)
  arrow(0,.615,-.04,.48,.087,lemon);arrow(0,.615,.1,.48,.087,lemon)
 })
 models.belt=group(()=>{
  vinyl(0,0,0,1,.89,1,navy)
  for(let side of both)for(let k=-4;k<=4;k++)barrel(side*.457,.13,k*.105,.086,.88,.082,sun)
  for(let k=-2;k<=2;k++)arrow(0,.59,k*.181,.5,.062,mint)
 })
 models.fence=group(()=>{
  vinyl(0,0,0,1,1,1,red)
  for(let k=-4;k<=4;k++)b(k*.105,0,0,.044,1.033,1.022,white,0,-.048)
  for(let side of both)vinyl(side*.469,0,0,.058,1.12,1.2,navy)
 })
 models.ring=group(()=>{
  c(0,-.38,0,1,.68,1,navy);c(0,-.144,0,1,.28,1,sun)
  c(0,-.053,0,.93,.11,.93,'0fafe4')
  for(let d of [.19,.57,.86])ring(0,.018,0,d,.089,d,white)
  for(let i=0;i<24;i++){let a=i*pi/12;b(.393*sin(a),.017,.393*cos(a),.012,.014,.057,foam,a)}
 })
 // Small radial silhouettes. Joints are articulated by the two native clients.
 const athlete={
  torso:group(()=>{
   s(0,.895,0,.785,.866,.679,'team');s(0,.71,0,.719,.508,.62,navy)
   c(0,.785,0,.793,.064,.696,white)
   // Padded oval knapsack with an enamel rising-sun badge.
   for(const side of both){
    vinyl(side*.234,1.049,.224,.092,.34,.16,'trim',0,side*.15)
    s(side*.238,.942,.327,.125,.154,.12,white)
   }
   s(0,.946,.296,.593,.555,.316,'trim')
   s(0,.944,.344,.523,.471,.279,'214089')
   s(0,.965,.471,.192,.192,.051,lemon)
   for(let i of both)b(i*.074,.87,.473,.198,.041,.017,white,0,i*.27)
   s(0,1.207,0,.841,.201,.765,lemon)
  }),
  head:group(()=>{
   shape('helmet',0,0,0,1.055,.903,.977,'team')
   s(0,-.035,-.173,1.02,.617,.745,ink)
   s(0,-.035,-.254,.949,.526,.706,'153259')
   for(let i of both){
    s(i*.169,-.041,-.587,.073,.177,.051,foam)
    barrel(i*.49,-.035,.011,.123,.306,.31,navy)
    barrel(i*.54,-.035,.011,.052,.25,.25,'trim')
    barrel(i*.57,-.035,.011,.025,.124,.124,white)
    s(i*.253,.30,.184,.219,.472,.168,'trim',0,-i*.51)
    s(i*.318,.427,.188,.178,.203,.17,'team')
   }
   s(-.253,.106,-.539,.149,.058,.041,'729ccd',0,.31)
  }),
  thigh:group(()=>{s(0,-.116,0,.289,.39,.297,navy);s(0,-.236,0,.237,.226,.218,'team')}),
  shin:group(()=>{
   c(0,-.099,0,.21,.235,.214,white);c(0,-.075,0,.223,.059,.223,'team')
  }),
  shoe:group(()=>{
   s(0,.003,-.036,.329,.252,.489,'team')
   s(0,-.078,-.056,.348,.128,.493,white)
   s(0,-.113,-.058,.312,.058,.459,navy)
   for(let k=0;k<4;k++)vinyl(0,-.14,-.19+.09*k,.256,.032,.038,'trim')
   s(0,.02,.187,.177,.067,.038,lemon)
  }),
  arm:group(()=>s(0,-.116,0,.313,.39,.314,'team')),
  hand:group(()=>{
   c(0,-.089,0,.183,.243,.185,navy);c(0,-.126,0,.206,.069,.208,'trim')
   s(0,-.242,0,.323,.316,.32,white);s(0,-.205,-.11,.128,.131,.105,white)
  }),
  scarf:group(()=>{vinyl(0,0,.176,.135,.061,.374,lemon);b(0,0,.305,.137,.065,.035,'team')})
 }
 // Per-course scenery outside the collision lane. The horizon stays open.
 const themes=[
  ['55caff','c9f5ff','ffd99c','129ada','35e3eb'],
  ['a984ff','ffdfdc','ffad75','5346da','e78cd4'],
  ['ffb352','fff4ca','ff9159','009bb1','67e599'],
  ['48a7f9','caffed','fff7c4','1873bf','50ebc4'],
  ['6952dd','ffabb5','ffac86','303fab','e85aae'],
  ['3861cc','ae99ed','ffc774','302b92','9964ee']
 ]
 const shore=i=>group(()=>{
  for(const side of both)for(let j=0;j<4;j++){
   const x=side*(13.3+2.9*(j%2)),z=-10-j*16
   if(i===0){
    // Course buoys and small racing dinghies.
    s(x,-2.14,z,4.03,.96,1.98,orange)
    c(x,.28,z,.12,4.5,.12,white)
    for(let k=0;k<7;k++){
     const width=2.65-k*.326
     vinyl(x+side*width*.5,-1.22+k*.57,z,width,.62,.129,k%3===0?sun:white)
    }
   }else if(i===1){
    // Paired sunset loops and moorings.
    for(let k=0;k<3;k++)halo(x+side*k,1.19-k*.48,z,9-k*1.53,9-k*1.53,8,[pink,orange,lemon][k],side*.38)
    c(x,-1.42,z,2,1.48,2,'6046bb')
   }else if(i===2){
    // Giant fruit skewers.
    c(x,.68,z,.267,6.4,.267,'ffda7b')
    for(let k=0;k<3;k++){
     s(x,-.41+k*1.53,z,2.68,2.05,2.58,[pink,sun,mint][(k+j)%3])
     s(x-.51,-.04+k*1.53,z+1.1,.54,.32,.24,white,0,.42)
    }
    for(let d of both)s(x+.65*d,3.84,z,2.3,.63,.77,'3dcb71',0,d*.54)
   }else if(i===3){
    s(x,-2.12,z,7.4,.6,6.5,'2dbf8e')
    for(let k=0;k<9;k++){
     let a=k*2*pi/9
     s(x+1.3*cos(a),-1.07,z+sin(a)*1.3,3.43,1,1.39,k%2?'ff8bbd':'ffe9f4',-a,.54)
    }
    s(x,-.8,z,2,1.93,2,lemon)
   }else if(i===4){
    for(let k=-1;k<=1;k++){
     const h=5-1.4*Math.abs(k)
     c(x,-2+h/2,z+2*k,1.42,h,1.42,'433190')
     s(x,h-2,z+2*k,1.48,1.48,1.48,foam)
     for(let n=0;n<3;n++)c(x,h-2.7-n*.6,z+2*k,1.5,.17,1.5,n%2?pink:lemon)
    }
   }
  }
 })
 // Semantic bone names shared by the native clients. Custom maps take precedence.
 const humanoid={
 "hips": [
  "hips",
  "pelvis"
 ],
 "spine": [
  "spine",
  "spine01"
 ],
 "chest": [
  "chest",
  "spine1",
  "spine02"
 ],
 "neck": [
  "neck",
  "neck01"
 ],
 "head": [
  "head"
 ],
 "leftUpperArm": [
  "leftupperarm",
  "leftarm",
  "upperarml"
 ],
 "rightUpperArm": [
  "rightupperarm",
  "rightarm",
  "upperarmr"
 ],
 "leftLowerArm": [
  "leftlowerarm",
  "leftforearm",
  "lowerarml"
 ],
 "rightLowerArm": [
  "rightlowerarm",
  "rightforearm",
  "lowerarmr"
 ],
 "leftHand": [
  "lefthand",
  "handl"
 ],
 "rightHand": [
  "righthand",
  "handr"
 ],
 "leftUpperLeg": [
  "leftupperleg",
  "leftupleg",
  "thighl"
 ],
 "rightUpperLeg": [
  "rightupperleg",
  "rightupleg",
  "thighr"
 ],
 "leftLowerLeg": [
  "leftlowerleg",
  "leftleg",
  "calfl"
 ],
 "rightLowerLeg": [
  "rightlowerleg",
  "rightleg",
  "calfr"
 ],
 "leftFoot": [
  "leftfoot",
  "footl"
 ],
 "rightFoot": [
  "rightfoot",
  "footr"
 ]
}
 const levels=['水上风车','失衡连桥','食堂大逃亡','湖心浮岛','体育场狂奔','最后一圈']
 pack('rush','校园大冲关',2,75,['欢乐积分','生存淘汰','团队赛'],levels.map((name,i)=>({
  name,theme:themes[i],marker:markers[i],parts:i===5?group(()=>{
   for(let j=0;j<12;j++){
    let x=13*sin(j*pi/6),z=13*cos(j*pi/6)
    c(x,-.1,z,.9,4.2,.9,j%2?pink:'673bd2');c(x,1.4,z,.99,.45,.99,white)
    s(x,2.2,z,1.17,1.17,1.17,sun)
    if(j%3===0){
     for(let k=0;k<5;k++){
      const r=k*pi*.4+.31
      s(x+cos(r)*.69,3.43+sin(r)*.69,z,1.63,.81,.64,lemon,0,r)
     }
     s(x,3.43,z,1.63,1.63,.74,sun)
    }
   }
  }):shore(i)
 })),models,'WASD 移动 · 空格跳跃 / 起身 · Shift 冲刺 · F 飞扑 · E 扶起队友',{span:60,tiles:9,vista,motion,lanes,athlete,humanoid,edition:5})
}
