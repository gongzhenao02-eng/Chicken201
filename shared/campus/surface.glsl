// Shared, camera-independent finish functions. Distances are in campus metres.
// Ground classes and shading are georeferenced. Colour comes from geometry
// and metre-scale procedural finishes. The two clients use the same filters.
float seam26(vec2 p,float width) {
    vec2 q=abs(fract(p+.5)-.5);
    vec2 aa=max(fwidth(p),vec2(.00025));
    vec2 joint=1.0-smoothstep(vec2(width),aa*.84+width,q);
    joint*=1.0-smoothstep(vec2(.052),vec2(.28),aa);
    return max(joint.x,joint.y);
}

float hash26(vec2 v) {
    vec3 q=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}

// Filter the joints using the un-staggered footprint. A step in the
// staggered UVs is not a real change in the pixel size of the stone.
float bond26(vec2 p,float width,float stagger) {
    vec2 fp=max(fwidth(p),vec2(.00025));
    vec2 cell=p+vec2(stagger*mod(floor(p.y),2.0),0.);
    float tile=hash26(floor(cell));
    vec2 q=fract(cell+.5)-.5;
    vec2 gate=1.-smoothstep(vec2(.082),vec2(.36),fp);
    vec2 joint=(1.0-smoothstep(vec2(width*.46),fp*.72+width,abs(q)))*gate;
    vec2 lit=(1.0-smoothstep(vec2(width*.46),fp*.67+width,abs(q-width*2.1)))*gate;
    float closeUp=1.0-smoothstep(.081,.39,max(fp.x,fp.y));
    return 1.+closeUp*(tile-.5)*.105-.285*max(joint.x,joint.y)+.118*max(lit.x,lit.y);
}

float traceJade(float d,float width,float aa){
    return 1.-smoothstep(max(.0,width-aa*.48),width+aa*.66,abs(d));
}

// Fold the 5.92 metre arrival disc into eight identical sectors. This
// leaves the inscription lines smooth under zoom without a decal texture.
vec3 courtJade(vec2 local,vec3 thread,float span){
    float r=length(local);
    if(r>.994)discard;
    float aa=clamp(span/2.96,.0007,.025);
    vec2 q=abs(local);
    vec2 p=vec2(max(q.x,q.y),min(q.x,q.y));
    vec2 rot=vec2((p.x+p.y)*.70710678,(p.x-p.y)*.70710678);
    vec2 petal=p.y<rot.y?p:rot;
    vec3 celadon=vec3(.235,.428,.414);
    vec3 deep=vec3(.151,.293,.313);
    vec3 ivory=vec3(.828,.804,.709);
    vec3 bronze=vec3(.824,.659,.388);
    vec3 base=mix(ivory,celadon,smoothstep(.322,.322+aa,r));
    base=mix(base,deep,smoothstep(.856,.856+aa,r));
    base=mix(base,ivory,smoothstep(.914,.914+aa,r));
    base=mix(base,deep,smoothstep(.973,.973+aa,r));
    // Curved jade leaves on either side of each brass vein.
    float inside=length((petal-vec2(.568,-.182))*vec2(.885,1.))-.285;
    float outline=traceJade(inside,.004,aa);
    vec3 glaze=mix(vec3(.355,.574,.513),vec3(.595,.723,.616),smoothstep(.33,.804,petal.x));
    base=mix(base,glaze,1.-smoothstep(-aa,aa,inside));
    float spine=traceJade(petal.y,.0028,aa)*smoothstep(.325,.347,r)*(1.-smoothstep(.784,.81,r));
    vec2 offset=vec2(.92387953*(p.x)+.38268343*p.y,abs(.92387953*p.y-.38268343*p.x));
    float diamond=abs(offset.x-.627)+2.54*offset.y;
    base=mix(base,deep,1.-smoothstep(.131,.132+aa,diamond));
    float inlay=max(traceJade(diamond-.133,.0048,aa),max(outline,spine));
    float dots=traceJade(length(offset-vec2(.632,0.))-.029,.006,aa);
    float rings=max(traceJade(r-.302,.005,aa),traceJade(r-.329,.01,aa));
    rings=max(rings,max(traceJade(r-.849,.008,aa),traceJade(r-.915,.005,aa)));
    rings=max(rings,max(traceJade(r-.979,.006,aa),traceJade(r-.799,.0027,aa)));
    float ticks=min(petal.y,offset.y);
    float tick=traceJade(ticks,.006,aa)*traceJade(r-.942,.021,aa);
    float mark=traceJade(abs(petal.y)+.5*abs(r-.888),.014,aa);
    base=mix(base,bronze+thread.g*.181,max(max(rings,dots),max(inlay,mark)));
    base=mix(base,deep,tick);
    float grout=bond26(local*vec2(5.,8.),.003,.5);
    return base*(1.+.248*thread.r+.092*thread.g)*mix(1.,grout,.42);
}

// Athletics field. Work in metres so a touchline remains a line from
// ground level. Radial distance continues smoothly around both bends.
vec3 stadium31(vec3 source,vec2 point,float px,vec3 fibres,vec3 speck){
    vec2 p=point-vec2(317.09,-140.);
    p=vec2(p.x+.017*p.y,p.y-.017*p.x)*.999711;
    vec2 a=abs(p);
    float r=length(vec2(p.x,max(0.,a.y-39.)));
    // Stand-side sprint starts 11 m before the south tangent. The
    // straight and oval share six lines for the central 78 m.
    float sprint=max(max(34.55-p.x,p.x-44.07),abs(p.y)-53.);
    bool northApron=point.x>348.2 && point.x<363.92 && point.y< -193. &&
                    point.y> -213.65 && (point.x>354.03 || point.y> -211.5);
    bool seatsApron=point.x>358. && point.x<364.25 && abs(point.y+140.)<56.;
    if(r>46.9 && sprint>1. && !northApron && !seatsApron)return source;
    float aa=clamp(px,.003,.177);
    // Thirteen full mowing passes on either side of midfield.
    float stripe=smoothstep(-.068,.068,sin(3.14159265*13.*p.y/52.95));
    vec3 grass=mix(vec3(.262,.489,.249),vec3(.338,.549,.267),stripe);
    float nap=0.;
    if(px<.078){
        vec2 fibre=p*vec2(55.,17.);
        fibre.x+=.74*sin(fibre.y*.64);
        nap=(noise56(fibre)-.5)*(1.-smoothstep(.013,.051,px));
    }
    grass+=vec3(.067,.079,.038)*(fibres.b+.75*speck.b)+.026*fibres.g;
    grass+=vec3(.117,.161,.064)*nap;
    // Bounds, midfield, centre circle and penalty areas on the inner turf.
    float border=max(a.x-34.,a.y-52.95);
    float paint=traceJade(border,.066,aa);
    if(border<0.){
        vec2 end=vec2(a.x,52.95-a.y);
        float box=max(end.x-20.15,end.y-16.5);
        float smallBox=max(end.x-9.16,end.y-5.5);
        float spot=length(end-vec2(0.,11.));
        float circle=min(abs(length(p)-9.15),abs(spot-9.15)*step(16.5,end.y)+step(end.y,16.5));
        float line=min(min(abs(box),abs(smallBox)),min(a.y,circle));
        paint=max(paint,traceJade(line,.064,aa));
        paint=max(paint,traceJade(min(spot,length(p)),.174,aa));
    }
    grass=mix(grass,vec3(.929,.955,.811),paint*.895);
    // Signed distance to the union. The two outside lanes terminate
    // at the north finish instead of curving onto the six-lane oval.
    float oval=max(34.55-r,r-41.69);
    float track=min(oval,sprint);
    float lane=((sprint<0. ? p.x:r)-34.55)/1.19;
    float grain=.057*fibres.r+.104*speck.g+.044*fibres.g;
    if(px<.032)grain+=(hash56(floor(149.*p))-.5)*.111*(1.-smoothstep(.004,.028,px));
    vec3 rubber=mix(vec3(.639,.284,.266),vec3(.703,.328,.292),mod(floor(lane),2.));
    rubber+=grain;
    float arcLine=abs(r-clamp(floor((r-34.55)/1.19+.5),0.,6.)*1.19-34.55);
    float straightLine=abs(p.x-clamp(floor((p.x-34.55)/1.19+.5),0.,8.)*1.19-34.55);
    // Keep run-out rubber beyond each end of the measured 100 m.
    float ruled=max(sprint,a.y-50.);
    // End the sprint paint at the transverse line. Where both tracks
    // overlap, avoid painting the same lane a second time on the bend.
    float sharedRun=min(53.-a.y,p.x-34.55);
    float marking=traceJade(min(max(arcLine,sharedRun),max(straightLine,ruled)),.036,aa);
    if(ruled<.08){
        float line=min(abs(p.y-50.),abs(p.y+50.));
        float relay=max(abs(mod(p.y+39.,10.)-5.)-.031,straightLine-.18);
        marking=max(marking,max(traceJade(line,.068,aa),1.-smoothstep(-aa,aa,relay)));
    }
    if(p.x<0. && a.y<34.){
        float start=traceJade(p.y,.084,aa);
        float offset=mod(floor(lane),6.)*3.83;
        float tick=traceJade(p.y+offset,.048,aa);
        float checkers=mod(floor(p.y*4.)+floor((r-34.55)*4.),2.);
        rubber=mix(rubber,mix(vec3(.084,.322,.314),vec3(1.,.865,.58),checkers),traceJade(p.y-.31,.25,aa));
        marking=max(marking,max(tick,start));
    }
    if(sprint<0.){
        float yellow=max(abs(p.y-24.)-.043,.273-straightLine);
        if(p.y>24.)yellow=min(yellow,max(abs(p.x-35.145)-.045,abs(fract(p.y)-.5)-.144));
        rubber=mix(rubber,vec3(.996,.758,.218),1.-smoothstep(-aa,aa,yellow));
    }
    rubber=mix(rubber,vec3(.89,.887,.866)+grain*.65,marking*(1.-smoothstep(.09,.35,px)));
    // 3562–69, 3614–33. End the ochre running surface at the galvanised
    // drain. The small cover slots disappear before they become subpixel.
    rubber=mix(rubber,rubber*vec3(.813,.804,.843),1.-marking);
    float channel43=traceJade(r-34.55,.065,aa);
    vec3 apron=vec3(.73,.742,.669)+grain*.26;
    vec3 result=mix(grass,apron,smoothstep(34.55-aa,34.55+aa,r));
    // A continuous red field edge under the benches and behind each net.
    if(seatsApron ||
       (r<35. && (point.y> -82.46 || point.y< -194.51))){
        result=vec3(.526,.242,.221)+grain;
    }
    result=mix(rubber,result,smoothstep(-aa,aa,track-.065));
    // Discontinuous drain slots are cut in the rubber, not a grey kerb.
    float slot67=1.-smoothstep(.112,.122+aa,abs(mod(a.x+a.y,.416)-.208));
    result=mix(result,vec3(.147,.126,.128),max(channel43,traceJade(r-41.54,.037,aa))*slot67*smoothstep(-aa,aa,sprint));
    if(p.y< -54.6 && r<34.5){
        float wedge=max(max(a.x-25.75,54.72-a.y),r-31.82);
        result=mix(grass,result,smoothstep(-aa,aa,wedge));
        result=mix(result,vec3(.89,.891,.87),traceJade(wedge,.046,aa));
    }
    if(northApron && r>41.69 && sprint>.03){
        // Short transverse line stops at the planting return. It is
        // independent of the two sprint lanes, which stop at 50 m.
        float edge=max(abs(point.x-361.54)-.026,abs(point.y+197.83)-5.465);
        return mix(vec3(.526,.242,.221)+grain,vec3(.91,.89,.84),1.-smoothstep(-aa,aa,edge));
    }
    return seatsApron?result:mix(result,source,smoothstep(.3,1.,min(r-45.9,sprint)));
}

// Work in slab metres. Use the footprint before staggering so mortar does
// not get thicker or shimmer as the camera walks across a course.
vec3 paver41(vec2 p,vec2 pitch,vec3 albedo,vec2 metres,float span,vec3 grain,float offset){
    vec2 stepPx=max(fwidth(p),vec2(.00045));
    vec2 uv=p/pitch;
    uv.x+=offset*mod(floor(uv.y),2.);
    float id=hash26(floor(uv));
    float veil=1.-smoothstep(.058,.23,span);
    vec2 q=(fract(uv+.5)-.5)*pitch;
    float w=.0021+.00096*grain.r;
    vec2 lip=(1.-smoothstep(vec2(.0),stepPx*.69+w,abs(q)))*min(vec2(1.),(.0028/stepPx));
    vec2 rim=(1.-smoothstep(vec2(.0),stepPx*.74+.0032,abs(q-.005)))*min(vec2(1.),(.004/stepPx));
    float wear=1.-smoothstep(.002,.027,min(abs(q.x),abs(q.y))+.007*grain.g);
    // A sawn slab changes grain direction at each joint. Stable aggregates
    // fade with the footprint, keeping fine stone out of the skyline.
    vec2 block=floor(uv);
    vec2 bed=metres+vec2(8.4,2.17)*id;
    if(id>.5)bed=vec2(-bed.y,bed.x);
    float grit=.087*grain.r+.049*grain.g;
    if(span<.081){
        float matrix57=noise56(bed*vec2(6.4,9.6))-.5;
        float fine57=1.-smoothstep(.008,.039,span);
        float quartz=noise56(bed*51.3);
        float pits=smoothstep(.72,.92,quartz)-.87*(1.-smoothstep(.06,.31,quartz));
        grit+=.068*matrix57*(1.-smoothstep(.033,.081,span))+
               fine57*(.094*(quartz-.5)+.081*pits);
        if(span<.012) grit+=(hash56(floor(bed*191.))-.5)*.087*(1.-smoothstep(.002,.012,span));
    }
    float quarry=(id-.5)*.067+.032*(hash26(block*.141)-.5);
    // Adjacent flags are sawn from the same stone. Limit tile-to-tile
    // hue shifts and retain the individual grain, wear and joint depth.
    vec3 c=albedo+vec3(.009,.004,-.005)*(id-.5)*veil;
    float cool=1.-smoothstep(.015,.42,id);
    c*=mix(vec3(1.019,1.003,.984),vec3(.959,.969,.971),cool*veil);
    return c*(1.+grit+veil*(quarry-.56*max(lip.x,lip.y)+.129*max(rim.x,rim.y)-.067*wear));
}

vec3 meadow57(vec2 p, float span, vec3 localGrain, float contact){
    float drift=noise56(p*.079+vec2(3.4,-1.5));
    float patchiness=noise56(p*.72+1.9*drift);
    float mown=sin(dot(p,vec2(1.324,.512))+.67*drift);
    vec3 meadow=mix(vec3(.213,.398,.259),vec3(.484,.631,.279),.63*drift+.37*patchiness);
    meadow+=vec3(.018,.017,.008)*mown+vec3(.069,.085,.038)*localGrain.g;
    if(span<.18){
        float tufts=noise56(p*2.79+.35*patchiness)-.5;
        meadow+=vec3(.101,.109,.039)*tufts*(1.-smoothstep(.078,.18,span));
    }
    // Curl the blade strokes together. Use two different frequencies so that
    // grazing angles read as a sward instead of a repeated screen pattern.
    if(span<.063){
        vec2 whorl=mat2(vec2(.86,.51),vec2(-.51,.86))*p;
        whorl.x+=.021*sin(11.*whorl.y+8.*patchiness);
        float blade=noise56(whorl*vec2(62.,15.))-.5;
        float clump=noise56(p*vec2(8.6,7.1))-.5;
        meadow+=vec3(.108,.121,.062)*clump*(1.-smoothstep(.024,.063,span));
        meadow+=vec3(.223,.211,.121)*blade*(1.-smoothstep(.007,.028,span));
    }
    if(era28.y==0.)meadow*=vec3(1.037,1.075,.93);
    if(era28.y==2.)meadow*=vec3(1.211,.966,.863);
    if(era28.y==3.)meadow=meadow*vec3(.83,.62,.67)+vec3(.26,.203,.143);
    return mix(meadow,vec3(.315,.264,.187)*(.85+.27*patchiness),.72*contact);
}
// Independent paths and coarse aerial meshes must meet without a change
// in scale. Anchor terminal stones, edge courses and paint in world metres.
vec3 precinct43(vec3 original,vec2 p,float span){
    vec2 uv=p;
    vec2 pitch=vec2(.598,.298);
    vec3 slab=vec3(.682,.683,.672);
    float stagger=.5;
    float bevel=0.;
    float aa=max(.002,span*.64);
    float strip=0.;
    float lane=abs(p.y+233.14);
    if(p.x>31.8 && p.x<276.1 && lane<3.447){
        vec3 n=proceduralTexture56(p*vec2(.47,.51)).rgb-.5;
        float tyres=abs(abs(lane-1.66)-.74);
        vec3 asphalt=vec3(.319,.341,.351)*(1.+.33*n.r+.197*n.g-.047*(1.-smoothstep(.037,.359,tyres)));
        float dash=(1.-smoothstep(.053,.059+aa,lane))*(1.-smoothstep(1.74,1.78+aa,abs(mod(p.x,7.)-3.5)));
        dash*=smoothstep(5.82,6.01,abs(p.x-148.));
        float side=1.-smoothstep(.046,.047+aa,abs(lane-3.08));
        asphalt=mix(asphalt,vec3(.887,.748,.36),dash*(.84+.21*n.r));
        asphalt=mix(asphalt,vec3(.859,.854,.788),side*(.88+.139*n.r));
        return mix(asphalt,vec3(.589,.598,.578),smoothstep(3.29,3.318+aa,lane));
    }else if(p.x>331.65 && p.x<345.23 && p.y> -10.01 && p.y<-.5){
        // 0313–0317. A single granite field continuing to the entry mat.
        uv=p-vec2(339.409,-9.994);
        pitch=vec2(.95);
        stagger=0.;
        slab=vec3(.743,.735,.707);
    }else if(p.x>=122.04 && p.x<208.83 && p.y> -10.52 && p.y<33.14 &&
             (p.y<14.2 || (p.x>129.93 && p.x<201.98))){
        // D07 / 0684. Each diagonal ends on a joint in the same slab grid.
        // 0.9 m is an estimate from the threshold, not a measured size.
        uv=p-vec2(179.28,7.2);
        pitch=vec2(.9);
        stagger=0.;
        slab=vec3(.711,.706,.689);
        vec2 tip=abs(vec2(mod(uv.x+7.2,14.4)-7.2,uv.y));
        float dist=tip.x+tip.y;
        strip=.49*(1.-smoothstep(3.6-aa,3.6+aa,dist));
    }else if(p.x>=208.82 && p.x<382. && p.y>=3.6 && p.y<12.6){
        // Short turf, never a raised slab. Preserve the through routes.
        if((p.x>221. && p.x<270.) || (p.x>276. && p.x<334.) || (p.x>345. && p.x<363.)){
            vec3 seed=proceduralTexture56(p*.47).rgb-.5;
            vec3 turf=meadow57(p,span,seed,0.);
            float straw=smoothstep(.37,.81,noise56(p*.39)+.18*seed.x);
            return mix(turf,vec3(.538,.487,.302),straw*.48);
        }
        uv=p-vec2(339.41,3.6);
        pitch=vec2(.8,.4);
        slab=vec3(.379,.395,.419);
    }else if(p.x>=201.98 && p.x<382. && p.y>=12.6 && p.y<24.4){
        uv=p-vec2(201.98,15.);
        pitch=vec2(.8,.8);
        stagger=0.;
        slab=vec3(.602,.613,.612);
    }else if(p.x>208.82 && p.x<379. && p.y> -10. && p.y<3.6){
        // 3663–3708, straight grey slabs and a pair of fine longitudinal courses.
        uv=p.yx-vec2(1.4,0.);
        pitch=vec2(.75,.5);
        slab=vec3(.594,.619,.637);
        float lead=abs(uv.x);
        strip=.3*(1.-smoothstep(.069,.072+aa,abs(lead-1.525)))*(1.-smoothstep(.03,.23,span));
        // Flush channel on the paving, avoiding the old overlapping top faces.
        float channel=abs(p.y-3.125);
        if(p.x>228.8 && p.x<358.45){
            float grate=1.-smoothstep(.071,.098+aa,channel);
            strip=max(strip,grate*.63*(1.-smoothstep(.06,.31,span)));
        }
        if(p.y>-.5)slab=vec3(.414,.426,.445);
        bevel=(1.-smoothstep(.011,.012+aa,abs(lead-1.393)))*(1.-smoothstep(.02,.12,span));
    }else if(p.x>210.7 && p.x<378. && abs(p.y+55.6)<2.19){
        uv=p.yx;
        pitch=vec2(.588,.388);
        slab=vec3(.609,.625,.616);
    }else if(p.x>267.46 && p.x<270.4 && p.y< -59. && p.y> -222.){
        pitch=vec2(.497,.247);
        slab=vec3(.641,.65,.612);
    }else if((abs(p.x-101.)<12.03 && abs(p.y+176.8)<5.5) ||
             (abs(p.x-195.)<12.04 && abs(p.y+192.4)<5.5) ||
             (abs(p.x-96.)<12.03 && abs(p.y+97.8)<5.5) ||
             (abs(p.x-199.5)<12.03 && abs(p.y+105.)<5.5)){
        // 3812–3821, 3842, 3900–13. Three pale courses and a single slate band.
        float centre=p.x<148.?(p.y< -143.?101.:96.):(p.y< -143.?195.:199.5);
        uv=p.yx-vec2(0.,centre);
        pitch=vec2(.998,.748);
        stagger=0.;
        float border=abs(fract(uv.y/3.)-.875)*3.;
        strip=1.-smoothstep(.359,.363+aa,border);
        slab=vec3(.786,.774,.727);
    }else if(abs(p.x-148.)<1.735 && p.y< -58. && p.y> -226.6){
        uv=p-vec2(148.,0.);
        slab=vec3(.62,.642,.643);
        pitch=vec2(.572,.38);
        strip=1.-smoothstep(.071,.074+aa,abs(abs(uv.x)-1.531));
    }else if(abs(p.x+237.)<1.43 && p.y>110. && p.y<154.72){
        // 5129, 5132. Small cool-grey blocks gradually meet the pale steps.
        pitch=vec2(.213,.108);
        uv=p+vec2(237.,0.);
        slab=vec3(.644,.657,.642);
        strip=1.-smoothstep(.039,.041+aa,abs(abs(uv.x)-1.32));
    }else if(p.x> -213. && p.x< -209.8 && p.y> -87. && p.y< -61.8){
        pitch=vec2(.791,.397);
        uv=p+vec2(211.4,0.);
        slab=vec3(.728,.717,.677);
        strip=1.-smoothstep(.072,.077+aa,abs(abs(uv.x)-1.15));
    }else if(p.x> -156. && p.x< -143.1 && p.y>21.9 && p.y<52.3){
        pitch=vec2(.592,.592);
        stagger=0.;
        slab=vec3(.655,.669,.66);
    }else if(p.x< -282.9 && p.x> -334.7 && abs(p.y+151.)<1.26){
        pitch=vec2(.212,.106);
        slab=vec3(.565,.573,.549);
    }else return original;
    slab=mix(slab,vec3(.329,.357,.375),strip*.918);
    vec3 sample43=proceduralTexture56(p*vec2(.301,-.275)).rgb-.5;
    vec3 stone=paver41(uv,pitch,slab,p,span,sample43,stagger);
    if(p.x>=122.04 && p.x<382. && p.y> -5. && p.y<34.){
        // 072: the visible variation is in luminance, not alternating tile dyes.
        float grey=dot(stone,vec3(.299,.587,.114));
        stone=mix(stone,vec3(grey)*vec3(.981,.998,1.023),.9);
    }
    return stone*(1.-.42*bevel);
}

// Surveyed paving crosses three independently exported meshes. Keep the
// running bond in metres on the same origin on either side of a mesh seam.
vec3 granite42(vec3 base,vec2 p,float span){
    vec2 uv=p;
    vec2 pitch=vec2(.797,.397);
    vec3 colour=vec3(.717,.711,.688);
    float joint=.5;
    float trim=0.;
    float guide=0.;
    float angle42=p.x+242.39-.222*p.y;
    float aa=max(.003,span*.66);
    if(p.y<44.8 && p.y> -23.3 && angle42>.08 && angle42<11.86){
        // Lakeshore. The long edge of the stone is perpendicular to the
        // sloping curtain wall. The dark line is a recessed slot drain.
        uv=vec2(angle42*.97622,(p.y+.222*(p.x+242.39))*.97622);
        pitch=vec2(.898,.448);
        float edge=abs(uv.x-8.72);
        trim=.92*(1.-smoothstep(.021,.022+aa,edge))+.27*(1.-smoothstep(.036,.038+aa,abs(edge-.103)));
        guide=1.-smoothstep(.097,.10+aa,abs(uv.x-3.042));
    }else if(p.x> -234. && p.x< -177. && p.y>=44.8 && p.y<54.34){
        uv=p.yx-vec2(44.8,0.);
        pitch=vec2(.898,.448);
        trim=.74*(1.-smoothstep(.018,.021+aa,abs(uv.x-1.634)));
        guide=1.-smoothstep(.096,.10+aa,abs(uv.x-6.71));
    }else if(p.x> -186.18 && p.x< -176.8 && p.y>=54.34 && p.y<84.96){
        // 065. Long staggered stones between a pale cross course and
        // the direction change at the edge of the planted strip.
        uv=p-vec2(-186.18,54.34);
        pitch=vec2(.241,.713);
        float logo48=abs(p.y-70.582);
        float edge48=abs(uv.x-4.39);
        float strip48=abs(fract((uv.y-1.58)/6.418+.5)-.5)*6.418;
        guide=1.-smoothstep(.164,.173+aa,strip48);
        colour=mix(vec3(.478,.497,.525),vec3(.606,.614,.607),smoothstep(2.44,2.54+aa,edge48));
        trim=.712*(1.-smoothstep(.02,.024+aa,abs(edge48-2.616)));
        if(logo48<3.449 && uv.x<6.98){
            uv=uv.yx;
            colour*=1.073;
            guide=1.-smoothstep(.142,.153+aa,abs(uv.y-4.836));
        }
    }else if(p.x> -211.2 && p.x< -199.45 && p.y>105.65 && p.y<151.73){
        uv=p-vec2(-204.83,115.);
        pitch=vec2(.595,.595);
        joint=0.;
        float bar=abs(fract(uv.y/4.76+.5)-.5)*4.76;
        trim=.33*(1.-smoothstep(.101,.103+aa,bar));
    }else if(p.x> -199.45 && p.x< -60.94 && p.y>109.43 && p.y<116.27){
        uv=p-vec2(-199.4,113.43);
        pitch=vec2(.596,.596);
        joint=0.;
        colour=vec3(.65,.665,.667);
        trim=.72*(1.-smoothstep(.06,.063+aa,abs(uv.y+1.233)));
    }else if(p.x> -199.49 && p.x< -59.55 && p.y>149.42 && p.y<158.7){
        uv=p.yx-vec2(155.,-134.98);
        float lane=abs(uv.x);
        if(abs(uv.y)>6.8 && lane<2.24){
            pitch=vec2(.198,.099);
            colour=vec3(.635,.638,.607);
            trim=.58*(1.-smoothstep(.056,.06+aa,abs(lane-1.989)));
        }else{
            pitch=vec2(.78,.388);
            trim=.36*(1.-smoothstep(.057,.062+aa,abs(lane-2.313)));
        }
    }else if(p.x> -36.3 && p.x<26.1 && p.y>72.1 && p.y<80.99){
        uv=p.yx-vec2(75.82,1.);
        pitch=vec2(.74,.37);
        colour=vec3(.718,.722,.709);
        trim=.46*(1.-smoothstep(.048,.051+aa,abs(uv.x+1.96)));
    }else if(p.x> -53.79 && p.x< -49.85 && p.y>91.1 && p.y<154.9){
        uv=p-vec2(-51.8,91.);
        pitch=vec2(.219,.108);
        colour=vec3(.681,.678,.654);
        trim=.55*(1.-smoothstep(.052,.054+aa,abs(abs(uv.x)-1.781)));
    }else if(p.x> -149.9 && p.x< -128.4 && p.y>158.71 && p.y<180.74){
        uv=p-vec2(-134.98,155.);
        pitch=vec2(.398,.199);
        colour=vec3(.663,.662,.653);
        trim=.33*(1.-smoothstep(.128,.134+aa,abs(abs(uv.x)-6.771)));
    }else if(p.x> -34.6 && p.x<26.8 && p.y>158.09 && p.y<166.34){
        if(p.y<163.1 && (p.x>9.71 || p.x< -18.42))return base;
        pitch=vec2(.209,.104);
        colour=vec3(.66,.659,.641);
        trim=.34*(1.-smoothstep(.129,.13+aa,abs(p.y-164.65)));
    }else return base;
    vec3 grain=vec3(0.);
    if(span<.08)grain=(proceduralTexture56(p*vec2(.668,.541)).rgb-.5)*(1.-smoothstep(.021,.08,span));
    vec3 stone=paver41(uv,pitch,colour,p,span,grain,joint);
    float grooves=(1.-smoothstep(.005,.006+aa,abs(fract(uv.x*25.+.5)-.5)*.04))*(1.-smoothstep(.005,.036,span));
    stone=mix(stone,vec3(.545,.511,.428)*(.91+.1*grooves+grain.r*.21),guide*.79);
    return stone*(1.-.58*trim);
}

vec3 finish26(vec3 dye,vec3 point,vec3 face,vec3 sight,vec4 profile,vec4 atmosphere,float radius,vec2 address){
    // The orthographic camera looks towards -Z. Remove only material in
    // front of the local player's actual position, even with a panned lens.
    // Real floors and roofs on the far side never disappear as a whole.
    float edge=0.0;
    if(radius>0.0 && profile.x!=12.0 && point.y>.135 && sight.z>-.035) {
        vec2 lens=sight.xy*vec2(1.0,.875);
        float d2=dot(lens,lens)/(radius*radius);
        if(d2<1.0)discard;
        edge=1.0-smoothstep(1.0,1.15,d2);
    }
    float kind=profile.x;
    float contact53=1.;
    if(kind==33.){
        // The white porcelain caps have an analytic normal in the vertex
        // stream, encoded before instancing. Their placement has zero yaw.
        vec3 packed53=pow(max(dye,vec3(0.)),vec3(2.2))*2.-1.;
        contact53=clamp(length(packed53),.48,1.);
        face=normalize(packed53);
    }
    vec3 side=abs(face);
    vec2 coord=side.y>.675?point.xz:(side.x>side.z?point.zy:point.xy);
    float span=max(length(dFdx(coord)),length(dFdy(coord)));
    float fade=1.0-smoothstep(.038,.21,span);
    float night=atmosphere.w;
    vec3 tint=atmosphere.rgb;
    vec3 result=dye;
    if(kind==29.){
        vec2 screen37=coord*vec2(10.,11.);
        screen37.x+=.5*mod(floor(screen37.y),2.);
        float hole37=length(fract(screen37)-.5);
        if(span<.038 && hole37<.29)discard;
        dye*=mix(.79,1.,smoothstep(.26,.354,hole37));
        result=dye;
        kind=5.;
    }
    bool exterior=era28.z>=0.;
    bool level=side.y>.67 && point.y<1.49;
    float soak=0.;
    float openness36=1.;
    float lip=0.;
    float waterDepth=0.;
    bool walk41=kind==23.;
    bool quay41=kind==31. || kind==32.;
    vec4 land41=vec4(0.);
    if(exterior && level)land41=texture(site57,point.xz*vec2(2.5/2048.,2.5/1536.)+.5);
    if(exterior && (kind==21. || (level && point.y<.148 && (kind<=4. || kind==11.)))){
        float bank=bank28(point.xz,.0).b;
        // At the four approaches the water runs between parallel timber
        // tongues. The wet margin must not expose a dry strip of lawn.
        if(point.z< -79.11 && point.z> -85.91 && point.y<.035 &&
            ((point.x> -267.45 && point.x< -237.65) || (point.x> -183.10 && point.x< -152.1)))
            bank=max(bank,.72);
        if(bank>.59 || kind==21.)waterDepth=max(kind==21.?.61:0.,bank);
        else lip=smoothstep(.163,.59,bank);
    }
    if(kind==42. && point.x>142.49 && point.x<172.25 && point.z< -2.78 && point.z> -10.25 && dye.b>dye.r+.105)
        waterDepth=.706;
    // Keep one call site for the whole water shader. Some drivers inline a
    // separate copy for the lake, fountain and wet shoreline otherwise.
    vec3 shoreWater=vec3(0.);
    if(waterDepth>0. || lip>.001){
        shoreWater=water28(point,waterDepth>0.?waterDepth:.55,span);
        if(waterDepth>0.)return shoreWater;
    }
    // At map scale the mortar would be sub-pixel. Skip both micro-normal
    // samples and the paving pattern once its band limit is reached.
    if(kind==1.0 && point.y>1.35)kind=7.0;
    if(kind==1.0 || kind==2.0){
        float edgeWidth=mix(.205,.029,fade);
        float lawn=kind==2.?1.:smoothstep(.5-edgeWidth,.5+edgeWidth,land41.r);
        float road=smoothstep(.51-edgeWidth,.51+edgeWidth,land41.g);
        // The field resolves whole paths. Give the joint at lawn level a
        // narrow bevel. Use an analytic edge along the surveyed avenues.
        float hem=(1.-smoothstep(.047,.138,abs(land41.r-.5)))*fade;
        // Suppress the coarse driveway stencil beneath the fitted lanes.
        // Keep the original cross street, the lawns and the full fallback.
        if(entryLanes && point.z>161.53 && point.z<217.7){
            float flank=abs(point.x-166.1);
            if(point.z>192.06)road*=smoothstep(60.,77.,flank);
            else if(flank<43.8)road=0.;
            if(flank<42.6 && point.z>193.9 && point.z<212.3){
                lawn=smoothstep(42.4,42.6,flank)*lawn;
                hem=0.;
            }
        }
        if(abs(point.x+237.)<7.95 && point.z>112.3 && point.z<154.12){
            lawn=smoothstep(1.405,1.461,abs(point.x+237.));
            road=0.;
            hem=0.;
        }
        if(abs(point.x-148.)<6.22 && point.z> -224.6 && point.z< -193.2){
            lawn=smoothstep(1.63,1.747,abs(point.x-148.));
            road=0.;
            hem=0.;
        }
        // Chipped limestone, asphalt and grass each use their own frequency.
        vec3 mixin=vec3(0.);
        vec3 fleck=vec3(0.);
        if(span<.15){
            mixin=(vec3(noise56(coord*.47),noise56(coord.yx*1.07),noise56(coord*3.7))-.5)*
                (1.-smoothstep(.074,.15,span));
            if(span<.046)fleck=(vec3(noise56(coord*27.1),noise56(coord*8.2),
                 noise56(coord.yx*39.))-.5)*(1.-smoothstep(.015,.046,span));
        }
        float seed=mixin.r;
        vec3 concrete=vec3(.691,.698,.674);
        if(span<.2 && lawn<.999 && road<.999)
            concrete=paver41(coord,vec2(.788,.394),concrete,coord,span,mixin,.5);
        vec3 asphalt=vec3(.331,.357,.378)*(1.+.087*seed+.19*fleck.r+.071*mixin.g);
        if(road>.001 && span<.025){
            float chips=noise56(coord*77.)-.5;
            asphalt+=vec3(.135,.128,.112)*chips*(1.-smoothstep(.006,.025,span));
        }
        vec3 land=mix(concrete,asphalt,road);
        vec3 field=lawn>.001?meadow57(coord,span,mixin,land41.b):land;
        soak=1.-lawn;
        result=mix(land,field,lawn)*(1.-.13*hem);
        // Courts retain the survey paint and lines rather than granite.
        bool courts=(point.x>271. && point.x<364. && point.z< -58. && point.z> -221.);
        if(courts)result=dye*(1.+.137*seed);
        if(exterior && level && abs(point.x-317.09)<49. && abs(point.z+140.)<87.){
            result=stadium31(result,point.xz,span,mixin,fleck);
        }
    }else{
        vec2 ripple=coord/4.7;
        if(kind==5.0)ripple=vec2(coord.y*.31,coord.x*.33);
        vec3 thread=vec3(.0);
        if(span<.102)thread=(proceduralTexture56(ripple).rgb-.5)*(1.-smoothstep(.071,.101,span));
        float detail=0.0;
        if(profile.w>.5 && span<.102){
            vec2 bump=proceduralTexture56(address*2.31+17.4).rg-.5;
            detail=dot(bump,vec2(.173,.132));
        }
        if(kind==54.){
            vec2 strip50=point.xz-vec2(-140.,112.786);
            result=paver41(strip50,vec2(.814,.193),dye,point.xz,span,thread,.5);
            result*=.762+.238*smoothstep(.0,.819,abs(point.z-115.812));
            kind=3.;
        }else if(kind==51. || kind==53.){
            // Clipped shrubs and the separate narrow grass borders. The
            // leaf clusters have an independent silhouette, in world space.
            vec3 fleck50=proceduralTexture56(coord*1.246).rgb-.5;
            float spot50=hash26(floor(coord*24.65))-.5;
            float green50=smoothstep(.017,.096,dye.g-dye.r);
            float ground50=kind==53.?1.:0.;
            float leafy50=kind==51.?1.:green50;
            float shell50=mix(smoothstep(.015,.64,point.y),1.,ground50);
            result=dye*(.72+.315*shell50+.36*thread.g);
            result*=1.+leafy50*(.667*fleck50.r+.277*fleck50.b+.325*spot50*fade);
            result+=vec3(.037,.046,.012)*shell50*green50;
            if(ground50>.5 && green50>.5){
                float beside50=1.-smoothstep(.0,.481,abs(point.x+114.81));
                float under50=1.-smoothstep(.08,.84,abs(point.x+117.82));
                result*=1.-.372*max(beside50,under50);
            }
            kind=leafy50>.6?10.:4.;
        }else if(kind==52.){
            vec3 noise50=proceduralTexture56(coord*.721).rgb-.5;
            float pits50=hash26(floor(coord*103.))-.5;
            result=dye*(.973+.287*noise50.g+.18*thread.r+.236*pits50*fade);
            kind=4.;
        }else if(kind==49.){
            // IMG_5036/37. Intersect the reflected ray with the projecting
            // pier plane first, then the recessed glass. Both planes share
            // the spacing and level of the model. No second scene pass.
            vec3 incident50=normalize(point-eye28.xyz);
            vec2 uv50=point.xz-vec2(-113.152,34.759);
            float w50=sin(uv50.y*7.28+uv50.x*4.72+era28.x*.581);
            vec3 n50=normalize(vec3(thread.r*.012+.0019*w50,1.,.0021*w50+.019*thread.b));
            vec3 r50=reflect(incident50,n50);
            float cos50=clamp(-dot(incident50,n50),.0,1.);
            float edge50=pow(1.-cos50,3.);
            vec3 echo50=reflected46(point,r50,.264);
            float t50=(-111.98-point.x)/max(.012,r50.x);
            vec3 front50=point+r50*t50;
            vec3 back50=front50+r50*(1.254/max(.012,r50.x));
            float strip50=abs(fract((front50.z-49.1)/3.997111)-.5)*3.997111;
            float step50=abs(fract((front50.y-.43)/6.415+.5)-.5)*6.415;
            float bay50=abs(fract((back50.z-49.1)/3.997111+.5)-.5)*3.997111;
            float sill50=fract((back50.y-.43)/6.415)*6.415;
            float pixel50=clamp(span*.842,.003,.173);
            float mull50=min(min(bay50,abs(bay50-1.659)),abs(sill50-5.129));
            float pane50=1.-smoothstep(.027,.053+pixel50,mull50);
            vec3 glass50=mix(vec3(.112,.169,.198),vec3(.332,.442,.535),smoothstep(.71,9.78,back50.y));
            glass50*=mix(.47,1.,smoothstep(.054,.456,abs(sill50-6.415)));
            glass50+=vec3(.21,.18,.15)*pane50;
            glass50*=1.-.55*smoothstep(1.64,1.689+pixel50,bay50);
            float stone50=1.-smoothstep(.143,.174+pixel50,min(strip50,step50));
            float valid50=(1.-smoothstep(17.88,18.162,abs(front50.z-52.555)))
                          *(1.-smoothstep(19.59,20.,front50.y))*smoothstep(.0,.071,r50.x);
            vec3 return50=mix(glass50,vec3(.722,.747,.746),stone50);
            echo50=mix(echo50,return50*(1.-.755*night),valid50);
            float tile50=bond26((uv50+vec2(.0,.092))*vec2(1.72,1.72),.014,.0);
            vec3 floor50=vec3(.128,.152,.147)*(.242+.758*tile50+.244*thread.r);
            float rim50=1.-smoothstep(.972,1.173,abs(uv50.x));
            result=mix(floor50,echo50,.307+.604*edge50+.132*(1.-cos50));
            result*=.69+.305*rim50;
            return mist28(tone36(result),depthJade);
        }else if(kind==50.){
            // Lane grain is in metres. Preserve the vector paint at all LODs.
            if(dye.r<.48 && dye.b<.51){
                float chip49=hash26(floor(point.xz*96.))-.5;
                float close49=1.-smoothstep(.005,.023,span);
                // Two aggregate sizes and soft tyre polishing. Both fade
                // before the aggregate reaches subpixel size.
                float grit50=hash26(floor(point.xz*41.))-.5;
                float fine50=1.-smoothstep(.011,.036,span);
                float wear50=proceduralTexture56(point.xz*.053).g-.5;
                result=dye*(1.+.194*thread.g+.122*thread.r+.329*chip49*close49+detail);
                result*=1.+.279*grit50*fine50+.154*wear50;
            }else{
                float tooth50=hash26(floor(point.xz*69.))-.5;
                result=dye*(.987+.172*thread.r+.17*tooth50*(1.-smoothstep(.007,.032,span)));
            }
            kind=3.;
        }else if(kind==42.){
            // Distinct joint spacing per survey zone. Entry granite is
            // already cut into oblique blocks and only needs stone grain.
            vec2 p44=point.xz;
            if(level && dye.r>.48 && point.x<33.){
                bool north44=point.z<0.;
                vec2 m44=p44-(north44?vec2(13.71,-16.98):vec2(13.38,64.77));
                result=paver41(m44,north44?vec2(.441,.222):vec2(.606,.303),dye,p44,span,thread,.5);
                float lane44=abs(point.x-(north44?21.985:22.94));
                // Narrow saw-cut inlays terminate at the end headers.
                float cut44=abs(lane44-(north44?1.65:1.81));
                float edge44=1.-smoothstep(.046,.052+span,cut44);
                result*=1.-.237*edge44;
            }else if(level && dye.r<.49 && point.x<33.){
                result*=.83+.26*thread.r+.46*thread.b;
            }else{
                result*=1.+.108*thread.g+.064*thread.r;
            }
            kind=3.;
        }else if(kind==43.){
            // Interlocking tiles rotate with the court. Keep line paint
            // smooth and preserve its thin silhouette at shallow angles.
            vec2 dx44=point.xz-vec2(-276.045,128.975);
            vec2 m44=vec2(dot(dx44,vec2(.9794,-.2018)),dot(dx44,vec2(.174,.9845)))/.9996;
            if(level && point.y<.135 && dye.r<.83){
                vec2 q44=abs(fract((m44+vec2(14.34,19.))/.3048+.5)-.5);
                float joint44=1.-smoothstep(.002,.013+span*1.6,min(q44.x,q44.y));
                float fleck44=1.-smoothstep(.003,.022,span);
                float grit44=hash26(floor(m44*152.))-.5;
                result*=1.-joint44*.21*fleck44+.068*thread.r+.099*grit44*fleck44;
                float border44=min(13.78-abs(m44.x),18.53-abs(m44.y));
                result*=.79+.21*smoothstep(.02,1.02,border44);
                vec2 foot44=abs(m44)-vec2(7.11,16.56);
                result*=1.-.47*exp(-1.68*dot(foot44,foot44));
            }
            kind=point.y>1.8?5.:0.;
        }else if(kind==39.){
            // Pale, running-bond stone with broad charcoal bands at the dorms.
            float dist41=abs(fract((coord.y+.22)/2.83+.5)-.5)*2.83;
            float stripe=1.-smoothstep(.314,.318+span,dist41);
            vec3 field41=mix(vec3(.787,.777,.732),vec3(.384,.402,.415),stripe);
            result=paver41(coord,vec2(.389,.193),field41,coord,span,thread,.5);
            kind=3.;
        }else if(kind==33.){
            float sky41=smoothstep(.0,.87,face.y);
            vec3 porcelain=mix(vec3(.765,.795,.807),vec3(.963,.961,.952),sky41);
            float contact41=smoothstep(.0,.245,point.y);
            float strata53=sin(15.*point.y+1.75*point.x+1.2*point.z+5.*thread.r);
            result=porcelain*(.812+.188*contact41+.054*thread.r+.009*strata53);
            result*=mix(vec3(.91,.957,1.),vec3(1.05,1.024,.972),clamp(.52+.52*face.x,0.,1.));
            result+=vec3(.018,.04,.003)*(1.-contact41);
            result*=.25+.75*contact53;
            result+=vec3(.051,.049,.037)*pow(max(.0,dot(face,normalize(sun28.xyz))),9.);
        }else if(kind==34.){
            // Subdued silhouettes on the far side of the campus belt.
            vec2 uv41=side.x>side.z?point.zy:point.xy;
            vec2 windows=fract(uv41/vec2(2.02,3.17));
            float glazing=step(.262,windows.x)*step(.378,windows.y)*(1.-smoothstep(.16,.42,span));
            result=mix(dye,vec3(.462,.574,.616),.548*glazing);
            result=mix(result,vec3(.679,.756,.808),.49);
            if(night>.35)result+=vec3(.637,.421,.128)*glazing*step(.719,hash26(floor(uv41/vec2(2.02,3.17))));
        }else if(walk41 || kind==3.0){
            bool meridian=walk41 && abs(point.x+237.)<12.7 && point.z>99. && point.z<158.;
            bool residence=walk41 && point.x>31. && point.z< -53.;
            vec2 plank=walk41?address.yx*.5+vec2(0.,1.5):coord;
            vec2 pitch=meridian?vec2(.251,.125):(residence?vec2(.612,.3):vec2(.759,.375));
            vec3 body=meridian?vec3(.711,.697,.652):vec3(.702,.715,.712);
            if(walk41 && dye.r<.689){
                // Stone kerb, narrow dark drainage strip and cross-joint.
                body=dye.r<.54?vec3(.347,.383,.389):vec3(.619,.627,.595);
                pitch=vec2(1.4,.6);
            }else if(residence){
                float stripe=1.-smoothstep(.131,.145+span,abs(plank.y-1.35));
                body=mix(body,vec3(.565,.582,.593),.72*stripe);
            }else if(!walk41)body=mix(body,dye,.61);
            result=paver41(plank,pitch,body,coord,span,thread,.5)*(1.+detail);
            kind=3.;
        }else if(quay41){
            // Terrace and coping already contain modelled joints. Do not
            // draw a second grid across them. Keep tread edges and lamp stems.
            if(dye.g>dye.r*1.16){
                result=vec3(.281,.285,.172)*(1.+.32*thread.b+.282*thread.r);
                kind=10.;
            }else if(dye.r>.803 && point.y>.45){
                result=dye*(1.+.13*thread.g);
                kind=5.;
            }else{
                vec2 slab41=(coord+vec2(211.4,43.15))/vec2(.44,.72);
                float value=hash26(floor(slab41));
                float margin=abs(point.x+211.4);
                float channel=1.-smoothstep(.104,.138+span,abs(margin-1.295));
                vec3 stone=mix(vec3(.682,.704,.703),dye,.273);
                if(kind==31. && side.y>.65)stone=mix(stone,vec3(.395,.423,.452),channel*.77);
                result=stone*(1.+.266*thread.r+.093*thread.g+(value-.5)*.088*fade);
                if(side.y<.6)result*=.78;
                if(kind==31. && point.y<.201)result*=.68;
                kind=3.;
            }
        }else if(kind==4.0 || kind==11.0){
            vec2 slab=coord*(kind==4.0?vec2(.786,1.57):vec2(.41,.851));
            result*=bond26(slab,.003,kind==4.0?.5:0.0);
            result*=1.0+thread.r*.183+thread.g*.103+detail;
            if(exterior && kind==4.0 && side.y<.67){
                float facet33=hash26(floor(slab));
                float bone=1.-smoothstep(.085,.36,length(dye.rg-dye.gb));
                float ash33=proceduralTexture56(coord*vec2(.038,.161)).r-.5;
                result=mix(result,vec3(.782,.764,.716),.265*bone);
                float recessed43=seam26(slab*vec2(.5,.33333),.0033);
                float lip43=seam26(slab*vec2(.5,.33333)+vec2(.004,.005),.0012);
                result*=1.+(.068*(facet33-.5)+.182*ash33-.205*recessed43+.095*lip43)*fade;
                result+=vec3(.035,.033,.022)*seam26(slab-vec2(.005,.008),.004)*fade;
            }
        }else if(kind==5.0){
            float light=.88+.135*smoothstep(-.9,.62,face.x-face.z*.39);
            result=result*(light+.24*thread.g+detail)+vec3(.045,.062,.065);
            if(exterior && dye.r>dye.g*1.6 && dye.r>.28){
                float joint35=seam26(coord*vec2(.667,.25),.006);
                result=mix(result,vec3(.776,.211,.157)*light,.46);
                result*=1.+(.095*thread.r-.225*joint35)*fade;
            }
        }else if(kind==6.0 || kind==12.0){
            vec2 board=coord*vec2(.413,2.45);
            float ring=sin(39.0*board.y+thread.g*3.72+sin(board.x*4.0)+thread.r*.993);
            result=mix(dye,vec3(.772,.52,.296),kind==12.0?.29:.18);
            result*=bond26(board,.004,.5)*(1.0+.057*ring*(1.-smoothstep(.012,.041,span))+.357*thread.g+.07*thread.r+detail);
            if(point.x< -280. && point.z>9. && point.y<3.1){
                // Follow the grain across and along the two oblique decks.
                vec2 timber45=point.xz-vec2(-327.46,98.33);
                vec2 metres45=vec2(dot(timber45,vec2(.98188,-.18949)),dot(timber45,vec2(.18949,.98188)));
                vec2 b45=abs(metres45.y)<1.17?metres45.yx:metres45;
                float cut45=sin(b45.y*184.+sin(b45.x*3.1+thread.g)+7.*thread.b);
                vec3 pores45=proceduralTexture56(b45*vec2(.24,1.12)).rgb-.5;
                result=dye*(1.+.376*pores45.r+.157*pores45.g+.047*cut45*fade);
                result=mix(result,vec3(.411,.343,.276),.085);
            }else if(point.x< -140. && point.z< -79. && point.z> -86.5 && level){
                // Quay already has individually modelled 17 cm boards. Run
                // the grain across the pier and leave the physical gaps open.
                float plank45=point.x< -217.?-82.95:-83.30;
                float start45=point.x< -217.?-267.40:-183.05;
                float pitch45=point.x< -217.?29.70/175.:30.90/182.;
                if(point.z<plank45){
                    start45=point.x< -255.?-263.60:(point.x< -217.?-248.90:(point.x< -170.?-179.30:-163.65));
                    pitch45=point.x< -217.?.171:(point.x< -170.?.170:6.25/37.);
                }
                float cell45=(point.x-start45)/pitch45;
                float key45=hash26(vec2(floor(cell45),plank45));
                vec2 fibres45=point.zx*vec2(.17,1.161);
                vec3 grain45=proceduralTexture56(fibres45).rgb-.5;
                float knots45=sin(235.*point.x+2.8*grain45.g+.81*sin(5.62*point.z)+key45*5.);
                float lines45=(1.-smoothstep(.007,.028,span))*knots45;
                float joint45=1.-smoothstep(.014,.044+span*3.,abs(fract(cell45+.5)-.5));
                vec3 timber45=mix(vec3(.358,.259,.197),vec3(.535,.419,.322),.29+.49*key45);
                result=mix(timber45,dye,.19)*(1.+.319*grain45.r+.237*grain45.g+.042*lines45);
                result*=1.-.34*joint45*fade;
                vec2 near45=vec2(point.x< -260.?-265.36:(point.x< -217.?-254.22:(point.x< -175.?-181.19:-168.53)),plank45+.74);
                vec2 gap45=max(vec2(0.),abs(point.xz-near45)-vec2(.914,.263));
                result*=1.-.471*exp(-dot(gap45,gap45)*11.02);
                vec2 shade45=max(vec2(0.),abs(point.xz-near45+normalize(sun28.xyz).xz*.354)-vec2(1.072,.416));
                result*=1.-.231*exp(-dot(shade45,shade45)*34.)*(1.-cloud28.x);
            }
        }else if(kind==7.0){
            vec3 roof=mix(vec3(.622,.695,.71),dye,.06);
            vec2 seam=coord*vec2(.39,.235);
            float ridges=1.0-.089*seam26(coord*vec2(3.12,.235),.008);
            float flash=seam26(seam+vec2(.005,.007),.003);
            result=roof*bond26(seam,.003,0.0)*ridges+vec3(.066*flash);
            if(profile.x==1.0){
                // Sample the orthophoto once per module at a fixed mip.
                // Narrow silicon cells and mounting frames stay straight,
                // even where the original image only has a few pixels.
                vec2 module=address*vec2(409.6,256.);
                vec2 panelUV=fract(module);
                float metal=seam26(module,.014);
                float cell=seam26(module*vec2(5.,8.),.007);
                float gloss=.5+.5*cos(module.x*.423+module.y*.87);
                vec3 silicon=mix(vec3(.154,.254,.34),vec3(.282,.462,.581),gloss);
                silicon*=.87+.13*panelUV.y;
                silicon+=vec3(.13,.168,.175)*cell;
                silicon=mix(silicon,vec3(.717,.807,.813),metal);
                float plate=1.;
                result=mix(result,silicon,plate*(1.-smoothstep(.10,.32,span)));
            }
            result*=1.0+.14*thread.r+.078*thread.g+detail;
        }else if(kind==8.0){
            return tone36(mix(dye,vec3(1.,.84,.49),.47+.25*night));
        }else if(kind==9.0){
            if(exterior){
                vec3 glazing=window46(dye,point,face,address,profile.zw,profile.y,span);
                return mist28(tone36(glazing),depthJade);
            }
            result=dye;
        }else if(kind==10.0){
            result=mix(dye,vec3(.259,.408,.178),.35)*(1.0+.38*thread.b+.127*thread.r);
        }else if(kind==15.0){
            // Porcelain, slate and a brass four-petal compass at usable doors.
            vec2 q=abs(address);
            float margin=max(q.x,q.y);
            float rad=length(q);
            float grout=bond26(address*3.,.003,.0);
            float aa=clamp(fwidth(rad),.002,.12);
            float course=smoothstep(.802,.803+aa,margin);
            float rim=1.-smoothstep(.009,.009+aa,abs(margin-.91));
            float goldBand=1.-smoothstep(.006,.006+aa,abs(margin-.776));
            vec2 petal=vec2(max(q.x,q.y),min(q.x,q.y));
            float vein=length((petal-vec2(.325,0.))*vec2(.565,1.));
            float lotus=1.-smoothstep(.012,.012+aa,abs(vein-.144));
            vec3 ivory=vec3(.725,.78,.746);
            result=mix(ivory,dye*.87,course)*grout;
            result=mix(result,vec3(.359,.536,.524),.6*lotus);
            result=mix(result,vec3(.997,.843,.533),max(rim,goldBand));
            result*=1.+.216*thread.r;
        }else if(kind==13.0 || kind==16.0){
            bool bridge=kind==16.0;
            vec2 stone=coord*(bridge?vec2(1.472,2.94):vec2(1.19,2.38));
            // Vary the inclusion colour and use a slightly worn stone edge.
            float faceTone=hash26(floor(stone+vec2(.5*mod(floor(stone.y),2.),0.)));
            result=mix(dye,vec3(.825,.805,.739),bridge?.29:.524);
            result+=vec3(.058,.023,-.029)*(faceTone-.5)*fade;
            float mortar=bond26(stone,.007,.5);
            float chip=smoothstep(.12,.32,-thread.r);
            float speckle=.0;
            if(span<.046)speckle=(proceduralTexture56(coord.yx*.422).r-.5)*(1.-smoothstep(.016,.046,span));
            result*=mortar*(1.0+.236*thread.r+.071*thread.g+.171*speckle-.086*chip);
        }else if(kind==17.0){
            result=dye*bond26(vec2(coord.x*.167,coord.y*.93),.004,0.)*(1.+.32*thread.r);
        }else if(kind==18.0){
            result=courtJade(address,thread,span);
        }else if(kind==20.0){
            // Enamelled wayfinding badge. No invented building names or directions.
            vec2 panel=address*vec2(2.07,1.);
            vec2 trim=abs(panel)-vec2(1.922,.86);
            float band=traceJade(max(trim.x,trim.y),.022,max(.009,span*4.));
            float ring=traceJade(length(panel)-.59,.037,span*4.);
            float leaf=traceJade(abs(panel.x-.39*panel.y)+.51*abs(panel.y),.238,span*3.);
            float rule=traceJade(abs(panel.x)-1.22,.398,span*2.)*traceJade(panel.y,.022,span*3.);
            result=mix(dye,vec3(.893,.755,.491),max(band,rule));
            result=mix(result,vec3(.886,.923,.798),max(ring,leaf));
            result*=1.+.127*thread.g;
        }else if(kind==19.0){
            float grain=sin(107.*coord.y+thread.g*5.3+sin(coord.x*5.3+thread.g));
            result=dye*bond26(coord*vec2(.42,5.2),.008,.5)*(1.+.36*thread.g+.072*grain*(1.-smoothstep(.012,.038,span)));
        }else{
            result*=1.0+.112*thread.r+detail;
        }
    }
    if(exterior && level && point.y<.055 && point.x<26.1 && point.x> -248. && point.z> -23.3 &&
       (walk41 || profile.x==1. || profile.x==3. || profile.x==11.)){
        result=granite42(result,point.xz,span);
    }
    if(exterior && level && point.y<.0475 &&
       (walk41 || profile.x==1. || profile.x==2. || profile.x==3. || profile.x==11.)){
        result=precinct43(result,point.xz,span);
    }
    // Stone flags in 4963–4965 and on the low bridges. Set albedo before
    // sun, shadow and fog so the original mosaic cannot show through.
    if(exterior && level && point.y>=0. && point.y<.139 && waterDepth==0. &&
       (profile.x<5. || walk41 || profile.x==11. || profile.x==31. || profile.x==42.)){
        vec2 p45=point.xz;
        bool spine45=abs(p45.x+211.45)<1.259 && p45.y> -86.14 && p45.y< -24.1;
        bool cross45=p45.x> -238.25 && p45.x< -156.39 && p45.y> -24.72-.01295*(p45.x+211.45) && p45.y< -19.57;
        bool apron45=profile.x==42. && p45.x> -216. && p45.x< -182. && p45.y> -29. && p45.y< -8.;
        bool south47=p45.x> -87.69 && p45.x< -58.2 && p45.y>77.64 && p45.y<88.7 && point.y<.049;
        if(spine45 || cross45 || apron45 || south47){
            vec2 grid45=p45+(south47?vec2(74.61,-77.64):vec2(211.45,24.82));
            if(spine45 || (apron45 && p45.x> -188.2 && p45.y> -19.5))grid45=grid45.yx;
            vec3 grain45=proceduralTexture56(grid45*.237).rgb-.5;
            vec3 grey45=south47?vec3(.664,.663,.645):vec3(.566,.569,.561);
            result=paver41(grid45,vec2(.813,.38),grey45,p45,span,grain45,.0);
            if(!apron45 && !south47){
                float bank45=spine45?1.32-abs(p45.x+211.45):min(abs(p45.y+19.54),abs(p45.y+24.72+.01295*(p45.x+211.45)));
                result*=.876+.124*smoothstep(.02,.046+span,abs(bank45-.167));
            }
        }
    }
    // The west court is paved in wide grey flags with paired pale
    // courses and fine bronze drains (025, 028, 5028). Keep tree grids,
    // water and raised steps separate from the paving pass.
    if(exterior && level && point.y<.049 && point.x< -105. && point.x> -154.26 &&
       point.z> -23.8 && point.z<71.71 && (walk41 || profile.x==1. || profile.x==2. || profile.x==3. || profile.x==11.)){
        vec2 apron49=point.xz-vec2(-113.716,21.84355);
        float aa49=clamp(span*.61,.002,.098);
        float edge49=abs(abs(apron49.y)-3.74);
        float drain49=abs(apron49.x+2.137);
        float lines49=1.-smoothstep(.091,.096+aa49,abs(edge49-.264));
        float joint49=1.-smoothstep(.023,.026+aa49,drain49);
        vec3 noise49=proceduralTexture56(apron49*.184).rgb-.5;
        vec3 tint49=mix(vec3(.498,.506,.503),vec3(.612,.611,.587),smoothstep(3.98,4.3,abs(apron49.y)));
        tint49=mix(tint49,vec3(.804,.793,.741),lines49);
        result=paver41(apron49,vec2(.876,.438),tint49,point.xz,span,noise49,.5);
        result*=1.-.627*joint49;
        float long50=abs(fract((apron49.x+1.188)/6.133+.5)-.5)*6.133;
        float slab50=abs(fract((apron49.y+.438)/4.38+.5)-.5)*4.38;
        float joint50=1.-smoothstep(.004,.008+aa49*.61,min(long50,slab50));
        result*=1.-.416*joint50*(1.-smoothstep(.01,.083,span));
        float bottom50=abs(point.x+114.64);
        float recess50=1.-smoothstep(1.424,1.657,abs(point.z-49.1));
        if(point.z>34.5 && point.z<69.25)
            result*=1.-.36*(1.-smoothstep(.013,.598,bottom50))*(1.-recess50);

    }
    if(exterior && level && point.y<.048 && (walk41 || profile.x<=3. || profile.x==11.)){
        vec2 lane50=point.xz-vec2(-291.84,-60.1);
        if(abs(lane50.x)<3.74 && abs(lane50.y)<8.98){
            vec3 grain50=proceduralTexture56(point.xz*.246).rgb-.5;
            vec3 concrete50=vec3(.581,.568,.541)*(1.+.317*grain50.g+.161*grain50.b);
            concrete50*=bond26(lane50*vec2(.274,.363),.003,.0);
            float mask50=(1.-smoothstep(3.55,3.72,abs(lane50.x)))*(1.-smoothstep(8.77,8.968,abs(lane50.y)));
            result=mix(result,concrete50,mask50);
        }
        if(point.x> -127. && point.x< -119. && point.z>23. && point.z<34.){
            vec2 planter50=max(abs(point.xz-vec2(-121.728,28.658))-vec2(.99,2.955),vec2(.0));
            result*=1.-.549*exp(-dot(planter50,planter50)*8.4);
        }
    }
    vec3 sun=normalize(sun28.xyz);
    if(exterior && point.y<.84 && point.x> -47. && point.x<25. && point.z>60. && point.z<91.){
        // Project the steel beams onto the walk as the sun moves.
        vec2 grid42=point.xz+sun.xz*((3.68-point.y)/max(.18,sun.y));
        float dx42=grid42.x+(grid42.x< -10.?32.24:4.19);
        float len42=grid42.x< -10.?16.:20.;
        float dz42=abs(grid42.y-75.974);
        float bar42=abs(fract(dx42*.25+.5)-.5)*4.;
        float slat42=1.-smoothstep(.074,.161+span,bar42);
        slat42=max(slat42,1.-smoothstep(.057,.133+span,abs(dz42-1.944)));
        slat42*=1.-smoothstep(1.998,2.18,dz42);
        slat42*=1.-smoothstep(.104,.223,abs(dx42-len42*.5)-len42*.5);
        result*=mix(vec3(1.),vec3(.712,.78,.854),slat42*(1.-night)*(1.-cloud28.x));
    }
    if(exterior && point.y<1.3 && point.x> -318. && point.x< -273. && abs(point.z+58.826)<6.1){
        vec2 projected50=point.xz+sun.xz*((3.72-point.y)/max(.17,sun.y));
        float dx50=projected50.x+(projected50.x< -293.?313.1:286.76);
        float len50=projected50.x< -293.?13.17:8.78;
        float dz50=abs(projected50.y+58.826);
        float rib50=abs(fract(dx50/4.39+.5)-.5)*4.39;
        float bar50=1.-smoothstep(.067,.137+span,rib50);
        float shadow50=max(bar50,1.-smoothstep(.048,.104+span,abs(dz50-1.644)));
        shadow50*=(1.-smoothstep(1.728,1.824,dz50))*(1.-smoothstep(.024,.119,abs(dx50-len50*.5)-len50*.5));
        result*=mix(vec3(1.),vec3(.582,.663,.745),shadow50*(1.-night)*(1.-cloud28.x));
    }
    float bright=clamp(.5+dot(face,sun)*.49,.0,1.0);
    result*=mix(vec3(.75,.815,.886),vec3(1.052,1.03,.992),bright);
    float litStone=.0;
    if((kind!=12.0 && kind!=14.0) && point.y<1.49 && (side.y>.60 || kind==33.)){
        float opacity=0.;
        if(exterior){
            litStone=max(.0,land41.a*2.-1.004);
            vec2 siteUV=point.xz*vec2(3./2560.,3./1920.)+.5;
            float projected=max(0.,texture(relief57,siteUV).a*2.-1.004);
            float reference=smoothstep(.71,.985,dot(sun,normalize(vec3(.62,.74,.27))));
            float stationary=projected*mix(.23,.86,reference)*(1.-smoothstep(.18,1.22,point.y));
            float moving=0.;
            if(night<.95 && span<.37){
                vec2 delta=sun.xz/max(sun.y,.305);
                vec2 wind=vec2(.024,-.016)*era28.x*min(1.,era28.w);
                float brokenLight=0.;
                if(span<.12){
                    brokenLight=noise56(point.xz*2.42+wind)*.54+noise56(point.zx*6.91+wind*.65)*.46-.5;
                }
                vec2 branch=point.xz+delta*max(1.,3.16-point.y);
                float high=bank28(branch,1.03).g*32.;
                float nearTree=bank28(branch-delta*1.31,.67).g*32.;
                float tall=bank28(branch+delta*1.78,1.23).g*32.;
                float density=max(max(high-1.66,nearTree-1.25),tall-2.42);
                float cover=smoothstep(-.81,1.78,density+brokenLight*2.33);
                float holes=.41+.55*smoothstep(-.194,.209,brokenLight);
                float canopy=cover*holes*(era28.y==3.?.39:.92);
                moving=canopy*(1.-smoothstep(.16,.37,span));
                if(reference<.96 && era28.z==0. && span<.16)
                    moving=max(moving,(1.-reference)*shade28(point,sun)*.83);
            }
            opacity=max(stationary,moving)*(1.-.69*cloud28.x);
        }
        openness36=1.-opacity;
        result*=mix(vec3(1.0),vec3(.502,.604,.723),opacity*(1.0-.84*night));
        if((level || kind==33.) && exterior){
            float contact=land41.b*(1.-smoothstep(.16,.79,point.y));
            if(kind==33.)contact=.51*(1.-smoothstep(.0,.223,point.y));
            result*=1.-contact*vec3(.389,.343,.309);
        }
    }
    if(side.y<.6 && kind!=12.0 && kind!=33.)result*=.774+.226*smoothstep(.0,1.62,point.y);
    // Haze uses perspective depth. Map and detail lenses are orthographic.
    float air=.224*smoothstep(33.,167.,depthJade);
    if(exterior){
        float facing=abs(dot(face,sun));
        if(side.y<.67 && kind!=10. && kind!=33.){
            result*=mix(vec3(.79,.876,.99),vec3(1.105,1.049,.961),facing);
            result+=vec3(.105,.048,.007)*facing*rim28.w;
        }
        // Dormant turf and cool, dry stone in winter. No permanent snow
        // layer on every horizontal surface in a clear Kunshan scene.
        if(era28.y==3. && side.y>.7 && kind!=14. && kind!=12.)
            result*=vec3(.988,1.,1.024);
    }
    if(exterior && point.y<4.6 && point.x> -200. && point.x< -159. && point.z>110.6){
        float hall42=1.-smoothstep(18.41,19.77,abs(point.z-133.18));
        float eave42=smoothstep(15.13,16.92,abs(point.z-133.18))*hall42;
        eave42*=1.-smoothstep(19.36,20.58,abs(point.x+179.35));
        result*=mix(vec3(1.),vec3(.774,.814,.851),eave42);
        result+=vec3(.105,.065,.025)*night*eave42;
    }
    // Daylight diffuses through the opal infill only. Leave the perimeter
    // beam, intermediate battens and joints in shade.
    if(exterior && profile.x==28. && abs(point.y-19.67)<.003 && side.y>.98 &&
       point.x> -71.41 && point.x< -59.55 && point.z> -55.91 && point.z<71.77){
        result=mix(result,vec3(.866,.878,.877),.84*(1.-night));
    }
    result=mix(result,vec3(.713,.827,.905),air)*tint;
    float sunset=1.-smoothstep(.0,.12,abs(tint.g-.822));
    result+=vec3(.399,.251,.103)*litStone*(night+.36*sunset);
    if(exterior){
        result*=1.-.152*cloud28.x;
        if(soak==0. && kind>=3. && kind!=10.)soak=.84;
        if(level && soak>.02 && cloud28.z>.01 && eye28.w>.5)
            result=damp28(result,point,span,soak*cloud28.z);
        result=mist28(result,depthJade);
    }
    result=material36(result,point,face,coord,kind,span,soak*cloud28.z,openness36);
    if(kind==40.)result=mix(result,vec3(1.,.86,.623),.39+.58*night);
    if(exterior && level && night<.5){
        // A separate contact term remains legible on the dappled paving.
        float silhouette=runner28(point,sun)*(1.-cloud28.x*.89);
        result=mix(result,result*vec3(.374,.488,.647),.8*silhouette);
    }
    if(lip>.001)result=mix(result,shoreWater,lip);
    if(exterior && point.x< -318. && point.x> -337. && abs(point.z-98.33)<3.8 && point.y<2.75){
        // Local axes align the downlight pools and tread edges with the two
        // flights, including the shallow rise at each end of the crossing.
        vec2 d45=point.xz-vec2(-327.46,98.33);
        vec2 uv45=abs(vec2(dot(d45,vec2(.98188,-.18949)),dot(d45,vec2(.18949,.98188))));
        if(uv45.y<1.18 && uv45.x<8.2){
            float end45=abs(uv45.x-6.32);
            float top45=abs(uv45.x-4.256);
            float close45=min(end45,top45);
            float room45=max(.0,.958-uv45.y);
            float ground45=.148+clamp(ceil((6.32-uv45.x)/.344),0.,7.)*.154;
            float below45=max(.0,point.y-ground45-.192);
            float post45=exp(-2.48*close45*close45-3.37*room45*room45-6.42*below45);
            float lens45=abs(point.y-(end45<top45?.512:1.59));
            float lit45=1.-smoothstep(.96,1.12,max(close45/.045,lens45/.023));
            lit45*=smoothstep(.883,.893,uv45.y)*(1.-smoothstep(.911,.92,uv45.y));
            result+=vec3(1.,.675,.324)*night*(.299*post45+.878*lit45+.045);
            if(point.y<ground45+.008)
                result*=1.-.225*smoothstep(.68,1.,uv45.y);
        }
    }
    if(exterior && point.x> -85. && point.x< -46. && point.z> -56. && point.z<84.){
        if(point.y<.682 && side.y>.8 && (kind==3. || kind==5. || kind==11. || kind==4.)){
            vec2 stone47=point.xz;
            float course47=1.-smoothstep(.06,.074+span,abs(fract((point.z+.177)/3.84+.5)-.5)*3.84);
            float grain47=(hash26(floor(stone47/vec2(.76,.376)))-.5)*.067;
            float return47=1.-smoothstep(-71.35,-57.7,point.x);
            float well47=exp(-.21*abs(point.x+59.13))*smoothstep(-17.5,-17.2,point.z)*(1.-smoothstep(78.14,78.36,point.z));
            float plain47=.917+grain47-.103*course47-.08*return47-.095*well47;
            if(point.z>26.46 && point.z<38.28 && point.x< -67.42 && point.y>.633){
                float nearDoor=1.-smoothstep(.9,3.48,length(point.xz-vec2(-72.,34.9)));
                plain47-=.21*nearDoor*smoothstep(.4,.67,noise56(point.xz*2.47));
            }
            result*=mix(1.,plain47,1.-night*.82);
            result=mix(result,vec3(dot(result,vec3(.294,.581,.125))),.28*(1.-night));
        }
        if(point.y<.625 && abs(point.x+59.16)<.032 && abs(face.x)>.86){
            float crest47=smoothstep(.061,.501,point.y);
            float line47=1.-smoothstep(.0,.02+span,abs(fract(point.z/3.61+.5)-.5));
            vec3 reflected=reflect(normalize(point-eye28.xyz),vec3(1.,0.,0.));
            vec2 paving=point.xz+reflected.xz*min(8.,point.y/max(.06,-reflected.y));
            float seam=bond26(paving/vec2(.76,.376),.016,.5);
            vec3 grain=proceduralTexture56(point.zy*vec2(.11,3.14)).rgb-.5;
            float brush=sin(717.*point.y+grain.g)*.014*(1.-smoothstep(.002,.011,span));
            result=mix(vec3(.159,.164,.157),vec3(.392,.406,.402),sqrt(crest47));
            result+=vec3(.062,.056,.047)*(seam-.6+grain.r)+vec3(brush);
            result=(result+vec3(.016)*sin(point.z*2.+point.y*.52))*(1.-line47*.18)*(1.-.746*night);
        }
        if(kind==5. && point.y>1. && abs(point.x+75.2-.001584*(point.z-7.89)*(point.z-7.89))<.459 && dye.r<.68){
            result*=mix(vec3(.42,.454,.488),vec3(.64),night);
        }
    }
    // Vertical depth under window heads and a warm limestone plinth.
    // Use millimetre-scale band limiting to avoid shimmering in long views.
    if(exterior && abs(face.y)<.4 && point.y>.24 && kind==4.){
        float ground48=1.-smoothstep(.29,1.09,point.y);
        float dirt48=1.-smoothstep(.11,.55,point.y);
        result*=1.-.124*ground48-.09*dirt48;
        if(point.x< -184.8 && point.x> -319.7 && point.z> -54. && point.z<85.2){
            result*=mix(vec3(1.027,1.0,.949),vec3(1.),night);
        }
    }
    if(exterior && point.y<4.4 && point.z< -52.){
        if(point.x> -13. && point.x<16. && point.z> -107. && point.z< -91.){
            if(kind==33. || point.y<.125){
                vec2 uv53=point.xz-vec2(6.563,-98.23);
                float lamp53=min(abs(uv53.x),min(abs(uv53.x+4.683),abs(uv53.x-3.159)));
                float beam53=exp(-lamp53*lamp53/(.36+abs(uv53.y)*.37));
                beam53*=smoothstep(-5.06,-2.93,uv53.y)*(1.-smoothstep(-.08,.33,uv53.y));
                float weight53=kind==33.?contact53*(.54+.46*max(face.z,.0)):.28;
                result+=vec3(.71,.489,.257)*night*beam53*weight53;
            }
            if(point.y<.22)result+=vec3(.27,.134,.04)*night*
                (1.-smoothstep(1.59,2.16,abs(point.x-10.53)))*
                (1.-smoothstep(.0,.66,abs(point.z+93.47)));
        }
        if(abs(point.x+281.66)<4.85 && abs(point.z+72.25)<2.449 && point.y<.647){
            // Mineral crust at the resting waterline, damp below, warm at the heel.
            float line53=1.-smoothstep(.006,.038+span,abs(point.y-.448));
            result*=mix(vec3(.68,.796,.81),vec3(1.),smoothstep(.432,.46,point.y));
            result+=vec3(.061,.057,.035)*line53*fade;
        }
        if(abs(point.x+282.37)<4.75 && abs(point.z+58.826)<2.18 && point.y<.48){
            result+=vec3(.481,.27,.091)*night*exp(-5.49*abs(point.z+60.108));
        }
    }
    if(exterior && abs(point.x+112.215)<.132 && point.y>.462 && point.y<.733 &&
       min(abs(point.z-42.816),abs(point.z-55.29))<.377 && kind==5.){
        float spl53=sin(point.z*88.+point.y*13.+era28.x*3.2);
        float flow53=sin(point.y*48.+era28.x*7.56+2.7*spl53);
        vec3 film53=vec3(.408,.587,.594)+vec3(.136,.149,.142)*flow53+.071*spl53;
        result=mix(result,film53*tint,.73*fade);
    }
    if(exterior && night>.001 && point.y<1.7){
        if(abs(point.x+211.45)<1.67 && abs(point.z+76.483)<9.46){
            vec2 d53=vec2((abs(point.x+211.45)-1.39)*1.47,
                (fract((point.z+76.483)/3.869+.5)-.5)*3.869);
            result+=vec3(.427,.235,.089)*exp(-dot(d53,d53)*2.23)*night;
        }
        if(abs(point.x+156.634)<1.12 && abs(point.z+25.733)<1.21){
            float lamp53=exp(-2.5*abs(abs(point.x+156.634)-.895));
            result+=vec3(.447,.221,.071)*lamp53*night;
        }
    }
    // Fine copper cut edge. An outer blue-green half-shadow separates the
    // foreground from the usable path without a translucent sorting pass.
    result=mix(result,vec3(.092,.273,.314),edge*.79);
    result=mix(result,vec3(.986,.826,.499),smoothstep(.855,.979,edge)*.92);
    return result;
}
