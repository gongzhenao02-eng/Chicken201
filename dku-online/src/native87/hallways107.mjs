import {stairBoom122} from './stairs122.mjs';
import {interiorArt118,art118Shader} from './interior-art118.mjs';
import {entrance122,glassUniforms122,portalShader122} from './windows122.mjs';
// These are the public, single-storey interiors. The immersive AB building
// and the eight independent residence scenes own their own floor and camera.
export function wallPlan(mask,w,h){
  // Compare rows a byte at a time. A changed bit marks a wall facing
  // the open cell, including the two outside edges of the map. Keep the
  // original horizontal-then-vertical ordering used by the instanced mesh.
  const result=[],columns=Array.from({length:w+1},()=>[]);
  const stride=Math.ceil(w/8),tail=w&7;
  // Packs are byte-aligned. Mask any padding in custom non-aligned plans.
  function read(bit,j){
    const b=bit>>3,r=bit&7;
    if(!tail)return mask[b];
    const chunk=(mask[b]>>r|mask[b+1]<<(8-r))&255;
    return tail&&j===stride-1?chunk&((1<<tail)-1):chunk;
  }
  function mark(list,axis,line,i,normal){
    const last=list[list.length-1];
    if(last&&last.normal===normal&&last.at===line-.5&&last.mid+(last.length+1)*.5===i){
      last.mid+=.5;last.length++;
    }else list.push({axis,at:line-.5,mid:i,length:1,normal});
  }
  for(let z=0;z<=h;z++){
    let left=0;
    for(let j=0;j<stride;j++){
      const bitIndex=z*w+j*8;
      const above=z?read(bitIndex-w,j):0,row=z<h?read(bitIndex,j):0;
      for(let diff=above^row;diff;diff&=diff-1){
        const bit=diff&-diff;
        mark(result,0,z,j*8+31-Math.clz32(bit),above&bit?1:-1);
      }
      const previous=(row<<1|left)&255;
      for(let diff=previous^row;diff;diff&=diff-1){
        const bit=diff&-diff,x=j*8+31-Math.clz32(bit);
        mark(columns[x],1,x,z,previous&bit?1:-1);
      }
      left=row>>7;
    }
    if(left)mark(columns[w],1,w,z,1);
  }
  for(const col of columns)for(const section of col)result.push(section);
  return result;
}

// A floor mask ends at the first riser. Blend the walkable volumes first.
// The door, fascia and rails still occupy real space on *both* sides of
// that boundary. A rigid lens cap in only the hall leaves a blind strip.
export function publicLens122(s,aim,sin,cos,angle,wanted,approach,header,pitch=angle){
  const weight=approach?.weight??0;
  let room=0;
  if(approach){
    room=approach.flight?stairBoom122(s,aim,sin,cos,angle,wanted,approach.flight):
      s.field111.spiralBoom(aim,sin,cos,angle,wanted);
  }
  const hall=weight>=1?room:publicBoom(s,aim,sin,cos,angle,wanted,pitch);
  // The sports spiral is a separate continuous model.
  if(approach&&!approach.flight){
    const cap=header?.(aim,sin,cos,angle,hall)??hall;
    return cap+(room-cap)*weight;
  }
  const arm=hall+(room-hall)*weight;
  if(!header)return arm;
  // The two lobby shells have different ceiling heights and only one
  // is resident at a time. Handover to the shared, two-storey shaft
  // before changing floors. Height is relative to the displayed floor.
  const t=s.atlas119?.flight?Math.min(1,Math.abs(aim.y-1.42)/.94):0;
  if(t>=1)return arm;
  const cap=header(aim,sin,cos,angle,arm);
  return cap+(arm-cap)*t*t*(3-2*t);
}

// The exact grid cast below still guards every wall. At a grazing angle
// a single corner can release the whole arm in one tick. Bound the close
// misses too. Each vertex occurs once on a horizontal boundary segment.
const sightCorners122=new WeakMap();
function softenCorners122(g,x,z,sin,cos,c,reach,projection){
  if(!g?.stairs?.length||c<=.000001)return reach;
  // The approach straddles two collision representations. Keep the
  // regular room framing beyond it, including views from desks at the
  // opposite end of a large building.
  let radius2=64;
  for(const st of g.stairs){
    const p=st.ends[g.level===st.lo?0:1].p;
    radius2=Math.min(radius2,(x-p[0])**2+(z-p[1])**2);
  }
  if(radius2>=64)return reach;
  let corners=sightCorners122.get(g);
  if(!corners){
    const points=[];
    for(const q of wallPlan(g.mask,g.w,g.h))if(!q.axis){
      const y=q.at/g.k;
      points.push((q.mid-q.length/2)/g.k,y,(q.mid+q.length/2)/g.k,y);
    }
    corners=new Float32Array(points);
    sightCorners122.set(g,corners);
  }
  let limit=(reach+.16)*c;
  for(let i=0;i<corners.length;i+=2){
    const u=corners[i]-x,v=corners[i+1]-z;
    if(Math.abs(u)>limit||Math.abs(v)>limit)continue;
    const dot=u*sin+v*cos;
    const radius=Math.sqrt(u*u+v*v);
    const sides=dot>0?Math.abs(v*sin-u*cos):radius;
    // A steep lens turns a centimetre in plan into several centimetres
    // on the arm. Bound the response in metres along the ray as well.
    const slope=Math.min(2.75,4.15*projection,5.2/Math.max(.001,radius));
    limit=Math.min(limit,radius+slope*sides+Math.min(1.18,2.4*projection)*(radius-dot));
  }
  const t=Math.min(1,(64-radius2)/44);
  return reach+(Math.max(0,limit/c-.16)-reach)*t*t*(3-2*t);
}

// In a small room even a 3.48 m minimum camera distance spans several walls.
// Traverse every crossed grid boundary, including short visits at corners.
export function publicBoom(s,aim,sin,cos,angle,wanted,pitch=angle){
  const k=s.data.meterScale,{w,h}=s.data.scenes[s.scene],grid=s.grids[s.scene];
  const u=aim.x*k,v=aim.z*k,dx=k*sin*Math.cos(angle),dz=k*cos*Math.cos(angle);
  let i=Math.round(u),j=Math.round(v);
  const stepX=dx<0?-1:1,stepZ=dz<0?-1:1;
  const strideX=dx?1/Math.abs(dx):Infinity,strideZ=dz?1/Math.abs(dz):Infinity;
  let tx=dx?(i+stepX*.5-u)/dx:Infinity,tz=dz?(j+stepZ*.5-v)/dz:Infinity;
  const open=(x,z)=>{
    const n=z*w+x;
    return x>=0&&z>=0&&x<w&&z<h&&!!(grid[n>>3]&(1<<(n&7)));
  };
  if(!open(i,j))return 0;
  const g=s.atlas119?.current,c=Math.cos(angle);
  const cap=angle>0?Math.min(wanted,Math.max(0,((g?.f.h??5.5)-.38-aim.y)/Math.sin(angle))):wanted;
  let limit=Math.min(cap,softenCorners122(g,aim.x,aim.z,sin,cos,c,wanted,Math.cos(pitch)));
  if(angle<0)limit=Math.min(limit,Math.max(0,(aim.y-.19)/-Math.sin(angle)));
  if(g?.stairs?.length&&angle===pitch&&pitch>.72&&c>0){
    // For nearly vertical views the first grid crossing can be almost
    // parallel to a long wall. Include the adjacent faces, even when
    // both corners are outside the projected arm. The bound reaches
    // the normal range before a cell leaves this neighbourhood.
    // Use the player's pitch, not the steeper, temporary recovery arm.
    const slope=(7+.56/(pitch-.72))*Math.max(1,.336/c);
    for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++)if(!open(a,b)){
      const x=Math.max(0,Math.abs(a-u)-.5),z=Math.max(0,Math.abs(b-v)-.5);
      const gap=Math.sqrt(x*x+z*z)/k;
      limit=Math.min(limit,gap*slope);
    }
  }
  function stop(d){
    // At a padded grid edge a steep ray may cross the cell in less
    // than a millimetre. Use only space we can verify against the
    // surveyed walls around the player. Headers are tested separately.
    if(!g?.stairs?.length||angle<.52||c<=0)return d;
    let gap=Math.min(.42,(angle-.52)*.53);
    for(let n=0;n<g.solidCount&&gap>d*c;n++){
      const [x,z,w,h,deg]=g.rects[n],a=aim.x-x,b=aim.z-z;
      if(Math.abs(a)>(w+h)*.5+.6||Math.abs(b)>(w+h)*.5+.6)continue;
      const r=deg*Math.PI/180,cs=Math.cos(r),sn=Math.sin(r);
      gap=Math.min(gap,Math.max(Math.abs(a*cs+b*sn)-w*.5,Math.abs(b*cs-a*sn)-h*.5)-.115);
    }
    return Math.min(cap,Math.max(d,gap/c));
  }
  while(Math.min(tx,tz)<limit+.16){
    const d=Math.min(tx,tz),a=tx<=tz,b=tz<=tx;
    if(a&&b&&(!open(i+stepX,j)||!open(i,j+stepZ)))return stop(Math.max(0,d-.16));
    if(a){i+=stepX;tx+=strideX;}
    if(b){j+=stepZ;tz+=strideZ;}
    if(!open(i,j))return stop(Math.max(0,d-.16));
  }
  return stop(limit);
}

function identity(id){
  if(id==='library')return [0,0x164d52,0xac7549];
  if(id==='sports-complex')return [1,0x164788,0xc88443];
  if(id==='water-pavilion')return [2,0x38635e,0x996845];
  if(id==='innovation-building'||id.includes('institute'))return [3,0x225a74,0x926451];
  if(id.includes('observatory'))return [4,0x223861,0x936049];
  if(id.includes('residence')||id.includes('employee')||id.includes('graduate')){
   const a=id.includes('employee')?[0x455f4c,0xb18b62]:id.includes('faculty')?[0x485d5d,0xa57a5b]:
     id.endsWith('-iv')?[0x734654,0xac7657]:id.endsWith('-iii')?[0x385675,0xb28761]:
     id.endsWith('-ii')?[0x416562,0xae815b]:[0x825341,0xb27750];
   return [5,...a];
 }
  if(id.includes('conference')||id.includes('administration'))return [6,0x334856,0x955e40];
  return [7,0x176b68,0xb07652];
}
const vertex=`
varying vec4 clip122;
varying vec3 P,N,box,local;
#ifdef CAMPUS_ART118
// Perspective interpolation can round a constant material index either way.
flat varying float role,label;
#else
varying float role,label;
#endif
uniform float cut;
#ifdef CAMPUS_ART118
flat varying vec3 finish118;
#endif
void main(){
 role=instanceColor.x;label=instanceColor.y;
 vec4 p=instanceMatrix*vec4(position,1.);
 // A door placard can fit between the character and the lens on arrival.
 // Drop the placard and its hangers before they could fill the frame.
 vec2 support=role==7.?instanceColor.yz:vec2(0.);
 if(role>=6.&&role<=7.&&distance(cameraPosition.xz,instanceMatrix[3].xz-support)<3.35){
   gl_Position=vec4(2.,2.,2.,1.);return;
 }
 #ifdef CAMPUS_ART118
 if(role>=9.){
   mat3 M=mat3(instanceMatrix);
   box=vec3(length(M[0]),length(M[1]),length(M[2]));
   float bottom=instanceMatrix[3].y-box.y*.5;
   // The plan retains the counters and their plinths. Suppress overhead
   // pieces in a cutaway or when a steep camera moves into a fitting.
   if((cut>.5&&instanceMatrix[3].y+box.y*.5>1.22)||
      (bottom>2.75&&cameraPosition.y>2.91&&
        all(lessThan(abs(cameraPosition-instanceMatrix[3].xyz),box*.5+vec3(.29))))){
     gl_Position=vec4(2.,2.,2.,1.);return;
   }
   float rgb=instanceColor.z;
   finish118=vec3(floor(rgb/65536.),mod(floor(rgb/256.),256.),mod(rgb,256.))/255.;
   P=p.xyz;N=normalize(M*normal);local=position;
   gl_Position=projectionMatrix*viewMatrix*p;clip122=gl_Position;return;
 }
 finish118=vec3(0.);
 #endif
 if(cut>.5&&role>0.5){
   if(role==1.)p.y=mix(.0,.86,position.y+.5);
   else if(role>=2.){gl_Position=vec4(2.,2.,2.,1.);return;}
 }
 box=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
 P=p.xyz;N=normal;local=position;
 gl_Position=projectionMatrix*viewMatrix*p;clip122=gl_Position;
}`;
const fragment=`
${portalShader122}
varying vec3 P,N,box,local;
#ifdef CAMPUS_ART118
// Perspective interpolation can round a constant material index either way.
flat varying float role,label;
#else
varying float role,label;
#endif
uniform vec3 wood,accent;
uniform vec2 player,texel,centre;
uniform sampler2D contact,signs;
uniform float labelCount;
uniform float theme,night,stars,cut,scale;
float hash(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
}
float line(float v,float period,float span){
 float px=clamp(fwidth(v),.0005,.5*period);
 return (1.-smoothstep(span,span+px,abs(mod(v+.5*period,period)-.5*period)))*min(1.,span*2.5/px);
}
float lightAt(vec2 q){
 vec2 k=abs(mod(q+vec2(4.,3.),vec2(8.,6.))-vec2(4.,3.));
 return exp(-.22*dot(k,k));
}
#ifdef CAMPUS_ART118
${art118Shader}
#endif
void main(){
 vec3 cream=vec3(.89,.86,.8),brass=vec3(.86,.66,.39),ink=accent*.58;
 vec3 hot=vec3(1.,.91,.695);
 vec2 q=P.xz;float y=P.y,d=length(cameraPosition-P);
 float bath=lightAt(q);
 vec3 c;
 float through=0.;
 if(role<.5){
   vec2 st=(q*scale+.5)*texel;
   float shade=texture2D(contact,st).r;
   float grit=hash(floor(q*230.))-.5;
   #ifdef CAMPUS_ART118
   if(venue<8.){
   vec3 ray=normalize(P-cameraPosition);
   vec2 projected=q+(5.45/max(.12,-ray.y))*ray.xz;
   c=floor118(q,bath,shade,grit,projected,smoothstep(.13,.82,-ray.y));
   }else
   #endif
   {
   bool timber=theme==0.||theme==1.||theme==2.||theme==5.;
   vec2 panel=vec2(q.x+.73*floor(q.y/.236),q.y);
   float variation=hash(floor(panel/vec2(1.93,.236)));
   if(timber){
     float grain=sin(174.*q.y+1.5*sin(q.x*3.18+q.y*14.))*.016;
     c=mix(wood,cream,.38+.125*variation)+grain;
     c-=.087*max(line(q.y,.236,.0035),line(panel.x,1.93,.004));
   }else{
     c=mix(cream,vec3(.515,.593,.62),.26+hash(floor(q/1.2))*.12);
     c-=.12*max(line(q.y,1.2,.006),line(q.x,1.2,.006));
   }
   float seam=max(line(q.x,16.,.046),line(q.y,12.,.046));
   float edge=max(line(q.x-.116,16.,.012),line(q.y-.116,12.,.012));
   c=mix(c,accent,.69*seam);c=mix(c,brass,edge*.88);
   if(theme==1.){
     vec2 localFloor=q-centre;
     float ring=length(localFloor);
     float stripe=max(1.-smoothstep(.034,.071,abs(ring-3.6)),1.-smoothstep(.032,.075,abs(localFloor.x)));
     c=mix(c,accent,.48*(1.-smoothstep(3.54,3.69,ring)));
     c=mix(c,cream,stripe*.95);
   }
   if(theme==2.){
     float ripple=sin(q.y*8.+sin(q.x*2.5))+cos(q.x*3.65+q.y*4.);
     c+=vec3(.014,.054,.065)*smoothstep(.7,1.8,ripple);
   }
   if(theme==3.||theme==6.)c=mix(c,accent,.095*smoothstep(4.5,5.5,abs(mod(q.y,12.)-6.)));
   float slot=abs(mod(q.x+.67*q.y,8.)-4.);
   float windowLight=smoothstep(.18,.32,slot)*(1.-smoothstep(2.55,2.72,slot));
   windowLight*=.28+.72*smoothstep(.08,.135,abs(mod(slot,.78)-.39));
   c*=.61+.26*shade+.14*bath;
   c+=hot*(.075*windowLight*(1.-max(night,stars)));
   c+=hot*.078*bath+grit*.022;
   vec2 under=q-player;
   c*=1.-.44*exp(-dot(under,under)*6.5);
   vec3 ray=normalize(P-cameraPosition);
   vec2 reflected=q+(5.45/max(.12,-ray.y))*ray.xz;
   c+=hot*.121*lightAt(reflected)*smoothstep(.13,.82,-ray.y);
   #ifdef CAMPUS_ART118
   if(theme==2.){
     float sun=1.-max(night,stars);
     float shadow=line(q.x+q.y*.634,1.771,.093)*.5+line(q.x+q.y*.634,7.084,.193)*.317;
     float shimmer=.5+.5*cos(reflected.x*.477+3.211*sin(q.y+q.x*.122));
     c+=vec3(.056,.133,.164)*sun*(1.-shadow)*(.75+.351*shimmer);
     c-=vec3(.067,.06,.041)*shadow*sun;
   }
   #endif
   }
 }else if(role<1.5){
   bool along=box.x>=box.z;
   float u=along?q.x:q.y,span=max(box.x,box.z);
   float beam=exp(-.55*pow(abs(mod(u+2.,4.)-2.),2.));
   float wall=.77+.115*sin(y*.63)+.16*beam;
   c=cream*wall;
   if(y<.86){
     c=mix(accent,wood,.32+.05*sin(31.*u));
     c*=.82+.2*y;
     c-=.075*line(u,.36,.006);
   }else if(y>4.14){
     c=wood*(.78+.08*sin(25.*u)+.04*sin(77.*u));
     c-=.16*line(u,.21,.009);
   }else if(span>3.1&&abs((along?local.x:local.z)*span)<span*.5-.135){
     float side=abs(mod(u,3.6)-1.8);
     float bay=hash(vec2(floor(u/3.6),floor((along?q.y:q.x)*2.)));
     float v=y-.86;
     if(theme==0.&&bay<.65){
       // Recessed library stacks. Each bay has its own shelf heights and bindings.
       float row=floor(v/.46),s=mod(v,.46);
       float ix=floor(u/.082+row*1.75);
       float seed=hash(vec2(ix,row));
       c=ink*.68;
       if(s<.038)c=wood*(.82+.43*smoothstep(.012,.035,s));
       else if(s<.265+seed*.167){
         c=mix(accent,vec3(.77,.325,.18),seed);
         c=mix(c,vec3(.85,.735,.52),.61*hash(vec2(row+7.,ix)));
         if(mod(s+.028*seed,.205)<.015)c=mix(c,brass,.87);
         c*=.76+.24*hash(vec2(ix,row+9.));
         c-=.14*line(u+row*1.75*.082,.082,.006);
       }
       if(side>1.74)c=wood;
     }else if(theme==2.||bay<.47||theme==4.){
       // Frosted clerestory panels with a view-dependent highlight.
       vec3 V=normalize(cameraPosition-P);
       float sheen=pow(1.-abs(dot(V,N)),3.);
       vec3 glass=mix(vec3(.23,.43,.48),vec3(.78,.875,.9),smoothstep(.15,3.,v));
       glass=mix(glass,vec3(.09,.19,.32)+.086*beam,max(night,stars));
       c=glass+.087*sheen+.043*sin(5.*V.x+4.*V.z);
       if(v<.88)c=mix(c,accent,.22);
       if(v>.97&&v<1.04)c+=.135;
       if(side>1.762||abs(v-2.65)<.027||line(u,1.2,.022)>.6)c=ink;
       else if(theme==5.&&abs(v-1.005)>.039){
        // Keep an entire 3.6 m bay on the same finish. A radial cutoff
        // half-way through a pane used to bisect the last piece of glass.
        vec3 panel=P;
        if(along)panel.x=floor(u/3.6)*3.6+1.8;
        else panel.z=floor(u/3.6)*3.6+1.8;
        through=clearPane122(panel,.204)*(.907-.236*sheen);
       }
     }else{
       c=mix(cream,wood,.115)*wall;
       c-=.115*line(u,1.2,.013);
       if(side>1.39)c=wood*(.85+.11*sin(74.*u));
       if(side>1.39)c-=.13*line(u,.105,.011);
       if(side<1.12&&v>.55&&v<2.44&&bay>.76){
         float mark=step(v,1.54+.3*sin(u*2.1)+.3*cos(u*3.75));
         if(bay>.91)mark=smoothstep(.6,.64,length(vec2(side,v-1.45)));
         else if(bay>.84)mark=step(.41,fract(v+.38*side+floor(u/4.)));
         c=mix(cream,accent,.23+.74*mark);
         if(length(vec2(side-.38,v-1.8))<.21)c=brass;
         if(theme==3.)c=mix(c,accent,.88*line(v+side,.24,.015));
         if(side>1.075||v<.59||v>2.4)c=ink;
       }
     }
   }
   if(y<.105)c=ink;
   if(abs(y-.866)<.039||abs(y-4.15)<.047)c=brass;
   if(abs(y-4.26)<.037)c=hot;
   c*=.76+.24*smoothstep(0.,.35,y);
   #ifdef CAMPUS_ART118
   if(theme==2.&&cut<.5&&y>.154&&y<4.642){
     // Glazing follows the short facets of the curved pavilion too. The
     // solid jambs, thresholds and collision edges remain exactly in place.
     float reveal=span*(.5-abs(along?local.x:local.z));
     float bar=max(line(u,1.758,.024),1.-smoothstep(.032,.052,abs(y-3.754)));
     c=mix(reflectedShore118(u),vec3(.247,.346,.361),max(bar,1.-smoothstep(.032,.064,reveal)));
   }
   #endif
 }else if(role<2.5){
   c=mix(cream,vec3(.53,.56,.59),.23);
   c-=.067*max(line(q.x,1.2,.006),line(q.y,1.2,.006));
   c+=hot*.192*bath;
   if(theme==4.){c=accent*.76;if(hash(floor(q*6.))>.979)c=hot;}
   if(theme==2.)c=mix(wood,brass,.22+.085*sin(q.x*34.));
   if(theme==3.||theme==1.)c=mix(c,vec3(.83,.93,.98),.84*smoothstep(.8,1.,sin(q.x*.78)));
   if(theme==6.)c=mix(c,wood,.18+.12*line(q.y,.36,.04));
   #ifdef CAMPUS_ART118
   if(venue==6.)c=vec3(.894,.903,.911)+.074*bath-.145*max(line(q.x,.916,.007),line(q.y,.916,.007));
   #endif
 }else if(role<3.5){
   #ifdef CAMPUS_ART118
   if(venue<8.)c=y>3.5?vec3(.822,.829,.824)*(.92+.068*N.y):mix(wood,accent,.35);
   else
   #endif
   c=mix(wood,accent,.35)*(.77+.16*abs(N.x+N.z));
 }else if(role<4.5){
   c=hot*1.18;
 }else if(role<5.5){
   c=mix(accent,cream,.11);
   if(abs(local.y)>.435)c=brass;
 }else if(role<6.5){
   bool side=box.x<box.z;
   float front=side?N.x:N.z;
   float a=side?-local.z:local.x;
   c=abs(front)>.5?texture2D(signs,vec2(a*front+.5,1.-(label+.5-local.y)/labelCount)).rgb:ink;
 }else if(role<7.5){
   c=mix(ink,brass,.38);
 #ifdef CAMPUS_ART118
 }else if(role>=9.){
   c=art118(y,bath,d);
 #endif
 }else if(role>8.25){
   vec3 view=normalize(cameraPosition-P);
   float fresnel=pow(1.-clamp(abs(dot(view,N)),0.,1.),3.);
   float polish=.5+.5*sin(P.y*17.+P.x*4.7+P.z*4.7+view.y*8.);
   vec3 metal=mix(vec3(.414,.461,.48),vec3(.774,.806,.81),polish);
   c=label<1.5?metal:label<2.5?mix(ink,metal,.27):label<3.5?brass*(.8+.25*polish):wood;
   c*=.93+.135*N.y;
   c+=.18*fresnel+.065*bath;
 }else{
   // Fluted glass leaves, metal rails and a band of safety glazing.
   float a=box.x<box.z?local.z:local.x;
   float pane=abs(a)*2.;
   c=mix(vec3(.18,.34,.39),vec3(.83,.93,.96),smoothstep(.2,2.65,y));
   c*=1.-.59*max(night,stars);
   c+=.022*sin(332.*a)+.11*smoothstep(.76,.92,sin(8.*a+y*2.6));
   if(abs(y-1.46)<.064||abs(y-1.345)<.014)c=mix(cream,accent,.24);
   if(pane<.032||pane>.948||y<.17||y>2.59)c=ink;
   if(theme==5.||theme==1.){
     vec3 V=normalize(cameraPosition-P);
     float sheen=pow(1.-clamp(abs(dot(V,N)),0.,1.),3.);
     float strip=smoothstep(.047,.058,pane)*(1.-smoothstep(.18,.2,pane));
     c+=.112*sheen+.055*sin(9.*V.y+4.*V.x+3.*V.z);
     c*=1.-.11*strip*smoothstep(.86,.94,y)*(1.-smoothstep(1.4,1.48,y));
     c*=.89+.11*smoothstep(.0,.09,abs(pane-.95));
     if(pane>.032&&pane<.948&&y>.17&&y<2.59){
      float band=abs(y-1.46)<.064||abs(y-1.345)<.014?.20:.925;
      through=clearPane122(P,.093)*band*(1.-.168*sheen);
     }
   }else if(abs(pane-.107)<.014&&y>.77&&y<1.32)c=brass;
 }
 if(role!=4.)c*=mix(vec3(1.),vec3(.78,.735,.72),night);
 if(stars>.5)c=mix(c,c*vec3(.47,.67,1.3)+vec3(.03,.04,.12)*bath,role==4.?.12:.72);
 c=mix(c,mix(vec3(.77,.795,.81),vec3(.18,.27,.37),max(stars,night)),.34*smoothstep(38.,142.,d));
 if(through>.002)c=mix(c,outside122(),through);
 gl_FragColor=vec4(c,1.);
}`;

// Reuse the exact walk bitmap as an ambient-occlusion field. Compute two
// short chamfer passes once on entry, never sample the grid per frame.
function contactField(mask,w,h){
  const a=new Uint8Array(w*h);
  for(let i=0;i<a.length;i++)if(mask[i>>3]&(1<<(i&7))){
    a[i]=Math.min(255,46+(i%w?a[i-1]:0),46+(i>=w?a[i-w]:0));
  }
  for(let i=a.length-1;i>=0;i--)if(a[i]){
    a[i]=Math.min(a[i],46+(i%w<w-1?a[i+1]:0),46+(i<a.length-w?a[i+w]:0));
  }
  return a;
}
// Keep the room numbers and door identifiers stable when relabelling the atlas.
export const rooms112={
 'IT 服务台':'IT Help Desk','事务接待区':'Reception','会务接待区':'Conference Reception','会议室':'Meeting Room',
 '住宿咨询处':'Housing Information','住宿求助台':'Housing Help Desk','住户休息区':'Resident Lounge','住户会客区':'Guest Lounge',
 '借还书服务区':'Borrow & Return','公共休息区':'Common Room','公共厨房':'Shared Kitchen','取餐档口':'Food Pickup',
 '后勤接洽处':'Facilities Desk','器材借用区':'Equipment Loans','场馆服务台':'Reception','多功能活动室':'Multipurpose Room',
 '宿舍公共客厅':'Residence Lounge','宿舍打印区':'Residence Printing','宿舍活动室':'Residence Activities',
 '小组会议室':'Group Meeting Room','小组预约室':'Group Study Room','工单处理区':'Service Requests',
 '打印与制作区':'Print & Fabrication','打印区':'Printing','教学研讨室':'Seminar Room',
 '新书与期刊阅览区':'New Books & Journals','普通教室':'Classroom','普通教室 A':'Classroom A','普通教室 B':'Classroom B',
 '来访洽谈室':'Visitor Meeting Room','校园导览展示区':'Campus Information','洗衣区':'Laundry',
 '活动准备室':'Event Preparation','活动咨询台':'Events Desk','活动室':'Activity Room','活动等候区':'Event Waiting Area',
 '湖景休息区':'Lakeside Lounge','研究汇报室':'Research Presentations','等候区':'Waiting Area','自习室':'Study Room',
 '茶歇区':'Refreshments','西侧打印区':'West Printing','观测准备区':'Observation Prep',
 '访客咨询区':'Visitor Information','访客等候区':'Visitor Waiting Area','课前集合区':'Class Meeting Point',
 '课堂签到区':'Class Check-In','邮件领取处':'Mail Pickup','项目会议室':'Project Meeting Room',
 '项目展台':'Project Showcase','项目教室':'Project Classroom','项目讨论区':'Project Discussion','餐饮服务区':'Dining'
};
function signSheet(T,labels,locale){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=80*labels.length;
  const c=canvas.getContext('2d');
  const map=new T.CanvasTexture(canvas);
  map.anisotropy=2;
  let edition;
  function sync(){
    const lang=locale?.lang||'zh';
    if(lang===edition)return;
    edition=lang;
    c.fillStyle='#142d38';c.fillRect(0,0,canvas.width,canvas.height);
    for(let i=0;i<labels.length;i++){
      const y=i*80,[original,n,en]=labels[i];
      const name=lang==='en'?(en||rooms112[original]||original):original;
      const number=n==='EXIT'&&lang==='zh'?'出口':n;
      c.fillStyle='#ddba77';c.fillRect(0,y,512,3);
      c.textBaseline='middle';c.textAlign='left';c.font='600 30px system-ui,sans-serif';
      c.fillStyle='#fff7e5';c.fillText(name,22,y+40,350);
      c.fillStyle='#77e8c7';c.fillRect(388,y+19,2,42);c.textAlign='center';
      c.font='bold 28px system-ui,sans-serif';c.fillText(number,451,y+40,84);
    }
    map.needsUpdate=true;
  }
  sync();
  return {map,sync};
}

// Stop at the first solid cell along the door normal. A recessed panel
// requires the entire aperture to share the same uninterrupted wall.
export function doorWall(mask,w,h,{inside,dx,dy,width}){
  const x=Math.round(inside.x),z=Math.round(inside.y);
  const free=(d,t)=>{
    const a=x+d*dx+t*dy,b=z+d*dy+t*dx,i=b*w+a;
    return a>=0&&a<w&&b>=0&&b<h&&!!(mask[i>>3]&(1<<(i&7)));
  };
  let d=0;
  while(d<=7&&free(d+1,0))d++;
  if(d>7)return null;
  for(let t=-Math.ceil(width/2);t<=Math.ceil(width/2);t++)
    if(!free(d,t)||free(d+1,t))return null;
  return {x:x+(d+.5)*dx,z:z+(d+.5)*dy};
}

// The original 3.6 m wall rhythm, indexed from the world origin. Pick
// recesses on long, solid runs with clear approach sight lines. Coordinates
// are [axis, outward normal, stand-grid boundary, bay]. Leave the glazed
// entrance strip (including both sidelights) and existing activity bays
// intact. The furniture and finishes are illustrative.
const readingWalls122={
  'employee-center-courtyard-i':[[1,-1,169.5,2],[0,1,41.5,11],[1,1,19.5,12],[1,-1,242.5,13],[0,1,41.5,26]],
  'employee-center-courtyard-ii':[[0,-1,109.5,16],[1,1,130.5,17],[0,1,39.5,18]],
  'faculty-residence-quad-north':[[1,-1,2.5,1],[0,1,36.5,6]],
  'faculty-residence-quad-west':[[1,-1,123.5,2],[1,1,42.5,3],[1,-1,133.5,4],[0,-1,79.5,6],[1,-1,19.5,12],
    [1,-1,103.5,12],[0,1,112.5,15],[0,-1,79.5,20],[0,-1,2.5,21]],
  'residence-hall':[[0,-1,100.5,2],[1,1,39.5,16],[0,1,20.5,28],[0,-1,100.5,46]],
  'undergraduate-student-residence-courtyard-i':[[0,1,178.5,1],[1,-1,205.5,5],[0,1,28.5,13],
    [0,-1,166.5,14],[1,1,29.5,19],[0,-1,15.5,27]],
  'undergraduate-student-residence-courtyard-ii':[[0,-1,2.5,2],[1,1,31.5,4],[0,-1,166.5,13],
    [1,-1,209.5,18],[0,1,28.5,19],[0,1,165.5,28]],
  'undergraduate-student-residence-courtyard-iii':[[0,-1,30.5,1],[0,1,38.5,18],[0,-1,131.5,21],[0,1,173.5,35]],
  'undergraduate-student-residence-courtyard-iv':[[1,-1,86.5,2],[0,1,42.5,3],[1,1,42.5,3],
    [0,1,41.5,15],[0,-1,141.5,18],[0,1,186.5,31]]
};
function readingNiche122(add,axis,n,edge,i,accent,oak){
  const centre=3.6*(i+.5),flip=i%2?-1:1;
  const put=(u,y,v,w,h,d,color,role=9,option=0)=>{
    const a=centre+u*flip,b=edge+n*v;
    add(role,axis?b:a,y,axis?a:b,axis?d:w,h,axis?w:d,option,color);
  };
  const walnut=0x79513c,ink=0x26374a,brass=0xd6b173,paper=0xf2e8d5,linen=0xd2bb99;
  // Panels and a soft light integrated into the soffit. All depths are
  // positive, even at the outermost lip of the upholstered seat.
  put(0,2.78,.861,3.602,5.56,.089,paper);
  put(0,.044,.438,3.604,.114,.872,ink);
  put(0,4.385,.411,3.602,2.365,.804,oak,10);
  for(let j=-9;j<=9;j++)put(j*.184,4.381,.022,.033,2.348,.039,walnut,10);
  for(const side of [-1,1]){
    put(side*1.735,1.613,.429,.13,3.226,.846,walnut,10);
    put(side*1.735,1.612,.018,.098,3.22,.021,oak,10);
    put(side*1.651,1.6,.065,.034,3.2,.108,brass);
  }
  put(0,3.137,.424,3.596,.146,.836,walnut,10);
  put(0,3.045,.245,3.204,.038,.162,0xffedca,11);
  put(0,2.902,.718,3.324,.318,.227,accent);
  put(0,2.747,.583,3.316,.028,.045,brass);
  // Slender bookcase with a closed lower cabinet and task light.
  put(-1.074,1.402,.789,1.144,2.68,.069,ink);
  put(-.504,1.409,.529,.074,2.668,.619,oak,10);
  put(-1.078,.434,.525,1.081,.683,.622,walnut,10);
  for(const side of [-1,1]){
    put(-1.078+side*.268,.431,.181,.525,.664,.066,oak,10);
    put(-1.078+side*.067,.629,.132,.066,.036,.037,brass);
  }
  for(let row=0;row<5;row++){
    const y=.791+row*.462;
    put(-1.079,y,.521,1.115,.039,.613,oak,10);
    if(row<4)put(-1.078,y+.208,.475,1.032,.377,.348,paper,12,row+i);
  }
  put(-1.073,2.707,.325,1.055,.046,.408,walnut,10);
  put(-1.073,2.662,.338,1.014,.044,.196,0xffecc2,11);
  // Piped cushions, inset kick and a narrow ledge for the framed prints.
  put(.602,.214,.51,2.088,.226,.614,walnut,10);
  put(.602,.326,.422,2.103,.072,.777,oak,10);
  put(.602,.304,.029,2.098,.021,.019,brass);
  for(let j=-1;j<=1;j++){
    const a=.602+j*.698,c=j===0&&i%3===1?linen:accent;
    put(a,.435,.345,.682,.146,.591,c);
    put(a,.473,.046,.666,.011,.014,linen);
    put(a,.797,.684,.681,.821,.21,c);
    put(a,1.203,.684,.682,.019,.218,linen);
  }
  put(.591,1.274,.647,2.13,.069,.37,oak,10);
  put(.591,1.325,.477,2.116,.054,.026,brass);
  const count=i%3===0?1:2,w=count===1?1.714:.831;
  for(let j=0;j<count;j++){
    const x=.591+(j-(count-1)/2)*.954;
    put(x,1.995,.74,w,1.157,.125,walnut,10);
    put(x,1.995,.659,w-.065,1.091,.044,paper,i%3===0?19:25,(i+j)%4);
  }
}

// The shared lobbies use the same instanced material. Only link it on
// approach. Enqueuing it at boot competes with the first campus frame.
// The 60 m radius includes the setback of the inner-court doors; from
// those doors the closest public threshold can be about 26 m away.
export function lobbyApproach122(s,prepare){
  const k=s.data.meterScale;
  const points=s.data.doors.filter(d=>d.active&&d.outside&&
    Number.isFinite(d.outside.x)&&Number.isFinite(d.outside.y)&&
    /^(?:undergraduate-student-residence-courtyard-|employee-center-courtyard-|faculty-residence-quad-|residence-hall$)/.test(d.scene)
  ).map(d=>d.outside);
  if(!(k>0)||!points.length)return null;
  const reach=(60*k)**2,step=(2*k)**2;
  let x=Infinity,y=Infinity,done=false,release;
  return {
    update(){
      if(done||s.scene!=='campus'||s.prefs.quality==='mobile')return;
      if(!Number.isFinite(s.x)||!Number.isFinite(s.y))return;
      if((s.x-x)**2+(s.y-y)**2<step||document.hidden)return;
      x=s.x;y=s.y;
      for(const p of points){
        if((x-p.x)**2+(y-p.y)**2>reach)continue;
        done=true;
        release=prepare(T=>shellMaterial122(T,{},true));
        break;
      }
    },
    dispose(){done=true;release?.();release=null;}
  };
}
function shellMaterial122(T,uniforms,art){
  return new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,defines:art?{CAMPUS_ART118:1}:{}});
}
export function publicInterior(T,cube,s,id,locale){
  const {meterScale:k}=s.data,info=s.data.scenes[id],{w,h,rooms}=info,mask=s.grids[id];
  const [theme,primary,timber]=identity(id);
  const bars=[],labels=[],panes=[];
  function add(role,x,y,z,a,b,c,label=0,offset=0,yaw=0,roll=0){
    bars.push([role,x,y,z,a,b,c,label,offset,yaw,roll]);
  }
  const art=interiorArt118(s,id,add,labels);
  // Only the two wall-attached desks need a revised lining. Door placement,
  // contact shading and the camera always use the unmodified walk grid.
  const walls=wallPlan(art?.lining||mask,w,h);
  // All wall centres are on the obstructed side of a cell edge. The sill
  // lip covers the gap from the wood slabs up to the recessed wall face.
  const niches=art&&readingWalls122[id];
  for(const section of walls){
    if(art?.wall(section))continue;
    const {axis,at,mid,length,normal}=section;
    const left=(mid-length/2)/k,end=(mid+length/2)/k;
    let start=left;
    if(niches)for(const [dir,n,line,i] of niches){
      if(axis!==dir||n!==normal||at!==line)continue;
      const low=3.6*i,high=low+3.6;
      if(low<start||high>end)continue;
      cladding(axis,normal,at,(start+low)*.5,low-start+.094);
      readingNiche122(add,axis,n,at/k,i,primary,timber);
      start=high;
    }
    if(start===left)cladding(axis,normal,at,mid/k,length/k+.094);
    else cladding(axis,normal,at,(start+end)*.5,end-start+.094);
  }
  function cladding(axis,normal,at,a,len){
    const b=at/k+normal*.115;
    const strip=(role,height,depth,span,rise,gauge)=>{
      if(axis)add(role,depth,height,a,gauge,rise,span);
      else add(role,a,height,depth,span,rise,gauge);
    };
    strip(1,2.78,b,len,5.56,.15);
    if(len>1.85){
      strip(3,.87,b-normal*.064,len-.09,.065,.092);
      strip(4,4.225,b-normal*.068,len-.1,.045,.079);
      if(theme===5){
        // Anodised kick plate, wainscot cap and shadow gap meet the
        // existing chamfered floor. Stay on the closed side of the grid.
        strip(3,.075,b-normal*.086,len-.044,.136,.052);
        strip(3,.806,b-normal*.078,len-.081,.046,.061);
        strip(3,5.356,b-normal*.067,len-.06,.283,.076);
      }
    }
  }
  for(const v of info.boxes.ebdabc)add(0,...v);
  add(2,w/(2*k),5.64,h/(2*k),w/k+3,.2,h/k+3);
  function open(x,z){
    const col=Math.round(x*k),row=Math.round(z*k),i=row*w+col;
    return col>=0&&col<w&&row>=0&&row<h&&!!(mask[i>>3]&(1<<(i&7)));
  }
  for(let z=0;z<h/k;z+=6){
    add(3,w*.5/k,5.397,z,w/k+.52,.3,.19);
    for(let x=0;x<w/k;x+=8)if(open(x,z)){
      add(3,x,5.19,z,3.72,.14,.41);
      add(4,x,5.11,z,3.56,.036,.318);
    }
  }
  for(let x=0;x<=w/k;x+=8){
    add(3,x,5.437,h*.5/k,.146,.205,h/k+.32);
    if(theme===0||theme===5)for(let i=1;i<=3;i++)add(3,x+i*2,5.49,h*.5/k,.064,.12,h/k+.32);
  }
  // Suspended pendants and baffle banks have no footprint on the walk map.
  for(let z=3;z<h/k;z+=12)for(let x=4;x<w/k;x+=16)if(open(x,z)){
    if(theme===6||theme===5||theme===2||theme===0){
      const count=theme===6?5:3;
      for(let i=0;i<count;i++){
        const a=x+(i-(count-1)*.5)*.59,base=3.85+(i%3)*.175;
        add(3,a,(5.5+base)*.5,z,.028,5.5-base,.028);
        add(3,a,base+.116,z,.41,.26,.41);
        add(4,a,base-.08,z,.366,.14,.366);
      }
    }else if(theme===3||theme===7){
      for(let i=-3;i<=3;i++)add(i===0?4:3,x+i*.32,4.97,z,.083,.255,3.81);
    }
  }
  // Fixtures above head height remain outside the movement cylinder.
  function sign(x,z,side,name,no,width,en){
    const label=labels.length;
    labels.push([name,no,en]);
    const along=side?0:1,across=side?1:0;
    add(6,x,2.985,z,side?.1:width,.562,side?width:.1,label);
    for(const dir of [-1,1])add(7,x+dir*along*width*.37,4.406,z+dir*across*width*.37,.032,2.28,.032,dir*along*width*.37,dir*across*width*.37);
  }
  for(const key of info.doors){
    const d=s.doors[key];if(!d?.active)continue;
    const {x,y}=d.inside,{dx,dy}=d,side=!!dx;
    const mid=doorWall(mask,w,h,d);
    const en=globalThis.CampusWords?.['target.'+key+'.title']?.[1];
    if(mid){
      // Align the exit art to the wall. The ground strip still marks the
      // actual interaction plane, a few steps in front of the doors.
      const X=mid.x/k,Z=mid.z/k,width=d.width/k;
      if(theme===5||id==='sports-complex'){
        const p=entrance122(d,mid,k);
        if(p)panes.push(p);
      }
      add(8,X,1.34,Z,side?.04:width,2.68,side?width:.04);
      add(4,X,2.692,Z,side?.1:width,.02,side?width:.1);
      if(theme===5){
        // Paired glazed leaves. Return the jambs into the wall instead
        // of widening a door, moving the interaction plane or its signs.
        const bar=(metal,u,h,inset,span,rise,depth)=>add(8.5,
          X+(side?0:u)+dx*inset,h,Z+(side?u:0)+dy*inset,
          side?depth:span,rise,side?span:depth,metal);
        bar(2,0,2.607,.012,width+.117,.133,.164);
        bar(1,0,2.607,-.074,width+.132,.054,.019);
        bar(2,0,1.273,-.018,.05,2.543,.049);
        bar(1,0,.025,.006,width+.108,.042,.171);
        for(const leaf of [-1,1]){
          const end=leaf*(width*.5-.023),grip=leaf*Math.min(.136,width*.118);
          bar(2,end,1.29,.013,.112,2.57,.158);
          bar(1,end,1.29,-.069,.047,2.57,.014);
          bar(1,leaf*width*.249,.105,-.024,width*.456,.113,.026);
          for(const h of [.853,1.281]){
            bar(1,grip,h,-.063,.041,.038,.086);
            bar(3,grip,h,-.033,.067,.064,.026);
          }
          bar(1,grip,1.067,-.114,.035,.545,.037);
          bar(2,leaf*width*.35,2.46,-.071,.30,.074,.091);
          bar(3,leaf*width*.35,2.417,-.076,.215,.013,.05);
        }
      }
      sign(X-dx*.045,Z-dy*.045,side,d.title,'EXIT',width+.19,en);
    }else sign(x/k,y/k,side,d.title,'EXIT',3.24,en);
  }
  for(const [i,room] of rooms.entries()){
    const path=room.approach?.[0]??room.bounds[0];
    if(!path?.length)continue;
    let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;
    for(const [x,y] of path){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y);}
    const x=(a+c)*.5/k,z=(b+d)*.5/k;
    if(!open(x,z))continue;
    const side=c-a<d-b;
    sign(x,z,side,room.name,String(i+1).padStart(2,'0'),3.56);
    add(4,x,4.19,z,side?.14:4.6,.087,side?4.6:.14);
  }
  art?.finish();
  if(!labels.length)labels.push(['DKU','01']);
  const {map:atlas,sync}=signSheet(T,labels,locale);
  const ao=new T.DataTexture(contactField(mask,w,h),w,h,T.RedFormat);
  ao.magFilter=ao.minFilter=T.LinearFilter;ao.needsUpdate=true;
  const uniforms={...glassUniforms122(T),centre:{value:new T.Vector2(w*.5/k,h*.5/k)},contact:{value:ao},texel:{value:new T.Vector2(1/w,1/h)},player:{value:new T.Vector2()},
    signs:{value:atlas},labelCount:{value:labels.length},scale:{value:k},theme:{value:theme},
    wood:{value:new T.Color(timber).convertLinearToSRGB()},accent:{value:new T.Color(primary).convertLinearToSRGB()},
    night:{value:0},stars:{value:0},cut:{value:0}};
  if(art)uniforms.venue={value:art.venue};
  const mat=shellMaterial122(T,uniforms,art);
  const mesh=new T.InstancedMesh(cube,mat,bars.length);
  const matrix=new T.Matrix4(),rgb=new T.Color();
  const size=new T.Vector3(),angles=new T.Euler();
  for(const [i,[role,x,y,z,a,b,c,label,offset,yaw,roll]] of bars.entries()){
    if(yaw||roll)matrix.makeRotationFromEuler(angles.set(0,yaw,roll,'YXZ')).scale(size.set(a,b,c));
    else matrix.makeScale(a,b,c);
    mesh.setMatrixAt(i,matrix.setPosition(x,y,z));
    mesh.setColorAt(i,rgb.setRGB(role,label,offset));
  }
  mesh.name='Public interior · '+id;
  if(panes.length)mesh.userData.vista122={code:id,level:0,height:0,panes};
  mesh.userData.sync=sync;
  mesh.userData.roomBytes=canvasBytes(atlas)+w*h+2*mesh.instanceColor.array.byteLength;
  mat.addEventListener('dispose',()=>{atlas.dispose();ao.dispose();});
  return mesh;
}
function canvasBytes(map){return map.image.width*map.image.height*10;}
