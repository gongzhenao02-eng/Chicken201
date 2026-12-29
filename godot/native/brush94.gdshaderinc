// One shared paint sample per pixel. Mirror the painted cloud in the atlas
// instead of tiling the horizon or turning every crown into the same moon.
// The coordinates are attached to the plant BEFORE wind deformation.
vec3 oil94(vec2 p, float light, float sparkle) {
    vec2 cell=abs(fract(p*vec2(.064,.19)+.5)*2.-1.);
    vec2 uv=vec2(.077,.312)+cell*vec2(.322,.534);
    vec3 stroke=texture(palette93,uv).rgb;
    float high=smoothstep(.21,.81,stroke.g);
    float ridge=smoothstep(.52,.92,stroke.g+.28*stroke.r);
    vec3 pigment=mix(vec3(.026,.052,.217),vec3(.072,.454,.55),high);
    pigment+=stroke*vec3(.37,.52,.55);
    vec3 value=pigment*(.35+.68*light);
    return mix(value,vec3(1.,.827,.32),min(1.,ridge*(.17+.79*sparkle)+.42*sparkle*high));
}
