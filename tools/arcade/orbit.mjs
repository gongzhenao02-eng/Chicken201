// Dark Orbit. One metre per unit, +Z faces the camera in both clients.
import {shipPlan,fixtureInstaller} from './orbit-layout.mjs'
import {fitRoom} from './orbit-fittings.mjs'

export function buildOrbit({box,tube,ball,light,shape,group,pack}){
 const stations=[['中央实验室',0,0],['能源舱',-10,-10],['医疗室',0,-10],['生态舱',10,-10],
  ['通讯中心',10,0],['观测台',10,10],['仓储区',0,10],['维修通道',-10,10],
  ['左舷气闸',-30,0],['右舷机库',30,0],['指挥舰桥',0,-30],['雷达阵列',-10,-20],
  ['星图导航',10,-20],['离子引擎',-20,30],['等离子引擎',20,30],['跃迁核心',0,30]]

 const gold='ffbf37',mint='64dbc6',ice='8ae4f2',paper='fff6df',red='fa5946',ink='15273d',steel='738ca6'
 const colors=[gold,'ff6358',ice,'6af4ad','d193ff','80acff','ffcf58','ff9146',
  'ff9981','6adfff','fff1a1','64ecd9','96a3ff','42cbff','ff779b','ce86ff']
 const labels=['实验','能源','医疗','生态','通讯','观测','仓储','维修','气闸','机库','舰桥','雷达','导航','离子','等离','跃迁']
 // Each cell is [world X, world Z, name, station or -1, accent, compact map label].
 const cells=stations.map(([name,x,z],id)=>[x,z,name,id,colors[id],labels[id]])
 const passages=[
  [-10,0,'联络廊','联络'],[0,-20,'前庭','前庭'],[-20,-10,'冷却室','冷却'],[20,-10,'育种室','育种'],
  [-20,0,'减压舱','减压'],[20,0,'停机坪','停机'],[-30,10,'回收间','回收'],[-20,10,'左翼廊','左翼'],
  [20,10,'右翼廊','右翼'],[30,10,'装配间','装配'],[-30,20,'燃料舱','燃料'],[-20,20,'蓝塔','蓝塔'],
  [0,20,'磁悬廊','磁悬'],[20,20,'赤塔','赤塔'],[30,20,'聚变舱','聚变']
 ]
 for(const [x,z,name,label] of passages)cells.push([x,z,name,-1,'7598b0',label])
 const {walls,bounds,panels,hull,portals,gates,segments,polygons,routes}=shipPlan(cells)
 const install=fixtureInstaller({shape,cells,portals,bounds,polygons,routes})
 const steelwork=bounds.length
 const fittings={box,tube,ball,light,shape,group}
 // Hull, inset panel and lane paint. Bright subjects stay legible on the darker routes.
 const decks=[
  ['4b6384','344460','5790ac'],['88444e','512f44','c34e45'],['82aab9','507a92','c2ebf3'],
  ['347b72','2a4859','54bb87'],['685899','413664','a87bd5'],['345782','203758','5c80bc'],
  ['927050','58443c','ce9849'],['6e5050','403a49','cf7042'],['446273','2b4151','6a9baa']
 ]
 const sides=[-1,1],pi=Math.PI
 function ring(x,y,z,r,n,w,d,c){
  for(let k=0;k<n;k++){
   const a=k*2*pi/n
   light(x+Math.sin(a)*r,y,z+Math.cos(a)*r,w,.021,d,c,a)
  }
 }
 // Flush floor projectors keep the interaction zone walkable.
 function terminal(x,z,i,c){
  tube(x,.025,z,3.35,.068,3.35,ink)
  tube(x,.061,z,2.96,.025,2.96,decks[i][0])
  ring(x,.078,z,1.58,16,.44,.065,c)
  ring(x,.089,z,1.31,8,.068,.22,paper)
 }
 function instrument(x,z,i,c){
  tube(x,.15,z,1.64,.22,1.64,ink)
  tube(x,.345,z,1.23,.32,1.23,steel)
  tube(x,.54,z,1.48,.14,1.48,ink)
  tube(x,.618,z,1.12,.027,1.12,'294563')
  ring(x,.634,z,.615,12,.245,.092,c)
  for(const side of sides){
   box(x+side*.72,.46,z,.19,.67,.42,'aec8db')
   light(x+side*.72,.804,z,.13,.036,.31,c)
   light(x+side*.72,.52,z+.214,.059,.31,.035,c)
  }
  box(x,.414,z+.674,.81,.23,.43,ink)
  light(x-.115,.538,z+.7,.45,.024,.152,c)
  light(x+.25,.538,z+.7,.128,.025,.146,paper)
  for(let k=-2;k<=2;k++)light(x+k*.118,.433,z+.897,.06,.034,.02,k>0?c:paper)
  if(i===0||i===5){
   ball(x,1.16,z,.71,.71,.71,c)
   for(let k=0;k<16;k++){
    const a=k*pi/8,u=.62*Math.cos(a)
    light(x+u,1.16+u*.4,z+.48*Math.sin(a),.092,.043,.092,k%4?c:paper)
   }
   ball(x-.58,.93,z-.15,.16,.16,.16,paper)
  }else if(i===1){
   for(const s of sides)light(x+s*.087,1.15+s*.17,z,.17,.5,.14,c,0,-.61)
   light(x,1.15,z,.37,.105,.152,gold)
  }else if(i===2){
   light(x,1.16,z,.64,.21,.22,c);light(x,1.16,z,.21,.64,.21,c)
  }else if(i===3){
   for(const side of sides)ball(x+side*.14,1.17,z,.23,.57,.32,side===1?mint:'a8e773',0,-side*.64)
  }else if(i===4){
   for(let k=-2;k<=2;k++)light(x+k*.14,1.16,z,.08,.64-Math.abs(k)*.21,.13,c)
  }else if(i===7){
   tube(x,1.16,z,.55,.16,.55,c,pi/2,pi/2)
   tube(x,1.16,z+.055,.266,.122,.266,ink,pi/2,pi/2)
   for(let k=0;k<8;k++){
    const a=k*pi/4
    light(x+.3*Math.cos(a),1.16+.3*Math.sin(a),z,.14,.132,.091,c,0,a)
   }
  }else if(i===8||i===9){
   for(const s of sides)for(const k of sides)
    light(x+k*.208,1.15+s*.159,z,.11,.456,.106,c,0,k*s*.68)
  }else if(i===10||i===12){
   for(const s of sides)light(x+s*.148,1.18,z,.125,.68,.12,c,0,s*.48)
   light(x,1.084,z,.413,.09,.08,paper)
  }else if(i===11){
   ball(x,1.07,z,.165,.165,.165,paper)
   for(const r of [.28,.47])for(let k=-3;k<=3;k++)
    light(x+r*Math.sin(k*.326),1.07+r*Math.cos(k*.326),z,r*.25,.068,.077,c,0,-k*.326)
  }else if(i>=13){
   for(let k=0;k<6;k++){
    const a=k*pi/3
    light(x+.3*Math.cos(a),1.16+.3*Math.sin(a),z,.29,.112,.14,c,0,a+.79)
   }
   ball(x,1.16,z,.32,.32,.32,paper)
  }else{
   light(x,1.16,z,.47,.47,.47,c,.78,.68)
   light(x,1.16,z+.36,.14,.14,.04,paper,0,.78)
  }
 }
 // Give each working area an individual floor finish. Matching paint joins
 // spaces that share a hangar, engine gallery, garden or transfer lane.
 const plating=['405479','844045','709dab','327a67','654d88','31507d','785348','625057',
  '744353','235576','395373','276164','364a7b','244b71','82445d','4e356b',
  '344764','374875','773c42','387964','394957','214d70','435943','304559',
  '334a71','245675','52513b','234967','70504a','674040','6b3c41']
 function room(cell,index){
  const [x,z,,id,c]=cell
  const i=id<0?8:[0,1,2,3,4,5,6,7,7,6,0,4,5,2,1,4][id]
  // Size markings to the inscribed radius. No rectangular backing plates
  // or painted lanes can project beyond an angled hull.
  const poly=polygons[index]
  const radius=Math.min(...poly.map(([a,b],j)=>{
   const [u,v]=poly[(j+1)%poly.length],dx=u-a,dz=v-b
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
   return Math.hypot(a+t*dx-x,b+t*dz-z)
  }))-.38
  if([0,4,5,10,11,12,13,14,15,17,24].includes(index)){
   const r=Math.min(radius,index===0?3.75:index%2?2.96:3.36)
   tube(x,.002,z,r*2,.014,r*2,ink)
   tube(x,.009,z,r*1.82,.015,r*1.82,plating[index])
   ring(x,.016,z,r*.964,24,index%2?.35:.551,.058,c)
   for(const sign of sides)light(x+sign*r*.787,.025,z,.1,.016,.71,paper)
  }else if([9,18,21,22,25,26,27,28,29,30].includes(index)){
   const east=[9,18,21,29,30].includes(index)
   const stripe=(u,v,w,d,col)=>light(x+(east?v:u),.018,z+(east?u:v),east?d:w,.02,east?w:d,col)
   const width=Math.min(1.58,radius*.55),run=2*Math.sqrt(radius*radius-width*width)
   box(x,-.037,z,east?run:width*2,.089,east?width*2:run,ink)
   for(const sign of sides){
    stripe(sign*width*.86,0,.068,run,c)
    for(let k=-4;k<=4;k++)stripe(sign*width*.65,k*run/10,.26,.069,k%3?'53728a':paper)
   }
  }else{
   const r=Math.min(radius*.7,3.83)
   for(const s of sides)for(const n of sides){
    box(x+s*r*.5,.003,z+n*r*.5,r*.92,.024,r*.92,decks[i][1])
    box(x+s*r*.5,.012,z+n*r*.5,r*.86,.022,r*.86,plating[index])
    for(let k=0;k<3;k++)light(x+s*(.48+k*.199),.035,z+n*r*.67,.081,.014,.322,c,-.49*s*n)
   }
  }
  if(id>=0)terminal(x,z,i,c)
  fitRoom({...fittings,placeAssembly:install(index)},cell,index,bounds)
 }
 // The drive bells sit below the aft deck, nestled between the engine bays.
 function drive(x,c){
  const barrel=(z,r,length,color)=>tube(x,-1.84,z,r,length,r,color,pi/2,pi/2)
  barrel(35.76,3.12,2.63,ink)
  barrel(36.42,2.92,2.32,'344d70')
  for(let k=0;k<4;k++)barrel(36.13+.49*k,2.91-.22*k,.23,k%2?'2b4055':'819caf')
  barrel(37.83,2.14,.41,'112940')
  barrel(38.03,1.92,.29,c)
  for(let k=-2;k<=2;k++){
   const length=1.33-.29*Math.abs(k)
   light(x+k*.32,-1.85,38.06+length*.5,.27,.55,length,k===0?paper:c)
  }
 }
 function exterior(){
  for(const [u,v,sx,sz,length] of hull){
   const yaw=-Math.atan2(sx,-sz)
   const plate=(f,y,w,h,d,tint)=>box(u+sx*f,y,v+sz*f,w,h,d,tint,yaw)
   plate(.54,-.34,length*.92,2.26,.64,'344962')
   plate(.47,1.25,length*.9,1.21,.48,'647e99')
   plate(.41,2.41,length*.89,.77,.38,'293d57')
   light(u+sx*.73,1.35,v+sz*.73,length*.64,.17,.057,sx<0?'ff7769':mint,yaw)
  }
  drive(-20,'39cbff')
  drive(20,'ff6b94')
  drive(0,'ab85ff')
 }
 // Flush twin service rails with segmented diffusers follow the surveyed
 // centrelines. Lay shared sections once, leaving terminals and door text clear.
 function galleries(){
  const laid=[]
  for(const [i,{points}] of routes.entries()){
   const hue=['79edde','ffda79','59e6ff','8affb7','6edbff','d093ff','ff829a'][i]
   for(let j=1;j<points.length;j++){
    const [ax,az]=points[j-1],[bx,bz]=points[j],dx=bx-ax,dz=bz-az
    const length=Math.hypot(dx,dz),yaw=-Math.atan2(dz,dx),n=Math.ceil(length/1.46)
    for(let k=0;k<n;k++){
     const x=ax+dx*(k+.5)/n,z=az+dz*(k+.5)/n
     if(cells.some(([u,v])=>Math.hypot(x-u,z-v)<3.65))continue
     if(portals.some(([u,v])=>Math.hypot(x-u,z-v)<1.48))continue
     if(laid.some(([u,v])=>Math.hypot(x-u,z-v)<.99))continue
     laid.push([x,z])
     const span=length/n
     for(const s of sides){
      const u=x+dz/length*.72*s,v=z-dx/length*.72*s
      box(u,.006,v,span*.98,.014,.186,ink,yaw)
      light(u,.016,v,span*.76,.008,.058,hue,yaw)
      light(u+dx/n*.418,.016,v+dz/n*.418,.036,.009,.104,paper,yaw)
     }
     if(k%3===1)for(const s of sides)
      light(x+dz/length*.127*s,.009,z-dx/length*.127*s,.334,.011,.071,hue,yaw-s*.86)
    }
   }
  }
 }
 const lab=group(()=>{
  exterior()
  for(const [x,z,w,d,h,yaw] of panels){
   const outer=h>2.5
   box(x,h*.5,z,w,h,d,outer?'233e58':'253651',yaw)
   box(x,.369,z,w,.656,d+.061,'536d87',yaw)
   light(x,.752,z,w,.054,d+.102,outer?'a7c8e2':'63b4cb',yaw)
   box(x,h,z,w+.048,.115,d+.082,steel,yaw)
   if(w>2.6){
    light(x,h-.34,z,w-.37,.062,d+.016,outer?'85bad8':'486182',yaw)
    for(const s of sides){
     const k=(w*.5-.23)*s
     box(x+Math.cos(yaw)*k,h*.546,z-Math.sin(yaw)*k,.24,h*.812,d+.118,ink,yaw)
    }
   }
  }
  for(const [[u,v],[p,q],a,b] of gates){
   const hue=cells[b][4],dx=p-u,dz=q-v
   const yaw=-Math.atan2(dz,dx),width=Math.hypot(dx,dz)
   for(const [x,z] of [[u,v],[p,q]]){
    tube(x,1.12,z,.54,2.26,.54,ink)
    tube(x,1.35,z,.552,1.12,.552,hue)
    light(x,2.27,z,.35,.027,.35,paper,yaw)
    for(const y of [.52,2.028])tube(x,y,z,.57,.043,.57,y>1?paper:'7295ab')
   }
   for(const sign of sides){
    const x=(u+p)/2+dz/width*sign*.16,z=(v+q)/2-dx/width*sign*.16
    light(x,.036,z,width-.4,.018,.078,cells[(Math.abs(dz)>Math.abs(dx)?sign:-sign)<0?a:b][4],yaw)
   }
  }
  galleries()
  cells.forEach(room)
 })
 const models={
  // Local wrist display folds up beside the user's free hand.
  wrist:group(()=>{
   box(0,0,0,.83,.48,.048,ink)
   box(0,0,.028,.75,.4,.018,'1b526a')
   for(const sign of sides){
    light(0,sign*.222,.026,.84,.022,.024,ice)
    light(sign*.399,0,.028,.019,.43,.024,ice)
   }
   for(let i=0;i<9;i++)light(.033+i*.036,0,.047,.021,.086+.18*Math.abs(Math.cos(i*1.23)),.018,mint)
   for(let i=0;i<12;i++)light(-.173+.129*Math.cos(i*pi/6),.125*Math.sin(i*pi/6),.049,.044,.021,.015,i<8?ice:steel,0,i*pi/6+pi/2)
   light(-.17,0,.045,.058,.058,.021,gold,0,pi/4)
   box(-.22,-.268,0,.184,.082,.054,steel)
  }),
  beacon:group(()=>{
   tube(0,.08,0,1.07,.16,1.07,ink)
   box(0,.27,0,.59,.3,.42,'ff8a40',.23)
   ring(0,.108,0,.84,10,.34,.095,'ff713b')
   light(0,.77,0,.41,.41,.14,red,0,pi/4)
   light(0,.77,.08,.12,.12,.04,paper,0,pi/4)
  }),
  checked:group(()=>{
   light(-.19,1.905,0,.36,.115,.13,'72ffba',0,-.74)
   light(.087,2,0,.64,.115,.13,'72ffba',0,.83)
  }),
  warning:group(()=>{
   ring(0,.101,0,1.76,12,.65,.16,'ff582e')
   light(0,2.08,0,.17,.53,.17,'ff5b37')
   light(0,1.64,0,.17,.17,.17,paper)
  })
 }
 pack('orbit','暗星计划',5,600,['阵营推理'],[{name:'星环号科研舰',walls,bounds,cells,portals,gates,routes,polygons,plating,segments,steelwork,parts:lab}],models,
  'WASD 移动 · E 校准 / 维修 · R 报告 · M 会议 · Q 破坏 · F 淘汰',{stations,instruments:stations.map((_,i)=>group(()=>instrument(0,0,i,colors[i])))})
}
