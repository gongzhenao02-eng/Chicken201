shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never;
global uniform vec4 eye28;
global uniform vec4 rim28;
global uniform vec4 cap28;
uniform bool is_community=false;
varying vec3 pane_position;
void vertex(){
    pane_position=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
}
// DKU_SHARED_ATRIUM
void fragment(){
    vec4 pane=atriumPane78(pane_position,eye28.xyz,cap28,rim28,is_community);
    ALBEDO=OUTPUT_IS_SRGB?pane.rgb:pane.rgb*pane.rgb;
    ALPHA=pane.a;
}
