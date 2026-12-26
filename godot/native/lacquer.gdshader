shader_type spatial;
render_mode unshaded, cull_back;
uniform vec3 season : source_color = vec3(1.0);
global uniform vec4 era28;
global uniform vec4 sun28;
global uniform vec4 cloud28;
global uniform vec4 cap28;
global uniform vec4 rim28;
global uniform float starry93;
global uniform sampler2D palette93 : filter_linear_mipmap, repeat_disable;
#include "res://brush94.gdshaderinc"
uniform bool petal94;
uniform bool borderPlants94;
varying vec3 stroke94;
uniform float species;
uniform float family41;
uniform vec2 breeze;
uniform float bulb;
uniform float evening;
uniform bool botanical;
varying vec2 fibres;
varying float radiance;
varying float glint93;
// DKU_SHARED_GROVE
// DKU_SHARED_BOTANY
void vertex(){
    vec3 base28=MODEL_MATRIX[3].xyz;
    if(species>.5)VERTEX=fauna28(VERTEX,base28,species);
    fibres=vec2(VERTEX.x+.437*VERTEX.z,VERTEX.y-.347*VERTEX.z);
    if(COLOR.r>COLOR.g)fibres=vec2(fibres.y*.074,fibres.x*.53);
    else fibres*=.093;
    vec3 pos=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
    stroke94=vec3(0.);
    // Classify original linear pigments, before mist or seasonal tint.
    bool border94=borderPlants94 && COLOR.g>max(COLOR.r*1.075,COLOR.b*1.17);
    bool plant94=starry93>.5 && (botanical || petal94 || border94);
    if(plant94){
        vec3 b=pos-base28;
        float seed=fract(dot(base28.xz,vec2(.3127,.213)));
        float x=dot(b.xz,vec2(.81,.59));
        float z=dot(b.xz,vec2(-.59,.81));
        float y=family41>.5?b.y-3.8:b.y-.3;
        float t=seed*1.57+.38*y;
        vec2 sketch=vec2(x+.29*z,-y+.37*z);
        stroke94.xy=mat2(vec2(cos(t),sin(t)),vec2(-sin(t),cos(t)))*sketch*(family41>.5?.78:2.05);
        stroke94.xy+=vec2(seed*5.+1.93,1.82+seed*.61);
    }
    if(breeze.y>.5){
        VERTEX+=sway57(VERTEX,pos,base28,UV,breeze,family41,COLOR.rgb);
        pos=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
    }
    // The palette is constant across instances. Convert linear light at
    // the vertices so that dense flower beds do not repeat it per pixel.
    if(PROJECTION_MATRIX[3][3]<.5){
        float mist=.216*smoothstep(42.,206.,-(VIEW_MATRIX*vec4(pos,1.)).z);
        COLOR.rgb=mix(COLOR.rgb,vec3(.644,.778,.801),mist);
    }
    float dist=PROJECTION_MATRIX[3][3]<.5?-(VIEW_MATRIX*vec4(pos,1.)).z:0.;
    COLOR.rgb=foliage28(COLOR.rgb,pos-base28,base28,botanical?1.:0.,dist);
    glint93=0.;
    if(plant94){
        // One travelling brushstroke per cluster of leaves. Evaluate the
        // world-space waves at vertices so the crown keeps its depth.
        vec3 local=pos-base28;
        float height=family41>.5?smoothstep(.77,4.94,local.y):smoothstep(.02,.44,local.y);
        float light=smoothstep(-1.9,1.75,dot(local,sun28.xyz));
        float pigment=clamp(dot(COLOR.rgb,vec3(.31,.59,.10))*1.96,.0,1.);
        float phase=dot(pos,vec3(1.74,2.37,.94))+family41*1.31;
        float stroke=.5+.5*sin(phase+.86*sin(local.x*2.34+era28.x*.63)-.52*era28.x);
        float lift=(.24+.76*height)*(.34+.66*light);
        float face=lift*(.28+.52*pigment+.2*stroke);
        vec3 jade=mix(vec3(.002,.014,.048),vec3(.019,.332,.493),face);
        vec3 ink=mix(jade,vec3(.128,.079,.424),.51*stroke*lift);
        glint93=smoothstep(.78,1.,stroke)*lift*(.35+.65*pigment);
        stroke94.z=clamp(.22+face*.97+pigment*.13,.0,1.);
        float golden=glint93*(family41==8.?1.:.41);
        COLOR.rgb=mix(ink+COLOR.rgb*vec3(.067,.089,.156),vec3(1.,.612,.105),golden);
    }
    radiance=bulb*evening*smoothstep(.17,.42,COLOR.g)*smoothstep(2.66,2.71,VERTEX.y);
    if(OUTPUT_IS_SRGB) COLOR.rgb = pow(max(COLOR.rgb,vec3(0.)),vec3(.454545));
}
void fragment(){
    ALBEDO=mix(COLOR.rgb*season,OUTPUT_IS_SRGB?vec3(1.,.854,.603):vec3(1.,.709,.331),radiance);
    if(starry93>.5 && stroke94.z>.001){
        vec3 paint=oil94(stroke94.xy,stroke94.z,glint93+(petal94?.38:0.));
        ALBEDO=mix(ALBEDO,OUTPUT_IS_SRGB?paint:paint*paint,.85);
    }
    if(botanical){
        if(UV.x>63.){
            // Same crossed branch geometry, cheaper analytic silhouette
            // on compatibility renderers without a texture array.
            vec2 q=2.*(vec2(fract(UV.x),UV.y)-.5);
            float seed=floor(UV.x);
            float a=noise56(q*6.7+seed);
            float b=noise56(q*17.4-seed);
            if(dot(q,q)>.382+.478*a+.472*b||b<.077)discard;
            ALBEDO*=.637+.372*a+.352*b;
        }else if(UV.x>.004){
            float shape=spray57(UV,family41);
            if(shape<.0)discard;
            ALBEDO*=OUTPUT_IS_SRGB?sqrt(shape):shape;
            if(starry93>.5){
                float vein=smoothstep(.98,1.21,shape)*smoothstep(.42,.95,UV.y);
                ALBEDO+=glint93*vein*vec3(.87,.58,.161);
            }
        }
        float fleck=noise56(fibres*21.3)-.5;
        ALBEDO*=1.+fleck*(OUTPUT_IS_SRGB?.146:.29);
    }
}
