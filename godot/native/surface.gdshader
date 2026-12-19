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
uniform sampler2D vapour28 : filter_linear_mipmap,repeat_enable;
uniform sampler2D reflect46 : filter_linear_mipmap,repeat_disable;
uniform sampler2D terrain28 : filter_linear_mipmap,repeat_disable;
global uniform vec4 campus_eye26;
global uniform vec4 campus_light26;
uniform sampler2D weave26 : filter_linear_mipmap_anisotropic,repeat_enable;
uniform sampler2D sun26 : filter_linear_mipmap,repeat_disable;
uniform sampler2D substrate41 : filter_linear_mipmap,repeat_disable;
uniform sampler2D painted26 : source_color,filter_linear_mipmap_anisotropic,repeat_enable,hint_default_white;
uniform sampler2D aggregate26 : hint_normal,filter_linear_mipmap_anisotropic,repeat_enable;
uniform vec4 profile26;
uniform vec3 pigment26;
varying vec2 inlay26;
varying vec3 coord26;
varying vec3 face26;
varying vec3 sight26;
varying float depthJade;

void vertex(){
    inlay26=(profile26.x==20.?VERTEX.xy:VERTEX.xz)*2.;
    if(profile26.y<-.5){
        bool side46=abs(NORMAL.x)>.5;
        UV=vec2(side46?VERTEX.z:VERTEX.x,VERTEX.y)+.5;
        UV2=vec2(side46?length(MODEL_MATRIX[2].xyz):length(MODEL_MATRIX[0].xyz),length(MODEL_MATRIX[1].xyz));
    }
    coord26=(MODEL_MATRIX*vec4(VERTEX,1.0)).xyz;
    vec3 world_normal=MODEL_NORMAL_MATRIX*NORMAL;
    face26=dot(world_normal,world_normal)>1e-15?normalize(world_normal):vec3(0.,1.,0.);
    depthJade=PROJECTION_MATRIX[3][3]<.5?-(VIEW_MATRIX*vec4(coord26,1.)).z:0.;
    vec3 rel=coord26-campus_eye26.xyz;
    sight26=vec3((VIEW_MATRIX*vec4(rel,0.0)).xy,dot(rel.xz,vec2(-VIEW_MATRIX[2][0],VIEW_MATRIX[0][0]))+.35);

}

// Native keeps full sampling and its original entrance markings.
const ivec4 probeCounts28=ivec4(13,16,5,6);
const bool entryLanes=false;
// DKU_SHARED_SURFACE

void fragment(){
    if(CAMERA_POSITION_WORLD.y<.607 && coord26.y<.606 && abs(coord26.x+66.)<23. && abs(coord26.z-30.)<68.)discard;
    vec3 dye=pigment26;
    vec2 texcoords=profile26.z>.5?UV2:UV;
    if(profile26.y>.5){
        vec3 paint=texture(painted26,texcoords).rgb;
        dye*=OUTPUT_IS_SRGB?paint:sqrt(max(paint,vec3(.0)));
    }
    vec2 detailUV=profile26.x==1.0 && profile26.w>.5?UV2:texcoords;
    if(profile26.x==15. || profile26.x==18. || profile26.x==20. || profile26.x==23.)detailUV=inlay26;
    vec4 profile36=profile26;
    if(profile26.x==9. && profile26.y<.5){
        profile36.zw=UV2;
        detailUV=UV;
        if(profile26.y<-.5)detailUV+=profile26.zw;
    }
    if(profile26.x==22.){
        profile36.x=floor(UV.x+.5);
        dye=COLOR.rgb;
    }
    vec3 face36=normalize(face26);
    if(profile26.x>=23.){
        dye=pow(max(COLOR.rgb,vec3(.0)),vec3(.454545));
        face36=facet36(coord26,face36);
        profile36.x=prop36(dye,profile26.x);
    }
    vec3 color=finish26(dye,coord26,face36,coord26.y<campus_eye26.y-.774?vec3(0.,0.,-1.):sight26,profile36,campus_light26,campus_eye26.w,detailUV);
    ALBEDO=OUTPUT_IS_SRGB?color:color*color;
}
