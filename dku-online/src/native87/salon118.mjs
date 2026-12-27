// The Long Dusk. Finish the seven existing bays in the same instanced
// architecture pass. Dimensions are metres, +z follows the gallery north.
// The hanging rails and reveals leave the floor, photos and story untouched.
export function cornice118(box,sections){
  const brass=0xc39a57,ink=0x132840,bronze=0x533726;
  for(const [a,b,w,h] of sections){
    const dark=a>=65,span=b-a,z=(a+b)/2;
    // The west-wing plaque rises to 3.3355 m under a 3.5 m lintel.
    // Use a shallower matching pair here to clear the full gilt border.
    const depth=a===65?.079:.20;
    for(const side of [-1,1]){
      const edge=side*(w-.128);
      box(dark?ink:bronze,edge,h-.029-depth/2,z,.245,depth,span);
      box(brass,edge,h-.035-depth,z,.273,.021,span);
      box(0xffe5ab,side*(w-.385),h-.043,z,.14,.029,span);
      if(a<65){
        box(0x493a30,side*1.56,h-.015,z,.066,.04,span);
        box(brass,side*1.56,h-.044,z,.029,.025,span);
      }
      if(a<5||a>=65)continue;
      // The uprights are inset over the existing skirting. The two
      // sections containing the window/album and the west door stay open.
      for(let i=a+6;i<b-.01;i+=6){
        box(a===23?0x4a615a:0x905d39,side*(w-.05),h/2,i,.093,h-.41,.16);
        box(brass,side*(w-.104),h/2,i,.016,h-.42,.038);
      }
    }
    if(a>4&&a<65&&a!==23){
      for(let i=a+.1;i<b-.05;i+=3){
        box(0x584639,0,h-.046,i,3.12,.067,.05);
      }
    }
    if(a===23){
      for(let i=24;i<41;i+=4){
        for(const dx of [-1.875,-.9375,0,.9375,1.875])
          box(0x6c665f,dx,h-.096,i,.028,.039,.995);
      }
    }
  }
  // Gold-lined wall recess in the final salon. Keep clear of both
  // oil painting and plaque, easel, standing actor and interaction volume.
  for(const sign of [-1,1]){
    for(let i=0;i<3;i++){
      const x=sign*(3.60+i*.131),h=5.72+i*.13;
      box(i===1?brass:ink,x,h/2,83.965,i===1?.034:.107,h,.064);
      box(i===1?brass:ink,x/2,h,83.965,Math.abs(x)+.032,.047,.064);
    }
    for(let i=0;i<11;i++)
      box(i%4===0?0xb89656:0x244065,sign*(4.25+.15*i),3.2,83.953,.067,6.3,.091);
    box(ink,sign*3.93,6.51,77,.28,.173,14);
    box(0xffe2a9,sign*3.93,6.415,77,.103,.031,14);
    for(let i=0;i<5;i++){
      const z=71.25+2.75*i;
      box(ink,sign*5.936,3.23,z,.122,6.42,.222);
      box(brass,sign*5.867,3.23,z,.027,6.42,.046);
    }
  }
}

// No texture or extra render target. The star cells are stable in world
// space. The reflection follows the viewer, with the floor projection
// limited to the actual bounds of the final room.
export const finish118=`
  uniform vec2 observer118;
  float sq118(float v){return v*v;}
  float line118(float d,float w){
    return 1.-smoothstep(w,w+max(.0015,fwidth(d)),d);
  }
  vec3 dust118(vec2 uv){
    vec2 ip=floor(uv);
    vec3 seed=fract(vec3(ip.xyx)*vec3(.1031,.1030,.0973));
    seed+=dot(seed,seed.yzx+33.33);
    vec3 salt=fract((seed.xxy+seed.yzz)*seed.zyx);
    vec2 offset=fract(uv)-(.19+.62*salt.xy);
    float r=dot(offset,offset);
    float haze=.15*exp(-52.*r),star=1.-smoothstep(.00054,.0029,r);
    return mix(vec3(.41,.67,1.),vec3(1.,.705,.25),salt.z)*(star*1.47+haze)*smoothstep(.29,.99,salt.z);
  }
  vec3 vault118(vec2 p){
    float t=p.x;
    float band=sin(t*.63+.18*sin(t*2.4))*.68+sin(.36*t+2.)*.91;
    float v=p.y-band;
    float glint=sin(15.*v+1.3*sin(3.8*t+v));
    vec3 blue=vec3(.004,.013,.057)+vec3(.011,.052,.102)*exp(-.32*v*v);
    blue+=vec3(.01,.085,.14)*exp(-1.1*v*v)*(.62+.38*glint);
    return blue+dust118(p*1.67)+.58*dust118(p*3.19+3.72);
  }
  vec3 finishSalon118(vec3 colour,float z,float x,float y,float ceiling,float wash,vec3 lamp){
    bool terminal=z>=70.;
    bool tile=y<.005&&N.y>.7;
    if(tile){
      vec2 p=vec2(vP.x,z);
      vec2 person=p-observer118,artist=p-vec2(3.65,81.8);
      float shadow=.68*exp(-5.4*dot(person,person))+.73*exp(-5.6*dot(artist,artist));
      vec3 ray=reflect(normalize(vP-cameraPosition),vec3(0.,1.,0.));
      vec2 projected=p+vec2(ray.x,-ray.z)*(ceiling/max(.045,ray.y));
      float w=terminal?6.:z>=41.&&z<47.?5.:z<5.||z>=65.?2.7:3.6;
      float side=abs(projected.x);
      float ledge=exp(-2.6*sq118(side-w+.46));
      float skylight=(1.-smoothstep(2.2,3.9,side))*exp(-1.6*sq118(mod(projected.y+2.,4.)-2.))
        *smoothstep(21.,24.,projected.y)*(1.-smoothstep(40.,43.,projected.y));
      float stone=.51*sin(5.*p.x+sin(2.1*z))+.23*sin(12.7*z+4.*sin(p.x*6.));
      colour*=1.+.018*stone;
      colour+=(lamp*(.068*ledge)+vec3(.069,.093,.126)*skylight)*smoothstep(.03,.22,ray.y);
      colour*=1.-.16*smoothstep(w-.87,w,x);
      if(terminal){
        vec2 dial=p-vec2(0.,77.);
        float radius=length(dial);
        float line=line118(abs(radius-3.21),.015)+line118(abs(radius-3.31),.007);
        float spoke=abs(fract(atan(dial.y,dial.x+.00001)*7.639437+.5)-.5);
        line+=line118(spoke,.025)*smoothstep(3.02,3.06,radius)*(1.-smoothstep(3.18,3.20,radius));
        colour=mix(colour,vec3(.54,.335,.130),clamp(line*.70,0.,1.));
        vec2 q=projected-vec2(0.,77.);
        if(night94>.5&&abs(q.x)<5.8&&abs(q.y)<6.9){
          float fade=1.-smoothstep(.74,1.,max(abs(q.x)/5.8,abs(q.y)/6.9));
          colour+=vault118(q)*fade*.27;
        }
      }
      colour*=1.-min(.77,shadow);
    }else if(N.y<-.88&&abs(y-ceiling)<.012){
      if(terminal){
        vec2 p=vec2(vP.x,z-77.);
        float r=length(p);
        float rim=line118(abs(r-3.28),.021)+line118(abs(r-3.39),.011);
        colour=night94>.5?vault118(p):colour+vec3(.015,.041,.069)*exp(-.31*sq118(r-3.2));
        colour+=lamp*(.65*rim+.077*exp(-12.*sq118(r-3.28)));
      }else{
        colour*=.88+.12*smoothstep(0.,.48,abs(x-1.56));
        if(z>5.&&z<65.)colour+=lamp*.16*exp(-6.*sq118(x-3.02));
      }
    }else if(terminal&&y>.16&&(z>83.992||x>5.993)){
      vec2 p=vec2(z>83.992?vP.x:z-77.,y-3.27);
      float upper=smoothstep(4.45,6.33,y);
      float pool=exp(-.23*sq118(x-2.91)-.45*sq118(y-4.38));
      colour+=lamp*(.023+.095*pool)+vec3(.06,.113,.2)*exp(-.56*sq118(y-5.73));
      if(night94>.5){
        vec3 field=vault118(p*1.26);
        float fade=max(upper,smoothstep(3.08,4.25,x));
        // Cool the edge panels, keeping the label side and the foreground dark.
        colour=mix(colour,vec3(.003,.011,.031)+field*(.34+.39*upper),.94*fade);
      }
    }else if(y>ceiling-.19&&base.g>.60&&base.r>.81){
      colour=mix(lamp,vec3(1.),.5);
    }else if(x>=3.594&&z<65.&&y>.21){
      float crown=exp(-2.9*sq118(ceiling-y-.38));
      colour+=lamp*(.105*crown+.014*wash);
    }
    return colour;
  }
`;
