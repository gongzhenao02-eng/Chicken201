"""Second field book. North campus and the two community wings."""
from math import sin, cos, pi
from survey_parts52 import Plane, box, tile, quad, hedge, curtain, joints
from panels52 import glass
from campus55.form import Design
from fronts51 import CANTILEVERS


def entry(a,i):
    if i==34:
        # North H stairwell. The red lounge belongs in the courtyard.
        curtain(a,0,1.01,6.09,4,[.09,3.42,6.92,10.44,13.98,17.48,21.1])
        for j in range(5):
            h=3.42+j*3.53
            for q in (-1,1):
                a.line('94a1a3',(-2.69*q,h+(q+1)*.88,1.17),(2.69*q,h+(q+3)*.88,1.17),.11)
            a(0,h,1.14,5.83,.145,.243,'b3b8b6')
            for j in range(18):
                u=-2.559+.299*j if j<9 else 2.559-.299*(j-9)
                a(u,h+.196*j,1.156,.303,.098,.097,'798789')
        joints(a,-4.916,.16,1.38,3.617,21.186,.51,'d5d2c8',29,3)
        glass(a,'pair',2.213,.126,2.618,3.31,1.256)
        a(0,.108,1.253,3.19,.102,2.577,'585b58')
    elif i in (37,44):
        offset=1.458 if i==37 else -.64
        w=8.997 if i==37 else 6.673
        curtain(a,offset,.447,w,7,[.146,2.572,3.511])
        for q in (-1,1):
            a(offset+q*w/2,1.998,.41,.454,3.984,1.183,'a2222f')
            a(offset+q*w/2,2.038,1.012,.319,3.897,.044,'bc2c39')
        a(offset,3.76,.415,w+.434,.524,1.203,'aa1e2d')
        pitch=w/7
        for j in range(7):
            u=offset+(j-3)*pitch
            a(u,3.492,.692,pitch-.018,.026,.649,'80252c')
            if j in (1,5):
                a.s.disk('fff2d9',*a.p(u,3.461,.764),.095,.035,n=12)
            if abs(u)>1.13+pitch*.5:
                a(u,.133,.557,pitch-.03,.081,.106,'434747')
                a(u,1.091,.574,pitch-.072,.09,.016,'a3b3b3')
                a(u,2.688,.539,pitch-.073,.129,.043,'53696f')
        glass(a,'pair',2.13,.107,2.57,3.452,.64)
        a(0,.041,1.176,2.316,.076,1.52,'a39c90')
        a.s.disk('fff1e0',*a.p(0,3.478,.831),.144,.043,n=14)
        for q in (-1,1):
            a.line('c5cbcb',(q*.119,.337,.814),(q*.119,2.365,.814),.018)
            a(q*.119,.193,.819,.072,.079,.039,'d7d9d3')
        a(-1.812,1.521,.58,.293,.437,.026,'e0ddd0')
        for u in (-.544,.544):
            a(u,1.091,.805,1.022,.092,.013,'a3b3b3')
            for y in (.349,2.354):
                a.line('b0b7b8',(.119*(1 if u>0 else -1),y,.741),
                       (.119*(1 if u>0 else -1),y,.831),.023)
    elif i in (41,48):
        # Glass infill set back behind the existing pilotis.
        curtain(a,0,.34,7.471,5,[.138,3.115,4.49])
        glass(a,'pair',2.316,.083,2.55,3.124,.52)
        for q in (-1,1):
            a.s.disk('cbc9c0',*a.p(q*3.573,2.245,.756),.237,4.49,n=12)
            for y in (6.173,9.933,13.693,17.453):
                u=q*2.127
                curtain(a,u,1.188,2.246,2,[y-.941,y+.59,y+.971])
                for l in (-1,1):
                    a(u+l*1.221,y,.966,.186,2.323,1.119,'e3dfd5')
                    a(u,y+l*1.086,.966,2.63,.165,1.119,'dad8cd')
    elif i==51:
        curtain(a,0,.329,6.428,5,[.134,3.034,4.17,8.122,12.686,17.969])
        glass(a,'twoPairs',4.097,.098,2.633,3.016,.566)
        a(0,3.172,1.499,7.724,.163,3.214,'90999a')
        a(0,3.181,3.12,7.726,.139,.062,'e1e4df')
        a(0,.039,2.661,6.811,.074,5.132,'c5c3b8')
        a(0,.085,1.223,4.631,.025,1.267,'404644')
    else:return False
    return True


def dorms(S,put,flat):
    # Reuse the existing curtain and pads, replacing only H's red header.
    flat['fwRedEntry'][:]=[p for p in flat['fwRedEntry'] if p[2]>-210]
    for name,(x,z,angle,w) in CANTILEVERS.items():
        s=S()
        a=Plane(s,x,z,sin(angle),cos(angle))
        from courts67 import lounge
        lounge(a,name,w)
        put('fw62Bay'+name,s,x,z,38)
    for j,(x,z,w,d,turn) in enumerate(((91,-103,21,8,0),(92,-179.83,24,10,1),(212,-103,17,8,0))):
        s=S()
        if turn:continue  # replaced by one continuous forecourt in courts67
        tile(s,'cac8bd',x,.026,z,w,d)
        for n in range(-8,9):
            for dx,thick in ((-.32,.061),(-.178,.097),(.175,.21 if n%3 else .408)):
                tile(s,'696766',x+n+dx,.036,z,thick,d)
        for i in range(15):
            tile(s,'96948c',x,.038,z+(i-7)*d/15,w,.012)
        put('fw62Plaza'+str(j),s,x,z,28)
    for i,(x,z,nx,nz) in enumerate(((88.97,-64.7,0,1),(209.01,-73.77,0,1),
                   (205.5,-224.39,0,-1),(13.61,-85.34,0,-1),(229.78,-153.74,0,1))):
        s=S()
        a=Plane(s,x,z,nx,nz)
        for j in range(7):
            a(0,.026,1.22+j*.911,3.394,.045,.901,'c6c4be')
            a(0,.052,1.22+j*.911,.011,.008,.891,'8c8c87')
        for q in (-1,1):
            a(q*1.748,.056,3.932,.083,.087,6.49,'aaa9a3')
            if i!=4:
                a(q*.52,1.521,.868,.261 if q>0 else .216,.324 if q>0 else .284,.022,'e3e1d6')
        if i!=4:a(0,.092,1.219,2.223,.063,1.003,'3a3e3b')
        put('fw62Path'+str(i),s,x,z)
    s=S()
    for j in range(15):
        tile(s,'d7d6ca',266.425,.034,-139.29+.963*j,2.313,.942)
        if j in (0,2,3,5,7,9,11,14):
            flat['bicycle'].append([266.36,.044,-139.29+.963*j,.92,1.477+.14*sin(j)])
    put('fw62Parking',s,266,-133)
    s=S()
    for i in range(9):
        x=186.8+i*1.276
        box(s,'9eadad',x,2.746,-226.55,.055,.117,3.415)
        box(s,'9a3231',x,2.466,-227.821,.042,.608,.062)
        s.disk('ae3d34',x,2.173,-227.815,.124,.169,n=13)
        s.disk('77453b',x,2.073,-227.815,.059,.036,n=9)
    for z in (-227.798,-225.73):box(s,'7a878b',191.66,2.991,z,10.097,.07,.088)
    put('fw62Roof',s,191,-226)
    s=S()
    for j in range(14):
        x=-220.34+j*.824
        box(s,'a4abac',x,10.836,-122.89,.041,12.119,.085)
    for y in (6.16,6.49,11.8,12.04):box(s,'697477',-214.954,y,-122.926,10.79,.055,.086)
    put('fw62Residence',s,-214.9,-122)


def install(S,put,flat):
    dorms(S,put,flat)
    # West wing, south arrival. Move the bay, not the whole perimeter.
    s=S()
    a=Plane(s,69.6,-13.15,0,1)
    glass(a,'twoPairs',4.591,.146,2.707,3.267,.332)
    for u in (-3.37,3.37):curtain(a,u,.231,2.13,2,[.166,2.694,3.261])
    curtain(a,8.713,.139,8.906,6,[.22,3.185,4.104])
    for y in (4.446,8.831):
        a(0,y,.922,32.678,.276,2.662,'d8d7cd')
        a(0,y-.173,.992,32.58,.088,2.391,'535b5d')
    for u in (-9.21,9.21):
        joints(a,u,4.673,.701,1.146,13.65,.699,'d4cfc3',16)
    hedge(s,(76.27,-9.526),(83.81,-9.526),.858,.611,3956)
    put('fw62South',s,70,-13,38)
    # CCTW north, continuous planting bed terminates at both jambs.
    s=S()
    a=Plane(s,60,-35.768,0,-1)
    joints(a,11,.07,1.09,13.215,18.757,1.172,'d5d1c7',24,7)
    joints(a,19,.07,1.09,1.182,18.757,1.172,'d5d1c7',24,1)
    curtain(a,18,.392,.943,1,[.17,4.425,9.197,13.385,18.841])
    for y in (4.544,18.512):a(-15.306,y,.626,24.381,.684,1.549,'dad7c9')
    for u in (-27.36,-3.457):joints(a,u,4.901,1.371,.923,13.287,1.324,'c6c4bc',18)
    for j in range(13):
        a(0,.028,1.055+j*.984,6.283,.052,.972,'bdbbb2')
    for q in (-1,1):
        for i in range(3):a(q*(i+1),.06,6.934,.019,.01,12.768,'8d8e8b')
    for x in (47.,63.81):hedge(s,(x,-44.926),(x+8.877,-44.926),.858,.582,3961)
    put('fw62West',s,65,-37,38)
    # Sloping canopy with an open centre, bent wheel stops and a second
    # short run on the opposite edge of the path.
    for index,(left,n) in enumerate(((64,12),(51,3))):
        s=S();roof=S()
        for j in range(n+1):
            x=left+j*2.159
            box(s,'a3a9a8',x,1.303,-36.51,.083,2.61,.089)
            s.reed('bdc3c0',(x,2.597,-36.51),(x,2.249,-39.806),.048,6)
            s.reed('a1aaa9',(x,1.932,-36.51),(x,2.416,-38.143),.039,6)
            if j<n:
                quad(roof,'839ca3',[(x+u,y,z)for u,y,z in [(0,2.58,-36.51),(2.13,2.58,-36.51),
                    (2.13,2.229,-39.806),(0,2.229,-39.806)]],1.,True)
                for f in (.32,.99,1.67):
                    for side in (-.098,.098):
                        s.reed('909694',(x+f+side,.048,-37.534),(x+f+side,.609,-36.948),.022,5)
                    box(s,'9ba29f',x+f,.611,-36.952,.237,.044,.044)
                if x<76 or x>87:
                    flat['bicycle'].append([x+.87,.018,-37.746,.906+.06*sin(j),.13 if index==0 else .54])
        box(s,'879591',left+n*1.08,1.124,-36.841,n*2.16,.062,.055)
        put('fw67GuardBikes'+str(index),roof,left+n*1.08,-38)
        box(s,'3f655a',left,2.559,-36.54,.1,.12,.103)
        s.reed('395c4e',(left,2.598,-36.51),(left,2.25,-39.806),.059)
        put('fw62Bikes'+str(index),s,left+n*1.08,-38,38)
    s=S()
    a=Plane(s,104.08,-35.83,0,-1)
    joints(a,0,3.476,.546,28.661,15.398,.721,'d9d6cc',21,15)
    # Service lights stop at the edge of the grasses, not through them.
    joints(a,7.823,.02,.404,10.287,3.508,.465,'cfcabc',6,7)
    for j in range(15):a(12.617,1.56+j*.189,.583,.751,.086,.256,'3d4a4d')
    a(0,18.573,.65,28.71,.538,.27,'a8afb2')
    for j in range(4):
        u=-1.197+j*.91
        quad(s,'57727e',[a.p(u+dx,y,d) for dx,y,d in
             ((0,2.517,.535),(.896,2.517,.535),(.896,1.216,1.579),(0,1.216,1.579))],1.,True)
        a.line('606866',(u,2.544,.521),(u,1.226,1.58),.037)
        a(u,.676,1.572,.061,1.202,.065,'485457')
        a(u+.449,.665,1.542,.895,1.121,.056,'415567')
    for j in range(12):a(1.744,2.71+j*.088,.699,2.179,.036,.166,'5c6061')
    a(.619,1.038,.492,.64,.94,.451,'a1a7a5')
    a(.619,1.038,.728,.019,.914,.017,'646a66')
    put('fw62Service',s,104,-36,38)
    s=S()
    a=Plane(s,179.28,-10.52,0,1)
    # 0675–0684. A continuous recessed band behind four blades. The
    # taller frames meet the transom rather than splitting the ground floor.
    for level,(w,y) in enumerate(((21.9,5.17),(30.4,8.617),(42.3,18.719))):
        u=-level*2.191
        a(u,y,1.46,w,.237,3.718,'e2e1d7')
        a(u,y-.163,1.52,w-.04,.088,3.47,'454b4d')
        for q in (-1,1):
            base=3.84 if q<0 or level==2 else .303
            a(u+q*w*.5,(base+y)/2,1.609,.343,y-base,.746,'d4d2c7')
    a(-4.3,17.287,1.725,41.87,2.581,.22,'999b9b')
    curtain(a,-4.3,1.738,41.786,27,[9.026,12.17,15.993])
    for j in range(4):a(-4.3,11.127+j*1.153,2.136,41.942,.074,.799,'71797b')
    for j in range(14):a(-23.904+j*3.02,12.859,2.509,.038,3.72,.04,'9ea3a3')
    a(9.23,4.047,1.868,7.886,1.04,.211,'c9ccc9')
    a(9.23,.398,1.791,7.886,.711,.378,'ceccc2')
    for u in (-2.923,2.923):a(u,1.726,1.26,.114,3.493,.881,'babeb9')
    flat['lantern'][:]=[p for p in flat['lantern'] if not (151<p[0]<203 and -8<p[2]<3)]
    for j in range(4):
        x=154.8+j*5.3
        s.disk('384043',x,.337,-2.08,.083,.669,n=9)
        s.disk('d8d7ca',x,.637,-2.08,.085,.065,n=9)
    for j in range(9):
        x=158.7+j*4.594
        quad(s,'515559',[(x-2.282,.067,-1.35),(x,.067,.94),(x+2.282,.067,-1.35),(x,.067,-3.64)],both=True)
        quad(s,'727777',[(x-2.281,.067,-1.39),(x,.067,-3.69),(x-2.281,.067,-3.69),(x-2.281,.067,-1.39)],both=True)
    put('fw62East',s,176,-10,38)
    s=S()
    for j in range(7):
        z=-29.1+2.93*j
        box(s,'434a4e',124.569,10.119,z,10.158,.142,2.91)
        for x in (121,127):s.disk('d6d2bc',x,10.02,z,.089,.041,n=8)
    for z in (-12.6,-30.674):s.disk('c7c6c2',120.38,4.997,z,.36,9.982,n=12)
    for i in range(5):
        x=118.72+2.219*i
        quad(s,'787e7c',[(x,.05,-7.5),(x+2.19,.05,-7.5),(x+1.1,.05,-10.94),(x,.05,-7.5)],1.,True)
    for j in range(6):
        x=127.82+.47*(j%2)
        s.reed('b9bfc1',(x,.294,-25+j*.334),(128.114,1.217,-24.841+j*.334),.044,7)
    put('fw62Link',s,124,-19)
    for i,x in enumerate((80.,111.,159.)):
        s=S()
        for j in range(15):
            tile(s,'bcbab1',x-9.95+j*1.42,.023,-51.3,1.402,3.11)
        for q in (-1,1):
            tile(s,'797a78',x,.026,-51.3+q*1.61,21.31,.101)
        box(s,'787974',x+3,.041,-50.67,.742,.043,.622)
        for j in range(8):tile(s,'464c4c',x+2.734+j*.076,.066,-50.67,.031,.518)
        put('fw62Avenue'+str(i),s,x,-51)
