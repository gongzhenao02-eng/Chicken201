shader_type spatial;
render_mode diffuse_lambert, specular_disabled, cull_disabled;
global uniform vec4 sun28;
global uniform vec4 era28;
global uniform vec4 cloud28;
global uniform vec4 cap28;
global uniform vec4 rim28;
global uniform float starry93;
uniform sampler2D relief57 : filter_linear_mipmap,repeat_disable;
varying vec3 pos84;
void vertex(){pos84=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
float speck84(vec2 cell){
    vec3 q=fract(cell.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
float mottled84(vec2 p){
    vec2 a=floor(p),t=fract(p);
    t=t*t*(3.-2.*t);
    return mix(mix(speck84(a),speck84(a+vec2(1.,0.)),t.x),
        mix(speck84(a+vec2(0.,1.)),speck84(a+1.),t.x),t.y)-.5;
}
void fragment(){
    vec3 base=COLOR.rgb;
    vec2 g=pos84.xz;
    float dist=length(CAMERA_POSITION_WORLD-pos84);
    float footprint=length(fwidth(g));
  // Only the new canal sheet, never the neighbouring paving, gets ripples.
  if(g.y>281. && abs(pos84.y-.039)<.00013){
    float ix87=mottled84(g*vec2(.67,3.8)+vec2(.05,-.31)*era28.x);
    float streak87=mottled84(g*vec2(.16,1.3)+vec2(.08,.18)*era28.x);
    float reflect87=smoothstep(.12,.57,ix87+.48*streak87);
    float bank87=smoothstep(286.,299.,g.y);
    float glare87=reflect87*(.055+.065*bank87)+.063*bank87;
    base=mix(base*vec3(.69,.777,.892),rim28.rgb,glare87);
  }
    else if(pos84.y<1.53 && dist<145.){
        float near84=1.-smoothstep(30.,84.,dist);
        if(near84>.001){
            float grain=speck84(floor(g*39.))-.5;
            float broad=mottled84(g*.67);
            float chalk=mottled84(g*5.29);
            float fine=1.-smoothstep(.016,.076,footprint);
            float detail=.105*broad+.104*chalk+.27*grain*fine;
            if(base.g>base.r*1.029 && base.g>base.b*1.45){
                vec2 curl=g+pos84.y*vec2(.731,-.624);
                detail=.485*broad+.46*chalk+.584*mottled84(curl*17.2)*fine;
                base+=vec3(.025,.017,.008)*broad*near84;
            }
            base*=1.+detail*near84;
        }
        vec2 p=g+sun28.xz*min(11.,4.1/max(.25,sun28.y));
        vec4 occ=textureLod(relief57,p*vec2(3./2560.,3./1920.)+.5,1.28);
        float shade=smoothstep(.027,.168,occ.g);
        if(shade>.01 && near84>.01)
            shade*=.85+near84*(.65*mottled84(p*3.86)+.43*mottled84(p*10.8));
        float cover=(.432*shade+.277*smoothstep(.013,.236,occ.r))
            *(1.-smoothstep(91.,145.,dist))*(starry93>.5?.89:1.-cap28.w)*(1.-cloud28.x*.8);
        base*=vec3(1.)-vec3(.99,.84,.67)*cover;
    }
    vec3 mist=mix(vec3(.734,.813,.859),rim28.rgb,.43+.46*max(cap28.w,rim28.w));
    float veil=.39*smoothstep(41.,286.,dist)+.32*smoothstep(160.,633.,dist);
    veil=clamp(veil+cloud28.w*.59*smoothstep(14.,194.,dist),0.,.91);
    if(OUTPUT_IS_SRGB)base=pow(max(vec3(.0),base),vec3(.4545));
    else mist=pow(max(vec3(.0),mist),vec3(2.2));
    ALBEDO=base*(1.-veil);
    EMISSION=mist*veil;
    ROUGHNESS=.985;
}
