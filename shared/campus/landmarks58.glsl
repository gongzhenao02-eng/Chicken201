float randomTile(vec2 v){
  vec3 q=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float strip(float dist58,float w,float pixel){
  return (1.-smoothstep(max(0.,w-pixel*.48),w+.64*pixel,dist58))*min(1.,1.8*w/max(.0001,pixel));
}
float box2(vec2 p,vec2 radius){
  vec2 d=abs(p)-radius;
  return length(max(d,0.))+min(max(d.x,d.y),0.);
}
float foot(vec2 p){
  return box2(abs(p)-vec2(3.18,2.086),vec2(.66,.51));
}
float shadowOnDeck(vec3 p,vec3 sun){
  // Intersections with the four supports and the tapered stem. Deliberately
  // keep the two crossing archways transparent to direct light.
  vec2 drift=sun.xz/max(.21,sun.y);
  vec2 base=p.xz+drift*(.81-p.y);
  float d=foot(base);
  d=min(d,foot(base+drift*.69));
  d=min(d,box2(abs(base+drift*1.52)-vec2(2.77,1.78),vec2(.76,.58)));
  d=min(d,box2(abs(base+drift*2.46)-vec2(2.2,1.35),vec2(1.,.74)));
  vec2 q=base+drift*3.29;
  float t=clamp(-dot(q,drift)/max(.001,dot(drift,drift)),0.,15.);
  float a=box2(q+drift*t,vec2(3.11,2.09)*max(.28,1.-.06*t));
  float wash=1.-smoothstep(-.16,.2,min(d,a));
  return max(wash,.51*(1.-smoothstep(.0,.29,foot(base))));
}
vec3 steel(vec3 p,vec3 n,vec3 v,vec3 sun,float dist,float ao,float satin,vec3 grain){
  vec3 ray=reflect(-v,n);
  float night=cap28.w,amber=rim28.w,cloud=cloud28.x;
  float slope=max(.001,max(abs(ray.x),abs(ray.z)));
  // Reflect the actual canopy and roof heights around the tower. Stable
  // world-space samples follow the viewing angle, daylight and season.
  float h=ray.y/slope;
  vec2 axis=ray.xz/slope;
  float tilt=h+(p.y-4.7)*.028;
  float blur=clamp(.28+1.5*satin+.026*dist+.04*p.y,.25,3.6);
  vec3 high=mix(rim28.rgb,cap28.rgb,smoothstep(.0,.8,ray.y));
  high=mix(high,vec3(.83,.86,.88),.65*cloud*(1.-night));
  high+=vec3(.179,.097,.029)*amber+vec3(.106)*pow(max(0.,dot(ray,sun)),8.);
  vec3 sky=high;
  if(tilt<.62&&h>-.86){
    vec3 leaf=era28.y==2.?vec3(.58,.48,.23):era28.y==3.?vec3(.41,.39,.32):vec3(.30,.435,.295);
    for(int i=0;i<5;i++){
      float j=float(4-i), range=9.+6.*j+2.6*j*j;
      vec2 heights=bank28(worldPos.xz+axis*range,blur+.24*j).rg*32.;
      float level=worldPos.y+range*h;
      float hit=smoothstep(-1.2,1.2,max(heights.r,heights.g)-level)*smoothstep(.6,2.6,max(heights.r,heights.g));
      vec3 building=mix(vec3(.38,.50,.56),vec3(.79,.8,.77),smoothstep(.3,.99,fract(level*.25)));
      vec3 reflected=mix(building,leaf,smoothstep(-.5,1.,heights.g-heights.r));
      reflected*=mix(vec3(1.),vec3(.25,.31,.45),night);
      sky=mix(sky,reflected,hit*(1.-smoothstep(.28,.62,tilt))*(.82-.055*j));
    }
  }
  vec3 lower=mix(vec3(.76,.751,.71),vec3(.17,.18,.22),night);
  sky=mix(sky,lower,smoothstep(.22,.65,-h));
  float value=dot(sky,vec3(.27,.59,.14));
  vec3 reflection=mix(vec3(value),sky,.35-.12*cloud);
  float bright=smoothstep(.23,.8,value);
  vec3 shine=mix(reflection*.61,reflection*.96+.031,bright);
  float fresnel=pow(1.-clamp(abs(dot(n,v)),.0,1.),3.);
  vec3 white=mix(vec3(.96,.961,.958),vec3(.56,.67,.84),night);
  // Recesses see the opposite fold or the shaded terrazzo under the vault,
  // while the outer arris receives a large soft card of open sky.
  float inner=(1.-smoothstep(.29,.49,max(abs(p.x)/8.45,abs(p.z)/5.7)))*(1.-smoothstep(3.19,4.66,p.y));
  float occluded=(1.-smoothstep(-.38,.18,dot(ray.xz,p.xz)/max(.6,length(p.xz))))*(1.-smoothstep(3.6,10.,p.y));
  float facet=clamp(.5+.5*dot(n.xz,normalize(vec2(-.63,.39))),0.,1.);
  float shadow=clamp(.246*inner+.184*occluded+.166*max(.0,-n.y),0.,.485);
  vec3 reflectedStone=mix(vec3(.394,.385,.374),vec3(.637,.614,.562),bright);
  shine=mix(shine,reflectedStone,inner*.28*(1.-night));
  float softness=smoothstep(6.,25.,p.y)*.14;
  float silver=.04+.086*fresnel+.87*satin+softness;
  float key=mix(.87,1.02,smoothstep(-.56,.73,dot(n,sun)));
  vec3 c=mix(shine,white*key,clamp(silver,0.,.95));
  c*=1.-shadow*(1.-.92*satin);
  c*=1.+.146*(facet-.5)*(1.-satin);
  c*=mix(vec3(1.),vec3(.42,.54,.71),night*.8);
  c*=mix(vec3(1.),vec3(1.05,.901,.747),amber);
  c*=1.+.028*grain.g+.016*grain.r;
  c+=vec3(1.,.942,.868)*pow(max(.0,dot(ray,sun)),162.)*(.54-.44*cloud);
  // Wash the flutes from the recessed lights. Preserve separate highlights
  // near the viewer, then average only the unresolved contrast at distance.
  float flood=exp(-.098*max(.0,p.y-1.15))*(.46+.48*ao+.36*facet);
  c+=night*vec3(1.,.829,.618)*(.41*flood+.119*exp(-.39*max(.0,p.y-.81)));
  c+=night*vec3(.046,.052,.074)*(.4+.6*facet)*smoothstep(1.,8.,p.y);
  c*=mix(.57+.39*ao,ao,1.-satin)*mix(.62,1.,smoothstep(.803,1.148,p.y));
  float fine=smoothstep(27.,94.,dist)*smoothstep(6.,23.,p.y)*(1.-satin);
  c=mix(c,mix(vec3(.721,.737,.758),vec3(.183,.192,.251),night),.52*fine);
  // Soft roll-off for metal reflecting a bright sky.
  return c/(1.+max(0.,max(c.r,max(c.g,c.b))-.955)*.91);
}
// Directional fibre, stone wash, mica and road grit, in metres. Each
// band vanishes as its projected width falls below a pixel.
vec4 mineral58(vec2 p){
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  float mid=1.-smoothstep(.012,.053,footprint);
  float fine=1.-smoothstep(.003,.012,footprint);
  float flecks=noise56(p*111.)-.5;
  float dust=noise56(p*37.+7.)-.5;
  vec2 r=mat2(vec2(.87,.49),vec2(-.49,.87))*p;
  float fibre=(noise56(r*vec2(91.,16.)+dust*.62)-.5)*mid;
  float wash=(noise56(p*7.2)-.5)*.59+(noise56(p*22.)-.5)*.32*mid;
  return .5+vec4(.76*fibre+.21*wash,wash,.61*flecks*fine+.32*dust*mid,.73*dust*mid+.31*flecks*fine);
}
vec3 granite(vec3 base,vec2 q,vec3 grain,float span){
  vec4 fine=mineral58(q*1.73)-.5;
  float m=mineral58(mat2(vec2(.71,-.71),vec2(.71,.71))*q*.924).g-.5;
  float l=.057*grain.g+.195*grain.b+.068*m+.432*fine.b;
  float stain=(1.-smoothstep(-.32,-.09,m+.32*grain.g))*.063;
  return base*(1.+l)-stain*vec3(.60,.61,.76);
}
vec3 brick(vec2 q,vec3 grain,float span){
  // Small setts follow the concentric stone course. The period is integral
  // on a full turn, including the branch cut of atan.
  float radius=length(q);
  float across=radius/.103;
  float around=atan(q.y,q.x)*(428./6.283185307)+.5*mod(floor(across),2.);
  vec2 st=vec2(around,across);
  float tile=randomTile(floor(st))-.5;
  vec2 edge=(.5-abs(fract(st)-.5))*vec2(.184,.103);
  float join=strip(min(edge.x,edge.y),.003,span);
  float wear=.143*grain.b+.165*grain.g;
  return tint*(1.+.21*tile*(1.-smoothstep(.033,.109,span))+wear-.42*join);
}
vec3 grass(vec2 q,vec3 grain,float span,vec3 n){
  vec3 base=vec3(.485,.587,.294);
  if(era28.y==1.)base=vec3(.396,.514,.237);
  if(era28.y==2.)base=vec3(.6,.625,.281);
  if(era28.y==3.)base=vec3(.663,.554,.384);
  vec3 drift=mineral58(q*.064).rgb-.5;
  vec4 blade=mineral58(mat2(vec2(.86,-.50),vec2(.50,.86))*q*.864+drift.g*.024)-.5;
  float tuft=grain.r*.25+grain.b*.074+.32*blade.r+.17*blade.g;
  float variation=.128*drift.g+.092*drift.b+.17*grain.g;
  base=mix(base,base*vec3(.71,.892,.74),.56*smoothstep(-.075,.23,drift.g+grain.b*.21));
  base=mix(base,base*vec3(.89,.96,1.04),.54)*(1.+tuft+variation);
  base*=.90+.1*smoothstep(2.4,3.03,length(q));
  if(q.y<0.)base*=.93+.07*smoothstep(1.03,1.25,abs(q.x));
  return base;
}
vec3 landmark58(vec3 cameraPosition,bool isOrthographic,vec3 viewAxis){
  vec3 p=role.x>=28.99?worldPos-vec3(166.1,0.,172.39):localPos;
  vec3 n=normalize(face);
  vec3 v=isOrthographic?normalize(viewAxis):normalize(cameraPosition-worldPos);
  if(dot(n,v)<0.)n=-n;
  vec3 sun=normalize(sun28.xyz);
  float d=distance(cameraPosition,worldPos);
  float span=clamp(max(length(dFdx(p)),length(dFdy(p))),.00001,2.);
  float k=floor(role.x+.01),ao=role.y;
  float night=cap28.w,amber=rim28.a,wet=cloud28.z,cloud=cloud28.x;
  bool gate=worldPos.x>0.&&worldPos.z<156.;
  bool entry=worldPos.z>156.&&worldPos.x>0.;
  // Match the campus cutaway only for obstructing metal above the ground.
  // First-person photographs and gallery lenses never take this branch.
  if(campus_eye26.w>.0&&(k<1.5||(k>7.5&&k<10.5)||(entry&&((k>18.5&&k<23.5&&abs(p.z)<.51)||(k>30.5&&k<33.5))))){
    vec3 look=isOrthographic?v:normalize(cameraPosition-campus_eye26.xyz);
    vec3 rel=worldPos-campus_eye26.xyz;
    float along=dot(rel,look);
    float gap=length(rel-along*look);
    float clearance=isOrthographic?campus_eye26.w:1.05;
    if(along>.025&&gap<clearance)return vec3(-1.);
  }
  vec3 absN=abs(n);
  vec2 q=(absN.y>.67)?p.xz:(absN.z>absN.x?p.xy:p.zy);
  vec3 g=mineral58(q*.287).rgb-.5;
  vec3 col=tint;
  float direct=max(.0,dot(n,sun)),occlusion=0.;
  float radius=length(p.xz);
  if(k<1.5){
    col=steel(p,n,v,sun,d,ao,k,g);
  }else{
    if(k==36.){
      vec2 st=vec2(2.*(role.x-36.),role.y);
      st.y=(st.y-.5)*1.85+.5;
      ao=1.;
      col=mix(col,vec3(.953,.961,.976),texture(silk,st).r);
    }else if(k==31.){
      // Angled glazing catches a cool horizon above the dark sill.
      vec3 ray=reflect(-v,n);
      float fres=pow(1.-abs(dot(v,n)),3.);
      vec3 reflection=steel(p,n,v,sun,d,.96,.05,g);
      float band=smoothstep(-.14,.32,ray.y);
      float blind=1.-.16*smoothstep(.76,.86,fract((p.y+.11)*9.1))*(1.-smoothstep(.016,.06,span));
      col=mix(tint*.31,reflection*vec3(.716,.866,.936),.37+.4*fres+.124*band)*blind;
      col*=.82+.18*(1.-smoothstep(2.8,3.27,p.y));
    }else if(k==32.){
      col*=.96+.064*g.g;
      col+=.18*pow(max(0.,dot(n,normalize(sun+v))),55.);
    }else if(k==33.){
      col*=.986+.079*g.g+.035*g.r;
    }else if(k==34.){
      col*=.92+.184*g.g+.15*g.b+.29*(mineral58(p.xz*1.74).a-.5);
      col*=.94+.06*smoothstep(0.,.61,abs(abs(p.x)-32.67));
    }else if(k==29.||k==30.){
      // Mirror-bright tops, with dark edges reflecting the pavement.
      vec3 ray=reflect(-v,n);
      float sky=smoothstep(-.24,.28,ray.y);
      vec3 steel=mix(vec3(.389,.379,.357),vec3(.972,.977,.984),sky);
      float band=pow(max(.0,dot(ray,sun)),106.);
      if(k==29.){
        float r=clamp(ray.y,0.,1.);
        float grain=.025*g.b+.024*g.g;
        col=vec3(.477,.493,.51)+.28*steel+grain+.095*band+.039*r;
        col+=vec3(.036,.042,.053)*smoothstep(.13,.21,r);
      }
      else col=steel*(.49+.28*abs(n.z)+.19*g.g)+.33*band;
    }else if(k==27.||k==28.){
      vec2 size=k==27.?vec2(.61,.61):vec2(.81,.53);
      vec2 tc=(p.xz-vec2(.084,.17))/size;
      vec2 edge=abs(fract(tc+.5)-.5)*size;
      float joint=strip(min(edge.x,edge.y),.0054,span);
      float stone=randomTile(floor(tc+.5))-.5;
      vec4 grit=mineral58(p.xz*1.46)-.5;
      col*=1.+.145*stone+.145*grit.z+.155*g.g-.35*joint;
      if(k==27.){
        float time=era28.x*min(era28.w,.85);
        vec3 ripple=mineral58(p.xz*vec2(.164,.73)-vec2(.011,time*.174)).rgb-.5;
        vec3 reflection=reflect(-v,normalize(n+vec3(ripple.r,0.,ripple.g)*.064));
        float fresnel=pow(1.-clamp(dot(v,n),.0,1.),3.);
        vec3 sky=mix(rim28.rgb,cap28.rgb,smoothstep(.02,.77,reflection.y));
        vec2 tc=(worldPos.xz-reliefBounds.xy)*reliefBounds.zw;
        float bank=smoothstep(.05,.6,texture(coast,tc).r);
        float edge=smoothstep(.19,.57,texture(coast,tc+reliefBounds.zw*sun.xz*(.21/max(.4,sun.y))).r);
        float stream=sin(p.z*31.+time*3.3+g.g*1.8+p.x*.4);
        float damp=clamp(.53+.32*wet+.2*g.g+.08*grit.g+.16*ripple.b+.05*stream,0.,1.);
        col=mix(col*.903,col*vec3(.355,.476,.53)+sky*.298,damp);
        col+=vec3(.132,.169,.184)*fresnel*damp;
        col*=1.-.36*bank-.24*edge*(1.-cloud);
        col*=1.-joint*(.32+.64*damp);
        col+=pow(max(.0,dot(reflection,sun)),217.)*vec3(.65,.598,.409);
        col*=1.-.22*joint;
      }
    }else if(k==19.){
      vec4 veins=mineral58(q*vec2(.85,2.3))-.5;
      col*=1.+.25*veins.g+.195*veins.b+.116*veins.a+.081*g.b;
      col*=.82+.18*smoothstep(.04,.37,p.y);
    }else if(k==20.){
      vec3 ray=reflect(-v,n);
      col=col*(.674+.32*max(n.y,0.))+.126*max(.0,ray.y)+.11*pow(max(.0,dot(ray,sun)),41.);
    }else if(k==23.||k==26.){
      float spacing=k==23.?.712:.619;
      float coord=absN.x>absN.z?p.z:p.x;
      if(k==26.&&abs(p.x)>19.55)coord=p.z;
      col=granite(col,q,g,span)*(1.-.39*strip(abs(fract(coord/spacing+.5)-.5)*spacing,.004,span));
    }else if(k==24.){
      col+=.12*max(0.,reflect(-v,n).y);
      col*=.83+.17*clamp(n.z*.67+.46,.0,1.);
    }else if(k==25.){
      vec2 flag=vec2((role.x-25.)*2.,role.y);
      float mark=texture(silk,flag).r;
      ao=1.;
      vec3 drape=normalize(cross(dFdx(p),dFdy(p)));
      direct=.28+.65*abs(dot(drape,sun));
      col=mix(tint,vec3(.962,.971,1.),mark);
      col*=.96+.13*drape.x+.096*drape.y;
    }else if(k==3.||k==4.||k==13.||k==14.||k==18.){
      col=granite(col,q,g,span);
      if(k==14.){
        vec4 stone=mineral58(q*1.73)-.5;
        col*=.991+.63*stone.a+.18*stone.b+.11*g.g;
      }
      if(gate){
        if(k==18.){
          ao=1.;
          col*=mix(.19,1.,texture(engraving,vec2(2.*(role.x-18.),role.y)).r);
        }else if(absN.y<.25){
          float mortar=min(mod(q.x+.4125,.825),.825-mod(q.x+.4125,.825));
          float rain=mineral58(q*vec2(.34,.133)).g;
          col*=1.-.31*strip(mortar,.002,span)-.095*(1.-smoothstep(.06,.19,p.y+.142*rain));
        }
        if(n.y>.58){
          occlusion=shadowOnDeck(p,sun);
          col*=.73+.27*smoothstep(-.012,.255,foot(p.xz));
          col*=1.-.064*smoothstep(.05,.27,-g.b);
        }
      }else if(radius>10.9){
        float arc=atan(p.z,p.x)*15.2788745;
        col*=1.-.333*strip(abs(fract(arc+.5)-.5)*.74,.003,span);
      }else if(k==13.){
        col*=1.-.274*strip(abs(p.x),.0026,span);
      }
    }else if(k==8.){
      // Pale enamel. Soft sky fill, a narrow hot spot and a broad reflected lawn.
      float spec=clamp(dot(n,normalize(sun+v)),.0,1.);
      float base=clamp((p.y-1.568)*2.13,0.,1.);
      float dirt=mineral58(vec2(q.x*.32,q.y*.05)).g-.5;
      col*=.914+.086*base+.025*dirt+.02*g.g;
      // Less skylight where the next leaf overlaps the lower one.
      col*=.855+.145*smoothstep(.607,.98,ao);
      // The thin sheen on the rolled shell follows the top arc.
      float topArc=abs(length(p.xy-vec2(0.,2.12))-2.617);
      float gleam=(1.-smoothstep(.019,.063+span,topArc))*
                  smoothstep(3.36,4.719,p.y)*(1.-smoothstep(.36,.742,abs(p.z)));
      col+=vec3(.127,.129,.134)*gleam*(1.-cloud*.563);
      col+=vec3(.14,.128,.107)*(pow(spec,132.)+.45*pow(spec,16.))*(1.-cloud);
      col*=mix(vec3(1.),vec3(.952,.965,1.01),.75-.75*direct);
    }else if(k==11.){
      col=grass(p.xz,g,span,n);
      if(n.y<.7){n=normalize(vec3(p.x*.018,1.,p.z*.018));direct=max(0.,dot(n,sun));}
    }else if(k==12.){
      col=brick(p.xz,g,span);
    }else if(k==15.&&!gate&&radius>11.){
      if(entry){
        // Slots are filtered in metres, including at shallow road angles.
        float slit=strip(abs(fract(p.x*14.)-.5),.277,span*14.);
        float strap=strip(abs(fract((abs(p.x)-28.83)/.64+.5)-.5),.018,span/.64);
        col*=1.-.72*slit*(1.-strap);
        col+=.077*(1.-slit);
      }else{
        float band=abs(fract(p.y*61.+.5)-.5);
        col*=1.-.29*strip(band,.114,span*61.);
      }
    }else if(k==5.||k==10.||k==17.){
      col+=.19*pow(max(0.,dot(n,normalize(sun+v))),56.);
    }
    if(entry&&abs(p.x)>26.&&p.y<.13&&n.y>.72){
      vec2 drift=sun.xz/max(.38,sun.y);
      vec2 center=vec2(44.04,.915);
      float core=box2(vec2(abs(p.x),p.z)-center,vec2(3.19,1.86));
      vec2 a=p.xz+drift*4.18;
      vec2 b=p.xz+drift*1.76;
      float roof=box2(vec2(abs(a.x),a.y)-vec2(43.655,.915),vec2(3.94,2.38));
      float wall=box2(vec2(abs(b.x),b.y)-center,vec2(3.19,1.86));
      float island=box2(vec2(abs(p.x),p.z)-vec2(32.67,-.35),vec2(.932,.485));
      col*=.68+.32*smoothstep(.0,.48,min(core,island));
      occlusion=1.-smoothstep(-.12,.27,min(core,min(wall,roof)));
    }
    if(!gate&&!entry&&radius>2.375&&p.y<1.62){
      vec3 rel=vec3(p.x,p.y-2.12,p.z);
      float t=max(.0,-dot(rel,sun));
      occlusion=1.-smoothstep(2.405,2.667,length(rel+sun*t));
      float tree=smoothstep(1.7,5.2,32.*bank28(worldPos.xz+sun.xz*3.1/max(.35,sun.y),1.).g);
      occlusion=max(occlusion,tree*(.88+.41*g.b));
      col*=.792+.208*smoothstep(2.41,2.99,radius);
      if(p.z<0.&&abs(p.x)<.74&&radius<3.24){
        vec2 base=vec2(.026,-2.572);
        vec2 stem=base-sun.xz*.185/max(.4,sun.y);
        occlusion=max(occlusion,.77*segment28(p.xz,base,stem,.094));
      }
      if(radius>11.47&&radius<11.72&&p.y<.064)col*=.694;
    }
    float runner=0.;
    if(campus_eye26.w>0.&&n.y>.36)runner=runner28(worldPos,sun);
    float shade=occlusion*(1.-cloud*.78);
    float sky=.5+.5*n.y;
    vec3 fill=mix(vec3(.596,.636,.711),vec3(.741,.805,.904),sky);
    vec3 key=vec3(.364,.301,.206)*direct;
    vec3 diffuse=mix(fill+key,vec3(.84,.885,.926)*(.88+.12*sky),cloud*.9);
    diffuse*=mix(vec3(1.),vec3(.587,.666,.777),shade);
    diffuse*=mix(vec3(1.),campus_light26.rgb,amber*.84);
    diffuse=mix(diffuse,vec3(.221,.299,.445)*(.755+.32*sky),night);
    if(wet>.01&&n.y>.38){
      vec3 ray=reflect(-v,n);
      float wetGloss=clamp(.18+pow(max(0.,1.-abs(dot(n,v))),3.),0.,.59);
      if(k==11.)wetGloss*=.18;
      col=mix(col*(1.-.16*wet),mix(rim28.rgb,cap28.rgb,abs(ray.y)),wet*wetGloss);
    }
    col*=diffuse*ao;
    if(gate){
      float r=min(length(abs(p.xz)-vec2(2.81,2.92)),length(abs(p.xz)-vec2(4.07,1.98)));
      col+=night*vec3(.38,.235,.09)*exp(-r*2.28);
    }else if(entry){
      float column=abs(fract((p.x+.1)/3.03+.5)-.5);
      float beam=exp(-8.*column*column);
      if(p.y<.12&&n.y>.72&&abs(p.x)>26.){
        vec2 footing=vec2(abs(p.x)-38.54,p.z-3.69);
        col*=.66+.34*smoothstep(.013,.272,dot(footing,footing));
        vec2 light=vec2(abs(footing.x)-1.683,footing.y);
        float pool=max(.0,1.-dot(light,light)*.0137);
        col+=night*vec3(.185,.171,.132)*pool*pool;
      }
      if(k==31.)col+=night*vec3(.292,.234,.16)*smoothstep(.05,.94,p.y)*(1.-smoothstep(2.64,3.28,p.y));
      if(k==32.||k==33.)col+=night*vec3(.092,.08,.069)*ao;
      if(k>=19.&&k<=23.){
        float wash=(.25+.62*beam)*exp(-.35*abs(p.y-1.15));
        float center=1.-smoothstep(8.65,13.,abs(p.x));
        float gain=k==20.?.042:k==21.?.38:.81;
        col+=vec3(.751,.593,.395)*night*gain*(.174*center+wash*.83)*(.49+.55*ao);
        if(k==21.)col+=night*.45*tint;
      }else if(k==24.)col+=night*vec3(.236,.207,.168)*(.6+.4*n.x);
      else if(k==25.)col+=night*.31*col/max(.21,diffuse.r);
      else if(k==29.||k==30.)col+=night*vec3(.111,.087,.051)*max(.2,n.y);
      else if(k==28.&&abs(p.x)<18.95){
        vec2 lamp=vec2(mod(p.x+.83,1.66)-.83,p.z-19.81);
        col+=vec3(.427,.291,.177)*night*exp(-length(lamp)*3.45);
      }
    }else if(radius<4.7){
      float beam=abs(p.x-.12*sign(p.z));
      float l=smoothstep(1.38,2.05,p.y)*(1.-smoothstep(3.46,4.96,p.y));
      col+=night*vec3(.518,.406,.268)*l*exp(-1.38*beam)*ao;
    }
    // Existing lanterns by the crosswalk. Reuse their authored positions
    // for small contact shadows, pools of light and warm wet reflections.
    if(entry&&n.y>.72&&p.y<.12&&p.z>18.){
      vec2 path=vec2(p.x+.228-sign(p.x+.228)*3.349,p.z-29.532);
      vec2 corner=p.xz-vec2(-26.54,24.748);
      float lamp2=min(dot(path,path),dot(corner,corner));
      col*=.61+.39*smoothstep(.006,.262,lamp2);
      float falloff=max(.0,1.-lamp2*.043);
      col+=night*vec3(.204,.156,.073)*falloff*falloff;
      if(wet>.01){
        vec3 reflected=reflect(-v,n);
        vec2 hotspot=(dot(path,path)<dot(corner,corner)?path:corner)
                        +reflected.xz*2.86/max(.11,reflected.y);
        col+=wet*night*vec3(.353,.242,.124)*exp(-.92*dot(hotspot,hotspot));
      }
    }
    if(k==6.||k==7.)col=mix(col,vec3(1.,.856,.625),night);
    col*=1.-.326*runner;
  }
  return mist28(max(col,vec3(0.)),d);
}
