import {stations} from './playbook111.mjs';

// These three off-duty poses use the court's existing box and sphere batches.
// +z is the front of the shirt. Base, facing and map target share one source.
const navy=0x132849,ink=0x182132,cream=0xfff8df,gold=0xffc44d,white=0xf7fbff;
const silver=0xb7c8ce,blue=0x154395;
const sides=[-1,1];
function athlete(kit,{at:[x,z],spot,color},scale,style){
  const yaw=Math.atan2(spot[0]-x,spot[1]-z),s=Math.sin(yaw)*scale,c=Math.cos(yaw)*scale;
  function box(a,b,d,w,h,l,tone,turn=0){
    kit.box(x+c*a+s*d,b*scale,z+c*d-s*a,scale*w,scale*h,scale*l,tone,yaw+turn);
  }
  function ball(a,b,d,r,tone,sport=0){
    kit.ball(x+c*a+s*d,b*scale,z+c*d-s*a,scale*r,tone,sport);
  }
  function beam(a,b,d,i,j,k,width,tone){
    kit.beam(x+c*a+s*d,b*scale,z+c*d-s*a,x+c*i+s*k,j*scale,z+c*k-s*i,scale*width,tone);
  }
  const ivy=style===0,miles=style===1;
  const trim=ivy?0xf5cd5e:miles?0x89e7ea:0xffce85;
  const hair=ivy?0x241e30:miles?0x241a22:0x672f24;
  const skin=ivy?0xffc091:miles?0xa86142:0xffcba8;
  const mouth=miles?0x592525:0x9e4737;

  // Offset feet, split shorts, court shoes with contrast soles and lace bars.
  for(const p of sides){
    const foot=(miles?.17:.146)*p,step=(ivy?-.057:miles?.062:-.04)*p;
    const knee=foot*.92;
    box(foot,.032,step+.035,.175,.064,.3,navy);
    box(foot,.082,step+.036,.167,.059,.297,white);
    box(foot,.125,step-.003,.16,.063,.18,color);
    box(foot,.12,step+.129,.165,.026,.084,trim);
    for(let k=0;k<3;k++)box(foot,.159,step+.02+k*.027,.096,.012,.011,cream);
    box(foot,.197,step,.139,.126,.142,cream);
    box(foot,.242,step,.145,.026,.148,color);
    const bend=.014+step*.28;
    box(foot,.28,step,.128,.102,.131,ivy?cream:skin);
    beam(foot,.297,step,knee,.49,bend,.13,ivy?cream:skin);
    ball(knee,.49,bend,.084,ivy?ink:skin);
    beam(knee,ivy?.546:.49,bend,p*.113,.79,0,.143,skin);
    if(ivy){
      box(knee,.49,bend,.176,.181,.184,ink);
      box(knee,.481,bend+.095,.118,.068,.022,navy);
      box(knee,.546,bend+.093,.091,.017,.016,color);
    }
    box(p*.118,.727,0,.222,miles?.307:.254,.252,navy);
    box(p*.118,miles?.593:.619,0,.223,.028,.255,trim);
    box(p*.223,.741,0,.027,.24,.253,color);
    box(p*.223,.739,.092,.031,.218,.025,cream);
  }
  box(0,.83,0,.444,.112,.265,navy);
  box(0,1.053,0,.448,.415,.28,color);
  box(0,1.22,0,.492,.094,.262,color);
  box(0,.862,0,.455,.028,.289,trim);
  box(0,1.307,0,.156,.143,.149,skin);
  // A narrow inset collar, side piping, and a small two-colour club badge.
  for(const p of sides){
    beam(0,1.187,.149,p*.099,1.27,.121,.033,trim);
    box(p*.215,1.035,0,.031,.34,.288,miles?cream:navy);
    box(p*.232,1.043,.004,.012,.312,.124,trim);
  }
  box(.145,1.175,.144,.056,.057,.013,cream);
  box(.145,1.185,.152,.04,.018,.007,trim);
  if(!ivy&&!miles){
    box(0,1.033,.148,.024,.324,.012,cream);
    box(0,1.163,.158,.034,.048,.015,navy);
    for(const p of sides)beam(.08*p,.91,.146,.167*p,.957,.146,.019,trim);
  }
  // Shirt numbers in segmented varsity lettering, readable on both sides.
  const numbers=['6','23','11'];
  function number(side){
    const text=numbers[style],k=side>0?.022:.033;
    const height=side>0?1.054:1.064;
    for(const [n,ch] of [...text].entries()){
      const bits={1:'bc',2:'abged',3:'abgcd',6:'afgecd'}[ch];
      const x=(n-(text.length-1)*.5)*k*5.8*side;
      for(const [id,dx,dy,w,h] of [
        ['a',0,3,4,1],['b',1.5,1.5,1,3],['c',1.5,-1.5,1,3],
        ['d',0,-3,4,1],['e',-1.5,-1.5,1,3],['f',-1.5,1.5,1,3],['g',0,0,4,1]
      ])if(bits.includes(id))box(x+dx*k*side,height+dy*k,side*.144,w*k,h*k,.01,white);
    }
  }
  number(-1);if(ivy||miles)number(1);

  // Bent elbows meet the individual prop grips. Shoulders and cuffs partially
  // overlap the limb ends to retain a clean silhouette from the back.
  function arm(p,elbow,grip){
    const cloth=miles?white:color;
    const sleeve=miles&&p===-1?navy:ivy?navy:miles?skin:color;
    const shoulder=[p*.248,1.192,0];
    const toward=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t);
    ball(...shoulder,.097,cloth);
    beam(...shoulder,...elbow,.123,ivy||miles?skin:color);
    beam(...shoulder,...toward(shoulder,elbow,.52),.163,cloth);
    beam(...toward(shoulder,elbow,.47),...toward(shoulder,elbow,.54),.166,trim);
    ball(...elbow,.079,sleeve);
    beam(...elbow,...grip,.124,sleeve);
    beam(...toward(elbow,grip,.59),...toward(elbow,grip,.76),.135,p>0?trim:white);
    ball(...grip,.074,skin);
  }
  if(ivy){
    for(const p of sides)arm(p,[p*.347,.955,.117],[p*.139,1.039,.335]);
    ball(0,1.099,.347,.112,cream,1);
  }else if(miles){
    arm(-1,[-.409,.962,.059],[-.208,.92,.169]);
    arm(1,[.352,.93,.093],[.383,1.068,.345]);
    ball(.38,1.246,.342,.119,0xeb7a2b,2);
    // A folded towel looped over the far shoulder.
    box(-.184,1.259,0,.099,.065,.336,cream);
    box(-.184,1.089,.162,.099,.351,.037,cream);
    box(-.184,.954,.183,.099,.025,.012,trim);
    box(-.205,1.14,-.16,.084,.288,.039,cream);
  }else{
    arm(-1,[-.352,.961,.067],[-.199,1.077,.283]);
    arm(1,[.34,.933,.056],[.384,.93,.298]);
    ball(-.199,1.156,.3,.028,white);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      beam(-.199,1.159,.3,-.199+.052*Math.cos(a),1.244,.3+.052*Math.sin(a),.012,cream);
    }
    box(-.199,1.185,.3,.048,.012,.046,navy);
    // Racket inclines away from the face. Local axes keep the oval and the
    // cropped string lattice in the same tilted plane as the shaft.
    const stroke=(u,v,w,h,t,col)=>beam(.384+u*.928+v*.371,.93+v*.928-u*.371,.3,
                                      .384+w*.928+h*.371,.93+h*.928-w*.371,.3,t,col);
    stroke(0,-.107,0,.11,.033,navy);
    stroke(0,.1,0,.353,.013,silver);
    for(let i=0;i<20;i++){
      const angle=i*Math.PI/10,next=(i+1)*Math.PI/10;
      stroke(.113*Math.cos(angle),.5+.151*Math.sin(angle),.113*Math.cos(next),.5+.151*Math.sin(next),.014,i<10?navy:gold);
    }
    for(let i=-4;i<=4;i++){
      const u=i*.2,t=Math.sqrt(1-u*u);
      stroke(u*.113,.5-t*.151,u*.113,.5+t*.151,.0035,cream);
      stroke(-t*.113,.5+u*.151,t*.113,.5+u*.151,.0035,cream);
    }
  }

  // Small eye highlights sit beyond the skin surface even on low-poly heads.
  ball(0,1.588,-.04,.256,hair);
  ball(0,1.522,.041,.22,skin);
  for(const p of sides){
    ball(.212*p,1.498,.028,.04,skin);
    ball(p*.081,1.536,.243,.021,hair);
    ball(p*.081-.006,1.545,.262,.006,white);
    beam(p*.053,1.599,.243,p*.11,1.598,.22,.012,hair);
    beam(0,1.428,.241,p*.039,1.439,.238,.011,mouth);
    if(!miles)ball(p*.124,1.483,.216,.016,0xea9278);
  }
  ball(0,1.487,.256,.021,skin);
  if(ivy){
    ball(.046,1.756,-.212,.132,hair);
    ball(.054,1.68,-.237,.091,gold);
    for(let i=0;i<5;i++)ball(.062+.024*i,1.674-i*.076,-.302+.013*i,.109-i*.01,hair);
    for(let i=0;i<5;i++)ball((i-2)*.072,1.72-.012*i,.14,.074,hair);
    for(const p of sides)ball(p*.193,1.63,.095,.066,hair);
    beam(-.191,1.679,.198,-.122,1.715,.213,.023,gold);
    beam(-.205,1.643,.156,-.137,1.679,.219,.018,gold);
  }else if(miles){
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      ball(.172*Math.sin(a),1.718+.018*Math.cos(5*a),.164*Math.cos(a),.085+(i%2)*.013,hair);
    }
    ball(0,1.772,0,.112,hair);
    for(let i=-3;i<=3;i++){
      const a=i*.42;
      box(.229*Math.sin(a),1.642,.22*Math.cos(a)-.012,.103,.051,.045,cream,a);
    }
    box(0,1.643,.233,.029,.037,.01,blue);
  }else{
    for(const p of sides){
      for(let i=0;i<4;i++)ball(p*.186,1.572-i*.06,-.022,.105-.009*i,hair);
      ball(p*.19,1.627,.097,.083,hair);
      ball(p*.117,1.69,.143,.082,hair);
    }
    // Peach visor with a slim underbrim and a dark stripe across its crown.
    box(0,1.661,.175,.398,.062,.12,trim);
    box(0,1.646,.257,.437,.027,.154,color);
    box(0,1.661,.311,.375,.017,.062,trim);
    box(0,1.681,.238,.083,.012,.012,navy);
  }
}

export function buildPlayers(kit,which=[0,1,2]){
  for(const key of Array.isArray(which)?which:[which]){
    const station=typeof key==='number'?stations[key]:stations.find(s=>s.id===key);
    const style=['volley','hoops','flight'].indexOf(station?.id);
    if(style!==-1)athlete(kit,station,[1,1.047,.977][style],style);
  }
}
