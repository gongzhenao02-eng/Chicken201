import {shadows92} from './daylight.mjs';
import {entryShader} from './compile86.mjs';
import {art} from './public-assets.mjs';
import * as T from 'three';

// Built from the same source as the Godot material. Both clients use campus
// metres, unencoded data fields and display-referred sRGB finish colours.
const shared=`// DKU_SHARED_SURFACE`;
// Reuse only the weather and walking shadows in the smaller site shader.
export const weatherAndStride=shared.slice(0,shared.indexOf('// End of weather and stride helpers'))+
  '\n#define DKU_PAVING92 1\n'+shadows92;
const palette={
  neutral:[1,1,1,0], noon:[1.04,1.026,1,0], mist:[1.113,1.008,.867,0],
  gold:[1.018,.932,.811,0], night:[.394,.519,.732,1]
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
  uniform sampler2D site57,relief57,waterImage92;
  uniform mat4 waterVP92;
  uniform vec2 waterMode92;
  uniform vec4 basinWest92,basinEast92;
  uniform vec4 sun28,cloud28,era28,walk28,eye28,cap28,rim28;
  uniform bool entryLanes;
  uniform vec4 profile26,campus_eye26,campus_light26;
  uniform vec3 pigment26;
  in vec2 base26,detail26;
  in vec3 coord26,face26,sight26,relative36;
  in float depthJade;
  layout(location=0) out vec4 surfaceColor;
  ${shadows92}
  ${shared}
  // World-space displacement is evaluated on the measured water skins.
  // The one mirror is never sampled while it is being rendered.
  vec3 waterFlight92(vec3 p,bool pool,float bank){
    float t=waterMode92.y;
    vec3 dir=normalize(p-cameraPosition);
    float grazing=1.-clamp(abs(dir.y),0.,1.);
    float glint=grazing*grazing;
    float night=cap28.w;
    float wind=.68+.32*sin(1.41*p.z+.63*p.x-.53*t);
    float sw=sin(.79*p.x-.37*p.z+.57*t);
    vec2 r=p.xz+vec2(.63,.041)*sw;
    vec2 wave=vec2(sin(dot(r,vec2(1.91,15.43))-1.41*t),
                   sin(dot(r,vec2(3.13,21.2))+1.29*t));
    wave+=.58*vec2(sin(3.1*p.x-9.32*p.z+1.8*t),sin(4.37*p.x+12.7*p.z-1.36*t));
    wave+=.26*vec2(cos(23.31*p.x+31.77*p.z-.96*t),sin(19.5*p.x-34.21*p.z+2.11*t));
    float fade=1.-smoothstep(.042,.58,length(fwidth(p.xz)));
    wave*=.36+.64*fade;
    vec4 limits=p.x<basinEast92.x?basinWest92:basinEast92;
    vec2 edge=min(p.xz-limits.xy,limits.zw-p.xz);
    float rim=pool?smoothstep(.0,.165,min(edge.x,edge.y)):smoothstep(.47,.82,bank);
    vec3 silt=mix(vec3(.179,.231,.192),vec3(.046,.125,.142),rim);
    if(pool)silt=vec3(.045,.078,.081)*(.9+.19*noise56(p.xz*17.));
    silt*=1.-.81*night;
    vec3 horizon=mix(rim28.rgb,cap28.rgb,smoothstep(.0,.89,-dir.y));
    vec3 water=mix(silt,horizon*vec3(.62,.755,.876),.17+.54*glint);
    bool east=pool && p.x>365.;
    float zone=east?5.:(pool?4.:3.);
    if(east){
      vec3 ray=reflect(dir,vec3(0.,1.,0.));
      vec3 scene=localReflection92(p,ray,11,.412,horizon);
      silt=mix(vec3(.156,.211,.224),vec3(.179,.237,.239),wind)*(1.-.84*night);
      water=mix(silt,scene*vec3(.74,.829,.791),.39+.51*glint);
    }
    bool canal=!pool && p.z>91. && p.x> -166.;
    // F880. Deep shade from the IB facade. The same world-registered
    // reflection remains as a fallback at a distance or on a slow device.
    if(canal){
      vec3 ray=reflect(dir,vec3(0.,1.,0.));
      vec3 scene=localReflection92(p,ray,ray.z>.0?9:8,.58,horizon);
      silt=mix(vec3(.127,.185,.164),vec3(.064,.161,.209),rim)*(1.-.83*night);
      water=mix(silt,scene*vec3(.697,.794,.867),.32+.51*glint);
    }
    if(waterMode92.x==zone){
      vec4 clip=waterVP92*vec4(p,1.);
      vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
      float valid=smoothstep(-.012,.008,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
      float drift=(east?.00046+.003*clamp(touch33.w,0.,1.):pool?.00231:canal?.00129:.000327)*wind+.00155*cloud28.x;
      vec2 q=clamp(uv+wave*vec2(.59,1.)*drift*rim,vec2(.001),vec2(.999));
      vec3 sky=texture(waterImage92,q).rgb;
      if(pool && !east){
        // At grazing angles the fine wavelets soften the reflected
        // base without obscuring the high-contrast vertical joints.
        vec2 step92=vec2(.00031,.00152)*wind*rim;
        vec3 veil=texture(waterImage92,q+step92).rgb+texture(waterImage92,q-step92).rgb;
        sky=.614*sky+.193*veil;
        sky+=vec3(.039,.051,.068)*glint*(1.-night);
      }
      float weight=mix(east?.485:.33,.964,glint)*(pool?1.:.894+.105*rim);
      if(!pool){
        // The still mid-pond image in F1067 has a darker, slightly
        // cooler sky and a continuous reflected shoreline at low angles.
        sky=mix(sky,sky*vec3(.848,.871,.893),smoothstep(.044,.31,-dir.y));
        weight=mix(weight,.956,.51*glint*rim);
      }
      vec3 reflection=mix(silt,sky*vec3(.846,.926,.956),weight);
      water=mix(water,reflection,valid*step(.01,clip.w));
    }
    if(east){
      // F1178/1189. Flush mitres and the smaller rectangle around the
      // nozzles are visible beneath the idle water. No raised obstacle.
      vec2 q=abs((p.xz-vec2(371.594,6.119))/vec2(4.381,4.374));
      float w=clamp(length(fwidth(q)),.001,.089);
      float radius=max(q.x,q.y);
      float seam=min(abs(radius-.381),max(.381-radius,.707*abs(q.x-q.y)));
      float band=1.-smoothstep(.004,.009+w,seam);
      float inactive=1.-.632*clamp(touch33.w,0.,1.);
      // A shallow, light-coloured apron is visible around the
      // nozzle well in F1178. Its corners mirror the skyline. The
      // deeper centre stays clear enough to see the profile above.
      float apron=smoothstep(.36,.408,radius)*inactive;
      vec3 bed=mix(vec3(.393,.421,.39),vec3(.523,.563,.499),glint);
      float shallow=apron*(1.-night)*(.51+.18*(1.-abs(q.y-q.x)));
      water=mix(water,bed+.181*water,shallow);
      water+=vec3(.121,.129,.108)*inactive*(1.-night);
      water*=1.-(.093*(1.-smoothstep(.37,.397,radius))+.689*band)*inactive;
      water+=vec3(.057,.067,.069)*(1.-smoothstep(.002,.004+w,abs(seam-.016)))*(1.-night);
    }
    float spec=pow(max(0.,dot(reflect(dir,normalize(vec3(wave.x*.026,1.,wave.y*.048))),normalize(sun28.xyz))),365.);
    water+=vec3(.67,.54,.36)*spec*(1.-night)*(1.-cloud28.x);
    water+=vec3(.004,.005,.005)*wave.y*(1.-night);
    return mist28(water*(.68+.32*rim),depthJade);
  }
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
    if(profile26.y>.5)dye*=.91+.18*fbm56(uv0*2.7);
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
      float facing=clamp(abs(dot(face36,ray)),0.,1.);
      vec3 reflected=reflect(ray,face36);
      vec2 plane=vec2(abs(face36.x)>.5?p.z:p.x,p.y);
      float span=max(length(fwidth(plane)),.0005);
      float nearPanel=1.-smoothstep(.025,.162,span);
      float rim=pow(1.-facing,4.);
      float night=cap28.w;
      bool westEnd=p.z< -23.25 && p.z> -47.45 && p.x<229.61 && abs(face36.x)>.87;
      if(profile26.w==68.){
        vec3 sheet=mix(vec3(.249,.26,.273),vec3(.493,.493,.481),smoothstep(.08,.91,facing));
        if(westEnd)sheet*=vec3(.421,.467,.512);
        surfaceColor=vec4(mist28(tone36((sheet+.057*(field56(plane*.743).r-.5))*(1.-.75*night)),depthJade),1.);
        return;
      }
      float flash92=.0;
      float upper=smoothstep(9.,17.,p.y);
      bool band=(p.z> -9.12 && p.z< -8.89 && p.x>267.7 && p.x<310. &&
                 ((p.y>4.18 && p.y<4.928)||(p.y>8.15 && p.y<8.97))) ||
                (p.x<229.3 && p.z> -23. && p.z< -19. && ((p.y>5.485 && p.y<6.965)||(p.y>11.68 && p.y<12.916)));
      bool lower=p.x>336.124 || (p.z< -14.378 && p.x>322.964);
      bool top=p.y>13.196 && lower && (p.z< -20. || p.x>381.);
      // 3690/3699. Intersect the reflected sightline with the outer lip
      // of each soffit in hall69. The shadow crosses mullions as one band.
      float soffit=0.;
      if(reflected.z>.01 && abs(face36.z)>.98 && p.z> -15. && p.x<310.01){
        bool arcade=p.z< -12.63;
        bool entry=!arcade && p.y<3.75;
        bool west=p.x<273.176;
        float lip=arcade?3.372:(entry?2.59:(west?3.719:3.377));
        vec2 hit=p.xy+reflected.xy*((lip-9.994-p.z)/reflected.z);
        // Invert the shortening of the western lights at the actual
        // point where the reflection crosses the sloped soffit.
        float station=hit.x-4.8*clamp((247.08-hit.x)/14.88,0.,1.);
        float head=arcade?mix(6.849,3.865,clamp((station-223.584)/44.125,0.,1.)):
                   (entry?3.715:(west?12.321:9.206));
        float blur=.092+span;
        float edge=min(hit.x-(arcade||west?228.384:276.916),(arcade?267.709:(west?273.176:310.007))-hit.x);
        soffit=step(p.y,head)*smoothstep(-blur,blur,min(hit.y-head,edge));
      }
      vec3 mirror=reflected46(p,reflected,nearPanel*.792);
      if(p.z< -46.1 && face36.z<-.83 && abs(p.x-320.3)<39.8)
        mirror=localReflection92(p,reflected,12,.67,mirror);
      else if(p.z> -23.67 && p.x>275. && p.x<372. && face36.z>.77)
        mirror=localReflection92(p,reflected,10,.53,mirror);

      mirror=hallReturn69(p,reflected,mirror,nearPanel*mix(.61,1.,rim),span);
      float sky=smoothstep(-.017,.32,reflected.y);
      // 3665. The lower lights reveal columns through a darker coating.
      // Desaturate only the reflected daylight, keeping the dusk lamps warm.
      float shift=.0025*(mod(floor(base26.y*.5),6.)-2.5);
      float shade=1.-smoothstep(3.71,4.75,p.y);
      if(p.z< -12.63 && p.z> -16. && p.x<267.716)shade=max(shade,.83);
      mirror=mix(mirror,vec3(dot(mirror,vec3(.23,.68,.09))),.27*sky*(1.-night));
      mirror=mix(mirror,vec3(.18,.19,.205)*(1.-.79*night),.86*soffit);
      vec3 ink=mix(vec3(.151,.19,.224),vec3(.033,.059,.071),shade);
      vec3 c=mix(ink*(1.-.72*night),mirror,mix(.71+.123*upper-.19*shade,.969,rim))+shift;
      float opacity=mix(.565+.116*upper+.086*sky-.072*shade-.087*soffit,.967,rim);
      if(band || top){
        vec2 grid=plane*(top?41.:20.);
        float stencil=smoothstep(.18,.38,length(fract(grid)-.5));
        float coverage=mix(.59,stencil,1.-smoothstep(.08,.68,span*(top?41.:20.)));
        c=mix(c,(top?vec3(.723,.781,.822):vec3(.191,.244,.272))*(1.-.72*night),coverage*(top?.395:.611));
        opacity=mix(opacity,.97,.72*coverage);
      }
      // F1178–1227 and the return along the track. Low incidence
      // transmits the dark backing. The reflection moves with the eye,
      // including the small bright return of the sun on the south face.
      if(westEnd){
        // F444/454/467. A continuous dark ribbon runs under the stone
        // fins. Keep the light frames and the lower stair transparent.
        float transom=smoothstep(9.14,9.38,p.y)*(1.-smoothstep(13.13,13.454,p.y));
        float gap=abs(fract((p.z+43.715)/1.842+.5)-.5);
        float cover=1.-smoothstep(.078,.441,gap);
        float wash=(.153+.184*rim+.119*sky)*(1.-.397*cover)*(1.-.321*transom);
        vec3 backing=mix(vec3(.093,.114,.141),vec3(.033,.056,.071),transom);
        vec3 pane=mix(backing,min(mirror,vec3(.458,.526,.572)),wash);
        c=mix(c,pane,(.796+.162*transom)*(1.-night));
        opacity=max(opacity,(.775+.147*transom)*(1.-night));
      }else if(p.z< -44.7 && face36.z<-.77){
        float upperPane=smoothstep(9.36,10.08,p.y);
        float blade=smoothstep(.76,.974,abs(2.*fract((p.x-322.964)/1.49)-1.));
        float wash=smoothstep(.178,.86,reflected.y)*.158;
        vec3 north=mix(vec3(.114,.147,.185),vec3(.193,.23,.266),upperPane);
        vec3 image=mix(north*(1.-.77*night),min(mirror,vec3(.434,.493,.546)),.236+.079*rim+wash);
        if(lower)image+=vec3(.052,.049,.044)*blade*upperPane*(1.-night);
        c=mix(min(c,vec3(.492,.53,.564)),image,.952);
        opacity=max(opacity,mix(.836,.943,upperPane));
      }else if(p.z> -11.6 && p.x>=318.93 && face36.z>.77){
        vec3 sun=normalize(sun28.xyz);
        float glow=clamp(dot(sun,reflected),0.,1.);
        float fres=.468+.394*rim;
        float day=(1.-cloud28.x)*(1.-night);
        vec3 tint=mix(vec3(.675,.781,.83),vec3(.821,.849,.823),rim);
        vec3 reflectedGlass=mix(vec3(.067,.097,.122)*(1.-.67*night),min(mirror,vec3(.734))*tint,fres);
        if(p.x<336.12 || p.y<9.46)reflectedGlass*=vec3(.652,.61,.541);
        else{
          float selfShade=1.-smoothstep(.149,.214,reflected.y);
          reflectedGlass*=1.-selfShade*.47;
        }
        // Dark glass behind the blades receives only the small strip
        // of sky visible past their noses. Above the pier the glazing
        // is a single, much clearer sheet looking back across 07F.
        bool recess=p.x>349.37 && p.x<370.18 && p.z< -9.72 && p.y<9.14;
        float lit=pow(glow,31.)*.258+pow(glow,218.)*.697+pow(glow,1078.)*1.95;
        vec3 amber=vec3(1.,.723,.328)*day;
        if(recess){
          reflectedGlass=mix(vec3(.059,.073,.083),reflectedGlass,.294);
          reflectedGlass+=amber*lit*.076;
        }else{
          float rim92=smoothstep(.016,.215,reflected.y);
          float shadow=1.-rim92;
          reflectedGlass*=1.-.388*shadow;
          reflectedGlass+=amber*lit*(.405+.595*rim92);
          flash92=pow(glow,2316.)*day*rim92;
          reflectedGlass+=vec3(1.,.933,.761)*flash92*3.1;
          if(p.x>=336.12){
            float pitch=(p.x-336.125)/1.459;
            float side=smoothstep(.461,.499,abs(fract(pitch)-.5));
            reflectedGlass*=.961+.058*hash26(vec2(floor(pitch),.8))+.042*side;
          }
        }
        c=mix(c,reflectedGlass,(1.-night)*(.71+.257*day));
        opacity=max(opacity,.79+.14*day);
      }
      // Fountain elevation, dusk (official view 17) and daylight 3665–73.
      // Project the glow behind the glass to keep the actual louvres,
      // opaque sill panels, piers and perimeter caps in silhouette.
      float evening=max(rim28.w,night);
      if(evening>.001 && p.z> -10.1 && p.z< -8.8 && abs(face36.z)>.98 &&
         p.x>336.12 && p.x<381.38 && !top && ray.z< -.01){
        bool high=p.y>9.47;
        float travel=min(24.,(high?2.836:1.94)/-ray.z);
        vec2 q=p.xy+travel*ray.xy;
        float col=high?min(abs(q.x-348.22),abs(q.x-359.94)):
                        min(min(abs(q.x-350.313),abs(q.x-357.069)),
                            min(abs(q.x-363.767),abs(q.x-368.946)));
        float penumbra=.031+min(.68,span*(1.+travel*.19));
        float clear=smoothstep(.206-penumbra,.257+penumbra,col);
        float ceiling=high?15.03:(p.y>4.98?9.361:4.461);
        float haze=smoothstep(.25,2.87,ceiling-q.y);
        // The upper band catches the last light from the sky. Its
        // ceiling line is recessed, so do not light the spandrel.
        float wash=high?.174:.42;
        float shadow=smoothstep(.09-penumbra,.168+penumbra,abs(q.y-(ceiling-.271)));
        float diffuse=mix(.48,1.,haze)*(.26+.74*clear)*(.35+.65*shadow);
        if(high)diffuse*=.55+.45*smoothstep(.0,.51,ceiling-q.y);
        float aperture=(high?smoothstep(336.21,359.19,p.x):smoothstep(349.46,359.13,p.x));
        vec3 lamp=mix(vec3(.947,.81,.589),vec3(1.,.929,.756),haze);
        vec3 room=mix(vec3(.128,.158,.193),lamp,diffuse*(wash+.51*aperture));
        float transmission=(.49+.34*facing)*(1.-.71*rim);
        float bounce=1.-smoothstep(.09,.24+penumbra,abs(q.y-ceiling+.916));
        room+=lamp*(bounce*.17*clear);
        float shade92=(p.z< -9.72 && p.x>349.3 && p.x<370.24)?.104:.443;
        float lamps=mix(shade92,1.,night);
        c=mix(c,room,evening*transmission*lamps);
        opacity=max(opacity,evening*(high?.774:.811));
      }
      vec3 exposed=mix(tone36(c),vec3(1.,.997,.961),smoothstep(.398,.737,flash92));
      surfaceColor=vec4(mist28(exposed,depthJade),min(opacity+.238*flash92,1.));
      return;
    }
    #else
    #ifdef DKU_FIRST92
    // The loading and compatibility paths sample the live reflection
    // for the visible basin without evaluating the full parallax model.
    if(waterMode92.x>2.5 && waterMode92.x<5.5 && coord26.y<.3 && abs(face36.y)>.66){
        bool pool=waterMode92.x==4. && profile26.x==42. && abs(coord26.y-.053)<.0006;
        bool sheet=waterMode92.x==5. && profile26.x==21. && abs(coord26.x-371.594)<4.42;
        bool lake=waterMode92.x==3. && coord26.x< -70. && bank28(coord26.xz,0.).b>.59;
        if(pool||lake||sheet){
            vec4 clip=waterVP92*vec4(coord26,1.);
            vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
            if(clip.w>.1 && all(greaterThan(uv,vec2(.0))) && all(lessThan(uv,vec2(1.)))){
                surfaceColor=vec4(texture(waterImage92,uv).rgb*.744+vec3(.031,.059,.064),1.);
                return;
            }
        }
    }
    #else
    // ENVELOPE92_BEGIN
    if(waterMode92.x==9. && profile36.x==9. && abs(face36.z)>.81 && abs(coord26.z-28.34)<.042 &&
       coord26.x>57.27 && coord26.x<126.54 && coord26.y>8.947 && coord26.y<18.67){
        // The return along the north side reflects the actual facade
        // across the lawn. Keep a hint of the room behind each panel.
        vec3 p=coord26;
        vec4 clip=waterVP92*vec4(p,1.);
        vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
        if(clip.w>.1 && all(greaterThan(uv,vec2(0.))) && all(lessThan(uv,vec2(1.)))){
            vec2 texel=1./vec2(textureSize(waterImage92,0));
            float bay=floor((126.45-p.x)/1.503);
            float warp=hash26(vec2(bay,36.))-.5;
            vec3 view92=normalize(eye28.xyz-p);
            float fresnel=pow(clamp(1.+view92.z,0.,1.),2.);
            vec2 q=clamp(uv+texel*warp*.81,texel,1.-texel);
            vec3 image=texture(waterImage92,q).rgb;
            vec3 room=vec3(.052,.085,.103)*(.62+.58*(1.-cap28.w));
            // A slim clear layer and the dark backing have different
            // brightnesses. Let the concrete reveals in the opposite
            // wing stay visible even behind the blue-grey tint.
            float light=(1.-cap28.w)*(1.-.83*cloud28.x);
            float low=1.-smoothstep(.196,.411,sun28.y);
            float silver=.487+.305*fresnel+.068*warp;
            vec3 filtered=image*vec3(.954,.993,1.003);
            float warm=smoothstep(.348,.708,dot(image,vec3(.26,.56,.18)));
            filtered=mix(filtered,filtered*(.865+.235*warm),low*light);
            vec3 pane=mix(room,filtered,silver);
            pane+=vec3(.018,.017,.021)*light*(1.-low*.862);
            surfaceColor=vec4(pane,1.);
            return;
        }
    }
    if(waterMode92.x==7. && profile36.x==9. && abs(face36.z)>.83 && coord26.y<6.924 &&
       coord26.z>135.81 && coord26.z<136.24 && coord26.x>211.36 && coord26.x<240.191){
        vec3 p=coord26;
        vec4 clip=waterVP92*vec4(p,1.);
        vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
        float border=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
        if(clip.w>.1 && border>.001){
            // Small pitch differences between the individually glazed
            // panes soften the sun without distorting the steel frames.
            float window=p.x<218.?(p.x-211.42)/1.59:(p.x-222.826)/1.23571;
            float w=hash26(vec2(floor(window),46.))-.5;
            vec2 texel=1./vec2(textureSize(waterImage92,0));
            vec2 q=clamp(uv+texel*(w*1.35+.21*sin(window*4.91)),texel,1.-texel);
            vec3 image=texture(waterImage92,q).rgb;
            // Aperture of the brushed glazing. Integrate four half-texel
            // samples along the feathered edge of the reflected roof.
            vec2 dx=vec2(.72*texel.x,0.),dy=vec2(0.,.69*texel.y);
            vec3 soft92=texture(waterImage92,q+dx).rgb+texture(waterImage92,q-dx).rgb
                      +texture(waterImage92,q+dy).rgb+texture(waterImage92,q-dy).rgb;
            image=image*.352+.162*soft92;
            vec3 v=normalize(eye28.xyz-p);
            float facing=clamp(v.z,0.,1.);
            float f=pow(1.-facing,3.);
            float corr=smoothstep(4.627,4.745,p.y);
            float daylight=1.-cap28.w;
            vec3 shade=vec3(.044,.051,.053)*(.491+.49*daylight);
            vec3 light=vec3(.127,.099,.064)*(.57+.17*w);
            vec3 room=mix(shade,light,.735*step(135.99,p.z)*smoothstep(.76,2.482,p.y));
            float silver=.598+.331*f+.034*w;
            vec3 pane=mix(room,image*vec3(.923,.928,.954),silver);
            float blind=.013*cos((p.y-p.x*.142)*177.)*(1.-smoothstep(.012,.046,fwidth(p.y)));
            pane=mix(pane,shade*1.33+vec3(blind),corr*.694);
            vec3 ray=reflect(-v,vec3(0.,0.,1.));
            float sun=max(.0,dot(ray,normalize(sun28.xyz)));
            float open92=smoothstep(.294,.816,image.r)*daylight*(1.-cloud28.x);
            float amber=(1.-smoothstep(.196,.503,sun28.y))*(1.-cloud28.x)*daylight;
            pane*=mix(vec3(1.),vec3(1.259,1.167,1.096),amber);
            pane+=vec3(.112,.066,.029)*amber*(1.-corr)*(.347+.59*pow(sun,11.));
            pane+=vec3(1.,.86,.657)*open92*(.513*pow(sun,80.)+1.837*pow(sun,771.));
            surfaceColor=vec4(pane,1.);
            return;
        }
    }
    // ENVELOPE_END92
    if(waterMode92.x==6. && coord26.x>121.58 && coord26.x<126.48 && coord26.z>28.3 &&
       coord26.z<76.82 && abs(coord26.y-8.93)<.004 && face36.y<-.95 && profile36.x==5.){
        // The head reflects the actual courtyard. Break it only at the
        // joints of the folded steel cassettes, never at material slots.
        vec2 p=coord26.xz;
        vec4 clip=waterVP92*vec4(coord26,1.);
        vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
        vec2 panel=(p-vec2(121.59,28.34))/vec2(1.62,1.46833);
        vec2 fr=abs(fract(panel+.5)-.5);
        float seam=(1.-smoothstep(.001,.004+.196*length(fwidth(panel)),min(fr.x,fr.y)));
        float margin=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
        if(clip.w>.1&&margin>.0){
          vec2 texel=1./vec2(textureSize(waterImage92,0));
          // F717 to F745. The folded sheets soften the reflected blades
          // across the direction of the brush. Integrate the sub-pixel
          // projections without blurring the edges of the cassettes.
          vec2 jitter=vec2(noise56(floor(panel)),noise56(floor(panel)+7.1))-.5;
          vec2 bow=(fract(panel)-.5)*jitter;
          vec2 q=clamp(uv+texel*(.72*jitter+.94*bow),texel*1.61,1.-texel*1.61);
          vec2 dr=texel*vec2(.87,.29);
          vec2 dd=texel*vec2(-.23,.59);
          vec3 center=texture(waterImage92,q).rgb;
          vec3 blur=texture(waterImage92,q+dr).rgb+texture(waterImage92,q-dr).rgb
                    +texture(waterImage92,q+dd).rgb+texture(waterImage92,q-dd).rgb;
          vec3 sample92=center*.384+blur*.154;
          float brush=(noise56(vec2(p.x*21.3,p.y*.711))-.5)*.021;
          sample92*=vec3(.976,.839,.724)*(1.-.28*seam+brush);
          vec3 colour=sample92+vec3(.066,.065,.043)*(1.-.773*cap28.w);
          surfaceColor=vec4(colour,1.);
          return;
        }
    }
    // SITE92_BEGIN
    if(era28.z>=0. && profile26.x==21. && abs(coord26.x-371.594)<4.42 && abs(coord26.z-6.119)<4.44){
        surfaceColor=vec4(waterFlight92(coord26,true,1.),1.);
        return;
    }
    if(era28.z>=0. && coord26.y<.15 && coord26.y>-.151 && abs(face36.y)>.67){
        bool still=profile26.x==42. && abs(coord26.y-.053)<.0006 &&
                   coord26.x>basinWest92.x-.001 && coord26.x<basinEast92.z+.001 &&
                   coord26.z>basinWest92.y-.001 && coord26.z<basinWest92.w+.001;
        bool lake=(profile36.x<=4. || profile36.x==11.) &&
                  ((abs(coord26.x+202.)<73. && abs(coord26.z-11.)<102.) ||
                   (coord26.x> -136. && coord26.x< -70. && abs(coord26.z-101.)<11.));
        if(still||lake){
          float bank=still?1.:bank28(coord26.xz,0.).b;
          if(bank>.59){
            surfaceColor=vec4(waterFlight92(coord26,still,bank),1.);
            return;
          }
        }
    }
    // SITE_END92
    #endif
    surfaceColor=vec4(finish26(dye,coord26,face36,sight,profile36,campus_light26,campus_eye26.w,detailUV),1.);
    #endif
  }
`;

// Use the same procedural fields, footprint and weather on the first
// frame. Keep the full outdoor program out of the critical path.
const arrivalSurface=`// The spawn plaza is in the foreground from the first frame. Keep the stone
// pattern identical when the glass and water finish compiling.
vec3 plaza26(vec3 dye,vec2 coord,vec3 thread,float span,float fade,bool bridge){
    vec2 stone=coord*(bridge?vec2(1.472,2.94):vec2(1.19,2.38));
    float faceTone=hash26(floor(stone+vec2(.5*mod(floor(stone.y),2.),0.)));
    vec3 result=mix(dye,vec3(.825,.805,.739),bridge?.29:.524);
    result+=vec3(.058,.023,-.029)*(faceTone-.5)*fade;
    float mortar=bond26(stone,.007,.5);
    float chip=smoothstep(.12,.32,-thread.r);
    float speckle=.0;
    if(span<.046)speckle=(fbm56(coord.yx*.422)-.5)*(1.-smoothstep(.016,.046,span));
    return result*mortar*(1.0+.236*thread.r+.071*thread.g+.171*speckle-.086*chip);
}
// Keep the original meshes, field maps, cutaway, light and contact shadows
// while the detailed facade/water program links on the driver. No extra pass.
// Keep only the opaque finishes on the shared lighting path. The real
// glass, self-lit materials and the water have their own light response.
vec3 opaque92(vec3 dye,vec3 p,vec3 n,vec4 light,float radius,vec2 uv,float k,vec2 q,float span,vec3 g){
    vec3 side=abs(n);
    bool outside=era28.z>=0.;
    bool ground=side.y>.67 && p.y<1.49;
    vec3 sun=normalize(sun28.xyz);
    vec4 field=ground&&outside?texture(site57,p.xz*vec2(2.5/2048.,2.5/1536.)+.5):vec4(0.);
    vec3 c=dye;
    if(k==1. && p.y>1.35)k=7.;
    // SITE92_BEGIN
    if(k==1. || k==2.){
        float lawn=k==2.?1.:smoothstep(.47,.53,field.r);
        lawn=groveEdge92(p.xz,span,ibLawn92(p,lawn));
        float road=smoothstep(.48,.54,field.g);
        if(entryLanes && p.z>161.53 && p.z<217.7){
            float flank=abs(p.x-166.1);
            if(p.z>192.06)road*=smoothstep(60.,77.,flank);
            else if(flank<43.8)road=0.;
            if(flank<42.6 && p.z>193.9 && p.z<212.3)lawn=smoothstep(42.4,42.6,flank);
        }
        // Match the grass, local stone coordinates and aggregate on the
        // first draw. Refining reflections must not retile a path in use.
        vec3 stone=paver41(q,vec2(.788,.394),vec3(.731,.737,.716),q,span,g,.5);
        vec3 grass=turf92(q,span,g);
        vec3 asphalt=vec3(.275,.283,.289)*(1.+.186*g.r+.103*g.b+.043*(noise56(q*.117)-.5));
        if(span<.095){
            float grit=hash26(floor(q*98.))-.5;
            asphalt+=(.062*grit+.033*(noise56(q*8.)-.5))*(1.-smoothstep(.016,.095,span));
        }

        vec3 paving=mix(stone*vec3(.799,.799,.825),asphalt,road);
    #ifdef DKU_FIRST92
    #else
        if(ground&&outside)paving=ibApron92(paving,p,road,g.r);
    #endif
        c=mix(groveStone92(p.xz,paving),grass,lawn);
        // A white substrate is the source for the track. Even first-draw and
        // mobile clients need the same markings on top of it (frames 423–580, 2625–2874).
        if(ground && outside && abs(p.x-315.894)<49. && abs(p.z+138.43)<87.)
            c=stadium31(c,p.xz,span,g,g.zyx);
    }else if(k==13. || k==16.){
        c=plaza26(dye,q,g,span,1.-smoothstep(.038,.21,span),k==16.);
    }else if(k==18.){
        c=courtJade(uv,g,span);
    }else
    // SITE_END92
    if(k==23. || k==3.){
        c=k==3.&&outside&&avenue92(p)?path92(p.xz,span):paver41(k==23.?uv.yx*.5+vec2(0.,1.5):q,vec2(.759,.375),k==23.&&dye.r<.689?dye:vec3(.702,.715,.712),q,span,g,.5);
        if(k==23.&&outside)c=groveStone92(p.xz,c);
    }else if(k==4. || k==11.){
        // Long limestone courses and deep narrow reveals. Do not add a
        // second brick bond to the individually cut AD fin geometry.
        bool fins=p.x>206.916 && p.x<209.25 && p.z>25.15 && p.z<84.431;
        bool landing=p.x>210.3 && p.x<250.9 && p.z>121.83 && p.z<137.1;
        bool soffit=n.y<-.67 && p.y>3.;
        if(k==4.&&outside){
            c=mix(c,vec3(.827,.809,.766),.538);
            if(fins)c=mix(vec3(.698,.698,.674),c,.25);
        }
        vec2 joint=q*(landing?vec2(.472,1.93):vec2(.633,1.46));
        if(!soffit && !fins && side.y<.6)c*=mix(1.,bond26(joint,.004,.0),.61);
        float grain=(noise56(q*vec2(1.78,4.351))-.5)*(1.-smoothstep(.056,.178,span));
        c*=1.+.038*grain+.054*g.r+.023*g.b;
        if(soffit && outside)c*=.76;
    }else if(k==5. && outside){
        bool powder=p.x< -56.9 && p.x> -113.7 && p.y>18.04 && abs(p.z-7.8)<65.;
        if(powder && dye.r>.488)c=mix(dye,vec3(.882,.863,.813),.861);
        c*=1.+.035*g.g+.023*g.b;
        if(n.y<-.67)c*=.804;
    }else if(k==6. || k==12.){
        c=mix(c,vec3(.772,.52,.296),k==12.?.29:.18)*bond26(q*vec2(.413,2.45),.004,.5)*(1.+.357*g.g+.07*g.r);
    }else if(k==33.){
        c=vec3(.91,.912,.891);
    }else if(k==51. || k==10. || k==53.){
        // Low planting, woody stems and leaf litter are baked together
        // in the east court beds. Keep the pale granite curbs intact.
        float live=k==53.?smoothstep(.008,.046,c.g-max(c.r,c.b)):1.;
        vec2 branch=p.xz+p.y*vec2(.576,.892);
        float fade=1.-smoothstep(.017,.084,span);
        vec3 foliage=field56(branch*.196)-.5;
        float tips=noise56(branch*6.427)-.5;
        float detail=noise56(branch*22.31)-.5;
        float lightness=.902+.174*smoothstep(.034,.508,p.y);
        c*=1.+live*(lightness-1.+.514*foliage.r+.349*foliage.g+.449*tips+.532*fade*detail);
        if(era28.y==3.)c=mix(c,dot(c,vec3(.271,.677,.052))*vec3(1.211,1.008,.643),live*.578);
        if(era28.y==2.)c*=mix(vec3(1.),vec3(.977,.995,.929),live);
    }else c*=1.+.144*g.r+.068*g.g;
    #ifdef DKU_FIRST92
    #else
    if(outside && ground)c=quadWalk92(p,span,c);
    #endif
    float exposure=1.;
    c*=mix(vec3(.75,.815,.886),vec3(1.052,1.03,.992),.5+.49*dot(n,sun));
    if(ground && k!=12. && k!=14.){
        float projected=max(0.,texture(relief57,p.xz*vec2(3./2560.,3./1920.)+.5).a*2.-1.004);
        float shadow=projected*(1.-smoothstep(.18,1.22,p.y))*.86;
        if(slope92.w<.025 && era28.z==0. && span<.19)shadow=mix(shade28(p,sun),shadow,.204);
        // Filter the field as soon as it arrives, including while glass
        // is still linking. Decoding before interpolation keeps thin posts
        // and canopy densities distinct from opaque building heights.
        if(outside && slope92.w>.01){
            float cast92=projected92(p,.29);
            shadow=mix(shadow,max(cast92,field.b*.15),slope92.w);
        }
        shadow*=1.-.747*cloud28.x;
        exposure=1.-shadow;
        c*=mix(vec3(1.),vec3(.376,.458,.594),shadow*(1.-.84*light.w));
        if(outside)c*=1.-field.b*(1.-smoothstep(.16,.79,p.y))*vec3(.389,.343,.309);
    }
    #ifdef DKU_FIRST92
    #else
    if(outside && !ground && k!=12. && k!=8. && slope92.w>.001){
        // Offset the receiver towards the light-facing surface by less
        // than a texel. At grazing incidence the height-only bias left
        // a diagonal pattern across the flat cheeks between windows.
        float align92=max(.0,dot(n,sun));
        vec3 offset92=n*(.182*float(align92>.014)*(1.-smoothstep(.57,.883,align92)));
        float exposure92=projected92(p+offset92,.323)*slope92.w*(1.-.81*cloud28.x);
        exposure=1.-exposure92;
        c*=mix(vec3(1.),vec3(.57,.642,.759),exposure92);
    }
    #endif
    if(side.y<.6 && k!=12.)c*=.774+.226*smoothstep(.0,1.62,p.y);
    if(outside && side.y<.67 && k!=10.)c*=mix(vec3(.843,.917,.99),vec3(1.179,1.101,.988),abs(dot(n,sun)));
    c=mix(c,vec3(.72,.794,.861),.041*smoothstep(78.,248.,depthJade))*light.rgb;
    if(outside){
        float low92=(1.-smoothstep(.31,.541,sun.y))*(1.-light.w)*(1.-cloud28.x);
        c*=mix(vec3(1.),mix(vec3(.787,.916,1.106),vec3(1.124,1.059,.943),exposure),low92);
        c=mist28(c*(1.-.152*cloud28.x),depthJade);
    }
    #ifdef DKU_FIRST92
    if(outside)c*=mix(vec3(.893,.936,.989),vec3(1.035,1.008,.97),max(.0,dot(n,sun))*exposure);
    c=tone36(c);
    #else
    c=material36(c,p,n,q,k,span,ground?cloud28.z:0.,exposure);
    if(outside)c=cladding92(c,p,n,k,span);
    #endif
    if(radius>0. && ground && outside && light.w<.5)c*=mix(vec3(1.),vec3(.374,.488,.647),.8*runner28(p,sun)*(1.-.89*cloud28.x));
    return c;
}
vec3 finish26(vec3 dye,vec3 p,vec3 n,vec3 sight,vec4 profile,vec4 light,float radius,vec2 uv){
    float k=profile.x;
    float edge=0.;
    if(radius>0. && k!=12. && p.y>.135 && sight.z>-.035){
        vec2 l=sight.xy*vec2(1.,.875)/radius;
        float d=dot(l,l);
        if(d<1.)discard;
        edge=1.-smoothstep(1.,1.15,d);
    }
    vec3 side=abs(n);
    vec2 q=side.y>.675?p.xz:(side.x>side.z?p.zy:p.xy);
    float span=max(length(dFdx(q)),length(dFdy(q)));
    vec3 g=vec3(0.);
    if(span<.101)g=(field56(q/4.7)-.5)*(1.-smoothstep(.071,.101,span));
    bool outside=era28.z>=0.;
    bool ground=side.y>.67 && p.y<1.49;
    vec3 c=dye;
    vec3 lightwell=vec3(-1.);
    #ifdef DKU_FIRST92
    #else
    // ENVELOPE92_BEGIN
    if(outside && k==5. && abs(p.x+149.177)<7.97)lightwell=lightwell92(p,side,light.w);
    // ENVELOPE_END92
    #endif
    if(outside && (k==21. || (ground && p.y<.148 && (k<=4. || k==11.) && bank28(p.xz,0.).b>.59))){
        float fres=1.-abs(normalize(p-eye28.xyz).y);
        vec3 water=mix(vec3(.135,.31,.351),rim28.rgb,.23+.52*fres*fres)+.051*g.g;
        c=mist28(water*light.rgb,depthJade);
    }else if(k==8.){
        vec3 lamp=mix(c,vec3(1.,.84,.49),.47+.25*light.w);
        if(outside)lamp=mix(vec3(.625,.614,.538),lamp,.14+.86*light.w);
        c=tone36(lamp);
    // ENVELOPE92_BEGIN
    }else if(lightwell.r>=.0){
        c=lightwell;
    #ifdef DKU_FIRST92
    #else
    }else if(k==5. && outside && p.x>121.58 && p.x<126.48 && p.z>28.3 && p.z<76.82 &&
             abs(p.y-8.93)<.004 && n.y<-.95){
        c=libraryCeiling92(p,n,span);
    #endif
    }else if(k==9. && outside){
    #ifdef DKU_FIRST92
        vec3 v=normalize(p-eye28.xyz);
        vec3 ray=reflect(v,n);
        float sky=smoothstep(-.061,.243,ray.y);
        vec3 image=mix(vec3(.147,.183,.198),mix(rim28.rgb,cap28.rgb,smoothstep(.06,.68,ray.y)),sky);
        float facing=clamp(abs(dot(n,v)),0.,1.);
        c=mix(vec3(.066,.117,.168)*(1.-.84*cap28.w),image,.713-.41*facing);
        c=mist28(c,depthJade);
    #else
        c=facade92(dye,p,n,span);
    #endif
        c=mix(c,vec3(.092,.273,.314),edge*.79);
    // ENVELOPE_END92
    }else{
        c=opaque92(dye,p,n,light,radius,uv,k,q,span,g);
        c=mix(c,vec3(.092,.273,.314),edge*.79);
    }
    return c;
}
`;
// Reuse the common GLSL declarations and helpers. Only the general outdoor
// program needs a cheaper finish. Sports glass has a separate fragment path.
const finishStart=shared.indexOf('vec3 finish26(');
const arrivalProgram=finishStart<0?fragmentShader:
  fragmentShader.replace(shared,()=>shared.slice(0,finishStart)+arrivalSurface);

const firstShader=entryShader(arrivalProgram,false,true);
const siteShader=entryShader(arrivalProgram,false,false,'SITE');
const envelopeShader=entryShader(arrivalProgram,false,false,'ENVELOPE');
// 22 is the non-ground skyline batch. 38, 44 and 55 carry both
// opaque frames and blue glazing via prop36. Keep them together.
function calibratedShader(kind){
  return kind===9||kind===22||kind===38||kind===44||kind===55?envelopeShader:siteShader;
}
const sportShader=entryShader(fragmentShader,true);

// Share the same RawShaderMaterial program key with all entry surfaces.
// Keep the warm-up reference alive until the real scene owns the program.
export function primeArrival(renderer,camera,world,sky){
  const mat=new T.RawShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,toneMapped:false,vertexShader,fragmentShader:firstShader});
  const proxy=new T.Mesh(new T.BufferGeometry(),mat);
  const ready=Promise.all([renderer.compileAsync(sky,camera,world),renderer.compileAsync(proxy,camera,world)]);
  ready.catch(()=>{}); // the normal scene compile handles unavailable programs
  return ()=>ready.catch(()=>{}).finally(()=>{proxy.geometry.dispose();mat.dispose();});
}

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

export async function surfaces(world,asset,data,renderer,outdoor,mobile=()=>false){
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
  const basin=data.flightSurvey?.basin||[142.5,-10.24,172.24,-2.79];
  const basinWest92={value:new T.Vector4().fromArray(basin)};
  const basinEast92={value:new T.Vector4().fromArray(data.flightSurvey?.eastBasin||basin)};
  const reflection={basinWest92,basinEast92,waterImage92:{value:null},waterVP92:{value:new T.Matrix4()},waterMode92:{value:new T.Vector2()}};
  const probes={value:new Int32Array([13,16,5,6])},entryLanes={value:false};
  const query=new URLSearchParams(location.search);
  const parallel=renderer.extensions.has('KHR_parallel_shader_compile');
  const safe=query.get('safe')==='1';
  let ready=false,enhanced=false,pin=null;
  const companions=[];
  // KHR linking only. The complete material set is published in one
  // frame after both programs report LINK_STATUS. Keep both proxies
  // alive for switches between quality presets and return visits.
  async function enrich(camera){
    if(closed||safe||!parallel||ready||companions.length)return false;
    const gl=renderer.getContext();
    if(gl.isContextLost())return false;
    const programs=[siteShader,envelopeShader].map(fragmentShader=>{
      const mat=new T.RawShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,
          toneMapped:false,vertexShader,fragmentShader});
      const mesh=new T.Mesh(new T.BufferGeometry(),mat);
      companions.push(mesh);
      return renderer.compileAsync(mesh,camera,world);
    });
    await Promise.all(programs);
    if(closed||gl.isContextLost())return false;
    enhanced=companions.every(mesh=>{
      const program=renderer.properties.get(mesh.material).currentProgram?.program;
      return !!program&&!!gl.getProgramParameter(program,gl.LINK_STATUS);
    });
    return enhanced;
  }
  let closed=false;
  async function primeMaps(){
    for(const map of [site,relief]){
      if(closed||renderer.getContext().isContextLost())return;
      renderer.initTexture(map);
      await new Promise(resolve=>setTimeout(resolve,0));
    }
  }
  // Compile one proxy for the shared program across all palette rows.
  // Never query a pending program during a visible draw. Retain the proxy
  // until disposal so Three.js cannot release its program between frames.
  async function refine(camera){
    if(closed||safe||!parallel||ready||pin)return false;
    const gl=renderer.getContext();
    if(gl.isContextLost())return false;
    const mat=material(['CampusDetail',0,0,0,0,1,1,1],true);
    pin=new T.Mesh(new T.BufferGeometry(),mat);
    await renderer.compileAsync(pin,camera,world);
    if(closed||gl.isContextLost())return false;
    const program=renderer.properties.get(mat).currentProgram?.program;
    ready=!!program&&!!gl.getProgramParameter(program,gl.LINK_STATUS);
    return ready;
  }
  function selectInstances(renderer,scene,camera,geometry,object){
    if((ready||enhanced)&&!this.defines.SPORTS_WINDOW){
      // Re-enter the light shader even after a high-detail visit.
      const program=mobile()?firstShader:ready?fragmentShader:calibratedShader(this.uniforms.profile26.value.x);
      if(this.fragmentShader!==program){
        this.fragmentShader=program;
        this.needsUpdate=true;
      }
    }
    const flag=this.uniforms.instanced26, instanced=!!object.isInstancedMesh;
    if(flag.value!==instanced){
      flag.value=instanced;
      this.uniformsNeedUpdate=true;
    }
  }
  function material(row,prime=false){
    const sports=row[0].startsWith('SC | pane ')||row[0]==='SC | blue spandrel';
    const detail=prime||(ready&&!mobile())||(sports&&!safe);
    const mat=new T.RawShaderMaterial({name:row[0],glslVersion:T.GLSL3,side:T.DoubleSide,toneMapped:false,vertexShader,fragmentShader:detail?(sports?sportShader:fragmentShader):enhanced&&!mobile()?calibratedShader(row[1]):firstShader,
      uniforms:{
        instanced26:{value:false},probeCounts28:probes,octaves56:{value:4},entryLanes,
        ...outdoor,...reflection,site57:{value:site},relief57:{value:relief},
        campus_eye26:eye,campus_light26:light,
        profile26:{value:new T.Vector4().fromArray(row,1)},pigment26:{value:new T.Vector3().fromArray(row,5)}
      }
    });
    if(sports){
      const glass=row[0]!=='SC | blue spandrel';
      if(detail)mat.defines.SPORTS_WINDOW=1;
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
    closed=true;
    if(pin){pin.geometry.dispose();pin.material.dispose();}
    for(const companion of companions){companion.geometry.dispose();companion.material.dispose();}
    for(const map of [site,relief]){map.dispose();map.image.close();}
    for(const src of materials.keys())src.dispose();
  }
  return {update,reflection,furnishing,primeMaps,enrich,get enhanced(){return enhanced||ready;},get legacyReady(){return ready;},refine,dispose,eye,light,entryLanes,relief57:{value:relief},relief:n=>material(["Relief",n,0,0,0,1,1,1]),block:()=>material(["Distant",22,0,0,0,1,1,1]),basin:()=>material(['Fountain basin',21,0,0,0,.2,.3,.4])};
}
