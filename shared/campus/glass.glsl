// Four clear end lights (037/5056) turn the corner separately from the
// three arched door bays. The dark coating still admits a view across.
vec4 pavilion33(vec3 p, vec3 normal33){
    vec3 v=normalize(p-eye28.xyz);
    vec3 n=normalize(normal33);
    vec3 ray=reflect(v,n);
    float grazing=pow(1.-clamp(abs(dot(v,n)),0.,1.),4.);
    float night=cap28.w;
    float ripple=sin(dot(p.xz,vec2(1.13,.79))+.84*sin(p.x*.21-p.z*.53));
    float sky=smoothstep(-.04,.19,ray.y+.007*ripple);
    vec3 horizon=mix(rim28.rgb,cap28.rgb,smoothstep(.015,.71,ray.y));
    vec3 pool=mix(vec3(.082,.116,.123),rim28.rgb,.063+.023*ripple);
    pool=mix(pool,vec3(.032,.064,.089),night);
    vec3 film=mix(pool,horizon*vec3(.517,.549,.591),sky);
    float spec=clamp(dot(ray,normalize(sun28.xyz)),0.,1.);
    float sun=(.22*pow(spec,31.)+.69*pow(spec,206.))*(1.-night)*(1.-cloud28.x);
    // Reflected stone bays and trees stop at the actual opposite bank.
    float t=abs(ray.x)>.01?((ray.x<.0?-244.91:-148.03)-p.x)/ray.x:999.;
    float dst=abs(ray.z)>.01?((ray.z<.0?-89.:53.91)-p.z)/ray.z:999.;
    vec3 hit=p+min(t,dst)*ray;
    float u=t<dst?hit.z:hit.x;
    float shadow=smoothstep(.0,1.84,hit.y)*(1.-smoothstep(14.49,16.03,hit.y));
    float mull=abs(fract((u+1.47)/4.512)-.5);
    float band=abs(fract((hit.y-.435)/3.716)-.5);
    float frame=max(smoothstep(.31,.382,mull),smoothstep(.404,.453,band));
    vec3 facade=mix(vec3(.093,.144,.167),vec3(.458,.461,.434),frame);
    facade=mix(facade,vec3(.061,.083,.054),1.-smoothstep(2.4,4.725,hit.y+.497*sin(u*1.31)));
    film=mix(film,facade,shadow*.321*(1.-night));
    float eave=smoothstep(3.36,5.33,p.y+max(ray.y,0.)*.783);
    film=mix(film,vec3(.059,.079,.087),.603*eave);
    film+=vec3(1.,.888,.738)*sun;
    float alpha=.421+.093*sky+.078*cloud28.y+.349*grazing+.197*sun+.076*eave;
    // One lower blind, seen from outside the east end. This is part
    // of the pane, so no second opaque sheet can obscure the light.
    if(n.x>.91 && p.z< -15.888 && p.z> -18.655){
        float shade=smoothstep(1.059,1.079,p.y)*(1.-smoothstep(3.137,3.17,p.y));
        film=mix(film,vec3(.442,.451,.439)*(.632+.023*cos(p.z*79.)),.672*shade);
        alpha+=.213*shade;
    }
    // Amber spill between real stiles. The blind, framing, and contents
    // remain visible. The 2.877 m / 3.709 m rails break up the reflection.
    float u71=abs(n.x)>.91?p.z+15.78:p.x+200.09;
    float bay71=.5+.5*cos(u71*1.086);
    float rail71=min(abs(p.y-2.877),abs(p.y-3.709));
    float lamps71=.42+.28*bay71+.25*exp(-rail71*3.1)+.26*exp(-abs(p.y-.75)*2.);
    vec3 room71=vec3(1.,.737,.419)*lamps71*(.88+.12*cos(u71*7.241));
    film=mix(film,room71+film*.241,night*(.96-.31*grazing));
    return vec4(film,clamp(alpha+night*.123,.17,.93));
}
