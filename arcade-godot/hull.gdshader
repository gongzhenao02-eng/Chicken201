shader_type spatial;
uniform sampler2D deck_field : filter_linear, repeat_disable;
uniform float deck_power = 1.0;
varying vec3 deck;
varying vec3 plate;
void vertex(){
    deck = (MODEL_MATRIX*vec4(VERTEX,1.0)).xyz;
    plate = length(VERTEX)>0.875?vec3(0.0):abs(VERTEX);
}
void fragment(){
    vec2 uv=deck.xz/80.0+0.5;
    vec4 field=texture(deck_field,uv);
    float ground = 1.0-smoothstep(0.10,0.32,deck.y);
    float grain = fract(52.982*fract(dot(floor(deck*vec3(42.0,380.0,127.0)),vec3(.06711,.00583,.0781))))-.5;
    vec3 pairs = plate.xyz*plate.yzx;
    float trim = smoothstep(.21,.248,max(max(pairs.x,pairs.y),pairs.z));
    float rim = pow(1.0-clamp(dot(NORMAL,VIEW),0.0,1.0),3.0);
    vec3 eye=normalize(deck-CAMERA_POSITION_WORLD);
    vec3 reflected=texture(deck_field,uv+eye.xz*(0.022/max(.45,-eye.y))).rgb;
    float ao=field.a*(1.-smoothstep(.10,1.35,deck.y));
    vec3 gloss = mix(vec3(.42,.74,1.0),COLOR.rgb,.37);
    vec2 grooves=abs(fract(deck.xz*vec2(.53,.37)+.5)-.5);
    float edge=smoothstep(.49,.499,max(grooves.x,grooves.y));
    float nearby=1.-smoothstep(5.,15.,distance(deck,CAMERA_POSITION_WORLD));
    float rivet=1.-smoothstep(.006,.014,length(grooves-vec2(.456,.465)));
    float bevel=1.-smoothstep(0.,.0035,abs(max(grooves.x,grooves.y)-.482));
    float machining=ground*nearby*(.32*edge+.36*rivet-.16*bevel);
    ALBEDO = COLOR.rgb*(.94+.075*grain-.52*ao-machining);
    METALLIC = .13;
    ROUGHNESS = .44;
    EMISSION=gloss*(.098*rim+.058*trim)+deck_power*((.054+.072*ground)*field.rgb+ground*reflected*(.078+.22*rim))*(1.-.55*ao);
    if(ground>.01 && eye.y<-.07){
        vec2 projected=uv+eye.xz*(.014/max(.16,-eye.y));
        vec3 gleam=texture(deck_field,projected).rgb;
        vec3 emitter=max(vec3(0.),gleam-.69*texture(deck_field,projected+vec2(.012,-.008)).rgb);
        EMISSION+=deck_power*ground*nearby*(1.-ao)*emitter*emitter*(.28+.39*rim);
    }
    float shade=1.-.47*ground*ao*ao;
    ALBEDO*=shade;
    EMISSION*=shade;
}
