// The ribbed pavilion is an actual transparent shell. Keep the structure
// visible through it and let the outer coating pick up sky, pool and sun.
vec4 pavilion33(vec3 p, vec3 normal33){
    vec3 v=normalize(p-eye28.xyz);
    vec3 n=normalize(normal33);
    vec3 ray=reflect(v,n);
    float grazing=pow(1.-clamp(abs(dot(v,n)),0.,1.),5.);
    float night=cap28.w;
    float ripple=sin(dot(p.xz,vec2(1.13,.79))+.84*sin(p.x*.21-p.z*.53));
    float sky=smoothstep(-.07,.24,ray.y+.014*ripple);
    vec3 horizon=mix(rim28.rgb,cap28.rgb,smoothstep(.015,.71,ray.y));
    vec3 pool=mix(vec3(.12,.345,.341),rim28.rgb,.176+.036*ripple);
    pool=mix(pool,vec3(.054,.117,.173),night);
    vec3 film=mix(pool,horizon,sky)*vec3(.827,.966,.994);
    float spec=clamp(dot(ray,normalize(sun28.xyz)),0.,1.);
    float sun=(.25*pow(spec,26.)+.77*pow(spec,188.))*(1.-night)*(1.-cloud28.x);
    film+=vec3(1.,.813,.596)*sun;
    float alpha=.154+.083*sky+.094*cloud28.y+.54*grazing+.183*sun;
    float bar68=1.-smoothstep(.043,.071,abs(p.y-2.94));
    float glow68=night*(1.-smoothstep(.021,.08,abs(p.y-3.087)));
    film=mix(film,vec3(.104,.155,.174),bar68)+vec3(1.,.602,.24)*glow68;
    return vec4(film,min(.94,alpha+.73*bar68+.55*glow68));
}
