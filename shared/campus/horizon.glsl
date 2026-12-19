// Two moving layers of eroded cumulus and high hazy cirrus. The shaded and
// sunward samples are taken along the same world ray on both clients.
float spark28(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.186,.357,.458));
    q+=dot(q,q.yzx+47.2);
    return fract((q.x+q.y)*q.z);
}

vec3 daylight(vec3 rayIn,vec3 highColor,vec3 lowColor,vec3 lightDirection){
    vec3 v=normalize(rayIn);
    vec3 axis=normalize(sun28.xyz);
    float height=max(0.,v.y);
    float cloud=cloud28.x;
    float night=cap28.a;
    float dusk=rim28.a;
    float mu=max(0.,dot(v,axis));
    vec3 fogColor=mix(vec3(.72,.798,.85),vec3(.114,.186,.271),night);
    vec3 bottom=mix(lowColor,fogColor,cloud*.76);
    vec3 top=mix(highColor,fogColor*.75,cloud*.72);
    // A long, low horizon leaves enough blue for an eye-height skyline.
    top=mix(top,top*vec3(.571,.842,1.01),1.-night);
    float gold33=dusk*(1.-cloud*.73);
    bottom=mix(bottom,vec3(1.,.757,.531),gold33*.73);
    top=mix(top,vec3(.306,.446,.679),gold33*.796);
    bottom=mix(bottom,vec3(.862,.841,.757),.205*(1.-night)*(1.-cloud));
    vec3 sky=mix(bottom,top,1.-exp(-height*(5.54-2.78*night)));
    sky+=vec3(.243,.129,.12)*gold33*exp(-pow(abs(height-.131)*7.9,2.));
    sky+=vec3(.19,.071,.027)*pow(mu,7.1)*(1.-night)*(1.-cloud);
    if(era28.y==3.)sky=mix(sky,vec3(.79,.853,.937),.159*(1.-night));
    sky+=mix(vec3(.265,.20,.083),vec3(.088,.125,.17),night)*pow(mu,9.)*(1.-cloud*.84);
    vec3 right=normalize(cross(axis,vec3(0.,1.,0.)));
    vec2 p=vec2(dot(v,right),dot(v,cross(right,axis)));
    float d=length(p);
    if(night>.5){
        vec2 grid=(v.xz/(v.y+1.51)+vec2(.27,.18))*201.;
        vec2 tile=floor(grid);
        float seed=spark28(tile);
        vec2 dotPos=fract(grid)-.17-.66*vec2(spark28(tile+2.),spark28(tile+3.));
        float mag=smoothstep(.917,1.,seed);
        float flicker=.88+.12*cos(era28.x*2.+seed*80.);
        float stars=(1.-smoothstep(.009,.066+.036*mag,length(dotPos)))*mag*flicker;
        sky+=mix(vec3(.67,.8,1.),vec3(1.,.89,.66),fract(46.*seed))*stars*smoothstep(.015,.186,height);
        if(mu>.99){
            vec2 moon=p/.034;
            float mask=1.-smoothstep(.953,1.02,length(moon));
            vec3 n=vec3(moon,sqrt(max(.0,1.-dot(moon,moon))));
            float phi=sun28.w*6.283185;
            float lit=smoothstep(-.085,.09,dot(n,vec3(sin(phi),0.,-cos(phi))));
            float craters=proceduralTexture56(moon*.226).g;
            sky=mix(sky,mix(vec3(.201,.291,.46),vec3(.884,.904,.867)+.25*(craters-.52),lit),mask);
            sky+=vec3(.19,.216,.28)*exp(-d*29.);
        }
    }else{
        float disk=(1.-smoothstep(.023,.026,d))*step(.95,mu);
        sky+=vec3(1.,.74,.28)*(.72*exp(-14.*d)*step(.7,mu)+1.4*disk);
    }
    float time=era28.x;
    // The old sky used repeating image UVs. Metre-independent cloud cells
    // need a wider range and a nonzero offset to avoid a vacant blue disc.
    vec2 uv=v.xz/(height+.151)*vec2(1.67,1.99);
    vec2 uv1=uv+vec2(6.31,-9.27)+vec2(-time*.0098,time*.0031);
    float vapor=fbm56(uv1);
    float erode=fbm56(uv*3.23-vec2(.018,.009)*time);
    float value=vapor-.204*(erode-.5)-.124*(noise56(uv1*.747)-.5);
    float level=.571-.312*cloud;
    float depth=smoothstep(level-.093,level+.099,value);
    vec2 towards=normalize(axis.xz)*.158;
    float rim=smoothstep(.0,.223,vapor-fbm56(uv1+towards));
    vec3 base=mix(vec3(.579,.692,.797),vec3(.626,.453,.531),dusk);
    vec3 crown=mix(vec3(1.,.994,.95),vec3(1.,.807,.583),dusk);
    vec3 cotton=mix(base,crown,clamp(.57+rim*.67-(value-level)*1.14,.0,1.));
    cotton=mix(cotton,mix(vec3(.327,.427,.554),vec3(.799,.857,.909),.6+rim*.29-vapor*.67),smoothstep(.45,1.13,cloud));
    cotton=mix(cotton,vec3(.117,.178,.302)*(.68+vapor*.41+rim*.57+pow(mu,12.)),night);
    float edge=smoothstep(.004,.098,height);
    float lipSun=smoothstep(.11,.38,rim)*(1.-smoothstep(.54,.91,depth));
    cotton+=mix(vec3(.15,.19,.19),vec3(.47,.29,.104),dusk)*lipSun*(1.-night)*(1.-cloud);
    sky+=vec3(.123,.067,.041)*gold33*(1.-smoothstep(.0,.38,height));
    float cirrus=smoothstep(.51,.81,fbm56(uv*vec2(.79,3.27)-time*.006));
    sky=mix(sky,crown,.22*cirrus*edge*(1.-night));
    sky=mix(sky,cotton,depth*edge*(.91-.49*night));
    sky+=vec3(.081,.123,.204)*night*pow(1.-height,3.);
    // Fine stellar dust in a slanted ribbon. No skyboards or full-screen pass.
    if(night>.0){
        float belt=exp(-5.1*abs(v.x*.57+v.z*.186-v.y+.28));
        sky+=vec3(.16,.162,.242)*belt*erode*(1.-depth)*(1.-cloud);
    }
    return mix(sky,fogColor,cloud28.w*(.99-.57*height));
}
