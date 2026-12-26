import * as T from 'three';
import {art} from './public-assets.mjs';

// Static geometry receives directional shadows without a second camera,
// a draw of the campus at startup or a repeating render-to-depth pass.
export const shadows92=`
uniform highp sampler2DArray casters92;
uniform vec4 slope92;
uniform float pixel92;
float shadeHeight92(ivec2 cell,float y){
    float h=floor(texelFetch(casters92,ivec3(cell,int(slope92.z)),0).r*255.+.5);
    if(h>200.){
        float density=floor((h-201.)/18.);
        float alpha=(.171+.281*density)*(era28.y==3.?.51:1.);
        return alpha*smoothstep(.047,.833,(h-200.-18.*density)*.75-y);
    }
    // Ground-level coverage of fine football frames and safety nets.
    if(h>180.)return (h-180.)*(.86/19.)*(1.-smoothstep(.38,1.08,y));
    return smoothstep(.0,.297,h*(1./5.5)-y);
}
float projected92(vec3 p,float bias){
    if(slope92.w<.01)return 0.;
    vec2 dimensions=vec2(textureSize(casters92,0).xy);
    vec2 coord=(p.xz-p.y*slope92.xy)*pixel92+.5*dimensions-.5;
    if(any(lessThan(coord,vec2(1.)))||any(greaterThanEqual(coord,dimensions-2.)))return 0.;
    ivec2 cell=ivec2(floor(coord));
    vec2 f=fract(coord);
    float y=p.y+bias;
    return mix(mix(shadeHeight92(cell,y),shadeHeight92(cell+ivec2(1,0),y),f.x),
        mix(shadeHeight92(cell+ivec2(0,1),y),shadeHeight92(cell+ivec2(1,1),y),f.x),f.y);
}
`;

function planes(data,w,h,n){
  const texture=new T.DataArrayTexture(data,w,h,n);
  texture.format=T.RedFormat;
  texture.unpackAlignment=1;
  texture.magFilter=texture.minFilter=T.NearestFilter;
  texture.generateMipmaps=false;
  texture.needsUpdate=true;
  return texture;
}

async function fieldBytes92(entry,size){
  const result=await art('pack/'+entry.file);
  if(!result.ok)throw Error('Missing outdoor field');
  const file=await result.arrayBuffer();
  if(file.byteLength!==entry.bytes)throw Error('Incomplete outdoor field');
  if(crypto.subtle){
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',file));
    const hash=Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');
    if(hash!==entry.sha256)throw Error('Outdoor field revision mismatch');
  }
  const stream=new Blob([file]).stream().pipeThrough(new DecompressionStream('gzip'));
  const out=new Uint8Array(await new Response(stream).arrayBuffer());
  if(out.byteLength!==size)throw Error('Outdoor field size mismatch');
  return out;
}

// One repeatable scalar lattice for all exterior surfaces. Point sampling
// the old four corners here would cost four lookups per octave. The shader
// instead remaps the interpolation weights before one bilinear fetch.
function lattice92(){
  const values=new Uint8Array(512*512);
  let word=0x472c5b81;
  for(let i=0;i<values.length;i++){
    word^=word<<13;word^=word>>>17;word^=word<<5;
    values[i]=word>>>24;
  }
  const texture=new T.DataTexture(values,512,512,T.RedFormat);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=texture.minFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

export function sunlight92(data,air,disabled){
  const grain=air.field92={value:lattice92()};
  const field=data.flightSurvey?.sunField;
  const places=data.flightSurvey?.surround;
  const points=places?.points?.length===18?places.points:null;
  const anchors=points||Array.from({length:18},()=>[0,0,0]);
  air.anchors92={value:new Float32Array(anchors.flat())};
  const pano=air.surrounding92={value:planes(new Uint8Array(1),1,1,1)};
  const usePano=air.parallax92={value:0};
  let probes=false,pendingProbes=null;
  async function loadProbes(){
    if(!places||!points)return;
    try{
      const {width,height}=places;
      const raw=await fieldBytes92(places,width*height*4*points.length);
      if(disposed)return;
      const tex=new T.DataArrayTexture(raw,width,height,points.length);
      tex.magFilter=T.LinearFilter;
      tex.minFilter=T.LinearMipmapLinearFilter;
      tex.wrapS=T.RepeatWrapping;
      tex.generateMipmaps=true;
      tex.needsUpdate=true;
      pendingProbes=tex;
    }catch(error){console.warn('Using terrain-based reflections',error);}
  }
  const texture=air.casters92={value:planes(new Uint8Array(1),1,1,1)};
  const slope=new T.Vector4(0,0,0,0);
  air.slope92={value:slope};
  air.pixel92={value:field?.rate||1};
  // Keep the validated, ordered field on the CPU. All materials sample the
  // same direction during a frame, including reflections. Only its single
  // 3200 x 1920 red layer needs to be resident on the GPU.
  let disposed=false,requested=false,current=-1;
  let planesBySun=null;
  function select(index){
    if(index===current)return false;
    const pixels=planesBySun[index];
    if(current<0){
      texture.value.dispose();
      texture.value=planes(pixels,field.width,field.height,1);
    }else{
      texture.value.image.data=pixels;
      texture.value.needsUpdate=true;
    }
    current=index;
    return true;
  }
  const active=field?.modes.map(key=>{
    const v=new T.Vector3(...(field.variants?.[key]?.sun||data.pond.sun[key])).normalize();
    return [v,v.x/v.y,v.z/v.y];
  });
  const dir=new T.Vector3();
  async function start(){
    if(requested||disabled()||!field||disposed||!globalThis.DecompressionStream)return;
    requested=true;
    void loadProbes();
    try{
      const out=await fieldBytes92(field,field.width*field.height*active.length);
      if(disposed)return;
      const stride=field.width*field.height;
      planesBySun=active.map((_,i)=>out.subarray(i*stride,(i+1)*stride));
    }catch(e){console.warn('Keeping terrain shadows',e);}
  }
  function update(daylight){
    usePano.value=slope.w=0;
    if(disposed||disabled()||daylight.night||daylight.outdoors<0)return;
    const changed=planesBySun&&updateShadow(daylight);
    // Do not upload and mipmap all the reflection probes on the same
    // frame as the directional map. Keep the existing fallback for one draw.
    if(!changed&&pendingProbes){
      pano.value.dispose();pano.value=pendingProbes;pendingProbes=null;probes=true;
    }
    usePano.value=probes?1:0;
  }
  function updateShadow(daylight){
    dir.fromArray(daylight.sun).normalize();
    let index=-1,best=.84;
    for(let i=0;i<active.length;i++){
      const dot=dir.dot(active[i][0]);
      if(dot>best){index=i;best=dot;}
    }
    if(index<0)return;
    const [,x,z]=active[index];
    slope.set(x,z,0,T.MathUtils.smoothstep(best,.84,.985));
    return select(index);
  }
  return {start,update,dispose(){disposed=true;planesBySun=null;pendingProbes?.dispose();pendingProbes=null;grain.value.dispose();texture.value.dispose();pano.value.dispose();}};
}

// F418, F611 and F1141. Low sun seen through a break in the actual
// silhouette. Test the same directional cover that reaches the observer.
// Four vertices, no screen copy or depth readback.
export function aperture92(world,air){
  const material=new T.ShaderMaterial({
    name:'Low sun',transparent:true,depthWrite:false,depthTest:false,toneMapped:false,
    blending:T.AdditiveBlending,uniforms:air,
    vertexShader:`
      uniform vec4 sun28,era28,cloud28;
      ${shadows92}
      varying vec2 offset92;
      varying float energy;
      void main(){
        vec3 axis=normalize(sun28.xyz);
        vec3 local=mat3(viewMatrix)*axis;
        // F060..201. A luminous veil can extend past a cropped disc
        // when the view looks down along a low solar axis. Keep the
        // existing narrow response near sheltered ground-level views.
        vec2 plane=position.xy*mix(.396,.808,smoothstep(7.,19.,cameraPosition.y));
        vec4 centre=projectionMatrix*vec4(local,0.);
        gl_Position=vec4(centre.xy+plane*vec2(projectionMatrix[0][0],projectionMatrix[1][1]),.0,centre.w);
        offset92=plane;
        vec3 eye=cameraPosition;
        vec3 a=vec3(axis.z,.0,-axis.x)*.186;
        vec3 b=vec3(.0,.137,.0);
        float shadow=.452*projected92(eye,.064)+.137*(
          projected92(eye+a,.064)+projected92(eye-a,.064)+
          projected92(eye+b,.064)+projected92(eye-b,.064));
        // If the ray would miss the finite field it has no reliable
        // visibility. Leave the sky disc to the geometry depth test.
        vec2 margin=.5*vec2(textureSize(casters92,0).xy)-abs((eye.xz-eye.y*slope92.xy)*pixel92);
        float overRoof=smoothstep(31.,39.,eye.y);
        float clear=(1.-smoothstep(.04,.61,cloud28.x))*max(overRoof,smoothstep(3.,9.,min(margin.x,margin.y)));
        energy=(1.-smoothstep(.13,.982,shadow))*clear*smoothstep(.171,.38,-local.z)*
          (1.-smoothstep(.272,.451,axis.y))*slope92.w;
      }`,
    fragmentShader:`
      varying vec2 offset92;
      varying float energy;
      void main(){
        float r=length(offset92);
        if(energy<.002||r>.808)discard;
        vec2 pupil=mat2(.98481,-.17365,.17365,.98481)*offset92;
        vec2 a=abs(pupil);
        vec2 b=abs(vec2(pupil.x+pupil.y,pupil.x-pupil.y))*.7071;
        float w=min(min(a.x,a.y),min(b.x,b.y));
        float thickness=.00098+.058*r;
        float blades=exp(-w/thickness)*exp(-r*14.7);
        float veil=exp(-r*7.3)*(1.-smoothstep(.274,.396,r));
        float halo=exp(-r*26.);
        float disc=1.-smoothstep(.0044,.012,r);
        vec3 light=vec3(.432,.229,.113)*veil+vec3(.661,.469,.26)*halo+
          vec3(1.,.873,.642)*(disc+blades*.524);
        float haze=smoothstep(7.,19.,cameraPosition.y)*(1.-smoothstep(.43,.808,r));
        // Grazing backlight on the field and stone arcade. Limit to a
        // visible light source, with no glare through concrete walls.
        light+=vec3(.811,.379,.142)*exp(-r*3.21)*haze;
        // In F151/201 the sun is above the image. Extend its broad
        // warm lobe into the upper edge of a downward-looking lens.
        float angle=1.-smoothstep(.195,.417,offset92.y+.34);
        light+=vec3(.441,.189,.072)*haze*exp(-r*4.19)*angle;
        float low=1.-smoothstep(2.65,9.7,cameraPosition.y);
        light+=vec3(.212,.148,.092)*exp(-r*4.83)*(1.-smoothstep(.271,.394,r))*low;
        light+=vec3(.183,.072,.031)*exp(-r*6.26)*(1.-smoothstep(.259,.396,r));
        gl_FragColor=vec4(light,energy);
      }`
  });
  const sheet=new T.Mesh(new T.PlaneGeometry(2,2),material);
  sheet.visible=false;
  sheet.frustumCulled=false;
  sheet.renderOrder=900;
  world.add(sheet);
  const forward=new T.Vector3();
  return (cam,active)=>{
    const sun=air.sun28.value;
    sheet.visible=active&&cam.isPerspectiveCamera&&air.slope92.value.w>.28&&
      sun.y<.452&&air.cloud28.value.x<.61&&cam.getWorldDirection(forward).dot(sun)>.17;
  };
}
