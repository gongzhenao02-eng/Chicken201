float randomTile(vec2 v){
  vec3 q=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float strip(float dist58,float w,float pixel){
  return (1.-smoothstep(max(0.,w-pixel*.48),w+.64*pixel,dist58))*min(1.,1.8*w/max(.0001,pixel));
}
float box2(vec2 p,vec2 radius){
  vec2 d=abs(p)-radius;
  return length(max(d,0.))+min(max(d.x,d.y),0.);
}
float foot(vec2 p){
  return box2(abs(p)-vec2(3.18,2.086),vec2(.66,.51));
}
float shadowOnDeck(vec3 p,vec3 sun){
  // Intersections with the four supports and the tapered stem. Deliberately
  // keep the two crossing archways transparent to direct light.
  vec2 drift=sun.xz/max(.21,sun.y);
  vec2 base=p.xz+drift*(.81-p.y);
  float d=foot(base);
  d=min(d,foot(base+drift*.69));
  d=min(d,box2(abs(base+drift*1.52)-vec2(2.77,1.78),vec2(.76,.58)));
  d=min(d,box2(abs(base+drift*2.46)-vec2(2.2,1.35),vec2(1.,.74)));
  vec2 q=base+drift*3.29;
  float t=clamp(-dot(q,drift)/max(.001,dot(drift,drift)),0.,15.);
  float a=box2(q+drift*t,vec2(3.11,2.09)*max(.28,1.-.06*t));
  float wash=1.-smoothstep(-.16,.2,min(d,a));
  return max(wash,.51*(1.-smoothstep(.0,.29,foot(base))));
}
// Stainless sheet over two open arches. The integer material index is
// unchanged. The fractional part denotes the two flanks of a pressed rib
// and its location on the front or the narrower return. See gate.py.
vec3 steel(vec3 p,vec3 n,vec3 v,vec3 sun,float dist,float ao,float satin,vec3 grain){
  float band=fract(role.x+.002);
  bool lateral=band>.255;
  float rib=step(.15,lateral?band-.20:band);
  float raw=1.-smoothstep(14.82,15.48,p.y);
  float cloud=cloud28.x,night=cap28.w;
  float direct=(1.-.84*cloud)*(1.-night);
  float closeUp=1.-smoothstep(18.,66.,dist);
  float atFoot=1.-smoothstep(3.83,6.4,p.y);
  float upper=smoothstep(12.3,18.53,p.y);
  float reach=clamp((28.24-p.y)/27.425,0.,1.);
  float w=.787+3.0575*(.9*pow(reach,1.275)+.1*reach)+.948*reach*(1.-reach);
  float u=clamp(abs(p.x)/w,0.,1.);
  float side=p.x<0.?-1.:1.;
  float facing=clamp(abs(dot(n,v)),0.,1.);
  float edge=pow(1.-facing,3.);
  float localUp=clamp(.5+.5*dot(n,sun),0.,1.);
  float crossLit=smoothstep(-.51,.72,-side*sun.x);
  float horizon=smoothstep(.072,.318,-v.y);
  float down=smoothstep(.094,.394,v.y);
  float noon=smoothstep(.301,.78,sun.y);
  float anti=smoothstep(.476,.974,-dot(sun,v));
  float aperture=1.-smoothstep(.012,.118,abs(p.x)-.044);
  // Shallow waviness of mirror-finished sheet. Vary the reflected normal,
  // with tighter grain across a fold than parallel to its height.
  vec2 xy=vec2(lateral?p.z:p.x,p.y);
  float bend=noise56(xy*vec2(3.18,1.04)+5.71)-.5;
  float ripple=noise56(xy*vec2(16.7,2.84))-.5;
  float joint=clamp((1.-ao)*5.88235,0.,1.);
  float ink=noise56(xy*vec2(38.2,11.7))-.5;
  float bow=((bend*.095+ripple*.051+ink*.016)+.066*(joint-.5)*raw)*closeUp;
  vec3 tangent=lateral?vec3(0.,0.,1.):vec3(1.,0.,0.);
  vec3 normal=normalize(n+tangent*(bow+.065*(ao-.916)*raw)+
               vec3(0.,bow*.926+.022*grain.g*closeUp,0.));
  vec3 R=reflect(-v,normal);
  float glint=clamp(dot(R,sun),.0,1.);
  vec3 key=mix(vec3(1.,.918,.747),vec3(1.,.986,.963),noon);
  float altitude=clamp(R.y,.0,1.);
  vec3 sky=mix(vec3(.87,.89,.91),vec3(.083,.213,.422),1.-exp(-6.86*altitude));
  sky+=vec3(.255,.213,.172)*pow(glint,6.);
  sky=mix(sky,mix(rim28.rgb,cap28.rgb,altitude),cloud*.73);
  // Occlusion by the adjacent flute turns a subset of the reflected
  // rays downwards into the courtyard. Use the real captured buildings
  // and foliage, including their parallax at the vault and lower legs.
  float twist=bow*.77+.072*bend+.036*ripple+.023*ink;
  vec3 returnColor=sky;
  float relief=raw*(.731+.269*closeUp);
  float turning=joint*(1.-joint);
  float dip=relief*(.114+.064*rib+.182*turning-.341*bow);
  vec3 ray=normalize(R-vec3(0.,dip,0.));
  vec3 ground=mix(vec3(.261,.263,.237),vec3(.526,.529,.548),smoothstep(-.82,-.06,ray.y));
  vec3 base=mix(ground,sky,smoothstep(-.122,.066,ray.y));
  if(dist<145. && ray.y<.59){
    float spread=mix(.073,1.125,1.-closeUp)+.51*satin;
    vec3 high=localReflection92(worldPos,ray,p.y>6.61?0:1,spread,base);
    // Secondary bounce across a narrow valley. Even when the direct
    // reflection sees sky, the folded return can catch the tree tops.
    if(raw*closeUp>.005){
      vec3 across=R+tangent*(twist+.168*(joint-.5));
      across.y=.371*R.y+.078*bend+.057*ripple+.024*ink-.093-.077*joint;
      if(lateral){
        across.xz+=vec2(twist*.37,.186*joint+.091*twist);
        across.y=.514*R.y-.145+.068*joint+.062*bend+.025*ink;
      }
      vec3 low=localReflection92(worldPos,normalize(across),p.y>6.61?0:1,.19+.27*joint,base);
      returnColor=mix(sky,low,smoothstep(.006,.389,raw*closeUp));
      high=mix(high,low,raw*closeUp*(.139+.528*joint));
    }
    base=mix(base,high,1.-smoothstep(119.,145.,dist));
  }
  float luma=dot(base,vec3(.262,.646,.092));
  vec3 silver=mix(vec3(luma),base,.758);
  silver*=.497+.472*smoothstep(.088,.546,luma);
  // The rib pointing out of each half returns more open sky. The one
  // turned in sees its neighbour. Keep that contrast in oblique light,
  // but integrate the flutes into a single lobe when they are subpixel.
  float lit=smoothstep(-.82,.855,n.x*sun.x+n.z*sun.z);
  float aspect=smoothstep(.31,.74,dot(normal,normalize(v+sun+vec3(.0001))));
  float lobe=pow(glint,48.)*.314+pow(glint,311.)*.611;
  float facingRidge=clamp(.34+.58*lit+.18*aspect,0.,1.);
  vec3 blue=mix(vec3(.079,.143,.247),vec3(.375,.504,.635),.58*lit+.42*edge);
  vec3 brushed=mix(vec3(.447,.557,.687),vec3(.982,.981,.974),facingRidge);
  vec3 innerBlue=mix(vec3(.057,.107,.188),vec3(.342,.474,.629),u*u);
  // F444–467. The horizon rises through the silver at the shoulder.
  // Darker returns below it pick up the near canopy and the road.
  float sheen=smoothstep(11.54,14.91,p.y+.412*bend+.456*ripple+.129*ink);
  float sideView=smoothstep(-.137,.425,-side*v.x);
  float lip=smoothstep(.068,.391,u)*(1.-smoothstep(.891,1.03,u));
  float leftGlare=crossLit*(1.-horizon)*(.811+.189*(1.-u));
  float dark=(1.-crossLit)*(.3+.7*sideView);
  float grazingLit=smoothstep(.237,.743,glint);
  float sweep=mix(.012,.823,sheen)*(1.-.446*rib)*(.13+.87*lip);
  vec3 crest=mix(blue*.772,brushed,clamp(.247+.75*lit-.33*rib+.08*edge,.0,1.));
  vec3 flute=mix(silver*.711,crest,clamp(sweep+.142*edge,.0,1.));
  float view=1.-smoothstep(.0,.331,v.y);
  vec3 louver=mix(vec3(.186,.308,.461),vec3(.989,.995,.986),
                  clamp(.038+.93*(1.-u)+.114*rib,.0,1.));
  louver+=vec3(.721,.671,.651)*sheen*exp(-46.*(u-.61)*(u-.61));
  louver=mix(louver,silver,.073+.287*smoothstep(.71,.98,u)+.478*(1.-smoothstep(.037,.26,u)));
  flute=mix(flute,louver,leftGlare*view);
  flute+=key*(.351*grazingLit+.69*sheen)*dark*(1.-.716*rib)*view*lip;
  float planeSun=clamp(.52-.56*v.x*sun.x,0.,1.);
  float skyline=exp(-.87*pow(abs((p.y-13.935)+.33*bend),2.));
  flute+=key*direct*skyline*view*lip*pow(planeSun,3.)*
             (.26+.941*exp(-47.*(u-.687)*(u-.687)))*(.67+.33*joint);
  // F493–522. At the upward angle every second face catches a bright
  // strip while the unlit wing reflects deep sky. The shallow colour
  // shift is shared with the continuous sheet above the shoulder.
  vec3 thin=mix(vec3(.048,.114,.216),vec3(.255,.364,.473),.063+.859*u);
  float grazing=smoothstep(.052,.224,dot(n,v));
  float rollOff=1.-smoothstep(.068,.278,R.y-sun.y);
  float blaze=(.015+.985*rollOff)*pow(u,.622)*direct;
  vec3 light=mix(vec3(.594,.654,.742),vec3(.974,.981,.988),.28+.679*u);
  vec3 reflected=mix(light,thin,rib);
  reflected=mix(reflected,silver,.097+.094*(1.-rib)+.264*joint*joint);
  reflected+=key*blaze*(.204+.863*exp(-34.*(u-.726)*(u-.726)))*(.702+.298*rib);
  reflected+=vec3(.083,.134,.17)*smoothstep(.035,.408,joint)*joint;
  vec3 opposite=innerBlue*(1.-.464*rib)*(1.231+.208*grazing);
  opposite=mix(opposite,silver*.637,.081+.258*rib);
  flute=mix(flute,mix(opposite,reflected,crossLit),horizon*view*.978);
  if(lateral){
    vec3 cheek=mix(silver*.389,silver*.878,.632*rib+.368*localUp);
    cheek=mix(cheek,blue*.549,.172);
    cheek+=vec3(.217,.248,.268)*(.281+.719*rib)*pow(1.-facing,2.);
    vec3 white=mix(silver,vec3(.851,.89,.932),.206+.514*rib);
    white*=.842+.321*(rib+smoothstep(.341,.949,joint));
    cheek=mix(cheek,white,horizon*(1.-crossLit)*.92);
    flute=cheek;
  }
  float rolled=clamp(.43+.535*crossLit+.07*lit-.152*u,.0,1.);
  float stem=1.-smoothstep(6.,10.,p.y);
  float openFace=1.-smoothstep(.18,.926,v.y);
  float front=abs(v.z);
  float longHighlight=exp(-23.*pow(abs(u-.414),2.));
  float occ=1.-anti*.761;
  vec3 cap=mix(vec3(.088,.181,.293),vec3(.838,.88,.899),rolled*.934);
  cap=mix(cap,sky,.233+.307*edge);
  cap+=key*(.34+.391*longHighlight)*crossLit*openFace*front;
  cap*=.843+.237*lit;
  cap=mix(cap,mix(silver,brushed,.146),.75*down+.068);
  cap+=key*(.312+.186*edge)*pow(u,4.)*(1.-down)*direct;
  vec3 filtered=mix(vec3(.591,.631,.685),vec3(.928,.922,.883),.623*crossLit+.318*facingRidge);
  filtered=mix(filtered,cap,.317+.499*upper);
  filtered=mix(filtered,silver,.079+.781*down);
  filtered*=1.-.283*stem;
  float resolved=raw*closeUp;
  vec3 c=mix(mix(filtered,cap,upper),flute,resolved);
  // The two inner jambs meet the vault at a real open seam.
  float slot=band<.074?1.:aperture*(.817-.167*edge);
  vec3 reveal=mix(silver*.441,sky,.11)+vec3(.053,.045,.036)*ripple;
  c=mix(c,reveal,slot*(1.-atFoot));
  c=mix(c,mix(silver*.875,brushed*.868,.217),.773*satin*(1.-slot)*(1.-upper*.682));
  float lantern=smoothstep(.625,.981,dot(n,sun));
  float inside=1.-smoothstep(.51,.955,abs(n.x)*.35+abs(n.z));
  vec3 vault=silver*(.79+.18*edge)+vec3(.114,.12,.126)*localUp;
  vault*=1.-.312*inside-.427*max(.0,-n.y);
  c=mix(c,vault,atFoot);
  c=mix(c,c*vec3(.527,.579,.679),anti*(1.-down)*(.945-.136*atFoot));
  c*=.86+.14*occ;
  c*=1.-(.21+.11*closeUp)*smoothstep(.069,.173,1.-ao);
  // Past the distance where a pixel spans the two facets, use the
  // averaged sheet normal. This avoids a moving moire pattern on the
  // approach from the relief and a noisy switch at the plain shoulder.
  float distant=(1.-closeUp)*raw*(1.-atFoot);
  float windowRise=smoothstep(3.63,14.92,p.y);
  float foil=.431+.447*crossLit+.158*windowRise+.172*exp(-14.*(u-.614)*(u-.614));
  vec3 cone=mix(vec3(.198,.261,.363),vec3(.946,.952,.966),min(foil,1.));
  cone*=1.-.214*stem;
  cone=mix(cone,vec3(.239,.233,.231)+.297*vec3(.631,.54,.471)*foil,down*.898);
  cone*=1.-.659*anti*(1.-down);
  c=mix(c,cone,.813*distant*(1.-.873*slot));
  // At a distance the unresolved folds reflect a continuous strip
  // of the opposite skyline. Avoid a step where the smooth shoulder
  // begins. As the eye rises above the shoulder the apron replaces sky.
  float farView=smoothstep(24.,51.,dist)*(1.-anti*.96);
  float skyFace=smoothstep(-.18,.24,ray.y);
  vec3 rolled92=mix(silver*vec3(.84,.814,.774),c,.29+.15*skyFace);
  vec3 edge92=mix(brushed*vec3(1.,.993,.943),silver,.29+.233*down);
  rolled92=mix(rolled92,edge92,(.126+.368*crossLit)*(.72+.28*lip));
  float sunBand=pow(max(.0,dot(R,sun)),11.);
  rolled92+=key*direct*(.129+.391*sunBand)*lip*crossLit;
  rolled92*=mix(vec3(1.),vec3(.743,.668,.603),down);
  c=mix(c,rolled92,farView*(.786-.224*atFoot));
  float streak=pow(glint,651.)*(.356+.816*closeUp);
  c+=key*direct*(lobe*(.218+.243*closeUp)+streak+.116*lantern*edge)*(1.-.733*distant);
  // Anisotropic roll highlight on the plain sheet.
  vec3 halfDir=normalize(v+sun+vec3(.0001));
  float broad=clamp(dot(normal,halfDir),0.,1.);
  c+=key*direct*(1.-raw)*pow(broad,47.)*(.324+.364*edge);
  c+=vec3(.072,.099,.158)*pow(edge,1.51)*(1.-.816*distant);
  // F236/1431. Brushed vertical ridges spread the grazing sun along
  // the sheet. The glint moves with the observer and the sun elevation.
  float halfRise=abs(v.y+sun.y+.042);
  float grazing92=exp(-33.*(u-.34)*(u-.34))*crossLit*front;
  float gleam92=exp(-61.*halfRise*halfRise)*grazing92*farView;
  c+=vec3(1.,.771,.489)*direct*gleam92*(.618+.408*skyline);
  // The rolled sheet and crests retain the sky. A narrower image of
  // the courtyard crosses the neighbouring valley when seen obliquely.
  float rising=smoothstep(.181,.303,-v.y);
  float oblique=smoothstep(.124,.54,abs(v.x))*(1.-smoothstep(.216,.542,v.y));
  float polish=closeUp*(1.-atFoot)*direct*mix(oblique,.863,rising)*(1.-.53*noon);
  if(polish>.001){
    float waist=raw*joint;
    float luminosity=dot(returnColor,vec3(.28,.64,.08));
    vec3 bounced=mix(vec3(luminosity),returnColor,.281)*(.081+1.661*smoothstep(.206,.576,luminosity));
    float shoulder=exp(-28.*(u-.713)*(u-.713));
    // Inset edges look darker than the outward crests.
    vec3 echo=(silver-.326)*2.56+.155;
    echo=mix(vec3(dot(echo,vec3(.262,.646,.092))),echo,.265);
    if(lateral){
      vec3 returnFace=mix(echo,.078+.152*silver,.55*(1.-raw));
      returnFace*=.551+.957*rib+.24*(1.-raw);
      returnFace=mix(returnFace,bounced*.77,.219*joint);
      returnFace+=vec3(.021,.036,.061)+vec3(.124,.158,.206)*pow(edge,3.)*(1.-rib);
      vec3 up=mix(c,bounced,.274+.26*joint)*(.841+.781*rib+.211*joint);
      up*=1.23-.685*smoothstep(.293,.478,-v.y);
      c=mix(c,max(mix(returnFace,up,rising),vec3(.058,.063,.071)),polish);
    }else{
      // At the upper grazing angle only the outer side of each
      // crease sees sky. Tilt the specular lobe by the local bend.
      float lip92=smoothstep(.103,.266,u+.041*raw+.091*twist);
      float blade=exp(-3557.*pow(abs(halfDir.y+.068+.215*twist),2.));
      vec3 bright=(c-.476)*1.365+vec3(.425,.421,.44);
      bright+=key*(.539+.146*joint)*blade*(.43+.65*shoulder);
      bright-=vec3(.293,.234,.175)*smoothstep(.338,.443,-v.y)*smoothstep(.26,.633,u);
      bright+=key*.395*smoothstep(.69,.945,u)*(1.-smoothstep(.22,.34,-v.y));
      bright+=vec3(.231,.218,.205)*exp(-38.*u*u)*(.46+.77*rib);
      vec3 upperFace=mix(c*vec3(.866,1.,1.182)*(1.-.316*u*u)*
                         (.896+.353*smoothstep(-.471,-.226,v.y)),bright,crossLit);
      upperFace=mix(upperFace,bounced,.137*waist*crossLit);
      // The central fillet rolls from bright sky to the broken
      // treeline. The edge highlight travels with the sun.
      float reflectedRise=v.y+sun.y;
      vec3 litWing=mix(vec3(.953,.953,.914),vec3(.122,.211,.311),
                     smoothstep(.235,.796,u+.17*v.y));
      float shine=exp(-193.*pow(abs(reflectedRise-.072+.074*twist),2.));
      litWing+=key*(.075+1.073*shine*shoulder+.293*sheen)*(.487+.471*rib);
      litWing+=key*.926*exp(-945.*pow(abs(reflectedRise-.036+.067*twist),2.))*shoulder;
      litWing*=1.-.492*smoothstep(.613,.827,u)*(1.-.926*raw);
      litWing+=key*.194*(1.-smoothstep(.2,.658,u))*smoothstep(.077,.239,v.y);
      litWing=mix(litWing,c,.071+.205*joint);
      litWing=mix(litWing,bounced,.081+.121*waist);
      litWing*=1.-.543*(1.-smoothstep(.072,.28,u))*(1.-sheen);
      vec3 turned=mix(c,bounced,.153+.227*waist);
      turned=(turned-.301)*1.99+.196;
      turned=mix(vec3(dot(turned,vec3(.26,.65,.09))),turned,.279);
      turned*=.378+.431*smoothstep(.062,.313,u)-.153*smoothstep(.681,.931,u);
      turned+=vec3(1.,.978,.941)*shine*(.633+.68*shoulder)*(.209+.49*(1.-rib)+.136*joint);
      turned+=key*.532*exp(-296.*pow(abs(reflectedRise-.057+twist*.17),2.))*shoulder;
      turned+=vec3(1.,.981,.963)*.792*(1.-rib)*exp(-61.*pow(abs(reflectedRise-.149+twist*.173),2.));
      turned=mix(c*.84,turned,.059+.935*raw);
      turned+=vec3(1.,.968,.965)*(.145+1.026*(1.-raw))*smoothstep(.683,.876,u)*sheen;
      turned*=1.-.419*raw*smoothstep(.489,.841,u)*rib;
      vec3 ridged=mix(turned,litWing,crossLit);
      ridged=mix(ridged,mix(bounced,.43*silver,.46)*(.296+.312*joint),1.-lip92);
      c=mix(c,max(mix(ridged,upperFace,rising),vec3(.028,.034,.051)),polish);
    }
  }
  c*=1.+(.043*grain.r+.031*grain.g+.043*bend)*closeUp;
  c*=mix(vec3(1.),vec3(.614,.681,.766),cloud*.436);
  c*=mix(vec3(1.),vec3(1.04,.937,.829),rim28.w*.769);
  float flood=exp(-.098*max(.0,p.y-1.15))*(.46+.48*ao+.36*localUp);
  c=mix(c,.379*c*vec3(.721,.835,1.)+vec3(1.,.829,.618)*(.374*flood+.119*exp(-.39*max(.0,p.y-.81))),night);
  c*=mix(.61,1.,smoothstep(.803,1.148,p.y));
  return c/(1.+max(0.,max(c.r,max(c.g,c.b))-.951)*.905);
}
// Directional fibre, stone wash, mica and road grit, in metres. Each
// band vanishes as its projected width falls below a pixel.
vec4 mineral58(vec2 p){
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  float mid=1.-smoothstep(.012,.053,footprint);
  float fine=1.-smoothstep(.003,.012,footprint);
  float flecks=noise56(p*111.)-.5;
  float dust=noise56(p*37.+7.)-.5;
  vec2 r=mat2(vec2(.87,.49),vec2(-.49,.87))*p;
  float fibre=(noise56(r*vec2(91.,16.)+dust*.62)-.5)*mid;
  float wash=(noise56(p*7.2)-.5)*.59+(noise56(p*22.)-.5)*.32*mid;
  return .5+vec4(.76*fibre+.21*wash,wash,.61*flecks*fine+.32*dust*mid,.73*dust*mid+.31*flecks*fine);
}
vec3 granite(vec3 base,vec2 q,vec3 grain,float span){
  vec4 fine=mineral58(q*1.73)-.5;
  float m=mineral58(mat2(vec2(.71,-.71),vec2(.71,.71))*q*.924).g-.5;
  float l=.057*grain.g+.195*grain.b+.068*m+.432*fine.b;
  float stain=(1.-smoothstep(-.32,-.09,m+.32*grain.g))*.063;
  return base*(1.+l)-stain*vec3(.60,.61,.76);
}
vec3 brick(vec2 q,vec3 grain,float span){
  // Small setts follow the concentric stone course. The period is integral
  // on a full turn, including the branch cut of atan.
  float radius=length(q);
  float across=radius/.103;
  float around=atan(q.y,q.x)*(428./6.283185307)+.5*mod(floor(across),2.);
  vec2 st=vec2(around,across);
  float tile=randomTile(floor(st))-.5;
  vec2 edge=(.5-abs(fract(st)-.5))*vec2(.184,.103);
  float join=strip(min(edge.x,edge.y),.003,span);
  float wear=.143*grain.b+.165*grain.g;
  return tint*(1.+.21*tile*(1.-smoothstep(.033,.109,span))+wear-.42*join);
}
vec3 grass(vec2 q,vec3 grain,float span,vec3 n){
  vec3 base=vec3(.485,.587,.294);
  if(era28.y==1.)base=vec3(.396,.514,.237);
  if(era28.y==2.)base=vec3(.6,.625,.281);
  if(era28.y==3.)base=vec3(.663,.554,.384);
  vec3 drift=mineral58(q*.064).rgb-.5;
  vec4 blade=mineral58(mat2(vec2(.86,-.50),vec2(.50,.86))*q*.864+drift.g*.024)-.5;
  float tuft=grain.r*.25+grain.b*.074+.32*blade.r+.17*blade.g;
  float variation=.128*drift.g+.092*drift.b+.17*grain.g;
  base=mix(base,base*vec3(.71,.892,.74),.56*smoothstep(-.075,.23,drift.g+grain.b*.21));
  base=mix(base,base*vec3(.89,.96,1.04),.54)*(1.+tuft+variation);
  base*=.90+.1*smoothstep(2.4,3.03,length(q));
  if(q.y<0.)base*=.93+.07*smoothstep(1.03,1.25,abs(q.x));
  return base;
}
vec3 landmark58(vec3 cameraPosition,bool isOrthographic,vec3 viewAxis){
  vec3 p=role.x>=28.99?worldPos-vec3(166.1,0.,172.39):localPos;
  vec3 n=normalize(face);
  vec3 v=isOrthographic?normalize(viewAxis):normalize(cameraPosition-worldPos);
  if(dot(n,v)<0.)n=-n;
  vec3 sun=normalize(sun28.xyz);
  float d=distance(cameraPosition,worldPos);
  float span=clamp(max(length(dFdx(p)),length(dFdy(p))),.00001,2.);
  float k=floor(role.x+.01),ao=role.y;
  float night=cap28.w,amber=rim28.a,wet=cloud28.z,cloud=cloud28.x;
  bool gate=worldPos.x>0.&&worldPos.z<156.;
  bool entry=worldPos.z>156.&&worldPos.x>0.;
  // Match the campus cutaway only for obstructing metal above the ground.
  // First-person photographs and gallery lenses never take this branch.
  if(campus_eye26.w>.0&&(k<1.5||(k>7.5&&k<10.5)||(entry&&((k>18.5&&k<23.5&&abs(p.z)<.51)||(k>30.5&&k<33.5))))){
    vec3 look=isOrthographic?v:normalize(cameraPosition-campus_eye26.xyz);
    vec3 rel=worldPos-campus_eye26.xyz;
    float along=dot(rel,look);
    float gap=length(rel-along*look);
    float clearance=isOrthographic?campus_eye26.w:1.05;
    if(along>.025&&gap<clearance)return vec3(-1.);
  }
  vec3 absN=abs(n);
  vec2 q=(absN.y>.67)?p.xz:(absN.z>absN.x?p.xy:p.zy);
  vec3 g=mineral58(q*.287).rgb-.5;
  vec3 col=tint;
  float direct=max(.0,dot(n,sun)),occlusion=0.;
  float radius=length(p.xz);
  // On WebGL the pleated shell is a separate mesh. Constant folding
  // keeps both entry programs small. Other clients can use the combined
  // material, including the engraved map and the observatory dome.
  #ifdef DKU_GATE_STEEL
    bool pleats=DKU_GATE_STEEL>0;
  #else
    bool pleats=k<1.5;
  #endif
  if(pleats){
    col=steel(p,n,v,sun,d,ao,k,g);
  }else{
    if(k==36.){
      vec2 st=vec2(2.*(role.x-36.),role.y);
      st.y=(st.y-.5)*1.85+.5;
      ao=1.;
      col=mix(col,vec3(.953,.961,.976),texture(silk,st).r);
    }else if(k==31.){
      // Angled glazing catches a cool horizon above the dark sill.
      vec3 ray=reflect(-v,n);
      float fres=pow(1.-abs(dot(v,n)),3.);
      // The inclined booth panes face the approach. Use the skyline
      // at the engraving rather than the rolled steel of the tower.
      float height=smoothstep(-.187,.462,ray.y);
      vec3 sky=mix(vec3(.153,.184,.211),mix(rim28.rgb,cap28.rgb,height*.74),height);
      vec3 reflection=localReflection92(worldPos,ray,2,.698,sky);
      reflection+=vec3(.497,.438,.39)*pow(max(.0,dot(sun,ray)),68.)*(1.-night)*(1.-cloud);
      float band=smoothstep(-.14,.32,ray.y);
      float blind=1.-.16*smoothstep(.76,.86,fract((p.y+.11)*9.1))*(1.-smoothstep(.016,.06,span));
      // The reveals are modelled. Offset the rear plane by the sight
      // angle so the far jamb moves independently of the surface reflection.
      float travel=.74/max(.29,abs(dot(n,v)));
      vec3 rear=p-travel*v;
      float bay=abs(n.x)>.65?rear.z:rear.x;
      float stile=strip(abs(fract(bay/1.25+.5)-.5)*1.25,.042,span);
      float bounce=smoothstep(.83,1.59,rear.y)*(1.-smoothstep(2.76,3.18,rear.y));
      vec3 lining=mix(vec3(.14,.18,.2),vec3(.397,.434,.43),bounce)*(1.-.53*stile);
      col=mix(mix(tint,lining,.77)*(1.-.84*night),
              reflection*vec3(.796,.894,.963),.39+.36*fres+.14*band)*blind;
      col*=.82+.18*(1.-smoothstep(2.8,3.27,p.y));
    }else if(k==32.){
      col*=.96+.064*g.g;
      col+=.18*pow(max(0.,dot(n,normalize(sun+v))),55.);
    }else if(k==33.){
      col*=.986+.079*g.g+.035*g.r;
    }else if(k==34.){
      col*=.92+.184*g.g+.15*g.b+.29*(mineral58(p.xz*1.74).a-.5);
      col*=.94+.06*smoothstep(0.,.61,abs(abs(p.x)-32.67));
    }else if(k==29.||k==30.){
      // Mirror-bright tops, with dark edges reflecting the pavement.
      vec3 ray=reflect(-v,n);
      float sky=smoothstep(-.24,.28,ray.y);
      vec3 average=mix(vec3(.207,.179,.152),vec3(.782,.831,.883),sky);
      float band=pow(max(.0,dot(ray,sun)),106.);
      if(k==29.){
        // Wide, very shallow oil-canning of the inclined stainless plates.
        // Sample the rolled reflection in physical metres, not screen space.
        vec2 sheet=p.xz*vec2(.499,.714);
        vec2 grad=vec2(noise56(sheet+.1),noise56(sheet-.9))-.5;
        vec3 bevel92=normalize(cross(dFdx(worldPos),dFdy(worldPos)));
        if(dot(bevel92,n)<0.)bevel92=-bevel92;
        vec3 normal92=mix(n,bevel92,.094);
        vec3 r=reflect(-v,normalize(normal92+vec3(grad.x,0.,grad.y)*.148));
        float faceLight=.5+.5*dot(r.xz,normalize(sun.xz));
        float band92=smoothstep(.338,.955,r.y);
        vec3 tintSky=mix(vec3(.763,.807,.912),vec3(.262,.373,.527),band92);
        tintSky=localReflection92(worldPos,r,2,.113,tintSky);
        float hot=pow(max(.0,dot(sun,r)),14.);
        float rim=1.-smoothstep(.08,.37,abs(r.y));
        float grain=.049*g.b+.054*g.g;
        float edge92=pow(1.-clamp(dot(v,n),.0,1.),2.);
        col=mix(tintSky,average,.106+.36*cloud)*(.824+.298*faceLight)+grain;
        col+=vec3(.092,.087,.072)*smoothstep(.139,.83,noise56(p.xz*1.364+.113*grad));
        // IMG_8997, bright stainless under an overcast sky. Compress
        // only specular peaks so islands retain the reflected skyline.
        col+=vec3(.174,.157,.129)*rim+.72*hot+.39*band+.052*edge92;
        float polish=noise56(p.xz*vec2(1.46,64.))-.5;
        col=col/(1.+.91*max(0.,max(max(col.r,col.g),col.b)-.757));
        col+=.064*polish*(1.-smoothstep(.006,.035,span));
        col*=mix(vec3(1.),vec3(.91,.921,.942),cloud);
      }
      else{
        float sunward=pow(max(.0,dot(n,sun)),3.);
        float lip=smoothstep(.108,.328,n.y);
        vec3 metal=mix(average,vec3(.83,.726,.472),sunward*.74);
        col=metal*(.537+.223*abs(n.z)+.169*g.g+lip*.347)+.518*band;
        col+=vec3(.433,.326,.194)*sunward*(1.-cloud);
      }
    }else if(k==27.||k==28.){
      vec2 size=k==27.?vec2(.61,.61):vec2(.81,.53);
      vec2 tc=(p.xz-vec2(.084,.17))/size;
      vec2 edge=abs(fract(tc+.5)-.5)*size;
      float joint=strip(min(edge.x,edge.y),.0054,span);
      float stone=randomTile(floor(tc+.5))-.5;
      vec4 grit=mineral58(p.xz*1.46)-.5;
      col*=1.+.145*stone+.145*grit.z+.155*g.g-.35*joint;
      if(k==28. && abs(p.x)<28.8 && p.z<21.63){
        // The walk at the foot of the inscription is a continuous
        // subdued field. The shallow band in front of the cascade
        // picks up the water and the dark coping.
        float damp=smoothstep(17.28,17.71,p.z);
        vec3 mat=mix(vec3(.747,.692,.634),vec3(.43,.462,.394),damp);
        col=mix(col,col*mat,.65+.35*damp);
      }
      if(k==27.){
        float time=era28.x*min(era28.w,.85);
        vec3 ripple=mineral58(p.xz*vec2(.164,.73)-vec2(.011,time*.174)).rgb-.5;
        vec3 reflection=reflect(-v,normalize(n+vec3(ripple.r,0.,ripple.g)*.064));
        float fresnel=pow(1.-clamp(dot(v,n),.0,1.),3.);
        vec3 sky=mix(rim28.rgb,cap28.rgb,smoothstep(.02,.77,reflection.y));
        vec2 tc=(worldPos.xz-reliefBounds.xy)*reliefBounds.zw;
        float bank=smoothstep(.05,.6,texture(coast,tc).r);
        vec2 step92=reliefBounds.zw*sun.xz*(.227/max(.104,sun.y+.124*sun.z));
        float edge=max(.905*texture(coast,tc+step92*.218).r,texture(coast,tc+step92*.532).r);
        edge=max(edge,.847*texture(coast,tc+step92*.817).r);
        edge=smoothstep(.061,.526,max(edge,.511*texture(coast,tc+step92).r));
        float stream=sin(p.z*31.+time*3.3+g.g*1.8+p.x*.4);
        float damp=clamp(.53+.32*wet+.2*g.g+.08*grit.g+.16*ripple.b+.05*stream,0.,1.);
        vec3 slate=col*vec3(.657,.593,.519);
        float variation92=noise56(p.xz*vec2(.28,.594)+.034*ripple.xy);
        float scour=noise56(vec2(p.x*.42,p.z*.719)+.391*grit.xy);
        float dry=smoothstep(.28,.52,variation92*.62+.38*scour);
        slate*=.393+.762*dry+.31*stone;
        float sparkle=pow(max(0.,dot(reflection,sun)),15.);
        sky=localReflection92(worldPos,reflection,2,1.129,sky);
        vec3 sheen=mix(vec3(.445,.459,.503),sky,.634);
        col=mix(slate,sheen,.047+.58*fresnel*damp+.249*sparkle);
        col+=vec3(.092,.063,.036)*smoothstep(.44,.79,variation92)*(1.-cloud);
        col*=1.-.291*bank-.641*edge*(1.-cloud);
        col*=1.-joint*(.32+.64*damp);
        col+=pow(max(.0,dot(reflection,sun)),217.)*vec3(.65,.598,.409);
        col*=1.-.22*joint;
      }
    }else if(k==19.){
      vec4 veins=mineral58(q*vec2(.85,2.3))-.5;
      // F1413–1449: the pale, dark and ochre blocks are still
      // distinct even at low sun. Retain the rough Quarry variation.
      col=mix(col,vec3(.965,.801,.607),.219);
      float value=dot(col,vec3(.28,.625,.095));
      col*=.803+.253*smoothstep(.321,.846,value);
      col*=1.+.19*veins.g+.174*veins.b+.096*veins.a+.067*g.b;
      col*=.82+.18*smoothstep(.04,.37,p.y);
    }else if(k==20.){
      vec3 ray=reflect(-v,n);
      col=col*(.446+.23*max(n.y,0.))+.054*max(.0,ray.y)+.081*pow(max(.0,dot(ray,sun)),41.);
    }else if(k==23.||k==26.){
      if(k==26.&&abs(p.x)>39.5&&p.y>4.27&&n.y>.74){
        // Recessed membrane at the two guard booths. Drain patches
        // remain inside the raised border, below the pale trim.
        float d=noise56(p.xz*.981)+.62*noise56(p.xz*5.141);
        col*=mix(vec3(.536,.584,.653),vec3(1.275,1.25,1.183),smoothstep(.622,.984,d));
      }
      float spacing=k==23.?.712:.619;
      float coord=absN.x>absN.z?p.z:p.x;
      if(k==26.&&abs(p.x)>19.55)coord=p.z;
      col=granite(col,q,g,span)*(1.-.39*strip(abs(fract(coord/spacing+.5)-.5)*spacing,.004,span));
    }else if(k==24.){
      vec3 r=reflect(-v,n);
      float stripe92=smoothstep(-.237,.156,r.y+.12*r.x);
      vec3 silver92=mix(vec3(.156,.173,.184),vec3(.56,.625,.727),stripe92);
      float angle92=abs(dot(n.xz,vec2(.931,-.364)));
      silver92*=.28+.773*smoothstep(.29,.93,angle92);
      silver92+=pow(max(.0,dot(r,sun)),14.)*vec3(1.,.92,.82);
      col=mix(col,silver92,.879*(1.-cloud*.63));
      col+=.4*pow(1.-min(1.,abs(dot(n,v))),2.);
    }else if(k==25.){
      vec2 flag=vec2((role.x-25.)*2.,role.y);
      float mark=texture(silk,flag).r;
      ao=1.;
      #ifdef DKU_GATE_STEEL
        vec3 drape=n;
      #else
        vec3 drape=normalize(cross(dFdx(p),dFdy(p)));
      #endif
      direct=.28+.65*abs(dot(drape,sun));
      float peak=step(flag.x,.409)*(1.-smoothstep(.451,.479,flag.y));
      vec3 ink=mix(vec3(.664,.711,.85),vec3(.567,.647,.48),peak);
      float stitch=min(min(flag.x,1.-flag.x),min(flag.y,1.-flag.y));
      col=mix(tint*vec3(.346,.553,.926),ink,mark);
      col*=.78+.22*smoothstep(.001,.013,stitch);
      float silk92=.781+.283*drape.x+.176*drape.y+.077*noise56(flag*vec2(111.,79.));
      col*=silk92;
      col+=vec3(.267,.298,.469)*pow(1.-clamp(abs(dot(v,drape)),0.,1.),3.11);
      col+=vec3(.432,.426,.57)*pow(max(0.,dot(reflect(-v,drape),sun)),36.);
    }else if(k==3.||k==4.||k==13.||k==14.||k==18.){
      col=granite(col,q,g,span);
      if(k==14.){
        vec4 stone=mineral58(q*1.73)-.5;
        col*=.991+.63*stone.a+.18*stone.b+.11*g.g;
      }
      if(gate){
        if(k==18.){
          ao=1.;
          col*=mix(.19,1.,texture(engraving,vec2(2.*(role.x-18.),role.y)).r);
        }else if(absN.y<.25){
          float mortar=min(mod(q.x+.4125,.825),.825-mod(q.x+.4125,.825));
          float rain=mineral58(q*vec2(.34,.133)).g;
          col*=1.-.31*strip(mortar,.002,span)-.095*(1.-smoothstep(.06,.19,p.y+.142*rain));
        }
        if(n.y>.58){
          occlusion=shadowOnDeck(p,sun);
          col*=.73+.27*smoothstep(-.012,.255,foot(p.xz));
          col*=1.-.064*smoothstep(.05,.27,-g.b);
        }
      }else if(radius>10.9){
        float arc=atan(p.z,p.x)*15.2788745;
        col*=1.-.333*strip(abs(fract(arc+.5)-.5)*.74,.003,span);
      }else if(k==13.){
        col*=1.-.274*strip(abs(p.x),.0026,span);
      }
    }else if(k==8.){
      // Pale enamel. Soft sky fill, a narrow hot spot and a broad reflected lawn.
      float spec=clamp(dot(n,normalize(sun+v)),.0,1.);
      float base=clamp((p.y-1.568)*2.13,0.,1.);
      float dirt=mineral58(vec2(q.x*.32,q.y*.05)).g-.5;
      col*=.914+.086*base+.025*dirt+.02*g.g;
      // Less skylight where the next leaf overlaps the lower one.
      col*=.855+.145*smoothstep(.607,.98,ao);
      // The thin sheen on the rolled shell follows the top arc.
      float topArc=abs(length(p.xy-vec2(0.,2.12))-2.617);
      float gleam=(1.-smoothstep(.019,.063+span,topArc))*
                  smoothstep(3.36,4.719,p.y)*(1.-smoothstep(.36,.742,abs(p.z)));
      col+=vec3(.127,.129,.134)*gleam*(1.-cloud*.563);
      col+=vec3(.14,.128,.107)*(pow(spec,132.)+.45*pow(spec,16.))*(1.-cloud);
      col*=mix(vec3(1.),vec3(.952,.965,1.01),.75-.75*direct);
    }else if(k==11.){
      col=grass(p.xz,g,span,n);
      if(n.y<.7){n=normalize(vec3(p.x*.018,1.,p.z*.018));direct=max(0.,dot(n,sun));}
    }else if(k==12.){
      col=brick(p.xz,g,span);
    }else if(k==15.&&!gate&&radius>11.){
      if(entry){
        // Slots are filtered in metres, including at shallow road angles.
        float slit=strip(abs(fract(p.x*14.)-.5),.277,span*14.);
        float strap=strip(abs(fract((abs(p.x)-28.83)/.64+.5)-.5),.018,span/.64);
        col*=1.-.72*slit*(1.-strap);
        col+=.077*(1.-slit);
      }else{
        float band=abs(fract(p.y*61.+.5)-.5);
        col*=1.-.29*strip(band,.114,span*61.);
      }
    }else if(k==5.||k==10.||k==17.){
      col+=.19*pow(max(0.,dot(n,normalize(sun+v))),56.);
    }
    if(entry&&abs(p.x)>26.&&p.y<.13&&n.y>.72){
      vec2 drift=sun.xz/max(.38,sun.y);
      vec2 center=vec2(44.04,.915);
      float core=box2(vec2(abs(p.x),p.z)-center,vec2(3.19,1.86));
      vec2 a=p.xz+drift*4.18;
      vec2 b=p.xz+drift*1.76;
      float roof=box2(vec2(abs(a.x),a.y)-vec2(43.655,.915),vec2(3.94,2.38));
      float wall=box2(vec2(abs(b.x),b.y)-center,vec2(3.19,1.86));
      float island=box2(vec2(abs(p.x),p.z)-vec2(32.67,-.35),vec2(.932,.485));
      col*=.68+.32*smoothstep(.0,.48,min(core,island));
      occlusion=1.-smoothstep(-.12,.27,min(core,min(wall,roof)));
    }
    if(!gate&&!entry&&radius>2.375&&p.y<1.62){
      vec3 rel=vec3(p.x,p.y-2.12,p.z);
      float t=max(.0,-dot(rel,sun));
      occlusion=1.-smoothstep(2.405,2.667,length(rel+sun*t));
      float tree=smoothstep(1.7,5.2,32.*bank28(worldPos.xz+sun.xz*3.1/max(.35,sun.y),1.).g);
      occlusion=max(occlusion,tree*(.88+.41*g.b));
      col*=.792+.208*smoothstep(2.41,2.99,radius);
      if(p.z<0.&&abs(p.x)<.74&&radius<3.24){
        vec2 base=vec2(.026,-2.572);
        vec2 stem=base-sun.xz*.185/max(.4,sun.y);
        occlusion=max(occlusion,.77*segment28(p.xz,base,stem,.094));
      }
      if(radius>11.47&&radius<11.72&&p.y<.064)col*=.694;
    }
    float runner=0.;
    if(campus_eye26.w>0.&&n.y>.36)runner=runner28(worldPos,sun);
    #ifdef DKU_PAVING92
      // F325–383: continue the shadows of the control booths,
      // curb trees and flag masts across the material boundary.
      bool paving92=entry&&n.y>.67&&worldPos.y<.612;
      if(paving92&&slope92.w>.01){
        float canopy92=projected92(worldPos,.238);
        occlusion=mix(occlusion,.941*canopy92,slope92.w);
      }
    #endif
    float shade=occlusion*(1.-cloud*.78);
    float sky=.5+.5*n.y;
    vec3 fill=mix(vec3(.596,.636,.711),vec3(.741,.805,.904),sky);
    vec3 key=vec3(.364,.301,.206)*direct;
    vec3 diffuse=mix(fill+key,vec3(.84,.885,.926)*(.88+.12*sky),cloud*.9);
    diffuse*=mix(vec3(1.),vec3(.587,.666,.777),shade);
    float low92=(1.-smoothstep(.296,.581,sun.y))*(1.-night)*(1.-cloud);
    diffuse*=mix(vec3(1.),campus_light26.rgb,amber*.59);
    diffuse*=mix(vec3(1.),vec3(1.095,.987,.848),low92*(.33+.67*direct));
    #ifdef DKU_PAVING92
      if(paving92)diffuse*=mix(vec3(1.),vec3(.794,.812,.901),shade*slope92.w);
    #endif
    if(entry&&k==19.)diffuse+=vec3(.479,.267,.085)*low92*(.63+direct);
    if(entry&&k==34.){
      // The dark wearing course meets the rough loop asphalt in
      // front of each beacon. Retain the white painted arrows.
      col*=mix(vec3(1.121,1.144,1.178),vec3(1.296,1.137,.977),low92);
    }
    if(entry&&(k==27.||k==28.||k==26.))diffuse*=mix(vec3(1.),vec3(1.167,1.035,.931),low92);

    diffuse=mix(diffuse,vec3(.221,.299,.445)*(.755+.32*sky),night);
    if(wet>.01&&n.y>.38){
      vec3 ray=reflect(-v,n);
      float wetGloss=clamp(.18+pow(max(0.,1.-abs(dot(n,v))),3.),0.,.59);
      if(k==11.)wetGloss*=.18;
      col=mix(col*(1.-.16*wet),mix(rim28.rgb,cap28.rgb,abs(ray.y)),wet*wetGloss);
    }
    col*=diffuse*ao;
    if(gate){
      float r=min(length(abs(p.xz)-vec2(2.81,2.92)),length(abs(p.xz)-vec2(4.07,1.98)));
      col+=night*vec3(.38,.235,.09)*exp(-r*2.28);
    }else if(entry){
      float column=abs(fract((p.x+.1)/3.03+.5)-.5);
      float beam=exp(-8.*column*column);
      if(p.y<.12&&n.y>.72&&abs(p.x)>26.){
        vec2 footing=vec2(abs(p.x)-38.54,p.z-3.69);
        col*=.66+.34*smoothstep(.013,.272,dot(footing,footing));
        vec2 light=vec2(abs(footing.x)-1.683,footing.y);
        float pool=max(.0,1.-dot(light,light)*.0137);
        col+=night*vec3(.185,.171,.132)*pool*pool;
      }
      if(k==31.)col+=night*vec3(.292,.234,.16)*smoothstep(.05,.94,p.y)*(1.-smoothstep(2.64,3.28,p.y));
      if(k==32.||k==33.)col+=night*vec3(.092,.08,.069)*ao;
      if(k>=19.&&k<=23.){
        float wash=(.25+.62*beam)*exp(-.35*abs(p.y-1.15));
        float center=1.-smoothstep(8.65,13.,abs(p.x));
        float gain=k==20.?.042:k==21.?.38:.81;
        col+=vec3(.751,.593,.395)*night*gain*(.174*center+wash*.83)*(.49+.55*ao);
        if(k==21.)col+=night*.45*tint;
      }else if(k==24.)col+=night*vec3(.236,.207,.168)*(.6+.4*n.x);
      else if(k==25.)col+=night*.31*col/max(.21,diffuse.r);
      else if(k==29.||k==30.)col+=night*vec3(.111,.087,.051)*max(.2,n.y);
      else if(k==28.&&abs(p.x)<18.95){
        vec2 lamp=vec2(mod(p.x+.83,1.66)-.83,p.z-19.81);
        col+=vec3(.427,.291,.177)*night*exp(-length(lamp)*3.45);
      }
    }else if(radius<4.7){
      float beam=abs(p.x-.12*sign(p.z));
      float l=smoothstep(1.38,2.05,p.y)*(1.-smoothstep(3.46,4.96,p.y));
      col+=night*vec3(.518,.406,.268)*l*exp(-1.38*beam)*ao;
    }
    // Existing lanterns by the crosswalk. Reuse their authored positions
    // for small contact shadows, pools of light and warm wet reflections.
    if(entry&&n.y>.72&&p.y<.12&&p.z>18.){
      vec2 path=vec2(p.x+.228-sign(p.x+.228)*3.349,p.z-29.532);
      vec2 corner=p.xz-vec2(-26.54,24.748);
      float lamp2=min(dot(path,path),dot(corner,corner));
      col*=.61+.39*smoothstep(.006,.262,lamp2);
      float falloff=max(.0,1.-lamp2*.043);
      col+=night*vec3(.204,.156,.073)*falloff*falloff;
      if(wet>.01){
        vec3 reflected=reflect(-v,n);
        vec2 hotspot=(dot(path,path)<dot(corner,corner)?path:corner)
                        +reflected.xz*2.86/max(.11,reflected.y);
        col+=wet*night*vec3(.353,.242,.124)*exp(-.92*dot(hotspot,hotspot));
      }
    }
    if(k==6.||k==7.)col=mix(col,vec3(1.,.856,.625),night);
    col*=1.-.326*runner;
  }
  return mist28(max(col,vec3(0.)),d);
}
