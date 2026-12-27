// Only the active floor is uploaded. The opaque structure and tightly grouped
// furnishings share one instanced box mesh, compatible with drawRoom118.
import {details120} from './details120.mjs';
import {inPlan} from './footprint119.mjs';
const vertex=`
varying vec3 col,normalW,P,local;
flat varying float role;
void main(){
 role=floor(instanceColor.r*.5);
 col=instanceColor-vec3(role*2.,0.,0.);
 local=position;P=(instanceMatrix*vec4(position,1.)).xyz;
 normalW=normalize(mat3(instanceMatrix)*normal);
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const fragment=`
varying vec3 col,normalW,P,local;
flat varying float role;
uniform float cut,night,stars,observe;
uniform vec2 player,span;
uniform sampler2D atlas,contact;
uniform float rows;
float grid(vec2 p){
 vec2 e=abs(fract(p-.5)-.5)/max(fwidth(p),vec2(.00001));
 return 1.-min(min(e.x,e.y),1.);
}
float noise1(float t){
 vec3 v=fract(vec3(t)*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float wave(float p){return sin(p)*(1.-smoothstep(1.,3.2,fwidth(p)));}
void main(){
 if(cut>.5&&P.y>1.4)discard;
 vec3 N=normalize(normalW),V=normalize(cameraPosition-P);
 float k=clamp(max(night,observe)*.84+stars*.19,0.,1.);
 float glare=pow(1.-clamp(dot(N,V),0.,1.),3.);
 if(role==12.){
   // Illustrative sky, not an astronomical catalogue or a live ephemeris.
   vec3 d=-V;
   float h=max(d.y,0.);
   vec3 day=mix(vec3(.89,.85,.72),vec3(.31,.61,.84),pow(h,.44));
   vec3 ink=mix(vec3(.155,.179,.321),vec3(.028,.045,.124),pow(h,.49));
   vec2 a=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)));
   float starscape=0.;
   for(int i=0;i<3;i++){
    vec2 q=a*(51.+float(i)*51.);
    float seed=dot(floor(q),vec2(311.,17.))+float(i)*139.;
    vec2 drift=vec2(noise1(seed),noise1(seed+13.));
    float mag=noise1(seed+32.);
    float radius=.033+.18*pow(mag,9.);
    float r=length(fract(q)-.13-.74*drift);
    starscape+=smoothstep(.82,.94,mag)*(1.-smoothstep(0.,radius,r));
   }
   float haze=exp(-19.*pow(abs(d.y-.47+.37*d.x+.032*sin(19.*d.x)),2.));
   float moon=length(d-normalize(vec3(-.45,.59,-1.)));
   ink+=vec3(.25,.31,.5)*haze*.41+starscape+vec3(.92,.95,1.)*(1.-smoothstep(.042,.045,moon)+.15*exp(-moon*6.));
   vec3 sky=mix(day,ink,max(observe,night));
   if(d.y<.12+.036*sin(35.*a.x)+.021*sin(63.*a.x))sky=mix(vec3(.28,.406,.269),vec3(.028,.052,.083),max(observe,night));
   gl_FragColor=vec4(sky,1.);return;
 }
 if(role==13.){
   gl_FragColor=vec4(col*mix(vec3(.86,.88,.92),vec3(.93,.143,.093),max(observe,night))*(.84+.15*N.y),1.);
   return;
 }
 if(role>=16.){
   vec2 uv=vec2(local.x+.5,.5+local.y);
   if(local.z<0.)uv.x=1.-uv.x;
   vec3 label=texture2D(atlas,vec2(uv.x,1.-(role-16.+1.-uv.y)/rows)).rgb;
   gl_FragColor=vec4(abs(local.z)<.499?vec3(.11,.22,.28):label,1.);
   return;
 }
 if(role==4.){gl_FragColor=vec4(col*(1.-.05*k),1.);return;}
 vec2 p=P.xz/span;
 vec4 field=texture2D(contact,p);
 float inside=step(0.,min(min(p.x,p.y),min(1.-p.x,1.-p.y)));
 float ao=field.r*inside,lamp=field.g*inside;
 float sky=field.b*(1.-k);
 float u=mix(P.z-.48*P.x,P.x+.52*P.z,smoothstep(.42,.56,field.a));
 float ray=1.-smoothstep(.39,.5,abs(fract(u/2.36)-.5));
 float sun=ray*field.a*inside*(1.-k);
 float bounce=.5+.5*cos(P.x*.37+P.z*.12);
 vec3 c=col*(.815+.088*N.y+.115*dot(N,normalize(vec3(-.44,.7,.52))));
 if(role==1.){
   vec2 tile=P.xz*vec2(.68,.92);
   float seams=grid(tile);
   float speckle=.018*wave(78.*P.x+2.1*sin(P.z*39.))*wave(P.z*64.);
   float tint=noise1(dot(floor(tile),vec2(7.,57.)));
   c*=.872-.077*seams+.036*tint+.032*bounce+speckle;
   float shadow=texture2D(contact,(P.xz-vec2(.37,.24))/span).r*inside;
   c*=1.-.36*ao-.16*shadow;
   c+=vec3(.26,.216,.139)*sun*(1.-ao);
   c+=vec3(.075,.09,.105)*glare*(.45+.55*bounce)*(1.-ao);
   c+=vec3(.09,.085,.077)*lamp*glare;
 }else if(role==2.){
   c*=.91+.085*smoothstep(0.,1.,P.y)+.045*bounce;
   c*=1.-.21*clamp(1.-P.y*2.,0.,1.);
 }else if(role==3.){
   float grain=wave(54.*P.y+P.x*.9+P.z*.6)*wave(87.*P.y+1.4*P.x);
   c*=.99+.077*grain+.036*wave(49.*(P.x+P.z)+2.*sin(P.y*2.))-.05*grid(vec2(P.x+P.z,P.y)*vec2(.56,.2));
 }else if(role==5.){
   c=mix(c,vec3(.87,.95,1.),glare*.26);
 }else if(role==6.){
   // One box per shelf. The endpaper, spine and library labels are analytic.
   float q=(local.x+.5)*18.,v=local.y+.5,pixel=fwidth(q);
   float id=floor(q)+floor(dot(col,vec3(7.,9.,21.)))*21.;
   float h=noise1(id),w=noise1(id+41.);
   vec3 dye=mix(vec3(.14,.28,.35),vec3(.8,.40,.23),h);
   dye=mix(dye,vec3(.78,.72,.56),smoothstep(.54,.92,w));
   if(h<.17)dye=vec3(.22,.46,.43);
   float gap=1.-smoothstep(.41,.51,abs(fract(q)-.5));
   float gilt=step(abs(v-.78+.13*h),.021)+step(abs(v-.85+.13*h),.012);
   vec3 spine=dye*(.39+.66*gap)+vec3(.62,.5,.26)*gilt*gap;
   if(v<.23&&v>.068&&gap>.65&&w>.16)spine=mix(spine,vec3(.93,.90,.78),.82);
   if(abs(N.y)>.5)spine=vec3(.83,.79,.66)*(.65+.35*gap);
   c=mix(spine,col*.62+vec3(.15),smoothstep(.62,1.75,pixel))*(.87+.10*N.y);
 }else if(role==7.){
  // Library carpet: two triangular inlays per square, with alternating grain.
  vec2 q=mat2(.9135,.4067,-.4067,.9135)*P.xz*1.06;
  vec2 id=floor(q),uv=fract(q);
  vec2 pair=fract(sin(vec2(dot(id,vec2(17.129,43.799)),dot(id,vec2(23.394,7.411))))*21987.);
  float diag=mix(uv.x,1.-uv.x,step(.5,pair.x))-uv.y;
  float edge=max(.001,fwidth(q.x)+fwidth(q.y));
  float category=mix(pair.y,fract(pair.y+.42),smoothstep(-edge,edge,diag));
  vec3 base=mix(vec3(.41,.399,.418),vec3(.684,.68,.656),step(.234,category));
  base=mix(base,vec3(.515,.524,.27),step(.385,category));
  base=mix(base,col,step(.691,category));
  float weave=sin(307.*q.x)*sin(344.*q.y)*(1.-smoothstep(.005,.029,edge));
  c=base*(.965+.046*weave-.041*grid(q))*(1.-.32*ao);
}else if(role==8.){
   // An original series of ink landscapes for print and exhibition frames.
   vec2 uv=local.xy+.5;
   float n=col.b*34.+col.r*21.,u=uv.x;
   vec3 ink=col*.78;
   vec3 paper=vec3(.98,.936,.817);
   c=mix(paper,ink,.19*uv.y);
   float sunDisk=1.-smoothstep(.095,.10,length((uv-vec2(.24+.5*fract(n),.68))*vec2(1.3,1.)));
   c=mix(c,vec3(.89,.39,.2),sunDisk);
   for(int j=0;j<4;j++){
    float t=float(j);
    float h=.54-.083*t+.086*sin(6.5*u+n+t*1.8)+.052*sin(u*15.+t*2.4)+.013*wave(u*55.+n+t);
    c=mix(c,mix(paper,ink,.24+.24*t),1.-smoothstep(h,h+.007,uv.y));
   }
   if(uv.y<.18)c=mix(c,ink,.36+.22*wave(uv.y*130.+n+sin(u*14.)));
   c*=.97+.02*wave(uv.x*221.+uv.y*45.);
 }else if(role==9.){
   float v=local.y+.5,u=local.x+.5;
   c=mix(vec3(.033,.112,.199),vec3(.16,.43,.52),u*v);
   c+=vec3(.07,.20,.22)*smoothstep(.41,.47,.48-length((vec2(u,v)-vec2(.74,.68))*vec2(1.,.6)));
   if(u>.085&&u<.435&&v>.46&&v<.55)c=vec3(.86,.92,.92);
   if(u>.085&&u<.316&&v>.38&&v<.40)c=vec3(.69,.85,.85);
   if(u>.085&&u<.147&&v>.24&&v<.26)c=vec3(.96,.67,.37);
 }else if(role==10.){
   vec2 t=P.xz*1.45;
   c=col*(.94+.06*noise1(dot(floor(t),vec2(1.,47.)))+.035*wave(189.*t.x)*wave(145.*t.y)-.04*grid(t));
   c*=1.-.28*ao;
 }else if(role==11.){
   float ripple=wave(12.*P.z+.43*P.x+2.23*sin(.69*P.x))+wave(19.*P.z-1.4*P.x);
   c=mix(col,vec3(.78,.88,.94),glare*.68+.081*ripple);
 }else if(N.y<-.8&&P.y>2.6){
   c*=1.08-.034*grid(P.xz*.83)+.043*bounce;
 }else{
   c*=.98+.04*bounce;
 }
 float nearFloor=1.-smoothstep(0.,.45,abs(P.y));
 if(role!=1.)c*=1.-ao*nearFloor*.32;
 c*=mix(vec3(1.),vec3(.54,.62,.81),k);
 c*=1.+vec3(.085,.107,.14)*sky+vec3(.105,.086,.057)*lamp*(1.+k);
 c+=vec3(.037,.027,.014)*lamp*(.54+k)*(1.-.52*ao);
 if(role!=1.)c+=vec3(.072,.057,.038)*sun;
 // Soften the distant scenery and keep white finishes within the display range.
 float haze=smoothstep(16.,72.,length(cameraPosition-P))*.28;
 c=mix(c,mix(vec3(.76,.85,.91),vec3(.114,.205,.30),k),haze);
 vec3 hi=max(c-.87,vec3(0.));
 c=min(c,vec3(.87))+.13*hi/(hi+.13);
 gl_FragColor=vec4(c,1.);
}`;
const oak=0xb77f4e,walnut=0x774728,paper=0xf1f0e9,cream=0xe6ddce,ink=0x19374b,metal=0x51636c,white=0xfdfefe,glass=0x9cbfc9;
const palette=[0x2d6c6d,0x513f45,0x637491,0x9a472d,0x214160,0x9e7741,0xab563f,0x5c724e];
// Each upper gallery sees the same planted court at the absolute ground
// datum. Project only the boundary of the union of the courtyard rectangles.
function garden(g,box,line){
 const {b,f,level}=g;
 const ground=-b.floors.slice(0,level).reduce((s,v)=>s+v.h,0)-.19;
 const wdr=b.code==='WDR',rim=0xc4bda8;
 let base=ground+.19;
 for(const [n,floor] of b.floors.entries()){
  const H=floor.h;
  for(const [x,y,u,v,t] of g.edges){
   if(t!=='rail')continue;
   const length=Math.hypot(x-u,y-v),count=Math.ceil(length/2.85);
   line(x,y,u,v,base-.236,.43,.456,0xc3ceca,2);
   line(x,y,u,v,base-.128,.47,.066,ink);
   if(n!==level){
    line(x,y,u,v,base+1.02,.088,.09,metal,5);
    line(x,y,u,v,base+.24,.14,.41,0x89a9ac,5);
   }
   line(x,y,u,v,base+H-.5,.44,.52,paper);
   for(let j=0;j<count;j++){
    const px=x+(u-x)*j/count,py=y+(v-y)*j/count;
    box(px,py,base+H*.5,.206,.21,H,n===level?metal:0xc1c8c7);
   }
   // Darker glazing behind the unoccupied floors, facing in toward the court.
   if(n!==level){
    let dx=(v-y)/length,dy=(x-u)/length;
    if(!inPlan(f,(x+u)*.5+dx*.36,(y+v)*.5+dy*.36)){dx=-dx;dy=-dy;}
    line(x+dx*.8,y+dy*.8,u+dx*.8,v+dy*.8,base+H*.5,.072,H,0x63828b,5);
   }
  }
  base+=H;
 }
 for(const [a,z,c,d] of f.voids){
  const w=c-a,r=d-z,x=(a+c)*.5,y=(z+d)*.5;
  box(x,y,ground-.093,w,r,.183,0x94a574);
  for(const side of [-1,1]){
   box(a+w*.5+side*(w*.5-.68),y,ground+.044,1.31,r,.098,rim,0,1);
   box(x,z+r*.5+side*(r*.5-.68),ground+.044,w-2.65,1.31,.098,rim,0,1);
  }
  if(r<8)continue;
  box(x,y,ground+.058,w*.255,r-5.8,.12,rim);
  box(x,y,ground+.14,w*.255-.25,r-6.1,.054,wdr?0x70a4a3:0x76a8b8,0,5);
  for(let j=0;j<7;j++)box(x+(j-3)*.52,y-.82,ground+.29,.478,1.24,.24,0xe1d9c9);
  for(const side of [-1,1]){
   const n=Math.floor((r-3.5)/4.98);
   for(let i=0;i<n;i++){
    const k=Math.sin(x+13*i+side),px=x+side*w*.266+k*.33,py=z+2.15+(i+.46)*(r-4.3)/n;
    const h=3.75+1.24*k+(wdr?1.25:0);
    box(px,py,ground+.143,3.08,3.33,.29,0x737b66);
    box(px,py,ground+.334,2.91,3.18,.113,0x4c7252);
    box(px,py,ground+.41,2.03,2.52,.12,0x5a814b,k);
    box(px,py,ground+h*.42,.19,.2,h*.84,0x5d4632,0,3);
    for(let l=0;l<7;l++){
     const t=l*2.4+k,bend=1.+l%3*.11;
     if(l<3)box(px+.39*Math.cos(t),py+.39*Math.sin(t),ground+h*.69,1.69,.095,.12,0x6d5238,t,3,.83);
     box(px+bend*Math.cos(t),py+bend*Math.sin(t),ground+h-.98+l*.247,1.88,1.53,.89,
      [0x395c3d,0x416e41,0x587847,0x628a49,0x819e51,0x84a851,0xa2b857][l],t,0,k*.16);
    }
    box(px,py,ground+h+.95,1.96,2,.69,0x829f54,k);
   }
  }
 }
}
// Local fit-out. Keep all furniture inside an established obstruction, and
// leave human-height paths clear under hanging canopies and menu boards.
function lectureHall(g,box){
 // A sunken central teaching focus with two seating banks and inward-facing
 // front rows, bounded by the V117.9 auditorium footprints.
 const {f}=g,cc=g.b.code==='CC',cx=cc?15:12,y0=cc?4:6,H=f.h;
 if(cc){
  box(cx,y0+.27,2.43,29.57,.275,4.79,0xb88757,0,3);
  for(const side of [-1,1]){
   box(cx+side*9,y0+.78,2.29,7.82,1.19,4.32,0xbf8e5f,0,3);
   for(let j=0;j<4;j++)box(cx+side*(6.27+j*1.69),y0+1.402,2.91,.058,.083,1.44,0xffecc3,0,4);
  }
  box(cx,y0+.527,2.44,9.42,.093,3.81,0xba8650,0,3);
  for(let i=0;i<6;i++){
   const y=y0+2.22+i*3.528;
   box(cx,y,H-.4,29.12,3.46,.251,0xac7541,0,3);
   box(cx,y+1.427,H-.571,28.57,.137,.097,0xffd899,0,4);
   for(let j=-5;j<=5;j++)box(cx+2.369*j,y,H-.542,.226,.218,.05,0xfff5d5,0,4);
  }
  box(13.36,y0+3.48,.988,.82,.624,1.19,0xb37d4c,0,3);
  box(13.36,y0+3.48,1.624,.98,.727,.087,paper);
  box(13.596,y0+3.48,1.781,.046,.046,.246,ink);
 }
 for(const [type,x,y,w,d] of f.props){
  if(type!=='auditorium')continue;
  const side=x>cx?1:-1;
  const rows=cc?10:12,chairs=cc?15:11;
  for(let j=0;j<rows;j++){
   const base=.095+j*.105,Y=y+d*((j+.5)/rows-.5),turn=j<4?.192*side:0;
   const width=w-(j<4?.42:0),shift=side*.084;
   box(x,Y,base/2,w,d/rows,base,0x706759);
   for(let i=0;i<chairs;i++){
    const u=shift+(i-(chairs-1)*.5)*(width/chairs);
    const b=width/chairs-.12,tone=cc?0x413837:0x1b4863;
    const v=turn*u/2.8,cy=Y+v;
    box(x+u,cy,base+.334,b,.493,.139,tone,turn);
    box(x+u,cy+.203,base+.627,b,.117,.584,tone,turn);
    if(!i||i===chairs-1)box(x+u,cy,base+.161,.064,.347,.286,metal);
   }
   if(j<4)for(let r=0;r<4;r++){
    const u=shift+(r-1.5)*width/4,cy=Y+turn*u/2.8-.377;
    box(x+u,cy,base+.736,width/4,.383,.065,0xdab07c,turn/2.8,3);
    box(x+u,cy-.113,base+.444,width/4,.066,.552,0xb88951,turn/2.8,3);
   }
  }
 }
}
// Characteristic curved profiles, with radial ribs at the water's edge.
function pavilion(box){
 for(const y of [.21,11.79,6]){
  for(let j=0;j<3;j++){
   const x=3.5+7*j;
   for(let n=0;n<14;n++){
    const u=n*.5-3.5;
    const h=a=>4.016-1.504*(1-Math.cos(a*Math.PI/7));
    const u1=u+.5,p=h(u),q=h(u1),l=Math.hypot(.5,q-p),pitch=Math.atan2(q-p,.5);
    box(x+u+.25,y,(p+q)/2,l+.033,.296,.216,0xf3e5cb,0,0,pitch);
    if(y!==6)box(x+u+.25,y,(p+q)/2-.121,l+.004,.131,.032,0xffe3a1,0,4,pitch);
   }
  }
 }
 for(const y of [.17,11.83])for(const x of [.16,7,14,20.84]){
   box(x,y,1.327,.237,.287,2.654,0xece1ca);
   for(const d of [-1,1])if(x+d>0&&x+d<21)box(x+.361*d,y,2.245,1.58,.255,.156,0xf3e6ce,0,0,d*.973);
 }
 // Distant shore seen through glazing. Keep all scenery outside the mask.
 for(let j=-4;j<=6;j++){
  const x=j*4.12;
  box(x,30,.347,4.16,1.68,.45,0x7b9065);
  box(x,30,1.85,.17,.164,2.86,walnut);
  for(let h=0;h<3;h++)box(x,30,3.43+.77*h,3.32-.51*h,2.56-.5*h,1.22,0x4f743d+h*0x0c0c05,(j+h)*.36);
 }
}
function finish(g,box,label){
 const {b,f,level}=g;
 const H=f.h;
 if((b.code==='AB'||b.code==='CC')&&!level)lectureHall(g,box);
 if(b.code==='WP'){
  pavilion(box);
  for(let n=0;n<23;n++){
   const x=.5+n*.91;
   box(x,6,H-.346,.115,11.95,.26,0xa87746,0,3);
   if(n%4===1)box(x+.21,6,H-.38,.107,11.43,.06,0xffebc6,0,4);
  }
  for(const [side,v] of [[1,12.64],[-1,-.76]]){
   box(10.5,v,-.111,22.3,1.45,.123,walnut,0,3);
   for(const end of [0,1])box(10.5,v+side*.64,.33+.64*end,22,.048,.052,metal);
   for(let i=0;i<=14;i++)box(i*1.553-.37,v+side*.64,.49,.038,.041,.98,metal);
  }
 }
 if(b.code==='VCT'){
  box(32,7,H-.44,6.98,4.78,.21,0xb48151,0,3);
  for(let k=0;k<6;k++)box(29.19+k*1.104,7,H-.595,.14,4.5,.097,0xfff0d9,0,4);
  box(32,7,.013,8.6,6.14,.024,0x787f79,0,10);
  for(let i=0;i<11;i++)box(12.4+i*.51,4.21,H-.41,.24,3.47,.38,oak,0,3);
 }
 if(b.code==='CC'||b.code==='WP'){
  for(const [t,x,y,w,d,a=0] of f.props){
   if(t!=='table'||d<2)continue;
   const r=a*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
   const put=(u,v,z,b,h,e,color,role=0)=>box(x+c*u-s*v,y+s*u+c*v,z,b,h,e,color,r,role);
   // Narrow table runners, individual settings and small pendant lamps.
   put(0,0,.805,.36,1.04,.018,0x985338);
   for(let j=0,m=Math.floor(w/1.24);j<m;j++){
    const u=w*((j+.5)/m-.5);
    for(const v of [-.31,.31]){
     put(u,v,.821,.548,.307,.021,0xbf9b6c);
     put(u,v,.844,.249,.213,.026,paper);
     put(u+.194,v,.862,.021,.209,.013,metal,5);
     put(u-.19,v,.862,.021,.209,.013,metal,5);
    }
   }
   for(const side of [-1,1]){
    const a=w*.242*side;
    put(a,0,H-.625,.029,.029,1.25,metal);
    put(a,0,H-1.32,.32,.317,.21,0xb58d59,3);
    put(a,0,H-1.49,.514,.518,.144,0xf7e1b6);
    put(a,0,H-1.58,.465,.463,.052,0xffefc9,4);
   }
  }
 }
 if(b.code==='GSC'||b.code.startsWith('SVB')){
  const cx=b.code==='GSC'?30.6:b.code==='SVB I'?44:34;
  const y=b.code==='GSC'?4.65:28;
  for(let n=0;n<22;n++)box(cx-3.688+n*.35,y,H-.373,.157,3.55,.308,oak,0,3);
  for(const q of [-1,1]){
   box(cx+q*3.5,y,1.17,.14,.24,.27,0xc3bba8);
   for(let j=0;j<4;j++)box(cx+q*3.5+.059*Math.sin(j),y,1.37+.048*j,.203,.17,.16,0x60905b+j*0x07070a,j*.89);
  }
  if(b.code!=='GSC'){
   box(cx,y,2.92,7.95,.71,.676,ink);
   for(let j=-1;j<2;j++)label(cx+j*2.52,y+.376,2.94,2.17,['服务窗口 0'+(j+2),'Service 0'+(j+2)]);
  }
 }
}
export function structure119(g,box,label){
 const {f,b,level}=g,H=f.h||4.3,books=b.code==='LIB',lab=b.code==='IB',lake=b.code==='WP',hall=b.code==='CC',warm=lake||hall||b.code==='CCTW';
 const teal=books?0x164f57:lab?0x214b72:warm?0x80432e:0x16415b;
 function line(a,z,c,d,y,width,height,color,role=0){
  const len=Math.hypot(c-a,d-z);
  if(len>.002)box((a+c)/2,(z+d)/2,y,len+.006,width,height,color,Math.atan2(d-z,c-a),role);
 }
 const above=b.floors[level+1],below=b.floors[level-1];
 const cap=H+(above?.h||4.2);
 const off=(x,y)=>f.outdoor?.some(([a,c,d,e])=>x>=a&&x<=d&&y>=c&&y<=e);
 const well=(x,y)=>above?.voids?.some(([a,c,d,e])=>x>=a&&x<=d&&y>=c&&y<=e);
 if(!f.dome){
  for(const [a,z,c,d,open,terrace] of g.cells){
   const x=(a+c)/2,y=(z+d)/2;
   box(x,y,-.09,c-a,d-z,.18,terrace?0xb6ada1:warm?0xe2cfad:books?0xd3d6d6:0xe5e4df,0,1);
   if(!terrace&&!open)box(x,y,H+.09,c-a,d-z,.18,paper);
   if(open&&!f.openAtrium&&!f.court)box(x,y,cap+.07,c-a,d-z,.14,0xc6e2ec,0,4);
  }
  // Guard the wells all the way round. Recessed views use the correct rise.
  if(f.court)garden(g,box,line);
  for(const [a,z,c,d] of f.openAtrium||f.court?[]:f.voids||[]){
   const x=(a+c)/2,y=(z+d)/2,t=-(below?.h||4.3);
   box(x,y,t-.09,c-a,d-z,.18,cream,0,1);
   if(!f.extra?.some(r=>r[2]<0)){
    for(let u=a+1;u<c;u+=4)for(let v=z+1;v<d;v+=6)box(u,v,t+.27,1.3,.64,.54,oak);
   }
  }
  for(const [a,z,c,d,role] of g.edges){
   const length=Math.hypot(c-a,d-z),side=a===c;
   if(role==='rail'&&f.openAtrium)continue;
   if(role==='rail'||role==='terrace'){
    const t=role==='rail'&&!f.court?-(below?.h||4.3):0;
    if(t<0){line(a,z,c,d,t/2,.18,-t,cream,2);line(a,z,c,d,-.22,.32,.44,oak,3);}
    for(const y of [.13,.52,1.08])line(a,z,c,d,y,.095,.077,y>1?oak:metal);
    const n=Math.ceil(length/1.45);
    for(let i=0;i<=n;i++)box(a+(c-a)*i/n,z+(d-z)*i/n,.52,.049,.049,1.04,metal);
    continue;
   }
   line(a,z,c,d,.14,.22,.28,0xb4bdba);
   line(a,z,c,d,H-.27,.26,.54,warm?oak:paper,2);
   line(a,z,c,d,H-.63,.14,.08,metal);
   line(a,z,c,d,1.07,.085,.057,metal);
   const n=Math.max(1,Math.round(length/(lake?2.9:2.36)));
   for(let i=0;i<=n;i++){
    const heavy=i%4===0;
    box(a+(c-a)*i/n,z+(d-z)*i/n,H/2,heavy?.23:.082,heavy?.23:.082,H,heavy?0xecefe8:metal);
   }
   if(side&&lab)line(a,z,c,d,H-1.1,.1,.04,ink);
  }
  const upperEdges=f.openAtrium||f.court?[]:above?.voids||[];
  for(const [a,z,c,d] of upperEdges){
   if(!g.cells.some(r=>r[4]&&r[0]<c&&r[2]>a&&r[1]<d&&r[3]>z))continue;
   for(const e of [[a,z,c,z],[a,d,c,d],[a,z,a,d],[c,z,c,d]]){
    line(...e,H-.03,.25,.39,oak,3);line(...e,H+.98,.09,.08,metal);
    line(...e,cap,.24,.4,white);
    const n=Math.ceil(Math.hypot(e[2]-e[0],e[3]-e[1])/1.6);
    for(let i=0;i<=n;i++)box(e[0]+(e[2]-e[0])*i/n,e[1]+(e[3]-e[1])*i/n,H+.53,.045,.045,.92,metal);
   }
   for(let u=a;u<c;u+=2.8)line(u,z,u,d,cap-.14,.16,.3,paper);
  }
  for(let x=1.75;x<g.w/g.k;x+=3.8)for(let y=2;y<g.h/g.k;y+=4.8){
   if(lake||hall&&((x<30&&y<26&&!level)||(x>45&&x<64&&y<16&&level)))continue;
   if(!inPlan(f,x,y)||off(x,y)||well(x,y)||!inPlan(f,x,y-1.44)||!inPlan(f,x,y+1.44))continue;
   box(x,y,H-.089,.16,2.86,.166,warm?oak:metal);
   box(x,y,H-.18,.127,2.74,.035,0xfff9de,0,4);
   if(warm||books)for(const j of [-1,1])box(x+j*.24,y,H-.1,.042,2.93,.2,oak);
  }
  // Far field remains independent of campus textures. Align strips by floor.
  const w=g.w/g.k,d=g.h/g.k;
  box(w*.5,d*.5,-.37-(below?.h||0)-level*3,w+85,d+84,.14,lake||hall?0x639cac:0x92ac72,0,lake||hall?11:5);
  for(let i=0;i<4;i++){
   const horizontal=i%2===0,len=horizontal?w:d;
   const loc=(u,r)=>horizontal?[u,i===0?-r:d+r]:[i===1?-r:w+r,u];
   for(let u=-16;u<len+22;u+=9){
    const k=Math.abs(Math.sin(u*392.74)),h=6+6*k;
    let [x,y]=loc(u,24+4*k);
    const rise=-level*3.5;
    box(x,y,rise+h/2,horizontal?9.2:6,horizontal?6:9.2,h,0xb8c6ca);
    for(let j=2;j<h;j+=3.4)box(x,y,rise+j,horizontal?8.8:6.1,horizontal?6.1:8.8,1.88,0x70969c);
    if(lake)continue;
    for(let j=-3;j<=3;j+=2){
     const [p,q]=loc(u+j,20.93+4*k);
     box(p,q,rise+h/2,.16,.16,h,cream);
    }
    [x,y]=loc(u+1,9+3*k);
    box(x,y,rise+1.86,.28,.28,4,0x5e5342);
    for(let j=0;j<6;j++)box(x+Math.cos(j*2)*1.15,y+Math.sin(j*2)*1.1,rise+2.34+k*1.87+.493*j,2.7,2.4,1.36,0x446a45+j*0x0c0b04,j*.82,0,k*.21);
    box(x,y,rise+5.44+k*1.87,2.34,2.42,1.12,0x91ae5c,k);
   }
  }
  finish(g,box,label);
 }else dome(box);
 for(const [a,z,c,d,type] of f.walls||[]){
  const len=Math.hypot(c-a,d-z),window=type==='glass';
  if(window){
   line(a,z,c,d,.235,.14,.47,0x9caaac);line(a,z,c,d,1.1,.082,.08,glass,5);
   line(a,z,c,d,H-.49,.13,.98,cream);
   const n=Math.ceil(len/2);
   for(let j=0;j<=n;j++)box(a+(c-a)*j/n,z+(d-z)*j/n,H*.5,.067,.067,H,metal);
  }else{
   line(a,z,c,d,H*.5,.145,H,lab?0xe6e8e5:paper,2);
   line(a,z,c,d,.08,.178,.16,metal);line(a,z,c,d,H-.38,.18,.56,warm?oak:cream,3);
   for(const [x,y] of [[a,z],[c,d]])box(x,y,1.38,.179,.18,2.76,oak,0,3);
  }
 }
 for(const r of f.extra||[])box(...r);
 details120(g,box);
 for(const sign of f.signs||[])label(...sign);
 for(const [i,v] of (f.props||[]).entries())if(!f.customProps?.includes(i)&&!((hall||b.code==='AB')&&!level&&(v[0]==='auditorium'||hall&&i===0)))fixture(box,H,teal,v);
 for(const [x,,z] of g.seats)fixture(box,H,teal,['seat',x,z,.61,.54]);
 for(const [i,[x,y,type]] of g.cores.entries()){
  const lift=type==='lift';
  if(!f.customCores?.includes(i)){
   box(x,y-2.36,H*.5,2.4,.16,H,metal);
   if(lift){
    box(x,y-1.64,H/2,2.4,1.58,H,teal);
    for(const e of [-1,1])box(x+e*.453,y-.824,1.175,.89,.06,2.35,0xbfc7c6,0,5);
    box(x+1.035,y-.776,1.23,.102,.09,.33,ink);
    box(x+1.035,y-.723,1.27,.06,.025,.08,0xffd99a,0,4);
   }else{
    for(let n=0;n<10;n++)box(x,y-.92-n*.15,.093+n*.181,2.18,.15,.186,n%2?0xc1b7a8:cream);
    for(const side of [-1,1])for(let n=0;n<10;n++)box(x+side*1.09,y-.92-n*.15,.55+n*.181,.055,.104,1,metal);
   }
  }
  for(const e of [-1,1])box(x+e*.99,y-.65,(H+2.89)/2,.037,.038,H-2.89,metal);
  label(x,y-.65,Math.min(2.83,H-.44),2.39,lift?['电梯','Lift']:['楼梯','Stairs']);
 }
 for(const [i,[x,y]] of g.entries.entries()){
  const d=g.doors?.[i];if(!d||f.dome)continue;
  const angle=d.dx?Math.PI/2:0,u=x+d.dx*.76,v=y+d.dy*.76;
  label(u,v,2.6,2.41,['出口','Exit'],angle);
  for(const sign of [-1,1])box(u+1.18*sign*d.dy,v+1.18*sign*d.dx,1.2,.13,.13,2.4,ink);
  box(u,v,.015,2.31,.24,.024,teal,angle);
  box(u,v,2.38,2.44,.15,.108,teal,angle);
  for(const sign of [-1,1]){
   const X=u+d.dy*sign*.59,Y=v+d.dx*sign*.59;
   for(const height of [.19,1.03,2.22])box(X,Y,height,1.18,.069,height===1.03?.096:.042,height===1.03?glass:metal,angle,5);
   box(u+.135*sign*d.dy,v+.135*sign*d.dx,1.16,.045,.105,.41,metal,angle);
  }
 }
 for(const [i,[x,y,cn,en]] of g.poi.entries()){
  if(i>30||f.dome||f.omitSigns?.includes(i))continue;
  label(x,y,Math.min(3.04,H-.53),3.45,[cn,en]);
  if(!off(x,y)){
   const base=Math.min(3.04,H-.53)+.23,t=well(x,y)?cap:H;for(const m of [-1,1])box(x+m*1.21,y,(t+base)*.5,.025,.025,t-base,metal);
  }
 }
 if(g.bridge)label(g.bridge[0],g.bridge[1],2.41,3.6,['三层连桥  ·  换楼','Skybridge · Cross']);
}
// Five-metre open clamshell. The telescope is assembled from oblique
// polygonal collars sharing an optical axis, including the rear camera.
function dome(box){
 const x=2.5,y=2.5,dark=0x202c3b,blue=0x263e73;
 box(x,y,-.055,5,5,.11,0x89898a,0,10);
 // A local procedural sky is visible only through the open half.
 for(const sign of [-1,1]){
  box(x,y+sign*22,9,45,.15,36,0x101820,0,12);
  box(x+sign*22,y,9,.15,45,36,0x101820,0,12);
 }
 box(x,y,25,44,44,.12,0x101820,0,12);
 for(let i=0;i<48;i++){
  const angle=Math.PI*2*i/48,c=Math.cos(angle),s=Math.sin(angle);
  const rim=(r,z,w,d,h,tone,mat=0,pitch=0)=>box(x+r*c,y+r*s,z,w,d,h,tone,angle,mat,pitch);
  const door=(i+12)%24<=2||(i+12)%24>=22;
  if(!door){
   rim(2.445,.685,.147,.337,1.37,0xa7a5a2,13);
   rim(2.374,.168,.132,.329,.105,0xa04040,13);
   rim(2.376,1.331,.127,.337,.108,0x252d36);
   rim(2.351,1.255,.067,.323,.026,0xfb533b,4);
  }
  if(s<-.005){
   const t=(i-24)/24;
   rim(2.57,1.024,.094,.356,1.47-.3*Math.sin(t*Math.PI),0x9e9ea0,13,.215);
   rim(2.422,1.78-.154*Math.sin(t*Math.PI),.139,.359,.076,dark);
  }else{
   for(let j=0;j<12;j++){
    const phi=(j+.5)*Math.PI/24,r=2.46*Math.cos(phi);
    rim(r,1.36+2.46*Math.sin(phi),.367,Math.max(.066,(r+.17)*.135),.153,0x3d3740,13,phi+Math.PI/2);
    if(i%4===0)rim(r*.955,1.36+2.35*Math.sin(phi),.357,.063,.099,0x9d7774,13,phi+Math.PI/2);
   }
  }
 }
 for(let j=0;j<32;j++){
  const a=(j+.5)*Math.PI/32;
  box(x+2.409*Math.cos(a),y-.023,1.36+2.409*Math.sin(a),.257,.191,.169,metal,0,5,a+Math.PI*.5);
  box(x+2.313*Math.cos(a),y-.099,1.36+2.313*Math.sin(a),.237,.035,.032,0xd64233,0,4,a+Math.PI*.5);
 }
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8;
  box(x+.388*Math.cos(a),y+.388*Math.sin(a),.052,.193,.171,.093,0x34404a,a);
  box(x+.162*Math.cos(a),y+.162*Math.sin(a),.529,.089,.077,.915,dark,a,5);
  for(const z of [.139,.892,.996])box(x+.215*Math.cos(a),y+.215*Math.sin(a),z,.126,.107,.055,metal,a,5);
 }
 box(x,y,1.078,.618,.476,.16,dark);
 for(const t of [-1,1]){
  box(x+t*.32,y,1.327,.109,.231,.596,dark);
  box(x+t*.352,y,1.59,.105,.286,.219,0x495963);
  box(x+t*.409,y,1.59,.024,.14,.14,0xb14e38);
 }
 const a=-1.135,p=.664,c=Math.cos(a),s=Math.sin(a),u=Math.cos(p),v=Math.sin(p);
 const put=(l,r,t,w,d,h,tone,role=0,roll=0)=>{
  const forward=l*u-t*v;
  box(x+c*forward-s*r,y+s*forward+c*r,1.628+l*v+t*u,w,d,h,tone,a,role,p,roll);
 };
 function tube(l,w,r,color,inner=0){
  for(let j=0;j<20;j++){
   const q=j*Math.PI/10;
   put(l,r*Math.cos(q),r*Math.sin(q),w,.045,r*.331,color,5,-q);
  }
  if(inner)put(l,0,0,w*.95,inner,inner,color);
 }
 tube(.026,.789,.234,blue,.324);
 for(const l of [-.363,.419])tube(l,.09,.249,dark,.348);
 tube(.479,.048,.244,0x98a4ab);
 for(let j=0;j<6;j++)put(.455,0,0,.024,.438,.139,0x203b52,5,j*Math.PI/6);
 put(.482,0,0,.057,.116,.12,0x0c1723);
 tube(-.48,.189,.109,dark,.142);
 put(-.59,0,0,.155,.16,.158,0xb13d40);
 put(-.669,0,0,.026,.121,.096,0x202936);
 put(.039,0,.271,.366,.083,.056,metal,5);
 put(.057,0,.335,.439,.088,.093,0x873333);
 put(-.16,0,.335,.098,.115,.116,0x1c212a);
 for(let i=0;i<7;i++)put(-.48-i*.016,.159,.136-i*.031,.031,.023,.044,dark);
}
function fixture(box,H,teal,[type,x,y,w,d,angle=0]){
 const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 const part=(u,v,z,b,t,h,color,role=0,r=0)=>box(x+c*u-s*v,y+s*u+c*v,z,b,t,h,color,a+r,role);
 const slab=(z,h,color,role=0)=>part(0,0,z,w,d,h,color,role);
 const seat=(u,v,color,side=1,z=0)=>{
  part(u,v,z+.392,.58,.5,.116,color);
  part(u,v-.21*side,z+.64,.575,.08,.46,color);
  for(const dx of [-.202,.202])part(u+dx,v,z+.17,.047,.37,.34,metal);
 };
 switch(type){
 case 'studio':{
  // Shared writing bench, slim blue classroom seating and tent nameplates.
  part(0,-d*.191,.747,w,.684,.079,0xd0a16c,3);
  part(0,-d*.386,.423,w,.084,.837,0xc5955e,3);
  for(const side of [-1,1])part(w*.48*side,-d*.19,.365,.064,.65,.73,metal);
  const n=Math.floor(w/1.21);
  for(let i=0;i<n;i++){
   const u=((i+.5)/n-.5)*w;
   seat(u,d*.257,0x24547d,-1);
   part(u,-d*.346,.883,.283,.073,.147,white);
   part(u,-d*.368,.889,.102,.048,.145,0x123e78);
   if(i===1)part(u,-.19,.803,.398,.239,.031,0x1c4958);
  }
  break;
 }
 case 'ledge':
  slab(.771,.095,oak,3);
  for(let j=0;j<3;j++)part((j-1)*w*.46,0,.357,.102,d*.97,.714,metal);
  break;
 case 'instrument':{
  slab(.376,.752,0x748185);slab(.79,.088,0xe7e7df);
  part(0,0,1.313,.103,d-.14,1.05,0x315f68);
  for(let i=0;i<6;i++){
   const v=(i-2.5)*d/6;
   for(const e of [-1,1]){
    part(e*.517,v,.462,.987,d/6-.057,.494,0xc8d6db);
    part(e*.824,v,.957,.327,.544,.227,0x354a53);
    part(e*.399,v,1.224,.137,.628,.591,ink);
    part(e*.479,v,1.224,.023,.582,.494,0x32788a,9);
    part(e*.776,v+.232,1.179,.12,.065,.22,cream);
    part(e*.632,v-.434,1.019,.278,.163,.372,i%2?0x88b4a6:0xd3e3e4);
   }
  }
  part(0,0,1.92,1.56,d,.085,paper);
  for(const e of [-1,1])part(e*.663,0,1.865,.133,d-.09,.024,0xe8ffff,4);
  break;
 }
 case 'kiosk':{
  slab(.09,.18,metal);slab(.491,.805,ink);
  part(0,.14,1.58,w*.93,.2,1.45,ink);
  part(0,.255,1.58,w*.86,.052,1.34,0x90c9dd,9);
  part(0,.34,1.03,.701,.272,.052,paper);
  part(0,.404,1.067,.395,.081,.029,0x80eabb,4);
  break;
 }
 case 'elliptical':case 'treadmill':{
  const run=type==='treadmill';
  const cast=0x606c6f,dark=0x202931;
  const tube=(p,t,u,v,g,k=.06,color=cast)=>{
   const pitch=Math.atan2(v-t,u-p);
   box(x+(p+u)/2,y+g,(v+t)/2,Math.hypot(v-t,u-p),k,k,color,0,5,pitch);
  };
  for(const e of [-1,1]){
   part(0,e*.382,.126,2.19,.091,.113,cast,5);
   part(e*.812,0,.068,.164,.953,.115,dark);
   if(run){
    tube(.83,.155,.592,1.35,e*.39,.09);
    tube(.61,1.041,.12,1.04,e*.39,.074,dark);
   }else{
    tube(-.587,.346,.507,.231,e*.321);
    tube(.522,.211,.291,1.141,e*.334,.066);
    tube(.291,1.141,.408,1.56,e*.334,.06,dark);
    part(-.166,e*.313,.326,.563,.234,.069,dark);
   }
  }
  if(run){
   part(0,0,.182,2.13,.728,.153,0x29343b);
   part(.88,0,.274,.386,.854,.171,cast);
  }else{
   for(let j=0;j<7;j++)box(x-.682,y,.467,.804,.489,.195,dark,0,5,j*Math.PI/7);
   for(let e of [-1,1])for(let j=0;j<4;j++)box(x-.682,y+e*.251,.467,.516,.031,.214,0x728083,0,5,j*Math.PI/4);
   tube(.944,.118,.665,1.348,0,.114);
  }
  part(.615,0,1.31,.14,.74,.11,dark);
  box(x+.621,y,1.467,.132,.624,.397,dark,0,5,.302);
  box(x+.544,y,1.448,.018,.551,.321,0x247388,0,9,.302);
  for(let i=0;i<3;i++)part(.508,(i-1)*.086,1.236,.049,.058,.054,[0x4ddd98,0xee644f,0xd8e7eb][i],4);
  break;
 }
 case 'weights':{
  for(const side of [-1,1])part(w*.43*side,0,.528,.074,.766,1.029,metal,5);
  for(let j=0;j<2;j++){
   const v=j?.245:-.192,z=.44+j*.495;
   part(0,v,z,w,.365,.069,metal);
   for(let i=0;i<9;i++){
    const u=(i-4)*.47,h=.125+i*.016;
    part(u,v,z+.047+h*.5,.052,.47,.06,metal,5);
    for(const e of [-1,1])part(u,v+.192*e,z+.047+h*.5,h,.111,h,0x242d32);
   }
  }
  break;
 }
 case 'telescope':break;
 case 'column':slab(H*.5,H,paper);slab(.14,.28,metal);break;
 case 'partition':slab(.82,1.64,oak,3);break;
 case 'seat':seat(0,0,teal);break;
 case 'lounge':case 'sofa':case 'bench':{
  const tone=type==='bench'?oak:teal;
  slab(.251,.35,tone,3);
  if(type!=='bench')part(0,-d*.42,.65,w,.13,.65,tone);
  for(let i=0,n=Math.ceil(w/1.18);i<n;i++)part(w*((i+.5)/n-.5),0,.45,w/n-.022,d,.127,tone);
  break;
 }
 case 'plant':slab(.23,.46,cream);
  for(let i=0;i<6;i++)part(Math.sin(3*i)*w*.18,Math.cos(i)*d*.18,.68+.072*i,w*.49,d*.56,.48,0x477251+0x070703*i,0,i*.82);
  break;
 case 'shelf':case 'stack':case 'cabinet':{
  const n=Math.max(1,Math.ceil(w/1.18)),r=type==='cabinet'?1:5;
  for(let i=0;i<=n;i++)part(w*(i/n-.5),0,1.02,.046,d,2.04,oak,3);
  for(let j=0;j<=r;j++)part(0,0,.125+j*1.875/r,w,d,.06,oak);
  for(let i=0;i<n;i++){
   const u=((i+.5)/n-.5)*w;
   if(r===1){
    part(u,0,1.055,w/n-.05,d*.92,1.85,cream);part(u+w/n*.32,d*.48,1,.032,.08,.27,ink);
   }else for(let j=0;j<5;j++){
    const h=.30+.011*((j+i)%3);
    part(u,0,.157+j*.375+h/2,w/n-.062,d*.84,h,palette[(j*5+i)%8],6);
   }
  }
  break;
 }
 case 'print':{
  const t=Math.round(x+y)%8;
  const h=Math.min(1.45,w*1.17);
  part(0,0,1.62,w,.08,h,walnut,3);
  part(0,.045,1.62,w-.04,.013,h-.044,paper);
  part(0,.054,1.62,w*.81,.008,h*.8,palette[t],8);
  part(w*.33,.06,1.62-h*.5-.104,w*.26,.02,.126,cream);
  break;
 }
 case 'exhibit':case 'art':case 'screen':{
  const screen=type==='screen',rise=type==='exhibit'?1.6:1.85,high=Math.min(1.66,w*.53);
  if(type==='exhibit')part(0,0,.42,w,d,.84,oak,3);
  part(0,0,rise,w,Math.min(.1,d),high,screen?ink:walnut);
  part(0,.052,rise,w-.08,.014,high-.08,screen?ink:paper);
  for(const sign of [-1,1])part(0,.072*sign,rise,w*(screen?.98:.87),.012,high*(screen?.94:.85),screen?ink:palette[Math.floor(x+y)%8],screen?9:8);
  if(screen)part(0,.12,rise-high*.5-.08,w*.72,.16,.106,metal,5);
  break;
 }
 case 'stage':slab(.18,.36,walnut,3);part(0,0,.37,w,d,.02,oak,3);break;
 case 'auditorium':{
  const n=Math.max(1,Math.floor(d/1.04)),m=Math.max(1,Math.floor(w/.78));
  for(let j=0;j<n;j++){
   const v=(.5-(j+.5)/n)*d,h=(j+1)*Math.min(.13,1.27/n);
   part(0,v,h/2,w,d/n,h,walnut);
   for(let i=0;i<m;i++)seat(w*((i+.5)/m-.5),v,0x23435e,1,h);
  }break;
 }
 case 'model':
  slab(.43,.86,oak,3);slab(.9,.08,0xa3ab81);
  part(0,.02*d,.949,w*.255,d*.523,.018,0x6faaa9,5);
  part(0,.027*d,.968,w*.3,.072,.033,paper);
  part(.034*w,.027*d,1.028,.26,.18,.11,white);
  part(.034*w,.027*d,1.1,.332,.273,.039,ink);
  for(let n=0;n<10;n++)for(const e of [-1,1])part(w*(n-4.5)*.094,e*d*.437,1.004,.105,.107,.127,n%2?0x5c8d51:0x829e62,0,n*.63);

  for(const [u,v,b,t] of [[-.33,-.24,.21,.075],[-.19,.05,.09,.38],[-.07,.08,.06,.34],[-.26,.33,.32,.091],[.18,.12,.17,.19],[.36,.12,.085,.21],[.23,-.13,.32,.1],[.17,.34,.135,.08],[.34,.34,.1,.08],[.32,-.34,.22,.08],[.04,-.34,.24,.09]])part(u*w,v*d,1.04,b*w,t*d,.2,cream);
  break;
 default:{
  const counter=['counter','printer','cafe'].includes(type),depth=Math.min(d,counter?1.2:1.06),z=counter?.97:.751;
  part(0,0,z,w,depth,.079,counter?oak:cream,3);
  if(counter){
   part(0,0,z/2-.01,w*.98,depth*.94,z-.04,teal);
   for(let i=0;i<w-.18;i+=.21)part(i-w/2+.1,depth*.47,.48,.086,.018,.82,oak);
  }else for(const e of [-1,1])part(w*e*.43,0,z/2,w>.65?.075:.035,depth*.84,z-.06,metal);
  const n=Math.max(1,Math.floor(w/1.24));
  for(let i=0;i<n;i++){
   const u=w*((i+.5)/n-.5);
   if(type==='printer'){
    part(u,0,1.22,Math.min(.93,w*.92),depth*.86,.44,0xd2dde2);part(u,.012,1.451,Math.min(.84,w*.86),depth*.76,.067,metal);
    part(u,depth*.45,1.23,Math.min(.68,w*.6),.08,.1,ink);continue;
   }
   if(type==='desk'||type==='lab'||counter&&i===0){
    part(u,-.08,z+.19,.052,.052,.34,metal);part(u,-.08,z+.39,.59,.084,.352,ink);
    part(u,-.032,z+.39,.548,.011,.30,0x467984,4);part(u,.143,z+.052,.49,.134,.025,metal);
   }else if(i%2===0&&type!=='table')part(u,0,z+.068,.34,.23,.054,palette[(i+3)%8]);
   if(!counter&&d>1.91)for(const e of [-1,1])seat(u,e*(d*.5-.27),e<0?teal:0xb95f32,-e);
  }
 }
 }
}
// Bake distance falloff once when the floor is first opened. Unlike a solid
// contact mask, this separates actual feet, strip lights, and exterior glazing.
// Keeping it in one texture avoids extra samplers or passes on mobile.
export function field119(g,items,W=512,D=384){
 const data=new Uint8Array(W*D*4),sx=W*g.k/g.w,sy=D*g.k/g.h;
 const distanceX=new Float64Array(W);
 function stamp(ch,x,y,w,d,radius,angle=0,amount=255){
  const co=Math.cos(angle),si=Math.sin(angle),a=w*.5,b=d*.5;
  const dx=Math.abs(co*a)+Math.abs(si*b)+radius,dy=Math.abs(si*a)+Math.abs(co*b)+radius;
  const x0=Math.max(0,Math.floor((x-dx)*sx)),x1=Math.min(W,Math.ceil((x+dx)*sx));
  const y0=Math.max(0,Math.floor((y-dy)*sy)),y1=Math.min(D,Math.ceil((y+dy)*sy));
  const inv=1/(radius*radius);
  // Walls and glazing usually follow the axes. Reuse each squared
  // distance along a whole column or row. Keep the exact texel centres,
  // double precision and byte truncation of the oriented path.
  if(angle===0){
   for(let i=x0;i<x1;i++){
    const px=Math.max(0,Math.abs((i+.5)/sx-x)-a);
    distanceX[i]=px*px;
   }
   for(let j=y0;j<y1;j++){
    const py=Math.max(0,Math.abs((j+.5)/sy-y)-b),dy2=py*py;
    let k=4*(j*W+x0)+ch;
    for(let i=x0;i<x1;i++,k+=4){
     const t=1-(distanceX[i]+dy2)*inv;
     if(t>0)data[k]=Math.max(data[k],amount*t*t*t);
    }
   }
   return;
  }
  for(let j=y0;j<y1;j++){
   const v=(j+.5)/sy-y;
   for(let i=x0;i<x1;i++){
    const u=(i+.5)/sx-x,k=4*(j*W+i)+ch;
    const px=Math.max(0,Math.abs(co*u+si*v)-a),py=Math.max(0,Math.abs(co*v-si*u)-b);
    const t=1-(px*px+py*py)*inv;
    if(t>0)data[k]=Math.max(data[k],amount*t*t*t);
   }
  }
 }
 for(const [x,y,w,d,a] of g.rects)stamp(0,x,y,w,d,1.28,a*Math.PI/180,113);
 for(const [x,y,z,w,d,h,,a,role] of items){
  if(role===4&&z>2.3&&z<g.f.h+.12&&Math.max(w,d)<6)stamp(1,x,y,w,d,3.1,a);
  else if(z-h*.5<.14&&z+h*.5>.12&&role!==1&&w*d<30)stamp(0,x,y,w,d,.54,a);
 }
 if(!g.f.dome)for(const [x,y,u,v,t] of g.edges){
  if(t==='rail'&&!g.f.court&&!g.f.openAtrium)continue;
  const w=Math.abs(x-u),d=Math.abs(y-v);
  stamp(2,(x+u)*.5,(y+v)*.5,w,d,11);
  // Split the incident light by window orientation for the projected bars.
  stamp(3,(x+u)*.5,(y+v)*.5,w,d,6.5,0,w>d?255:110);
 }
 for(const [x,y,u,v,open,out] of g.cells)if(open||out)stamp(2,(x+u)*.5,(y+v)*.5,u-x,v-y,7);
 return data;
}
export function planProgram119(T,uniforms={}){
 return new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment});
}
export function build119(T,cube,s,j){
 const g=s.atlas119.current,items=[],labels=[];
 const box=(x,y,z,w,d,h,color,angle=0,role=0,pitch=0,roll=0)=>{
  if(w>0&&h>0&&d>0)items.push([x,y,z,w,d,h,color,angle,role,pitch,roll]);
 };
 function label(x,y,z,w,pair,angle=0){
  const k=labels.length;labels.push(pair);
  box(x,y,z,w,.086,Math.min(.49,w*.18),ink,angle,16+k);
 }
 structure119(g,box,label);
 const make=(w,h)=>{
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const t=new T.CanvasTexture(c);t.generateMipmaps=false;t.minFilter=T.LinearFilter;
  return [c.getContext('2d'),t];
 };
 const rows=Math.max(1,labels.length),[ctx,atlas]=make(384,56*rows);
 const span=new T.Vector2(g.w/g.k,g.h/g.k);
 const contact=new T.DataTexture(field119(g,items),512,384,T.RGBAFormat);
 contact.minFilter=contact.magFilter=T.LinearFilter;
 contact.needsUpdate=true;
 const observe={value:0};
 let lang='';
 function sync(){
  observe.value=g.f.dome&&s.atlas119.observing?1:0;
  if(lang===j.lang)return;lang=j.lang;
  for(const [i,words] of labels.entries()){
   const text=words[lang==='zh'?0:1]||words[0];
   ctx.fillStyle='#12394b';ctx.fillRect(0,56*i,384,56);
   ctx.fillStyle='#73dacc';ctx.fillRect(4,56*i+4,4,48);
   ctx.font='600 28px system-ui,sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(text,194,i*56+28,354);
  }
  atlas.needsUpdate=true;
 }
 sync();
 const uniforms={observe,night:{value:0},stars:{value:0},cut:{value:0},player:{value:new T.Vector2()},level:{value:g.level},span:{value:span},rows:{value:rows},atlas:{value:atlas},contact:{value:contact}};
 const mat=planProgram119(T,uniforms);
 const mesh=new T.InstancedMesh(cube,mat,items.length),m=new T.Matrix4(),color=new T.Color();
 for(let i=0;i<items.length;i++){
  const [x,y,z,w,d,h,rgb,a,role,pitch,roll]=items[i],c=Math.cos(a),sn=Math.sin(a);
  const u=Math.cos(pitch),v=Math.sin(pitch);
  const r=Math.cos(roll),t=Math.sin(roll);
  m.set(c*u*w,(-c*v*r-sn*t)*h,(c*v*t-sn*r)*d,x,
    v*w,u*r*h,-u*t*d,z,
    sn*u*w,(-sn*v*r+c*t)*h,(sn*v*t+c*r)*d,y,0,0,0,1);
  mesh.setMatrixAt(i,m);
  color.setHex(rgb).convertLinearToSRGB();color.r+=2*role;
  mesh.setColorAt(i,color);
 }
 mesh.name=g.b.code+' · '+(1+g.level)+'F';
 mesh.userData.sync=sync;
 mesh.userData.roomBytes=8*(384*56*rows+512*384)+76*items.length;
 mat.addEventListener('dispose',()=>{for(const t of [atlas,contact]){t.dispose();if(t.isDataTexture)t.image.data=null;else t.image.width=t.image.height=1;}});
 return mesh;
}
