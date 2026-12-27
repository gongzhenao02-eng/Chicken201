shader_type spatial;
uniform sampler2D base : source_color;
uniform vec3 team : source_color;
uniform bool suit;
void fragment(){
    float h = UV2.x;
    vec3 cloth = texture(base,UV).rgb;
    vec3 fabric = team*(.78+.21*cloth.g);
    ROUGHNESS=.73;
    if(suit){
        float seam = UV2.y;
        float bevel = abs(h-.307)+.84*max(0.,abs(seam-.057)-.021);
        bool dark = h<.107 || bevel<.036 || abs(h-.568)<.026 || (seam>.121 && h<.592);
        bool tape = abs(h-.156)<.009 || abs(h+.28*seam-.748)<.012 || abs(h-.617)<.006 || abs(h-.104)<.005;
        float rib=sin(710.*h+seam*2.)*max(0.,1.-165.*fwidth(h));
        float weave=.94+.052*rib;
        vec3 seal=vec3(.018,.032,.056)*weave;
        vec3 layer=dark?seal:fabric*weave;
        if(seam<.125 && abs(h-.36)<.009)layer*=.52;
        if(bevel<.025)layer=mix(seal,team,.145);
        if(seam>.099 && h<.51 && h>.38)layer=mix(fabric,seal,.56);
        float pad=length(max(abs(vec2(seam-.057,h-.301))-vec2(.015,.021),vec2(0.)));
        if(pad<.016)layer=mix(seal,team,.31);
        if(abs(pad-.014)<.002)layer=seal;
        if(abs(h-.142)<.018||abs(h-.589)<.009)layer*=.64+.21*rib;
        if(abs(h-.683)<.064&&abs(seam-.086)<.007)layer=mix(seal,layer,.3);
        if(abs(h-.687)<.022&&seam<.026)layer=mix(fabric,seal,.35);
        if((abs(h-.393)<.004||abs(h-.402)<.002)&&seam<.117)layer=seal;
        vec3 ceramic=vec3(.81,.89,.94);
        float calf=length(max(abs(vec2(seam-.057,h-.219))-vec2(.019,.042),vec2(0.)));
        if(calf<.012)layer=mix(fabric,seal,.45);
        if(abs(calf-.011)<.0019)layer=seal;
        if(calf<.006&&abs(seam-.037)<.003)layer=ceramic;
        if(h<.086&&h>.044)layer=mix(seal,team,.21)*(.82+.13*rib);
        if(h>.157&&h<.34&&seam>.086&&seam<.094)layer=ceramic;
        if(h>.424&&h<.498&&seam>.077&&seam<.118){
            layer=mix(seal,team,.71);
            if(abs(h-.485)<.005)layer=seal;
            if(abs(seam-.098)<.008&&abs(h-.47)<.007)layer=ceramic;
        }
        if(tape)layer=ceramic;
        cloth=mix(layer,cloth,smoothstep(.812,.848,h));
        ROUGHNESS=tape?.29:dark?.58:.45+.035*rib;
    }else{
        if(h>.576 && h<.794)cloth=mix(cloth,fabric,.54);
        if(h<.065)cloth=mix(cloth,team,.38);
    }
    ALBEDO=cloth;
    METALLIC=suit?.13:0.;
}
