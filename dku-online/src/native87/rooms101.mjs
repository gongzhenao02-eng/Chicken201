// The indoor scene has its own metre coordinates. Each room owns all its
// texture and geometry resources, including its occupied desk.
import * as T from 'three';
import * as tower from './atriums102.mjs';
import * as wing from './wings102.mjs';
import {identities} from './names110.mjs';
import {roomLight118,deckVertex118,roomSurface118} from './roomLight118.mjs';
const layouts={...tower.atriums,...wing.wings};
const pi=Math.PI, half=pi/2,tau=pi*2;
const bronze=0xa87942, gold=0xf1bb62,ink=0x162031,oak=0x855036,cream=0xffedd1,teal=0x225d62;
const rooms={
 A:['银杏邮局',0x4b342c,0xd7ae72,0xffb14c,0xffe7a3],
 B:['深海水族馆',0x081833,0x27607d,0x2395ff,0x76ffe2],
 C:['时光电影院',0x301727,0x802832,0xff742e,0xffdc95],
 D:['颠倒钟楼',0x192127,0x637171,0xfda739,0xffefbc],
 E:['午夜食堂',0x573329,0x905542,0xff762c,0xffd68a],
 G:['霓虹游戏厅',0x231536,0x562d88,0xff2097,0x1bfbff],
 H:['云端车站',0x304e62,0xb6d2db,0xffaa54,0xfff2c9]
};
const vertex=`
 varying vec3 rgb,P,N;
 varying float hallDeck;
 varying float emit;
 uniform float t,kind;
 void main(){
   rgb=instanceColor;
   emit=step(1.5,rgb.b);
   rgb.b-=emit*2.;
   vec4 pos=instanceMatrix*vec4(position,1.);
   ${deckVertex118}
   N=normalize(mat3(instanceMatrix)*(normal/max(vec3(.000001),vec3(
    dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)))));
   if(rgb.g>3.5){
     // Both eyes and catchlights share an idle blink, batched with the
     // actor. The room clock stops in reduced-motion mode.
     rgb.g-=4.;
     float openEye=smoothstep(.015,.115,abs(mod(t+.47*kind,4.95)-4.12));
     pos.y=instanceMatrix[3].y+(pos.y-instanceMatrix[3].y)*(.15+.85*openEye);
   }
   if(kind==1.){
     vec3 pivot=instanceMatrix[3].xyz;
     if(rgb.r>1.5){rgb.r-=2.;
       pos.y+=.16*sin(t*.77)+.07*sin(t*1.35+pivot.x);
       pos.x+=.36*sin(t*.372);
     }
     if(rgb.g>1.5){rgb.g-=2.;pos.z+=.73*sin(t*.71+pivot.x);}
   }
   if(kind==3.&&rgb.r>1.5){
     rgb.r-=2.;
     float a=.22*sin(t*1.86);
     mat2 pendulum=mat2(cos(a),sin(a),-sin(a),cos(a));
     pos.xy=vec2(0.,12.75)+pendulum*(pos.xy-vec2(0.,12.75));
     N.xy=pendulum*N.xy;
   }
   P=pos.xyz;
   gl_Position=projectionMatrix*viewMatrix*pos;
 }`;
const fragment=`
 varying vec3 rgb,P,N;
 varying float emit;
 uniform vec3 hot,cool;
 uniform float t,kind,sealed,ceiling,unlocked;
 uniform vec2 guestXZ;
 ${roomSurface118}
 void main(){
   vec3 n=normalize(N),eye=normalize(cameraPosition-P);
   float x=abs(P.x),y=P.y,z=-P.z;
   float d=abs(mod(z-1.,4.)-2.), l=abs(x-4.91);
   float beam=exp(-.53*d*d-.23*l*l);
   // Pools of light follow the rotunda, reef and mechanical well.
   if(kind==0.||kind==1.||kind==3.){
     vec2 center=kind==1.?vec2(.83,12.3):vec2(0.,kind==0.?10.8:9.63);
     float r=length(vec2(P.x,z)-center);
     float lane=kind==3.?6.6:4.7;
     beam=.95*exp(-.18*(r-lane)*(r-lane))+.41*smoothstep(7.,12.,r);
   }
   if(kind==6.) beam=.57+.33*cos(.82*P.x)*smoothstep(4.,10.,z);
   float bath=smoothstep(3.6,6.,y);
   float ao=.56+.44*smoothstep(0.,.88,min(y,ceiling-y));
   float soft=clamp(.88+.19*n.y+.22*dot(n,vec3(-.65,.58,.63)),.40,1.2);
   float rim=pow(1.-abs(clamp(dot(n,eye),-1.,1.)),3.);
   float side=smoothstep(4.,6.5,x);
   float fade=1.-smoothstep(17.,39.,length(cameraPosition-P));
   vec3 light=vec3(.64,.65,.75)+mix(hot,cool,.42)*(.46*beam+.16*bath);
   light+=cool*(.24+.49*exp(-.22*(z-18.)*(z-18.)))*max(0.,n.y+.27);
   if(kind==6.)light+=vec3(.35,.44,.52);
   vec3 c=rgb*light*soft*ao + vec3(.045)*rim*smoothstep(0.,2.3,y);
   c=hallFinish118(c,n,eye,beam,rim);
   if(kind==1.){
     float w=sin(P.x*2.51+.98*z+t*.64)+cos(z*3.14+P.x-t*.61)+.74*sin(y*5.2+z*2.76+t*.94);
     c=c*vec3(.48,.87,1.)+vec3(.013,.179,.254)*exp(-5.5*abs(w))*(.16+.84*max(n.y,side));
   }
   if(kind==5.)c+=.022*mix(hot,cool,smoothstep(-1.8,1.8,P.x))*(beam+rim);
   if(kind==2.)c+=vec3(.072,.103,.141)*exp(-.15*x*x-.21*(y-4.)*(y-4.))*smoothstep(8.,20.,z)*(.9+.1*sin(t*19.));
   float pulse=(kind==5.&&P.z< -19.1&&emit>.5)?.55+.45*cos(t*1.64+P.x*2.5+y*2.):1.;
   c=mix(c,rgb*pulse*(.94+.06*cos(t*1.3)+.15*sealed),emit);
   // A soft pool of reflected light beneath the visitor stays lit after
   // their keepsake is found. No extra geometry, scene light or draw pass.
   if(unlocked>.5){
     float d=length(vec2(P.x,z)-guestXZ);
     c+=mix(hot,cool,.6)*(.18*max(0.,n.y)*max(0.,1.-d*.43)+.17*emit*max(0.,1.-d));
   }
   c=mix(vec3(.11,.14,.22),c,.83+.17*fade);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`;
// Allow for CPU canvas backing, GPU mipmaps, both sides of instance/geometry
// uploads and a per-resource margin. Only one detached room can be retained.
function retainedBytes(resources){
 let bytes=0;
 for(const r of resources){
   bytes+=8192;
   if(r.isCanvasTexture)bytes+=Math.ceil(r.image.width*r.image.height*4*7/3);
   if(r.isDataTexture)bytes+=r.image.data.byteLength*2;
   if(r.isInstancedMesh)bytes+=2*(r.instanceMatrix.array.byteLength+r.instanceColor.array.byteLength);
   if(r.isBufferGeometry){
     if(r.index)bytes+=2*r.index.array.byteLength;
     for(const attr of Object.values(r.attributes))bytes+=2*attr.array.byteLength;
   }
 }
 return bytes;
}
function createRoom(letter,mobile,en){
 const plan=layouts[letter],group=new T.Group(),resources=[],animate=[];
 const areas=Object.entries({...plan.points,exit:plan.exit}).map(([name,[x,z]])=>{
   const floor=plan.height?.(x,z)??0;
   const r=name==='talk'||name==='guest'?.54:name==='exit'?1.18:.96;
   return [name,new T.Box3(new T.Vector3(x-r,floor,-z-r),new T.Vector3(x+r,floor+2.63,-z+r))];
 });
 group.name='Residence '+letter;
 const keep=v=>{resources.push(v);return v;};
 const kind=Object.keys(rooms).indexOf(letter),[,,,hot,cool]=rooms[letter];
 const shader=keep(new T.ShaderMaterial({uniforms:{kind:{value:kind},ceiling:{value:plan.ceiling||10},hot:{value:new T.Color(hot)},cool:{value:new T.Color(cool)},t:{value:0},sealed:{value:0},unlocked:{value:0},guestXZ:{value:new T.Vector2(...plan.points.guest)}},vertexShader:vertex,fragmentShader:fragment}));
 Object.assign(shader.uniforms,roomLight118(letter,plan,mobile,keep));
 build(group,keep,shader,letter,animate,mobile,en);
 return {group,letter,mobile,en,areas,shader,resources,animate,bytes:retainedBytes(resources)};
}
function dropProgram(uniforms={}){
  return new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
     vertexShader:`uniform float t,v;varying float a; void main(){vec3 p=position;p.y=mod(p.y+t*v,6.6);p.x+=sin(t*.6+p.z+p.y)*.42;
     vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(31./(-q.z),1.,8.);a=smoothstep(.5,3.,-q.z)*(.56+.34*sin(t+p.y+p.z));}`,
     fragmentShader:`uniform vec3 tint;varying float a;void main(){vec2 q=gl_PointCoord-.5;gl_FragColor=vec4(tint,a*(1.-smoothstep(.018,.25,dot(q,q))));
     #include <colorspace_fragment>
     }`});
}

export function rooms101(world,s,j,renderer=null){
 let current=null,spare=null,time=0,expiry;
 const hit=new T.Vector3();
 // Tiny devices and the explicit battery-saving preset release immediately.
 const ram=globalThis.navigator?.deviceMemory??8;
 const limit=(ram<=2?0:ram<=4?24:44)*1024*1024;
 function pick(ray){
   if(!current||!ray?.ray)return null;
   let nearest=Infinity,key=null;
   for(const [name,box] of current.areas)if(ray.ray.intersectBox(box,hit)){
     const d=hit.distanceToSquared(ray.ray.origin);if(d<nearest){nearest=d;key=name;}
   }
   return key;
 }
 function release(room){
   if(!room)return;
   room.group.removeFromParent();
   for(const item of room.resources)item.dispose();
 }
 function take(){
   clearTimeout(expiry);expiry=undefined;
   const room=spare;spare=null;return room;
 }
 function expire(){release(take());}
 function park(room){
   if(spare)expire();
   room.group.removeFromParent();spare=room;
   expiry=setTimeout(expire,30000);expiry.unref?.();
 }
 // A settled hall choice may prepare the exact room in the existing
 // detached slot. No speculative work at boot, on touch devices or on
 // constrained memory. An immediate click still follows the regular path.
 let intent=0,upload=0;
 function cancel(){
   if(intent)clearTimeout(intent);
   if(upload)cancelAnimationFrame(upload);
   intent=upload=0;
 }
 function preview(letter){
   cancel();
   if(!Object.hasOwn(rooms,letter)||current?.letter===letter)return;
   const en=j.lang==='en';
   const valid=()=>!document.hidden&&en===(j.lang==='en')&&
     s.prefs.quality!=='mobile'&&s.prefs.quality!=='low'&&
     document.querySelector('dialog[open] #r101')&&!renderer.getContext().isContextLost();
   intent=setTimeout(()=>{
     intent=0;
     if(!valid()||current?.letter===letter)return;
     if(!spare||spare.letter!==letter||spare.en!==en){
       const room=createRoom(letter,false,en);
       if(room.bytes>limit){release(room);return;}
       park(room);
     }
     const room=spare,maps=room.resources.filter(v=>v.isCanvasTexture);
     let i=0;
     function next(){
       upload=0;
       if(spare!==room||!valid()||i>=maps.length)return;
       try{renderer.initTexture(maps[i++]);}
       catch{return;} // first display handles unavailable uploads
       if(i<maps.length)upload=requestAnimationFrame(next);
     }
     upload=requestAnimationFrame(next);
   },120);
 }
 if(renderer?.initTexture&&s?.dorm&&ram>4&&!matchMedia('(pointer: coarse)').matches)
   s.dorm.preview=preview;
 function dispose(){
   cancel();if(s?.dorm?.preview===preview)delete s.dorm.preview;
   expire();release(current);current=null;time=0;
 }
 function update(letter,dt=0,stamp=false){
   if(!Object.hasOwn(rooms,letter))letter='';
   if(!letter&&!current&&!spare)return;
   const mobile=s?.prefs?.quality==='mobile',en=j?.lang==='en';
   if(spare&&(mobile||spare.en!==en))expire();
   if(!current||current.letter!==letter||current.mobile!==mobile||current.en!==en){
     if(!letter&&!current)return;
     cancel();
     const reuse=spare?.letter===letter?take():null;
     if(current){
       if(!mobile&&!current.mobile&&current.en===en&&current.bytes<=limit){
         park(current);
       }else release(current);
       current=null;
     }
     if(!letter)return;
     current=reuse||createRoom(letter,mobile,en);time=0;
     world.add(current.group);
   }
   if(!j?.quiet&&Number.isFinite(dt)&&dt>0)time+=Math.min(dt,.07);
   current.shader.uniforms.t.value=time;current.shader.uniforms.sealed.value=stamp?1:0;
   current.shader.uniforms.unlocked.value=s?.dorm?.secrets?.lit(letter)?1:0;
   for(const f of current.animate)f(time,!!stamp);
 }
 return {update,pick,dispose,dropProgram,
   get residents(){return current?.group.userData.residents;},
   program:()=>new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment})};
}
function build(group,keep,shader,id,animate,mobile,en){
 const [cn,base,wall,hot,cool]=rooms[id];
 const {hall:title,keeper:person}=identities[id];
 let effect=0,seed=id.charCodeAt(0)*2359;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pick=a=>a[Math.floor(rand()*a.length)];
 let pose=new T.Matrix4(),depth=0;
 const poses=[pose];
 const mat=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),scale=new T.Vector3(),angles=new T.Euler();
 const residents=group.userData.residents=[];
 let subject=null;
 const specs=new Map(),c=new T.Color(),pictures=new Map(),palette=new Map();
 function place(x,y,z,w,h,d,ry=0,rz=0,rx=0){
   q.setFromEuler(angles.set(rx,ry,rz,'YXZ'));
   return mat.compose(v.set(x,y,-z),q,scale.set(w,h,d)).premultiply(pose);
 }
 function at(x,y,z,ry,fn,rz=0,rx=0){
   const next=poses[++depth]??(poses[depth]=new T.Matrix4());
   pose=next.copy(place(x,y,z,1,1,1,ry,rz,rx));fn();pose=poses[--depth];
 }
 function part(type,col,x,y,z,w,h,d,ry=0,rz=0,rx=0){
   // Write final float32 values directly. Avoid a retained Matrix4 and tuple
   // for every small prop, and convert repeated sRGB colours only once.
   // Isolate the two stand-ins, leaving markers and furniture in the room.
   const key=subject?subject.key+type:type;
   let batch=specs.get(key);
   if(!batch){
     batch={count:0,matrix:new Float32Array(16*64),rgb:new Float32Array(3*64)};
     batch.type=type;batch.subject=subject;specs.set(key,batch);
   }
   const i=batch.count++;
   if(i*16===batch.matrix.length){
     const matrix=new Float32Array(i*32),rgb=new Float32Array(i*6);
     matrix.set(batch.matrix);rgb.set(batch.rgb);
     batch.matrix=matrix;batch.rgb=rgb;
   }
   place(x,y,z,w,h,d,ry,rz,rx).toArray(batch.matrix,i*16);
   col+=effect;
   let rgb=palette.get(col);
   if(!rgb){
     c.setHex(col&0xffffff);
     if(col&0x1000000)c.b+=2;if(col&0xa000000)c.r+=2;if(col&0x4000000)c.g+=2;if(col&0x10000000)c.g+=4;
     rgb=c.toArray();palette.set(col,rgb);
   }
   batch.rgb.set(rgb,i*3);
 }
 const box=(...a)=>part('box',...a),ball=(...a)=>part('ball',...a),tube=(...a)=>part('tube',...a),cone=(...a)=>part('cone',...a),leaf=(...a)=>part('leaf',...a);
 const hoop=(col,x,y,z,r,ry=0,rx=0)=>part('ring',col,x,y,z,r,r,r,ry,0,rx);
 const lit=col=>col+0x1000000;
 const up=new T.Vector3(0,1,0),delta=new T.Vector3(),rot=new T.Euler();
 function bar(col,x,y,z,u,h,a,width){
   delta.set(u-x,h-y,z-a);
   const len=delta.length();if(!len)return;
   rot.setFromQuaternion(q.setFromUnitVectors(up,delta.normalize()),'YXZ');
   tube(col,(u+x)*.5,(y+h)*.5,(z+a)*.5,width,len,width,rot.y,rot.z,rot.x);
 }
 function picture(key,x,y,z,w,h,ry,draw,ratio=1,rx=0){
   let material=pictures.get(key);
   if(!material){
     const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.max(96,Math.round(1024*ratio));
     const ctx=canvas.getContext('2d');ctx.scale(canvas.width/1024,canvas.height/(1024*ratio));draw(ctx,1024,1024*ratio);
     const tex=keep(new T.CanvasTexture(canvas));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
     material=keep(new T.MeshBasicMaterial({map:tex,toneMapped:false}));pictures.set(key,material);
   }
   const p=new T.Mesh(plane,material);
   p.matrixAutoUpdate=false;p.matrix.copy(place(x,y,z,w,h,1,ry,0,rx));group.add(p);return p;
 }
 const plane=keep(new T.PlaneGeometry());
 function titleplate(line,sub,x,y,z,w,h,ry=0,bg='#13232b',fg='#ffe7a4'){
   picture(line+sub,x,y,z,w,h,ry,(a,W,H)=>{
     a.fillStyle=bg;a.fillRect(0,0,W,H);a.strokeStyle=fg;a.lineWidth=5;a.strokeRect(9,9,W-18,H-18);
     a.textAlign='center';a.textBaseline='middle';a.fillStyle=fg;
     // Long names need the same proportions as shorter signs. Canvas
     // maxWidth alone would compress the lettering horizontally.
     function lettering(text,y,size,weight,family,width){
       const px=Math.round(H*size);
       a.font=weight+' '+px+'px '+family;
       const measured=a.measureText(text).width;
       if(measured>width)a.font=weight+' '+Math.floor(px*width/measured)+'px '+family;
       a.fillText(text,W/2,H*y,width);
     }
     lettering(line,sub ? .38 : .53,sub ? .41 : .58,600,'Georgia, "Noto Serif CJK SC", serif',900);
     if(sub)lettering(sub,.77,.2,600,'system-ui, "Noto Sans CJK SC", "Noto Serif CJK SC", sans-serif',880);
   },h/w);
 }
 function rodLamp(x,y,z,r=.23,col=cool){
   tube(bronze,x,(y+7)/2,z,.034,7-y,.034);
   cone(bronze,x,y+.125,z,r*1.8,.28,r*1.8);
   ball(lit(col),x,y,z,r*1.37,.26,r*1.37);
   hoop(gold,x,y,z,r*.82,0,half);
 }
 function stool(x,z,col=oak){
   for(let f of [-1,1])for(let g of [-1,1])bar(ink,x+f*.27,.01,z+g*.23,x+f*.19,.54,z+g*.18,.07);
   tube(col,x,.56,z,.68,.13,.68);tube(gold,x,.50,z,.60,.034,.60);
 }
 function envelope(x,y,z,col=cream,ry=0){
   box(col,x,y,z,.39,.261,.021,ry);
   for(let f of [-1,1])box(bronze,x+.091*f,y+.037,z-.014,.23,.012,.009,ry,f*.61);
   ball(0xa34126,x,y-.026,z-.017,.065,.065,.014);
 }
 function cup(x,y,z){
   tube(cream,x,y+.111,z,.147,.215,.147);tube(teal,x,y+.219,z,.158,.013,.158);hoop(cream,x+.087,y+.124,z,.058);
 }
 function counter(x,z,w,d,col=oak){
   box(col,x,.475,z,w-.074,.95,d-.055);
   box(bronze,x,.16,z,w,.081,d);box(gold,x,.87,z,w,.027,d);
   box(col===oak?0xce9360:0xcabca4,x,.995,z,w+.051,.09,d+.067);
 }
 function book(x,y,z,col,ry=0){
   box(cream,x,y+.039,z,.34,.061,.39,ry);box(col,x,y+.077,z,.36,.016,.413,ry);box(col,x,y+.008,z,.36,.016,.413,ry);
 }
 function shrub(x,y,z,w=1){
   tube(0x90634b,x,y+.29*w,z,.68*w,.58*w,.68*w);tube(gold,x,y+.57*w,z,.72*w,.082*w,.72*w);
   for(let k=0;k<18;k++){
     const a=k*2.4,r=rand()*.46*w;
     leaf(pick([0x366353,0x668953,0x8b9a55,0x315446]),x+r*Math.sin(a),y+.83*w+r,z+r*Math.cos(a),.28*w,w*(.51+rand()*.6),.138*w,a,rand()*1.8-.9);
   }
 }
 // An instanced actor is built around the floor origin. Their clothing,
 // working tools, posture and silhouette identify each room before dialogue.
 function host(student=false){
   const i='ABCDEGH'.indexOf(id);
   const coat=student?[0xc76b28,0x218884,0xa04668,0x34506b,0x315345,0x6144a5,0xb85d38][i]:[0x21483c,0xba5434,0x422536,0x634235,0x98443c,0x27659a,0x305472][i];
   const trim=[bronze,0xf4a435,0xffc780,0xe6b35c,cream,0x53f1ee,gold][i];
   const hair=student?[0x532c22,0x152634,0x1c1d28,0x523225,0x291c1c,0x173344,0x241b2d][i]:[0xd4cccc,ink,0x342128,0x948b79,0x262027,0x402d29,0x272a32][i];
   const skin=student?[0xf2b184,0xd9986c,0xffccaa,0xe8a47c,0xf1b48c,0xdca27d,0xfed2a1][i]:0xf4c09b;
   tube(0x161822,0,.009,0,.76,.017,.48);
   for(const f of [-1,1]){
     ball(ink,f*.126,.105,-.048,.22,.16,.367);
     tube(id==='B'?ink:0x313748,f*.127,.432,0,.186,.679,.196,0,.04*f);
     ball(coat,.285*f,1.155,0,.17,.21,.21);
     bar(coat,.29*f,1.14,0,.36*f,.915,.015,.178);
     const a=f>0?.17:.06;
     bar(coat,f*.36,.92,.015,f*.262,.85+a,-.21,.152);
     ball(skin,f*.246,.85+a,-.239,.14,.174,.128);
   }
   box(coat,0,.977,0,.497,.568,.307);
   box(trim,0,.89,0,.03,.369,.322);
   ball(coat,0,1.214,0,.60,.26,.335);
   tube(skin,0,1.316,0,.178,.18,.166);
   if(student&&'BDEG'.includes(id)){
     const band=[0,0xffac53,0,0x94432b,0xe8b668,0x52cfd8][i];
     tube(band,0,1.264,0,.438,.103,.42);
     if(id==='D'||id==='E')box(band,.09,1.16,-.191,.086,.248,.053,0,.26);
     else for(const f of [-1,1])bar(cream,.072*f,1.253,-.198,.08*f,1.14,-.218,.012);
   }else for(const f of [-1,1])box(cream,.072*f,1.193,-.167,.114,.189,.045,0,-f*.65);
   ball(hair,0,1.605,.046,.504,.551,.45);
   ball(skin,0,1.529,-.038,.447,.438,.439);
   if(!student||id==='A')for(let k=0;k<5;k++)ball(hair,(k-2)*.077,1.727+.024*Math.cos(k),-.128,.158,.142,.152);
   else if(id==='C'){
     for(const f of [-1,1]){
       ball(hair,.127*f,1.695,-.131,.296,.163,.161,0,-f*.55);
       ball(hair,.211*f,1.453,.023,.098,.424,.244,0,.12*f);
     }
     for(let k=0;k<2;k++)bar(trim,.136,1.695+k*.026,-.221,.192,1.663+k*.026,-.212,.012);
   }else if(id==='H'||id==='B'){
     for(const f of [-1,1])ball(hair,.202*f,1.603,-.07,.085,.246,.186);
     if(id==='H'){
       ball(teal,.018,1.749,0,.56,.21,.51,0,.13);
       ball(teal,0,1.70,-.194,.53,.051,.332);
       box(trim,0,1.76,-.253,.111,.047,.016);
     }else{
       ball(0xe88334,0,1.742,0,.528,.27,.494);
       tube(0xffbb57,0,1.703,0,.545,.097,.491);
       for(let k=-2;k<=2;k++)box(0xe28433,k*.027,1.702,-.243,.009,.079,.014);
     }
   }else if(id==='G'){
     for(let k=0;k<7;k++)leaf(hair,(k-3)*.058,1.711+.029*Math.cos(k),-.126,.167,.235,.189,0,-.48);
     box(0x823569,0,1.657,-.197,.395,.053,.069);
     bar(lit(trim),.078,1.644,-.237,.114,1.67,-.237,.011);
     bar(lit(trim),.104,1.644,-.237,.14,1.67,-.237,.011);
   }else{
     ball(hair,-.073,1.698,-.123,.382,.161,.194,0,.32);
     ball(hair,.157,1.686,-.105,.201,.12,.197,0,-.49);
     if(id==='E')for(const f of [-1,1])ball(hair,f*.185,1.584,-.134,.073,.246,.11,0,f*.23);
   }
   for(let f of [-1,1]){
     ball(skin,.215*f,1.509,0,.074,.106,.09);
     if(student){
       const iris=[0x40211a,0x102435,0x271d25,0x34201a,0x312220,0x19202d,0x361c18][i]+0x10000000;
       ball(iris,f*.082,1.542,-.242,.033,.047,.024);
       ball(cream+0x10000000,f*.082-.005,1.552,-.254,.009,.011,.008);
       if('ACH'.includes(id))ball(0xe58c74,f*.123,1.492,-.218,.055,.024,.012,0,0,-.1);
     }else ball(ink,f*.082,1.542,-.242,.03,.053,.024);
     box(hair,f*.083,1.597,-.233,.068,student?.012:.019,.018,0,(student?[.035,-.17,.06,-.14,-.09,.22,-.04][i]:.09)*f);
     if('ACD'.includes(id))hoop(bronze,.086*f,1.54,-.256,.069);
   }
   if(student&&'ABEH'.includes(id))for(const f of [-1,1])bar(0x963d32,0,1.43,-.234,.043*f,1.445,-.231,.012);
   else ball(0xa65246,0,1.437,-.238,.088,.021,.024);
   ball(skin,0,1.496,-.255,.05,.038,.044);
   if(student){
     if('ACD'.includes(id))bar(bronze,-.018,1.548,-.256,.018,1.548,-.256,.009);
     // A second silhouette, personal equipment and the object of this story.
     for(const f of [-1,1]){
       tube(cream,f*.127,.218,0,.198,.07,.21);
       box(trim,f*.126,.107,-.193,.15,.042,.064);
       if('CEH'.includes(id))ball(hair,f*.187,1.465,.116,.17,.44,.21);
     }
     if('EA'.includes(id))ball(hair,.07,1.79,.144,.26,.28,.28);
     if('EG'.includes(id)){
       hoop(ink,0,1.58,0,.264);
       for(const f of [-1,1]){
         ball(ink,.24*f,1.54,0,.132,.236,.205);
         ball(lit(trim),.30*f,1.54,0,.025,.126,.12);
       }
     }
     bar(trim,-.203,1.26,-.155,.176,.755,-.189,.043);
     box(ink,.198,.773,-.156,.253,.203,.127,0,.1);
     const paper=(color,w=.438,h=.266)=>box(color,0,.995,-.295,w,h,.035,0,.19);
     switch(id){
       case 'A':
         paper(cream);bar(bronze,-.16,.985,-.324,.03,1.084,-.324,.014);
         for(let k=0;k<5;k++)leaf(0xffaa2b,-.082+.036*k,1.02+.05*Math.sin(k*.8),-.325,.06,.095,.014,0,k*.4);
         box(0xb0482f,.153,1.088,-.326,.066,.071,.019);break;
       case 'B':
         paper(0x173849);ball(lit(0x7ffff0),0,1,-.321,.244,.105,.03);cone(gold,.131,1,-.32,.102,.08,.02,0,half);
         for(let n=0;n<3;n++)ball(ink,-.04+n*.029,1,-.339,.012,.021,.01);break;
       case 'C':
         tube(ink,0,1,-.266,.326,.12,.326,0,0,half);hoop(trim,0,1,-.337,.152);
         for(let n=0;n<5;n++)ball(bronze,.089*Math.cos(n*tau/5),1+.089*Math.sin(n*tau/5),-.333,.073,.073,.022);
         break;
       case 'D':
         tube(bronze,0,1,-.271,.334,.09,.334,0,0,half);hoop(lit(trim),0,1,-.326,.152);
         bar(cream,-.082,.898,-.339,.082,1.103,-.339,.016);ball(ink,0,1,-.343,.04,.04,.026);break;
       case 'E':
         paper(0xed6732,.397,.233);
         for(const f of [-1,1]){hoop(cream,.091*f,1+.016*f,-.324,.05);ball(ink,.091*f,1+.016*f,-.324,.054,.054,.02);}
         break;
       case 'G':
         paper(ink);for(let n=0;n<4;n++)box(lit(n%2?0xf173c1:cool),-.138+.085*n,.95+.017*n,-.322,.061,.092,.02,0,.19);
         bar(cream,.247,.96,-.313,.156,1.22,-.309,.022);break;
       case 'H':
         paper(0xffe9ae);bar(teal,-.16,.94,-.32,-.03,1.052,-.32,.024);
         bar(teal,-.03,1.052,-.32,.168,1.024,-.32,.024);ball(0xc35337,.168,1.024,-.34,.055,.055,.02);break;
     }
     return;
   }
   if('AD'.includes(id))for(let f of [-1,1])ball(hair,.044*f,1.463,-.249,.118,.054,.05,0,.19*f);
   if(id==='E'||id==='C')ball(hair,.11,1.76,.16,.279,.245,.266);
   if('AH'.includes(id)){
     tube(coat,0,1.797,0,.532,.124,.47);tube(trim,0,1.756,0,.539,.023,.475);
     ball(ink,0,1.739,-.134,.54,.04,.394);
     box(trim,0,1.793,-.24,.124,.05,.03);
   }
   if(id==='A'){
     box(bronze,0,1.016,-.179,.066,.71,.047,0,-.632);
     box(oak,-.232,.737,-.19,.37,.28,.142);box(gold,-.234,.788,-.266,.38,.035,.025);
     envelope(.208,1.048,-.315);
   }else if(id==='B'){
     ball(bronze,0,1.56,0,.644,.649,.595);ball(0x11354a,0,1.542,-.274,.467,.445,.184);
     hoop(gold,0,1.541,-.334,.235);ball(lit(0x7edef2),-.082,1.638,-.359,.162,.044,.018,0,.68);
     for(const f of [-1,1])tube(ink,f*.136,1.124,.219,.158,.535,.178);
     bar(gold,.238,.93,-.31,.32,1.34,-.341,.04);hoop(bronze,.319,1.34,-.335,.056);
   }else if(id==='E'){
     box(cream,0,.772,-.174,.38,.525,.057);tube(cream,0,1.76,0,.513,.091,.462);
     ball(cream,0,1.823,0,.569,.18,.512);cup(.2,.99,-.329);
   }else if(id==='G'){
     tube(ink,0,1.759,.01,.56,.1,.47);ball(trim,0,1.718,-.17,.55,.032,.348);
     bar(ink,-.212,.872,-.258,-.225,1.173,-.314,.054);ball(trim,-.224,1.191,-.32,.085,.11,.08);
   }else if(id==='D'){
     hoop(gold,.22,1.15,-.34,.123);tube(bronze,.223,.99,-.334,.05,.17,.05);
   }else{
     box(trim,.124,1.101,-.188,.129,.058,.029);
     box(id==='H'?cream:bronze,-.19,.949,-.292,.24,.22,.045,0,.12);
   }
 }
 const sides=[-1,1],plan=layouts[id];
 const marker=['#8d3f30','#144665','#671f26','#294240','#92352c','#552049','#235377']['ABCDEGH'.indexOf(id)];
 function resident(role,student){
   const [x,z,yaw]=plan.points[role],y=plan.height?.(x,z)||0;
   subject={key:'hall:'+id+':'+role,position:new T.Vector3(x,y,-z),yaw,height:student?1.69:1.78,meshes:[]};
   residents.push(subject);
   at(x,y,z,yaw,()=>host(student));
   subject=null;
 }
 resident('talk',false);resident('guest',true);
 const [gx,gz,gy]=plan.points.guest;
 at(gx,plan.height?.(gx,gz)||0,gz,gy,()=>{
   // Eight rays mark an optional encounter. The old diamonds stay intact.
   for(let n=0;n<4;n++)box(lit(n%2?gold:cream),0,2.22,0,.035,n%2?.235:.41,.034,0,n*pi/4);
   hoop(lit(hot),0,2.22,0,.158);
 });
 const [ex,ez,dir]=plan.exit;
 at(ex,plan.height?.(ex,ez)||0,ez,dir,()=>{
   for(const f of sides){
     box(id==='G'?wall:id==='H'?teal:oak,.705*f,1.49,0,1.41,2.98,.17);
     box(bronze,1.432*f,1.51,0,.103,3.14,.23);
     box(lit(gold),.12*f,1.34,-.117,.038,.64,.046);
     box(id==='B'||id==='H'?0x326384:base,.72*f,2.10,-.093,1.05,1.08,.031);
     box(lit(cool),.72*f,2.64,-.12,1.06,.043,.043);
   }
   box(bronze,0,3.014,0,2.96,.121,.24);
   titleplate(en?'EXIT':'返 回 校 园',id+'    /    CAMPUS',0,3.34,-.13,2.62,.56,0,marker);
 });
 // One small in-world beacon marks each object, without placing it on a plinth.
 for(const [name,[x,z]] of Object.entries(plan.points)){
   if(name==='guest')continue;
   const h=(plan.height?.(x,z)||0)+(name==='talk'?2.21:2.34);
   part('diamond',lit(name==='talk'?cool:gold),x,h,z,.108,.182,.108);
   hoop(lit(cream),x,h-.169,z,.104,0,half);
 }
 function pane(type,x,y,z,w,h,ry=0){
   picture(type,x,y,z,w,h,ry,(ctx,W,H)=>{
     const ocean=type==='water',day=type==='sky',fall=type==='amber',film=type==='film';
     const gradient=ctx.createLinearGradient(0,0,0,H);
     const colors=ocean?['#3dbec6','#084886','#06142d']:fall?['#eacc94','#ffedc8','#8e6246']:day?['#498bce','#f7ced0','#f9ecd6']:film?['#19304a','#79849c','#12293e']:['#101b34','#36506b','#1d2d48'];
     colors.forEach((col,i)=>gradient.addColorStop(i*.5,col));
     ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);
     function dot(x,y,r,a,b=1){
       ctx.fillStyle=a;ctx.beginPath();ctx.ellipse(x,y,r,r*b,0,0,tau);ctx.fill();
     }
     function line(x,y,a,b,color,width){
       ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();
     }
     if(ocean){
       for(let i=0;i<42;i++){
         let x=rand()*1450;ctx.fillStyle='rgba(157,245,255,.038)';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+rand()*75,0);ctx.lineTo(x-391,H*.8);ctx.closePath();ctx.fill();
       }
       for(let i=0;i<580;i++)dot(rand()*W,rand()*H,rand()*2,'rgba(177,254,252,.38)');
       for(let i=0;i<41;i++){
         let x=rand()*W,r=40+rand()*80;dot(x,H,r,'#051e38',rand()+.26);
         for(let k=0;k<3;k++)line(x,H,x+rand()*34-16,H-r*rand()*1.9,'#0c364e',6);
       }
     }else if(day||fall){
       dot(680,H*.37,47,'#fff8d9');
       for(let i=0;i<390;i++)dot(rand()*W,H*(.43+rand()*.39),13+rand()*56,i%2?'#fff5ede1':'#ffe9dbe0',.42);
       for(let i=0;i<160;i++)dot(rand()*W,H*(.61+rand()*.41),rand()*125+16,i%2?'#fffafaaf':'#e7eef2a9',.52);
       if(fall){
         for(let i=0;i<16;i++){const x=rand()*W;line(x,H,x+rand()*110-55,0,'#8c6446',rand()*8+4);}
         for(let i=0;i<530;i++)dot(rand()*W,rand()*H,rand()*40,pick(['#c7812dbb','#c4551da1','#efa626c1','#ffd65ed9','#cc922393']),.65);
       }
     }else{
       dot(716,H*.23,38,'#f9edbd');
       for(let i=0;i<26;i++){
         let x=i*44,y=H*(.22+rand()*.38);
         ctx.fillStyle=pick(['#203445','#182e44','#213952']);ctx.fillRect(x,y,48,H);
         for(let col=0;col<3;col++)for(let k=y+13;k<H;k+=28)if(rand()<.34){
           ctx.fillStyle=pick(['#fbda8b','#feeebe','#8da6ba']);ctx.fillRect(x+4+col*14,k,6,11);
         }
       }
       for(let i=0;i<845;i++){
         const x=rand()*W,y=rand()*H;line(x,y,x-3,y+rand()*31,'rgba(219,241,255,.27)',rand()*2);
       }
       if(film){
         ctx.fillStyle='#253849';ctx.fillRect(0,H*.7,W,H*.3);
         for(let k=0;k<12;k++)line(k*95,H*.55,k*95,H*.91,'#122438',10);
         line(0,H*.56,W,H*.56,'#171f2c',13);
         const ax=363,ay=H*.51;
         dot(ax,ay,32,'#152438');line(ax,ay,ax,H*.74,'#152438',53);
         for(let f of sides)line(ax+f*16,H*.70,ax+f*31,H*.88,'#122235',21);
         line(ax,ay+26,ax+92,ay+11,'#142133',24);line(ax+93,ay+42,ax+93,ay-125,'#e1d4a5',5);
         ctx.fillStyle='#ffbc38';ctx.beginPath();ctx.ellipse(ax+96,ay-74,145,92,0,pi,tau);ctx.fill();
         line(ax+93,ay-151,ax+93,ay-179,'#f6dba3',6);
         ctx.fillStyle=cream;ctx.fillStyle='#ffffd5';ctx.beginPath();ctx.moveTo(633,ay+2);ctx.lineTo(681,ay+29);ctx.lineTo(653,ay+36);ctx.lineTo(643,ay+61);ctx.fill();
       }
     }
   },h/w);
 }
 function clock(x,y,z,r,hh,mm){
   at(x,y,z,0,()=>{
     tube(ink,0,0,0,r*2,.13,r*2,0,0,half);
     hoop(gold,0,0,-.076,r);
     hoop(bronze,0,0,-.079,r*.73);
     for(let k=0;k<60;k++){
       const a=k*pi/30,major=k%5===0;
       box(major?lit(cool):gold,Math.sin(a)*r*.874,Math.cos(a)*r*.874,-.09,major?.041*r:.013*r,r*(major?.171:.054),.028,0,-a);
     }
     for(const [a,l,col] of [[hh*half/3,.49,gold],[mm*pi/30,.75,lit(cream)]])bar(col,0,0,-.124,Math.sin(a)*r*l,Math.cos(a)*r*l,-.124,.039*r);
     ball(gold,0,0,-.159,.162*r,.162*r,.123);
   });
 }
 function bench(col,x,z,ry=0){
   at(x,0,z,ry,()=>{
     box(ink,0,.238,.049,.198,.443,.225);box(ink,0,.06,0,.493,.081,.394);
     box(col,0,.474,0,.614,.143,.58);
     box(col,0,.751,-.259,.614,.697,.18,0,0,.105);
     ball(col,0,1.069,-.289,.612,.177,.191);
     for(const f of sides)box(bronze,.353*f,.624,.008,.091,.127,.59);
   });
 }
 function arch(z,material,height=6.52,rx=6.01){
   for(let f of sides){
     tube(material,f*rx,1.39,z,.192,2.81,.192);
     tube(gold,f*rx,2.653,z,.286,.24,.286);
   }
   function sample(k){let a=k*pi/16;return [rx*Math.cos(a),2.78+(height-2.78)*Math.sin(a),z];}
   for(let i=0;i<16;i++)bar(material,...sample(i),...sample(i+1),.187);
 }

 function drops(color,count){
   // Shared point cloud. No per-frame CPU simulation, picking or ray tests.
   const geo=keep(new T.BufferGeometry()),coords=new Float32Array(3*count);
   for(let k=0;k<count;k++){coords[3*k]=rand()*12-6;coords[3*k+1]=rand()*6.4;coords[3*k+2]=rand()*-20-2;}
   geo.setAttribute('position',new T.BufferAttribute(coords,3));
   const ma=keep(dropProgram({t:shader.uniforms.t,tint:{value:new T.Color(color)},v:{value:id==='B'?.21:-.136}}));
   group.add(new T.Points(geo,ma));
 }
 const kit={id,plan,pi,half,tau,bronze,gold,ink,oak,cream,teal,cn,title,base,wall,hot,cool,person,marker,rand,pick,mobile,en,sides,at,part,box,ball,tube,cone,leaf,hoop,lit,bar,picture,titleplate,rodLamp,stool,envelope,cup,counter,book,shrub,pane,clock,bench,arch,drops,fx:n=>{effect=n}};
 if(tower.atriums[id])tower.buildAtrium(kit);
 else wing.buildWing(kit);
 const geometries={
   diamond:()=>new T.OctahedronGeometry(1),
   shell:()=>{
     const g=new T.CylinderGeometry(.5,.5,1,48,1,true);
     const idx=g.index.array,n=g.attributes.normal.array;
     for(let k=0;k<idx.length;k+=3)[idx[k],idx[k+1]]=[idx[k+1],idx[k]];
     for(let k=0;k<n.length;k++)n[k]*=-1;
     return g;
   },
   box:()=>new T.BoxGeometry(),ball:()=>new T.SphereGeometry(.5,mobile?8:12,8),
   leaf:()=>new T.IcosahedronGeometry(.5),tube:()=>new T.CylinderGeometry(.5,.5,1,mobile?10:16),cone:()=>new T.CylinderGeometry(.115,.5,1,12),ring:()=>new T.TorusGeometry(1,.047,5,32)
 };
 for(const batch of specs.values()){
   const {type,subject}=batch;
   const geom=keep(geometries[type]()),mesh=keep(new T.InstancedMesh(geom,shader,batch.count));
   mesh.instanceMatrix.array.set(batch.matrix.subarray(0,batch.count*16));
   mesh.instanceColor=new T.InstancedBufferAttribute(batch.rgb.slice(0,batch.count*3),3);
   group.add(mesh);subject?.meshes.push(mesh);
 }
}
