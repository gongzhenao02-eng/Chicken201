"""V58 volume 4. Survey planes: x east, z south. Local offsets in metres."""
from math import cos,sin,pi,hypot
from detail67 import Plane,box,tile,quad,joints,rail,curtain,blades,paving,STEEL,STONE,DARK,WHITE
from survey_parts52 import hedge
from west_axes import LANDINGS
from conference48 import RIVER,LAGOON,LOBBY


def waterside_bay(a,u,w,i):
    # The central pier reaches grade. The single light starts one panel above
    # its counterpart. A recessed slot separates it from the head course.
    pier=min(w*.315,1.369)
    joints(a,u,.056,.431,pier,14.72,.532,'cecabe',18)
    a(u,14.949,.282,pier,.319,.123,'4b4f4f')
    for q in (-1,1):
        x=u+q*(w+2*pier-.51)/4.7
        width=(w-pier)*.5-.235
        sill=.789 if q==-1 else .171
        if q==-1:joints(a,x,.036,.399,width,.744,.395,'cbc8bc',1)
        curtain(a,x,.275,width,1 if q==-1 else 2,[sill,4.013,4.612,7.94,8.433,11.41,11.919,15.084],'8e928f')
        a(x+q*(width*.5-.046),7.683,.413,.064,14.817,.243,'464a49')
        if q==1:
            a(x,2.087,.596,.089,3.872,.539,'d9d7d0')
            a(x,4.313,.361,width-.089,.432,.057,'3f494b')
        if q==-1:
            # E04. A sill only on the single light, with a metal reveal.
            a(x,.801,.47,width+.041,.053,.344,'b9bbb7')
            for sign in (-1,1):
                a(x+sign*(width*.5-.035),2.405,.394,.048,3.229,.186,'495153')
            a(x,4.303,.337,width-.069,.471,.043,'303c43')
            if i%3!=0:
                for j in range(9):
                    a(x+width*(j-4)/10.4,13.661,.343,width/12,2.59,.027,'495356' if j%2 else '44494c')
    x=u-w*.5
    a(x,7.769,1.014,.099,14.747,.151,'d1d3cf')
    for y in (4.704,8.251,11.756):
        a(x,y,.659,.097,.111,.687,'a2a6a3')
        a(x,y-.071,.528,.211,.202,.134,'565e5e')
        a(u,y-.073,.981,w-.011,.046,.209,'818689')
        a(x+.413,y,.569,.053,.089,.864,'a8acaa')
    a(u,15.231,.644,w-.017,.067,.656,'45494a')


def west_bay(a,u,w,j,wing):
    pair=(j+wing)%2==1
    width=w-.499
    sill=.764 if pair else .17
    a(u,8.056,.138,w,15.99,.244,'494a45')
    if pair:joints(a,u,.056,.873,width,sill,.656,'c2bdae',1,2)
    curtain(a,u,.494,width,2,[sill,3.793,4.188,7.678,8.092,11.667,12.243,13.228,15.88],'999e9e')
    if pair:
        joints(a,u,sill,.848,.698,15.86-sill,.441,'5b605f',17)
        for q in (-1,1):a(u+q*.365,8.298,.884,.062,15.15,.105,'bcb9af')
        a(u,15.962,1.028,w+.029,.483,1.238,'d4cfc1')
    else:
        a(u,7.966,1.084,.087,15.866,.194,WHITE)
        if j%3==1:
            for t in range(13):
                height=1.157 if j%2 else 2.287
                a(u+(t+.43)*width/26.7,7.579-height*.5,.551,width/28,height,.021,
                  '8a9489' if t%2 else '7b827d')
    joints(a,u-w*.5,.03,1.172,.472,15.912,.939,'cac7bb',18)
    for h in (4.141,8.046,12.143):
        a(u,h,1.273,w+.021,.136,.219,'d9d9d4')
        a(u-.72,h,.826,.073,.14,.812,'8d9291')
    if wing!=0 or j:
        a(u-w*.5,6.118,1.381,.121,12.112,.128,'dddeda')
    joints(a,u,16.057,1.379,w,.851,1.687,'cbc8be',2,2)
    if j%3==1:a(u,16.435,1.398,.026,.52,.021,'b2a797')
    a(u,.108,.816,w,.211,.479,'474948')


def convention(S,put):
    for k,(start,end) in enumerate(((8.32,21.24),(21.24,37.16),(37.16,54.391))):
        s=S()
        x,z=LANDINGS[1]
        a=Plane(s,x,z,-1,1/6)
        u=(start+end)*.5
        w=end-start
        paving(a,u,4.419,w,2.015,.069,1.177,.667,c='b9b9b2')
        paving(a,u,6.776,w,2.314,.046,.727,.249,True,'747573')
        for j in range(14):
            a(start+w*(j+.5)/14,.078,5.509,w/14-.015,.124,.173,'c0c0ba')
        for j in range(3):
            t=start+(j+.511)*w/3
            hedge(s,a.p(t-1.306,0,2.181)[::2],a.p(t+1.31,0,2.181)[::2],.981,.637,1311+j+k)
        x,_,z=a.p(u,0,4.74)
        put('fw67WestLane'+str(k),s,x,z,28)
    for k,(z1,z2) in enumerate(((-9.734,1.79),(3.819,20.934),(22.45,35.36),(36.65,50.936))):
        s=S()
        z=(z1+z2)*.5
        a=Plane(s,LAGOON+RIVER*z,z,1,-RIVER)
        span=(z2-z1)*hypot(1,RIVER)
        hedge(s,a.p(-span/2,0,.742)[::2],a.p(span/2,0,.742)[::2],.535,.916,k+1190)
        for j in range(18):
            a(span*((j+.5)/18-.5),.049,3.719,span/18-.009,.019,1.69,'a9a89f')
        a(0,.048,2.748,span,.022,.146,'585950')
        put('fw67Lakeside'+str(k),s,a.x,z,28)
    s=S()
    a=Plane(s,LAGOON+RIVER*21.86,21.86,1,-RIVER)
    blades(a,-.688,1.372,1.361,.752,.297,1195)
    blades(a,.893,1.313,.753,.522,.203,1196)
    a(0,.048,2.748,1.917,.022,.146,'585950')
    for i in range(51):
        s.leaf('916845' if i%3 else '987b47',a.p(1.53*cos(i*2.3),.065,1.95+.747*sin(i*1.61)),
               i*1.11,.084,.023,.032)
    put('fw67GrassSign',s,a.x,a.z)
    s=S()
    a=Plane(s,-224.28,54.18,0,-1)
    for u in (-1.71,1.71):
        for j in range(4):
            a(u,.067*(4-j),.977+j*.388,.333,.134*(4-j),.389,'b5b5ac')
    curtain(a,3.789,.559,1.619,2,[.23,4.439,9.953,15.057])
    s.disk('9fa19f',-227.48,4.739,53.13,.251,.072,n=24)
    for j in range(13):
        s.blob('9e5156',a.p(-2.361+.226*sin(j),.518+.061*cos(j),1.84+j*.093),(.056,.038,.047),6,3)
    put('fw67GalleryEnd',s,-224,53,38)
    s=S()
    a=Plane(s,-302.355,-58.8,0,1)
    paving(a,0,0,23.132,3.11,.094,1.227,.48,True,'a6a6a1')
    for j in (0,3,6,9,12):
        u=-11.505+j*1.77
        a(u,1.641,-1.582,.029,3.19,.024,'90948f')
        for h in (.599,1.589,2.793):a(u,h,-1.559,.052,.052,.034,STEEL)
        a(u+.213,3.264,0,.067,.104,3.511,'c6c6c2')
    for j in range(2):
        box(s,'acaaa3',-313.505-.393*j,.024*(2-j),-58.826,.39,.048*(2-j),2.822)
    for x,y in [(-314.17,.891),(-313.204,.966),(-312.47,.966)]:
        s.reed(STEEL,(x,y-.87,-57.41),(x,y,-57.41),.027)
    for x,y,u,v in [(-314.17,.891,-313.204,.966),(-313.204,.966,-312.47,.966),(-312.47,.966,-312.39,.901)]:
        s.reed(STEEL,(x,y,-57.41),(u,v,-57.41),.029,9)
    put('fw67TrellisFloor',s,-302,-59,28)


def east_return(s):
    # Join the front of the first planter to the actual terrace edge.
    # Keep the original roots, braces and the through-stair on the north.
    from waters64 import WELL_X,WELL_Z,QUAY_EDGE
    start=WELL_X+1.836
    span=QUAY_EDGE-start
    centre=start+span/2
    box(s,'6d7854',centre,.433,WELL_Z,span,.483,3.861)
    for q in (-1,1):
        for i in range(6):
            x=start+span*(i+.5)/6
            box(s,'b5b1a3',x,.418,WELL_Z+q*1.97,span/6-.009,.539,.144)
            box(s,'d1cec2',x,.692,WELL_Z+q*1.97,span/6-.008,.056,.169)
        for j in range(7):
            box(s,'74695a',QUAY_EDGE-.19,.041+.037*j,WELL_Z+q*2.045,.417,.034,.014)
    from random import Random
    rng=Random(5082)
    for j in range(280):
        x=start+rng.uniform(.09,span-.17)
        z=WELL_Z+rng.uniform(-1.76,1.76)
        for k in range(4):
            s.leaf(('54693c','627744','718047')[(j+k)%3],(x,.668,z),
                   j+k*1.58,rng.uniform(.139,.232),rng.uniform(.058,.129),.024,.017)


def wells(S,put):
    for q in (-1,1):
        s=S()
        x=-211.535+q*5.115
        from waters64 import QUAY_EDGE,WELL_Z
        for z in (-46.65,-55.1):
            a=Plane(s,x,z,q,0)
            water=q==1 and z==WELL_Z
            if water:
                east_return(s)
                a=Plane(s,QUAY_EDGE-2.16,z,1,0)
            # Outer face is wet. Leave the stair returns flat.
            for j in range(5):
                u=(j-2)*.776
                a(u,.04,2.049,.772,1.262,.244,'8c8b81')
                for i in range(13):
                    a(u,.594-i*.069,2.189,.761,.047,.044,'928f83' if i<8 else '5e584c')
                h=(.394 if water else .244)+.101*cos(j*3.1+q)
                a(u,h*.5-.267,2.221,.76,h,.024,'504737')
                for m in range(6):
                    rise=.071+.04*sin(m*3.78+j*.92)
                    a(u+(m-2.5)*.121,h-.278+rise/2,2.235,.119,rise,.009,'645948')
                a(u,.625,2.181,.766,.032,.113,'615e58')
                a(u,.681,2.074,.768,.065,.398,'c6c3ba')
            a=Plane(s,x,z,q,0)
            for v in (-1,1):
                a(v*1.972,.417,.014,.092,.561,3.988,'aeaba1')
                a(v*1.978,.696,.016,.101,.041,3.989,'c7c3ba')
            for j in range(4):
                box(s,'8c8981',x-q*1.664,.454,z-1.254+j*.837,.096,.417,.828)
            for v in (-1,1):
                # Plain, jointed returns towards the flights; grooved
                # blocks only on the waterside. Keep the end slabs dry.
                if (z+51)*v<0:
                    for j in range(4):
                        a(-q*v*2.069,.352,-1.503+j*.991,.119,.356,.981,'b0ada4')
                tile(s,'656667',x-q*3.681,.228,z+v*.897,2.998,.218)
            for j in range(54):
                t=2.409*j
                s.leaf('657339' if j%3 else '798245',a.p(1.461*sin(t),.707,1.434*cos(t)),t,.426,.159,.035,.039)
        put('fw67Wells'+str(q),s,x,-51,28)
    s=S()
    # E11: keep the photo's open corner at the head of the steps.
    a=Plane(s,-189.497,-15.78,1,0)
    a(1.413,2.271,-.436,2.642,2.288,.023,'bdc3bf')
    put('fw67GuardShade',s,a.x,a.z)
    s=S()
    for x in (-182.986,-178.037,-173.089,-168.143):
        s.disk('727674',x,.142,-19.812,.109,.164,.084,n=12)
        box(s,'353736',x,.144,-19.915,.126,.049,.024)
    put('fw67QuayCaps',s,-175,-20)


def dome(S,put):
    s=S()
    a=Plane(s,-237,135,0,1)
    paving(a,0,-.5,3.104,42.91,.069,.51,.492,True,'b9b7ad')
    for q in (-1,1):
        for i in range(28):a(q*1.586,.066,-21.162+i*1.53,.089,.073,1.523,'a7a79e')
    put('fw67Approach',s,a.x,a.z,28)
    for q in (-1,1):
        s=S()
        for j in range(7):
            x=-237+3.17*q
            z=117+j*6
            s.disk('645440',x,.035,z,.743,.039,n=21)
            for i in range(6):
                t=1.0472*i+j*.642
                s.reed('726653',(x+.105*cos(t),.135,z+.105*sin(t)),
                       (x+.374*cos(t),.057,z+.374*sin(t)),.035,5)
            for k in range(86):
                t=k*2.399+.271*j
                d=.337+.062*(k%4)+.061*sin(5*t+j)
                s.leaf(('506133','718443','596638')[k%3],(x+d*cos(t),.123,z+d*sin(t)),t,.376,.289,.021,.267)
        put('fw67Sedge'+str(q),s,x,135,27)
        for j,(b,e) in enumerate(((115.4,121.26),(125.2,137.76),(140.24,152.72))):
            s=S()
            x=-237+6.229*q
            hedge(s,(x,b),(x,e),.824,1.113,1411+j,('344329','425a37','405131','334032','374328','485b2e'))
            box(s,'514433',x-q*.519,.033,(b+e)*.5,.165,.064,e-b)
            for i in range(int((e-b)*1.92)):
                s.reed('453d2d',(x-q*.263,.051,b+.27+i*.51),(x-q*.34,.323,b+.305+i*.51),.021,5)
            put('fw67DomeHedge'+str(q)+'x'+str(j),s,x,(b+e)/2,27)


def north_front(S,put):
    # Camera E14 sees the eastern bay beyond the north landing.
    s=S()
    a=Plane(s,-182.22,-94.06,0,1)
    for q in (-1,1):
        a(q*6.937,7.891,.877,.613,15.801,1.991,'555b5a')
        joints(a,q*6.238,.032,.949,.77,12.981,1.177,'cec6b8',15,1)
    a(0,15.66,.829,14.516,.615,2.114,'535758')
    curtain(a,0,.355,11.98,11,[12.062,15.363],'898e89')
    joints(a,0,11.738,1.094,12.91,.669,1.683,'cec5b8',1,9)
    for u in (-4.437,0,4.437):
        joints(a,u,.04,.953,2.2,11.732,1.027,'cbc6b7',14,2)
    for u in (-2.201,2.201):curtain(a,u,.551,2.134,2,[.692,5.09,5.813,10.664,11.712])
    put('fw67NorthWing',s,a.x,a.z,38)


def install(S,put):
    north_front(S,put)
    convention(S,put)
    wells(S,put)
    dome(S,put)
