// Fittings are authored in metres with the service face toward +Z. A single
// placement is a rigid assembly. Its colliders include cantilevers, wheels,
// control surfaces and guard rails. The floor plan can relocate it as a unit.
export function fitRoom({box:b,ball:o,tube:t,light:l,group,shape,placeAssembly},cell,index,bounds){
 const [x,z,,,c]=cell
 const ink='11213a',metal='6886a3',alloy='a2bcd0',white='e4f1f4',teal='159f99',aqua='57edf2'
 const gold='ffbd42',ochre='de8625',red='ee5249',green='67c77e',purple='aa73ed',pink='ff6892'
 const pi=Math.PI,both=[-1,1]
 function place(dx,dz,quarter,make,optional=false){
  const yaw=quarter*pi/2,cs=Math.cos(yaw),sn=Math.sin(yaw),assembly=[]
  let left=Infinity,right=-Infinity,back=Infinity,front=-Infinity,top=0
  for(const [kind,u,h,v,w,height,d,color,a,roll] of group(make)){
   const px=x+dx+cs*u+sn*v,pz=z+dz+cs*v-sn*u
   const rx=(Math.abs(Math.cos(roll))*w+Math.abs(Math.sin(roll))*height)/2
   const ca=Math.abs(Math.cos(a+yaw)),sa=Math.abs(Math.sin(a+yaw))
   const hx=rx*ca+d*.5*sa,hz=rx*sa+d*.5*ca
   left=Math.min(left,px-hx);right=Math.max(right,px+hx)
   back=Math.min(back,pz-hz);front=Math.max(front,pz+hz)
   top=Math.max(top,h+(w*Math.abs(Math.sin(roll))+height*Math.abs(Math.cos(roll)))/2)
   assembly.push([kind,px,h,pz,w,height,d,color,a+yaw,roll])
  }
  const q=n=>Math.round(n*1000)/1000
  const box=[q((left+right)/2),q((back+front)/2),q(right-left+.012),q(front-back+.012),q(top+.01)]
  if(placeAssembly)placeAssembly(assembly,box,optional)
  else{
   for(const row of assembly)shape(...row)
   bounds.push(box)
  }
 }
 // Reusable hardware. Cylinders are authored about local Y.
 const disc=(u,y,v,w,d,tint)=>t(u,y,v,w,d,w,tint,pi/2,pi/2)
 const pipe=(u,y,v,w,r,tint)=>t(u,y,v,r,w,r,tint,0,pi/2)
 // Recessed service details share the assembly's local frame. In particular,
 // badges face out of the casing instead of hovering in world coordinates.
 function plate(u,y,v,w,h,tint){
  b(u,y,v,w,h,.039,ink)
  l(u-w*.297,y,v+.023,w*.198,h*.607,.015,tint)
  for(const s of both)l(u+.126*w,y+h*.14*s,v+.023,w*(s<0?.41:.51),h*.133,.015,s<0?alloy:white)
 }
 function slats(u,y,v,w,h,n){
  b(u,y,v,w,h,.034,ink)
  for(let j=0;j<n;j++)b(u,y+h*((j+.5)/n-.5)*.915,v+.017,w*.902,h*.36/n,.035,metal)
 }
 function beacon(u,y,v,tint){
  t(u,y+.054,v,.21,.106,.21,ink)
  t(u,y+.163,v,.154,.151,.154,tint)
  l(u,y+.168,v,.117,.053,.117,white,.785)
 }
 function studs(u,y,v,r,n,tint,diameter=.075){
  for(let i=0;i<n;i++){
   const a=(i+.5)*2*pi/n
   disc(u+Math.cos(a)*r,y+Math.sin(a)*r,v,diameter,.045,tint)
  }
 }
 function radar(u,y,v,r,tint){
  for(let i=0;i<12;i++){
   const a=i*pi/6
   l(u+Math.sin(a)*r,y+Math.cos(a)*r,v,.022,i%3?.047:.09,.017,tint,0,-a)
  }
  for(const [x,h] of [[-.61,-.34],[.31,-.76],[.68,.19]])
   l(u+x*r,y+h*r,v,.052,.052,.021,x>0?gold:aqua,0,.785)
 }
 function arc(u,y,v,r,tint,lean=0,start=0,end=pi*2,thick=.053,n=16,solid=false){
  const angle=(end-start)/n
  for(let i=0;i<n;i++){
   const a=start+angle*(i+.5),du=Math.sin(a)*r
   ;(solid?b:l)(u+du*Math.cos(lean),y+r*Math.cos(a),v+du*Math.sin(lean),
    r*angle*1.04,thick,solid?thick*1.35:thick,tint,-lean,-a)
  }
 }
 function gauge(u,y,v,r,tint){
  disc(u,y,v,r,.103,ink)
  disc(u,y,v+.052,r*.81,.045,white)
  l(u+.052*r,y+.064*r,v+.083,.056*r,.59*r,.02,tint,0,-.52)
  for(const side of both)b(u+side*.245*r,y+.115*r,v+.083,.042*r,.097*r,.024,ink,0,-side*.68)
 }
 function panel(u,y,v,w,h,tint,type='bars'){
  b(u,y,v,w,h,.14,ink)
  l(u,y,v+.074,w*.92,h*.82,.014,'143452')
  l(u-w*.21,y+.326*h,v+.09,w*.408,.036,.016,tint)
  for(let k=0;k<3;k++)l(u+w*(.389-.063*k),y+.326*h,v+.09,w*.035,.035,.016,k===0?gold:alloy)
  if(type==='trace'){
   const wave=[0,0,.12,-.02,.34,-.24,.05,0,0,.12,-.02,.34,-.24,.05,0]
   for(let j=1;j<wave.length;j++){
    const dx=w*.057,dy=h*(wave[j]-wave[j-1])
    l(u+(j-7.5)*dx,y+h*(wave[j]+wave[j-1])*.5-.06*h,v+.09,
      Math.hypot(dx,dy)+.009,.026,.02,tint,0,Math.atan2(dy,dx))
   }
  }else if(type==='scope'){
   const r=Math.min(w*.225,h*.296)
   radar(u,y-.043,v+.092,r*1.18,tint)
   arc(u,y-.043,v+.092,r,tint,0,0,2*pi,.024,12)
   l(u,y-.043,v+.095,w*.73,.016,.018,metal)
   l(u+r*.33,y-.043+r*.31,v+.104,r,.024,.02,white,0,.76)
   l(u-r*.45,y-.043+r*.22,v+.105,.064,.06,.021,red)
  }else{
   for(let k=-4;k<=4;k++){
    const value=h*(.125+.39*Math.abs(Math.sin(k*1.17+index+u)))
    l(u+k*w*.09,y-.31*h+value/2,v+.094,w*.055,value,.021,k%4?tint:white)
   }
  }
 }
 function keys(u,y,v,w,tint){
  b(u,y,v,w,.06,.265,ink)
  for(let j=0;j<3;j++)l(u-w*.1,y+.037,v-.07+j*.07,w*.67,.012,.028,j===2?alloy:tint)
  for(const s of both)t(u+w*.34,y+.044,v+s*.063,.066,.073,.066,s===1?red:gold)
 }
 function bench(w,tint,depth=.92){
  for(const s of both){
   const u=s*(w/2-.24)
   b(u,.09,0,.416,.14,depth*.93,ink)
   b(u,.465,0,.324,.672,depth*.815,tint)
   b(u,.444,depth*.411,.201,.484,.049,ink)
   l(u,.621,depth*.445,.123,.034,.016,aqua)
  }
  b(0,.515,-depth*.265,w-.36,.157,.077,alloy)
  b(0,.703,-depth*.011,w-.41,.123,depth*.85,metal)
  for(const s of both){
   b(w*.153*s,.694,.417*depth,w*.285,.147,.055,ink)
   b(w*.153*s,.694,.417*depth+.044,.223,.041,.052,alloy)
  }
  b(0,.815,0,w,.125,depth,ink)
  b(0,.888,0,w-.057,.061,depth-.05,white)
  l(0,.832,depth*.503,w*.75,.024,.023,tint)
 }
 function consoleBay(type,tint,w=2.35){
  bench(w,tint)
  b(0,1.17,-.286,.178,.59,.139,metal)
  panel(0,1.494,-.265,w*.837,.851,tint,type)
  keys(-.218,.943,.16,w*.537,tint)
  for(let i=0;i<2;i++)t(w*.28+.213*i,.99,.163,.114,.137,.114,i?red:ink)
 }
 function chair(u,v,tint,captain=false){
  t(u,.079,v,.735,.125,.735,ink);t(u,.298,v,.277,.384,.277,alloy)
  b(u,.518,v,.722,.204,.691,tint)
  b(u,.938,v-.294,.71,.909,.185,ink)
  b(u,.948,v-.192,.611,.704,.118,tint)
  if(captain){
   b(u,1.423,v-.258,.559,.314,.209,tint)
   for(const s of both)b(u+.248*s,.926,v-.111,.089,.703,.06,ink,0,.18*s)
   plate(u,.841,v-.392,.416,.179,gold)
  }
  for(const s of both)b(u+.268*s,.604,v+.01,.106,.091,.582,ink)
  for(const s of both){
   b(u+s*.371,.626,v,.086,.271,.425,metal)
   b(u+s*.37,.778,v,.114,.081,.54,ink)
  }
  l(u,1.121,v-.397,.426,.056,.027,white)
 }
 function tank(u,v,h,tint,w=.636){
  t(u,h*.47,v,w,h*.9,w,tint)
  o(u,h*.91,v,w,w*.55,w,alloy)
  for(const f of [.092,.812])t(u,h*f,v,w+.047,.126,w+.047,ink)
  t(u,h*.91+w*.268,v,w*.33,.16,w*.33,ink)
  pipe(u,h*.91+w*.268+.087,v,w*.52,.078,red)
  l(u,h*.466,v+w*.5,.071,h*.412,.036,white)
 }
 function crate(u,y,v,tint){
  b(u,y+.386,v,.86,.751,.812,tint)
  for(const s of both){
   b(u,y+.389+s*.349,v,.894,.091,.853,ink)
   b(u+s*.321,y+.388,v,.062,.688,.833,alloy)
  }
  b(u,y+.52,v+.412,.352,.139,.032,ink)
  l(u,y+.516,v+.432,.198,.062,.021,white)
  for(const s of both){
   b(u+.317*s,y+.628,v+.41,.099,.136,.035,ink)
   l(u+.317*s,y+.611,v+.431,.067,.047,.013,gold)
  }
  b(u,y+.257,v+.399,.396,.125,.047,ink)
  b(u,y+.289,v+.426,.259,.039,.034,alloy)
 }
 function fan(n,tint){
  b(0,.224,0,2.214,.445,1.241,ink)
  disc(0,1.326,0,2.234,1.062,metal)
  disc(0,1.326,.421,2.083,.276,ink)
  arc(0,1.326,.569,.965,tint,0,0,pi*2,.066,20)
  for(let k=0;k<n;k++){
   const a=pi*2*k/n
   b(.592*Math.cos(a),1.326+.592*Math.sin(a),.581,.611,.163,.13,k%2?white:tint,0,a+.35)
  }
  disc(0,1.326,.594,.718,.346,ink);disc(0,1.326,.768,.524,.077,tint)
  disc(0,1.326,.807,.281,.038,metal)
  studs(0,1.326,.804,.203,6,white,.047)
  for(const s of both){
   b(0,1.326,.684,2.05,.057,.065,alloy,0,s*.785)
   slats(.753*s,.219,.621,.549,.229,3)
  }
  for(const s of both)for(const j of both)
   b(s*.832,1.326+j*.812,0,.37,.242,1.154,alloy,0,-s*j*.785)
 }
 function palm(u,v,h,tint){
  for(let k=0;k<5;k++){
   const a=k*1.257
   o(u+.182*Math.cos(a),h-.157+.06*Math.cos(k*4),v-.182*Math.sin(a),.208,.688,.147,k%2?tint:'77d865',a,-.849)
  }
  o(u,h+.016,v,.213,.43,.211,'c1ef72')
 }
 function seedTray(tint,flowers){
  b(0,.311,0,2.31,.56,1.092,white);b(0,.629,0,2.423,.132,1.158,ink)
  for(let i=-1;i<=1;i++){
   t(i*.748,.711,0,.573,.122,.573,'86503c')
   palm(i*.748,0,1.152,teal)
   if(flowers)o(i*.748,1.43,0,.271,.253,.234,i===1?gold:pink)
  }
  for(const s of both)b(s*1.125,1.285,0,.071,1.335,.104,metal)
  b(0,1.969,0,2.41,.138,.764,tint)
  l(0,1.89,0,2.187,.044,.612,flowers?'ffc0dc':'befff2')
  plate(.658,.33,.551,.701,.287,flowers?pink:green)
  slats(-.446,.331,.551,1.069,.279,3)
  pipe(0,1.781,-.247,2.264,.05,metal)
  for(let i=-1;i<=1;i++){
   t(.75*i,1.728,-.247,.103,.086,.103,teal)
   b(.748*i,.705,.321,.348,.13,.051,ink)
   l(.748*i,.709,.352,.256,.043,.018,[pink,aqua,gold][i+1])
  }
 }
 function arm(tint){
  t(0,.174,0,1.086,.332,1.086,ink)
  t(0,.337,0,.792,.189,.792,metal)
  for(const s of both){
   b(-.297,.922,s*.172,.228,1.246,.138,tint,0,.456)
   b(.03,1.658,s*.172,1.295,.219,.138,tint,0,.272)
  }
  for(const [u,y] of [[-.041,.389],[-.574,1.491],[.641,1.831]]){
   disc(u,y,0,.437,.511,ink);disc(u,y,.272,.313,.057,white)
   disc(u,y,.315,.143,.053,metal)
  }
  b(.69,1.536,0,.209,.326,.245,metal)
  for(const s of both)b(.69+s*.153,1.326,0,.112,.317,.202,white,0,-s*.473)
  l(.69,1.39,0,.172,.183,.203,aqua)
  b(-.318,1.021,.252,.071,.799,.039,ink,0,.456)
  for(let k=-1;k<=1;k++)b(k*.178,1.647+k*.049,.262,.092,.217,.046,ink,0,-.15)
  disc(.691,1.557,.159,.171,.099,ink)
  disc(.691,1.557,.216,.096,.032,red)
  for(let k=-1;k<=1;k++)l(k*.18,.165,.527,.108,.073,.032,k>0?gold:aqua)
 }
 function skiff(tint,hover){
  const y=hover?1.04:.63
  for(const s of both){
   b(s*.736,y,-.089,.782,.155,1.337,tint,-s*.49)
   b(s*1.006,y+.126,-.318,.143,.435,.898,white,-s*.254)
   l(s*1.02,y+.351,-.32,.107,.031,.672,s<0?red:green,-s*.254)
   disc(s*.63,y,-.641,.428,.869,metal)
   disc(s*.63,y,-1.107,.326,.083,ink)
   disc(s*.63,y,-1.157,.209,.033,aqua)
   if(!hover){
    b(s*.267,.19,0,.101,.349,.897,ink)
    b(s*.267,.063,0,.221,.089,1.149,metal)
   }
   b(s*.637,y-.057,.289,.199,.276,.811,ink)
   disc(s*.637,y-.057,.712,.181,.07,alloy)
   disc(s*.637,y-.057,.754,.122,.078,aqua)
   b(s*.406,y+.068,.345,.046,.094,.821,tint,-s*.147)
   for(let k=-1;k<=1;k++)b(s*.986,y+.228,-.258+.139*k,.175,.197,.047,ink,-s*.254)
  }
  o(0,y,0,.904,.798,2.733,white)
  o(0,y+.31,.28,.601,.575,.981,'123f6a')
  o(0,y+.316,.116,.613,.58,.105,alloy)
  o(0,y+.426,.401,.377,.342,.514,'4a92bb')
  b(0,y+.424,-.763,.146,.796,.59,tint)
  o(0,y-.086,1.176,.414,.281,.492,ink)
  l(0,y-.047,1.416,.14,.073,.038,aqua)
  disc(0,y+.446,-.414,.094,.529,metal)
  b(0,y+.648,-.629,.065,.43,.141,ink)
  l(0,y+.872,-.629,.064,.066,.061,red)
 }
 function tower(tint,n){
  t(0,.141,0,1.454,.268,1.454,ink)
  t(0,1.323,0,.751,2.318,.751,'243b59')
  for(let k=0;k<n;k++){
   const w=.891+.346*Math.sin(k*pi/n)
   t(0,.374+k*1.958/n,0,w,.153,w,k%2?metal:tint)
  }
  t(0,2.365,0,.932,.217,.932,alloy)
  o(0,2.487,0,.708,.41,.708,tint)
  for(const s of both){
   b(.634*s,1.345,0,.149,2.412,.26,ink)
   l(.635*s,1.4,.14,.062,2.04,.032,tint)
   for(let k=0;k<3;k++)b(s*.634,.489+k*.839,0,.197,.104,.299,alloy)
  }
  for(let j=0;j<6;j++){
   const a=(j+.5)*pi/3
   l(.393*Math.sin(a),1.29,.393*Math.cos(a),.065,1.886,.043,white,a)
  }
  plate(0,.137,.721,.58,.163,tint)
 }

 function cart(u,y,v,w,depth,tint){
  b(u,y,v,w,.146,depth,tint)
  for(const s of both)for(const k of both){
   const px=u+s*(w*.5-.16),pz=v+k*(depth*.5-.12)
   b(px,y*.5+.061,pz,.091,y-.105,.084,alloy)
   disc(px,.117,pz,.233,.146,ink)
  }
 }
 function gyro(tint){
  t(0,.18,0,1.77,.355,1.77,ink)
  t(0,.385,0,1.54,.077,1.54,tint)
  for(let j=0;j<3;j++)arc(0,1.388,0,.968-j*.104,j==1?white:tint,(j-1)*1.07,0,pi*2,.048,16,j===1)
  o(0,1.388,0,.872,.872,.872,tint)
  for(const s of both)o(.42*s,1.388+.48*s,.249,.166,.163,.151,gold)
 }
 function seats(trim){
  for(const u of [-.919,0,.919])chair(u,0,trim)
 }
 function gasRack(tint){
  for(const s of both){
   tank(.531*s,0,1.952,tint,.766)
   gauge(.531*s,1.432,.399,.495,red)
  }
  pipe(0,.762,.439,1.18,.163,metal)
  disc(0,.762,.535,.267,.264,ink)
  arc(0,.762,.687,.283,red,0,0,pi*2,.058,10,true)
  for(const s of both)b(0,.762,.683,.552,.047,.054,red,0,s*.785)
  for(const s of both){
   plate(.532*s,.364,.388,.384,.188,gold)
   t(.274*s,1.918,.153,.112,.557,.109,alloy)
   disc(.53*s,1.061,.422,.18,.134,ink)
   disc(.53*s,1.061,.497,.118,.068,s>0?red:teal)
  }
  pipe(0,2.212,.151,.659,.108,alloy)
 }
 // Dedicated annex equipment is kept separate from the route reservation.
 // It may be omitted on a compact hull that cannot take a second installation.
 function rescuePod(tint){
  b(0,.168,0,2.029,.323,1.392,ink)
  for(const s of both){
   const u=.476*s
   b(u,1.201,-.394,.917,2.137,.476,metal)
   t(u,1.14,0,.826,1.554,.826,white)
   t(u,1.511,0,.853,.591,.853,'153c63')
   t(u,1.879,0,.888,.179,.888,tint)
   o(u,2.004,0,.851,.446,.851,white)
   for(const k of both)b(u+.381*k,1.171,.262,.073,1.664,.118,ink)
   l(u,1.693,.429,.392,.039,.039,aqua)
   l(u,.819,.429,.314,.098,.042,tint)
   l(u,.819,.444,.093,.303,.043,tint)
   plate(u,.437,.437,.397,.149,tint)
  }
  b(0,2.309,-.314,2.073,.238,.732,ink)
  for(const s of both)l(.471*s,2.306,.055,.679,.112,.047,tint)
 }
 function carrier(){
  // A larger remotely operated transport with a loading ramp and four nacelles.
  b(0,.79,0,2.318,1.023,3.817,'275384')
  b(0,1.319,-.262,2.266,.205,3.206,alloy)
  b(0,1.686,-.292,2.178,.652,2.969,white)
  b(0,1.721,1.196,2.125,.488,.322,'133955')
  b(0,1.72,1.368,.124,.517,.117,ink)
  b(0,.865,1.92,1.769,.832,.093,ink)
  for(const s of both){
   b(.367*s,.829,1.845,.689,.624,.368,ochre)
   b(.262*s,.827,2.029,.057,.621,.055,ink)
   b(1.239*s,1.074,-.147,.286,.82,3.536,gold)
   for(const k of both){
    const z=1.422*k
    b(1.616*s,1.011,z,.823,.251,.738,metal)
    t(2.033*s,1.082,z,.95,1.105,.95,white)
    t(2.033*s,1.448,z,1.028,.226,1.028,ink)
    t(2.033*s,1.616,z,.829,.083,.829,teal)
    t(2.033*s,.478,z,.863,.227,.863,metal)
    t(2.033*s,.253,z,.098,.256,.098,alloy)
    t(2.033*s,.1,z,.577,.131,.577,ink)
    l(2.033*s,1.46,z+.503,.28,.087,.068,s>0?red:green)
   }
   l(.992*s,.857,1.926,.078,.481,.05,gold)
   b(1.049*s,2.047,-.806,.139,.184,1.951,metal)
  }
  b(0,.225,2.452,1.789,.186,1.121,metal)
  for(let k=-2;k<=2;k++)b(0,.328,2.462+k*.2,1.604,.046,.093,ink)
  beacon(0,2.014,-.814,red)
 }

 switch(index){
 case 0: // Clean bench, binocular microscope, sample carousel and tube rack.
  place(-3.23,-3.753,0,()=>{
   bench(3.047,gold,1.056)
   for(const s of both)b(s*1.363,1.609,-.381,.105,1.48,.137,metal)
   b(0,2.313,-.105,3.052,.221,.859,white)
   b(0,2.32,.323,2.819,.135,.027,ink)
   for(const s of both)l(.707*s,2.317,.342,1.267,.053,.019,gold)
   l(0,2.189,-.119,2.726,.032,.51,'a3f2ff')
   b(.049,1.562,-.375,2.645,1.226,.086,'27486a')
   panel(.293,1.597,-.278,1.586,.792,aqua,'trace')
   keys(.821,.947,.163,.875,gold)
   b(-.829,.981,.103,.669,.119,.514,metal)
   b(-1.024,1.307,.061,.142,.676,.188,white,0,.19)
   b(-.869,1.492,.04,.408,.143,.148,white)
   for(const v of both){
    b(-.72,1.613,.041+v*.086,.127,.381,.129,alloy,0,-.442)
    b(-.638,1.787,.041+v*.086,.144,.086,.14,ink,0,-.442)
   }
   t(-.751,1.346,.079,.141,.242,.191,metal)
   b(-.831,1.134,.053,.467,.073,.321,ink)
   disc(-1.016,1.312,.177,.15,.131,gold)
   b(-.093,.953,.222,.724,.082,.259,ink)
   for(const [k,tint] of [red,gold,green,aqua,purple].entries()){
    const u=k*.136-.366
    t(u,1.116,.222,.081,.284,.081,tint)
    t(u,1.252,.222,.1,.049,.1,white)
   }
   b(-.093,1.066,.322,.721,.049,.052,alloy)
   for(const s of both){
    slats(1.28*s,1.58,-.327,.178,.766,7)
    l(1.366*s,1.61,-.307,.054,1.074,.025,aqua)
   }
   b(-.781,1.196,.053,.187,.033,.115,aqua)
   b(-.781,1.217,.053,.07,.047,.072,pink)
   plate(0,2.319,.349,.699,.152,aqua)
  })
  place(3.214,-3.627,0,()=>{
   b(0,.451,0,1.716,.857,1.367,metal)
   b(0,.422,.673,1.484,.652,.115,ink)
   for(let i=0;i<4;i++)b(0,.225+i*.125,.738,1.274,.046,.032,alloy)
   t(0,.893,0,1.864,.234,1.864,white)
   t(0,1.013,0,1.663,.061,1.663,ink)
   t(0,1.084,0,.635,.211,.635,alloy)
   for(let j=0;j<10;j++){
    const a=j*.628,u=.56*Math.sin(a),v=.56*Math.cos(a)
    t(u,1.144,v,.214,.266,.214,j%2?teal:ochre)
    t(u,1.274,v,.236,.066,.236,white)
   }
   disc(0,1.621,-.767,1.62,.137,metal)
   disc(0,1.621,-.682,1.437,.081,ink)
   arc(0,1.621,-.628,.568,aqua,0,-2.22,2.22)
   disc(0,1.621,-.62,.487,.092,gold)
  })
  place(-3.507,3.351,2,()=>{for(const s of both)chair(s*.505,0,'3387a4')})
  place(3.47,4.644,2,()=>{
   cart(0,.879,0,1.907,1.061,teal)
   b(0,.467,0,1.548,.709,.894,white)
   slats(-.339,.521,.445,.649,.425,5)
   plate(.31,.522,.448,.439,.173,aqua)
   for(const s of both){
    t(.524*s,1.202,0,.594,.539,.594,alloy)
    t(.524*s,1.363,0,.634,.097,.634,s>0?gold:aqua)
    t(.524*s,1.48,0,.54,.076,.54,ink)
   }
  },true)
  break
 case 1: // High-current switchyard with three independent breaker handles.
  place(2.693,-2.59,0,()=>{
   b(0,1.218,0,2.813,2.413,.72,'273f58')
   for(const k of [-1,0,1]){
    const u=k*.884
    b(u,1.229,.403,.81,2.213,.151,k?ochre:red)
    gauge(u,1.913,.502,.615,red)
    b(u,1.12,.488,.552,.793,.124,ink)
    for(const s of both)b(u+s*.174,1.117,.623,.071,.461,.092,metal)
    pipe(u,k===1?.997:1.274,.721,.542,.114,white)
    for(const s of both)l(u+s*.104,.483,.498,.144,.072,.031,k===1?red:green)
    plate(u,.209,.478,.53,.155,k===1?red:gold)
    for(const s of both)disc(u+s*.321,2.233,.482,.071,.042,ink)
    for(let j=-1;j<=1;j++)l(u+.161*j,.667,.488,.074,.097,.026,white,0,-.369)
    t(u,2.522,-.14,.312,.291,.312,alloy)
    t(u,2.647,-.14,.337,.08,.337,ink)
   }
   pipe(0,2.58,-.15,2.796,.139,gold)
  })
  place(-3.28,2.88,1,()=>fan(10,red))
  place(2.755,2.782,2,()=>tower(gold,11))
  break
 case 2: // CT gantry and sliding patient bed.
  place(-2.677,-2.651,0,()=>{
   b(0,.315,-.534,2.153,.574,.917,teal)
   arc(0,1.336,-.532,.916,white,0,0,2*pi,.392,16,true)
   arc(0,1.336,-.26,.917,teal,0,0,2*pi,.252,16,true)
   arc(0,1.336,-.082,.914,aqua,0,-2,2,.071,12)
   b(0,.494,.285,.637,.889,1.473,white)
   b(0,.846,.364,1.087,.176,2.094,metal)
   b(0,.974,.352,.946,.134,2.059,'54b7d9')
   b(0,1.097,-.231,.703,.146,.396,white)
   for(const s of both){
    b(.524*s,1.011,.734,.087,.255,1.061,white)
    l(.924*s,1.324,-.071,.096,.152,.06,gold)
    b(.57*s,.901,.668,.089,.193,.566,ink)
    l(.61*s,.914,.668,.02,.062,.484,aqua)
    b(.704*s,1.277,.141,.26,.453,.236,metal)
    panel(.832*s,1.36,.321,.607,.442,s>0?pink:green,s>0?'trace':'bars')
    b(.941*s,.298,-.007,.224,.508,.101,ink)
    l(.942*s,.298,.052,.106,.286,.029,aqua)
    for(let k=0;k<3;k++)b(.28*s,.713,.066+k*.441,.126,.227,.112,teal)
   }
   b(0,1.049,.513,.947,.059,.497,'197492')
   for(const s of both)b(0,1.086,.514+.159*s,.943,.019,.035,white)
   l(0,2.227,-.033,.073,.148,.068,red)
   b(0,.576,1.053,.448,.375,.063,teal)
   l(0,.576,1.09,.259,.081,.034,white)
   l(0,.576,1.098,.081,.259,.034,white)
  })
  place(2.74,-2.563,0,()=>consoleBay('trace',teal))
  place(-2.58,2.48,1,()=>{
   cart(0,.841,0,1.492,.792,white)
   b(-.307,.584,0,.69,.449,.68,teal)
   for(const j of both)b(-.308,.58+j*.107,.353,.396,.065,.068,white)
   t(.45,1.463,-.079,.067,1.219,.067,metal)
   pipe(.453,2.052,-.079,.684,.048,metal)
   for(const s of both){
    b(.453+s*.222,1.779,-.079,.232,.533,.163,white)
    b(.453+s*.222,1.67,.001,.207,.231,.039,s>0?pink:aqua)
   }
   panel(-.351,1.174,0,.739,.556,red,'trace')
  })
  break
 case 3: // Dwarf citrus specimen with roots, foliage and fruit.
  place(2.82,-2.861,0,()=>{
   t(0,.315,0,1.674,.603,1.674,white)
   t(0,.542,0,1.839,.192,1.839,teal)
   t(0,.648,0,1.543,.077,1.543,'774c42')
   t(0,1.133,0,.249,1.056,.231,'805340',0,.12)
   for(let j=0;j<6;j++){
    const a=j*pi/3+.15,u=Math.cos(a),v=-Math.sin(a),h=1.803+.171*Math.cos(j*4)
    t(.271*u,1.526,.271*v,.124,.899,.119,'805340',a,-.907)
    o(.536*u,h,.536*v,.973,.549,.652,j%2?'59b663':'15886a',a,.23)
    for(const s of both){
     const f=.806+s*.041,px=f*u-s*.153*v,pz=f*v+s*.153*u
     o(px,h-.232,pz,.207,.222,.214,s>0?'ff9433':gold)
     o(px,h-.111,pz,.3,.128,.184,s>0?'669f38':'73b836',a,.587*s)
     o(.67*u-.202*s*v,h+.137,.67*v+.202*s*u,.747,.246,.308,s>0?'7dc442':'42a75f',a,-s*.336)
    }
    palm(.497*u,.497*v,.913,teal)
    b(.845*u,.255,.845*v,.408,.318,.054,ink,pi/2+a)
    l(.873*u,.28,.873*v,.276,.07,.019,green,pi/2+a)
   }
   for(let k=0;k<5;k++)o(.269*Math.cos(k*1.257),2.259+.081*Math.sin(k*4),.269*Math.sin(k*1.257),
    .941,.443,.528,k%2?'8fcf68':'6cbb32',-k*1.257,.492)
  })
  place(-2.71,2.45,0,()=>seedTray(green,true))
  place(2.79,2.88,3,()=>{tank(.462,0,1.458,teal);tank(-.453,0,1.917,green)})
  break
 case 4: // Duplex mixer with stereo near-field speakers and patch leads.
  place(-2.692,-2.654,0,()=>{
   bench(3.069,purple,1.162)
   b(0,1.399,-.273,1.653,.957,.243,metal)
   panel(0,1.479,-.139,1.681,.905,pink,'trace')
   for(const s of both){
    b(1.216*s,1.527,-.143,.614,1.204,.585,ink)
    disc(1.216*s,1.276,.161,.507,.076,alloy)
    disc(1.216*s,1.276,.213,.371,.051,'28425d')
    disc(1.216*s,1.276,.25,.188,.061,purple)
    disc(1.216*s,1.849,.158,.311,.069,metal)
    disc(1.216*s,1.849,.204,.183,.042,ink)
    studs(1.216*s,1.276,.191,.269,6,white,.036)
    for(let k=-1;k<=1;k++)l(1.216*s+.124*k,1.615,.161,.084,.031,.021,k===1?pink:aqua)
   }
   b(0,.962,.28,1.683,.076,.504,ink)
   for(let j=-4;j<=4;j++){
    b(j*.172,1.003,.287,.026,.018,.327,metal)
    b(j*.172,1.03,.29+.128*Math.sin(j),.128,.063,.066,j%2?aqua:white)
    t(j*.172,1.033,.086,.085,.077,.085,j%3?metal:gold)
   }
   // Talkback microphone on a jointed boom.
   t(-1.207,.982,.373,.214,.111,.214,ink)
   b(-1.091,1.193,.373,.049,.538,.053,alloy,0,-.521)
   b(-.792,1.382,.373,.445,.075,.061,ink,0,-.178)
   o(-.576,1.326,.373,.172,.164,.164,metal)
   l(-.576,1.326,.456,.098,.035,.027,red)
  })
  place(2.58,2.63,2,()=>{
   b(0,1.127,0,1.377,2.221,.764,ink)
   for(let j=0;j<6;j++){
    b(0,.274+j*.34,.383,1.224,.299,.063,metal)
    for(let k=-2;k<=2;k++)disc(k*.228,.274+j*.34,.437,.127,.072,k===1?gold:ink)
   }
   for(let j=0;j<3;j++)arc(0,1.977-.339*j,.499+j*.033,.456-j*.113,j?red:aqua,0,pi/2,pi*1.5,.051,9,true)
   for(const s of both)t(.486*s,2.418,0,.054,.446,.054,white)
  })
  break
 case 5: // Inclined refractor in an azimuth fork.
  place(2.7,-2.87,0,()=>{
   t(0,.136,0,1.348,.262,1.348,ink)
   t(0,.618,0,.392,.783,.392,alloy)
   t(0,1.033,0,.893,.207,.893,'335faa')
   for(const s of both)b(0,1.312,s*.372,.216,.732,.126,metal)
   for(const [at,w,r,tint] of [[0,1.844,.613,white],[.716,.197,.673,'325ab6'],[.986,.368,.754,ink],[1.184,.059,.612,aqua],[-.964,.306,.431,metal],[-1.231,.264,.21,ink]]){
    t(.884*at,1.613+.467*at,0,r,w,r,tint,0,.486-pi/2)
   }
   b(-.456,1.726,0,.599,.114,.12,metal,0,.486)
   for(const a of [-.57,-.366,.348]){
    t(.884*a,1.613+.467*a,0,.647,.071,.647,'284c96',0,.486-pi/2)
   }
   for(const s of both){
    disc(0,1.621,s*.468,.336,.165,ink)
    disc(0,1.621,s*.564,.198,.071,gold)
    b(.326*s,.573,0,.159,1.037,.136,metal,0,s*.423)
   }
   panel(.082,.699,-.227,.591,.405,aqua)
  })
  place(-2.6,2.58,2,()=>gyro('4d98e0'))
  break
 case 6: // Electric forklift with twin forks, carriage, cab and tyres.
  place(2.678,-2.668,0,()=>{
   b(-.393,.491,0,1.474,.576,1.092,gold)
   b(-.953,.827,0,.402,.453,1.056,ochre)
   b(-.446,.816,0,.518,.147,.665,ink)
   b(-.694,1.038,0,.158,.55,.667,ink,0,.14)
   b(-.372,1.892,0,1.517,.139,1.182,ochre)
   for(const s of both){
    b(-.984,1.405,.466*s,.091,1.028,.089,metal)
    b(.281,1.199,.424*s,.164,2.286,.149,ink)
    b(.364,.908,.396*s,.099,1.194,.121,alloy)
    b(.956,.356,.366*s,1.196,.118,.152,metal)
    for(const u of [-.843,.143]){
     disc(u,.309,.518*s,.591,.219,ink)
     disc(u,.309,.635*s,.315,.067,alloy)
    }
   }
   b(.263,1.476,0,.148,.127,.974,ink)
   beacon(-.942,1.947,0,red)
   b(.023,1.073,0,.082,.528,.082,ink,0,-.225)
   t(.058,1.308,0,.319,.079,.319,ink,0,.237)
   for(const s of both){
    b(-.327,.498,s*.551,.544,.341,.045,ink)
    for(let j=-1;j<=1;j++)b(-.327+.14*j,.498,s*.578,.086,.301,.022,gold,0,-.42)
    for(const u of [-.843,.143])disc(u,.309,.674*s,.166,.063,metal)
    b(-.937,1.193,.438*s,.156,.275,.102,ink)
    l(-.958,1.193,.497*s,.098,.164,.034,red)
    b(.202,1.906,.464*s,.224,.245,.244,ink)
    l(.259,1.906,.577*s,.101,.113,.034,white)
   }
   b(-.788,.129,0,.461,.122,.498,metal)
   crate(.971,.421,0,'387bad')
  })
  place(-2.678,2.89,1,()=>{
   for(const s of both)for(const k of both)crate(s*.46,0,k*.445,s>0?gold:alloy)
   crate(-.46,.805,0,red);crate(.46,.805,-.41,teal)
  })
  place(-2.873,-2.667,0,()=>{crate(-.46,0,0,metal);crate(.46,0,0,gold)})
  break
 case 7: // Socket tools and machinist's vise with lead screw.
  place(-3.16,1.477,2,()=>{
   bench(2.652,ochre)
   b(0,1.554,-.379,2.641,1.304,.136,'264260')
   for(let j=-2;j<=2;j++)b(0,1.536+j*.211,-.304,2.413,.028,.019,metal)
   for(let j=-3;j<=3;j++){
    const u=j*.317
    b(u,1.559,-.24,.087,.497,.078,alloy)
    b(u,1.307,-.222,.142,.263,.098,j%2?red:gold)
    if(j<0)for(const s of both)b(u+.063*s,1.852,-.24,.072,.186,.096,white,0,-s*.48)
    else b(u,1.843,-.239,.211,.121,.097,white)
   }
   t(.671,1.006,.139,.437,.144,.445,ink)
   for(const s of both)b(.671+s*.185,1.162,.139,.147,.324,.266,teal)
   pipe(.645,1.103,.139,.909,.085,alloy)
   t(.206,1.103,.139,.057,.349,.057,ink)
   b(-.72,.971,.121,.986,.094,.499,ink)
   for(let k=-2;k<=2;k++){
    const u=-.721+.171*k
    t(u,1.108,.123,.149,.191,.149,alloy)
    t(u,1.202,.123,.094,.023,.094,ink)
   }
   b(0,2.176,-.251,2.632,.169,.392,metal)
   l(0,2.081,-.208,2.434,.029,.198,gold)
   for(const s of both)slats(s*1.19,1.556,-.288,.153,.872,8)
  })
  place(2.44,2.438,2,()=>arm(gold))
  break

 case 8: // Pressure hatch with four radial hinges and EVA locker.
  place(-3.68,.19,1,()=>{
   b(0,1.366,0,2.707,2.724,.615,metal)
   disc(0,1.362,.351,2.389,.213,ink)
   disc(0,1.362,.489,2.058,.194,alloy)
   arc(0,1.362,.614,.883,red,0,0,2*pi,.168,16,true)
   for(const s of both)for(const k of both)
    b(s*.862,1.362+k*.823,.636,.479,.199,.153,white,0,s*k*.785)
   disc(0,1.362,.619,.931,.136,ink)
   disc(0,1.362,.721,.71,.119,'2766a0')
   arc(0,1.362,.795,.31,aqua,0,-1.114,.76,.041,7)
   for(const s of both)b(s*.65,1.362,.67,.202,.66,.172,ink)
   studs(0,1.362,.606,.717,12,metal,.098)
   for(const s of both){
    b(.653*s,1.362,.757,.132,.483,.076,gold)
    beacon(1.118*s,2.729,0,red)
    slats(1.134*s,.339,.324,.284,.433,5)
   }
  })
  place(2.37,2.676,2,()=>{
   b(0,1.089,-.328,2.196,2.151,.239,ink)
   for(const y of [.08,1.398,2.201])b(0,y,0,2.229,.152,.938,alloy)
   for(const s of both){
    tank(.516*s,0,1.148,white,.559)
    o(.516*s,1.793,0,.757,.671,.715,s>0?red:white)
    o(.516*s,1.817,.156,.694,.494,.611,'163c62')
    l(.516*s,2.115,.08,.357,.026,.089,aqua)
   }
  })
  place(-3.166,-8.064,1,()=>rescuePod(red),true)
  place(-6.494,-3.165,1,()=>gasRack(teal),true)
  break
 case 9: // Docked autonomous survey craft and charging gantry.
  place(-2.732,-2.601,0,()=>skiff('269ad2',false))
  place(2.861,2.44,3,()=>{
   arm('e48a39')
   b(0,1.304,-.513,2.567,2.577,.177,'324a6a')
   for(const s of both){
    b(s*1.264,1.235,-.367,.127,2.432,.27,alloy)
    l(s*1.265,1.336,-.227,.066,1.817,.037,gold)
   }
   b(0,2.554,-.27,2.756,.161,.683,alloy)
   l(0,2.468,-.132,2.196,.045,.35,white)
  })
  place(2.73,-2.686,0,()=>{for(const s of both)crate(s*.473,0,0,s===1?teal:ochre)})
  place(1.108,-23.286,0,carrier,true)
  place(5.286,-15.613,3,()=>{
   b(0,.186,0,4.115,.348,1.447,ink)
   for(let i=-1;i<=1;i++){
    b(1.364*i,1.236,-.526,1.212,2.12,.189,metal)
    b(1.364*i,2.219,-.046,1.231,.144,1.141,gold)
    l(1.364*i,2.132,0,.846,.048,.49,aqua)
    if(i===0)arm(gold)
    else for(let k=0;k<=1;k++)crate(1.364*i,.352+.802*k,0,k?teal:ochre)
   }
  },true)
  break
 case 10: // Main flight director with illuminated map, two flanking instruments and throttles.
  place(0,-3.53,0,()=>{
   bench(4.62,gold,1.309)
   b(0,1.601,-.436,4.457,1.399,.201,metal)
   panel(0,1.68,-.244,2.118,1.411,aqua,'scope')
   for(const s of both){
    panel(1.64*s,1.68,-.181,1.077,1.137,s===1?gold:green,s===1?'trace':'bars')
    keys(.563*s,.949,.211,.909,gold)
    b(1.483*s,.997,.188,.533,.152,.584,ink)
    for(const k of both){
     b(1.483*s+.116*k,1.168,.198,.059,.337,.078,white)
     b(1.483*s+.116*k,1.361,.159,.151,.127,.24,k>0?red:metal)
    }
    l(2.129*s,2.301,-.192,.157,.087,.067,gold)
    gauge(1.107*s,1.124,.102,.32,red)
    b(s*2.082,1.106,.184,.295,.4,.48,metal)
    for(let k=-1;k<=1;k++)l(s*2.082,1.106+k*.093,.434,.219,.048,.031,k===1?gold:aqua)
    for(let k=0;k<5;k++)l(s*(.46+k*.127),2.173,-.143,.061,.04,.023,k<3?gold:ink)
   }
   b(0,2.413,-.326,4.577,.192,.529,ink)
   for(const s of both)l(.987*s,2.403,-.054,1.211,.054,.03,gold)
   t(0,1.021,.438,.313,.192,.313,metal)
   o(0,1.111,.438,.277,.253,.277,'4695d6')
   arc(0,1.111,.438,.177,aqua,.837,0,pi*2,.019,12)
  })
  for(const s of both)place(2.665*s,-1.16,2,()=>chair(0,0,s>0?'ba6d3c':'287ca8',true))
  place(8.017,-2.804,3,()=>consoleBay('trace',aqua,3.389),true)
  place(-8.84,-2.175,0,()=>{
   // Port briefing table with a miniature of a colony and its two moons.
   b(0,.394,0,2.727,.786,1.236,ink)
   b(0,.812,0,3.097,.195,1.572,metal)
   b(0,.93,0,2.979,.062,1.488,'194d71')
   for(const s of both){
    l(0,.964,.689*s,2.845,.013,.044,gold)
    b(.996*s,.391,0,.236,.785,1.305,gold)
    keys(.926*s,.999,.414,.806,green)
   }
   o(0,1.611,0,.913,.913,.913,'4184c8')
   arc(0,1.611,0,.631,aqua,.256)
   for(const s of both){
    o(.955*s,1.626+.201*s,0,.271,.271,.271,white)
    t(.955*s,.971,0,.279,.066,.279,gold)
   }
   slats(0,.358,.619,1.319,.384,4)
  },true)
  break
 case 11: // Offset parabolic antenna with a central receiver arm.
  place(-2.682,2.555,2,()=>{
   t(0,.118,0,1.56,.229,1.56,ink)
   b(0,.679,0,.392,1.064,.432,alloy)
   disc(0,1.416,-.387,1.356,.351,metal)
   disc(0,1.416,-.273,1.879,.169,white)
   arc(0,1.416,-.182,1.001,white,0,0,2*pi,.274,16,true)
   arc(0,1.416,.038,1.126,teal,0,0,2*pi,.139,16,true)
   for(let j=0;j<8;j++){
    const a=pi*j/4
    b(.479*Math.cos(a),1.416+.479*Math.sin(a),-.16,.817,.051,.089,alloy,0,a)
   }
   disc(0,1.416,.226,.125,1.039,ink)
   disc(0,1.416,.742,.397,.278,metal)
   disc(0,1.416,.896,.253,.052,gold)
   // Ribbed rear of the antenna is visible from the eastern approach.
   for(let i=0;i<8;i++){
    const a=i*pi*.25
    b(.593*Math.cos(a),1.416+.593*Math.sin(a),-.513,.629,.067,.127,alloy,0,a)
    l(1.122*Math.cos(a),1.416+1.122*Math.sin(a),.154,.14,.113,.035,aqua,0,a)
   }
   disc(0,1.416,-.581,.728,.186,ink)
   disc(0,1.416,-.685,.536,.059,teal)
   plate(0,.599,.222,.313,.258,teal)
  })
  place(2.5,-2.814,0,()=>consoleBay('scope',teal))
  break
 case 12: // Astrometry hologram with connected waypoints and projected planet.
  place(-2.51,-2.368,0,()=>{
   t(0,.301,0,1.712,.595,1.712,'374e8d')
   t(0,.656,0,2.356,.174,2.356,ink)
   t(0,.742,0,2.162,.075,2.162,'357ebd')
   t(0,.791,0,.668,.045,.668,white)
   o(0,1.646,0,.863,.863,.863,'619bea')
   // Tiny relay spacecraft and a hex of projector lenses.
   for(let i=0;i<6;i++){
    const a=i*pi/3,u=.858*Math.sin(a),v=.858*Math.cos(a)
    t(u,.807,v,.228,.096,.228,ink)
    t(u,.866,v,.143,.035,.143,aqua)
    l(.852*Math.sin(a),.421,.852*Math.cos(a),.196,.123,.074,aqua,a)
   }
   b(-.836,1.524,.341,.19,.144,.17,gold)
   for(const s of both)b(-.836+.201*s,1.525+.063*s,.341,.218,.211,.056,white,0,.296)
   for(const s of both)o(.286*s,1.647-.038*s,.28,.282,.273,.109,'67d2c4',s*.706,.609)
   arc(0,1.646,0,.816,aqua,.825)
   arc(0,1.646,0,.914,purple,-.71)
   const path=[[-1.092,1.238],[-.834,1.991],[-.648,2.219],[.476,2.473],[1.023,1.791],[.675,1.22]]
   for(let j=0;j<path.length;j++){
    const [u,y]=path[j]
    o(u,y,.553,.15,.15,.15,j%2?white:gold)
    if(j){
     const [a,h]=path[j-1]
     l((u+a)/2,(y+h)/2,.553,Math.hypot(u-a,y-h),.024,.032,white,0,Math.atan2(y-h,u-a))
    }
   }
  })
  place(2.54,2.85,2,()=>consoleBay('bars',purple))
  break
 case 13: // Ion intake rotor and cryogenic drives.
  place(0,3.63,2,()=>{
   fan(12,aqua)
   for(const s of both){
    b(s*1.364,1.108,0,.389,2.198,.738,'276ba4')
    for(let j=0;j<5;j++)l(s*1.373,.49+j*.31,.391,.229,.164,.052,j>3?gold:aqua)
    pipe(s*1.251,2.247,0,.599,.282,alloy)
    plate(1.359*s,.239,.385,.359,.159,gold)
    for(const j of both)b(1.543*s,1.188,.302*j,.084,1.783,.123,ink)
   }
   arc(0,1.326,.725,.696,'347199',0,0,pi*2,.04,16,true)
  })
  for(const s of both)place(2.741*s,-2.46,0,()=>tower(aqua,8))
  break
 case 14: // Plasma exhaust bell with segmented magnetic pole shoes.
  place(2.366,2.88,2,()=>{
   b(0,.28,-.102,2.254,.523,.96,ink)
   disc(0,1.371,-.147,2.335,1.192,'873451')
   disc(0,1.371,.384,1.898,.217,ink)
   for(let j=0;j<10;j++){
    const a=j*.628
    b(.916*Math.sin(a),1.371+.916*Math.cos(a),.517,.35,.516,.285,j%2?red:white,0,-a)
    l(.916*Math.sin(a),1.371+.916*Math.cos(a),.671,.148,.255,.027,pink,0,-a)
   }
   arc(0,1.371,.531,.529,pink)
   disc(0,1.371,.54,.659,.156,'a52264')
   disc(0,1.371,.641,.526,.099,gold)
   o(0,1.371,.686,.33,.332,.198,white)
   studs(0,1.371,.503,.665,10,gold,.097)
   for(const s of both){
    b(.866*s,.342,.408,.556,.233,.151,metal)
    slats(.866*s,.322,.491,.485,.184,3)
   }
   arc(0,1.371,.502,.409,red,0,0,2*pi,.051,16,true)
  })
  place(-2.598,-2.274,1,()=>gasRack(pink))
  break
 case 15: // Focusing cage around a suspended warp crystal.
  place(0,3.37,2,()=>{
   t(0,.215,0,2.216,.417,2.216,ink)
   t(0,.438,0,1.751,.123,1.751,metal)
   t(0,.509,0,.878,.044,.878,'7661af')
   for(const s of both){
    arc(0,1.45,0,1.148,alloy,.49*s,0,pi*2,.147,20,true)
    arc(0,1.45,.047,.963,s>0?purple:aqua,.49*s,0,pi*2,.069,20)
    b(1.292*s,1.197,0,.248,2.358,.521,'46317f',0,-s*.088)
    l(1.325*s,1.493,.27,.112,1.442,.036,purple,0,-s*.088)
    for(let j=-1;j<=1;j++){
     b(s*(1.308+j*.047),1.435+j*.517,0,.347,.114,.569,ink,0,-s*.088)
     l(s*(1.308+j*.047),1.435+j*.517,.289,.212,.034,.022,white,0,-s*.088)
    }
   }
   b(0,1.45,0,.833,.833,.713,'844dc7',0,.785)
   b(0,1.45,.358,.659,.659,.043,ink,0,.785)
   l(0,1.45,.387,.486,.486,.019,aqua,0,.785)
   l(0,1.45,.409,.28,.28,.027,white,0,.785)
   for(let j=0;j<8;j++){
    const a=j*pi*.25
    b(.771*Math.sin(a),1.45+.771*Math.cos(a),0,.139,.214,.103,j%2?purple:alloy,0,-a+.785)
   }
   plate(0,.194,1.1,.778,.254,purple)
  })
  place(-3.52,0,1,()=>consoleBay('trace',purple))
  break

 case 16: // Transit office with illuminated route diagram.
  place(-2.73,-2.345,0,()=>{
   bench(2.526,teal)
   b(0,1.524,-.246,2.334,1.258,.253,ink)
   for(const s of both){
    const y=1.548+s*.165,tint=s>0?aqua:gold
    l(0,y,-.091,1.901,.042,.062,tint)
    for(let j=-2;j<=2;j++)disc(j*.456,y,-.043,.144,.043,j===1?red:white)
   }
   l(.226,1.548,-.064,.556,.043,.066,white,0,.626)
   keys(-.426,.947,.157,1.24,aqua)
   b(.789,1.022,.123,.352,.219,.375,alloy)
   b(.789,1.05,.32,.215,.042,.034,ink)
   b(.788,1.033,.377,.174,.015,.106,white)
   for(const s of both)for(let j=-1;j<=1;j++)
    l(.609*j,1.548+s*.417,-.103,.402,.049,.056,j==0?white:teal)
   for(const s of both){
    b(1.179*s,1.541,-.194,.102,1.32,.352,alloy)
    l(1.179*s,1.554,-.011,.055,1.042,.028,aqua)
   }
  })
  place(2.73,2.724,2,()=>seats('379896'))
  break
 case 17: // Lobby with winged insignia, brushed brass and stone.
  place(2.767,2.452,2,()=>{
   b(0,.351,0,2.261,.692,1.009,alloy)
   b(0,.724,0,2.32,.117,1.09,ink)
   b(0,.417,.505,.882,.278,.062,gold)
   arc(0,1.616,0,.872,ochre,0,0,2*pi,.14,16,true)
   arc(0,1.616,.117,.86,gold)
   b(0,1.571,0,.492,.498,.49,white,0,.785)
   for(const s of both)for(let j=0;j<3;j++)
    b(s*(.549+j*.19),1.414+j*.137,.204,.762+j*.138,.147,.113,gold,0,s*.421)
   for(const s of both){
    slats(s*.767,.358,.506,.423,.363,5)
    b(.366*s,.341,.534,.167,.045,.017,ink)
   }
   b(0,1.571,.259,.383,.383,.056,teal,0,.785)
   l(0,1.571,.29,.211,.211,.019,white,0,.785)
   for(let k=-2;k<=2;k++)l(.116*k,2.074-.047*Math.abs(k),.147,.056,.056,.062,white,0,.785)
  })
  place(-2.651,-2.658,0,()=>seats('d46951'))
  break
 case 18: // Heat exchanger and forced ventilation.
  place(-2.773,-2.406,0,()=>{
   for(const s of both)tank(.812*s,0,2.196,'2589ae',.443)
   for(let j=0;j<8;j++){
    pipe(0,.346+j*.212,0,1.389,.149,j%2?alloy:aqua)
   }
   for(const s of both)t(.513*s,1.13,.099,.058,1.783,.055,ink)
   gauge(0,1.256,.167,.677,'3591d7')
   pipe(0,.456,.189,1.624,.061,ink)
   for(const s of both){
    b(.509*s,.638,.184,.125,.76,.143,ink)
    for(let i=0;i<4;i++)l(.509*s,.407+i*.143,.26,.059,.091,.019,i===3?gold:aqua)
    b(.811*s,.166,0,.562,.293,.56,ink)
   }
   pipe(0,1.96,0,1.766,.142,metal)
   for(let i=-3;i<=3;i++)t(.122*i,1.489,-.039,.051,.914,.059,metal)
  })
  place(2.42,2.511,2,()=>fan(6,aqua))
  break
 case 19: // Seed propagation rack with individually marked growing drawers.
  place(2.345,2.278,3,()=>seedTray(white,false))
  place(-2.453,-2.723,0,()=>{
   b(0,1.063,0,2.262,2.114,.76,ink)
   for(let j=0;j<4;j++)for(let k=-1;k<=1;k++){
    const u=k*.726,y=.332+j*.481
    b(u,y,.399,.691,.438,.122,j===2&&k===0?teal:white)
    b(u,y+.087,.471,.342,.088,.034,metal)
    l(u,y-.077,.479,.25,.045,.019,[green,gold,purple,pink][j])
   }
   for(const s of both)palm(.548*s,0,2.396,green)
   for(const s of both){
    b(.548*s,2.124,0,.724,.097,.556,teal)
    for(let k=-1;k<=1;k++)l(.55*s+.127*k,2.137,.28,.07,.031,.027,gold)
   }
  })
  break
 case 20: // Twin pressure regulators and emergency bleed valve.
  place(2.447,-2.535,0,()=>gasRack('cc553e'))
  place(-2.566,2.634,2,()=>{
   tank(0,0,1.973,alloy,1.098)
   gauge(0,1.282,.592,.692,red)
   pipe(0,1.318,0,2.172,.31,red)
   for(const s of both){
    t(.957*s,.694,0,.302,1.342,.302,red)
    t(.957*s,.162,0,.419,.314,.419,ink)
   }
  })
  break
 case 21: // Magnetic liftoff pad.
  place(-2.415,2.421,1,()=>{
   t(0,.139,0,2.676,.256,2.676,ink)
   t(0,.275,0,2.457,.099,2.457,metal)
   for(const s of both){
    l(s*.471,.334,0,.161,.035,1.406,gold)
    for(const k of both)l(s*.783,.337,k*.786,.396,.031,.092,white,s*k*.785)
   }
   l(0,.341,0,.899,.035,.174,gold)
   for(let k=0;k<12;k++){
    const a=k*pi/6
    l(1.137*Math.sin(a),.338,1.137*Math.cos(a),.092,.028,.091,k%3?aqua:gold,a)
   }
   skiff(gold,true)
  })
  place(2.684,-2.427,0,()=>{crate(.507,0,0,ochre);crate(-.523,0,0,metal);crate(.507,.808,0,teal)})
  break
 case 22: // Reclamation hopper with opposed crushing rollers.
  place(-2.15,1.66,2,()=>{
   b(0,.819,0,1.974,1.628,.97,'298774')
   b(0,.583,.489,1.326,.718,.146,ink)
   b(0,.286,.656,1.427,.109,.731,alloy)
   b(0,1.369,.476,1.755,.417,.167,ink)
   pipe(0,1.348,.527,1.522,.322,metal)
   for(let i=-4;i<=4;i++)pipe(i*.165,1.348,.527,.091,.386,gold)
   for(const s of both)b(s*.923,1.889,0,.189,.68,1.048,alloy,0,-s*.415)
   b(0,1.896,-.458,1.912,.645,.116,metal)
   for(const i of [-1,0,1])b(i*.359,.581,.655,.278,.27,.33,i?gold:red,0,i*.318)
   for(const s of both){
    b(.827*s,.594,.483,.264,.841,.116,metal)
    for(let i=-1;i<=1;i++)l(.825*s,.588+.215*i,.551,.151,.116,.026,i>0?green:ink)
    b(.824*s,1.828,.441,.151,.57,.13,ink,0,-.423*s)
   }
   for(let j=-4;j<=4;j++)b(.166*j,1.048,.499,.091,.131,.067,gold,0,-.543)
   plate(0,1.966,-.389,.984,.334,green)
  })
  place(2.591,2.573,2,()=>{
   cart(0,.345,0,1.993,1.086,ink)
   for(const s of both)crate(.461*s,.421,0,s>0?green:metal)
  })
  break
 case 23: // Reef exhibit. Recessed blue backing, carved fish, coral and sand.
  place(-2.795,2.491,2,()=>{
   b(0,1.247,-.277,2.569,2.411,.144,'185c87')
   b(0,.348,0,2.674,.667,.917,'263b54')
   b(0,.73,0,2.614,.122,.811,'f0c683')
   b(0,2.389,0,2.7,.187,.949,metal)
   l(0,2.281,0,2.423,.036,.637,aqua)
   for(const s of both){
    b(1.273*s,1.521,0,.107,1.677,.758,ink)
    palm(.827*s,.032,1.147,teal)
   }
   for(const [u,y,v,tint,s] of [[-.632,1.694,.182,gold,1],[.626,1.993,.11,white,-1],[.382,1.459,.08,pink,-1]]){
    o(u,y,v,.633,.302,.196,tint)
    b(u-.327*s,y,v,.19,.19,.083,tint,0,.785)
    o(u+.18*s,y+.024,v+.093,.064,.066,.046,ink)
    o(u-.044*s,y+.127,v,.246,.167,.076,tint,0,.337*s)
    o(u-.056*s,y-.035,v+.088,.166,.081,.068,'e77954',0,.459*s)
    o(u-.167*s,y,v,.072,.271,.184,tint===white?gold:white)
   }
   for(let i=0;i<4;i++)o(-.212+.091*Math.sin(i),1.753+i*.111,.221,.058,.058,.058,aqua)
   for(let i=-4;i<=4;i++)o(.164*i,.841,.225+.08*Math.cos(i),.269,.164,.147,i%2?alloy:metal)
   for(const [u,h,tint] of [[-.451,.533,'ee6456'],[.23,.36,pink],[.631,.416,ochre]]){
    t(u,.814+h/2,.062,.073,h,.064,tint)
    for(const s of both){
     const y=.837+h*(s<0?.491:.672)
     t(u+.082*s,y,.062,.062,.246,.068,tint,0,-s*.853)
     o(u+.159*s,y+.081,.062,.094,.089,.091,tint)
    }
   }
   for(const s of both)slats(.909*s,.317,.467,.515,.288,4)
   plate(0,.324,.47,.919,.341,aqua)
  })
  place(2.524,-2.267,0,()=>seats('2c8198'))
  break
 case 24: // Meteorite gallery.
  place(2.534,-2.681,0,()=>{
   for(let j=-1;j<=1;j++){
    const u=.836*j,h=j?.823:1.164
    t(u,h*.5,0,.765,h,.765,'373758')
    t(u,h,0,.822,.105,.822,alloy)
    l(u,h*.686,.384,.35,.088,.027,gold)
    t(u,h+.151,0,.061,.246,.061,metal)
    const tint=[ochre,purple,aqua][j+1]
    for(const k of [-1,0,1])b(u+.15*k,h+.5-.117*Math.abs(k),0,.219,k?.394:.752,.273,tint,.404,-k*.44)
    arc(u,h+.517,-.207,.501,tint,0,-1.991,1.991,.037,11)
    for(const s of both){
     b(u+s*.249,h+.142,0,.104,.293,.147,ink,0,-s*.492)
     t(u+s*.267,h+.296,0,.091,.081,.094,tint)
    }
    plate(u,.327,.388,.399,.149,tint)
   }
  })
  place(-2.487,2.719,2,()=>seats('9d73d2'))
  break
 case 25: // Robotic assembly line.
  for(const s of both)place(s*2.56,2.65,s>0?3:1,()=>{
   arm(s>0?red:gold)
   b(.686,.541,0,.822,1.056,.863,metal)
   for(let j=-2;j<=2;j++)pipe(.686,1.111,.155*j,.857,.123,j%2?ink:alloy)
   slats(.691,.708,.434,.607,.427,4)
   plate(.691,.256,.434,.597,.191,gold)
   beacon(.063,.328,-.37,red)
  })
  place(2.666,-2.576,0,()=>skiff(metal,false))
  break
 case 26: // Propellant cradle and metered withdrawal pump.
  place(-2.442,-2.552,0,()=>{
   for(const y of [.088,1.057,2.025])b(0,y,0,2.109,.148,1.784,ink)
   for(const s of both){
    b(1.003*s,1,0,.123,1.936,1.657,alloy)
    for(const j of both){
     const y=.579+(j+1)*.482
     disc(.458*s,y,0,.816,1.609,j>0?gold:red)
     disc(.458*s,y,.813,.596,.079,ink)
     disc(.458*s,y,.876,.287,.126,alloy)
     studs(.458*s,y,.867,.215,6,white,.052)
     b(.458*s,y,.948,.267,.065,.044,ink,0,s*.69)
    }
    b(1.062*s,1.053,0,.039,1.396,1.358,ink)
    for(const j of both)b(1.091*s,1.053,.249*j,.039,1.294,.254,gold,0,0)
   }
  })
  place(2.728,2.776,2,()=>{
   tank(-.393,0,2.189,gold,.861)
   b(.627,.798,0,.767,1.551,.711,ochre)
   gauge(.627,1.218,.361,.647,red)
   pipe(.039,.573,.05,.899,.242,ink)
  })
  break
 case 27:
  place(2.51,-2.551,0,()=>{
   tower('559eff',7)
   arc(0,1.523,0,1.006,aqua)
   arc(0,1.523,0,1.134,alloy,0,-2.522,2.522,.138,16,true)
  })
  place(-2.421,2.333,2,()=>consoleBay('bars',aqua))
  break
 case 28: // Floating transfer sleds on wall-mounted superconducting rails.
  for(const s of both)place(3.575*s,.014,s>0?3:1,()=>{
   for(const j of both){
    b(0,.249,.294*j,3.486,.478,.217,ink)
    l(0,.489,.294*j,3.428,.041,.115,aqua)
   }
   b(0,.674,0,2.215,.228,1.014,alloy)
   for(const j of both){
    crate(.453*j,.791,0,s>0?ochre:teal)
    b(.476*j,1.189,0,.087,.845,.942,ink)
    for(const k of both)b(1.333*j,.354,.294*k,.611,.093,.274,gold)
    for(let i=0;i<3;i++)l((1.204+.167*i)*j,.477,.426,.109,.071,.023,aqua)
   }
   l(0,.682,.514,1.913,.077,.036,gold)
  })
  break
 case 29:
  place(-2.689,-2.496,0,()=>{
   tower(red,9)
   for(const s of both){
    b(.948*s,1.206,0,.157,2.423,.413,white,0,.117*s)
    for(let j=0;j<6;j++)b((.95-j*.023)*s,.662+j*.281,0,.591,.114,.378,ochre,0,-s*.456)
   }
  })
  place(2.586,2.451,2,()=>consoleBay('trace',red))
  break
 case 30: // Stellarator with copper windings and a hot central plasma.
  place(2.28,-2.583,0,()=>{
   t(0,.168,0,1.901,.325,1.901,ink)
   for(const s of both)arc(0,1.348,0,1.011,ochre,.769*s,0,pi*2,.161,16,true)
   for(const s of both)arc(0,1.348,.138,1.053,s>0?gold:red,.769*s,0,pi*2,.064,16)
   o(0,1.348,0,.952,.961,.956,'ff8741')
   for(const s of both){
    arc(0,1.348,.171,.821,alloy,.468*s,0,2*pi,.053,12,true)
    for(const k of both)b(.714*s,.568,.358*k,.206,.822,.192,metal,0,-s*.289)
   }
   plate(0,.156,.947,.811,.185,red)
   arc(0,1.348,0,.664,white)
   for(let j=0;j<8;j++){
    const a=j*.785
    b(.853*Math.cos(a),1.348+.853*Math.sin(a),0,.378,.123,.266,alloy,0,a)
   }
  })
  place(-2.57,2.28,2,()=>gasRack(ochre))
  break
 }
}
