import {surfaceSource93} from './starry93.mjs';
import {waterCuts,boundary} from './waterways.mjs';
import {poolCut,sluiceDrop} from './ib-pools.mjs';
import {entryShader} from './compile86.mjs';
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
  uniform sampler2D site57,relief57;
  uniform vec4 sun28,cloud28,era28,walk28,eye28,cap28,rim28;
  uniform bool entryLanes,border94;
  uniform vec4 profile26,campus_eye26,campus_light26;
  uniform vec3 pigment26;
  in vec2 base26,detail26;
  in vec3 coord26,face26,sight26,relative36;
  in float depthJade;
  layout(location=0) out vec4 surfaceColor;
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
    }else if(k==26. && abs(p.x+149.547)<5.97 && p.z>149.38 && p.z<157.47){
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
        else if(abs(p.z-133.79)<1.68 && p.x< -203.125){d=-203.125-p.x;width=3.36;u=p.z-133.79;}
        else if(abs(p.x+200.25)<.875 && p.z>137.625){d=p.z-137.625;width=1.75;u=p.x+200.25;}
        else return;
        if(d<0. || d>1.501 || abs(p.y-(top-rise*(1.+floor(d/run))))>.002)return;
        uv=vec2(u+width*.5,d);
        pitch=vec2(width/floor(width/.91+.5),run);
        shift=0.;
        edge=run-mod(d,run);
      }
    }else if(k==28. && abs(p.z-150.805)<1.395 && p.x> -143.59 && p.x< -142.09){
      float d=p.x+143.59;
      if(abs(p.y-(.555-.125*floor(d/.375)))>.002)return;
      uv=vec2(p.z-149.41,d);
      pitch=vec2(.93,.375);
      shift=0.;
      edge=.375-mod(d,.375);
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
      // 3690/3699. Intersect the reflected sightline with the outer lip
      // of each soffit in hall69. The shadow crosses mullions as one band.
      float soffit=0.;
      if(reflected.z>.01 && abs(face36.z)>.98 && p.z> -15. && p.x<310.01){
        bool arcade=p.z< -12.63;
        bool entry=!arcade && p.y<3.75;
        bool west=p.x<273.176;
        float lip=arcade?3.372:(entry?2.59:(west?3.719:3.377));
        vec2 hit=p.xy+reflected.xy*((lip-9.994-p.z)/reflected.z);
        float head=arcade?mix(6.849,3.865,clamp((hit.x-223.584)/44.125,0.,1.)):
                   (entry?3.715:(west?12.321:9.206));
        float blur=.092+span;
        float edge=min(hit.x-(arcade||west?223.584:276.916),(arcade?267.709:(west?273.176:310.007))-hit.x);
        soffit=step(p.y,head)*smoothstep(-blur,blur,min(hit.y-head,edge));
      }
      vec3 mirror=reflected46(p,reflected,nearPanel*.792);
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
        opacity=max(opacity,evening*(high?.774:.811));
      }
      surfaceColor=vec4(mist28(tone36(c),depthJade),min(opacity,1.));
      if(starry93>.5)surfaceColor.rgb=paint93(surfaceColor.rgb,p,face36,relative36,9.);
      return;
    }
    #else
    bool outdoorFloor=era28.z>=0. && abs(face36.y)>.88;
    if(era28.z>=0.)courtPaving(dye,profile36,coord26,face36);
    if(outdoorFloor && profile26.x!=60.)surveyedFlags(dye,profile36,coord26);
    if(outdoorFloor){
      northPaving(dye,profile36,coord26);
      entryPaving(dye,profile36,coord26);
    }
    vec3 result=finish26(dye,coord26,face36,sight,profile36,campus_light26,campus_eye26.w,detailUV);
    if(profile36.x==21. && coord26.y<-.6 && coord26.z>=93. && coord26.z<=109.5){
      // Shade the soffit and the waterline at the two returns.
      float clearance=abs(coord26.x+148.4)-3.8;
      float end=min(coord26.z-93.,109.5-coord26.z);
      result*=mix(.32,1.,smoothstep(-.36,1.04,clearance))*(.72+.28*smoothstep(.5,1.26,end));
    }
    if(outdoorFloor){
      result=pathFinish(result,coord26,profile36.x);
      // The full shader relights the north crossing with its own 881 x
      // 441 mm bond. Match that phase also during the lighter entry pass.
      if(profile36.x==28. && abs(coord26.x+211.45)<1.581 &&
         coord26.z> -86.24 && coord26.z< -63.69 && coord26.y>.003 && coord26.y<.219)
        result*=flagPatina(coord26.zx+vec2(86.213,211.45),vec2(.881,.441),length(fwidth(coord26.xz)));
      result=boardWear(result,coord26,profile26.x);
    }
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
    if(starry93>.5){
      // Select in original linear RGB. The lit sRGB output can look green
      // on wet stone and blue on real leaves, especially at sunset.
      if(border94&&era28.z>=0.&&swatch36.g>max(swatch36.r*1.075,swatch36.b*1.17))
        surfaceColor.rgb=hedge94(surfaceColor.rgb,coord26,swatch36);
      else surfaceColor.rgb=paint93(surfaceColor.rgb,coord26,face36,relative36,profile36.x);
    }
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
    vec3 sun=normalize(sun28.xyz);
    vec4 field=ground&&outside?texture(site57,p.xz*vec2(2.5/2048.,2.5/1536.)+.5):vec4(0.);
    vec3 c=dye;
    if(outside && (k==21. || (ground && p.y<.148 && (k<=4. || k==11.) && bank28(p.xz,0.).b>.59))){
        float fres=1.-abs(normalize(p-eye28.xyz).y);
        vec3 water=mix(vec3(.135,.31,.351),rim28.rgb,.23+.52*fres*fres)+.051*g.g;
        if(k==21. && p.y<-.15){
          float ripple=noise56(q*vec2(2.2,10.1)+vec2(0.,era28.x*.23))-.5;
          float shade=smoothstep(.16,.58,bank28(q,.0).g);
          vec3 tint=p.x< -285.?vec3(.196,.245,.166):vec3(.162,.261,.263);
          water=mix(tint,rim28.rgb,.16+.39*fres*fres+.09*ripple);
          water*=1.-.19*shade+.064*g.b;
        }
        return mist28(water*light.rgb,depthJade);
    }
    if(k==1. && p.y>1.35)k=7.;
    if(k==1. || k==2.){
        float lawn=k==2.?1.:smoothstep(.47,.53,field.r);
        float road=smoothstep(.48,.54,field.g);
        if(entryLanes && p.z>161.53 && p.z<217.7){
            float flank=abs(p.x-166.1);
            if(p.z>192.06)road*=smoothstep(60.,77.,flank);
            else if(flank<43.8)road=0.;
            if(flank<42.6 && p.z>193.9 && p.z<212.3)lawn=smoothstep(42.4,42.6,flank);
        }
        vec3 stone=paver41(q,vec2(.788,.394),vec3(.731,.737,.716),q,span,g,.5);
        // Compact first-draw variant. Keep a legible, stable turf pattern until
        // the high-detail surface program is available, including on software GL.
        float drift84=noise56(q*.103);
        float bed84=noise56(q*.778+drift84*.83);
        float nap84=sin(dot(q,vec2(1.324,.512))+bed84*.63);
        float f84=1.-smoothstep(.029,.158,span);
        vec3 grass=mix(vec3(.215,.385,.212),vec3(.457,.621,.307),.61*drift84+.39*bed84);
        grass+=vec3(.025,.023,.013)*nap84+.167*g.b+.11*g.r;
        if(f84>.0)grass+=(noise56(q*vec2(14.,6.1)+bed84)-.5)*vec3(.207,.203,.107)*f84;
        // 939–1058 and 1721–2260. Small mowing overlaps and an irregular dry shoulder.
        // Only tint fragments selected by the existing lawn mask. Never paint a curb on paving.
        if(q.x>135.7 && q.x<196.7 && q.y>39. && q.y<148.){
            vec2 strip87=vec2(abs(q.x-166.13),q.y);
            float edge87=smoothstep(26.45,30.39,strip87.x+.84*(bed84-.5));
            float crop87=sin(.974*q.x+.029*q.y+.12*drift84);
            float shade87=.5+.5*crop87;
            float straw87=smoothstep(.52,.85,bed84*.59+drift84*.41+.16*edge87);
            grass*=vec3(.935,1.041,.813)*(.947+.06*shade87);
            grass+=vec3(.084,.035,.002)*straw87;
            if(span<.058){
                vec2 cut87=vec2(q.x+.007*sin(q.y*19.),q.y+.023*bed84);
                float blade87=noise56(cut87*vec2(43.,13.))-.5;
                grass+=vec3(.162,.156,.058)*blade87*(1.-smoothstep(.009,.048,span));
            }
            grass=cutLawn87(grass,q,span,drift84,bed84);
        }
        if(era28.y==0.)grass*=vec3(1.05,1.092,.966);
        if(era28.y==2.)grass*=vec3(1.243,.975,.839);
        if(era28.y==3.)grass=grass*vec3(.961,.776,.681)+vec3(.157,.099,.075);
        c=mix(mix(stone,vec3(.342,.371,.383)*(1.+.36*g.r),road),grass,lawn);
        // A white substrate is the source for the track. Even first-draw and
        // mobile clients need the same markings on top of it (frames 423–580, 2625–2874).
        if(ground && outside && abs(p.x-315.894)<49. && abs(p.z+138.43)<87.)
            c=stadium31(c,p.xz,span,g,g.zyx);
    }else if(k==13. || k==16.){
        c=plaza26(dye,q,g,span,1.-smoothstep(.038,.21,span),k==16.);
    }else if(k==18.){
        c=courtJade(uv,g,span);
    }else if(k==9. && outside){
        vec3 ray=reflect(normalize(p-eye28.xyz),n);
        vec3 sky=mix(vec3(.21,.3,.33),mix(rim28.rgb,cap28.rgb,smoothstep(.0,.75,ray.y)),smoothstep(-.21,.2,ray.y));
        c=mix(dye,sky,.51);
        c*=.81+.19*bond26(uv,.014,.0);
    }else if(k==23. || k==3.){
        c=paver41(k==23.?uv.yx*.5+vec2(0.,1.5):q,vec2(.759,.375),k==23.&&dye.r<.689?dye:vec3(.702,.715,.712),q,span,g,.5);
    }else if(k==4. || k==11.){
        c*=bond26(q*vec2(.786,1.57),.003,.5);
    }else if(k==6. || k==12.){
        c=mix(c,vec3(.772,.52,.296),k==12.?.29:.18)*bond26(q*vec2(.413,2.45),.004,.5)*(1.+.357*g.g+.07*g.r);
    }else if(k==33.){
        c=vec3(.91,.912,.891);
    }else if(k==8.){
        return tone36(mix(c,vec3(1.,.84,.49),.47+.25*light.w));
    }else c*=1.+.144*g.r+.068*g.g;
    float exposure=1.;
    c*=mix(vec3(.75,.815,.886),vec3(1.052,1.03,.992),.5+.49*dot(n,sun));
    if(ground && k!=12. && k!=14.){
        float projected=max(0.,texture(relief57,p.xz*vec2(3./2560.,3./1920.)+.5).a*2.-1.004);
        float shadow=projected*(1.-smoothstep(.18,1.22,p.y))*.86;
        if(era28.z==0. && span<.19)shadow=mix(shade28(p,sun),shadow,.204);
        shadow*=1.-.747*cloud28.x;
        exposure=1.-shadow;
        c*=mix(vec3(1.),vec3(.502,.604,.723),shadow*(1.-.84*light.w));
        if(outside)c*=1.-field.b*(1.-smoothstep(.16,.79,p.y))*vec3(.389,.343,.309);
    }
    if(side.y<.6 && k!=12.)c*=.774+.226*smoothstep(.0,1.62,p.y);
    if(outside && side.y<.67 && k!=10.)c*=mix(vec3(.79,.876,.99),vec3(1.105,1.049,.961),abs(dot(n,sun)));
    c=mix(c,vec3(.713,.827,.905),.224*smoothstep(33.,167.,depthJade))*light.rgb;
    if(outside)c=mist28(c*(1.-.152*cloud28.x),depthJade);
    c=material36(c,p,n,q,k,span,ground?cloud28.z:0.,exposure);
    if(ground && outside && light.w<.5)c*=mix(vec3(1.),vec3(.374,.488,.647),.8*runner28(p,sun)*(1.-.89*cloud28.x));
    return mix(c,vec3(.092,.273,.314),edge*.79);
}
`;
// Reuse the common GLSL declarations and helpers. Only the general outdoor
// program needs a cheaper finish. Sports glass has a separate fragment path.
const finishStart=shared.indexOf('vec3 finish26(');
const arrivalProgram=finishStart<0?fragmentShader:
  fragmentShader.replace(shared,()=>shared.slice(0,finishStart)+arrivalSurface);

const initialShader=entryShader(arrivalProgram,false);
const sportShader=entryShader(fragmentShader,true);

// Share the same RawShaderMaterial program key with all entry surfaces.
// Keep the warm-up reference alive until the real scene owns the program.
export function primeArrival(renderer,camera,world,sky){
  const mat=new T.RawShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,toneMapped:false,vertexShader,fragmentShader:initialShader});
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
  const probes={value:new Int32Array([13,16,5,6])},entryLanes={value:false};
  const query=new URLSearchParams(location.search);
  const parallel=renderer.extensions.has('KHR_parallel_shader_compile');
  const safe=query.get('safe')==='1';
  let ready=!safe&&query.get('detail')==='full';
  let pin=null;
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
    if(ready&&!this.defines.SPORTS_WINDOW){
      // Re-enter the light shader even after a high-detail visit.
      const program=mobile()?initialShader:fragmentShader;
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
    const detail=prime||ready||(sports&&!safe);
    const mat=new T.RawShaderMaterial({name:row[0],glslVersion:T.GLSL3,side:T.DoubleSide,toneMapped:false,vertexShader,fragmentShader:detail?(sports?sportShader:fragmentShader):initialShader,
      uniforms:{
        instanced26:{value:false},border94:{value:false},shore26:{value:boundary},probeCounts28:probes,octaves56:{value:4},entryLanes,
        ...outdoor,site57:{value:site},relief57:{value:relief},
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
    for(const map of [site,relief]){map.dispose();map.image.close();}
    for(const src of materials.keys())src.dispose();
  }
  return {update,furnishing,primeMaps,refine,dispose,eye,light,entryLanes,relief57:{value:relief},relief:(n,variant=0,planted=false)=>{
    const finish=material(["Relief",n,0,0,variant,1,1,1]);
    finish.uniforms.border94.value=planted;
    return finish;
  },block:()=>material(["Distant",22,0,0,0,1,1,1]),basin:()=>material(['Fountain basin',21,0,0,0,.2,.3,.4])};
}
