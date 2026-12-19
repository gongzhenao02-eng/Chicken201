// Vertex paint separates ceramic columns, metal fins and teak inside the
// existing four arches. Downlights stay under the soffit in every season.
vec3 frame33(vec3 raw,vec3 n,vec3 p){
    vec3 c=pow(max(vec3(.0),raw),vec3(.454545));
    float sun=max(0.,dot(n,normalize(sun28.xyz)));
    float day=.81+.26*sun+.044*n.y;
    float high=smoothstep(3.47,5.79,p.y);
    float low=exp(-.75*abs(p.y-.509));
    float edge=smoothstep(.46,.873,c.g);
    float glass33=abs(sin((p.x+.431*p.z)*3.11));
    float crest=1.-smoothstep(.06,.433,abs(n.y+.86));
    vec3 noon=c*day*mix(vec3(.926,1.032,1.04),vec3(1.09,.842,.643),rim28.w);
    noon+=vec3(.056,.051,.018)*(edge*glass33*.43+high*.34);
    // Sunlit fascia above the darker, neutral metal soffit.
    float shade45=high*(1.-smoothstep(.0,.6,n.y));
    noon=mix(noon,vec3(dot(noon,vec3(.272,.56,.168)))*vec3(.616,.628,.636),shade45);
    vec3 blue=c*vec3(.339,.488,.641)*(.84+.19*sun+.069*n.y);
    float edge68=smoothstep(6.69,7.19,abs(p.z+15.78));
    float lamp=edge*(.063+.095*high+.58*low+.05*crest+.98*high*edge68);
    float inset=1.-smoothstep(.049,.268,abs(p.y-4.41));
    vec3 warm=vec3(1.,.701,.335)*lamp;
    vec3 night=blue+warm+.084*inset*vec3(1.,.8,.62);
    vec3 out33=mix(noon,night,cap28.w);
    out33*=.97+.03*sin(dot(p,vec3(24.7,6.,18.1)));
    return out33*(1.-.114*cloud28.x)+vec3(.077,.045,.014)*rim28.w*high;
}
