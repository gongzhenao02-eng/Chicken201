// Offline authoring tool. Shape coordinates in metres, Y up, forward -Z.
import {lightRig} from './orbit-lighting.mjs'
import {repairNetwork} from './orbit-navigation.mjs'
import {gzipSync} from 'node:zlib'
import {mkdirSync,writeFileSync} from 'node:fs'
const root = new URL('../../server/src/main/resources/arcade/',import.meta.url)
mkdirSync(root,{recursive:true})
const paper='fff6df',teal='14978d',ink='203651',navy='195578',gold='ffbf37',red='fa5946',mint='64dbc6',wood='c78251',aqua='48bccc'
let parts=[]
const round=v=>Math.round(v*1000)/1000
function shape(s,x,y,z,w,h,d,color,yaw=0,roll=0){
 parts.push([s,...[x,y,z,w,h,d].map(round),color,round(yaw),round(roll)])
}
const box=(...a)=>shape('b',...a), tube=(...a)=>shape('c',...a), ball=(...a)=>shape('s',...a), light=(...a)=>shape('l',...a)
function group(make){let prev=parts;parts=[];make();let r=parts;parts=prev;return r}
function pack(id,title,min,seconds,modes,scenes,models,tip,extra={}){
 if(id==='hop'||id==='orbit')extra.scout=scout()
 if(id==='orbit'){
  extra.flightKit=flightKit()
  scenes[0].lighting=lightRig(scenes[0])
  scenes[0].nav=repairNetwork(scenes[0])
 }
 let bytes=gzipSync(JSON.stringify({schema:1,id,title,min,seconds,modes,scenes,models,tip,...extra}),{level:9})
 writeFileSync(new URL(id+'.gz',root),bytes);console.log(id,bytes.length)
}
// Coordinates relative to the chest and head joints of the humanoid driver.
function flightKit(){
 const graphite='142137',ceramic='f1f5ed',tint='seat',led='85fbff',seal='344761',amber='ffb241'
 const both=[-1,1]
 return {
  chest:group(()=>{
   // A life-support unit with independent gas cylinders and service latches.
   // Shielded oxygen manifold. Two folded hoses connect to the lower pack.
   box(0,.264,.176,.358,.492,.179,graphite)
   for(const s of both){
    for(let j=0;j<7;j++){
     const a=j*Math.PI/6
     const x=s*(.138+.051*Math.cos(a)),y=.089-.056*Math.sin(a)
     tube(x,y,.254,.031,.038,.031,j===2||j===5?amber:seal,0,-s*a)
    }
    box(s*.087,.087,.255,.05,.042,.05,ceramic)
    box(s*.052,.5,.221,.061,.087,.07,seal)
    light(s*.052,.54,.221,.055,.014,.051,led)
   }
   box(0,.275,.247,.302,.439,.107,ceramic)
   box(0,.335,.297,.262,.245,.052,tint)
   box(0,.35,.325,.211,.127,.02,graphite)
   // The two oxygen rails are legible at the normal chase-camera distance.
   for(const side of both){
    box(.128*side,.337,.335,.037,.157,.018,graphite)
    light(.128*side,.337,.346,.015,.129,.006,led)
    box(.055*side,.351,.34,.083,.023,.01,ceramic,0,-side*.48)
    light(.055*side,.32,.341,.083,.012,.009,side<0?led:amber,0,-side*.48)
    tube(.083*side,.475,.263,.038,.063,.046,seal)
    tube(.083*side,.501,.263,.044,.018,.05,amber)
   }
   box(0,.367,.342,.04,.04,.01,amber,0,.7854)
   box(0,.148,.299,.249,.114,.033,graphite)
   box(0,.273,.324,.228,.034,.019,ceramic)
   for(const s of both){
    box(.113*s,.459,.226,.079,.047,.083,tint)
    light(.113*s,.461,.269,.051,.009,.006,amber)
    box(.132*s,.335,.315,.017,.129,.025,seal)
   }
   for(let k=-1;k<=1;k++)box(0,.148+.027*k,.318,.184,.009,.013,seal)
   for(const s of both){
    box(.121*s,.146,.315,.036,.112,.054,tint,0,-s*.12)
    box(.103*s,.202,.323,.033,.026,.03,amber)
    box(.187*s,.229,.279,.038,.171,.017,ceramic)
    light(.187*s,.229,.289,.014,.122,.006,led)
   }
   for(const s of both){
    const x=s*.184
    box(x,.237,.186,.069,.339,.108,graphite)
    tube(x,.244,.216,.104,.301,.114,tint)
    for(const t of both){
     ball(x,.244+t*.15,.216,.104,.114,.114,ceramic)
     tube(x,.244+t*.11,.216,.116,.034,.122,seal)
     box(s*.154,.285+t*.178,.296,.044,.053,.026,graphite)
    }
    box(s*.149,.298,-.11,.063,.294,.077,graphite,0,s*.108)
    box(s*.149,.347,-.156,.042,.066,.021,ceramic)
    ball(s*.225,.386,.015,.196,.194,.296,tint)
    box(s*.242,.415,.012,.148,.086,.271,ceramic,0,-s*.22)
    light(s*.242,.395,.156,.091,.019,.018,led)
    box(s*.166,.058,-.107,.108,.112,.106,seal)
    box(s*.166,.082,-.164,.097,.051,.022,ceramic)
   }
   box(0,.272,-.159,.231,.162,.068,ceramic)
   box(0,.272,-.196,.192,.115,.015,graphite)
   for(let k=-3;k<=3;k++)light(k*.021,.297,-.207,.013,.021+(3-Math.abs(k))*.008,.012,led)
   for(let k=-1;k<=1;k++)light(.047*k,.25,-.21,.029,.025,.012,k?ceramic:amber)
   // Raised chest switch panel with a recessed emergency release.
   box(0,.16,-.16,.176,.042,.045,graphite)
   box(0,.16,-.185,.086,.028,.023,amber)
   for(const s of both){
    box(.144*s,.235,-.146,.031,.164,.042,seal,0,s*.109)
    light(.149*s,.243,-.17,.024,.064,.014,s<0?amber:led)
    box(.256*s,.405,-.076,.092,.071,.156,tint,0,-s*.26)
    box(.253*s,.387,-.158,.078,.041,.026,graphite,0,-s*.26)
    light(.255*s,.388,-.174,.046,.015,.008,led,0,-s*.26)
   }
   tube(0,.447,0,.429,.114,.415,graphite)
   tube(0,.478,0,.452,.041,.438,ceramic)
   tube(0,.503,0,.428,.016,.411,seal)
  }),
  helmet:group(()=>{
   // Glazed pressure dome seated in a double gasket. The reflection is procedural.
   ball(0,.009,.049,.488,.485,.414,tint)
   ball(0,.06,.022,.482,.421,.439,ceramic)
   ball(0,0,-.046,.475,.454,.448,graphite)
   ball(0,-.004,-.073,.48,.438,.447,seal)
   ball(0,.002,-.09,.481,.408,.406,ceramic)
   ball(0,.002,-.107,.47,.396,.402,graphite)
   shape('visor',0,.004,-.127,.458,.378,.39,'ffffff')
   // Clip-on headlamp, ear radios and a two-part chin intake.
   box(0,.191,-.121,.168,.07,.087,graphite)
   box(0,.202,-.149,.141,.049,.054,ceramic)
   light(0,.199,-.178,.109,.022,.008,led)
   box(0,-.183,-.162,.186,.048,.111,ceramic)
   box(0,-.181,-.221,.117,.031,.021,graphite)
   for(let j=-2;j<=2;j++)box(.021*j,-.181,-.234,.009,.021,.005,seal)
   for(const s of both){
    tube(.282*s,.007,.014,.108,.026,.108,seal,0,Math.PI/2)
    tube(.296*s,.007,.014,.074,.009,.074,ceramic,0,Math.PI/2)
    light(.303*s,.007,.014,.012,.016,.049,led)
    box(.143*s,-.148,-.172,.123,.044,.073,ceramic,0,s*.57)
    light(.155*s,-.137,-.212,.048,.012,.006,amber,0,s*.57)
    box(.162*s,.147,-.078,.061,.052,.158,tint,0,-s*.54)
    box(.119*s,.203,-.03,.044,.045,.131,seal,0,-s*.5)
    light(.119*s,.204,-.098,.027,.021,.008,led,0,-s*.5)
    box(.146*s,.084,.164,.048,.069,.075,ceramic,0,-s*.52)
    box(.147*s,.081,.204,.037,.038,.012,graphite,0,-s*.52)
    light(.147*s,.081,.213,.021,.014,.007,led,0,-s*.52)
   }
   for(const s of both){
    ball(s*.207,.002,.006,.126,.249,.243,graphite)
    ball(s*.225,.006,.009,.12,.215,.22,ceramic)
    ball(s*.251,.007,.014,.078,.152,.161,tint)
    light(s*.24,.023,.112,.051,.036,.038,led)
    box(s*.141,-.121,.179,.05,.11,.09,graphite,0,s*.41)
    box(s*.103,.13,.193,.04,.084,.032,tint,0,s*.22)
   }
   box(0,-.007,.233,.245,.142,.062,graphite)
   box(0,-.023,.258,.196,.076,.018,seal)
   light(0,-.008,.27,.154,.018,.009,led)
   for(const s of both)box(.081*s,.069,.251,.023,.05,.012,ceramic,0,-s*.31)
   for(let j=-1;j<=1;j++)light(j*.044,-.042,.27,.031,.007,.009,ceramic)
   box(0,.073,.213,.247,.078,.071,tint)
   tube(.205,.126,.045,.022,.165,.022,graphite)
   tube(.205,.214,.045,.018,.048,.018,seal)
   light(.205,.243,.045,.025,.028,.025,amber)
  }),
  cuff:group(()=>{
   tube(0,-.182,0,.148,.105,.154,graphite)
   tube(0,-.171,0,.155,.051,.162,ceramic)
   tube(0,-.209,0,.152,.013,.16,tint)
   box(0,-.175,-.075,.081,.061,.026,seal)
   light(0,-.175,-.092,.052,.018,.009,led)
   for(const sign of both){
    box(sign*.069,-.146,0,.036,.149,.093,tint)
    box(sign*.085,-.165,0,.011,.064,.068,graphite)
    light(sign*.092,-.165,.007,.006,.041,.014,led)
   }
   ball(0,-.302,-.006,.137,.189,.154,graphite)
   ball(0,-.288,-.035,.141,.115,.119,tint)
  })
 }
}
// Local pivots at the hip, shoulder and neck. Both clients substitute the seat colour.
function scout(){
 const trim='13213b',white='fff7db',tint='seat',ice='84fffb'
 return {
  vest:group(()=>{
   ball(0,.832,0,.692,.86,.584,trim)
   ball(0,.866,0,.674,.706,.602,tint)
   tube(0,1.09,0,.59,.123,.56,trim)
   tube(0,1.112,0,.605,.046,.566,white)
   box(0,.846,.309,.48,.539,.218,trim)
   box(0,.868,.396,.401,.432,.12,tint)
   for(let i=-1;i<=1;i++)light(i*.096,.993,.462,.065,.052,.027,i===1?gold:ice)
   box(0,.805,.46,.297,.052,.03,trim)
   box(0,.906,-.292,.201,.17,.062,white,0,.785)
   box(0,.906,-.33,.095,.088,.021,trim,0,.785)
  }),
  head:group(()=>{
   ball(0,.31,0,.965,.887,.885,trim)
   ball(0,.342,.012,.93,.87,.873,tint)
   ball(0,.317,-.184,.897,.665,.617,trim)
   ball(0,.339,-.233,.828,.56,.593,'193253')
   for(let d of [-1,1]){
    ball(d*.149,.34,-.507,.078,.169,.055,ice)
    ball(d*.458,.33,.006,.176,.348,.358,trim)
    ball(d*.506,.334,.006,.11,.237,.248,white)
    ball(d*.53,.334,.006,.083,.13,.149,tint)
   }
   ball(-.12,.527,-.441,.297,.058,.062,'8cc7dd',0,.08)
   box(0,.475,.413,.272,.062,.026,white)
   tube(.225,.788,.069,.043,.26,.043,trim,0,-.24)
   ball(.256,.917,.069,.128,.128,.128,gold)
  }),
  boot:group(()=>{
   ball(0,-.178,0,.231,.449,.249,trim)
   ball(0,-.369,-.05,.294,.282,.407,tint)
   box(0,-.46,-.054,.272,.103,.375,trim)
   box(0,-.404,-.076,.28,.046,.373,white)
  }),
  glove:group(()=>{
   ball(0,-.143,0,.234,.436,.257,trim)
   ball(0,-.069,0,.271,.277,.293,tint)
   ball(0,-.325,-.038,.231,.251,.245,white)
   ball(0,-.386,-.086,.195,.141,.224,trim)
  })
 }
}
function tree(x,z,k=1){
 tube(x,.87*k,z,.32*k,2*k,.32*k,wood)
 ball(x,2.45*k,z,2.1*k,2.9*k,2.1*k,'39856b')
 ball(x+.42*k,2.03*k,z+.28*k,1.55*k,1.6*k,1.45*k,'70ac65')
}
import {buildRush} from './rush.mjs'
buildRush({box,tube,ball,light,shape,group,pack})

function chevron(x,z,y=.016){
 for(let sign of [-1,1])box(x+sign*.4,y,z,.98,.025,.24,paper,-sign*.48)
}
const movingGate=group(()=>{
  box(0,0,0,1,1,1,red)
  for(let i=-4;i<=4;i++)box(i*.108,0,0,.036,1.04,1.05,paper)
  tube(0,-.1,0,.14,2,.14,ink)
  tube(0,1,0,.1,.32,.1,gold)
  for(let side of [-1,1])ball(side*.49,0,0,.078,1.36,1.4,'ff7c48')
})
import {dressHop} from './hop.mjs'
const objects=['书本','咖啡杯','校园巴士','售货机','篮球场','毕业帽','外卖柜','木栈板','校园钟楼','唱片机','五人球场','蓝莓松饼']
const hopModels=Object.fromEntries(objects.map((n,i)=>['step'+i,group(()=>{
 switch(i){
 case 0:
  for(let j=0;j<3;j++){
   let y=-.14-j*.31,c=[teal,red,navy][j]
   box(0,y,0,2.6,.29,2.6,c);box(.09,y,.04,2.47,.19,2.54,paper)
  }
  box(-.93,.018,0,.06,.028,2.5,gold);box(.2,.02,.11,1.05,.03,.54,paper);break
 case 1:
  tube(0,-.65,0,2.55,1.3,2.55,paper);tube(0,.005,0,2.26,.024,2.26,'864627')
  for(let j=0;j<3;j++)ball(.1,-.005,-.42+.38*j,1.1-j*.22,.066,.31,'f4cc92')
  shape('a',1.28,-.61,0,1.14,.9,2.8,paper);tube(0,-1.33,0,2.98,.12,2.98,paper);break
 case 2:
  box(0,-.72,0,2.6,1.45,2.6,gold);box(0,-.52,0,2.62,.58,2.62,ink)
  for(let s of [-1,1])for(let t of [-1,1]){
   box(s*1.31,-.57,t*.68,.06,.72,.09,gold)
   ball(s*1.18,-1.37,t*.79,.4,.6,.61,ink)
  }
  for(let s of [-1,1])box(s*.82,-1,1.32,.45,.21,.08,paper);break
 case 3:case 6:
  box(0,-1.45,0,2.6,2.9,2.6,i===6?gold:red)
  for(let j=0;j<3;j++)for(let k=0;k<3;k++){
   box(j*.72-.82,-.57-k*.75,1.31,.65,.68,.06,i===6?paper:navy)
   box(j*.72-.82,-.64-k*.75,1.36,.22,i===6?.08:.37,.05,i===6?ink:mint)
  }break
 case 4:
  box(0,-.45,0,2.6,.9,2.6,'ec8847')
  for(let s of [-1,1])box(s*1.07,.01,0,.07,.024,2.31,paper)
  tube(0,.01,0,1.22,.03,1.22,paper);tube(0,.03,0,1.07,.02,1.07,'ec8847')
  box(0,.72,-1.38,.1,1.7,.1,ink);box(0,1.44,-1.38,.86,.58,.1,paper);tube(0,1.24,-1.1,.42,.06,.42,red);break
 case 5:
  box(0,-.09,0,2.6,.18,2.6,ink);tube(0,-.51,0,1.75,.88,1.75,navy)
  box(.66,.018,0,1.36,.04,.064,gold);tube(1.34,-.34,0,.13,.75,.13,gold);break
 case 7:
  for(let j=-2;j<=2;j++)box(j*.53,-.12,0,.495,.24,2.6,j%2?wood:'db9f62')
  for(let s of [-1,1])tube(.91*s,-.58,0,.68,2.5,.68,teal,1.57,1.57)
 }
})]))
hopModels.vapor=group(()=>ball(0,0,0,1,1,1,'fffdf1'))
hopModels.ball=group(()=>ball(0,0,0,1,1,1,'fc6b26'))
const clouds=dressHop({box,tube,ball,shape,group,light,hopModels})
pack('hop','跳跳校园',1,100,['无限挑战','双人竞速','限时积分','好友接力'],[{name:'云上课间',parts:[]}],hopModels,'按住空格或画面蓄力，松开跳跃 · 中心落地连续加分',{objects,reach:7,radius:1.3,clouds})

function furniture(i){
 let c=[wood,navy,red,teal][i]
 return group(()=>{
  if(i===1){box(0,.42,0,.98,1.36,.21,teal);box(0,.45,.11,.87,1.17,.04,paper);box(-.16,.64,.148,.42,.43,.04,red)}
  else {box(0,.12,0,1,.56,1,c);box(0,.43,0,1.02,.085,1.04,i?paper:'efc79b')}
  for(let s of [-1,1]){box(.39*s,-.27,0,.085,.51,.72,ink);box(.49*s,.13,0,.08,.08,1.02,gold)}
  if(i===3)for(let j=-1;j<=1;j++)tube(.23*j,.74,0,.14,.6,.39,'93e6e1')
  if(i===2){box(0,.64,0,.47,.37,.8,wood);ball(0,1,0,.29,.5,.71,gold)}
 })
}
const cargo={gate:movingGate,crate:group(()=>{box(0,0,0,1,1,1,'cb8651');box(0,0,0,.23,1.01,1.01,'f5cc92');box(.23,.1,.515,.31,.28,.03,paper)})}
const moving=['新生入住','社团招新','毕业典礼','实验室搬迁'].map((name,i)=>{
 cargo['load'+i]=furniture(i)
 let walls=[[-6.2,0,.4,20],[6.2,0,.4,20],[0,10,12,.38],[0,-10,12,.38],[-3.8,0,4.4,.45],[3.8,0,4.4,.45]]
 return {name,walls,parts:group(()=>{
  let tint=[wood,teal,navy,'4f8392'][i]
  box(0,-.51,0,13,.79,21,ink)
  for(let j=0;j<20;j++){
   let c=i===3?(j%2?'cedcdc':'dce6e5'):(j%2?'efd2a4':'e5bf8a')
   box(0,-.075,j-9.5,12,.15,.994,c)
   for(let x of [-4.84,4.84])box(x,.003,j-9.5,.02,.01,.97,'c69973')
  }
  box(0,.014,-7.55,10,.02,4.51,teal)
  for(let j=-4;j<=4;j+=2)chevron(j,-5.95,.045)
  for(let [x,z,w,d] of walls){
   let h=z===-10?3.2:z===10?.4:1.27
   box(x,h*.5,z,w,h,d,'f7f1db');box(x,h,z,w+.04,.11,d+.05,tint)
   box(x,.21,z,w+.02,.35,d+.02,tint)
  }
  for(let j=-2;j<=2;j++){
   box(j*2.22,1.98,-9.72,1.86,1.79,.13,tint)
   box(j*2.22,2,-9.63,1.62,1.58,.08,'b3e5ec')
   box(j*2.22,2,-9.58,.1,1.58,.045,paper)
  }
  for(let s of [-1,1]){
   tube(s*1.6,.94,0,.24,1.88,.24,red)
   box(s*12,-1.8,0,12,.16,32,'88b78c')
   box(s*8.55,-1.68,0,2,.12,31,'ebdab6')
   for(let j=0;j<7;j++){
    box(s*8.55,-1.59,4.15*j-12,2.02,.04,.06,'b6ae93')
    ball(s*(10.8+j%2),-1.36,j*4-12,3,1.92,2.84,j%2?'6da267':'509477')
   }
   tree(s*12,-5,1.1);tree(s*12,5,1.46)
   for(let z of [-6,6]){
    box(s*6.46,.14,z,.72,.44,3.53,wood)
    for(let k=0;k<7;k++){
     let cx=s*6.46,cz=z+k*.47-1.43
     ball(cx,.58,cz,.6,.54,.5,'59905d')
     ball(cx,.88,cz,.28,.21,.31,k%2?gold:red)
    }
   }
   for(let k of [-1,1]){
    let z=k*2.2
    box(s*6.13,1.76,z,.31,1.03,1.33,tint)
    box(s*6.13,2.32,z,.5,.15,1.45,paper)
   }
  }
  for(let j=0;j<4;j++){
   box(0,-.23,10.45+j*.55,5,.49-j*.07,.54,'c6ad8c')
   box(0,.034-j*.04,10.45+j*.55,5,.037,.15,paper)
  }
  for(let j=0;j<=3;j++)box(0,i===0?.04*(4-j):.015,2.6+j*.49,3.2,i===0?.08*(4-j):.024,.47,j%2?gold:paper)
  if(i===1)for(let j=-5;j<=5;j++)box(j,3.2-Math.cos(j*.32)*.58,-9.38,.48,.67,.09,j%2?gold:red,0,j*.04)
 })}
})
pack('move','搬家大作战',2,210,['合作搬运'],moving,cargo,'WASD 移动 · E 抓取 / 松开 · 两人抬大家具 · F 转向 · 送至绿色区域')

import {buildOrbit} from './orbit.mjs'
buildOrbit({box,tube,ball,light,shape,group,pack})
