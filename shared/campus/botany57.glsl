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
    float tint57=-1.;
    if(family==1. || family==6.){
        vec2 v=vec2(mid*(family==1.?5.3:4.1),t*7.65);
        v.x+=.39*sin(v.y*2.25+11.*key);
        v.y+=x*1.63+.28*sin(v.x*2.07+key*23.);
        vec2 g=floor(v);
        float j=fract(g.x*.137+g.y*.678+g.x*g.y*.227+key*9.177);
        vec2 c=fract(v)-.5;
        float r=fract(.316+4.781*j);
        c+=vec2(j-.5,r-.5)*.38;
        float k=sign(mid+.0001)*(.15+.52*r);
        vec2 p=vec2(c.x-k*c.y,k*c.x+c.y);
        float cone=1.-smoothstep(.412+.394*j,.846+.14*r,x+.52*t*t);
        float breadth=.41+.18*j;
        float blade=dot(p*vec2(1./breadth,1.46),p*vec2(1./breadth,1.46));
        float lobe=smoothstep(.15,.49,t)*(1.-smoothstep(.7,1.,t));
        if(x<=.04 || (blade<=cone*(.803+.765*lobe) && t<=.842+j*.166))
            tint57=.757+.321*j+.174*r+.111*sign(p.x)+.074*(1.-smoothstep(.01,.074,abs(p.x)));
    }else{
        float spread=1.-.58*t*t;
        float tip=smoothstep(.0,.18,t)*(1.-smoothstep(.74,1.,t));
        // Short lateral branchlets carry individual leaves. The image
        // remains procedural and continuous when the camera turns under it.
        float rows=needle?13.:(willow?11.:fan?6.:7.);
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
        float branchlet=abs(dy)+.025*q;
        float twig=(.046-.031*q);
        float bladePhase=q*(needle?5.:(willow?1.36:2.79))+.47*n-.83*branchlet;
        float q2=fract(bladePhase);
        float pair=sqrt(max(.0,4.*q2*(1.-q2)));
        float rim=shape*(.28+.81*pair);
        if(needle)rim*=.91;
        bool blade=q<1. && branch>0. && (side<rim || side<twig);
        bool leaflet=x<core*(.56+.44*cos(branch*6.283)) || x<endBud;
        if(stem || blade || leaflet){
            float veins=1.-smoothstep(.0,.038,side);
            float halfLeaf=.113*sign(dy)+.094*(q2-.5);
            tint57=(stem?.74:.9)+.17*n+halfLeaf+.075*veins+.061*q;
        }
    }
    return tint57;
}
