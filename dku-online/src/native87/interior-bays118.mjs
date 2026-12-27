// Exhibition cases, fitted furniture and procedural surfaces reuse the
// public hall cube and sign atlas. Layout work happens only on scene entry.
const solid=9,grain=10,lamp=11,garden=13,poster=17;
const print=19,lake=20,drum=21,chart=22,monitor=23,caption=24,proof=25,glaze=26;
const chalk=0xf7f3e9,silver=0xc0c7ca,dark=0x172537,oak=0xca985f,walnut=0x815333;
const teal=0x20605f,blue=0x22527c,orange=0xe58446,glow=0xffedcb,pale=0xc7eff4;

const topics={
  photo:['色彩与光影','01','Light & Colour'],
  media:['影像工作站','02','Image Studio'],
  form:['形态研究','03','Form Studies'],
  science:['观测与建模','01','Observation & Models'],
  campus:['校园空间','02','Campus Spaces'],
  talks:['交流与分享','03','Ideas on Display'],
  kitchen:['料理台','K','Kitchen Counter'],
  laundry:['洗涤与烘干','L','Wash & Dry'],
  printer:['打印与复印','P','Print & Copy'],
  games:['桌面游戏','A','Table Games'],
  shelf:['新书与期刊','LIB','Books & Journals']
};
const domestic={
  '公共厨房':'kitchen','洗衣区':'laundry','宿舍打印区':'printer',
  '宿舍活动室':'games','宿舍公共客厅':'games','活动室':'games'
};

// Place fitted cabinets at the two sides of the original opening. Ignore
// placeholder approaches whose coordinates are all zero.
function roomAnchors(info,k){
  const points=[];
  for(const room of info.rooms){
    const kind=domestic[room.name];
    if(!kind)continue;
    const path=room.approach?.[0];
    if(!path?.some(p=>p[0]||p[1]))continue;
    const mid=i=>{
      const values=path.map(p=>p[i]);
      return (Math.min(...values)+Math.max(...values))*.5/k;
    };
    points.push({kind,x:mid(0),z:mid(1)});
  }
  return points;
}

export function displayBays118({id,data,box,labels,open}){
  const home=id==='graduate-student-center'||id==='residence-hall'||id.startsWith('undergraduate-');
  const water=id==='water-pavilion',research=id==='whu-duke-research-institute';
  const ib=id==='innovation-building',cc=id==='conference-center',lib=id==='library';
  const rooms=home?roomAnchors(data.scenes[id],data.meterScale):[];
  const signs=new Map();
  function heading(put,title,y,v,width=2.71){
    if(!signs.has(title)){
      signs.set(title,labels.length);
      labels.push(topics[title]);
    }
    put(caption,chalk,0,y,v,width,width/6.4,.066,signs.get(title));
  }

  function choose({kind,axis,normal,edge,centre,span,depth,outside,rhythm,index}){
    if(water)return 'water';
    if(depth<.89)return kind;
    const x=axis?edge:centre,z=axis?centre:edge;
    if(home){
      for(const site of rooms){
        const d=axis?site.x-x:site.z-z,along=axis?site.z-z:site.x-x;
        if(d*normal<0&&Math.abs(d)<1.91&&Math.abs(along)<span*.5+2.11)return site.kind;
      }
      return kind;
    }
    if(ib){
      if(axis&&edge>14&&edge<15.2&&centre<21)return centre<9?'media':'photo';
      if(!axis&&edge>20&&edge<21&&centre>201)return x>210?'form':'media';
      if(!axis&&edge>7&&edge<8&&centre>78&&centre<195&&index%3===0)
        return ['media','photo','form'][index/3%3];
      if(!axis&&z>58&&x>60&&index%6===2)return index%12===2?'photo':'form';
    }
    if(cc){
      // Lined gallery along the shallow diagonal approach to the tea room.
      if(axis&&normal>0&&edge>115&&edge<123&&centre>72&&centre<145){
        const n=Math.round((centre-73)/5.5);
        return ['exhibit','window','section','window','charts','window'][n%6];
      }
      if(!axis&&edge>34&&edge<36&&centre<55&&index%2===0)return index===2?'section':'exhibit';
    }
    if(research){
      if(axis&&edge<2.4)return ['window','research','window','charts','window','models'][Math.floor(z/6.4)%6];
      if(axis&&edge>77&&edge<78)return index%4===2?'research':'window';
      if(!axis&&z<2.1)return index%2===1?'models':'window';
      if(axis&&edge>21&&edge<23)return centre<61?'charts':'research';
      if(!axis&&z>93&&z<94)return centre<62?'charts':'models';
      if(axis&&edge>70&&edge<71&&z>61&&z<71)return 'exhibit';
    }
    if(lib&&axis&&edge>14&&edge<15&&centre<21)
      return centre<7||centre>12?'shelf':'window';
    return kind;
  }

  // A common bench with a rebated toe kick, doors and concealed upper light.
  function bench(put,width,back,color,top=.868){
    put(home?glaze:solid,home?0x9fb8b1:0xe5e4df,0,2.394,back,width,4.595,.042);
    put(solid,dark,0,.156,.58,width-.094,.163,.55);
    put(solid,color,0,(top+.179)*.5,.513,width-.042,top-.192,.647);
    put(grain,oak,0,top,home?.511:.463,width-.017,.073,home?.68:.777);
    put(solid,dark,0,4.258,.515,width-.025,.854,.587);
    put(lamp,glow,0,3.825,.372,width-.265,.062,.225);
  }

  function workstation(put,a,variant){
    put(solid,dark,a,.946,.495,.351,.067,.265);
    put(solid,silver,a,1.143,.597,.109,.362,.103);
    put(monitor,dark,a,1.476,.562,1.041,.636,.076,variant);
    put(solid,dark,a,.935,.257,.65,.045,.196);
    put(solid,chalk,a+.442,.942,.246,.131,.071,.139);
  }

  function mediaCase(put,kind,width,back,index){
    bench(put,width,back,0x354854);
    heading(put,kind,4.211,.181);
    if(kind==='photo'){
      // A wide paper feed with a proof hanging naturally over the lip.
      put(solid,dark,0,1.14,.486,2.765,.476,.625);
      put(solid,silver,0,1.452,.49,2.793,.213,.679);
      put(solid,0x29384a,0,1.3,.151,2.45,.057,.068);
      put(solid,chalk,-.119,1.295,.101,1.945,.025,.165);
      put(proof,chalk,-.119,.921,.027,1.945,.752,.026,index%3);
      put(monitor,teal,1.188,1.454,.137,.297,.156,.026,2);
      for(const side of [-1,1]){
        const a=side*width*.344;
        put(proof,chalk,a,2.622,.735,width*.232,1.497,.048,index+(side>0?2:1));
        for(let j=-1;j<=1;j++)put(solid,j===1?silver:chalk,a+j*.171,1.269+j*.067,.471,.127,.692+j*.134,.165);
      }
      put(print,teal,0,2.656,.757,width*.341,1.414,.052,2);
    }else if(kind==='media'){
      const pitch=width*.282;
      for(let j=-1;j<=1;j++){
        const a=j*pitch;
        workstation(put,a,(j+index+1)%3);
        put(proof,chalk,a,2.798,.721,Math.min(1.426,pitch-.204),1.561,.059,j+index+2);
      }
    }else{
      // Physical paper structures: alternating folded ridges, a suspended
      // bridge and a helical study. No separate meshes for the individual ribs.
      for(let j=-1;j<=1;j++){
        const a=j*width*.299;
        put(solid,chalk,a,1.044,.455,width*.247,.258,.679);
        put(print,blue,a,2.893,.784,width*.261,1.355,.038,j+1);
        for(let i=-4;i<=4;i++){
          const h=j<0?.287+.377*Math.cos(i*.36):j>0?.73+.059*i:.581-.372*Math.cos(i*.74);
          put(solid,i%3===1?orange:j?chalk:teal,a+i*.127,1.173+h*.5,.43,.084,h,.414,0,j>0?i*.087:0);
        }
        if(!j)put(grain,walnut,a,2.115,.441,1.315,.049,.396);
      }
    }
  }

  function showcase(put,kind,width,back,index){
    bench(put,width,back,0x273849,.691);
    const title=kind==='section'?'campus':kind==='models'||research?'science':'talks';
    heading(put,title,4.211,.177);
    if(kind==='section'){
      // A cut-away meeting hall. Model balustrades, aisles and an oak
      // ceiling are recessed in the wall like a small architectural study.
      put(solid,0x28343e,0,2.279,.783,width-.27,2.958,.087);
      put(chart,chalk,0,2.184,.687,width*.338,1.469,.078,index%3);
      for(const side of [-1,1]){
        for(let i=0;i<5;i++){
          const u=side*width*(.213+.053*i),height=.239+i*.25;
          put(grain,oak,u,.721+height*.5,.446,width*.054,height,.622);
          put(solid,dark,u,.816+height,.543,width*.027,.186,.28);
        }
      }
      for(let i=-5;i<=5;i++){
        const a=i*width*.077,y=3.27-.027*i*i;
        put(grain,oak,a,y,.421,width*.052,.098,.64);
        put(solid,0x65737f,a,3.435-.0135*i*i,.448,.039,.377+.027*i*i,.044);
        if(i%2===0)put(lamp,glow,a,y-.069,.427,width*.041,.041,.597);
      }
      put(solid,chalk,0,.88,.312,width*.287,.318,.343);
      put(grain,oak,.28,1.186,.347,.225,.302,.197);
      put(solid,dark,.28,1.349,.333,.262,.052,.219);
    }else if(kind==='exhibit'){
      const unit=width*.28;
      for(let i=-1;i<=1;i++){
        const a=i*unit;
        put(grain,walnut,a,2.358,.404,unit*.89,2.34,.116);
        put(proof,chalk,a,2.358,.332,unit*.86,2.266,.045,i+index+1);
        put(solid,silver,a,.808,.364,unit*.735,.161,.481);
        for(let j=-1;j<=1;j++)put(solid,j===1?orange:j===0?teal:chalk,a+j*.244,.928,.366,.21,.182,.202);
      }
    }else{
      put(chart,chalk,0,2.401,.676,width*.801,2.27,.058,index%3);
      for(const side of [-1,1]){
        const a=side*width*.307;
        put(solid,0x243143,a,.891,.385,.572,.318,.524);
        put(monitor,teal,a,1.167,.411,.619,.323,.046,index%3);
        put(solid,chalk,a,.896,.121,.353,.112,.033);
      }
    }
  }

  function researchCase(put,kind,width,back,index){
    bench(put,width,back,0x365869,.857);
    heading(put,'science',4.212,.18);
    if(kind==='research'){
      put(garden,chalk,0,2.384,back-.05,width-.082,2.838,.023);
      for(let i=-1;i<=1;i++){
        const a=i*width*.279;
        put(solid,chalk,a,1.11,.524,1.151,.408,.598);
        put(solid,dark,a,1.802,.648,.967,1.086,.171);
        put(chart,teal,a,1.853,.518,.881,.592,.134,(i+index+1)%3);
        put(lamp,pale,a,2.369,.427,.932,.057,.423);
        put(solid,silver,a,1.397,.327,.815,.108,.231);
        for(let j=-1;j<=1;j++)
          put(solid,j?teal:orange,a+j*.22,1.493,.315,.134,.132,.147);
      }
      for(const sign of [-1,1])put(solid,dark,sign*width*.145,2.359,.071,.047,2.941,.088);
      put(solid,silver,0,3.202,.085,width-.014,.073,.067);
    }else{
      // A physical model of a measured wave and two illustrated notes.
      for(let i=-10;i<=10;i++){
        const h=.752+.371*Math.sin(.64*i+index)+.231*Math.cos(.5*i);
        put(solid,i%5===0?orange:i<0?teal:blue,i*width*.038,.893+h*.5,.394,width*.029,h,.432);
      }
      put(print,teal,-width*.221,2.983,.611,width*.415,1.326,.045,1);
      put(chart,teal,width*.221,2.983,.611,width*.415,1.326,.045,2);
    }
  }

  function residence(put,kind,width,back){
    bench(put,width,back,0x5d7873);
    heading(put,kind,4.218,.175);
    const n=Math.max(4,Math.floor(width/.936)),pitch=width/n;
    for(let i=0;i<n;i++){
      const a=(i+.5)*pitch-width*.5;
      put(grain,oak,a,3.239,.561,pitch-.033,1.109,.565);
      put(solid,dark,a+.21,2.876,.273,.045,.195,.032);
      put(solid,silver,a,.713,.178,pitch*.213,.036,.037);
      put(solid,0x2a4142,a-pitch*.5+.033,.512,.178,.012,.624,.027);
    }
    if(kind==='laundry'){
      const span=width*.696,count=Math.max(3,Math.floor(span/.967)),step=span/count;
      for(let i=0;i<count;i++){
        const a=step*(i+.5-count/2)-width*.124;
        for(let j=0;j<2;j++){
          const y=.648+j*1.066;
          put(solid,chalk,a,y,.466,step-.036,1.036,.74);
          put(drum,teal,a,y,.066,step-.069,1.01,.092,i+3*j);
        }
      }
      put(solid,0x314653,-width*.124,2.323,.449,span+.093,.104,.712);
      const a=width*.345;
      put(grain,walnut,a,1.816,.578,width*.189,.07,.578);
      for(let i=0;i<4;i++){
        put(solid,i%2===0?chalk:0x77a9b8,a-.136,.957+i*.106,.548,.53,.103,.418);
        put(solid,i%2===0?0xcf8456:chalk,a+.051,1.899+i*.103,.538,.464,.106,.39);
      }
      put(solid,teal,a+.326,1.083,.533,.192,.359,.211);
      put(solid,chalk,a+.326,1.295,.533,.107,.068,.143);
    }else if(kind==='kitchen'){
      for(const sign of [-1,1]){
        const a=sign*(width*.5-.64);
        put(solid,silver,a,1.27,.471,1.024,2.283,.766);
        put(solid,dark,a,1.651,.084,1.019,.025,.031);
        put(solid,chalk,a-sign*.366,1.124,.063,.063,.717,.071);
        put(solid,chalk,a-sign*.366,1.928,.063,.063,.436,.071);
      }
      for(let i=-1;i<=1;i++){
        const a=i*width*.142;
        put(solid,oak,a,2.041,.678,width*.132,.874,.357);
        put(solid,silver,a,1.745,.481,.196,.04,.069);
      }
      put(solid,silver,-.725,.914,.433,1.206,.035,.533);
      put(solid,dark,-.725,.932,.427,1.049,.013,.438);
      put(solid,silver,-.73,1.142,.711,.045,.468,.054);
      put(solid,silver,-.73,1.375,.568,.053,.057,.32);
      put(solid,chalk,.773,1.154,.455,.856,.497,.582);
      put(solid,dark,.722,1.158,.143,.638,.386,.063);
      put(solid,teal,1.09,1.158,.143,.083,.288,.047);
      for(let i=0;i<4;i++)put(solid,i===3?chalk:orange,.093,.941+i*.052,.399,.254,.076,.267);
      for(const side of [-1,1]){
        const a=side*width*.232;
        put(grain,walnut,a,1.803,.611,width*.147,.056,.514);
        for(let j=-1;j<=1;j++){
          const u=a+j*.196;
          put(solid,j===1?orange:j===0?teal:chalk,u,1.969,.552,.157,.267,.145);
          put(solid,walnut,u,2.116,.552,.161,.033,.154);
        }
        if(width>6.3){
          put(solid,dark,a,.922,.487,.641,.036,.489);
          put(solid,side===1?orange:silver,a,.996,.499,.344,.134,.303);
          put(solid,dark,a-side*.236,1.027,.499,.264,.039,.076);
        }
      }
    }else if(kind==='printer'){
      for(const side of [-1,1]){
        const a=side*width*.195;
        put(solid,chalk,a,.836,.482,1.183,1.442,.763);
        put(solid,dark,a,1.263,.093,.979,.333,.067);
        put(solid,chalk,a,1.136,.087,.811,.023,.146);
        put(solid,dark,a,.449,.089,1.03,.037,.047);
        put(solid,dark,a,.759,.089,1.03,.037,.047);
        put(solid,silver,a,1.629,.449,1.211,.129,.735);
        put(solid,chalk,a,1.794,.462,1.102,.216,.706);
        put(monitor,dark,a+.322,1.617,.072,.356,.215,.067,1);
        put(proof,chalk,a,2.301,.79,.764,.596,.026,side+1);
        const b=side*width*.353;
        for(let j=0;j<3;j++)put(solid,j===1?teal:chalk,b,.977+j*.146,.537,.492,.144,.407);
        put(grain,oak,b,1.957,.557,width*.181,.078,.614);
        for(let j=-1;j<=1;j++)put(solid,j===1?silver:blue,b+j*.139,2.209,.583,.122,.427,.277);
      }
    }else{
      for(let i=-2;i<=2;i++){
        const a=i*width*.178;
        put(proof,chalk,a,2.087,.693,width*.158,1.02,.062,i+2);
        for(let j=0;j<3;j++)put(solid,[orange,teal,blue][j],a,.96+j*.112,.462,.728,.11,.401,0,(i+j)*.023);
      }
    }
  }

  function journalRack(put,width,back){
    put(grain,walnut,0,2.377,back,width,4.62,.084);
    heading(put,'shelf',4.21,.281);
    const count=Math.floor(width/.71),step=(width-.223)/count;
    for(let r=0;r<4;r++){
      const y=.419+r*.876;
      put(grain,oak,0,y,.394,width,.059,.682);
      put(lamp,glow,0,y+.047,.201,width-.113,.036,.117);
      for(let i=0;i<count;i++){
        const a=step*(i+.5-count*.5),variant=i+r*(r+1)*2+count;
        const rise=.546+.035*((i*3+r*2)%5),span=.467+.028*((i*2+r)%4);
        put(proof,chalk,a,y+.03+rise*.5,.479+.02*((i*7+r)%4),span,rise,.121,variant,(i%3-1)*.075);
      }
    }
    put(grain,oak,0,3.926,.425,width,.106,.804);
  }

  function lakeWindow(put,width,back){
    put(lake,chalk,0,2.389,back,width,4.621,.064);
    const count=Math.max(3,Math.round(width/1.671));
    for(let i=1;i<count;i++)
      put(solid,0x627579,width*(i/count-.5),2.394,back-.113,.064,4.591,.126);
    for(const y of [.184,3.754])put(solid,silver,0,y,back-.114,width,.062,.136);
    // Deep wood sill with reading cushions, all behind the original wall.
    put(grain,walnut,0,.426,.451,width,.134,.782);
    put(solid,0x416252,0,.249,.608,width-.122,.292,.422);
    for(const side of [-1,1]){
      const a=side*width*.315;
      put(solid,side===1?0x6dada2:0xd39f62,a,.532,.453,width*.248,.082,.59);
      put(solid,side===1?0xc6cbbb:0x989380,a+.176,.73,.689,.488,.323,.133);
    }
  }

  function office(put,a,u,unit,i){
    put(monitor,dark,a,1.21,.652,.686,.404,.06,i%3);
    const b=u-unit*.315;
    put(solid,silver,b,.856,.547,.374,.095,.32);
    put(solid,chalk,b,.927,.562,.334,.049,.273);
    if(i%3===1){
      for(let j=0;j<3;j++){
        const c=b+(j-1)*.093;
        put(solid,[teal,orange,dark][j],c,1.108,.563,.083,.317,.227);
        put(solid,chalk,c,1.159,.444,.064,.148,.013);
      }
    }else{
      put(solid,i===0?orange:teal,b,.974,.559,.342,.051,.289);
      put(solid,chalk,b,1.024,.56,.315,.051,.237);
      put(solid,silver,a+.427,.889,.46,.139,.186,.143);
      for(let n=-1;n<=1;n++)put(solid,n===1?teal:walnut,a+.427+n*.034,1.024,.457,.018,.247,.017);
    }
    put(solid,chalk,u-unit*.333,.347,.311,.483,.016,.028);
    put(solid,silver,u+unit*.461,1.11,.662,.054,.648,.391);
  }

  function presentation(put,width,index){
    const slide=index%3;
    put(chart,chalk,0,2.835,.557,width*.807,2.039,.047,slide);
    for(const side of [-1,1]){
      const a=side*width*.343;
      put(solid,dark,a,1.113,.619,.059,.281,.068);
      put(solid,silver,a,1.266,.557,.053,.073,.227);
    }
  }

  function reading(put,span){
    for(const side of [-1,1]){
      const a=.105+side*span*.186;
      put(solid,dark,a,.263,.257,.074,.446,.071);
      put(solid,dark,a,.101,.257,.479,.043,.405);
      put(solid,0x407d88,a,.504,.264,.512,.074,.39);
      put(solid,0x255973,a,.786,.052,.513,.505,.067);
    }
  }

  function build({kind,put,width,back,index}){
    if(kind==='media'||kind==='photo'||kind==='form')mediaCase(put,kind,width,back,index);
    else if(kind==='charts'||kind==='exhibit'||kind==='section')showcase(put,kind,width,back,index);
    else if(kind==='models'||kind==='research')researchCase(put,kind,width,back,index);
    else if(kind==='water')lakeWindow(put,width,back);
    else if(kind==='shelf')journalRack(put,width,back);
    else if(home&&kind)residence(put,kind,width,back);
    else return false;
    return true;
  }

  function gallery(x,z,turn,tone,motif){
    // Thin hanging cases use the same printed designs as the exhibition bays.
    // Both faces read left to right and remain above the original lintels.
    if(!open(x,z))return;
    const put=(r,color,a,y,w,h,d,choice=0)=>box(r,color,x+(turn?0:a),y,z+(turn?a:0),
      turn?d:w,h,turn?w:d,0,0,choice);
    put(solid,tone,0,4.586,3.176,.164,.34);
    put(lamp,glow,0,4.482,3.091,.051,.259);
    for(const side of [-1,1])put(solid,dark,side*1.128,4.978,.027,1.142,.027);
    put(proof,chalk,0,3.661,2.577,1.567,.09,motif);
    put(solid,tone,0,2.855,2.674,.092,.188);
  }

  function ribs(){
    for(const z of [4.279,11.139,17.999]){
      for(let j=0;j<4;j++){
        const centre=4.707+j*7.003;
        for(let i=0;i<17;i++){
          const theta=Math.PI*(i+.5)/17,sn=Math.sin(theta),cs=Math.cos(theta);
          const dx=3.492*sn,dy=2.011*cs,span=2*Math.sin(Math.PI/34)*Math.hypot(dx,dy);
          const y=2.966+2.011*sn,x=centre+3.492*cs,angle=Math.atan2(-dy,dx);
          box(solid,chalk,x,y,z,span+.048,.231,.418,0,angle);
          box(grain,oak,x,y-.048,z,span+.052,.047,.482,0,angle);
        }
      }
    }
    for(let i=0;i<5;i++){
      const x=1.204+i*7.003;
      for(const side of [-1,1]){
        box(grain,walnut,x+side*.132,3.086,11.139,.089,.202,18.111);
        box(lamp,glow,x+side*.132,2.974,11.139,.057,.085,18.086);
      }
      for(const z of [4.279,11.139,17.999])
        box(solid,chalk,x,4.227,z,.18,2.617,.331);
    }
  }

  function finish(){
    if(water)ribs();
    if(ib){
      for(const start of [48.6,145.2])for(let i=0;i<6;i++){
        const x=start+i*9.15;
        for(const side of [-1,1])gallery(x,34.63+side*5.68,true,blue,i+(side>0?2:0));
      }
    }
    if(cc){
      for(let i=0;i<8;i++){
        const z=79.18+i*9.04,x=96.26+i*.818;
        for(const sign of [-1,1]){
          gallery(x+sign*5.314,z,false,walnut,i+(sign>0?1:0));
          box(grain,oak,x+sign*3.45,4.764,z,.419,.241,8.217);
          box(lamp,glow,x+sign*3.45,4.624,z,.106,.066,8.134);
        }
      }
    }
    if(research){
      // Folded ceiling baffles over the project promenade.
      for(let i=0;i<43;i++){
        const z=12+i*1.842,y=4.236+.377*Math.cos(i*.457),x=12.47;
        if(!open(x,z))continue;
        const turn=.184*Math.sin(i*.28);
        box(solid,i%5===1?teal:i%5===2?blue:chalk,x,y,z,6.496,.19,.54,0,turn);
        box(lamp,pale,x,y-.094,z,6.221,.033,.24,0,turn);
        box(solid,silver,x,(5.566+y)*.5,z,.047,5.566-y,.047);
        if(i%6===0)gallery(x+5.69,z,false,teal,i/6);
      }
    }
  }
  return {hasRooms:home||water||research,choose,build,finish,office,presentation,reading};
}


// The prints, projected diagrams and laundry controls contain no live data.
// Signed local coordinates keep the same handedness on opposing surfaces.
export const displayShader118=`
float disk118(vec2 p,float r){
  return 1.-smoothstep(r-.006,r+.006,length(p));
}
vec3 print118(vec2 uv,float variant){
  vec3 paper=vec3(.956,.907,.797),navy=vec3(.044,.195,.25),rust=vec3(.89,.331,.176);
  vec3 green=vec3(.194,.513,.522),gold=vec3(.997,.675,.239);
  if(mod(variant,12.)>=6.){
    navy=vec3(.278,.104,.263);
    rust=vec3(.709,.162,.35);
    green=vec3(.337,.558,.762);
    gold=vec3(.816,.655,.398);
  }
  if(mod(variant,24.)>=12.){
    navy=vec3(.068,.216,.187);
    rust=vec3(.279,.491,.38);
    green=vec3(.102,.384,.376);
    gold=vec3(.876,.672,.277);
  }
  float index=mod(variant,6.);
  float x=uv.x,y=uv.y;
  vec3 c;
  if(index<.5){
    float top=.469+.124*sin(7.17*x)+.052*cos(15.*x);
    c=mix(mix(gold,paper,y),rust,disk118(uv-vec2(.653,.68),.136));
    c=mix(c,green,1.-smoothstep(top-.008,top+.008,y));
    c=mix(c,navy,1.-smoothstep(.28,.29,y+.126*cos(x*5.71)));
  }else if(index<1.5){
    float bridge=length(vec2((x-.5)*.68,y-.529));
    c=mix(navy,green,step(.55,x));
    c=mix(c,paper,line(bridge,.058,.006)*.86);
    c=mix(c,gold,disk118(uv-vec2(.71,.364),.124));
    c=mix(c,rust,disk118(uv-vec2(.248,.711),.075));
  }else if(index<2.5){
    vec2 tile=fract(uv*vec2(3.,4.))-.5;
    float seed=hash(floor(uv*vec2(3.,4.)));
    c=mix(navy,paper,step(.47,seed));
    vec3 spot=mix(rust,green,step(.55,seed));
    c=mix(c,spot,disk118(tile,.424));
    if(seed>.71)c=mix(c,gold,disk118(tile+vec2(.13,.05),.238));
  }else if(index<3.5){
    float block=floor(x*6.);
    float y0=.389+.189*hash(vec2(block,9.));
    c=mix(paper,gold,disk118(uv-vec2(.274,.72),.162));
    c=mix(c,mix(navy,green,fract(block*.683)),step(y,y0));
    c+=.273*line(y,.047,.008)*step(y,y0-.036)*step(.236,fract(x*12.));
    c=mix(c,rust,step(y,.192));
  }else if(index<4.5){
    float slope=.203*sin(y*5.27+x*8.52)+y;
    c=mix(green,paper,smoothstep(.36,.38,slope));
    c=mix(c,rust,smoothstep(.67,.69,slope));
    c=mix(c,navy,line(slope,.137,.013));
  }else{
    c=mix(navy,rust,step(.52,x+y*.389));
    float a=abs(fract((x-y*.522)*7.)-.5);
    c=mix(c,paper,step(a,.115)*step(y,.716));
    c=mix(c,gold,disk118(uv-vec2(.639,.62),.21));
  }
  return c;
}

vec3 reflectedShore118(float along){
  vec3 ray=normalize(P-cameraPosition);
  float span=max(.18,abs(dot(ray,N)));
  vec2 axis=vec2(box.x<box.z?ray.z:ray.x,ray.y)/span;
  vec2 q=vec2(along,P.y)+axis*18.;
  float sunset=max(night,stars);
  float shore=1.-smoothstep(-.23,.16,q.y);
  float wave=.49+.27*sin(q.x*.83+q.y*22.)+.22*cos(q.x*1.53-q.y*17.);
  q.x+=shore*(wave-.5)*.86;
  float y=abs(q.y)+shore*(wave-.5)*1.256;
  vec3 sky=mix(vec3(.877,.931,.964),vec3(.449,.721,.89),smoothstep(.1,19.,y));
  sky=mix(sky,vec3(.059,.128,.226),sunset);
  float bay=floor(q.x/23.),roof=3.19+hash(vec2(bay,23.))*3.71;
  vec2 unit=vec2(q.x/1.721,y/1.873);
  float frame=max(line(unit.x,1.,.038),line(unit.y,1.,.053));
  frame=max(frame,max(line(q.x,11.971,.238),1.-smoothstep(.146,.19,abs(y-roof+.256))));
  vec3 glass=mix(vec3(.274,.498,.576),vec3(.714,.803,.846),hash(floor(unit)));
  glass=mix(glass,mix(vec3(.056,.129,.193),vec3(1.,.81,.419),step(.514,hash(floor(unit)))),sunset);
  vec3 face=mix(glass,vec3(.938,.89,.788)*(1.-sunset*.774),frame);
  sky=mix(sky,face,1.-smoothstep(roof-.053,roof+.113,y));
  float canopy=.873+.311*sin(q.x*1.713)+.26*cos(q.x*4.73);
  float cover=hash(floor(vec2(q.x,y)*9.));
  sky=mix(sky,mix(vec3(.123,.249,.166),vec3(.521,.647,.294),cover)*(1.-sunset*.77),1.-smoothstep(canopy-.15,canopy+.15,y));
  sky=mix(sky,vec3(.65,.629,.472)*(1.-sunset*.71),1.-smoothstep(.16,.22,y));
  vec3 water=mix(sky,vec3(.132,.426,.517)*(1.-sunset*.723),.393+.274*smoothstep(2.,12.,y));
  water+=vec3(.228,.261,.294)*smoothstep(.842,.984,wave);
  water+=vec3(.137,.123,.041)*line(q.y+wave*.417,1.264,.047)*.619;
  return mix(sky,water,shore);
}

vec3 display118(vec3 c,float objectLight,float u,float along,float front,float span,float rim){
  if(abs(front)<.5)return c*.66;
  vec2 uv=vec2(u*sign(front)*(box.x<box.z?-1.:1.)+.5,local.y+.5);
  vec2 nearest=min(uv,1.-uv);
  float edge=min(nearest.x,nearest.y);
  float x=uv.x,y=uv.y;
  vec3 paper=vec3(.942,.927,.87),navy=vec3(.053,.153,.211),aqua=vec3(.113,.653,.688);
  vec3 ochre=vec3(.969,.578,.193);
  if(role==20.)return mix(reflectedShore118(along),vec3(.642,.805,.877),.034+.204*rim);
  if(role==21.){
    vec2 p=uv-vec2(.5,.435);p.x*=span/box.y;
    c=paper;
    c=mix(c,navy,disk118(p,.304));
    c=mix(c,vec3(.507,.587,.621),disk118(p,.265));
    c=mix(c,vec3(.034,.123,.167),disk118(p,.232));
    float cloth=y+.037*sin(x*15.+label);
    c=mix(c,mix(aqua,ochre,step(.5,fract(label*.646))),disk118(p,.206)*step(cloth,.364));
    c+=.141*disk118(p+vec2(.091,-.057),.105);
    c=mix(c,navy,step(.813,y)*step(y,.947));
    if(y>.841&&y<.913)c=mix(c,y<x?ochre:aqua,line(x,.172,.025));
    return c*objectLight+rim*.146;
  }
  if(role==22.){
    if(edge<.038)return navy;
    vec2 chart=uv*vec2(16.,8.);
    float grid=max(line(chart.x,1.,.025),line(chart.y,1.,.025));
    c=mix(navy,vec3(.102,.307,.374),y*.45)+grid*.048;
    if(label==1.){
      vec2 p=(uv-.5)*vec2(span/box.y,.96);
      p.x*=.681;
      float a=atan(p.y,p.x);
      float r=length(p);
      c=mix(c,aqua,step(r,.216+.146*cos(a*5.)));
      c=mix(c,paper,line(r,.127,.003)*.72);
      c=mix(c,ochre,disk118(p,.081));
      return c;
    }
    if(label==2.){
      float arc=.5+.216*sin(13.4*x+.62);
      float crest=.5+.191*cos(16.38*x);
      c=mix(c,aqua,.72*(1.-smoothstep(.037,.042,abs(y-arc))));
      c=mix(c,ochre,.89*(1.-smoothstep(.016,.028,abs(y-crest))));
      return mix(c,paper,step(abs(y-arc),.018)*line(x,.125,.007));
    }
    float band=floor((x-.361)*15.);
    float v=.209+.494*hash(vec2(band,label));
    if(x>.361&&x<.932&&y>.169&&y<v&&fract(chart.x*.9375)>.239)
      c=mix(aqua,ochre,step(.415,v)*.738);
    float wave=.525+.139*sin(x*14.+label*1.96)+.066*cos(x*32.);
    c=mix(c,paper,step(.36,x)*(1.-smoothstep(.008,.019,abs(y-wave))));
    vec2 inset=(uv-vec2(.197,.504))*vec2(min(3.,span/box.y),1.);
    float value=atan(inset.y,inset.x);
    float ring=disk118(inset,.287)-disk118(inset,.182);
    vec3 plot=mix(ochre,aqua,step(-.716+label*.225,value));
    c=mix(c,plot,ring);
    c=mix(c,paper,step(.815,y)*step(y,.869)*step(.393,x)*step(x,.539));
    return c;
  }
  if(role==23.){
    if(edge<.049)return vec3(.047,.056,.074);
    if(x>.128&&x<.724&&y>.176&&y<.902)
      return print118((uv-vec2(.128,.176))/vec2(.596,.726),label);
    vec3 panel=vec3(.133,.173,.207);
    if(x>.747&&x<.937&&y>.345&&y<.858){
      float square=hash(floor(uv*vec2(21.,12.)));
      return mix(aqua,ochre,square);
    }
    if(y<.139)return mix(panel,aqua,step(.362,x)*step(x,.736));
    return panel+.065*line(y,.096,.011);
  }
  if(role==24.)return texture2D(signs,vec2(x,1.-(label+1.-y)/labelCount)).rgb;
  if(role==26.){
    vec2 tile=vec2(along/.297+floor(P.y/.158)*.5,P.y/.158);
    float grout=max(line(tile.x,1.,.009),line(tile.y,1.,.013));
    return mix(c*(.82+hash(floor(tile))*.17),paper,grout)*objectLight+rim*.081;
  }
  if(role==25.){
    vec3 cover=print118((uv-vec2(.058,.175))/vec2(.884,.777),label);
    c=mix(paper,cover,step(.058,edge)*step(.175,y));
    if(y>.073&&y<.126&&x>.058&&x<.542)c=navy;
    if(y>.067&&y<.135&&x>.625&&x<.938)c=mix(aqua,ochre,fract(floor(x*21.)*.273));
  }else{
    vec2 p=(uv-.5)*vec2(span/box.y,1.);
    float ring=label<.5?length(p*vec2(.683,1.16)):
      label<1.5?length(p-.172*vec2(cos(p.y*7.),sin(p.x*8.))):
      abs(p.y-.231*abs(cos(p.x*5.1)));
    c=mix(navy,aqua,.68*uv.x)+.119*max(line(p.x,.091,.003),line(p.y,.091,.003));
    c=mix(c,paper,line(ring,.067,.002));
    c=mix(c,ochre,1.-smoothstep(.048,.058,length(p-vec2(.217,.213))));
  }
  return c*(.23+.85*objectLight)+.033*rim;
}
`;
