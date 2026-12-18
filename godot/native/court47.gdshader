shader_type spatial;
render_mode unshaded, cull_disabled;
uniform sampler2D mirror47 : filter_linear,repeat_disable;
uniform bool live47 = false;
uniform float time47 = 0.;
uniform float rain47 = 0.;
global uniform vec4 cap28;
varying vec3 p47;
void vertex(){
    p47=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
}
// DKU_SHARED_COURT
void fragment(){
    vec3 c=court47(p47,CAMERA_POSITION_WORLD,vec2(SCREEN_UV.x,1.-SCREEN_UV.y),cap28.w);
    ALBEDO=OUTPUT_IS_SRGB?c:c*c;
}
