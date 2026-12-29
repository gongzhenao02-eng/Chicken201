shader_type spatial;
render_mode unshaded,cull_disabled;
uniform vec3 tint : source_color;
uniform int kind; // plaster, floor, cut brass, ceiling, lamps, thread, return glass
uniform float pulse = -1.;
uniform float route;
varying vec3 point;
varying vec3 normal94;
void vertex(){
    point=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
    normal94=MODEL_NORMAL_MATRIX*NORMAL;
}
void fragment(){
    float s=-point.z;
    float x=abs(point.x);
    float u=fract((s-(s>45.?47.:5.))/6.)-.5;
    float late=smoothstep(35.,81.,s);
    float light=exp(-u*u*17.);
    float glow=0.;
    vec3 out94=tint;
    float wash=(.52+.48*light)*smoothstep(-.82,2.75,point.y);
    vec3 beam=mix(vec3(1.,.966,.92),vec3(.74,.82,1.),late);
    float after=pulse<0.?0.:smoothstep(0.,.5,pulse-1.-(84.-s)*.055);
    float sweep=after*(1.-smoothstep(.0,1.25,pulse-1.-(84.-s)*.055));
    beam=mix(beam,vec3(.53,.74,1.1),after*.71);
    float fresnel=abs(dot(normalize(normal94),vec3(.38,.73,.525)));
    out94*=beam*(.63+.31*wash+.14*fresnel);
    float cove=exp(-abs(x-3.55)*2.4);
    if(s>70.){
        float glow94=exp(-.3*abs(point.y-3.)-.13*x*x);
        out94+=vec3(.12,.19,.26)*glow94;
        if(kind==0 && s>83.9)out94+=vec3(.19,.135,.049)*glow94;
        if(kind==1)out94*=1.-.48*exp(-4.*dot(point.xz-vec2(3.65,-81.8),point.xz-vec2(3.65,-81.8)));
    }
    if(kind==1){
        vec2 uv=abs(fract(point.xz*vec2(.84,.57))-.5);
        float grout=smoothstep(.492,.5,max(uv.x,uv.y));
        float grain=sin(12.1*point.x+point.z*1.8+sin(point.x*8.+point.z*3.));
        out94*=.76+.16*light+.08*late-.15*grout+.016*grain;
        out94+=vec3(.12,.086,.048)*light*smoothstep(1.38,3.3,x);
        out94*=1.-.24*cove;
        out94+=vec3(.05,.075,.124)*late;
        if(route==0.)glow+=sweep*exp(-6.*abs(x-.3-abs(sin(s*2.))*.86));
        out94+=after*vec3(.016,.041,.15)*(.4+.5*sin(s*6.+point.x*4.));
    }else if(kind==2){
        out94+=vec3(.16,.11,.056)*fresnel;
        glow+=after*.23;
    }else if(kind==3){
        out94*=.95+.05*light;
        out94+=after*vec3(.024,.084,.247)*(.64+.32*sin(x*4.+sin(s)+.6*sin(s*4.)));
    }else if(kind==4){
        out94=tint*(1.-.27*after);
    }else if(kind==5){
        glow=after*(.23+sweep*(route==2.?2.1:1.));
        glow*=.55+.45*sin(s*5.);
    }else if(kind==6){
        out94+=vec3(.024,.18,.64)*after*(.5+.48*sin(s*5.+sin(point.y*5.)*3.))*(route==1.?1.8:.43);
    }else if(kind>=7){
        glow=step(float(kind-7)*.2,pulse)*.62;
    }
    out94+=vec3(.86,.57,.17)*glow;
    ALBEDO=out94;
}
