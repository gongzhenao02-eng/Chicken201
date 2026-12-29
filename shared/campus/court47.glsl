// The reflected pass deliberately excludes all ground and the pool itself.
// Disturb the reflection by fractions of a pixel in still weather. A thin
// dark meniscus, pebble bed and soft vertical extinction replace lake foam.
vec3 court47(vec3 p,vec3 eye,vec2 uv,float night){
    vec3 ray=normalize(p-eye);
    float t=time47;
    vec2 bend=vec2(sin(dot(p.xz,vec2(3.2,8.6))+t)+sin(p.z*24.3-p.x*12.1-.8*t),
                   sin(dot(p.xz,vec2(15.6,5.4))-t)+sin(p.z*4.8+p.x*5.1+t*.7));
    float top=clamp(abs(ray.y),0.,1.);
    float f=pow(1.-top,4.);
    float rim=smoothstep(.0,.11,min(-59.16-p.x,min(78.16-p.z,p.z+17.31)));
    vec3 bottom=mix(vec3(.07,.124,.125),vec3(.156,.186,.167),top)*(1.-.74*night);
    vec3 sky=mix(vec3(.215,.282,.299),vec3(.348,.475,.541),smoothstep(-75.,-59.,p.x))*(1.-.82*night);
    vec3 surface=sky;
    if(live47){
        float wind=.57+.31*sin(p.z*.71+p.x*1.63-t*.62);
        bend+=vec2(.18,.33)*sin(p.z*29.3+p.x*9.+t*1.8);
        vec2 q=uv+bend*(.00024+wind*.00043+.0012*rain47)*rim;
        vec3 reflected=texture(mirror47,clamp(q,vec2(.002),vec2(.998))).rgb;
        float shallows=1.-smoothstep(.09,.91,-59.16-p.x);
        bottom*=vec3(1.,.85,.69)*(.81+.15*sin(p.z*25.4+sin(p.x*44.)));
        surface=mix(bottom,reflected*vec3(.91,.927,.926),(.42+.548*f)*(1.-shallows*.34));
    }
    float wall=max(0.,-59.16-p.x);
    float capillary=sin(63.*wall+1.8*sin(p.z*4.8+t*.7)-1.25*t);
    surface+=vec3(.059,.056,.051)*smoothstep(.71,.97,capillary)*(1.-smoothstep(.01,.34,wall))*(1.-night);
    return mix(surface*.62,surface,rim)+vec3(.013,.019,.023)*(1.-rim);
}
