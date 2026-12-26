// Estuary field, stored north to south. One pixel represents 1/3 metre.
// R roofs, G trees, B water coverage with a shallow shelf at the bank.
vec3 bank28(vec2 xz,float lod){
    return textureLod(relief57,xz*vec2(3./2560.,3./1920.)+.5,lod).rgb;
}
vec3 mist28(vec3 c,float d){
    float humidity=cloud28.w;
    float highFog=humidity*humidity;
    // Keep crisp roof lines at a distance on clear days. Actual fog still rolls in.
    float air32=mix(.54,1.,smoothstep(.39,.85,humidity));
    float veil=1.-exp(-max(0.,d-3.)*(.0003+.0037*humidity+.020*highFog)*air32);
    vec3 haze=mix(rim28.xyz,vec3(.83,.882,.896),.51*humidity*(1.-cap28.w));
    veil=max(veil,.075*smoothstep(70.,254.,d));
    haze=mix(haze,vec3(.571,.724,.853),.57*(1.-cap28.w)*(1.-rim28.w));
    float dawn=(1.-smoothstep(.24,.58,sun28.y))*(1.-cap28.w)*(1.-humidity);
    haze=mix(haze,vec3(.861,.752,.601),dawn*.53);
    return mix(c,haze,veil);
}
float segment28(vec2 p,vec2 a,vec2 b,float w){
    vec2 v=b-a;
    float q=clamp(dot(p-a,v)/max(.00001,dot(v,v)),.0,1.);
    return 1.-smoothstep(w*.48,w+.047,length(p-a-v*q));
}
// A segmented projection of the silhouette follows the avatar, including
// split feet, turns and the vertical displacement of a jump.
float runner28(vec3 pos,vec3 sun){
    vec2 p=pos.xz-campus_eye26.xz;
    if(dot(p,p)>50.)return 0.;
    vec2 slope=-sun.xz/max(.405,sun.y);
    p-=slope*max(.0,campus_eye26.y-.94-pos.y);
    vec2 stepDir=vec2(sin(walk28.y),cos(walk28.y));
    vec2 shoulder=stepDir.yx*vec2(1.,-1.);
    vec2 stride=stepDir*sin(walk28.x*6.2831853)*walk28.z;
    vec2 leg=.105*shoulder+.24*stride;
    vec2 hand=.293*shoulder-.187*stride;
    float h=segment28(p,slope*1.52,slope*1.64,.157);
    h=max(h,segment28(p,slope*.79,slope*1.32,.211));
    for(int i=0;i<2;i++){
        float sign28=float(i)*2.-1.;
        h=max(h,segment28(p,leg*sign28,slope*.83+.076*sign28*shoulder,.104));
        h=max(h,segment28(p,slope*.92+sign28*hand,slope*1.31+sign28*.187*shoulder,.085));
    }
    return h/(1.+.62*walk28.w);
}
// DKU_SURROUND_BEGIN
vec3 localReflection92(vec3 p,vec3 r,int index,float rough,vec3 sky){
    return sky;
}
// DKU_SURROUND_END
// End of weather and stride helpers
float shade28(vec3 pos,vec3 light){
    // Sample a widening cone along the sun vector. No shadow render pass.
    float occ=0.;
    float green=0.;
    for(int j=0;j<probeCounts28.x;j++){
        float k=float(j);
        float t=.52+.542*k+.109*k*k+.020*k*k*k;
        vec2 ht=bank28(pos.xz+light.xz*t,min(3.8,t*.134)).rg*32.;
        float height=pos.y+t*light.y;
        occ=max(occ,smoothstep(.04,.7+t*.125,ht.r-height));
        green=max(green,smoothstep(.06,.61+t*.082,ht.g-height)*smoothstep(.42,2.4,t));
        if(t>7.6 && (height>32. || occ>.99))break;
    }
    if(green>.015){
        float ref=proceduralTexture56(pos.xz*.056+vec2(.0017,.0009)*era28.x*min(era28.w,1.)).g;
        green*=mix(.44,.98,smoothstep(.269,.791,ref));
        green*=era28.y==3.?.43:.92;
    }
    return max(occ,green);
}
float ripple28(vec2 p){
    vec2 cell=floor(p);
    vec2 j=fract((cell.xy*13.45+cell.yx*37.431)*vec2(.2367,.4585));
    float age=fract(era28.x*1.237+dot(j,vec2(2.19,1.1)));
    float r=length(fract(p)-(.28+.44*j));
    float front=r-.275*age;
    return (1.-age)*(1.-smoothstep(.009,.036,abs(front))-.56*(1.-smoothstep(.0,.021,abs(front+.045))));
}
// Approximate the skyline behind the camera from mapped heights, with
// a softer reflection for distant objects and a simpler eco fallback.
vec3 mirror28(vec3 pos,vec3 ray,vec3 sun,float wave){
    vec3 ref=mix(rim28.rgb,cap28.rgb,smoothstep(.0,.66,ray.y));
    float grey=cloud28.x;
    ref=mix(ref,vec3(.707,.776,.807)*(1.-cap28.w*.66),grey*.69);
    float shine=clamp(dot(sun,ray),0.,1.);
    if(era28.z==0. && ray.y<.79){
        // Refine the first intersection with the height field at full
        // resolution. Snapping the hit to a coarse march step made each
        // window turn into an oversized stripe when walking by the lake.
        float last45=0.;
        for(int j=0;j<probeCounts28.y;j++){
            float k=float(j);
            float t=1.07+k*.652+k*k*.29;
            vec3 v=pos+ray*t;
            vec2 ht=bank28(v.xz,min(2.35,t*.033)).rg*32.;
            if(max(ht.r,ht.g)>v.y+.07){
                for(int j45=0;j45<4;j45++){
                    float mid45=(t+last45)*.5;
                    vec3 m45=pos+ray*mid45;
                    vec2 u45=bank28(m45.xz,.24).rg*32.;
                    if(max(u45.r,u45.g)>m45.y+.07)t=mid45;
                    else last45=mid45;
                }
                v=pos+ray*t;
                ht=bank28(v.xz,.21).rg*32.;
                float night45=cap28.w;
                float cell45=(v.x+v.z)/2.52;
                float y45=(v.y-.31)*.254;
                float bay45=abs(fract(cell45)-.5);
                float rand45=fract(sin(floor(cell45)*31.556+floor(y45)*77.3)*177.3);
                float pane45=(1.-smoothstep(.324,.414,bay45))*smoothstep(.086,.166,fract(y45));
                float jamb45=smoothstep(.127,.193,bay45);
                vec3 stone45=mix(vec3(.475,.518,.505),vec3(.798,.798,.744),smoothstep(1.,14.,v.y));
                vec3 glass45=mix(vec3(.224,.306,.321),vec3(.368,.466,.537),rand45);
                glass45*=.85+.15*jamb45;
                vec3 glow45=vec3(.961,.698,.376)*smoothstep(.53,.83,rand45);
                vec3 building=mix(stone45,glass45,pane45);
                building*=.75+.25*smoothstep(.1,3.4,v.y);
                building=mix(building,vec3(.136,.209,.258)+glow45*pane45,night45);
                vec3 trees=era28.y==2.?vec3(.45,.331,.156):vec3(.157,.267,.186);
                trees*=1.-.56*night45;
                vec3 item=ht.r>v.y?building:trees+wave*.061;
                ref=mix(ref,item,.921-.0048*t);
                shine*=.32;
                break;
            }
            last45=t;
            if(v.y>32.)break;
        }
    }
    // Dynamic resolution should never erase the entire skyline. On a slow
    // device use five coarse probes and the same analytical bridge / eaves.
    if(era28.z>0. && ray.y<.79){
        for(int sample45=0;sample45<probeCounts28.z;sample45++){
            float k45=float(sample45);
            float reach45=2.75+k45*(2.85+2.4*k45);
            vec3 hit45=pos+ray*reach45;
            vec2 h45=bank28(hit45.xz,1.43).rg*32.;
            if(max(h45.x,h45.y)>hit45.y+.08){
                vec3 tree45=era28.y==2.?vec3(.412,.306,.157):vec3(.166,.301,.228);
                float strip45=.5+.5*cos(2.76*(hit45.x+hit45.z));
                vec3 stone45=mix(vec3(.339,.411,.445),vec3(.693,.694,.62),strip45);
                vec3 item45=h45.x>hit45.y?stone45:tree45;
                ref=mix(ref,item45*(1.-.645*cap28.w)+wave*.052,.812-.0049*reach45);
                shine*=.4;
                break;
            }
        }
    }
    float glint=.29*pow(shine,29.)+1.35*pow(shine,426.);
    return ref+mix(vec3(1.,.777,.416),vec3(.729,.877,1.),cap28.w)*glint*(1.-.89*grey);
}
// Keep a pair inside each occupied eddy. The mask fades towards both the
// shoreline and deep water. These marks sit under the existing reflection.
vec3 carp31(vec3 water,vec2 q,float t,float coverage){
    vec2 cell=floor(q*.16);
    float key=fract(dot(fract(cell*vec2(.1031,.1837)),vec2(19.17,7.42)));
    if(key<.38)return water;
    vec2 local=(fract(q*.16)-.5)*6.25;
    float radius=length(local);
    if(radius>2.3 || radius<.36)return water;
    for(int i=0;i<2;i++){
        float index=float(i);
        float theta=6.283*key+t*(.245+.085*key)-index*.61;
        vec2 normal=vec2(cos(theta),sin(theta));
        vec2 tangent=vec2(-normal.y,normal.x);
        float ring=1.68-.51*index+.094*sin(theta*3.);
        vec2 f=vec2(dot(local,tangent),dot(local,normal)-ring);
        if(abs(f.x)>.48 || abs(f.y)>.26)continue;
        f.y+=.063*sin(7.*t+f.x*8.)*(1.-smoothstep(-.4,.03,f.x));
        float body=1.-smoothstep(.77,1.07,length(f*vec2(3.7,10.2)));
        float tail=(1.-smoothstep(.06,.115,abs(f.x+.30)))*(1.-smoothstep(.02,.087,abs(f.y)+.52*(f.x+.30)));
        float patch31=smoothstep(.38,.62,.5+.5*sin(f.x*22.+f.y*13.+key*12.));
        vec3 scales=mix(vec3(.998,.302,.079),vec3(1.,.856,.559),patch31*(.47+.49*index));
        water=mix(water,scales,coverage*max(body,tail*.72));
    }
    return water;
}
// Intersect a reflected ray with the two visible faces of the pavilion.
 // This resolves its scallops more finely than the height atlas, without
 // another camera pass, depth buffer or a full-screen reflection texture.
vec3 arcade32(vec3 ref,vec3 p,vec3 ray){
    vec2 q=p.xz-vec2(-200.09,-15.78);
    // The recessed loggia sees the pavilion from just over 70 m.
    // Keep the water's shorter ray budget for low-height samples.
    float horizon32=p.y>.42 && p.z>51. && p.z<57.?86.:61.;
    if(era28.z<0. || dot(q,q)>(horizon32>62.?8500.:4400.) || ray.y>.90)return ref;
    vec2 safe=vec2(ray.x<0.?-1.:1.,ray.z<0.?-1.:1.)*max(vec2(.0001),abs(ray.xz));
    // Reflected rays can meet the projecting eave before the glazing.
    vec2 eave44=vec2(11.657,7.362);
    vec2 shell44=(-sign(safe)*eave44-q)/safe;
    float near44=max(shell44.x,shell44.y);
    vec2 edge44=q+near44*ray.xz;
    float scallop44=abs(fract(edge44.x/5.786)-.5)*2.;
    float roof44=4.648+1.227*scallop44*scallop44;
    float high44=p.y+near44*ray.y;
    float night=cap28.w;
    float dusk44=rim28.w*(1.-night);
    // The broken north reed strip (O29) occludes only rays that meet
    // it below the bridge edge. Keep the far side and west approach open.
    if(q.y< -11.14 && ray.y>.001 && safe.y>.013){
        float at79=(-11.206-q.y)/safe.y;
        float along79=q.x+at79*ray.x;
        float h79=p.y+at79*ray.y;
        if(at79>0. && at79<near44 && along79> -9.49 && along79<10.61 && h79<1.32){
            float edge79=.745+.119*sin(2.53*along79)+.142*sin(along79*28.6);
            float seed79=.5+.5*sin(91.*along79+2.85*h79);
            float wet79=1.-smoothstep(edge79-.165,edge79+.143,h79);
            vec3 reed79=mix(vec3(.105,.166,.071),vec3(.313,.302,.153),seed79);
            if(wet79>.07)return mix(ref,reed79*(1.-night*.75),wet79*.756);
        }
    }
    vec3 trim=mix(vec3(.59,.614,.614),vec3(.494,.424,.361),dusk44);
    trim=mix(trim,vec3(.94,.659,.324),night);
    if(near44>.001 && near44<horizon32 && all(lessThan(abs(edge44),eave44+vec2(.012)))){
        bool short44=shell44.x>shell44.y;
        float low44=short44?5.04:roof44-.264;
        float top44=short44?6.248:roof44+.441;
        if(high44>low44 && high44<=top44){
            vec3 zinc44=vec3(.091,.111,.12)*(1.-.64*night);
            // Ray height on the folded hem, not a stripe on the water.
            if(!short44)zinc44+=night*vec3(1.37,.936,.435)*
                (1.-smoothstep(.054,.183,abs(high44-roof44-.044)));
            return mix(ref,mix(zinc44,trim,.16*(1.-smoothstep(.0,.107,high44-low44))),.94);
        }
    }
    // Project the white fork and cross-tie first. The recessed glass
    // meets a different plane and is divided into four panels at the ends.
    vec2 side=vec2(10.527,5.922);
    vec2 entry=(-sign(safe)*side-q)/safe;
    float t=max(entry.x,entry.y);
    if(t<.001 || t>horizon32)return ref;
    vec2 hit=q+ray.xz*t;
    bool end33=entry.x>entry.y;
    float frame=.0;
    if(!end33){
        float postT=(-sign(safe.y)*6.512-q.y)/safe.y;
        float crossX=q.x+postT*ray.x;
        float h=p.y+ray.y*postT;
        if(abs(crossX)<11.575 && h>.53 && h<5.852){
            float cell=abs(fract(crossX/5.786)-.5)*2.;
            float branch=pow(clamp((h-.79)/4.98,.0,1.),2.55);
            float rib=1.-smoothstep(.041,.086,abs(cell-branch));
            float fork=1.-smoothstep(.067,.14,abs(h-4.39-1.572*cell*cell));
            frame=max(rib,fork*(1.-smoothstep(.32,.402,cell)));
        }
    }
    if(any(greaterThan(abs(hit),side+vec2(.01))))return mix(ref,trim,.84*frame);
    float up=p.y+ray.y*t;
    float valley=abs(fract(hit.x/5.786)-.5)*2.;
    float y=end33?5.15:4.648+1.227*valley*valley;
    if(up>y)return mix(ref,trim,.84*frame);
    vec3 panes=mix(vec3(.084,.103,.116),vec3(.152,.189,.204),smoothstep(.64,4.7,up));
    if(end33){
        float bar=abs(fract(hit.y/2.961+.5)-.5)*2.961;
        frame=max(1.-smoothstep(.042,.126,bar),1.-smoothstep(.062,.144,abs(up-3.717)));
    }else{
        float centre=(1.-valley)*2.893;
        float stile=abs(fract(centre/.867+.5)-.5);
        float transom=min(abs(up-2.877),min(abs(up-3.709),abs(up-4.447)));
        float mull=max(1.-smoothstep(.018,.09,stile),1.-smoothstep(.028,.062,transom));
        panes*=1.-.225*mull;
        // O30. Use the same light levels in the reflected door grid.
        float opening79=smoothstep(.54,.62,up)*(1.-smoothstep(4.42,4.68,up));
        opening79*=1.-smoothstep(2.145,2.541,centre+.441*max(0.,up-2.845));
        panes+=night*vec3(.362,.247,.117)*mull*opening79;
    }
    panes+=vec3(.127,.069,.024)*dusk44;
    float u71=end33?hit.y:hit.x;
    float rail71=min(abs(up-2.877),abs(up-3.709));
    float spill71=.201+.096*cos(u71*1.086)+.285*exp(-rail71*4.4)+.39*exp(-abs(up-.67)*3.6);
    panes+=vec3(1.,.676,.327)*night*spill71*(.83+.17*cos(u71*7.241));
    trim+=vec3(.29,.194,.105)*night*exp(-abs(up-.73)*1.91);
    panes*=.39+.61*smoothstep(.271,.54,up);
    return mix(ref,mix(panes,trim,frame),.942-.0012*t);
}
// Intersect rays with the two timber rail planes and the shape of the
// arched deck. The handrails and posts use the same stations as creek45.
vec3 bridge45(vec3 c,vec2 pos45,vec3 ray45,float level45){
    vec2 offset45=pos45-vec2(-327.46,98.33);
    vec2 ex45=vec2(.981879,-.189502);
    vec2 ez45=vec2(.189502,.981879);
    vec2 p45=vec2(dot(offset45,ex45),dot(offset45,ez45));
    vec2 d45=vec2(dot(ray45.xz,ex45),dot(ray45.xz,ez45));
    vec3 timber45=vec3(.274,.156,.097)*(1.-.62*cap28.w);
    float dark45=1.-smoothstep(1.13,3.25,abs(p45.y));
    c*=1.-dark45*.457;
    if(p45.y*d45.y>=0. || abs(d45.y)<.003)return c;
    for(int i45=0;i45<2;i45++){
        float dist45=(sign(p45.y)*(float(i45)*2.-1.)*1.012-p45.y)/d45.y;
        float along45=abs(p45.x+dist45*d45.x);
        if(dist45<=.0 || along45>6.413)continue;
        float h45=dist45*ray45.y+level45;
        float x45=along45/6.32;
        float deck45=.148+1.078*max(0.,1.-x45*x45);
        float f45=h45-deck45;
        float jitter45=.009+.0036*dist45;
        float joist45=abs(fract(along45/1.58+.5)-.5)*1.58;
        float pillar45=(1.-smoothstep(.061,.077+jitter45,joist45))*
            (1.-smoothstep(1.136,1.193+jitter45,f45))*smoothstep(-.263,-.127,f45);
        float trim45=length(vec2(joist45,f45-1.219));
        pillar45=max(pillar45,1.-smoothstep(.077,.084+jitter45,trim45));
        float bar45=1.-smoothstep(.031,.049+jitter45,min(abs(f45-1.021),abs(f45-.543)));
        float fascia45=1.-smoothstep(.121,.151+jitter45,abs(f45+.144));
        float bearer45=step(4.613,along45)*(1.-smoothstep(.081,.107+jitter45,joist45))*
                       (1.-smoothstep(-.174,-.094,f45));
        float keep45=max(max(fascia45,pillar45),max(bar45,bearer45));
        // Narrow strip of reflected sky between the underside and the water.
        float opening=(1.-smoothstep(-.356,-.204,f45))*max(0.,1.-x45*x45);
        c+=vec3(.114,.145,.154)*opening*(1.-cap28.w);
        c=mix(c,timber45*(.49+.38*smoothstep(-.224,.067,f45)),keep45*.922);
    }
    return c;
}
// Transform a short patch of water into each bird's moving frame, matching
// fauna28, the instance transform and reduced motion. The other basins exit
// before any wave work. No screen-space buffer or additional drawing pass.
vec3 wake45(vec3 colour,vec2 q,float px,float t,float wobble){
    vec3 flock=vec3(-197.,10.,1.10);
    if(q.y>60.) flock=vec3(-160.,95.4,1.);
    else if(q.y< -46.)flock=vec3(-193.,-57.,1.79);
    else if(q.y< -18.)flock=vec3(-187.5,-37.,.2);
    else if(q.y<7.)flock=vec3(-190.,4.,2.84);
    bool roaming=flock.y== -37. && era28.w>=.01;
    float turn=t*.063;
    if(roaming)flock.xy+=vec2(6.383*cos(turn),2.438*sin(turn));
    if(abs(q.x-flock.x+.84)>3.1 || abs(q.y-flock.y-.32)>2.9)return colour;
    vec2 trace=vec2(0.);
    for(int i45=0;i45<3;i45++){
        vec2 root45=flock.xy+(i45==0?vec2(.0):(i45==1?vec2(-.816,.834):vec2(-1.687,-.253)));
        float sc45=i45==0?.781:(i45==1?.626:.594);
        float theta45=flock.z+(i45==0?.0:(i45==1?.217:-.147));
        float arc45=era28.w<.01?.0:t*.297+dot(root45,vec2(.583,.912))*.053;
        float angle45=roaming?atan(6.383*sin(turn),2.438*cos(turn)):arc45-theta45;
        vec2 ux45=vec2(cos(angle45),sin(angle45));
        vec2 rel45=(q-root45)/sc45;
        vec2 local45=vec2(dot(ux45,rel45),dot(vec2(-ux45.y,ux45.x),rel45));
        if(era28.w>=.01 && !roaming)local45.x-=.866;
        float across=abs(local45.x);
        float back=-local45.y;
        float rim45=length(local45*vec2(1.,.56));
        trace.x=max(trace.x,1.-smoothstep(.137,.307,rim45));
        float fan=clamp(back,.0,1.4);
        float phase45=across-.187-.251*fan-.064*fan*fan;
        float wave45=sin(phase45*58.+2.03*wobble-1.15*t);
        float trail45=1.-smoothstep(.0,.17,abs(phase45));
        trail45*=smoothstep(-.35,.08,back)*(1.-smoothstep(.23,1.29,back));
        float brow45=1.-smoothstep(.0,.029+px,abs(rim45-.196));
        trace.y+=trail45*wave45*.125+brow45*.078;
    }
    return colour*(1.-.62*trace.x)+vec3(.88,.97,.93)*trace.y*(1.-.79*cap28.w);
}
// Falloff from a raft perimeter in its local frame. The broken lower
// silhouette of the planting is intentionally much softer than the rim.
vec3 sedge45(vec3 water,vec2 q,vec3 ray,vec2 at,float angle,float k,float noise45){
    vec2 axis=vec2(cos(angle),-sin(angle));
    vec2 delta=q-at;
    vec2 d=vec2(dot(delta,axis),dot(delta,vec2(-axis.y,axis.x)))/k;
    vec2 edge=abs(d)-vec2(.891,1.591);
    float gap=length(max(vec2(0.),edge));
    float ao=1.-smoothstep(.012,.39,gap);
    float facing=dot(delta,ray.xz);
    float scale45=ray.y*gap;
    float blade=1.-smoothstep(.186,.489,scale45+.24*noise45);
    blade*=smoothstep(.0,.402,-facing)*(1.-smoothstep(.0,2.91,gap));
    vec3 reed=vec3(.263,.345,.132)+noise45*.141;
    float plank=1.-smoothstep(.054,.134,scale45);
    reed=mix(reed,vec3(.359,.226,.119),plank);
    return mix(water,reed*(1.-.69*cap28.w),.62*blade)*(1.-.392*ao);
}
vec3 water28(vec3 p,float depth,float px){
    float t=era28.x;
    vec2 q=p.xz;
    vec3 sun=normalize(sun28.xyz);
    vec3 eyeRay=normalize(p-eye28.xyz);
    if(eye28.w<.5)eyeRay=vec3(0.,-.94,-.34);
    float fade=1.-smoothstep(.037,.222,px);
    vec3 a=proceduralTexture56(q*vec2(.032,.097)+vec2(.011,-.012)*t).rgb-.5;
    vec3 b=proceduralTexture56(q.yx*vec2(.057,.018)+vec2(.008,.006)*t).rgb-.5;
    float swell=sin(3.6*q.y+1.41*q.x+5.9*a.r+1.31*t);
    float rain=0.;
    if(cloud28.y>.04 && era28.z==0. && fade>.025)rain=cloud28.y*fade*ripple28(q*1.85);
    vec2 grad=vec2(a.g+.51*b.b,b.g+.6*a.b+.17*swell+rain);
    // Short wind ripples ride on the broader, nearly still basin.
    // Reduce slopes at the horizon to keep the opposite eave continuous.
    float rip45=sin(q.y*17.22+q.x*2.91+b.b*7.41+t*2.114);
    float wind45=.428+.572*smoothstep(-.32,.21,a.r-b.r);
    float horizon45=smoothstep(.014,.22,abs(eyeRay.y));
    grad*=mix(.009,.021,horizon45)+.047*cloud28.y;
    grad+=vec2(.0016*rip45,.0035*rip45+rain*.042)*wind45*fade;
    if(q.x< -280. && q.y>8.){
        grad*=1.19;
        grad+=vec2(.006,.004)*sin(q.x*9.12+q.y*7.03+t*1.962+a.r*3.8)*fade;
    }
    float lee64=1.-smoothstep(17.,43.,length(q+vec2(200.09,15.78)));
    grad*=1.-.873*lee64*(1.-cloud28.y);
    float breeze69=smoothstep(.25,.79,.48+.51*sin(t*.161+.42*q.x+.097*q.y)+.36*b.g);
    float wind69=lee64*breeze69*min(1.,era28.w)*fade;
    float chop69=sin(q.y*32.7+q.x*5.8+t*2.14+8.2*a.b+2.14*sin(q.x*2.49+t*.53));
    grad+=vec2(.00043,.00278)*wind69*chop69;
    vec2 delta=q-touch33.xy;
    float ring=length(delta)-touch33.z*2.61;
    float touch=(1.-smoothstep(1.84,3.5,touch33.z))*exp(-abs(ring+.223)*3.3)*sin(ring*21.);
    grad+=delta/max(.006,length(delta))*touch*.088;
    grad.y+=.0032*(1.-.78*lee64)*sin(q.y*13.+q.x*2.53+sin(q.x*1.72+t*1.33)+t*2.5)*fade;
    bool covered69=q.x>125.16 && q.x<130.08 && q.y> -30.1 && q.y< -11.19;
    if(covered69)grad*=.039+.286*cloud28.y;
    vec3 ray=reflect(eyeRay,normalize(vec3(grad.x,1.,grad.y)));
    ray.y=abs(ray.y);
    float shelf=1.-smoothstep(.53,.947,depth);
    float fresnel=.29+.59*pow(1.-abs(eyeRay.y),2.68);
    vec3 base=mix(vec3(.086,.175,.158),vec3(.248,.308,.231),shelf)*(1.-.61*cap28.w);
    base+=vec3(.041,.061,.041)*(a.r+b.r);
    if(era28.z==0. && depthJade<25. && px<.084 && depth>.59 && depth<.99){
        float shoal=smoothstep(.59,.68,depth)*(1.-smoothstep(.85,.99,depth));
        shoal*=1.-smoothstep(15.,25.,depthJade);
        shoal*=(1.-smoothstep(.032,.084,px))*(1.-.71*cloud28.y)*(1.-.76*cap28.w);
        base=carp31(base,q+grad*.45,t,shoal*.83);
    }
    vec3 ref=mirror28(p,ray,sun,a.r+b.r);
    if(covered69){
        // 074. The nearest reflected ray hits the soffit, the short
        // limestone return or the glazed passage. Honour both open ends.
        float wall=(ray.x>.0?129.587-q.x:119.59-q.x)/(ray.x+1.e-6);
        float ceiling=(10.24-p.y)/max(.001,ray.y);
        vec3 hit=p+ray*min(wall,ceiling);
        float gap=abs(mod(hit.y+.368,.736)-.368);
        float seam=1.-smoothstep(.005,.017+px,gap);
        vec3 reflected=vec3(.615,.604,.568)*(1.-.37*seam);
        bool stone=ray.x>0. && hit.z< -18.14 && hit.z> -26.237;
        if(!stone){
            float post=abs(mod(hit.z+14.243,1.307)-.6535);
            reflected=mix(vec3(.134,.171,.184),vec3(.38,.42,.421),1.-smoothstep(.024,.064+px,post));
        }
        if(ceiling<wall){
            vec2 cell=abs(fract((hit.xz-vec2(119.43,-25.23))/vec2(1.046,1.37625)+.5)-.5);
            float panel=smoothstep(.003,.016+px,min(cell.x,cell.y));
            reflected=vec3(.516,.527,.513)*(.77+.23*panel);
        }
        if(hit.z> -25.34 && hit.z< -14.11)
            ref=mix(ref,reflected*(1.-.78*cap28.w),.841);
        base=vec3(.082,.101,.108)*(1.-.63*cap28.w);
        fresnel=.384+.482*fresnel;
    }
    // The painted horizon lacks the new V48 returns. Analytically meet
    // the three waterfront planes with the same perturbed reflection ray.
    if(q.x< -150. && q.x> -237. && q.y> -19.6 && q.y<84.57){
        float ds48=ray.x-.222*ray.z;
        float dw48=(-242.39+.222*q.y-q.x)/min(ds48,-.0001);
        float dn48=(54.18-q.y)/max(ray.z,.0001);
        float de48=(-186.17-q.x)/min(ray.x,-.0001);
        float z48=q.y+dw48*ray.z;
        float x48=q.x+dn48*ray.x;
        float e48=q.y+de48*ray.z;
        if(ds48>-.01 || z48< -19.75 || z48>54.18 || dw48<0.)dw48=999.;
        if(ray.z<.01 || x48< -230.41 || x48> -186.17 || dn48<0.)dn48=999.;
        if(ray.x>-.01 || e48<54.18 || e48>84.15 || de48<0.)de48=999.;
        float walk48=min(de48,min(dw48,dn48));
        float y48=ray.y*walk48;
        if(walk48<88. && y48<15.91){
            bool east48=de48==walk48;
            float u48=east48?e48:(dn48==walk48?x48:z48);
            float bay48=abs(fract((u48-11.8)/4.639)-.5);
            float stone48=smoothstep(.239,.397,bay48);
            float lip48=abs(fract((y48-4.701)/3.561+.5)-.5);
            float bar48=1.-smoothstep(.027,.062,lip48);
            if(y48<4.48)stone48*=.33;
            if((east48 && abs(e48-73.906)<6.291) ||
               (dw48==walk48 && abs(z48+15.12)<3.82)){
                stone48=.031;
                bar48*=.246;
            }
            vec3 light48=mix(vec3(.138,.189,.212),vec3(.427,.461,.443),smoothstep(3.,14.,y48));
            vec3 mirror48=mix(light48,vec3(.681,.661,.594),max(stone48,bar48));
            mirror48=mix(mirror48,vec3(.166,.195,.143),1.-smoothstep(1.13,1.55,y48));
            mirror48*=1.-.873*cap28.w;
            mirror48+=vec3(.238,.135,.053)*(1.-stone48)*cap28.w;
            float cutoff48=smoothstep(.17,.95,y48)*(1.-smoothstep(14.8,15.91,y48));
            ref=mix(ref,mirror48,.649*cutoff48*(1.-smoothstep(58.,88.,walk48)));
        }
        float edge48=min(abs(q.x+177.435),abs(q.y-46.615));
        if(q.y>47.6 && q.x> -177.435)base*=.744+.256*smoothstep(.1,1.63,edge48);
    }
    // Small capillary waves break up the reflection at grazing angles.
    if(q.x< -133. && abs(q.y+15.78)<70.){
        vec3 soft=reflect(eyeRay,normalize(vec3(grad.x*.319,1.,grad.y*.319)));
        soft.y=abs(soft.y);
        ref=arcade32(ref,p,soft);
        float shade=1.-smoothstep(8.,16.,length((q+vec2(200.09,15.78))*vec2(.65,1.)));
        base*=1.-.47*shade;
    }
    // Resolve reflections of low edges, which the roof-height field cannot
    // encode. Perspective projection uses the same metres as the mesh.
    if(q.x< -130. && q.x> -276. && q.y< -23. && q.y> -86.5){
        float vz45=(ray.z<0.?-1.:1.)*max(abs(ray.z),.0001);
        float z45=ray.z<0.?-79.85:-26.492;
        float delta45=(z45-q.y)/vz45;
        float hit45=q.x+delta45*ray.x;
        float h45=delta45*ray.y;
        bool finger45=ray.z<0. && ((hit45> -267.4 && hit45< -237.7)||(hit45> -183.05 && hit45< -152.15));
        bool edge45=ray.z>0. && hit45> -238. && hit45< -169.;
        if(delta45>0. && (finger45 || edge45)){
            float cover45=1.-smoothstep(.058,.17,h45);
            vec3 wood45=vec3(.14,.135,.104);
            if(edge45){
                float ramp=clamp(min((hit45+226.90)/12.2,(-173.7-hit45)/12.2),.0,1.);
                float above=h45-(.042+.492*ramp);
                float gap45=smoothstep(.176,.207,above)*(1.-smoothstep(.273,.36,above));
                float beam45=smoothstep(-.284,-.179,above)*(1.-smoothstep(.0,.074,above));
                cover45=max(beam45,gap45);
                wood45=mix(vec3(.117,.124,.123),vec3(.359,.371,.36),gap45);
            }
            ref=mix(ref,wood45*(1.-.65*cap28.w),.82*cover45);
        }
        float dist45=abs(q.x+211.45)-1.51;
        if(q.y< -26.48 && dist45>0.){
            float decay45=1.-smoothstep(.0,1.035,dist45);
            ref*=1.-.21*decay45;
            base*=1.-.54*decay45;
        }
    }
    // This little rill has a real wall on all four sides. Intersect the
    // reflected ray with its coping before falling back to distant sky.
    if(abs(q.x+314.)<12.45 && abs(q.y+68.37)<4.23 && abs(p.y-.433)<.02){
        vec2 u53=q+vec2(314.,68.37);
        vec2 run53=(vec2(12.40,4.20)-u53*sign(ray.xz))/max(vec2(.0001),abs(ray.xz));
        float hit53=min(run53.x,run53.y);
        float y53=hit53*ray.y;
        float ed53=min(12.40-abs(u53.x),4.20-abs(u53.y));
        float w53=sin(ed53*41.-t*2.3+2.51*a.r)*fade;
        // Shallow stone inlay: almost flush to the coping.
        vec3 wall53=mix(vec3(.167,.156,.123),vec3(.382,.379,.333),smoothstep(.0,.061,y53));
        ref=mix(wall53*(1.-.74*cap28.w),ref,smoothstep(.013,.058,y53));
        base=mix(vec3(.075,.071,.055),vec3(.162,.152,.115),.45+.13*w53)*(1.-.74*cap28.w);
        fresnel=.21+.34*fresnel;
    }
    float bridge67=(1.-smoothstep(2.24,3.476,abs(q.y+23.953)))*
                    (1.-smoothstep(37.9,40.12,abs(q.x+198.55)));
    bridge67=max(bridge67,(1.-smoothstep(1.26,2.174,abs(q.x+211.45)))*
                   (1.-smoothstep(6.57,7.47,abs(q.y+33.24))));
    base*=1.-.68*bridge67;
    ref*=1.-.091*lee64-.559*bridge67;
    float dusk44=rim28.w*(1.-cap28.w);
    base=mix(base,base*vec3(1.19,.912,.806)+vec3(.089,.037,.006),dusk44);
    ref=mix(ref,ref*vec3(1.14,.937,.776)+vec3(.036,.01,.0),dusk44);
    vec3 c=mix(base,ref,fresnel);
    float gray67=dot(c,vec3(.244,.672,.084));
    c=mix(c,vec3(gray67),.396*lee64);
    if(q.x< -225. && q.y> -17. && q.y<52.){
        float offset=q.x+242.39-.222*q.y;
        float shallow67=1.-smoothstep(8.51,11.11,offset);
        if(era28.y==3. && q.y> -11.8 && q.y<22.68){
            float margin=1.-smoothstep(11.34,12.76,offset+.112*sin(3.01*q.y));
            float fleck=noise56(q*vec2(14.,21.));
            vec3 silt=vec3(.147,.115,.084)*(.89+.348*a.r+.293*fleck)*(1.-.845*cap28.w);
            c=mix(c,silt,.663*margin);
        }
        c=mix(c,vec3(.209,.168,.113)*(.89+.45*a.r)*(1.-.77*cap28.w),.284*shallow67);
    }
    // Cold depth, softer reflected sky and blue-green shallows around the bank.
    c=mix(c,c*vec3(.801,.885,.834)+vec3(.009,.019,.01),.77*(1.-rim28.w)*(1.-cap28.w));
    if(q.x< -74. && q.x> -191. && q.y>92. && q.y<110.){
        float side33=min(abs(q.y-93.),abs(q.y-109.5));
        c*=.63+.37*smoothstep(.0,1.77,side33);
    }
    // 4967, 5008–5015. Water between the limestone spits is much
    // shallower than the pool. Distances use the same plane as fwWeir.
    if(q.x> -196. && q.x< -65. && q.y>91. && q.y<113.){
        float bank59=min(abs(q.y-93.),abs(q.y-109.5));
        float crest59=sin(q.x*5.2+q.y*17.+2.2*t+4.1*a.g);
        c=mix(c,vec3(.15,.18,.145)*(1.-.76*cap28.w),.26*horizon45);
        c*=.66+.34*smoothstep(.0,1.45,bank59);
        vec2 loc59=abs(q-vec2(-126.,98.2));
        if(loc59.x<6.22 && loc59.y<5.22){
            float sep59=abs(fract((q.x+126.)*.25)-.5)*4.;
            c=mix(c,vec3(.254,.245,.186)*(1.-.76*cap28.w),.25+.26*horizon45);
            c*=.56+.44*smoothstep(.19,.68,sep59);
            c+=vec3(.072,.068,.052)*smoothstep(.77,.97,crest59)*fade*(1.-cap28.w);
        }
    }
    float night=cap28.w;
    vec3 flash=mix(vec3(.868,.97,1.),vec3(1.,.733,.329),rim28.w);
    // Broken points of light sit on the wave normals rather than in screen space.
    // Broken glints on the moving surface. A regular sine product produced
    // a rectangular grid of white dots, especially across E03 and E11.
    float glintField=proceduralTexture56(q*.371+vec2(.011,-.017)*t).r;
    float sparks33=smoothstep(.672,.873,glintField+.12*a.b+.042*swell);
    float beam=pow(max(0.,dot(normalize(ray.xz+vec2(.0001)),normalize(sun.xz))),37.);
    c=mix(c,vec3(dot(c,vec3(.26,.65,.09))),.217*lee64);
    c+=flash*(1.-.42*lee64)*sparks33*(.016+beam*.138)*fade*(1.-.69*cloud28.x);
    if(q.x> -238. && q.x< -148. && q.y> -87. && q.y<112.){
        float value=dot(c,vec3(.26,.64,.10));
        float still=smoothstep(.05,.67,lee64);
        c=mix(c,vec3(value)*vec3(.958,.994,1.017),.45+.17*still);
        c*=.846+.114*still;
    }
    if(lee64>.001){
        // Short groups of backlit ripples and isolated leaves caught
        // behind a pier, with no screen-locked rows or repeated discs.
        float glints=smoothstep(.521,.941,chop69+a.r-.32*b.g);
        c+=flash*wind69*beam*(.078+.22*glints)*(1.-night);
        if(px<.076 && era28.z==0.){
            vec2 st=q*vec2(1.169,1.408);
            vec2 cell=floor(st);
            float id=hash56(cell);
            float lee=1.-smoothstep(.36,3.68,length(q+vec2(208.516,28.812)));
            float limit=(era28.y==2.?.115:.037)+.283*lee;
            if(id<limit){
                float angle=42.54*id+5.7*hash56(cell+1.77);
                vec2 tangent=vec2(cos(angle),sin(angle));
                vec2 uv=fract(st)-.21-.58*vec2(hash56(cell+.415),hash56(cell+.647));
                uv-=.041*vec2(sin(.245*t+angle),cos(.233*t+angle))*min(1.,era28.w);
                vec2 leaf=vec2(dot(uv,tangent),dot(uv,vec2(-tangent.y,tangent.x)));
                float taper=.025*max(.02,1.-abs(leaf.x)*14.);
                float leafMask=1.-smoothstep(.0,.008+px,abs(leaf.y)-taper+.41*px);
                leafMask*=1.-smoothstep(.041,.071+px,abs(leaf.x));
                vec3 amber=mix(vec3(.096,.071,.047),vec3(.416,.297,.157),hash56(cell-.74));
                c=mix(c,amber*(1.-.75*night),leafMask*fade);
            }
        }
    }
    c+=flash*.32*abs(touch);
    c+=flash*pow(beam,1.5)*(.016+.32*rim28.w)*(.36+max(.0,swell)*.64);
    if(era28.y==3.)c=mix(c,vec3(.648,.713,.756),(.158-.137*lee64)*(1.-night));
    if(abs(q.x-371.594)<4.55 && abs(q.y-6.119)<4.72){
        c=mix(c,vec3(.074,.295,.35),.29);
        float r=length(q-vec2(371.594,6.119));
        float foamy=.5+.5*sin(24.*r-5.21*t+a.g*4.);
        c+=flash*.141*foamy*exp(-abs(r-1.61)*.81);
        // The ten nozzles translate with the pool, without the coping
        // scale. Their source coordinates are local to the shore asset.
        if(night>.5){
            vec2 rel79=q-vec2(369.174,5.459);
            vec2 step79=vec2(1.2,1.3);
            vec2 nozzle79=rel79-step79*clamp(floor(rel79/step79+.5),vec2(0.),vec2(4.,1.));
            float rad79=length(nozzle79);
            float halo79=1.-smoothstep(.05,.56,rad79);
            float fan79=1.-smoothstep(.142,.307,rad79);
            float ripple79=sin(rad79*31.-6.7*t+2.49*a.g);
            c+=vec3(.654,.853,.888)*(.237*halo79+fan79*(.37+.09*ripple79)*step(.01,era28.w));
        }
    }
    c+=vec3(.278,.399,.431)*rain;
    c+=vec3(.035,.048,.027)*shelf*smoothstep(.57,.87,.5+a.g+.132*swell);
    c+=vec3(.069,.075,.063)*smoothstep(.935,1.,a.b+b.b+.333+.11*swell)*fade;
    vec3 crest36=vec3(.75,.87,.91)*(.26+.74*rim28.w);
    float glint36=pow(max(0.,dot(ray,sun)),72.);
    c+=crest36*(.22+.78*fade)*glint36*(1.-cloud28.x);
    c=mix(c,vec3(.052,.089,.075),.156*shelf);
    if(p.x< -280. && p.z>8.){
        // The narrow brook is shaded by both ranks of trees.
        float leaf45=.42+.21*sin(.61*p.x+.77*p.z+a.b*4.);
        c=mix(c,c*vec3(.71,.74,.568)+vec3(.053,.052,.024)*(1.-night),.91);
        vec2 channel=q-vec2(-327.46,98.33);
        float shore=abs(dot(channel,vec2(.981879,-.189502)));
        float shade=smoothstep(.68,4.17,shore+.86*(a.g+b.r-.84));
        float value=dot(c,vec3(.25,.64,.11));
        c=mix(c,vec3(value)*vec3(.937,.984,.978),.648);
        c*=.931+leaf45*.215-.313*shade;
        c+=vec3(.013,.024,.017)*shade*(1.-night);
        c=bridge45(c,q,ray,p.y);
        float flecks45=smoothstep(.57,.71,a.g*.81+b.r+.12*rip45);
        c+=flash*fade*flecks45*.114;
    }
    if(era28.y==1. && abs(q.x+224.)<7.8 && (abs(q.y+37.)<6. || abs(q.y+5.)<6.)){
        bool north45=q.y< -20.;
        float breakup45=a.g+.28*rip45+b.r;
        c=sedge45(c,q,ray,north45?vec2(-226.73,-36.42):vec2(-224.85,-4.98),
                  north45?.052:.118,north45?1.:.97,breakup45);
        c=sedge45(c,q,ray,north45?vec2(-223.74,-37.47):vec2(-221.73,-5.76),
                  north45?-.086:.023,north45?.761:.694,breakup45);
    }
    if(q.x> -202. && q.x< -156. && px<.094 && depthJade<46.)
        c=mix(c,wake45(c,q,px,t,a.g),1.-smoothstep(31.,46.,depthJade));
    return mist28(c*vec3(.948,.974,.98),depthJade);
}
vec3 damp28(vec3 c,vec3 p,float px,float wet){
    vec3 n=proceduralTexture56(p.xz*.114).rgb;
    float pool=wet*smoothstep(.42,.629,n.r+.193*(n.g-.5));
    c*=1.-wet*.18;
    if(pool>.005){
        vec3 v=normalize(p-eye28.xyz);
        float ripple=0.;
        if(px<.058 && cloud28.y>.03 && era28.z==0.)ripple=cloud28.y*ripple28(p.xz*2.4);
        vec3 ray=reflect(v,normalize(vec3(.027*(n.g-.5),1.,.063*(n.b-.5)+.046*ripple)));
        vec3 ref=mirror28(p,ray,normalize(sun28.xyz),n.r-.5);
        c=mix(c,ref,pool*(.18+.583*pow(1.-abs(v.y),2.7)));
        c+=vec3(.242,.315,.361)*pool*ripple;
    }
    return c;
}
float trim28(float q,float halfWidth){
    return 1.-smoothstep(halfWidth,halfWidth+.012,abs(q));
}
// Rectilinear lighting probes, captured looking OUT from the facade. The
// camera-relative ray intersects a virtual plane 32 m from each capture.
// The sky and the campus silhouette are continuous across adjacent panes.
// Reflections follow the signed plane normal. Offset the first ray sample
// past window recesses and filter the height field at increasing distances.
vec3 reflected46(vec3 p,vec3 ray,float weight){
    float night=cap28.w;
    float altitude=ray.y;
    float sky=smoothstep(-.06,.22,altitude+.0028*p.y);
    vec3 clear=mix(rim28.rgb,cap28.rgb,smoothstep(-.03,.68,altitude));
    vec3 ground=mix(vec3(.27,.34,.355),vec3(.43,.49,.49),smoothstep(-.31,-.01,altitude));
    ground=mix(ground,vec3(.082,.122,.178),night);
    if(weight>.01 && era28.z==0.){
        float cloud=proceduralTexture56(ray.xz*(.242/(.46+max(0.,altitude)))+
            vec2(.00051,.00027)*era28.x*min(era28.w,1.)).r;
        clear=mix(clear,vec3(.934,.934,.899),(.33+.34*cloud28.x)*weight*
                  smoothstep(.42,.78,cloud)*(1.-night));
    }
    vec3 reflected=mix(ground,clear,sky);
    if(weight>.01 && era28.z==0. && altitude<.93){
        float covered=0.;
        vec3 cover=vec3(.0);
        for(int j46=0;j46<probeCounts28.w;j46++){
            float j=float(j46);
            float d=3.7+j*(2.17+2.36*j);
            vec3 q=p+d*ray;
            vec3 map46=bank28(q.xz,.19+.26*j);
            float aa=.16+.018*d;
            float building=smoothstep(-aa,aa,map46.r*32.-max(.36,q.y));
            float canopy=smoothstep(-aa,aa,map46.g*32.-max(.43,q.y));
            float floor46=1.-smoothstep(-aa,aa,q.y);
            float seen=max(max(building,canopy),floor46)*(1.-covered);
            float water=smoothstep(.28,.79,map46.b);
            vec3 quay=mix(ground,mix(vec3(.153,.345,.375),clear,.31)*(1.-.57*night),water);
            float brightness=clamp(.55+.022*q.y+.19*ray.x+.12*ray.z,.36,1.);
            vec3 wall=mix(vec3(.178,.223,.258),vec3(.514,.573,.587),brightness);
            // Silhouette and storey response at the actual probe height.
            // Do not draw window grids on water, ground or the sky.
            float h=max(.52,map46.r*32.);
            float slab=abs(fract(q.y*max(1.,floor(h/4.+.5))/h)-.5);
            wall*=.63+.37*smoothstep(.254,.459,slab);
            // Use the existing probe coverage and the same seasonal
            // palette as the canal. A winter crown admits more sky.
            vec3 leaves=era28.y==2.?vec3(.455,.324,.143):
                        (era28.y==3.?vec3(.223,.229,.208):vec3(.128,.245,.183));
            vec3 tree=leaves*(.67+.58*clamp(q.y*.11,0.,1.));
            if(era28.y==3. && building<.5)tree=mix(tree,reflected,.37);
            vec3 form=mix(wall,tree,canopy)*(1.-.74*night);
            cover+=mix(form,quay,floor46)*seen;
            covered+=seen;
        }
        reflected=mix(reflected,cover+reflected*(1.-covered),weight*.88);
    }
    float sunDot=clamp(dot(ray,normalize(sun28.xyz)),0.,1.);
    reflected+=vec3(1.,.829,.597)*(.17*pow(sunDot,18.)+.65*pow(sunDot,244.))
              *(1.-night)*(1.-cloud28.x);
    return reflected;
}

// 4960/63, 4979/83, 5003 and 5028/36. Look through each bank in
// facade coordinates. The rear reveal, slab and opposite daylight opening
// sit at different depths. All pieces in the same plane share these rays,
// including the door leaves and blank sidelights in the survey batches.
vec3 reveal69(vec3 p,vec3 n,vec3 ray,vec3 view46,vec3 film,float px,float fidelity,
              float fresnel,bool lab,bool pool,bool entry,float sill,float head){
    float across=abs(n.x)>.71?p.z:p.x;
    vec2 tangent=abs(n.x)>.71?view46.zy:view46.xy;
    float incidence=max(.17,abs(dot(view46,n)));
    vec2 slope=tangent/incidence;
    vec2 pt=vec2(across,p.y);
    float adjacent=lab?1.92:2.81;
    vec2 nearWall=pt+slope*adjacent;
    vec2 rear=pt+slope*(lab?5.8:8.35);
    float aa=clamp(px*(1.4+.52*length(slope)),.009,.32);
    bool westDoor=entry && abs(p.x+110.5)<2.7 && abs(n.x)>.82;
    bool eastHall=entry && abs(p.x-179.28)<3.57 && abs(p.z+10.)<2.;
    float pitch=lab?7.96:(pool?8.31:(eastHall?4.225:5.48));
    float start=westDoor?21.84355:(eastHall?179.28:(lab?-137.1:(pool?32.19:-149.55)));
    bool ibLobby=entry && abs(p.x+149.55)<8. && p.z>110.;
    float offset=(westDoor || eastHall || ibLobby)?pitch*.5:0.;
    float jamb=abs(mod(nearWall.x-start+offset+pitch*.5,pitch)-pitch*.5);
    float column=1.-smoothstep(.208,.249+aa,jamb);
    float night=cap28.w;
    float daylight=1.-night;
    float ground=smoothstep(sill-.14,sill+.04,rear.y);
    float sky=ground*(1.-smoothstep(head-.49,head-.31,rear.y));
    float rail=abs(mod(rear.x-start+1.04,2.08)-1.04);
    float rearMull=1.-smoothstep(.023,.044+aa*1.3,rail);
    float band=1.-smoothstep(.031,.058+aa,abs(rear.y-(head-.75)));
    float edge=1.-smoothstep(.06,.19+aa,abs(nearWall.y-head+.34));
    // At eye height the line through the second row of glass is lighter.
    // It is occluded by the near supports, even when seen at an angle.
    vec3 core=mix(vec3(.06,.084,.095),vec3(.262,.326,.331),sky);
    // Keep rear glazing, columns and ceiling at independent depths.
    // The opening opposite the approach is brighter than the reveals.
    float recess=abs(mod(rear.x-start+pitch*.5,pitch)-pitch*.5);
    float opening=smoothstep(.43,.67+aa,recess)*sky;
    float bounce=smoothstep(sill+.13,sill+.57,rear.y);
    core=mix(core,vec3(.408,.481,.457)*(.57+.43*bounce),opening*.73);
    core*=1.-.78*max(band,rearMull)*fidelity;
    core=mix(core,vec3(.248,.252,.245),1.-ground);
    core=mix(core,vec3(.217,.251,.236)*(.74+.23*sign(nearWall.x-start)),column*fidelity*ground);
    // Follow a second, more distant opening behind the near returns.
    // No repetition of handles or door frames in the reflection.
    if(westDoor || eastHall || ibLobby){
        vec2 inner=pt+slope*4.85;
        float clearWidth=westDoor?3.41:(eastHall?3.12:4.83);
        float lateral=abs(inner.x-start);
        float wall=smoothstep(clearWidth-.07,clearWidth+.058+aa,lateral);
        float wallTop=smoothstep(head-.42,head-.32,inner.y);
        float plinth=1.-smoothstep(sill+.21,sill+.26+aa,inner.y);
        float stripe=abs(mod(inner.x-start+.68,1.36)-.68);
        float seam=1.-smoothstep(.016,.026+aa,stripe);
        float recessLight=.32+.54*smoothstep(sill+.01,head,inner.y);
        vec3 returnTint=mix(vec3(.134,.158,.17),vec3(.396,.359,.307),recessLight);
        core=mix(core,returnTint*(1.-.37*seam),wall*.73);
        core*=1.-.41*max(plinth,wallTop);
        core+=vec3(.146,.159,.146)*plinth*(1.-wall)*.75;
        core*=1.-.29*opening;
        core*=1.-.29*seam*(1.-wall)*ground;
        core=mix(core,vec3(.114,.138,.146),.56*column);
    }
    core*=1.-.43*edge;
    float overhead=(head-.16-p.y)/max(.015,slope.y);
    float depth=clamp(overhead,.0,8.32);
    float soffit=(1.-smoothstep(5.4,8.3,depth))*smoothstep(.002,.08,slope.y);
    float u=across+slope.x*depth;
    float groove=abs(mod(depth+.73,1.46)-.73);
    float joint=1.-smoothstep(.012,.058+aa,groove);
    float row=abs(mod(u-start+2.03,4.06)-2.03);
    float fixture=(1.-smoothstep(.036,.061+aa,row))*smoothstep(1.04,1.31,depth)
                   *(1.-smoothstep(3.96,4.16,depth))*min(1.,.047/aa);
    vec3 top=mix(vec3(.416,.402,.372),vec3(.159,.18,.191),depth*.098);
    core=mix(core,top*(1.-.28*joint),soffit);
    // Use the rear supports and the ceiling to occlude artificial light.
    // Even at eye level the glazing should not turn into one bright stripe.
    float bay=floor((rear.x-start+.5*pitch)/pitch);
    float occupied=smoothstep(-.36,.74,sin(2.399*bay+floor(head)*1.683));
    float insideLight=(.08+.71*occupied)*(.28+.63*sky+.14*ground);
    insideLight*=(1.-.63*column)*(1.-.74*max(band,rearMull)*fidelity);
    insideLight*=1.-.51*soffit;
    core=core*(1.-.745*night)+mix(vec3(.288,.351,.407),vec3(.587,.478,.347),
                    .45+.42*occupied)*night*(.062+.84*insideLight);
    core+=vec3(.648,.612,.535)*fixture*soffit*fidelity*(.71+.25*night);
    // Retain the actual opposite bank from reflected46. Under a deep
    // soffit, the reflected sky terminates on the lip above the viewer.
    float cover=max(.5,lab?3.39:(entry?1.28:2.05));
    float shade=smoothstep(head-.16,head+.02,p.y+cover*slope.y);
    float cloud=smoothstep(.016,.292,ray.y);
    float floorGlow=1.-smoothstep(-.52,-.06,ray.y);
    vec3 outside=mix(film,vec3(dot(film,vec3(.26,.62,.12))),.41);
    outside=mix(outside,vec3(.36,.372,.36)*daylight,floorGlow*.36);
    outside=mix(outside,vec3(.129,.143,.15)*(.43+.57*daylight),shade*.74);
    float landscape=smoothstep(-.09,-.014,ray.y)*(1.-smoothstep(.014,.096,ray.y));
    outside*=1.-.37*landscape*daylight;
    // Deep entries show the rear wall head-on. At grazing incidence
    // they pick up the avenue, without turning the whole lobby silver.
    float strength=mix((lab?.359:(entry?.216:.284))+.128*cloud,.842,fresnel);
    if(ibLobby || westDoor || eastHall){
        float lowSky=smoothstep(-.23,-.06,ray.y)*(1.-smoothstep(.05,.28,ray.y));
        strength=mix(strength,.548+.267*fresnel,lowSky*daylight);
        outside=mix(outside,film,lowSky*.42);
    }
    float transmission=1.-.27*shade;
    vec3 result=mix(core*transmission,outside,strength*(1.-.48*night));
    float stop=smoothstep(head-.117,head+.03,p.y)+1.-smoothstep(sill-.015,sill+.099,p.y);
    return result*(1.-.29*clamp(stop,0.,1.))*(lab?.887:1.);
}

// Values in address are authored once on each actual four-corner lite.
// The rear plane slides with the eye, the gaskets stay fixed to the cut.
// 3690–91 and 3717–19. These two large mirror banks face different
// buildings. Intersect the reflected ray with the facing elevations at
// their actual setbacks. This keeps the opposite roof in one place across
// the glass doors and upper lights. The height field supplies trees, sky
// and ground. No second render pass, texture capture or pasted photograph.
vec3 hallReturn69(vec3 p,vec3 ray,vec3 scene,float quality,float px){
    float night=cap28.w;
    float horizon=smoothstep(-.059,.264,ray.y);
    vec3 sky=mix(vec3(.831,.835,.842),vec3(.449,.599,.742),smoothstep(.04,.766,ray.y));
    vec3 light=mix(scene,sky*(1.-.863*night),horizon*.44);
    bool across=p.z< -44. && ray.z< -.156;
    bool avenue=p.z> -16. && ray.z>.183;
    if((across||avenue) && quality>.012){
        float d=((across?-71.33:25.76)-p.z)/ray.z;
        float x=p.x+d*ray.x;
        // 07F ends before the break in the lawn, 07D stands further back.
        if(avenue && (x>355.09||x<280.4)){
            d=((x>355.?40.01:34.29)-p.z)/ray.z;
            x=p.x+d*ray.x;
        }
        float y=p.y+ray.y*d;
        float edge=across?min(x-159.95,251.24-x):min(x-267.2,375.72-x);
        if(avenue)edge=min(edge,max(355.09-x,x-360.01));
        float roof=across?23.07:((x>280.4&&x<355.09)?15.202:17.58);
        float blur=clamp(.033+.00314*d+px*2.11,.084,1.72);
        float silhouette=smoothstep(-blur,blur,min(min(roof-y,y),edge));
        vec2 pitch=across?vec2(3.637,4.687):vec2(3.409,4.073);
        vec2 offset=across?vec2(160.14,4.304):vec2(282.069,4.039);
        vec2 cell=(vec2(x,y)-offset)/pitch;
        vec2 inset=abs(fract(cell)-.5)*pitch;
        vec2 halfPane=across?vec2(1.158,1.336):vec2(1.26,1.139);
        vec2 reveal=halfPane-inset;
        float pane=smoothstep(-blur,blur,min(reveal.x,reveal.y));
        float frame=1.-smoothstep(.044,blur+.112,abs(inset.x));
        float overhang=1.-smoothstep(0.,blur+.29,abs(reveal.y-.054));
        float shade=clamp(.78-.075*ray.x+.084*y/roof,.5,1.);
        vec3 wall=vec3(.407,.421,.437)*shade;
        if(across && y<4.29)pane=.94;
        wall=mix(wall,vec3(.112,.139,.159)+.062*frame+.093*y/roof,pane);
        wall-=.058*overhang;
        light=mix(light,wall*(1.-.678*night),silhouette*quality*.921);
    }
    return light;
}

// Ceramic screen on the reading rooms and community link. Dimensions
// are visual estimates. Integrate a periodic stripe over the footprint,
// then converge to its mean when the pitch spans less than two pixels.
float stripeArea72(float x,float fill){
    return floor(x)*fill+min(fract(x),fill);
}
float screen72(float y,float pitch,float fill,float px){
    float x=y/pitch;
    float w=max(.003,px/pitch);
    float resolved=(stripeArea72(x+.5*w,fill)-stripeArea72(x-.5*w,fill))/w;
    return mix(resolved,fill,smoothstep(.43,.87,w));
}

vec3 paneField72(vec3 dye,vec3 p,vec3 n,vec2 address,vec2 metres,float baked,float px){
    vec3 view46=normalize(p-eye28.xyz+vec3(.00001));
    vec3 ray=reflect(view46,n);
    float incidence=clamp(abs(dot(n,view46)),0.,1.);
    float fresnel=pow(1.-incidence,5.);
    float near46=(1.-smoothstep(.031,.153,px))*(1.-smoothstep(47.,86.,depthJade));
    float night=cap28.w;
    float gold=rim28.w;
    bool court50=p.x< -108.49 && p.x> -322. && p.z> -71. && p.z<85. && abs(n.y)<.18;
    // E04, G27 and 1229: the previous blanket exclusion removed even
    // the nearest opposite facade. Trace only the foreground windows,
    // reusing the same height field and arched silhouette as the water.
    bool shorePane=court50 && p.x< -183.36 && p.z> -56. && p.z<84.;
    float shoreDetail=shorePane?near46*(1.-smoothstep(24.,52.,depthJade)):0.;
    float traceWeight=court50?shoreDetail*.71:near46*.79;
    if(court50 && p.x> -114.)traceWeight=near46*.54;
    vec3 mirror=reflected46(p,ray,traceWeight);
    if(shoreDetail>.01 && era28.z==0. && p.y<8. && p.x> -252.){
        mirror=mix(mirror,arcade32(mirror,p,ray),shoreDetail);
    }
    float fidelity=(1.-smoothstep(.061,.269,px))*(1.-smoothstep(64.,131.,depthJade));
    // Keep the horizon in world space. A pane address contains an
    // arbitrary shade key, so it cannot define the elevation of the sky.
    float sky59=smoothstep(-.018,.36,ray.y);
    float veil59=.5+.5*sin(9.*ray.x+ray.z*6.+sin(ray.y*14.+ray.z*4.));
    vec3 overcast59=mix(vec3(.72,.77,.82),vec3(.44,.605,.736),sky59);
    overcast59+=vec3(.12,.107,.083)*veil59;
    mirror=mix(mirror,overcast59,sky59*(.176+.304*cloud28.x)*(1.-night));
    if(p.x< -236. && p.x> -289. && p.z> -24. && p.z<6. && abs(n.y)<.16){
        vec3 grey=vec3(dot(mirror,vec3(.25,.64,.11)));
        mirror=mix(mirror,grey*vec3(.94,.985,1.05),.61);
        mirror*=1.-.24*smoothstep(3.86,13.,p.y);
    }
    if(p.x>119.15 && p.x<130.274 && p.z< -13.1 && p.z> -27.8 && abs(n.y)<.161){
        bool door=abs(p.z+14.76)<1.068 && p.x<120. && p.y<3.216;
        bool link=p.y>10.53 && abs(n.z)>.84;
        float hi=link?14.82:(door?3.114:p.y<4.31?4.269:10.151);
        float floor=link?10.78:(hi<4.31?.102:4.27);
        vec3 glass=reveal69(p,n,ray,view46,mirror,px,fidelity,fresnel,false,false,door,floor,hi);
        if(link){
            float frit=screen72(p.y-10.78,.084,.205,px);
            glass=mix(glass,vec3(.721,.774,.778)*(1.-.76*night),.384*frit);
        }
        return mix(glass,vec3(.277,.363,.423)*(1.-.68*night),link?.153:.088);
    }
    // 071, 076–079 and 083. The metal spandrels and the low
    // vision lights share one flat reflection across the pane joints.
    bool northWest=p.x>40.77 && p.x<119.42 && p.z< -34.054 && p.z> -38.45;
    bool northEast=p.x>129.731 && p.x<201.918 && p.z< -42.644 && p.z> -47.774;
    if((northWest || northEast) && abs(n.z)>.86 && p.y<23.611){
        bool foyer=northWest?abs(p.x-60.)<3.33:abs(p.x-159.689)<2.825;
        bool bottom=p.y<4.069;
        bool door=foyer && bottom;
        float stepH=northWest?4.372:5.739;
        float first=northWest?4.61:4.389;
        float lo=bottom?.101:first+floor(max(0.,p.y-first)/stepH)*stepH;
        float hi=bottom?(door?3.142:4.063):lo+stepH;
        if(foyer && !bottom){lo=3.244;hi=northWest?18.032:22.645;}
        float grey=dot(mirror,vec3(.214,.684,.102));
        vec3 reflected=mix(mirror,grey*vec3(.959,.979,1.009),.52);
        // Catch the red returns and pale reveals across the path at
        // the reflected ray's elevation, never at a fixed pane height.
        float zwall=p.x<140.?-64.616:-71.453;
        vec2 opposite=p.xy+ray.xy*clamp(abs(zwall-p.z)/max(abs(ray.z),.075),.1,82.);
        float ox=opposite.x;
        bool wing=(ox>43.78 && ox<135.19) || (ox>153.411 && ox<213.9);
        if(wing && opposite.y>.18 && opposite.y<23.28){
            vec2 modl=vec2((ox-(ox<141.?45.72:157.31))/(ox<141.?3.455:3.189),
                           (opposite.y-6.64)/4.69);
            vec2 f=abs(fract(modl+.5)-.5);
            float fog=clamp(px*.167,.016,.175);
            float open=1.-smoothstep(.35-fog,.36+fog,max(f.x,f.y*1.29));
            float reveal=1.-smoothstep(.409-fog,.417+fog,max(f.x,f.y*1.29));
            vec3 dorm=mix(vec3(.452,.45,.422),vec3(.67,.692,.676),reveal);
            dorm=mix(dorm,vec3(.188,.226,.241),open);
            dorm*=1.-.31*(1.-smoothstep(.013,.04+fog,abs(f.x-.11)));
            if(abs(ox-89.)<4.183 || abs(ox-209.279)<3.741){
                dorm=mix(vec3(.201,.254,.276),vec3(.618,.114,.086),step(3.451,abs(ox-(ox<141.?89.:209.279))));
            }
            dorm=mix(vec3(.165,.187,.207),dorm,smoothstep(4.02,4.49,opposite.y));
            float sharpness=smoothstep(.289,.706,abs(ray.z))*(1.-.74*fog);
            reflected=mix(reflected,dorm,sharpness*(1.-night)*.842);
        }
        vec3 behind=reveal69(p,n,ray,view46,reflected,px,fidelity,fresnel,
                             false,false,door,lo,hi);
        float wash=(door?.263:(bottom?.429:.595))*(1.-.812*night);
        return mix(behind,reflected,wash);
    }
    // 068 and 072. The return and the long shaded facade share a
    // single horizontal reflection. The high glass is visible between fins.
    if(p.x>40.41 && p.x<119.46 && abs(n.z)>.88 && p.z> -13.53 &&
       p.z<(p.x<56.44?-7.18:-12.398)){
        bool door=abs(p.x-69.5994)<4.052 && p.y<3.51;
        bool low=p.y<4.25;
        float lo=low?(door?.072:.193):4.485+floor(max(0.,p.y-4.455)/4.594)*4.594;
        float head=low?(door?3.321:3.993):lo+3.335;
        float gray=dot(mirror,vec3(.237,.669,.094));
        vec3 sheen=mix(mirror,gray*vec3(.848,.928,.97),.539);
        vec3 clear=reveal69(p,n,ray,view46,sheen,px,fidelity,fresnel,false,false,door,lo,head);
        float shadow=low?1.-smoothstep(1.56,3.81,(head-p.y)/max(.006,ray.y)):.0;
        float bright=smoothstep(.035,.622,ray.y)*(1.-sky59*.41);
        vec3 pale=mix(sheen,vec3(.316,.398,.439),.64*bright);
        return mix(clear*(door?.991:.762),pale,(low?.224:.438)*(1.-.729*night))*(1.-.284*shadow);
    }
    // Community east, 072. Read the full height of the four vertical
    // lights as a single recessed volume. Keep ground reflections below
    // the transom and the upper reflection continuous between mullions.
    if(p.x>140.84 && p.x<201.98 && p.z> -10.83 && p.z< -8.29 && abs(n.z)>.91){
        bool lobby=abs(p.x-179.28)<3.57 && p.y<11.26;
        bool ground=p.y<3.579;
        bool wing=p.x>185.48 && p.y<11.;
        float top=lobby?(ground?3.433:10.952):(wing?(p.y<5.?3.953:10.802):
                  (ground?3.521:(p.y>15.46?20.63:14.924)));
        float bottom=lobby?(ground?.059:3.531):(wing?(p.y<5.?.729:5.93):
                     (ground?.168:(p.y>15.46?15.455:3.64)));
        float lum=dot(mirror,vec3(.252,.618,.13));
        vec3 film=mix(mirror,vec3(.931,.984,1.02)*lum,.516);
        vec3 inside=reveal69(p,n,ray,view46,film,px,fidelity,fresnel,false,false,
                               lobby,bottom,top);
        float sky=smoothstep(.04,.712,ray.y);
        // The low winter light and the opposite elevation form a
        // long cool reflection. The sunshades visibly darken the head.
        vec3 skyTone=mix(vec3(.271,.344,.367),vec3(.419,.552,.64),sky);
        float roof=(top-p.y)/max(.01,ray.y);
        float shade=(1.-smoothstep(2.921,4.859,roof))*smoothstep(.001,.046,ray.y);
        film=mix(film,skyTone,.728*smoothstep(.014,.22,ray.y));
        float v=abs(mod(p.x+1.19,2.51)-1.255);
        float rib=(1.-smoothstep(.016,.056+px,v))*smoothstep(.36,1.39,v+1.03);
        inside*=1.-.132*rib*fidelity;
        float weight=(lobby?.298:.343)+.104*sky;
        vec3 glass=mix(inside*(ground?.814:.792),film,weight*(1.-night*.874));
        return glass*(1.-.278*shade)*(1.-night*(.087+.114*sky));
    }
    // 4042–4067, 5070. The white box marks the joint between a
    // recessed hotel bay and the wide, flush conference-room glazing.
    // Use one plane through all six lights. Only the solid opening and
    // the two deep balcony decks shade the reflected sky.
    if(shorePane && abs(n.y)<.14 && p.y<16.43){
        vec2 quay=p.xz-vec2(-245.74664,-15.12);
        float u=dot(quay,vec2(-.222,-1.))*.97623;
        float depth=dot(quay,vec2(1.,-.222))*.97623;
        bool lake=u> -70.27 && u<38.58 && depth> -1.06 && depth<1.74 && abs(n.x)>.836;
        bool gallery=p.x> -229.92 && p.x< -186.36 && p.z>52.88 && p.z<56.79 && abs(n.z)>.837;
        bool east=p.x> -186.78 && p.x< -183.36 && p.z>56.68 && p.z<83.72 && abs(n.x)>.76;
        if(lake || gallery || east){
            bool lobby=lake && abs(u)<3.61;
            bool hall=lake && u>4.16;
            bool doorway=lobby && p.y<3.98;
            bool deep=gallery && p.y>4.72;
            float head=gallery?(p.y<4.72?4.66:(p.y<10.?9.91:15.171)):
                (lobby?(doorway?3.815:14.467):(hall?(p.y<4.58?4.341:15.72):
                (east?(p.y<4.14?3.926:14.21):(p.y<4.61?4.594:(p.y<8.34?8.279:(p.y<11.84?11.831:15.171))))));
            float sill=gallery?(p.y<4.72?.421:(p.y<10.?5.08:10.119)):
                (lobby?(doorway?.562:3.981):(hall?(p.y<4.58?.207:4.611):
                (east?.086:max(.148,head-3.79))));
            float silver=dot(mirror,vec3(.244,.614,.142));
            vec3 film=mix(mirror,silver*vec3(.932,.984,1.048),lobby?.734:.432);
            // A second, offset row of dark framing behind the doors is
            // visible when looking through them from either side.
            vec3 clear=reveal69(p,n,ray,view46,film,px,fidelity,fresnel,false,
                                gallery,doorway,sill,head);
            // 4051 and 4066. Reflect the actual opposite wall on
            // the two real axes. Keep the pavilion reflection nearest.
            if(fidelity>.02 && era28.z==0. && !deep && !lobby && !hall && !east && ray.y<.42){
                float axis=gallery?ray.z:ray.x;
                float t=gallery?(-125.76-p.z)/min(-.012,axis):(-109.91-p.x)/max(.012,axis);
                vec3 hit=p+t*ray;
                float along=gallery?hit.x:hit.z;
                float ok=gallery?step(-292.,along)*step(along,-155.):step(-20.16,along)*step(along,71.);
                float height=gallery?12.:21.5;
                float seen=smoothstep(.3,1.,hit.y)*(1.-smoothstep(height-.26,height+.04,hit.y))*ok;
                float gap=abs(mod(along+2.02,4.04)-2.02);
                float transom=abs(mod(hit.y+.21,4.05)-.23);
                float beam=1.-smoothstep(.212,.427,transom);
                float leg=1.-smoothstep(.378,.68,gap);
                vec3 other=mix(vec3(.063,.095,.111),vec3(.498,.514,.485),max(beam,leg));
                float mask=seen*near46*(1.-night);
                clear=mix(clear,other,(gallery?.23:.492)*mask);
                if(gallery)clear=mix(clear,mirror,.489*shoreDetail);
            }
            if(doorway || (gallery && !deep)){
                float along=gallery?p.x+211.701:u;
                float theta=gallery?view46.x:dot(view46.xz,vec2(-.222,-1.))*.97623;
                float rear=along+theta*1.833/max(.18,incidence);
                float upright=abs(mod(rear+.56,1.132)-.566);
                float rail=abs(p.y+view46.y*1.833/max(.18,incidence)-3.173);
                float trim=1.-smoothstep(.021,.034+1.37*px,min(upright,rail));
                clear*=1.-.44*trim*fidelity;
                return clear*vec3(.728,.759,.773);
            }
            if(lobby || hall || east){
                float sky=smoothstep(.03,.276,ray.y);
                vec3 reflected=mix(film,vec3(.392,.433,.492)*(.97-.833*night),.286*sky);
                float glass=hall?.793:(lobby?.756:.541);
                reflected=mix(reflected,reflected*vec3(.792,.941,1.123),sky*.742);
                clear=mix(clear,reflected,glass*(.479+.521*sky)*(1.-night*.523));
                if(lobby && p.y>8.98 && p.y<9.34)clear*=.713;
            }else if(!deep){
                clear=mix(clear,film*vec3(.74,.85,.94),.232*sky59);
                float shade=1.-smoothstep(.003,.105,abs(p.y-head+.06));
                clear*=vec3(.761,.805,.881)*(1.-.321*shade);
            }else clear*=.677;
            return clear;
        }
    }
    // 021–024 and 034. A single shadowed window line connects the
    // vertical blade banks. Preserve the dark vertical return at the low
    // wing of AD and the exposed, unshaded sky above the library podium.
    bool lib69=p.x>38. && p.x<126. && p.z>27.7 && p.z<79. && p.y<18.;
    bool ad69=p.x>206. && p.x<211.55 && p.z>25.5 && p.z<85.;
    bool utility69=p.x>24. && p.x<29. && p.z> -206. && p.z< -162. && p.y<7.;
    bool lower69=p.z>27.98 && p.z<28.396 && p.y<8.87 && abs(n.z)>.9;
    if(abs(n.y)<.15 && ((lib69 && !lower69) || ad69 || utility69)){
        bool axis=abs(n.z)<.5;
        float u=axis?p.z:p.x;
        float sill=ad69?.26:(utility69?.176:.087);
        // The two upper floors have real transoms at 12.756 / 13.630.
        // Only the glass behind these rails gets the book-page frit.
        bool upper=lib69 && p.x>56.99 && p.y>9.532 && p.y<17.78;
        float story=ad69?4.08:4.394;
        float top=utility69?3.99:sill+(floor((p.y-sill)/story)+1.)*story;
        if(upper)top=p.y<13.63?12.756:17.033;
        float face=axis?view46.z:view46.x;
        vec2 back=vec2(u,p.y)+vec2(face,view46.y)*(ad69?2.93:2.317)/max(.22,incidence);
        float pitch=ad69?4.553:5.982;
        float edge=abs(mod(back.x+pitch*.5,pitch)-pitch*.5);
        float leg=1.-smoothstep(.137,.167+px,edge);
        float lights=1.-smoothstep(.024,.056+px,abs(back.y-top+.527));
        float side=smoothstep(top-.51,top-.33,back.y);
        float heads=smoothstep(top-.346,top-.016,p.y);
        float column=1.-smoothstep(.065,.116+px,abs(back.y-top));
        vec3 inside=mix(vec3(.081,.108,.113),vec3(.297,.301,.28),leg);
        inside=mix(inside,vec3(.263,.261,.247),side);
        inside*=(1.-.69*night)*(1.-column*.31);
        inside+=vec3(.784,.736,.619)*lights*smoothstep(.419,.65,edge)*fidelity*(.61+.36*night);
        vec3 silver=mix(mirror,vec3(dot(mirror,vec3(.26,.61,.13))),.39);
        float reflectance=mix((ad69?.387:(utility69?.307:.46))+.174*sky59,.886,fresnel);
        float bay=floor((back.x+pitch*.5)/pitch);
        float occupied=smoothstep(-.57,.53,sin(bay*2.41+top*1.31));
        inside+=night*vec3(.484,.347,.211)*(.11+.71*occupied)*(.37+.63*side)*(1.-leg);
        if(lib69 && !upper){
            float slit=smoothstep(.26,.87,edge)*(1.-side);
            inside+=vec3(.214,.267,.242)*slit*(1.-night)*smoothstep(.08,1.08,top-back.y);
            reflectance*=.87;
        }
        vec3 result=mix(inside,silver*vec3(.865,.954,1.019),reflectance*(1.-.54*night));
        if(upper){
            float spandrel=step(17.032,p.y);
            // Keep the intermediate band as glazing. A slim actual
            // transom already exists at 13.193 m (public67.library).
            float middle=step(12.755,p.y)*(1.-step(13.63,p.y));
            float frit=screen72(p.y-9.541,.089,.235+.092*max(middle,spandrel),px);
            vec2 viewBack=vec2(u,p.y)+vec2(face,view46.y)*(1.52/max(.16,incidence));
            float end=abs(mod(viewBack.x+2.99,5.98)-2.99);
            float run=1.-smoothstep(.029,.054+px,abs(viewBack.y-top+.362));
            float bars=1.-smoothstep(.091,.132+px,end);
            float bright=smoothstep(.49,.83,end)*(1.-smoothstep(2.49,2.69,end));
            result*=1.-.28*bars*fidelity;
            result+=vec3(.637,.579,.481)*bright*run*fidelity*(.56+.34*night);
            result=mix(result,silver*vec3(.562,.687,.739),.41*middle);
            vec3 backing=mix(vec3(.081,.133,.171)*(1.-.72*night),silver,.187);
            result=mix(result,backing,.886*spandrel);
            result=mix(result,vec3(.755,.811,.823)*(1.-.78*night),frit*.53);
        }
        if(lib69){
            // 021, 023. The reflective outer skin sits above a darker
            // reading room. Only the recessed slab edge is near black.
            float shelf79=1.-smoothstep(.061,.154+px,abs(p.y-8.81));
            vec3 blue79=mix(vec3(.617,.728,.841),vec3(.834,.932,1.096),(upper?1.:0.));
            result*=mix(blue79,vec3(1.),night)*(1.-.41*shelf79);
            if(upper){
                float line79=min(abs(p.y-12.51),abs(p.y-16.835));
                result+=night*vec3(.615,.497,.313)*(1.-smoothstep(.035,.116+px,line79));
            }
        }else if(ad69){
            // O19. A deeper slate tone is visible in the return above
            // the short south bank. Floor shadows stop at the corner.
            vec3 sky79=mix(vec3(.091,.172,.29),vec3(.392,.55,.713),smoothstep(6.9,23.7,p.y));
            float joint79=abs(mod(p.y-.196,4.08)-2.04);
            result=mix(result,sky79,.641*(1.-night)*(1.-fresnel)*smoothstep(55.,68.,p.z));
            result*=1.-.23*smoothstep(1.66,1.89,joint79);
        }
        float portico=ad69 && p.z>49.34 && p.z<56.32 && p.y<9.25?.6:1.;
        return result*(1.-.324*heads)*portico;
    }
    // D13. The north podium has a second row of supports behind the
    // glass. Reproject it with eye movement, leaving the real fins in front.
    if(lib69 && lower69){
        vec2 interior=p.xy+view46.xy*(2.9/max(.26,abs(view46.z)));
        float col=abs(fract((interior.x-83.)/6.08+.5)-.5)*6.08;
        float pillar=1.-smoothstep(.184,.213+px,col);
        float floorLine=1.-smoothstep(.077,.128+px,abs(interior.y-4.17));
        float light=1.-smoothstep(.022,.043+px,abs(mod(interior.y,4.17)-3.76));
        light*=smoothstep(.33,.46,col);
        // 023: a second line of daylight is visible between the
        // inner piers. Its verticals must shift under a raking view.
        vec2 rear=p.xy+view46.xy*(6.37/max(.26,abs(view46.z)));
        float repeatX=abs(mod(rear.x-83.+3.04,6.08)-3.04);
        float repeatY=mod(rear.y-.11,4.17);
        float aperture72=smoothstep(.54,.64+px,repeatX)*smoothstep(.3,.47,repeatY)
                     *(1.-smoothstep(3.39,3.67,repeatY))*step(.17,rear.y)
                     *(1.-smoothstep(8.05,8.41,rear.y));
        float bar=1.-smoothstep(.027,.046+px,abs(mod(rear.x-83.+.76,1.52)-.76));
        vec3 behind=mix(vec3(.124,.155,.162),vec3(.454,.556,.536),aperture72*(1.-.81*bar));
        vec3 inside=mix(behind,vec3(.319,.321,.304),max(pillar,floorLine));
        float row=floor((interior.x-83.)/6.08+.5);
        float on=smoothstep(-.55,.63,sin(row*2.37+step(4.21,interior.y)*3.12));
        inside=inside*(1.-.58*night)+vec3(.369,.262,.174)*night*on*(1.-pillar);
        inside+=vec3(.78,.716,.591)*light*near46*(.42+.58*on);
        vec3 lowerGlass=mix(inside,mirror,(.343+.347*fresnel)*(1.-.49*night));
        return mix(lowerGlass,mirror,smoothstep(.56,.92,1.-incidence));
    }
    // B03 looks across the court at the red return of the adjoining
    // reading room. The sign of the ray and the shared plane keep the
    // reflected window jambs continuous across the door transom.
    if(p.z> -154. && p.z< -152. && abs(p.x-206.7)<3.76 &&
       p.y>2.64 && p.y<3.56 && ray.z>.23 && era28.z==0.){
        // The north-facing return of 15A is at Z=-101.1.
        vec3 hit=p+ray*((-101.1-p.z)/ray.z);
        float jamb=abs(fract((hit.x-213.25)/3.18+.5)-.5);
        float storey=fract((hit.y-.43)/3.76);
        float trim=1.-smoothstep(.02,.046+px,jamb);
        float edge=1.-smoothstep(.06,.12+px,abs(storey-.74));
        vec3 facing=mix(vec3(.252,.324,.352),vec3(.657,.664,.634),max(trim,edge));
        float mask=smoothstep(0.,.43,hit.y)*(1.-smoothstep(20.7,21.3,hit.y));
        mask*=1.-smoothstep(46.,47.,abs(hit.x-205.4));
        mirror=mix(mirror,facing,.51*mask*near46*(1.-night));
    }
    // 4127–4134. The upper and lower glass turn on one plane.
    // Reflect the return using the camera ray. A pane's UV must never
    // repeat the end bay as it would on a tiled decal.
    if(p.x> -317.84 && p.x< -253.3 && p.z> -27.04 && p.z<84.17 && abs(n.y)<.15){
        vec2 tangent=vec2(.164399,.986394);
        vec2 normal=vec2(-tangent.y,tangent.x);
        vec2 west=p.xz-vec2(-270.708,-6.25);
        float across=dot(west,tangent);
        float depth=dot(west,normal);
        bool portal=across> -8.34 && across<6.02 && depth>.38 && depth<1.71;
        bool corner=abs(p.z+26.682)<1.55 && abs(n.z)>.93;
        if((across> -18.6 && across<91.59 && depth> -.431 && depth<1.52 && abs(n.x)>.84) || corner){
            float head=portal?(p.y<3.61 && across> -4.61?3.543:15.346):
                         (p.y<4.17?4.134:(p.y<8.14?8.066:(p.y<12.16?12.084:15.811)));
            float bottom=portal?.07:max(.143,head-3.86);
            vec3 glass=reveal69(p,n,ray,view46,mirror,px,fidelity,fresnel,false,false,
                              portal,bottom,head);
            float sky=smoothstep(.11,.66,ray.y);
            if(!portal){
                float silver=dot(mirror,vec3(.264,.619,.117));
                vec3 outside=mix(mirror,vec3(silver)*vec3(.733,.922,.963),.62);
                float band=1.-smoothstep(.011,.061+px,abs(p.y-head+.221));
                return mix(glass*.724,outside*(.841-.38*band),(.475+.29*sky)*(1.-.38*night));
            }
            float du=dot(ray.xz,tangent);
            float t=(-9.02-across)/min(du,-.001);
            float h=p.y+t*ray.y;
            float d=dot(west+t*ray.xz,normal);
            vec3 film=mix(mirror*vec3(.843,.941,1.046),vec3(.202,.306,.466)*(.99-.833*night),sky*.61);
            if(du<-.01 && t>0. && d>.85 && d<24.6 && h>0. && h<16.24){
                float aa=clamp(px*(1.+t*.09),.012,.137);
                float x=abs(fract((d-.85)/4.389)-.5)*4.389;
                float y=abs(fract((h-.19)/3.88+.5)-.5)*3.88;
                float face=1.-smoothstep(.65,.68+aa,x);
                float beam=1.-smoothstep(.069,.078+aa,y);
                float mull=1.-smoothstep(.031,.049+aa,abs(x-1.698));
                vec3 wing=mix(vec3(.099,.167,.196),vec3(.668,.661,.63),face);
                wing=mix(wing,vec3(.846,.872,.84),max(mull,beam));
                float vis=smoothstep(.85,1.15,d)*(1.-smoothstep(22.,24.6,d))*(1.-smoothstep(16.04,16.24,h));
                film=mix(film,wing,.938*vis*fidelity*(1.-night));
            }
            float cover=smoothstep(15.31,15.597,p.y+1.337*view46.y/max(.24,incidence));
            bool base=p.y<3.644 && across> -4.66;
            float amount=(base?.29:.772+.109*fresnel)*(1.-.57*night);
            vec3 result=mix(glass*(base?.677:.79),film,amount);
            return result*(1.-.51*cover);
        }
    }
    // 0568: use the existing canopy field at the two trees in front of
    // the link. Sample it at the reflected position, not in pane UV.
    if(abs(p.x+177.36)<.13 && abs(p.z+117.46)<8.33 &&
       p.y>4.71 && p.y<8.03 && ray.x<-.18 && era28.z==0.){
        vec3 rayHit=p+ray*((-185.46-p.x)/ray.x);
        float crown=bank28(rayHit.xz,.31).g*32.;
        float foliage=smoothstep(rayHit.y-.61,rayHit.y+.54,crown);
        vec3 leaves=mix(vec3(.111,.181,.172),vec3(.296,.382,.297),smoothstep(4.,8.,rayHit.y));
        return mix(vec3(.187,.258,.289),mix(mirror,leaves,foliage*.82),.61*near46)*(1.-.72*night);
    }
    vec3 iron=mix(vec3(.112,.164,.207),dye*.54,.26);
    vec3 film=mirror*vec3(.939,.982,1.)+vec3(.003,.011,.019);
    if(abs(n.y)<.19 && p.y<17.4 && ((p.x>280.5 && p.x<354.235 && p.z>24.45 && p.z<26.41) ||
        (p.x>329.858 && p.x<363.428 && p.z>68.203 && p.z<70.431) ||
        (p.x>362.172 && p.x<375.625 && p.z>40.96 && p.z<48.01))){
        // Recessed panes in 3663/64 face north across the lawn. The rim
        // of the roof shades the top of each opening, not the stone face.
        float light=smoothstep(-.11,.539,ray.y);
        float sky=.13+.262*light+.4*fresnel;
        float base=smoothstep(.03,4.22,p.y);
        vec3 color=mix(vec3(.091,.121,.144)*(1.-.69*night),mirror,.219+sky*.684);
        return color*(.68+.32*base)*(1.-.159*smoothstep(15.145,16.177,p.y));
    }
    // 3647, 3690, 3705, 3719. The paired door leaves are in
    // separate hardware batches but share the curtain wall's reflection.
    if(p.x>223. && p.x<381.81 && p.z< -7. && p.z> -49. && p.y<4.34 && abs(n.y)<.21){
        vec3 glass=hallReturn69(p,ray,mirror,near46,px);
        float sky=smoothstep(-.074,.381,ray.y);
        vec3 dark=vec3(.057,.079,.088)*(1.-.77*night);
        return mix(dark,glass,.583+.201*fresnel+.103*sky);
    }
    // 3814–3962. Across a residence lobby the far wall, lights and
    // window reflection continue across the doors. The pale stone wing
    // opposite is only visible up to its roof. Use world metres here
    // since the real centre lites and side lites have different widths.
    bool dorm69=p.x>29.18 && p.x<265.66 && p.z< -61. && p.z> -228. &&
                (p.x<138.7 || p.x>156.77) && abs(n.y)<.14;
    // The two six-bay stairs face the north road. Place both flights
    // behind the uninterrupted lite at fixed world depths. The exterior
    // mullions, portal, treads and opaque returns are in stairwell69.
    bool lobbyH=abs(p.z+214.7525)<.016 && p.x>85.10 && p.x<94.35;
    bool lobbyD=abs(p.z+224.7465)<.016 && p.x>197.618 && p.x<207.08;
    if((lobbyH||lobbyD) && abs(n.z)>.98 && p.y<21.106){
        float hand=lobbyH?1.:-1.;
        float first=lobbyH?85.111:207.07;
        vec2 delta=view46.xy/max(.25,incidence);
        vec2 q=p.xy+delta*1.488;
        float run=clamp(((q.x-first)*hand-2.006)/4.718,0.,1.);
        float v=mod(q.y-.714,4.571);
        float aa=clamp(px*1.079,.013,.284);
        float flight=1.-smoothstep(.123,.146+aa,abs(v-(.274+(1.-run)*1.993)));
        vec2 back=p.xy+delta*2.966;
        float up=clamp(((back.x-first)*hand-2.006)/4.718,0.,1.);
        float y=mod(back.y-.714,4.571);
        float upper=1.-smoothstep(.127,.157+aa,abs(y-(2.267+up*2.013)));
        float slab=1.-smoothstep(.157,.193+aa,min(y,4.571-y));
        float grille=1.-smoothstep(.019,.037+aa,abs(v-(1.136+(1.-run)*1.993)));
        vec3 recess=mix(vec3(.151,.209,.213),vec3(.271,.349,.354),
                        smoothstep(.34,1.268,y)*(1.-smoothstep(3.31,4.519,y)));
        recess+=vec3(.226,.211,.196)*max(slab,.77*upper);
        recess=mix(recess,vec3(.537,.591,.581),max(flight,grille*.78)*fidelity);
        vec3 silver=mix(mirror,vec3(.73,.824,.884),.38*sky59);
        vec3 backlight=mix(recess,vec3(.64,.561,.454)*(.569+.366*flight),night*.816);
        return mix(backlight,silver,clamp(.358+.149*sky59+.316*fresnel+.086*gold-.161*night,.16,.83));
    }
    if(dorm69 && p.y<4.201){
        bool angled=abs(n.x)>.217 && abs(n.x)<.573;
        bool low=abs(p.z+152.854)<.546 && abs(p.x-206.7)<4.116 ||
                 abs(p.x-136.18)<.786 && abs(p.z+152.674)<5.967 ||
                 abs(p.x-30.48)<.808 && abs(p.z+120.744)<4.321;
        bool doorway=angled || low ||
                 (abs(p.z+64.365)<.64 && abs(p.x-102.072)<2.435) ||
                 (abs(p.z+62.15)<.629 && abs(p.x-88.963)<3.323) ||
                 (abs(p.z+71.01)<.719 && abs(p.x-209.012)<3.332);
        vec2 t=vec2(n.z,-n.x);
        float across=dot(t,p.xz);
        float slope=dot(t,view46.xz)/max(incidence,.19);
        float rise=view46.y/max(incidence,.19);
        vec2 back=vec2(across,p.y)+vec2(slope,rise)*6.875;
        vec2 nearPost=vec2(across,p.y)+vec2(slope,rise)*1.615;
        float top=angled?4.165:(low?3.556:4.041);
        float aa=clamp(px*(1.34+abs(slope)),.009,.233);
        float aperture=smoothstep(.037,.214,back.y)*(1.-smoothstep(top-.556,top-.376,back.y));
        float jamb=abs(mod(back.x+.828,1.656)-.828);
        float crossbar=1.-smoothstep(.026,.048+aa,abs(back.y-2.506));
        float frame=max(1.-smoothstep(.032,.065+aa,jamb),crossbar);
        float pier=1.-smoothstep(.181,.245+aa,abs(mod(nearPost.x+3.133,6.266)-3.133));
        float roof=smoothstep(top-.448,top-.213,nearPost.y);
        float floorShade=1.-smoothstep(-.241,.054,back.y);
        vec3 inner=mix(vec3(.082,.091,.099),vec3(.405,.447,.445),aperture*(1.-.76*frame));
        inner=mix(inner,vec3(.239,.245,.222),floorShade);
        inner=mix(inner,vec3(.244,.254,.239),pier*(1.-floorShade*.57));
        inner=mix(inner,vec3(.107,.123,.124),roof);
        float lamp=1.-smoothstep(.013,.036+aa,abs(nearPost.y-top+.361));
        float line=1.-smoothstep(1.262,1.381,abs(mod(nearPost.x+1.723,3.446)-1.723));
        inner=inner*(1.-.724*night)+vec3(.622,.563,.434)*(night*(.067+.357*aperture)+
              lamp*line*fidelity*(.611+.313*night));
        vec3 through=mix(inner,vec3(.083,.127,.151)*(1.-.58*night),doorway?.117:.32);
        // Steep rays hit the canopy underside. At a lower angle a single
        // reflection of the window reveals crosses the whole transom.
        float outsideHeight=p.y+ray.y*(angled?20.6:24.3)/max(incidence,.18);
        float u=across+slope*(angled?20.6:24.3);
        vec2 grid=abs(fract(vec2((u+.79)/3.39,(outsideHeight-6.54)/4.615)+.5)-.5);
        float blur=clamp(.031+px*1.435,.019,.21);
        float visible=smoothstep(3.934,4.556,outsideHeight)*(1.-smoothstep(22.18,23.106,outsideHeight));
        float window=1.-smoothstep(.342-blur,.342+blur,max(grid.x,grid.y*1.18));
        vec3 distant=mix(vec3(.596,.613,.595),vec3(.214,.284,.301),window);
        distant*=1.-.29*(1.-smoothstep(.018,.037+blur,abs(grid.x-.112)));
        float cover=smoothstep(top-.291,top+.028,p.y+(angled?3.804:(low?.582:2.19))*rise);
        vec3 reflection=mix(film,distant,.338*visible*fidelity*(1.-night));
        reflection*=1.-.596*cover;
        if(angled)reflection=mix(reflection,vec3(.29,.086,.073)*(1.-.72*night),cover*.676);
        reflection=mix(reflection,vec3(.31,.317,.305)*(1.-.69*night),
                             (1.-smoothstep(-.4,-.023,ray.y))*.386);
        float k=mix(doorway?.342:.463,.846,fresnel);
        vec3 pane=mix(through,reflection,k*(1.-.39*night));
        // A clear view below the lintel with a narrow shadow at the head.
        return pane*(1.-.337*smoothstep(top-.262,top,p.y))*(doorway?.97:.926);
    }
    // The four panes of each angled residence lounge share a recessed
    // ceiling and a single reflected sky. Keep mullions on the real mesh.
    if(p.y>5.24 && p.y<22.02 && p.x>65. && p.x<235. && p.z< -82. &&
       p.z> -210. && abs(n.y)<.04 && abs(n.x)>.28 && abs(n.x)<.5 &&
       min(metres.x,metres.y)<.008){
        vec2 tangent=vec2(n.z,-n.x);
        float u=dot(p.xz,tangent);
        float advance=dot(view46.xz,tangent)/max(.27,incidence);
        bool lowBay=(p.z> -181. && p.z< -100.);
        float first=lowBay?9.46:9.42;
        float second=lowBay?13.88:13.74;
        float floorY=p.y<first?5.28:(p.y<second?first:(p.y<18.03?second:18.03));
        float topY=p.y<first?first:(p.y<second?second:(lowBay?18.01:(p.y<18.03?18.03:21.91)));
        float depth=(topY-.42-p.y)/max(.02,view46.y);
        float travel=clamp(depth*incidence,.0,6.);
        float innerU=u+advance*travel;
        float ceiling=(1.-smoothstep(4.8,6.,travel))*smoothstep(.02,.19,view46.y);
        float shadow=smoothstep(topY-.61,topY,p.y);
        float col=abs(fract((u+advance*2.18)*.251+.5)-.5);
        float returnWall=1.-smoothstep(.019,.037+.34*px,col);
        vec3 room=mix(vec3(.105,.142,.157),vec3(.349,.353,.333),returnWall*.54);
        room*=.74+.26*smoothstep(floorY,floorY+1.31,p.y);
        // The ceiling is seen through the outer glass. Its light strips
        // recede with the eye instead of being painted onto the panes.
        float joint=abs(fract(innerU*.811+.5)-.5);
        float footprint=clamp(.811*px*(1.+abs(advance)/max(.23,view46.y)),.004,.4);
        float strip=1.-smoothstep(max(.0,.024-footprint),.024+footprint,joint);
        float light=strip*min(1.,.047/footprint)*smoothstep(.86,1.29,travel)
                    *(1.-smoothstep(3.1,4.26,travel))*near46;
        vec3 overhead=mix(vec3(.397,.39,.362),vec3(.18,.204,.216),shadow);
        room=mix(room,overhead,ceiling)*(1.-.78*night);
        room+=vec3(.47,.429,.366)*light*ceiling*(.42+.58*night);
        vec3 sky=mix(vec3(.751,.798,.818),vec3(.447,.60,.714),smoothstep(.0,.85,ray.y));
        vec3 coating=mix(film,sky,smoothstep(.01,.42,ray.y)*.63*(1.-night));
        // 3818 / 3903. The dark slab band recurs once per floor,
        // keeping the reflected elevations legible across all four lites.
        vec2 target=vec2(u,p.y)+vec2(advance,ray.y/max(.21,incidence))*19.88;
        float occupied=smoothstep(3.56,4.34,target.y)*(1.-smoothstep(19.72,22.86,target.y));
        vec2 q=abs(fract(vec2(target.x/3.518,(target.y-6.479)/4.537)+.5)-.5);
        float pane=1.-smoothstep(.265-px,.316+px,max(q.x,q.y*1.164));
        vec3 opposite=mix(vec3(.541,.564,.567),vec3(.145,.207,.234),pane);
        // Facing blocks are visible mainly below the line of the trees.
        // Keep the sky and the recessed ceiling legible at eye level.
        float lowStorey=1.-smoothstep(5.56,13.14,p.y);
        float exposure=mix(.185,.421,lowStorey)*(.64+.36*fresnel);
        coating=mix(coating,opposite,occupied*exposure*fidelity*(1.-night));
        room+=vec3(.652,.688,.699)*light*ceiling*(1.-night);
        float weight=mix(.476+.132*sky59,.836,fresnel);
        return mix(room,coating,weight*(1.-.42*night))*(1.-.32*shadow);
    }
    if(dorm69 && p.y>4.31 && p.y<23.29){
        // Folded red rims in 3623, 3760, 3769, 3789 and 3738–40 / 3883.
        // The lower B stair has three storeys, the D corners four.
        // Use the local curtain planes to keep neighbouring casements opaque.
        bool shortBay=p.y>5.32 && p.y<15.59 &&
          ((abs(p.x-263.111)<.044 && p.z< -132.68 && p.z> -136.34) ||
           (abs(p.z+136.341)<.043 && p.x>256.83 && p.x<263.12));
        bool cornerD=p.y>4.912 && p.y<23.028 &&
          ((abs(p.x-251.30)<.132 && p.z< -219.776 && p.z> -225.581) ||
           (abs(p.z+225.527)<.147 && p.x>245.31 && p.x<251.34) ||
           (abs(p.x-157.923)<.139 && p.z< -219.618 && p.z> -225.421) ||
           (abs(p.z+225.317)<.136 && p.x>157.894 && p.x<163.986));
        if(shortBay || cornerD){
            float floorH=shortBay?3.716:4.456;
            float baseY=shortBay?4.307:5.1;
            float story=floor((p.y-baseY)/floorH);
            float within=p.y-(story*floorH+baseY);
            float band=shortBay?smoothstep(floorH-.47,floorH-.16,within):
                       1.-smoothstep(.75,.974,within);
            float aa=clamp(px*1.47,.013,.238);
            vec3 dir=view46/max(.163,incidence);
            vec2 along=vec2(n.z,-n.x);
            float back=p.y+dir.y*1.43-(story*floorH+baseY);
            float offset=dot(p.xz+1.43*dir.xz,along);
            float rail=1.-smoothstep(.026,.042+aa,abs(back-(shortBay?1.04:1.812)));
            float stile=1.-smoothstep(.026,.043+aa,abs(fract(offset/1.497)-.5)*1.497);
            float post=stile*step(.458,back)*step(back,1.824);
            float slab=smoothstep(floorH-.276-aa,floorH-.179+aa,back);
            vec3 depth=mix(vec3(.185,.236,.252),vec3(.34,.384,.393),slab);
            depth+=vec3(.278,.264,.211)*max(post,rail)*fidelity;
            // 3769. Narrow parallel ceiling strips recede behind the glass.
            if(!shortBay && dir.y>.077){
                float r=(floorH-.329-within)/dir.y;
                // The two lites see one set of parallel recessed lamps.
                // Reflecting the strips independently at the corner made
                // a chevron through every floor on the opposite face.
                vec2 hit=p.xz+r*dir.xz;
                float axis=hit.x;
                float glow=1.-smoothstep(.022,.043+aa,abs(fract(axis/1.467)-.5)*1.467);
                float strip=smoothstep(.411,.625,r)*(1.-smoothstep(3.21,3.504,r));
                float louvre=smoothstep(.36,.883,abs(n.z))*(1.-smoothstep(7.,17.,p.y)*.883);
                depth+=vec3(.832,.818,.71)*glow*strip*fidelity*louvre;
            }
            vec3 silver=mix(vec3(.594,.676,.705),vec3(.829,.851,.874),sky59);
            vec3 reflected=mix(mirror,silver,.34+.233*sky59);
            vec3 vision=mix(depth,reflected,.57+.097*sky59+.196*fresnel);
            vec3 lit=mix(depth*vec3(1.41,1.027,.725),mirror,.299+.299*fresnel);
            vec3 finish=mix(vision,lit,night);
            return mix(finish,vec3(.226,.289,.339)*(1.-.73*night),.67*band);
        }
        // 3925 and 3941. Recessed stair glazing, uncurtained,
        // with the landings behind the continuous mullion line.
        if(abs(n.x)>.91 && p.y>4.977 && (
           (abs(p.x-159.275)<.218 && abs(p.z+77.483)<2.351) ||
           (abs(p.x-135.826)<.218 && abs(p.z+71.267)<2.351))){
            float u=p.x>145.?p.z+77.483:-p.z-71.267;
            float across=u+view46.z*1.16/max(.17,incidence);
            float y=p.y+view46.y*1.16/max(.17,incidence);
            float landing=mod(y-4.299,4.685);
            float flight=abs(landing-2.332-clamp(across,-1.904,1.904)*.597);
            float edge=1.-smoothstep(.073,.121+px,flight);
            float solid=1.-smoothstep(.246,.356+px,min(landing,4.685-landing));
            float upright=1.-smoothstep(.138,.189+px,abs(abs(across)-1.397));
            vec3 backing=mix(vec3(.068,.089,.103),vec3(.274,.287,.277),max(solid,.69*upright));
            backing=mix(backing,vec3(.407,.416,.394),edge*.829*fidelity);
            backing=mix(backing,vec3(.647,.512,.317)*(.67+.24*edge),.66*night);
            return mix(backing,mirror,mix(.422,.819,fresnel)*(1.-night*.51));
        }
        bool stair=(abs(p.x-164.602)<.714 && abs(p.z+101.119)<.191) ||
                   (abs(p.x-106.2)<1.211 && abs(p.z+64.64)<.37) ||
                   (abs(p.x-188.884)<1.199 && abs(p.z+71.534)<.44);
        float h=p.z< -101. && p.z> -184.6?3.716:4.677;
        float lo=4.311+h*floor((p.y-4.311)/h);
        float hi=lo+h;
        vec2 along=vec2(n.z,-n.x);
        vec2 slope=vec2(dot(view46.xz,along),view46.y)/max(.19,incidence);
        vec2 rear=vec2(dot(p.xz,along),p.y)+slope*.524;
        float seed=fract((floor(address.y*.5)+.5)*.4971+floor(lo)*.3613);
        float aa=clamp(px*1.377,.011,.21);
        float curtains=1.-smoothstep(.189,.274,seed);
        float fold=.5+.5*cos(rear.x*34.+.88*sin(rear.x*5.417));
        float fabric=curtains+(1.-curtains)*smoothstep(.24,.283,abs(fract(rear.x*.414)-.5))*seed;
        float rim=1.-smoothstep(.025,.081+aa,abs(rear.y-hi+1.097));
        vec3 shade=mix(vec3(.108,.133,.127),vec3(.489,.507,.477)*(.842+.153*fold*fidelity),fabric);
        float occupied=smoothstep(.634,.79,seed);
        vec3 warm=vec3(.727,.554,.329)*(.051+.789*occupied);
        shade=shade*(1.-.872*night)+warm*night*(1.-fabric*.44);
        shade+=vec3(.051,.064,.059)*rim;
        if(stair || min(metres.x,metres.y)<.009){
            shade=reveal69(p,n,ray,view46,film,px,fidelity,fresnel,false,false,false,lo,hi);
        }
        float t=dot(mirror,vec3(.227,.68,.093));
        vec3 soft=mix(mirror,vec3(.949,.991,1.012)*t,.648);
        float weight=mix(.467+.109*sky59,.841,fresnel);
        return mix(shade,soft,(1.-.512*night)*weight)*(1.-.171*smoothstep(hi-.946,hi-.537,p.y));
    }
    bool ib66=p.x> -201. && p.x< -57. && p.z>110. && p.z<156.;
    bool ab66=p.z>71.13 && p.z<72.03 && abs(p.x+74.61)<5.23;
    bool foyer69=abs(p.x+149.547)<7.99;
    bool west69=abs(p.x+110.5)<2.7 && p.z>14. && p.z<70.2 && abs(n.x)>.82;
    bool east69=p.x> -76.15 && p.x< -67.9 && p.z> -55.3 && p.z<71.04 && abs(n.x)>.85;
    bool main69=east69 && abs(p.z+12.49)<12.67;
    if((ib66 || ab66 || west69 || east69) && abs(n.y)<.18){
        bool lab69=ib66 && p.x> -141.55;
        float head=ib66?(foyer69?4.23:4.64):(west69?(p.z>34.83?6.48:4.31):(main69?4.11:4.81));
        float sill=lab69?.62:(ib66 && p.z>140.?.68:(ab66 || main69 || west69?.51:.14));
        if(p.y<head && p.y>sill-.26)
            return reveal69(p,n,ray,view46,film,px,fidelity,fresnel,lab69,east69,
                            foyer69 || main69 || ab66 || west69,sill,head);
    }
    if((ib66 || ab66) && abs(n.y)<.18){
        // 4980/4982/5011. The silver blades and horizontal opaque bands
        // stay in front of the continuous window. Recess the lower rail
        // and tilt the apparent slab returns with the angle of the eye.
        vec2 top=vec2(8.1,11.8);
        float head=p.y<8.51?top.x:(p.y<12.22?top.y:15.72);
        float pitch=ib66?3.33:4.12;
        float start=ib66?-130.97:-74.61;
        vec2 slope=vec2(abs(n.x)>.71?view46.z:view46.x,view46.y)/max(.22,incidence);
        vec2 back=vec2(abs(n.x)>.71?p.z:p.x,p.y)+slope*1.78;
        float joint=abs(mod(back.x-start+pitch*.5,pitch)-pitch*.5);
        float pillar=1.-smoothstep(.109,.143+px,joint);
        float blind=smoothstep(.51,.66,fract(floor((back.x-start)/pitch)*.398+head*.919));
        float bottom=head-2.86;
        float box=smoothstep(head-.39,head-.27,back.y);
        float light=1.-smoothstep(.021,.062+px,abs(back.y-head+.283));
        float shade=smoothstep(head-1.72,head-1.68,back.y)*blind;
        float lath=1.-smoothstep(.015,.039+px,abs(mod(back.y,.106)-.053));
        vec3 core=mix(vec3(.091,.122,.145),vec3(.328,.356,.359),pillar);
        core=mix(core,vec3(.513,.548,.552)*(.87+.13*lath*fidelity),shade*.76);
        core=mix(core,vec3(.282,.289,.279),box);
        core*=1.-.62*(1.-smoothstep(bottom-.04,bottom+.11,p.y));
        core=core*(1.-.71*night)+vec3(.657,.556,.39)*light*fidelity*(.48+.4*night);
        vec3 grey=vec3(dot(film,vec3(.24,.63,.13)));
        vec3 outer=mix(film,grey,.294)*vec3(.848,.941,1.009);
        float high=smoothstep(.051,.34,ray.y);
        float cover=smoothstep(14.91,16.11,p.y);
        float strength=mix(.344+.157*high,.869,fresnel);
        return mix(core,outer,strength*(1.-.54*night))*(1.-.44*cover);
    }
    // West court mirror and recessed lobbies. Oblique walls carry their
    // own tangent. Translate the inner surfaces with the eye while the
    // seals and stone returns remain real exterior geometry.
    bool westAb49=p.x> -173. && p.x< -108.49 && p.z> -70.9 && p.z<71.66;
    bool westHotel49=p.x> -322. && p.x< -254. && p.z> -56. && p.z<84.88;
    bool quay49=p.x> -255. && p.x< -237. && p.z> -55. && p.z< -9.;
    if((westAb49 || westHotel49 || quay49) && abs(n.y)<.18){
        vec2 along49=normalize(vec2(n.z,-n.x));
        float u49=dot(p.xz,along49);
        bool tall49=(westAb49 && p.x> -114. && p.z>15.4 && p.z<35.)
                 || (westHotel49 && p.x> -276. && p.z> -15.4 && p.z<.6)
                 || (quay49 && abs(p.z+15.12)<4.33);
        vec2 slope49=vec2(dot(view46.xz,along49),view46.y)/max(.24,incidence);
        vec2 axis49=vec2(u49,p.y);
        float step49=westAb49?4.04:3.86;
        if(westAb49 && p.z>34.83)step49=6.415;
        float gap49=tall49?4.97:3.917;
        vec2 cell49=vec2(gap49,step49);
        vec2 q49=(axis49+slope49*.84-vec2(.57,.45))/cell49;
        vec2 room49=fract(q49);
        float seed49=fract(sin(dot(floor(q49),vec2(1.79,5.88)))*358.37);
        float rr49=abs(room49.x-.5);
        float recess49=1.-smoothstep(.406,.47,rr49);
        float top49=smoothstep(.832,.993,room49.y);
        float opening49=smoothstep(.028,.11,room49.y)*(1.-top49)*recess49;
        float roll49=1.-smoothstep(.0023,.009+px*.26,abs(room49.y-.851));
        float down49=smoothstep(.482,.489+px*.5,room49.y-.321*seed49);
        float louver49=1.-smoothstep(.018,.164+px*1.4,abs(fract(q49.x*19.)-.5));
        float interior49=tall49?.24:.86;
        vec3 roomTint49=mix(vec3(.086,.121,.142),vec3(.167,.224,.246),opening49);
        roomTint49+=interior49*vec3(.19,.159,.122)*down49*(.63+.279*louver49)*recess49;
        float lamp49=smoothstep(.43,.721,seed49)*interior49;
        roomTint49*=1.-.64*night;
        roomTint49+=vec3(.845,.586,.313)*(lamp49*(.08+.77*night)*opening49+roll49*recess49*(.101+.37*night));
        float foyer49=(1.-smoothstep(3.5,4.096,p.y))*(tall49?1.:.0);
        roomTint49+=vec3(.65,.384,.155)*foyer49*(.05+.861*night);
        // Keep the environment continuous across the measured joints.
        vec3 real50=film*vec3(.837,.894,.993);
        float roof50=smoothstep(.085,.512,ray.y);
        real50*=mix(vec3(.94,.973,1.),vec3(.674,.739,.897),roof50);
        real50*=1.-.237*(1.-smoothstep(-.29,.008,ray.y));
        float daylight50=1.-night;
        float overhead50=1.-smoothstep(.013,.04+px*.28,abs(room49.y-.81));
        float lamp50=overhead50*(1.-smoothstep(.086,.151,rr49))*recess49;
        float fin50=1.-smoothstep(.006,.017+px*.13,abs(room49.x-.044));
        float far50=1.-smoothstep(.006,.018+px*.14,abs(room49.x-.917));
        vec3 studio50=mix(roomTint49,vec3(.051,.087,.108),.31*daylight50);
        studio50*=1.-.417*max(fin50,far50);
        studio50+=vec3(.682,.604,.482)*lamp50*(.67+night*.237);
        float cone50=1.-smoothstep(.0,.636,incidence);
        if(tall49 && westAb49){
            // 028/5028. Cool coated glass under the limestone surround.
            // A recessed ceiling crosses the joints behind the sky.
            float t=(13.27-p.y)/max(.018,slope49.y);
            float across=p.z+t*view46.z/max(.24,incidence);
            float soffit=(1.-smoothstep(5.8,6.43,t))*step(.0,t);
            float gap=abs(mod(across-21.84355+1.95,3.9)-1.95);
            float fixture=(1.-smoothstep(.038,.062+px,gap))*smoothstep(.94,1.21,t)
                         *(1.-smoothstep(3.49,3.63,t))*near46;
            studio50=mix(studio50,vec3(.216,.237,.227)*(1.-.59*night),soffit);
            studio50+=vec3(.813,.723,.518)*soffit*fixture*(.59+.37*night);
            // Reflect the protruding left return up to the edge of
            // the plaza. Only a ray striking the wall can see a return.
            if(ray.z<-.004 && ray.x<-.01){
                float hit=(16.586-p.z)/ray.z;
                vec2 wing=p.xy+hit*ray.xy;
                float reach=smoothstep(-135.6,-135.1,wing.x)*step(0.,hit)
                           *(1.-smoothstep(19.36,19.88,wing.y));
                float gap=abs(mod(wing.x+109.64,4.28)-2.14);
                float ledge=abs(mod(wing.y-.28,4.35)-2.175);
                float lite=(1.-smoothstep(.71,.83+px,gap))*(1.-smoothstep(1.256,1.36+px,ledge));
                vec3 sidewall=mix(vec3(.469,.484,.463),vec3(.112,.181,.215),lite);
                real50=mix(real50,sidewall*(1.-.77*night),reach*.89);
            }
            real50=mix(real50,vec3(dot(real50,vec3(.23,.64,.13))),.324);
            real50*=.88+.12*smoothstep(.03,.46,ray.y);
            float stop=smoothstep(12.91,13.4,p.y+1.12*slope49.y);
            real50=mix(real50,vec3(.098,.109,.12)*(1.-.68*night),stop*.71);
        }
        float strength50=mix(.72-.223*foyer49,.948,cone50);
        float theatre50=step(34.84,p.z)*step(p.z,71.)*step(-112.44,p.x);
        vec3 mix50=mix(studio50,real50,strength50*(1.-.464*night));
        if(theatre50>.5){
            float u50=abs(fract((p.z-49.1)/3.997111+.5)-.5);
            float v50=fract((p.y-.43)/6.415);
            float shade50=smoothstep(.744,.942,v50)*.346+smoothstep(.327,.442,u50)*.22;
            float ground=1.-smoothstep(3.94,6.68,p.y);
            float recess=1.-smoothstep(1.41,1.72,abs(p.z-49.1));
            vec3 silver=vec3(dot(mix50,vec3(.25,.62,.13)));
            mix50=mix(mix50,silver,.51);
            float joint=1.-smoothstep(.023,.034+px,abs(mod(u49+slope49.x*2.,1.73)-.865));
            float head=1.-smoothstep(.026,.058+px,abs(p.y+2.*slope49.y-4.42));
            mix50*=(1.-shade50*.822)*(1.-ground*.36)*(1.-.44*recess);
            mix50+=vec3(.172,.183,.179)*max(joint,head)*near46*(1.-night);
        }
        return mix50;
    }
    // 4959/4962. Use one background across all the lights, including
    // the baked panels, with an independently moving inner column line.
    if(east69){
        bool porch=abs(p.x+72.05)<.16 && abs(p.z+12.49)<12.67 && p.y<4.13;
        bool door=abs(p.z-39.018)<1.56 && p.y<3.62;
        vec2 behind=p.zy+view46.zy*(1.42/max(.22,abs(view46.x)));
        float colDist=abs(mod(behind.x-32.19+4.155,8.31)-4.155);
        float column=1.-smoothstep(.123,.141+px,colDist);
        float low=1.-smoothstep(4.58,5.06,p.y);
        float shadow=smoothstep(14.8,19.47,p.y);
        float reflectSky=smoothstep(.018,.184,ray.y);
        vec3 neutral=vec3(dot(film,vec3(.27,.62,.11)));
        vec3 outside=mix(film,neutral,.54);
        outside=mix(outside,vec3(.776,.806,.822)*(1.-night*.88),.35*reflectSky);
        vec3 inside=mix(vec3(.067,.088,.092),vec3(.153,.178,.193),1.-low);
        inside+=column*vec3(.298,.297,.28)*(.96-colDist*.13);
        float ceiling=abs(mod(behind.y+.703,4.93)-4.41);
        float lamp=(1.-smoothstep(.021,.049+px,ceiling))*smoothstep(.42,.65,colDist);
        inside=inside*(1.-.73*night)+vec3(.63,.58,.473)*lamp*(.42+.54*night);
        // Reach across the quad, skipping the facade at the ray origin.
        // Use the campus height field, keeping the same tree and roof
        // silhouettes visible from either end of the reflecting pool.
        if(near46>.01 && ray.y<.39 && era28.z==0.){
            float seen=0.;
            for(int j=0;j<6;j++){
                float t=16.+float(j)*(7.+2.2*float(j));
                vec3 q=p+ray*t;
                vec2 heights=bank28(q.xz,.27+.17*float(j)).rg*32.;
                float tree=smoothstep(.02,.44,heights.y-max(.34,q.y));
                float wall=smoothstep(.0,.31,heights.x-max(.34,q.y));
                float signal=(1.-seen)*max(tree,wall)*smoothstep(-.28,.2,q.y);
                float axis=abs(ray.z)>abs(ray.x)?q.x:q.z;
                float joint=smoothstep(.394,.46,abs(fract(axis/3.87)-.5));
                float floorBand=smoothstep(.32,.452,abs(fract(q.y/4.16)-.5));
                vec3 facade=mix(vec3(.127,.156,.161),vec3(.453,.473,.466),max(joint,floorBand));
                vec3 leaves=vec3(.096,.126,.099)*(.82+.54*noise56(q.xy*2.));
                outside=mix(outside,mix(facade,leaves,tree)*(1.-.69*night),.46*signal*near46);
                seen+=signal;
            }
        }
        float weight=porch||door?.46:.54+.135*reflectSky;
        vec3 glazing=mix(inside,outside,mix(weight,.892,fresnel));
        float upper=smoothstep(7.84,7.93,p.y)*(1.-smoothstep(15.4,15.52,p.y));
        vec2 dotUV=p.zy*vec2(14.6,23.7);
        dotUV.x+=.5*mod(floor(dotUV.y),2.);
        float dotShape=1.-smoothstep(.164,.295,length(fract(dotUV)-.5));
        float cover=mix(dotShape,.164,smoothstep(.008,.029,px));
        glazing=mix(glazing,vec3(.86,.867,.844)*(1.-.86*night),upper*cover*.69);
        float headBand=smoothstep(13.,15.76,p.y);
        glazing*=1.-.51*shadow-.18*low-.11*headBand;
        glazing+=vec3(.043,.037,.027)*upper*reflectSky;
        if(porch||door)glazing*=.74;
        return glazing;
    }
    // V48. The low iron glass at the lake has a dark, continuous rear
    // plane. Retain the projection in world space; the secondary ceiling
    // moves with the view, while the aluminium caps remain solid geometry.
    bool hotel48=p.x< -185.31 && p.x> -320. && p.z> -53.7 && p.z<84.85;
    if(hotel48 && abs(n.y)<.56){
        bool front48=p.x> -187.2 && p.z>53.;
        bool side48=p.z<.7 && p.z> -15.6 && p.x> -275. && p.x< -266.;
        bool water48=p.z<54.1 && p.z> -21. && p.x> -252.;
        bool lobby48=(front48 && abs(p.z-73.905)<6.32)
            || side48
            || (water48 && abs(p.z+15.12)<3.91 && p.x< -235.);
        float sideU48=abs(n.x)>abs(n.z)?p.z:p.x;
        float floor48=(p.y-4.665)/3.571;
        vec2 t48=vec2(sideU48, floor48);
        float shift48=dot(view46.xz,vec2(n.z,-n.x))/max(.31,incidence);
        t48+=vec2(shift48*.294,view46.y*.159)/max(.6,incidence);
        float room48=fract(t48.x*.281+.155);
        float phase48=fract(t48.y);
        float shade48=smoothstep(.71,.98,phase48);
        float slit48=1.-smoothstep(.008,.026+px*.34,abs(phase48-.78));
        float mask48=smoothstep(.06,.22,room48)*(1.-smoothstep(.78,.96,room48));
        float light48=.5+.5*sin(floor(t48.x*.281+.155)*7.86+floor(t48.y)*2.86);
        float on48=lobby48?.85:(.093+.83*smoothstep(.34,.81,light48));
        float top48=smoothstep(1.8,12.8,p.y);
        float col48=.5+.5*cos(15.4*t48.x+.2);
        vec3 inside48=mix(vec3(.045,.072,.08),vec3(.154,.172,.172),.26+shade48*.46);
        if(!lobby48)inside48+=vec3(.095,.073,.042)*(1.-mask48)*(.67+.33*col48)*near46;
        vec3 lightFilm48=mix(film,vec3(dot(film,vec3(.235,.61,.155))),.32);
        lightFilm48*=mix(vec3(.775,.842,.879),vec3(1.078,1.045,.992),top48);
        if(lobby48)lightFilm48=mix(lightFilm48,lightFilm48*vec3(1.184,1.047,.913)
                        +vec3(.085,.053,.027),.47+.43*gold);
        float flare48=slit48*mask48*near46;
        vec3 luminous48=vec3(.922,.657,.359)*(on48*(.19+.161*shade48+.252*flare48+.107*mask48));
        inside48+=vec3(.212,.174,.121)*flare48*.47;
        inside48=mix(inside48,vec3(.023,.035,.064)+luminous48,night);
        float f48=(lobby48?.629:.452)+.168*top48+.107*gold;
        return mix(inside48,lightFilm48,mix(f48*(1.-night*.52),.913,fresnel));
    }
    // Preserve the source atlas on the original textured envelopes. Horizon
    // proxies and coloured instanced props have no local window coordinates.
    if(baked>.5){
        vec3 base46=mix(dye,dye*vec3(.76,.693,.683),.648);
        return mix(base46*(1.-.76*night),film,.453+.198*fresnel);
    }
    if(min(metres.x,metres.y)<.008){
        // Unaddressed entry panels have actual jambs. Restrict the tint to
        // vertical panels so transom rebates stay crisp at walking height.
        float h48=smoothstep(.29,3.27,p.y);
        float vestibule48=(1.-smoothstep(2.95,4.18,p.y))*near46;
        float shade48=.067*vestibule48*(1.-h48);
        vec3 entry48=mix(iron,vec3(.108,.12,.126),vestibule48*.71);
        entry48*=1.-.68*night;
        entry48+=vec3(.338,.231,.128)*vestibule48*night*(.4+.293*h48);
        // Align the internal transom across unaddressed entrance lights.
        float rail66=p.y+.82*view46.y/max(.3,incidence);
        float line66=1.-smoothstep(.027,.084+px,abs(rail66-2.83));
        entry48+=vec3(.121,.116,.105)*near46*line66*(1.-night*.6);
        float rearHeight=p.y+1.42*view46.y/max(.29,incidence);
        float soffit=smoothstep(3.04,3.66,rearHeight)*(1.-smoothstep(4.,4.48,p.y));
        entry48=mix(entry48,vec3(.405,.396,.363)*(1.-.78*night),.56*soffit);
        entry48+=vec3(.048,.062,.061)*(1.-night);
        return mix(entry48,film,.409+.419*fresnel-shade48);
    }
    vec2 tag=floor((address+.25)*.5);
    vec2 uv=clamp(address-tag*2.,vec2(0.),vec2(1.));
    float seed=(tag.y+.5)*.0625;
    bool opaque=tag.x==1.;
    bool door=tag.x==2.;
    bool home=tag.x==3.;
    bool transom=tag.x==5.;
    if(tag.x==4.)return mix(iron*(1.-.73*night),film,.167+.24*fresnel);
    float haze=smoothstep(.045,.87,ray.y+.018*p.y);
    float strength=opaque?.27:(door?.374:(home?.431:.485));
    strength+=.027*haze+.047*cloud28.y+.091*(seed-.5);
    strength=mix(strength,.948,fresnel);
    vec3 backing=mix(iron,dye,.198);
    if(opaque)backing=dye*.713+vec3(.017,.019,.025);
    float interior=0.;
    if(!opaque && !transom){
        // Only the interior plane moves. No world-space floor stripe or
        // repeated window grid crosses a door, a corner or a blind.
        vec2 axis=normalize(vec2(n.z,-n.x)+vec2(.00001));
        if((abs(axis.x)>abs(axis.y)?axis.x:axis.y)<0.)axis=-axis;
        vec2 slope=vec2(dot(view46.xz,axis),view46.y)/max(.39,incidence);
        vec2 q=uv+slope*min(vec2(.42),vec2(.46)/max(metres,vec2(.09)));
        // Recessed side reveals in metres. Intersect the inner jamb,
        // lintel or sill before the plane carrying the blind. Keep the
        // effect continuous when a row is viewed from either direction.
        vec2 hit59=mix(uv,1.-uv,step(vec2(0.),slope))*metres/max(abs(slope),vec2(.001));
        float run59=min(hit59.x,hit59.y);
        float jamb59=(1.-smoothstep(.13,.23+px,run59))*near46;
        // Intersect the upper reveal before the rear wall. At eye level
        // only a narrow ceiling is visible, widening as one looks upward.
        float ceiling=smoothstep(.872,.971+px*.16,q.y);
        float foot=1.-smoothstep(.02,.23,q.y);
        float room=1.-smoothstep(.28,.62,abs(q.x-.46));
        float reveal=1.-smoothstep(.46,.57,abs(q.x-.5));
        float lightOn=door?1.:smoothstep(home?.53:.68,.79,seed);
        float lamp=lightOn*(night+.27*gold)*(1.-.37*foot);
        float blind=home?smoothstep(.39,.447,abs(q.x-.5)-.038*seed):0.;
        vec3 rear=mix(vec3(.071,.104,.124),vec3(.293,.319,.323),.54*room);
        rear=mix(rear,vec3(.445,.438,.416),.78*ceiling);
        rear*=1.-.454*foot-.22*(1.-reveal);
        float shadeDepth=clamp((seed-.63)*1.7,0.,.62);
        if(!door && !home && metres.y>1.6){
            float roller=smoothstep(.993-shadeDepth,1.008-shadeDepth,q.y);
            rear=mix(rear,vec3(.421,.451,.444)*(.93+.07*q.y),roller*.61);
        }
        float ceilingLamp=trim28(q.y-.804,.007)*trim28(q.x-.52,.231);
        ceilingLamp*=door?.16:smoothstep(.51,.84,seed)*(home?.38:.76);
        rear+=vec3(.317,.269,.176)*ceilingLamp*(.29+.71*lightOn);
        if(door){
            float ledge=trim28((uv.y*metres.y)-.951,.012);
            rear+=vec3(.186,.241,.257)*ledge;
        }
        rear=mix(rear,vec3(.52,.524,.476)*(.891+.084*cos(34.*q.x)),.53*blind);
        float shelf59=step(hit59.y,hit59.x)*step(slope.y,0.);
        vec3 stone59=mix(vec3(.115,.127,.132),vec3(.355,.353,.324),shelf59);
        rear=mix(rear,stone59*(.67+run59),.86*jamb59);
        if(home && metres.y>1.45 && p.y>4.21){
            // Resolve the recessed sides and the ceiling as separate planes.
            // Use metres for the depth so corner windows do not stretch.
            float distanceToWall=min(run59,2.48);
            float above=step(hit59.y,hit59.x)*step(.0,slope.y);
            float side=step(hit59.x,hit59.y);
            float recess=smoothstep(.17,.31,run59)*(1.-smoothstep(2.31,2.55,run59));
            float bounce=.57+.43*smoothstep(.19,1.8,distanceToWall);
            vec3 soffit=mix(vec3(.315,.332,.339),vec3(.52,.49,.43),.26+seed*.42);
            vec3 jamb=mix(vec3(.133,.157,.162),vec3(.323,.318,.282),seed);
            vec3 revealLight=mix(vec3(.113,.13,.129),soffit,above);
            revealLight=mix(revealLight,jamb,side);
            rear=mix(rear,revealLight*bounce,recess*.89);
            float rebate=1.-smoothstep(.017,.042+px,abs(distanceToWall-.31));
            rear*=1.-.38*rebate;
            // Varied blind drops and light catching the sill behind the glass.
            float hem59=1.073-.49*smoothstep(.56,.97,seed);
            float drop59=smoothstep(hem59-.01,hem59+.01+px,q.y);
            float pleat59=.89+.09*sin(61.*q.x+.5*sin(4.*q.y));
            rear=mix(rear,vec3(.57,.548,.497)*pleat59,drop59*near46*.58*(1.-jamb59));
            rear*=1.-.21*(1.-smoothstep(.002,.01+px,abs(q.y-hem59)));
        }
        backing=mix(backing,rear,near46*(door?.8:.76));
        vec3 amber=mix(vec3(.72,.502,.303),vec3(1.,.846,.609),ceiling*.42+room*.49);
        float luminaire=trim28(q.y-.828,.011)*trim28(q.x-.46,.269)*near46;
        interior=lamp*(.56+.44*reveal);
        backing=backing*(1.-.707*night)+amber*interior*(.69+.21*ceiling+.13*blind+.42*luminaire);
    }else{
        backing*=1.-.774*night;
    }
    // Pane-local shading. Attenuate the second reflection at very oblique
    // angles and extinguish the thin warm-edge spacer at distance. It is
    // tied to the actual lite dimensions, including short corner transoms.
    vec2 pane48=min(uv,1.-uv)*metres;
    float edge48=min(pane48.x,pane48.y);
    float view48=near46*(1.-fresnel);
    if(!opaque && view48>.006){
        float foot48=1.-smoothstep(.01,.335,pane48.y);
        float spacer48=1.-smoothstep(.003,.007+.42*px,abs(edge48-.033));
        float seat48=1.-smoothstep(.0,.146+px,edge48);
        float low48=(1.-smoothstep(1.85,5.85,p.y));
        float clear48=home?.68:(door?.81:.487);
        vec3 ash48=vec3(dot(film,vec3(.2126,.7152,.0722)));
        film=mix(film,ash48,(.12+.121*low48)*view48);
        film*=1.-.166*seat48*view48;
        film+=spacer48*view48*vec3(.081,.089,.087)*(1.-night*.72);
        backing*=1.-view48*(.096*foot48+.138*seat48+.149*low48);
        strength*=1.-view48*clear48*(.051+.172*low48);
        if(home){
            // Parted drapes in the recessed side lights, warm room reveal.
            float pull48=.094+.167*seed;
            float channel48=1.-smoothstep(pull48,pull48+.022+px,pane48.x);
            float folds48=.51+.49*cos(63.*pane48.x+1.73*seed);
            float drape48=channel48*view48*(1.-smoothstep(.012,.059,px));
            vec3 linen48=mix(vec3(.219,.201,.183),vec3(.587,.521,.396),folds48);
            backing=mix(backing,linen48*(1.-night*.85+interior*.95),drape48*.59);
        }
    }
    // Outdoor sky and glass tint remain continuous over adjacent lights.
    // A clear pane keeps a dark reveal and a brighter reflected upper edge.
    if(home && p.y>4.21){
        float skyline=smoothstep(.014,.47,ray.y);
        vec3 wash=mix(vec3(.732,.784,.809),vec3(.49,.626,.741),skyline);
        film=mix(film,wash,.48*skyline*(1.-night));
        float upper=smoothstep(.05,.89,uv.y);
        backing+=vec3(.069,.094,.104)*upper*(1.-night);
        strength=mix(strength,.62+.26*fresnel,skyline*.71*(1.-night));
        film+=vec3(.054,.063,.065)*upper*(1.-night);
    }
    vec3 colour=mix(backing,film,strength);
    colour+=vec3(.095,.063,.03)*interior;
    return colour;
}

// Addressed panes only. Never stamp an edge on a sloped cut, a
// spandrel, a baked facade or a coloured survey prop.
vec3 window46(vec3 dye,vec3 p,vec3 n,vec2 address,vec2 metres,float baked,float px){
    vec3 colour=paneField72(dye,p,n,address,metres,baked,px);
    if(baked>.5 || min(metres.x,metres.y)<.085 || px>.096)return colour;
    vec2 tag=floor((address+.25)*.5);
    if(tag.x==1. || tag.x==4.)return colour;
    vec2 uv=clamp(address-tag*2.,vec2(0.),vec2(1.));
    vec2 side=min(uv,1.-uv)*metres;
    float d=min(side.x,side.y);
    float aa=clamp(px*.58,.001,.052);
    float nearEdge=1.-smoothstep(.022,.096,px);
    float shade=1.-smoothstep(.004,.064+aa,d);
    float stop=1.-smoothstep(.011-aa,.011+aa,d);
    float bevel=(1.-smoothstep(.001,.004+aa,abs(d-.017)))*min(1.,.005/aa);
    float head=1.-smoothstep(.0,.103,(1.-uv.y)*metres.y);
    colour*=1.-(.27*shade+.169*head)*nearEdge;
    colour=mix(colour,vec3(.036,.057,.064)*(1.-.64*cap28.w),stop*.87*nearEdge);
    float bevelLight=mix(.251,.97,smoothstep(.01,.94,uv.y-uv.x+.49));
    return colour+vec3(.228,.246,.256)*bevelLight*bevel*nearEdge*(1.-.71*cap28.w);
}
