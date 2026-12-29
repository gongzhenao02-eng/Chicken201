// 5075 and 5085. Distinguish the neutral folded metal from the pale
// ceramic ribs at their branch. The lights follow the return and the feet of the forks.
vec3 frame33(vec3 raw,vec3 n,vec3 p){
    vec3 sun=normalize(sun28.xyz);
    float lit=max(.0,dot(n,sun));
    bool rib=raw.r>.727 && raw.g>.644 && raw.b<raw.g*.913;
    float cap=smoothstep(6.982,7.117,abs(p.z+15.78));
    float foot=smoothstep(.491,1.244,p.y);
    float edge=abs(fract((p.x+200.09)/5.786)-.5)*2.;
    float y=4.648+1.227*edge*edge;
    float valley=smoothstep(.094,.952,edge);
    vec3 c;
    if(rib){
        float flank=.827+.173*abs(n.z);
        float soffit=1.-.313*smoothstep(y-.881,y-.207,p.y);
        c=vec3(.869,.906,.922)*(.827+.416*lit)*flank*soffit*(.733+.267*foot);
    }else{
        float hem=smoothstep(.017,.529,raw.g)*smoothstep(.177,.336,abs(n.y));
        vec3 zinc=mix(vec3(.222,.251,.268),vec3(.324,.334,.339),hem);
        c=zinc*(.724+.285*lit+.075*valley);
        if(p.y>y+.248){
            float seam=smoothstep(.29,.422,raw.g);
            c=mix(vec3(.171,.185,.193),vec3(.271,.284,.294),seam);
            c*=.662+.37*lit+.214*valley;
        }
        // O29. The standing seams face the sky. The shadow is confined
        // to the rolled lower hem, away from the silver wave above.
        if(p.y>4.16){
            float zinc79=smoothstep(-.126,.193,p.y-y);
            float joint79=abs(fract((p.x+200.09)*3.11)-.5);
            vec3 silver79=vec3(.554,.576,.584)*(.83+.199*lit+.132*valley);
            c=mix(c,silver79*(.88+.12*smoothstep(.012,.057,joint79)),cap*zinc79);
        }
        if(p.y<2.)c=vec3(.258,.296,.304);
    }
    if(!rib && p.y>4.5){
        float rim=smoothstep(.12,.63,abs(n.y));
        c=mix(c,c*vec3(.998,1.083,1.141)+vec3(.046,.067,.081),rim);
    }
    vec3 night=c*vec3(.317,.382,.474)+vec3(.061,.041,.026)*(1.-cap);
    // O30. Light on the ceramic, strongest near the sockets, falls off
    // before the cold upper skin. Keep the sunlit material unchanged.
    float socket=exp(-1.47*abs(p.y-.73));
    float reveal=1.-smoothstep(.05,.36,abs(p.y-y+.084));
    if(rib)night+=vec3(.72,.441,.19)*(.69+.65*socket+.21*abs(n.z)+.19*reveal);
    else {
        float lip79=1.-smoothstep(.031,.152,abs(p.y-y-.021));
        night+=vec3(1.,.637,.233)*cap*(reveal*.613+lip79*.782);
    }
    vec3 out33=mix(c,night,cap28.w);
    return out33*(1.-.127*cloud28.x)*(.986+.014*sin(dot(p,vec3(22.37,9.18,18.1))));
}
