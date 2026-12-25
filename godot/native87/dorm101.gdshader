shader_type spatial;
render_mode unshaded,cull_disabled;
varying vec3 location;
varying vec3 normal101;
varying vec4 dye;
uniform vec3 spill : source_color;
uniform int district;
uniform float clock101;
uniform float answered;
uniform vec2 focus_a;
uniform vec2 focus_b;
uniform vec2 walker;
void vertex(){
    location=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
    normal101=normalize(MODEL_NORMAL_MATRIX*NORMAL);
    dye=INSTANCE_CUSTOM;
}
void fragment(){
    vec3 p=location;
    vec3 n=normalize(normal101);
    float v=-p.z;
    float lamp=exp(-.5*abs(abs(p.x)-4.9)-.48*abs(fract((v-1.0)/4.)-.5)*4.);
    float overhead=clamp(dot(n,normalize(vec3(-.4,.85,.3))),0.,1.);
    float rim=abs(dot(n,normalize(vec3(.46,.21,.51))));
    float beam=exp(-.17*abs(v-13.)-.07*abs(p.x));
    vec3 ink=dye.rgb*(.39+.23*rim+.32*overhead+.18*lamp+.20*beam);
    ink+=spill*(.04*beam+.11*lamp+.055*answered*beam);
    if(dye.a>.5 && dye.a<1.5){
        vec2 uv=p.xz*vec2(.85,.62);
        vec2 s=abs(fract(uv)-.5);
        float seam=smoothstep(.48,.50,max(s.x,s.y));
        float lines=sin(p.x*33.+sin(p.x*7.+v*.65));
        ink=ink*(.97-.19*seam+.035*lines);
        ink+=spill*(.075*pow(max(0.,cos(v*1.57)),12.)+.088*exp(-.085*p.x*p.x));
        vec2 offset=(p.xz-walker-vec2(.06,.12))*vec2(2.33,1.53);
        ink*=1.-.44*exp(-dot(offset,offset));
        ink*=1.-.43*exp(-2.2*dot(p.xz-focus_a,p.xz-focus_a));
        ink*=1.-.38*exp(-1.7*dot(p.xz-focus_b,p.xz-focus_b));
    }
    if(district==1 || district==7){
        float t=clock101*.52;
        float d=sin(2.*p.x+1.4*p.y+t+sin(v*.75-t))+.64*sin(3.2*p.y+p.z-t+.4*sin(3.6*p.x));
        if(district==1)ink+=vec3(.014,.32,.42)*(.032+.24*pow(max(0.,1.-abs(d)),5.))*(.48+.52*abs(n.y));
        else if(dye.a>2.5)ink=mix(vec3(.95,.59,.35),vec3(.13,.41,.83),smoothstep(.6,6.,p.y));
    }
    if(dye.a>1.5 && dye.a<2.5)ink=dye.rgb*(1.18+.17*answered);
    if(dye.a>3.5)ink=dye.rgb;
    ALBEDO=ink;
}
