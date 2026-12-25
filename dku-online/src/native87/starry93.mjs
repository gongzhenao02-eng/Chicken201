// The sky, windows and ripples use one direction field. Keep it in world
// coordinates so the painted brushwork never tracks the screen.
import * as T from 'three';
import {art,mapTexture} from './public-assets.mjs';
export const skySource93=`
uniform float starry93,starClock93;
uniform sampler2D astral93;
float seed93(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
vec3 skySample93(vec3 ray,float mip){
  vec3 v=normalize(ray);
  float x=atan(v.z,v.x+.000001)*.159154943+1.066;
  float y=asin(clamp(v.y,.0,1.))*.63661977;
  y=2.64*y/(1.+1.64*y);
  float s=sin(12.56637*x+5.*y+.066*starClock93);
  // The front arc contains the only crescent. The two side arcs
  // reuse the stars alone, avoiding a stretched ellipse at the horizon.
  float q=fract(x+.4574+.0017*s+.0009*cos(13.*y-.12*starClock93))*2.50;
  float span93=q<.956?.956:.772;
  float u=q<.956?q:mod(q-.956,.772);
  float h=clamp(y+.007*s*cos(31.4159*x+starClock93*.097),.003,.997);
  // Explicit sampling across the azimuth seam, with a soft overlap.
  vec2 uv=vec2(u+.044,h);
  vec3 ink=textureLod(astral93,uv,mip).rgb;
  if(uv.x>span93){
    vec3 join93=textureLod(astral93,vec2(uv.x-span93,h),mip).rgb;
    ink=mix(ink,join93,smoothstep(span93,span93+.044,uv.x));
  }
  ink=mix(ink,vec3(.024,.046,.212),smoothstep(.82,1.,y));
  ink=mix(vec3(.033,.088,.255),ink,smoothstep(-.085,.045,v.y));
  return ink*vec3(.986,1.014,1.086);
}
vec3 skyPaint93(vec3 ray){return skySample93(ray,0.);}
vec3 firmament93(vec3 dir){
  vec3 ray=normalize(dir);
  vec2 cell=vec2(fract(atan(ray.z,ray.x+.000001)*.159154943+1.066)*210.,ray.y*38.);
  vec2 index93=floor(cell);
  float t=seed93(index93);
  vec2 d=abs(fract(cell)-.14-.72*vec2(seed93(index93+2.),seed93(index93+7.)));
  float pulse=.5+.5*sin(t*357.+starClock93*(.86+1.6*t));
  float star=1.-smoothstep(.003,.061,dot(d,d)*19.);
  float beam=1.-smoothstep(.001,.005,d.x*d.y+.024*(d.x+d.y));
  float light=smoothstep(.74,.986,t)*smoothstep(.012,.13,ray.y)*(1.-smoothstep(.79,.98,ray.y));
  return skyPaint93(ray)+vec3(1.,.902,.626)*light*(star+beam*.74*pulse*pulse)*(.28+.86*pulse);
}
vec3 ripple93(vec3 base,vec3 p,vec3 eye,float amount){
  vec3 ray=normalize(p-eye);
  float phase=starClock93;
  vec2 flow=p.xz;
  float a=sin(flow.x*1.28+flow.y*3.54+phase*.82);
  float b=sin(flow.y*4.33-flow.x*2.65-phase*1.17);
  float crest=sin(flow.y*13.6+flow.x*6.01+.78*a+b+phase*1.32);
  vec3 n=normalize(vec3(.012*a+.008*b,1.,.017*b+.011*crest));
  vec3 echo=reflect(ray,n);
  echo.y=abs(echo.y);
  float distance93=length(p-eye);
  float blur=.91+2.26*smoothstep(5.,46.,distance93);
  vec3 sky=skySample93(echo,blur);
  float grazing=1.-clamp(abs(ray.y),0.,1.);
  float wake=smoothstep(.61,.96,crest)*smoothstep(.13,.65,a+b*.56)*(1.-smoothstep(10.,38.,distance93));
  vec3 tint=sky*vec3(.63,.78,.951)+vec3(.48,.291,.054)*wake;
  float glint=pow(max(.0,dot(echo,normalize(vec3(.41,.25,-.878)))),88.);
  tint+=vec3(.5,.33,.082)*glint*(.82+.18*b);
  return mix(base,tint,amount*(.41+.48*grazing))+base*.091;
}
`;
export const surfaceSource93=skySource93+`
uniform sampler2D pools93;
vec3 hedge94(vec3 base,vec3 p,vec3 pigment){
  vec2 q=vec2(p.x-.58*p.y,p.z+p.y)*1.95;
  vec2 c=fract(q*.243+.5)-.5;
  float a=2.93*exp(-6.1*dot(c,c));
  vec2 w=q*.243-c+mat2(cos(a),sin(a),-sin(a),cos(a))*c;
  float dist=length(cameraPosition-p);
  vec3 imp=textureLod(astral93,.11+.77*fract(w*.189),clamp(log2(1.+dist*.074),.4,4.)).rgb;
  float light=clamp(.14+base.g*.8+pigment.g*.74+imp.b*.62+imp.g*.28,.0,1.);
  vec3 ink=mix(vec3(.034,.058,.231),vec3(.084,.419,.825),light);
  vec2 flow=w*vec2(18.,54.);
  flow.y+=.8*sin(flow.x*1.25)+.37*sin(flow.x*3.1);
  flow.x+=fract(floor(flow.y)*.618034);
  vec2 d=fract(flow)-.5;
  float grain=seed93(floor(flow));
  float dash=(1.-smoothstep(.04,.23,d.x*d.x+2.9*d.y*d.y))*(1.-smoothstep(3.,16.,dist));
  float edge=smoothstep(.11,.46,imp.r-.42*imp.b);
  float spark=smoothstep(.78,.98,grain)*(.72+.28*cos(.92*starClock93+q.x*1.41));
  vec3 accent=mix(vec3(.17,.78,.93),vec3(1.,.73,.16),clamp(edge+spark,.0,1.));
  return ink*(.55+1.31*base.g)+accent*(dash*(.26+.5*grain)+.38*edge)+.19*base;
}
vec3 paint93(vec3 col,vec3 p,vec3 n,vec3 rel,float k){
  if(era28.z<0.)return col;
  bool floor93=n.y>.65&&p.y<.92;
  bool water=k==21.||(floor93&&p.y<.148&&(k<=4.||k==11.)&&bank28(p.xz,0.).b>.59);
  if(water)return ripple93(col,p,cameraPosition,.72);
  if(k==8.)return mix(col,vec3(1.,.885,.509),.79);
  vec3 ray=normalize(rel);
  if(k==9.){
    vec3 reflected=reflect(ray,n);
    vec2 block=vec2(abs(n.z)>.65?p.x:p.z,p.y)/vec2(3.87,3.86);
    float lit=seed93(floor(block));
    vec2 edge93=abs(fract(block)-.5);
    float room=(1.-smoothstep(.30,.45,edge93.y))*(1.-smoothstep(.41,.50,edge93.x));
    float gold=smoothstep(.58,.84,lit)*room;
    float stripe=smoothstep(.04,.29,reflected.y);
    vec3 evening=skySample93(reflected,1.18);
    float rim=1.-clamp(abs(dot(ray,n)),0.,1.);
    vec3 glass=mix(col*vec3(.58,.76,.96),evening,.096+.418*stripe+.158*rim);
    // Depth through a second plane makes fixtures slide behind the
    // existing mullions as the viewer moves along a glazed corridor.
    vec2 inner=fract(block+vec2(abs(n.z)>.65?ray.x:ray.z,ray.y)*.31);
    float trim=1.-smoothstep(.012,.055,abs(inner.y-.719));
    float slat=smoothstep(.424,.49,abs(fract(inner.x*2.)-.5));
    float recess=.62+.29*inner.y+.09*cos(6.283*inner.x);
    vec3 warmth=mix(vec3(.98,.537,.164),vec3(1.,.857,.526),lit*.93);
    vec3 interior=warmth*recess*(1.-.31*slat)+vec3(.33,.27,.16)*trim;
    glass=mix(glass,interior,gold*(.86-.47*stripe));
    glass+=vec3(.221,.114,.024)*gold*(1.-smoothstep(.18,.44,edge93.y));
    return glass+vec3(.027,.118,.152)*rim*rim;
  }
  float key93=max(0.,dot(n,normalize(sun28.xyz)));
  vec3 color=col*vec3(.634,.749,1.01)+vec3(.008,.018,.043);
  color+=vec3(.059,.112,.147)*key93*(.37+.63*col.b);
  if(floor93&&(k==1.||k==2.||k==11.)){
    vec2 lawnMap=texture(site57,p.xz*vec2(2.5/2048.,2.5/1536.)+.5).rg;
    float turf=k==2.?1.:smoothstep(.48,.56,lawnMap.r)*(1.-smoothstep(.44,.53,lawnMap.g));
    if(turf>.01){
      vec2 q=p.xz*.082;
      q.y+=.16*sin(q.x*5.)+.043*sin((q.x+q.y)*11.);
      vec3 brush=texture(astral93,.11+.76*fract(q*.62)).rgb;
      vec3 ink=vec3(.004,.038,.119)+brush*vec3(.21,.46,.49);
      float mark=sin(q.y*206.+sin(q.x*51.)*.9);
      ink+=vec3(.021,.089,.074)*smoothstep(.62,.98,mark)*(1.-smoothstep(4.,19.,length(rel)));
      color=mix(color,ink*(.57+col.g*2.3)+color*.32,turf*.87);
    }
  }
  if(p.y<6.2){
    vec2 lamp=texture(pools93,p.xz*vec2(2.5/2048.,2.5/1536.)+.5).rg;
    if(floor93){
      float cast93=lamp.g;
      if(era28.z==0.)cast93=max(cast93,runner28(p,normalize(sun28.xyz)));
      color*=1.-vec3(.49,.49,.386)*cast93;
    }
    color+=vec3(.794,.485,.14)*lamp.r*(.54+col.g)*(1.-smoothstep(2.3,6.2,p.y));
  }
  float warm=smoothstep(.0,.125,col.r-col.b);
  return mix(color,col*vec3(1.15,.97,.79),.86*warm);
}
`;

// One 80 cm / texel light map, shared by every building, path and paving
// instance. Stamp only the small footprint of each actual fixture or tree.
export function nightField93(campus){
  const w=1024,h=768;
  const bytes=new Uint8Array(w*h*2);
  function stamp(x,z,rx,rz,channel,gain){
    x=x*1.25+w/2-.5;z=z*1.25+h/2-.5;
    rx*=1.25;rz*=1.25;
    const x1=Math.min(w-1,Math.floor(x+rx)),z1=Math.min(h-1,Math.floor(z+rz));
    for(let j=Math.max(0,Math.ceil(z-rz));j<=z1;j++){
      const dy=(z-j)/rz;
      for(let i=Math.max(0,Math.ceil(x-rx));i<=x1;i++){
        const dx=(x-i)/rx;
        const f=Math.max(0,1-dx*dx-dy*dy);
        const index=2*(i+j*w)+channel;
        bytes[index]=Math.max(bytes[index],Math.round(gain*f*f));
      }
    }
  }
  for(const [name,points] of Object.entries(campus)){
    const tree=/^canopy[0-6]$/.test(name);
    if(!tree&&!['fw69TrackLamp','fw69CollegeLamp','fwWhiteLamp','fw42Light','lantern'].includes(name))continue;
    for(const [x,,z,b] of points){
      if(tree){
        stamp(x-1.85*b,z+3.98*b,2.93*b,4.41*b,1,214);
        stamp(x,z,1.41*b,1.52*b,1,249);
      }else{
        const size=name==='lantern'?4.9:7.1;
        stamp(x,z,size*b,size*b,0,223);
      }
    }
  }
  return bytes;
}

export function createStarry93(data){
  // These three lights are fused into the Pennant mesh in shore.bin.
  // Their actual lamp heads are 1.3 m east of the shafts, at height 6.02.
  const campus={...data.iris.campus,fwWhiteLamp:[...(data.iris.campus.fwWhiteLamp||[]),
    ...[-1.45,30.6,64.65].map(z=>[-49.94,-.25,z,1,0])]};
  const fields={starry93:{value:0},starClock93:{value:0},astral93:{value:null},pools93:{value:null}};
  let pending,disposed=false;
  async function field(){
    if(typeof DecompressionStream==='function'){
      try{
        const file=await art('pack/night94.bin');
        if(!file.ok)throw Error();
        const unpacked=new Response((file.body||(await file.blob()).stream()).pipeThrough(new DecompressionStream('deflate')));
        const grid=new Uint8Array(await unpacked.arrayBuffer());
        if(grid.length===1024*768*2)return grid;
      }catch{} // Old offline installations can still reconstruct the grid.
    }
    return nightField93(campus);
  }
  function ensure(){
    if(!pending&&!disposed)pending=Promise.all([mapTexture(new T.TextureLoader(),'starry93.webp'),field()]).then(([texture,grid])=>{
      if(disposed){texture.dispose();return;}
      const map=new T.DataTexture(grid,1024,768,T.RGFormat);
      map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
      texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;
      fields.pools93.value=map;fields.astral93.value=texture;
    }).catch(error=>{pending=null;throw error;});
    return pending;
  }
  return {fields,ensure,lamps:lampHalos93(campus,fields),dispose(){
    disposed=true;fields.pools93.value?.dispose();fields.astral93.value?.dispose();
  }};
}

// Halo positions use the authored offsets in survey37.lamp37,
// stairwell69.street_light, lakeshore42.lamp and the lantern pose.
// One point batch, depth tested against scene geometry, no shadow atlas.
function lampHalos93(campus,fields){
  const locations=[];
  const lights={
    lantern:[0,3.02,.275],fwWhiteLamp:[1.132,6.214,0],fw69TrackLamp:[1.132,6.214,0],
    fw69CollegeLamp:[0,6.71,-.931],fw42Light:[0,3.824,0]
  };
  for(const [name,[a,height,b]] of Object.entries(lights)){
    for(const [x,y,z,k,yaw] of campus[name]||[]){
      locations.push(x+k*(a*Math.cos(yaw)+b*Math.sin(yaw)),y+height*k,z+k*(b*Math.cos(yaw)-a*Math.sin(yaw)));
    }
  }
  const geometry=new T.BufferGeometry();
  const vp=new T.Vector4(),height93={value:720};
  geometry.setAttribute('position',new T.Float32BufferAttribute(locations,3));
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,
    uniforms:{starClock93:fields.starClock93,height93},
    vertexShader:`uniform float starClock93,height93;
    varying float energy93;
    void main(){
      vec4 eye=modelViewMatrix*vec4(position,1.);
      // The luminous envelope sits just outside the glass.
      float distance93=length(eye.xyz);
      eye.xyz*=1.-.19/max(.23,distance93);
      gl_Position=projectionMatrix*eye;
      gl_PointSize=clamp(2.94*height93/max(distance93,1.),9.,154.);
      energy93=(1.-smoothstep(65.,118.,distance93))*(.93+.07*sin(starClock93*1.57+position.x));
    }`,
    fragmentShader:`varying float energy93;
    void main(){
      vec2 p=abs(gl_PointCoord*2.-1.);
      float d=length(p);
      float rays=(1.-smoothstep(.0,.044,min(p.x,p.y)))*.32;
      vec3 c=mix(vec3(1.,.486,.068),vec3(1.,.961,.59),1.-smoothstep(.0,.29,d));
      float fall=1.-smoothstep(.0,1.,d);
      gl_FragColor=vec4(c,(.33*fall*fall+rays*fall+1.26*exp(-145.*d*d))*energy93);
    }`
  });
  const lamps=new T.Points(geometry,material);lamps.name='Lamp halos';lamps.visible=false;
  lamps.onBeforeRender=renderer=>{height93.value=renderer.getCurrentViewport(vp).w;};
  return lamps;
}
