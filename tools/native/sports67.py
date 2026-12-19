"""Audit 0113–0375. Visible exterior sections only."""
from math import sin,cos,pi
from survey_parts52 import hedge
from detail67 import (Plane,box,quad,tile,curtain,rail,panel,paving,blades,
                      racks,leaf_door,bins,shades,STONE,WHITE,DARK,STEEL,GLASS)
from wayfinding67 import text,arrow

def stands(S,put):
    # 0038: low planting at the exit, both sides of the exposed path.
    s=S()
    a=Plane(s,379.84,-142,1,0)
    for q in (-1,1):
        v=q*2.145
        blades(a,v,2.684,1.036,2.79,.301,184+q,.182)
        for side in (-1,1):
            a(v+side*.542,.105,2.684,.075,.194,2.951,STONE)
            a(v,.105,2.684+side*1.435,1.036,.194,.078,STONE)
    put('fw67ApronBeds',s,382,-142,28)
    for i,z in enumerate((-170.5,-154.3,-125.6,-107.3)):
        s=S();a=Plane(s,378.44,z,1,0)
        paving(a,0,1.693,15.68,2.301,.084,.684,.276,True,'a29284')
        for q in (-1,1):
            length=3.087 if not i else 2.511
            u=q*(6.3 if not i else 4.91)
            blades(a,u,.311,length,.782,.36,i+843)
            a(u,.111,.758,length,.193,.125,'b7b5ac')
            for sign in (-1,1):a(u+sign*length/2,.108,.333,.089,.187,.851,STONE)
        if i==0:
            # A09. A recess per door. Hardware and the thin soffit
            # remain solid even where the screen uses a perforated shader.
            for sign in (-1,1):
                u=2.12*sign
                a(u,1.246,-.362,3.99,2.487,.136,'bcb9ae')
                a(u,1.158,-.251,1.34,2.314,.117,DARK)
                a(u,1.134,-.179,1.232,2.213,.064,'e3e3dc')
                a(u+.42*sign,1.008,-.118,.034,.378,.066,STEEL)
                a(u-.235,2.078,-.137,.72,.061,.023,STEEL)
                a(u,2.861,.04,3.83,.081,1.056,'a4a6a5')
                s.disk(DARK,*a.p(u,2.798,.133),.107,.057,n=10)
                s.disk('e7e4d9',*a.p(u,2.765,.133),.067,.018,n=10)
        put('fw67Apron'+str(i),s,a.x,z,28)
    # IMG_3619. Follow the measured polygon of North track pavilion. The
    # exposed short return stops before the separate side stair at -197.92.
    s=S()
    outline=[(352.525,-222.077),(352.525,-213.766),(359.784,-213.766),
             (362.519,-211.347),(362.519,-204.404),(369.778,-204.404),
             (369.778,-215.292),(361.888,-222.077)]
    for (x,z),(u,v) in zip(outline,outline[1:]+outline[:1]):
        length=((x-u)**2+(z-v)**2)**.5
        a=Plane(s,(x+u)/2,(v+z)/2,z-v,u-x)
        a(0,2.00,.037,length+.067,4.0,.063,'383739')
        count=round(length/1.47)
        for j in range(count):
            w=length/count
            for y,h in ((1.249,2.476),(3.232,1.453)):
                a((j+.5)*w-length/2,y,.078,w-.014,h,.032,('626163','605f62','635f61')[j%3])
        a(0,4.019,.045,length+.18,.074,.148,'484749')
    tile(s,'535153',366.064,4.058,-209.665,7.399,10.62)
    # Low beds with a square return. Do not add trees where the ground
    # contact is occluded in the single photograph.
    rust=('452d29','804037','743330','50342d','73463c','8e5042')
    for j,(x,z,nx,nz,w) in enumerate(((366.17,-204.31,0,1,7.47),
                                    (362.4,-207.90,-1,0,7.12),
                                    (356.61,-213.64,0,1,6.64))):
        a=Plane(s,x,z,nx,nz)
        a(0,.104,.432,w,.141,.914,'514337')
        a(0,.131,.92,w,.257,.142,'aba699')
        a(0,.262,.92,w+.035,.044,.184,'cfcbc1')
        for q in (-1,1):
            a(q*w/2,.138,.425,.118,.271,1.069,'bdb7ac')
        hedge(s,a.p(-w*.5+.14,0,.458)[::2],a.p(w*.5-.14,0,.458)[::2],.71,.499,3619+j,rust)
    # Keep drain perforations and the cover outside the chamfered hedge.
    for (x,z),(u,v) in [((348.97,-209.41),(352.13,-209.41)),((352.13,-209.41),(354.05,-211.54))]:
        a=Plane(s,(x+u)*.5,(z+v)*.5,z-v,u-x)
        l=((x-u)**2+(z-v)**2)**.5
        for i in range(10):a(l*((i+.5)/10-.5),.048,0,.144,.011,.025,'2e2623')
    box(s,'843f36',352.124,.04,-209.425,.412,.025,.386)
    box(s,'472a26',352.124,.056,-209.425,.168,.009,.027)
    put('fw67NorthEdge',s,359.6,-211.4,38)
    s=S()
    for j in range(13):
        t=-.945+j*.069
        def edge(t,r):
            # Inverse rotation of stadium31. The kerb follows the same
            # tangent as the 41.69 m outer lane, including the 1.7% skew.
            x,z=r*sin(t),39+r*cos(t)
            return 317.09+x-.017*z,-140+z+.017*x
        if not 5<=j<9:
            hedge(s,edge(t,42.321),edge(t+.069,42.321),.659,.536,3621+j)
            for r in (41.84,42.795):
                p=edge(t,r);q=edge(t+.069,r)
                s.reed('97978f',(p[0],.037,p[1]),(q[0],.037,q[1]),.064,4)
        for m in range(5):
            p=edge(t+.0138*m,41.524)
            q=edge(t+.0138*m+.007,41.524)
            s.reed('393f39',(p[0],.031,p[1]),(q[0],.031,q[1]),.019,5)
        if j in (2,3,4):
            r=37.521+1.19*(j-2)
            x,z=edge(t,r)
            for b in (-.021,.021):
                s.reed('e6b339',(*edge(t+b*.42,r-.35)[:1],.043,edge(t+b*.42,r-.35)[1]),
                       (x,.043,z),.021,4)
            for q in (-1,1):
                bx,bz=edge(t+.003*q,r-.149)
                s.reed('e7b434',(bx,.043,bz),(x,.043,z),.022,4)
    put('fw67TrackBend',s,299,-61,28)

def tennis(S,put):
    for j in range(3):
        z=-76-j*20
        s=S();scrim=S();wire=S()
        a=Plane(s,266.62,z,1,0)
        def cell(t,b,h,d):
            return [(x,y,z0) for x,y,z0 in (a.p(t,.17,d),a.p(b,.17,d),a.p(b,h,d),a.p(t,h,d))]
        for i in range(5):
            u=-10+4*i
            quad(wire,'367358',cell(u,u+4,4.128,0),both=True)
            for n in range(14):
                def at(v,y):
                    q=v/14
                    edge=(1-abs(2*q-1))
                    sag=.042*edge*sin(1.7*v+j)*max(0,1-y*.48)
                    fold=.076*sin(v*1.97+y*1.58)*(1-edge)**2
                    return a.p(u+q*4,y+sag,.091+fold)
                quad(scrim,'295749',[at(n,.19),at(n+1,.19),at(n+1,2.073),at(n,2.073)],both=True)
            for h in (.21,1.997):
                for n in range(8):
                    def around(t):return (u+.096*cos(t),h,.096*sin(t))
                    a.line('9da880',around(n*pi/4),around((n+1)*pi/4),.012,5)
                a.line('9da880',(u,h,.096),(u+.136,h,.094),.012,5)
        paving(a,0,2.537,20,2.883,.054,1.442,.958,False,'b9b9b1')
        for u,w in ((-6,8),(5,10)) if j==1 else ((0,20),):
            a(u,.044,4.221,w,.076,.57,'665646')
            hedge(s,a.p(u-w/2,0,4.221)[::2],a.p(u+w/2,0,4.221)[::2],.528,.337,2199+j)
        put('fw67TennisWalk'+str(j),s,269,z,28)
        put('fw67Wire'+str(j),wire,a.x,z)
        put('fw67Scrim'+str(j),scrim,a.x,z)

def slope(S,put):
    # Open end is east. The mouth ends at a shadow plane under the path.
    s=S();z=-49.58
    def y(x):return .051-(381-x)*.167
    quad(s,'686762',[(x,y(x),z+v) for x,v in [(368,-2),(368,2),(381,2),(381,-2)]],both=True)
    box(s,'1a2022',367.959,-.89,z,.164,2.619,4.226)
    box(s,'484c4c',368.401,.353,z,1.12,.267,4.374)
    for side in (-1,1):
        v=z+side*2.081
        box(s,'535758',374.5,-.712,v,13.084,3.01,.191)
        box(s,'7b7c77',374.5,.812,v,13.16,.047,.227)
        for i in range(11):
            x=380.84-i*1.176
            box(s,'e2b442',x,y(x)+.44,v-side*.104,.093,.49,.022)
        for i in range(5):box(s,('383b3a','d8a634')[i%2],381.056,.09+.156*i,v,.052,.156,.218)
        if side==1:rail(Plane(s,374.5,v,0,1),0,0,13.052,.839,.919,1.33,9)
        for j in range(3):
            x=381.944+j*.731
            s.disk('23292c',x,.083,z+side*1.477,.191,.124,n=8)
            s.disk('bc6137',x,.467,z+side*1.477,.085,.729,.064,n=8)
            s.disk('efeedd',x,.62,z+side*1.477,.082,.137,n=8)
    tile(s,'444746',381.09,.064,z,.237,4.021)
    for j in range(45):tile(s,'888987',381.09,.068,z+(j-22)*.088,.229,.036)
    for q in (-1,1):
        for j in range(5):
            x=381.38+.721*j
            s.reed('f0efe6',(x,.043,z+q*1.84),(x+.893,.043,z+q*.03),.042,4)
        # The service hatch stops at the outer apron. There is no
        # evidence for the second box that extended into the east lane.
        s.reed('e7e6db',(381.31,.047,z+q*1.89),(385.18,.047,z+q*1.89),.032,4)
    for j in range(5):
        x=369.86+1.47*j
        for h,r,t,c in ((.077,.221,.088,'797e7b'),(.462,.119,.79,'a9b2b0'),(.725,.121,.091,'e4c15c')):
            s.disk(c,x,h,-52.84,r,t,n=10)
    for j in range(10):box(s,('f4edde','ad4d36')[j%2],370+.259*j,.468,-53.18,.259,.074,.071)
    for x in (370,372.3):s.disk(STEEL,x,.251,-53.18,.048,.477,n=7)
    a=Plane(s,381.72,-52.189,1,0)
    a(0,.76,0,.071,1.479,.071,DARK);a(0,1.389,0,1.52,.334,.061,'833729')
    text(a,.14,1.389,.038,'人防工程',.943,.221)
    arrow(a,-.542,1.389,.047,'left',.141)
    put('fw61Corner',s,381,-47,28)

def elevations(S,put):
    glass=S()
    for i,(x,z,nx,nz,u0,w,count) in enumerate([
            (380.3,-28,1,0,5.56,23.99,8),(380.3,-28,1,0,-14,6,2),
            (365.31,-46.31,0,-1,0,29.7,9),(281.3,-46.31,0,-1,0,34,9),
            (320.76,-46.31,0,-1,0,28,7)]):
        s=S();a=Plane(s,x,z,nx,nz);pitch=w/count
        for j in range(count):
            u=u0+(j+.5)*pitch-w/2
            curtain(a,u,.922,pitch,2,[.21,4.474,6.553,12.927])
            a(u,5.515,1.071,pitch-.04,2.061,.083,'666b70')
            a(u,6.592,1.125,pitch-.036,.048,.131,STEEL)
            if i>1:panel(a,u-pitch/2,6.588,1.441,.677,13.011,1,14)
            else:
                for k in range(13):a(u-1.465,1.04+.899*k,1.886,.056,.059,.048,'b2b1a8')
        a(u0,13.227,1.26,w,.51,1.038,STONE)
        a(u0,12.944,1.203,w,.068,1.028,DARK)
        curtain(a,u0,1.017,w,count*3,[13.484,22.737])
        if i<2:
            rail(a,u0,1.586,w,.25,1.121,1.12,glass=glass)
            a(u0,.129,1.598,w,.25,.33,STONE)
        put('fw67SportsBay'+str(i),s,x,z,38)
    put('fw67Guard',glass,381,-28)
    s=S();a=Plane(s,382.47,-23.61,1,0)
    a(0,1.656,.157,1.263,.193,.037,'495565')
    text(a,0,1.646,.18,'体育馆',.629,.125,'8bb4df')
    text(a,.485,.826,.149,'SPORTS COMPLEX',1.11,.095,'9fc4ec',True)
    a=Plane(s,369.6,-10,0,1)
    curtain(a,0,.248,20.92,14,[.242,4.26,8.704])
    a(0,8.921,.306,20.94,.175,1.017,STONE)
    a(0,.16,.279,20.94,.242,.499,STONE)
    # F03–F04: return the grey panel joints across the two glazed
    # storeys. Keep the projecting lips in front of the glass.
    panel(a,5.07,6.556,1.38,3.744,12.76,2,9,'c1c0b8')
    a(5.07,.24,1.262,3.812,.46,.416,STONE)
    a(6.238,.241,1.49,.462,.145,.05,DARK)
    a(-1.532,4.36,.496,9.341,.855,.233,'73777a')
    a(-1.532,8.794,.814,9.442,.257,1.363,WHITE)
    shades(a,-1.532,5.192,1.263,9.386,5,.643,1.019)
    for j in range(6):
        a(-5.428+1.562*j,6.517,1.739,.04,3.014,.067,STEEL)
    for h in (1.537,3.171):a(-1.532,h,.467,9.415,.067,.117,'adb2b0')
    b=Plane(s,380.27,-13.48,1,0)
    curtain(b,0,1.104,5.42,2,[.169,4.26,8.69])
    b(0,4.381,1.244,5.38,.887,.152,'7d8185')
    b(0,.249,1.291,5.511,.457,.226,STONE)
    put('fw67SportsCorner',s,374,-11,38)
    s=S();a=Plane(s,339.409,-9.67,0,1)
    for q in (-1,1):
        curtain(a,q*5.919,.346,6.846,5,[.16,3.807,7.673])
        a(q*5.921,1.36,.471,6.832,.073,.013,'acbcbf')
        for k in range(5):
            for h in (5.046,6.11):
                a(q*(3.14+1.33*k),h,.474,.302,.036,.019,'d8ddd8')
                a(q*(3.14+1.33*k)+.383,h,.474,.302,.036,.019,'d8ddd8')
    curtain(a,0,3.166,35.328,25,[18.94,22.42])
    a(0,22.511,3.28,35.38,.203,.34,WHITE)
    a(6.47,14.052,3.353,7.894,.977,.203,'a6a6a0')
    # 0306: one wide stone pier divides a short bay from a long bay.
    # Keep the outer piers of the original frame.
    panel(a,-6.057,13.72,3.666,4.813,9.896,3,6,WHITE)
    a(8.52,13.802,3.193,24.233,1.131,.352,'b1b3ad')
    for start in (10.114,14.777):
        shades(a,8.52,start,3.267,24.231,5,.721,.677)
    for j in range(10):
        a(-3.312+j*2.619,14.033,3.602,.038,8.111,.068,'999e9e')
    put('fw67HallSouth',s,339,-8,38)
    s=S()
    for u,w in [(-6.13,6.967),(6.13,6.967),(-15.21,10.89)]:
        for h in (3.587,7.519):Plane(s,339.409,-9.67,0,1)(u,h,.524,w,.45,.036,'4b555b')
    # The strips sit behind the aluminium edges but in front of the window.
    for h in (3.687,7.671):
        Plane(s,322,-9.8,0,1)(0,h,.477,12.69,.511,.038,'4a5152')
    a=Plane(s,224.6,-29.45,-1,0)
    for h in (5.406,7.95):a(0,h,.732,3.921,.574,.084,'414749')
    put('fw67HallPerf',s,285,-20,29)
    s=S();a=Plane(s,224.6,-29.45,-1,0)
    leaf_door(a,-3.128,.522,1.125,2.312,.072,1)
    a(-3.128,2.456,.615,1.219,.131,.098,DARK)
    a(-3.128,2.46,.672,.316,.054,.013,'d7b85c')
    a(-3.127,.037,1.191,1.549,.074,1.538,STONE)
    a(-2.29,.069,1.387,.155,.119,1.941,WHITE)
    s.blob('e0e4dc',a.p(-2.174,2.956,1.379),(.135,.108,.135),10,5)
    s.blob('3d474c',a.p(-2.174,2.917,1.434),(.079,.09,.079),9,5)
    paving(a,0,4.431,3.822,4.276)
    x,z=230,-40
    for j in range(12):
        def pt(k):return x-9.09*cos(k*pi/24),z-9.09*sin(k*pi/24)
        p,q=pt(j),pt(j+1)
        s.reed(STONE,(p[0],.146,p[1]),(q[0],.146,q[1]),.124,5)
        for n in range(6):s.leaf('8d9546',(p[0]+.24,.059,p[1]+.24),n,.449,.465,.076)
    put('fw67HallWest',s,222,-34,38)

def gallery(S,put):
    s=S();a=Plane(s,322,-9.8,0,1)
    # Preserve the passage in front of the alcove. Set out the racks
    # from the back wall with clearance for the bins on the right.
    panel(a,0,1.803,.039,10.91,3.498,7,8,'aaa9a4')
    a(0,3.608,1.082,10.91,.116,2.163,'656867')
    racks(a,-2.41,1.147,6)
    bins(a,3.913,1.101)
    paving(a,0,2.439,12.951,3.641)
    put('fw67CycleAlcove',s,322,-8,28)
    for k in range(3):
        s=S();x=242+29.2*k
        a=Plane(s,x,-9.818,0,1)
        def bottom(u):return 9.41-1.26*max(0,min(1,(x+u-254)/43.8))
        for i in range(18):
            u=-14.6+i*29.2/18;v=u+29.2/18
            p,q=bottom(u),bottom(v)
            quad(s,STONE,[a.p(b,h,3.952) for b,h in [(u,p-.49),(v,q-.49),(v,q),(u,p)]],both=True)
            quad(s,'a39e93',[a.p(b,h,d) for b,h,d in [(u,p-.49,3.952),(v,q-.49,3.952),
                (v,q-.49,0),(u,p-.49,0)]],both=True)
            a(u,12.991,3.003,.057,6.941,.088,'616769')
            if i%3==0:a(u,p/2-.226,2.088,.435,p-.521,.489,STONE)
        for h in (9.881,14.364):shades(a,0,h,3.536,29.197,6,.483,.723)
        a(0,17.302,3.521,29.213,.492,1.031,STONE)
        if k==0:
            panel(a,-3.64,13.197,3.978,4.473,8.82,3,6,WHITE)
            b=Plane(s,224.6,-15.1,-1,0)
            for h in (9.881,14.364):shades(b,1.81,h,1.76,14.88,6,.483,.721)
            for h in (4.432,8.771,17.302):b(1.758,h,1.048,15.09,.227,2.381,WHITE)
            panel(b,-5.369,4.41,1.721,1.211,8.81,1,9,STONE)
        put('fw67Gallery'+str(k),s,x,-7,38)

def install(S,put,flat):
    stands(S,put)
    tennis(S,put)
    slope(S,put)
    elevations(S,put)
    gallery(S,put)
