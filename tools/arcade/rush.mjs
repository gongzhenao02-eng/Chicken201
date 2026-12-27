// Lake Circuit. Data only. Model-space colliders stay in ArcadeMatch.Rush.
// x = transverse barrel, t = flat ring, a = vertical ring, f = rubber, v = vinyl.
export function buildRush({box:b,tube:c,ball:s,light:l,shape,group,pack}){
 const white='fffaf1',blue='1764df',navy='10295e',ink='18244a',red='ff226a',orange='ff7141',
       sun='ffca10',lemon='fff05d',foam='80fff2',aqua='08bad2',mint='00cba6',pink='ff2682',rubber='343065'
 const span=120,expertSpan=240,tiles=span/6-1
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
 const backdrop=span=>group(()=>{
  shape('w',0,-2.45,-span/2,255,.5,span+186,'40c5e3')
  for(let j=0;j<29;j++){
   const angle=j*2*pi/29,x=sin(angle)*(53+j%5*4),z=-span/2+cos(angle)*(span/2+37)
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
   for(let j=0;j<=span/30;j++){
    const z=6-j*29,x=side*(27+j%3*3)
    s(x,-2.45,z,14,2,10,'ffe4ad')
    s(x,-1.9,z,12.4,1.7,9,'85e6aa')
    for(let k=-1;k<=1;k++){
     const X=x+k*2.38,H=2.8+(k+1+j)%3*1.24
     c(X,-.2,z,.29,2.2,.29,'b87b61')
     s(X,H*.39,z,2.56,H,2.73,k===0?'48d4bf':'8ae79a')
    }
   }
   if(span===expertSpan)continue
   for(let j=0;j<3;j++){
    const x=side*(18+j%2*5),y=6.8+(j+1)%2*3.4,z=-27-j*38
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
  if(span!==expertSpan)for(let i=0;i<8;i++){
   const x=(i%2?1:-1)*(7+i*1.36),y=5.7+1.32*sin(i*2.3),z=-26-12*i
   motion[i%2].push(...group(()=>{
    for(let d of both){
     vinyl(x+d*.88,y+.24,z,1.94,.16,.88,white,d*.34,d*.34)
     vinyl(x+d*1.62,y+.51,z+.27,.44,.17,.9,i%3?pink:orange,d*.34,d*.34)
    }
    s(x,y,z,.49,.48,2.1,i%3?lemon:mint)
   }))
  }
  // A single campus landmark beyond the finish line.
  c(0,-1,-span-23,29,2.13,26,'78d9c0')
  c(0,1.8,-span-23,15,4.6,14,'b8edfa')
  for(let y of [.36,2,3.68])c(0,y,-span-23,15.8,.28,14.7,white)
  s(0,3.92,-span-23,13,11,13,'7bcfee')
  halo(0,10,-span-23,6,6,1.86,sun,.6,.15)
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
 const courseEnds=span=>group(()=>{
  for(let z of [0,-span]){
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
  if(span!==expertSpan)for(const z of [-18,-42,-72,-96])banner(z,1)
  banner(-span,3)
  if(span===expertSpan)return
  for(const z of [-57,-87,-111])for(const side of both){
   const x=side*6.95
   vinyl(x,1.35,z,1.4,6.1,1.6,'3744be')
   for(let j=0;j<4;j++)vinyl(x,.24+1.22*j,z,1.47,.61,1.67,j%2?foam:pink)
   vinyl(x-side*.84,4.95,z,3.68,1.42,1.6,lemon,0,-side*.52)
   stripes(x,2.31,z+.87,1.35,-side,white)
  }
 })
 const platforms=['0786eb','7048de','00aeb9','19a6f4','444bd1','2f8cd8','0bab9e','cb407c','5741bc','087d97','be4ba3','352b71','119a99','32279d','bc5847']
 const vista=backdrop(span),expertVista=backdrop(expertSpan),lanes=courseEnds(span),expertLanes=courseEnds(expertSpan)
 const models={}
 // A stepped time trial above the water and a wider slalom in the cove.
 for(const key of ['gold','azure']){
  const fast=key==='gold'
  models[key]=group(()=>{
   vinyl(0,-.48,0,.988,.74,.985,fast?'ae3b53':'283ea7')
   mat(0,-.14,0,1,.28,1,fast?'ff9c15':'0089c7')
   for(const side of both){
    b(side*.42,.017,0,.026,.03,.94,fast?lemon:foam)
    for(let i=-1;i<=1;i++)b(side*.471,.01,i*.30,.057,.054,.189,i===0?white:fast?pink:mint)
    if(fast){
     c(side*.32,-1.22,0,.098,1.98,.081,navy)
     c(side*.32,-1.14,0,.109,.23,.088,white)
    }
   }
   if(fast){
    for(let j of both)arrow(0,.031,j*.107,.53,.082,white)
   }else for(let side of both)ring(side*.21,.027,0,.11,.16,.09,foam)
  })
 }
 models.boost=group(()=>{
  vinyl(0,0,0,1,.086,1,navy)
  for(let i=-1;i<=1;i++)arrow(0,.075,i*.276,.65,.118,lemon)
 })
 models.beacon=group(()=>{
  for(const side of both){
   c(side*1.45,.48,0,.115,1.12,.115,navy)
   c(side*1.45,.73,0,.137,.35,.137,orange)
   s(side*1.45,1.14,0,.33,.33,.33,lemon)
  }
  for(let n=0;n<3;n++)arrow(0,.07,n*.43,1.45,.25,n===0?white:sun)
 })

 for(let i=0;i<platforms.length;i++){
  if(i===5)continue
  models['deck'+i]=group(()=>{
   if(i===9){
    vinyl(0,-.52,0,1,.89,.97,navy)
    for(let j=-2;j<=2;j++)mat(0,-.108,.201*j,.988,.216,.195,j%2?'f39452':'ffb560')
    for(let d of both){barrel(.454*d,-.19,0,1.05,.56,.129,'13d5e1',pi/2);b(.35*d,.032,0,.026,.064,.92,white)}
    arrow(0,.022,0,.39,.16,white);return
   }
   vinyl(0,-.55,0,.991,.71,.998,i===14?'652e47':'5439cc')
   mat(0,-.184,0,1,.368,1,platforms[i])
   for(let side of both){
    const col=i===3?pink:i===11?foam:i===12?'ff7c36':sun,w=i===3?.111:.073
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
   if(i===11){
    for(let d of both)for(let j=-2;j<3;j++)b(.36*d,.019,j*.19,.05,.04,.106,j%2?pink:foam,.37*d)
   }else if(i===14){
    ring(0,.015,0,.72,.108,.72,sun)
   }else if(i===3||i===1){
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
 // Paired pennants and a luminous stripe. Tint is selected per player.
 for(const [key,tint] of [['checkpoint','ffab18'],['saved','28ebad']]){
  models[key]=group(()=>{
   b(0,.028,0,.87,.052,.68,navy)
   b(0,.062,0,.87,.022,.42,tint)
   for(let i=-5;i<=5;i++)b(i*.075,.079,0,.035,.015,.22,white)
   for(const dir of both){
    const x=dir*.455
    c(x,.46,0,.059,.9,.5,navy)
    c(x,1.57,0,.024,2.45,.21,white)
    s(x,2.86,0,.05,.37,.37,tint)
    vinyl(x+dir*.065,2.29,0,.137,.75,.16,tint)
    b(x+dir*.072,2.29,.091,.073,.14,.025,white)
    b(x+dir*.072,2.29,.093,.016,.47,.024,white)
   }
  })
 }
 models.takeoff=group(()=>{
  for(const x of [-2.5,0,2.5]){
   arrow(x,.037,.14,1.72,.21,navy)
   arrow(x,.054,.08,1.7,.2,lemon)
   arrow(x,.055,-.26,1.7,.15,white)
  }
 })
 // Challenge kit: all widths and angles are driven by the server props.
 models.rail=group(()=>{
  for(const k of both){
   barrel(0,0,k*.93,1,.25,.25,navy)
   barrel(0,.045,k*.93,.98,.18,.18,foam)
   for(const side of both)s(side*.49,0,k*.93,.052,.55,.55,sun)
  }
 })
 models.loop=group(()=>{
  halo(0,0,0,1,1,1.44,sun)
  halo(0,0,-.02,1.094,1.094,.82,pink)
  halo(0,0,.023,.911,.911,.48,white)
  for(let k=0;k<8;k++){
   const a=k*pi/4
   s(.51*cos(a),.51*sin(a),.058,.084,.084,.08,k%2?white:lemon)
   if(k%2===0)vinyl(.61*cos(a),.61*sin(a),0,.107,.124,.085,orange,0,a+.78)
  }
 })
 models.wall=group(()=>{
  vinyl(0,0,0,1,.998,1,'482998')
  vinyl(0,.01,.046,.968,.90,1,'ef3e82')
  for(const side of both){
   vinyl(side*.467,0,.03,.061,1.016,1.12,lemon)
   for(let j=0;j<4;j++)b(side*.467,-.35+j*.22,.61,.062,.086,.025,navy,0,side*.1)
  }
  for(let k=-1;k<=1;k++)vinyl(0,k*.23,.521,.794,.161,.106,'ff8767')
 })
 models.case=group(()=>{
  halo(0,0,0,3.76,3.76,6.1,navy)
  halo(0,0,.21,3.62,3.62,2.35,orange)
  halo(0,0,.32,3.47,3.47,1.32,white)
  c(0,-1.93,0,.79,2.1,.79,'304b96')
 })
 models.fan=group(()=>{
  for(let k=0;k<6;k++){
   const a=k*pi/3
   vinyl(.977*cos(a),.977*sin(a),0,1.23,.57,.13,k%2?'7afafa':white,0,a+.19)
  }
  s(0,0,.1,1,1,.74,sun);s(0,0,.42,.47,.47,.21,pink)
 })
 models.stream=group(()=>{
  for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)arrow(j*1.57,0,k*1.79,1.18,.218,k?foam:lemon)
 })
 // Dark wells are non-solid. Warning plates display a cross before submerging.
 for(const [key,tint] of [['live','2fe4b0'],['warn','ff5c2e'],['ghost','372e7a']]){
  models[key]=group(()=>{
   vinyl(0,-.445,0,.995,.73,.995,'433891')
   vinyl(0,-.163,0,.989,.325,.989,tint)
   for(const sign of both){
    b(.437*sign,.012,0,.019,.022,.89,key==='ghost'?'8c6df8':white)
    b(0,.012,.434*sign,.875,.022,.014,key==='ghost'?'8c6df8':white)
   }
   if(key==='live')arrow(0,.033,0,.55,.063,white)
   else for(const sign of both)b(0,.033,0,.608,.032,.052,key==='ghost'?'9277f2':lemon,.78*sign)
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
  c(0,.06,0,.122,.64,2.34,sun)
  c(0,.39,0,.105,.08,2.02,navy)
  c(0,.44,0,.084,.06,1.615,white)
  c(0,.49,0,.052,.04,1,red)
  for(let i of both)b(i*.029,.12,1.065,.013,.29,.16,navy)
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
  ['3861cc','ae99ed','ffc774','302b92','9964ee'],
  ['008ae4','a3f6e6','ffe67a','036bab','4cffe4'],
  ['ff8d71','ffe3a3','fff7ce','5639b5','ff9cad'],
  ['34288a','a376ef','ff78af','1a196d','5386ff'],
  ['338bfb','cdf8ff','ffebac','216ace','19f4cb'],
  ['fd6899','ffd896','ffeda8','9b328d','ff91a4'],
  ['141344','8240b9','ff9a58','1c1259','bf63e5'],
  ['027fce','ffeac5','ffbf7d','077d95','4decb1'],
  ['21215e','7d70e9','67efff','211362','632df3'],
  ['412352','ff975d','fff385','482558','ee715b']
 ]
 const shore=i=>group(()=>{
  const count=i>=9?8:4
  if(i>5)i=[3,4,1,0,1,4,0,3,2][i-6]
  for(const side of both)for(let j=0;j<count;j++){
   const x=side*(13.3+2.9*(j%2)),z=-10-j*30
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
 // Secondary silhouettes break up the horizon between the tall landmarks.
 const islands=i=>group(()=>{
  for(let n=0;n<7;n++){
   const side=n%2?1:-1,z=-26-n*33,x=side*(i===12?9:12)
   if(i===9){
    s(x,-1.9,z,4.2,2.15,6.3,'ff4757')
    c(x,1.31,z,.18,7.65,.18,white)
    for(let k=0;k<6;k++){
     const w=3.66-.55*k
     b(x+w*.5,-.4+k*.9,z,w,.93,.25,k%2?white:sun)
    }
   }else if(i===10){
    s(x,8,z,4.7,5.73,4.7,n%2?orange:pink)
    ring(x,7.85,z,4.97,4.2,4.97,white)
    for(let d of both)c(x+.74*d,4.85,z,.12,2.4,.12,rubber)
    b(x,3.76,z,2,1.18,1.93,sun)
   }else if(i===11){
    // Overhead signal strips clear a jumping athlete.
    b(0,8.83,z,23,.84,.92,ink)
    for(let k=-2;k<=2;k++)l(k*4.4,8.91,z+.53,3.83,.31,.22,k%2?pink:foam)
    for(let d of both)b(d*10.33,3.31,z,.85,11.27,.81,'453294')
   }else if(i===12){
    for(let k=0;k<4;k++)b(x+side*.41,1.45,z+k,1.58,8.1,1.2,k%2?foam:'2cc8fa')
    s(x,-2,z+2,4.31,1.27,7.3,white)
    for(let d of both)s(x,-1.31,z+d,2.06,2.34,2.42,'a8f6fc')
   }else if(i===13){
    for(let k=0;k<8;k++){
     let a=k*.785
     s(x+cos(a)*1.94,-1.39,z+sin(a)*1.94,3.68,.92,1.6,n%2?'f9bbec':'b593ff',-a)
    }
    s(x,-.68,z,2.84,1.18,2.84,lemon)
    for(let k=0;k<5;k++)s(x+sin(k*2.8)*2,1.42+k*.93,z+cos(k)*2,.32,.32,.32,lemon)
   }else{
    halo(x,2.47,z,9.7,9.7,16,'ffac38')
    for(let k=0;k<12;k++){
     let a=k*pi/6
     b(x-4.68*sin(a),2.47+4.68*cos(a),z,1.28,1.88,.74,orange,0,a)
    }
   }
  }
 })
 // Meter-scale venue kits. Repeat locally with sparse positions, independent
 // of platform collision. Nothing sits above the playable corridor.
 const landmark=i=>group(()=>{
  if(i===9){
   // Harbour pilot lights, life rings and a harbour crane.
   c(0,-1.84,0,5.8,1.64,5.8,navy)
   c(0,2.56,0,3.47,7.88,3.47,white)
   for(let y of [.26,3.2,6.15])c(0,y,0,3.54,1.43,3.54,'f13951')
   c(0,6.84,0,4.77,.51,4.77,ink);c(0,7.92,0,2.96,1.72,2.96,lemon)
   for(let d of both)c(d*1.42,7.94,.47,.17,1.9,.17,navy)
   s(0,8.98,0,4.12,1.49,4.12,red)
   c(0,10,0,.14,1.3,.14,white);b(.72,10.3,0,1.45,.78,.16,sun)
   for(let d of both){halo(d*.85,1.55,1.68,1.3,1.3,2.8,orange);c(d*2.11,-.49,0,.32,2.67,.32,ink)}
  }else if(i===10){
   // Airborne observatory with a suspended star.
   for(let d=-2;d<=2;d++)s(d*1.38,1.7+.42*(d%2),0,4.63,3.28,5.42,'fff3fc')
   halo(0,5.8,0,8.26,8.26,14,'ff8e30')
   halo(0,5.8,.27,7.42,7.42,8,'fff3a6')
   for(let j=0;j<5;j++){
    const a=j*pi*.4
    vinyl(-.66*sin(a),5.93+.66*cos(a),.4,1.06,2.72,.63,sun,0,a)
   }
   s(0,5.79,.57,2.85,2.69,.95,lemon)
   for(let d of both)s(d*.46,5.92,1.03,.21,.55,.18,ink)
   for(let j=0;j<3;j++)s(j-.8,-1-j*.67,0,.61,.65,.61,white)
  }else if(i===11){
   // Neon towers and stacked illuminated wayfinding panels.
   for(let d=-1;d<2;d++){
    const h=10+4*(d+1)
    vinyl(0,h*.5-3,d*5,4.98,h,4.88,'291855')
    for(let x of both)b(x*2.43,h*.5-3,d*5,.16,h,4.45,d===0?pink:'7045dc')
    for(let j=0;j<5;j++)b(0,h-4.9-j*1.12,d*5,5.04,.27,5.04,(j+d)%2?foam:'fe47b5')
   }
   vinyl(0,4,7.64,5.4,4.7,.64,ink)
   for(let j=-1;j<=1;j++)stripes(j*1.36,4,8.01,1.48,1,lemon)
  }else if(i===12){
   // Layered sandstone mesas, snow lines and tall pines.
   for(let d=-1;d<=1;d++){
    const h=9+(1-d)*3
    c(0,h/2-3,7*d,8.6,h,8.6,'c45745')
    for(let j=0;j<4;j++)c(0,h-3.3-j*2.18,7*d,8.76,.77,8.76,j%2?'ffbd72':'ff9052')
    c(0,h-2.86,d*7,8.78,.56,8.78,'8ad976')
    for(let j=0;j<3;j++)s(0,h-2+j*.8,d*7,2.84-j*.72,2.55,2.84-j*.72,'149a8b')
   }
  }else if(i===13){
   // Moonlit water garden. Luminous mushrooms rise from lily rafts.
   c(0,-1.99,0,9,.61,9,'167692')
   for(let d=-1;d<=1;d++){
    const h=d===0?7.8:4.35,x=d*3.3
    c(x,h*.5-2,0,1.18,h,1.18,'9bcaff')
    s(x,h-2,0,5.1,2.74,5.12,d===0?'dc46ef':'5f69ff')
    ring(x,h-2.16,0,5.14,3.4,5.14,foam)
    for(let k=-1;k<2;k++)s(x+k*1.25,h-1.29,1.94-.33*Math.abs(k),.61,.65,.52,white)
    s(x,h+.46,0,.72,.72,.72,'f7ff82')
   }
  }else{
   // Clockwork aqueduct. A pair of offset hands inside a brass bezel.
   vinyl(0,1.51,0,3.86,8.2,3.86,'39316a')
   for(let d of both)b(d*1.54,1.54,0,.34,7.5,4.03,'eb8640')
   barrel(0,6.91,0,1.8,9.1,9.1,navy,pi/2)
   halo(0,6.91,.98,9.14,9.14,17,'ffa533')
   for(let j=0;j<12;j++){
    const a=j*pi/6
    b(-3.6*sin(a),6.91+3.6*cos(a),1.06,.34,.81,.19,lemon,0,a)
   }
   vinyl(.93,7.49,1.24,2.67,.31,.25,sun,0,.56)
   vinyl(-.61,8.14,1.26,.27,3.26,.28,white,0,.46)
   s(0,6.91,1.46,.89,.89,.67,pink)
  }
 })
 const places=i=>Array.from({length:i===12||i===11?20:14},(_,j)=>{
  const side=j%2?1:-1,z=-9-Math.floor(j/2)*(i===12||i===11?24:34)-(j%2)*7
  const x=(i===12?14.5:12.8)+j%3*1.75
  return [side*x,i===10?(j%3)*1.71:0,z,-side*.62,.93+.09*(j%3)]
 })
 models.dial=group(()=>{
  c(0,-.11,0,1,.24,1,ink)
  ring(0,.032,0,.98,.46,.98,sun)
  for(let j=0;j<12;j++){
   const a=j*pi/6
   b(.384*sin(a),.053,.384*cos(a),.03,.083,.098,j%3?white:sun,a)
  }
  b(0,.084,-.125,.052,.113,.37,orange)
  b(-.115,.081,0,.27,.111,.042,white)
  c(0,.173,0,.104,.16,.104,sun)
 })
 // Route frames use a six metre centreline pitch. The two sides of the
 // overpass share X/Z at stations 10 and 30 but are on different floors.
 const spatial=['潮门群岛','逐星螺旋塔','霓虹立交','峡谷回头弯','月湾环形竞技场','钟摆浮城']
 const sample=(fn)=>{
  const raw=Array.from({length:1601},(_,i)=>fn(i/1600))
  let dist=[0]
  for(let n=1;n<raw.length;n++)dist.push(dist[n-1]+Math.hypot(raw[n][0]-raw[n-1][0],raw[n][1]-raw[n-1][1]))
  const scale=240/dist.at(-1)
  return Array.from({length:41},(_,i)=>{
   let t=i*dist.at(-1)/40,j=Math.max(1,dist.findIndex(v=>v>=t-1e-7))
   return raw[j].map((v,k)=>scale*(raw[j-1][k]+(v-raw[j-1][k])*(t-dist[j-1])/(dist[j]-dist[j-1])-raw[0][k]))
  })
 }
 const routes=[
  sample(t=>[27*sin(4*pi*t),-182*t]),
  sample(t=>[1-cos(4*pi*t),-sin(4*pi*t)]),
  sample(t=>[cos(2*pi*t),-.66*sin(4*pi*t)]),
  sample(t=>[37*(1-cos(3*pi*t)),-114*t]),
  sample(t=>[1-cos(1.88*pi*t),-sin(1.88*pi*t)]),
  sample(t=>[21*sin(5*pi*t),-186*t])
 ].map((path,n)=>path.map(([x,z],i)=>{
  let h=0
  if(n===0)h=i===0?0:Math.min(3,Math.floor((i+1)/2))
  if(n===1)h=Math.floor((i+1)/2)*1.14
  if(n===2)h=Math.max(0,Math.min(9,Math.floor((i-10)/2)*1.12))
  if(n===3)h=1.04*Math.floor(Math.min(i,40-i)/2)
  if(n===4)h=i===0?0:Math.min(1.8,.9*Math.ceil(i/2))
  if(n===5)h=Math.min(5,Math.floor((i+1)/2))
  return [x,h,z].map(v=>Math.round(v*100))
 }))
 const district=n=>group(()=>{
  // Tall, hollow beacon inside the helix and a set of suspended orbit rings.
  if(n===1||n===4){
   const x=n===1?19.1:40.63
   const height=n===1?30:11
   c(x,height/2-2,0,n===1?8:12,height,n===1?8:12,navy)
   for(let k=0;k<6;k++){
    const y=k*height/6
    c(x,y,0,n===1?8.36:12.37,.62,n===1?8.36:12.37,k%2?pink:foam)
    ring(x,y+.54,0,n===1?11:18,5,n===1?11:18,k%2?lemon:white)
   }
   s(x,height,0,7,7,7,sun)
   halo(x,height,0,10.68,10.68,13,pink,.52)
   if(n===4)for(let k=0;k<12;k++){
    const a=k*pi/6
    c(x+cos(a)*24,-1.6,sin(a)*24,2.2,5,2.2,'5754bd')
    s(x+cos(a)*24,1,sin(a)*24,2.71,2.71,2.71,k%2?foam:lemon)
   }
  }
  if(n===2){
   const x=routes[n][10][0]/100
   for(let dx of both)for(let dz of both){
    const X=x+dx*12,Z=dz*7
    c(X,4,Z,1.38,14,1.38,'2a196c')
    for(let y of [1,5,9,11])c(X,y,Z,1.53,.48,1.53,y%3?pink:foam)
   }
  }
 })
 const venue=(name,n)=>{
  const route=routes[n],placements=[]
  // Reject a decoration when another turn or a lower deck passes through it.
  for(let i=2;i<40;i+=3){
   let [x,y,z]=route[i],dx=route[i+1][0]-x,dz=route[i+1][2]-z
   for(let side of [-1,1]){
    if((n===1||n===4)&&side===1)continue
    const X=Math.round(x/100-side*dz*.028),Z=Math.round(z/100+side*dx*.028)
    if(route.some(p=>Math.hypot(X-p[0]/100,Z-p[2]/100)<(n===3||n===2?15:12)))continue
    if(placements.some(p=>Math.hypot(X-p[0],Z-p[2])<17))continue
    placements.push([X,n===1?y/100:0,Z,Math.round(Math.atan2(x-X*100,z-Z*100)*10)/10,.9])
   }
  }
  return {name,route,placements,district:n+9,theme:themes[n+9],parts:district(n)}
 }
 models.raceEnd=group(()=>{
  for(const side of both){
   c(side*4.51,2.53,0,.48,5.06,.48,pink)
   for(let y of [.34,2.46,4.51])c(side*4.51,y,0,.54,.37,.54,white)
  }
  barrel(0,5,0,9.65,1.09,1.09,navy)
  word('DKU',5,.65,.218,white)
  for(let k=0;k<2;k++)for(let j=-8;j<=8;j++)b(j*.49,.047,k*.46,.49,.048,.46,(j+k)%2?white:ink)
 })
 models.circuit=group(()=>{
  vinyl(0,-.51,0,.99,.77,.984,'373182')
  mat(0,-.145,0,1,.29,1,'157ed2')
  for(let d of both){
   b(d*.45,.013,0,.044,.025,.94,foam)
   for(let j=-1;j<=1;j++)b(d*.48,.039,j*.318,.043,.08,.215,j===0?lemon:white)
  }
  for(let a of [-1,1])arrow(0,.027,.14*a,.36,.094,a<0?white:lemon)
 })
 models.drum=group(()=>{
  c(0,-.47,0,.98,.81,.98,'4531a3')
  c(0,-.135,0,1,.27,1,'da447b')
  ring(0,.01,0,.91,.32,.91,lemon)
  for(let j=0;j<8;j++){
   const a=j*pi/4
   b(.355*sin(a),.029,.355*cos(a),.033,.051,.083,white,a)
  }
  arrow(0,.031,0,.34,.089,white)
 })
 const levels=['水上风车','失衡连桥','食堂大逃亡','湖心浮岛','体育场狂奔','最后一圈','碧波蛇形湾','晚霞快车道','星夜双旋阵','流光摆渡','云端穿环','错位闸城','逆风峡湾','潮汐棋盘','极限四重奏']
 markers.push([],lotus,relay,wheel,balance,lotus,relay,wheel,lotus,balance)
 pack('rush','校园大冲关',2,75,['欢乐积分','生存淘汰','团队赛'],levels.map((name,i)=>({
  name,theme:themes[i],marker:i>=9?landmark(i):markers[i],placements:i>=9?places(i):undefined,parts:i>=9?islands(i):i===5?group(()=>{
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
 })).concat(spatial.map(venue)),models,'WASD 移动 · 空格跳跃 / 起身 · Shift 冲刺 · F 飞扑 · E 扶起队友',{span,tiles,vista,motion,lanes,expertSpan,expertVista,expertLanes,athlete,humanoid,edition:10})
}
