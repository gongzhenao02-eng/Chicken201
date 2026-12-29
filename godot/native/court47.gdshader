shader_type spatial;
render_mode unshaded, cull_disabled;
#include "res://starry93.gdshaderinc"
uniform sampler2D mirror47 : filter_linear,repeat_disable;
uniform bool live47 = false;
uniform bool reproject47 = false;
uniform mat4 source_view47;
uniform float time47 = 0.;
uniform float rain47 = 0.;
global uniform vec4 cap28;
varying vec3 p47;
varying vec4 last_clip47;
void vertex(){
    p47=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
    last_clip47=reproject47?source_view47*vec4(p47,1.):vec4(0.,0.,0.,1.);
}
// DKU_SHARED_COURT
void fragment(){
    vec2 uv=reproject47?.5+.5*last_clip47.xy/max(last_clip47.w,.001):vec2(SCREEN_UV.x,1.-SCREEN_UV.y);
    vec3 c=court47(p47,CAMERA_POSITION_WORLD,uv,cap28.w);
    if(starry93>.5)c=ripple93(c,normalize(p47-CAMERA_POSITION_WORLD),p47.xz,time47,live47?.35:.77);
    ALBEDO=OUTPUT_IS_SRGB?c:c*c;
}
