"""Volume 01. Stands in local coordinates. Field and hall in metres."""
from math import sin,cos,pi
from survey_parts52 import box,quad,tile,Plane,joints,curtain
from campus55.form import Design

def face(s,i,far):
    from terrace69 import apron
    apron(s,i,far)
    box(s,'aaaba8',5.94,6.387,0,.34,1.19,16.996)
    box(s,'213263',5.757,6.437,0,.033,.93,16.995)
    box(s,'d8d7ce',5.946,7.002,0,.409,.07,16.991)
    if far:return
    a=Plane(s,-7.17,0,-1,0)
    from wayfinding67 import logo,text
    for j in (-4.7,4.7):logo(a,j,6.438,-12.896,.527,True)
    text(a,0,6.437,-12.891,'DUKE KUNSHAN',3.041,.364)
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
    if i in (2,3):
        from terrace69 import coping
        z=8.485 if i==2 else -8.485
        coping(s,-4.097,z,5.207,z,3.307,7.001,.144,2.01)
        for j in range(20):
            x=-3.865+j*.47
            top=2.1935+.1865*j
            box(s,'625b51',x,top+.016,z,.47,.022,.172)
            if j%2==0:
                box(s,'565753',x,top+.21,z,.184,.115,.167)
                box(s,'d6d3bf',x,top+.191,z,.124,.05,.18)
        s.reed('c1bdae',(-4.097,3.309,z),(5.207,7.001,z),.056,6)
        box(s,'b8b4a9',5.412,6.339,z,.41,1.317,.144)
    box(s,'848077',5.484,5.72,0,.561,.051,16.982)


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
    from arena80 import light_base
    light_base(s)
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
    from oval69 import INNER,WIDTH,world,HALF
    for sign,end in ((-1,-HALF),(1,70.93)):
        for lane,lines in enumerate(paths):
            # F1274. At the north line the stems point across the lane
            # towards the turf. Only the far end keeps the full-height marks.
            def xy(p):
                u=INNER+(lane+.5)*WIDTH
                if sign<0:return u-.304*p[1],end+.471-.237*p[0]
                return u+.461*p[0],end-.912-.641*p[1]
            def at(u,v):
                x,z=world(u,v)
                return x,.036,z
            for line in lines[:1] if lane==0 and sign<0 else lines:
                for p,q in zip(line,line[1:]):
                    u,v=xy(p);a,b=xy(q)
                    l=((u-a)**2+(v-b)**2)**.5
                    r=.059 if sign<0 else .079
                    dx,dz=(a-u)*r/l,(b-v)*r/l
                    # Capped strokes. Short joins keep the switchbacks of 2,
                    # 3 and 8 within the silhouette of the worn lane paint.
                    start=.78 if p==line[0] else .39
                    endcap=.78 if q==line[-1] else .39
                    quad(s,'ead6cd' if sign<0 else 'f7f6ed',[
                        at(u-start*dx-dz,v-start*dz+dx),at(u-start*dx+dz,v-start*dz-dx),
                        at(a+endcap*dx+dz,b+endcap*dz-dx),at(a+endcap*dx-dz,b+endcap*dz+dx)],both=True)

def install(S,put,flat):
    s=S()
    start(s)
    put('fw61Start',s,355,-140)
    from survey_parts52 import hedge
    from terrace69 import central
    s=S()
    g=S()
    central(s,g)
    put('fw61Gate',s,365,-140,59)
    put('fw67GuardStand',g,371,-140,28)
    s=S()
    hedge(s,(349.38,-209.91),(351.88,-209.91),.572,.39,3619)
    hedge(s,(351.88,-209.91),(353.51,-211.62),.582,.389,3620)
    hedge(s,(353.51,-211.62),(353.51,-213.58),.554,.443,3622)
    hedge(s,(349.43,-212.09),(353.49,-212.09),.634,.523,3624)
    put('fw61Island0',s,351.,-211.,51)
    # IMG 3723–33. Ten panels at the edge of the 30.458 m court.
    # Nothing runs on through to the residence and its bicycle strip.
    from trackside69 import COURT_NORTH, COURT_SOUTH, TENNIS
    s=S()
    a=Plane(s,TENNIS,COURT_SOUTH,1,0)
    length=COURT_SOUTH-COURT_NORTH
    for j in range(11):
        u=length*j/10
        for y in (.106,2.1,4.154):
            a(u,y,0,.111,.107,.11,'1a5745')
            s.disk('225540',*a.p(u,y,0),.086,.131,n=8)
            for h in (-.048,.048):a.line('919790',(u,y+h,.069),(u,y+h,.094),.013)
        a(u,2.116,0,.073,4.21,.079,'153f39')
    for y in (.111,2.121,4.153):a.line('215345',(0,y,0),(length,y,0),.032)
    a(length*.5,.058,.267,length,.083,.478,'665441')
    a(length-1.533,.056,.634,3.039,.082,1.205,'48745e')
    # A complete frame and two rails on the last openable panel.
    u=length-1.521
    for x in (u-1.477,u+1.477):
        a(x,1.981,.081,.071,3.941,.081,'1a4136')
    for y in (.184,1.027,1.187,3.927):a(u,y,.088,2.974,.066,.072,'225144')
    a(u-1.254,1.167,.169,.213,.031,.089,'6f8076')
    put('fw61Tennis0',s,a.x,a.z-length/2,24)
    # 3723, 3729–32. The short bare section has small gravel and dry
    # leaves. The clipped yellow-green hedge stops before the gate.
    from trackgarden69 import LIMES
    from random import Random
    for low in (True,False):
        prefix='far' if low else ''
        s=S()
        hedge(s,(266.823,COURT_NORTH+3.334),(266.823,-76.671),.574,.436,3729,LIMES,low)
        put(prefix+'fw69TennisBorder',s,266.823,-83.987,51)
        s=S()
        box(s,'5d5548',266.343,.052,-70.423,.396,.052,12.378)
        rng=Random(3723)
        for j in range(106 if low else 1377):
            x=rng.uniform(266.153,266.531);z=rng.uniform(-76.542,-64.289)
            r=rng.uniform(.012,.054)
            c=rng.choice(('5b4d3e','877b6b','8c8174','5f5549','69594b','664633'))
            if low:tile(s,c,x,.08,z,.055,.139)
            else:s.blob(c,(x,.079,z),(r,.51*r,r*1.118),5,2)
        if not low:
            for j in range(44):
                s.leaf('98642b',(rng.uniform(266.161,266.493),.092,rng.uniform(-76.424,-64.399)),
                       rng.uniform(-pi,pi),.123,.029,.024)
        put(prefix+'fw69TennisGravel',s,266.34,-70.42,52)
