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
    veil=max(veil,.18*smoothstep(38.,170.,d));
    haze=mix(haze,vec3(.571,.724,.853),.57*(1.-cap28.w)*(1.-rim28.w));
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
    vec2 eave44=vec2(11.572,7.364);
    vec2 shell44=(-sign(safe)*eave44-q)/safe;
    float near44=max(shell44.x,shell44.y);
    vec2 edge44=q+near44*ray.xz;
    float scallop44=abs(fract(edge44.x/5.786)-.5)*2.;
    float roof44=4.648+1.227*scallop44*scallop44;
    float high44=p.y+near44*ray.y;
    float night=cap28.w;
    float dusk44=rim28.w*(1.-night);
    vec3 trim=mix(vec3(.92,.91,.802),vec3(.965,.681,.392),dusk44);
    trim=mix(trim,vec3(.478,.584,.686),night);
    if(near44>.001 && near44<horizon32 && all(lessThan(abs(edge44),eave44+vec2(.012)))){
        if(high44>roof44-.365 && high44<=roof44){
            vec3 silver44=mix(trim,vec3(.117,.221,.239),smoothstep(roof44-.102,roof44-.064,high44));
            float strip68=1.-smoothstep(.035,.116,abs(high44-roof44+.181));
            silver44=mix(silver44,vec3(1.,.678,.293),night*strip68);
            return mix(ref,silver44,.93);
        }
    }
    vec2 side=vec2(10.68,6.14);
    vec2 entry=(-sign(safe)*side-q)/safe;
    float t=max(entry.x,entry.y);
    if(t<.001 || t>horizon32)return ref;
    vec2 hit=q+ray.xz*t;
    if(any(greaterThan(abs(hit),side+vec2(.01))))return ref;
    float up=p.y+ray.y*t;
    float u=hit.x/5.786;
    bool end33=entry.x>entry.y;
    float cell=abs(fract(end33?(hit.y+6.14)/3.07:u)-.5)*2.;
    float y=end33?5.62:4.648+1.227*cell*cell;
    if(up>y)return ref;
    // The four column feet line up with the troughs, splitting into
    // eight branches towards the crests. The centreline is a glass bay.
    float branch44=pow(clamp((up-.79)*.214,0.,1.),2.33);
    float post=1.-smoothstep(.029,.073,abs(cell-branch44));
    vec3 panes=mix(vec3(.104,.286,.313),vec3(.314,.53,.604),smoothstep(.64,4.7,up));
    float stave=abs(fract((hit.x+hit.y)*1.12)-.5);
    panes=mix(panes,vec3(.705,.396,.182),.168+.374*night+.436*dusk44);
    float globe44=(1.-smoothstep(.038,.074,abs(cell-.485)))*(1.-smoothstep(.088,.173,abs(up-2.87)));
    panes+=vec3(.93,.57,.214)*(.43+night*.61+.327*dusk44)*globe44;
    float benches44=(1.-smoothstep(.05,.092,abs(up-1.028)))*smoothstep(.089,.337,stave);
    panes=mix(panes,vec3(.71,.437,.253),benches44);
    float beam68=1.-smoothstep(.047,.092,abs(up-2.94));
    panes=mix(panes,vec3(.135,.176,.19),beam68);
    panes+=vec3(.826,.476,.168)*night*(1.-smoothstep(.038,.156,abs(up-3.087)));
    panes*=.72+.28*smoothstep(.0,.103,stave);
    float rim=smoothstep(y-.48,y-.325,up);
    panes*=.42+.58*smoothstep(.325,.448,up);
    float frame=max(end33?.245*post:post,rim);
    float ribs33=step(.917,fract((end33?hit.y:hit.x)*1.12+.08));
    panes=mix(panes,trim*.81,.52*ribs33);
    panes+=vec3(.325,.17,.045)*dusk44*(.21+.51*stave);
    return mix(ref,mix(panes,trim,frame),.976-.003*t);
}
// Intersect rays with the two timber rail planes and the shape of the
// stepped deck. This replaces the distant roof sample only on a hit.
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
        float x45=clamp((along45-4.256)/2.064,0.,1.);
        float deck45=1.226-1.078*x45;
        float f45=h45-deck45;
        float jitter45=.016+.005*dist45;
        float joist45=min(min(abs(along45-4.256),abs(along45-2.256)),
                          min(along45,abs(along45-6.32)));
        float pillar45=1.-smoothstep(.064,.078+jitter45,joist45);
        float thick45=(1.-smoothstep(.962,.994+jitter45,f45))*smoothstep(-.412,-.272,f45);
        float stripe45=min(min(abs(f45-.967),abs(f45-.574)),abs(f45-.198));
        float bar45=1.-smoothstep(.027,.063+jitter45,stripe45);
        float fascia45=1.-smoothstep(-.02,.021+jitter45,f45);
        float keep45=max(pillar45*(1.-smoothstep(1.112,1.22,f45)),thick45*max(bar45,fascia45));
        c=mix(c,timber45*(.59+.43*smoothstep(-.221,.048,f45)),keep45*.89);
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
    else if(q.y< -18.)flock=vec3(-194.,-37.,.2);
    else if(q.y<7.)flock=vec3(-190.,4.,2.84);
    if(abs(q.x-flock.x+.84)>3.1 || abs(q.y-flock.y-.497)>2.9)return colour;
    vec2 trace=vec2(0.);
    for(int i45=0;i45<3;i45++){
        float id45=float(i45);
        vec2 root45=flock.xy+vec2(-.836,.497)*id45;
        float sc45=i45==0?.859:.642;
        float theta45=flock.z+.172*id45;
        float arc45=era28.w<.01?0.:t*.297+dot(root45,vec2(.583,.912))*.053;
        vec2 ux45=vec2(cos(arc45-theta45),sin(arc45-theta45));
        vec2 rel45=(q-root45)/sc45;
        vec2 local45=vec2(dot(ux45,rel45),dot(vec2(-ux45.y,ux45.x),rel45));
        if(era28.w>=.01)local45.x-=.866;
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
    grad*=1.-.74*lee64*(1.-cloud28.y);
    vec2 delta=q-touch33.xy;
    float ring=length(delta)-touch33.z*2.61;
    float touch=(1.-smoothstep(1.84,3.5,touch33.z))*exp(-abs(ring+.223)*3.3)*sin(ring*21.);
    grad+=delta/max(.006,length(delta))*touch*.088;
    grad.y+=.0032*(1.-.78*lee64)*sin(q.y*13.+q.x*2.53+sin(q.x*1.72+t*1.33)+t*2.5)*fade;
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
        vec3 soft=reflect(eyeRay,normalize(vec3(grad.x*.58,1.,grad.y*.58)));
        soft.y=abs(soft.y);
        ref=arcade32(ref,p,soft);
        float shade=1.-smoothstep(8.,16.,length((q+vec2(200.09,15.78))*vec2(.65,1.)));
        base*=1.-.47*shade;
    }
    // Resolve reflections of low edges, which the roof-height field cannot
    // encode. Perspective projection uses the same metres as the mesh.
    if(q.x< -130. && q.x> -276. && q.y< -23. && q.y> -86.5){
        float vz45=(ray.z<0.?-1.:1.)*max(abs(ray.z),.0001);
        float z45=ray.z<0.?-79.85:(q.x> -215.22 && q.x< -185.46?-28.8:-24.8);
        float delta45=(z45-q.y)/vz45;
        float hit45=q.x+delta45*ray.x;
        float h45=delta45*ray.y;
        bool finger45=ray.z<0. && ((hit45> -267.4 && hit45< -237.7)||(hit45> -183.05 && hit45< -152.15));
        bool edge45=ray.z>0. && hit45> -238. && hit45< -169.;
        if(delta45>0. && (finger45 || edge45)){
            float cover45=1.-smoothstep(.058,.17,h45);
            vec3 wood45=vec3(.14,.135,.104);
            if(edge45){
                float gap45=smoothstep(.19,.242,h45)*(1.-smoothstep(.318,.373,h45));
                cover45=max(cover45,gap45);
                wood45=mix(wood45,vec3(.654,.642,.551),gap45);
            }
            ref=mix(ref,wood45*(1.-.65*cap28.w),.82*cover45);
        }
        float dist45=abs(q.x+211.45)-1.51;
        if(q.y< -28.7 && dist45>0.){
            float decay45=1.-smoothstep(.0,1.035,dist45);
            ref*=1.-.21*decay45;
            base*=1.-.54*decay45;
        }
    }
    // This little rill has a real wall on all four sides. Intersect the
    // reflected ray with its coping before falling back to distant sky.
    if(abs(q.x+281.66)<4.91 && abs(q.y+72.25)<2.48 && abs(p.y-.433)<.02){
        vec2 u53=q+vec2(281.66,72.25);
        vec2 run53=(vec2(4.84,2.44)-u53*sign(ray.xz))/max(vec2(.0001),abs(ray.xz));
        float hit53=min(run53.x,run53.y);
        float y53=hit53*ray.y;
        float ed53=min(4.84-abs(u53.x),2.44-abs(u53.y));
        float w53=sin(ed53*41.-t*2.3+2.51*a.r)*fade;
        // Shallow stone inlay: almost flush to the coping.
        vec3 wall53=mix(vec3(.167,.156,.123),vec3(.382,.379,.333),smoothstep(.0,.061,y53));
        ref=mix(wall53*(1.-.74*cap28.w),ref,smoothstep(.013,.058,y53));
        base=mix(vec3(.092,.107,.082),vec3(.208,.214,.163),.49+.24*w53)*(1.-.74*cap28.w);
        fresnel=.25+.29*fresnel;
    }
    float bridge67=(1.-smoothstep(4.93,6.79,abs(q.y+26.41)))*
                    (1.-smoothstep(14.22,16.17,abs(q.x+200.09)));
    base*=1.-.33*bridge67;
    ref*=1.-.092*lee64;
    float dusk44=rim28.w*(1.-cap28.w);
    base=mix(base,base*vec3(1.19,.912,.806)+vec3(.089,.037,.006),dusk44);
    ref=mix(ref,ref*vec3(1.14,.937,.776)+vec3(.036,.01,.0),dusk44);
    vec3 c=mix(base,ref,fresnel);
    float gray67=dot(c,vec3(.244,.672,.084));
    c=mix(c,vec3(gray67),.396*lee64);
    if(q.x< -225. && q.y> -17. && q.y<52.){
        float shallow67=1.-smoothstep(8.51,11.11,q.x+242.39-.222*q.y);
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
    c+=flash*.32*abs(touch);
    c+=flash*pow(beam,1.5)*(.016+.32*rim28.w)*(.36+max(.0,swell)*.64);
    if(era28.y==3.)c=mix(c,vec3(.61,.761,.907),.17*(1.-night));
    if(q.x>364. && abs(q.y)<4.){
        c=mix(c,vec3(.074,.295,.35),.29);
        float r=length(q-vec2(371.93,-.33));
        float foamy=.5+.5*sin(24.*r-5.21*t+a.g*4.);
        c+=flash*.141*foamy*exp(-abs(r-1.61)*.81);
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
        c=mix(c,vec3(.204,.336,.326)*(1.-.7*night),.26);
        c*=.881+leaf45*.284;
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
// Keep the analytical sky beyond the cone and during the night transition.
vec3 projected46(vec3 p,vec3 n,vec3 ray,vec3 base,float quality){
    // Local probe photographs are gone. The continuous analytical reflection
    // below supplies sky, weather and night response without a facade atlas.
    return base;
}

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
            vec3 wall=mix(vec3(.28,.347,.384),vec3(.604,.672,.69),brightness);
            vec3 tree=mix(vec3(.09,.191,.18),vec3(.35,.446,.345),clamp(q.y*.088,.0,1.));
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

// Values in address are authored once on each actual four-corner lite.
// The rear plane slides with the eye, the gaskets stay fixed to the cut.
vec3 window46(vec3 dye,vec3 p,vec3 n,vec2 address,vec2 metres,float baked,float px){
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
    bool shorePane=court50 && p.x< -184. && p.z> -56. && p.z<76.;
    float shoreDetail=shorePane?near46*(1.-smoothstep(24.,52.,depthJade)):0.;
    vec3 mirror=reflected46(p,ray,court50?shoreDetail*.71:near46*.46);
    if(shoreDetail>.01 && era28.z==0. && p.y<8. && p.x> -252.){
        mirror=mix(mirror,arcade32(mirror,p,ray),shoreDetail);
    }
    float fidelity=(1.-smoothstep(.061,.269,px))*(1.-smoothstep(64.,131.,depthJade));
    if(era28.z==0.)mirror=projected46(p,n,ray,mirror,fidelity);
    // Cloud banks read continuously across mullions. The slight shift
    // is stable per pane, not screen space. Avoid a second reflection pass.
    float sky59=smoothstep(-.018,.36,ray.y+.0014*(address.y-15.));
    float veil59=.5+.5*sin(9.*ray.x+ray.z*6.+sin(ray.y*14.+ray.z*4.));
    vec3 overcast59=mix(vec3(.72,.77,.82),vec3(.44,.605,.736),sky59);
    overcast59+=vec3(.12,.107,.083)*veil59;
    mirror=mix(mirror,overcast59,sky59*(.34+.22*cloud28.x)*(1.-night));
    if(p.x< -236. && p.x> -289. && p.z> -24. && p.z<6. && abs(n.y)<.16){
        vec3 grey=vec3(dot(mirror,vec3(.25,.64,.11)));
        mirror=mix(mirror,grey*vec3(.94,.985,1.05),.61);
        mirror*=1.-.24*smoothstep(3.86,13.,p.y);
    }
    // D13. The north podium has a second row of supports behind the
    // glass. Reproject it with eye movement, leaving the real fins in front.
    if(abs(p.z-28.3225)<.06 && abs(p.x-83.)<33. && p.y<8.84 && abs(n.z)>.9){
        vec2 interior=p.xy+view46.xy*(2.9/max(.26,abs(view46.z)));
        float col=abs(fract((interior.x-83.)/6.08+.5)-.5)*6.08;
        float pillar=1.-smoothstep(.184,.213+px,col);
        float floorLine=1.-smoothstep(.077,.128+px,abs(interior.y-4.17));
        float light=1.-smoothstep(.022,.043+px,abs(mod(interior.y,4.17)-3.76));
        light*=smoothstep(.33,.46,col);
        vec3 inside=mix(vec3(.087,.106,.113),vec3(.384,.39,.367),max(pillar,floorLine));
        inside+=vec3(.58,.535,.442)*light*near46;
        vec3 lowerGlass=mix(inside,mirror,.42+.20*fresnel);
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
    // G27. Project the adjoining wing in the west doorway basis. The
    // reflected grid is continuous in world space across all nine lites.
    if(shoreDetail>.01 && era28.z==0. && abs(p.x+271.8)<2. &&
       abs(p.z+7.23)<7.4 && p.y<13.42 && p.y>4.01){
        vec2 tangent=vec2(.164399,.986394);
        vec2 west=p.xz-vec2(-270.708,-6.25);
        float du=dot(ray.xz,tangent);
        float t=(-9.02-dot(west,tangent))/min(du,-.001);
        float h=p.y+t*ray.y;
        float d=dot(west+t*ray.xz,vec2(-tangent.y,tangent.x));
        if(du<-.01 && t>0. && d>.85 && d<24.6 && h>0. && h<16.24){
            float aa=clamp(px*(1.+t*.09),.017,.162);
            float x=abs(fract((d-.85)/4.389)-.5)*4.389;
            float y=abs(fract((h-.19)/3.88+.5)-.5)*3.88;
            float face=1.-smoothstep(.42,.43+aa,x);
            float beam=1.-smoothstep(.071,.085+aa,y);
            float mull=1.-smoothstep(.032,.038+aa,abs(x-1.68));
            vec3 wing=mix(vec3(.146,.217,.251),vec3(.748,.736,.701),max(max(beam,face),mull));
            float vis=smoothstep(.85,1.31,d)*(1.-smoothstep(22.,24.6,d))*(1.-smoothstep(16.04,16.24,h));
            mirror=mix(mirror,wing,.85*vis*shoreDetail*(1.-night));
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
        float weight=mix(.465+.19*sky59,.88,fresnel);
        return mix(room,coating,weight*(1.-.42*night))*(1.-.32*shadow);
    }
    // Reflections across the deep arcade and the full-height lobby.
    // Project the far line of posts behind the real mullions. The reflected
    // treeline follows the ray, while the timber soffit shadows the head.
    bool ib66=p.x> -201. && p.x< -57. && p.z>110. && p.z<156.;
    bool ab66=p.z>71.13 && p.z<72.03 && abs(p.x+74.61)<5.23;
    if((ib66 || ab66) && abs(n.y)<.18){
        bool atrium66=ab66 || abs(p.x+149.547)<7.84;
        float along66=abs(n.x)>.7?p.z:p.x;
        float du66=abs(n.x)>.7?view46.z:view46.x;
        vec2 back66=vec2(along66,p.y)+vec2(du66,view46.y)*(atrium66?2.73:1.34)/max(.32,incidence);
        float screen66=1.-smoothstep(.012,.028+px*.22,abs(fract(back66.x*.254+.29)-.5));
        float band66=1.-smoothstep(.036,.142+px,abs(back66.y-3.63));
        float low66=1.-smoothstep(3.84,4.78,p.y);
        float shade66=smoothstep(2.56,3.18,back66.y)*low66;
        float rim66=1.-smoothstep(.02,.08+px,abs(fract(back66.y*.258+.31)-.5));
        float trees66=.032+.006*sin(ray.x*37.+ray.z*18.)+.003*sin(ray.z*63.-ray.x*79.);
        float horizon66=smoothstep(trees66-.016,trees66+.028,ray.y);
        vec3 across66=mix(vec3(.172,.211,.184),vec3(.675,.728,.759),horizon66);
        across66+=vec3(.175,.171,.154)*(1.-smoothstep(.05,.15,abs(ray.y+.103)));
        float head66=1.-smoothstep(1.86,3.3,p.y);
        float veil66=.17*low66*head66+.21*(1.-low66);
        vec3 outer66=mix(film,across66*(1.-night*.91),veil66);
        vec3 inner66=mix(vec3(.079,.115,.125),vec3(.264,.271,.26),shade66*.68);
        inner66+=near46*(vec3(.073,.071,.063)*screen66+vec3(.138,.116,.094)*band66);
        inner66*=1.-.28*rim66*near46;
        inner66=mix(inner66,vec3(.098,.09,.072)+vec3(.38,.256,.138)*(shade66+.27*band66),night);
        // Read the reveal through the pane, especially under the shaded
        // timber ceiling. Avoid painting a solid tree band across the sill.
        float ceiling66=smoothstep(3.21,3.64,back66.y)*low66;
        inner66=mix(inner66,vec3(.421,.401,.355)*(1.-.78*night),ceiling66*.74);
        inner66+=vec3(.067,.081,.079)*(1.-night)*(1.-.65*screen66);
        float silver66=mix(.518,.38,low66)+.075*gold;
        if(ib66 && atrium66 && p.z<117. && p.y<3.68){
            vec3 neutral=mix(outer66,across66*(1.-.88*night),.32);
            outer66=mix(neutral,mirror,.23);
            silver66=.426+.03*gold;
        }
        return mix(inner66,outer66,mix(silver66*(1.-night*.54),.89,fresnel));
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
        // Project local captures across adjoining panes. Neither the
        // room lighting nor the probe projection restarts at each joint.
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
    if(p.x> -76.15 && p.x< -67.9 && p.z> -55.3 && p.z<71.04 && abs(n.x)>.85){
        bool porch=abs(p.x+72.05)<.16 && abs(p.z+20.90)<11.47 && p.y<4.13;
        bool door=abs(p.z-34.90)<1.56 && p.y<3.62;
        vec2 behind=p.zy+view46.zy*(1.42/max(.22,abs(view46.x)));
        float colDist=abs(mod(behind.x-32.19+4.155,8.31)-4.155);
        float column=1.-smoothstep(.226,.248+px,colDist);
        float low=1.-smoothstep(4.58,5.06,p.y);
        float shadow=smoothstep(14.8,19.47,p.y);
        float reflectSky=smoothstep(.018,.184,ray.y);
        vec3 neutral=vec3(dot(film,vec3(.27,.62,.11)));
        vec3 outside=mix(film,neutral,.54);
        outside=mix(outside,vec3(.776,.806,.822)*(1.-night*.88),.35*reflectSky);
        vec3 inside=mix(vec3(.067,.088,.092),vec3(.358,.385,.399),1.-low);
        inside+=column*vec3(.431,.416,.383)*(.96-colDist*.13);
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
                outside=mix(outside,mix(facade,leaves,tree)*(1.-.69*night),.84*signal*near46);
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
        glazing=mix(glazing,vec3(.86,.867,.844)*(1.-.86*night),upper*cover);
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
    // Low-iron inner reflection, charcoal seal and anodized bevel measured
    // in metres. The actual aluminium frame is still the original mesh.
    vec2 edges=min(uv,1.-uv)*metres;
    float d=min(edges.x,edges.y);
    float aa=clamp(px*.65,.001,.018);
    float shadow=1.-smoothstep(.002,.07+aa,d);
    float seal=1.-smoothstep(.009-aa,.012+aa,d);
    float bevel=1.-smoothstep(.001,.004+aa,abs(d-.016));
    float bevelLight=mix(.29,.87,smoothstep(.02,.98,uv.y-uv.x+.5));
    float head=1.-smoothstep(.0,.139,(1.-uv.y)*metres.y);
    colour*=1.-(.24*shadow+.18*head)*near46;
    colour=mix(colour,vec3(.067,.099,.117),seal*.84*near46);
    colour+=vec3(.203,.216,.211)*bevelLight*bevel*near46*(1.-.59*night);
    return colour;
}
