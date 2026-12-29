// Static survey props carry a linear vertex palette. A reconstructed
// triangle normal preserves thin fins without storing a normal stream.
vec3 facet36(vec3 p,vec3 fallback36){
    // p is camera relative. Its derivative is in world axes.
    vec3 f=cross(dFdx(p),dFdy(p));
    float ls=dot(f,f);
    if(ls<1.e-19)return fallback36;
    f=f*inversesqrt(ls);
    return dot(f,-p)<0.?-f:f;
}
float prop36(vec3 c,float k){
    // Avoid metallic highlights on leaves embedded in the architectural
    // batches. Exclude teal signs and the chromatic green locker enamel.
    if((k==24.||k==40.) && c.g>c.r*1.09 && c.g>c.b*1.42 && c.r>.28*c.g)return 10.;
    if(k>=51. && k<=56.){
        if(k==55. && c.b>c.r*1.21 && c.g>c.r*1.16)return 9.;
        return k;
    }
    if(k==23. || (k>=31. && k<=34.) || k==42. || k==43. || k==49. || k==50.)return k;
    // The exterior batch has both vision units and structural returns.
    // Select the blue vision glass without turning grey seals into mirrors.
    if(k==44.){
        if(c.b>.32 && c.b>1.219*c.r && c.g>1.127*c.r)return 9.;
        if(c.r>1.27*c.g && c.r>1.57*c.b)return 6.;
        return c.r>.746 && c.b<=c.r*1.035?4.:5.;
    }
    if(k==35.)return 2.;
    if(k==36.)return c.g>c.b*1.26?2.:32.;
    if(k==37.)return 3.;
    if(k==38.)return c.b>c.r*1.21 && c.g>c.r*1.16?9.:5.;
    if(k==39.)return 39.;
    if(k==40. || k==41.){
        if(c.r>.915 && c.r>c.b+.154 && c.g>.809)return 40.;
        return k==41.?6.:5.;
    }
    if(k==24.)return 5.;
    if(k==25.)return 6.;
    if(k==26.)return c.r>c.g*1.17?6.:5.;
    if(k==27.)return 0.;
    if(k==29. || k==59.)return k;
    if(k==30.)return 21.;
    return max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b))>.149?5.:11.;
}
// Display-referred campus palette. The sun response is evaluated in linear
// space. Stone stays warm in direct light, cool in the shadow of an arcade.
vec3 tone36(vec3 rgb){
    vec3 c=max(vec3(0.),rgb);
    float y=dot(c,vec3(.233,.686,.081));
    c=mix(vec3(y),c,1.066);
    c=(c-.46)*1.053+.446;
    vec3 peak=max(c-.812,vec3(0.));
    return clamp(min(c,vec3(.812))+peak/(1.+peak*3.33),vec3(.014),vec3(1.));
}

// A compact isotropic GGX lobe. World-space coordinates stay locked to a
// surface through all camera modes. Coarse geometry uses only the base lobe.
vec3 material36(vec3 rgb,vec3 p,vec3 n,vec2 uv,float kind,float span,float wet,float visibility){
    float near36=1.-smoothstep(.032,.155,span);
    bool metal=kind==5.||kind==7.||kind==20.;
    bool wood=kind==6.||kind==12.||kind==19.;
    bool stone=kind==3.||kind==4.||kind==11.||kind==13.||kind==16.||kind==15.;
    bool garden=kind==2.||kind==10.;
    bool paint=metal && rgb.r>1.38*rgb.g;
    float m=metal?(paint?.16:.79):.0;
    float r=metal?(paint?.318:.38):(wood?.58:(stone?.722:(garden?.93:.82)));
    if(kind==15.||kind==18.)r=.405;
    if(kind==14.)r=.658;
    float rain=wet*.77;
    float local36=0.;
    vec2 micro36=vec2(.0);
    if(near36>.001 && era28.z!=1.){
        vec2 grainUV=uv*.254;
        if(wood)grainUV=uv*vec2(.078,1.32);
        if(metal)grainUV=uv*vec2(.026,1.84);
        vec3 g=proceduralTexture56(grainUV).rgb-.5;
        if(kind==1.||kind==2.){
            vec2 stoneUV=p.xz*31.7;
            float damp=1.-smoothstep(.015,.051,span);
            g+=damp*.48*(vec3(noise56(stoneUV),noise56(stoneUV+3.24),noise56(stoneUV*.46))-.5);
        }
        local36=(g.r*.64+g.g*.35)*near36;
        micro36=(g.rg+g.gb*.217)*near36;
        if(stone){
            vec2 veinUV=uv*vec2(.074,.257);
            vec2 marble=proceduralTexture56(veinUV+g.rg*.013).gb-.5;
            float vein=smoothstep(.164,.28,marble.x+.46*marble.y);
            rgb*=1.+(.16*marble.x-.066*vein+.087*g.r)*near36;
            rgb+=.012*vec3(1.,.77,.53)*vein*near36;
        }
        if(wood){
            float ring=sin(uv.y*127.+g.r*5.+1.32*sin(uv.x*2.1+g.b));
            rgb*=1.+(.19*g.g+.029*ring)*near36;
        }
        if(metal)rgb*=1.+(.101*g.g+.043*g.r)*near36;
    }
    r=clamp(r+local36*.175-rain*.48,.144,.985);
    vec3 v=eye28.w>.5?normalize(eye28.xyz-p):normalize(vec3(.12,.86,.52));
    vec3 N=n*mix(-1.,1.,step(0.,dot(n,v)));
    vec3 tangent=abs(N.y)>.74?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),N));
    float bump=(garden?.38:(metal?.039:(stone?.119:.088)))*(1.-rain*.61);
    N=normalize(N+(tangent*micro36.x+cross(N,tangent)*micro36.y)*bump);
    vec3 l=normalize(sun28.xyz);
    vec3 h=normalize(v+l+vec3(.00003));
    float nl=max(.0,dot(N,l));
    float nv=max(.035,dot(N,v));
    float nh=clamp(dot(N,h),0.,1.);
    float vh=clamp(dot(v,h),0.,1.);
    float a=r*r;
    float a2=a*a;
    float q=nh*nh*(a2-1.)+1.;
    float D=a2/(3.14159*q*q+.00002);
    float k=(r+1.)*(r+1.)*.125;
    float G=nl/(nl*(1.-k)+k);
    G*=nv/(nv*(1.-k)+k);
    vec3 f0=mix(vec3(.038),rgb*rgb,m);
    vec3 F=f0+(1.-f0)*pow(1.-vh,5.);
    vec3 spec=min(vec3(.53),F*(D*G/(4.*nv+.0001)));
    vec3 reflected=reflect(-v,N);
    float fres=pow(1.-clamp(nv,0.,1.),4.);
    vec3 sky=mix(vec3(.158,.196,.241),mix(rim28.rgb,cap28.rgb,smoothstep(.0,.87,reflected.y)),
                 smoothstep(-.17,.31,reflected.y));
    vec3 sunColor=mix(vec3(1.,.926,.789),vec3(1.,.484,.183),rim28.w);
    float direct=(1.-cloud28.x*.79)*(1.-cap28.w)*visibility;
    vec3 c=rgb*rgb;
    if(era28.z>=0.){
        c*=mix(vec3(.775,.854,.982),vec3(1.077,1.018,.962),smoothstep(.0,.73,nl)*visibility);
        c+=spec*sunColor*direct*(garden?.37:.85);
        c=mix(c,sky*sky,clamp((.04+fres*.65+m*.32+rain*.19)*(1.-r)*(.6+.4*visibility),0.,.64));
    }else{
        c+=vec3(.034,.025,.016)*spec;
        c*=vec3(1.022,.995,.969);
    }
    return tone36(sqrt(max(c,vec3(0.))));
}
