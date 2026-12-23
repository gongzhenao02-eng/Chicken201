// One reflective outer lite over the physical atrium. The two openings
// have different soffit depths. Keep the community bridge on its own tint.
vec4 atriumPane78(vec3 pos,vec3 eye,vec4 sky,vec4 haze,bool community){
    vec3 v=normalize(pos-eye);
    vec3 r=vec3(v.xy,-v.z);
    float mu=clamp(abs(v.z),0.,1.);
    float night=sky.w;
    float angle=pow(1.-mu,4.);
    float elevation=smoothstep(.006,.59,r.y);
    float rise=v.y/max(.09,mu);
    float under=community?smoothstep(10.94,11.17,pos.y+2.47*rise):
                          smoothstep(15.69,16.15,pos.y+4.265*rise);
    float cloud=.46+.24*sin(11.*r.x+6.1*r.z+sin(9.*r.y))+.16*sin(25.*r.x+14.*r.y+3.*r.z);
    vec3 outside=mix(haze.rgb,sky.rgb,elevation);
    outside=mix(outside,vec3(.81,.86,.895),cloud*.37*(1.-night));
    outside=mix(vec3(.103,.161,.173)*(1.-.68*night),outside,smoothstep(-.09,.129,r.y));
    vec3 ceiling=community?vec3(.104,.133,.143):vec3(.157,.112,.085);
    outside=mix(outside,ceiling*(1.-.66*night),under*.92);
    float base=(community?.111:.282)+.136*elevation;
    // Exterior reflection strengthens across the unshaded central lights.
    if(!community){
        float centre=smoothstep(5.1,8.45,pos.y)*(1.-smoothstep(10.9,13.67,pos.y));
        outside=mix(outside,vec3(.65,.774,.861),.193*centre*(1.-night));
        base+=.084*centre;
    }
    float reflectance=mix(base*(1.-.65*under),.81,angle);
    return vec4(outside*vec3(.885,.954,.975),reflectance*(1.-.51*night));
}
