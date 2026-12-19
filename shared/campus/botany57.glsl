// One UV strip runs from a twig's heel to its bud. The integral part of
// U varies by branch. The zero coordinate is reserved for fully solid leaves.
float spray57(vec2 uv, float family){
    float key=fract(floor(uv.x)*.618034);
    float t=uv.y;
    float mid=(fract(uv.x)-.5)*2.04-.092*sin(4.6*t+key*6.28)*t;
    float x=abs(mid);
    bool willow=family==2.;
    bool needle=family==7.;
    bool fan=family==4.;
    bool plane=family==5.;
    bool flower=family==8.;
    float spread=1.-.58*t*t;
    float tip=smoothstep(.0,.18,t)*(1.-smoothstep(.74,1.,t));
    float rows=needle?9.:(willow?6.:5.);
    float branch=(t-x*(.204+.085*key)+step(0.,mid)*.062)*rows;
    float tier=floor(branch);
    float n=fract(17.17*key+tier*.381+step(0.,mid)*.288);
    float len=spread*(.66+.31*n)*(.49+.51*tip);
    float q=x/max(.06,len);
    float dy=fract(branch)-.5+.109*sin(5.*q+key*6.);
    float side=abs(dy);
    float arch=max(0.,4.*q*(1.-q));
    float width=(willow?.295:needle?.34:fan?.51:plane?.477:.449);
    float shape=width*sqrt(arch);
    if(fan)shape*=.55+1.26*q;
    if(plane)shape*=.93+.21*sin(q*17.+1.4);
    if(flower)shape*=.85+.27*sin(q*10.);
    float rachis=(.046-.034*t)*(1.+.18*n);
    float core=(1.-smoothstep(.52,.98,t))*(.17+.137*tip);
    float endBud=(1.-smoothstep(.0,1.,abs(t-.84)/.16))*(.155+.042*n);
    bool stem=x<rachis;
    bool blade=q<1. && branch>0. && side<shape;
    bool leaflet=x<core*(.56+.44*cos(branch*6.283)) || x<endBud;
    if(!(stem || blade || leaflet))return -1.;
    float veins=1.-smoothstep(.0,.038,side);
    float halfLeaf=.082*sign(dy);
    return (stem?.74:.9)+.17*n+halfLeaf+.075*veins+.061*q;
}
