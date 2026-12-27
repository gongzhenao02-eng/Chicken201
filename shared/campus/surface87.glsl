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
    // Frame shared by the runner traces, paint, numbers and hedges (oval69.py).
    vec2 p=point-vec2(315.894,-138.43);
    p=vec2(p.x-.007116*p.y,p.y+.007116*p.x)*.999949365;
    vec2 a=abs(p);
    // Resolve paint across each line. In a grazing view the long axis
    // of the projected pixel can be 50x the width on the ground. Using
    // it for both axes dissolved the lane boundaries into orange bands.
    vec2 gx=dFdx(p),gy=dFdy(p);
    float bend=max(0.,a.y-41.282);
    float r=length(vec2(p.x,bend));
    // The long straight starts well behind the south tangent. The finish
    // adjoins the north tangent. The last two lanes end at this line.
    float run=max(-41.282-p.y,p.y-70.93);
    float sprint=max(max(35.474-p.x,p.x-44.9816),run);
    // 3614, 3618. Recesses in the north end leave room for a raised bed.
    bool northApron=point.x>346. && point.x<363.92 && point.y< -193. &&
                    point.y> -213.65 && (point.x>354.03 || point.y> -209.39);
    bool seatsApron=point.x>350. && point.x<363.64 && point.y< -64.63 && point.y>= -201.24;
    float verge=r-44.22;
    if(verge>.27 && !northApron && !seatsApron)return source;
    float aa=clamp(px,.003,.177);
    // Thirteen full mowing passes on either side of midfield.
    // The turf has its own post centres. The middle of the crossbars
    // is at -189.99 and -87.53, a little off the oval axes.
    vec2 pitch=point-vec2(315.916,-138.76);
    vec2 side=abs(pitch);
    // F423–580. Keep the surveyed mowing pitch. Vary the nap of alternating
    // passes rather than baking the strong amber, low-angle light into the turf.
    float stripeAA87=clamp(.44*length(vec2(gx.y,gy.y)),.027,1.296);
    // F151/201: on the near touchline the lighter strip stops at
    // midfield. Follow the grain right across the goal line.
    float softEdge=max(.142,stripeAA87);
    float stripe=smoothstep(-softEdge,softEdge,-sin(3.14159265*13.*pitch.y/51.23));
    // F1294. A reversing nap changes brightness more than hue.
    vec3 grass=mix(vec3(.254,.367,.121),vec3(.356,.464,.149),stripe);
    vec3 eye92=normalize(eye28.xyz-vec3(point.x,0.,point.y));
    vec3 light92=normalize(sun28.xyz);
    float low92=(1.-smoothstep(.304,.561,light92.y))*(1.-cap28.w)*(1.-cloud28.x*.83);
    vec2 mat92=pitch*vec2(.41,2.17);
    float fibre92=noise56(mat92)-.5;
    float seed92=noise56(pitch*.151)-.5;
    float rough92=(noise56(mat92*4.633)-.5)*(1.-smoothstep(.075,.248,px));
    float noise92=.149*fibre92+.118*seed92+.091*rough92;
    float dir92=max(0.,dot(eye92,reflect(-light92,vec3(0.,1.,0.))));
    float sheen92=pow(dir92,8.)*(1.+noise92*1.79);
    grass*=1.+noise92;
    // The light-facing nap is lime at a grazing angle. Keep the darker
    // olive base visible from above and the warm kick near the sun.
    float crest92=(1.-smoothstep(.092,.473,eye92.y))*low92;
    grass*=mix(vec3(1.),vec3(.77,.645,.602),low92);
    grass*=mix(vec3(1.),vec3(1.018,1.296,.887),crest92);
    grass+=vec3(.012,.048,.009)*stripe*crest92;
    grass+=mix(vec3(.281,.188,.063),vec3(.243,.228,.052),crest92)*low92*sheen92*(.56+stripe*.442);
    // Very low viewpoints pick up the specular fibre ends, never the sky.
    grass+=vec3(.072,.058,.019)*low92*pow(dir92,41.)*(1.-smoothstep(.14,.34,eye92.y));
    // F127–205 and F1229–1353. Backscatter from the strand ends
    // leans to amber in the direction of the light, less so across it.
    float forward92=clamp(dot(eye92.xz,-light92.xz)/
        max(.062,length(eye92.xz)*length(light92.xz)),0.,1.);
    float band92=low92*pow(forward92,23.)*(.821+.231*stripe+.483*fibre92);
    float dusk92=smoothstep(.18,.48,-light92.x)*low92;
    grass*=mix(vec3(1.),vec3(.969,.901,.788),low92);
    grass+=vec3(.157,.065,.006)*band92*(.341+.659*sheen92);
    grass+=vec3(.043,.008,.007)*dusk92;
    grass+=vec3(.037,.022,.008)*low92*pow(forward92,8.);
    grass+=vec3(.154,.092,.027)*pow(dir92,18.)*low92*stripe;
    float seam87=abs(fract(13.*pitch.y/51.23+.5)-.5)*3.94077;
    grass*=1.-.049*(1.-smoothstep(.032,.078+aa,seam87))*(1.-smoothstep(.055,.2,px));
    // Compression in the goal mouths is confined to the infield.
    if(side.x<5.6 && side.y>45.4){
        vec2 worn87=(side-vec2(0.,50.56))/vec2(4.72,3.198);
        float pad87=1.-smoothstep(.108,1.,dot(worn87,worn87)+.23*fibres.g+.147*speck.b);
        grass=mix(grass,vec3(.416,.507,.223),pad87*.38);
    }
    float nap=0.;
    if(px<.078){
        vec2 fibre=p*vec2(55.,17.);
        fibre.x+=.74*sin(fibre.y*.64);
        nap=(noise56(fibre)-.5)*(1.-smoothstep(.013,.051,px));
    }
    grass+=vec3(.067,.079,.038)*(fibres.b+.75*speck.b)+.026*fibres.g;
    grass+=vec3(.117,.161,.064)*nap;
    // Bounds, midfield, centre circle and penalty areas on the inner turf.
    float border=max(side.x-33.264,side.y-51.23);
    vec2 groundAA=max(vec2(.004),sqrt(gx*gx+gy*gy));
    float borderAA=side.x-33.264>side.y-51.23?groundAA.x:groundAA.y;
    float paint=clamp((.052+.50*borderAA-abs(border))/borderAA,.0,min(1.,.104/borderAA));
    if(border<0.){
        vec2 end=vec2(side.x,51.23-side.y);
        float box=max(end.x-20.15,end.y-16.5);
        float smallBox=max(end.x-9.16,end.y-5.5);
        float spot=length(end-vec2(0.,11.));
        // Integrate each marking along its own normal. A lateral
        // projection and the penalty box have very different footprints
        // in F1274. Taking the lesser one leaves a dotted line.
        vec2 spotAxis=end-vec2(.0,11.);
        float spotArc=end.y>=16.5?abs(spot-9.15):1.;
        float centreArc=abs(length(pitch)-9.15);
        vec2 corner87=vec2(33.264-side.x,end.y);
        float cornerArc=abs(length(corner87)-1.);
        float line=min(abs(box),abs(smallBox));
        vec2 dir=line==abs(box)?
            (end.x-20.15>end.y-16.5?vec2(1.,0.):vec2(0.,1.)):
            (end.x-9.16>end.y-5.5?vec2(1.,0.):vec2(0.,1.));
        if(side.y<line){line=side.y;dir=vec2(.0,1.);}
        if(centreArc<line){line=centreArc;dir=pitch/max(.01,length(pitch));}
        if(spotArc<line){line=spotArc;dir=spotAxis*sign(pitch)*vec2(1.,-1.)/max(.01,spot);}
        if(cornerArc<line){
            line=cornerArc;
            dir=corner87*sign(pitch)/max(.01,length(corner87));
        }
        float markingAA=max(.003,length(vec2(dot(dir,gx),dot(dir,gy))));
        paint=max(paint,clamp((.051+.53*markingAA-line)/markingAA,.0,min(1.,.101/markingAA)));
        paint=max(paint,traceJade(min(spot,length(pitch)),.174,aa));
    }
    grass=mix(grass,vec3(.895,.904,.824),paint*.888);
    float lane=clamp(((sprint<0. ? p.x:r)-35.474)/1.18845,0.,sprint<0.?7.999:5.999);
    float grain=.057*fibres.r+.104*speck.g+.044*fibres.g;
    if(px<.032)grain+=(hash56(floor(149.*p))-.5)*.111*(1.-smoothstep(.004,.028,px));
    vec3 rubber=mix(vec3(.553,.228,.248),vec3(.574,.241,.26),mod(floor(lane),2.));
    rubber*=mix(vec3(1.),vec3(1.06,.843,.787),low92*(1.-crest92));
    rubber+=vec3(.031,.02,.017)*low92*pow(dir92,15.);
    rubber+=vec3(.077,.059,.036)*sheen92*low92;
    rubber*=mix(vec3(1.),vec3(.914,.962,1.087),dusk92);
    rubber+=vec3(.091,.044,.017)*band92*low92;
    // A slightly lighter strip follows the direction of travel. Keep it
    // periodic through the bend and exclude the apron beyond the lanes.
    float foot87=1.-smoothstep(.09,.44,abs(fract(lane)-.5));
    rubber+=vec3(.029,.018,.013)*foot87*(1.-smoothstep(.086,.37,px));
    // EPDM granules disappear smoothly before the lane paint does.
    float binder=noise56(p*vec2(5.31,6.76))-.5;
    float flecks=noise56(p*vec2(58.2,53.9))-.5;
    rubber+=grain+(.069*binder+.107*flecks*(1.-smoothstep(.009,.029,px)))
                    *(1.-smoothstep(.048,.145,px));
    float arcLine=abs(r-clamp(floor((r-35.474)/1.18845+.5),0.,6.)*1.18845-35.474);
    float straightLine=abs(p.x-clamp(floor((p.x-35.474)/1.18845+.5),0.,8.)*1.18845-35.474);
    float straight=max(straightLine,run);
    // IMG 3568, 3625–33. Dashes only in the area where the bend runs
    // across the straight. Retain the six continuous lines to the north.
    float offset=0.;
    if(p.x>34.8 && p.y>41.282 && p.y<58.4)
        offset=.098*smoothstep(.24,.29,abs(fract((p.y-41.282)*.87)-.5));
    // Approximate covered area of a narrow white stripe, also at aerial
    // angles. The previous fixed-width kernel lost entire lanes at distance.
    vec2 across92=vec2(p.x,sign(p.y)*bend)/max(.01,r);
    float projected=length(vec2(dot(gx,across92),dot(gy,across92)));
    float halfPx87=clamp(.51*projected,.002,.626);
    float lineDist87=min(arcLine+offset,straight);
    float marking=clamp((.025+halfPx87-lineDist87)/(2.*halfPx87),0.,min(1.,.025/halfPx87));
    if(sprint<.09){
        float trans=min(min(abs(p.y-56.54),abs(p.y-66.25)),abs(run));
        float relay=max(abs(mod(p.y+41.282,10.)-5.)-.026,straightLine-.129);
        float across=clamp(groundAA.y,.003,.218);
        float finish=clamp((.032+.5*across-trans)/across,0.,min(1.,.064/across));
        marking=max(marking,max(finish,.56*(1.-smoothstep(-aa,aa,relay))));
        float yellow=max(abs(p.y-14.66)-.033,.273-straightLine);
        if(p.y>14.66)yellow=min(yellow,max(abs(p.x-36.0682)-.038,abs(fract(p.y)-.5)-.144));
        // F2678, F2713. Leave fw61Start's two sets of numerals exposed.
        // A short transverse stroke on the approach side brackets each number.
        float top87=max(abs(p.y+40.347)-.019,.278-straightLine);
        marking=max(marking,1.-smoothstep(-aa,aa,top87));
        // F2740, F2766. The dashed yellow guide lies between the third
        // and fourth white boundaries from the turf. Keep it separate from
        // the existing lane-one guide near the opposite end of the straight.
        if(p.y> -31.71 && p.y< -5.706 && p.x>37.89 && p.x<39.026){
            // The guide terminates at the pair of short angled
            // marks before the home straight (F1334, 1344, 1351).
            vec2 guide87=vec2(p.x-38.445125,p.y+31.71);
            float dash87=max(abs(guide87.x)-.026,abs(fract(guide87.y/.615)-.5)-.168);
            float stripes92=abs(abs(guide87.y-25.892-.546*guide87.x)-.061)-.018;
            dash87=min(dash87,max(abs(guide87.x-.314)-.094,stripes92));
            float mark87=abs(mod(guide87.y+4.5,10.)-5.);
            float triangle87=max(abs(guide87.x-.197)-.097,mark87-.84*(.296-guide87.x));
            yellow=min(yellow,min(dash87,triangle87));
        }
        float chip92=hash56(floor(p*vec2(43.,49.)));
        float tint=.375+.327*noise56(floor(11.7*p));
        tint*=mix(.91,.274+1.124*chip92,1.-smoothstep(.018,.086,px));
        rubber=mix(rubber,vec3(.926,.723,.347),tint*(1.-smoothstep(-aa,aa,yellow)));
    }
    // The grass ends at the football pitch and its narrow runoff, including
    // the two red crescents inside the bends. Leave the tips grass-coloured
    // until they meet the innermost lane, without a rectangular white slab.
    float football=max(r-34.889,side.y-53.548);
    float wedge=1.;
    if(p.y< -58.12 && p.x>3.88 && p.x<27.619 && p.y> -72.58){
        float rise=-p.y-58.41;
        float left=4.145+.024*rise*rise;
        wedge=max(max(-rise,left-p.x),max(.584*p.x+.812*rise-15.74,r-33.83));
        marking=max(marking,traceJade(wedge,.028,aa));
    }
    vec3 base=vec3(.531,.217,.228)+grain+.029*low92*sheen92;
    rubber=mix(rubber*vec3(.812,.814,.84),base,smoothstep(42.51,42.68,r)*smoothstep(-aa,aa,sprint));
    // Beyond the lane paint the same plain rubber covers the whole
    // crescent. No negative lane repeats or chequered starting carpet.
    rubber=mix(base,rubber,smoothstep(35.24-aa,35.33+aa,r));
    vec3 result=mix(grass,rubber,smoothstep(-aa,aa,min(football,wedge)));
    // F1233, F1238: two short white runs north of the safety net.
    if(point.y< -193. && point.y> -197. && point.x>316.){
        float run92=max(abs(point.x-327.21)-11.53,abs(abs(point.y+195.256)-.541)-.031);
        marking=max(marking,1.-smoothstep(-aa,aa,run92));
    }
    // The damp rubber crescent beyond the grass tip, 3623. Keep it
    // flush with the lanes. It fades with surface moisture.
    if(cloud28.z>.018 && p.y< -70.1 && p.x> -9. && p.x<10. && r<35.31){
        vec2 q=(p-vec2(.72,-72.918))/vec2(6.97,1.27);
        float edge=length(q)+.068*sin(3.74*p.x+1.19*p.y)+.109*speck.g+.049*fibres.r;
        float damp=(1.-smoothstep(.878-aa,1.039+aa,edge))*cloud28.z;
        vec3 sheen=mix(result*.48,cap28.rgb,.14*(1.-smoothstep(.721,.97,edge)));
        result=mix(result,sheen,damp);
    }
    // The worn binder carries a faint red/pink tint. Area coverage
    // protects oblique lane lines, retaining the thin mark at the end.
    float ink=.81+.074*noise92-.037*foot87;
    result=mix(result,vec3(.906,.871,.876)+grain*.65,marking*ink);
    // 3564–68. Individual drain slots follow arc length on the bends and
    // run parallel to the hedge on the straight. No raised collision seam.
    float arc=41.282+r*atan(bend,max(a.x,.01));
    float along=bend>0.?arc:a.y;
    float slot=1.-smoothstep(.103,.121+aa,abs(mod(along,.497)-.2485));
    float inner=traceJade(r-35.31,.018,min(.064,2.*halfPx87));
    float outer=traceJade(verge+.195,.021,aa);
    if(p.x>33.77 && p.y> -62.72 && p.y<73.84){
        outer=traceJade(point.x-363.234,.025,aa);
        if(p.y>41.282 && p.x>35.232)inner=0.;
    }
    result=mix(result,vec3(.196,.116,.119),.504*max(inner,outer)*slot*(1.-smoothstep(.036,.095,px)));
    if(northApron && verge>-.08){
        float edge=max(abs(p.y+62.58)-.026,abs(p.x-40.6)-6.68);
        return mix(base,vec3(.91,.89,.84),1.-smoothstep(-aa,aa,edge));
    }
    return seatsApron?result:mix(result,source,smoothstep(-aa,aa,verge));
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
    float quarry=(id-.5)*.079+.045*(hash26(block*.141)-.5);
    // Maintain block-scale colour after individual aggregate is subpixel.
    float bedTone=(noise56(metres*.689)-.5)*.046*(1.-smoothstep(.28,.69,span));
    // Adjacent flags are sawn from the same stone. Limit tile-to-tile
    // hue shifts and retain the individual grain, wear and joint depth.
    vec3 c=albedo+vec3(.009,.004,-.005)*(id-.5)*veil;
    float cool=1.-smoothstep(.015,.42,id);
    c*=mix(vec3(1.019,1.003,.984),vec3(.959,.969,.971),cool*veil);
    return c*(1.+bedTone+grit+veil*(quarry-.56*max(lip.x,lip.y)+.129*max(rim.x,rim.y)-.067*wear));
}

// F986–1046. The corners and curved gaps are projected onto the lawn,
// using both paths to constrain scale. East-facing point near x=19.8 m.
vec3 cutLawn87(vec3 turf,vec2 world87,float width87,float seed87,float grain87){
    vec2 a=world87.yx-vec2(7.12,11.88);
    a.x=abs(a.x);
    if(a.x>11.2 || abs(a.y)>8.9)return turf;
    float w=clamp(width87*.63,.027,.31);
    float border=max(-a.y-7.94,(a.x*1.509+a.y-7.94)*.552);
    float curve=3.35*sqrt(max(0.,a.x-.15))+.085*a.x-7.94;
    float gap=max(.269-abs(a.y-curve)*.78,.261-a.x-1.64*max(a.y+7.21,0.));
    float d=max(border,gap)+.058*(grain87-.5);
    float inside87=1.-smoothstep(-w,w,d);
    float rim87=1.-smoothstep(.074,.148+w,abs(d));
    float cut87=.053+.333*grain87+.246*seed87+.282*noise56(world87*2.4)+.194*noise56(world87*.67);
    vec3 sunBleach=mix(vec3(.245,.289,.141),vec3(.584,.539,.36),cut87);
    float dry=.213*noise56(world87*6.97)*(1.-smoothstep(.047,.194,width87));
    float fleck92=.086*(noise56(world87*3.341)-.5)+.058*(noise56(world87*9.68)-.5);
    vec3 stubble=mix(turf,sunBleach,.653+.158*grain87)*(.964+dry+fleck92);
    return mix(turf,stubble,inside87)*(1.-.246*rim87);
}

// F928-985. Irregular split granite on both sides of the axis, in
// metres. A joint borders the two nearest blocks. Fade its coverage with
// the pixel footprint, keeping the separate header course at the grass.
vec3 groveSetts92(vec2 p,float span){
    float haze92=noise56(p*.56)-.5;
    vec3 mean92=vec3(.384,.382,.384)*(1.+.126*haze92);
    if(span>.234)return mean92;
    float rough=noise56(p*13.63)-.5;
    vec2 cells=mat2(.818,.575,-.575,.818)*p*vec2(3.87,4.847)+rough*.051;
    vec2 cell=floor(cells);
    float first=9.;
    float next92=9.;
    vec2 tile=cell;
    vec2 bevel=vec2(1.);
    for(int j=0;j<9;j++){
        vec2 offset=vec2(j%3,j/3)-1.;
        vec2 key=cell+offset;
        vec2 jitter=vec2(hash26(key+vec2(17.,33.)),hash26(key.yx-vec2(3.56,8.27)))-.5;
        vec2 delta=fract(cells)-offset-.5-.79*jitter;
        float r=dot(delta,delta)+.137*max(abs(delta.x),abs(delta.y));
        if(r<first){
            next92=first;
            first=r;
            tile=key;
            bevel=delta;
        }else next92=min(next92,r);
    }
    float aa=clamp(span*3.37,.002,.351);
    float d=next92-first;
    float grout=1.-smoothstep(.028,.116+aa,d);
    float lip=1.-smoothstep(.011,.137+aa*.49,abs(d-.141));
    float seed=hash26(tile*vec2(4.196,2.732));
    float tint=hash26(tile-2.23)-.5;
    float chips=(hash26(floor(211.*p))-.5)*(1.-smoothstep(.008,.039,span));
    float worn=.911+seed*.41+.047*rough+.125*chips+.087*tint;
    float face=dot(bevel,vec2(.713,-.695));
    vec3 stone=mean92*(worn+lip*.098*face)*vec3(1.+.093*tint,1.,1.-.095*tint);
    float contrast=mix(.589,.347,smoothstep(.014,.109,span));
    vec3 joint=mix(stone,vec3(.142,.138,.142),contrast*grout);
    return mix(joint,mean92,smoothstep(.069,.234,span));
}
vec3 quadWalk92(vec3 p,float span,vec3 dye){
    if(p.x< -36.35 || p.x>34.21 || p.y>.069 || p.z< -52.8 || p.z>65.4)return dye;
    bool south=p.z>29.43;
    bool north=p.z< -15.246;
    if(p.x>12.62 && (south || north)){
        vec2 size92=north?vec2(16.93,34.85):vec2(19.12,34.52);
        vec2 local=p.xz-(north?vec2(13.52,-51.64):vec2(13.38,30.25));
        vec2 edge92=min(local,size92-local);
        float lip=min(edge92.x,edge92.y);
        if(lip>-.013){
            // Keep the real square mulch wells and the circular drain
            // covers. The centre strip is made of large sawn blocks.
            if((north && (abs(p.y-.041)<.001 || abs(p.y-.054)<.00067)) ||
               (south && (abs(p.y-.054)<.00047 || abs(p.y-.061)<.0007))){
                if(abs(p.y-.041)<.001 || (south && abs(p.y-.054)<.00047)){
                    return vec3(.236,.201,.166)*(.871+.232*noise56(p.xz*25.3));
                }
                return dye*.789;
            }
            if(lip<.24)return vec3(.71,.701,.684)*bond26(p.xz*1.188,.008,.0);
            float strip=abs(p.x-(north?21.315:22.05));
            if(strip<.664 && edge92.y>3.849){
                vec3 flag=vec3(.542,.537,.536);
                return flag*bond26(vec2(strip*.872,p.z*1.263),.006,0.);
            }
            return groveSetts92(p.xz,span);
        }
        if(north && p.z>= -52.071 && p.x<13.54)return vec3(.747,.745,.714)*bond26(p.xz,.011,.0);
        if(south && p.x<13.148)return dye;
    }
    // F797/816 and F986/1016/1046. The lawns share a straight
    // western edge and there is a continuous forecourt beyond the paths.
    if(p.x< -29.174){
        vec2 uv=p.xz+vec2(29.174,52.071);
        vec3 chips=field56(p.xz*.33)-.5;
        return paver41(uv,vec2(.987,.4935),vec3(.667,.661,.648),p.xz,span,chips,.5);
    }
    bool rail=(p.z> -15.246 && p.z< -9.449) || (p.z>23.651 && p.z<29.49);
    bool crosswalk=p.x>=28.716 && p.z>=-15.246 && p.z<=29.49;
    if(rail || crosswalk){
        vec2 q=crosswalk?p.zx:p.xz;
        vec3 slate=vec3(.467,.464,.473)*(.966+.051*noise56(p.xz*.768));
        float joints=mix(bond26(q*vec2(1.579,3.158),.0047,.5),.986,smoothstep(.041,.183,span));
        return slate*joints*(.976+.041*hash26(floor(q*vec2(1.579,3.158))));
    }
    return dye;
}

// F778: two dark ribbons between the planted margins and the lawn.
bool avenue92(vec3 p){
    return p.x>=33.18 && p.x<=121.72 && abs(p.y-.051)<.004 &&
        ((p.z>=14.198&&p.z<=20.202)||(p.z>=-5.203&&p.z<=.904));
}
// F035, 353, 1431. Restore the thin verge next to the grey
// diagonal and the far edge of the stand. The coarse site mask
// has a break under the former bench and a scalloped road margin.
float groveEdge92(vec2 q,float span,float lawn){
    if(q.x<80. || q.x>129. || q.y<115. || q.y>151.)return lawn;
    float aa=clamp(span*.48,.012,.213);
    float brim=abs(dot(q-vec2(107.707,125.232),vec2(-.676,.7369)));
    float lateral=smoothstep(102.,106.,q.x)*(1.-smoothstep(123.,126.,q.x));
    lawn=mix(lawn,smoothstep(1.32-aa,1.32+aa,brim),lateral*(1.-smoothstep(2.77,3.91,brim)));
    float verge=smoothstep(140.,143.,q.y)*(1.-smoothstep(148.8,150.32,q.y))*
                smoothstep(80.,88.,q.x)*(1.-smoothstep(122.,126.,q.x));
    return mix(lawn,1.-smoothstep(145.63-aa,145.63+aa,q.y),verge);
}
vec3 groveStone92(vec2 q,vec3 colour){
    if(q.x<68. || q.x>139. || q.y<88. || q.y>155.)return colour;
    float brim=abs(dot(q-vec2(107.707,125.232),vec2(-.676,.7369)));
    float inside=smoothstep(68.,78.,q.x)*smoothstep(88.,104.,q.y);
    float diagonal=(1.-smoothstep(1.53,2.89,brim))*(1.-smoothstep(128.4,130.6,q.x));
    float edge=smoothstep(125.4,129.,q.x)*(1.-smoothstep(134.,139.,q.x));
    float apron=smoothstep(143.,146.1,q.y)*(1.-smoothstep(151.4,155.,q.y));
    vec3 grey=mix(vec3(.921,.935,.953),vec3(.785,.704,.726),max(apron,edge));
    return colour*mix(vec3(1.),mix(grey,vec3(.553,.581,.63),diagonal),inside);
}
vec3 path92(vec2 p,float span){
    float near92=1.-smoothstep(.017,.089,span);
    float fine92=near92>.002?noise56(p*168.)-.5:0.;
    float worn92=noise56(p*1.671)-.5;
    return vec3(.377,.361,.371)*(.984+.058*worn92+.181*near92*fine92);
}
// The large formal lawns have a shorter and finer sward than the banks.
// Variation in cut direction is kept below the contrast of the actual paths.
vec3 turf92(vec2 q,float span,vec3 grain){
    float drift=noise56(q*.069+vec2(1.128,-5.39));
    float patchiness=noise56(q*.476+.514*drift);
    float green=.584*drift+.416*patchiness;
    bool academic=q.x> -36.5 && q.x<29.53 && q.y> -51.7 && q.y<64.4;
    bool entrance=q.x>134.7 && q.x<197.4 && q.y>31. && q.y<147.3;
    float cut=sin(1.378*(academic?q.y:q.x)+.277*drift);
    vec3 grass=mix(vec3(.232,.373,.143),vec3(.361,.486,.196),green);
    if(academic||entrance)grass=mix(vec3(.263,.399,.122),vec3(.366,.499,.167),green);
    // Mower scatter and slower, irregular colour changes on open grass.
    float sward=noise56(q*vec2(.239,.472)+drift)-.5;
    grass*=.984+cut*(academic?.016:.028)+.091*grain.g+.059*grain.b;
    grass+=vec3(.068,.057,.016)*sward*(1.-smoothstep(.45,1.6,span));
    if(span<.274){
        float tufts=(noise56(q*3.627+green*.92)-.5)*(1.-smoothstep(.083,.274,span));
        float blades=(noise56(q*vec2(31.7,17.3)+.44*patchiness)-.5)*(1.-smoothstep(.014,.07,span));
        float nap=(hash26(floor(q*vec2(69.,27.)))-.5)*(1.-smoothstep(.013,.036,span));
        grass+=vec3(.102,.126,.081)*((academic?.86:.99)*tufts+1.55*blades+.894*nap);
    }
    if(academic)grass=cutLawn87(grass,q,span,drift,patchiness);
    if(era28.y==0.)grass*=vec3(.946,1.132,1.12);
    if(era28.y==2.)grass*=vec3(1.092,1.022,.926);
    if(era28.y==3.)grass=mix(grass,vec3(.466,.413,.263),.433+.244*green);
    return grass;
}
vec3 meadow57(vec2 p, float span, vec3 localGrain, float contact){
    float patchiness=noise56(p*.72);
    vec3 meadow=turf92(p,span,localGrain);
    return mix(meadow,vec3(.315,.264,.187)*(.85+.27*patchiness),.67*contact);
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
    }else if(p.x>271.076 && p.x<294.04 && p.y> -14.51 && p.y< -3.131){
        // 0313–0317. A single granite field continuing to the entry mat.
        uv=p-vec2(281.514,-9.994);
        pitch=vec2(.95);
        stagger=0.;
        slab=vec3(.743,.735,.707);
    }else if(p.x>=121.58 && p.x<203.49 && (p.x<136.51 || p.x>195.68) && abs(p.y-51.88)<3.6){
        // 021 -> 034. Eight courses across, opposed triangles with
        // vertices on actual paving joints, including the two aprons.
        uv=p-vec2(123.61,51.88);
        pitch=vec2(.9);
        stagger=0.;
        float diag79=abs(mod(uv.x+3.6,7.2)-3.6)-abs(uv.y);
        float rhomb79=1.-smoothstep(-aa,aa,diag79);
        slab=mix(vec3(.739,.719,.673),vec3(.524,.531,.523),rhomb79);
        strip=.184*smoothstep(3.511,3.56,abs(uv.y));
    }else if(p.x>=120.78 && p.x<129.78 && p.y> -10.52 && p.y<5.4 &&
             (p.x>=121.70 || p.y<.84)){
        // 074, south approach to the CCT bridge. Both opposed stone
        // inlays meet on a full joint, in phase with the eastern plaza.
        uv=p-vec2(167.20,7.2);
        pitch=vec2(.9);
        stagger=0.;
        vec2 delta=abs(p-vec2(124.38,-2.7));
        float cut=max(delta.y-delta.x,delta.x-3.6);
        float triangles=1.-smoothstep(-aa,aa,cut);
        slab=mix(vec3(.674,.679,.688),vec3(.508,.525,.564),triangles);
        slab=mix(slab,vec3(.711,.706,.689),smoothstep(3.6,5.4,max(delta.x,delta.y)));
    }else if(p.x>=122.04 && p.x<208.83 && p.y> -10.52 && p.y<33.14 &&
             (p.y<14.2 || (p.x>129.93 && p.x<201.98))){
        // D07 / 0684. Each diagonal ends on a joint in the same slab grid.
        // 0.9 m is an estimate from the threshold, not a measured size.
        uv=p-vec2(167.20,7.2);
        pitch=vec2(.9);
        stagger=0.;
        slab=vec3(.711,.706,.689);
        vec2 dist=abs(mod(uv+7.2,14.4)-7.2);
        vec2 joint=abs(mod(uv,14.4)-7.2);
        float motif=1.-smoothstep(3.6-aa,3.6+aa,dist.x+dist.y);
        float pair=1.-smoothstep(3.6-aa,3.6+aa,joint.x+joint.y);
        float base=1.-smoothstep(7.2-aa,7.2+aa,dist.x+dist.y);
        strip=.35*motif+.31*pair+.126*base;
        if(p.y< -2.7 || p.y>31.14)strip=0.;
    }else if(p.x>=208.82 && p.x<386.966 && p.y>=.604 && p.y<12.185){
        // The single lawn crossing meets the western edge of the forecourt.
        if((p.x>219.61 && p.x<270.991) || (p.x>275.122 && p.x<365.677)){
            vec3 seed=proceduralTexture56(p*.47).rgb-.5;
            vec3 turf=meadow57(p,span,seed,0.);
            float straw=smoothstep(.37,.81,noise56(p*.39)+.18*seed.x);
            vec3 short69=mix(vec3(.235,.311,.126),vec3(.368,.423,.192),straw);
            short69*=1.+.16*seed.g+.098*seed.r;
            return mix(turf,short69,era28.y==3.?.896:.432);
        }
        uv=p-vec2(271.076,.604);
        pitch=vec2(.784,.576);
        slab=p.x>365.677?vec3(.562,.576,.589):vec3(.411,.427,.443);
    }else if(p.x>=201.98 && p.x<386.966 && p.y>=12.185 && p.y<24.4){
        // 3662–64: the matching verge is beyond the second path.
        // Entrance 61 interrupts the planting on its own axis.
        if(p.y>15.982 && ((p.x>275.246&&p.x<317.883)||(p.x>322.293&&p.x<362.632))){
            vec3 tileSeed=proceduralTexture56(p*.61).rgb-.5;
            vec3 green=mix(vec3(.243,.282,.136),vec3(.347,.379,.151),noise56(p*.91));
            return green*(1.+.271*tileSeed.r+.224*tileSeed.b);
        }
        uv=p-vec2(201.98,15.);
        pitch=vec2(.8,.8);
        stagger=0.;
        slab=vec3(.602,.613,.612);
    }else if(p.x>208.82 && p.x<386.963 && p.y> -3.978 && p.y<.604){
        uv=p.yx-vec2(-3.978,0.);
        pitch=vec2(.763,.547);
        slab=vec3(.405,.419,.439);
        strip=.18*(1.-smoothstep(.049,.049+aa,abs(uv.x-.102)));
    }else if(p.x>=211.91 && p.x<225. && p.y< -3.944 && p.y>= -54.356){
        // The outer corner of the bed is round, the stone grid is square.
        uv=p-vec2(216.631,-53.97);
        pitch=vec2(.579);
        stagger=0.;
        slab=vec3(.566,.593,.603);
        vec2 q=max(vec2(221.016-p.x,-49.586-p.y),vec2(0.));
        if(length(q)<4.385 && (p.y< -23.508 || p.y> -19.031))return original;
        if(p.y> -23.508 && p.y< -19.031 && p.x>216.631){
            slab=vec3(.763,.752,.703);
            pitch=vec2(.768,.562);
        }
    }else if(p.x>380.291 && p.x<386.944 && p.y< -3.957 && p.y> -45.596){
        bool access=p.y> -22.053 && p.y< -18.085;
        if(!access && (p.x<383.227 || p.x>384.679))return original;
        uv=p-vec2(383.227,-22.053);
        pitch=vec2(.238,.417);
        stagger=.5;
        slab=vec3(.481,.503,.507);
        if(access){
            pitch=vec2(.633,.458);stagger=0.;
            slab=vec3(.714,.71,.688);
        }
    }else if(p.x>224.77 && p.x<381.65 && p.y> -11.313 && p.y< -3.978){
        if(p.x<271.076 || p.x>294.04)return original;
        uv=p-vec2(281.514,-9.994);
        pitch=vec2(.95);
        stagger=0.;
        slab=vec3(.773,.757,.72);
    }else if(p.x>210.7 && p.x<278.39 && abs(p.y+55.6)<2.19){
        uv=p.yx;
        pitch=vec2(.588,.388);
        slab=vec3(.609,.625,.616);
    }else if(p.x>267.46 && p.x<270.4 && p.y< -78. && p.y> -222.){
        pitch=vec2(.497,.247);
        slab=vec3(.641,.65,.612);
    }else if((abs(p.x-101.)<12.03 && abs(p.y+176.8)<5.5) ||
             (abs(p.x-96.)<12.03 && abs(p.y+97.8)<5.5) ||
             (abs(p.x-199.5)<12.03 && abs(p.y+105.)<5.5)){
        // 3842, 3900–13. Three pale courses and a single slate band.
        float centre=p.x<148.?(p.y< -143.?101.:96.):199.5;
        uv=p.yx-vec2(0.,centre);
        pitch=vec2(.998,.748);
        stagger=0.;
        float border=abs(fract(uv.y/3.)-.875)*3.;
        strip=1.-smoothstep(.359,.363+aa,border);
        slab=vec3(.786,.774,.727);
    }else if(abs(p.x-148.)<1.735 && (p.y< -189.64 || p.y> -128.49) && p.y< -58. && p.y> -226.6){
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
    if(p.x>=122.04 && p.x<382. && p.y> -5. && p.y<34. && !(p.x>271.076 && p.x<294.04 && p.y< -3.978)){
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

// Project the fine winter silhouette onto the return and the kerb.
// All three receiving surfaces share the same world-space tree plane.
float westShade69(vec3 p, vec3 sun, float span){
    float t=(p.z+24.427)/(abs(sun.z)<.031?.031:-sun.z);
    if(abs(sun.z)<.031 || t<0. || t>13.)return 0.;
    vec2 q=p.xy+t*sun.xy;
    if(q.x< -326.6 || q.x> -279. || q.y<0. || q.y>5.9)return 0.;
    float i=clamp(floor((q.x+325.83)/4.203),0.,10.);
    float stem=i<.5?-323.719:(i<1.5?-320.126:(i<2.5?-315.717:(i<3.5?-311.495:
               (i<4.5?-307.26:(i<5.5?-302.597:(i<6.5?-298.494:(i<7.5?-294.352:
               (i<8.5?-290.189:(i<9.5?-285.856:-281.935)))))))));
    float x=q.x-stem;
    float h=q.y/(.94+.118*cos(1.966*i));
    float aa=clamp(span+.012+.011*t,.015,.16);
    float trunk=1.-smoothstep(.082,.12+aa,abs(x-.024*h));
    float twig=trunk*(1.-smoothstep(.957,1.19,h));
    float v=h-1.14;
    if(v>=-.02 && v<4.23){
        float arc=abs(x-.115*sin(i*1.17+v))-.396*v;
        float side=abs(arc)-.156*max(v-.731,.0);
        float tip=abs(side)-.262*max(v-1.513,.0);
        twig=max(twig,(1.-smoothstep(.018,.054+aa,abs(arc)))*(1.-smoothstep(1.5,2.89,v)));
        twig=max(twig,(1.-smoothstep(.008,.027+aa,abs(side)))*.79);
        twig=max(twig,(1.-smoothstep(.0,.015+aa,abs(tip)))*.63);
        twig*=1.-smoothstep(2.817,4.23,v);
    }
    return twig*(1.-smoothstep(9.,13.,t));
}
// Thin coated vision glass. The low resolution field is georeferenced to
// the same campus as the path system. Sampling in the reflected direction
// keeps the tree line and the building opposite attached to the world.
vec3 outlook92(vec3 p, vec3 r, float rough){
    float night=cap28.w;
    float sunlit=(1.-night)*(1.-.89*cloud28.x);
    float alt=clamp(r.y,0.,1.);
    vec3 low=mix(rim28.rgb,vec3(.757,.815,.844),.38*sunlit);
    vec3 high=mix(cap28.rgb,vec3(.083,.239,.465),.714*sunlit);
    vec3 sky=mix(low,high,1.-exp(-5.6*alt));
    vec3 soil=mix(vec3(.239,.292,.203),vec3(.463,.487,.484),smoothstep(-.825,-.03,r.y));
    vec3 reflected=mix(soil*(1.-.81*night),sky,smoothstep(-.051,.073,r.y));
    float covered=0.;
    if(era28.z==0. && r.y<.915 && depthJade<184.){
        float lo=3.2;
        // Dynamic counts keep the D3D compiler from expanding the loop.
        for(int j=0;j<probeCounts28.w;j++){
            float t=float(j);
            float travel=lo+t*(2.9+t*2.78);
            vec3 q=p+travel*r;
            vec3 site=bank28(q.xz,.12+rough+.173*t);
            float soft=.235+travel*(.011+.007*rough);
            float base=max(.44,q.y);
            float slab=site.r*32.;
            float block=smoothstep(-soft,soft,slab-base);
            float tree=smoothstep(-soft,soft,site.g*32.-base)*smoothstep(-.35,1.13,q.y);
            float ground=1.-smoothstep(-soft,soft,q.y);
            float hit=(1.-covered)*max(ground,max(tree,block));
            if(hit>.006){
                float storey=abs(fract(.243*q.y+.127)-.5);
                float bay=abs(fract((q.x+q.z)*.516)-.5);
                float exposed=.69+.31*clamp(q.y*.055+.1,0.,1.);
                float wall=max(smoothstep(.213,.37,storey),smoothstep(.369,.451,bay)*.59);
                vec3 building=mix(vec3(.19,.268,.314),vec3(.711,.717,.693),wall)*exposed;
                float crown=.5+.5*noise56(q.xz*1.32+q.y*.529);
                vec3 leaf=mix(vec3(.115,.185,.096),vec3(.389,.478,.198),crown*crown);
                if(era28.y==2.)leaf*=vec3(1.38,.91,.79);
                if(era28.y==3.)leaf=vec3(.186,.193,.182)+.177*crown;
                vec3 street=mix(vec3(.527,.543,.523),vec3(.22,.334,.166),
                                smoothstep(.28,.7,textureLod(site57,q.xz*vec2(2.5/2048.,2.5/1536.)+.5,1.18).r));
                vec3 reflectedSite=mix(mix(building,leaf,tree),mix(street,vec3(.228,.337,.374),site.b),ground);
                reflected=mix(reflected,reflectedSite*(1.-.768*night),.875*hit);
                covered+=hit;
            }
            if(covered>.991 || q.y>33.)break;
        }
    }
    float sunRay=clamp(dot(r,normalize(sun28.xyz)),0.,1.);
    vec3 sunColor=mix(vec3(1.,.967,.881),vec3(1.,.738,.419),rim28.w);
    reflected+=sunColor*sunlit*(.16*pow(sunRay,14.)+1.42*pow(sunRay,428.))*(1.-covered*.87);
    return reflected;
}

// F893–927. Project the upper and lower edges of each swept blade
// (envelope.sunshade). A grazing ray sees more aluminium and less sky.
// Share the aperture with daylight projected on the atrium backing.
float abOpening92(vec3 hit,vec2 slope,float aa){
    vec2 through=slope*.74;
    float q=abs(hit.z+.5*through.y-7.89);
    float wave=sin(q*.049724);
    float x0=-68.362-3.8145*cos(q*.024862)+.8176*wave*wave*wave;
    float w=-62.48-x0;
    float parts=q>43.95?4.:(q>30.04?5.:(q>14.044?6.:7.));
    // In the centre bays the blades splay towards the wall. Use
    // their inclined side faces to determine the visible sky gap.
    float adjust=parts>4.?(.368/(parts-2.)):0.;
    float lean=min(.684,.083+.094*max(.0,-62.48-hit.x));
    float rel=through.x-lean;
    float pitch=w/parts+adjust;
    float dx=-62.48-hit.x;
    float slot=clamp(floor((dx+adjust-.5*rel)/pitch+.5),1.,parts-1.);
    float rib=abs(dx-.5*rel+adjust-pitch*slot);
    float side=min(min(dx-max(.0,through.x),w-dx+min(.0,through.x-.867)),rib-.264-.5*abs(rel));
    float endWall=min(min(q,abs(q-14.044)),min(abs(q-30.04),abs(q-43.95)));
    float crossbar=min(endWall-1.107,57.493-q)-.5*abs(through.y);
    return smoothstep(-aa,.83*aa,min(side,crossbar));
}

vec3 clerestory92(vec3 env,vec3 p,vec3 ray,float span){
    if(ray.y<=.045 || ray.x<=0. || p.y>19.8 || depthJade>105.)return env;
    vec3 hit=p+ray*((19.8-p.y)/ray.y);
    float u=clamp((hit.x+68.82)/9.66,0.,1.);
    hit+=ray*(1.35*u*u/ray.y);
    if(hit.x> -59.16 || abs(hit.z-7.89)>64.17)return env;
    float aa=clamp(span*2.33,.121,.54);
    float slot=abOpening92(hit,ray.xz/ray.y,aa);
    float openSky=1.-.194*cloud28.x;
    float recess=smoothstep(-72.7,-68.7,hit.x);
    vec3 white=vec3(.768,.877,.821)*mix(.571,1.065,recess)*(1.-cap28.w*.833)*openSky;
    vec3 blue=mix(rim28.rgb,vec3(.11,.228,.336)*(1.-cap28.w),smoothstep(.0,.65,ray.y));
    float gain=(.876-.216*smoothstep(4.,13.,p.y))*(1.-smoothstep(62.,105.,depthJade));
    return mix(env,mix(white,blue,slot),gain);
}

// The backing of the glazed atrium stands roughly 6.4 m behind the
// bowed wall. Follow the changing solar direction as it passes through
// the roof, then the glass head and frame. This also works at eye level.
float abDaylight92(vec3 p,vec3 v,vec3 n,vec3 sun,float span){
    if(sun.x<.081 || sun.y<.16 || v.y<=.012 || p.y>=8.12 || depthJade>68.)return 0.;
    vec3 back=p+v*(6.38/max(.17,-dot(n,v)));
    if(back.y<5.4 || back.y>10.2 || abs(back.z-7.89)>60.52)return 0.;
    vec3 roof=back+sun*((19.8-back.y)/sun.y);
    if(roof.x< -72.52 || roof.x> -62.39 || abs(roof.z-7.89)>57.8)return 0.;
    float u=clamp((roof.x+68.82)/9.66,0.,1.);
    roof+=sun*(1.35*u*u/sun.y);
    float open92=abOpening92(roof,sun.xz/sun.y,clamp(.073+span*3.15,.074,.47));
    float gap=min(10.2-back.y,back.y-5.4);
    vec3 crossing=back+sun*(6.38/max(.21,dot(n,sun)));
    float column=abs(fract((crossing.z-7.89)/1.661+.5)-.5);
    float wide=clamp(.044+span,.04,.116);
    float through=smoothstep(.061-wide,.061+wide,column);
    float joint=min(abs(crossing.y-15.62),abs(crossing.y-13.));
    through*=smoothstep(.14,.32,joint);
    open92*=.065+.935*through;
    float pillar=abs(fract((back.z-7.89)/4.983+.5)-.5);
    return open92*smoothstep(.0,.297,gap)*(.69+.31*smoothstep(.014,.053,pillar))*
           smoothstep(.04,.33,v.y)*(1.-smoothstep(37.,68.,depthJade));
}

// F1088–1106. Follow the coping right out to the driveway edges.
// One staggered joint grid across the entire forecourt and verge.
// Ground mask texels span 40 cm. Keep the last green texel underneath
// the raised coping of the round bed at the south entrance of IB (F1095).
float ibLawn92(vec3 p,float lawn){
    vec2 q=(p.xz-vec2(-149.18,189.15))/vec2(6.28,6.38);
    float r=dot(q,q);
    return (r>1.93 || r<.785)?lawn:0.;
}

vec3 ibApron92(vec3 land,vec3 p,float road,float grain){
    if(p.x< -176.||p.x> -122.||p.z<157.1||p.z>205.7)return land;
    vec2 ix=p.xz*vec2(1.584,2.61);
    ix.x+=.5*mod(floor(ix.y),2.);
    float weather=.951+.245*(hash26(floor(ix))-.5)+.181*grain;
    float seams=seam26(ix,.015);
    vec3 slab=vec3(.529,.565,.634)*weather*(1.-.253*seams);
    float reach=smoothstep(157.1,163.1,p.z)*(1.-smoothstep(197.3,205.7,p.z));
    reach*=smoothstep(-176.,-165.,p.x)*(1.-smoothstep(-136.,-122.,p.x));
    return mix(land,slab,.911*reach*(1.-road));
}

// The perforated section follows the curved upper panes. Integrate the
// staggered pattern into its mean coverage beyond the resolving distance.
vec3 abFrit92(vec3 pane,vec3 p,vec3 n,float span){
    if(p.x< -75.66 || p.x> -68.61 || abs(p.z-7.91)>63.13 || abs(n.x)<.83 ||
       p.y<7.87 || p.y>15.839)return pane;
    vec2 m=vec2(p.z,p.y);
    vec2 cell=m/vec2(.112,.071);
    vec2 footprint=fwidth(cell);
    float detail=1.-smoothstep(.497,1.093,max(footprint.x,footprint.y));
    cell.x+=.5*mod(floor(cell.y),2.);
    vec2 q=(fract(cell)-.5)*vec2(.871,1.112);
    float feather=clamp(.254*span/.079,.035,.169);
    float openArea=mix(.414,1.-smoothstep(.357-feather,.357+feather,length(q)),detail);
    float light=1.-cap28.w*.827;
    float grain=(noise56(m*1.27)-.5)*.026;
    float course=abs(fract((p.y-7.87)/2.385)-.5);
    vec3 approach=normalize(p-eye28.xyz);
    float incidence=clamp(abs(dot(n,approach)),.0,1.);
    float metal=mix(.353,.51,smoothstep(7.87,15.421,p.y))+.058*course+grain;
    metal+=.048*(1.-incidence)+.073*detail;
    float rim=smoothstep(.277,.34,abs(q.y))*(1.-smoothstep(.34,.49,abs(q.y)));
    // F893–927. The punched metal is behind the glass. Reflect the
    // roof on both surfaces, with softer edges in the screened band.
    float up=smoothstep(.068,.71,approach.y);
    vec3 screen=(metal+.056*rim*detail)*vec3(.953,1.017,1.072)*light;
    float panel=seam26((m-vec2(7.89,7.87))/vec2(1.661,2.385),.004);
    vec3 backing=pane*mix(vec3(.794,.852,.942),vec3(.441,.544,.632),detail);
    // A thin glass reflection in front of the punched screen.
    float top=smoothstep(9.15,15.83,p.y);
    screen=mix(screen,pane*vec3(.811,.907,.93)+.114*light,up*(.314+.472*top));
    vec3 result=mix(backing,screen,.89*(1.-openArea));
    float through=smoothstep(.133,.613,approach.y);
    result=mix(result,pane,.053+.222*through*top);
    return result*(1.-.24*panel);
}

// The underside returns the ground floor, not the sky. Resolve the
// stepped front, champagne fins and open north corner in local metres.
vec3 libraryCeiling92(vec3 p,vec3 n,float span){
    vec3 r=reflect(normalize(p-eye28.xyz),n);
    vec3 district=localReflection92(p,r,3,.331,vec3(.333,.355,.271));
    vec3 col=district*.732;
    if(r.x<-.001){
        float dx=(121.59-p.x)/r.x;
        vec3 hit=p+dx*r;
        vec3 screen=p+((122.272-p.x)/r.x)*r;
        bool forward=p.x>122.272 && screen.z>45.24 && screen.y>3.33;
        if(forward)hit=screen;
        float pitch=forward?.50427:.7378;
        float base=forward?45.247:28.819;
        float cell=(hit.z-base)/pitch;
        float idx=floor(cell+.5);
        float seed=hash26(vec2(idx,3.67));
        float d=abs(cell-idx)*pitch;
        float aa=clamp(span*.78,.012,.104);
        float fin=1.-smoothstep(.044,.072+aa,d);
        float edge=1.-smoothstep(.053,.137+aa,d);
        float inner=abs(fract(cell+.093)-.43)*pitch;
        float extra=(1.-smoothstep(.003,.036+aa,inner))*smoothstep(.31,.60,seed);
        float glazing=smoothstep(.07,.31,hit.y)*smoothstep(28.25,28.39,hit.z)*(1.-smoothstep(77.28,77.51,hit.z));
        float rail=smoothstep(8.41,8.78,hit.y);
        vec3 glass=vec3(.08,.104,.129)+district*.224;
        glass*=.796+.291*seed;
        vec3 bronze=mix(vec3(.348,.35,.328),vec3(.803,.781,.67),seed);
        vec3 band=mix(glass,vec3(.088,.11,.126),edge);
        band=mix(band,bronze,max(fin,.846*extra));
        band=mix(band,vec3(.107,.135,.157),rail);
        col=mix(col,band,glazing*step(0.,dx));
    }
    vec2 sheet=(p.xz-vec2(121.59,28.34))/vec2(1.62,1.46833);
    float seam=seam26(sheet,.0027);
    float grain=(noise56(vec2(p.x*18.3,p.z*.611))-.5)*.016;
    col=col*(1.-.248*seam)+grain+vec3(.026,.023,.013);
    return mist28(tone36(col*(1.-.804*cap28.w)),depthJade);
}

vec3 roofMetal92(vec3 col,vec3 p,vec3 n,float span){
    if(p.x>56.48 && p.x<127.16 && p.z>27.36 && p.z<77.99){
        // The north return is shaded. Only the thin leading edges catch
        // the sun grazing across from the east side.
        if(p.z<28.65 && p.y>8.66 && p.x<126.42){
            float rim=max(n.x,0.);
            col*=mix(vec3(.323,.382,.485),vec3(.491,.539,.644),rim);
        }else if(p.x>126.31 && p.y>9.4){
            float side=mix(.82,1.12,smoothstep(.23,.86,n.x));
            float upper=smoothstep(15.68,19.47,p.y);
            float day=(1.-cap28.w)*(1.-.81*cloud28.x);
            float bow=smoothstep(.614,.95,abs(normalize(p-eye28.xyz).x));
            vec3 trim=mix(col,vec3(.899,.918,.942)*side,.16+.213*bow);
            col=mix(col,trim*(.977+.15*upper),day);
            vec3 eye=normalize(eye28.xyz-p+vec3(.00001));
            if(p.y>18.523 && p.y<22.744){
                // F658..716 and F746..775. Brushed crown blades are
                // brightest around the return of the low sun. Their
                // undersides at steep incidence remain in shade.
                vec3 ray=vec3(eye.x,-eye.y,-eye.z);
                vec3 sun=normalize(sun28.xyz);
                float nearSun=pow(max(0.,dot(ray,sun)),9.);
                float morning=1.-smoothstep(.231,.475,sun.y);
                float steep=smoothstep(.598,.912,ray.y);
                float highlight=morning*(.313+.492*nearSun);
                float glint=smoothstep(.061,.198,ray.y)*(1.-smoothstep(.334,.693,ray.y))*.442*smoothstep(.39,.817,ray.x);
                float cover=1.-smoothstep(.234,.719,abs(n.y));
                vec3 satin=mix(col,vec3(.972,.987,1.),min(.935,highlight+glint));
                satin+=morning*vec3(.179,.232,.287)*(.582+.418*cover);
                satin*=1.-steep*(.073+.138*(1.-cover));
                col=mix(col,satin,day);
            }else if(p.y>10. && p.y<17.921){
                float low=smoothstep(.33,.84,eye.x);
                col=mix(col,col*1.257+vec3(.098,.082,.064),low*day);
            }
        }else if(p.x>121.13 && p.y<8.9 && p.y>.21){
            float front=smoothstep(.51,.877,abs(n.x));
            col*=mix(vec3(.473,.468,.483),vec3(1.343,1.276,1.159),front);
            // The blades have a bright narrow edge, a bronze cheek
            // and a dark back. Do not brighten the fascia above them.
            if(p.y<7.8 && p.x>121.26){
                float outer=smoothstep(121.303,121.584,p.x);
                float direct=(1.-cap28.w)*(1.-.87*cloud28.x);
                vec3 silver=vec3(.788,.724,.672);
                float bevel=front*smoothstep(.25,.73,n.x);
                vec3 roll=mix(col*.837,1.017*col+silver*.291,bevel*outer);
                col=mix(col,roll,direct);
            }
        }
    }else if(p.x> -76.91 && p.x< -58.8 && abs(p.z-7.89)<64.38){
        if(p.y>19.764 && p.y<22.793){
            float q=abs(p.z-7.89);
            float across=min(min(q,abs(q-14.044)),min(abs(q-30.04),abs(q-43.95)));
            float nearSlot=smoothstep(.0,1.53,min(across,58.8-abs(p.z-7.89)));
            nearSlot*=1.-smoothstep(-62.6,-59.16,p.x);
            float view92=smoothstep(.128,.682,abs(normalize(p-eye28.xyz).y));
            float bounced=.281+.037*nearSlot+view92*(.271+.023*nearSlot);
            if(p.x< -62.476&&p.x> -73.01&&p.y>19.803)
                bounced+=view92*(.025+.016*smoothstep(.0,1.,abs(n.y)));
            float gap=seam26(p.xz/vec2(1.106,2.93),.0017);
            vec3 underside=vec3(1.,.989,.974)*bounced*(1.-gap*.053);
            bool inclined=abs(n.x)>.55 && p.x< -62.37 && p.x> -72.33 && q<58.74;
            if(n.y<-.39 || inclined || abs(n.y)<.3 && p.x< -62.37 && q<58.74){
                if(inclined || abs(n.y)<.3){
                    // At grazing incidence the eye sees mostly the pale
                    // sides of the blades, with dark lower faces between.
                    float face92=.487+.293*nearSlot+view92*.198;
                    float inner=1.-smoothstep(-69.88,-62.5,p.x);
                    face92+=view92*(.043+.058*inner);
                    if(inclined){
                        float wq=sin(q*.049724);
                        float west=-68.362-3.8145*cos(q*.024862)+.8176*wq*wq*wq;
                        float side92=1.-smoothstep(.26,.561,p.x-west-.909*(p.y-19.8));
                        face92-=side92*(.148+.289*view92);
                    }
                    face92-=.119*(1.-smoothstep(19.8,20.46,p.y));
                    vec3 bounced92=vec3(1.013,.999,.974)*(face92+.037*max(n.z,0.));
                    underside=mix(underside,bounced92,.968);
                }
                col=mix(col,underside*(1.-.795*cap28.w)*(1.-.19*cloud28.x),.895);
            }else if(p.x> -59.271 && abs(n.x)>.69){
                float edge92=smoothstep(.31,.83,max(0.,sun28.x));
                float brow=1.-smoothstep(.018,.072,22.66-p.y);
                float roll=.024*sin(p.z*1.121)+.019*(noise56(p.zy*2.464)-.55);
                vec3 steel=mix(vec3(.445,.481,.523),vec3(.925,.917,.885),edge92);
                steel+=vec3(roll+.063*brow);
                col=mix(col,steel*(1.-.84*cap28.w)*(1.-.197*cloud28.x),.971);
            }else if(p.x> -59.271&&abs(n.z)>.56&&abs(p.z-7.89)<64.082){
                col=mix(col,vec3(.54,.573,.606)*(1.-.804*cap28.w),.941);
            }else if(n.z>.81)col=mix(col,vec3(.986,.965,.911)*(1.-.802*cap28.w),.609);
        }else if(p.y<19.77 && p.x< -68.58 && abs(p.z-7.89)<63.12 && abs(n.x)>.56){
            float clamp92=smoothstep(.055,.114,p.x+68.895+6.31*cos((p.z-7.89)*.024861));
            float corner=p.z-7.89+clamp((p.z-51.11)/17.217,.0,1.)*2.578;
            float clip92=abs(fract(corner/1.66105+.5)-.5)*1.66105;
            float hardware=smoothstep(.038,.049,clip92)*(1.-smoothstep(.058,.069,clip92));
            float brass92=abs(dot(normalize(p-eye28.xyz),n));
            hardware*=smoothstep(.061,.114,p.x+68.895+6.31*cos(corner*.024861));
            col*=mix(vec3(.258,.281,.331),vec3(.337,.369,.421),clamp92);
            // Spider fittings stand proud of the dark seals.
            if(hardware>.0 && p.y<15.92){
                float spec92=pow(brass92,4.);
                col+=vec3(.68,.682,.674)*hardware*(.537+.612*spec92)*(1.-cap28.w);
            }
        }
    }
    return col;
}


// Compartment interiors and coatings respond to the building orientation.
// The ground-floor openings are structural. These filters make their
// recesses legible in both the interactive and full-quality programs.
vec3 campusGlass92(vec3 c,vec3 p,vec3 n,float span){
    float day=1.-cap28.w;
    float direct=day*(1.-.821*cloud28.x);
    vec3 v=normalize(p-eye28.xyz+vec3(.00001));
    vec3 r=reflect(v,n);
    vec3 sun=normalize(sun28.xyz);
    bool research=p.x> -32.251 && p.x<24.696 && p.z>80.188 && p.z<88.461 && n.z<-.739;
    bool academic=p.x> -75.519 && p.x< -68.516 && abs(p.z-7.89)<63.24 && n.x>.764 && p.y<19.77;
    if(research || academic){
        // F880, F928–985. The moving red bay on the north glazing
        // belongs to the opposite hall, not to the laboratory. The
        // narrow light-coloured lines are its real window returns.
        float h=research?p.x:p.z;
        vec2 grid=vec2(h/(research?1.884:1.661),(p.y-.238)/4.27);
        float bend=hash26(floor(grid)+23.71)-.5;
        vec3 glassRay=normalize(r+vec3(.0045*bend,.0067*bend,.0021*bend));
        float angle=1.-abs(dot(n,v));
        float wear=.25+.614*smoothstep(.054,.286,span);
        if(research){
            vec3 local=localReflection92(p,glassRay,14,wear,c);
            float height=p.x> -8.36?17.206:19.45;
            float floorLine=abs(fract((p.y-.084)/(height*.25)+.5)-.5);
            float opaque=1.-smoothstep(.127,.151,floorLine);
            vec3 body=mix(vec3(.081,.122,.145),vec3(.114,.134,.151),opaque);
            vec3 reflected=localReflection92(p,glassRay,13,wear,local);
            float sheen=mix(.363,.55,angle)*(.956-.761*opaque);
            vec3 glass=mix(body,reflected*vec3(.912,.961,1.017),sheen);
            glass*=.99+.077*bend;
            c=mix(c,glass,day*.91);
        }else{
            float lower=1.-smoothstep(7.61,8.11,p.y);
            float thin=smoothstep(7.69,7.95,p.y)*(1.-smoothstep(15.46,15.95,p.y));
            c*=1.-.137*day*thin*(1.-smoothstep(.041,.232,v.y));
            float upper=smoothstep(15.43,16.19,p.y);
            float shade=1.-smoothstep(.034,.141,glassRay.y);
            vec3 local=localReflection92(p,glassRay,13,wear,c);
            float opening=mix(.189,.865,upper)*(.91+.164*angle);
            local*=vec3(.614,.606,.584);
            local=max(local,vec3(.049,.068,.079));
            c=mix(c,local,day*opening*shade*smoothstep(8.92,14.86,p.y));
            // Inner slab edge and brackets have parallax independent of
            // the spider fittings on the outer surface. Skip the lobby.
            float side=smoothstep(61.21,62.92,abs(p.z-7.89));
            float inset=min(7.33,3.119/max(.186,abs(v.x)));
            vec3 inside=p+inset*v;
            float slab=abs(fract((inside.y-.157)/4.638+.5)-.5);
            float reveal=abs(fract((inside.z-7.89)/1.661+.5)-.5);
            float clearance=smoothstep(.015,.068,reveal)*smoothstep(.124,.179,slab);
            float cavity=1.-smoothstep(.042,.115,span);
            vec3 depth=vec3(.081,.119,.133)+vec3(.102,.134,.145)*clearance;
            depth+=.084*vec3(.811,.88,.926)*(1.-smoothstep(.007,.026,reveal));
            float transmitted=smoothstep(.061,.494,v.y);
            float rebate=(.22+.338*side)*(.195+.806*cavity)*(.18+.82*transmitted);
            c=mix(c,depth,rebate*lower*day);
            float high=smoothstep(4.722,5.162,p.y)*(1.-smoothstep(6.885,7.619,p.y));
            c*=mix(vec3(1.),vec3(.982,.98,.916),lower*day);
            c*=1.-.113*high*day;
            float lit=abDaylight92(p,v,n,sun,span);
            c+=vec3(.183,.238,.204)*lit*direct;
            c+=vec3(.043,.035,.046)*lower*day*smoothstep(.072,.395,v.y);
            c*=1.-.213*day*lower*(1.-smoothstep(-.13,.165,v.y));
            float shoulder=smoothstep(58.1,68.21,p.z);
            float returnLight=shoulder*(1.-smoothstep(.025,.319,v.y))*direct*.671;
            c=mix(c,c*vec3(1.246,1.122,.956)+vec3(.073,.053,.023),returnLight);
        }
    }else if(p.x>266.124 && p.x<375.92 && p.z>24.32 && p.z<164.72 && p.y<17.49){
        // F035, F353 and the three passes along the sculpture court.
        // Neutral glass, deep reveals and slab shadows in the three
        // upper rows. The end stair returns use folded zinc instead.
        bool front=p.z<26.34 && p.x>280.9 && p.x<354.23;
        float stop=front?3.444:4.015;
        float a=abs(n.x)>.75?p.z:p.x;
        vec2 grid=vec2(a*.633,(p.y-(front?3.981:4.37))/stop);
        float band=abs(fract(grid.y+.5)-.5);
        float slab=1.-smoothstep(.095,.137,band);
        float blind=hash26(floor(grid)-.427);
        float parallax=fract((a+v.y*.238)/1.582);
        float curtain=smoothstep(.52,.89,blind)*(1.-smoothstep(.84,.92,parallax));
        float m=dot(c,vec3(.27,.62,.11));
        vec3 neutral=mix(c,vec3(.932,.984,1.069)*m,.564);
        vec3 inside=mix(vec3(.077,.104,.121),vec3(.244,.244,.217),curtain);
        vec3 pane=mix(inside,neutral,.425+.248*(1.-abs(dot(n,v))));
        pane*=1.-.271*slab;
        if(front)pane*=.834;
        if(p.y<3.55)pane*=.832;
        c=mix(c,pane,day*.91);
    }else if(p.x>207.98 && p.x<211.85 && p.z>25.62 && p.z<86.91 && p.y<24.45 && n.x<-.8){
        // AD west. Look through the stone banks to the horizontal floor
        // ends. The wall itself is a continuous dark unitized curtain.
        float spandrel=smoothstep(.18,.24,abs(fract((p.y-.245)/4.079+.5)-.5));
        float cap=1.-smoothstep(.012,.035+min(span,.15),abs(fract((p.y-.198)/4.079+.5)-.5));
        vec3 base=mix(vec3(.132,.171,.21),vec3(.175,.216,.255),spandrel);
        float bay=hash26(floor(vec2((p.z-25.8)*.64,(p.y-.173)*.245)));
        base*=.88+.21*bay;
        vec3 pane=mix(base,c,.554+.19*smoothstep(.12,.43,r.y));
        if(r.y<.012)pane=mix(pane,base,.43);
        float corner=smoothstep(64.13,64.47,p.z)*(1.-smoothstep(71.17,71.92,p.z));
        pane=mix(pane,pane*vec3(.61,.661,.715),corner);
        pane*=1.-.239*cap;
        bool entrance=p.z>49.37 && p.z<56.17 && p.y<9.27;
        if(entrance)pane*=.481+.216*(1.-smoothstep(2.84,4.,p.y));
        c=mix(c,pane,day);
    }else if(p.x>40.29 && p.x<120.22 && p.z< -6.34 && p.z> -15.68 && p.y<18.56){
        // The two short ribbon windows see the shadowed side of LIB.
        // Their green-grey coating is much darker than the mullion noses.
        float angle=1.-abs(dot(n,v));
        float side=smoothstep(.35,.88,abs(n.x));
        float light=smoothstep(-.16,.28,r.y);
        vec3 return92=c*vec3(.364,.501,.391)+vec3(.015,.043,.047);
        return92+=vec3(.064,.059,.054)*angle*angle*(.22+light);
        return92=mix(return92,return92*vec3(1.057,1.171,1.241),side*.648);
        c=mix(c,return92,day*(.92-.291*cloud28.x));
    }else if(p.x>54. && p.x<126.47 && p.z>27.67 && p.z<28.63 && n.z<-.79){
        // F776-796. The north glass has sky above the dark tree band.
        float top=smoothstep(9.08,14.95,p.y);
        vec3 shade=c*vec3(.761,.851,.873)+vec3(.012,.023,.028);
        c=mix(c,shade*(.783+.364*top),day);
    }else if(p.x>216.48 && p.x<223.46 && abs(p.z+71.311)<.103 && n.z>.79){
        // 15A south stair. The coating has a muted green edge. The
        // opaque slab and landing are well behind the glass, so project
        // them on their own plane rather than on the vertical mullions.
        vec2 window=p.xy+v.xy*1.46/max(-v.z,.17);
        float y=fract((window.y-4.307)/4.685);
        float slab=smoothstep(.841,.934,y);
        float jamb=smoothstep(.28,.37,abs(fract((window.x-216.481)/3.43)-.5));
        float value=.187+.092*jamb+.062*hash26(floor(window/vec2(3.43,4.685)))-.116*slab;
        vec3 pane=c*vec3(.418,.483,.564)+vec3(value*.154,value*.392,value*.384);
        // F623/640/657. Small patches of the pale interior show through
        // the stair landing at the west jamb, below the roof reflection.
        float level=1.-smoothstep(.139,.212+min(span,.16),abs(y-.187));
        float back=1.-smoothstep(1.15,1.714,abs(window.x-217.622));
        pane+=vec3(.156,.166,.117)*level*back;
        pane+=vec3(.003,.017,.029);
        c=mix(c,pane*.858,day);
    }else if(p.y>4.78 && p.y<16.814 && (
             (n.x>.83 && abs(p.x-263.111)<.089 && abs(p.z+134.24)<2.069) ||
             (n.z<-.83 && abs(p.z+136.341)<.088 && abs(p.x-259.95)<3.161))){
        // F1354/1383/1410. A pale landing is visible behind two lower
        // storeys of the east-facing red surround. Project it back off
        // the glass, keeping the warmer vertical edges on the outside.
        bool east=n.x>.83;
        vec3 inner=p+v*min(4.821,1.31/max(.146,abs(dot(n,v))));
        float across=east?inner.z+136.23:263.-inner.x;
        float depth=east?3.882:5.997;
        float line=fract((inner.y-4.307)/4.432);
        float sill=1.-smoothstep(.071,.124+min(.071,span),abs(line-.32));
        float width=smoothstep(.177,.583,across)*(1.-smoothstep(depth-.52,depth-.1,across));
        float backing=smoothstep(.263,.379,line)*(1.-smoothstep(.782,.842,line));
        float shade=(.121+.879*width)*(1.-smoothstep(12.624,13.873,inner.y));
        vec3 wall=mix(vec3(.074,.092,.078),vec3(.569,.572,.432),shade*backing);
        wall+=vec3(.148,.147,.125)*sill;
        float facing=clamp(dot(n,-v),.0,1.);
        vec3 reflection=min(c,vec3(.731,.787,.824))*vec3(.838,.941,.953);
        c=mix(c,mix(wall,reflection,.613-.305*facing)*(.81+.19*direct),day*.926);
    }else if(p.y<4.301 && p.x>244.21 && p.x<264.83 && p.z< -71.19 && p.z> -222.79){
        // Air below the residence floors stays in shade. The back of the
        // colonnade takes less sky than the free edge of the first floor.
        float well=smoothstep(.0,4.2,(p.z< -184. ? 250.093:p.z> -100.?251.48:263.07)-p.x);
        c*=1.-day*(.24+.41*well);
    }else if(p.z> -225.1 && p.z< -70.43 && p.x>155. && p.x<265.5 && p.y>4.237){
        // F1344 / F1354–1410. Short steel-cased vents and full length
        // stair glazing have different backings. Project the floor edge
        // inside the openings. Keep the actual sash and hinge in front.
        float h=abs(n.x)>.62?p.z:p.x;
        bool gridD=abs(p.x-250.437)<.241 && p.z< -196.53;
        float pitch=gridD?4.061:(p.z< -187.1 || p.z> -100.1)?4.686:3.931;
        vec2 coordinate=vec2(h,(p.y-4.302)/pitch);
        vec2 bay=floor(vec2(h/3.523,coordinate.y));
        float blind=hash26(bay+7.26);
        float slip=fract(coordinate.y);
        float curtain=smoothstep(.41,.559,blind)*smoothstep(.24+.278*blind,.29+.276*blind,slip);
        float aisle=step(.5,hash26(bay+13.848));
        float shade=sin(148.*p.y)*(1.-smoothstep(.016,.064,span));
        bool stair=abs(p.x-263.118)<.172 && abs(p.z+134.075)<2.27 ||
                   abs(p.x-251.043)<.147 && abs(p.z+78.352)<.653 ||
                   abs(p.x-263.673)<.142 && abs(p.z+160.091)<.658 ||
                   abs(p.x-250.764)<1.087 && p.z< -218.2;
        float head=smoothstep(.674,.826,slip);
        vec3 backing=vec3(.064,.087,.071)+vec3(.455,.448,.333)*curtain*(.863+.073*shade);
        backing*=1.-.415*head;
        float wall=abs(fract(h*.937)-.5);
        backing+=vec3(.114,.091,.042)*aisle*(1.-smoothstep(.052,.112,wall));
        if(stair){
            float slab=1.-smoothstep(.108,.195,abs(slip-.151));
            backing=mix(vec3(.074,.123,.111),vec3(.399,.426,.362),slab);
        }
        vec3 coating=c*vec3(.98,.941,.925)+vec3(.028,.017,.009);
        float angle=1.-clamp(abs(dot(v,n)),.0,1.);
        vec3 light=mix(backing,coating,(stair?.501:.563)+.183*angle);
        if(n.x>.77&&p.x>237.){
            // Warm returns and the narrow opening sash remain readable
            // against the darker internal landing in the end elevations.
            float reveal92=1.-smoothstep(.022,.061+min(.17,span),abs(fract(h*.593+.5)-.5));
            vec3 bronze92=light*vec3(.991,.992,.954)+vec3(.044,.048,.022);
            light=mix(light,bronze92*(.804+.263*shade+.149*reveal92),stair?.24:.82);
        }
        c=mix(c,light,day*.894);
    }else if(p.z> -11.33 && p.z< -7.11 && p.x>140.2 && p.x<202.2 && n.z>.77 && p.y<23.57){
        // Community Center. The perforated blind is visible through the
        // shaded upper panes. Vary its position by the actual bay pitch.
        bool row=p.y>16.729 && p.y<20.403;
        bool local=p.x>175.71 && p.x<192.534 && p.y>6.44 && p.y<9.74;
        float glare=pow(max(.0,dot(r,sun)),16.)*direct;
        float lower=1.-smoothstep(2.71,4.231,p.y);
        c=mix(c,c*vec3(.559,.627,.704)+vec3(.009,.023,.029),day*(.413+.404*lower));
        if(row || local){
            // CC east glass edges are 1.3442 m apart. Keep the blinds
            // inside that rebate behind the different horizontal louvers.
            // F623/640/657 show separate banks, with two narrow gaps.
            float x=(p.x-154.413)/1.3442;
            float y=local?(p.y-6.485)/.808:(p.y-16.784)/.836;
            float i=floor(x);
            bool drawn=local?(i>=19. && i<28.):
                (i<4. || i==6. || i==7. || i==9. || i==10. ||
                (i>=15. && i<24.) || i>=29.);
            float cloth=hash26(vec2(i,local?13.3:2.21));
            float blind=(drawn?.878:(!local && i==26.?.277:.043))*(.822+.177*cloth);
            float edge=min(.19,.714*span);
            float panel=smoothstep(.041,.103+edge,abs(fract(x+.5)-.5));
            float top=1.-smoothstep(3.24+cloth*.251,3.52+cloth*.319,y);
            float strip=1.-smoothstep(.087,.175+edge,abs(fract(y+.5)-.5));
            float sill=1.-smoothstep(.11,.27,fract(y));
            vec3 shade=mix(vec3(.551,.624,.614),vec3(.699,.745,.692),cloth);
            c=mix(c,shade,blind*panel*(1.-strip*.884)*(1.-sill*.137)*top*day);
        }
        if(p.y>22.14 || (p.y>10.61 && p.y<11.924 && p.x>175.72)){
            c=mix(c,c*vec3(.392,.448,.42)+vec3(.092,.074,.047),.873*day);
        }
        c+=glare*vec3(.132,.141,.146);
    }else if(p.x>210.67 && p.x<250.93 && p.z>123. && p.z<137.18 && p.y<6.76){
        // Visitor Center. The pergola cuts off the top of the reflected
        // scene. Reflect the pale stone path just below the tree line.
        float high=p.y+8.13*r.y/max(.218,abs(r.z));
        float top=smoothstep(6.543,7.628,high);
        float facing=clamp(1.-abs(dot(n,v)),.0,1.);
        vec3 oblique=mix(c*vec3(.763,.801,.926),vec3(.098,.112,.123),top*.69);
        if(r.z>.1 && r.y<-.002){
            vec2 hit=p.xz+r.xz*(.507-p.y)/r.y;
            float path=1.-smoothstep(142.2,143.82,hit.y);
            oblique=mix(oblique,vec3(.623,.543,.457),path*.361);
        }
        float mu=max(0.,dot(sun,r));
        vec3 warm=vec3(.998,.868,.701);
        oblique+=warm*direct*((.514+.612*facing)*pow(mu,91.)+1.535*pow(mu,1278.))*(1.-top);
        // Above the silver transom the dark backing is a perforated
        // veil. It stays behind the reflection, never on the approach.
        if(p.z>136.08 && p.x>222.8 && p.x<240.14){
            float grille=smoothstep(4.632,4.671,p.y);
            float wave=.5+.5*cos((p.y+p.x*.131)*237.);
            float wire=(1.-smoothstep(.005,.038,span))*(wave-.5)*.138;
            oblique=mix(oblique,vec3(.103,.099,.092)+wire,grille*.783);
            oblique*=.925;
        }
        c=mix(c,oblique,day);
    }else if(p.x>120.88 && p.x<126.88 && p.z>28.23 && p.z<77.55 && n.x>.68){
        float elevation=smoothstep(-.29,.113,r.y);
        float skirt=1.-smoothstep(8.93,9.41,p.y);
        float angle=pow(max(.0,dot(r,sun)),7.);
        vec3 neutral=c*vec3(1.,1.042,1.13);
        float plant=clamp((c.g-c.b)*3.32,0.,1.);
        neutral=mix(neutral,neutral*vec3(.736,.716,1.012),plant*.69);
        neutral*=.859+.118*elevation-.079*skirt;
        // F690/700, 733 and 767. Most of the east sun glances from
        // the bronze screen below the clear coating. A grazing lobe,
        // not solid saturation across the sky, catches the highlight.
        float up=smoothstep(.131,.407,r.y);
        neutral*=mix(vec3(1.),vec3(.694,.679,.629),up*(1.-skirt));
        neutral+=direct*angle*mix(vec3(.069,.067,.061),vec3(.357,.319,.238),skirt);
        float facing=smoothstep(.721,.964,abs(r.x));
        float rail=smoothstep(13.71,17.33,p.y);
        float openSky92=smoothstep(.483,.907,r.x)*(1.-smoothstep(.513,.849,r.y));
        // The upper panes face the sun across the lawn. The lower
        // register is shaded by the projecting crown and entrance.
        neutral+=vec3(.182,.171,.164)*openSky92*rail*direct;
        float rim=pow(max(.0,dot(r,sun)),39.);
        neutral+=vec3(.187,.181,.176)*(1.-up)*facing*rail*(1.-.74*cloud28.x);
        if(p.y>=9.47 && p.y<18.03){
            // The outer skin returns a cooler skyline when seen from
            // below. From the side the sky is broken by the axial tree
            // line. Retain the parallax of the sampled campus.
            float oblique=smoothstep(.15,.625,r.z);
            float clearSky=smoothstep(.034,.105,r.y)*(1.-smoothstep(.308,.575,r.y));
            float lowSun=1.-smoothstep(.25,.613,sun.y);
            float bright=smoothstep(.236,.581,neutral.g);
            float tower=1.-smoothstep(.166,.614,r.y);
            vec3 veil=mix(vec3(.675,.665,.683),vec3(.906,.914,.941),bright);
            neutral*=1.-oblique*tower*(1.-rail)*vec3(.013,.089,.155);
            neutral+=vec3(.112,.033,.007)*oblique*rail*tower*direct;
            neutral+=clearSky*oblique*direct*vec3(.103,.083,.063)*(1.-.431*rail);
            neutral=mix(neutral,veil,.348*lowSun*rail*direct);
            neutral+=vec3(.228,.19,.154)*rail*up*direct;
        }
        neutral=mix(neutral,vec3(.124,.158,.219)+vec3(.045,.038,.044)*angle,
                     up*(1.-skirt)*(.297+.247*rim));
        // The round columns are behind the glass, visible in the dark
        // parts of the coating between vertically uninterrupted panes.
        if(p.y>9.5 && n.x>.81 && p.x>126.4 && eye28.x>126.4){
            vec3 q=p+v*((125.752-p.x)/min(-.024,v.x));
            // Four broad shafts in the near pass, inset from the silver
            // glazing line. Their shadows roll off the cylindrical face.
            float diff=abs(fract((q.z-30.92)/7.125+.5)-.5)*7.125;
            float column=(1.-smoothstep(.178,.221+min(.213,span),diff))*smoothstep(9.96,10.22,q.y);
            float mullion=1.-smoothstep(.452,.497,abs(fract((p.z-28.34)/1.46833)-.5));
            float cut=seam26(q.zy/vec2(7.125,1.835),.0097);
            float halfRound=.646+.348*sqrt(clamp(1.-diff*diff/.053,.0,1.));
            vec3 pillar=vec3(.749,.772,.795)*(1.-.733*cap28.w)*(halfRound-.46*cut);
            float reveals=1.-smoothstep(9.946,10.048,p.y);
            neutral=mix(neutral,neutral*1.121+vec3(.078,.069,.052)*(1.-cap28.w),.79*reveals);
            neutral=mix(neutral,pillar,column*(.517+.226*abs(v.y))*(.579+.421*mullion));
        }
        if(p.y<8.67 && p.y>.23 && p.x<121.628){
            // Under the head the folded metal casts a dark band on
            // the cool glass. The bright low reflection ends at the fins.
            float lip92=1.-smoothstep(6.12,7.16,p.y);
            float highlight92=pow(max(.0,dot(r,sun)),54.);
            neutral=neutral*vec3(.856,.874,.946)+vec3(.042,.048,.077)*lip92*direct;
            neutral+=vec3(.447,.431,.367)*highlight92*lip92*direct;
            neutral*=.591+.409*lip92;
            float air=smoothstep(.075,.188,r.y)*(1.-smoothstep(.322,.58,r.y));
            float back=smoothstep(.035,.23,r.y);
            vec3 sky=vec3(.184,.224,.295)+vec3(.104,.095,.113)*air;
            float beam=smoothstep(.623,.978,abs(v.x));
            neutral=mix(neutral,sky,.381*air*direct*beam);
            neutral+=vec3(.019,.022,.033)*back*beam*direct;
            neutral*=.921+.147*smoothstep(.018,.156,r.y);
        }
        if(p.y<8.67 && p.y>3.39 && p.x>121.978 && p.x<122.39){
            // The outer screen sees the courtyard below the steel head.
            float toe=smoothstep(.044,.341,abs(v.y));
            float shade=1.-smoothstep(6.97,8.57,p.y);
            neutral*=vec3(.774,.794,.853)*(.482+.518*shade);
            float flash=pow(max(.0,dot(r,sun)),13.);
            neutral+=vec3(.36,.317,.287)*flash*toe*direct*shade;
        }
        c=mix(c,neutral,day);
    }else if(p.x>57.28 && p.x<126.53 && abs(p.z-28.34)<.072 && n.z<-.73 && p.y>9.46 && p.y<18.026){
        // Sky reflected by the shaded north return when the shared
        // reflector is drawing the foreground basin.
        float sky=smoothstep(.023,.127,r.y);
        c=mix(c,c*vec3(.601,.779,1.028)+vec3(.01,.016,.044),sky*day*.891);
    }else if(p.y<13.752 && ((p.x< -242.5 && p.x> -261. && p.z> -53.47 && p.z< -19.)||
                (p.x> -169. && p.x< -154. && p.z< -26.4 && p.z> -51.42))){
        // F1048/82. The OC glass faces the morning sun. The low west
        // auditorium sits in deep return shadows on the opposite bank.
        float band=1.-smoothstep(.023,.142+min(.19,span),abs(p.y-4.465));
        float line=smoothstep(.145,.43,r.y);
        vec3 glass=c*vec3(.469,.659,.827)+vec3(.017,.057,.064);
        if(p.x< -237.)glass+=vec3(.017,.066,.086)*line+vec3(.313,.355,.363)*band;
        else glass*=.713+.27*smoothstep(.559,2.64,p.x+167.);
        c=mix(c,glass,.791*day);
    }else if(abs(p.x+149.3)<62.8 && p.z>149.12 && p.z<153.19 && n.z>.66){
        c=mix(c,vec3(.104,.141,.164)+.642*c*vec3(.838,.917,.988),day*.684);
        if(p.x> -141.22 && p.y>4.784 && p.y<16.124){
            vec3 v=normalize(p-eye28.xyz);
            float y=p.y+.23*noise56(p.xy*.04);
            float floorLine=abs(fract((y-4.711)*.2656+.5)-.5);
            float screen=smoothstep(.258,.52,floorLine);
            float transom=1.-smoothstep(.088,.146,floorLine);
            float pane=hash26(floor((p.xy+vec2(140.952,-4.62))/vec2(1.665,3.767)));
            vec3 frost=mix(vec3(.441,.555,.634),vec3(.767,.776,.773),pane);
            frost*=mix(.771,1.059,transom);
            float sky=smoothstep(-.015,.218,v.y);
            c=mix(c,frost,day*(.278+.257*sky+.229*transom-.121*screen));
        }
    }
    return c;
}

vec3 cladding92(vec3 c,vec3 p,vec3 n,float kind,float span){
    float day=1.-cap28.w;
    if(kind==5.)c=roofMetal92(c,p,n,span);
    if(kind==5. && p.x>121.32 && p.x<123.076 && p.z>28.61 && p.z<77.47){
        // Door hood, F686/700/716. A warmer reflected top and satin
        // leading edge, distinct from the shadowed lower face.
        if(p.y>3.336 && p.y<3.48 && p.x>121.921 && p.z>47.724 && p.z<56.04){
            float grain=noise56(p.xz*vec2(4.31,44.913))-.5;
            float slab=abs(fract((p.z-47.728)*.9634+.5)-.5);
            float gap=1.-smoothstep(.0018,.012+min(.086,span),slab);
            float cap=smoothstep(123.003,123.061,p.x);
            vec3 satin=vec3(.479,.401,.303)*(.966+.056*grain-.286*gap);
            satin=mix(satin,vec3(.762,.73,.656),cap);
            if(n.y<-.61)satin*=.488;
            c=mix(c,satin,day*.893);
        }else if(p.x<121.8 && p.x>121.685 && p.y>.193 && p.y<7.465){
            // The deep side faces of the paired fins are in shadow.
            float rim=smoothstep(121.757,121.795,p.x);
            float angle=smoothstep(.16,.806,n.x);
            float edge92=rim*(.071+.826*angle);
            float flake=hash26(vec2(floor(p.z*19.),.334));
            vec3 bronze=vec3(.687,.642,.564)*(.738+.325*flake);
            c=mix(c,c*(.544+.327*rim)+bronze*edge92,.894*day);
        }
    }
    if(p.x>227.29 && p.x<229.625 && p.z> -47.33 && p.z< -23.278 && p.y<23.09){
        // F444/454/467. Deep west gable fins above a single ribbon
        // of dark glazing. The cut stone returns remain in shade while
        // the front edges catch the sky. Keep the thin courses continuous.
        bool raised=p.y>13.441;
        if(abs(n.z)>.74 && (raised || p.y<8.996)){
            float reveal=smoothstep(.019,.731,p.x-(raised?227.512:228.105));
            c*=mix(vec3(.731,.793,.838),vec3(.262,.328,.398),reveal);
        }else if(abs(n.x)>.71 && kind==5. && p.x>228.255 && p.y>9.203){
            c*=.534;
        }
    }
    if(p.x>26.5 && p.x<265.811 && p.z> -226.11 && p.z< -62.7){
        // Honed ivory on the residential courts. The reveals have dark,
        // narrow returns. Low sun brings out a warmer outer arris without
        // turning the window blinds and zinc cappings orange.
        bool returnWall=p.x>233.11 && abs(n.x)>.71;
        float val=dot(c,vec3(.306,.617,.077));
        if((kind==4. || kind==11. || kind==5. || kind==38. || kind==55.) &&
           p.y>4.235 && c.r>c.b*.729 && abs(c.g-c.r)<.224){
            float warmth=clamp(abs(dot(n,normalize(sun28.xyz))),.0,1.);
            float amber=warmth*(1.-smoothstep(.231,.458,sun28.y))*(1.-cloud28.x);
            vec3 limestone=val*mix(vec3(1.016,1.005,.99),vec3(1.126,1.027,.892),warmth);
            // Use the installed stone thickness to shade the inner lip.
            float side=abs(n.x)>.69?p.z:p.x;
            float joint=fract(p.y*1.154+.141);
            float seam=smoothstep(.956,.997,joint)*(1.-smoothstep(.039,.137,span));
            float m=hash26(floor(vec2(side*.749,p.y*1.154)));
            limestone*=.979+.041*m-.067*seam;
            if(returnWall && kind==38. && p.y<23.05 && val<.584)limestone*=.912;
            limestone*=mix(vec3(1.),vec3(1.039,1.008,.958),amber);
            c=mix(c,limestone,day*.621);
        }else if(kind==0. && p.y>4.24 && p.y<22.38 && c.r>c.b*1.224){
            c=mix(c,vec3(.963,.939,.841)*val,day*.79);
        }
        if(c.r>.214 && c.r>1.759*c.g && c.r>1.391*c.b && (kind==5. || kind==6. || kind==38.)){
            // Coated aluminium. Preserve each joint in the folded edge
            // and the deep red of the shadow face. Avoid a clipped scarlet.
            float rough=noise56(vec2(p.x+p.z,p.y)*4.062)-.5;
            float fade=1.-smoothstep(.04,.159,span);
            vec3 enamel=vec3(c.r*.824+.018,c.g*.776+.009,c.b*.909+.018);
            enamel*=1.+.038*rough*fade;
            c=mix(c,enamel,day);
        }
    }
    if(p.y>3.65 && p.y<26.43 && p.z> -15.721 && p.z< -5.63 && p.x>40.33 && p.x<202.33){
        // Warm pale limestone surrounds, aluminium spandrels, deep
        // shading on the dining wing. Keep physical saw cuts and seals.
        bool west=p.x<120.882;
        if(west && p.x>57.168 && p.y>4.461 && p.y<18.436 && p.z> -11.821 && n.x>.83){
            c*=.916;
        }
        if(kind==4. || kind==11.){
            float m=dot(c,vec3(.237,.686,.077));
            float lift=smoothstep(.384,.836,m);
            vec3 face=mix(c,vec3(m*1.032,m*1.015,m*1.004),.861);
            float streak=noise56(vec2((abs(n.x)>.58?p.z:p.x)*5.12,p.y*.417))-.5;
            face*=1.+streak*.079*(1.-smoothstep(.031,.142,span));
            if(west && p.x>57.2 && p.x<117.89)face*=.841+.059*lift;
            if(!west && p.x>149.1){
                face*=vec3(1.034,1.016,.962);
                if(p.y>15.477 && p.y<22.222 && abs(n.z)>.78)face*=vec3(1.036,1.016,.987);
            }
            c=mix(c,face,.941*day);
        }
        if(kind==5. && p.y>3.85){
            // Oblique pieces of the limestone jambs have lower vertex
            // luminance and arrive via the mixed metal batch.
            float m=dot(c,vec3(.27,.62,.11));
            c=mix(c,vec3(m*1.039,m*1.014,m*.996),day*(.451+.517*smoothstep(.27,.451,m)));
            bool spandrel=(p.y<7.078 || (p.y>10.375 && p.y<12.67) || p.y>16.086);
            if(west && spandrel && p.y<18.451 && p.x>56.47 && p.z< -11.56 && abs(n.z)>.67){
                float flute=1.-smoothstep(.009,.026+span,abs(fract(7.435*p.x+.5)-.5));
                float amt=.053*(1.-smoothstep(.029,.156,span));
                vec3 out92=vec3(.961,.987,.964)*m*(.85-amt*flute);
                c=mix(c,out92,day);
            }else if(west && p.y<18.45 && p.y>4.46 && !spandrel && m<.473){
                // The projecting blade has a narrow satin outer edge.
                vec3 satin=vec3(.948,.988,.991)*m*(1.066+.212*abs(n.y));
                c=mix(c,satin,day*.722);
            }
        }
    }
    if(abs(p.x-167.2)<2.846 && p.z> -9.897 && p.z< -9.803 &&
       p.y>3.604 && p.y<10.966 && n.z>.81 && (p.y<6.261 || p.y>9.923)){
        // A perforated screen behind glass. Retain the six real profiles
        // and the 30 horizontal strips in each panel when walking up.
        float base=dot(c,vec3(.27,.62,.11));
        float hole=length(fract(p.xy*vec2(25.,22.99))-.5);
        float metal=mix(.801,smoothstep(.176,.316,hole),1.-smoothstep(.006,.024,span));
        vec3 satin=vec3(.661,.612,.496)*(.453+.771*base)*(.81+.221*metal);
        if(p.y>9.923)satin*=1.064;
        c=mix(c,satin,.917*day);
    }
    if(kind==7. && p.y>10. && n.y>.73 && p.x< -54. && p.z<157.){
        // Protective cement screed behind the folded coping. Reflectance
        // varies by wing. Keep the leading edge of the AB canopy white.
        bool ab=p.x> -174.2 && p.z> -74. && p.z<78.;
        float finish=ab?1.-smoothstep(-83.2,-71.1,p.x):1.;
        vec2 sheet=abs(p.x+259.)<23.?vec2(dot(p.xz,vec2(.16439899,.98639392)),
            dot(p.xz,vec2(-.98639392,.16439899))):p.xz;
        float joint=seam26(sheet*vec2(.626,.1546),.009);
        float mottling=.056*(noise56(sheet*3.61)-.5)+.18*(noise56(sheet*.438)-.5);
        float panel92=noise56(floor(sheet*vec2(.084,.242)));
        vec3 tone=p.z>105.?vec3(.605,.616,.63):p.z< -87.?vec3(.691,.701,.698):vec3(.565,.608,.662);
        tone*=.966+.06*panel92+mottling-.16*joint;
        c*=mix(vec3(1.),tone,day*finish);
    }
    if(p.x>54.23 && p.x<126.622 && p.y>3.125 && p.y<9.101 &&
       p.z>27.764 && p.z<29.151 && (kind==5. || kind==4.)){
        float m=dot(c,vec3(.247,.691,.062));
        c=mix(c,vec3(m*1.03,m,m*.971),day*.792);
    }
    if(p.x< -179.5&&p.x> -320.&&p.z> -54.5&&p.z<84.9&&n.y>.79){
        bool quay=abs(p.y-4.8)<.059;
        bool gallery=p.x> -231.&&p.z>52.2&&p.z<67.3&&abs(p.y-15.788)<.21;
        if(quay||gallery){
            vec2 tile=p.xz*(quay?vec2(1.614,1.213):vec2(.563,.312));
            float k=.566+.114*noise56(.462*p.xz)+.074*noise56(floor(tile));
            c*=mix(vec3(1.),vec3(.975,.992,1.027)*k*(1.-.175*seam26(tile,.009)),day);
        }
    }
    // 15A-H. The dormitory orbit at 08, 29, 43 and 60 s shows the
    // same chalky waterproofing on both sides of the central walk.
    // Filter the laps with the screen footprint, independent of sunlight.
    if(kind==7. && n.y>.68 && p.y>14. && p.x>30.3 && p.x<265. &&
       p.z< -63.7 && p.z> -225.61){
        float overlap=seam26(p.xz*vec2(.74,.14),.008);
        float weather=.104*(noise56(p.xz*.766)-.5)+.05*(noise56(p.xz*4.)-.5);
        c*=vec3(.888,.877,.862)*(1.+weather-.079*overlap);
    }
    // WDR1 00:38 and WDR2 00:24. Stagger the seams on the opaque
    // exposed roof only. Keep the open light court and glazing untouched.
    if(n.y>.88 && p.x> -32.1 && p.x<25.3 && p.z>80.9 && p.z<157.9 &&
       (abs(p.y-19.45)<.012 || abs(p.y-17.206)<.012)){
        vec2 module27=p.xz*vec2(.372,.348);
        float wear27=.08*(noise56(p.xz*.71)-.5)+.055*(noise56(p.xz*4.82)-.5);
        float joint27=seam26(module27,.008);
        c*=mix(vec3(1.),vec3(.783,.786,.772)*(1.+wear27-.17*joint27),day);
    }
    if(p.x>129.3 && p.x<275.11 && p.z< -63.7 && p.z> -225.61){
        // F1354–1410. The shaded return of each cast bay is appreciably
        // darker than the shiplap panel. Preserve its measured shadow.
        if(p.y>4.23 && (kind==4. || kind==11. || kind==5.)){
            float painted=smoothstep(.051,.204,c.r-1.44*c.g);
            float dry=1.-cloud28.x;
            float lip=smoothstep(.12,.36,abs(n.z))*smoothstep(.021,.75,abs(n.x)+.09);
            float matte=smoothstep(.42,.59,max(c.g,c.b));
            vec3 stone=mix(c,c*vec3(.755,.775,.834),matte*(.71+.29*dry));
            stone*=1.-.093*lip;
            vec3 pigment=c*vec3(1.097,.638,.978);
            pigment+=vec3(.087,.009,.054)*smoothstep(.24,.674,c.r);
            c=mix(c,mix(stone,pigment,painted),day);
        }
        if(n.y>.76 && p.y<.152 && p.x>267.61 && p.x<270.418 && p.z< -94.14 && p.z> -190.77){
            c=mix(c,c*vec3(.617,.623,.658),day);
        }
        if(p.y<.079 && p.y>.038 && n.y>.87 && kind==5. &&
           ((abs(p.z+79.43)<15.3 && abs(p.x-258.5)<7.67) ||
            (abs(p.z+204.09)<17.9 && abs(p.x-257.5)<7.67))){
            if(c.r<.57 && c.b>c.r*1.31)c*=vec3(.823,.85,1.036);
        }
    }
    if(p.x>349.3 && p.x<370.31 && p.z> -9.96 && p.z< -7.91 && p.y>.716 && p.y<9.391 && kind!=9.){
        float nose=smoothstep(-9.241,-9.001,p.z);
        float lip=smoothstep(.496,.914,abs(n.z))*nose;
        if(kind==5. || kind==0. || kind==11.){
            float y=dot(c,vec3(.21,.72,.07));
            vec3 satin=vec3(.089,.095,.104)+vec3(.11,.104,.086)*clamp(y,.0,.89);
            satin+=lip*vec3(.084,.079,.063);
            // The metal head of the opening (z=-9.748) lies behind
            // a 1.6 m deep soffit. Sunlight reaches below its lip and
            // past the left jamb, not the whole bank of dark louvres.
            vec3 sun=normalize(sun28.xyz);
            float back=max(.0,-8.115-p.z)/max(.034,sun.z);
            float sky=smoothstep(.055,.38,sun.z)*(1.-cloud28.x);
            float jamb=smoothstep(349.321,350.178,p.x+sun.x*back);
            float head=1.-smoothstep(9.011,9.302,p.y+sun.y*back);
            float edge=smoothstep(7.182,7.314,p.y);
            float openSky=sky*jamb*head;
            vec3 metal=mix(vec3(.422,.437,.439),vec3(1.,.648,.293),rim28.w);
            satin+=metal*openSky*(.716*edge+.31*lip+.073);
            satin+=vec3(.202,.141,.075)*smoothstep(8.516,9.241,p.y)*smoothstep(.28,.716,y);
            c=mix(c,satin,.819*day);
        }
    }
    if(p.x>360.7 && p.x<362.818 && p.z>4.3 && p.z<7.93 && p.y>4.565 && p.y<6.401){
        c=mix(c,c*vec3(1.43,1.321,1.211),smoothstep(.14,.39,c.b)*day);
    }
    if(p.x>266.11 && p.x<375.98 && p.z>24.31 && p.z<164.72 && p.y>.011){
        bool low=p.z<39.21 && p.x<355.397;
        float head=low?15.202:17.6;
        bool ac=p.y>head+.124;
        if(kind==7. && n.y>.74 && p.y>head-.064){
            float joint=1.-smoothstep(.003,.016+span,min(abs(fract(p.x*.6)-.5),abs(fract(p.z*.6)-.5)));
            float wear=noise56(p.xz*.21);
            c*=1.-(.302+.146*wear+.085*joint)*day;
        }
        bool shortWall=(abs(n.x)>.72 && (
              (p.x<292.5 && p.x>288.69 && (p.z>148.26 || abs(p.z-74.74)<7.53)) ||
              (p.x<328.78 && p.x>326.56 && (abs(p.z-76.44)<6.851 || abs(p.z-110.)<7.99)) ||
              (p.x>353.873 && p.x<355.269 && p.z<38.723))) ||
              (abs(n.z)>.76 && ((p.z>145.12 && p.z<145.72 && p.x<287.81) ||
              (abs(p.z-64.39)<.32 && p.x<283.419)));
        if((kind==5. && shortWall) || ((kind==5. || kind==4.) && ac && abs(n.y)<.26)){
            float u=abs(n.x)>.72?p.z:p.x;
            float seam=abs(fract(u*.634+.5)-.5);
            float joint=1.-smoothstep(.005,.019+span,seam);
            float variation=.938+.116*hash26(floor(vec2(u*.634,p.y*.902)));
            float y=dot(c,vec3(.29,.61,.1));
            vec3 zinc=mix(vec3(.072,.085,.094),vec3(.256,.263,.289),clamp(y*1.012,.0,1.));
            c=mix(c,zinc*variation*(1.-joint*.227),.911*day);
        }
        if(p.x>353.939 && p.z<38.776 && abs(n.x)>.78 && p.x<355.38){
            if(kind==4. && p.z>25.814 && p.z<28.999)c*=mix(vec3(1.),vec3(1.121,1.072,1.006),day);
            if(p.z>32.216 && kind==5.)c*=1.-day*.097;
        }else if(p.x<353.71 && p.z<26.09){
            float depth=smoothstep(25.33,25.94,p.z);
            if(kind==5. || kind==0.)c*=1.-day*.481*depth;
            if(kind==4.)c*=1.-day*.117;
        }
    }
    if(p.x>260. && p.x<378. && abs(p.z-6.105)<21.5 && p.y<.138 && n.y>.64){
        if((p.z>11.63&&p.z<15.986)||(p.z<.492&&p.z> -3.98)){
            float speck=noise56(p.xz*8.1)-.5;
            c*=vec3(1.154,1.129,1.197)*(1.+.044*speck);
        }
    }
    if(p.x>206.98 && p.x<208.99 && p.z>25.48 && p.z<85. && kind!=9.){
        // The side of a projecting limestone blade is shaded by its
        // neighbour. A fine warm arris is all that catches oblique sun.
        float edge=smoothstep(.502,.859,abs(n.x));
        float valley=smoothstep(.49,.866,abs(n.z));
        if((kind==4.||kind==0.||kind==11.) && p.y<24.482 && p.y>.22){
            c*=mix(vec3(1.),mix(vec3(.493,.501,.545),vec3(1.084,1.018,.98),edge),day*(.46+.54*valley));
        }
    }
    if(p.x>205.27 && p.x<211.51 && abs(p.z-52.78)<3.61 && p.y<9.257 && p.y>.31){
        c*=1.-.45*day*smoothstep(207.69,210.7,p.x);
    }
    if(p.x>207.29 && p.x<254.1 && p.z>121.44 && p.z<146.81){
        // Warm, slightly streaked stone and dark powder-coated steel at VC.
        float warm=(1.-smoothstep(.23,.521,sun28.y))*(1.-cloud28.x)*day;
        if(kind==5. && p.y>.51 && p.y<7.96 && (p.z>136.12 || p.y>6.91)){
            if(p.y>6.69 || p.z>142.9)c*=mix(vec3(1.),vec3(.521,.466,.446),day);
            else c*=1.-.198*day;
        }
        if((kind==4. || kind==11.) && p.y>.633 && p.y<6.24 && p.z<136.45){
            float streak=noise56(vec2(n.z>.54?p.x:p.z,p.y*.061)*3.92)-.5;
            float stain=1.+streak*.144*(1.-smoothstep(.034,.092,span));
            vec3 warmFace=mix(c*vec3(1.084,1.002,.903),vec3(.842,.754,.664),.67);
            c=mix(c,warmFace*stain,warm*.557);
            if(p.z>136.03 && p.x>217.49 && n.z>.64){
                float h=p.y+(144.513-p.z)*sun28.y/max(.243,sun28.z);
                float canopy=1.-smoothstep(6.63,7.27,h);
                float wallSun=warm*smoothstep(.67,.89,sun28.x)*canopy;
                c*=mix(vec3(1.),vec3(1.127,1.089,1.062),wallSun);
            }
        }
    }
    if(p.y>4.767 && p.y<16.437 && p.x> -199.92 && p.x< -156.97 &&
       p.z>149.423 && p.z<158.1 && (kind==4.||kind==11.) && c.r>c.b*.864){
        // Horizontal limestone courses continue into the high return.
        float shade=smoothstep(.36,.834,max(c.r,c.g));
        c=mix(c,mix(c*vec3(1.025,.989,.988),vec3(.909,.901,.891),.396*shade),day);
    }
    if(p.y>4.615 && p.y<16.23 && p.z>152.31 && p.z<153.83 &&
       p.x> -141.21 && p.x< -60.94 && kind==5.){
        // Narrow lab fins return a cool rim while the cover strips
        // behind the glass remain in the shadow of the main reveal.
        vec3 re=reflect(normalize(p-eye28.xyz),n);
        float edge=smoothstep(.37,.94,abs(n.x));
        float glint=pow(max(.0,dot(re,normalize(sun28.xyz))),14.)*(1.-cloud28.x);
        vec3 silver=vec3(.695,.733,.761)*(.39+.517*edge+.307*glint);
        c=mix(c,mix(silver,c*vec3(1.174,1.249,1.361),.473),day);
    }
    if(abs(p.x+149.176)<8.16 && p.z>149.69 && p.z<150.19 && p.y>4.6 && p.y<15.81 && kind==5.){
        // Slim silver cap glints over darker gaskets. The alternate
        // points of the twelve-panel grid remain charcoal.
        float post=abs(fract((p.x+149.177)*6./15.956+.5)-.5);
        float cap=1.-smoothstep(.021,.033+min(span*.346,.128),post);
        float bar=min(abs(p.y-13.327),min(abs(p.y-10.314),abs(p.y-9.064)));
        float silver=max(cap,1.-smoothstep(.032,.064+min(span*.37,.083),bar));
        c=mix(c,c*vec3(.763,.873,.973)+vec3(.303,.353,.412)*silver,day*.781);
    }
    if(abs(p.x+149.177)<8.11 && p.z>149.5 && p.z<154.17 && abs(p.y-16.119)<.015 && n.y<-.65){
        // Narrow cedar boards run along the head, with the downlights
        // seated in the lower face.
        float grain=noise56(p.xz*vec2(.697,22.641))-.5;
        float board=hash26(vec2(4.7,floor((p.z-149.574)/.142)));
        float spill=.702+.379*smoothstep(150.41,154.17,p.z);
        vec3 wood=vec3(.69,.363,.252)*(.989+.022*board+.065*grain)*spill;
        c=mix(c,wood,day*.814);
    }
    return c;
}

vec3 facade92(vec3 dye,vec3 p,vec3 n,float span){
    vec3 eye=normalize(p-eye28.xyz+vec3(.00001));
    vec3 ray=reflect(eye,n);
    float f=pow(1.-clamp(abs(dot(n,eye)),.0,1.),4.5);
    float night=cap28.w;
    float h=abs(n.x)>.68?p.z:p.x;
    bool reading=p.x>51. && p.x<127. && p.z>27. && p.z<78.;
    bool teaching=p.x< -67.61 && p.x> -76. && abs(p.z-7.91)<64. && abs(n.x)>.81;
    bool vc=p.x>210.9 && p.x<250.91 && p.z>121.5 && p.z<137.21;
    bool ad=p.x>206.3 && p.x<250.9 && p.z>25. && p.z<87.33;
    bool lobby=p.x>139. && p.x<203. && p.z> -12.45 && p.z< -6.72;
    // Preserve the measured gaps between real panes and vary only
    // the coating, mullion returns and fittings visible through each pane.
    vec2 panel=vec2((reading&&abs(n.x)>.81?(h-28.34)/1.46833:h/1.65),(p.y-.21)/(teaching?4.54:4.235));
    vec2 key=floor(panel);
    float seed=hash26(key+vec2(17.6,12.4));
    float office=hash26(floor(panel*vec2(.3333,1.))+11.41);
    float spandrel=(dye.b-dye.r<.078 && dye.r>.26)?.72:0.;
    float bend=.0041*(seed-.5)+.00094*sin(dot(p,vec3(4.2,2.83,4.2)));
    ray=normalize(ray+vec3(bend,bend*1.31,-bend));
    vec3 env=outlook92(p,ray,.17+spandrel);
    int index92=-1;
    if(reading&&n.x>.81&&p.x>119.)index92=3;
    else if(reading&&n.z<-.81&&p.z<31.)index92=4;
    else if(vc&&n.z>.81)index92=5;
    else if(lobby&&n.z>.81)index92=6;
    else if(ad&&n.x<-.81)index92=7;
    else if(teaching&&n.x>.81)index92=8;
    else if(p.x>216.48 && p.x<223.46 && abs(p.z+71.31)<.176 && n.z>.81)index92=15;
    else if(p.x>250.911 && p.x<265.5 && abs(p.z+135.54)<44.4 && n.x>.81)index92=16;
    else if(p.x>249.28 && p.x<251.54 && abs(p.z+210.633)<16.4 && n.x>.81)index92=17;
    else if(abs(p.x+149.6)<49. && p.z>149.&&p.z<161. && n.z>.81)index92=9;
    else if(p.x>275.&&p.x<372.&&abs(p.z-6.12)<27.6&&abs(n.z)>.77)index92=10;
    else if(p.x>270.&&p.x<371.&&p.z> -49.7&&p.z< -39.&&n.z<-.71)index92=12;
    if(index92>=0 && depthJade<(index92==15?229.:152.)){
        vec3 probe=localReflection92(p,ray,index92,.12+.72*spandrel+smoothstep(53.,134.,depthJade),env);
        float fade=index92==15?smoothstep(197.,229.,depthJade):smoothstep(109.,152.,depthJade);
        env=mix(env,probe,.911*(1.-fade));
    }
    if(teaching)env=clerestory92(env,p,ray,span);
    vec3 tint=mix(vec3(.695,.807,.891),vec3(.892,.945,.956),f);
    if(reading)tint*=p.y<8.97?vec3(.924,.941,.873):vec3(1.121,1.106,1.019);
    if(teaching)tint=p.y<7.87?vec3(.591,.788,.848):vec3(.819,.944,.97);
    if(reading && p.z<28.38 && n.z<-.66)tint*=vec3(.595,.674,.748);
    if(vc)tint=mix(vec3(.811,.804,.773),vec3(.932,.954,.968),f);
    float clear=1.-smoothstep(.054,.198,span);
    float y=fract(panel.y);
    float shade=smoothstep(.72-.35*office,.75-.35*office,y)*smoothstep(.81,.936,office);
    float storey=smoothstep(.807,.973,abs(2.*y-1.));
    float slats=.5+.5*sin(p.y*139.);
    vec3 room=vec3(.065,.103,.129)+dye*vec3(.111,.122,.116);
    room+=vec3(.092,.086,.063)*shade*(.84+slats*clear*.33);
    room*=.772+.38*office-.192*storey;
    room+=vec3(.559,.404,.212)*night*smoothstep(.724,.75,office)*(1.-storey)*(.78+.22*slats);
    float glass=.525+.216*f-.138*spandrel+.036*(seed-.5);
    if(reading)glass+=p.y>9.?.139:.039;
    if(teaching)glass+=p.y<7.42?-.096:.026;
    if(lobby||ad)glass-=.075;
    if(vc)glass+=.064;
    glass=clamp(glass,.25,.94);
    vec3 c=mix(room,env*tint,glass);
    c*=1.+.212*(dye.r-.475)+.071*(seed-.5);
    if(spandrel>.0)c=mix(c,vec3(.184,.232,.257)*(1.-.82*night),spandrel*(teaching?.294:.691));
    if(teaching){
        if(p.y<7.87){
            // Seen from the south corner the guard glass is blue and
            // still translucent. Keep the fittings separate and bright.
            c*=vec3(.758,.881,.996);
            float up=smoothstep(.18,.41,ray.y);
            vec3 incoming=normalize(p-eye28.xyz);
            vec3 second=clerestory92(c,p,reflect(incoming,n),span);
            c=mix(c,second*vec3(.663,.754,.812),.284*up);
            c+=vec3(.025,.029,.05)*(1.-night)*smoothstep(.08,.5,ray.y);
        }
        if(p.y>15.84)c+=env*.116;
        c=abFrit92(c,p,n,span);
    }
    if(reading && p.y>=9. && p.y<=18.6){
        c*=mix(vec3(.867,.948,.984),vec3(.812,.885,.939),smoothstep(.113,.392,ray.y));
        float glint=pow(max(.0,dot(ray,normalize(sun28.xyz))),9.);
        c+=vec3(.139,.144,.137)*glint*(1.-night);
    }
    if(index92==12){
        // The dark north elevation is in shadow even on the sunny
        // passes across the pitch. Both levels are behind the stone fins.
        float mullion=1.-smoothstep(.003,.018+.117*span,abs(fract((p.x-279.13)*.719+.5)-.5));
        float reveal=1.-smoothstep(.017,.119,abs(p.y-10.468));
        vec3 cool=c*vec3(.539,.619,.661);
        vec3 rib=vec3(.371,.353,.336)*(1.-night);
        c=mix(cool,rib,.461*max(mullion,reveal)*clear);
        c*=mix(vec3(1.),vec3(.931,.943,.898),1.-night);
    }
    if(p.x>134. && p.x<266. && p.z< -62. && p.z> -228. && p.y>4.22){
        // Bronze neutral glass, pale roller blinds and a dark bottom
        // vent. The reflection varies with the observer and sun, while
        // similar panes in one bay share a blind and finish.
        vec2 unit=vec2(h/3.72,(p.y-4.307)/4.432);
        float drape=hash26(floor(unit));
        float shine=.419+.581*max(0.,dot(normalize(sun28.xyz),n));
        float linen=smoothstep(.54,.97,drape);
        vec3 bronze=c*vec3(.963,.903,.811);
        bronze+=vec3(.183,.124,.061)*shine*(.52+linen);
        c=mix(c,bronze,.91*(1.-night)*(1.-.563*cloud28.x));
    }
    c*=.849+.151*smoothstep(.0,.89,p.y);
    return mist28(tone36(campusGlass92(c,p,n,span)),depthJade);
}
// Used by the first frame material and the detailed program. A negative
// return leaves ordinary atrium fittings on their individual finish.
vec3 lightwell92(vec3 point,vec3 side,float night){
    vec3 result=vec3(-1.);
    // The only light sources in the IB well are the roof and far windows.
    // Floor edges, returns and the two sets of mullions occlude them in 3D.
    if(point.y>4.8 && point.y<15.93 &&
       ((point.z>115.95 && point.z<124.5)||(point.z<149.68 && point.z>141.13))){
        bool south=point.z>132.;
        float d=south?149.384-point.z:point.z-116.246;
        float x=abs(point.x+149.177);
        if(side.y>.99 && abs(point.y-15.90)<.004){
            float open78=smoothstep(.0,1.02,min(min(d+.28,8.16-d),7.87-x));
            vec3 lit=mix(vec3(.496,.608,.632),vec3(.87,.94,.936),open78);
            if(south){
                // The ribs mask the lantern on both sides. F1126 shows
                // three bright centre bays set within a much darker field.
                float aperture=(1.-smoothstep(3.396,4.922,x))*smoothstep(1.74,5.,d);
                lit=mix(vec3(.124,.187,.233),lit*vec3(.731,.942,.951),aperture);
            }
            lit*=1.-.19*cloud28.x;
            result=mist28(mix(lit,vec3(.114,.171,.208)*(.62+.38*open78),night),depthJade);
        }else if(side.z>.99 && abs(d-8.10)<.004){
            bool upper=point.y>13.;
            bool low=point.y<9.;
            float sill=upper?13.91:(low?6.39:10.17);
            float halfWidth=upper?6.69:(low?5.54:6.05);
            float clear=smoothstep(0.,.38,min(halfWidth-x,min(point.y-sill,sill+1.97-point.y)));
            float bay=floor((point.x+149.177)*6./halfWidth);
            float warm=.46+.54*smoothstep(-.61,.72,sin(bay*1.98+sill));
            vec3 day=mix(vec3(.309,.421,.452),vec3(.879,.946,.901),.27+.73*clear);
            day*=(upper?.39:(south?(low?.48:.69):(low?.95:.87)))*(1.-.17*cloud28.x);
            if(south){
                float shaft=1.-smoothstep(3.892,5.691,x);
                float light=upper?.853:(low?.854:1.15);
                day=day*(.343+shaft*light)+vec3(.053,.079,.089);
            }
            vec3 dusk=mix(vec3(.078,.137,.179),vec3(.883,.703,.465),
                          (upper?.18:.92)*warm*(.41+.59*clear));
            result=mist28(mix(day,dusk,night),depthJade);
        }
    }
    return result;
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
        bool stand69=point.x>377.69 && point.x<379.831 && point.z> -196. && point.z< -84.;
        vec2 screen37=coord*(stand69?vec2(16.13,18.626):vec2(10.,11.));
        screen37.x+=.5*mod(floor(screen37.y),2.);
        float hole37=length(fract(screen37)-.5);
        float edge37=stand69?.323:.29;
        if(span<(stand69?.024:.038) && hole37<edge37)discard;
        if(stand69){
            // The staggered perforations have dark returns into the cavity.
            dye*=.678+.322*smoothstep(.307,.371,hole37);
            dye*=1.-.176*smoothstep(.017,.052,span);
        }
        dye*=mix(.79,1.,smoothstep(.26,.354,hole37));
        result=dye;
        kind=5.;
    }
    bool exterior=era28.z>=0.;
    if(exterior && kind==5. && abs(point.x+149.177)<7.97){
        vec3 lightwell=lightwell92(point,side,night);
        if(lightwell.r>=.0)return lightwell;
    }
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
    if(kind==42. && ((point.x>124.55 && point.x<161.59) || (point.x>173.38 && point.x<199.98 && point.z> -7.41)) && point.z< -2.78 && point.z> -10.25 && dye.b>dye.r+.105)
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
        if(point.x> -36.32 && point.x<29.12 && point.z> -52.068 && point.z<65.199){
            float west=point.x+29.174;
            float width92=clamp(span*.492,.012,.309);
            float d=abs(point.z-7.101)-16.55;
            if(abs(point.z-7.101)<22.354){
                d=max(-west,max(point.x-27.512,d));
                lawn=1.-smoothstep(-width92,width92,d);
                hem=1.-smoothstep(width92,width92+.062,abs(d));
            }else if(point.x< -25.){
                lawn=smoothstep(-width92,width92,west);
                hem=1.-smoothstep(width92,width92+.047,abs(west));
            }
        }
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
        if(abs(point.x+237.)<7.95 && point.z>112.3 && point.z<156.97){
            lawn=smoothstep(1.505,1.566,abs(point.x+237.));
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
        // DKU square, 00:39 and 00:45. Parallel mowing runs stop at
        // the crossing. Retain live weather, tree shadows and fairway edges.
        if(lawn>.032 && point.x>136.24 && point.x<195.67 &&
           ((point.z>36.3 && point.z<87.31)||(point.z>92.58 && point.z<145.17))){
            float grass27=sin((point.x-136.24)*.88+.18*noise56(point.xz*.3));
            field*=vec3(1.025,.964,.942)*(1.+.094*grass27+.09*(noise56(point.xz*.33)-.5));
        }
        soak=1.-lawn;
        if(abs(point.x+237.)<5.67 && point.z>110.1 && point.z<157.12){
            vec2 u=vec2(abs(point.x+237.)-3.17,mod(point.z-108.,6.)-3.);
            float root=smoothstep(.719,1.042,length(u));
            vec3 meadow=vec3(.287,.34,.148)*(1.+.32*mixin.g+.295*fleck.r);
            if(era28.y==3.)field=mix(field,meadow,.796);
            field*=.627+.373*root;
        }
        // 3917–28 and 3930–55. Leaf litter below the evergreen
        // avenue grades into short, reddish groundcover under bare
        // trees alongside the cross street. Limit this to planting.
        if(lawn>.032 && point.x>39. && point.x<204. &&
            ((point.x>135.67 && point.x<159.24 && point.z> -115. && point.z< -63.) ||
             (point.z> -71.5 && point.z< -57.796))){
            float avenue=(point.z< -70. && point.x>135.67 && point.x<159.24)?1.:0.;
            float winter=era28.y==3.?1.:.0;
            float litter69=noise56(coord*vec2(.49,.337));
            float cover=smoothstep(.281,.627,litter69+.713*mixin.g+.118*seed+.252*avenue);
            vec3 soil=mix(vec3(.362,.299,.184),vec3(.437,.332,.234),winter);
            vec3 lower=mix(vec3(.205,.284,.105),vec3(.38,.268,.137),winter*(1.-avenue*.41));
            vec3 fragment=mix(soil,lower,cover)*(1.+.216*seed+.245*fleck.r+.148*mixin.b);
            if(span<.055){
                float tip=noise56(point.xz*31.28);
                float dry=smoothstep(.714,.932,tip);
                fragment=mix(fragment,vec3(.679,.476,.282),dry*.672*fade);
            }
            field=mix(field,fragment,.463+.244*winter);
        }
        lawn=groveEdge92(point.xz,span,ibLawn92(point,lawn));
        land=groveStone92(point.xz,land);
        land=ibApron92(land,point,road,mixin.r);
        result=mix(land,field,lawn)*(1.-.13*hem);
        if(exterior && level && abs(point.x-315.894)<49. && abs(point.z+138.43)<87.){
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
        if(kind==56.){
            // The fillet and the straight centre share the same joint
            // grid, even at the tangent. Keep the curved stone edge dark.
            vec2 a=abs(point.xz-vec2(148.,-65.977));
            float r=length(vec2(a.x-10.073,a.y));
            vec2 sheet=point.xz+vec2(-146.081,59.97);
            result=paver41(sheet,vec2(.63966,1.0735),dye,point.xz,span,thread,0.);
            result*=.812+.188*smoothstep(.032,.157,r-8.154);
            kind=3.;
        }else if(kind==55.){
            // Sheltered ground floors, 3829, 3838, 3882 and 3945.
            // Close to the ceiling only skylight from the sides remains.
            // The bases have soft contact with the paving.
            float head=smoothstep(2.63,4.13,point.y);
            float foot=1.-smoothstep(.088,.381,point.y);
            float shadow=(1.-.46*head)*(1.-.253*foot);
            float border=abs(point.x-148.);
            vec3 ambient=mix(vec3(.763,.794,.853),vec3(.582,.604,.627),
                             smoothstep(12.,21.,border)*.713);
            vec3 quartz=proceduralTexture56(coord*.634).rgb-.5;
            float rough=.053*quartz.g+.107*quartz.r;
            vec3 material=dye*(1.+rough*fade);
            if(side.y<.1 && dye.r>.363 && dye.r<.696){
                // The satin metal cylinder has a wide, soft vertical
                // reflection. The wall and service doors remain matte.
                vec3 r=reflect(normalize(point-eye28.xyz),face);
                float glint=pow(max(.0,dot(r.xz,vec2(.537,.843))),5.);
                material*=.718+.241*smoothstep(-.87,.81,r.z)+.307*glint;
            }
            if(side.y>.79 && point.y<.126){
                material*=1.+(noise56(point.xz*63.37)-.5)*.266*fade;
            }
            if(side.y>.72 && point.y>3.89)shadow*=1.476;
            return mist28(tone36(material*shadow*ambient*(1.-.66*night)),depthJade);
        }else if(kind==54.){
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
            // Fine longitudinal fissures in the whitewash on the terrace
            // and on the avenue. A continuous angle keeps the texture wrapped.
            vec2 p52=point.xz+vec2(211.535,50.875);
            vec2 a52=p52-sign(p52)*vec2(5.115,4.225);
            if(point.z>110.61 && point.z<153.39){
                a52=vec2(abs(point.x+237.)-3.17,mod(point.z-108.,6.)-3.);
            }
            if(dot(a52,a52)<.125 && point.y>.0 && point.y<2.393 && span<.033 && dye.r>.59){
                vec2 uv52=vec2(atan(a52.y,a52.x)*13.846,point.y*4.75);
                float cracks=noise56(uv52+noise50.gg*.863);
                result*=1.-.54*smoothstep(.802,.937,cracks)*(1.-smoothstep(.007,.033,span));
            }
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
                if(level&&point.x< -239.&&point.z<0.&&dye.r>dye.b+.21&&point.y<.101){
                    float wear=hash26(floor(point.xz*47.))+.29*thread.r;
                    float chip=(1.-smoothstep(.007,.039,span))*smoothstep(.852,1.04,wear);
                    result=mix(result*vec3(.914,.927,1.24),vec3(.312,.304,.279),chip*.572);
                }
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
            if(level && point.y<.102 && dye.r>.55){
                // IMG 040 and the walk past the net in 5127. Long brick
                // edges follow each side of the raked fence, including turns.
                bool side44=abs(m44.y)<20.55 && abs(m44.x)>17.11;
                vec2 uv44=side44?m44.yx:m44;
                result=paver41(uv44,vec2(.387,.183),dye,point.xz,span,thread,.5);
            }else if(level && point.y<.135 && dye.r<.83){
                vec2 q44=abs(fract((m44+vec2(14.34,19.))/.3048+.5)-.5);
                float joint44=1.-smoothstep(.002,.013+span*1.6,min(q44.x,q44.y));
                float fleck44=1.-smoothstep(.003,.022,span);
                float grit44=hash26(floor(m44*152.))-.5;
                result*=1.-joint44*.21*fleck44+.068*thread.r+.099*grit44*fleck44;
                // Area coverage on the old single sheet helps the
                // narrow white paint survive grazing angles and LODs.
                vec2 game44=vec2(abs(abs(m44.x)-6.916),abs(mod(m44.y+5.246,10.492)-5.246));
                float stripe44=min(abs(game44.x-2.141),abs(game44.x-6.392));
                float sideline44=abs(game44.y-3.059);
                float service44=max(2.14-game44.x,game44.y);
                float line44=max(max(abs(m44.y)-13.583,max(game44.y-3.08,game44.x-6.41)),
                                 min(min(stripe44,sideline44),service44)-.023);
                float width44=clamp(fwidth(line44)*.56,.002,.10);
                result=mix(result,vec3(.842,.865,.831),
                    (1.-smoothstep(-width44,width44,line44))*min(1.,.035/width44));
                float border44=min(13.78-abs(m44.x),18.53-abs(m44.y));
                result*=.79+.21*smoothstep(.02,1.02,border44);
                vec2 foot44=abs(m44)-vec2(6.916,0.);
                foot44.y=abs(mod(foot44.y+5.246,10.492)-5.246);
                float underNet=1.-smoothstep(.03,.208,abs(foot44.x));
                float endFoot=1.-smoothstep(.119,.416,abs(foot44.y-3.324));
                result*=1.-underNet*(.108+.236*endFoot)*(1.-smoothstep(3.35,3.63,foot44.y));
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
        }else if(kind==59.){
            // IMG 3585 to 3608. These treads and cheeks have cast and
            // repaired edges, never a second, room-sized grid of tiles.
            float chroma=max(dye.r,max(dye.g,dye.b))-min(dye.r,min(dye.g,dye.b));
            bool shell69=point.x>366.5 && point.x<376.36 && point.y>2.31 && point.y<6.45
                && abs(point.z+140.)<55.1 && (chroma>.161 || dye.r>.797);
            if(shell69){
                // Preserve the neutral white letter and moulded seat lip.
                result=dye*(1.+.023*thread.b);
            }else{
                float grain=proceduralTexture56(coord*.52).r-.5;
                result=dye*(1.+.21*thread.r+.124*thread.g+.165*grain+.6*detail);
                if(side.y>.68 && abs(point.y-2.04)<.014 && point.x>364.43 && point.x<367.01){
                    float edge=1.-smoothstep(.045,.416,abs(point.x-366.861));
                    float stain=smoothstep(.152,.336,grain+.063*thread.r+.087);
                    float water=edge*stain;
                    result*=1.-.273*water;
                    result+=vec3(.042,.059,.061)*water;
                }
                if(side.y>.67 && point.x>366.7 && point.x<376.48 && point.y>2.106){
                    float inset=fract((point.x-366.90)/.47);
                    result*=1.-.172*smoothstep(.871,1.,inset)*fade;
                }
            }
            kind=14.;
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
            if(walk41 && exterior)body=groveStone92(point.xz,body);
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
        }else if((kind==4. || kind==5.) && exterior && point.y>.103 && point.y<17.646 &&
                 ((point.x>279.8 && point.x<355.31 && point.z>24.39 && point.z<32.336) ||
                  (point.x>329.858 && point.x<363.428 && point.z>68.203 && point.z<70.431) ||
                  (point.x>361.84 && point.x<375.67 && point.z>39.75 && point.z<48.066))){
            // White stone perimeter and slate zinc returns beside the pool.
            if(kind==4.){
                vec2 grid=coord/vec2(1.063,1.113);
                float variation=hash26(floor(grid))-.5;
                float seam=seam26(grid,.009)*fade;
                result=vec3(.875,.85,.791)*(1.+.064*variation+.067*thread.b-.24*seam);
            }else{
                bool zinc=dye.r>.448 && ((point.x>362. && point.z<41.36) ||
                     (point.z>26.595 && point.z<32.34));
                result=dye*(zinc?.689:.858)*(1.+.037*thread.r);
            }
        }else if((kind==4.0 || kind==11.0 || kind==5.0) && exterior &&
                 point.x>227.29 && point.x<382.45 && point.z> -49.063 && point.z< -6.24 && point.y>.11){
            // The large sports hall joints are modelled around their reveals.
            // Do not paint a second bond through the slate or aluminium infill.
            float fleck69=proceduralTexture56(coord*vec2(.274,.353)).r-.5;
            float grain69=hash26(floor(coord*59.))-.5;
            vec3 base69=dye;
            if(kind==4. && dye.r>.696)base69=mix(base69,vec3(.908,.884,.819),.68);
            // Joint strips are a few mm wide. Reduce contrast at a
            // distance so individual subpixels do not look like black holes.
            if(profile.y==0. && ((kind==11. && abs(dye.r-.54)<.022)||
               (kind==4. && abs(dye.r-.63)<.022)))
                base69=mix(base69,vec3(.814,.812,.786),.221+.653*smoothstep(.017,.093,span));
            if(kind==5. && dye.r<.46)base69*=vec3(.662,.696,.744);
            if(kind==5. && dye.r>.642 && side.y>.6)base69=mix(base69,vec3(.812,.792,.74),.717);
            result=base69*(1.+.061*fleck69+.056*fade*grain69);
            // "side" is unsigned. Test the actual downward normal so
            // the roof stays continuous and only the underside is jointed.
            if(face.y<-.89 && point.z> -19.09 && point.z< -6.25 && point.y>3.69 && point.x<339. &&
               ((kind==4. && dye.r>.798) || (kind==5. && dye.r>.638 && dye.r<.755 && abs(dye.r-dye.b)<.05))){
                // 3699–3703. Staggered metal plates on the underside.
                vec2 q=(point.xz-vec2(228.384,-6.622))/vec2(1.339,.531);
                q.x+=.5*mod(floor(q.y),2.);
                vec2 seams=abs(fract(q+.5)-.5)*vec2(1.339,.531);
                float line=(1.-smoothstep(.0024,.006+.819*span,min(seams.x,seams.y)))*
                    min(1.,.016/max(.012,span));
                vec3 board=vec3(.816,.797,.754)*(.997+.032*(hash26(floor(q))-.5));
                result=mix(result,board,.883)*(1.-.317*line*fade);
            }
            if(point.z> -15.12 && point.z< -9.91 && point.x<276.24 && point.y<7.111){
                float shadow69=smoothstep(.13,4.234,-9.48-point.z);
                result*=1.-shadow69*.461;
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
            if(exterior && point.z< -81. && point.z> -208. && point.x>66. && point.x<234.
                    && point.y<4.37 && abs(dye.r-.635)<.006 && abs(dye.b-.493)<.006){
                // Warm stainless V tubes (3826). A continuous cylindrical
                // reflection, independent of the triangulation and camera.
                vec3 r=reflect(normalize(point-eye28.xyz),normalize(face));
                float beam=pow(abs(dot(r.xz,vec2(.846,.533))),14.);
                float sheen=smoothstep(-.46,.52,r.y+.14*r.x);
                vec3 outside=mix(vec3(.224,.211,.187),vec3(.611,.588,.535),sheen);
                outside+=vec3(.226,.217,.198)*beam;
                outside*=.73+.24*smoothstep(.11,1.141,point.y)-.18*smoothstep(3.76,4.33,point.y);
                return mist28(tone36(outside*(1.-.69*night)),depthJade);
            }
            // 4983 / 5002–03. Single brushed metal sleeve and dark foot.
            // The silhouette is the mesh, the highlight uses its smooth radius.
            if(exterior && point.y>.51 && point.y<4.53 && point.x> -141. && point.x< -64. &&
                (abs(point.z-112.91)<.29 || abs(point.z-150.309)<.35)){
                bool pool=point.z<125.;
                float stepX=pool?8.:7.96;
                float dx=mod(point.x+(pool?133.:137.1)+.5*stepX,stepX)-.5*stepX;
                vec2 axis=vec2(dx,point.z-(pool?112.91:150.309));
                if(abs(length(axis)-(pool?.275:.332))<.012){
                    vec3 v=normalize(point-eye28.xyz);
                    vec3 r=reflect(v,vec3(normalize(axis).x,0.,normalize(axis).y));
                    float sky=smoothstep(-.61,.72,pool?-r.z:r.z);
                    float bright=pow(max(.0,dot(r.xz,normalize(vec2(.47,pool?-1.:1.)))),7.);
                    float strip=pow(max(.0,dot(r.xz,normalize(vec2(-.84,pool?-.44:.44)))),16.);
                    float sheeting=.006*sin(134.*point.y)*(1.-smoothstep(.02,.083,span));
                    float k=.228+.276*sky+.344*bright+.159*strip+sheeting;
                    k*=.723+.272*smoothstep(.46,1.55,point.y)-.23*smoothstep(3.61,4.56,point.y);
                    vec3 steel=mix(vec3(.963,.985,1.),vec3(1.,.968,.892),max(r.y,.0))*k;
                    return mist28(tone36(steel*(1.-.61*night)),depthJade);
                }
            }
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
                result=mix(result,vec3(.411,.343,.299),.135);
                if(level&&point.y>.128&&point.y<.165&&abs(metres45.y)>1.078){
                    // Fractional wear follows the cross-grain. Restrict it
                    // to the horizontal board faces between the edge strips.
                    float stain=smoothstep(.24,.617,pores45.g+.339+.15*thread.r);
                    result=mix(result,vec3(.576,.489,.453),.223*stain*fade);
                    result*=1.-.116*(1.-stain);
                    // IMG 041. Natural wood stays lighter on the worn top,
                    // with dark pores and narrow water streaks near the joints.
                    float silver80=smoothstep(-.19,.327,pores45.r+.36*pores45.g);
                    result=mix(result,vec3(.66,.548,.45),.15+.36*silver80);
                    result*=.962+.054*sin(b45.y*123.1+thread.b*3.7)*fade;
                }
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
            if(point.x>342.7 && point.x<379.35 && abs(point.z+8.216)<.067 && abs(point.y-12.97)<.072)
                return mist28(tone36(mix(vec3(.73,.727,.682),vec3(1.31,.824,.256),max(night,rim28.w))),depthJade);
            return tone36(mix(dye,vec3(1.,.84,.49),.47+.25*night));
        }else if(kind==9.0){
            if(exterior){
                vec3 glazing=window46(dye,point,face,address,profile.zw,profile.y,span);
                glazing=campusGlass92(abFrit92(glazing,point,face,span),point,face,span);
                return mist28(tone36(glazing),depthJade);
            }
            result=dye;
        }else if(kind==10.0){
            vec2 twigs69=coord*vec2(1.26,1.93);
            float foliage69=proceduralTexture56(twigs69).g-.5;
            float speck69=hash26(floor(twigs69*18.))-.5;
            result=dye*(.99+.28*thread.b+.14*thread.r+.56*foliage69+.239*fade*speck69);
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
    // The last strip of the north footway sits 5 cm above the plaza.
    // Carry the west inlay onto that strip, stopping at the turf edging.
    bool westInlay=point.x>=120.78 && point.x<121.71 && point.z> -5.201 && point.z<.84;
    bool readingWalk79=point.x>=121.58 && point.x<203.49 && (point.x<136.51 || point.x>195.68)
                       && abs(point.z-51.88)<3.6 && point.y<.091;
    if(exterior && level && (point.y<.0475 || (westInlay && point.y<.06) || readingWalk79) &&
       (walk41 || profile.x==1. || profile.x==2. || profile.x==3. || profile.x==11. || readingWalk79)){
        result=precinct43(result,point.xz,span);
    }
    if(kind==3. && exterior && avenue92(point))result=path92(point.xz,span);
    // Stone flags in 4963–4965 and on the low bridges. Set albedo before
    // sun, shadow and fog so the original mosaic cannot show through.
    if(exterior && level && point.y>=0. && (point.y<.139 || (profile.x==42. && point.y<=.541)) && waterDepth==0. &&
       (profile.x<5. || walk41 || profile.x==11. || profile.x==31. || profile.x==42.)){
        vec2 p45=point.xz;
        bool spine45=abs(p45.x+211.45)<1.61 && p45.y> -43.197 && p45.y< -26.475;
        bool cross45=p45.x> -238.29 && p45.x< -158.81 && p45.y> -26.49 && p45.y< -21.018;
        bool apron45=profile.x==42. && p45.x> -215. && p45.x< -211. && p45.y> -21.03 && p45.y< -14.5;
        bool south47=p45.x> -87.69 && p45.x< -58.2 && p45.y>77.64 && p45.y<88.7 && point.y<.049;
        if(spine45 || cross45 || apron45 || south47){
            vec2 grid45=p45+(south47?vec2(74.61,-77.64):vec2(211.45,24.82));
            if(spine45 || apron45)grid45=grid45.yx;
            vec3 grain45=proceduralTexture56(grid45*.237).rgb-.5;
            vec3 grey45=south47?vec3(.664,.663,.645):vec3(.566,.569,.561);
            result=paver41(grid45,vec2(.813,.38),grey45,p45,span,grain45,.0);
            if(!apron45 && !south47){
                float bank45=spine45?1.32-abs(p45.x+211.45):min(abs(p45.y+(p45.x< -212.08?21.02:21.614)),abs(p45.y+26.482));
                result*=.876+.124*smoothstep(.02,.046+span,abs(bank45-.167));
            }
        }
    }
    // 5129–5134. The course turns at the circular way. The low kerbs
    // have a different pitch from the short square-set units in the field.
    if(exterior && level && point.z>99.99 && point.z<157.14 && point.y<.073 &&
       abs(point.x+237.)<1.481 && (profile.x==11. || walk41)){
        vec2 m=point.xz+vec2(237.,-100.);
        vec3 grain=proceduralTexture56(m*.514).rgb-.5;
        result=paver41(m,vec2(.151,.125),vec3(.619,.61,.578),point.xz,span,grain,.5);
        result*=1.-.134*smoothstep(1.16,1.495,abs(m.x));
        kind=3.;
    }
    // 5091. Flush long slabs aligned with the crossing. The wet bands
    // vary across several pavers without colouring individual stones.
    if(exterior && level && point.z> -86.24 && point.z< -63.687 &&
       point.y<.219 && abs(point.x+211.45)<1.581 && waterDepth==0.){
        vec2 a=point.zx+vec2(86.213,211.45);
        vec3 grain=proceduralTexture56(a*.233).rgb-.5;
        float damp=noise56(a*vec2(.73,1.19)+.142*grain.r);
        damp=smoothstep(.547,.796,damp+.058*grain.g);
        vec3 stone=mix(vec3(.62,.611,.585),vec3(.467,.47,.454),damp);
        result=paver41(a,vec2(.881,.441),stone,point.xz,span,grain,.0);
        result*=.846+.154*smoothstep(.0,.311,1.58-abs(a.y));
        kind=3.;
    }
    // 5061, 5078, 5089. The grey bands run up to the short timber
    // seat returns. Preserve the same longitudinal joint on either side.
    if(exterior && level && point.z> -63.695 && point.z< -43.146 &&
       point.x> -223.65 && point.x< -198.773 && point.y>.211 && point.y<.428 &&
       (profile.x==11. || quay41)){
        vec2 a=point.xz+vec2(211.45,50.875);
        float dx=abs(a.x);
        bool stair=abs(a.y)<2.257 && dx>2.889 && dx<4.14;
        vec3 grain=proceduralTexture56(a*.298).rgb-.5;
        if(stair){
            result=dye*(.99+.151*grain.g+.128*grain.r);
        }else{
            float u=abs(a.y);
            float gap=min(abs(u-3.227),abs(u-5.219));
            float width=.178;
            float band=(1.-smoothstep(width,width+.01+span,gap))*
                       (1.-smoothstep(2.914,2.935+span,abs(a.x+.085)));
            vec3 stone=mix(vec3(.733,.715,.672),vec3(.411,.409,.391),band);
            result=paver41(a,vec2(.743,1.011),stone,point.xz,span,grain,.0);
        }
        kind=3.;
    }
    // 4124–4135. A rectangular drive along the north return meets an
    // oblique drop-off loop here. The long leg has no carriageway by
    // its windows. The parking court sits on the far side of the trees.
    if(exterior && level && point.x> -332. && point.x< -253. &&
        point.z> -26.52 && point.z<98.11 && point.y<.073 &&
        (walk41 || profile.x==1. || profile.x==2. || profile.x==3. || profile.x==11.)){
        vec2 oblique=point.xz-vec2(-270.708,-6.25);
        vec2 wd=vec2(dot(oblique,vec2(.164399,.986394)),dot(oblique,vec2(-.986394,.164399)));
        float u=wd.x,d=wd.y;
        bool crossDrive=point.x> -329.84 && point.x< -280.25 && point.z> -21.596 && point.z< -17.348;
        bool vestibule=u> -18.436 && u<8.34 && d>2.65 && d<14.248;
        bool bed=(u> -16.935 && u< -10.653 && d>3.911 && d<8.128) ||
                 (u>4.611 && u<8.42 && d<4.602);
        bool loop=point.x> -305.7 && point.x< -282.8 && point.z> -17.544 && point.z< -3.483 &&
                  (point.z< -17.23 || point.x> -298.27 || point.z> -10.82);
        if((crossDrive || loop || vestibule) && !bed){
            float wheel=length(point.xz-vec2(-281.1,-13.6));
            vec2 run=crossDrive?point.xz:wd;
            float edge=abs(mod(run.x-1.18,7.65)-3.825);
            float band=1.-smoothstep(.166,.194+span,edge);
            vec3 shade=mix(vec3(.397,.399,.39),vec3(.647,.631,.58),band);
            if(abs(u)<4.58 && d<8.182)shade=vec3(.61,.578,.497);
            vec2 pitch=wheel<4.||loop?vec2(.237,.147):(abs(u)<4.58 && d<8.18?vec2(1.12,.595):vec2(.644,.213));
            vec3 thread=proceduralTexture56(run*.28).rgb-.5;
            result=paver41(run,pitch,shade,point.xz,span,thread,.5);
        }
        if(u>7.68 && u<98.82 && d>13.226 && d<44.332 && land41.g>.52){
            // White T-lines and two dashed, muted yellow lane marks.
            float row=abs(d-28.684);
            bool middle=row<5.147 && ((u>37.61 && u<47.94) || (u>51.611 && u<61.74) ||
                          (u>65.28 && u<75.58) || (u>79.246 && u<89.52));
            float x0=u<51.?37.608:(u<65.?51.597:(u<79.?65.275:79.237));
            float line=abs(mod(u-x0+1.287,2.574)-1.287);
            bool outer=u>31.3 && u<88.5 && (d>40.703 || d<17.473);
            float mark=middle?min(line,min(row,abs(row-5.092))):
                       (outer?min(line,min(abs(d-40.75),abs(d-17.41))):10.);
            float aa=clamp(span*.71,.012,.22);
            result=mix(result,vec3(.871,.877,.835),(1.-smoothstep(.028,.055+aa,mark))*.782);
            float axis=min(abs(d-37.648),u>28.21?abs(d-20.259):8.);
            result=mix(result,vec3(.772,.662,.361),
                   (1.-smoothstep(.031,.057+aa,axis))*(1.-smoothstep(1.02,1.15+aa,abs(mod(u,4.)-2.))));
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
        // The west court continues to the coping of the main pool.
        // Running joints rather than a second layer of pale boxes.
        if(point.x> -333. && point.x< -274.1 && point.z> -82. && point.z< -61.47){
            vec2 edge77=min(point.xz+vec2(333.,82.),vec2(-274.1,-61.47)-point.xz);
            vec3 grain77=proceduralTexture56(point.xz*.31).rgb-.5;
            vec3 slab77=paver41(point.xz,vec2(.93,.469),vec3(.565,.544,.502),point.xz,span,grain77,.0);
            result=mix(result,slab77,.86*smoothstep(.01,.84,min(edge77.x,edge77.y)));
        }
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
    // Project from each actual support, at the height of this fragment.
    // Thus the shadow breaks over each riser and continues on the return.
    if(exterior && point.x> -222. && point.x< -199. && point.z> -61. &&
       point.z< -42. && point.y<.94 && point.y>.17 && span<.108){
        vec2 slope=sun.xz/max(.338,sun.y);
        vec2 p=point.xz+vec2(211.535,50.875);
        vec2 root=vec2(5.115,4.225)*sign(p+2.18*slope);
        p-=root;
        vec2 tie=slope*(point.y-3.818);
        vec2 foot=slope*(point.y-.626);
        float shade=segment28(p,foot,tie,.111);
        for(int i=0;i<3;i++){
            vec2 b=i==0?vec2(-1.318,-1.276):(i==1?vec2(.139,1.51):vec2(1.347,-.928));
            shade=max(shade,segment28(p,b+foot,b*.077+tie,.031));
        }
        result*=mix(vec3(1.),vec3(.652,.684,.745),
                    shade*(1.-night)*(1.-cloud28.x)*(1.-smoothstep(.035,.108,span)));
    }
    if(exterior && point.x> -329. && point.x< -277. && point.z> -26.682 &&
        point.z< -17.39 && point.y<5.9 && kind!=10. && kind!=51. && era28.y==3.){
        float shade69=westShade69(point,sun,span);
        result*=mix(vec3(1.),vec3(.536,.59,.648),shade69*(1.-night)*(1.-cloud28.x));
    }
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
        vec2 projected50=point.xz+sun.xz*((3.69-point.y)/max(.17,sun.y));
        float dx50=projected50.x+(projected50.x< -293.?313.1:286.76);
        float len50=projected50.x< -293.?13.17:8.78;
        float dz50=abs(projected50.y+58.826);
        float pitch69=mod(dx50,4.39);
        float group69=abs(mod(pitch69-.157,.344)-.172);
        float rib50=min(pitch69,4.39-pitch69);
        if(pitch69>.157 && pitch69<1.19)rib50=min(rib50,group69+.023);
        float bar50=1.-smoothstep(.067,.137+span,rib50);
        float shadow50=max(bar50,1.-smoothstep(.048,.104+span,abs(dz50-1.644)));
        shadow50*=(1.-smoothstep(1.728,1.824,dz50))*(1.-smoothstep(.024,.119,abs(dx50-len50*.5)-len50*.5));
        result*=mix(vec3(1.),vec3(.582,.663,.745),shadow50*(1.-night)*(1.-cloud28.x));
    }
    if(exterior && level)result=quadWalk92(point,span,result);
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
    if(exterior && profile.x==11. && abs(point.y-19.67)<.003 && side.y>.98 &&
       point.x> -75.4 && point.x< -59.55 && point.z> -55.91 && point.z<71.77){
        float reach=point.x+75.294-.001584*(point.z-7.89)*(point.z-7.89);
        float rim=min(reach,-59.596-point.x);
        float bay=abs(mod(point.z+55.91+3.99,7.98)-3.99);
        // Narrow shade where a carrier touches the panel. Keep the
        // middle clear. Fade hairline joints before they start aliasing.
        float rib=abs(mod(-59.596-point.x+1.288,2.576)-1.288);
        float clear=smoothstep(.0,.84,rim)*smoothstep(.26,.814,bay);
        clear*=.75+.25*smoothstep(.07,.31,rib);
        float joint=abs(mod(point.z+55.91+.665,1.33)-.665);
        float line=(1.-smoothstep(.004,.011+span,joint))*(1.-smoothstep(.018,.108,span));
        float daylight=(.98-.242*cloud28.x)*(1.-.177*line);
        vec3 opal=mix(vec3(.635,.657,.678),vec3(.935,.932,.912),clear);
        return mist28(mix(opal*daylight,vec3(.197,.201,.196)*(.72+.28*clear),night),depthJade);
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
    if(exterior && kind==5. && point.x>121.58 && point.x<126.48 && point.z>28.3 && point.z<76.82 &&
        abs(point.y-8.93)<.004 && face.y<-.95)return libraryCeiling92(point,face,span);
    result=material36(result,point,face,coord,kind,span,soak*cloud28.z,openness36);
    if(exterior)result=cladding92(result,point,face,kind,span);
    // 5075 / O30, only the folded edge and the inside of the pavilion.
    // Same 5.786 m pitch and 7.362 m return as pavilion69.enclosure.
    // prop36 resolves the mixed batch to stone or metal before this pass.
    if(night>.001 && point.y>.43 && point.y<6.17 && abs(point.x+200.09)<11.59 && abs(point.z+15.78)<7.39){
        vec2 local71=abs(point.xz+vec2(200.09,15.78));
        float arch71=abs(fract(local71.x/5.786)-.5)*2.;
        float drop71=point.y-4.648-1.227*arch71*arch71;
        float lamp71=1.-smoothstep(.028,.131,abs(drop71-.044));
        float edge71=smoothstep(7.316,7.357,local71.y);
        float soffit71=exp(-abs(drop71+.018)*6.)*abs(face.y)*(1.-.6*edge71);
        float wash71=exp(-1.58*abs(local71.y-6.512)-.93*abs(point.y-.77)-arch71*5.);
        float reveal71=(1.-smoothstep(.025,.153,abs(local71.y-5.922)))*smoothstep(.48,1.53,point.y);
        result+=night*vec3(1.,.693,.318)*(1.57*lamp71*edge71+.47*soffit71+.83*wash71+.355*reveal71);
        // O30. The uprights and transom catch the interior lighting.
        // Gate on depth as well as colour to exclude the interior chairs.
        if(local71.y>5.989 && local71.y<6.119 && point.y<4.66 && kind==5.){
            float enamel79=smoothstep(.184,.619,dye.r);
            result+=night*vec3(1.,.847,.546)*(.199+.903*enamel79);
        }
    }
    if(exterior && abs(point.x+200.09)<10.68 && point.z< -26.58 && point.z> -29.99 && point.y<1.56){
        // Green reeds turn ochre in winter. Keep a dark line at water level.
        float straw79=era28.y==3.?1.:(era28.y==2.?.45:0.);
        result=mix(result,vec3(.474,.368,.206)*(.61+min(point.y,.8))*(1.-night*.76),straw79*.71);
        result*=.64+.36*smoothstep(.05,.48,point.y);
    }
    if(exterior && point.y<1.23 && point.x> -246.5 && point.x< -242. && abs(point.z+15.64)<3.65){
        // Inset stair lamps. Test the lateral positions in the skew plane.
        vec2 dock79=point.xz-vec2(-245.7466,-15.12);
        float u79=abs(dot(dock79,vec2(-.216724,-.976233)));
        if(min(abs(u79-.831),abs(u79-2.497))<.071 && point.y<.51 && side.x>.95 && dye.r>.46)
            result+=vec3(.651,.497,.228)*night;
    }
    if(exterior && point.y<.52 && point.y>.41 && abs(point.x-10.53)<2. && abs(point.z+93.77)<.432){
        float grain79=noise56(point.xz*vec2(3.65,81.));
        float tone79=.72+.56*grain79+.084*sin(point.z*92.4);
        result=vec3(.501,.304,.179)*tone79*(1.-.741*night)*(.641+.359*side.y);
    }
    if(exterior && point.x>223.99 && point.x<370.28 && point.z> -10.1 && point.z< -3.77){
        if(kind==6. && point.y>.155 && point.y<.825 && point.z>= -4.64 && point.z<= -3.83){
            float run79=point.z+.817*point.y;
            float ring79=noise56(vec2(71.4*point.x,run79*5.4));
            float fade79=1.-smoothstep(.015,.095,span);
            result*=.918+fade79*(ring79-.5)*.382;
            result*=.73+.27*smoothstep(.172,.444,point.y);
        }
        if(point.x>342.98 && point.x<370.055 && abs(point.z+9.748)<.021 && side.z>.968 &&
           ((point.y>4.22 && point.y<5.89) || (point.y>9.588 && point.y<12.961))){
            float return79=point.y>9.?12.954:5.889;
            float recess79=smoothstep(0.,1.45,return79-point.y);
            result*=mix(vec3(.337,.346,.364),vec3(.766,.727,.687),recess79);
            result+=night*vec3(.275,.178,.033)*exp(-3.4*abs(return79-point.y));
        }
    }
    // 4146, 3838, 4979: local finish corrections. Restrict them to
    // the actual slab, slit and runner instead of retinting all props.
    if(point.x< -277.9 && point.x> -313.96 && abs(point.z+58.826)<1.565 && point.y<.221){
        if((point.x< -299.929 || point.x> -286.761) && point.y>.099 && abs(face.y)>.92)
            result*=vec3(.858,.905,.961);
        if(abs(point.x+313.534)<.019 && abs(point.z+59.457)<.165 && abs(point.y-.159)<.044)
            result+=vec3(.77,.56,.292)*night;
    }
    if(abs(point.z+174.385)<1.1 && point.y>4.23 && point.y<19.061 && abs(point.x-129.888)<5.012){
        if(abs(point.x-129.888)<.397 && point.z> -173.484 && kind==9.){
            float level71=floor((point.y-4.25)/3.73);
            result=result*vec3(.427,.572,.621)+vec3(.011,.017,.029)*(level71+1.)*(1.-night);
        }else if(kind==5. && point.z< -174.36 && abs(face.z)>.94)
            result*=vec3(1.094,1.015,.931)*(1.-.047*noise56(point.xy*vec2(12.6,.68)));
    }
    if(abs(point.x+149.547)<4.80 && abs(point.z-151.384)<.842 && abs(point.y-.695)<.003)
        result*=vec3(.549,.416,.364);
    if(kind==40.)result=mix(result,vec3(1.,.86,.623),.39+.58*night);
    if(campus_eye26.w>0. && exterior && level && night<.5){
        // A separate contact term remains legible on the dappled paving.
        float silhouette=runner28(point,sun)*(1.-cloud28.x*.89);
        result=mix(result,result*vec3(.374,.488,.647),.8*silhouette);
    }
    if(lip>.001)result=mix(result,shoreWater,lip);
    if(exterior && point.x< -318. && point.x> -337. && abs(point.z-98.33)<3.8 && point.y<2.75){
        // Seven treads per end meet a shallow arch. The cap shadow
        // tracks the arch, with no extra pools of light at the old steps.
        vec2 d45=point.xz-vec2(-327.46,98.33);
        vec2 uv45=abs(vec2(dot(d45,vec2(.98188,-.18949)),dot(d45,vec2(.18949,.98188))));
        if(uv45.y<1.18 && uv45.x<6.38){
            float ground45=.148+1.078*max(0.,1.-pow(uv45.x/6.32,2.));
            float joist45=abs(fract(uv45.x/1.58+.5)-.5)*1.58;
            float room45=max(.0,.953-uv45.y);
            float below45=max(.0,point.y-ground45-.176);
            float post45=exp(-16.*joist45*joist45-6.32*room45*room45-6.42*below45);
            if(point.y<ground45+.067)
                result*=1.-.23*smoothstep(.638,1.,uv45.y)-.215*post45;
        }
    }
    if(exterior && point.x> -85. && point.x< -46. && point.z> -56. && point.z<84.){
        if(point.y<.682 && side.y>.8 && (kind==3. || kind==5. || kind==11. || kind==4.)){
            vec2 stone47=point.xz;
            float course47=1.-smoothstep(.06,.074+span,abs(fract((point.z+.177)/3.84+.5)-.5)*3.84);
            float grain47=(hash26(floor(stone47/vec2(.76,.376)))-.5)*.067;
            float return47=1.-smoothstep(-71.35,-57.7,point.x);
            float well47=exp(-.21*abs(point.x+59.13))*smoothstep(-9.09,-8.79,point.z)*(1.-smoothstep(78.14,78.36,point.z));
            float plain47=.917+grain47-.103*course47-.08*return47-.095*well47;
            if(point.z>30.578 && point.z<42.398 && point.x< -67.42 && point.y>.633){
                float nearDoor=1.-smoothstep(.9,3.48,length(point.xz-vec2(-72.,39.018)));
                plain47=1.115+grain47-.137*nearDoor*smoothstep(.4,.67,noise56(point.xz*2.47));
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
            result=mix(vec3(.181,.178,.163),vec3(.419,.405,.378),sqrt(crest47));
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
        if(abs(point.x+314.)<13.1 && abs(point.z+68.37)<4.9 && point.y>.055 && point.y<.532){
            // Fine and coarse broken granite. Fade the small grains first
            // so a low view down the slab row does not sparkle in motion.
            vec2 grit77=point.xz+point.y*vec2(1.81,.933);
            float fleck77=(hash26(floor(grit77*116.))-.5)*(1.-smoothstep(.004,.022,span));
            float grain77=(hash26(floor(grit77*42.))-.5)*(1.-smoothstep(.012,.054,span));
            float wash77=noise56(grit77*3.62)-.5;
            result*=vec3(1.067,1.014,.947)*(1.+.36*fleck77+.22*grain77+.124*wash77);
            if(abs(point.x+314.)<12.409 && abs(point.z+68.37)<4.209){
                float line53=1.-smoothstep(.004,.023+span,abs(point.y-.441));
                result*=mix(vec3(.56,.552,.539),vec3(1.),smoothstep(.435,.465,point.y));
                result+=vec3(.045,.036,.029)*line53*fade;
            }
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
