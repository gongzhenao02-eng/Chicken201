import {art} from './public-assets.mjs';
import * as T from 'three';

// Built from the same source as the Godot material. Both clients use campus
// metres, unencoded data fields and display-referred sRGB finish colours.
const shared=`// DKU_SHARED_SURFACE`;
// Reuse only the weather and walking shadows in the smaller site shader.
export const weatherAndStride=shared.slice(0,shared.indexOf('// End of weather and stride helpers'));
const palette={
  neutral:[1,1,1,0], noon:[1.04,1.026,1,0], mist:[.82,.919,.965,0],
  gold:[1.065,.822,.626,0], night:[.394,.519,.732,1]
};
// These surfaces already compute their final display colours. Explicit GLSL
// inputs let the main and reflection cameras share the same WebGL program
// regardless of the renderer's output colour space, lights or mesh type.
const vertexShader=`
  precision highp float;
  precision highp int;
  uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
  uniform vec3 cameraPosition;
  uniform bool instanced26;
  uniform vec4 campus_eye26;
  uniform vec4 profile26;
  in vec3 position,normal,color;
  in mat4 instanceMatrix;
  in vec2 uv,detailUv26;
  out vec3 swatch36;
  out vec2 base26,detail26;
  out vec3 coord26,face26,sight26,relative36;
  out float depthJade;
  void main(){
    swatch36=color;
    base26=uv;
    detail26=detailUv26;
    vec4 p=vec4(position,1.);
    vec3 n=normal;
    if(instanced26){
      detail26=(profile26.x==20.?position.xy:position.xz)*2.;
      if(profile26.y<-.5){
        bool side=abs(normal.x)>.5;
        base26=vec2(side?position.z:position.x,position.y)+.5;
        detail26=vec2(side?length(instanceMatrix[2].xyz):length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
      }
      p=instanceMatrix*p;
      n=mat3(instanceMatrix)*n;
    }
    coord26=(modelMatrix*p).xyz;
    // Move the origin before perspective interpolation. On a glazed
    // bay 200 m from the centre of the map, subtracting adjacent world
    // positions in the fragment loses enough precision to break up a
    // reflected light strip as the camera moves.
    relative36=coord26-cameraPosition;
    vec3 wn=mat3(modelMatrix)*n;
    face26=dot(wn,wn)>1e-15?normalize(wn):vec3(0.,1.,0.);
    vec3 rel=coord26-campus_eye26.xyz;
    sight26=vec3((viewMatrix*vec4(rel,0.)).xy,dot(rel.xz,vec2(-viewMatrix[2][0],viewMatrix[0][0]))+.35);
    vec4 viewPos=viewMatrix*vec4(coord26,1.);
    depthJade=projectionMatrix[3][3]<.5?-viewPos.z:0.;
    gl_Position=projectionMatrix*viewPos;
  }
`;
const fragmentShader=`
  precision highp float;
  precision highp int;
  precision highp sampler2D;
  uniform vec3 cameraPosition;
  uniform ivec4 probeCounts28;
  uniform int octaves56;
  #define DKU_DETAIL_OCTAVES octaves56
  in vec3 swatch36;
  uniform vec4 touch33;
  uniform sampler2D site57,relief57;
  uniform vec4 sun28,cloud28,era28,walk28,eye28,cap28,rim28;
  uniform bool entryLanes;
  uniform vec4 profile26,campus_eye26,campus_light26;
  uniform vec3 pigment26;
  in vec2 base26,detail26;
  in vec3 coord26,face26,sight26,relative36;
  in float depthJade;
  layout(location=0) out vec4 surfaceColor;
  ${shared}
  void main(){
    // Cut through only the ground skin. The visible below-grade walls and
    // treads are authored geometry, separate from the unwalkable pit rim.
    if(coord26.y>-.166 && coord26.y<.031 && (profile26.x==0.||profile26.x==1.||profile26.x==11.)){
        vec2 pos=coord26.xz;
        bool opening=(pos.x>344.35 && pos.x<376.265 && abs(pos.y+54.171)<3.86)
            || (abs(pos.x-369.041)<2.666 && abs(pos.y+69.002)<1.264)
            || (pos.x>370.876 && pos.x<376.914 && pos.y> -205.821 && pos.y< -202.77)
            || (abs(pos.x-382.196)<1.264 && abs(pos.y+124.483)<4.66)
            || (abs(pos.x-268.862)<1.264 && abs(pos.y+71.435)<2.666)
            || (abs(pos.x-278.716)<1.264 && abs(pos.y+217.172)<2.666);
        if(opening)discard;
    }
    if(cameraPosition.y<.607 && coord26.y<.606 && abs(coord26.x+66.)<23. && abs(coord26.z-30.)<68.)discard;
    vec3 dye=pigment26;
    vec2 uv0=profile26.z>.5?detail26:base26;
    if(profile26.y>.5)dye*=.91+.18*field56(uv0*2.7).r;
    vec2 detailUV=(profile26.x==1.0 && profile26.w>.5)||(profile26.x==15.0||profile26.x==18.0||profile26.x==20.0||profile26.x==23.)?detail26:uv0;
    vec3 sight=coord26.y<campus_eye26.y-.774?vec3(0.,0.,-1.):sight26;
    vec4 profile36=profile26;
    if(profile26.x==9. && profile26.y<.5){
        profile36.zw=detail26;
        detailUV=base26;
        if(profile26.y<-.5)detailUV+=profile26.zw;
    }
    if(profile26.x==22.){profile36.x=floor(base26.x+.5);dye=swatch36;}
    vec3 face36=normalize(face26);
    if(profile26.x>=23.){
      dye=pow(max(swatch36,vec3(.0)),vec3(.454545));
      face36=facet36(relative36,face36);
      profile36.x=prop36(dye,profile26.x);
    }
    #ifdef SPORTS_WINDOW
    {
      // Sports hall. The visible columns, recessed luminaires and edge
      // trims are geometry. The old procedural returns hid them entirely.
      vec3 p=coord26;
      vec3 ray=normalize(p-eye28.xyz+vec3(.00001));
      float facing=abs(dot(face36,ray));
      vec3 reflected=reflect(ray,face36);
      vec2 plane=vec2(abs(face36.x)>.5?p.z:p.x,p.y);
      float span=max(length(fwidth(plane)),.0005);
      float nearPanel=1.-smoothstep(.025,.162,span);
      float rim=pow(clamp(1.-facing,0.,1.),3.);
      float night=cap28.w;
      if(profile26.w==68.){
        vec3 sheet=mix(vec3(.249,.26,.273),vec3(.493,.493,.481),smoothstep(.08,.91,facing));
        surfaceColor=vec4(mist28(tone36((sheet+.057*(field56(plane*.743).r-.5))*(1.-.75*night)),depthJade),1.);
        return;
      }
      float upper=smoothstep(9.,17.,p.y);
      bool band=(p.z> -9.12 && p.z< -8.89 && p.x>267.7 && p.x<310. &&
                 ((p.y>4.18 && p.y<4.928)||(p.y>8.15 && p.y<8.97))) ||
                (p.x<224.5 && p.z> -23. && p.z< -19. && ((p.y>5.485 && p.y<6.965)||(p.y>11.68 && p.y<12.916)));
      bool top=p.y>19.551 && (p.x>338.3 || (p.z< -47.2 && p.x>326.));
      vec3 mirror=reflected46(p,reflected,nearPanel*.792);
      mirror=hallReturn69(p,reflected,mirror,nearPanel,span);
      float sky=smoothstep(-.017,.32,reflected.y);
      float shift=.004*(mod(floor(base26.y*.5),6.)-2.5);
      float shade=1.-smoothstep(3.71,4.75,p.y);
      if(p.z< -12.63 && p.z> -16. && p.x<267.716)shade=max(shade,.83);
      vec3 ink=mix(vec3(.151,.19,.224),vec3(.033,.059,.071),shade);
      vec3 c=mix(ink*(1.-.72*night),mirror,.736+.108*upper+.12*rim-.188*shade)+shift;
      float opacity=.649+.192*upper+.234*rim+.139*sky+.102*shade;
      if(band || top){
        vec2 grid=plane*(top?41.:20.);
        float stencil=smoothstep(.18,.38,length(fract(grid)-.5));
        float coverage=mix(.59,stencil,1.-smoothstep(.08,.68,span*(top?41.:20.)));
        c=mix(c,(top?vec3(.723,.781,.822):vec3(.191,.244,.272))*(1.-.72*night),coverage*(top?.395:.611));
        opacity+=.27*coverage;
      }
      // Fountain elevation, dusk (official view 17) and daylight 3665–73.
      // Project the glow behind the glass to keep the actual louvres,
      // opaque sill panels, piers and perimeter caps in silhouette.
      float evening=max(rim28.w,night);
      if(evening>.001 && p.z> -10.1 && p.z< -8.8 && abs(face36.z)>.98 &&
         p.x>338.27 && p.x<381.38 && !top && ray.z< -.01){
        bool high=p.y>13.45;
        float travel=min(24.,(high?2.836:1.94)/-ray.z);
        vec2 q=p.xy+travel*ray.xy;
        float col=high?min(abs(q.x-348.22),abs(q.x-359.94)):
                        min(min(abs(q.x-344.111),abs(q.x-352.993)),
                            min(abs(q.x-361.812),abs(q.x-368.605)));
        float penumbra=.031+min(.68,span*(1.+travel*.19));
        float clear=smoothstep(.206-penumbra,.257+penumbra,col);
        float ceiling=high?20.08:(p.y>5.86?9.867:4.534);
        float haze=smoothstep(.25,2.87,ceiling-q.y);
        // The upper band catches the last light from the sky. Its
        // ceiling line is recessed, so do not light the spandrel.
        float wash=high?.174:.42;
        float shadow=smoothstep(.09-penumbra,.168+penumbra,abs(q.y-(ceiling-.271)));
        float diffuse=mix(.48,1.,haze)*(.26+.74*clear)*(.35+.65*shadow);
        if(high)diffuse*=.55+.45*smoothstep(.0,.51,ceiling-q.y);
        float aperture=(high?smoothstep(338.35,359.19,p.x):smoothstep(342.97,356.6,p.x));
        vec3 lamp=mix(vec3(.947,.81,.589),vec3(1.,.929,.756),haze);
        vec3 room=mix(vec3(.128,.158,.193),lamp,diffuse*(wash+.51*aperture));
        float transmission=(.49+.34*facing)*(1.-.71*rim);
        float bounce=1.-smoothstep(.09,.24+penumbra,abs(q.y-ceiling+.916));
        room+=lamp*(bounce*.17*clear);
        c=mix(c,room,evening*transmission);
        opacity=max(opacity,evening*.875);
      }
      surfaceColor=vec4(mist28(tone36(c),depthJade),min(opacity,1.));
      return;
    }
    #else
    surfaceColor=vec4(finish26(dye,coord26,face36,sight,profile36,campus_light26,campus_eye26.w,detailUV),1.);
    #endif
  }
`;

// Read the two per-pane streams without expanding the campus mesh twice.
// The loader retains the original source mesh and primitive on each child.
export function addressPanes46(asset,bytes,expected){
  const byId=new Map();
  const header=new DataView(bytes);
  if(header.getUint32(0,true)!==0x36343046)throw Error('Invalid facade stream');
  for(let p=4;p<bytes.byteLength;){
    const mesh=header.getUint32(p,true),part=header.getUint32(p+4,true);
    const size=header.getUint32(p+8,true)*2;
    const key=mesh+'/'+part;
    if(!size||byId.has(key)||p+12+8*size>bytes.byteLength)throw Error('Invalid pane '+key);
    byId.set(key,[new Float32Array(bytes,p+12,size),new Float32Array(bytes,p+12+4*size,size)]);
    p+=12+8*size;
  }
  if(byId.size!==expected)throw Error('Incomplete facade stream');
  asset.scene.traverse(node=>{
    if(!node.isMesh)return;
    const source=asset.parser.associations.get(node);
    if(!source)return;
    const key=source.meshes+'/'+source.primitives;
    const fields=byId.get(key);
    if(!fields)return;
    const g=node.geometry;
    if(g.getAttribute('position').count*2!==fields[0].length)throw Error('Facade vertex order '+key);
    g.setAttribute('uv',new T.BufferAttribute(fields[0],2));
    g.setAttribute('uv1',new T.BufferAttribute(fields[1],2));
    byId.delete(key);
  });
  if(byId.size)throw Error('Unmatched glass primitives '+byId.size);
}

export async function surfaces(world,asset,data,renderer,outdoor){
  async function field57(name){
    const file=await art('pack/'+name+'.png');
    if(!file.ok)throw Error(name);
    const pixels=await createImageBitmap(await file.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
    const map=new T.Texture(pixels);
    map.flipY=false;
    map.colorSpace=T.NoColorSpace;
    map.needsUpdate=true;
    return map;
  }
  const [panes,site,relief]=await Promise.all([art('pack/panes46.bin').then(r=>r.arrayBuffer()),field57('site57'),field57('relief57')]);
  addressPanes46(asset,panes,data.facades46.parts);
  const eye={value:new T.Vector4()},light={value:new T.Vector4(1,1,1,0)};
  const materials=new Map();
  // Preserve the authored sample counts, but keep the driver from expanding
  // the nested reflection searches into hundreds of copies at link time.
  const probes={value:new Int32Array([13,16,5,6])},entryLanes={value:false};
  function selectInstances(renderer,scene,camera,geometry,object){
    const flag=this.uniforms.instanced26, instanced=!!object.isInstancedMesh;
    if(flag.value!==instanced){
      flag.value=instanced;
      this.uniformsNeedUpdate=true;
    }
  }
  function material(row){
    const mat=new T.RawShaderMaterial({name:row[0],glslVersion:T.GLSL3,side:T.DoubleSide,toneMapped:false,vertexShader,fragmentShader,
      uniforms:{
        instanced26:{value:false},probeCounts28:probes,octaves56:{value:4},entryLanes,
        ...outdoor,site57:{value:site},relief57:{value:relief},
        campus_eye26:eye,campus_light26:light,
        profile26:{value:new T.Vector4().fromArray(row,1)},pigment26:{value:new T.Vector3().fromArray(row,5)}
      }
    });
    if(row[0].startsWith('SC | pane ')||row[0]==='SC | blue spandrel'){
      const glass=row[0]!=='SC | blue spandrel';
      mat.defines.SPORTS_WINDOW=1;
      mat.uniforms.profile26.value.w=glass?69:68;
      mat.transparent=glass;
      mat.depthWrite=!glass;
      mat.forceSinglePass=true;
    }
    mat.onBeforeRender=selectInstances;
    mat.vertexColors=row[1]>=22;
    mat.defaultAttributeValues.detailUv26=[0,0];
    return mat;
  }
  function replace(src){
    if(materials.has(src))return materials.get(src);
    const row=data.finishes[asset.parser.associations.get(src)?.materials]||data.finishes.find(r=>r[0]===src.name);
    if(!row)throw Error('Unknown campus material '+src.name);
    if(row[1]<0){
      if(!/water$|pool surface$/i.test(row[0]))return src;
      const next=material([row[0],21,...row.slice(2)]);
      materials.set(src,next);
      return next;
    }
    const next=material(row);
    materials.set(src,next);
    return next;
  }
  asset.scene.traverse(node=>{
    if(!node.isMesh)return;
    const uv=node.geometry.getAttribute('uv1');
    if(uv)node.geometry.setAttribute('detailUv26',uv);
    node.material=Array.isArray(node.material)?node.material.map(replace):replace(node.material);
  });
  function furnishing(color,interior){
    if(!interior && ['617986','496472','768e98'].includes(color)){
      const tag=color==='617986'?4:color==='768e98'?10:0;
      return material([color,9,-1,tag,16,.46,.557,.616]);
    }
    const kind=({adb6b8:5,"707f85":5,"2f3e45":5,d0d6d3:5,e4e0d4:4,c6c3b9:3,a0a3a0:5,ebdabc:12,bdc3ae:13,ad684b:6,ffcb7b:8,"638c89":15,c5c1af:16,"526e6a":17,d4cebc:18,"966648":19,"879f92":2,"264947":20})[color]??(interior?14:0);
    return material([color,kind,0,0,0,...color.match(/../g).map(x=>parseInt(x,16)/255)]);
  }
  const locator=new T.Mesh(new T.PlaneGeometry(),new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:`varying vec2 here;void main(){here=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 here;void main(){
      vec2 p=vec2(abs(here.x),here.y);
      vec2 v=vec2(.281,.174);
      vec2 w=p+vec2(.0,.125);
      float d=length(w-v*clamp(dot(w,v)/dot(v,v),.0,1.));
      vec3 color=mix(vec3(1.,.847,.438),vec3(.029,.159,.196),smoothstep(.047,.083,d));
      gl_FragColor=vec4(color,1.-smoothstep(.108,.145,d));
    }`
  }));
  locator.renderOrder=998;
  world.add(locator);
  const anchor=new T.Vector3();
  function update(x,y,z,cam,h,mode,studio,closeup,half){
    const lens=2*half,units=lens/h;
    eye.value.set(x,y+.94,z,studio?0:Math.min(7.5,Math.max(1.42,1.22+lens*.113)));
    light.value.fromArray(palette[mode]||palette.neutral);
    locator.visible=!closeup&&units>1/32;
    if(locator.visible){
      locator.quaternion.copy(cam.quaternion);
      locator.position.set(0,14*units,0).applyQuaternion(cam.quaternion).add(anchor.set(x,y+1.96,z));
      locator.scale.setScalar(32*units);
    }
  }
  function dispose(){
    for(const map of [site,relief]){map.dispose();map.image.close();}
    for(const src of materials.keys())src.dispose();
  }
  return {update,furnishing,dispose,eye,light,entryLanes,relief57:{value:relief},relief:n=>material(["Relief",n,0,0,0,1,1,1]),block:()=>material(["Distant",22,0,0,0,1,1,1]),basin:()=>material(['Fountain basin',21,0,0,0,.2,.3,.4])};
}
