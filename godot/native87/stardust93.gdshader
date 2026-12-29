shader_type spatial;
render_mode unshaded, cull_disabled, blend_add, depth_draw_never;
global uniform vec4 era28;
varying float shimmer;
varying float gold;
void vertex(){
    vec3 tree=MODEL_MATRIX[3].xyz;
    float scale=length(MODEL_MATRIX[1].xyz);
    gold=mod(float(INSTANCE_ID),2.);
    // Seed from the planted position, independent of culling order.
    float seed=dot(tree.xz,vec2(.53,2.15))+gold*3.14159;
    float angle=seed+era28.x*.39;
    float pulse=.5+.5*sin(seed*3.47+era28.x*1.76);
    vec3 p=tree+scale*vec3(2.12*cos(angle),1.68+1.18*gold+.54*sin(angle*2.31),2.12*sin(angle));
    vec4 eye=VIEW_MATRIX*vec4(p,1.);
    shimmer=smoothstep(1.1,2.91,-eye.z)*(.23+.77*pulse);
    eye.xy+=VERTEX.xy*(.42+.31*pulse)*scale;
    POSITION=PROJECTION_MATRIX*eye;
}
void fragment(){
    vec2 p=abs(UV*2.-1.);
    float halo=max(0.,1.-dot(p,p));
    float rays=max(0.,1.-p.x-p.y-p.x*p.y*34.);
    ALBEDO=mix(vec3(.27,.79,1.),vec3(1.,.761,.243),gold);
    ALPHA=shimmer*(.20*halo*halo*halo+rays*rays);
}
