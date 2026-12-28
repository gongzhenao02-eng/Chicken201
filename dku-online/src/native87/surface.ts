import {surfaceSource93} from './starry93.mjs';
import {waterCuts,boundary} from './waterways.mjs';
import {poolCut,sluiceDrop} from './ib-pools.mjs';
import {shadows92} from './daylight.mjs';
import {entryShader} from './compile86.mjs';
import {depthSurface} from './depth105.mjs';
import {reflectBindings} from './warm105.mjs';
import {arrivalPrograms,palettePrograms,pavingPrograms} from './palette105.mjs';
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
    if(profile26.x==24. && profile26.w<0. && position.y>.5)p.y-=${sluiceDrop};
    coord26=(modelMatrix*p).xyz;
    // fwPath310 crosses the continuous IB paving at an angle. Feather
    // the raised lip into the plaza, keeping it above the 4 mm ground.
    if(profile26.x==23. && coord26.y>=0. && coord26.y<.06){
      vec2 d=abs(coord26.xz-vec2(-148.3,78.5));
      float ramp=smoothstep(3.1,4.95,d.x)+smoothstep(7.,11.,d.y);
      coord26.y=mix(.005+.064*coord26.y,coord26.y,min(1.,ramp));
    }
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
  uniform bool entryLanes,border94;
  uniform vec4 profile26,campus_eye26,campus_light26;
  uniform vec3 pigment26;
  in vec2 base26,detail26;
  in vec3 coord26,face26,sight26,relative36;
  in float depthJade;
  layout(location=0) out vec4 surfaceColor;
  ${shadows92}
  ${shared}
  ${surfaceSource93}
  ${waterCuts}
  // IMG_5015, 5031, 5040. Keep the stone grain in metres on both the
  // tread and the vertical return. Suppress subpixel inclusions in the distance.
  float graniteGrain(vec2 plane,float px,float slab){
    if(px>=.047)return 0.;
    vec2 bed=plane+slab*3.8;
    float quartz=noise56(bed*82.);
    float grit=(.19*(quartz-.5)+.115*(smoothstep(.75,.92,quartz)-smoothstep(.75,.92,1.-quartz)))
                *(1.-smoothstep(.004,.019,px));
    return grit+(noise56(bed*vec2(7.,12.))-.5)*.074*(1.-smoothstep(.02,.047,px));
  }
  // IMG_5014: the side of the bridge is segmented stone over a dark beam.
  // Never pass the new solid surfaces through the old water coverage mask.
  void ibStone(inout vec3 c,vec3 p,vec3 n){
    vec2 face=abs(n.y)>.65?p.xz:abs(n.x)>.65?p.zy:p.xy;
    float px=max(.0005,length(fwidth(face)));
    bool deck=abs(p.y-.004)<.001 && abs(n.y)>.95;
    if(deck){
      vec2 local=vec2(p.x+148.4,p.z-93.);
      // The twin inlays stop on the plaza. IMG_5015 shows crosswise
      // running bond at the bridge end, with plain border stones.
      float margin=3.8-abs(local.x);
      vec3 grain=field56(face*.29)-.5;
      vec3 stone=vec3(.637,.651,.656);
      bool border=margin<.35;
      c=paver41(border?vec2(local.y,margin):local,border?vec2(1.1,.35):vec2(.824,.4125),
                border?stone*.942:stone,face,px,grain,border?0.:.5);
      c*=.81+.19*smoothstep(.08,.38,margin);
      c*=.83+.17*smoothstep(0.,.17,16.5-local.y);
      // A narrow hardware shadow grounds the raised rail on the deck.
      float shadow=abs(margin-.31*abs(sun28.x)/max(.35,sun28.y));
      if(local.x*sun28.x>0.)c*=1.-.21*(1.-smoothstep(.026,.048+px,shadow))*(1.-cloud28.x);
    }else if(p.y<-.49 && n.y>.8){
      // Irregular chips on the exposed pebble beds beside the wet plinth.
      float stone=noise56(face*vec2(11.,15.));
      float aggregate=smoothstep(.25,.54,stone)-.52;
      c*=1.+(.63*aggregate+.27*(noise56(face*32.)-.5))*(1.-smoothstep(.011,.076,px));
    }else{
      c*=1.+graniteGrain(face,px,0.);
      if(p.y<-.156)c*=.68+.32*smoothstep(-.59,-.16,p.y);
      if(abs(n.y)<.3 && p.y<.01){
        float wet=1.-smoothstep(-.59,-.51,p.y+.048*noise56(face*5.));
        c*=1.-.36*wet;
      }
    }
  }
  // IMG_5056 / 5091. Pores along the saw cuts stay dark longer.
  // Bind the drying front to the actual joints, with independent mineral
  // inclusions inside each flag and broader patches shared across courses.
  float flagPatina(vec2 grid,vec2 pitch,float px){
    if(px>.095)return 1.;
    vec2 uv=grid/pitch;
    vec2 rim=(.5-abs(fract(uv)-.5))*pitch;
    float edge=min(rim.x,rim.y);
    float id=hash56(floor(uv)+19.4);
    vec2 bed=grid+id*vec2(3.75,8.45);
    float fine=1.-smoothstep(.004,.022,px);
    float silt=noise56(grid*vec2(1.17,1.61))-.5;
    float pattern=noise56(bed*vec2(5.1,8.6))-.5;
    float chips=(noise56(bed*31.2)-.5)*fine;
    float front=edge+.125*pattern+.058*chips+.092*(id-.5)+.107*silt;
    float chalk=smoothstep(.064,.104+px,front);
    float trace=1.-smoothstep(.002,.014+px,abs(front-.061));
    float joint=1.-smoothstep(.001,.039+px,edge);
    float patina=.142*(chalk-.44)-.063*trace-.071*joint+.084*silt+.125*chips;
    return 1.+(1.-smoothstep(.025,.095,px))*patina;
  }
  // Extend the same surveyed joints to the mobile/first-draw material.
  // Orient each bond in path space. Don't cross grass, handrails or risers.
  void surveyedFlags(inout vec3 dye,inout vec4 profile,vec3 p){
    // prop36 converts relief 24 and 28 to generic finishes. Select the
    // original surface here so we can also tile the raised detail meshes.
    float k=profile26.x;
    if(p.y<0. || p.y>.556 || (profile.x==28. && k!=28.))return;
    bool flags=k==1. || k==3. || k==11. || k==23. || k==42.;
    bool bicycleBay=k==1. && abs(p.x+322.14)<4.95 && p.z> -146.48 && p.z< -145.79;
    bool grove=k==28. && abs(p.x+237.)<1.48 && p.z>100. && p.z<157.13 && p.y<.093;
    // bridge69.rise. The sloping S148 flags sit 16 mm above the apron.
    // Use the same bond on both surfaces as the fine survey streams in.
    bool bridge=false;
    float edge=1.;
    if((k==42. || k==24.) && p.x> -238.27 && p.x< -158.84 && p.z> -40.25 && p.z< -21.02){
      bool spine=p.z< -26.482 && abs(p.x+211.4525)<1.5845;
      float slope=spine?(p.z+40.25)/13.768:p.x< -214.70?(p.x+226.9)/12.2:(-173.7-p.x)/12.2;
      float height=mix(spine?.066:.042,.534,clamp(slope,0.,1.));
      bridge=(spine || p.z>= -26.482) && abs(p.y-height-(k==24.?.015:0.))<.0025;
    }
    if(!grove && !bridge && (!flags || p.y>.136))return;
    vec2 grid=p.xz,pitch=vec2(.81,.375);
    float stagger=.5;
    vec3 stone=vec3(.672,.674,.655);
    if(grove || (abs(p.x+237.)<1.48 && p.z>100. && p.z<157.13)){
      // IMG_5129. Small setts with a straight soldier course along each verge.
      grid+=vec2(237.,-100.);
      edge=1.48-abs(grid.x);
      pitch=vec2(.154,.126);
      if(edge<.127){
        grid=vec2(grid.y,edge);
        pitch=vec2(.302,.127);
        stagger=0.;
      }
      stone=vec3(.615,.607,.58);
    }else if(bicycleBay){
      // IMG_5115. Follow the five hoop bases on the north facade (survey37).
      grid+=vec2(322.14,145.25);
      edge=abs(p.z+145.79);
      pitch=vec2(.183,.103);
      stone=vec3(.576,.532,.469);
    }else if(bridge){
      // IMG_5056. Long rows and irregularly faded centres on the exposed flags.
      bool spine=p.z< -26.482;
      grid+=vec2(211.45,24.82);
      if(spine)grid=grid.yx;
      edge=spine?1.585-abs(p.x+211.4525):min(p.z+26.482,(p.x< -212.08?-21.021:-21.614)-p.z);
      pitch=vec2(.868,.32925);
      if(!spine)grid=p.xz+vec2(185.89,25.974);
      if(spine){
        grid=vec2(p.z+40.19,p.x+211.45);
        pitch=vec2(.796,.355);
      }else if(p.x< -214.70){
        grid=p.xz+vec2(226.864,26.096);
        pitch=vec2(.865,.34);
      }
      stagger=0.;
      stone=vec3(.581,.58,.562)*flagPatina(grid,pitch,length(fwidth(p.xz)));
    }else if(p.x> -152.2 && p.x< -143.18 && p.z>35. && p.z<55.625){
      // IMG_5019–5022. Continue the paired pale inlays past the seating.
      float x=abs(p.x+148.3);
      float band=abs(abs(x-2.31)-.33);
      float aa=min(max(fwidth(p.x),.001),.18);
      float line=1.-smoothstep(.057-aa*.5,.063+aa*.5,band);
      grid=vec2(108.365-p.z,p.x+148.465);
      pitch=vec2(1.,.33);
      stagger=0.;
      stone=mix(vec3(.638,.648,.649),vec3(.816,.805,.755),line);
    }else if(k==23. && p.x>35. && p.x<270. && p.z< -55. && dye.r>.688){
      // Lateral UV uses the measured heading of each path, even on the bends.
      grid=detail26.yx*.5+vec2(0.,1.5);
      pitch=vec2(.612,.3);
      edge=abs(grid.y-1.35);
      stone=mix(vec3(.566,.582,.59),vec3(.702,.713,.7),smoothstep(.125,.148,edge));
      edge=1.;
    }else return;
    if(k==1. && !bicycleBay){
      vec2 zone=texture(site57,p.xz*vec2(2.5/2048.,2.5/1536.)+.5).rg;
      if(zone.r>.51 || zone.g>.54)return;
    }
    if(!bridge && k!=23. && bank28(p.xz,0.).b>.59)return;
    float px=length(fwidth(p.xz));
    vec3 grain=field56(p.xz*.31)-.5;
    dye=paver41(grid,pitch,stone,p.xz,px,grain,stagger);
    dye*=.84+.16*smoothstep(.0,.29,edge);
    profile.x=28.;
  }

  // IMG 5062, 5089 and 5091. Follow both survey overlays and the lower
  // resolution slabs. Keep the lateral treads free of crossing dark bands.
  void northPaving(inout vec3 dye,inout vec4 profile,vec3 p){
    if(p.x< -223.65 || p.x> -198.52 || p.z< -86.25 || p.z> -40.25)return;
    float k=profile26.x;
    if(p.z> -43.16){
      // The last 2.9 metres are Terrace in shore.bin, not the apron mesh.
      // Keep joints in the same phase all the way down the splayed ramp.
      if(k==31. && abs(p.x+211.45)<1.274 && p.y>.05 && p.y<.219){
        vec2 grid=p.zx+vec2(40.19,211.45);
        dye=paver41(grid,vec2(.796,.355),vec3(.59,.587,.556),p.xz,
                    length(fwidth(p.xz)),field56(p.xz*.287)-.5,0.);
        dye*=flagPatina(grid,vec2(.796,.355),length(fwidth(p.xz)));
        profile.x=28.;
      }
      return;
    }
    if(k!=28. && k!=31. && k!=24.)return;
    vec2 a=p.xz+vec2(211.45,50.875);
    float x=abs(a.x),px=length(fwidth(a));
    vec3 grain=field56(a*.24)-.5;
    if(p.z< -63.69){
      if(x>1.582 || p.y<.003 || p.y>.222)return;
      vec2 uv=p.zx+vec2(86.213,211.45);
      vec2 pitch=vec2(.881,.441);
      float wear=noise56(a*vec2(1.35,.73)+.18*grain.g);
      vec3 grey=mix(vec3(.623,.617,.596),vec3(.458,.454,.428),smoothstep(.55,.78,wear));
      dye=paver41(uv,pitch,grey,p.xz,px,grain,0.);
      dye*=.78+.22*smoothstep(.0,.3,1.58-x);
    }else{
      if(p.y<.211 || p.y>.452)return;
      if(x>2.88 && x<4.15 && abs(a.y)<2.268){
        dye*=1.+graniteGrain(p.xz,px,0.);
        profile.x=28.;
        return;
      }
      if(k==24. && abs(p.y-.448)>.002)return;
      float aa=clamp(px,.002,.062);
      float gap=min(abs(abs(a.y)-3.227),abs(abs(a.y)-5.219));
      float band=1.-smoothstep(.159,.18+aa,gap);
      vec3 stone=mix(vec3(.674,.673,.645),vec3(.432,.436,.422),band);
      dye=paver41(a,vec2(.743,1.011),stone,p.xz,px,grain,0.);
    }
    profile.x=28.;
  }
  // End grain and wear are evaluated in the long direction of each board.
  // Keep the surveyed planks, cracks, nail heads and leaf litter visible.
  vec3 boardWear(vec3 c,vec3 p,float k){
    if(p.y<.066 || p.y>1.25 || depthJade>38.)return c;
    bool dock=k==25. && p.z> -86.27 && p.z< -79.1 && p.y<.095;
    bool brook=k==26. && p.x< -292. && p.z>8. && p.z<212.;
    if(!dock && !brook)return c;
    vec2 v=p.xz;
    if(brook){
      v+=vec2(327.46,-98.33);
      v=mat2(.98181,.18985,-.18985,.98181)*v;
      if(abs(v.y)<1.09)v=v.yx;
    }else v=v.yx;
    float px=length(fwidth(v));
    float fade=1.-smoothstep(.012,.062,px);
    float split=noise56(v*vec2(3.,69.)+.13*noise56(v*4.))-.5;
    float streak=noise56(v*vec2(1.1,16.))-.5;
    float bleach=smoothstep(.07,.41,.53*split+streak+.32*(noise56(v*.82)-.5))*fade;
    // Worn fibres turn silver. Break up streaks along the board length
    // and leave the recessed joints dark, even in direct sun.
    float fibre=noise56(v*vec2(2.7,124.)+vec2(0.,split))-.5;
    float worn=bleach*(.65+.61*fibre+.57*streak);
    float dry=(1.-.71*cloud28.z)*(1.-.78*cap28.w);
    c*=1.+fade*(.204*split+.128*streak+.137*fibre);
    c=mix(c,vec3(.658,.602,.534),clamp(worn*dry*.48,0.,.54));
    if(dock && fade>.01){
      // Use the same plank cuts as the quay mesh. Two countersunk heads
      // sit across the width of each board, close to the outside bearer.
      bool west=p.x< -217.;
      float start=west?-267.40:-183.05;
      float pitch=west?29.70/175.:30.90/182.;
      float end=west?-79.24:-79.96;
      vec2 d=vec2(abs((fract((p.x-start)/pitch)-.5)*pitch)-.042,p.z-end+.103);
      float r=length(d);
      float aa=min(.022,.414*px);
      float socket=1.-smoothstep(.012-aa,.012+aa,r);
      float head=1.-smoothstep(.007-aa,.007+aa,r);
      c*=1.-.73*socket*fade;
      c=mix(c,vec3(.536,.512,.456)*dry,head*fade);
    }
    return c;
  }

  // Weathering is in world metres, applied once over existing joints. The
  // colour variation spans several stones. Cut off fine grains at distance.
  vec3 pathFinish(vec3 c,vec3 p,float kind){
    if(p.y<0. || p.y>.72 || depthJade>45.)return c;
    if(kind==50. && p.x< -243. && p.x> -278. && p.z> -176.14 && p.z< -156.75 &&
       p.y>.075 && p.y<.080){
      // Only the asphalt sheet and spur. Avoid touching paint, tyres and curbs.
      float px=length(fwidth(p.xz));
      float wear=abs(abs(abs(p.z+167.57)-1.39)-.72);
      float fleck=hash56(floor(p.xz*88.))-.5;
      float stain=field56(p.xz*.3).g-.5;
      return c*(1.+(1.-smoothstep(.03,.12,px))*(.19*stain-.09*(1.-smoothstep(.07,.34,wear)))
                  +.34*fleck*(1.-smoothstep(.006,.043,px)));
    }
    bool timber=kind==6. || kind==12. || kind==19.;
    bool slab=kind==3. || kind==4. || kind==11. || kind==13. || kind==16. ||
              kind==23. || kind==28. || kind==31. || kind==39. || kind==42. || kind==56.;
    if(!slab && !timber && kind!=1.)return c;
    float px=length(fwidth(p.xz));
    if(px>.115)return c;
    float asphalt=0.;
    if(kind==1.){
      vec2 mask=texture(site57,p.xz*vec2(2.5/2048.,2.5/1536.)+.5).rg;
      if(mask.r>.46 || (abs(p.x-315.894)<49. && abs(p.z+138.43)<87.))return c;
      asphalt=smoothstep(.48,.56,mask.g);
    }
    if(kind<=4. || kind==11.){
      if(p.y<.148 && bank28(p.xz,0.).b>.47)return c;
    }
    float close=1.-smoothstep(.036,.115,px);
    float fine=1.-smoothstep(.005,.029,px);
    vec2 q=p.xz;
    vec3 fleck=field56(q*.163)-.5;
    float stain=smoothstep(.065,.37,fleck.r+.25*fleck.b);
    float grit=hash56(floor(q*93.))-.5;
    if(timber){
      // The board ends and grooves already belong to the source decking.
      return c*(1.+close*(.103*fleck.g-.07*stain)+.093*fine*grit);
    }
    float pits=smoothstep(.33,.49,grit)-.14;
    float dust=close*(.066*fleck.b-(.061+.182*cloud28.z)*stain);
    float aggregate=fine*(.087*grit-.073*pits+asphalt*(.203*grit+.129*pits));
    return c*(vec3(1.+dust+aggregate)+vec3(.031,.008,-.024)*fleck.g*close);
  }
  // IMG_5020–21. One stone-filled lid spans three courses. Keep the
  // through joints under the inset, with a recessed rim and lifting eyes.
  vec3 plazaDetail(vec3 c,vec2 p,float px){
    if(px>.095 || abs(p.y-76.865)>3.8)return c;
    vec2 q=p-vec2(-146.98,76.865);
    float fade=1.-smoothstep(.027,.095,px);
    if(max(abs(q.x),abs(q.y))<.62){
      float aa=clamp(.43*px,.001,.038);
      vec2 box=abs(q)-vec2(.495,.5);
      float d=max(box.x,box.y);
      float groove=1.-smoothstep(.016-aa,.016+aa,abs(d));
      float steel=1.-smoothstep(.006-aa,.006+aa,abs(d+.005));
      float light=box.x>box.y?sign(q.x):sign(q.y);
      vec2 slot=abs(q)-vec2(.366,.45);
      float plate=max(abs(slot.x)-.047,abs(slot.y)-.024);
      float key=length(vec2(max(0.,abs(slot.x)-.018),slot.y));
      vec3 lid=c*(1.-.088*(1.-smoothstep(-.046,.0,d)));
      lid=mix(lid,vec3(.173,.174,.162),groove);
      lid=mix(lid,vec3(.55,.551,.535)+.13*light,steel);
      lid=mix(lid,vec3(.388,.389,.368),1.-smoothstep(-aa,aa,plate));
      lid*=.29+.71*smoothstep(.009-aa,.009+aa,key);
      return mix(c,lid,fade);
    }
    // A low spot beside the hedge dries at the edges first. Leave just
    // mineral staining on dry days and deepen the wet patch in rain.
    vec2 a=(p-vec2(-149.35,76.08))*vec2(.72,1.02);
    float water=cloud28.z;
    float depth=length(a)+.45*(noise56(p*2.73)-.5)+.16*(noise56(p*9.75)-.5);
    float stain=1.-smoothstep(.56,.74+px,depth-.35*water);
    return c*(1.-fade*stain*(.107+.314*water));
  }
  // World-aligned joints on the approach continue through the thin ramps.
  // Restrict the treatment to original slab tops: keep rail feet, anti-slip
  // inserts, lamps and the rubber mats at their own finish and elevation.
  void entryPaving(inout vec3 dye,inout vec4 profile,vec3 p){
    float k=profile26.x;
    if(p.y<0. || p.y>.695 || p.x> -50. || p.x< -205. || p.z< -33. || p.z>167.)return;
    vec2 uv=p.xz,pitch=vec2(.813,.32);
    float shift=.5,edge=1.,wear=0.;
    vec3 stone=vec3(.614,.621,.622);
    float px=length(fwidth(p.xz));
    if(k==38. && p.x> -82. && p.x< -53. && p.z<81. && p.y>.032){
      bool east=p.z< -8.8;
      bool south=p.z>71.1;
      if(!east && !south)return;
      float along=east?p.x+59.16:p.z-75.36;
      float across=east?p.z+21.892:p.x+73.226;
      bool ramp=east?p.z< -26.55:p.x< -79.605;
      if(ramp){
        float run=east?along:p.z-74.5;
        float h=east?.64-.60*run/5.6:.64-.593*run/6.25;
        if(run<0. || abs(p.y-h)>.0016 || dye.r<.46)return;
        uv=east?vec2(p.z+31.79,run):vec2(p.x+81.394,run);
        pitch=east?vec2(.87333,.35):vec2(.894,.3125);
        edge=east?min(uv.x,5.24-uv.x):min(uv.x,1.788-uv.x);
        stone=east?vec3(.604,.607,.592):vec3(.71,.699,.658);
      }else if(along>.001){
        // IMG_4960, 4963. Two cuts along the run of each deep east step.
        float going=east?1.4:.70;
        float h=.491-.15*floor(along/going);
        if(abs(p.y-h)>.0017 || abs(across)>4.69 || dye.r<.48)return;
        uv=vec2(across,along);
        pitch=vec2(east?.615:1.23,going*.5);
        shift=0.;
        stone=east?vec3(.617,.619,.608):vec3(.759,.735,.681);
        edge=mod(along,going)+.014;
        wear=east?.42:.24;
      }else{
        if(abs(p.y-.64)>.001 || dye.r<.58)return;
        uv=east?vec2(p.z+20.90023+.745,p.x+59.5):vec2(p.x+78.83,p.z-75.36);
        pitch=east?vec2(.745,.35):vec2(1.04,.35);
        stone=east?vec3(.642,.646,.637):vec3(.738,.719,.678);
        shift=0.;
      }
    }else if(k==26. && p.x> -155.51 && p.x< -131.7 && p.z>149.38 && p.z<157.47){
      if(p.z<154.77){
        // IMG_4979. Half-lap bond stops at the dark entrance mat.
        if(abs(p.y-.6725)>.0021)return;
        uv=vec2(p.x+149.547,p.z-154.77);
        pitch=vec2(.798,.269);
        edge=154.77-p.z;
        wear=.55;
      }else{
        float d=p.z-154.77;
        if(abs(p.y-(.574-.106*floor(d/.45)))>.0016)return;
        uv=vec2(p.x+149.547,d);
        pitch=vec2(1.272,.45);
        shift=0.;
        edge=mod(d,.45)+.008;
        wear=.46;
        stone=vec3(.565,.569,.562);
      }
    }else if(k==28. && p.y>.05 && dye.r>.49 && p.z>114. && p.z<147. &&
             !(p.x> -203.126 && p.x< -199.349 && p.z>119.874 && p.z<137.626)){
      bool east=abs(p.x+59.93)<1.191 && p.z>115.37 && p.z<124.376;
      bool west=p.x> -203.126 && p.x< -201.124 && p.z>137.624 && p.z<146.626;
      if(west || (east && p.z>=119.375)){
        float d=west?p.z-137.625:p.z-119.375;
        if(abs(p.y-(.575-.52*d/(west?9.:5.)))>.002)return;
        uv=vec2(d,p.x+(west?203.125:61.121));
        pitch=west?vec2(.6,.25):vec2(.5,.26467);
        shift=0.;
        edge=west?min(uv.y,2.-uv.y):min(uv.y,2.382-uv.y);
      }else if(east && p.z>=116.875){
        if(abs(p.y-.575)>.001)return;
        uv=p.xz+vec2(61.121,-116.875);
        pitch=vec2(.794,.3125);
      }else{
        float d=0.,width=0.,u=0.,run=.5,top=.575,rise=.13;
        if(east){d=116.875-p.z;width=2.382;u=p.x+59.93;}
        else if(abs(p.x+201.55)<1.27 && p.z<119.88){d=119.875-p.z;width=2.54;u=p.x+201.55;}
        else if(abs(p.z-133.79)<1.68 && p.x< -203.125){d=-203.125-p.x;width=3.36;u=p.z-133.79;rise=.08;}
        else if(abs(p.x+200.25)<.875 && p.z>137.625){d=p.z-137.625;width=1.75;u=p.x+200.25;}
        else return;
        if(d<0. || d>1.501 || abs(p.y-(top-rise*(1.+floor(d/run))))>.002)return;
        uv=vec2(u+width*.5,d);
        pitch=vec2(width/floor(width/.91+.5),run);
        shift=0.;
        edge=run-mod(d,run);
      }
    }else if(k==28. && p.z>149.39 && p.z<157.47 && p.x> -134.4 && p.x< -131.7){
      float d=p.x+134.4;
      if(abs(p.y-(.574-.106*floor(d/.45)))>.002)return;
      uv=vec2(p.z-149.41,d);
      pitch=vec2(.93,.45);
      shift=0.;
      edge=mod(d,.45)+.008;
    }else if(k==28. && p.x> -203.126 && p.x< -199.349 &&
             p.z>119.874 && p.z<137.626 && abs(p.y-.575)<.001){
      // West gallery. Keep the surveyed transverse joint every 0.612 m.
      uv=vec2(p.z-119.875,p.x+203.125);
      pitch=vec2(17.75/29.,3.775/16.);
      shift=0.;
      edge=min(p.x+203.125,-199.35-p.x);
    }else if(k==28. && p.x> -57.98 && p.x< -56.86 && abs(p.z-148.755)<.776 && p.y>.14){
      // Exposed faces of the short service stair stop at the recess.
      if(dye.r<.36 || abs(fract((p.y-.2145)/.172+.5)-.5)>.095)return;
      uv=vec2(p.z-148.755,p.x+56.883);
      pitch=vec2(.773,.124);
      stone=vec3(.515,.522,.517);
      shift=0.;
    }else if(k==62. && p.z>147. && p.z<150.){
      // IMG_4991–92. Thin lengthwise blocks between the planting beds.
      uv=vec2(p.x+56.9085,p.z-147.916);
      pitch=vec2(.7446,.24);
      stone=vec3(.66,.644,.601);
      edge=min(uv.y,1.68-uv.y);
      wear=.79;
    }else if(k==62. && p.z<82.){
      if(p.x< -79.){
        uv=vec2(p.x+81.394,p.z-74.5);
        pitch=vec2(.894,.3125);
        stone=vec3(.71,.699,.658);
      }else{
        uv=vec2(p.x+73.226,p.z-78.16);
        pitch=vec2(.615,.35);
        shift=0.;
        stone=vec3(.65,.654,.649);
      }
    }else if(k==62. && p.x< -199.){
      uv=vec2(p.z-137.625,p.x+203.125);
      pitch=vec2(.6,.25);
      shift=0.;
    }else if(k==62. && p.x> -63.){
      bool foot=p.z<116.;
      uv=vec2(p.x+59.93,p.z-(foot?115.375:119.375));
      pitch=foot?vec2(.6615,.28475):vec2(.26467,.5);
      edge=(foot?1.323:1.191)-abs(uv.x);
      shift=0.;
    }else if(k==54. && p.z>112.77 && p.z<116.18 && abs(p.x+104.)<36. && abs(p.y-.077)<.001){
      // IMG_4993, 4996. Long narrow flags inside the drainage channel.
      uv=p.xz+vec2(140.,-112.786);
      pitch=vec2(.814,.193);
      edge=abs(p.z-115.812)*.36;
      wear=.35;
    }else if(k==62. || (k==1. && p.y<.016 && (
        (abs(p.x+149.547)<6. && p.z>161.55 && p.z<166.95) ||
        (p.x> -143.58 && p.x< -68. && p.z>149.95 && p.z<155.58) ||
        (abs(p.x+104.)<35.99 && p.z>109.72 && p.z<112.78) ||
        (abs(p.x+73.226)<4.66 && p.z>78.15 && p.z<84.5)))){
      if(k==1. && (texture(site57,p.xz*vec2(2.5/2048.,2.5/1536.)+.5).r>.48 || bank28(p.xz,0.).b>.57))return;
      if(p.z<85.){
        uv=vec2(p.x+73.226,p.z-78.16);
        pitch=vec2(.615,.35);
        shift=0.;
        stone=vec3(.65,.654,.649);
      }else if(p.z<119.){
        uv=p.xz+vec2(140.,-112.786);
        pitch=vec2(.814,.193);
        wear=.32;
      }else if(p.z<156.){
        // IMG_4980–83. The bond turns to follow the colonnade.
        uv=p.xz+vec2(143.59,-150.13);
        pitch=vec2(.764,.241);
        wear=.72;
      }else{
        uv=vec2(p.x+149.547,p.z-157.47);
        pitch=vec2(.92,.306);
        float inset=abs(abs(uv.x)-4.811);
        float aa=min(.04,px*.42);
        stone*=.99-.27*(1.-smoothstep(.032-aa,.035+aa,inset));
        wear=.38;
      }
    }else return;
    vec3 grain=field56(p.xz*.31)-.5;
    if(wear>0.){
      vec2 grid=uv;
      grid.x+=pitch.x*shift*mod(floor(grid.y/pitch.y),2.);
      stone*=mix(1.,flagPatina(grid,pitch,px),wear);
    }
    dye=paver41(uv,pitch,stone,p.xz,px,grain,shift);
    dye*=.81+.19*smoothstep(.0,.115,edge);
    profile.x=28.;
  }
  void courtPaving(inout vec3 dye,inout vec4 profile,vec3 p,vec3 normal){
    if(p.x> -132.25 && p.x< -119.75 && p.z>93. && p.z<103.53 &&
       (profile26.x==24. || profile26.x==28.)){
      profile.x=28.;
      return;
    }
    if(profile26.x==61.){
      // Below-grade strips: damp mineral joints and a dark waterline.
      vec2 wall=abs(normal.x)>.65?p.zy:p.xy;
      float level=p.x< -280.?-.235:-.49;
      float wet=1.-smoothstep(level+.034,level+.169,p.y+.045*noise56(wall*7.));
      float px=length(fwidth(wall));
      dye*=1.-.35*wet+graniteGrain(wall,px,0.);
      if(p.x> -280. && abs(normal.y)<.4){
        float joint=abs(fract(wall.x*.79)-.5);
        dye*=.77+.23*smoothstep(.002,.008+px,joint);
        dye*=1.+.037*(noise56(wall*vec2(1.6,93.))-.5);
      }
      profile.x=28.;
      return;
    }
    if(profile26.x==60.){
      ibStone(dye,p,normal);
      profile.x=28.;
      return;
    }
    // The 1/3 m vegetation field blurs the old footprint into the dry
    // border. Use hard paving only at the surveyed edges, outside the cut.
    if(profile26.x==1. && p.x> -190.55 && p.x< -73.65 && p.z>92.35 && p.z<109.96 && p.y<.1){
      dye=paver41(p.xz,vec2(.824,.4125),vec3(.638,.644,.637),p.xz,length(fwidth(p.xz)),field56(p.xz*.29)-.5,.5);
      profile.x=28.;
      return;
    }
    if(p.y>.61 || p.y<0. || p.z>116.25 || p.z<16.7)return;
    vec2 u=vec2(p.x+148.3,109.625-p.z);
    float x=abs(u.x);
    bool ab=profile26.x==24. && p.x< -109.64 && p.x> -114.16 &&
            (abs(p.z-25.38455)<8.59 || abs(p.z-49.1)<1.627);
    if(!ab && (x>9. || u.y>54.))return;
    vec2 plane=abs(normal.y)>.7?p.xz:(abs(normal.x)>.7?p.zy:p.xy);
    float px=max(.0005,max(length(dFdx(plane)),length(dFdy(plane))));
    if(ab){
      // AB west: different widths on the main and pool-side flights.
      bool pool=p.z>40.;
      float d=-109.64-p.x;
      if(d>(pool?4.506:4.11) || dye.r<.51 || p.y>.523)return;
      vec2 grid=vec2(d,p.z-49.1);
      if(pool && d<2.935 && abs(normal.y)>.9 && abs(p.y-.52)<.003){
        dye=paver41(grid,vec2(.81,.271),vec3(.715,.704,.667),plane,px,field56(plane*.31)-.5,.5);
      }else{
        float cell=floor((p.z-(pool?47.473:16.79405))/(pool?1.08467:1.22721));
        float seed=hash26(vec2(cell,floor((p.y+.02)/.13)));
        dye*=1.+graniteGrain(plane,px,seed)+.057*(seed-.5);
        if(abs(normal.x)>.85)dye*=.83+.17*smoothstep(.005,.048,mod(p.y,pool?.13:.129));
      }
      profile.x=28.;
      return;
    }
    // IB north: use the actual six blocks per step and preserve the dark strip.
    if(profile26.x==28. && u.y<.05 && p.y>.06){
      float course=floor((.575-p.y+.012)/.13);
      float slab=hash26(vec2(floor((u.x+2.8)*6./5.6),course));
      float grit=graniteGrain(plane,px,slab);
      if(x<2.81 && u.y> -1.51){
        float back=fract((u.y+.001)*2.)*.5;
        float shade=1.-smoothstep(.015,.119,back);
        if(abs(normal.y)>.8 && dye.r>.4){
          dye=mix(dye,vec3(.708,.706,.684),.54);
          dye*=1.+.088*(slab-.5)-.205*shade;
        }else if(abs(normal.z)>.8 && dye.r>.35){
          float drop=mod(.575-p.y+.001,.13);
          dye*=1.18-.26*(1.-smoothstep(.034,.067,drop));
        }
      }
      dye*=vec3(1.038,1.012,.977)*(1.+grit);
      profile.x=28.;
      return;
    }
    if(u.y<0. || x>4.95 || p.y<-.01 || p.y>.115 || abs(normal.y)<.9)return;
    float k=profile.x;
    if(k!=1. && k!=3. && k!=4. && k!=11. && k!=13. && k!=16. && k!=23.)return;
    if(k==1. && texture(site57,p.xz*vec2(2.5/2048.,2.5/1536.)+.5).r>.48)return;
    if(bank28(p.xz,0.).b>.59)return;
    // Long sides run towards the doors. Two warm bands frame each lane.
    float aa=min(max(fwidth(p.x),.001),.18);
    float band=abs(abs(x-2.31)-.33);
    float trim=(1.-smoothstep(.057-aa*.5,.063+aa*.5,band))*smoothstep(1.25,1.31,u.y)*(1.-smoothstep(.07,.24,px));
    vec2 grid=vec2(u.y-1.26,u.x+.165);
    vec3 grain=field56(p.xz*.29)-.5;
    vec3 body=mix(vec3(.638,.648,.649),vec3(.816,.805,.755),trim);
    float dark=hash26(floor(grid.yx/vec2(.33,1.)));
    body*=1.-.089*smoothstep(.89,.96,dark)*(1.-trim)*(1.-smoothstep(.04,.14,px));
    // IMG_5019–5021: three transverse courses before the long flags.
    bool header=u.y<1.26;
    dye=paver41(header?u:grid,header?vec2(.84,.42):vec2(1.,.33),
                header?vec3(.642,.65,.65):body,p.xz,px,grain,header?.5:0.);
    if(!header)dye=plazaDetail(dye,p.xz,px);
    dye*=.78+.22*smoothstep(.0,.17,u.y);
    profile.x=28.;
  }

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
      // The main lake is sheltered, but the near water still breaks up
      // reflected edges. Retain the current mirror pass and calmer horizon.
      float drift=(east?.00046+.003*clamp(touch33.w,0.,1.):pool?.00231:canal?.00129:
                   .00052+.00114*fade)*wind+.00155*cloud28.x;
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
    if(!pool && !canal){
      float glimmer=(.46*wave.x+.54*wave.y)*(.26+.74*fade);
      water+=vec3(.014,.021,.023)*glimmer*rim*(1.-night);
    }
    return mist28(water*(.68+.32*rim),depthJade);
  }
  void main(){
    // IMG_5134. Leave the recessed grate at the foot of the slope.
    // Only the raised northeastern sector obscures the radial brickwork.
    if(profile26.x==24. && profile26.w==2. && coord26.x> -235.93)discard;
    // Cut through only the ground skin. The visible below-grade walls and
    // treads are authored geometry, separate from the unwalkable pit rim.
    if(coord26.y>-.166 && coord26.y<.031 && (profile26.x==0.||profile26.x==1.||profile26.x==11.)){
        vec2 pos=coord26.xz;
        bool opening=(${poolCut}) || bankOpening(pos) || (pos.x>344.35 && pos.x<376.265 && abs(pos.y+54.171)<3.86)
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
    // Low coping and handrails stay below the avatar's torso. Exclude them
    // from the building cutaway so a side-on view never opens a gap.
    vec3 sight=(profile26.x==60. ||
        (profile26.x==26. && coord26.x< -292. && coord26.z>8. && coord26.z<212. && coord26.y<2.8) ||
        (coord26.y<.933 && coord26.x< -151. && coord26.x> -276. && coord26.z< -20. && coord26.z> -87.) ||
        coord26.y<campus_eye26.y-.774)?vec3(0.,0.,-1.):sight26;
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
        // IMG_3568. Only the track-facing spandrels of ramp_front
        // share the dark blue-grey finish between window banks.
        if(p.z< -46.2 && abs(face36.z)>.98 && p.x>264.98)
          sheet=mix(vec3(.185,.21,.254),vec3(.222,.256,.301),facing);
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
        // Keep the existing columns visible in the concourse. The
        // coated upper windows read as a slightly denser second layer.
        float groove=abs(fract((p.x-322.964)/1.49+.5)-.5)*1.49;
        float rebate=1.-smoothstep(.022,.083+span,groove);
        c=mix(min(c,vec3(.562,.595,.637)),image,.724+.108*upperPane);
        c*=1.-.18*nearPanel*rebate;
        c+=vec3(.017,.025,.026)*(1.-night)*(1.-upperPane);
        opacity=max(opacity,mix(.694,.872,upperPane));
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
      if(starry93>.5)surfaceColor.rgb=paint93(surfaceColor.rgb,p,face36,relative36,9.);
      return;
    }
    #else
    #ifdef DKU_FIRST92
    // The loading and compatibility paths sample the live reflection
    // for the visible basin without evaluating the full parallax model.
    if(waterMode92.x>2.5 && waterMode92.x<5.5 && coord26.y<.3 && abs(face36.y)>.66){
        bool pool=waterMode92.x==4. && profile26.x==42. && abs(coord26.y-.053)<.0006;
        bool sheet=waterMode92.x==5. && profile26.x==21. && abs(coord26.x-371.594)<4.42;
        bool lake=waterMode92.x==3. && profile26.x==21. && coord26.y<-.4 && coord26.x< -70.;
        if(pool||lake||sheet){
            vec4 clip=waterVP92*vec4(coord26,1.);
            vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
            if(clip.w>.1 && all(greaterThan(uv,vec2(.0))) && all(lessThan(uv,vec2(1.)))){
                if(lake){
                    float phase=dot(coord26.xz,vec2(2.39,12.87))+waterMode92.y*1.3;
                    uv.y+=.00123*sin(phase)*(1.-smoothstep(.08,.58,length(fwidth(coord26.xz))));
                }
                surfaceColor=vec4(texture(waterImage92,clamp(uv,vec2(.001),vec2(.999))).rgb*.744+vec3(.031,.059,.064),1.);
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
        // Keep the dry stone entrance out of both reflection footprints.
        vec4 poolBox=coord26.x<basinEast92.x-.001?basinWest92:basinEast92;
        bool still=profile26.x==42. && abs(coord26.y-.053)<.0006 &&
                   all(greaterThanEqual(coord26.xz,poolBox.xy-.001)) &&
                   all(lessThanEqual(coord26.xz,poolBox.zw+.001));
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
    bool outdoorFloor=era28.z>=0. && abs(face36.y)>.88;
    // SETTLED_BEGIN
    if(era28.z>=0.)courtPaving(dye,profile36,coord26,face36);
    if(outdoorFloor && profile26.x!=60.)surveyedFlags(dye,profile36,coord26);
    if(outdoorFloor){
      northPaving(dye,profile36,coord26);
      entryPaving(dye,profile36,coord26);
    }
    // SETTLED_END
    vec3 result;
    // The merged lake and IB channel use real recessed sheets. Apply the
    // aerial reflection to those sheets, never to the bridge above them.
    #ifdef DKU_FIRST92
    #else
    // SITE92_BEGIN
    if(era28.z>=0. && profile26.x==21. && coord26.x< -70. && coord26.y<-.4 && abs(face36.y)>.67)
      result=waterFlight92(coord26,false,1.);
    else
    // SITE_END92
    #endif
      result=finish26(dye,coord26,face36,sight,profile36,campus_light26,campus_eye26.w,detailUV);
    if(profile36.x==21. && coord26.y<-.6 && coord26.z>=93. && coord26.z<=109.5){
      // Shade the soffit and the waterline at the two returns.
      float clearance=abs(coord26.x+148.4)-3.8;
      float end=min(coord26.z-93.,109.5-coord26.z);
      result*=mix(.32,1.,smoothstep(-.36,1.04,clearance))*(.72+.28*smoothstep(.5,1.26,end));
    }
    // SETTLED_BEGIN
    if(outdoorFloor){
      result=pathFinish(result,coord26,profile36.x);
      // The full shader relights the north crossing with its own 881 x
      // 441 mm bond. Match that phase also during the lighter entry pass.
      if(profile36.x==28. && abs(coord26.x+211.45)<1.581 &&
         coord26.z> -86.24 && coord26.z< -63.69 && coord26.y>.003 && coord26.y<.219)
        result*=flagPatina(coord26.zx+vec2(86.213,211.45),vec2(.881,.441),length(fwidth(coord26.xz)));
      result=boardWear(result,coord26,profile26.x);
    }
    // SETTLED_END
    if(profile36.x==21. && coord26.y<-.4 && coord26.z<85.){
      vec2 p=coord26.xz;
      // Contact shade below the low beams and the two overhanging docks.
      float span=max(abs(p.x+211.45)-1.56,abs(p.y+55.95)-29.63);
      float crossing=max(abs(p.y+24.02)-2.44,abs(p.x+198.6)-39.7);
      float deck=min(max(abs(p.x+252.55)-14.85,p.y+79.24),
                     max(abs(p.x+167.6)-15.45,p.y+79.96));
      float shade=min(min(span,crossing),deck);
      result*=mix(.31,1.,smoothstep(-.18,1.12,shade));
    }
    surfaceColor=vec4(result,1.);
    // SETTLED_BEGIN
    if(starry93>.5){
      // Select in original linear RGB. The lit sRGB output can look green
      // on wet stone and blue on real leaves, especially at sunset.
      if(border94&&era28.z>=0.&&swatch36.g>max(swatch36.r*1.075,swatch36.b*1.17))
        surfaceColor.rgb=hedge94(surfaceColor.rgb,coord26,swatch36);
      else surfaceColor.rgb=paint93(surfaceColor.rgb,coord26,face36,relative36,profile36.x);
    }
    // SETTLED_END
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
// Short parallax into the reveal, not a second room or transparent
// render pass. In particular keep the story interiors out of the street.
vec3 entryLight(vec3 c,vec3 p,vec3 n,float span){
    bool admin=abs(p.x-211.263)<.17 && abs(p.z-52.78)<3.16;
    bool book=abs(p.x-121.476)<.34 && abs(p.z-51.88)<2.07;
    bool community=abs(p.z+10.574)<.19 && abs(p.x-167.20)<3.23;
    bool mainDoor=admin||book||community;
    bool lecture=abs(p.x+72.39)<1.5 && p.z> -54. && p.z<58. && abs(n.x)>.8;
    bool shop=p.x>210.9 && p.x<249. && abs(p.z-136.2)<.65;
    bool innovation=p.x> -196. && p.x< -71. && p.z>148.93 && p.z<151.67;
    if(!(mainDoor||lecture||shop||innovation)||p.y>(mainDoor?3.36:16.8)||p.y<.12)return c;
    vec3 v=normalize(p-eye28.xyz);
    float front=abs(dot(n,v));
    vec3 back=p+v*(mainDoor?1.48:1.06)/max(.29,front);
    float h=abs(n.x)>.65?back.z:back.x;
    float bay=mainDoor?1.57:3.36;
    float y=mainDoor?back.y:mod(back.y-.21,lecture?4.54:4.235);
    float jamb=abs(fract(h/bay+.5)-.5)*bay;
    float post=1.-smoothstep(.052,.121+span,jamb);
    float gap=abs(y-(mainDoor?2.54:3.72));
    float head=1.-smoothstep(.047,.153+span,gap);
    float floorLight=1.-smoothstep(.07,.53+span,y);
    float day=1.-cap28.w;
    float daylight=smoothstep(.07,.94,front)*day*(1.-.38*cloud28.x);
    vec3 bounce=mix(vec3(.217,.265,.273),vec3(.52,.472,.387),floorLight);
    bounce+=vec3(.273,.246,.184)*head;
    bounce*=1.-.43*post;
    float gain=mainDoor?.43:lecture?.19:.126;
    return mix(c,bounce,gain*daylight*(1.-smoothstep(.18,.44,span)));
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
        // The trimmed football turf is still green in the SVB winter
        // pass. Feather the cut into the surrounding lawn at the fence.
        if(outside && abs(p.x+87.)<31. && abs(p.z+120.6)<27.){
            vec2 d=vec2(30.2,26.2)-abs(p.xz+vec2(87.,120.6));
            float stripes=.975+.025*sin((p.x+87.)*1.041);
            grass=mix(grass,grass*vec3(.69,1.065,.814)*stripes,
                      smoothstep(-.24,.31,min(d.x,d.y)));
        }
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
    // SETTLED_BEGIN
    }else if((k==43. || k==52.) && outside && ground && abs(p.x+276.045)<31. && abs(p.z-128.975)<28.){
        // Match field44.court's oblique basis. Only the perimeter
        // surfaces take the bond. Preserve paint, netting and curb tops.
        vec2 d=p.xz-vec2(-276.045,128.975);
        vec2 local=vec2(dot(d,vec2(.9794,-.2018)),dot(d,vec2(.174,.9845)))/.9996;
        if(k==43. && p.y<.056 && (abs(local.x)>17.11 || abs(local.y)>20.54)){
            vec2 grid=abs(local.y)<20.55?local.yx:local;
            c=paver41(grid,vec2(.387,.183),dye,q,span,g,.5);
            c*=.974+.046*(noise56(grid*3.47)-.5);
        }else if(k==52. && p.y<.021){
            float humus=noise56(local*1.871)-.5;
            float mulch=(noise56(local*vec2(14.,32.))-.5)*(1.-smoothstep(.016,.063,span));
            c*=.956+.28*humus+.34*mulch+.17*g.g;
        }
    }else if(k==42. && outside && ground && abs(p.y-.052)<.002 &&
             p.x>193. && p.x<259. && p.z>136. && p.z<154.){
        // Keep the existing VC joint positions. Add filtered grain to
        // the individual slabs without overlaying a second grid.
        c*=.989+.067*g.r+.037*g.b+.041*(noise56(q*1.81)-.5);
    // SETTLED_END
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
    // F1410: red folded returns are present on site. The fast finish
    // used to skip the enamel treatment used by the survey renderer.
    if(k==5. && outside && p.z< -55. && p.z> -232. && p.x>34. && p.x<268. &&
       p.y>.22 && dye.r>.34 && dye.r>1.76*dye.g && dye.r>1.39*dye.b){
        vec2 sheet=q*vec2(.746,1.154);
        float edge=seam26(sheet,.0038);
        float satin=noise56(q*vec2(4.2,1.17))-.5;
        vec3 paint=c*vec3(.745,.953,.939)+vec3(.013,.042,.038);
        c=paint*(1.+.056*satin-.109*edge);
    }
    if(outside && k==5. && p.z>149.3 && p.z<151.7 && p.x> -196. &&
       p.x< -71. && p.y>4.15 && p.y<16.2 && side.z>.74){
        // IB: shallow folded seams, a small variation in coating by bay.
        vec2 panel=(p.xy+vec2(149.177,-4.19))/vec2(1.528,3.941);
        c*=1.+.057*(hash26(floor(panel))-.5)-.098*seam26(panel,.003);
    }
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
        if(k==21. && p.y<-.15){
          float ripple=noise56(q*vec2(2.2,10.1)+vec2(0.,era28.x*.23))-.5;
          float shade=smoothstep(.16,.58,bank28(q,.0).g);
          vec3 tint=p.x< -285.?vec3(.196,.245,.166):vec3(.162,.261,.263);
          // Retain a blue sky gradient when no mirror target is available.
          vec3 sky=mix(rim28.rgb,cap28.rgb,.29+.54*(1.-fres));
          water=mix(tint,sky,.144+.45*fres*fres+.118*ripple);
          water+=vec3(.018,.033,.037)*ripple*(1.-cap28.w);
          water*=1.-.19*shade+.064*g.b;
        }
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
        float haze=smoothstep(-.264,.417,ray.y);
        float shade=hash26(floor(vec2((side.x>.65?p.z:p.x)/3.36,p.y/4.24)));
        c+=vec3(.053,.065,.064)*(.29+.47*haze+.29*shade)*(1.-cap28.w);
        c=mist28(c,depthJade);
    #else
        c=facade92(dye,p,n,span);
    #endif
        // SETTLED_BEGIN
        c=entryLight(c,p,n,span);
        // SETTLED_END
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
const mobileShader=entryShader(arrivalProgram,false,true,null,true);
const siteShader=entryShader(arrivalProgram,false,false,'SITE');
const envelopeShader=entryShader(arrivalProgram,false,false,'ENVELOPE');
// 22 is the non-ground skyline batch. 38, 44 and 55 carry both
// opaque frames and blue glazing via prop36. Keep them together.
function calibratedShader(kind){
  return kind===9||kind===22||kind===38||kind===44||kind===55?envelopeShader:siteShader;
}
const sportShader=entryShader(fragmentShader,true);

function surfaceProxy(fragmentShader){
  return new T.Mesh(new T.BufferGeometry(),
    new T.RawShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,toneMapped:false,vertexShader,fragmentShader}));
}

// Share the same RawShaderMaterial program key with all entry surfaces.
// Keep the warm-up reference alive until the real scene owns the program.
export function primeArrival(renderer,camera,world,sky,finishes=null,warm=false){
  const started=performance.now();
  const byKind=finishes&&arrivalPrograms(firstShader,finishes);
  const sources=byKind?[...new Set(byKind.values())]:[firstShader];
  const proxies=sources.map(surfaceProxy);
  renderer.compileAsync(sky,camera,world).catch(()=>{});
  const ready=Promise.allSettled(proxies.map(async mesh=>{
    await renderer.compileAsync(mesh,camera,world);
    if(!byKind)return true;
    const gl=renderer.getContext(),program=renderer.properties.get(mesh.material).currentProgram?.program;
    return program&&!gl.isContextLost()&&gl.getProgramParameter(program,gl.LINK_STATUS);
  }));
  const palette=byKind?ready.then(rows=>rows.every(r=>r.status==='fulfilled'&&r.value)?byKind:null):null;
  // On rapid D3D11 reloads, importing cached programs can stall presentation
  // twice during the first turn. Submit while decoding geometry. The time
  // here is only a cache hint. Do not delay entry on the full shader links.
  const exterior=warm&&palette?palette.then(ok=>{
    if(!ok||performance.now()-started>=200)return null;
    const variants=palettePrograms(calibratedShader,finishes);
    if(!variants)return null;
    const pins=[...new Set(variants.values())].map(surfaceProxy);
    // prepare() will acquire each program, validate the link and reflect
    // bindings as usual. No optional work here can publish a material.
    void Promise.allSettled(pins.map(async mesh=>renderer.compileAsync(mesh,camera,world)));
    return {variants,pins};
  }).catch(()=>null):null;
  return {
    palette,exterior,
    release:()=>ready.then(()=>{for(const mesh of proxies){mesh.geometry.dispose();mesh.material.dispose();}})
  };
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

// Keep the parser and its compressed GLB out of the closure shared by
// every onBeforeRender callback. Only the decoded meshes and palette live
// past binding. The district installer still needs the original associations.
function bindFinishes(asset,data,material,materials){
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
}

export async function surfaces(world,asset,data,renderer,outdoor,mobile=()=>false,entry=null,settleExterior=null,early=null){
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
  const coverage=safe?null:depthSurface(world,renderer,vertexShader,firstShader,eye,boundary);
  let ready=false,enhanced=false,pin=null,calibratedByKind=null;
  const lightweight=()=>safe||!parallel||mobile()||outdoor.starry93?.value>.5;
  // Low and Mobile share the settled paving / night shader. On a cold
  // driver it can take seconds to link. Keep drawing the real arrival
  // surface while that happens. Never select an unfinished program in a
  // material callback, even if the player switches presets repeatedly.
  let lightReady=safe||!parallel,lightByKind=null;
  const companions=[],lightPins=[];
  const canSpecialise=()=>/Windows/i.test(navigator.userAgent)&&!matchMedia('(pointer: coarse)').matches&&!query.has('noPalette');
  const initial=entry?await entry:null;
  let staged=early?await early:null;
  // Keep the mainline's per-render dispatch, including mirror passes.
  // Select a ready family once per pass; individual instances can still
  // have different finish IDs. Creation outside render reads current state.
  const arrivalFor=kind=>initial?.get(kind)||firstShader;
  const lightFor=kind=>lightByKind?.get(kind)||mobileShader;
  const detailedFor=kind=>calibratedByKind?.get(kind)||calibratedShader(kind);
  const generalFor=()=>fragmentShader;
  let managed=false;
  function resolveProgram(drawing=false){
    // Standalone renderers may draw the materials without calling update().
    // In that API there is no preparation phase, so retain synchronous preset
    // selection. In-game, update() always precedes the first visible pass.
    const canUseLight=lightReady||(drawing&&!managed);
    if(safe||mobile())return canUseLight?lightFor:arrivalFor;
    if(ready)return generalFor;
    if(enhanced)return detailedFor;
    return canUseLight&&(!parallel||outdoor.starry93?.value>.5)?lightFor:arrivalFor;
  }
  let pass=-1,sharedProgram=arrivalFor;
  function programFor(kind,frame=undefined){
    if(frame===undefined)return resolveProgram()(kind);
    if(frame!==pass){
      pass=frame;sharedProgram=resolveProgram(true);
    }
    return sharedProgram(kind);
  }
  // Reflect each completed program while the others are still compiling.
  // Publish a preset atomically. Drivers that reject a specialised program
  // can still use the original program(s). Retain successful proxies until
  // disposal, so Three can reuse programs across repeated quality changes.
  function unpin(proxies){
    for(const mesh of proxies){mesh.geometry.dispose();mesh.material.dispose();}
    proxies.length=0;
  }
  let resumeExterior=null;
  async function prepare(camera,proxies,sources,driverTail=null){
    const gl=renderer.getContext();
    // Bound simultaneous cold translations in ANGLE's GPU process. Six cold
    // programs at once contend with the game and don't finish sooner.
    let next=0,notBefore=0;
    async function link(fragmentShader){
      const mesh=surfaceProxy(fragmentShader),mat=mesh.material;
      proxies.push(mesh);
      const track=settleExterior&&fragmentShader===driverTail;
      const submitted=track?performance.now():0;
      await renderer.compileAsync(mesh,camera,world);
      if(closed||gl.isContextLost())return false;
      const program=renderer.properties.get(mat).currentProgram?.program;
      if(!program||!gl.getProgramParameter(program,gl.LINK_STATUS))return false;
      reflectBindings(renderer,mesh);
      if(track){
        // On D3D11 a cold mixed-facade program can still stall the GPU
        // process after KHR completion. Count from this program's completion
        // so the other five can cover the tail. Fast links get no hold.
        // See the first-draw traces in the performance study.
        const now=performance.now(),cost=now-submitted;
        if(cost>1000)notBefore=now+Math.min(settleExterior.limit,cost*settleExterior.fraction);
      }
      return true;
    }
    // On a small D3D11 CPU pool simultaneous links can starve input for
    // over a second. Only bound the six complete exterior programs.
    // On NVIDIA the longest program gets a head start during the busy
    // first visit. Paving, retries and other drivers retain their policy.
    const cores=driverTail&&settleExterior?globalThis.navigator?.hardwareConcurrency:0;
    const limited=Number.isInteger(cores)&&cores>0&&cores<=settleExterior?.twoUpTo;
    const width=limited?(cores<=2?1:2):4;
    if(width===2&&cores<=settleExterior.firstSoloUpTo&&sources.length){
      if(closed||gl.isContextLost()||!await link(sources[next++]).catch(()=>false))return false;
    }
    const pending=Array.from({length:Math.min(sources.length-next,width)},async()=>{
      while(next<sources.length){
        if(closed||gl.isContextLost()||!await link(sources[next++]))return false;
      }
      return true;
    });
    const results=await Promise.allSettled(pending);
    if(closed||gl.isContextLost()||!results.every(r=>r.status==='fulfilled'&&r.value))return false;
    const remain=notBefore&&notBefore-performance.now();
    if(remain>0){
      // Only the optional material swap waits. The real campus, weather,
      // input, area loading and simulation keep running on the entry shader.
      await new Promise(resolve=>{
        const timer=setTimeout(finish,remain);
        function finish(){clearTimeout(timer);resumeExterior=null;resolve(true);}
        resumeExterior=finish;
      });
    }
    return !closed&&!gl.isContextLost();
  }
  async function prepareLight(camera){
    if(canSpecialise())lightByKind=pavingPrograms(mobileShader,data.finishes);
    if(lightByKind){
      lightReady=await prepare(camera,lightPins,[...new Set(lightByKind.values())]);
      if(lightReady||closed||renderer.getContext().isContextLost())return;
      unpin(lightPins);lightByKind=null;
      console.warn('Retrying with the general paving program');
    }
    lightReady=await prepare(camera,lightPins,[mobileShader]);
    if(!lightReady&&!closed&&!renderer.getContext().isContextLost())console.warn('Keeping the arrival surface for this preset');
  }
  async function enrich(camera){
    if(closed||safe||!parallel||ready||companions.length)return false;
    const gl=renderer.getContext();
    if(gl.isContextLost())return false;
    if(canSpecialise())calibratedByKind=staged?.variants||palettePrograms(calibratedShader,data.finishes);
    if(calibratedByKind){
      // Start the two longest programs (mixed facades and ornaments)
      // first. Retain all programs if a future palette adds groups.
      const order=[22,7,0,5,1,9].map(k=>calibratedByKind.get(k)).filter(Boolean);
      enhanced=await prepare(camera,companions,[...new Set([...order,...calibratedByKind.values()])],
        calibratedByKind.get(22));
      if(staged){unpin(staged.pins);staged=null;}
      if(enhanced||closed||gl.isContextLost())return enhanced;
      unpin(companions);calibratedByKind=null;
      console.warn('Retrying with the general exterior materials');
    }
    enhanced=await prepare(camera,companions,[siteShader,envelopeShader]);
    if(!enhanced&&!closed&&!gl.isContextLost())console.warn('Keeping first-frame outdoor materials');
    return enhanced;
  }
  let closed=false;
  async function primeMaps(letters=null){
    for(const map of letters?[site,relief,letters]:[site,relief]){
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
    if(!this.defines.SPORTS_WINDOW){
      // Re-enter the light shader even after a high-detail visit.
      const program=programFor(this.uniforms.profile26.value.x,renderer.info?.render?.frame);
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
    const mat=new T.RawShaderMaterial({name:row[0],glslVersion:T.GLSL3,side:T.DoubleSide,toneMapped:false,vertexShader,fragmentShader:detail?(sports?sportShader:fragmentShader):programFor(row[1]),
      uniforms:{
        instanced26:{value:false},border94:{value:false},shore26:{value:boundary},probeCounts28:probes,octaves56:{value:4},entryLanes,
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
  bindFinishes(asset,data,material,materials);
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
    managed=true;
    if(!closed&&!lightReady&&!lightPins.length&&lightweight()&&!renderer.getContext().isContextLost())
      prepareLight(cam).catch(e=>{if(!closed)console.warn('Keeping the arrival surface for this preset',e);});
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
    resumeExterior?.();
    if(pin){pin.geometry.dispose();pin.material.dispose();}
    unpin(lightPins);unpin(companions);
    if(staged){unpin(staged.pins);staged=null;}
    for(const map of [site,relief]){map.dispose();map.image.close();}
    for(const src of materials.keys())src.dispose();
  }
  return {update,reflection,furnishing,primeMaps,enrich,get enhanced(){return enhanced||ready;},get legacyReady(){return ready;},refine,dispose,eye,light,entryLanes,coverage,relief57:{value:relief},relief:(n,variant=0,planted=false)=>{
    const finish=material(["Relief",n,0,0,variant,1,1,1]);
    finish.uniforms.border94.value=planted;
    // Each regular relief placement stays within the fixed survey pad.
    finish.userData.affine120=!(n===24&&variant<0);
    return finish;
  },block:()=>material(["Distant",22,0,0,0,1,1,1]),basin:()=>material(['Fountain basin',21,0,0,0,.2,.3,.4])};
}
