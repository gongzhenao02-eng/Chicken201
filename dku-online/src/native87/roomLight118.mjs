// Local metres, +z into the hall as in atriums102 and wings102. One small,
// linear RGBA data map rides the existing instance shader. No scene probes,
// shadow pass, additional meshes, frame callbacks or external image assets.
import * as T from 'three';

// Fit the drawing to the architecture, including the train vestibule and
// the splayed sides of the cinema. Leave a half-metre gutter at the entrance.
const extent={A:[31,26],B:[26,26],C:[30,24],D:[21,21],E:[25,22],G:[27,23],H:[44,22]};
export function roomLight118(id,plan,mobile,keep){
 const [w,d]=extent[id],density=mobile?6:8,width=w*density,height=d*density;
 const data=new Uint8Array(width*height*4);
 // R = contact, G/B = local warm/cool light, A = window or canopy light.
 // Rasterize small oriented footprints with a smooth falloff. Use the
 // strongest contributor so overlapping contacts never build black halos.
 function paint(channel,x,z,rx,rz,angle,blur,power,round=false){
   const c=Math.cos(angle),s=Math.sin(angle),ac=Math.abs(c),as=Math.abs(s);
   const dx=rx*ac+rz*as+blur,dz=rx*as+rz*ac+blur;
   const ox=w*.5+x,oz=.5+z;
   const x0=Math.max(0,Math.floor((ox-dx)*density)),x1=Math.min(width,Math.ceil((ox+dx)*density));
   const y0=Math.max(0,Math.floor((oz-dz)*density)),y1=Math.min(height,Math.ceil((oz+dz)*density));
   const scale=1/(blur*blur),inv=1/density,start=(x0+.5)*inv-ox;
   const ca=c*inv,sa=s*inv;
   for(let j=y0;j<y1;j++){
     const v=(j+.5)*inv-oz;
     let along=start*c+v*s,across=v*c-start*s;
     let k=(j*width+x0)*4+channel;
     for(let i=x0;i<x1;i++,k+=4,along+=ca,across-=sa){
       let r;
       if(round){
         const q=Math.max(0,Math.sqrt(along*along+across*across)-rx);
         r=q*q*scale;
       }else{
         const a=Math.max(0,Math.abs(along)-rx),b=Math.max(0,Math.abs(across)-rz);
         r=(a*a+b*b)*scale;
       }
       if(r<1){
         const g=1-r;
         const value=power*g*g;
         if(value>data[k])data[k]=value;
       }
     }
   }
 }
 const pool=(x,z,r,channel=1,power=230)=>paint(channel,x,z,0,0,0,r,power);
 for(const [x,z,a,b,angle=0] of plan.contacts){
   const radius=b==null;
   const rx=radius?a:a*.5,rz=radius?a:b*.5;
   paint(0,x,z,rx*.92,rz*.92,angle,Math.min(1.28,.29+.48*Math.min(rx,rz)),radius?178:155,radius);
 }
 for(const [x,z,angle] of [plan.points.talk,plan.points.guest]){
   paint(0,x,z,.19,.096,angle,.45,246);
   pool(x,z,1.73,1,106);
 }
 const [ex,ez]=plan.exit;
 paint(0,ex,ez,1.46,.055,0,.26,182);
 paint(2,ex,ez+.7,.84,.08,0,1.88,148);
 switch(id){
   case 'A':
     for(const s of [-1,1]){
       for(const z of [5.6,9.02,12.58,16])pool(s*4.213,z,3.35);
       for(const z of [9.52,12.08])pool(s*11.86,z,2.05);
     }
     pool(0,22.34,2.54);
     // South-east clerestory. Oblique bands continue across the
     // concourse and fade before the foot of the central tree.
     for(let i=-4;i<=4;i++)paint(3,5.9+.46*i,11.7+i*1.412,2.48,.26,-.34,.39,201);
     break;
   case 'B':
     pool(.83,12.3,7.47,2,255);
     for(let i=0;i<8;i++){
       const a=(2*i+1)*Math.PI/8;
       pool(9*Math.sin(a),12+9*Math.cos(a),2.45,3,183);
     }
     break;
   case 'C':
     for(const s of [-1,1])for(let i=0;i<9;i++)pool(1.28*s,5.15+i*1.35,1.13,1,188);
     paint(2,0,20.7,6,.61,0,5.1,244);
     paint(3,11.42,5.03,1.23,1.8,0,1.92,204);
     break;
   case 'D':
     for(const s of [-1,1]){
       for(let i=0;i<3;i++)pool(s*7.722,4.088+i*4.529,3.91);
       pool(s*3.694,7.973,3.28);
       paint(3,s*9.94,10,.19,8.57,0,3.46,215);
     }
     pool(0,9.63,6.43);
     break;
   case 'E':
     // The dining table discs and the lanterns are concentric.
     for(const [x,z,r,b] of plan.contacts)if(b==null&&r>.9)pool(x,z,2.74);
     pool(-8.51,18.13,2.66);
     paint(1,5.08,8.32,3.95,.63,0,2.32,199);
     paint(3,-11,10,.01,9.9,0,4.92,222);
     paint(3,-5,20.2,5,.01,0,3.93,218);
     break;
   case 'G':
     // The alternating colours refer to the actual cabinet bases, even
     // where an island crosses the centre line of the room.
     for(const [i,[x,z,a,b,angle]] of plan.contacts.slice(0,6).entries()){
       paint(1+i%2,x,z,a*.47,b*.47,angle,2.42,251);
       paint(3,x,z,a*.5,b*.5,angle,.74,232);
     }
     for(const s of [-1,1])paint(s>0?2:1,s*4,19.2,2.9,.18,0,2.68,218);
     pool(-2,1,2.27,2,170);
     break;
   case 'H':
     for(const z of [6.6,13.86])paint(1,0,z,20,.12,0,1.67,176);
     for(let i=-3;i<=3;i++)paint(3,i*1.67,12.52,.57,2.71,-.56,.25,229);
     for(const z of [.47,3.77,7.07])paint(0,0,z,6.19,.021,-.085,.17,75);
     paint(3,9.05,19.34,1.9,.74,0,1.83,245);
     break;
 }
 const map=keep(new T.DataTexture(data,width,height,T.RGBAFormat));
 map.name='Residence '+id+' • contact and local light';
 map.magFilter=map.minFilter=T.LinearFilter;
 map.needsUpdate=true;
 return {
   roomLightMap:{value:map},roomLightScale:{value:new T.Vector2(1/w,1/d)},
   roomDoor:{value:new T.Vector3(ex,ez,plan.height?.(ex,ez)??0)}
 };
}

// Identify whole slabs from their instance transforms, not a world-height
// threshold. This includes C's nine terraces, D's two staircases, and H's
// ramp and elevated platform, but excludes chairs, nearby desks and tables.
export const deckVertex118=`
 vec3 center118=instanceMatrix[3].xyz;
 float widthSq118=dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);
 float depthSq118=dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz);
 bool slab118=center118.y<0.&&widthSq118>1.&&depthSq118>1.;
 if(kind==2.)slab118=widthSq118>9.&&depthSq118>.25&&center118.y<1.54&&center118.z> -20.7;
 if(kind==3.)slab118=slab118||(center118.y<3.54&&(
    (widthSq118>7.&&depthSq118>.24&&abs(center118.x)>7.)||
    (center118.z< -14.&&depthSq118>1.&&widthSq118>.96)));
 if(kind==6.)slab118=widthSq118>24.&&depthSq118>3.&&center118.y<.75&&center118.y>=-.21;
 hallDeck=slab118?1.:0.;
`;

export const roomSurface118=`
 varying float hallDeck;
 uniform sampler2D roomLightMap;
 uniform vec2 roomLightScale;
 uniform vec3 roomDoor;
 float hallGrain(vec2 p){
   vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
   a+=dot(a,a.zxy+33.33);
   return fract((a.x+a.y)*a.z)-.5;
 }
 // A narrow, filtered joint with the correct average coverage in the distance.
 float joint118(float cell,float footprint,float width){
   float span=max(.0001,footprint);
   float line=abs(fract(cell+.5)-.5);
   return (1.-smoothstep(width,width+span,line))*min(1.,width*1.75/span);
 }
 vec3 floor118(vec2 q,vec2 span,vec4 field,float beam,float rim){
   float x=abs(q.x),z=q.y;
   float gloss=.03;
   vec3 c=rgb;
   if(kind==0.||kind==4.){
     // Stagger the end joints of the timber boards. The ripple is in
     // metres and fades with projected footprint, not camera distance.
     vec2 tile=q*vec2(4.8,.483);
     tile.y+=floor(tile.x)*.382;
     float joint=max(joint118(tile.x,span.x*4.8,.01),joint118(tile.y,span.y*.483,.0015));
     float board=hallGrain(floor(tile));
     float fibre=sin(tile.x*36.+sin(q.y*1.84+board*9.)*1.7)*(1.-smoothstep(.004,.024,span.x));
     c*=.95+.17*board+.043*fibre-.32*joint;
     c*=.66+.31*beam;
     c+=field.a*(kind==0.?vec3(.139,.082,.028):vec3(.018,.034,.078))*(.49+rim);
     gloss=.061;
   }else if(kind==2.){
     float edge=joint118((x-1.387)*.33,span.x*.33,.004)*step(x,1.51);
     float weave=hallGrain(floor(q*123.))*(1.-smoothstep(.003,.019,max(span.x,span.y)));
     c*=.58+.17*beam+.07*weave+.15*field.a;
     c+=vec3(.29,.117,.039)*edge+vec3(.047,.053,.089)*field.b;
     gloss=.007;
   }else if(kind==6.){
     if(z<7.){
       float edge=abs(x-1.61);
       float joint=max(joint118(q.x/.8,span.x/.8,.005),joint118(z/.8,span.y/.8,.005));
       float grip=joint118(z*16.,span.y*16.,.086)*step(2.,z);
       c*=1.08+.15*hallGrain(floor(q/.8))-.27*joint-.18*grip;
       c+=vec3(.29,.127,.038)*(1.-smoothstep(.016,.024+span.x,edge));
     }else{
       c*=.91+.089*hallGrain(floor(q))+.39*smoothstep(12.51,14.96,z);
     }
     c+=vec3(.222,.228,.226)*field.a;
   }else{
     float seam=max(joint118(q.x,span.x,.004),joint118(z,span.y,.004));
     c*=.71+.24*beam+.121*hallGrain(floor(q))-.23*seam;
     if(kind==1.)c+=field.a*vec3(.018,.068,.085);
     if(kind==3.)c+=field.a*vec3(.03,.045,.074);
     if(kind==5.)gloss=.103+.12*field.a;
   }
   vec3 tint=hot*field.g+cool*field.b;
   c+=tint*(gloss*(.52+1.42*rim));
   c*=1.+.37*field.g+.15*field.b;
   // A worn, ribbed entrance runner and brass edging anchor the actual
   // pair of exit doors. It ends before the first stair or cabinet.
   vec2 mat=abs(q-roomDoor.xy-vec2(0.,.83));
   float edge=max(mat.x-1.52,mat.y-.644);
   float pitch=max(span.x,span.y);
   if(edge<pitch+.025){
     float rib=joint118(z*22.,span.y*22.,.17);
     vec3 border=vec3(.27,.163,.061);
     vec3 rug=mix(vec3(.039,.045,.063),hot,.068)*(.93-.38*rib);
     c=mix(c,mix(rug,border,smoothstep(-.05,-.038+pitch,edge)),1.-smoothstep(-pitch,.025+pitch,edge));
   }
   return c*(1.-.84*field.r);
 }
 vec3 hallFinish118(vec3 c,vec3 n,vec3 eye,float beam,float rim){
   vec2 q=vec2(P.x,-P.z),span=fwidth(q);
   vec4 field=texture2D(roomLightMap,vec2(.5,0.)+vec2(q.x,q.y+.5)*roomLightScale);
   if(hallDeck>.5&&n.y>.97)return floor118(q,span,field,beam,rim);
   vec3 wash=field.g*hot+field.b*cool;
   float h=P.y-roomDoor.z;
   vec2 door=vec2(abs(P.x-roomDoor.x),q.y-roomDoor.y);
   if(door.x<1.415&&abs(door.y-.085)<.001&&n.z<-.98){
     float split=1.-smoothstep(.006,.018+span.x,door.x);
     float mould=1.-smoothstep(.006,.014+span.x,abs(max(abs(door.x-.707)-.51,abs(h-.775)-.437)));
     c*=1.-.59*split-.29*mould;
     if(h<.17)c=mix(c,vec3(.21,.122,.054),.51);
   }
   if(abs(door.y-.1085)<.001&&door.x<1.26&&h>1.53&&h<2.66&&n.z<-.98){
     // Frosted glass with a dim reflected pair of verticals. Both leaves
     // share the same view direction; a narrow border keeps the reveal legible.
     float u=P.x-.17*eye.x+.08*h;
     float sheen=1.-smoothstep(.057,.227,abs(abs(fract(u*.845)-.5)-.287));
     float rim118=1.-smoothstep(.006,.026,min(.525-abs(door.x-.72),.54-abs(h-2.1)));
     c=mix(c,vec3(.085,.136,.181),.75);
     c+=vec3(.056,.06,.07)*sheen+.074*cool*smoothstep(1.64,2.66,h);
     c*=1.-.67*rim118;
   }
   // Keep eye highlights, animated fish and the quest signals separate
   // from the floor texture. Illumination on verticals rolls off gradually.
   c*=.925+.20*wash+.096*smoothstep(-.53,.87,n.y);
   c+=wash*(.015+.045*rim);
   if(kind==3.&&rgb.r>rgb.b*1.35&&rgb.g>rgb.b*1.45){
     vec3 r=reflect(-eye,n);
     float band=1.-smoothstep(.014,.13,abs(r.y-.31*r.x-.17));
     c+=vec3(.176,.136,.075)*(band+.47*rim);
   }
   if(kind==6.)c*=mix(vec3(.79,.825,.87),vec3(.97,.986,1.),smoothstep(8.,15.1,q.y));
   return c;
 }
`;
