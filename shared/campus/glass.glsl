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
    vec3 pool=mix(vec3(.087,.102,.106),rim28.rgb,.052+.014*ripple);
    pool=mix(pool,vec3(.032,.064,.089),night);
    vec3 film=mix(pool,horizon*vec3(.444,.465,.478),sky);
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
    // Across the pavilion the front and far panes both contribute. Keep
    // the straight-through view clear while retaining glints at a low angle.
    float alpha=.21+.049*sky+.052*cloud28.y+.478*grazing+.241*sun+.085*eave;
    // F1048 to F1086. The outdoor coating suppresses the far shore
    // through both leaves of glass. Keep the inside and doors readable.
    float outside92=smoothstep(12.,19.,length(eye28.xz+vec2(200.09,15.78)));
    float coat92=outside92*(1.-night);
    alpha+=(.293+.062*shadow)*coat92*(1.-.47*grazing);
    vec3 tint92=mix(vec3(.036,.074,.067),vec3(.082,.136,.153),sky);
    film=mix(film,tint92,.558*coat92*(1.-sun));
    // Bounce from the three arches and rails, without the former glowing
    // vertical stripes across the tables or a second rail on the end lights.
    if(night>.001){
        float bay=.5+.5*cos((p.x+200.09)*1.086);
        float rail=min(abs(p.y-2.877),abs(p.y-3.709));
        if(abs(n.x)>.91){
            bay=.5;
            rail=abs(p.y-3.717);
        }
        float upper=smoothstep(1.28,2.877,p.y);
        float spill=.292+.164*bay+.146*upper+.481*exp(-rail*4.4);
        // Lit reveals are below the lintel. Leave the pane itself dark
        // enough to see the far side of the room and the furniture.
        float threshold79=1.-smoothstep(.075,.235,abs(p.y-.667));
        spill+=.522*threshold79;
        film=mix(film,vec3(1.,.758,.488)*spill,night*(.89-.63*grazing));
        if(abs(n.z)>.9){
            float cell79=abs(fract((p.x+200.09)/5.786+.5)-.5)*5.786;
            float stile79=min(abs(cell79-.89),abs(cell79-1.716));
            float seal79=min(rail,stile79);
            float rim79=1.-smoothstep(.011,.083,seal79);
            rim79*=1.-smoothstep(2.14,2.4,cell79+.53*max(0.,p.y-2.88));
            film+=night*rim79*vec3(.782,.617,.404);
            alpha+=night*.225*rim79;
        }
        alpha+=night*(.037+.064*upper);
    }
    // One lower blind, seen from outside the east end. This is part
    // of the pane, so no second opaque sheet can obscure the light.
    if(n.x>.91 && p.z< -15.888 && p.z> -18.655){
        float shade=smoothstep(1.059,1.079,p.y)*(1.-smoothstep(3.137,3.17,p.y));
        film=mix(film,vec3(.442,.451,.439)*(.632+.023*cos(p.z*79.)),.672*shade);
        alpha+=.295*shade;
    }
    return vec4(film,clamp(alpha,.17,.93));
}
