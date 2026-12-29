shader_type spatial;
render_mode unshaded, cull_disabled;
#include "res://starry93.gdshaderinc"
#include "res://brush94.gdshaderinc"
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
uniform vec4 profile26;
uniform bool borderPlants94;
uniform sampler2D site57 : filter_linear_mipmap, repeat_disable;
uniform sampler2D relief57 : filter_linear_mipmap, repeat_disable;
global uniform sampler2D pools93 : filter_linear, repeat_disable;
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

// Native and Web use the same counts. The old driveway remains for legacy packs.
const ivec4 probeCounts28=ivec4(13,16,5,6);
uniform bool entryLanes=false;
// DKU_SHARED_SURFACE

void fragment(){
    if(CAMERA_POSITION_WORLD.y<.607 && coord26.y<.606 && abs(coord26.x+66.)<23. && abs(coord26.z-30.)<68.)discard;
    vec3 dye=pigment26;
    vec2 texcoords=profile26.z>.5?UV2:UV;
    if(profile26.y>.5)dye*=.91+.18*field56(texcoords*2.7).r;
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
    if(starry93>.5){
        float amber=smoothstep(.018,.29,color.r-color.b);
        if(era28.z>=0.){
            // A precomputed RG8 grid stamps actual fixtures and tree
            // footprints without adding a depth pass or per-pixel lights.
            float light=max(0.,dot(face36,sun28.xyz));
            color*=vec3(.69,.844,1.05)+light*vec3(.19,.24,.26);
            color+=vec3(.009,.017,.045)*(.5+light);
            bool floor93=coord26.y<.92 && face36.y>.65;
            bool water=profile36.x==21. || (floor93 && coord26.y<.148 && (profile36.x<=4. || profile36.x==11.) && bank28(coord26.xz,0.).b>.59);
            // A single static batch can contain glass, edging and leaves.
            // Evaluate the original linear pigment, never the lit color.
            bool green94=COLOR.g>max(COLOR.r*1.075,COLOR.b*1.17);
            bool border94=borderPlants94 && green94;
            bool shrub94=borderPlants94?border94:(profile36.x==10. || ((profile26.x==27. || profile26.x==51.) && green94));
            bool lawn94=floor93 && coord26.y<.148 && (profile36.x==2. || (profile36.x==1. && texture(site57,coord26.xz*vec2(2.5/2048.,2.5/1536.)+.5).r>.5));
            if(!water && (shrub94 || lawn94)){
                vec2 p=coord26.xz+coord26.y*vec2(.49,-1.11);
                if(border94)p=vec2(p.x+.21*sin(p.y*2.76),p.y+coord26.y*.68)*1.92;
                vec3 paint=oil94(p*vec2(.96,1.18),border94?.56+.41*light:.19+light*.53,border94?.31:.13);
                if(border94)color=mix(color,paint*(.84+.28*dye.g),.94);
                else color=mix(color,paint*(.61+.48*dye.g),shrub94?.85:.52);
            }
            if(water){
                color=ripple93(color,normalize(coord26-eye28.xyz),coord26.xz,era28.x,.72);
            }else if(profile36.x==9.){
                vec3 incident=normalize(coord26-eye28.xyz);
                vec3 ray=reflect(incident,face36);
                vec2 block=vec2(abs(face36.z)>.65?coord26.x:coord26.z,coord26.y)/vec2(3.87,3.86);
                vec2 edge=abs(fract(block)-.5);
                float window=(1.-smoothstep(.30,.45,edge.y))*(1.-smoothstep(.41,.50,edge.x));
                float lit=smoothstep(.58,.84,seed93(floor(block)))*window;
                color=glazing93(color,ray,.49);
                color+=vec3(.69,.39,.109)*lit*(1.-.51*smoothstep(.04,.29,ray.y));
            }else if(profile36.x==8.)color=mix(color,vec3(1.,.885,.509),.79);
            else if(coord26.y<6.2){
                vec2 field=textureLod(pools93,coord26.xz*vec2(2.5/2048.,2.5/1536.)+.5,0.).rg;
                if(floor93){
                    float shade=field.g;
                    if(era28.z==0.)shade=max(shade,runner28(coord26,sun28.xyz));
                    color*=1.-vec3(.49,.49,.386)*shade;
                }
                color+=vec3(.794,.485,.14)*field.r*(.54+color.g)*(1.-smoothstep(2.3,6.2,coord26.y));
            }
        }
        color+=vec3(.225,.117,.014)*amber;
    }
    ALBEDO=OUTPUT_IS_SRGB?color:color*color;
}
