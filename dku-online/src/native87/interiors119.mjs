// Only the active floor is uploaded. The opaque structure and tightly grouped
// furnishings share one instanced box mesh, compatible with drawRoom118.
import {details120} from './details120.mjs';
import {inPlan} from './footprint119.mjs';
import {jambs122,threshold122} from './windows122.mjs';
import {guard122,stairMesh122,trimSlab122} from './stairs122.mjs';
const vertex=`
varying vec3 col,normalW,P,local;
flat varying vec3 extent;
flat varying float role;
void main(){
 role=floor(instanceColor.r*.5);
 col=instanceColor-vec3(role*2.,0.,0.);
 local=position;P=(instanceMatrix*vec4(position,1.)).xyz;
 extent=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 normalW=normalize(mat3(instanceMatrix)*normal);
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const fragment=`
varying vec3 col,normalW,P,local;
flat varying vec3 extent;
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
   if(observe<.5)discard;
   vec3 d=-V;
   float h=max(d.y,0.);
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
   vec3 sky=mix(vec3(.023,.046,.076),ink,smoothstep(-.12,.09,d.y));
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
   vec2 tile=P.xz*vec2(.94,1.24);
   float seams=grid(tile)*(1.-smoothstep(.12,.56,length(fwidth(tile))));
   vec3 R=reflect(-V,N);
   vec2 lf=P.xz+R.xz*clamp((3.92-P.y)/max(R.y,.13),.5,14.);
   vec2 strips=abs(fract((lf-vec2(1.75,2.))/vec2(3.8,4.8)+.5)-.5);
   float sheen=(1.-smoothstep(.02,.123,strips.x))*(1.-smoothstep(.24,.42,strips.y));
   c+=vec3(.081,.074,.068)*sheen*lamp*(1.-ao)*smoothstep(.09,.47,R.y);
   float speckle=.018*wave(78.*P.x+2.1*sin(P.z*39.))*wave(P.z*64.);
   float tint=noise1(dot(floor(tile),vec2(7.,57.)));
   c*=.826-.116*seams+.051*tint+.033*bounce+speckle;
   float shadow=texture2D(contact,(P.xz-vec2(.37,.24))/span).r*inside;
   c*=1.-.422*ao-.165*shadow;
   c+=.029*glare*(1.-seams);
   c+=vec3(.26,.216,.139)*sun*(1.-ao);
   c+=vec3(.075,.09,.105)*glare*(.45+.55*bounce)*(1.-ao);
   c+=vec3(.09,.085,.077)*lamp*glare;
 }else if(role==2.){
   c*=.91+.085*smoothstep(0.,1.,P.y)+.045*bounce;
   c*=1.-.21*clamp(1.-P.y*2.,0.,1.);
 }else if(role==3.){
   float along=local.x*extent.x;
   float across=mix(local.z*extent.z,local.y*extent.y,step(abs(N.y),.75));
   if(extent.y>extent.x*1.3&&abs(N.y)<.75){along=P.y;across=P.x+.85*P.z;}
   float drift=sin(2.5*along+sin(11.*across))+sin(1.7*along+14.*across)*.41;
   float grain=wave(128.*across+3.7*drift)*wave(64.*across+drift);
   c*=.976+.079*grain+.041*wave(49.*across+2.6*drift)-.044*grid(vec2(along*.42,across*5.));
   c+=.035*glare;
 }else if(role==5.){
   vec3 R=reflect(-V,N);
   float highlight=pow(max(.0,dot(R,normalize(vec3(-.46,.85,.21)))),12.);
   c=mix(c,vec3(.87,.95,1.),glare*.38)+.215*highlight+.077*pow(abs(R.y),5.);
   c+=.014*wave(318.*(P.y+.09*P.x+.12*P.z));
 }else if(role==14.){
   // Three original package prints per facing. Filter vertical seams with
   // derivatives so distant shelves read as broad colour groups.
   float u=(local.x+.5)*3.,v=local.y+.5;
   float a=fract(u),px=max(.006,fwidth(u));
   float r=length((vec2(a,v)-vec2(.5,.51))*vec2(.76,1.));
   vec3 dye=mix(col*.83,col*1.04,step(.12,v));
   dye=mix(dye,vec3(.95,.89,.71),.93*(1.-smoothstep(.156,.185,r)));
   dye=mix(dye,col*.65,step(r,.085));
   if(v>.77&&v<.82||v>.168&&v<.205||v>.89)dye=mix(dye,vec3(1.,.99,.94),.7);
   if(abs(N.y)>.7)dye=col*1.04;
   float ridge=smoothstep(.015,.112,min(a,1.-a));
   c=mix(dye*(.65+.35*ridge),col*.874,smoothstep(.17,.65,px));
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
   float v=local.y+.5,u=(extent.x<extent.z?local.z:local.x)+.5;
   c=mix(vec3(.033,.112,.199),vec3(.16,.43,.52),u*v);
   c+=vec3(.07,.20,.22)*smoothstep(.41,.47,.48-length((vec2(u,v)-vec2(.74,.68))*vec2(1.,.6)));
   if(u>.085&&u<.435&&v>.46&&v<.55)c=vec3(.86,.92,.92);
   if(u>.085&&u<.316&&v>.38&&v<.40)c=vec3(.69,.85,.85);
   if(u>.085&&u<.147&&v>.24&&v<.26)c=vec3(.96,.67,.37);
   if(extent.z<.018&&extent.x>1.){
    // Kiosk: a raised masthead above four touch targets.
    if(v>.76)c=mix(vec3(.096,.44,.48),vec3(.12,.53,.53),u);
    if(u>.093&&u<.627&&v>.82&&v<.87)c=vec3(.91,.94,.93);
    if(v>.093&&v<.684&&u>.088&&u<.912){
     vec2 q=vec2(u-.088,v-.093)/vec2(.412,.296),f=fract(q);
     if(max(abs(f.x-.5),abs(f.y-.5))<.445){
      c=vec3(.80,.86,.86);
      vec2 off=(f-vec2(.254,.515))*vec2(1.52,1.);
      if(length(off)<.212)c=q.x<1.?vec3(.29,.55,.55):vec3(.84,.55,.34);
      if(f.x>.46&&f.x<.81&&abs(f.y-.54)<.053)c=vec3(.12,.26,.34);
      if(f.x>.46&&f.x<.594&&abs(f.y-.39)<.021)c=vec3(.18,.45,.48);
     }
    }
   }else if(extent.z<.018&&col.r>.6){
    // Notes and editor variants for desks in a row.
    c=mix(vec3(.091,.142,.191),vec3(.15,.245,.29),step(u,.231));
    float r=v*11.,a=floor(r),s=noise1(a);
    if(u<.21&&u>.04&&fract(r)>.31&&fract(r)<.64)c=vec3(.38,.55,.58);
    if(abs(fract(r)-.49)<.132&&u>.281+.086*step(.44,s)&&u<.588+.251*s)
     c=mix(vec3(.91,.68,.385),vec3(.695,.897,.907),s);
    if(v>.904)c=vec3(.265,.435,.48);
   }else if(extent.z<.018&&col.g>.74){
    c=mix(vec3(.88,.78,.63),vec3(.384,.64,.72),v);
    if(length((vec2(u,v)-vec2(.68,.68))*vec2(1.827,1.))<.125)c=vec3(.98,.951,.82);
    for(int i=0;i<3;i++){
     float t=float(i);
     if(v<.446-t*.135+.079*sin(9.*u-t)+.048*sin(17.*u+t))c=vec3(.31,.53,.59)-vec3(.093,.094,.074)*t;
    }
   }else if(extent.z<.018&&extent.x>.255){
    // A small dashboard with a graph, two rows and a status strip.
    if(v>.895)c=vec3(.13,.46,.49);
    if(u>.54&&u<.935&&v>.19&&v<.75){
     vec2 q=vec2(u-.54,v-.19)/vec2(.395,.56);
     c=vec3(.67,.835,.855);
     float t=floor(q.x*7.);
     if(abs(fract(q.x*7.)-.5)<.31&&q.y>.12&&q.y<.27+.61*noise1(t))c=mix(vec3(.10,.28,.39),vec3(.06,.55,.58),t/6.);
    }
   }
 }else if(role==10.){
   vec2 t=P.xz*1.45;
   c=col*(.94+.06*noise1(dot(floor(t),vec2(1.,47.)))+.035*wave(189.*t.x)*wave(145.*t.y)-.04*grid(t));
   c*=1.-.28*ao;
 }else if(role==11.){
   float ripple=wave(12.*P.z+.43*P.x+2.23*sin(.69*P.x))+wave(19.*P.z-1.4*P.x);
   c=mix(col,vec3(.78,.88,.94),glare*.68+.081*ripple);
 }else if(N.y<-.8&&P.y>2.6){
   c*=1.05-.068*grid(P.xz*vec2(.833,1.66))+.068*bounce;
   c+=vec3(.102,.098,.085)*lamp;
 }else{
   c*=.98+.04*bounce;
 }
 // A narrow softened arris makes structural reveals, chair legs and
 // counter edges legible without tessellating thousands of tiny bevels.
 if(role!=1.&&role!=7.&&role!=10.&&role!=11.){
   vec3 rim=(.5-abs(local))*extent;
   float e=max(min(rim.x,rim.y),min(max(rim.x,rim.y),rim.z));
   float pixel=max(.001,length(fwidth(P)));
   float edge=(1.-smoothstep(.001,.008+pixel*.46,e))/(1.+116.*pixel);
   c+=vec3(1.,.98,.93)*edge*(role==5.?.39:.179);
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
    // The central rib terminates on the outer lintel, above the exit.
    const h=a=>4.016-1.504*(1-Math.cos(a*Math.PI/7))+
      (y===6?.564*Math.max(0,1-Math.min(x+a,21-x-a)/1.27):0);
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
 // The actual far shore is shared by the active floor's window view.
}
// Fixed public fittings. Leave the closed parts of the service buildings
// closed, and use the original wall lines and furniture footprints.
function serviceHall122(g,box){
 const east=g.b.code==='SVB I',x=east?44:34,y=28;
 const trim=east?0x255b60:0x314d73,seat=east?0x53827e:0x4a6684;
 const H=g.f.h;
 // Each wall is divided by its own survey span. The print sits between
 // the skirting and the soffit, with a grazing strip under the top rail.
 for(const [a,b,c,d] of g.f.walls){
  const len=Math.hypot(c-a,d-b),r=Math.atan2(d-b,c-a);
  const edge=(a===c&&a===29)?-1:1,cos=Math.cos(r),sin=Math.sin(r);
  const put=(u,v,z,w,t,h,color,role=0)=>box(a+u*cos-v*sin*edge,b+u*sin+v*cos*edge,z,w,t,h,color,r,role);
  const count=Math.max(1,Math.round(len/(east?8.22:6.46))),s=len/count;
  for(let i=0;i<count;i++){
   const mid=s*(i+.5);
   put(mid,.085,.546,s-.018,.024,.712,trim);
   put(mid,.097,.92,s-.04,.036,.039,oak,3);
   put(mid,.09,3.178,s-.02,.035,.305,oak,3);
   put(mid,.123,3.026,s-.159,.025,.022,0xfff0ca,4);
   for(const sign of [-1,1]){
    put(mid+sign*(s/2-.113),.101,1.831,.212,.049,3.317,oak,3);
    put(mid+sign*(s/2-.207),.13,1.83,.013,.014,3.29,metal,5);
   }
   if(i%2===0){
    const w=s*.274;
    for(let p=-1;p<=1;p++){
     const u=mid+p*(w+.074),h=1.43+.17*(1-Math.abs(p));
     put(u,.092,1.922,w,.037,h,ink,5);
     put(u,.12,1.922,w-.098,.021,h-.092,paper,8);
    }
   }else{
    put(mid,.091,1.924,s*.754,.035,1.818,trim,3);
    for(let m=-6;m<=6;m++){
     const t=(m+6)/13;
     put(mid+s*m*.052,.12,1.91,s*.039,.023,.46+Math.sin(2.72*t+.12)*1.19,
      [0xb8caca,0xc09568,white,0x92a9ac][(m+6)%4]);
    }
   }
  }
 }
 // Three service bays. A framed opening keeps the text readable from
 // the staff side, without drawing a second sign on the same plane.
 for(const q of [-1,1]){
  box(x,y,2.94+q*.257,7.938,.311,.119,ink);
  box(x+q*3.791,y,2.94,.348,.31,.426,ink);
  box(x+q*1.26,y,2.94,.348,.31,.426,ink);
  box(x+q*3.324,y,(H+3.25)*.5,.059,.077,H-3.25,metal,0,5);
  box(x+q*3.324,y,H-.04,.226,.222,.08,ink);
  box(x+q*1.31,y-.024,1.21,.029,.774,.407,metal,0,5);
  box(x+q*1.31,y-.02,1.418,.037,.781,.018,0xc0c8ca,0,5);
 }
 box(x,y,2.613,7.846,.187,.032,0xffedce,0,4);
 for(let i=-1;i<=1;i++){
  const u=x+i*2.52;
  box(u,y+.407,1.021,1.13,.169,.024,trim,0,10);
  box(u+.788,y+.196,1.049,.244,.316,.078,ink);
  box(u+.788,y+.196,1.09,.212,.281,.009,0x6ca6aa,0,4);
  box(u-.692,y,1.04,.324,.359,.053,0xad8661,0,3);
  for(let j=0;j<3;j++)box(u-.692+.012*j,y+.056-j*.039,1.089+.038*j,
    .283,.286,.044,[paper,trim,cream][j],-.02*j);
 }
 // Waiting bench. Keep the entire padded return inside the existing
 // five-metre bench and cast its contact shadow onto a woven island.
 const a=x-8,b=36;
 box(a,b,.009,6.31,2.976,.016,0x626d77,0,10);
 for(const q of [-1,1]){
  box(a+q*3.072,b,.021,.044,2.885,.012,0xd3b990,0,10);
  box(a,b+q*1.42,.021,6.114,.054,.012,0xd3b990,0,10);
  box(a+q*2.46,b,.593,.055,.731,.185,metal,0,5);
  box(a+q*2.46,b,.711,.084,.759,.056,oak,0,3);
 }
 for(let i=-2;i<=2;i++){
  box(a+i,b-.031,.533,.922,.798,.064,seat);
  box(a+i,b-.373,.778,.935,.134,.448,seat);
  box(a+i,b-.373,1.01,.942,.15,.037,oak,0,3);
 }
 // An acoustic canopy and narrow linear light over each seating run.
 box(a,b,H-.281,5.332,1.911,.128,trim);
 for(const dx of [-2,2])for(const dy of [-.65,.65])box(a+dx,b+dy,H-.124,.04,.04,.248,metal,0,5);
 for(let j=-8;j<=8;j++)box(a+j*.307,b,H-.406,.126,1.84,.15,oak,0,3);
 box(a,b,H-.491,5.281,.125,.034,0xfff2d8,0,4);
}
// The office and seminar wings use pairs of co-linear partitions with
// a 2.52 m opening. Recess both metal liners into those two wall ends.
// The transom sits above the clear path, in the camera's header sweep.
const doorSurveys122=new WeakMap();
function doorSurvey122(g){
 const {f}=g;
 if(!['AB','ADB','WDR','CC'].includes(g.b?.code))return [];
 if(doorSurveys122.has(f))return doorSurveys122.get(f);
 const apertures=[];

 for(let i=1;i<f.walls.length;i++){
  const [x,y,a,b,t]=f.walls[i-1],[c,d,u,v,next]=f.walls[i];
  if(t!==next||Math.abs(Math.hypot(c-a,d-b)-2.52)>.001)continue;
  if(!(x===a&&a===c&&c===u&&d>b||y===b&&b===d&&d===v&&c>a))continue;
  // The blue rooms and numbered classrooms have their own framed
  // headers and paired plaques. Leave their measured finishes in place.
  const cx=(a+c)*.5,cy=(b+d)*.5;
  if(f.signs?.some(([px,py])=>Math.abs(px-cx)<.10&&Math.abs(py-cy)<.24))continue;
  apertures.push({x:cx,y:cy,angle:Math.atan2(d-b,c-a),glass:t==='glass',
   top:Math.max(3.49,f.h-.713),returns:Math.min(Math.hypot(a-x,b-y),Math.hypot(u-c,v-d))});
 }
 doorSurveys122.set(f,apertures);
 return apertures;
}
function doorLiners122(g,box){
 const {f,b,level}=g,H=f.h;
 const tone=b.code==='WDR'?0x205f63:b.code==='ADB'?0x714f39:b.code==='AB'?0x2b506d:0x704b38;
 for(const {x,y,angle:r,top,glass,returns} of doorSurvey122(g)){
  const co=Math.cos(r),si=Math.sin(r);
  const put=(p,q,z,w,l,h,color,role=0)=>box(x+p*co-q*si,y+p*si+q*co,z,w,l,h,color,r,role);
  put(0,0,(top+H)*.5,2.527,.164,H-top,tone,3);
  put(0,0,top-.041,2.809,.255,.095,metal,5);
  put(0,0,top-.099,2.391,.112,.022,0xfff2d9,4);
  for(const side of [-1,1]){
   const e=side*1.335;
   put(e,0,top/2,.146,.215,top,metal,5);
   put(e,0,.106,.149,.234,.205,ink,5);
   put(e,0,top-.58,.151,.228,.664,tone);
   for(const n of [-1,1]){
    put(e,n*.111,1.696,.095,.018,2.941,0xabb5b9,5);
    for(let j=0;j<=level;j++)put(e,n*.13,top-.358-j*.092,.098,.014,.032,0xffedbe,4);
    if(!glass)continue;
    const grip=side*1.594;
    put(grip,n*.096,1.126,.043,.045,.59,0x415463,5);
    for(const z of [.861,1.391])put(grip,n*.05,z,.061,.104,.063,0x99afb7,5);
   }
   if(glass&&returns>1.3){
    put(side*1.97,0,2.664,1.139,.093,.074,metal,5);
    put(side*2.487,0,1.532,.054,.087,2.269,0xb2c0c4,5);
   }
  }
 }
}
function floorIndicator122(box,x,y,n){
 // Three closed sides, framed returns and a seven-segment floor number.
 // Keep it on the lift fascia, clear of the separate bilingual header.
 box(x,y-.74,2.382,.455,.071,.185,ink);
 const on=['bc','abged','abgcd','fgbc'][n]||'';
 for(const [i,key] of [...'abcdefg'].entries()){
  const [u,v]=[[0,1],[1,.5],[1,-.5],[0,-1],[-1,-.5],[-1,.5],[0,0]][i];
  box(x+u*.036,y-.698,2.382+v*.064,u?.013:.06,.013,u?.051:.011,on.includes(key)?0xffce8e:0x41565d,0,on.includes(key)?4:5);
 }
 for(const side of [-1,1]){
  box(x+side*1.148,y-1.666,1.282,.114,1.777,2.56,0x909d9e,0,5);
  box(x+side*.976,y-.785,1.172,.051,.127,2.344,0xd9d9d2,0,5);
  box(x+side*1.032,y-.709,1.2,.042,.021,.04,0xc9dedb,0,5);
  box(x+side*.877,y-.756,1.143,.04,.055,2.282,0x506575,0,5);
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
   serviceHall122(g,box);
   for(let j=-1;j<2;j++)label(cx+j*2.52,y,2.94,2.17,['服务窗口 0'+(j+2),'Service 0'+(j+2)]);
  }
 }
}
// Hang each panel from its own long axis. A navigation pin can be well
// inside a store, so a surveyed opening takes precedence. Else score sight
// lines from both sides and avoid wall penetrations at the ends of the plate.
export function signLayout119(g,i){
 const {f}=g,H=f.h||4.3,portal=f.portal?.poi===i?f.portal:null;
 if(portal)return {...portal,z:2.94};
 if(f.headerPositions?.[i]){
  const [x,y,angle,width]=f.headerPositions[i];return {x,y,angle,width,z:3.04};
 }
 const [x,y]=g.poi[i];
 // A room pin is the target of the walking route, inside the room. A
 // doorway plate belongs in the centre of the opening, parallel to it.
 for(const h of doorSurvey122(g)){
  const dx=x-h.x,dy=y-h.y;
  if(Math.abs(h.angle?dy:dx)<.075&&Math.abs(Math.abs(h.angle?dx:dy)-1.55)<.236)
   return {x:h.x,y:h.y,z:2.969,width:2.247,angle:h.angle,lintel:h.top-.09};
 }
 let best=null;
 for(const angle of [0,Math.PI/2]){
  const u=Math.cos(angle),v=Math.sin(angle);
  let length=1.72,score=0;
  for(const s of [-1,1]){
   for(let d=.45;d<=1.73;d+=.21){
    const a=x+u*s*d,b=y+v*s*d;
    if(!inPlan(f,a,b)||f.walls?.some(([x0,y0,x1,y1])=>{
     const m=x1-x0,n=y1-y0,r=Math.max(0,Math.min(1,((a-x0)*m+(b-y0)*n)/(m*m+n*n||1)));
     return (a-x0-r*m)**2+(b-y0-r*n)**2<.032;
    })){length=Math.min(length,d-.14);break;}
   }
   for(let d=.7;d<=7;d+=.7){
    if(!g.test((x-s*d*v)*g.k,(y+s*d*u)*g.k))break;
    score+=1;
   }
  }
  score+=length*5;
  if(!best||score>best.score)best={x,y,z:Math.min(3.04,H-.53),width:Math.max(1.12,2*length),angle,score};
 }
 return best;
}
export function structure119(g,box,label,pane=()=>{}){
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
   trimSlab122([a,z,c,d],below?g.cuts:[],(x,y,w,l)=>box(x,y,-.09,w,l,.18,terrace?0xb6ada1:warm?0xe2cfad:books?0xd3d6d6:0xe5e4df,0,1));
   if(!terrace&&!open)trimSlab122([a,z,c,d],above?g.cuts:[],(x,y,w,l)=>box(x,y,H+.09,w,l,.18,paper));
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
  const edges=jambs122(g).flatMap(([x,y,u,v,t])=>t==='rail'?guard122(g,x,y,u,v).map(q=>[...q,t]):[[x,y,u,v,t]]);
  for(const [a,z,c,d,role] of edges){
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
   pane(a,z,c,d,.29,H-.55);
   line(a,z,c,d,.14,.22,.28,0xb4bdba);
   line(a,z,c,d,.294,.246,.043,metal,5);
   line(a,z,c,d,.044,.255,.079,0x49545a,5);
   line(a,z,c,d,H-.27,.26,.54,warm?oak:paper,warm?3:2);
   line(a,z,c,d,H-.537,.321,.036,0x566770,5);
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
   if(g.cuts.some(([a,b,c,d])=>x>=a-.32&&x<=c+.32&&y>=b-1.53&&y<=d+1.53))continue;
   if(!inPlan(f,x,y)||off(x,y)||well(x,y)||!inPlan(f,x,y-1.44)||!inPlan(f,x,y+1.44))continue;
   // Fit the full mounting rail, including the oak side returns, to
   // the solid ceiling. A centre-only test left the ends projecting
   // into the open well above the library's return landing.
   let start=y-1.465,end=y+1.465;
   for(const [a,b,c,d] of above?.voids||[]){
    if(x<a-.31||x>c+.31)continue;
    if(y<=b)end=Math.min(end,b-.105);
    else if(y>=d)start=Math.max(start,d+.105);
    else end=start;
   }
   const v=(start+end)*.5,length=end-start;
   if(length<.48)continue;
   box(x,v,H-.089,.16,length-.07,.166,warm?oak:metal);
   box(x,v,H-.18,.127,length-.19,.035,0xfff9de,0,4);
   if(warm||books)for(const j of [-1,1])box(x+j*.24,v,H-.1,.042,length,.2,oak);
  }
  // Clear edges see the real streamed campus. No synthetic skyline.
  finish(g,box,label);
  doorLiners122(g,box);
 }else dome(box);
 for(const [a,z,c,d,type] of f.walls||[]){
  const len=Math.hypot(c-a,d-z),window=type==='glass';
  if(window){
   pane(a,z,c,d,.45,H-.98);
   line(a,z,c,d,.225,.16,.45,0x9caaac,5);line(a,z,c,d,1.1,.082,.049,glass,5);
   line(a,z,c,d,.459,.213,.042,metal,5);line(a,z,c,d,.056,.215,.112,metal,5);
   line(a,z,c,d,H-.49,.16,.98,cream,2);
   line(a,z,c,d,H-.971,.209,.066,ink,5);
   line(a,z,c,d,H-1.081,.11,.03,metal,5);
   const n=Math.ceil(len/2);
   for(let j=0;j<=n;j++)box(a+(c-a)*j/n,z+(d-z)*j/n,H*.5,.067,.067,H,metal);
  }else{
   line(a,z,c,d,H*.5,.145,H,lab?0xe6e8e5:paper,2);
   line(a,z,c,d,.08,.178,.16,metal,5);line(a,z,c,d,H-.38,.18,.56,warm?oak:cream,3);
   line(a,z,c,d,.169,.193,.018,0xb0babd,5);
   line(a,z,c,d,H-.094,.235,.062,0x626565,5);
   for(const [x,y] of [[a,z],[c,d]])box(x,y,1.38,.179,.18,2.76,oak,0,3);
  }
 }
 for(const r of f.extra||[]){
  const [x,y,z,w,d]=r;
  if(b.code==='AB'&&above&&z>H-.5&&!r[7]&&d>4.5){
   trimSlab122([x-w/2,y-d/2,x+w/2,y+d/2],g.cuts,(a,b,t,u)=>box(a,b,z,t,u,...r.slice(5)));
  }else box(...r);
 }
 details120(g,box);
 for(const sign of f.signs||[])label(...sign);
 for(const [i,v] of (f.props||[]).entries())if(!f.customProps?.includes(i)&&!((hall||b.code==='AB')&&!level&&(v[0]==='auditorium'||hall&&i===0)))fixture(box,H,teal,v,b.code);
 for(const [x,,z] of g.seats)fixture(box,H,teal,['seat',x,z,.61,.54]);
 stairMesh122(g,box,label,pane);
 for(const [i,[x,y,type]] of g.cores.entries()){
  if(type==='stair')continue;

  if(!f.customCores?.includes(i)){
   box(x,y-2.36,H*.5,2.4,.16,H,metal);
   box(x,y-1.64,H/2,2.4,1.58,H,teal);
   for(const e of [-1,1]){
    box(x+e*.453,y-.824,1.175,.89,.06,2.35,0xbfc7c6,0,5);
    box(x+e*.931,y-.802,1.19,.049,.093,2.38,metal,0,5);
   }
   box(x,y-.81,2.38,1.89,.091,.065,metal,0,5);
   box(x+1.035,y-.776,1.23,.102,.09,.33,ink);
   box(x+1.035,y-.723,1.27,.06,.025,.08,0xffd99a,0,4);
   floorIndicator122(box,x,y,level);
  }
  const top=Math.min(2.83,H-.44)+2.39*.09;
  for(const e of [-1,1])box(x+e*.99,y-.65,(H+top)/2,.037,.038,H-top,metal);
  label(x,y-.65,Math.min(2.83,H-.44),2.39,['电梯','Lift']);
 }
 for(const [i,[x,y]] of g.entries.entries()){
  const d=g.doors?.[i];if(!d||f.dome)continue;
  const opening=threshold122(g,i),angle=d.dx?Math.PI/2:0,u=opening?.x??x+d.dx*.76,v=opening?.z??y+d.dy*.76;
  if(opening){
   const cap=H-.54;
   pane(u-1.187*d.dy,v-1.187*d.dx,u+1.187*d.dy,v+1.187*d.dx,2.865,cap);
   box(u,v,H-.268,2.496,.271,.54,warm?oak:paper,angle,warm?3:2);
   box(u,v,cap,2.51,.318,.038,metal,angle,5);
   for(const m of [-1,1])
    box(u+1.207*m*d.dy,v+1.207*m*d.dx,H*.5,.078,.26,H,metal,angle,5);
  }
  label(u,v,2.616,2.02,['出口','Exit'],angle);
  for(const m of [-1,1])
   box(u+d.dy*m*1.073,v+d.dx*m*1.073,2.616,.123,.11,.364,teal,angle);
  for(const sign of [-1,1])box(u+1.18*sign*d.dy,v+1.18*sign*d.dx,1.2,.13,.13,2.4,ink);
  box(u,v,.015,2.31,.24,.024,teal,angle);
  box(u,v,2.38,2.44,.254,.108,teal,angle);
  box(u,v,2.316,2.29,.121,.025,0xe7fff1,angle,4);
  box(u,v,2.833,2.494,.201,.068,metal,angle,5);
  for(const m of [-1,1]){
   const a=u+1.184*m*d.dy,c=v+1.184*m*d.dx;
   box(a,c,1.196,.086,.227,2.392,0xa3b0b3,angle,5);
   box(a,c,.093,.184,.287,.186,metal,angle,5);
   box(a,c,(H+2.82)*.5,.052,.069,H-2.82,metal,angle,5);
  }
  pane(u-1.106*d.dy,v-1.106*d.dx,u+1.106*d.dy,v+1.106*d.dx,.187,2.23);
  for(const sign of [-1,1]){
   const X=u+d.dy*sign*.59,Y=v+d.dx*sign*.59;
   for(const height of [.19,1.03,2.22])box(X,Y,height,1.18,.069,height===1.03?.096:.042,height===1.03?glass:metal,angle,5);
   box(u+.135*sign*d.dy,v+.135*sign*d.dx,1.16,.045,.105,.41,metal,angle);
  }
 }
 for(const [i,[,,cn,en]] of g.poi.entries()){
  if(i>30||f.dome||f.omitSigns?.includes(i))continue;
  const {x,y,z,width:w,angle:a,lintel}=signLayout119(g,i);
  const shop=f.portal?.poi===i,u=Math.cos(a),v=Math.sin(a),half=Math.min(.245,.09*w);
  const mount=(p,q,r,l,d,h,c,role=5)=>box(x+u*p-v*q,y+v*p+u*q,r,l,d,h,c,a,role);
  label(x,y,z,w,[cn,en],a,shop?'retail':'');
  const base=z+half,t=lintel??(well(x,y)?cap:H);
  if(!off(x,y)){
   mount(0,0,base+.018,w+.038,.119,.036,metal);
   for(const m of [-1,1]){
    const k=m*w*.35;
    mount(k,0,(t+base)*.5,shop?.041:.027,.035,t-base,ink);
    mount(k,0,t-.024,.148,.132,.048,metal);
    mount(k,0,base+.048,.088,.087,.065,metal);
   }
  }else for(const m of [-1,1])mount(m*(w*.5+.02),0,base*.5,.055,.052,base,metal);
  if(shop){
   const accent=f.portal.gift?0x286da0:0x00796a;
   for(const m of [-1,1]){
    mount(m*(w*.5+.019),0,z,.038,.124,2*half+.067,metal);
    mount(m*1.813,.34,1.68,.149,.247,3.36,ink);
    mount(m*1.778,.197,1.681,.083,.045,3.362,0xb6c8cc);
    mount(m*1.747,.345,1.119,.049,.257,2.238,accent);
    mount(m*1.80,.34,.096,.198,.31,.192,metal);
   }
   mount(0,0,z-half-.024,w+.071,.123,.048,accent);
   mount(0,0,z-half-.052,w-.09,.085,.016,0xd8fff4,4);
   mount(0,.34,3.372,3.76,.268,.128,ink);
   mount(0,.34,3.309,3.46,.159,.023,0xffefd7,4);
   mount(0,.325,.008,3.48,.32,.014,0x60767e);
   mount(0,.97,.011,3.25,1,.018,0x325454,10);
  }
 }
 if(g.bridge){
  const [x,y]=g.bridge;
  label(x,y,2.807,2.52,['三层连桥  ·  换楼','Skybridge · Cross'],Math.PI/2);
  for(const side of [-1,1])box(x,y+.88*side,(H+3.0338)*.5,.038,.038,H-3.0338,metal,0,5);
 }
}
// Five-metre open clamshell. The telescope is assembled from oblique
// polygonal collars sharing an optical axis, including the rear camera.
function dome(box){
 const x=2.5,y=2.5,dark=0x202c3b,blue=0x263e73;
 // Circular service deck, inset rollers and two clear walk-through gates.
 for(let i=0;i<48;i++){
  const dz=(i-23.5)*.104;
  box(x,y+dz,-.055,2*Math.sqrt(2.5**2-dz**2),.104,.11,0x89898a,0,10);
 }
 for(const sign of [-1,1]){
  const z=y+sign*2.338;
  box(x,z,.012,1.62,.268,.024,0x89979e,0,5);
  for(const t of [-1,1]){
   box(x,z+t*.091,.026,1.56,.016,.006,dark);
   box(x+t*.789,z,1.038,.075,.148,2.076,metal,0,5);
   box(x+t*.785,z-sign*.081,1.42,.078,.018,.193,0xf14e3d,0,4);
   box(x+t*.799,z,.103,.12,.171,.193,dark);
  }
  box(x,z,2.102,1.662,.147,.076,metal,0,5);
  box(x,z-sign*.055,2.059,1.413,.032,.012,0xdb5643,0,4);
 }
 // The procedural sky is reserved for the independent star preview.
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
   rim(2.32,.049,.163,.322,.071,metal,5);
   if(i%2===0){
    rim(2.359,.69,.056,.043,1.08,0x52606c,5);
    for(const h of [.29,1.12])rim(2.326,h,.026,.044,.044,0xc1d0d2,5);
   }
  }
  if(s<-.005){
   if(door)continue;
   const t=(i-24)/24;
   rim(2.57,1.024,.094,.356,1.47-.3*Math.sin(t*Math.PI),0x9e9ea0,13,.215);
   rim(2.422,1.78-.154*Math.sin(t*Math.PI),.139,.359,.076,dark);
  }else{
   for(let j=door?2:0;j<12;j++){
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
function fixture(box,H,teal,[type,x,y,w,d,angle=0],code=''){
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
  slab(.064,.128,metal,5);slab(.13,.023,0x90a6a8,5);
  part(0,.04,.516,w*.87,.71,.78,ink);
  part(0,.14,1.58,w*.93,.2,1.45,ink);
  for(const e of [-1,1]){
   part(e*w*.452,.13,1.58,.033,.223,1.425,metal,5);
   part(e*w*.378,.402,.532,.032,.014,.692,0x438d8b);
   for(let i=0;i<5;i++)part(e*w*.29,.034,1.285+i*.037,w*.175,.015,.015,metal);
  }
  part(0,.029,2.207,w*.83,.048,.024,0x66dcca,4);
  part(0,.253,1.58,w*.875,.032,1.35,0x729499,5);
  part(0,.274,1.646,w*.85,.012,1.132,0x90c9dd,9);
  part(-.026,.281,2.251,.131,.024,.026,0x0f2234);
  part(0,.293,2.252,.019,.009,.015,0x95fbbe,4);
  part(0,.357,1.03,1.028,.26,.052,paper);
  part(-.154,.411,1.067,.381,.08,.029,0x80eabb,4);
  part(.325,.372,1.094,.172,.196,.075,metal,5);
  part(.325,.391,1.134,.121,.094,.01,ink);
  for(let i=0;i<3;i++)part(.301+.024*i,.385,1.14,.012,.024+.015*i,.006,0x8dedd7,4);
  part(0,.40,.648,.455,.054,.12,metal,5);
  part(0,.428,.656,.367,.012,.03,0x0b1e28);
  part(.24,.421,.65,.026,.034,.026,0x94efcc,4);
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
  part(0,0,.206,w*.96,d*.904,.27,type==='bench'?walnut:tone,3);
  for(const side of [-1,1])part(side*w*.41,0,.066,.079,d*.77,.132,metal,5);
  if(type!=='bench'){
   part(0,-d*.42,.65,w,.13,.65,tone);
   for(const side of [-1,1])part(side*(w/2-.05),0,.49,.092,d,.417,tone);
  }
  for(let i=0,n=Math.ceil(w/1.18);i<n;i++){
   const u=w*((i+.5)/n-.5);
   part(u,0,.421,w/n-.021,d,.16,tone,type==='bench'?3:0);
   if(type!=='bench')part(u,-d*.303,.706,w/n-.041,.128,.398,tone);
   else part(u,d*.432,.497,w/n-.056,d*.125,.019,0xd6956b,3);
  }
  break;
 }
 case 'plant':{
  const p=Math.min(w,d);
  part(0,0,.059,w*.8,d*.8,.118,metal,5);
  part(0,0,.265,w*.92,d*.92,.385,cream);
  part(0,0,.467,w,d,.065,0xe9eade);
  part(0,0,.502,w*.854,d*.854,.029,0x4a3b2f);
  part(0,0,.729,.064,.061,.486,0x637448);
  for(let i=0;i<14;i++){
   const b=i*2.4+x,t=.21+.157*(i%7),r=p*(.298-.025*(i%7)),h=.608+.042*i;
   const hue=[0x335b48,0x557c46,0x608a54,0x7a9b58,0x40724e][i%5];
   box(x+r*Math.cos(b),y+r*Math.sin(b),h,p*.621,p*.229,.073,hue,b,0,t);
  }
  break;
 }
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
  const staffed=type==='counter'&&(code==='GSC'||code.startsWith('SVB'));
  const n=staffed?3:Math.max(1,Math.floor(w/1.24));
  for(let i=0;i<n;i++){
   const u=staffed?(i-1)*2.52:w*((i+.5)/n-.5);
   if(type==='printer'){
    // Scanner, feeder and return shelf. The recess is cut between the
    // two side cheeks; neither the tray nor a handle overhangs the desk.
    const b=Math.min(.858,w*.84),t=depth*.76,face=t/2;
    part(u,0,1.035,b*.94,t*.94,.056,metal,5);
    part(u,0,1.137,b,t,.159,0xe0e5e6);
    part(u,face,1.149,b*.92,.019,.093,0xc2d0d5);
    part(u,face+.011,1.166,b*.36,.017,.028,0x415763);
    part(u,-t*.246,1.291,b,t*.508,.152,0xadbdc4);
    part(u,0,1.226,b*.901,t*.96,.019,ink);
    part(u,.12*t,1.238,b*.53,t*.87,.011,0xd5dede);
    part(u+.018,.174*t,1.248,b*.47,t*.814,.011,white,0,.041);
    for(const e of [-1,1]){
     part(u+e*b*.435,.22*t,1.285,b*.13,t*.56,.144,0xd5dee1);
     part(u+e*b*.5,-t*.23,1.174,.011,t*.36,.202,0x9caeb3);
     for(let j=0;j<4;j++)part(u+e*(b*.5+.006),-t*.23,1.118+j*.031,.009,t*.288,.012,metal);
     part(u+e*b*.339,-face,1.396,.072,.047,.14,metal,5);
    }
    part(u,0,1.375,b*1.015,t*1.027,.052,metal,5);
    part(u,0,1.42,b,t,.047,paper);
    part(u-.076,-t*.051,1.453,b*.765,t*.76,.029,0xafc0c4);
    part(u-.137,-t*.065,1.474,b*.523,t*.59,.014,white);
    part(u+.2,-t*.051,1.484,b*.236,t*.79,.093,0xd1dce0);
    part(u-.185,face+.018,1.363,.251,.069,.132,ink);
    part(u-.185,face+.055,1.368,.211,.012,.087,0x5189a5,9);
    for(let j=0;j<3;j++)part(u+.065+j*.047,face+.016,1.379,.031,.026,.022,[0x65dcc4,0xf3c468,white][j],4);
    part(u,-face,1.25,b*.54,.017,.129,metal);
    for(let j=0;j<3;j++)part(u,-face-.013,1.211+j*.039,b*.48,.012,.015,0xa4babf);
    continue;
   }
   if(staffed||type==='desk'||type==='lab'||counter&&i===0){
    part(u,-.091,z+.052,.31,.196,.025,metal,5);
    part(u,-.093,z+.19,.052,.052,.29,metal,5);
    part(u,-.08,z+.39,.59,.067,.352,ink);
    const display=counter?0x467984:[0x467984,0xb58762,0x54c6ac][(i+Math.floor(x+y))%3];
    part(u,-.041,z+.39,.548,.012,.30,display,9);
    part(u,-.119,z+.33,.18,.024,.145,metal,5);
    part(u+.22,-.044,z+.227,.033,.014,.008,0x6aedd3,4);
    part(u,.143,z+.051,.49,.134,.023,metal);
    for(let j=0;j<3;j++)part(u,.103+.038*j,z+.065,.452,.022,.008,0xb0bdc2);
    part(u+.34,.15,z+.055,.078,.119,.031,ink,0,-.13);
    if(!counter&&(i&1)===0){
     part(u-.431,-.018,z+.06,.21,.273,.038,palette[i%palette.length],0,.094);
     part(u-.427,-.011,z+.082,.192,.241,.011,paper,0,.094);
    }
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
 const g=s.atlas119.current,items=[],labels=[],panes=[];
 const box=(x,y,z,w,d,h,color,angle=0,role=0,pitch=0,roll=0)=>{
  if(w>0&&h>0&&d>0)items.push([x,y,z,w,d,h,color,angle,role,pitch,roll]);
 };
 function label(x,y,z,w,pair,angle=0,style=''){
  const k=labels.length;labels.push({pair,style});
  box(x,y,z,w,.086,Math.min(.49,w*.18),ink,angle,16+k);
 }
 structure119(g,box,label,(x,y,u,v,lo,hi)=>{
  if(hi>lo)panes.push([(x+u)/2,(y+v)/2,(lo+hi)/2,Math.hypot(u-x,v-y),hi-lo,Math.atan2(v-y,u-x)]);
 });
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
  for(const [i,{pair:words,style}] of labels.entries()){
   const text=words[lang==='zh'?0:1]||words[0];
   if(style==='retail'){
    const y=i*56;
    ctx.fillStyle='#fafffa';ctx.fillRect(0,y,384,56);
    ctx.fillStyle='#087868';ctx.fillRect(0,y,384,5);
    ctx.fillStyle='#15537d';ctx.fillRect(0,y+51,384,5);
    ctx.fillStyle='#134456';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 31px "Microsoft YaHei",system-ui,sans-serif';
    ctx.fillText(words[0],112,y+28,188);
    ctx.fillStyle='#086958';ctx.font='bold 23px system-ui,sans-serif';
    ctx.fillText(words[1],287,y+28,156);
    continue;
   }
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
 // One shared glass pass. Thin boxes are single-sided, so the near face
 // contributes once on either approach. Reuse the room's culling and cutaway.
 if(panes.length){
  const glassMat=new T.ShaderMaterial({uniforms,vertexShader:vertex,transparent:true,depthWrite:false,fragmentShader:`
  varying vec3 normalW,P,local;
  uniform float cut,night;
  void main(){
   if(cut>.5&&P.y>1.4)discard;
   vec3 V=normalize(cameraPosition-P),N=normalize(normalW),R=reflect(-V,N);
   float fresnel=pow(1.-abs(dot(V,N)),3.);
   float edge=1.-smoothstep(.0,.058,.5-max(abs(local.x),abs(local.y)));
   float beam=1.-smoothstep(.018,.062,abs(fract(1.8*R.x-.84*R.y+1.1*R.z)-.5));
   float a=.049+.196*fresnel+.041*edge+.059*beam;
   gl_FragColor=vec4(mix(vec3(.58,.82,.93),vec3(.94,.97,1.),beam+edge*.24)*(1.-.29*night),a);
  }`});
  const glazing=new T.InstancedMesh(cube,glassMat,panes.length);
  for(const [i,[x,y,z,w,h,a]] of panes.entries()){
   const c=Math.cos(a),s=Math.sin(a);
   glazing.setMatrixAt(i,m.set(c*w,0,-s*.018,x,0,h,0,z,s*w,0,c*.018,y,0,0,0,1));
   glazing.setColorAt(i,color.setHex(0x89cddd));
  }
  mesh.add(glazing);
  mat.addEventListener('dispose',()=>{glazing.dispose();glassMat.dispose();});
 }
 // Eye-height transoms, arches and hanging signs aren't floor obstacles.
 // A compact list of their swept bounds keeps a chase lens in the room,
 // including the pavilion door facing the lake.
 // Retain each lintel and rail's actual local axes. An axis-aligned
 // bound for a pitched handrail extended the high end all the way to the
 // foot of the stairs. The eye could enter it on flat, walkable ground.
 const overhead=[];
 for(const [x,y,z,w,d,h,,turn,role,pitch,roll]of items){
  if(role===1||role===7||role===12||Math.max(w,d,h)<.247)continue;
  if(x<-1||y<-1||x>span.x+1||y>span.y+1)continue;
  const a=Math.cos(pitch),b=Math.sin(pitch),c=Math.cos(roll),e=Math.sin(roll);
  const rise=(Math.abs(w*b)+Math.abs(a*c*h)+Math.abs(a*e*d))*.5;
  if(z+rise<1.54||z-rise>Math.max(4.4,g.f.h+.05))continue;
  // A short balustrade can border open floor by less than one eighth
  // of a metre. Keep a full near plane without swallowing the player.
  const pad=z+rise<2.13?.061:.12;
  overhead.push(x,z,y,Math.cos(turn),Math.sin(turn),w/2+pad,h/2+.15,d/2+pad,a,b,c,e);
 }
 const rails=new Float32Array(overhead);
 // Find the first contact with a box that grows towards the shoulder.
 // For each axis, |x + v*t| <= radius + (reach-t)/k. The smallest
 // possible reach is at t=0 or a crossing of an increasing face and a
 // decreasing one. Include the ray origin and the unexpanded box. This
 // bounds movement even on a near miss and never extends through a face.
 const at=new Float64Array(7),rate=new Float64Array(7);
 function gentle(x,y,z,u,v,t,w,h,d,distance,k){
  const b=1/k,end=(distance+.07)*b;
  at[0]=x-w;at[1]=-x-w;at[2]=y-h;at[3]=-y-h;at[4]=z-d;at[5]=-z-d;
  rate[0]=b+u;rate[1]=b-u;rate[2]=b+v;rate[3]=b-v;rate[4]=b+t;rate[5]=b-t;rate[6]=b;
  let gap=0;
  for(let i=0;i<=6;i++){
   const p=rate[i];
   if(p<0)continue;
   gap=Math.max(gap,at[i]);
   if(gap>=end)return distance;
   for(let j=0;j<6;j++){
    const q=rate[j];
    if(q>=0||at[j]<=gap)continue;
    gap=Math.max(gap,(p*at[j]-q*at[i])/(p-q));
    if(gap>=end)return distance;
   }
  }
  return Math.max(0,gap*k-.07);
 }
 mesh.userData.headerLimit=(aim,sin,cos,angle,distance)=>{
  const c=Math.cos(angle),X=sin*c,Z=cos*c,Y=Math.sin(angle);
  let radius2=36;
  for(const st of g.stairs){
   const p=st.ends[g.level===st.lo?0:1].p;
   radius2=Math.min(radius2,(aim.x-p[0])**2+(aim.z-p[1])**2);
  }
  const weight=Math.min(1,(36-radius2)/20);
  let soft=distance;
  for(let i=0;i<rails.length;i+=12){
   const x=aim.x-rails[i],y=aim.y-rails[i+1],z=aim.z-rails[i+2],u=rails[i+3],v=rails[i+4];
   const w=rails[i+5],h=rails[i+6],d=rails[i+7];
   const p=rails[i+8],q=rails[i+9],r=rails[i+10],t=rails[i+11];
   const span=w+d+Math.abs(q)*(h+d*Math.abs(t))+Math.abs(t)*h+distance+.08;
   if(Math.abs(x)>span||Math.abs(z)>span||Math.abs(y)>h+w*Math.abs(q)+d*Math.abs(t)+distance+.08)continue;
   // Inverse of the instance transform above. Work in local metres.
   const a=x*u+z*v,b=z*u-x*v,j=y*p-a*q;
   const U=X*u+Z*v,V=Z*u-X*v,K=Y*p-U*q;
   const A=a*p+y*q,B=j*r+b*t,C=b*r-j*t;
   if(Math.abs(A)<w&&Math.abs(B)<h&&Math.abs(C)<d)continue;
   const dx=U*p+Y*q,dy=K*r+V*t,dz=V*r-K*t;
   if(weight){
    // Ease around overhead edges even when pointing almost straight up.
    // A wall immediately behind the shoulders should limit horizontal
    // travel without imposing the same constraint on a vertical lift.
    const gap=Math.max(Math.abs(A)-w,Math.abs(B)-h,Math.abs(C)-d);
    const scale=Math.max(.001,c,Math.min(1,gap/.7));
    soft=gentle(A,B,C,dx,dy,dz,w,h,d,soft,3.15/scale);
   }
   const l=1/(dx||1e-9),m=1/(dy||1e-9),n=1/(dz||1e-9);
   const first=Math.max(-A*l-Math.abs(w*l),-B*m-Math.abs(h*m),-C*n-Math.abs(d*n));
   if(first<=0||first>distance)continue;
   if(first<Math.min(-A*l+Math.abs(w*l),-B*m+Math.abs(h*m),-C*n+Math.abs(d*n)))distance=Math.max(0,first-.07);
  }
  return distance+(Math.min(distance,soft)-distance)*weight*weight*(3-2*weight);
 };
 mesh.name=g.b.code+' · '+(1+g.level)+'F';
 mesh.userData.sync=sync;
 mesh.userData.roomBytes=8*(384*56*rows+512*384)+76*items.length+152*panes.length+rails.byteLength;
 mat.addEventListener('dispose',()=>{for(const t of [atlas,contact]){t.dispose();if(t.isDataTexture)t.image.data=null;else t.image.width=t.image.height=1;}});
 return mesh;
}
