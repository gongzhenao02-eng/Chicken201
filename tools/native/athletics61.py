"""Volume 01. Stands in local coordinates. Field and hall in metres."""
from math import sin,cos,pi
from survey_parts52 import box,quad,tile,Plane,joints,curtain
from campus55.form import Design

def face(s,i,far):
    # Inner side of the walk opens onto the tier stairs. Never cap an aisle.
    box(s,'c1bfaf',-5.63,.955,0,3.08,1.91,14.91)
    box(s,'96958f',-5.63,1.915,0,3.14,.04,14.94)
    box(s,'d4d1cc',1.36,1.993,0,10.99,.154,16.99)
    box(s,'aaaba8',5.94,6.387,0,.34,1.19,16.98)
    box(s,'233666',5.757,6.437,0,.033,.93,16.985)
    box(s,'d8d7ce',5.946,7.002,0,.409,.07,16.98)
    for sign in (-1,1):
        for j in range(7):
            h=.2735*(j+1)
            box(s,'c7c5b8',-6.99+.415*j,h*.5,sign*7.975,.417,h,1.05)
        s.reed('505c60',(-7.1,1.13,7.4*sign),(-4.14,2.99,7.4*sign),.043,6)
    box(s,'dedacd',-7.117,1.988,0,.31,.131,14.92)
    box(s,'89908e' if far else '636f70',-7.061,3.043,0,.046,.047,14.868)
    box(s,'606767',-7.055,2.148,0,.044,.057,14.852)
    for j in range(0,91,5 if far else 1):
        box(s,'989c98' if far else '6a7070',-7.06,2.545,(j-45)*.164,.053,1.01,.021 if j%5 else .039)
    if far:return
    a=Plane(s,-7.17,0,-1,0)
    for j in range(-5,6):
        a(j*1.277,.94,.006,.013,1.85,.013,'9b9b94')
        for y in (.354,1.509):a.line('8d8b84',(j*1.277+.31,y,0),(j*1.277+.31,y,.014),.022,6)
    for y in (.093,.959,1.886):a(0,y,.008,14.89,.016,.014,'999a90')
    box(s,'404b47',-6.707,1.941,0,.19,.014,14.861)
    for j in range(42):
        z=(j-20.5)*.349
        tile(s,'828b8a',-6.704,1.953,z,.184,.337)
        for n in range(5):tile(s,'454c4b',-6.704,1.957,z+.065*(n-2),.149,.022)
    for j in (-3,0,3):
        s.reed('9d9c94',(-6.548,1.944,j),(-4.208,1.944,j+.722),.011,4)
    for j in range(8):
        box(s,'725747',-7.088,2.157,-6.558+j*1.803,.009,.075,.023)
    for j in range(6):
        a.line('737471',(j*2.415-6.41,.368,.006),(j*2.415-6.41,.368,.014),.028,7)
    from wayfinding67 import logo,text
    for j in (-4.7,4.7):logo(a,j,6.438,-12.914,.527,True)
    text(a,0,6.437,-12.912,'DUKE KUNSHAN',3.041,.364)
    # A06 / A08. The letter is on the short, field-facing riser. The
    # number turns the corner and sits above the lower of the two treads.
    # -162 is the side of the light green E bank, not the dark green wing.
    if i in (0,2):
        letter='G' if i==0 else 'E'
        sideSign=1 if i==0 else -1
        front=Plane(s,-4.134,0,-1,0)
        text(front,sideSign*7.214,2.228,.009,letter,.184,.206,'292d31')
        side=Plane(s,0,sideSign*7.457,0,sideSign)
        for j in range(1 if i==0 else 3):
            u=(-3.879+.94*j)*sideSign
            y=2.283+j*.373
            side(u,y,0,.364,.141,.021,'e3e0d5')
            text(side,u,y,.014,letter+'0'+str(j+1),.263,.092,'263947')
    if i in (0,2,3,5):
        z=-7.475 if i in (0,3) else 7.475
        for j in range(20):
            x=-3.866+j*.47
            top=2.1935+.1865*j
            high=top+.995
            box(s,'a9a79e',x,(high+2.015)/2,z,.478,high-2.015,.123)
            box(s,'595754',x,top+.018,z,.473,.032,.159)
            if j%2==0:
                box(s,'595955',x,top+.217,z,.174,.099,.152)
                box(s,'ebe5d2',x,top+.208,z,.132,.05,.159)
        s.reed('bdbcb2',(-4.107,3.091,z),(5.527,6.998,z),.09,6)
        s.reed('656c6a',(-4.062,2.866,z*1.026),(5.395,6.668,z*1.026),.038,6)
    for j in range(4):tile(s,'777970',-5.424,1.94,(j-1.5)*3.73,2.22,.008)
    box(s,'817c72',5.684,5.811,0,.433,.158,16.986)
    # 0007–0008. Staining follows the tie holes and coping joints.
    for j in (-5,-3,1,4):
        u=j*1.277+.31
        a(u,1.43,.016,.016,.125,.004,'aaa79f')
        a(u,1.51,.019,.027,.024,.005,'555753')
        a(u-.31,1.812,.013,.031,.129,.006,'a8a89e')

def portal(s):
    a=Design(s,(-5.53,0,-1,0),'event','','',None)
    a(0,5.195,0,10.16,.839,.114,'243766')
    a.words(0,5.212,.068,'INTRAMURAL  TRACK  MEET',.324)
    for side in (-1,1):
        a(side*4.251,5.199,.074,1.038,.046,.012,'d0dfd9')
        a(side*4.251,5.296,.074,.747,.046,.012,'f3ba42')
        a(side*4.251,5.102,.074,.747,.046,.012,'f3ba42')
        for j in range(4):
            u=3.7+j*.294
            a(side*u,4.247,.01,.031,.031,.04,'737573')
        for j in range(2):
            x=5.93
            s.reed('747a75',(x,.04,side*4.71),(x,3.37,side*(2.358+j*.304)),.089,7)
        box(s,'fff8e0',-4.952,.488,side*4.807,.239,.171,.039)

def floodlight(s,far):
    for q in (-1,1):
        box(s,'7a8282',q*2.081,21.412,0,.067,2.53,.066)
        s.reed('7e8991',(0,19.16,0),(q*1.926,20.49,0),.061,6)
    for y in (20.45,22.624):box(s,'848e90',0,y,0,4.26,.078,.15)
    if far:return
    s.disk('7f8a91',0,20.318,0,.372,.25,n=12)
    for k in range(8):
        x=-1.983+.495*k
        s.reed('88949b',(x,20.411,-.151),(x+.494,20.668,.156),.031,5)
        s.reed('89979d',(x,20.668,.156),(x+.494,20.411,-.151),.027,5)
        t=k*pi/4
        def at(r,h):return (r*cos(t),h,r*sin(t))
        for sign in (-1,1):
            def rib(r,h):return (r*cos(t)-sign*.018*sin(t),h,r*sin(t)+sign*.018*cos(t))
            quad(s,'b0b5b0',[rib(.223,.712),rib(.231,.073),rib(.491,.073),rib(.491,.112)],both=True)
        s.reed('c6c9c2',at(.226,.715),at(.49,.109),.017,5)
        s.reed('91999b',at(.177,19.933),at(.808,20.459),.046,6)
        t1=t+pi/4
        quad(s,'889394',[at(.366,11.935),at(.829,11.935),(.829*cos(t1),11.935,.829*sin(t1)),
                           (.366*cos(t1),11.935,.366*sin(t1))],both=True)
        if k%3==1:
            s.reed('888882',at(.799,12.13),at(1.094,12.154),.019,5)
            box(s,'a3a7a6',*at(.829,12.195),.219,.331,.248)
    s.reed('4a4e4d',(.28,1.643,0),(.302,1.643,0),.022,8)
    for i in range(16):
        def p(j,h,r):return (r*cos(j*pi/8),h,r*sin(j*pi/8))
        s.reed('778383',p(i,12,.859),p(i+1,12,.859),.069,6)
        if i%2==0:
            s.reed('828e91',p(i,11.57,.19),p(i,12,.86),.046,5)
            s.reed('d1d0c5',p(i,.71,.245),p(i,.048,.517),.042,5)
            s.disk('687376',*p(i,.063,.561),.041,.115,n=6)
    s.disk('a3a6a1',0,.035,0,.628,.062,n=16)
    box(s,'797e78',.86,12.187,0,.367,.43,.312)
    box(s,'eeefe4',.255,1.568,0,.054,.923,.196)
    for side in (-1,1):
        s.reed('dfe2d9',(.252,2.029,.092*side),(.252,2.088,.039*side),.029,5)
    s.reed('e0e4db',(.252,2.088,-.039),(.252,2.088,.039),.029,5)

def start(s):
    # Lane one borders the turf. Opposite ends rotate about each glyph,
    # never about the track centre (which would reverse lane numbering).
    paths=[
        [[(-.54,.61),(0,1),(0,-1)],[(-.53,-1),(.53,-1)]],
        [[(-.65,.56),(-.46,.91),(0,1),(.5,.84),(.61,.49),(.5,.16),(-.61,-.86),(-.61,-1),(.66,-1)]],
        [[(-.64,.78),(-.38,1),(.29,1),(.61,.73),(.61,.3),(.27,.02),(-.13,.02)],[(.27,.02),(.61,-.25),(.61,-.73),(.34,-1),(-.33,-1),(-.63,-.79)]],
        [[(.28,-1),(.28,1),(-.67,-.36),(.68,-.36)]],
        [[(.61,1),(-.49,1),(-.58,.09),(.26,.14),(.62,-.14),(.62,-.69),(.33,-1),(-.32,-1),(-.62,-.78)]],
        [[(.56,.81),(.22,1),(-.27,.98),(-.57,.6),(-.6,-.57),(-.38,-.94),(.21,-1),(.57,-.74),(.6,-.26),(.4,.07),(-.21,.1),(-.58,-.17)]],
        [[(-.63,1),(.63,1),(.63,.86),(-.25,-1)]],
        [[(0,.02),(-.52,.28),(-.54,.76),(-.28,1),(.28,1),(.54,.76),(.52,.28),(0,.02),(-.57,-.26),(-.57,-.74),(-.3,-1),(.3,-1),(.57,-.74),(.57,-.26),(0,.02)]]]
    for sign in (-1,1):
        for lane,lines in enumerate(paths):
            def xy(p):return 34.55+(lane+.5)*1.19+.461*p[0]*sign,sign*(51.32-.821*p[1])
            def at(u,v):return 317.09+u-.017*v,.036,-140+v+.017*u
            for line in lines:
                for p,q in zip(line,line[1:]):
                    u,v=xy(p);a,b=xy(q)
                    l=((u-a)**2+(v-b)**2)**.5
                    dx,dz=(a-u)*.079/l,(b-v)*.079/l
                    quad(s,'f7f6ed',[at(u-dx-dz,v-dz+dx),at(u-dx+dz,v-dz-dx),
                        at(a+dx+dz,b+dz-dx),at(a+dx-dz,b+dz+dx)],both=True)

def install(S,put,flat):
    s=S()
    start(s)
    put('fw61Start',s,355,-140)
    from survey_parts52 import hedge
    # Two flights flanking the tunnel, running away from the gate.
    s=S()
    for sign in (-1,1):
        for j in range(12):
            z=-140+sign*(5.175+j*.34)
            y=.161*(j+1)
            box(s,'d0cbbd',364.88,y/2,z,2.03,y,.341)
            box(s,'cbc8b9',363.824,(y+.14)/2,z,.128,y+.14,.345)
            box(s,'59615f',363.815,y+.571,z,.031,.965,.036)
        for x in (363.822,365.76):
            s.reed('434947',(x,1.134,-140+sign*5.04),(x,3.062,-140+sign*9.12),.036,7)
    put('fw61Gate',s,365,-140)
    # Inset service doors, their lamps, the hedge at the rear of the stand.
    s=S()
    for z0,z1 in ((-193,-189.53),(-181.74,-176),(-175.96,-175.21),(-165.77,-161.91)):
        hedge(s,(379.22,z0),(379.22,z1),.64,.627,3643)
    for q in (-1,1):
        box(s,'535e62',379.09,.445,-160.24+q*1.27,4.84,.853,.139)
        for j in range(4):box(s,'75818a',377.02+1.45*j,1.212,-160.24+q*1.27,.056,2.38,.064)
    for j in range(6):tile(s,'828986',378.1+.476*j,.044,-160.24,.445,2.4)
    put('fw61Rear',s,379,-171,38)
    for i,(x,z) in enumerate(((351,-211),(276,-75),(360,-74))):
        s=S()
        if i==0:
            hedge(s,(349.38,-209.91),(351.88,-209.91),.572,.39,3619)
            hedge(s,(351.88,-209.91),(353.51,-211.62),.582,.389,3620)
            hedge(s,(353.51,-211.62),(353.51,-213.58),.554,.443,3622)
            hedge(s,(349.43,-212.09),(353.49,-212.09),.634,.523,3624)
        else:
            for q in (-1,1):hedge(s,(x-1.5,z+q*1.133),(x+1.5,z+q*1.133),.512,.403,3619+i)
        put('fw61Island'+str(i),s,x,z,28)
    for i in range(3):
        s=S()
        a=Plane(s,266.62,-76-i*20,1,0)
        for j in range(6):
            u=-10+j*4
            for y in (.106,2.1,4.154):a(u,y,0,.111,.107,.11,'1a5745')
            a(u,2.116,0,.073,4.21,.079,'153f39')
            for y in (.111,2.121,4.153):
                s.disk('225540',*a.p(u,y,0),.086,.131,n=8)
                for h in (-.048,.048):a.line('919790',(u,y+h,.069),(u,y+h,.094),.013)
        for y in (.111,2.121,4.153):a.line('215345',(-10,y,0),(10,y,0),.032)
        a(0,.041,.351,20,.065,.164,'61635c')
        hedge(s,(267.33,a.z-9.97),(267.33,a.z+9.97),.54,.385,i+3723)
        put('fw61Tennis'+str(i),s,a.x,a.z,28)
    hall(S,put,flat)

def hall(S,put,flat):
    from survey_parts52 import hedge
    for k,rows in flat.items():
        if k.startswith(('fw43Root','fw43Edge')):
            for p in rows:
                if 331<p[0]<344 and -9<p[2]<-4:
                    p[0]+= -4.31 if p[0]<337 else 6.98
        if k.startswith(('canopy','fwLime','fwFineTree','fwBorder','fw50Wash')):
            rows[:]=[p for p in rows if not(331<p[0]<344 and -9<p[2]<-4 or 380<p[0]<387 and -23<p[2]<-17)]
    s=S()
    a=Plane(s,380.3,-28,1,0)
    for u in (-16.94,-13.94,-10.94,-4.94,-1.94,1.06,4.06,7.06,10.06,13.06,16.06):
        joints(a,u,.135,1.283,.531,13.374,1.314,'d8d5cc',16,1)
        for side in (-1,1):
            a(u+side*.268,6.789,1.318,.015,13.284,.941,'9b9a92')
        a(u,13.083,1.414,.568,.097,1.123,'807f75')
        a(u,13.522,1.087,.593,.139,1.179,'cac5b7')
    a(0,13.343,1.128,35.54,.553,.648,'d2d0c6')
    for u in (-17.45,17.45):joints(a,u,0,1.47,1.1,17.6,1.36,'d8d5c6',19)
    for j in range(30):a(-17.4+1.2*j,18.09,1.237,.048,8.9,.077,'65727a')
    for z1,z2 in ((-44,-23.36),(-16.8,-12.68)):
        hedge(s,(382.147,z1),(382.147,z2),.933,.598,3653)
        box(s,'7f827e',381.74,.034,(z1+z2)/2,.176,.057,z2-z1)
    sign=Design(s,(382.47,-23.61,1,0),'hall','','',None)
    sign(0,.876,0,1.233,1.746,.211,'575e60')
    sign(0,1.663,.025,1.334,.218,.249,'444d56')
    sign.words(0,1.485,.127,'SPORTS',.171,'b3d4ef')
    sign.words(0,1.249,.127,'COMPLEX',.158,'b3d4ef')
    for j in range(6):sign(-.079,.98-.067*j,.124,.787-.066*(j%3),.024,.013,'d3d7ce')
    put('fw61Ribs',s,381,-28,38)
    s=S()
    for x in (343.33,344.56):
        tile(s,'375e89',x,.047,-7.05,.604,.348)
        flat['fwScoot0'].append([x,.036,-7.98,.77,.02])
    tile(s,'8d5444',343.29,.05,-4.725,.946,.588)
    for x in (332.33,344.49,365.22):
        a=Plane(s,x,-6.41,0,1)
        w=4.96 if x<350 else 2.85
        joints(a,0,8.774,.194,w,10.107,.417,'deddd5',4,3)
    for i in range(12):
        x=347.93+1.386*i
        box(s,'c2c2b9',x,13.98,-6.736,1.373,1.014,.289)
        box(s,'b5bbb8',x,6.56,-9.72,.052,4.171,.073)
    put('fw61Foyer',s,340,-6,38)
    for i,(x,z,nx,nz) in enumerate([(226,-23,-1,0),(238,-10,0,1),(369,-10,0,1),(302,-46.31,0,-1)]):
        s=S()
        a=Plane(s,x,z,nx,nz)
        if i<3:
            # The original three overlay banks crossed the gallery/glazed hall.
            continue
        for y in (4.432,8.771):
            a(0,y,.924,18.231,.241,2.327,'dbdad2')
            a(0,y-.17,.872,18.034,.094,2.112,'555e65')
        for j in range(6):
            a(0,9.512+.378*j,1.674,18.021,.121,.712,'535963')
        for j in range(-6,7):a(j*1.496,6.52,1.532,.064,3.967,.095,'b4babc')
        if i==3:
            curtain(a,0,.33,5.44,4,[.12,2.91,4.197])
            a(0,3.357,.967,5.814,.167,1.968,'bbc1bf')
        put('fw61Hall'+str(i),s,x,z,38)
