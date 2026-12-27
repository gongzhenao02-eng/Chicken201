shader_type spatial;
render_mode unshaded;
uniform vec4 deep : source_color;
uniform vec4 shoal : source_color;
varying vec2 coords;
void vertex() {
    coords=(MODEL_MATRIX*vec4(VERTEX,1.0)).xz;
}
void fragment() {
    vec2 p=coords+.24*vec2(sin(coords.y*1.53+TIME),cos(.97*coords.x+TIME));
    float f=sin(.88*p.x+sin(p.y*.83+TIME))*cos(p.y*1.93+TIME);
    float h=sin(p.y*6.3+p.x+TIME*1.6+f*4.);
    vec3 c=mix(deep.rgb,shoal.rgb,.51+.31*f+.083*h);
    float ripples=sin(p.x*2.1+sin(p.y*2.+TIME)+TIME*.56)+cos(p.y*3.7-f*4.+TIME*.81);
    float lines=1.-smoothstep(.02,.14,abs(ripples));
    float shimmer=pow(max(0.,dot(normalize(coords-CAMERA_POSITION_WORLD.xz+vec2(.0001)),normalize(vec2(-.52,-1.)))),22.);
    c+=vec3(1.,.77,.35)*shimmer*(.067+.29*smoothstep(.68,1.55,ripples))+.046*lines;
    c*=.7+.3*smoothstep(3.4,7.6,abs(coords.x));
    float foam=1.-smoothstep(.04,.14,abs(abs(coords.x)-5.25+.15*h));
    float star=pow(max(0.,.5+.25*cos(p.x*7.+f*4.)+.25*sin(p.y*12.+TIME*2.)),24.);
    ALBEDO=c+vec3(.86,.94,1.)*star*.49+.11*foam+.28*smoothstep(1.23,1.83,f+h);
}
