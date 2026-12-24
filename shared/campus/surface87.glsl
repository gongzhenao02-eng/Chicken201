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
    float stripeAA87=max(.035,min(.48,.48*px));
    float stripe=smoothstep(-stripeAA87,stripeAA87,sin(3.14159265*13.*pitch.y/51.23));
    vec3 grass=mix(vec3(.189,.385,.178),vec3(.389,.571,.214),stripe);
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
    float paint=traceJade(border,.066,aa);
    if(border<0.){
        vec2 end=vec2(side.x,51.23-side.y);
        float box=max(end.x-20.15,end.y-16.5);
        float smallBox=max(end.x-9.16,end.y-5.5);
        float spot=length(end-vec2(0.,11.));
        float circle=min(abs(length(pitch)-9.15),abs(spot-9.15)*step(16.5,end.y)+step(end.y,16.5));
        float line=min(min(abs(box),abs(smallBox)),min(side.y,circle));
        // Corner arcs are measured from the painted pitch corners, not from
        // the rotated track frame. The penalty arc stays outside the box.
        vec2 corner87=vec2(33.264-side.x,end.y);
        if(max(corner87.x,corner87.y)<1.4)line=min(line,abs(length(corner87)-1.));
        paint=max(paint,traceJade(line,.064,aa));
        paint=max(paint,traceJade(min(spot,length(pitch)),.174,aa));
    }
    grass=mix(grass,vec3(.929,.955,.811),paint*.895);
    float lane=clamp(((sprint<0. ? p.x:r)-35.474)/1.18845,0.,sprint<0.?7.999:5.999);
    float grain=.057*fibres.r+.104*speck.g+.044*fibres.g;
    if(px<.032)grain+=(hash56(floor(149.*p))-.5)*.111*(1.-smoothstep(.004,.028,px));
    vec3 rubber=mix(vec3(.653,.239,.213),vec3(.687,.274,.244),mod(floor(lane),2.));
    // A slightly lighter strip follows the direction of travel. Keep it
    // periodic through the bend and exclude the apron beyond the lanes.
    float foot87=1.-smoothstep(.09,.44,abs(fract(lane)-.5));
    rubber+=vec3(.029,.018,.013)*foot87*(1.-smoothstep(.086,.37,px));
    rubber+=grain;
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
    float halfPx87=clamp(.44*px,.004,.46);
    float lineDist87=min(arcLine+offset,straight);
    float marking=clamp((.039+halfPx87-lineDist87)/(2.*halfPx87),0.,min(1.,.039/halfPx87));
    if(sprint<.09){
        float trans=min(min(abs(p.y-56.54),abs(p.y-66.25)),abs(run));
        float relay=max(abs(mod(p.y+41.282,10.)-5.)-.026,straightLine-.129);
        marking=max(marking,max(traceJade(trans,.064,aa),1.-smoothstep(-aa,aa,relay)));
        float yellow=max(abs(p.y-14.66)-.033,.273-straightLine);
        if(p.y>14.66)yellow=min(yellow,max(abs(p.x-36.0682)-.038,abs(fract(p.y)-.5)-.144));
        // F2678, F2713. Leave fw61Start's two sets of numerals exposed.
        // A short transverse stroke on the approach side brackets each number.
        float top87=max(abs(p.y+39.432)-.031,.196-straightLine);
        marking=max(marking,1.-smoothstep(-aa,aa,top87));
        // F2740, F2766. The dashed yellow guide lies between the third
        // and fourth white boundaries from the turf. Keep it separate from
        // the existing lane-one guide near the opposite end of the straight.
        if(p.y> -31.25 && p.y<13.25 && p.x>37.89 && p.x<39.026){
            vec2 guide87=vec2(p.x-38.445125,p.y+31.25);
            float dash87=max(abs(guide87.x)-.032,abs(fract(guide87.y)-.5)-.165);
            float mark87=abs(mod(guide87.y+4.5,10.)-5.);
            float triangle87=max(abs(guide87.x-.197)-.097,mark87-.84*(.296-guide87.x));
            yellow=min(yellow,min(dash87,triangle87));
        }
        rubber=mix(rubber,vec3(.996,.798,.395),1.-smoothstep(-aa,aa,yellow));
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
    vec3 base=vec3(.573,.218,.193)+grain;
    rubber=mix(rubber*vec3(.812,.814,.84),base,smoothstep(42.51,42.68,r)*smoothstep(-aa,aa,sprint));
    // Beyond the lane paint the same plain rubber covers the whole
    // crescent. No negative lane repeats or chequered starting carpet.
    rubber=mix(base,rubber,smoothstep(35.24-aa,35.33+aa,r));
    vec3 result=mix(grass,rubber,smoothstep(-aa,aa,min(football,wedge)));
    // The damp rubber crescent beyond the grass tip, 3623. Keep it
    // flush with the lanes. It fades with surface moisture.
    if(cloud28.z>.018 && p.y< -70.1 && p.x> -9. && p.x<10. && r<35.31){
        vec2 q=(p-vec2(.72,-72.918))/vec2(6.97,1.27);
        float edge=length(q)+.068*sin(3.74*p.x+1.19*p.y)+.109*speck.g+.049*fibres.r;
        float damp=(1.-smoothstep(.878-aa,1.039+aa,edge))*cloud28.z;
        vec3 sheen=mix(result*.48,cap28.rgb,.14*(1.-smoothstep(.721,.97,edge)));
        result=mix(result,sheen,damp);
    }
    result=mix(result,vec3(.957,.946,.908)+grain*.65,marking*(1.-smoothstep(.39,1.1,px)));
    // 3564–68. Individual drain slots follow arc length on the bends and
    // run parallel to the hedge on the straight. No raised collision seam.
    float arc=41.282+r*atan(bend,max(a.x,.01));
    float along=bend>0.?arc:a.y;
    float slot=1.-smoothstep(.103,.121+aa,abs(mod(along,.497)-.2485));
    float inner=traceJade(r-35.31,.024,aa);
    float outer=traceJade(verge+.195,.021,aa);
    if(p.x>33.77 && p.y> -62.72 && p.y<73.84){
        outer=traceJade(point.x-363.234,.025,aa);
        if(p.y>41.282 && p.x>35.232)inner=0.;
    }
    result=mix(result,vec3(.147,.126,.128),max(inner,outer)*slot*(1.-smoothstep(.056,.145,px)));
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
    float quarry=(id-.5)*.067+.032*(hash26(block*.141)-.5);
    // Adjacent flags are sawn from the same stone. Limit tile-to-tile
    // hue shifts and retain the individual grain, wear and joint depth.
    vec3 c=albedo+vec3(.009,.004,-.005)*(id-.5)*veil;
    float cool=1.-smoothstep(.015,.42,id);
    c*=mix(vec3(1.019,1.003,.984),vec3(.959,.969,.971),cool*veil);
    return c*(1.+grit+veil*(quarry-.56*max(lip.x,lip.y)+.129*max(rim.x,rim.y)-.067*wear));
}

// 59.6 and 72–75 seconds. Three patches of shorter, dried turf with
// two curving seams. Metres and placement are estimated from the path spacing.
vec3 cutLawn87(vec3 turf,vec2 world87,float width87,float seed87,float grain87){
    vec2 a=world87-vec2(166.13,69.8);
    a.x=abs(a.x);
    if(a.x>11.2 || abs(a.y)>8.9)return turf;
    float w=clamp(width87*.64,.035,.32);
    float z=(a.y+7.95)/15.9;
    float point87=a.x*.846+max(0.,a.y-1.9)*.42;
    float outer87=max(max(-a.y-7.95,a.x-10.25+1.27*z*z),point87+a.y-10.02);
    float split87=7.12*sqrt(max(0.,a.x*.101))-7.93;
    float gap87=max(.26-abs(a.y-split87),.234-a.x-1.6*max(a.y+6.14,0.));
    float contour=max(outer87,gap87)+.048*(grain87-.5);
    float inside87=1.-smoothstep(-w,w,contour);
    float rim87=1.-smoothstep(.05,.12+w,abs(contour));
    vec3 sunBleach=mix(vec3(.444,.426,.171),vec3(.718,.633,.321),clamp(.13+.44*seed87+.46*grain87,0.,1.));
    vec3 worn=mix(turf,turf*.65+sunBleach*.37,inside87);
    return worn*(1.-.225*rim87);
}

vec3 meadow57(vec2 p, float span, vec3 localGrain, float contact){
    float drift=noise56(p*.079+vec2(3.4,-1.5));
    float patchiness=noise56(p*.72+1.9*drift);
    float mown=sin(dot(p,vec2(1.324,.512))+.67*drift);
    bool quadGrass=p.x> -36.48 && p.x<29.55 && p.y> -52.2 && p.y<64.57;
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
    if(quadGrass){
        // 4952–56: low, continuously mown grass with irregular dry patches.
        // Leave the long straight borders to the ground mask, not a stripe.
        float dry=smoothstep(.35,.78,.46*drift+.54*patchiness);
        meadow=meadow*vec3(.64,.68,.68)+mix(vec3(.006,.039,.004),
            vec3(.074,.055,.022),dry)+.023*(patchiness-.5);
    }
    // 939–1058 and 1721–2260. Small mowing overlaps and an irregular dry shoulder.
        // Only tint fragments selected by the existing lawn mask. Never paint a curb on paving.
        if(p.x>135.7 && p.x<196.7 && p.y>39. && p.y<148.){
            vec2 strip87=vec2(abs(p.x-166.13),p.y);
            float edge87=smoothstep(26.45,30.39,strip87.x+.84*(patchiness-.5));
            float crop87=sin(.974*p.x+.029*p.y+.12*drift);
            float shade87=.5+.5*crop87;
            float straw87=smoothstep(.52,.85,patchiness*.59+drift*.41+.16*edge87);
            meadow*=vec3(.935,1.041,.813)*(.947+.06*shade87);
            meadow+=vec3(.084,.035,.002)*straw87;
            if(span<.058){
                vec2 cut87=vec2(p.x+.007*sin(p.y*19.),p.y+.023*patchiness);
                float blade87=noise56(cut87*vec2(43.,13.))-.5;
                meadow+=vec3(.162,.156,.058)*blade87*(1.-smoothstep(.009,.048,span));
            }
            meadow=cutLawn87(meadow,p,span,drift,patchiness);
        }
    if(era28.y==0.)meadow*=vec3(1.037,1.075,.93);
    if(era28.y==2.)meadow*=vec3(1.211,.966,.863);
    if(era28.y==3.)meadow=quadGrass ? meadow*vec3(1.04,.963,.85)+vec3(.021,.015,.004)
                                    : meadow*vec3(.915,.709,.657)+vec3(.187,.124,.089);
    // Shallow undulations in the roadside lawns; keep the formal quad unchanged.
    if(!quadGrass){
        float wash84=smoothstep(.39,.78,.46*patchiness+.54*drift);
        vec3 cool84=vec3(.063,.103,.022)*(wash84-.44);
        meadow+=cool84+vec3(.014,.016,.008)*sin(2.93*p.x+1.87*p.y+drift);
    }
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
    }else if(p.x>=121.58 && p.x<203.49 && abs(p.y-51.88)<3.6){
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
        uv=p-vec2(179.28,7.2);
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
        uv=p-vec2(179.28,7.2);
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
    // The only light sources in the IB well are the roof and far windows.
    // Floor edges, returns and the two sets of mullions occlude them in 3D.
    if(exterior && kind==5. && point.y>4.8 && point.y<15.93 && abs(point.x+149.177)<7.97 &&
       ((point.z>115.95 && point.z<124.5)||(point.z<149.68 && point.z>141.13))){
        bool south=point.z>132.;
        float d=south?149.384-point.z:point.z-116.246;
        float x=abs(point.x+149.177);
        if(side.y>.99 && abs(point.y-15.90)<.004){
            float open78=smoothstep(.0,1.02,min(min(d+.28,8.16-d),7.87-x));
            vec3 lit=mix(vec3(.496,.608,.632),vec3(.87,.94,.936),open78);
            lit*=1.-.19*cloud28.x;
            return mist28(mix(lit,vec3(.114,.171,.208)*(.62+.38*open78),night),depthJade);
        }
        if(side.z>.99 && abs(d-8.10)<.004){
            bool upper=point.y>13.;
            bool low=point.y<9.;
            float sill=upper?13.91:(low?6.39:10.17);
            float halfWidth=upper?6.69:(low?5.54:6.05);
            float clear=smoothstep(0.,.38,min(halfWidth-x,min(point.y-sill,sill+1.97-point.y)));
            float bay=floor((point.x+149.177)*6./halfWidth);
            float warm=.46+.54*smoothstep(-.61,.72,sin(bay*1.98+sill));
            vec3 day=mix(vec3(.309,.421,.452),vec3(.879,.946,.901),.27+.73*clear);
            day*=(upper?.39:(south?(low?.48:.69):(low?.95:.87)))*(1.-.17*cloud28.x);
            vec3 dusk=mix(vec3(.078,.137,.179),vec3(.883,.703,.465),
                          (upper?.18:.92)*warm*(.41+.59*clear));
            return mist28(mix(day,dusk,night),depthJade);
        }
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
                 point.x>222.49 && point.x<382.45 && point.z> -49.063 && point.z< -6.24 && point.y>.11){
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
                vec2 q=(point.xz-vec2(223.584,-6.622))/vec2(1.339,.531);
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
    bool readingWalk79=point.x>=121.58 && point.x<203.49 && abs(point.z-51.88)<3.6 && point.y<.091;
    if(exterior && level && (point.y<.0475 || (westInlay && point.y<.06) || readingWalk79) &&
       (walk41 || profile.x==1. || profile.x==2. || profile.x==3. || profile.x==11. || readingWalk79)){
        result=precinct43(result,point.xz,span);
    }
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
    result=material36(result,point,face,coord,kind,span,soak*cloud28.z,openness36);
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
    if(exterior && level && night<.5){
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
            float well47=exp(-.21*abs(point.x+59.13))*smoothstep(-17.5,-17.2,point.z)*(1.-smoothstep(78.14,78.36,point.z));
            float plain47=.917+grain47-.103*course47-.08*return47-.095*well47;
            if(point.z>26.46 && point.z<38.28 && point.x< -67.42 && point.y>.633){
                float nearDoor=1.-smoothstep(.9,3.48,length(point.xz-vec2(-72.,34.9)));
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
