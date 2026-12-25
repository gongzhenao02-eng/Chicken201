shader_type spatial;
render_mode unshaded, cull_back;
uniform vec3 season : source_color = vec3(1.0);
global uniform vec4 era28;
global uniform vec4 sun28;
global uniform vec4 cloud28;
global uniform vec4 cap28;
global uniform vec4 rim28;
uniform float species;
uniform float family41;
uniform vec2 breeze;
uniform float bulb;
uniform float evening;
uniform bool botanical;
varying vec2 fibres;
varying float radiance;
// DKU_SHARED_GROVE
// DKU_SHARED_BOTANY
void vertex(){
    vec3 base28=MODEL_MATRIX[3].xyz;
    if(species>.5)VERTEX=fauna28(VERTEX,base28,species);
    fibres=vec2(VERTEX.x+.437*VERTEX.z,VERTEX.y-.347*VERTEX.z);
    if(COLOR.r>COLOR.g)fibres=vec2(fibres.y*.074,fibres.x*.53);
    else fibres*=.093;
    vec3 pos=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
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
    radiance=bulb*evening*smoothstep(.17,.42,COLOR.g)*smoothstep(2.66,2.71,VERTEX.y);
    if(OUTPUT_IS_SRGB) COLOR.rgb = pow(max(COLOR.rgb,vec3(0.)),vec3(.454545));
}
void fragment(){
    ALBEDO=mix(COLOR.rgb*season,OUTPUT_IS_SRGB?vec3(1.,.854,.603):vec3(1.,.709,.331),radiance);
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
        }
        float fleck=noise56(fibres*21.3)-.5;
        ALBEDO*=1.+fleck*(OUTPUT_IS_SRGB?.146:.29);
    }
}
