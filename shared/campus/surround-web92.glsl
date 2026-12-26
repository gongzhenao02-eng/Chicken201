// Compact equirectangular proxies. RGB is the visible material without
// direct light, alpha encodes distance. The weather supplies the open sky.
uniform highp sampler2DArray surrounding92;
uniform vec3 anchors92[18];
uniform float parallax92;
vec2 lookup92(vec3 r){
    return vec2(.5+.1591549431*atan(r.x+.000001,-r.z),
                .5-.3183098862*asin(clamp(r.y,-1.,1.)));
}
vec3 localReflection92(vec3 p,vec3 r,int index,float rough,vec3 sky){
    if(parallax92<.01 || index<0 || r.y>.964)return sky;
    if(index==13){
        // Parallax-correct the arcade and red bay using the depth left by
        // each individual piece of glass and stone. No colour is attached
        // to the receiving building. The returns disappear at grazing angles.
        if(r.z>=-.229)return sky;
        vec3 center=anchors92[13];
        vec2 unit=vec2(1./180.,-1./34.);
        vec2 dir=r.xy/r.z;
        vec2 uv=.5+(p.xy+dir*(center.z-p.z)-center.xy)*unit;
        if(any(lessThan(uv,vec2(.003)))||any(greaterThan(uv,vec2(.997))))return sky;
        vec4 first=textureLod(surrounding92,vec3(uv,13.),.25);
        if(first.a<.01)return sky;
        float delta=-54.-first.a*(255./7.)-center.z;
        vec2 uv2=clamp(uv+unit*dir*delta,vec2(.002),vec2(.998));
        vec4 second=textureLod(surrounding92,vec3(uv2,13.),rough);
        vec2 margin=min(uv,1.-uv);
        float fade=smoothstep(.01,.051,min(margin.x,margin.y))*
            smoothstep(.0,.245,second.a)*smoothstep(.24,.56,-r.z);
        vec3 sunlit=second.rgb*(1.356+.425*max(0.,sun28.z)-.311*cloud28.x);
        return mix(sky,sunlit,fade*.932);
    }
    vec3 offset=p-anchors92[index];
    float radius=length(offset);
    float z0=index<3?33.:(index==5?12.:54.);
    float projected=dot(offset,r);
    vec3 first=normalize(r*max(1.,z0-projected)+offset);
    vec4 m=textureLod(surrounding92,vec3(lookup92(first),float(index)),rough);
    if(m.a<.003)return sky;
    float depth=18.*m.a/max(.02,1.-m.a);
    // Solve the intersection with the radial depth shell. Avoid a parallax
    // jump to the back of a façade at a grazing angle.
    float remain=depth*depth-radius*radius+projected*projected;
    if(remain>0. && depth>radius*.8){
        float span=sqrt(remain)-projected;
        if(span>1.){
            vec3 refined=normalize(offset+r*span);
            vec4 b=textureLod(surrounding92,vec3(lookup92(refined),float(index)),rough);
            m=mix(m,b,.81*(1.-smoothstep(.17,.37,abs(m.a-b.a))));
        }
    }
    float strength=smoothstep(.002,.092,m.a);
    vec3 col=m.rgb;
    float plant=smoothstep(.012,.067,col.g-col.r)*smoothstep(.017,.112,col.g-col.b);
    if(era28.y==2.)col=mix(col,col*vec3(1.647,.883,.619),plant*.87);
    if(era28.y==3.)col=mix(col,vec3(dot(col,vec3(.36,.57,.07)))*vec3(1.07,.927,.776),plant*.68);
    col*=mix(vec3(1.),vec3(1.086,.948,.756),max(rim28.w,1.-smoothstep(.232,.542,sun28.y))*(1.-cloud28.x));
    col=mix(col,rim28.rgb,min(.51,.143*cloud28.x+.007*depth*cloud28.w+.058*smoothstep(45.,112.,depth)));
    return mix(sky,col,strength*.93);
}
