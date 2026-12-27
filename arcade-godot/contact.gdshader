shader_type spatial;
render_mode unshaded,depth_draw_never;
void fragment(){
    vec2 p=UV*2.-1.;
    ALBEDO=vec3(.025,.08,.26);
    ALPHA=.47*pow(max(0.,1.-dot(p,p)),2.);
}
