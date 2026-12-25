// family41 == 0 for low perennial beds, 1..7 for the surveyed crown
// families in bloom.py, 8 for the magnolia flower mesh. p is the rotated
// offset in world metres so the sun-facing side stays fixed across instances.
vec3 sway57(vec3 v,vec3 p,vec3 origin,vec2 coords,vec2 wind,float family,vec3 pigment){
    // One gust travels across the avenue. Fast flutter is limited to blade tips.
    float gust=wind.x*1.28+dot(origin.xz,vec2(.241,.139));
    float wave=sin(gust)+.28*sin(gust*2.03+v.y*.41);
    float amount=family==2.?1.32:(family==7.?.65:1.);
    float anchored=family>.5?smoothstep(1.41,5.7,v.y):smoothstep(.034,.59,v.y)*.39;
    float tip=coords.x>.004?coords.y:0.;
    float flutter=sin(wind.x*3.62+dot(p,vec3(1.41,.69,.77)));
    return wind.y*amount*vec3(.044*anchored*wave+.023*tip*flutter,
        .018*tip*flutter,.018*anchored*sin(gust*.76)+.014*tip*flutter);
}
vec3 foliage28(vec3 pigment,vec3 p,vec3 origin,float leaf,float dist){
    vec3 c=pigment;
    float sunlit=(1.-cap28.w)*(1.-cloud28.x*.81);
    if(leaf>.5){
        float lift=smoothstep(.28,4.87,p.y);
        float sideSun=smoothstep(-1.76,1.92,dot(p.xz,sun28.xz));
        float seed=.5+.5*sin(dot(origin.xz,vec2(2.17,.873)));
        float sunFace=lift*(.26+.74*sideSun);
        bool green=c.g>max(c.r*.88,c.b*1.09);
        if(green){
            float v=dot(c,vec3(.24,.68,.08));
            // A cool canopy interior, with translucent outer foliage.
            vec3 summer=mix(c*vec3(.765,.892,.867),vec3(.675,1.057,.619)*v,.18);
            summer*=interior86;
            // Distinct mantle and shaded inner wood. Distant crowns retain
            // their silhouette without an extra texture or wind pass.
            float shoot43=.5+.5*sin(dot(p,vec3(4.77,5.81,-3.91))+6.28*seed);
            float edge43=smoothstep(.12,2.41,length(p.xz));
            summer*=mix(vec3(.744,.828,.883),vec3(1.05,1.003,.93),.58*edge43+.42*shoot43);
            summer*=mix(vec3(.927,.997,1.03),vec3(1.092,.984,.899),seed);
            // Light transmitted through a second layer of smaller shoots.
            float speck44=sin(dot(p,vec3(13.21,7.14,-8.13))+seed*13.)*sin(dot(p,vec3(2.98,-9.44,11.91)));
            float rim44=smoothstep(.34,.89,speck44)*sunFace*sunlit;
            summer*=1.+.064*speck44+.053*shoot43-.046;
            summer+=vec3(.065,.054,.009)*rim44;
            summer*=mantle86;
            // Limit fluorescent yellow on the upper planes. Differentiate
            // waxy evergreen shoots and the cooler, drooping willow skirt.
            summer=mix(summer,vec3(.47,.83,.51)*v,.14*(1.-lift));
            summer*=wax86;
            bool redLeaf=family41==3. && origin.x>49. && origin.x<121.
                         && origin.z>79. && origin.z<89.;
            if(redLeaf)summer=mix(summer,v*vec3(1.47,.683,.441),.82);
            c=summer*(.84+.14*seed);
            if(era28.y==0.)c=mix(c,vec3(.825,1.226,.534)*v,.26+.31*lift);
            if(era28.y==2.){
                float turn=clamp(.49*seed+.35*lift+.16*sin(1.47*p.z+1.3*p.y),0.,1.);
                vec3 ochre=mix(vec3(1.59,.805,.148),vec3(1.99,1.34,.231),turn);
                vec3 russet=mix(vec3(1.126,.51,.162),vec3(1.76,.444,.098),turn);
                // 049/3699, the existing retained oaks beside the long
                // sport-hall window. canopy4 uses family 5 in both clients. Change the blades only, never the stems.
                if(family41==5. && origin.x>225. && origin.x<267. && origin.z> -6.1 && origin.z< -5.3)
                    c=mix(vec3(.469,.193,.108),vec3(.945,.265,.122),turn)*(v+.051);
                else if(family41==4.)c=ochre*(v+.043);
                else if(family41==5.)c=mix(c,russet*(v+.041),.52+.46*turn);
                else if(family41==7.)c=russet*(v+.038);
                else if(family41==2. || family41==3.)c=mix(c,ochre*v,.11+.42*turn);
                else c*=vec3(1.09,.92,.817);
                // The red court row is interleaved with deeper green backing trees.
                // Restrict the change to autumn and to the two rows outside the fence.
                // The same origin is stable for the near, distant, horizon and ridge mesh.
                vec2 rel87=origin.xz-vec2(-276.045,128.975);
                float across87=abs(dot(rel87,vec2(.9809,-.1945)));
                float along87=abs(dot(rel87,vec2(.1945,.9809)));
                if((family41==4. || family41==5.) && across87>15. && across87<27. && along87<24.){
                    float tip87=clamp(.16+.34*turn+.29*shoot43+.23*edge43,0.,1.);
                    vec3 copper87=mix(vec3(.655,.071,.038),vec3(2.39,.287,.074),tip87);
                    copper87=mix(copper87,vec3(2.18,.726,.148),.36*seed*shoot43);
                    vec3 crown87=copper87*(v+.033)*(.72+.23*shoot43);
                    if(across87>20. && seed<.53)crown87=summer*vec3(.964,.89,.72);
                    c=mix(c,crown87,.96+.035*seed);
                }
                // F325, F353 and F383. Low rust-orange crowns wrap the
                // gate lane and continue along the exposed southern verge.
                bool gateEast=origin.x>209. && origin.x<260. && origin.z>161.2 && origin.z<178.6;
                bool gateWest=origin.x>83. && origin.x<115. && origin.z>159.4 && origin.z<172.6;
                if(gateEast||gateWest){
                    float autumn=clamp(.254+.32*seed+.34*edge43+.116*shoot43,.15,1.);
                    vec3 ochre92=mix(vec3(.894,.144,.045),vec3(2.291,.631,.11),turn);
                    float colour92=sin(origin.x*2.131+origin.z*.212);
                    ochre92=mix(ochre92,vec3(2.54,1.161,.192),.49*smoothstep(.23,.97,colour92));
                    float amount=gateEast?.986:mix(.38,.938,smoothstep(-.17,.938,colour92));
                    c=mix(summer*.67,(v+.018)*ochre92*(.586+.62*autumn),amount);
                }
                // F1048-1106. The sheltered shore and atrium forecourt
                // are olive-green with translucent darker inner branches.
                bool lake92=origin.x> -256. && origin.x< -143. && origin.z> -99. && origin.z< -15.;
                bool south92=origin.x> -199. && origin.x< -111. && origin.z>153. && origin.z<198.;
                if(lake92||south92){
                    float gold92=.084+.194*seed+.161*turn;
                    vec3 olive92=mix(summer,vec3(.981,1.176,.436)*v,gold92);
                    c=olive92*vec3(.861,.867,.839)*(.866+.133*shoot43);
                }
                // F816-1046: red maple-sized crowns just outside the
                // water court, contrasted with sheltered green tree wells.
                if(origin.x> -55.78 && origin.x< -53.68 && abs(origin.z-7.)<74.){
                    float maroon=smoothstep(-.37,.28,sin(origin.z*.759));
                    vec3 coral=mix(vec3(1.336,.303,.214),vec3(1.89,.821,.322),turn);
                    c=mix(c,coral*(v+.076),.858+.08*maroon);
                    if(abs(origin.z-43.66)<1.03)c=mix(c,v*vec3(1.37,.126,.163),.862);
                }
                if(origin.x> -24. && origin.x<31.8 && abs(origin.z-7.1)>22.5 &&
                   origin.z> -52.661 && origin.z<66.2){
                    vec3 olive=mix(summer,v*vec3(1.24,1.39,.451),.181+.246*turn);
                    c=olive*(.758+.193*lift+.238*edge43);
                }
                if(origin.x>39.91 && origin.x<126.71 && origin.z> -7.2 && origin.z<25.56){
                    float first=clamp(.54-.41*cos(origin.x*.624)+.127*sin(p.z),.105,1.);
                    c=mix(summer*vec3(.789,.857,.66),c*vec3(1.04,.851,.762),first);
                }
                // Light passes through the narrow gold crowns along the west edge of the lawn.
                if(family41==4. && origin.x>86. && origin.x<135. && origin.z>88. && origin.z<151.)
                    c=mix(c,vec3(2.08,1.117,.136)*(v+.032),.49+.32*edge43);
                if((family41==1. || family41==6.) && origin.z>157. && origin.z<234. && origin.x>80. && origin.x<247.)
                    c*=mix(vec3(.67,.832,.84),vec3(.92,1.081,.93),.43*seed+.57*edge43);
            }
            if(era28.y==3.){
                c=mix(c*vec3(.71,.757,.813),vec3(.86,.773,.415)*v,family41<.5?.52:.091);
                if(family41==2.&&origin.x< -293.&&origin.z>28.&&origin.z<170.){
                    float tint=clamp(.54+.24*lift+.27*sin(origin.x+4.*seed),.0,1.);
                    c=mix(c,v*vec3(1.16,1.077,.521),.52*tint);
                }
            }
            c*=mix(vec3(.49,.651,.767),vec3(1.163,1.097,.937),.41*lift+.59*sunFace);
            c+=vec3(.031,.032,.005)*sunFace*sunlit*(.55+seed)*(1.+rim28.w);
            c+=vec3(.032,.021,.002)*sunlit*lift*edge43*shoot43;
            // Skylight in the shaded interior is weaker and cooler than
            // transmission through a sunward edge. Use the same response
            // on the card, twig and silhouette meshes.
            float mantle92=.44*sideSun+.35*shoot43+.21*edge43;
            c*=mix(vec3(.44,.51,.49),vec3(1.16,1.087,.876),mantle92);
            if(era28.y==2.){
                if((family41==4.||family41==5.)&&origin.z>145.&&origin.z<177.)
                    c*=vec3(1.04,.69,.58);
                if(family41==5.&&origin.x>205.&&origin.x<245.&&origin.z>96.&&origin.z<122.)
                    c*=vec3(.736,.84,.86);
                if(origin.x< -236.&&origin.z>6.&&origin.z<212.){
                    vec2 sw=origin.xz-vec2(-276.045,128.975);
                    float u=dot(sw,vec2(.9794,-.2018));
                    float z=abs(dot(sw,vec2(.2018,.9794)));
                    // North and east of the two red rows the crowns stay
                    // mostly green. Keep the darker understorey distinct.
                    bool outside=u< -29.8||u>13.8||z>36.;
                    if(outside){
                        // Keep the shaded evergreen mantle behind the
                        // taller, narrow row of deciduous trees.
                        float russet92=smoothstep(.159,.927,seed)*(.71+.29*shoot43);
                        vec3 wax=summer*vec3(.742,.792,.532)*(.61+.51*shoot43+.177*sunFace);
                        float hold=u>13.8&&u<18.&&z<19.?.827:.96;
                        c=mix(c*vec3(.879,.543,.386),wax,hold-.269*russet92);
                    }else if((u< -13.6&&z<24.)||(origin.z>153.&&origin.z<165.&&family41>3.5)){
                        // The two red rows have shadowed trunks and small
                        // warm sprays on the tips. Keep the stems pale.
                        float tint92=.5+.5*cos(.648*origin.z-.721*origin.x);
                        float tip92=.17*shoot43+.25*edge43+.156*seed+.42*sunFace;
                        vec3 red=mix(vec3(.733,.077,.041),vec3(2.214,.194,.066),tint92);
                        red*=v*(.271+shoot43*.407+.648*sunFace);
                        c=mix(summer*vec3(.317,.377,.213),red,
                              clamp(.228+.84*tip92,.14,.967));
                    }
                }
                // F004/035/058. Only the exposed road-facing crowns turn
                // red and yellow. Keep the green backdrop and low hedge.
                bool warmBend=(origin.x>65. && origin.x<67. && origin.z>176. && origin.z<177.) ||
                    (origin.x>69. && origin.x<82. && origin.z>165. && origin.z<172.) ||
                    (origin.x>84. && origin.x<111. && origin.z>162.46 && origin.z<168.2);
                if(warmBend && family41>.5){
                    float copper=.5+.5*sin(.831*origin.x-.28*origin.z+1.218);
                    copper*=1.-smoothstep(87.,94.,origin.x);
                    float tips=.274*shoot43+.318*edge43+.408*sideSun;
                    vec3 autumn=mix(vec3(1.854,.167,.041),vec3(2.32,1.126,.164),.81*copper+.15*tips);
                    vec3 foliage=autumn*(v+.063)*(.424+1.259*tips)*(.593+.527*lift);
                    c=mix(summer*.556,foliage,.767+.216*sunFace);
                }
                // F004..125. A deeper overlapping evergreen mantle
                // flanks the landing. Light catches the higher eastern
                // tips, with a few bright deciduous crowns to the west.
                bool waterEdge=origin.z>257.&&origin.x>65.&&origin.x<273.;
                bool belt=origin.z>213.||(origin.x< -301.&&origin.z>79.);
                if(belt && family41>.5){
                    float side92=smoothstep(-1.16,3.41,dot(p.xz,sun28.xz)+.57*p.y-3.21);
                    float tips92=.68*side92+.18*shoot43+.14*edge43;
                    float lime=smoothstep(.403,.888,tips92)*sunlit;
                    float slope=smoothstep(-2.091,2.81,dot(p.xz,sun28.xz)-.271*p.y+2.05);
                    float outer=smoothstep(2.64,8.716,p.y);
                    float shelter=mix(.347,.832,.345*seed+.655*slope)*(.535+.465*outer);
                    vec3 dark=summer*vec3(.175,.221,.157)*(.513+.713*shoot43+.173*lift);
                    vec3 top=(v+.023)*mix(vec3(.444,.713,.219),vec3(.801,.934,.176),seed);
                    top*=.538+.786*shoot43+.31*sunFace;
                    if(waterEdge&&origin.x>131.86&&origin.x<146.5)
                        top*=mix(vec3(1.),vec3(2.04,1.08,.493),.764+.236*shoot43);
                    float amber=mix(.116,.876,step(.618,seed))*float(family41==4.||family41==5.);
                    if(!waterEdge)top=mix(top,vec3(1.441,.395,.079)*(v+.011),amber);
                    // Low-angle sun catches the high outer shoots. The
                    // trunks and the lower riverbank stay in deep shade.
                    if(waterEdge){
                        float landing=smoothstep(81.,111.,origin.x)*(1.-smoothstep(140.,147.,origin.x));
                        float exposure=landing*lime*outer;
                        top*=mix(vec3(.849,.846,.815),vec3(1.478,1.183,.728),exposure);
                        if(origin.x>133.&&origin.x<142.)top*=vec3(1.591,1.13,.623);
                        lime*=.467+.533*slope;
                        shelter+=.355*exposure;
                    }
                    c=mix(dark,top,lime)*(.62+.285*shoot43+.184*seed)*shelter;
                    c*=.871+.302*speck44+.194*shoot43;
                    if(origin.x< -301.&&origin.z>87.&&origin.z<163.)
                        c*=vec3(.776,.918,.747);
                    if(origin.x>185.&&origin.z>257.)c*=vec3(.701,.806,.713);
                    if(!waterEdge&&origin.z>222.){
                        c*=vec3(.72,.687,.495);
                        c+=vec3(.084,.033,.007)*amber*lime*shoot43;
                    }
                }
            }
            // The ground cover is below a metre. A 4.87 m crown
            // gradient makes every leaf an unlit root, especially
            // by the canal. Keep moss, young shoots and winter stems.
            if(family41<.5){
                float bud=smoothstep(.009,.497,p.y);
                vec3 herb=mix(pigment,vec3(.568,1.041,.573)*v,.19);
                herb*=mix(vec3(.412,.56,.537),vec3(1.23,1.095,.928),bud);
                if(era28.y==2.)herb*=vec3(1.139,.928,.74);
                if(era28.y==3.)herb=mix(herb,v*vec3(1.04,.944,.61),.55);
                herb*=.754+.302*shoot43+.227*seed+.18*sideSun;
                if(origin.x>212.8&&origin.x<232.92&&origin.z>145.23&&origin.z<147.71)
                    herb*=vec3(.418,.361,.294);
                // F035/353/1431: russet clumps interrupt the low,
                // green edge of the diagonal walk. Keep the spring shoots.
                bool groveBed=(origin.x>108.4 && origin.x<119. && origin.z>142.8 && origin.z<145.52) ||
                    (origin.x>125.7 && origin.x<128.51 &&
                     ((origin.z>127.7 && origin.z<137.96) || (origin.z>102.15 && origin.z<111.95)));
                if(groveBed && era28.y==2.){
                    vec3 dry=mix(vec3(.719,.061,.019),vec3(1.856,.583,.118),.47*seed+.53*shoot43);
                    herb=mix(herb,dry*(v+.042)*(.592+.643*bud)*(.91+.307*speck44),smoothstep(.099,.472,p.y));
                }
                c=mix(c,herb,.918);
            }
        }else if(family41==8. && c.r>c.g && c.b>c.g*.77){
            c=mix(c,vec3(.981,.751,.715),.23*lift);
            c*=.78+.236*sunFace;
        }else{
            c*=mix(vec3(.435,.507,.61),vec3(.95,.895,.781),.48*lift+.36*sideSun+.16*smoothstep(.0,.81,p.y));
            // In the open stand most of what remains above the white
            // collars in October is warm bark and scattered russet tips.
            if(family41==4. && origin.x>87. && origin.x<130. && origin.z>93. && origin.z<146.){
                float warmth=(.4+.6*sideSun)*(.43+.57*lift)*sunlit;
                c*=vec3(1.11,1.035,.912);
                c+=vec3(.189,.093,.04)*warmth;
            }
        }
    }else{
        c*=mix(vec3(.704,.771,.878),vec3(1.027,.997,.944),smoothstep(.0,1.41,p.y));
    }
    float humidity=cloud28.w;
    float d=max(0.,dist-3.);
    // A distance-only white lift washes the mass of the copse out
    // before the individual branches resolve. Keep the actual haze
    // profile for wet weather and the far horizon.
    float dry=leaf>.5?mix(.000078,.00029,smoothstep(290.,663.,d)):.00037;
    float fog=1.-exp(-d*(dry+.0037*humidity+.020*humidity*humidity));
    vec3 sky=mix(rim28.rgb,vec3(.83,.882,.896),.51*humidity*(1.-cap28.w));
    c*=1.-cloud28.x*.26;
    return mix(c,sky*sky,fog);
}
#ifndef DKU_LEAF_CARDS
// Offsets in local metres. The wing root stays on the body. Birds bank in
// a circle; butterflies dip over the same bed, ducks stay in their basin.
vec3 fauna28(vec3 p,vec3 origin,float specimen){
    if(era28.w<.01)return p;
    float seed=dot(origin.xz,vec2(.583,.912));
    float t=era28.x;
    float a=t*.297+seed*.053;
    if(specimen==1.){
        float bend=sin(t*19.4+seed);
        p.y+=abs(p.x)*(.62*bend+.14);
        p.x*=1.-.211*abs(bend);
        p+=vec3(.68*sin(3.2*a),.39*sin(5.3*a)+.134*sin(12.*a),.69*cos(4.*a));
    }else if(specimen==2.){
        float beat=sin(t*9.7+seed)*(.42+.39*sin(4.*a));
        p.y+=abs(p.x)*(.3+beat)+p.x*.24;
        float u=sin(a), v=cos(a);
        p.xz=vec2(p.x*v-p.z*u,p.x*u+p.z*v);
        p+=vec3(10.6*v,.91*sin(a*2.3),10.6*u);
    }else if(specimen==3.){
        if(abs(origin.z+37.)<1.){
            // Undo the instance yaw for a common moving centre. Keep
            // the beaks tangent to the arc and the group in open water.
            float yaw=origin.x> -187.9?.2:(origin.x> -188.8?.417:.053);
            float size=origin.x> -187.9?.781:(origin.x> -188.8?.626:.594);
            float turn=t*.063;
            vec2 arc=vec2(6.383*cos(turn),2.438*sin(turn));
            float theta=atan(6.383*sin(turn),2.438*cos(turn))+yaw;
            float ca=cos(theta),sa=sin(theta);
            p.xz=vec2(ca*p.x-sa*p.z,sa*p.x+ca*p.z);
            p.xz+=vec2(arc.x*cos(yaw)-arc.y*sin(yaw),arc.x*sin(yaw)+arc.y*cos(yaw))/size;
            p.y+=.019*sin(2.131*t+seed);
            return p;
        }
        float u=sin(a), v=cos(a);
        p.xz=vec2(p.x*v-p.z*u,p.x*u+p.z*v);
        p+=vec3(.866*v,.018*sin(3.2*t+seed),.866*u);
    }
    return p;
}
#endif
