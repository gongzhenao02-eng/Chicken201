import {interiorArt118,art118Shader} from './interior-art118.mjs';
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

// In a small room even a 3.48 m minimum camera distance spans several walls.
// Traverse every crossed grid boundary, including short visits at corners.
export function publicBoom(s,aim,sin,cos,angle,wanted){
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
  let limit=wanted;
  if(angle>0)limit=Math.min(limit,Math.max(0,((s.atlas119?.current?.f.h??5.5)-.38-aim.y)/Math.sin(angle)));
  while(Math.min(tx,tz)<limit+.16){
    const d=Math.min(tx,tz),a=tx<=tz,b=tz<=tx;
    if(a&&b&&(!open(i+stepX,j)||!open(i,j+stepZ)))return Math.max(0,d-.16);
    if(a){i+=stepX;tx+=strideX;}
    if(b){j+=stepZ;tz+=strideZ;}
    if(!open(i,j))return Math.max(0,d-.16);
  }
  return limit;
}

function identity(id){
  if(id==='library')return [0,0x164d52,0xac7549];
  if(id==='sports-complex')return [1,0x164788,0xc88443];
  if(id==='water-pavilion')return [2,0x38635e,0x996845];
  if(id==='innovation-building'||id.includes('institute'))return [3,0x225a74,0x926451];
  if(id.includes('observatory'))return [4,0x223861,0x936049];
  if(id.includes('residence')||id.includes('employee')||id.includes('graduate'))return [5,0x825341,0xb27750];
  if(id.includes('conference')||id.includes('administration'))return [6,0x334856,0x955e40];
  return [7,0x176b68,0xb07652];
}
const vertex=`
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
   gl_Position=projectionMatrix*viewMatrix*p;return;
 }
 finish118=vec3(0.);
 #endif
 if(cut>.5&&role>0.5){
   if(role==1.)p.y=mix(.0,.86,position.y+.5);
   else if(role>=2.){gl_Position=vec4(2.,2.,2.,1.);return;}
 }
 box=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
 P=p.xyz;N=normal;local=position;
 gl_Position=projectionMatrix*viewMatrix*p;
}`;
const fragment=`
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
 }else{
   // Fluted glass leaves, metal rails and a band of safety glazing.
   float a=box.x<box.z?local.z:local.x;
   float pane=abs(a)*2.;
   c=mix(vec3(.18,.34,.39),vec3(.83,.93,.96),smoothstep(.2,2.65,y));
   c*=1.-.59*max(night,stars);
   c+=.022*sin(332.*a)+.11*smoothstep(.76,.92,sin(8.*a+y*2.6));
   if(abs(y-1.46)<.064||abs(y-1.345)<.014)c=mix(cream,accent,.24);
   if(pane<.032||pane>.948||y<.17||y>2.59)c=ink;
   if(abs(pane-.107)<.014&&y>.77&&y<1.32)c=brass;
 }
 if(role!=4.)c*=mix(vec3(1.),vec3(.78,.735,.72),night);
 if(stars>.5)c=mix(c,c*vec3(.47,.67,1.3)+vec3(.03,.04,.12)*bath,role==4.?.12:.72);
 c=mix(c,mix(vec3(.77,.795,.81),vec3(.18,.27,.37),max(stars,night)),.34*smoothstep(38.,142.,d));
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

export function publicInterior(T,cube,s,id,locale){
  const {meterScale:k}=s.data,info=s.data.scenes[id],{w,h,rooms}=info,mask=s.grids[id];
  const [theme,primary,timber]=identity(id);
  const bars=[],labels=[];
  function add(role,x,y,z,a,b,c,label=0,offset=0,yaw=0,roll=0){
    bars.push([role,x,y,z,a,b,c,label,offset,yaw,roll]);
  }
  const art=interiorArt118(s,id,add,labels);
  // Only the two wall-attached desks need a revised lining. Door placement,
  // contact shading and the camera always use the unmodified walk grid.
  const walls=wallPlan(art?.lining||mask,w,h);
  // All wall centres are on the obstructed side of a cell edge. The sill
  // lip covers the gap from the wood slabs up to the recessed wall face.
  for(const section of walls){
    if(art?.wall(section))continue;
    const {axis,at,mid,length,normal}=section;
    const a=mid/k,b=at/k+normal*.115,len=length/k+.094;
    const strip=(role,height,depth,span,rise,gauge)=>{
      if(axis)add(role,depth,height,a,gauge,rise,span);
      else add(role,a,height,depth,span,rise,gauge);
    };
    strip(1,2.78,b,len,5.56,.15);
    if(len>1.85){
      strip(3,.87,b-normal*.064,len-.09,.065,.092);
      strip(4,4.225,b-normal*.068,len-.1,.045,.079);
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
      add(8,X,1.34,Z,side?.04:width,2.68,side?width:.04);
      add(4,X,2.692,Z,side?.1:width,.02,side?width:.1);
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
  const uniforms={centre:{value:new T.Vector2(w*.5/k,h*.5/k)},contact:{value:ao},texel:{value:new T.Vector2(1/w,1/h)},player:{value:new T.Vector2()},
    signs:{value:atlas},labelCount:{value:labels.length},scale:{value:k},theme:{value:theme},
    wood:{value:new T.Color(timber).convertLinearToSRGB()},accent:{value:new T.Color(primary).convertLinearToSRGB()},
    night:{value:0},stars:{value:0},cut:{value:0}};
  if(art)uniforms.venue={value:art.venue};
  const mat=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,defines:art?{CAMPUS_ART118:1}:{}});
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
  mesh.userData.sync=sync;
  mesh.userData.roomBytes=canvasBytes(atlas)+w*h+2*mesh.instanceColor.array.byteLength;
  mat.addEventListener('dispose',()=>{atlas.dispose();ao.dispose();});
  return mesh;
}
function canvasBytes(map){return map.image.width*map.image.height*10;}
