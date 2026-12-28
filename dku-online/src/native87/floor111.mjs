import {basketX,volleyX} from './nets111.mjs';
import {courtHelpers118,poolLight118,glazing118} from './court118.mjs';
// World-space linework. Only one floor texture is resident at a time.
export function canvasMap(T,w,h){
 const surface=document.createElement('canvas');surface.width=w;surface.height=h;
 const t=new T.CanvasTexture(surface);t.flipY=false;t.anisotropy=4;
 return [surface.getContext('2d'),t];
}
// Occupied rectangles in original 4096 x 1024 pixels. Keep the exact
// texel density and integer alignment with a transparent gutter for mips.
// Levels 2 and 5 do not contain any painted lines.
const regions=[null,[256,0,3328,768],null,[256,0,2304,1024],[256,0,3328,1024]];
export function fieldLines(T,level){
 const [x,y,w,h]=regions[level]||[0,0,2,2];
 const [c,tex]=canvasMap(T,w,h);
 tex.userData.rect=regions[level]||[0,0,4096,1024];
 if(!regions[level])return tex;
 c.translate(-x,-y);
 c.scale(4096/216,1024/54);
 const blue='#174285',ink='#183156',white='#fffef0',mint='#46a69e';
 const fill=(x,z,w,d,t)=>{c.fillStyle=t;c.fillRect(x,z,w,d);};
 const rect=(x,z,w,d,t=white,v=.085)=>{c.strokeStyle=t;c.lineWidth=v;c.strokeRect(x,z,w,d);};
 function circle(x,z,r,t,v=.09,from=0,to=Math.PI*2){
  c.beginPath();c.arc(x,z,r,from,to);c.strokeStyle=t;c.lineWidth=v;c.stroke();
 }
 function text(t,x,z,color,size){
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font='900 '+(size*100)+'px sans-serif';
  c.save();c.translate(x,z);c.scale(.01,.01);c.fillText(t,0,0);c.restore();
 }
 function shadows(){
  for(const [x,z,w,d] of [[basketX-17.1,25.5,3.8,2],[basketX+17.05,25.5,3.8,2],[basketX,11.7,21.5,6.3],[basketX,36.6,10.5,1.1]]){
   c.save();c.translate(x,z);c.scale(w,d);const grad=c.createRadialGradient(0,0,.1,0,0,.8);
   grad.addColorStop(0,'#3d302485');grad.addColorStop(1,'#33221300');c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore();
  }
 }
 if(level===1||level===3){
  c.save();c.translate(basketX,25.5);
  rect(-14.62,-8.12,29.24,16.24,blue,1.17);rect(-14,-7.5,28,15,ink);
  fill(-.047,-7.5,.094,15,ink);circle(0,0,2.16,blue,.18);
  circle(0,0,1.88,white,.2);circle(0,0,.87,blue,1.7);
  text('DKU',0,0,white,1.02);
  for(let i=0;i<2;i++){
   c.rotate(Math.PI);fill(-14,-2.45,5.8,4.9,blue);rect(-14,-2.45,5.8,4.9,ink);
   circle(-8.2,0,1.8,ink,.09,-Math.PI/2,Math.PI/2);
   circle(-8.2,0,1.8,white,.09,Math.PI/2,Math.PI*1.5);
   circle(-12.425,0,1.25,white,.09,-Math.PI/2,Math.PI/2);
   circle(-12.425,0,6.75,ink,.09,-1.36,1.36);
   for(let sign of [-1,1]){
    fill(-14,sign*6.6-.05,3,.10,ink);
    for(let i=0;i<4;i++)fill(-12.1+i*.98,sign*2.59-.12,.09,.24,ink);
   }
   text('DUKE KUNSHAN',0,-8.13,white,.56);
  }
  c.restore();shadows();
 }
 if(level===1){
  const x=volleyX,z=26.6;fill(x-6.3,z-10.7,12.6,21.4,'#15898c');fill(x-4.5,z-9,9,18,'#f8ae69');
  rect(x-4.5,z-9,9,18);for(let d of [-3,0,3])fill(x-4.5,z+d-.05,9,.1,white);
  text('VOLLEYBALL',x,z+9.88,white,.52);
  // Second north–south bay in the multipurpose hall, beside volleyball.
  c.save();c.translate(34.7,26.6);
  rect(-6.2,-12.6,12.4,25.2,white,.11);fill(-6.2,-.06,12.4,.12,white);
  circle(0,0,1.8,white,.09);
  for(let d=0;d<2;d++){
   c.rotate(Math.PI);
   rect(-2.45,-12.6,4.9,5.8,white,.09);
   circle(0,-6.8,1.8,white,.09,0,Math.PI);
   circle(0,-11,5.96,white,.09,0,Math.PI);
  }
  c.restore();
  fill(96.65,21.8,14.7,1.2,blue);
  text('BELAY   /   CLIMB',104,22.4,white,.56);
  for(let i=0;i<4;i++){
   const r=4.25+i*.34;circle(91,30,r,i===1?blue:'#b59a67',.061);
  }
  for(let i=0;i<8;i++){text(String(i+1),149.1,17.85+2.5*i,blue,.82);text(String(i+1),179,17.85+2.5*i,blue,.82);}
 }
 if(level===3){
  // The 260 m reference is the centre seam of a rounded rectangular loop.
  const radius=9,depth=35,width=130-depth+(4-Math.PI)*radius;
  const lane=(delta,color,w)=>{
   c.beginPath();c.roundRect(20-delta,8-delta,width+delta*2,depth+delta*2,radius+delta);
   c.lineWidth=w;c.strokeStyle=color;c.stroke();
  };
  lane(0,white,3.08);lane(.736,'#73ac60',1.38);lane(-.736,'#2d86bd',1.38);
  for(let x=32;x<113;x+=10)for(let d of [-1,1]){
   const z=d<0?8:43;
   c.save();c.translate(x,z);if(d===1)c.rotate(Math.PI);
   for(let v of [-.73,.73]){c.beginPath();c.moveTo(-.31,v-.16);c.lineTo(.3,v);c.lineTo(-.31,v+.16);c.lineWidth=.075;c.strokeStyle=white;c.stroke();}
   c.restore();
  }
  fill(91,41.5,.13,3,white);text('260 M',91.2,45.2,ink,.65);
 }
 if(level===4){
  fill(23,5,162,41,'#91a89e');fill(24,6,52,39,'#1c7b85');
  for(const [i,x] of [120,131,142,153,164,175].entries()){
   c.save();c.translate(x,26.6);fill(-5.36,-9.7,10.72,19.4,'#24a795');
   rect(-3.05,-6.7,6.1,13.4,white,.07);rect(-2.59,-6.7,5.18,13.4,white,.07);
   for(let j=0;j<2;j++){
    c.rotate(Math.PI);fill(-3.05,1.945,6.1,.07,white);
    fill(-3.05,5.905,6.1,.07,white);fill(-.035,1.98,.07,4.72,white);
   }
   text('0'+(i+1),0,8.19,white,.96);c.restore();
  }
 }
 return tex;
}
// Face-local UV addressing is stable through rotation and upper-floor offsets.
export const vertex111=`
varying vec3 vP,vN,vC,vL;
varying vec2 vUV;
flat varying float role;
void main(){
 vec4 p=instanceMatrix*vec4(position,1.);
 vP=p.xyz;vL=position;vUV=uv;
 vN=normalize(mat3(instanceMatrix)*normal);
 role=floor(instanceColor.r*.5+.001);
 vC=instanceColor-vec3(role*2.,0.,0.);
 gl_Position=projectionMatrix*modelViewMatrix*p;
 // Keep the silhouette at distance, cull subpixel knobs and pedal trim.
 if(role==12.&&distance(cameraPosition,instanceMatrix[3].xyz)>12.)gl_Position=vec4(2.,2.,2.,1.);
}`;
export const fragment111=`
varying vec3 vP,vN,vC,vL;
varying vec2 vUV;
flat varying float role;
uniform float night,stars,cut,level,clock111;
uniform vec2 player;
uniform sampler2D paint,panels,shade;
uniform vec4 paintRect;
uniform vec2 panelGrid;
float noise2(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float grid(float k,float width){float d=abs(fract(k-.5)-.5);return 1.-smoothstep(width,width+max(.001,fwidth(k)),d);}
float panes(float x){return smoothstep(.08,.13,fract(x))*(1.-smoothstep(.87,.92,fract(x)));}
${courtHelpers118}
void main(){
 vec3 p=vP,n=normalize(vN),col=vC;
 vec2 q=p.xz;float h=p.y;
 if(cut>.5&&h>1.87)discard;
 vec3 eye=normalize(cameraPosition-p);
 vec3 ray=reflect(-eye,n);
 float side=abs(n.x)>.5?q.y:q.x;
 float spec=pow(1.-max(dot(eye,n),0.),3.);
 float lit=clamp(.73+.19*n.y-.08*n.x+.09*n.z,.46,1.);
 float light=0.;
 if(role==1.){
  vec2 pl=q*vec2(.28,5.3);pl.x+=.43*floor(pl.y);
  float rand=noise2(floor(pl));
  float grain=.017*sin(q.y*114.+sin(q.x*2.)*1.8)*max(0.,1.-fwidth(q.y)*31.);
  col=mix(vec3(.89,.74,.552),vec3(.99,.867,.685),rand)+grain;
  col-=.062*max(grid(pl.y,.008),grid(pl.x,.002))*max(0.,1.-.55*fwidth(pl.y));
  if(level==1.&&((q.x>137.9&&q.x<184.&&q.y>8.8&&q.y<43.2)||(q.x>84.&&q.x<136.))||level==3.&&h>-.5||level==5.){
   vec2 a=q*1.18;
   col=(level==5.?vec3(.12,.235,.31):vec3(.848,.873,.874))+.031*noise2(floor(a))-.068*max(grid(a.x,.004),grid(a.y,.004));
  }
  vec2 inkUV=(q/vec2(216.,54.)-paintRect.xy)*paintRect.zw;
  vec4 ink=texture2D(paint,inkUV);
  col=mix(col,ink.rgb,ink.a);
  float occlusion=texture2D(shade,q/vec2(216.,54.)).r;
  float lights=panes((q.x+q.y*.34)*.185)*panes(q.y*.086);
  float dist=length(q-player);
  col*=.862+.086*lights+.038*sin((p.x+.4*p.z)*.24);
  col*=1.-.27*occlusion-.25*exp(-4.*dist*dist);
  vec2 src=q+ray.xz*11./max(ray.y,.14);
  col+=vec3(.048,.06,.069)*(.29+.52*spec)*panes(src.x*.17)*(.5+.5*panes(src.y*.35));
  col+=.047*spec;
  if(level==1.&&q.x<84.){
   // Pale oiled maple and a blurred, view-dependent reflection of the
   // high ribbon windows. Keep the playable lines at full contrast.
   float court=1.-smoothstep(10.,14.,abs(q.y-25.5));
   col=mix(col,col*vec3(.99,1.015,1.046)+vec3(.006,.007,.018),court*(1.-ink.a));
   float height=(14.-abs(q.y-25.5))*max(ray.y,.01)/max(.09,abs(ray.z));
   float band=smoothstep(5.,8.,height)*(1.-smoothstep(15.,18.,height));
   col+=vec3(.084,.098,.111)*max(0.,band)*(.54+.41*panes(src.x*.355))*(1.-ink.a);
  }
  if((level==2.||level==3.||level==4.)&&h>-.5){
   float wallDist=min(abs(q.y-4.),abs(q.y-47.));
   float pool=1.-smoothstep(1.,14.,wallDist);
   if(level==3.&&q.x<128.){
    float lamp=distance(vec2(mod(q.x-26.6+2.92,5.84)-2.92,wallDist-4.),vec2(0.));
    col+=vec3(.09,.085,.074)*max(0.,1.-lamp*.317);
   }else{
    col+=vec3(.079,.081,.083)*pool*(.31+.69*panes((q.x+wallDist*.58)*.274));
   }
  }
  lit=1.;
 }else if(role==2.){
  ${glazing118}
 }else if(role==3.){
  vec2 wh=vec2(vC.g,vC.b);
  vec2 t=vUV*wh;
  vec2 cord=abs(fract(t+.5)-.5);
  vec2 width=min(vec2(.094),.025+.22*fwidth(t));
  if(cord.x>width.x&&cord.y>width.y)discard;
  col=vec3(vC.r*.7+.075);lit=1.;
 }else if(role==4.){
  float id=floor(vC.g+.5);
  vec2 d=vec2(mod(id,panelGrid.x),floor(id/panelGrid.x));
  vec2 uv111=clamp(vec2(vUV.x,1.-vUV.y),vec2(.004),vec2(.996));
  col=texture2D(panels,(d+uv111)/panelGrid).rgb;
  light=.86;lit=1.;
 }else if(role==5.){
  ${poolLight118}
 }else if(role==6.){
  col=waves118(vec2(q.y,h));lit=.919;
 }else if(role==13.||role==14.){
  // Local Y runs across the axle. Filter the end-cap trim as it recedes.
  float r=length(vL.xz),aa=max(.002,fwidth(r));
  if(abs(n.x)>.9){
   float rim=1.-smoothstep(.035,.035+aa,abs(r-.876));
   col=mix(vec3(.18,.18,.20),vC,smoothstep(.79,.96,r));
   col=mix(col,role==13.?vec3(1.,.802,.045):vec3(.235,.24,.26),rim*min(1.,.085/aa));
  }else{
   col+=.086*spec+.045*step(.356,abs(vL.y));
  }
 }else if(role==10.){
  col=windows118(p,ray);light=.14;lit=1.;
 }else if(role==11.){
  col=landscape118(p);lit=.98;
 }else if(role==7.||role==8.){
  vec3 a=normalize(vL);
  if(role==7.){
   float x=atan(a.z,a.x)+a.y*1.41;
   col=mix(vec3(.095,.303,.75),vec3(1.,.765,.05),step(0.,sin(3.*x)));
   col=mix(col,vec3(.985),step(.45,cos(3.*x)));
  }else if(min(min(abs(a.y),abs(a.x)),abs(abs(a.z)-.65-.18*a.y*a.y))<.047)col=vec3(.145,.093,.046);
 }else if(role==9.){light=1.;lit=1.;}
 else{
  col*=.987+.013*sin(q.x*.42+q.y*.83);
  if(n.y<.1&&h>0.)col*=.77+.23*smoothstep(0.,1.24,h);
  if(n.y<-.92&&h>4.){
    float panels=.056*max(stripe118(q.x*.67,.003),stripe118(q.y*.67,.003));
    lit=.824+.114*panes(q.x*.17)*panes(q.y*.224)-panels;
  }
  if(level>=2.&&level<=3.&&h<3.05&&h>.16&&n.z>.998){
    // Mirror fronts from gym111 are at z + .060 + half a .043 pane.
    bool pane=level==2.?((abs(p.z-8.7315)<.001&&p.x>95.&&p.x<139.)||
      (abs(p.z-29.7315)<.001&&p.x>119.&&p.x<145.)):
      abs(p.z-28.2815)<.001&&p.x>133.&&p.x<181.;
    if(pane&&vC.b>.74&&vC.r>.59&&vC.r<.70){
      col=silver118(p,ray);lit=1.;
    }
  }
  if(level==2.&&n.y>.99&&abs(h-.056)<.001){
    // Sealed maple planks in the two studios.
    float fibre=sin((p.z+.008*sin(1.89*p.x))*228.+.48*sin(p.x*8.));
    float joints=stripe118(p.x*.327+.339*floor(p.z*3.),.0012);
    vec2 r=q+ray.xz*5.88/max(.07,ray.y);
    float lamps=panes(r.x*.103)*stripe118((r.y+.46)*.185,.048);
    float sideLight=smoothstep(0.,1.,abs(p.z-25.)*.053);
    col*=.941+.025*fibre*max(0.,1.-fwidth(p.z)*56.)-.122*joints;
    col+=.079*sideLight+.089*lamps*smoothstep(.085,.23,ray.y);
  }
  if(level==3.&&p.x<121.&&abs(n.z)>.98&&p.y<6.&&(p.z<4.28||p.z>46.72)){
    float a=abs(fract((p.x-26.6)/5.84+.5)-.5)*5.84;
    float lampWash=max(0.,1.-.046*a*a-.037*(p.y-1.7)*(p.y-1.7));
    col*=.83+lampWash*.24;
    col-=.064*stripe118(p.x*.366,.003);
    if(h>.34&&h<.37)col*=.65;
  }
 }
 col*=lit;
 float dark=max(night,stars);
 col*=mix(vec3(1.),vec3(.53,.65,.82),dark*(1.-light));
 if(stars>.5&&light<.5){
  float stroke=sin(q.y*.68+q.x*.35+h*.9+1.1*sin(h+q.x*.56));
  col+=vec3(.055,.103,.172)*(.5+.5*stroke);
  if(h>7.)col+=vec3(.94,.74,.31)*smoothstep(.991,.999,noise2(floor(vec2(side,h)*2.)));
 }
 col=mix(col,vec3(.8,.873,.947)*(1.-dark*.45),min(.34,.000021*dot(cameraPosition-p,cameraPosition-p)));
 gl_FragColor=vec4(col,1.);
}`;
