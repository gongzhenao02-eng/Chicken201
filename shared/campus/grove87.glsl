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
            if(family41==4. || family41==5.)summer*=vec3(.897,.945,1.066);
            if(family41==2.)summer*=vec3(.94,1.025,1.06);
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
            if(family41==1.||family41==6.)summer*=vec3(.907,.954,.981);
            // Limit fluorescent yellow on the upper planes. Differentiate
            // waxy evergreen shoots and the cooler, drooping willow skirt.
            summer=mix(summer,vec3(.47,.83,.51)*v,.14*(1.-lift));
            if(family41==2.)summer*=vec3(.88,1.015,.93);
            if(family41==6.)summer*=vec3(.722,.877,.868);
            if(family41==1.)summer*=vec3(.842,.954,.938);
            if(family41==4.)summer*=vec3(1.138,1.059,.79);
            if(family41==7.)summer*=vec3(.761,.898,.944);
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
            c+=vec3(.038,.026,.002)*sunlit*lift*edge43*shoot43;
        }else if(family41==8. && c.r>c.g && c.b>c.g*.77){
            c=mix(c,vec3(.981,.751,.715),.23*lift);
            c*=.78+.236*sunFace;
        }else{
            c*=mix(vec3(.435,.507,.61),vec3(.95,.895,.781),.48*lift+.36*sideSun+.16*smoothstep(.0,.81,p.y));
        }
    }else{
        c*=mix(vec3(.704,.771,.878),vec3(1.027,.997,.944),smoothstep(.0,1.41,p.y));
    }
    float humidity=cloud28.w;
    float d=max(0.,dist-3.);
    float fog=1.-exp(-d*(.00071+.0037*humidity+.020*humidity*humidity));
    vec3 sky=mix(rim28.rgb,vec3(.83,.882,.896),.51*humidity*(1.-cap28.w));
    c*=1.-cloud28.x*.26;
    return mix(c,sky*sky,fog);
}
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
