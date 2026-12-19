shader_type spatial;
render_mode unshaded, cull_disabled;
global uniform vec4 touch33;
global uniform vec4 sun28;
global uniform vec4 cloud28;
global uniform vec4 era28;
global uniform vec4 walk28;
global uniform vec4 eye28;
global uniform vec4 cap28;
global uniform vec4 rim28;
global uniform vec4 campus_eye26;
global uniform vec4 campus_light26;
uniform sampler2D relief57 : filter_linear_mipmap, repeat_disable;
uniform sampler2D coast : filter_linear, repeat_disable;
uniform sampler2D silk : filter_linear, repeat_disable;
uniform sampler2D engraving : filter_linear, repeat_disable;
uniform vec4 reliefBounds;
uniform float inset58 = 0.;
varying vec3 localPos;
varying vec3 worldPos;
varying vec3 face;
varying vec3 tint;
varying vec2 role;
void vertex(){
    vec3 pos=VERTEX;
    if(UV.x>24.99&&UV.x<25.9){
        float u=2.*(UV.x-25.), t=UV.y;
        float seconds=era28.x*min(1.4,era28.w);
        float phase=7.8*u+pos.x*.23-3.61*seconds;
        pos.z+=u*(.091*sin(phase-1.31*t)+.063*sin(phase*1.72+2.76*t));
        pos.y+=u*(.055*sin(phase*.71+.48*t)+.041*sin(phase*1.25-1.36*t));
        pos.x-=u*u*(.067+.045*sin(phase*.51));
    }
    if(UV.x==35. && pos.y<.1)pos.y+=.002;
    VERTEX=pos;
    localPos=pos;
    worldPos=(MODEL_MATRIX*vec4(pos,1.)).xyz;
    face=MODEL_NORMAL_MATRIX*NORMAL;
    tint=pow(max(COLOR.rgb,vec3(0.)),vec3(1./2.2));
    role=inset58>.5?vec2(inset58,1.):UV;
}
// DKU_SHARED_LANDMARKS
void fragment(){
    vec3 c=landmark58(CAMERA_POSITION_WORLD,PROJECTION_MATRIX[3][3]>.5,INV_VIEW_MATRIX[2].xyz);
    if(c.r<-.5)discard;
    ALBEDO=OUTPUT_IS_SRGB?c:pow(c,vec3(2.2));
}
