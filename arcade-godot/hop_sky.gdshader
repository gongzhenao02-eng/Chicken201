shader_type spatial;
render_mode unshaded, fog_disabled, cull_disabled, depth_draw_never;
void vertex(){
    POSITION=vec4(VERTEX.xy,CLIP_SPACE_FAR,1.0);
}
void fragment(){
    vec2 coord=vec2(SCREEN_UV.x,1.0-SCREEN_UV.y);
    vec3 c=mix(vec3(1.,.803,.72),vec3(.236,.639,1.),smoothstep(.03,.96,coord.y));
    c+=vec3(.27,.17,.086)*exp(-5.*distance(coord,vec2(.2,.7)));
    ALBEDO=OUTPUT_IS_SRGB?pow(c,vec3(.4545)):c;
}
