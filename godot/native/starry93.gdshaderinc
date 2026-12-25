// Share one painting and one azimuth across direct and reflected views.
// Godot loads the WebP with row zero at the zenith. Fold its outer 4% over
// the seam and fade the top of the cylinder into a solid, pole-safe cap.
global uniform float starry93;
global uniform sampler2D palette93 : filter_linear_mipmap, repeat_disable;
float seed93(vec2 p){
    vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
}
vec3 panorama93(vec3 ray,float lod){
    vec3 d=normalize(ray);
    float elevation=asin(clamp(d.y,0.,1.))*.63661977;
    float h=2.64*elevation/(1.+1.64*elevation);
    vec3 pole=vec3(.024,.046,.212);
    if(h>=1.)return pole;
    // Keep the moon round. The remaining arcs only repeat the part of
    // the painting before the moon, with a feathered transition on each.
    float q=fract(atan(d.z,d.x)*.15915494+1.5234)*2.50;
    float span93=q<.956?.956:.772;
    float u=(q<.956?q:mod(q-.956,.772))+.044;
    vec2 uv=vec2(u,clamp(1.-h,.002,.998));
    vec3 c=textureLod(palette93,uv,lod).rgb;
    if(u>span93)c=mix(c,textureLod(palette93,uv-vec2(span93,0.),lod).rgb,smoothstep(span93,span93+.044,u));
    c=mix(c,pole,smoothstep(.82,1.,h));
    return mix(vec3(.033,.088,.255),c,smoothstep(-.085,.045,d.y));
}

// Preserve warm interiors behind the blue sky reflection.
vec3 glazing93(vec3 base,vec3 ray,float strength){
    float clear=1.-smoothstep(.015,.28,base.r-base.b);
    float facing=smoothstep(-.06,.2,ray.y);
    return mix(base,panorama93(ray,1.65),strength*clear*facing);
}

vec3 ripple93(vec3 base,vec3 ray,vec2 p,float clock,float strength){
    float a=sin(dot(p,vec2(1.28,3.54))+clock*.82);
    float b=sin(dot(p,vec2(-2.65,4.33))-clock*1.17);
    float crest=sin(dot(p,vec2(6.01,13.6))+.78*a+b+clock*1.32);
    vec3 n=normalize(vec3(.012*a+.008*b,1.,.017*b+.011*crest));
    vec3 echo=reflect(ray,n);
    echo.y=abs(echo.y);
    float glint=smoothstep(.61,.96,crest)*smoothstep(.13,.65,a+b*.56);
    vec3 tint=panorama93(echo,.85)*vec3(.79,.89,1.04)+vec3(.36,.218,.047)*glint;
    return mix(base,tint,strength*(.91-.49*abs(ray.y)))+base*.083;
}
