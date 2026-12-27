shader_type spatial;
uniform bool flooring;
uniform bool helmet;
varying vec3 panel;
void vertex(){panel=VERTEX;}
void fragment(){
    vec3 paint = COLOR.rgb;
    float rim = 1.0-clamp(dot(NORMAL,VIEW),0.,1.);
    if(helmet){
        float x=abs(panel.x);
        float band=1.-smoothstep(.108,.117,x)+smoothstep(.132,.138,x)*(1.-smoothstep(.151,.158,x));
        paint=mix(paint,vec3(1.,.99,.925),band);
    }
    if(flooring){
        float d=max(abs(panel.x),abs(panel.z));
        float dots=1.-smoothstep(.13,.19,length(fract(panel.xz*vec2(64.,36.))-.5));
        float side=abs(panel.x);
        float grip=smoothstep(.325,.35,side)*(1.-smoothstep(.414,.43,side));
        float rib=smoothstep(.78,.91,cos((panel.z+side*.6)*94.));
        float groove=1.-smoothstep(.001,.005,abs(side-.318));
        paint*=(1.-.22*smoothstep(.42,.51,d))*(.96+.025*sin(panel.z*44.)+.03*panel.z);
        paint*=1.-.12*grip-.11*groove;
        paint+=.09*grip*rib+.065*(1.-smoothstep(.001,.004,abs(side-.423)));
        paint+=.05*dots*(1.-smoothstep(6.,16.,length(VERTEX)))+.075*(1.-smoothstep(.001,.003,abs(d-.452)));
    }
    ALBEDO=paint;
    EMISSION=vec3(.25,.3,.39)*rim*rim*rim+.045*smoothstep(.27,.45,reflect(-VIEW,NORMAL).y);
    if(!flooring){
        ALBEDO*=mix(vec3(.76,.83,.92),vec3(1.),smoothstep(-.69,.45,NORMAL.y));
        EMISSION+=vec3(.06,.09,.12)*pow(rim,4.)+.065*smoothstep(.87,.986,reflect(-VIEW,NORMAL).y);
    }
    ROUGHNESS=flooring?.72:.34;
}
