"""Second field book. North campus and the two community wings."""
from math import sin, cos, pi
from survey_parts52 import Plane, box, tile, quad, hedge, curtain, joints
from panels52 import glass
from campus55.form import Design
from fronts51 import CANTILEVERS


def entry(a,i):
    if i in (34,38):
        from stairwell69 import entry as north_stair
        north_stair(a,i)
    elif i==40:
        from dwing69 import west_door
        west_door(a)
    elif i in (43,47):
        # One bank below each red upper bay. Its transom and the pulls
        # are already built on the surveyed plane in courts67.portals.
        return True
    elif i in (45,49):
        # 3922–26. Neutral door surrounds set into a dark service core.
        # A looks right through the sheltered gap behind the core. E
        # already has the original ground curtain behind the opening.
        depth=2.823 if i==49 else .214
        w=3.268
        joints(a,0,.009,.057,w,4.303,depth,'454645',6,4)
        if i==49:
            for q in (-1,1):
                b=Plane(a.s,*a.p(q*w*.5,0,.057-depth*.5)[::2],0,q)
                joints(b,0,.013,.012,depth-.011,4.295,.08,'474746',6,3)
        a(0,1.623,.082,2.423,3.234,.049,'212322')
        glass(a,'pair',2.116,.082,2.631,3.043,.157)
        for q in (-1,1):
            a(q*1.108,1.593,.169,.078,3.178,.309,'9f9e95')
        a(0,3.109,.163,2.289,.104,.338,'bebbad')
        a(0,.059,.39,2.436,.114,1.134,'99978e')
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
            if abs(u)>1.13+pitch*.5:
                a(u,.133,.557,pitch-.03,.081,.106,'434747')
                a(u,1.091,.574,pitch-.072,.09,.016,'a3b3b3')
                a(u,2.688,.539,pitch-.073,.129,.043,'53696f')
        # Single set of pulls anchored to the two door leaves below.
        glass(a,'pair',2.13,.107,2.57,3.452,.64,hardware=False)
        a(0,.041,1.176,2.316,.076,1.52,'a39c90')
        a.s.disk('e2e2d7',*a.p(0,3.466,.831),.121,.028,n=14)
        for q in (-1,1):
            a.line('c5cbcb',(q*.119,.337,.814),(q*.119,2.365,.814),.018)
            a(q*.119,.333,.814,.044,.056,.041,'a9b0ae')
        if i==44:
            a(1.738,1.58,.589,.49,.027,.017,'c6c9c5')
            for j in range(4):a.s.disk('e5e6e3',*a.p(1.55+j*.121,1.471,.588),.034,.017,n=8)
        else:
            a(-1.812,1.521,.58,.293,.437,.026,'e0ddd0')
        for u in (-.544,.544):
            a(u,1.091,.805,1.022,.092,.013,'a3b3b3')
            for y in (.349,2.354):
                a.line('b0b7b8',(.119*(1 if u>0 else -1),y,.741),
                       (.119*(1 if u>0 else -1),y,.831),.023)
    elif i in (41,48):
        import trackside69
        trackside69.room(a,i)
    elif i==51:
        from northwalk69 import entry as north_entry
        north_entry(a)
    elif i==54:
        from northwalk69 import east_door
        east_door(a)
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
    # The three banded forecourts share a single pavement in courts67.
    for i,(x,z,nx,nz) in enumerate(((88.97,-64.7,0,1),(209.01,-73.77,0,1),
                   (205.5,-224.39,0,-1),(13.61,-85.34,0,-1),(229.78,-153.74,0,1))):
        s=S()
        a=Plane(s,x,z,nx,nz)
        if i==2:continue  # D steps and brick apron are one surface in stairwell69.
        if i in (0,1):
            # Keep the front walk on the same datum up to the single
            # threshold in courts67. No notices hung in thin air.
            start=3.977
            end=-57.806-z
            n=max(1,round((end-start)/.917))
            h=(end-start)/n
            for j in range(n):
                a(0,.032,start+(j+.5)*h,3.212,.064,h-.009,'bbb8b1')
            put('fw62Path'+str(i),s,x,z)
            continue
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
    # All red pendants are already part of the four identical shelter modules.
    for j in range(24):
        x=210.292+j
        box(s,'9eadad',x,2.691,-226.624,.052,.086,3.397)
    for z in (-228.297,-224.95):box(s,'b3bdbd',221.792,2.777,z,24.,.079,.108)
    put('fw62Roof',s,221.792,-226.624)
    s=S()
    # 032/5091. Keep the recessed ties within the head of the glazing.
    # The previous row stood 4.9 m above the parapet.
    for j in range(8):
        x=-220.238+j*1.45
        box(s,'7b8487',x,7.488,-121.927,.038,7.861,.062)
        box(s,'848b8c',x,11.316,-121.816,.093,.104,.131)
    for y in (3.723,11.308):
        box(s,'697477',-215.165,y,-121.84,10.183,.051,.069)
    put('fw62Residence',s,-214.9,-122)
    # Notice panels are brought out only for the club fair.
    s=S()
    a=Plane(s,-213.546,-122.53,0,1)
    a(-2.95,1.589,.977,1.356,1.073,.075,'7a7266')
    for j in range(3):
        a(-3.388+.421*j,1.501,1.024,.364,.568,.024,('eeeade','d8d0a3','cad4d7')[j])
        for i in range(5):a(-3.423+.421*j,1.658-.07*i,1.042,.216-.027*(i%3),.018,.006,'909a93')
    put('fw69FairNotice',s,-213.546,-122.53,24)


def install(S,put,flat):
    dorms(S,put,flat)
    from community69 import south_west
    south_west(S,put,flat)
    import northwalk69
    northwalk69.west(S,put)
    northwalk69.parking(S,put,flat)
    from community69 import south_east
    south_east(S,put,flat)
    from community69 import link
    link(S,put)
