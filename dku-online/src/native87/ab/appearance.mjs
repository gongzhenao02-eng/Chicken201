import {stageMap,reflectBindings} from '../warm105.mjs';
import {glassUniforms122,setGlass122,portalShader122} from '../windows122.mjs';
import {pinStaticTree} from '../blocks85.mjs';
import * as T from 'three';
import g from './plan.mjs';
import {stepHeight,fittings107} from './floor.mjs';
import {installArt118,stoneFace118,slab118,ceiling118,carpet118,oak118,upholstery118,galleryWall118,signBack118} from './art118.mjs';
const shaderHeader=`
varying vec3 abP;
varying vec3 abN;
uniform float abNight;
float abHash(vec2 p){
 vec3 x=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));x+=dot(x,x.yzx+33.33);
 return fract((x.x+x.y)*x.z);
}
float abGrain(vec2 uv,float freq){
 vec2 p=uv*freq;
 float d=max(length(dFdx(p)),length(dFdy(p)));
 return (abHash(floor(p))-.5)*(1.-smoothstep(.54,2.75,d));
}
float abSeam(float q,float wid){
 float delta=length(vec2(dFdx(q),dFdy(q)))+.0001;
 return (1.-smoothstep(wid,wid+delta,abs(fract(q+.5)-.5)))*min(1.,wid*2./delta);
}
`;
// Directional carpet squares with alternating stripe widths, and cut terrazzo joints.
const finishes={
 Stripe:`
 vec2 st=abP.xz/.54;
 vec2 cell=floor(st);
 float phase=abHash(cell);
 float l=fract(st.x+phase)*10.5;
 float stripe=abHash(vec2(floor(l),phase));
 float val=(stripe-.43)*.956+phase*.29-.105;
 val*=1.-smoothstep(.85,2.8,length(fwidth(st))*7.);
 outgoingLight*=vec3(.695,.725,.763)*(.837+val+.14*abGrain(abP.xz,267.)-.08*(abSeam(st.x,.004)+abSeam(st.y,.004)));
 // The third-floor carpet shares a slab with the exposed gallery soffit.
 if(abN.y<-.98&&abs(abP.y-10.04)<.005&&abP.x>8.1&&abP.z< -7.54)
  outgoingLight=vec3(.331,.321,.306)+outgoingLight*.35;
 `,
 Check:`
 vec2 c=abP.xz/.947;
 float ck=mod(floor(c.x)+floor(c.y),2.);
 outgoingLight*=vec3(.805,.829,.867)*(.846+.28*ck+.13*abGrain(abP.xz,91.));
 `,
 Panel:`
 vec2 uv=abP.xz/vec2(.632,.638);
 if(abs(abN.y)>.9)outgoingLight*=1.-.27*max(abSeam(uv.x,.0043),abSeam(uv.y,.0043));
 `,
 Slab:slab118,
 Terrazzo:`
 vec2 st=abP.xz;
 vec3 ray=normalize(abP-cameraPosition);
 float seam=max(abSeam(st.x/1.6,.00098),abSeam(st.y/1.6,.00098));
 float n=abGrain(st,338.)+.42*abGrain(st,87.);
 if(abPlane118.y>.89){
  outgoingLight*=mix(.95,.84,abPolish118)+.12*n-.387*seam;
  vec3 fres=reflect(ray,abPlane118);
  vec2 hit=st+fres.xz*min(22.,3.54/max(.098,fres.y));
  vec2 delta=abs(fract(hit/vec2(4.01,3.93)+.5)-.5)*vec2(3.99,3.93);
  float spec=exp(-dot(delta*vec2(1.1,3.7),delta*vec2(1.1,3.7)));
  outgoingLight+=vec3(1.,.96,.87)*spec*mix(.06,.182,abPolish118)*(1.-smoothstep(.09,.46,length(fwidth(hit))));
  if(abP.y>9.9&&abs(abP.x)<1.326&&abP.z< -11.17){
   vec2 tile=abs(fract(hit/vec2(2.73,5.498)+.5)-.5)*vec2(2.73,5.498);
   float glow=1.-smoothstep(.09,.258,length(tile*vec2(.32,1.1)));
   outgoingLight+=vec3(.37,.385,.432)*glow;
  }
  outgoingLight+=vec3(.035,.043,.057)*pow(1.-clamp(dot(-ray,abPlane118),0.,1.),3.);
 }
 `,
 Wall:`
 outgoingLight*=.91+abGrain(abP.xy+abP.zy,174.)*.036;
 float dark=1.-smoothstep(1.22,1.8,abs(abP.x));
 if(abP.y>10.24&&abP.z< -11.24&&abP.z> -45.7)outgoingLight*=1.-.4*dark;
 `+galleryWall118,
 Rug:carpet118,
 Walnut:`
 outgoingLight*=.88+.14*abGrain(vec2(abP.x+abP.z,abP.y*12.),16.);
 `
};
const windows=`
 // A layered, distant campus silhouette behind the façade responds to the viewing angle and the game clock.
 vec3 ray=normalize(abP-cameraPosition);
 float sx=abs(abN.x)>.7?abP.z+ray.z*16.:abP.x+ray.x*16.;
 float sy=abP.y+ray.y*16.;
 float h=5.+abHash(vec2(floor(sx/7.),2.))*8.5;
 vec3 sky=mix(vec3(.52,.634,.69),vec3(.014,.027,.052),abNight);
 vec3 facade=mix(vec3(.215,.26,.26),vec3(.009,.019,.027),abNight);
 vec2 uv=vec2(sx/1.93,sy/2.96);
 vec2 p=fract(uv);
 float mask=step(.157,p.x)*step(.13,p.y)*step(p.x,.935)*step(p.y,.812);
 float t=abHash(floor(uv));
 float w=mask*step(.74,t);
 vec3 shade=mix(facade,sky,smoothstep(h-.12,h+.05,sy));
 shade=mix(shade,mix(vec3(.066,.146,.179),vec3(.515,.385,.215),w*abNight),mask*(1.-smoothstep(h-1.,h,sy))*.62);
 shade=mix(shade,mix(vec3(.092,.143,.134),vec3(.011,.024,.029),abNight),1.-smoothstep(-1.,1.9,sy));
 vec3 ref=reflect(ray,abN);
 vec2 q=vec2(dot(ref.xz,vec2(1.2,.86)),ref.y);
 float strip=pow(max(0.,cos((q.y+abP.y*.07)*28.)),51.)*.029;
 outgoingLight=shade*.716+vec3(.025,.03,.035)+strip+pow(1.-abs(dot(ray,abN)),3.)*vec3(.115,.115,.099);
`;
const localShade=`
 vec3 normal=normalize(abN);
 vec3 a=normalize(vec3(-.35,.838,.34)),b=normalize(vec3(.761,.61,-.43));
 vec3 ray=normalize(abP-cameraPosition);
 float att=.527+.455*max(0.,dot(normal,a))+.289*max(0.,dot(normal,b))+.124*normal.y;
 float back=1.-smoothstep(0.,1.18,7.-abs(abP.z));
 if(abP.z< -6.8&&abP.z> -7.32&&abs(abP.x)<8.2){
  float d=min(abs(abP.y-5.-.48*(abP.x-8.1)),abs(abP.y-4.95+.5*(abP.x-8.1)));
  att*=.67+.31*smoothstep(.0,2.75,d);
 }
 outgoingLight*=att*(1.+.053*abGrain(vec2(abP.x+abP.z,abP.y),355.));
`;
// A low-resolution planar reflection for polished stone only. The buffer is local
// to AB. Carpet, window images and the external campus renderer remain independent.
function floorReflection(r,s,root,night){
 const mirror=new T.PerspectiveCamera(),forward=new T.Vector3(),up=new T.Vector3(),target=new T.Vector3();
 const plane=new T.Plane(),cp=new T.Vector4(),corner=new T.Vector4();
 const previous=new T.Matrix4(),outside=[];
 const surface={value:0},amount={value:0},matrix={value:new T.Matrix4()},texture={value:null};
 const uniforms={abReflection:texture,abSurface:surface,abAmount:amount,abProject:matrix};
 let buffer=null,frameStamp=-1,sky=-1,season=null,dirty=true,level=-1,drops=0,starsOn=false;
 const lowPower=()=>s.prefs.quality==='low'||s.prefs.quality==='mobile'||window.matchMedia('(pointer: coarse)').matches&&s.prefs.quality!=='high';
 function dispose(){buffer?.dispose();buffer=null;texture.value=null;amount.value=0;dirty=true}
 function reflect(cam,clock,dt){
  // Keep measuring while the mirror is suspended, otherwise one busy
  // staircase permanently disables it for the rest of the visit.
  if(drops>44||s.prefs.quality==='high'){
    drops=s.prefs.quality==='high'?0:Math.max(0,drops-(dt>0&&dt<.027?.18:0));
  }
  if(!root.visible||!cam.isPerspectiveCamera||lowPower()||drops>44){
   amount.value=0;dirty=true;return;
  }
  const point=s.ab.here();
  if(!point||point.k>2||point.k===0&&point.x< -8.06&&point.y>7.53){
   dirty=true;amount.value=0;return;
  }
  const y=[0,g.H,g.K][point.k];
  const high=s.prefs.quality==='high';
  const size=high?704:432,rows=Math.max(104,Math.round(size/cam.aspect));
  if(cam.position.y-y<.08){amount.value=0;dirty=true;return;}
  // Tile patches well inside carpeted wings have no polished floor in view.
  if(point.k===2&&(point.y>15&&Math.abs(point.x)>2.2||point.y< -16.9&&point.x<6)||
    point.k===1&&(point.y>12.12||point.y< -12.5&&point.x<6.72)){
    amount.value=0;dirty=true;return;
  }
  if(!high&&dt>0){
    drops=Math.max(0,drops+(dt>.033?1:-.35));
    if(drops>44)drops=60;
  }
  if(!buffer){
   buffer=new T.WebGLRenderTarget(size,rows,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,depthBuffer:true});
   buffer.texture.generateMipmaps=true;buffer.texture.name='AB stone reflection';
   texture.value=buffer.texture;
  }
  if(buffer.width!==size||buffer.height!==rows){buffer.setSize(size,rows);dirty=true;}
  if(y!==level||night.value!==sky||season!==s.ab.field.eventOn||starsOn!==!!s.starry93)dirty=true;
  starsOn=!!s.starry93;
  amount.value=high?1:.865;
  if(!dirty&&clock-frameStamp<1/(high?29:18))return;
  cam.updateMatrixWorld();
  if(!dirty&&previous.equals(cam.matrixWorld)&&cam.fov===mirror.fov)return;
  level=y;surface.value=y;sky=night.value;season=s.ab.field.eventOn;
  mirror.fov=cam.fov;mirror.aspect=cam.aspect;mirror.near=.035;mirror.far=140;
  mirror.position.copy(cam.position);mirror.position.y=2*y-cam.position.y;
  cam.getWorldDirection(forward);forward.y=-forward.y;
  up.set(0,1,0).applyQuaternion(cam.quaternion);up.y=-up.y;
  mirror.up.copy(up);mirror.lookAt(target.copy(mirror.position).add(forward));
  mirror.updateMatrixWorld();mirror.updateProjectionMatrix();
  matrix.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
  // Oblique near plane clips everything below the active storey.
  plane.normal.set(0,1,0);plane.constant=-y-.002;
  plane.applyMatrix4(mirror.matrixWorldInverse);
  cp.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  const e=mirror.projectionMatrix.elements;
  corner.set((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
  const d=cp.dot(corner);
  if(!(d>.001)){amount.value=0;dirty=true;return}
  cp.multiplyScalar(2/d);
  e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1;e[14]=cp.w;
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
  const saved=r.getRenderTarget();
  // All materials sampling this texture are hidden during the reflection pass.
  try{
   for(const m of outside)m.visible=false;
   r.setRenderTarget(buffer);r.render(root,mirror);
   previous.copy(cam.matrixWorld);dirty=false;frameStamp=clock;
  }finally{
   r.setRenderTarget(saved);
   for(const m of outside)m.visible=true;
  }
 }
 return {uniforms,reflect,dispose,lowPower,exclude:o=>outside.push(o)};
}
const reflectionDeclarations=`
uniform sampler2D abReflection;
uniform float abSurface;
uniform float abAmount;
uniform mat4 abProject;
`;
const reflectionFragment=`
 if(abPlane118.y>.94&&abAmount>0.&&abs(abP.y-abSurface)<.026){
  vec4 clip=abProject*vec4(abP,1.);
  vec2 tc=clip.xy/max(.001,clip.w)*.5+.5;
  vec2 border=min(tc,vec2(1.)-tc);
  float fade=smoothstep(.0,.115,min(border.x,border.y));
  vec3 toEye=normalize(cameraPosition-abP);
  float facing=max(.0,toEye.y);
  float graze=pow(1.-facing,3.);
  float v=abGrain(abP.xz,296.);
  vec3 stoneImage=textureLod(abReflection,tc+vec2(v*.003),1.35+.78*facing).rgb;
  outgoingLight=mix(outgoingLight,stoneImage,min(.317,.104+.278*graze)*abAmount*fade*mix(.52,1.,abPolish118));
 }
`;
function shade(o,night,grounds,reflection,stars,skySource,glass){
 const old=o.material,k=old.name,tag=k.replace(/^Event\./,'');
 const pos=!!old.map,lit=k.startsWith('Lit.'),matType=lit?k.slice(4):tag;
 const mirror=k==='Lit.Terrazzo'||k==='Lit.Slab';
 if(mirror||tag==='Glass')reflection.exclude(o);
 const c=g.palette[tag];
 const cfg={vertexColors:!!o.geometry.attributes.color,color:c?new T.Color(...c[0]):old.color.clone(),side:T.FrontSide,toneMapped:false};
 let modify='',material;
 if(lit){
  cfg.map=old.map;cfg.map.anisotropy=4;cfg.color=new T.Color(.865,.865,.874);
  modify=(mirror?stoneFace118:'')+(finishes[matType]||'')+'\noutgoingLight*=mix(vec3(1.),vec3(.737,.696,.638),abNight);';
 }else if(tag==='Glass'){
  material=new T.MeshPhongMaterial({color:0x9bbec1,transparent:true,opacity:.088,depthWrite:false,shininess:92,specular:0x8c9b99,side:T.DoubleSide});
  material.forceSinglePass=true;o.renderOrder=5;
 }else if(tag==='Frit'||tag==='CobaltGlass'){
  // Filter the repeated dot masks analytically so they stay stable during a walk.
  cfg.transparent=true;cfg.opacity=tag==='Frit'?.49:.56;cfg.depthWrite=false;
  cfg.side=T.FrontSide;
  o.renderOrder=tag==='Frit'?7:6;
  modify=tag==='Frit'?`
   vec2 p=vec2(abs(abN.x)>.55?abP.z:abP.x,abP.y);
   vec2 f=p/vec2(.0172,.0149);f.x+=.5*mod(floor(f.y),2.);
   float r=length(fract(f)-.5);
   float delta=length(fwidth(p/.017));
   float dots=mix(1.-smoothstep(.21,.272+min(.097,delta*.45),r),.227,smoothstep(.225,1.17,delta));
   float xy=abs(abN.z);
   bool square=abP.y>5.2&&abP.y<8.1&&abs(abP.z-11.419)<.04;
   bool etch=abP.y<3.32&&abs(abP.x-8.35)<.08;
   vec2 m=p*vec2(2.31,2.31);
   m.x+=mod(floor(m.y),2.)*.5;
   float pattern=max(abSeam(m.x,.046),abSeam(m.y,.046));
   diffuseColor.a=etch?.56:square?.36+.294*pattern:.39+.306*dots;
   outgoingLight=etch?vec3(.793,.812,.8):square?mix(vec3(.193,.315,.274),vec3(.677,.719,.661),pattern):vec3(.638,.646,.63)*(.97-.66*dots);
   outgoingLight*=1.-abNight*.142;
  `:`
   vec3 r=reflect(normalize(abP-cameraPosition),normalize(abN));
   float band=pow(max(0.,cos(21.*r.y)),37.);
   outgoingLight=vec3(.012,.041,.282)+vec3(.076,.13,.23)*band+vec3(.032,.062,.129)*abs(r.y);
  `;
 }else if(pos){
  cfg.map=old.map;cfg.map.anisotropy=8;
  cfg.color=new T.Color(...(tag==='Banners'?[.785,.763,.754]:[.911,.911,.911]));
 }else if(tag==='Glow'||tag==='GoldLight'){
  cfg.color.setHex(tag==='Glow'?0xfff7e6:0xffce71);
 }else if(tag==='Vista'){
  modify=windows;
  if(grounds)modify+=`
   // Environment capture taken at each of the original campus thresholds.
   // Blend two heights to keep views stable along the stairs and through the lift lobbies.
   float side=abP.x>0.?1.:-1.;
   float right=side*ray.z,front=side*ray.x;
   float at=side*(abP.z-(side<0.?1.2:2.6));
   if(abs(abN.z)>.72){right=ray.x;front=abs(ray.z);at=abP.x-20.03;}
   float a=atan(right+clamp(at*.024,-.277,.277),max(.006,front));
   float vert=atan(ray.y,max(length(ray.xz),.004));
   float u=clamp(.5+a/3.351032,.008,.992);
   float upper=smoothstep(2.58,5.93,cameraPosition.y);
   float loc=clamp((cameraPosition.y-mix(1.777,8.48,upper))*.033,-.11,.11);
   float v=clamp(.5-(vert+loc)/1.850049,.007,.993);
   vec2 t0=(vec2(u+(side>0.?1.:0.),v))*vec2(.5,.25);
   vec3 day=mix(texture2D(abSky,t0).rgb,texture2D(abSky,t0+vec2(0.,.25)).rgb,upper);
   vec3 dusk=mix(texture2D(abSky,t0+vec2(0.,.5)).rgb,texture2D(abSky,t0+vec2(0.,.75)).rgb,upper);
   vec3 campus=mix(day*vec3(.78,.843,.87),dusk*.65,abNight);
   float grazing=pow(1.-clamp(abs(dot(ray,abN)),0.,1.),3.);
   float rim=smoothstep(1.28,1.608,abs(a))*.58+smoothstep(.824,1.15,abs(vert))*.59;
   outgoingLight=mix(campus,outgoingLight,min(.83,.124+.23*grazing+rim));
   outgoingLight+=vec3(.014,.022,.022)+vec3(strip*.68+grazing*.061);
  `;
  modify+=`
   // Already lit by the exterior pass. Convert the captured output back
   // to linear light before adding the highlight from the inside glazing.
   float live=clearPane122(abP,.12);
   // The 6.5 m return and the east doors share the same glass corner.
   // Viewed obliquely the same projection must continue around the pier.
   if(pane122.z>.5&&pane122.x>27.5&&abs(abP.z+7.54)<.08&&abP.x>21.4)live=veil122.x;
   if(live>.001){
    vec3 garden=sRGBTransferEOTF(vec4(outside122(),1.)).rgb;
    outgoingLight=mix(outgoingLight,garden*.933+vec3(strip*.37),live*.966);
   }
  `;
  if(stars)modify+=`
    if(starry93>.5){
      vec3 blue=skyPaint93(ray);
      outgoingLight=mix(outgoingLight*vec3(.66,.89,1.19),blue*blue,.12+.73*smoothstep(.022,.27,ray.y));
    }
  `;
 }else{
  modify=localShade;
  if(['Oak','Amber','Honey','Cognac','Walnut'].includes(tag))modify+=`
   float ripple=sin(dot(abP,vec3(2.,73.,1.))+sin(abP.x*2.4));
   outgoingLight*=.951+.085*abGrain(vec2(abP.x+abP.z,abP.y*22.),16.)+.033*ripple;
  `;
  if(['Oak','Amber','Honey','Backing'].includes(tag))modify+=oak118;
  if(tag==='Shadow')modify+=ceiling118;
  if(['Steel','Alloy','Bronze','Gold','Copper'].includes(tag))modify+=`
   vec3 v=reflect(ray,normal);
   float spec=pow(max(0.,dot(v,a)),39.)+.34*pow(max(0.,dot(v,b)),19.);
   outgoingLight*=.58+.28*abs(v.y)+.19*pow(1.-abs(dot(ray,normal)),3.);
   outgoingLight+=vec3(.574,.56,.51)*spec;
  `;
  if(['Navy','Ocean','Saffron','Ink','Lime','Moss','Pine','Sage','Linen'].includes(tag))modify+=`
   outgoingLight*=.966+.14*abGrain(abP.xz+abP.yy,226.);
   outgoingLight+=vec3(.058)*pow(1.-max(0.,dot(-ray,normal)),4.);
  `+upholstery118;
  if(tag==='Tread')modify+=`
   // The second flight climbs in the opposite direction. A fine brass
   // inlay and two dark grip grooves trace the actual leading edges.
   float reverseFlight=step(4.35,-abP.z);
   float startX=abP.x<2.51?-3.08:3.41;
   float stepCoord=(abP.x-startX)*(16./4.69);
   float nose=mix(stepCoord,-stepCoord,reverseFlight);
   float widthFade=1.-smoothstep(.78,.93,abs(-abP.z-mix(3.1,5.6,reverseFlight)));
   float weight=smoothstep(.85,.99,normal.y)*widthFade*
     (1.-step(1.611,abP.x)*step(abP.x,3.409));
   float brass=abSeam(nose-.085,.028);
   float grip=max(abSeam(nose-.17,.013),abSeam(nose-.215,.013));
   outgoingLight*=1.-.56*weight*grip;
   outgoingLight=mix(outgoingLight,vec3(.44,.31,.15)*(.76+.19*normal.y),weight*brass*.84);
  `;
  if(tag==='Mosaic')modify+=`
   vec2 uv=vec2(abP.x+abP.z,abP.y)/.0324;
   float v=abHash(floor(uv));
   v=mix(v,.655,smoothstep(.53,1.2,length(fwidth(uv))));
   float tile=mix(.116,1.048,smoothstep(.029,.714,v));
   float seam=max(abSeam(uv.x,.026),abSeam(uv.y,.026));
   outgoingLight=vec3(.73,.652,.536)*mix(tile,.744,seam);
  `;
  if(tag==='Stripe')modify+=finishes.Stripe;
  if(tag==='Tread')modify+='outgoingLight*=.834+.048*abGrain(abP.xz,264.);';
  modify+='outgoingLight*=mix(vec3(1.),vec3(.82,.786,.73),abNight);';
 }
 material=material||new T.MeshBasicMaterial(cfg);material.name=k;o.material=material;
 if(pos&&tag==='Graphics'){
  material.customProgramCacheKey=()=>'ab-floor-signs118';
  material.onBeforeCompile=p=>{
   p.vertexShader=p.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n'+signBack118);
  };
 }else if(modify){
  // Different palette entries often have exactly the same shader. Their
  // colours and texture bindings stay on the material, outside the program.
  const codeKey=[lit,mirror,tag==='Vista'&&!!grounds,modify].join('|');
  material.customProgramCacheKey=()=>codeKey;
  material.onBeforeCompile=p=>{
   p.uniforms.abNight=night;
   if(stars&&tag==='Vista'){
     Object.assign(p.uniforms,stars);
     p.fragmentShader=skySource+p.fragmentShader;
   }
   if(mirror){Object.assign(p.uniforms,reflection.uniforms);p.fragmentShader=reflectionDeclarations+p.fragmentShader;}
   if(tag==='Vista'&&grounds){
    p.uniforms.abSky={value:grounds};
    p.fragmentShader='uniform sampler2D abSky;\n'+p.fragmentShader;
   }
   p.vertexShader='varying vec3 abP; varying vec3 abN;\n'+p.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n abP=(modelMatrix*vec4(transformed,1.)).xyz; abN=normalize(mat3(modelMatrix)*normal);');
   if(tag==='Vista'){
    Object.assign(p.uniforms,glass);
    p.vertexShader='varying vec4 clip122;\n'+p.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nclip122=gl_Position;');
    p.fragmentShader=portalShader122+p.fragmentShader;
   }
   if(lit)p.fragmentShader=p.fragmentShader.replace('#include <map_fragment>',`
    float lod=log2(max(1.,max(length(dFdy(vMapUv)*4096.),length(dFdx(vMapUv)*4096.))));
    diffuseColor*=textureLod(map,vMapUv,clamp(lod,.95,3.00));`);
   p.fragmentShader=shaderHeader+p.fragmentShader.replace('#include <opaque_fragment>',modify+(mirror?reflectionFragment:'')+'\n#include <opaque_fragment>');
  };
 }
 old.dispose();
}
// Boom sweep in authoring coordinates. It includes the underside of both ramps and every gallery slab.
function cameraBoxes(){
 const boxes=g.obstructions.concat(...fittings107);
 for(const [i,y] of [[0,g.Y1],[1,g.Y2]]){
  for(let j=0;j<48;j++){
   const x=g.start+j*(g.A-g.start)/48;
   const z=stepHeight(x,i+3);
   const next=g.start+(j+1)*(g.A-g.start)/48,high=stepHeight(next,i+3);
   const bottom=Math.min(z,high),top=Math.max(z,high);
   boxes.push([x,y-1.058,bottom-.58,next,y+1.058,top+.172]);
   // Glass balustrades and their steel caps rise a metre above the flight.
   // Leave the middle of the stairs open to the camera.
   for(const side of [-1,1]){
    const line=y+side*1.035;
    boxes.push([x,line-.023,bottom,next,line+.023,top+1.126]);
   }
  }
 }
 for(const b of g.blocks[0].slice(0,51)){
  if(b.length===3)boxes.push([b[0]-b[2],b[1]-b[2],0,b[0]+b[2],b[1]+b[2],.885]);
  else if(b[0]>-7.4&&b[2]<7.4&&b[1]>-5&&b[3]<1.5)boxes.push([b[0],b[1],0,b[2],b[3],.913]);
 }
 boxes.push([-17.4,-2.72,0,-17.334,.32,14.9],[27.917,-4.14,0,28,-1.06,9.8],[-13.15,g.Y,g.H,-12.95,7.52,g.H+1.09],[-13.15,g.Y,g.K,-12.95,7.52,g.K+1.09],[13,-7.2,g.H,13.13,4.15,g.H+1.09]);
 return boxes;
}
// A swept view stays within one of these pre-expanded origin cells. Query
// all candidates for that origin in authoring order, including on stair turns.
// Longer custom booms use the full list rather than dropping distant walls.
export function makeBoom107(boxes){
 const bins=new Map(),empty=[],padding=5.31+.21;
 const cell=x=>Math.floor(x/4);
 for(const b of boxes){
  for(let x=cell(b[0]-padding);x<=cell(b[3]+padding);x++)
   for(let y=cell(b[1]-padding);y<=cell(b[4]+padding);y++)
    for(let z=cell(b[2]-padding);z<=cell(b[5]+padding);z++){
     const key=x+128*y+16384*z;
     let bin=bins.get(key);
     if(!bin){bin=[];bins.set(key,bin);}
     bin.push(b);
    }
 }
 // Reuse the same spatial index for both the ordinary camera ray
 // and the tapered clearance sweep around the two main flights.
 const slopes=new Float64Array(7),offsets=new Float64Array(7);
 return (aim,sin,cos,a,want,weight=0)=>{
  const key=cell(aim.x)+128*cell(-aim.z)+16384*cell(aim.y);
  const near=want>5.31?boxes:bins.get(key)||empty;
  if(!weight)return boomLength(near,aim,sin,cos,a,want);
  const soft=stairClearance122(near,aim,sin,cos,a,want,slopes,offsets);
  if(weight===1)return soft;
  const hard=boomLength(near,aim,sin,cos,a,want);
  return hard+weight*(soft-hard);
 };
}
// Ease in as a player approaches either ramp or its shared landing.
// All coordinates are those of the imported AB model (metres).
function stairMix122(x,z){
 const t=Math.max(0,g.start-1.44-x,x-g.A-1.58,g.Y1-1.14-z,z-g.Y2-1.14);
 return t<1?1-t*t*(3-2*t):0;
}
// A glancing ray against one of the 192 short rail segments used to
// shorten the arm from 3.48 m to 40 cm in one frame. Begin retracting
// *before* contact. Minimise t + k * gap(t) for t >= 0 down the boom.
// For a box, the gap is the maximum of zero and six linear distances.
// Their upper envelope has its minimum at 0 or where a decreasing line
// meets an increasing one. This avoids a fixed step or another grid.
function stairClearance122(boxes,cam,sin,cos,a,want,m,b){
 // Once the ray is lifting over a handrail its inner end can be
 // close to the rail while the lens has more than a metre of headroom.
 const up=Math.sin(a),u=Math.max(0,Math.min(1,(up-.41)/.54));
 const k=4.8+18*u*u*(3-2*u),c=Math.cos(a),x=cam.x,y=-cam.z,z=cam.y;
 m[0]=1-k*sin*c;m[1]=1+k*cos*c;m[2]=1-k*up;
 for(let j=0;j<3;j++)m[j+3]=2-m[j];
 m[6]=1;b[6]=0;
 let best=want+.082;
 for(const q of boxes){
  const ax=q[0]-x,bx=x-q[3],ay=q[1]-y,by=y-q[4],az=q[2]-z,bz=z-q[5];
  if(Math.max(ax,bx,ay,by,az,bz)>best+.102)continue;
  b[0]=k*(ax-.102);b[1]=k*(ay-.102);b[2]=k*(az-.102);
  b[3]=k*(bx-.102);b[4]=k*(by-.102);b[5]=k*(bz-.102);
  let limit=0;
  for(let i=0;i<7&&limit<best;i++){
   if(m[i]<0)continue;
   limit=Math.max(limit,b[i]);
   for(let j=0;j<6&&limit<best;j++)if(m[j]<0)
    limit=Math.max(limit,(m[i]*b[j]-m[j]*b[i])/(m[i]-m[j]));
  }
  best=Math.min(best,limit);
 }
 return Math.max(.018,best-.082);
}
function boomLength(boxes,cam,sin,cos,a,reach){
 const limit=reach;
 const start=[cam.x,-cam.z,cam.y],dir=[sin*Math.cos(a),-cos*Math.cos(a),Math.sin(a)];
 for(let index=0;index<boxes.length;index++){
  const b=boxes[index];
  if(b[0]>start[0]+reach+.21||b[3]<start[0]-reach-.21||b[1]>start[1]+reach+.21||b[4]<start[1]-reach-.21||b[2]>start[2]+reach+.21||b[5]<start[2]-reach-.21)continue;
  let low=0,high=reach;
  for(let j=0;j<3;j++){
   const v=start[j],u=dir[j];
   if(Math.abs(u)<1.e-6){if(v<b[j]-.102||v>b[j+3]+.102){high=-1;break;}continue;}
   const t=(b[j]-.102-v)/u,r=(b[j+3]+.102-v)/u;
   low=Math.max(low,Math.min(t,r));high=Math.min(high,Math.max(t,r));
   if(high<low)break;
  }
  if(low<=high&&high>.06)reach=low;
 }
 return reach<limit?Math.max(.018,reach-.082):limit;
}
// The GLB and ground photograph are private to this mount. A loader may
// finish even after the renderer has gone away. Dispose each shared GLB
// resource once, including decoded bitmaps outside the JS heap.
function releaseBuilding(root,grounds){
 const textures=new Set(),images=new Set(),materials=new Set(),geometry=new Set();
 if(grounds)textures.add(grounds);
 if(root){
  root.visible=false;root.removeFromParent();
  root.traverse(o=>{
   if(o.geometry)geometry.add(o.geometry);
   if(o.material)for(const mat of [o.material].flat())materials.add(mat);
  });
 }
 for(const geo of geometry)geo.dispose();
 for(const mat of materials){
  for(const value of Object.values(mat))if(value?.isTexture)textures.add(value);
  mat.dispose();
 }
 for(const texture of textures){
  images.add(texture.image);texture.dispose();
 }
 // When Three's optional global cache is active, it owns the bitmap.
 if(!T.Cache.enabled)for(const image of images)image?.close?.();
}
// Cropping an HTML image once per stripe can decode it all over again.
// Resolve it to one immutable unflipped bitmap while the GLB is in flight.
async function decodedWindow(map){
 if(!globalThis.createImageBitmap||!map?.image)return map;
 try{
  map.image=await createImageBitmap(map.image,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
  map.needsUpdate=true;
 }catch{} // A regular TextureLoader image is still usable.
 return map;
}

// Prepare the four atlases while the driver links programs. Cloned GLTF
// textures share one Source and differ only by UV transform in this pack.
// Preserve all original maps for context recovery. Do not expose partial rows.
async function prepareMaps(r,root,grounds,live,urgent,signal){
 if(!r.initTexture)return;
 const unique=new Map();
 root.traverse(o=>{const map=o.material?.map;if(map)unique.set(map.source,map);});
 if(grounds)unique.set(grounds.source,grounds);
 let next=performance.now(),stripes=0;
 const pause=async()=>{
  const fast=urgent();
  if(++stripes<(fast?4:2)&&performance.now()-next<(fast?6:1.4))return;
  if(!live())return;
  await new Promise(resolve=>{
   const useFrame=globalThis.requestAnimationFrame&&!globalThis.document?.hidden;
   const handle=useFrame?requestAnimationFrame(resume):setTimeout(resume,16);
   function resume(){
    signal?.removeEventListener('abort',stop);
    resolve();
   }
   function stop(){
    if(useFrame)cancelAnimationFrame(handle);else clearTimeout(handle);
    resume();
   }
   signal?.addEventListener('abort',stop,{once:true});
  });
  stripes=0;next=performance.now();
 };
 for(const map of unique.values()){
  if(!live())break;
  await pause();
  if(!live())break;
  // TextureLoader may hand us an HTMLImageElement before pixel decode.
  await map.image?.decode?.().catch(()=>{});
  await stageMap(r,map,pause,live);
 }
}

// ANGLE can defer final D3D pipeline creation until the first draw, even
// after KHR reports a complete link. During an approach, exercise at most
// one distinct program per frame in the real output format. Use the original
// buffers. The temporary triangle is behind the eye and cannot write pixels.
// A separate scratch target protects the visible water and floor mirrors.
function approachPrograms(world,r,root,reflection){
 const seen=new Set(),queue=[];
 root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||!o.geometry.index||o.geometry.index.count<3)return;
  const m=o.material;
  if(!m||Array.isArray(m))return;
  const key=[m.type,m.side,m.transparent,m.toneMapped,m.vertexColors,!!m.map,m.customProgramCacheKey()].join('/');
  if(!seen.has(key)){seen.add(key);queue.push(o);}
 });
 const offset=new T.Matrix4().makeScale(1e-6,1e-6,1e-6).setPosition(0,0,2);
 let target=null,probe=null,active=null,first=0,count=0,after=0;
 function restore(){
  if(!active)return;
  probe.removeFromParent();
  active.geometry.setDrawRange(first,count);active=null;
 }
 function dispose(){
  restore();queue.length=0;
  target?.dispose();target=null;probe=null;
 }
 function step(cam){
  if(!queue.length||!cam.isPerspectiveCamera||r.getRenderTarget()||performance.now()<after)return;
  after=performance.now()+18;
  const item=queue.pop(),g=item.geometry,m=item.material;
  probe??=new T.Mesh(g,m);probe.geometry=g;probe.material=m;
  probe.frustumCulled=probe.matrixAutoUpdate=probe.matrixWorldAutoUpdate=false;
  probe.matrixWorld.multiplyMatrices(cam.matrixWorld,offset);
  first=g.drawRange.start;count=g.drawRange.count;active=item;
  g.setDrawRange(first,Math.min(3,count));
  try{
   if(!reflection.lowPower()&&m.name!=='Glass'&&m.name!=='Lit.Terrazzo'&&m.name!=='Lit.Slab'){
    target??=new T.WebGLRenderTarget(4,4);
    try{r.setRenderTarget(target);r.render(probe,cam);}
    finally{r.setRenderTarget(null);}
   }
   world.add(probe);
  }catch(error){
   dispose();console.warn('Indoor pipeline preparation stopped',error);
  }
 }
 return {step,dispose,finish(){restore();if(!queue.length&&probe)dispose();}};
}

// The Blender atrium includes setbacks absent from the public floor plan.
// Vista faces are in metres and y already includes the landing height.
// The two door centres are anchored to their own campus approach. Along
// the classroom and bridge bands the offset follows the surveyed shell.
function academicVista122(ab,s){
 const panes=[];
 for(const [id,dx,x,lo,hi] of [['west',-1,-17.4,-24.6,34],['east',1,28,-7.54,11.4]]){
  const t=ab.entries?.[id]?.trigger;
  if(!t)continue;
  const z=(lo+hi)*.5;
  panes.push({id,dx,dz:0,x,z,half:(hi-lo)*.5+.12,u:t.east,v:-t.north+z+g.portal[id][1],
   clearance:dx<0?1.42:.38});
 }
 const add=(id,x,z,dx,dz,half,u,v,minY=-2,maxY=20)=>
  panes.push({id,x,z,dx,dz,half:half+.12,u,v,minY,maxY,clearance:.39});
 add('east-rooms',21.5,-24.77,1,0,17.23,-59,-32.02,-2,9.8);
 add('east-rooms',21.5,-16.105,1,0,8.565,-59,-23.355,9.8);
 add('bridge-east',13.1,-37.035,1,0,12.365,-59,-44.285,9.8);
 add('bridge-west',-13.1,-28.47,-1,0,20.93,-112.24,-35.72,9.8);
 add('north-return',17.3,-24.67,0,-1,4.2,-63.2,-56.3,9.8);
 add('east-return',24.75,-7.54,0,-1,3.25,-65,-27);
 add('south-studios',12.83,16.985,1,0,4.665,-59,38.02,-2,4);
 return {code:'AB-Atrium',height:0,panes,
  get level(){return Math.max(0,Math.min(2,Math.round((s.travel?.floor||0)/5.13)));}};
}
export async function mount(world,loader,s,r,chase,ab,mirrorTarget,stars,skySource,signal,urgent=()=>false){
 if(signal?.aborted)return null;
 const glass=glassUniforms122(T);
 let root,grounds,reflection,releaseArt,released=false,committed=false,wake,poll,approach=null;
 const live=()=>!released&&!r.getContext?.()?.isContextLost?.();
 const cancelled=new Promise(resolve=>wake=resolve);
 const wait=job=>signal?Promise.race([job,cancelled]):job;
 function dispose(){
  if(released)return;
  released=true;signal?.removeEventListener('abort',dispose);clearTimeout(poll);wake(null);
  if(committed)ab.ready=false;
  approach?.dispose();approach=null;
  releaseArt?.();reflection?.dispose();releaseBuilding(root,grounds);
 }
 // Three r180 compileAsync polls material properties every 10 ms. Its timer
 // cannot be stopped when renderer.dispose() clears those properties. Keep
 // the same compile and readiness checks, with a timer owned by this mount.
 function compile(target){
  if(!signal||T.REVISION!=='180'||!r.compile||!r.properties?.get)
   return wait(r.compileAsync(root,chase,target));
  const materials=r.compile(root,chase,target);
  return wait(new Promise((resolve,reject)=>{
   function check(){
    poll=undefined;
    if(released)return resolve();
    try{
     for(const material of materials){
      const program=r.properties.get(material).currentProgram;
      if(!program||program.isReady())materials.delete(material);
     }
     if(materials.size)poll=setTimeout(check,10);
     else resolve();
    }catch(error){reject(error);}
   }
   check();
  }));
 }
 signal?.addEventListener('abort',dispose,{once:true});
 try{
  const tree=[],night={value:0},boom=makeBoom107(cameraBoxes());
  const file=new URL('academic.glb',import.meta.url);
  await wait(Promise.all([
   loader.loadAsync(file.href).then(result=>{
    if(released)releaseBuilding(result.scene,null);else root=result.scene;
   }),
   new T.TextureLoader().loadAsync(new URL('grounds.jpg',import.meta.url).href).then(decodedWindow).catch(()=>null).then(texture=>{
    if(released)releaseBuilding(null,texture);else grounds=texture;
   })
  ]));
  if(released)return null;
  if(grounds){grounds.colorSpace=T.SRGBColorSpace;grounds.flipY=false;grounds.anisotropy=2;}
  root.name='AB · Academic Building';
  reflection=floorReflection(r,s,root,night);
  const pickable=[];
  root.traverse(o=>{
   if(!o.isMesh)return;
   shade(o,night,grounds,reflection,stars,skySource,glass);
   if(o.material.name.startsWith('Event.'))tree.push(o);
   if(!['Glass','Frit','CobaltGlass'].includes(o.material.name))pickable.push(o);
  });
  // The new reliefs stay out of the original picking list and join both
  // precompiled targets. All their surfaces are opaque and mirror-safe.
  releaseArt=installArt118(root,night,ab);
  root.visible=false;world.add(root);pinStaticTree(root);
  let seasonal=true;
  const marker=[.1-1.12,-2.17-1.12,0,.1+1.12,-2.17+1.12,6.1];
  const event=[marker];
  function toggle(on){
   if(on===seasonal)return;
   seasonal=on;for(const o of tree)o.visible=on;

  }
  function pick(ray){
   if(!ab.active()||!root.visible)return null;
   for(const hit of ray.intersectObjects(pickable,false)){
    if(!hit.object.visible)continue;
    const {x,z,y}=hit.point,tag=hit.object.material.name;
    if(!hit.face)continue;
    if(hit.face.normal.y<.5&&tag!=='Tread')return null;
    if(!['Lit.Terrazzo','Lit.Slab','Lit.Rug','Lit.Stripe','Lit.Check','Tread','Stripe','Lit.Wall','Stone','Graphite','Floor'].includes(tag))return null;
    let best=null,delta=.229;
    for(let k=0;k<5;k++){
     const q=ab.field.point(x,-z,k);
     if(!q||Math.abs(q.z-y)>=delta)continue;
     delta=Math.abs(q.z-y);best=q;
    }
    if(!best)return null;
    return {scene:'academic-building',...ab.xy(x,-z),abLevel:best.k};
   }
   return null;
  }
  const maps=prepareMaps(r,root,grounds,live,urgent,signal).catch(error=>{
   // Partial maps are flagged for the normal Three.js upload path.
   if(live())console.warn('Using regular indoor texture upload',error);
  });
  // Prevent the first indoor draw from synchronously linking every room and
  // mirror material. Compile the two targets in sequence as they share meshes.
  if(r.extensions.has('KHR_parallel_shader_compile')){
   await compile(world);
   if(released)return null;
   if(live())reflectBindings(r,root);
   if(mirrorTarget&&!reflection.lowPower()){
    const previous=r.getRenderTarget();
    let ready;
    try{r.setRenderTarget(mirrorTarget);ready=compile();}
    finally{r.setRenderTarget(previous);}
    await ready;
    if(released)return null;
    if(live())reflectBindings(r,root);
   }
  }
  await wait(maps);
  if(released)return null;
  if(mirrorTarget&&live()&&ab.active?.()===false&&/Windows/i.test(globalThis.navigator?.userAgent||'')&&
     r.extensions.has('KHR_parallel_shader_compile'))approach=approachPrograms(world,r,root,reflection);
  committed=ab.ready=true;
  return {root,pick,vista122:academicVista122(ab,s),glass122:(stats,map)=>setGlass122(glass,stats,map),
   reflect(...args){setGlass122(glass,null,null);return reflection.reflect(...args);},
   prepare:cam=>approach?.step(cam),finish:()=>approach?.finish(),
   dispose,update(active,mode){
   if(released)return;
   if(!active&&glass.glass122.value)setGlass122(glass,null,null);
   if(active&&approach){approach.dispose();approach=null;}
   root.visible=!!active;night.value=mode==='night'?1:mode==='gold'?.37:0;toggle(ab.field.eventOn);
  },stairMix122,boom(aim,sin,cos,a,want,weight=0){
   const limit=boom(aim,sin,cos,a,want,weight);
   return seasonal?Math.min(limit,boomLength(event,aim,sin,cos,a,want)):limit;
  }};
 }catch(error){
  dispose();throw error;
 }
}
