// Texture-free campus material field. All variation is evaluated from world
// or local metres, so Web and Godot share the same result without bitmap art.
float hash56(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
}
float noise56(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash56(i),hash56(i+vec2(1.,0.)),f.x),
               mix(hash56(i+vec2(0.,1.)),hash56(i+vec2(1.)),f.x),f.y);
}
float fbm56(vec2 p){
    float v=0.,a=.53;
    mat2 turn=mat2(vec2(1.67,1.21),vec2(-1.21,1.67));
    // Keep the same four iterations on every target. On Metal, a dynamic
    // bound avoids expanding every invocation in the large surface program.
    #ifdef DKU_DETAIL_OCTAVES
    for(int i=0;i<DKU_DETAIL_OCTAVES;i++){
    #else
    for(int i=0;i<4;i++){
    #endif
        v+=a*noise56(p);
        p=turn*p+vec2(7.13,3.71);
        a*=.47;
    }
    return v/.995;
}
vec3 field56(vec2 p){
    return vec3(fbm56(p),fbm56(p+vec2(19.17,-7.31)),fbm56(p+vec2(-11.41,23.53)));
}
vec4 proceduralTexture56(vec2 p){
    return vec4(field56(p),1.);
}
vec4 proceduralFetch56(ivec2 p){
    return proceduralTexture56(vec2(p)*.0069444444);
}
