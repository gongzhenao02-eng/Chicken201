// Stadium details are appended to the original batches, after every game
// object. All additions stay over clear head height, against a perimeter,
// or inside the footprint of a fixture already in the field guide.
import {gap122,treads122} from './spiral122.mjs';
const ice=0xf3f6f5,pearl=0xfff7df,chrome=0xa3b4bf,steel=0x536677,black=0x253544;
const oak=0xb57e4b,gold=0xffbe27,terra=0xbf4e32;
const pi=Math.PI,turn=pi/2;
const sides=[-1,1];
export function dressCourt118(kit,put,level){
 const {box,beam}=kit;
 const pane=(x,y,z,w,h,rot,role=10,depth=.044)=>put(x,y,z,w,h,depth,ice,0,rot,role);
 // Wired, shallow light trays. Pole and diffuser are in the same opaque
 // pass as the ventilation duct. No shadow maps or new texture uploads.
 function tray(x,z,y,w,ceil,depth=.135){
   box(x,y,z,w,.114,depth,steel);
   box(x,y-.062,z,w-.058,.019,depth*.79,pearl,0,1);
   for(const k of sides)box(x+w*k*.39,(ceil+y)*.5,z,.023,ceil-y,.023,chrome);
 }
 // The existing window glass projects .15 m from the perimeter and the
 // columns .275 m. Recess the new glazing and mullions between those two
 // planes. The actual walking grid rounds to the nearest half-cell edge.
 function daylight(a,b,wall,dir,h=5.5,y=3.18,m=3.6){
   const z=wall+dir*.164;
   const count=Math.ceil((b-a)/m),dx=(b-a)/count,x=(a+b)/2;
   pane(x,y,z,b-a,h,dir===1?0:pi);
   for(let j=0;j<=count;j++){
     const wide=j%4===0;
     box(a+j*dx,y,z+dir*.028,wide?.196:.067,h+.085,wide?.082:.061,wide?ice:steel);
   }
   for(const p of [-.5,.5,.17])box(x,y+p*h,z+dir*.031,b-a,.065,.067,p===-.5?chrome:steel);
   box(x,y-h/2-.092,z+dir*.016,b-a,.152,.091,ice);
   for(let j=0;j<count;j+=4){
     const width=Math.min(4,count-j)*dx;
     box(a+j*dx+width/2,y+h/2+.07,z+dir*.035,width,.192,.213,whiteGrey(j));
   }
 }
 const whiteGrey=i=>i%8?0xdde0db:0xe6e5df;
 function rail(x,z,w,rot,y){
   // Low-iron glass is indicated by edges, splice shoes and highlights.
   // Leave the central opening clear instead of adding transparent sheets.
   const n=Math.ceil(w/1.4),dx=w/n;
   const place=(u,v,a,b,c,t)=>box(x+Math.cos(rot)*u,y+v,z-Math.sin(rot)*u,a,b,c,t,rot);
   place(0,1.035,w,.022,.073,0xb9dacc);
   place(0,.155,w,.052,.064,0x89acae);
   for(let i=0;i<n;i++){
     const side=(i+.5)*dx-w/2;
     place(side-.5*dx+.052,.587,.025,.896,.11,0xa8c7c5);
     for(const k of [-.37,.37])place(side+dx*k,.159,.107,.16,.098,0x8f9eac);
   }
 }
 function duct(a,b,z,h){
   const x=(a+b)/2,w=b-a;
   box(x,h,z,w,.36,.67,0xacb7bb);
   box(x,h-.196,z,w,.041,.54,0xe0e5e4);
   box(x,h-.015,z+.58,w,.088,.09,steel);
   for(let i=a+.7;i<b;i+=4.2){
     box(i,h,z,.061,.424,.77,steel);
     if(i+1.9<b){
       box(i+1.65,h-.227,z,.88,.042,.38,black);
       for(let j=-1;j<=1;j++)box(i+1.65,h-.253,z+j*.097,.89,.027,.032,chrome);
     }
   }
 }
 if(level===1){
   // Side galleries above the original bleachers.
   for(const z of [10.7,39.25]){
     rail(61,z,42,0,6);
     for(let x=42.8;x<82;x+=5.2){
       tray(x,z+(z<20?-1:1),5.27,3.98,5.61);
       box(x,13.99,z,.064,5.41,.145,black);
     }
     box(61,9.93,z,40,.095,.10,black);
     for(let x=47;x<=76;x+=6.8){
       box(x,9.73,z,.19,.419,.17,black);
       box(x,9.44,z,.33,.368,.27,black);
       box(x,9.255,z,.23,.022,.17,0xfbf4de,0,1);
     }
   }
   // Centre the fins over the two outer seating bays, inside the stand
   // footprint even when a third-person camera swings behind the player.
   for(const x of [55,69]){
     box(x,4.24,8.62,5.22,2.28,.13,0x895431);
     for(let n=-12;n<=12;n++)box(x+n*.207,4.24,8.71,.136,2.24,.083,n%3?oak:0xc6955a);
     for(const k of sides)box(x+k*1.89,5.57,8.62,.034,.39,.041,steel);
     box(x,3.09,8.70,5.28,.041,.11,pearl,0,1);
   }
   for(const d of sides){
     const z=d===1?9:43;
     daylight(139.6,182.98,z,d,6.04,6.7,3.45);
     box(161.3,3.07,z+d*.176,43.38,.16,.095,0x6797ae);
   }
   // Narrow ceramic bands and a backlit timing alcove at the far end.
   for(const z of [12.22,40.4]){
     const x=183.287;
     box(x,1.454,z,.108,2.91,2.78,0x889aa0);
     for(const k of sides){
       box(x-.065,1.41,z+k*.637,.047,2.79,1.237,0xe5e5de);
       box(x-.101,1.81,z+k*.64,.041,.9,.58,0x537483);
       box(x-.126,1.18,z+k*.22,.043,.39,.042,steel);
     }
     box(x-.04,3.14,z,.17,.19,.634,0x2e8b6a,0,.9);
   }
   for(const z of [10.73,41.3])duct(139,183,z,10.992);
   // Warm underside of the original spiral stair. The luminous edge
   // follows the outer stringer, not a free-standing navigation ribbon.
   const unit=(2*pi-2*gap122)/treads122;
   const edge=(i,h)=>[91+4.794*Math.sin(gap122+i*unit),h,30+4.794*Math.cos(gap122+i*unit)];
   for(let i=4;i<40;i++)beam(...edge(i,(i+1)*.15-.30),...edge(i+1,(i+2)*.15-.30),.042,0xffdfae,.88);
 }
 // All panels face the aisle. Their thin backing and recessed trims fit
 // within the mirror footprint. The forward faces use the existing glass.
 function panels(x,z,width){
   put(x,1.668,z-.068,width-.07,3.154,.019,ice,0,pi,11);
   for(const d of sides){
     box(x,1.67+d*1.601,z-.071,width,.041,.05,0xaf8458);
     box(x+d*(width/2-.043),1.67,z-.079,.074,3.16,.037,chrome);
   }
   for(let j=2;j<width;j+=2)box(x-width/2+j,1.67,z-.082,.019,3.16,.009,0x183948);
 }
 if(level===2){
   panels(132,29.65,26);
   // The barre is freestanding. Its timber backing is visible from
   // the north strip between the windows and the practice floor.
   panels(117,8.65,44);
   daylight(95.3,143.1,4,1,5.52,3.25);
   daylight(98.3,145.5,47,-1,5.64,3.16);
   for(const z of [10.38,16.2,21.48,31,38.4]){
     for(let x=99.5;x<142;x+=9.7)tray(x,z,5.93,8.85,7.68);
   }
   // Squash court coves and studio ceiling joinery.
   for(const x of [77.25,83.75]){
     box(x,5.48,14.375,6.5,.16,9.76,ice);
     for(let i=-2;i<=2;i++)box(x,5.38,14.375+i*1.78,5.86,.036,.31,0xf8faf8,0,1);
     for(let i=-2;i<=2;i++)box(x+i*1.2,5.387,14.375,.022,.018,9.76,0xaeafb0);
   }
   for(const x of [101,116,131])box(x,6.47,15.63,.082,1.12,14.64,0xe4e6e5);
 }
 if(level===3){
   panels(144,28.2,22);panels(170,28.2,22);
   daylight(132.4,182.25,4,1,5.82,3.29);
   daylight(132.4,182.25,47,-1,5.82,3.29);
   for(const z of [11.7,39.3])rail(63.35,z,35.3,0,0);
   for(const x of [45.7,81])rail(x,25.5,27.6,turn,0);
   for(const z of [8,43]){
     const d=z<20?1:-1;
     // Keep the duct and pendant shades above publicBoom's 5.12 m
     // ceiling. The original track and the landing camera stay unchanged.
     duct(25,118,z-d*2.9,5.65);
     for(let x=26.6;x<118;x+=5.84){
       // Profiled spun-metal pendant with a warm opal underface.
       const y=5.41,top=7.69;
       box(x,(top+y+.26)/2,z,.034,top-y-.26,.034,steel);
       box(x,y+.257,z,.113,.182,.11,black);
       box(x,y+.147,z,.238,.092,.237,0x7e8a95);
       box(x,y+.077,z,.376,.054,.376,steel);
       box(x,y+.033,z,.412,.049,.411,0x93999e);
       box(x,y,z,.374,.021,.375,0xfffae7,0,1);
     }
     for(let x=137;x<182;x+=10.1)for(const delta of [2,8])tray(x,z+d*delta,5.94,8.82,7.69);
   }
 }
 if(level===4){
   // High sidelight under the multi-purpose hall's roof trusses.
   for(const d of sides)daylight(24.1,184,d===1?5:46,d,7.79,4.70,3.72);
   for(const z of [13.05,21.25,29.38,37.68]){
     for(let x=31;x<184;x+=15.5)tray(x,z,10.01,14.25,12.9,.20);
   }
   // Wrap the existing uprights at the badminton nets. The narrow
   // white height markings on the original steel posts remain visible.
   for(let x=120;x<=175;x+=11)for(const d of sides){
     const p=x+3.12*d;
     box(p,.45,26.6,.077,.622,.077,gold);
     box(p,.985,26.6,.077,.321,.077,gold);
     box(p,1.386,26.6,.077,.25,.077,gold);
   }
   for(const z of [16,33])for(let x=31;x<=63;x+=8){
     for(const d of sides){
       // Add diagonal red cradle braces inside the existing table.
       const v=z+.83*d;
       for(const k of sides)beam(x+k*.628,.092,v,x+k*.286,.662,v,.098,terra);
       box(x,.605,v,1.12,.097,.083,terra);
     }
   }
 }
}

// Painted waves use the same coordinate system from the deck and in the
// pool's approximate reflection. World derivatives keep grout and fins
// quiet at long range. No additional scene render, capture or texture.
export const courtHelpers118=`
float stripe118(float x,float width){
 float px=max(.0001,fwidth(x));
 return (1.-smoothstep(width,width+px,abs(fract(x+.5)-.5)))*(1.-smoothstep(.28,.69,px));
}
// The two separate banks of exercise mirrors carry a continuous horizon
// on their reverse faces. A low-frequency composition stays legible from
// oblique angles. No letters or marks are placed on signs or game props.
vec3 landscape118(vec3 p){
 float x=p.x-157.,y=p.y;
 float a=.61*sin(.43*x+.9),b=.34*sin(.68*x-.55);
 vec3 back=mix(vec3(.737,.810,.798),vec3(.958,.907,.790),smoothstep(.9,3.13,y));
 float sun=length(vec2(mod(x+18.,26.)-13.,y-2.1));
 back=mix(back,vec3(.909,.536,.239),1.-smoothstep(.715,.737,sun));
 float pair=y-1.31-.37*sin(x*.47-.3);
 back=mix(back,vec3(.378,.657,.662),1.-smoothstep(.18,.22,pair-a*.85));
 float line=y-1.29-.36*sin(x*.69)-b;
 back=mix(back,vec3(.187,.477,.532),1.-smoothstep(.1,.135,line));
 float water=y-.98-a*.405-b*.26;
 back=mix(back,vec3(.055,.238,.328),1.-smoothstep(.05,.07,water));
 float streak=y-.565+.035*sin(x*3.7)+.087*sin(x*.5);
 back+=vec3(.33,.19,.066)*(1.-smoothstep(.018,.036,abs(water-.016)));
 back+=vec3(.29,.212,.097)*stripe118(streak*7.,.073)*smoothstep(.61,.76,noise2(vec2(floor(x*.76),floor(streak*7.+.5))))*(1.-smoothstep(-.12,.013,water));
 back*=.948+.044*panes(x*.46)-.026*stripe118(x*4.,.005);
 return back;
}
// Frosted silvering, with a local analytic reflection of the windows,
// timber and overhead lights. No second camera or fake reflected person.
vec3 silver118(vec3 p,vec3 ray){
 float t=(p.z<13.?19.:16.)/max(.08,ray.z);
 float x=p.x+ray.x*t,h=p.y+ray.y*t;
 float front=1.-smoothstep(3.,6.,abs(h-2.));
 float high=smoothstep(.15,1.87,h)*(1.-smoothstep(4.9,7.1,h));
 vec3 room=mix(vec3(.474,.529,.563),vec3(.779,.886,.896),high);
 room-=vec3(.089,.106,.105)*stripe118(x*.29,.017)*high;
 room=mix(room,level==2.?vec3(.757,.601,.452):vec3(.334,.402,.42),1.-smoothstep(-.66,.2,h));
 float tx=p.x+ray.x*4.4/max(.08,ray.y);
 float tz=p.z+ray.z*4.4/max(.08,ray.y);
 float lit=panes(tx*.113)*stripe118(tz*.18,.028)*smoothstep(.08,.39,ray.y);
 room+=.17*lit;
 room+=.041*stripe118((p.x+ray.x*3.1)*.21,.05)*front;
 return mix(room,vec3(.676,.787,.804),.46)+.036*ray.y;
}
vec3 waves118(vec2 wall){
 float x=wall.x-26.6,h=wall.y;
 float a=sin(.331*x-.54),b=sin(.572*x+1.17),c=sin(.236*x+3.31);
 vec3 outc=vec3(.908,.912,.899);
 float width=.033+min(.35,fwidth(h)*.51);
 float y0=h-3.74-a*.86-.31*b,y1=h-3.61+b*1.23-.42*c;
 float y2=h-7.27-a*1.51,y3=h-7.15+b*1.18;
 // Absolute distance to the centre avoids branch seams at crossings.
 float band1=1.-smoothstep(abs(y0-y1)*.5-width,abs(y0-y1)*.5+width,abs(y1+y0)*.5);
 float band2=1.-smoothstep(abs(y2-y3)*.5-width,abs(y2-y3)*.5+width,abs(y2+y3)*.5);
 outc=mix(outc,mix(vec3(.42,.63,.748),vec3(.21,.34,.48),smoothstep(-.85,1.2,b+c)),band1*.94);
 outc=mix(outc,mix(vec3(.324,.473,.627),vec3(.671,.813,.856),smoothstep(-.98,1.25,a-c)),band2);
 float upper=abs(h-9.8-1.6*c-.76*b);
 outc=mix(outc,vec3(.43,.632,.762),1.-smoothstep(.54-width,.54+width,upper));
 // Staggered ceramic panel lines and a blue skirting.
 outc=mix(vec3(.62,.716,.725),outc,smoothstep(.16,.19,h));
 outc-=.021*max(stripe118(wall.x*1.73,.004),stripe118(h*1.2,.003));
 return outc;
}
vec3 windows118(vec3 p,vec3 ray){
 float x=p.x,h=p.y;
 float hash=noise2(floor(vec2(x*.88,8.31)));
 float above=smoothstep(1.3,7.,h);
 vec3 sky=mix(vec3(.886,.937,.952),vec3(.624,.779,.864),above);
 float strip=step(.18,fract(x*.064));
 float sills=step(h,3.6+hash*.3+strip*1.91);
 float floorBand=smoothstep(.14,.2,fract(h*.49))*(1.-smoothstep(.83,.88,fract(h*.49)));
 vec3 wall=mix(vec3(.752,.776,.771),vec3(.523,.642,.701),floorBand*panes(x*.52));
 float z=x+ray.x*.76;
 float t=floor(z*.24);
 float crown=length(vec2(fract(z*.24)-.5,(h-.86-1.34*noise2(vec2(t,16.38)))*.227));
 float leaves=1.-smoothstep(.32,.45,crown+.095*noise2(floor(vec2(z,h)*9.)));
 vec3 backdrop=mix(sky,wall,sills*.813);
 backdrop=mix(backdrop,mix(vec3(.315,.509,.39),vec3(.605,.725,.454),noise2(floor(vec2(z,h)*3.))),leaves*.81);
 float veil=.163+.12*max(0.,ray.y)+.045*panes(x*.251);
 return mix(backdrop,vec3(1.,.993,.925),veil)+.05*(1.-smoothstep(.005,.026,abs(ray.y-.09)));
}
`;
export const poolLight118=`
  // A quiet tiled pool. Aim the reflected ray at the ceiling and the
  // eight-lane end wall. The original submerged T marks remain geometry.
  const vec2 centre=vec2(164.,26.6);
  vec2 a=q-centre;
  float t=clock111*.77;
  float w1=sin(dot(a,vec2(2.13,.76))+t);
  float w2=sin(dot(a,vec2(-1.113,4.79))+t*1.16+.34*w1);
  float w3=cos(dot(a,vec2(4.27,3.83))-t*.94+.42*w2);
  vec2 wave=vec2(w1-.65*w3,w2+w3*.71);
  vec2 tile=(a+wave*.022)*4.;
  float seam=max(stripe118(tile.x,.009),stripe118(tile.y,.009));
  vec2 rim=vec2(12.5,10.)-abs(a);
  float border=smoothstep(0.,.92,min(rim.x,rim.y));
  float ropeDist=abs(fract(a.y*.4+.5)-.5)*2.5;
  float line=1.-smoothstep(.048,.24,ropeDist);
  float foam=1.-smoothstep(.01,.24,abs(.47*w1+.31*w2+.22*w3));
  float fill=step(.46,vC.g);
  vec3 base=mix(vec3(.084,.242,.328),vec3(.148,.625,.717),fill);
  base*=.843+.098*border+.046*w1+.033*w2-.104*line-.101*seam;
  base+=vec3(.047,.078,.071)*foam*border;
  vec3 surface=normalize(vec3(.014*wave.x,1.,.018*wave.y));
  vec3 reflection=reflect(-eye,surface);
  float fresnel=pow(1.-max(.0,dot(eye,surface)),4.);
  float span=max(.001,reflection.x);
  float farWall=min(180.,max(0.,183.36-p.x)/span);
  float wallHeight=farWall*reflection.y;
  float wallZ=q.y+reflection.z*farWall;
  float show=step(.001,reflection.x)*(1.-smoothstep(10.,12.,wallHeight))*(1.-smoothstep(15.,17.,abs(wallZ-26.)));
  vec3 canopy=waves118(vec2(wallZ,wallHeight));
  vec2 ceiling=q+reflection.xz*11.4/max(.15,reflection.y);
  float strip=stripe118(ceiling.x*.25,.018)*panes(ceiling.y*.088);
  vec3 reflected=mix(vec3(.632,.802,.82)+strip*.24,canopy,show*.81);
  col=mix(base,reflected,.041+fresnel*.365);
  col+=.052*max(.0,w2)*foam;
  lit=1.;
`;
export const glazing118=`
  vec2 xy=vec2(side,p.y);
  float bay=fract(side*.422);
  float shade=noise2(floor(vec2(side*.422,level)));
  float glancing=.12+.46*spec;
  vec3 glass=mix(vec3(.362,.491,.547),vec3(.693,.829,.874),.42+.48*shade);
  float header=stripe118((h-.67)/3.97,.012);
  float mullion=stripe118(side*.422,.012);
  // The gallery overlooks the court through floor-height dark mullions.
  vec2 corridor=xy+ray.xy*1.86;
  float soffit=panes(corridor.x*.331)*stripe118(corridor.y*.641,.028);
  glass+=vec3(.35,.328,.283)*soffit;
  glass*=.903+.077*panes((side+.74)*.12);
  col=mix(glass,vec3(.83,.882,.914),glancing);
  col+=vec3(.099,.107,.110)*panes((side+ray.x*3.)*.109)*smoothstep(.54,.85,bay);
  col=mix(col,vec3(.122,.182,.235),.82*max(header,mullion));
  light=.42;lit=.983;
`;
