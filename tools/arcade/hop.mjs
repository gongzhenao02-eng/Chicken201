// Camera-relative miniature skyline. Authored in screen metres, behind the playable layer.
export function dressHop({box:b,tube:c,ball:s,shape,group,light:l,hopModels:m}){
 const navy='213661',cream='fff3d9',pink='ff5169',gold='ffba32',mint='30d9b3',white='fffdfa'
 const ring=(...a)=>shape('t',...a)
 const add=(n,fn)=>m['step'+n].push(...group(fn))
 add(0,()=>{
  for(let i=0;i<3;i++){
   const y=-.14-i*.31
   for(const side of [-1,1]){
    b(.04,y+.069*side,1.313,2.48,.024,.028,cream)
    b(1.322,y+.042*side,.04,.02,.016,2.47,'e5bc8b')
   }
   b(-.87+i*.36,y,1.445,.19,.047,.41,[pink,mint,gold][i])
  }
  for(let j=0;j<3;j++)b(.19,.04,.005+j*.105,.76-j*.14,.012,.042,navy)
 })
 add(1,()=>{
  ring(0,.012,0,2.54,1.62,2.54,white)
  ring(0,-1.256,0,2.93,1.11,2.93,gold)
  ring(0,-.26,0,2.61,1.05,2.61,'19bbab')
  for(let side of [-1,1])s(-.02,.028,.34*side,.43,.034,.25,cream,.6*side)
  for(let j=0;j<16;j++){
   let a=j*Math.PI/8
   s(.93*Math.cos(a),.029,.93*Math.sin(a),.052,.021,.055,'eab16f')
  }
 })
 add(2,()=>{
  b(0,-.048,0,2.67,.1,2.67,'fff19d')
  for(let side of [-1,1]){
   b(side*.89,-.52,1.32,.069,.56,.049,gold)
   b(side*1.3,-.92,0,.05,.12,2.59,pink)
   for(let j of [-1,1]){
    shape('x',side*1.263,-1.32,j*.77,.4,.653,.653,navy)
    shape('x',side*1.47,-1.32,j*.77,.05,.39,.39,white)
    shape('x',side*1.505,-1.32,j*.77,.05,.224,.224,'68869b')
   }
   l(.84*side,-1,1.369,.24,.13,.04,'fffcce')
  }
  b(0,-1.29,1.35,2.32,.135,.18,cream)
  b(0,-1.13,1.348,.58,.18,.029,navy)
  b(0,-.15,1.31,.95,.17,.043,navy)
  for(let k=0;k<3;k++)l(-.25+k*.25,-.145,1.335,.17,.056,.012,gold)
 })
 for(const i of [3,6])add(i,()=>{
  b(0,-.075,0,2.69,.15,2.69,cream)
  b(0,-2.78,0,2.64,.21,2.64,navy)
  for(let j=0;j<3;j++){
   b(1.303,-.6-.75*j,0,.062,.675,2.37,i===3?'ce3246':'e98741')
   for(let k=0;k<6;k++)b(1.34,-.74-.75*j+k*.06,-.61,.02,.028,.73,navy)
   for(let k=0;k<3;k++){
    if(i===3){
     b(j*.72-.82,-.64-k*.75,1.396,.256,.32,.16,[pink,mint,gold][(j+k)%3])
     b(j*.72-.82,-.64-k*.75,1.488,.26,.11,.014,white)
    }else l(j*.72-.82+.2,-.44-k*.75,1.34,.07,.07,.04,mint)
   }
  }
  b(1,-1.14,1.341,.37,1.85,.086,navy)
  l(1,-.59,1.39,.225,.62,.012,mint)
  b(-.12,-2.508,1.325,1.48,.27,.079,navy)
 })
 add(4,()=>{
  for(let i=-5;i<6;i++)b(i*.19,.008,0,.009,.013,2.55,'c36640')
  b(0,1.45,-1.315,.57,.38,.06,pink)
  b(0,1.45,-1.276,.46,.28,.06,cream)
  ring(0,1.238,-1.076,.53,.85,.53,pink)
  for(let i=0;i<8;i++)c(.177*Math.cos(i*.785),1.09,-1.1+.177*Math.sin(i*.785),.03,.26,.03,white)
 })
 add(5,()=>{
  b(0,-.152,0,2.65,.046,2.65,'8778ef')
  c(0,.062,0,.26,.091,.26,gold)
  for(let k=-2;k<=2;k++)c(1.34+k*.046,-.78,0,.052,.36,.064,'ff9b29')
  ring(0,-.77,0,1.81,1.54,1.81,'ffe465')
 })
 add(7,()=>{
  for(let sign of [-1,1])for(let i=-2;i<=2;i++)c(i*.53,.007,sign*1.04,.089,.032,.089,navy)
  for(let sign of [-1,1])b(0,-.29,sign*.855,2.7,.22,.32,navy)
 })
 add(8,()=>{
  b(0,-1.63,0,1.68,2.82,1.68,'ce7559')
  for(let i of [-1,1])for(let j of [-1,1])b(.79*i,-1.6,.79*j,.22,2.82,.22,cream)
  for(let i of [-1,1])for(let j=0;j<3;j++){
   b(i*.28,-.8-j*.83,.85,.32,.58,.05,navy)
   b(.85,-.8-j*.83,i*.28,.05,.58,.32,navy)
  }
  c(0,-.25,0,2.78,.43,2.78,navy)
  c(0,-.059,0,2.57,.12,2.57,cream)
  ring(0,-.01,0,2.73,1.38,2.73,gold)
  for(let i=0;i<12;i++)b(1.07*Math.sin(i*.524),.012,1.07*Math.cos(i*.524),.062,.028,.17,navy,i*.524)
  b(.34,.029,0,.7,.043,.09,pink);b(0,.035,-.43,.087,.05,.86,navy);c(0,.064,0,.21,.08,.21,gold)
 })
 add(9,()=>{
  b(0,-.46,0,2.68,.73,2.68,'ff766f');b(0,-.158,0,2.72,.13,2.72,cream)
  c(0,-.062,0,2.49,.128,2.49,navy)
  for(let i=0;i<4;i++)ring(0,.01,0,1.33+.22*i,.36,1.33+.22*i,'4c6286')
  c(0,.02,0,.92,.042,.92,mint)
  for(let i=-6;i<=6;i++)b(i*.154,-.46,1.345,.072,.26,.04,navy)
  for(let i of [-1,1])c(1.119,.023,i*1.12,.19,.08,.2,gold)
 })
 add(10,()=>{
  b(0,-.31,0,2.7,.58,2.7,navy)
  for(let i=-4;i<=4;i++)b(i*.29,-.02,0,.29,.05,2.6,i%2?'2aa584':'45bd88')
  for(let s of [-1,1]){
   b(1.18*s,.016,0,.03,.02,2.37,white);b(0,.016,1.18*s,2.37,.02,.03,white)
   b(1.17*s,-.231,1.36,.19,.31,.035,gold)
  }
  b(0,.016,0,.026,.02,2.38,white);ring(0,.025,0,.98,.65,.98,white)
 })
 add(11,()=>{
  c(0,-.54,0,2.41,.95,2.41,'cf7468')
  c(0,-.21,0,2.68,.41,2.68,'ffd492')
  for(let i=0;i<14;i++){
   const x=Math.sin(i*.449),z=Math.cos(i*.449)
   s(x*1.18,-.13,z*1.18,.453,.25,.45,cream)
   if(i%2)s(x*.97,.035,z*.97,.23,.161,.23,'544788')
  }
 })
 m.plane=group(()=>{
  s(0,0,0,1.93,.48,.53,pink)
  b(-.46,.06,0,.25,.43,.49,white)
  s(.12,.19,0,.66,.35,.41,'65b6d9')
  b(.23,-.065,0,.53,.09,2.39,gold)
  b(-.69,.082,0,.37,.074,.87,pink);b(-.73,.215,0,.32,.45,.08,white,0,.28)
  for(let sign of [-1,1])b(.23,-.06,sign*1.02,.534,.105,.16,white)
  s(.963,0,0,.19,.22,.23,navy)
  for(let i=0;i<8;i++)s(-1.29-i*.48,.06*Math.cos(i),0,.29-i*.022,.17-i*.017,.19-i*.017,white)
 })
 m.aim=group(()=>{
  ring(0,.064,0,.82,1.25,.82,white)
  ring(0,.074,0,1.04,1.24,1.04,gold)
  for(let i=0;i<4;i++)l(.67*Math.cos(i*1.571),.087,.67*Math.sin(i*1.571),.18,.032,.075,white,i*1.571)
 })
 m.bead=group(()=>l(0,0,0,.104,.104,.104,white,0,.78))
 m.landing=group(()=>ring(0,.084,0,1.18,1.26,1.18,'73ffd9'))
 m.confetti=group(()=>{
  for(let j=0;j<10;j++){
   const a=j*.628
   b(Math.cos(a),.43+Math.cos(j*4)*.37,Math.sin(a),.093,.16,.065,[pink,mint,gold,white,'8778ef'][j%5],a,a+.69)
  }
 })
 m.echo=group(()=>ring(0,.051,0,1,1,1,'fff89b'))
 return group(()=>{
  const origin=(u,v)=>[.707*u-(v+5.45)*1.125,-.707*u-(v+5.45)*1.125]
  // Small floating campus gardens. Their canopies and roofs sit below the playable deck.
  for(const [u,v,k,hue] of [[-6.91,-2.17,1.01,'f77565'],[6.38,3.35,.83,'4e92ce'],[-1.3,4.5,.56,'fb9d57']]){
   const [x,z]=origin(u,v)
   const slab=(dx,y,dz,w,h,d,color)=>b(x+dx*k,-7+y*k,z+dz*k,w*k,h*k,d*k,color)
   const orb=(dx,y,dz,r,color)=>s(x+dx*k,-7+y*k,z+dz*k,r*k,r*1.08*k,r*k,color)
   c(x,-7,z,3.32*k,.49*k,3.32*k,'70c9b2')
   c(x,-7+.23*k,z,3.42*k,.13*k,3.42*k,'aee99d')
   c(x,-7-.29*k,z,2.94*k,.125*k,2.94*k,'ffe3b2')
   slab(0,.84,0,1.56,1.1,1.28,'ffe6b3')
   slab(0,1.43,0,1.71,.17,1.42,hue)
   slab(-.24,1.63,-.12,.69,.29,.72,white)
   slab(-.24,1.82,-.12,.78,.09,.79,hue)
   slab(-.24,2.17,-.12,.035,.68,.035,navy)
   slab(-.03,2.39,-.12,.42,.196,.038,pink)
   for(let side of [-1,1]){
    slab(.62*side,.55,1.13,.084,.56,.084,white)
    orb(.62*side,.85,1.13,.194,gold)
    for(let j=0;j<5;j++)slab(.72*side,.86+j*.112,.7,.04,.023,.098,white)
   }
   for(let j of [-1,0,1]){
    slab(.485*j,.98,.652,.28,.41,.052,'508caa')
    slab(.791,.98,j*.39,.04,.41,.24,'4782a8')
    slab(.485*j,1.19,.681,.32,.05,.089,white)
   }
   slab(0,.523,.657,.44,.46,.06,hue)
   slab(0,.31,1.063,.56,.055,.827,cream)
   for(const [dx,dz] of [[1.16,.42],[-.94,.97],[-1.14,-.56]]){
    slab(dx,.58,dz,.1,.56,.1,'9f6757')
    orb(dx,.96,dz,.77,'45b8a2')
    orb(dx-.054,1.18,dz,.59,'77d797')
   }
   for(let j=0;j<7;j++)orb(1.04*Math.cos(.9*j),-.48+.12*Math.sin(j*4),1.04*Math.sin(.9*j),1.08,white)
  }
  for(const [u,v,r] of [[-7.99,1.71,1.55],[8.8,4.23,1.13],[-3.2,4.8,1.02],[8.9,-2.9,1.8],[-3.9,-4.6,1.23],[1.3,-4.18,.72],[-9.21,-3.2,.84],[3.1,5,.65],[11,2.47,1.9],[-.5,2.78,.5]]){
   let [x,z]=origin(u,v)
   for(let i=-2;i<=2;i++){
    let size=r*(1.35-.246*Math.abs(i))
    s(x+i*.49*r,-7+Math.cos(i*1.91)*r*.21,z-i*.49*r,size*1.36,size*.92,size*1.38,i%2?'fff9f0':'eff7ff')
   }
  }
  for(let [u,v,r,color] of [[-5.31,3.06,.84,'ff8b77'],[7.7,.34,.82,'7977cd'],[4.3,-3.75,.42,'ffae3e']]){
   let [x,z]=origin(u,v)
   for(let i=0;i<10;i++){
    const a=i*.628
    s(x+.43*r*Math.cos(a),-7,z+.43*r*Math.sin(a),r*.54,1.67*r,r*.54,i%2?color:cream)
   }
   c(x,-7-.71*r,z,.49*r,.22*r,.49*r,color)
   for(let d of [-1,1])c(x+d*.14*r,-7-.92*r,z-d*.14*r,.045*r,.52*r,.045*r,navy)
   b(x,-7-1.22*r,z,.4*r,.34*r,.4*r,gold)
  }
 })
}
