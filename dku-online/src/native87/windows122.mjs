// One exterior view shared by all clear walls of the active floor. The box
// is the registered campus envelope (W,N,E,S), not the floor-plan drawing.
// The door record wins near entrances, including recessed and offset bays.
// Some public plans, notably the conference wings and AB annex, deliberately
// compress the real footprint. Keep metres and handedness by the thresholds.
const envelopes={
 LIB:[39.65,27.65,126.8,78.8], IB:[-201.35,111.4,-57.05,153.25],
 CCTE:[129.7,-47.65,202.75,-5.8], CCTW:[39.35,-38.4,119.65,-7.7],
 AB:[-112.24,-56.3,-59,72.4], ADB:[207.4,24.7,250.6,87.9],
 WDR:[-33,79.1,26,157.9], CC:[-318,-53.4,-185.9,84.4],
 'SVB I':[-146,-208.5,-57,-166.5], 'SVB II':[-41.8,-209.1,27.15,-163.3],
 VCT:[211,122.3,250.65,144.9], WP:[-211,-21.75,-189.3,-9.65],
 GSC:[-26.3,-85.6,27,-64.2]
};
const clamp=x=>Math.max(0,Math.min(1,x));
const curve=x=>{const t=clamp(x);return t*t*(3-2*t);};
function extent(f){
 const a=[Infinity,Infinity,-Infinity,-Infinity];
 for(const [x,z,u,v] of f.outline){
  a[0]=Math.min(a[0],x);a[1]=Math.min(a[1],z);a[2]=Math.max(a[2],u);a[3]=Math.max(a[3],v);
 }
 return a;
}
// A door landing is deliberately inset from the outer wall. Find the
// actual edge so a sill, kick plate or mullion cannot cross the clear opening.
export function threshold122(g,i){
 const d=g.doors?.[i],p=g.entries?.[i];
 if(!d||!p||g.level||g.f.dome)return null;
 const {dx,dy}=d,[x,z]=p;
 let h=Infinity,edge;
 for(const e of g.edges){
  if(e[4]!=='edge')continue;
  const t=crossing(e,x,z,dx,dy);
  if(t<h){h=t;edge=e;}
 }
 if(!edge||h>4)return null;
 return {x:x+(h-.07)*dx,z:z+(h-.07)*dy,edge,distance:h};
}
export function jambs122(g){
 const parts=[];
 const openings=g.entries.map((_,i)=>threshold122(g,i)).filter(Boolean);
 for(const e of g.edges){
  const [x,z,u,v]=e,side=x===u,first=side?z:x,last=side?v:u;
  const cuts=openings.filter(o=>o.edge===e).map(o=>side?o.z:o.x).sort((a,b)=>a-b);
  if(!cuts.length){parts.push(e);continue;}
  let begin=first;
  const put=end=>{if(end>begin+.02)parts.push(side?[x,begin,u,end,'edge']:[begin,z,end,v,'edge']);};
  for(const center of cuts){put(center-1.238);begin=center+1.238;}
  put(last);
 }
 return parts;
}
// A sight line from an enclosed floor must cross a curtain wall, a
// balustrade or a slab opening before it can reach the outdoor scene.
// Keep the original output resolution and the original projection. Cull
// and scissor only the rows that are completely behind floor or ceiling.
function windowBounds122(g){
 const H=g.f.h||4.3,openings=[];
 for(const [x,z,u,v] of g.edges)
  openings.push([x,0,z, u,0,v, u,H,v, x,H,z]);
 function hole(x,z,u,v,y){openings.push([x,y,z, u,y,z, u,y,v, x,y,v]);}
 for(const [x,z,u,v,open,terrace] of g.cells)
  if(open||terrace)hole(x,z,u,v,H);
 for(const [x,z,u,v] of g.cuts||[]){
  if(g.level)hole(x,z,u,v,0);
  if(g.level+1<g.b.floors.length)hole(x,z,u,v,H);
 }
 return {H,openings,cells:g.cells};
}
// Clip in homogeneous space against the left and right edges. Quads
// may include a point behind the eye or run across the whole viewport.
function halfPlane122(input,n,out,side){
 if(!n)return 0;
 let i=n-3,d=input[i+2]+side*input[i],m=0;
 for(let j=0;j<n;j+=3){
  const e=input[j+2]+side*input[j];
  if((d<0)!==(e<0)){
   const t=d/(d-e);
   for(let k=0;k<3;k++)out[m++]=input[i+k]+t*(input[j+k]-input[i+k]);
  }
  if(e>=0){out[m++]=input[j];out[m++]=input[j+1];out[m++]=input[j+2];}
  i=j;d=e;
 }
 return m;
}
function verticalBand122(bounds,cam,a,b,matrix){
 if(!bounds||!cam.isPerspectiveCamera)return;
 const {x,y,z}=cam.position;
 if(y<.12||y>bounds.H-.12||!bounds.cells.some(([l,t,r,d])=>x>l-.0001&&x<r+.0001&&z>t-.0001&&z<d+.0001))return;
 const m=matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).elements;
 let lo=1,hi=-1;
 for(const p of bounds.openings){
  for(let i=0;i<12;i+=3){
   const X=p[i],Y=p[i+1],Z=p[i+2];
   a[i]=m[0]*X+m[4]*Y+m[8]*Z+m[12];
   a[i+1]=m[1]*X+m[5]*Y+m[9]*Z+m[13];
   a[i+2]=m[3]*X+m[7]*Y+m[11]*Z+m[15];
  }
  const n=halfPlane122(b,halfPlane122(a,12,b,1),a,-1);
  for(let i=0;i<n;i+=3){
   if(a[i+2]<.001)return;
   const y=a[i+1]/a[i+2];
   lo=Math.min(lo,y);hi=Math.max(hi,y);
  }
  if(hi>=.96&&lo<=-.96)return;
 }
 lo=Math.max(-1,lo-.038);hi=Math.min(1,hi+.038);
 if(hi>lo&&hi-lo<1.94)return [lo,hi];
}
const frames=new WeakMap();
export function survey122(g,first){
 if(!g||(!g.f.dome&&!envelopes[g.b.code]))return null;
 if(frames.has(g))return frames.get(g);
 if(g.f.dome){
  // The five-metre clamshell sits on a raised mound. Its two campus
  // triggers are on the approaches, well beyond the rim (dome_grade.py).
  const frame={dome:true,code:g.b.code,level:g.level,plan:extent(g.f),
   site:[-239.5,168.3,-234.5,173.3],height:1.568,doors:[],edges:[],walls:[]};
  frames.set(g,frame);
  return frame;
 }
 const site=envelopes[g.b.code],plan=extent(g.f);
 const doors=[];
 for(const [i,d] of first.doors.entries()){
  const p=first.entries[i];
  if(!p||!Number.isFinite(d.trigger?.east+d.trigger?.north))continue;
  const {dx:nx,dy:nz}=d;
  const wall=threshold122(first,i);
  doors.push({id:d.id,nx,nz,x:wall?.x??p[0]+nx*.76,z:wall?.z??p[1]+nz*.76,u:d.trigger.east,v:-d.trigger.north});
 }
 const height=g.b.floors.slice(0,g.level).reduce((y,f)=>y+(f.h||4.3),0);
 const frame={code:g.b.code,level:g.level,site,plan,doors,height,bounds:windowBounds122(g),edges:g.edges.filter(e=>e[4]!=='rail'),walls:g.f.walls||[]};
 frames.set(g,frame);
 return frame;
}
// Smoothly blend the measured jamb offsets by position, never by camera
// bearing. A head turn in place must not pan the scenery sideways.
export function register122(frame,x,z){
 const {site:a,plan:b}=frame;
 const east=a[0]+(x-b[0])*(a[2]-a[0])/(b[2]-b[0]);
 const south=a[1]+(z-b[1])*(a[3]-a[1])/(b[3]-b[1]);
 let weight=0,u=0,v=0,best=0;
 for(const d of frame.doors){
  if(frame.level&&(d.x<frame.plan[0]-1||d.x>frame.plan[2]+1||d.z<frame.plan[1]-1||d.z>frame.plan[3]+1))continue;
  const dx=x-d.x,dz=z-d.z;
  const r=Math.hypot(dx,dz),f=1-curve((r-7)/22);
  // Between opposite doors in a shallow room the camera boom can be
  // closer to the other door than the player. Pin the near landing.
  if(r<=4.55)return [d.u+dx,d.v+dz];
  if(f<=0)continue;
  const w=f/((r-4.55)**2);
  u+=(d.u+dx)*w;v+=(d.v+dz)*w;weight+=w;
  best=Math.max(best,f);
 }
 return weight?[east+(u/weight-east)*best,south+(v/weight-south)*best]:[east,south];
}
function crossing(edge,x,z,dx,dz){
 const [a,b,c,d]=edge;
 const l=c-a,k=d-b,den=dx*k-dz*l;
 if(Math.abs(den)<1e-7)return Infinity;
 const q=((a-x)*dz-(b-z)*dx)/den,t=((a-x)*k-(b-z)*l)/den;
 return t>.015&&q>=-.0001&&q<=1.0001?t:Infinity;
}
// Probe the actual aperture. Internal solid walls and cutaway floor maps do
// not need a second draw. Each hit is associated with its outward normal.
export function aperture122(frame,x,z,yaw,tan,aspect){
 const dx=-Math.sin(yaw),dz=-Math.cos(yaw);
 if(frame.dome){
  // A tangent follows the bearing, removing only the outer enclosure
  // from this view. The camera still translates metre for metre.
  const [a,b,c,d]=frame.site;
  return {nx:dx,nz:dz,plane:(a+c)*.5*dx+(b+d)*.5*dz+2.76};
 }
 let winner,score=-Infinity;
 for(let i=-8;i<=8;i++){
  const u=i/8,rx=dx-dz*tan*aspect*u,rz=dz+dx*tan*aspect*u;
  let t=Infinity,e;
  for(const v of frame.edges){
   const d=crossing(v,x,z,rx,rz);
   if(d<t){t=d;e=v;}
  }
  if(!e)continue;
  if(frame.walls.some(w=>w[4]!=='glass'&&crossing(w,x,z,rx,rz)<t-.07))continue;
  const horizontal=e[1]===e[3],nx=horizontal?0:Math.sign(rx),nz=horizontal?Math.sign(rz):0;
  const value=2.4*(1-Math.abs(u))+.82*(nx*dx+nz*dz)-.026*Math.min(32,t);
  if(value<=score)continue;
  score=value;
  const cx=x+t*rx,cz=z+t*rz;
  let plane;
  // The glazing is recessed from the door threshold. Hold framing along
  // the same facade while passing the doorway and its near piers.
  const gates=frame.doors.filter(d=>d.nx===nx&&d.nz===nz);
  const side=nx<0?0:nz<0?1:nx>0?2:3;
  // Set-back windows on upper floors must look through the projecting
  // lower volumes, eaves and the glass skin of their own building.
  plane=frame.site[side]*(nx||nz);
  if(frame.code==='CC'&&nx&&cz>26&&cz<107){
   // The two courtyards lie alongside the diagonal conference wing.
   plane=nx>0?-240+.15*(cz-74):278-.15*(cz-58);
  }
  if(gates.length&&!frame.level){
   const rank=d=>Math.hypot(cx-d.x,cz-d.z);
   const door=gates.reduce((p,d)=>rank(p)<rank(d)?p:d);
   const factor=1-curve((rank(door)-2.2)/4.5);
   plane+=(nx*door.u+nz*door.v-plane)*factor;
  }
  winner={nx,nz,plane:plane+.18,depth:t,cx,cz};
 }
 return winner;
}

// Window bands in the original single-storey halls and the sports centre
// use opaque shaders. Sample the one shared capture within their existing
// glazing, leaving wall piers, signs, decals and mullions at indoor depth.
export const portalShader122=`
uniform sampler2D glass122;
uniform vec4 pane122;
uniform vec3 veil122;
varying vec4 clip122;
float clearPane122(vec3 p,float depth){
 vec2 q=p.xz-pane122.xy;
 float dist=abs(dot(q,pane122.zw)),side=abs(dot(q,vec2(pane122.w,-pane122.z)));
 return veil122.x*step(dist,depth)*(1.-smoothstep(veil122.y-.12,veil122.y,side));
}
vec3 outside122(){
 return texture2D(glass122,clip122.xy/clip122.w*.5+.5).rgb;
}`;
export function glassUniforms122(T){
 return {glass122:{value:null},pane122:{value:new T.Vector4()},veil122:{value:new T.Vector3()}};
}
export function setGlass122(uniforms,stats,texture){
 const p=stats?.view?.wall?.pane;
 uniforms.glass122.value=p?texture:null;
 if(!p||!texture){uniforms.veil122.value.set(0,0,0);return;}
 uniforms.pane122.value.set(p.x,p.z,p.dx,p.dz);
 uniforms.veil122.value.set(p.weight,p.half,p.band?1:0);
}
export function entrance122(d,mid,k,reverse=false){
 if(!mid||!Number.isFinite(d.trigger?.east+d.trigger?.north))return;
 return {id:d.id,x:mid.x/k,z:mid.z/k,dx:d.dx,dz:d.dy,half:reverse?d.width/(2*k):6.24,
  u:d.trigger.east,v:-d.trigger.north};
}
// Cull by aperture, not by player distance alone. Test the near corners
// against the optical cone, including side views on wide screens. A player
// may be facing the wall while the camera is still on the landing.
export function entranceAperture122(frame,pos,yaw,tan,aspect){
 const dx=-Math.sin(yaw),dz=-Math.cos(yaw),flip=frame.reverse?-1:1;
 let best=-Infinity,wall;
 for(const p of frame.panes){
  if(pos.y<p.minY||pos.y>p.maxY)continue;
  const x=p.x-pos.x,z=p.z-pos.z;
  const depth=p.dx*x+p.dz*z,u=x*p.dz-z*p.dx;
  if(depth<.03||depth>(p.band?61:39))continue;
  const forward=dx*p.dx+dz*p.dz,side=dx*p.dz-dz*p.dx;
  if(forward<-.14)continue;
  const r=Math.max(0,Math.abs(u)-p.half),range=Math.hypot(depth,r);
  const fraction=tan*aspect,low=Math.atan2(u-p.half,depth),hi=Math.atan2(u+p.half,depth);
  const a=Math.atan2(side,forward),miss=Math.max(low-a,0,a-hi);
  const angle=Math.atan(fraction)+.052;
  if(miss>=angle)continue;
  const weight=(1-curve((range-(p.band?48:28))/(p.band?13:11)))*(1-curve((miss-angle+.10)/.10));
  if(weight<.001)continue;
  const rank=weight*(Math.max(.06,forward)+.41)/(1+range*.106+miss*1.3);
  if(rank<=best)continue;
  best=rank;
  const nx=p.dx*flip,nz=p.dz*flip;
  // Maintain unit parallax at doors; compress the long plan of the sports
  // centre between hall69.RIGHT and the revised sports_west.SILL.
  const u0=p.band?380.298-150.896*pos.x/214:p.u-flip*x;
  const v0=p.v-flip*z;
  wall={nx,nz,plane:nx*p.u+nz*p.v+(p.clearance??.19),pane:{...p,weight},u:u0,v:v0};
 }
 return wall;
}

export function windowView122(T,world,renderer,s){
 const perspective=new T.PerspectiveCamera(),overhead=new T.OrthographicCamera(),focus=new T.Vector3(),up=new T.Vector3(0,1,0);
 let lens=perspective;
 const frustum=new T.Frustum(),matrix=new T.Matrix4();
 const clip=new T.Plane(),v=new T.Vector4(),q=new T.Vector4(),scene=new T.Scene();
 // No cloned campus, materials or textures. The temporary scene borrows
 // visible outdoor roots, without changing their parent or local transforms.
 const roots=new Set();
 const stripA=new Float64Array(24),stripB=new Float64Array(24),saved=new T.Vector4();
 let band,previous;
 const sheet=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{map122:{value:null}},toneMapped:false,depthWrite:false,
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:'varying vec2 st;uniform sampler2D map122;void main(){gl_FragColor=texture2D(map122,st);}'
 }));
 sheet.name='Shared window view';sheet.renderOrder=10000;sheet.frustumCulled=false;sheet.visible=false;
 world.add(sheet);
 const campus=Object.create(s);
 Object.assign(campus,{scene:'campus',atlas119:null,ab:null,sight:null,closeup:false});
 let frame=null,texture=null,fresh=false,last=0,key='',eye=new T.Vector3(),rotation=new T.Quaternion(),fov=0,ready=false;
 const stats={frames:0,direct:0,reuses:0,hidden:0,draws:0,triangles:0,pending:0,view:null,bytes:0};
 function release(){
  if(texture){texture.dispose();texture=null;sheet.material.uniforms.map122.value=null;stats.bytes=0;}
  key='';ready=fresh=false;
 }
 function project(cam,weather,yaw,stars,px,pz,aim,portal=null){
  const g=s.atlas119?.current;
  sheet.visible=fresh=false;stats.view=null;
  const top=cam.isOrthographicCamera;
  frame=!s.closeup&&g&&!(g.f.dome&&s.atlas119.observing)?survey122(g,s.atlas119.floor(g.b.id,0)):null;
  if(!s.closeup&&!g&&portal)frame=portal;
  if(!frame){
   if(texture&&!g)release();
   return;
  }
  const pos=cam.position,tan=top?0:Math.tan(cam.fov*Math.PI/360);
  let wall;
  if(frame.panes){
   if(!top)wall=entranceAperture122(frame,pos,yaw,tan,cam.aspect);
  }else if(top){
   // A plan cutaway should meet the actual paving. Slice off the roof
   // parallel to grade, without projecting upper storeys into the room.
   const radius=Math.hypot(cam.right,cam.top)/Math.max(.17,Math.abs(cam.matrixWorld.elements[9]));
   if(!frame.dome&&!frame.edges.some(([x,z,u,v])=>
     Math.hypot(Math.max(x-aim.x,0,aim.x-u),Math.max(z-aim.z,0,aim.z-v))<radius+2)){
    stats.hidden++;return;
   }
   wall={nx:0,nz:0,plane:-.42-frame.height*Number(!!frame.dome)};
  }else wall=aperture122(frame,pos.x,pos.z,yaw,tan,cam.aspect);
  if(!wall){stats.hidden++;return;}
  const {nx,nz,plane}=wall;
  const [siteX,siteZ]=frame.panes?[0,0]:register122(frame,px,pz);
  const e=wall.u??(siteX+pos.x-px),z=wall.v??(siteZ+pos.z-pz);
  lens=top?overhead:perspective;
  lens.copy(cam);lens.position.set(e,pos.y+frame.height,z);
  if(frame.reverse)lens.rotateOnWorldAxis(up,Math.PI);
  focus.set(siteX+aim.x-px,aim.y+frame.height,siteZ+aim.z-pz);
  lens.updateMatrixWorld(true);
  const offset=top?plane+lens.position.y:Math.max(.065,plane-nx*e-nz*z);
  // Oblique near plane rejects our own shell at every window mullion.
  // Only the window camera is changed; the indoor depth buffer stays local.
  clip.normal.set(nx,top?-1:0,nz);clip.constant=top?-plane:-(offset+nx*e+nz*z);
  clip.applyMatrix4(lens.matrixWorldInverse);
  v.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant);
  q.set(Math.sign(v.x)||1,Math.sign(v.y)||1,1,1).applyMatrix4(lens.projectionMatrixInverse);
  const dot=q.dot(v);
  if(dot<=.00001)return;
  v.multiplyScalar(2/dot);
  const a=lens.projectionMatrix.elements;
  a[2]=v.x-a[3];a[6]=v.y-a[7];a[10]=v.z-a[11];a[14]=v.w-a[15];
  lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
  band=renderer.getScissorTest&&!renderer.getScissorTest()&&!renderer.getRenderTarget()?
    verticalBand122(frame.bounds,cam,stripA,stripB,matrix):null;
  matrix.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse);
  if(band){
   const e=matrix.elements,k=2/(band[1]-band[0]),t=1-band[1]*k;
   // Clip only the visibility planes. Projection and texel locations
   // in the shared framebuffer remain exactly those of the indoor eye.
   for(let i=0;i<16;i+=4)e[i+1]=e[i+1]*k+t*e[i+3];
  }
  frustum.setFromProjectionMatrix(matrix);
  const {width,height}=renderer.domElement;
  const stamp=[s.scene,frame.level,wall.pane?.id,weather.mode,weather.air.season,stars,width,height,s.prefs.quality,top?cam.top:'p'].join('/');
  const when=performance.now();
  stats.view={code:frame.code,level:frame.level,local:[pos.x,pos.y,pos.z],eye:lens.position.toArray(),wall,offset,band:band||null};
  if(ready&&texture&&stamp===key&&(top||Math.abs(fov-cam.fov)<.015)&&
    eye.distanceToSquared(lens.position)<.000009&&Math.abs(rotation.dot(lens.quaternion))>.99999998&&when-last<200){
   stats.reuses++;sheet.visible=true;return;
  }
  if(stamp!==key)ready=false;
  key=stamp;
  return {lens,frustum,campus,tan,scene,eye:top?focus:lens.position,top,yaw:frame.reverse?yaw+Math.PI:yaw};
 }
 function draw(outside,batches,complete,spatial){
  if(!complete){
   stats.pending++;sheet.visible=!!texture&&ready&&
     (!previous||!!band&&previous[0]<=band[0]&&previous[1]>=band[1]);
   if(sheet.visible)return;
  }
  const {width,height}=renderer.domElement;
  if(!texture||texture.image.width!==width||texture.image.height!==height){
   texture?.dispose();
   texture=new T.FramebufferTexture(width,height);
   sheet.material.uniforms.map122.value=texture;
   stats.bytes=width*height*4;
  }
  const children=scene.children;
  roots.clear();
  for(const obj of outside)if(obj)roots.add(obj);
  for(const obj of batches)if(obj.visible&&!obj.geometry.userData.waiting86)roots.add(obj.parent||obj);
  children.length=0;
  for(const obj of roots)if(obj!==world)children.push(obj);
  scene.background=world.background;
  try{
   if(band){
    renderer.getScissor(saved);
    const d=renderer.getPixelRatio();
    const y=Math.max(0,Math.floor((1+band[0])*.5*height)-2);
    const high=Math.min(height,Math.ceil((1+band[1])*.5*height)+2);
    renderer.setScissor(0,y/d,width/d,(high-y)/d);renderer.setScissorTest(true);
   }
   try{spatial.draw(lens,frustum,()=>renderer.render(scene,lens));}
   finally{
    if(band){renderer.setScissorTest(false);renderer.setScissor(saved);}
   }
   previous=band;
   renderer.copyFramebufferToTexture(texture);
   stats.frames++;stats.draws=renderer.info.render.calls;stats.triangles=renderer.info.render.triangles;
   stats.roots=children.length;stats.batches=batches.length;
   eye.copy(lens.position);rotation.copy(lens.quaternion);fov=lens.fov;
   last=performance.now();sheet.visible=fresh=true;ready=complete;
  }finally{
   children.length=0;roots.clear();
  }
 }
 // The exterior already fills the back buffer on a changed view. Clear
 // only its depth when drawing the room, preserving edge samples. The copy
 // is still needed for stationary views and the two photo render sizes.
 function present(submit){
  if(!fresh||!sheet.visible||!renderer.autoClear||!renderer.autoClearDepth||
     renderer.getRenderTarget())return submit();
  fresh=sheet.visible=false;
  const clear=renderer.autoClearColor,sky=world.background;
  try{
   renderer.autoClearColor=false;world.background=null;
   stats.direct++;return submit();
  }finally{
   renderer.autoClearColor=clear;world.background=sky;sheet.visible=true;
  }
 }
 return {project,draw,present,stats,get map(){return sheet.visible?texture:null;},
  finishPanes(){if(frame?.panes)sheet.visible=false;},dispose(){
  release();sheet.removeFromParent();sheet.geometry.dispose();sheet.material.dispose();
 }};
}
