shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never;
#include "res://starry93.gdshaderinc"
global uniform vec4 sun28;
global uniform vec4 cloud28;
global uniform vec4 era28;
global uniform vec4 walk28;
global uniform vec4 eye28;
global uniform vec4 cap28;
global uniform vec4 rim28;
uniform vec3 zenith;
uniform vec3 horizon;
uniform vec3 sun_axis;
varying vec3 direction;
void vertex(){direction=VERTEX;}
// DKU_SHARED_HORIZON
void fragment(){
    vec3 color;
    if(starry93>.5){
        vec3 ray=normalize(direction);
        color=panorama93(ray,0.);
        // Animate luminosity in the painted stars without sliding the
        // panorama across the skyline. Reduced motion freezes the clock.
        float beat=sin(dot(ray,vec3(35.,53.,-24.))+era28.x*1.46);
        color+=vec3(.122,.102,.046)*smoothstep(.56,.91,color.r)*(.62+.38*beat);
        if(era28.z==0. && ray.y>.012 && ray.y<.98){
            vec2 grid=vec2(fract(atan(ray.z,ray.x+.000001)*.15915494+1.066)*210.,ray.y*38.);
            vec2 cell=floor(grid);
            float seed=seed93(cell);
            vec2 d=abs(fract(grid)-.14-.72*vec2(seed93(cell+2.),seed93(cell+7.)));
            float pulse=.5+.5*sin(seed*357.+era28.x*(.86+1.6*seed));
            float point=1.-smoothstep(.003,.061,dot(d,d)*19.);
            float beam=1.-smoothstep(.001,.005,d.x*d.y+.024*(d.x+d.y));
            float stars=smoothstep(.74,.986,seed)*smoothstep(.012,.13,ray.y)*(1.-smoothstep(.79,.98,ray.y));
            color+=vec3(1.,.902,.626)*stars*(point+beam*.74*pulse*pulse)*(.28+.86*pulse);
        }
    }else color=daylight(direction,zenith,horizon,sun_axis);
    ALBEDO=OUTPUT_IS_SRGB?color:color*color;
}
