import * as T from '/vendor/three.module.js'

// Skip the shared sections of branching passages. One light rig supplies
// the suspended fixtures, diffuse spill, specular image and the local key.
const rails=new WeakMap()
function gantries(plan){
 if(rails.has(plan))return rails.get(plan)
 const lamps=[]
 for(const {points,a,b} of plan.routes||[]){
  const tint=plan.lighting[b][2]
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[u,v]=points[i]
   const length=Math.hypot(u-x,v-z),steps=Math.ceil(length/3.85)
   for(let k=0;k<steps;k++){
    const t=(k+.5)/steps,px=x+t*(u-x),pz=z+t*(v-z)
    if(plan.cells.some(([cx,cz])=>Math.hypot(px-cx,pz-cz)<4.55))continue
    if(lamps.some(([cx,cz])=>Math.hypot(cx-px,cz-pz)<2.35))continue
    lamps.push([px,pz,Math.atan2(u-x,v-z),k%3===1?plan.lighting[a][2]:tint])
   }
  }
 }
 rails.set(plan,lamps)
 return lamps
}

// At load time, project the actual props, luminous parts and door jambs onto
// an 80 m deck. RGB is reflected light, alpha is occlusion. No image download.
export function deckField(plan){
 const n=400,pixels=new Uint8Array(n*n*4)
 function stamp(x,z,w,d,r,color,gain){
  const x0=Math.max(0,Math.floor((x-w-r+40)*5)),x1=Math.min(n,Math.ceil((x+w+r+40)*5))
  const y0=Math.max(0,Math.floor((z-d-r+40)*5)),y1=Math.min(n,Math.ceil((z+d+r+40)*5))
  for(let j=y0;j<y1;j++){
   const v=Math.max(0,Math.abs((j+.5)/5-40-z)-d)
   for(let i=x0;i<x1;i++){
    const u=Math.max(0,Math.abs((i+.5)/5-40-x)-w)
    const fall=1-(u*u+v*v)/(r*r)
    if(fall<=0)continue
    const k=4*(j*n+i)
    if(!color)pixels[k+3]=Math.max(pixels[k+3],gain*fall*fall)
    else{
     const a=fall*fall*gain
     pixels[k]=Math.min(255,pixels[k]+color.r*a)
     pixels[k+1]=Math.min(255,pixels[k+1]+color.g*a)
     pixels[k+2]=Math.min(255,pixels[k+2]+color.b*a)
    }
   }
  }
 }
 const ink=new T.Color()
 for(const [x,z,,c] of gantries(plan)){
  stamp(x,z,0,0,3.15,ink.set('#'+c),103)
  stamp(x,z,0,0,1.82,ink,54)
 }
 for(const [,,,x,z,c,k] of plan.lighting||[]){
  stamp(x,z,.35,.35,3.92,ink.set('#'+c),k*5.9)
  stamp(x,z,.22,.22,1.77,ink,86)
 }
 for(const [x,z,w,d] of plan.bounds)stamp(x,z,w*.43,d*.43,.85,null,211)
 // A small spill from the equipment's work lights, tinted by its own compartment.
 for(const [x,z,w,d] of plan.bounds.slice(plan.steelwork??plan.bounds.length)){
  const cell=plan.cells.reduce((a,b)=>(x-a[0])**2+(z-a[1])**2<(x-b[0])**2+(z-b[1])**2?a:b)
  stamp(x,z,w*.44,d*.44,1.68,ink.set('#'+cell[4]),77)
  stamp(x,z,w*.47,d*.47,.42,null,255)
 }
 for(const [x,z,vertical,width] of plan.portals||[])if(width<10)
  for(const side of [-.5,.5])stamp(x+(vertical?0:side*width),z+(vertical?side*width:0),0,0,1.43,ink.set(0x73daff),151)
 for(const [x,z,,id,c] of plan.cells){
  stamp(x,z,0,0,5.45,ink.set('#'+c),id>=0?56:27)
  if(id>=0)stamp(x,z,0,0,2.48,ink,66)
 }
 for(const [shape,x,y,z,w,h,d,color,yaw] of plan.parts){
  if(shape!=='l'||y<.18||y>3||Math.max(w,h,d)<.25)continue
  const area=Math.max(w*h,w*d,h*d)
  if(area<.036)continue
  ink.set('#'+color)
  if(Math.max(ink.r,ink.g,ink.b)<.53)continue
  const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw))
  stamp(x,z,(w*c+d*s)*.32,(w*s+d*c)*.32,.7+.43*y,ink,Math.min(86,15+area*103))
 }
 const texture=new T.DataTexture(pixels,n,n,T.RGBAFormat)
 texture.magFilter=texture.minFilter=T.LinearFilter
 texture.needsUpdate=true
 return texture
}


// Extend the existing pressurised sections at render time. Recessed strips
// remain inside the collision skin. Exterior transoms are above eye height.
export function wallTrim(plan){
 const parts=[]
 for(const [x,z,a,c] of gantries(plan)){
  const bar=(u,y,w,h,d,tint,kind='panel')=>parts.push([kind,x+u*Math.cos(a),y,z-u*Math.sin(a),w,h,d,tint,a,0])
  bar(0,4.27,2.21,.106,.39,'0e1728')
  bar(0,4.209,1.97,.025,.271,'4a6375')
  for(const s of [-1,1]){
   bar(.476*s,4.186,.846,.031,.149,c,'l')
   bar(.967*s,4.186,.067,.05,.24,'f49935')
  }
 }
 for(const [kind,x,y,z,width,h,d,,yaw] of plan.parts){
  const outside=h===2.94&&d===.52
  if(kind!=='b'||(!outside&&!(h===2.32&&d===.46)))continue
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const add=(u,v,w,height,depth,col,k='panel')=>parts.push([k,x+c*u,v,z-s*u,w,height,depth,col,yaw,0])
  if(outside){
   add(0,4.14,width,.48,d,'172d46')
   add(0,3.896,width,.046,d+.032,'6e9dac','l')
   const n=Math.ceil(width/3.5)
   for(let j=0;j<=n;j++)add((width-.18)*(j/n-.5),3.45,.19,.95,d,'263e58')
  }
  if(width<1.61)continue
  let best=Infinity,hue='8dc9fa'
  for(const [cx,cz,,,col] of plan.cells){
   const dist=(cx-x)**2+(cz-z)**2
   if(dist<best){best=dist;hue=col}
  }
  const n=Math.ceil((width-.83)/3.34),span=(width-.83)/n
  for(let j=0;j<n;j++){
   const u=(j+.5-n/2)*span
   const hatch=outside&&j%2===0
   const cy=hatch?1.68:1.389
   add(u,cy,span-.094,hatch?1.35:.984,d+.024,'63758c')
   add(u,cy,span-.164,hatch?1.282:.907,d+.036,'192e48')
   if(hatch){
    add(u,cy,span-.288,1.18,d+.05,'0b172b','glass')
    add(u,cy+.518,span-.4,.04,d+.06,hue,'l')
    for(let k=-1;k<=1;k++){
     add(u+span*.25*k,cy,.061,1.21,d+.062,'364e65')
     add(u+span*(.25*k+.085),cy-.47,span*.091,.05,d+.076,hue,'l')
    }
   }else{
    for(let k=-2;k<=2;k++)add(u,cy+k*.127,span*.52,.058,d+.074,'415779')
    add(u+span*.346,cy,.053,.564,d+.082,hue,'l')
    add(u-span*.346,cy,.053,.564,d+.082,'526e90')
   }
  }
 }
 return parts
}
// A procedural view through the lower observation ports, locked to world space.
export const porthole=new T.ShaderMaterial({
 vertexShader:`varying vec3 worldPos,boxPos;
 void main(){
  vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
  worldPos=world.xyz;
  boxPos=position;
  gl_Position=projectionMatrix*viewMatrix*world;
 }`,
 fragmentShader:`varying vec3 worldPos,boxPos;
 vec3 deepSpace(vec3 ray, vec3 boxPos){
 vec2 coord=vec2(atan(ray.x,ray.z),asin(clamp(ray.y,-1.,1.)));
 vec2 grid=coord*68.;
 float star=fract(sin(dot(floor(grid),vec2(167.31,74.7)))*9141.31);
 float dust=smoothstep(.93,1.,star)*(1.-smoothstep(.02,.18,length(fract(grid)-.5)));
 vec3 sky=vec3(.003,.009,.026)+vec3(.62,.8,1.)*dust;
 float curve=ray.y+.16+.09*ray.x-.22*ray.z;
 float band=sin(8.*ray.x+5.*ray.z+76.*curve)+sin(130.*curve+12.*ray.x*ray.z);
 vec3 cloud=vec3(.035,.22,.46)+vec3(.014,.068,.086)*band;
 vec3 earth=mix(cloud,vec3(.015,.043,.14),smoothstep(.0,.33,-curve));
 sky=mix(earth,sky,smoothstep(-.012,.006,curve));
 sky+=vec3(.25,.69,1.)*exp(-43.*abs(curve));
 float streak=1.-smoothstep(.04,.16,abs(ray.y+.14*ray.x-.23));
 float edge=max(abs(boxPos.x),abs(boxPos.y));
 return sky*(1.-.62*smoothstep(.40,.5,edge))+vec3(.058,.10,.15)*streak;
}
 void main(){
  float dist=length(worldPos-cameraPosition);
  gl_FragColor=vec4(mix(deepSpace(normalize(worldPos-cameraPosition),boxPos),vec3(.004,.014,.026),smoothstep(8.,24.,dist)),1.);
  #include <colorspace_fragment>
 }`
})
// Generate the slab, fascia and one-sided ceiling from the same concave
// outline. No per-room draw calls, and no roof visible when the camera lifts.
function surface(plan,ceiling){
 const pos=[],rgb=[],tex=[],modes=[],normal=[]
 for(let i=0;i<plan.polygons.length;i++){
  const [cx,cz]=plan.cells[i],outline=plan.polygons[i]
  const [mode,angle,hue]=plan.lighting[i],c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180)
  const paint=new T.Color('#'+(ceiling?hue:plan.plating[i]))
  const loop=outline.map(p=>new T.Vector2(...p))
  const face=T.ShapeUtils.triangulateShape(loop,[])
  if(!face.length)throw Error('Cannot triangulate deck '+i)
  function add([x,z],y,nx,ny,nz,gain=1){
   pos.push(x,y,z);normal.push(nx,ny,nz)
   rgb.push(paint.r*gain,paint.g*gain,paint.b*gain)
   tex.push((x-cx)*c+(z-cz)*s,(z-cz)*c-(x-cx)*s)
   modes.push(mode)
  }
  for(const triangle of face){
   for(const index of ceiling?triangle:triangle.slice().reverse())
    add(outline[index],ceiling?4.34:0,0,ceiling?-1:1,0)
   if(!ceiling)for(const index of triangle)add(outline[index],-.366,0,-1,0,.39)
  }
  if(!ceiling)for(let j=0;j<outline.length;j++){
   const a=outline[j],b=outline[(j+1)%outline.length]
   const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
   if(!len)continue
   for(const [v,y] of [[a,0],[b,0],[b,-.366],[b,-.366],[a,-.366],[a,0]])
    add(v,y,dz/len,0,-dx/len,.51)
  }
 }
 const geo=new T.BufferGeometry()
 for(const [name,values,n] of [['position',pos,3],['normal',normal,3],['uv',tex,2],['color',rgb,3],['pattern',modes,1]])
  geo.setAttribute(name,new T.Float32BufferAttribute(values,n))
 return geo
}
export function deckMesh(plan,hull){
 if(!plan.polygons)return null
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.47,metalness:.2})
 mat.onBeforeCompile=hull.onBeforeCompile
 const mesh=new T.Mesh(surface(plan,false),mat)
 mesh.receiveShadow=true
 return mesh
}
export function canopy(power,plan){
 if(!plan.polygons)return null
 return new T.Mesh(surface(plan,true),new T.ShaderMaterial({
  uniforms:{power},vertexColors:true,
  vertexShader:`attribute float pattern;
  varying vec2 deckXZ,localXZ; varying vec3 tint; varying float style;
  void main(){
   deckXZ=position.xz;localXZ=uv;tint=color;style=pattern;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`varying vec2 deckXZ,localXZ;varying vec3 tint;varying float style;uniform float power;
  vec3 overhead(vec2 local, float pattern, vec3 tint, float strength){
 vec2 repeatUV=fract(local/vec2(2.4,3.2)+.5)-.5;
 vec2 p=abs(repeatUV);
 float seam=max(p.x,p.y);
 float v=1.-smoothstep(.479,.495,seam);
 float grille=step(.305,p.x)*step(p.x,.41)*step(p.y,.12)*smoothstep(.19,.32,fract(local.y*8.));
 float rim=1.-smoothstep(.002,.012,abs(seam-.445));
 float radius=length(local);
 float mask;
 if(pattern<.5){
  float ring=abs(radius-2.72)-.097;
  float outer=abs(radius-4.1)-.034;
  mask=min(ring,outer);
  mask=max(mask,.12-min(abs(local.x),abs(local.y)));
 }else if(pattern<1.5){
  mask=max(p.x*2.4-.67,p.y*3.2-.27);
  mask=max(mask,.028-abs(repeatUV.x)*2.4);
 }else if(pattern<2.5){
  mask=max(abs(abs(local.x)-2.2)-.116,p.y*3.2-1.37);
 }else if(pattern<3.5){
  mask=max(abs(abs(local.x)-1.32)-.23,abs(fract(local.y/1.6+.5)-.5)*1.6-.094);
 }else if(pattern<4.5){
  float hex=max(abs(local.y),dot(abs(local),vec2(.866,.5)));
  mask=min(abs(hex-2.38)-.105,abs(hex-2.68)-.032);
 }else{
  mask=max(abs(fract(local.x/1.44+.5)-.5)*1.44-.066,p.y*3.2-1.32);
 }
 float blur=clamp(fwidth(mask)*.64,.008,.115);
 float beam=1.-smoothstep(-blur,blur,mask);
 vec3 base=mix(vec3(.026,.042,.068),tint*.116,.34)*(.46+.6*v-.48*grille+.35*rim);
 base*=1.-.76*(1.-smoothstep(.04,.1,mask));
 return base+strength*tint*(beam*1.39+.24*exp(-5.*abs(mask)));
}
  void main(){
   float dist=length(deckXZ-cameraPosition.xz);
   gl_FragColor=vec4(mix(overhead(localXZ,style,tint,power),vec3(.004,.014,.026),smoothstep(8.,24.,dist)),1.);
   #include <colorspace_fragment>
  }`
 }))
}

export function illuminate(light,plan,focus,dt,blackout){
 const lights=plan.lighting
 if(!lights)return
 const target=new T.Color()
 let r=0,g=0,b=0,x=0,z=0,intensity=0,weight=0
 for(let i=0;i<lights.length;i++){
  const [u,v]=plan.cells[i],entry=lights[i]
  const d=(focus.x-u)**2+(focus.z-v)**2
  if(d>150)continue
  const w=1/(12+d)**3
  target.set('#'+entry[5])
  r+=target.r*w;g+=target.g*w;b+=target.b*w
  x+=entry[3]*w;z+=entry[4]*w;intensity+=entry[6]*w;weight+=w
 }
 for(const [u,v,,tint] of gantries(plan)){
  const d=(focus.x-u)**2+(focus.z-v)**2
  if(d>48)continue
  const w=.38/(10+d)**3
  target.set('#'+tint)
  r+=target.r*w;g+=target.g*w;b+=target.b*w
  x+=u*w;z+=v*w;intensity+=18*w;weight+=w
 }
 if(!weight){light.intensity=0;return}
 const snap=Math.hypot(light.position.x-x/weight,light.position.z-z/weight)>5||!light.userData.lit
 const fraction=snap?1:1-Math.exp(-dt*10)
 light.userData.lit=true
 light.position.x+=(x/weight-light.position.x)*fraction
 light.position.y=3.38
 light.position.z+=(z/weight-light.position.z)*fraction
 light.color.lerp(target.setRGB(r/weight,g/weight,b/weight),fraction)
 light.intensity=(blackout?.048:1)*intensity/weight
}

export function hullMaterial(plan){
 const field=deckField(plan)
 const hull=new T.MeshStandardMaterial({roughness:.45,metalness:.18})
 hull.addEventListener('dispose',()=>field.dispose())
 const power=hull.userData.power={value:1}
 hull.onBeforeCompile=shader=>{
  shader.uniforms.deckField={value:field}
  shader.uniforms.deckPower=power
  const varying='varying vec3 deckPos; varying vec3 plate;\n'
  shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   #ifdef USE_INSTANCING
    deckPos=(instanceMatrix*vec4(position,1.)).xyz;plate=abs(position);
   #else
    deckPos=position;plate=vec3(0.);
   #endif
  `)
  shader.fragmentShader=varying+'uniform sampler2D deckField; uniform float deckPower;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float deck=1.-smoothstep(.08,.31,deckPos.y);
   vec3 edges=plate.xyz*plate.yzx;
   float trim=smoothstep(.213,.248,max(max(edges.x,edges.y),edges.z));
   float brushed=fract(52.982*fract(dot(floor(deckPos*vec3(42.,380.,127.)),vec3(.06711,.00583,.0781))))-.5;
   vec2 uv=deckPos.xz/80.+.5;
   vec4 lightMapSample=texture2D(deckField,uv);
   vec3 p=normalize(deckPos-cameraPosition);
   float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
   float ao=lightMapSample.a*(1.-smoothstep(.10,1.35,deckPos.y));
   vec3 reflected=texture2D(deckField,uv+p.xz*(.022/max(.45,-p.y))).rgb;
   vec3 gloss=mix(vec3(.38,.67,1.),diffuseColor.rgb*2.,.37);
   vec2 grooves=abs(fract(deckPos.xz*vec2(.53,.37)+.5)-.5);
   float edge=smoothstep(.49,.499,max(grooves.x,grooves.y));
   float nearby=1.-smoothstep(5.,15.,length(vViewPosition));
   vec2 screw=grooves-vec2(.456,.465);
   float rivet=1.-smoothstep(.006,.014,length(screw));
   float bevel=1.-smoothstep(.0,.0035,abs(max(grooves.x,grooves.y)-.482));
   float machining=deck*nearby*(.32*edge+.36*rivet-.16*bevel);
   outgoingLight*=.89+.081*brushed-.53*ao-machining;
   outgoingLight+=gloss*(.076*rim+.1*trim);
   outgoingLight+=deckPower*((.069+.064*deck)*lightMapSample.rgb+deck*reflected*(.066+.28*rim))*(1.-.66*ao);
   // View-dependent sheen from the real head-height luminous equipment.
   if(deck>.01&&p.y<-.07){
    vec2 reflectedUV=uv+p.xz*(.014/max(.16,-p.y));
    vec3 glow=texture2D(deckField,reflectedUV).rgb;
    vec3 source=max(vec3(0.),glow-.69*texture2D(deckField,reflectedUV+vec2(.012,-.008)).rgb);
    outgoingLight+=deckPower*deck*nearby*(1.-ao)*source*source*(.29+.46*rim);
   }
   outgoingLight*=1.-.47*deck*ao*ao;
   #include <opaque_fragment>
  `)
 }
 return hull
}
