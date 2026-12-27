shader_type spatial;
render_mode unshaded;
varying vec3 world_pos;
varying vec3 box_pos;
void vertex(){
    box_pos=VERTEX;
    world_pos=(MODEL_MATRIX*vec4(VERTEX,1.0)).xyz;
}
vec3 deepSpace(vec3 ray, vec3 boxPos){
 vec2 coord=vec2(atan(ray.x,ray.z),asin(clamp(ray.y,-1.,1.)));
 vec2 grid=coord*68.;
 float star=fract(sin(dot(floor(grid),vec2(167.31,74.7)))*9141.31);
 float dust=smoothstep(.93,1.,star)*(1.-smoothstep(.02,.18,length(fract(grid)-.5)));
 vec3 sky=vec3(.003,.009,.026)+vec3(.62,.8,1.)*dust;
 float curve=ray.y+.16+.09*ray.x-.22*ray.z;
 float band=sin(8.*ray.x+5.*ray.z+76.*curve)+sin(130.*curve+12.*ray.x*ray.z);
 vec3 cloud=vec3(.035,.22,.46)+vec3(.014,.068,.086)*band;
 vec3 earth=mix(cloud,vec3(.015,.043,.14),smoothstep(.0,.33,-curve));
 sky=mix(earth,sky,smoothstep(-.012,.006,curve));
 sky+=vec3(.25,.69,1.)*exp(-43.*abs(curve));
 float streak=1.-smoothstep(.04,.16,abs(ray.y+.14*ray.x-.23));
 float edge=max(abs(boxPos.x),abs(boxPos.y));
 return sky*(1.-.62*smoothstep(.40,.5,edge))+vec3(.058,.10,.15)*streak;
}
void fragment(){
    vec3 tint=deepSpace(normalize(world_pos-CAMERA_POSITION_WORLD),box_pos);
    ALBEDO=OUTPUT_IS_SRGB?sqrt(tint):tint;
}
