shader_type spatial;
render_mode unshaded, cull_front, fog_disabled;
uniform float power = 1.0;
varying vec2 deck_xz;
void vertex(){
    deck_xz = (MODEL_MATRIX*vec4(VERTEX,1.0)).xz;
}
vec3 overhead(vec2 local, float pattern, vec3 tint, float strength){
 vec2 repeatUV=fract(local/vec2(2.4,3.2)+.5)-.5;
 vec2 p=abs(repeatUV);
 float seam=max(p.x,p.y);
 float v=1.-smoothstep(.479,.495,seam);
 float grille=step(.305,p.x)*step(p.x,.41)*step(p.y,.12)*smoothstep(.19,.32,fract(local.y*8.));
 float rim=1.-smoothstep(.002,.012,abs(seam-.445));
 float radius=length(local);
 float mask;
 if(pattern<.5){
  float ring=abs(radius-2.72)-.097;
  float outer=abs(radius-4.1)-.034;
  mask=min(ring,outer);
  mask=max(mask,.12-min(abs(local.x),abs(local.y)));
 }else if(pattern<1.5){
  mask=max(p.x*2.4-.67,p.y*3.2-.27);
  mask=max(mask,.028-abs(repeatUV.x)*2.4);
 }else if(pattern<2.5){
  mask=max(abs(abs(local.x)-2.2)-.116,p.y*3.2-1.37);
 }else if(pattern<3.5){
  mask=max(abs(abs(local.x)-1.32)-.23,abs(fract(local.y/1.6+.5)-.5)*1.6-.094);
 }else if(pattern<4.5){
  float hex=max(abs(local.y),dot(abs(local),vec2(.866,.5)));
  mask=min(abs(hex-2.38)-.105,abs(hex-2.68)-.032);
 }else{
  mask=max(abs(fract(local.x/1.44+.5)-.5)*1.44-.066,p.y*3.2-1.32);
 }
 float blur=clamp(fwidth(mask)*.64,.008,.115);
 float beam=1.-smoothstep(-blur,blur,mask);
 vec3 base=mix(vec3(.026,.042,.068),tint*.116,.34)*(.46+.6*v-.48*grille+.35*rim);
 base*=1.-.76*(1.-smoothstep(.04,.1,mask));
 return base+strength*tint*(beam*1.39+.24*exp(-5.*abs(mask)));
}
void fragment(){
    float dist=length(deck_xz-CAMERA_POSITION_WORLD.xz);
    vec3 light=mix(overhead(UV,UV2.x,pow(COLOR.rgb,vec3(2.2)),power),vec3(.004,.014,.026),smoothstep(8.,24.,dist));
    ALBEDO=OUTPUT_IS_SRGB?sqrt(light):light;
}
