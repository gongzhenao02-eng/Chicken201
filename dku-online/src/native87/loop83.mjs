import {parkTransforms113} from './pacing113.mjs';
import {parseCampus119} from './geometry85.mjs';
import {shadows92} from './daylight.mjs';
import {staticTrimmer} from './trim85.mjs';
import * as T from 'three';
import {art} from './public-assets.mjs';

// Reuse the campus height field. Shadows on aggregate, lines, soil and the
// raised curb are all evaluated in metres, even across sector boundaries.
// Each curb84 ribbon uses four independent vertices, in cross-section
// order. Derive lane offsets on both ends so wear follows bends and tapers.
// Store centimetre-scale distances in the spare UVs of untextured sectors.
function roadCoordinates(g){
  const p=g.attributes.position;
  if(g.attributes.uv || p.count%4)return;
  let data;
  for(let i=0;i<p.count;i+=4){
    if(Math.abs(p.getY(i)-.063)>.0001 || Math.abs(p.getY(i+2)-.063)>.0001)continue;
    const width=(a,b)=>Math.hypot(p.getX(i+a)-p.getX(i+b),p.getZ(i+a)-p.getZ(i+b));
    const a=width(0,1),b=width(3,2);
    if(Math.min(a,b)<3.5 || Math.max(a,b)>5.7)continue;
    data??=new Int16Array(2*p.count);
    for(const [j,d] of [-a,a,b,-b].entries()){
      data[2*(i+j)]=Math.round(4096*d);
      data[2*(i+j)+1]=32767;
    }
  }
  if(data)g.setAttribute('uv',new T.BufferAttribute(data,2,true));
}
const common=`
varying vec2 roadUV;
varying vec3 loopPosition;
uniform vec4 sun28,cloud28,cap28,rim28,era28,eye28;
uniform sampler2D relief57,waterImage92,pools93;
uniform float starry93;
uniform mat4 waterVP92;
uniform vec2 waterMode92;
${shadows92}
float speck84(vec2 cell){
  vec3 q=fract(cell.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float mottled84(vec2 p){
  vec2 a=floor(p),t=fract(p);
  t=t*t*(3.-2.*t);
  return mix(mix(speck84(a),speck84(a+vec2(1.,0.)),t.x),
    mix(speck84(a+vec2(0.,1.)),speck84(a+1.),t.x),t.y)-.5;
}
`;
const materialField=`
  vec2 ground84=loopPosition.xz;
  float footprint84=length(fwidth(ground84));
  float depth84=length(cameraPosition-loopPosition);
  bool lounge=(ground84.x>64.&&ground84.x<94.&&ground84.y> -204.&&ground84.y< -77.)||
              (ground84.x>203.&&ground84.x<233.&&ground84.y> -215.&&ground84.y< -82.);
  bool dorm=lounge||(ground84.x>30.&&ground84.x<137.&&ground84.y> -158.&&ground84.y< -114.)||
            (ground84.x>169.&&ground84.x<248.2&&ground84.y> -169.&&ground84.y< -121.);
  // Both reaches of the southern canal, excluding coping, streets and decks.
  bool moat92=abs(loopPosition.y-.022)<.00013&&
    (ground84.y>216.||(ground84.x>435.&&ground84.y>183.4));
  if(moat92||(ground84.y>281. && abs(loopPosition.y-.039)<.00013)){
    // Perimeter sheets are shaded in display space with the sky below.
    diffuseColor.rgb*=vec3(.23,.37,.39);
  }
  else if(dorm&&abs(loopPosition.y-4.289)<.0002){
    // The dense centre screen is below the red rim. Suppress moire
    // from the narrow openings when looking down along the courtyard.
    float cell=ground84.x/.096;
    float width=clamp(fwidth(cell)*.55,.002,1.);
    float slot=1.-smoothstep(.151-width,.151+width,abs(fract(cell)-.5));
    float dark=mix(slot,.302,smoothstep(.135,.486,width));
    diffuseColor.rgb*=1.12-.63*dark;
  }
  else if(dorm&&abs(loopPosition.y-4.181)<.0002){
    // Continuous metal soffit. Integrate narrow ribs into one colour
    // before their projected separation drops below a pixel.
    float rib=ground84.x/.218;
    float spread=max(.001,fwidth(rib));
    float edge=abs(fract(rib)-.5);
    float strip=1.-smoothstep(.154-.51*spread,.154+.51*spread,edge);
    float face=mix(strip,.308,smoothstep(.26,.92,spread));
    diffuseColor.rgb*=.41+1.69*face;
  }
  else if(loopPosition.y<1.97 && depth84<214.){
    bool service=ground84.x> -154.&&ground84.x< -75.&&abs(ground84.y+70.3)<.83;
    // Fine-grained, weathered asphalt at the two entries and beyond
    // the crossing. The short footpaths and curb caps keep their colour.
    bool street92=ground84.x>108.&&ground84.x<217.&&ground84.y>153.95&&ground84.y<165.1&&
      (abs(loopPosition.y-.063)<.0002||abs(loopPosition.y-.069)<.0002||
       (ground84.x>122.4&&ground84.x<209.47&&ground84.y>161.1&&loopPosition.y>.056&&loopPosition.y<.071));
    if(street92){
      float grit92=(.92+.074*mottled84(ground84*.45)+.121*mottled84(ground84*3.76));
      float fade92=smoothstep(108.,122.1,ground84.x)*(1.-smoothstep(209.92,217.,ground84.x));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.153,.162)*grit92,.875*fade92);
    }
    vec3 albedo84=diffuseColor.rgb;
    bool leaf84=albedo84.g>albedo84.r*1.029&&albedo84.g>albedo84.b*1.45;
    float close84=1.-smoothstep(30.,84.,depth84);
    bool crown92=abs(ground84.x+149.18)<4.394&&abs(ground84.y-189.15)<6.253&&
      loopPosition.y>.188&&albedo84.g>albedo84.r*.83&&albedo84.g>albedo84.b*1.08;
    crown92=crown92||(dorm&&leaf84&&loopPosition.y>.103&&loopPosition.y<1.28);
    if(crown92){
      // F1088, 1095, 1106: the sheared top reads as one crown
      // and catches pinpoints of light in individual leaf pairs.
      vec2 uv=ground84+loopPosition.y*vec2(.52,-.65);
      // Fade individual leaves before the 5 cm cells become subpixel.
      float fine=1.-smoothstep(.011,.046,length(fwidth(uv)));
      // Broadleaf clusters vary in height as well as radius.
      uv+=.032*vec2(mottled84(uv*5.16),mottled84(uv*7.173));
      vec2 q=uv*mat2(16.3,-10.54,10.54,16.3);
      float sprig=speck84(floor(q));
      vec2 xy=fract(q)-.5;
      float leaf=(1.-smoothstep(.176,.499,length(xy*vec2(1.,1.46))));
      float glint=smoothstep(.586,.926,sprig)*leaf;
      float mottling=mottled84(uv*6.34);
      float collar=1.-smoothstep(.68,.94,loopPosition.y);
      vec3 mantle=mix(vec3(.98,.985,1.04),vec3(.88,.91,.93),collar);
      float exposure=1.+.43*(sprig-.5)*leaf*fine+.234*mottling;
      diffuseColor.rgb*=mantle*exposure;
      diffuseColor.rgb+=vec3(.069,.082,.046)*(glint*fine+.074*(1.-fine))*(.91+mottling);
    }
    if(ground84.x> -196.&&ground84.x< -80.&&ground84.y>171.78&&ground84.y<179.1&&
       abs(loopPosition.y-.063)<.0002 && max(albedo84.g,albedo84.r)<.357){
      // The transverse loop remains level. Preserve the thermoplastic
      // road markings and side channels above the wearing course.
      float wear92=.849+.131*mottled84(ground84*.476)+.105*mottled84(ground84*4.56);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.143,.157,.182)*wear92,.852);
    }
    if(ground84.x> -174.5&&ground84.x< -166.86&&ground84.y>179.09&&ground84.y<197.&&
       leaf84 && loopPosition.y>.175 && loopPosition.y<.434){
      vec2 leafPosition=ground84+vec2(.74,-.516)*loopPosition.y;
      float fine=1.-smoothstep(.012,.048,length(fwidth(leafPosition)));
      diffuseColor.rgb*=vec3(.875,.904,.856)*(1.+mottled84(leafPosition*5.)*.324);
      diffuseColor.rgb+=vec3(.034,.045,.016)*fine*smoothstep(.741,.997,speck84(floor(leafPosition*18.)));
    }
    if(close84>.001){
      // Include height on vertical coping faces. Using only XZ draws
      // long vertical stripes on every kerb and riser.
      vec2 sample84=ground84+vec2(.7821,-.706)*loopPosition.y;
      float grain84=speck84(floor(sample84*51.))-.5;
      float cloud84=mottled84(sample84*.67);
      float chalk84=mottled84(sample84*5.29);
      float fine84=1.-smoothstep(.016,.076,length(fwidth(sample84)));
      float detail84=.105*cloud84+.104*chalk84+.27*grain84*fine84;
      if(ground84.x< -260. && ground84.x> -315. && ground84.y>0. && ground84.y<102. &&
         abs(loopPosition.y-.072)<.0002 && albedo84.r<.24 && !leaf84){
        // West parking runs in the conference building's (1,6) frame.
        float d=dot(ground84+vec2(270.708,6.25),vec2(-.986394,.164399));
        float lateral=min(abs(d-20.844),abs(d-36.408));
        float polish=1.-smoothstep(.085,.39,abs(abs(lateral-1.39)-.72));
        float binder=mottled84(ground84*53.);
        detail84+=.088*cloud84-.098*polish+(.32*binder+.17*grain84)*fine84;
      }else if(ground84.x> -217.5 && ground84.x< -204.625 && ground84.y>114. &&
               ground84.y<149. && loopPosition.y<.27 && !leaf84 && albedo84.r>.22){
        // IB 00:43. Continuous square coursing with a graphite band
        // across the walk every six units. Follow the existing grade.
        vec2 pitch=vec2(.556,.548);
        vec2 brick=(ground84-vec2(-215.1,119.12))/pitch+.5;
        float strip27=abs(fract((brick.y-.5)/6.)-.5);
        diffuseColor.rgb*=vec3(1.16,1.12,1.012)*
          (.834+.166*smoothstep(.062,.099,strip27));
        vec2 edges=(.5-abs(fract(brick)-.5))*pitch;
        float aa=clamp(footprint84*.32,.0006,.035);
        float seam=1.-smoothstep(.004-aa,.004+aa,min(edges.x,edges.y));
        detail84+=.07*(speck84(floor(brick))-.5)-.42*seam*(1.-smoothstep(.03,.14,footprint84));
      }else if(roadUV.y>.99 && abs(loopPosition.y-.063)<.0002){
        // Two wheel paths per lane. Worn aggregate darkens and catches
        // reflected sky only in wet weather. Paint is a separate ribbon.
        float lateral=abs(roadUV.x*4.);
        float wheel=abs(abs(lateral-1.39)-.71);
        float polish=(1.-smoothstep(.055,.31,wheel))*(.8+.38*cloud84);
        float pores=mottled84(ground84*62.);
        float fine=1.-smoothstep(.006,.029,footprint84);
        detail84=.115*cloud84+.132*chalk84+.19*grain84*fine84
          +(.32*pores+.174*smoothstep(.29,.45,pores))*fine-.104*polish;
        // Dark aggregate and pale flecks appear where traffic has worn
        // the binder. Keep the lane edge continuous around curves.
        float scatter=speck84(floor(ground84*143.))-.5;
        float sharp=1.-smoothstep(.003,.015,footprint84);
        detail84+=sharp*(.36*scatter+.21*smoothstep(.32,.49,scatter));
        detail84-=.071*polish*(1.+cloud84)+.068*smoothstep(1.99,2.52,lateral);
        float wet=cloud28.z*smoothstep(-.31,.32,cloud84-.17*polish);
        diffuseColor.rgb*=1.-.27*wet;
        diffuseColor.rgb+=.018*wet*rim28.rgb;
      }else if((abs(loopPosition.y-.079)<.0002 || abs(loopPosition.y-.073)<.0002)
               && albedo84.r>.59 && albedo84.g>.35){
        // Zebra bars, stop lines and centre dashes share the same
        // aggregate as the carriageway. Preserve paint coverage at range.
        float wear=mottled84(ground84*16.)+.42*chalk84;
        float pock=smoothstep(.257,.459,wear+.31*grain84);
        float thin=(.085+.52*pock+.079*chalk84)*fine84;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.108,.116),thin);
        detail84+=.26*grain84*fine84;
      }else if(!leaf84 && loopPosition.y>.067 && loopPosition.y<.128){
        // Joint edges and weathering are already in the curb mesh. A second
        // square grid would cut across those edges on every curved section.
        // IMG_5115. The faculty walk is a separate raised strip of the
        // loop, above the base paving by the five bicycle stands.
        if(abs(ground84.x+322.14)<4.95 && ground84.y> -148.28 && ground84.y< -146.38 &&
           abs(loopPosition.y-.121)<.0002){
          vec2 pitch=vec2(.183,.103);
          vec2 brick=(ground84+vec2(322.14,145.25))/pitch;
          brick.x+=.5*mod(floor(brick.y),2.);
          vec2 ends=(.5-abs(fract(brick)-.5))*pitch;
          float aa=clamp(footprint84*.39,.0006,.022);
          float joint=1.-smoothstep(.002-aa,.002+aa,min(ends.x,ends.y));
          float blend=1.-smoothstep(.012,.051,footprint84);
          float tint=(speck84(floor(brick))-.5)*.265;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.253,.218,.172),.78);
          detail84+=blend*(tint-.38*joint);
        }
        float mineral=mottled84(ground84*vec2(47.,56.));
        detail84+=.19*mineral*(1.-smoothstep(.005,.032,footprint84));
        float damp=smoothstep(.08,.42,cloud84+.14*chalk84);
        diffuseColor.rgb*=1.-damp*(.052+.21*cloud28.z);
      }
      if(leaf84&&!crown92){
        vec2 curl=ground84+loopPosition.y*vec2(.731,-.624);
        detail84=.36*cloud84+.34*chalk84+.388*mottled84(curl*17.2)*fine84;
        diffuseColor.rgb+=vec3(.012,.015,.006)*cloud84*close84;
      }
      // Outside the four V-supported lounges the pale entrance slab
      // meets the charcoal bands. Use one paver grid across the join.
      bool forecourt=(abs(loopPosition.y-.043)<.0002||abs(loopPosition.y-.047)<.0002)&&
        ((ground84.x>50.9&&ground84.x<107.1&&ground84.y> -172.4&&ground84.y< -83.)||
         (ground84.x>188.&&ground84.x<235.&&ground84.y> -121.&&ground84.y< -89.));
      if(lounge&&abs(loopPosition.y-.0735)<.0002){
        // Rounded black gravel between the drain channels under the V legs.
        // Filter to a neutral grey instead of distant pixel-sized flecks.
        vec2 pebble=(ground84*mat2(.86,-.52,.52,.86))*vec2(24.4,31.2);
        pebble.x+=.5*mod(floor(pebble.y),2.);
        vec2 cell=floor(pebble);
        float seed=speck84(cell);
        vec2 grain=fract(pebble)-.5+.34*(vec2(seed,speck84(cell.yx+19.))-.5);
        float radius=length(grain*vec2(.86+.33*seed,1.12-.26*seed));
        float bed=1.-smoothstep(.29,.476,radius);
        float fine=1.-smoothstep(.005,.031,footprint84);
        detail84+=fine*(bed*(.68+.61*seed-.71*grain.y)-.55);
      }
      if((service||dorm||forecourt)&&!leaf84){
        // Powder-coated metal and the interior of the glazed stair have
        // much less grain than aggregate. Let the finish meet the soffit.
        detail84*=.27*(1.-smoothstep(.57,1.95,loopPosition.y));
        bool arcade=abs(loopPosition.y-.026)<.0002;
        if(forecourt||(dorm&&(arcade||abs(loopPosition.y-.0645)<.001))){
          vec2 size=forecourt?vec2(.956,.48):(arcade?vec2(.882,.441):vec2(.62));
          vec2 flag=ground84/size;
          vec2 aa=clamp(.43*fwidth(flag),vec2(.0007),vec2(.27));
          vec2 seam=1.-smoothstep(.004-aa,.004+aa,abs(fract(flag+.5)-.5));
          float joint=max(seam.x,seam.y)*(1.-smoothstep(.016,.071,footprint84));
          detail84+=(forecourt?.14:.08)*(speck84(floor(flag))-.5)-(forecourt?.46:.33)*joint;
          if(arcade||forecourt)detail84+=.091*grain84*fine84+.041*chalk84;
        }
      }
      diffuseColor.rgb*=1.+detail84*close84;
    }
    if(ground84.x>202.595&&ground84.x<208.37&&abs(loopPosition.y-.079)<.0007&&
       ((ground84.y>=25.875&&ground84.y<=46.179)||(ground84.y>=56.963&&ground84.y<=85.214))){
      float fine=1.-smoothstep(.008,.042,footprint84);
      float flock92=mottled84(ground84*3.168)+fine*mottled84(ground84*13.196);
      diffuseColor.rgb*=1.24+.365*flock92;
      diffuseColor.rgb+=vec3(.03,.038,.014)*fine*smoothstep(.614,.97,speck84(floor(ground84*29.)));
    }
    // Blue aggregate surrounding the four trees in F004 and F035.
    // Keep the grass, coping and already surveyed expansion joints
    // separate. Continuous metre coordinates avoid sector seams.
    if(ground84.x>143.16&&ground84.x<178.12&&ground84.y>272.01&&ground84.y<289.78&&
       abs(loopPosition.y-1.296)<.00027){
      vec2 pl=ground84-vec2(160.62,260.2);
      float width92=abs(pl.x);
      float side92=min(abs(width92-8.715),abs(width92-12.525));
      float edge92=min(side92,abs(width92-17.42));
      float cross92=min(abs(pl.y-14.79),abs(pl.y-24.35));
      bool flank=pl.y>14.788&&pl.y<24.352;
      float border=flank?edge92:min(cross92,abs(pl.y-11.83));
      float margin=(1.-smoothstep(.021,.24,border));
      float fine=1.-smoothstep(.022,.092,footprint84);
      float grain=speck84(floor(ground84*83.))-.5;
      float fleck=mottled84(ground84*6.83);
      if(albedo84.b>albedo84.g){
        vec2 stripe=flank?pl.yx:pl.xy;
        float wear=mottled84(stripe*vec2(.358,1.7));
        float sweep=mottled84(stripe*vec2(1.93,16.34));
        float value=.969+.199*wear+.092*fleck+.125*sweep*fine;
        vec3 aggregate=albedo84*vec3(.726,.889,.988);
        aggregate+=vec3(.034,.024,.016)*.758*(.65+wear);
        aggregate*=value*(1.-.16*margin)+.57*grain*fine;
        diffuseColor.rgb=mix(diffuseColor.rgb,aggregate,.929);
      }else if(leaf84){
        float spots=mottled84(pl*.767);
        diffuseColor.rgb*=vec3(1.284,1.086,1.023)*(.97+.261*spots-.136*margin);
        diffuseColor.rgb+=vec3(.056,.033,.008)*smoothstep(.73,.987,grain+.5)*fine;
      }
    }
    bool vc92=ground84.x>203.24&&ground84.x<254.1&&ground84.y>118.47&&ground84.y<145.26;
    bool cc92=ground84.x>131.74&&ground84.x<197.64&&ground84.y> -1.77&&ground84.y<34.57;
    if((vc92||cc92)&&!leaf84&&loopPosition.y<.541){
      vec2 tile=ground84*(vc92?vec2(1.058,1.774):vec2(1.00334,2.00668));
      vec2 aa=clamp(fwidth(tile),vec2(.0007),vec2(.5));
      vec2 groove=(1.-smoothstep(vec2(.003),aa*.79+.004,abs(fract(tile+.5)-.5)))*(1.-smoothstep(vec2(.101),vec2(.37),aa));
      float grey=.875+.156*speck84(floor(tile));
      grey*=1.-(vc92?.179:.184)*max(groove.x,groove.y);
      diffuseColor.rgb*=grey*(vc92?vec3(.907,.752,.723):vec3(.707,.783,.897));
    }
    vec2 projected84=ground84+sun28.xz*min(11.,4.1/max(.25,sun28.y));
    vec4 occ84=textureLod(relief57,projected84*vec2(3./2560.,3./1920.)+.5,1.28);
    float shade84=smoothstep(.027,.168,occ84.g);
    if(shade84>.01 && close84>.01)
      shade84*=.85+close84*(.65*mottled84(projected84*3.86)+.43*mottled84(projected84*10.8));
    float cover84=(.432*shade84+.277*smoothstep(.013,.236,occ84.r))
      *(1.-smoothstep(91.,145.,depth84))*(1.-cap28.w)*(1.-cloud28.x*.8);
    if(slope92.w>.01){
      float shade92=projected92(loopPosition,.218);
      if(vc92 && loopPosition.y<.529){
        // Sub-texel blades cast long, filtered shadows at a low sun.
        vec2 screen=ground84+(7.32-loopPosition.y)*sun28.xz/max(.143,sun28.y);
        if(screen.x>207.518&&screen.x<253.69&&screen.y>120.08&&screen.y<143.972){
          vec2 bar=(screen-vec2(213.68224,120.123))/vec2(3.06132,.2243113);
          vec2 fr=clamp(fwidth(bar),vec2(.013),vec2(.4));
          vec2 d=abs(fract(bar+.5)-.5);
          vec2 shadow92=1.-smoothstep(vec2(.035,.221)-.52*fr,vec2(.056,.268)+.52*fr,d);
          float stripe92=mix(.224+.639*shadow92.y,.54,smoothstep(.38,.956,fwidth(bar.y)));
          shade92=max(shadow92.x,stripe92);
        }
        // The long morning shadows of the seven slender supports are
        // narrower than the diagonal texel footprint. Project the actual
        // post widths onto the upper landing before integrating the penumbra.
        if(sun28.z>.29&&sun28.x>.49&&sun28.y<.285&&ground84.y>136.29&&
           ground84.y<143.933&&ground84.x>=204.75&&ground84.x<248.19){
          float ratio92=sun28.x/sun28.z;
          float ray92=(144.513-ground84.y)/sun28.z;
          float y92=loopPosition.y+sun28.y*ray92;
          float x92=ground84.x+sun28.x*ray92;
          float step92=clamp(floor((x92-213.68224)/3.06132+.5),.0,6.);
          float offset92=abs(x92-213.68224-3.06132*step92);
          float r92=.147+.205*ratio92;
          float feather92=.018+.009*ray92+.46*min(.3,fwidth(x92));
          float plinth92=1.-smoothstep(1.14,1.272,y92);
          float post92=1.-smoothstep(r92-feather92,r92+feather92,offset92);
          float within92=smoothstep(212.44,213.58,x92)*(1.-smoothstep(232.41,233.673,x92));
          float shape92=max(post92,plinth92*within92);
          shape92=max(shape92,1.-smoothstep(r92-feather92,r92+feather92,abs(x92-250.418)));
          float use92=(1.-smoothstep(3.79,4.81,y92))*smoothstep(136.29,136.81,ground84.y);
          shade92=mix(shade92,max(shape92,shade92*.237),use92);
        }
        // Stop the blade projection where the west end wall blocks it.
        if(ground84.x<211.415&&sun28.x>.01){
          vec2 wall92=loopPosition.yz+sun28.yz*((211.415-ground84.x)/sun28.x);
          if(wall92.x<6.94&&wall92.y>122.445&&wall92.y<136.27)shade92=1.;
        }
      }
      cover84=mix(cover84,.879*shade92*(1.-.822*cloud28.x),slope92.w);
    }
    if(cc92)cover84*=.703;
    // Vertical panels on the north service wall and the arcade already
    // face away from the sun. The ground projection used to stop abruptly
    // 1.97 m up each wall. Ease it into the diffuse sky fill instead.
    if(service)cover84*=1.-smoothstep(.08,1.91,loopPosition.y);
    if(dorm)cover84*=mix(.78,.49,smoothstep(.052,.18,loopPosition.y))*
                     (1.-smoothstep(.08,1.56,loopPosition.y));
    // Filtered sky fill under the clipped island crown.
    if(crown92)cover84*=.64;
    if(vc92&&loopPosition.y>.492&&loopPosition.y<.51){
      float warm92=(1.-cloud28.x)*(1.-smoothstep(.22,.51,sun28.y))*(1.-cap28.w);
      vec3 tint92=mix(vec3(.668,.69,.767),vec3(2.109,1.643,1.264),1.-cover84);
      diffuseColor.rgb*=mix(vec3(1.),tint92,warm92);
    }
    diffuseColor.rgb*=vec3(1.)-vec3(.987,.934,.814)*cover84*(1.-smoothstep(178.,214.,depth84));
  }
`;
const haze=`
  #ifdef USE_COLOR_ALPHA
    // Opaque masonry carries baked light falloff in the unused alpha
    // byte. Only the actual lamp faces reach zero. Keep night fill local.
    if(vColor.a<.999){
      float lamp=1.-vColor.a;
      vec3 warm=sqrt(vColor.rgb)*vec3(1.,.921,.786);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,warm,cap28.w*lamp);
      if(lamp>.992)gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.962,.872),.73);
    }
  #endif
  if(starry93>.5){
    vec2 shade93=texture2D(pools93,loopPosition.xz*vec2(2.5/2048.,2.5/1536.)+.5).rg;
    gl_FragColor.rgb=gl_FragColor.rgb*vec3(.67,.78,1.08)*(1.-.48*shade93.g)+vec3(.59,.354,.11)*shade93.r;
  }
  // The shared offscreen image carries display-space facade colours.
  // Standard materials would otherwise contribute linear RGB to it.
  if(cameraPosition.y<-.035||(cameraPosition.x>184.&&cameraPosition.z<136.2&&loopPosition.z>136.2&&
     abs(cameraPosition.z-eye28.z)>.21))gl_FragColor=sRGBTransferOETF(gl_FragColor);
  float dist84=length(cameraPosition-loopPosition);
  vec3 sight92=normalize(loopPosition-cameraPosition);
  vec3 sunDir92=normalize(sun28.xyz);
  float rim92=pow(max(dot(sight92,sunDir92),.0),5.36);
  float early92=(1.-smoothstep(.27,.535,sunDir92.y))*(1.-cloud28.x)*(1.-cap28.w);
  if(loopPosition.z>151.33&&loopPosition.z<165.1&&loopPosition.y<.16){
    float south92=smoothstep(103.,127.,loopPosition.x)*(1.-smoothstep(210.,224.,loopPosition.x));
    gl_FragColor.rgb*=mix(vec3(1.),vec3(1.21,1.073,.963),early92*south92);
  }
  if(loopPosition.x>131.74&&loopPosition.x<197.64&&loopPosition.z> -1.77&&loopPosition.z<34.57&&
     abs(loopPosition.y-.063)<.00024){
    // F658/672/685. Diffuse sky bounce and the projecting bright
    // cladding opposite. Rough flags only return the broad value
    // and the rhythm of the window head. Trace to the real elevation.
    vec3 ray=vec3(sight92.x,-sight92.y,sight92.z);
    float rough=mottled84(loopPosition.xz*3.14);
    float variation=.03*mottled84(loopPosition.xz*.563)+.073*rough;
    vec3 stone=gl_FragColor.rgb;
    float day=1.-cap28.w;
    vec3 diffuse=mix(stone,stone*vec3(.918,.929,.987)+vec3(.066,.066,.079),day*.91);
    if(ray.x<-.012&&ray.y>.001){
      vec3 hit=loopPosition+ray*((126.57-loopPosition.x)/ray.x);
      float blur=.635+.076*max(.0,hit.y)+rough*.622;
      vec2 end=vec2(min(hit.z-28.238,76.87-hit.z),min(hit.y-9.51,22.83-hit.y));
      float pane=smoothstep(-blur,blur,end.x)*smoothstep(-blur,blur,end.y);
      float trim=smoothstep(17.36,19.67,hit.y);
      float highlight=pane*(.071+.097*trim)*(.931+.631*rough);
      // Scattered glints on the rough face of the flags, split by
      // individual saw cuts. Trace to the real 33-bay lattice, so
      // the highlights travel with the eye and the morning sun.
      vec2 block=floor(loopPosition.xz*vec2(1.00334,2.00668));
      float ragged=speck84(block+.37)-.5;
      float projected=(hit.z-28.34)/1.46833;
      float film=.493+.485*cos((projected+.23*rough)*1.571);
      film*=1.-smoothstep(.688,2.4,fwidth(projected));
      vec3 spec=vec3(-ray.x,ray.y,ray.z);
      float nearSun=pow(max(.0,dot(spec,sunDir92)),22.);
      float wash=smoothstep(12.8,20.1,hit.y+.41*ragged);
      float facets=.892+.303*ragged+.752*rough;
      highlight+=pane*facets*(.019+.133*wash+film*.242)*(.242+.758*nearSun)*early92;
      diffuse+=vec3(.983,.968,1.)*highlight*day*(1.-cloud28.x*.688);
    }
    gl_FragColor.rgb=diffuse*(1.+variation);
  }
  if(loopPosition.x>121.05&&loopPosition.x<122.42&&loopPosition.z>45.244&&loopPosition.z<77.529&&
     abs(loopPosition.y-3.288)<.0007){
    // Soft reflected paving light under the library fascia. Preserve
    // the existing transverse seams and the actual folding joints.
    vec2 p=loopPosition.xz;
    float a=smoothstep(121.1,122.419,p.x);
    float panel=fract((p.y-45.247)*32./32.273);
    float line=smoothstep(.001,.008+fwidth(p.y),min(panel,1.-panel));
    float bend=mottled84(p*.713)*.032+.011*mottled84(p*18.);
    gl_FragColor.rgb=(mix(vec3(.207,.226,.233),vec3(.405,.393,.37),a)+bend)*
      (.693+.307*line)*(1.-.78*cap28.w);
  }
  if(loopPosition.x>121.15&&loopPosition.x<126.89&&loopPosition.z>28.07&&loopPosition.z<77.58){
    float day=1.-cap28.w;
    // Bright outer edges of the thin bronze blades, separated by
    // the dark reveals of the tall glazing. No glow in the lintel.
    if(loopPosition.x>122.126&&loopPosition.x<122.395&&loopPosition.y>3.456&&
       loopPosition.y<7.462&&loopPosition.z>45.247&&loopPosition.z<77.52){
      float shine=.62+.38*speck84(floor(loopPosition.zz*vec2(.679,6.37)));
      float narrow=smoothstep(.508,.948,abs(sight92.x));
      float front=1.-smoothstep(.0006,.0036,fwidth(loopPosition.x));
      vec3 blade=gl_FragColor.rgb*(.741+.224*front);
      blade+=vec3(.334,.298,.231)*front*shine*day*(.73+.27*narrow);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,blade,day);
    }
    if(loopPosition.y>17.684&&loopPosition.y<18.476){
      vec3 jewel=mix(vec3(.128,.167,.239),vec3(.281,.304,.489),
                       smoothstep(.1,.865,abs(sight92.x)));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,jewel,day*.913);
    }
    if(loopPosition.y>3.22&&loopPosition.y<3.581&&loopPosition.x>122.362&&loopPosition.z>45.18){
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.835,.822,.758),day*.812);
    }
  }
  if(moat92||loopPosition.z>281.&&abs(loopPosition.y-.039)<.00013){
    vec2 p=loopPosition.xz;
    float t=era28.x;
    float night=cap28.w;
    float day=1.-night;
    float wind=.69+.296*sin(.697*p.x-.844*p.y+.187*t);
    // Superpose small capillary waves on longer cross-ripples. Damp
    // frequencies below the pixel footprint before bending the ray.
    float swell=mottled84(p*vec2(.231,.89)+vec2(.043,.014)*t);
    float fine=1.-smoothstep(.027,.234,footprint84);
    vec2 q=p+vec2(.113,.291)*swell;
    vec2 wave=vec2(mottled84(q*vec2(4.81,10.91)-vec2(.571,1.23)*t),
                   mottled84(q.yx*vec2(7.414,1.38)+vec2(1.21,.751)*t));
    wave+=vec2(.33*sin(dot(q,vec2(2.78,23.6))-2.11*t),.39*cos(dot(q,vec2(7.79,-26.4))+.87*t))*fine;
    wave+=vec2(.174,.12)*swell;
    wave*=wind*(.26+.74*fine);
    vec3 n=normalize(vec3(.071*wave.x,1.,.079*wave.y));
    vec3 ray=reflect(sight92,n);
    float grazing=1.-clamp(abs(sight92.y),.0,1.);
    float skyPart=smoothstep(-.004,.58,ray.y);
    vec3 horizon=mix(rim28.rgb,cap28.rgb,skyPart);
    float rough=mottled84(p*vec2(.68,1.41)-vec2(.033,-.099)*t);
    float cover=projected92(loopPosition,.1)*slope92.w;
    float reflection=moat92?.253+.57*grazing*grazing:.234+.45*grazing;
    float light=(.768+.068*swell+.085*rough-.263*cover)*(1.-.825*night);
    vec3 bed=vec3(.065,.161,.173)*light;
    if(!moat92)bed=vec3(.045,.089,.078)*light;
    vec3 scene=horizon*vec3(.651,.799,.828)*(.589+.172*rough+.34*wave.y-.206*cover);
    if(moat92&&waterMode92.x==8.){
      vec4 clip=waterVP92*vec4(loopPosition,1.);
      vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
      float valid=smoothstep(-.004,.008,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
      float drift=.018+.021*cloud28.y;
      vec2 sample92=clamp(uv+(wave+.12*swell)*vec2(.48,1.)*drift,vec2(.001),vec2(.999));
      vec3 image=texture(waterImage92,sample92).rgb;
      float blend=valid*step(.01,clip.w);
      scene=mix(scene,image*vec3(.789,.894,.953),blend);
      reflection=mix(reflection,.32+.566*grazing*grazing,blend);
    }
    // The dark water absorbs under the banks. A narrow line of sun
    // breaks up along the wavelets without whitening the entire canal.
    float flash=pow(max(.0,dot(ray,sunDir92)),243.1);
    vec3 surface=mix(bed,scene,reflection);
    surface+=vec3(.885,.687,.422)*flash*(1.-cover)*day*(1.-cloud28.x);
    surface+=vec3(.019,.024,.022)*(wave.x+.537*wave.y)*day;
    // A narrow strip of sky opens between both banks when looking
    // lengthwise up the canal. Sample the broad lobe only at grazing
    // incidence. At bridge height keep the actual planar reflection.
    if(moat92){
      float sunward=pow(max(.0,dot(ray,sunDir92)),4.27);
      float gap=smoothstep(.41,.749,grazing)*smoothstep(.22,.597,sunward);
      gap*=1.-.63*smoothstep(.745,.99,cover);
      vec3 streak=mix(vec3(.674,.757,.841),vec3(.882,.845,.63),sunward);
      surface=mix(surface,streak*(.971+.116*rough),gap*early92);
    }
    gl_FragColor.rgb=surface;
  }
  if(loopPosition.z>320.&&abs(loopPosition.y-.039)<.0002){
    float waves=0.6*mottled84(loopPosition.xz*vec2(.4,2.1))+.8*mottled84(loopPosition.xz*.38);
    float specular=pow(max(.0,dot(reflect(sight92,vec3(0.,1.,0.)),sunDir92)),13.45);
    float reflected92=(.17+.34*rim92+specular*.63)*(.972+.252*waves);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.888,.672),clamp(reflected92*early92,.0,.95));
  }
  if(loopPosition.z>149.21&&loopPosition.z<154.68&&loopPosition.x< -61.&&
     loopPosition.x> -174.81&&loopPosition.y>15.99&&loopPosition.y<21.626){
    // F1095. The lacquered coping is nearly white, unlike the stone
    // below. The exposed cedar warms gradually towards the daylight.
    vec3 rgb92=gl_FragColor.rgb;
    if(abs(loopPosition.y-16.124)<.001&&loopPosition.x> -141.16){
      float grain92=mottled84(loopPosition.xz*vec2(.8,27.));
      gl_FragColor.rgb=mix(rgb92,vec3(.69,.363,.252)*(.754+.329*smoothstep(150.41,154.17,loopPosition.z)+.123*grain92),
                           .734*(1.-cap28.w));
    }else if(abs(loopPosition.y-20.441)<.0008||abs(loopPosition.y-20.49)<.0008||
             (loopPosition.x< -140.91&&loopPosition.y>16.394&&loopPosition.y<16.432)){
      gl_FragColor.rgb=mix(rgb92,vec3(.567,.598,.593),.881*(1.-cap28.w));
    }else if(rgb92.r>.48&&rgb92.g>.43){
      float paint92=smoothstep(.427,.741,rgb92.g);
      gl_FragColor.rgb=mix(rgb92,min(rgb92*vec3(1.131,1.166,1.239),vec3(.948)),
                           paint92*(1.-cap28.w));
    }
  }
  if(abs(loopPosition.y-13.005)<.0002&&loopPosition.x< -243.&&loopPosition.z< -14.){
    vec2 roof92=loopPosition.xz;
    vec2 u92=vec2(dot(roof92,vec2(.976,-.217)),dot(roof92,vec2(.217,.976)));
    float weather=.058*mottled84(u92*.537)+.093*mottled84(u92*3.33);
    float joint92=1.-smoothstep(.003,.046,abs(fract(u92.y*.79)-.5));
    gl_FragColor.rgb*=vec3(.779,.868,.96)*(.822+weather-.191*joint92);
  }
  vec3 mist84=mix(vec3(.734,.813,.859),rim28.rgb,.43+.46*max(cap28.w,rim28.w));
  float veil84=.067*smoothstep(66.,301.,dist84)+.218*smoothstep(199.,783.,dist84);
  // Aerial perspective cools distant massing and warms the silhouette
  // facing a low sun. The outer ground blends into the same horizon.
  if(loopPosition.z>189.&&loopPosition.y<.16){
    // Separate the public road, pale walk and dark sward even in a
    // backlit view. Do not affect the water sheets or the higher deck.
    float morning=1.-cap28.w;
    if(abs(loopPosition.y-.054)<.00015){
      float wear=.97+.139*mottled84(loopPosition.xz*.81);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.192,.199,.214)*wear,.734*morning);
    }else if(loopPosition.z>256.&&loopPosition.y<.016){
      gl_FragColor.rgb*=mix(vec3(1.),vec3(.491,.448,.403),morning);
    }
  }
  if(loopPosition.z>225.&&loopPosition.y<.141&&!moat92&&abs(loopPosition.y-.039)>.0002){
    vec2 m=loopPosition.xz;
    float lane=m.y-(252.95-.0514*m.x+.006*max(0.,-m.x));
    if(lane> -2.27&&lane<14.08&&m.x<112.){
      float veil=mix(.437,.786,.451+mottled84(m*vec2(.34,.309)));
      gl_FragColor.rgb*=mix(vec3(1.),vec3(.972,1.,.973)*veil,1.-cap28.w);
    }
    if(m.y>266.&&m.y<308.&&m.x>64.&&m.x<265.&&abs(m.x-160.62)>18.4){
      float flecks=.728+.176*mottled84(m*vec2(2.89,5.21))+.51*mottled84(m*.641);
      gl_FragColor.rgb*=mix(vec3(1.),vec3(.558,.541,.538)*flecks,1.-cap28.w);
    }
  }
  // Pale mineral path on the landing, thin dry silt at water level.
  if(loopPosition.z>260.&&loopPosition.z<298.&&loopPosition.x>66.&&loopPosition.x<276.){
    if(abs(loopPosition.y-.139)<.0003||loopPosition.y<.01)
      gl_FragColor.rgb*=vec3(.662,.68,.739);
    if(abs(loopPosition.x-160.62)<20.6&&loopPosition.y>1.12&&loopPosition.z>271.9){
      vec3 c=gl_FragColor.rgb;
      vec3 cobalt=vec3(.291,.493,.764)*(.983+.087*mottled84(loopPosition.zx*.948));
      if(c.b>1.184*c.r&&c.b>c.g&&c.g>c.r*1.14)c=mix(c,cobalt,.659*(1.-cap28.w));
      else if(loopPosition.z>286.34)c*=vec3(1.146,1.174,1.247);
      gl_FragColor.rgb=c;
    }
  }
  float region92=max(abs(loopPosition.x)/445.,abs(loopPosition.z)/345.);
  float back92=smoothstep(1.02,1.61,region92);
  float beyond92=smoothstep(720.,1482.,dist84);
  vec3 air92=mix(mist84,vec3(.728,.782,.816),.623*(1.-cap28.w));
  air92=mix(air92,mix(vec3(.719,.688,.677),vec3(1.,.758,.414),rim92),early92);
  // F004/035/093: cooler recessed balconies, warm solid cheeks
  // and vertical joints on the apartment silhouettes. The layer is
  // outside all campus geometry, with no new draws or texture maps.
  // F004, F093 and F1383 resolve the white piers on the low north
  // returns. Their glazing is geometry, so skip the distant balcony pattern.
  bool school92=loopPosition.x< -58.&&loopPosition.x> -381.&&
      loopPosition.z< -209.&&loopPosition.z> -552.;
  if(region92>1.066 && loopPosition.y>1.6&&!school92){
    vec3 axis92=cross(dFdx(loopPosition),dFdy(loopPosition));
    vec3 plane=axis92/max(.000001,length(axis92));
    vec3 face=abs(plane);
    // Use signed faces here. The west wall of a tower catches skylight
    // while its south return can still see the rising sun directly.
    float faceLight=dot(plane,sunDir92);
    float day=1.-cap28.w;
    float floor92=loopPosition.y*.288;
    float along92=face.x>face.z?loopPosition.z:loopPosition.x;
    float opening=(.59+.41*speck84(floor(vec2(along92*.112,floor92*.49))));
    float joint=1.-smoothstep(.032,.124+fwidth(along92)*.126,abs(fract(along92*.218)-.5));
    float band=1.-smoothstep(.27,.41+fwidth(floor92)*.41,abs(fract(floor92)-.5));
    float shade=mix(.816,1.267,smoothstep(.041,.524,faceLight));
    float ends92=smoothstep(507.,708.,loopPosition.x);
    float balcony=1.-smoothstep(.224,.291,abs(fract(along92*.061)-.614));
    vec3 cool=mix(vec3(.836,.853,.89),vec3(.528,.604,.711),ends92);
    vec3 lit=mix(vec3(1.31,1.028,.886),vec3(1.24,1.143,1.063),ends92);
    float fall=smoothstep(-.24,.32,faceLight);
    vec3 concrete=mix(cool,lit,fall);
    float stack=(.223+.489*ends92)*balcony;
    shade*=1.-.565*max(.311*joint,.619*band*opening)*(1.-face.y);
    shade*=1.-.257*stack;
    vec3 colour=gl_FragColor.rgb*concrete*shade;
    // At the skyline's angular scale, retain broad vertical recesses
    // and thin catches of light without making a second window grid.
    colour+=mix(vec3(.128,.067,.026),vec3(.211,.19,.158),ends92)*
        smoothstep(.11,.538,faceLight)*(.39+.61*joint)*(1.-.68*stack);
    colour+=vec3(.063,.063,.071)*(.92-.77*opening)*ends92*(1.-fall);
    // The low buildings retreat behind a dark line across the open
    // fields. Do not apply the tower's direct sun to that entire band.
    if(loopPosition.z< -507.&&loopPosition.x<583.){
      float line92=1.-smoothstep(16.,41.,loopPosition.y);
      colour=mix(colour,colour*vec3(.39,.446,.513),line92);
    }
    gl_FragColor.rgb=mix(gl_FragColor.rgb,colour,day);
  }
  float field92=back92*(.083+.17*beyond92);
  // F060–125 and F384–443 look almost parallel to the low sun. The
  // angular veil thickens with distance and leaves the near trees clear.
  float gilded=early92*pow(rim92,1.72)*smoothstep(184.,873.,dist84);
  field92+=.379*gilded;
  air92=mix(air92,vec3(1.,.745,.436),gilded*.696);
  if(region92>1.066&&loopPosition.y>1.6&&loopPosition.z>460.){
    field92+=.092*(1.-cap28.w);
  }
  if(school92&&loopPosition.y>0.){
    // The piers overlap, in contrast to the red end panels. Give the
    // large returns sky bounce, a shaded plinth and a softer roof value.
    vec3 n92=normalize(cross(dFdx(loopPosition),dFdy(loopPosition))+vec3(.000001));
    float sun92=clamp(dot(n92,sunDir92),0.,1.);
    float edge92=smoothstep(.15,11.,loopPosition.y);
    float face92=1.-.273*abs(n92.y);
    vec3 c92=gl_FragColor.rgb;
    float pale92=smoothstep(.405,.768,min(c92.g,c92.r));
    float rough92=mottled84(loopPosition.xz*.269+loopPosition.y*.177);
    c92*=face92*(.695+.24*edge92+.131*sun92+.055*rough92);
    c92+=pale92*vec3(.078,.081,.094)*edge92;
    gl_FragColor.rgb=mix(gl_FragColor.rgb,c92,1.-cap28.w);
  }
  if(loopPosition.y<.015&&loopPosition.z< -249.&&loopPosition.x> -407.&&loopPosition.x<615.){
    float stubble92=1.-smoothstep(390.,526.,-loopPosition.z);
    vec2 g92=loopPosition.xz;
    float parcel92=mottled84(g92*.116)+.42*mottled84(g92*.391);
    float coarse92=speck84(floor(g92*vec2(.024,.033)));
    float reed92=smoothstep(.028,.088,gl_FragColor.r-gl_FragColor.g);
    vec3 crop92=mix(vec3(.265,.284,.184),vec3(.663,.482,.262),reed92*stubble92);
    float day92=(1.-cap28.w)*smoothstep(255.,315.,-loopPosition.z);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,crop92*vec3(.793,.825,.846),
                            day92*(.136+.27*coarse92+.203*parcel92));
    gl_FragColor.rgb*=.853+.173*parcel92+.092*coarse92;
  }
  if(region92>1.14&&loopPosition.y<.01&&loopPosition.z< -259.){
    float fields=speck84(floor(loopPosition.xz*vec2(.032,.071)));
    gl_FragColor.rgb*=vec3(.778,.741,.594)*(.779+.338*fields);
  }
  veil84=.444*veil84+field92+early92*rim92*.116*smoothstep(136.,714.,dist84);
  if(loopPosition.z< -568.){
    float northern92=smoothstep(602.,861.,-loopPosition.z);
    float ridge92=smoothstep(1105.,1740.,dist84);
    float day92=(1.-cap28.w)*northern92;
    // F060..125 look beyond the near stubble into a lower, cooler
    // town silhouette. Merge the outer ground with the sky at the limit.
    float city92=smoothstep(-1.,16.,loopPosition.y);
    float offset92=mottled84(loopPosition.xz*vec2(.021,.011));
    vec3 distant92=mix(vec3(.313,.327,.321),vec3(.566,.558,.528),city92);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,distant92*(.839+.231*offset92),
                         day92*(.204+.158*ridge92));
    veil84+=day92*(.131+.39*ridge92);
  }
  if(region92>1.&&loopPosition.y<.05){
    float lots92=mottled84(loopPosition.xz*vec2(.0131,.021));
    float blocks92=speck84(floor(loopPosition.xz*vec2(.026,.047)))-.5;
    gl_FragColor.rgb*=1.-smoothstep(1.,1.44,region92)*(.16-.273*lots92-.226*blocks92);
  }
  gl_FragColor.rgb=mix(gl_FragColor.rgb,air92,clamp(veil84+cloud28.w*.59*smoothstep(14.,194.,dist84),0.,.91));
`;
function weatherStone(shader,air,relief){
  for(const k of ['sun28','cloud28','cap28','rim28','era28','eye28','starry93','pools93'])shader.uniforms[k]=air[k];
  for(const k of ['casters92','slope92','pixel92'])shader.uniforms[k]=air[k];
  for(const k of ['waterImage92','waterMode92','waterVP92'])shader.uniforms[k]=air[k];
  shader.uniforms.relief57=relief;
  shader.vertexShader='varying vec2 roadUV; varying vec3 loopPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nloopPosition=position; roadUV=uv;');
  shader.fragmentShader=common+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+materialField)
    .replace('#include <colorspace_fragment>','#include <colorspace_fragment>\n'+haze);
}

function stoneFinish(mat,air,relief){
  mat.onBeforeCompile=shader=>weatherStone(shader,air,relief);
}

// Both thin surfaces share the static loop geometry and its distance
// culling. A single blend per face, without a transmission render target.
function courtFinish(net,air){
  const mat=new T.MeshBasicMaterial({name:net?'Pitch wire':'Recessed glass',
    side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false});
  mat.forceSinglePass=true;
  mat.customProgramCacheKey=()=>net?'field-wire':'arcade-glass';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.cap28=air.cap28;
    shader.uniforms.cloud28=air.cloud28;
    const vars='varying vec3 localPoint,localNormal;\n';
    shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nlocalPoint=position;localNormal=normal;');
    shader.fragmentShader=vars+'uniform vec4 cap28,cloud28;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>','#include <color_fragment>\n'+(net?`
      vec2 p=vec2(abs(localNormal.z)>.5?localPoint.x:localPoint.z,localPoint.y);
      vec2 grid=vec2(p.x+p.y,p.x-p.y)*mix(10.6,5.9,step(2.14,p.y));
      vec2 fw=max(fwidth(grid),vec2(.001));
      vec2 line=1.-smoothstep(vec2(.0),.039+fw*.63,abs(fract(grid+.5)-.5));
      line=mix(line*min(vec2(1.),.064/fw),vec2(.036),smoothstep(vec2(.11),vec2(.67),fw));
      float fade=1.-smoothstep(53.,105.,distance(cameraPosition,localPoint));
      diffuseColor=vec4(vec3(.024,.071,.055)*(1.-.78*cap28.w),
        (.84*max(line.x,line.y)+.031)*fade);
      `:`
      vec3 incident=normalize(localPoint-cameraPosition);
      vec3 ray=reflect(incident,localNormal);
      float edge=pow(max(0.,1.-abs(dot(incident,localNormal))),3.);
      float sky=smoothstep(-.082,.285,ray.y);
      vec3 reflected=mix(vec3(.046,.089,.111),vec3(.385,.572,.745),sky);
      if(localPoint.z< -100.&&abs(localNormal.z)>.99){
        // Intersect the facing wall in world metres. Keep the opposite
        // 3.5 m window bays moving with the eye rather than the pane.
        bool north=ray.z<0.;
        bool east=localPoint.x>150.;
        vec2 span=east?(north?vec2(173.282,246.838):vec2(169.776,248.132)):
                       (north?vec2(44.512,134.953):vec2(31.034,123.084));
        float front=east?(north?-153.744:-136.233):(north?-144.123:-128.345);
        float depth=abs(front-localPoint.z);
        vec2 hit=localPoint.xy+ray.xy*depth/max(.02,abs(ray.z));
        vec2 pitch=vec2(north?3.44:(east?3.62:3.54),4.95);
        vec2 cell=abs(fract((hit-vec2(span.x,4.30))/pitch)-.5)*pitch;
        vec2 blur=clamp(.124+.96*fwidth(hit),vec2(.125),vec2(.96));
        vec2 pane=1.-smoothstep(vec2(1.04,1.43)-blur,vec2(1.04,1.43)+blur,cell);
        float wall=smoothstep(-.24,.24,min(hit.x-span.x,span.y-hit.x))
                   *smoothstep(-.19,.19,min(hit.y-4.30,19.16-hit.y));
        vec3 limestone=mix(vec3(.486,.531,.559),vec3(.053,.102,.152),pane.x*pane.y);
        reflected=mix(reflected,limestone,wall*.51);
      }
      reflected=mix(reflected,vec3(dot(reflected,vec3(.3,.59,.11))),cloud28.x*.58);
      float upper=smoothstep(4.2,5.,localPoint.y);
      diffuseColor.rgb*=reflected*(1.-.91*cap28.w);
      diffuseColor.a=.217+.102*sky+.285*edge+.091*upper;
      `));
  };
  return mat;
}

// Submit both LoopStone targets while the binary model is still in flight.
// The two proxies are never rendered. Reuse the real callback and light
// layers so Three's program keys match without hand-written cache overrides.
export function primeLoop(renderer,camera,world,air,target){
  const geometry=new T.BufferGeometry(),proxies=[],pending=[];
  // Match COLOR_0 (VEC4) of the opaque GLB primitives, including alpha.
  geometry.setAttribute('color',new T.BufferAttribute(new Uint8Array(4),4,true));
  function prepare(){
    const mat=new T.MeshLambertMaterial({name:'LoopStone',side:T.DoubleSide,vertexColors:true});
    stoneFinish(mat,air,{value:null});
    proxies.push(mat);
    const ready=renderer.compileAsync(new T.Mesh(geometry,mat),camera,world);
    pending.push(ready.catch(()=>{}));
  }
  prepare();
  if(target){
    const before=renderer.getRenderTarget();
    try{renderer.setRenderTarget(target);prepare();}
    finally{renderer.setRenderTarget(before);}
  }
  return ()=>Promise.all(pending).then(()=>{
    geometry.dispose();
    for(const mat of proxies)mat.dispose();
  });
}

export async function installLoop(world,loader,data,air,relief,lakeLayer,readingLayer,plazaLayer,visitorLayer,canalLayer,galleryLayer){
  const file=await art('pack/loop83.bin');
  if(!file.ok)throw Error('Campus loop '+file.status);
  const bytes=await file.arrayBuffer();
  const expected=data.assets['loop83.bin'];
  if(bytes.byteLength!==expected.bytes)throw Error('Truncated campus loop');
  if(crypto.subtle){
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
    if(hash!==expected.sha256)throw Error('Campus loop revision mismatch');
  }
  const {scene}=await parseCampus119(loader,bytes);
  const list=[],materials=new Map(),sources=new Set();
  scene.name='CampusLoop84';
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry;
    g.computeBoundingSphere();
    if(!g.boundingBox)g.computeBoundingBox();
    const {radius,center}=g.boundingSphere;
    const layer=o.name[0];
    list.push({o,radius,center,background:layer==='H',far:layer==='L'?230:layer==='M'?102:46});
    const input=o.material;
    sources.add(input);
    const net=o.name.startsWith('M_PitchMesh');
    const key=net?'PitchMesh':o.name.startsWith('L_CourtGlass')?'CourtGlass':input;
    if(key!==input){
      if(!materials.has(key))materials.set(key,courtFinish(net,air));
    }else{
      if(layer==='L'&&!input.map&&!input.transparent)roadCoordinates(g);
      if(!materials.has(key)){
        const mat=new T.MeshLambertMaterial({name:input.name,side:T.DoubleSide,vertexColors:true,
          color:input.color,map:input.map,transparent:input.transparent,opacity:input.opacity,depthWrite:!input.transparent});
        if(!input.map&&!input.transparent)stoneFinish(mat,air,relief);
        materials.set(key,mat);
      }
    }
    o.material=materials.get(key);
    o.matrixAutoUpdate=false;o.updateMatrix();o.castShadow=false;o.receiveShadow=false;
  });
  for(const input of sources)input.dispose();
  sources.clear();
  world.add(scene);
  // A road tile can be 150 m long but only a few metres wide. A sphere
  // alone reaches far across the lens. Cache the distance band separately
  // and test the actual world bounds on *every* turn, even when stationary.
  scene.updateMatrixWorld(true);
  scene.traverse(node=>{node.matrixAutoUpdate=false;node.matrixWorldAutoUpdate=false;});
  // The ring road and every child are fixed in world space. Camera
  // changes still update draw ranges, but never these transforms.
  parkTransforms113(scene);
  for(const item of list){
    const {o}=item;
    item.box=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).expandByScalar(.04);
    // Only the opaque stone overlay keeps the stock Lambert position path.
    // Opt out if stoneFinish ever changes positions or starts clipping.
    if(o.material.name==='LoopStone'&&!o.material.map&&!o.material.transparent)
      o.userData.pavingBounds=item.box;
    // Keep the rooted silhouette and west roof edges attached to
    // their reflections. Only dry, static, untextured cells by the pond.
    const {min,max}=item.box;
    if(min.z<296.&&max.z>173.&&!o.material.transparent&&!o.material.map&&
       (!item.background||/^H0[1-5]/.test(o.name)))o.layers.enable(canalLayer);
    if(!item.background&&min.x< -153.&&max.x> -263.&&min.z< -6.&&max.z> -54.&&
       !o.material.transparent&&!o.material.map)o.layers.enable(lakeLayer);
    if(!item.background&&min.x<283.&&max.x>189.&&min.z<204.&&max.z>136.&&
       !o.material.transparent&&!o.material.map)o.layers.enable(visitorLayer);
    if(!item.background&&min.x<177.&&max.x> -115.&&min.z<28.4&&max.z> -89.&&
       !o.material.transparent&&!o.material.map)o.layers.enable(galleryLayer);
    if(!item.background&&min.x<151.&&max.x>50.&&min.z<78.&&max.z>18.&&
       !o.material.transparent&&!o.material.map){
      o.layers.enable(readingLayer);
      o.layers.enable(plazaLayer);
    }
    o.frustumCulled=false;
  }
  // The survey is fixed. Refresh the distance band only when its
  // original invalidation condition changes. Every turn still tests the
  // real frustum, and both passes keep the original scene order.
  const trim=staticTrimmer(list.map(item=>item.o));
  for(const item of list)item.trimmable=trim.accepts(item.o);
  const nearby=new Array(list.length),visible=new Array(list.length);
  let count=0;
  let lastX=Infinity,lastZ=Infinity,prior,sky,high;
  const draw=(eye,active,low,perspective,frustum)=>{
    scene.visible=active;
    if(!active)return;
    const elevated=perspective&&!low&&eye.y>38;
    if(high!==elevated||prior!==low||sky!==perspective||(lastX-eye.x)**2+(lastZ-eye.z)**2>=.8){
      lastX=eye.x;lastZ=eye.z;prior=low;sky=perspective;high=elevated;
      count=0;
      for(const item of list){
        const {center,radius,far,background}=item;
        const x=eye.x-center.x,z=eye.z-center.z,r=radius+(high&&far===230?461:far*(low?.71:1));
        if(background?perspective:x*x+z*z<r*r)nearby[count++]=item;
        else item.o.visible=false;
      }
    }
    let n=0;
    for(let i=0;i<count;i++){
      const item=nearby[i],o=item.o;
      o.visible=!frustum||frustum.intersectsBox(item.box);
      if(o.visible&&item.trimmable)visible[n++]=o;
    }
    if(frustum&&n)trim(frustum,visible,n);
  };
  // This single shared PNG is already decoded. Let the renderer overlap
  // its first upload with the same campus warm-up as the site maps.
  draw.root=scene;
  draw.lettering=[...materials.values()].find(m=>m.name==='LoopLettering')?.map;
  return draw;
}
