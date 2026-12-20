"""Ground to upper walkway, MOV_3582/3586, 3587 and MOV_3608–3613.

Positive X faces out of the stand. Both end flights climb *west*. The
south switchback connects the same landing to the track. Corner elevations
are shared by the cast pieces and the walk samples.
"""
from math import sin,cos,pi
from survey_parts52 import box,quad,Plane,tile,tone

DECK=2.04
TREAD=.319
RUN=12*TREAD
STAIRS=((373.294,-197.743,-pi/2),(376.116,-82.257,-pi/2))
AISLES=(-179.,-162.,-118.,-101.)
ENDS=(-195.47,-84.53)
BANK_EDGE=366.90
LEFT=363.817
RAMP_A=-79.681
RAMP_B=-77.864
RANGE=(365.879,375.452)
WIDTH=1.817


def slope(x,z):
    # From the top landing, away from the track on the north half,
    # then turn left across the low divider to return to the track.
    f=max(0,min(1,(x-RANGE[0])/(RANGE[1]-RANGE[0])))
    return DECK-(DECK-.045)*.5*f if z<(RAMP_A+RAMP_B)*.5 else .045+(DECK-.045)*.5*f


def height(x,z):
    if NORTH_WEST<x<NORTH_EAST and NORTH_GATE-.085<z<NORTH_THRESHOLD:return north_level(z)
    if 363.405<x<NORTH_EAST and NORTH_THRESHOLD<=z<-199.475:return STONE_FLOOR
    if LEFT-.09<x<377.19 and RAMP_A-WIDTH*.5<=z<RAMP_B+WIDTH*.5:
        return slope(x,z)
    for mid,axis,_ in STAIRS:
        if abs(z-axis)<=1.78 and x>=LEFT-.12:
            if x<=mid-RUN*.5:return DECK
            if x>=mid+RUN*.5:return .051
            return .17*min(12,1+int((mid+RUN*.5-x)/TREAD))
    r=abs(z+140)
    if LEFT-.09<=x<365.916 and 5.<=r<9.08:
        return .17*min(12,1+int((r-5.)/.34))
    if LEFT-.09<=x<BANK_EDGE and 5.<=r<=56.:return DECK
    if BANK_EDGE<=x<=376.48 and (min(abs(z-a) for a in AISLES+ENDS)<1.07 or
                                 5.05<r<6.07):
        return 2.1935+.1865*min(19,int((x-BANK_EDGE)/.47))
    return 0.


def access(mask,x,z):
    # Rebuild narrow walks over the whole occupied footprint. No spurious
    # shortcuts through the cast front, the handrail, seats or backboard.
    r=abs(z+140)
    mask[(x>363.694)&(x<378.374)&(r>=5.)&(r<56.)]=0
    mask[(x>364.253)&(x<366.544)&(r>9.43)&(r<56.342)]=1
    for lane in AISLES:
        mask[(x>366.03)&(x<376.128)&(abs(z-lane)<.691)]=1
    for lane in ENDS:
        mask[(x>366.03)&(x<376.128)&(abs(z-lane)<.261)]=1
    mask[(x>366.03)&(x<376.128)&(abs(r-5.562)<.383)]=1
    mask[(x>364.238)&(x<365.58)&(r>4.246)&(r<10.82)]=1
    for mid,axis,_ in STAIRS:
        d=abs(z-axis)
        # Remove the former north–south flight before stamping the new one.
        mask[(x>363.61)&(x<378.198)&(d<1.865)&(r>56.)]=0
        mask[(x>364.24)&(x<mid-RUN*.5-.219)&(d<1.093)]=1
        mask[(x>364.24)&(x<366.593)&(r>55.31)&(d<1.902)]=1
        mask[(x>=mid-RUN*.5-.392)&(x<mid+RUN*.5+.498)&
             (d>.267)&(d<1.156)]=1
        mask[(x>=mid+RUN*.5+.185)&(x<380.703)&(d<1.202)]=1
    # Top and bottom landings, ramp lanes and common turning platform.
    mask[(x>363.507)&(x<377.488)&(z>RAMP_A-1.)&(z<RAMP_B+1.14)]=0
    mask[(x>364.24)&(x<365.719)&(z>-82.331)&(z<RAMP_A+.546)]=1
    for axis,start in ((RAMP_A,364.428),(RAMP_B,363.197)):
        mask[(x>start)&(x<376.831)&(abs(z-axis)<.528)]=1
    mask[(x>375.724)&(x<376.84)&(z>RAMP_A-.519)&(z<RAMP_B+.519)]=1
    north_openings(mask,x,z)


def stair(S):
    # Kept in local +Z. Rotation at each end is identical.
    s=S()
    for i in range(12):
        z=(i-5.5)*TREAD
        h=DECK*(i+1)/12
        box(s,'bcb7a8',0,h*.5,z,2.896,h,TREAD)
        box(s,'8d8579',0,h-.082,z-.163,2.891,.164,.012)
        box(s,'b9b4a6',0,h-.019,z-.163,2.881,.034,.034)
        for sign in (-1,1):
            w=.46+.156*cos(i*2.61+sign)
            tile(s,'888479',sign*(1.456-w*.49),h+.004,z+.111,w,.087)
            tile(s,'625e54',sign*.74,h+.004,z+.152,1.376,.014)
            tile(s,'6f6d66',sign*.762,h+.002,z-.107,1.33,.008)
    for sign in (-1,1):
        x=sign*1.536
        box(s,'c6c4ba',x,1.718,0,.186,3.436,3.844)
        box(s,'d4cfc3',x,3.458,0,.199,.052,3.86)
        box(s,'a5a293',x,1.731,0,.194,3.455,.014)
        for i in (0,3,6,9,11):
            z=(i-5.5)*TREAD
            s.reed('474943',(sign*1.448,1.034+.17*i,z),(sign*1.334,1.034+.17*i,z),.019,6)
            if i%2==0:
                y=.17*(i+1)+.181
                box(s,'79786f',1.44*sign,y,z,.025,.148,.211)
                box(s,'474e4c',1.426*sign,y,z,.011,.082,.171)
                box(s,'e7e0c8',1.415*sign,y-.022,z,.018,.041,.157)
        for j in range(4):
            for y in (.535,1.177,1.819,2.461,3.103):
                z=(j-1.5)*.927
                if y<1.17+z*.537:continue
                s.reed('7f7e77',(1.448*sign,y,z),(1.433*sign,y,z),.019,6)
        s.reed('797e7e',(sign*1.327,.946,-1.929),(sign*1.327,2.989,1.925),.029,8)
    for i in range(24):
        z=(i-11.5)*TREAD/2
        h=.17*(1+i//2)
        top=2.034+.17*z/TREAD
        box(s,'434b52',0,(top+h)/2,z,.077,top-h,.03)
    s.reed('3c454b',(0,1.012,-1.923),(0,3.059,1.923),.047,7)
    return s


def barrier(s,x,z,u,v,y,h=.981):
    length=((x-u)**2+(z-v)**2)**.5
    count=max(2,round(length/.154))
    for j in range(count+1):
        t=j/count
        box(s,'626a6e',x+(u-x)*t,y+h*.5,z+(v-z)*t,.064 if x==u else .024,h,.056 if v==z else .023)
    for level in (y+.071,y+h):
        box(s,'676d70',(x+u)/2,level,(z+v)/2,abs(x-u)+.051,.055,abs(v-z)+.052)


def coping(s,x,z,u,v,y,h,width=.158,base=0):
    # Four continuous faces. No box-step silhouette on top of sloping walls.
    d=((u-x)**2+(v-z)**2)**.5
    a,b=-(v-z)*width*.5/d,(u-x)*width*.5/d
    for q in (-1,1):
        quad(s,'c5c0b2',[(x+a*q,base,z+b*q),(u+a*q,base,v+b*q),
                          (u+a*q,h,v+b*q),(x+a*q,y,z+b*q)],.964,True)
    for px,pz,top in ((x,z,y),(u,v,h)):
        quad(s,'b1aea4',[(px-a,base,pz-b),(px+a,base,pz+b),
                          (px+a,top,pz+b),(px-a,top,pz-b)],1.,True)
    quad(s,'d4d1c4',[(x-a,y,z-b),(x+a,y,z+b),(u+a,h,v+b),(u-a,h,v-b)],1.,True)


def endwalk(S):
    s=S()
    for mid,axis,_ in STAIRS:
        west,east=mid-RUN*.5,mid+RUN*.5
        outside=1 if axis>-140 else -1
        outer=axis-1.737 if outside<0 else RAMP_A-WIDTH/2
        inner=-196 if outside<0 else -84
        box(s,'b0aca3',(west+LEFT)*.5,DECK/2,(inner+outer)/2,west-LEFT,DECK,abs(inner-outer))
        barrier(s,363.941,axis-1.717,363.941,axis+1.717,DECK)
        depth=axis+outside*1.539
        x=RANGE[0] if outside>0 else LEFT
        coping(s,x,depth,west+.011,depth,3.456,3.456,.175)
        for i in range(4):
            v=x+(i+.5)*(west-x)*.25
            box(s,'9a9891',v,2.739,depth,.018,1.404,.178)
        # Turn into the long approach in front of the first row.
        # The continuous end cheek is formed by the tier itself.
        # Return the opening to that panel without a free-standing box.
        coping(s,west-.046,axis-outside*1.639,west+.096,axis-outside*1.557,3.46,3.469,.178)
        xwall=axis+1.553*outside
        if outside>0:
            a=Plane(s,mid,xwall,0,1)
            a(.921,1.694,.103,1.158,2.46,.118,'444743')
            for j in range(29):a(.923,.544+.0816*j,.168,1.095,.031,.061,'85877f')
        # Low white clearance strip at the foot of each flight.
        tile(s,'d1cec4',east+.236,.064,axis,.468,2.935)
    return s


def switchback(S):
    s=S()
    x0,x1=RANGE
    high,low=DECK,.045
    t=(high+low)*.5
    # From 3586. Irregular repairs are in the slab. They never alter the
    # contact surface. This keeps the stride level through the switchback.
    for m,z in enumerate((RAMP_A,RAMP_B)):
        for a,b in ((LEFT,x0),(x0,x1),(x1,377.14)):
            y,h=slope(a,z),slope(b,z)
            w=WIDTH/2
            quad(s,'b2ae9f',[(a,y,z-w),(a,y,z+w),(b,h,z+w),(b,h,z-w)],1.,True)
            for sign in (-1,1):
                v=z+sign*w
                quad(s,'85837a',[(a,0,v),(a,y,v),(b,h,v),(b,0,v)],1.,True)
        for i in range(4):
            x=x0+1.47+2.104*i+.093*m
            w=.107+.053*cos(27*i+m)
            quad(s,'cec8ba',[(u,slope(u,z)+.003,v) for u,v in
                    ((x-w,z-.55),(x-.068,z+.693),(x+w,z+.637),(x+.07,z-.57))],.974,True)
        for i in range(5):
            x=x0+1.211+i*2.017
            v=z+(.685 if (i+m)%3 else -.694)
            pos=[(x,slope(x,z)+.004,v)]
            for k in range(12):
                a=k*pi/6
                u=x+(.23+.166*sin(i*.946))*cos(a)
                pos.append((u,slope(u,z)+.004,v+.131*sin(a)))
            s.facet(pos,[tone('676455',.94)]+[tone('a39f91',1.)]*12,[(0,k+1,(k+1)%12+1) for k in range(12)])
    box(s,'b5b1a5',377.145,.52,(RAMP_A+RAMP_B)*.5,.098,1.04,3.686)
    for j,v in enumerate((RAMP_A-WIDTH/2,(RAMP_A+RAMP_B)/2,RAMP_B+WIDTH/2)):
        start=LEFT
        high=(3.405,3.226,1.388)[j]
        end=RANGE[1] if j==1 else 377.157
        if j:coping(s,start,v,end,v,high,2.339,.168)
        # The first wall is shared with the flight and its landing.
        for m in (j-1,j):
            if m not in (0,1):continue
            lane=(RAMP_A,RAMP_B)[m]
            side=1 if lane<v else -1
            vr=v-side*.191
            for a,b in ((LEFT,x0),(x0,x1),(x1,end-.078)):
                if b<a or (j==0 and a==LEFT):continue
                s.reed('777f81',(a,slope(a,lane)+.913,vr),(b,slope(b,lane)+.913,vr),.026,7)
            for i in range(11):
                x=x0+.409+i*.879
                y=slope(x,lane)
                s.reed('424747',(x,y+.899,vr),(x,y+.899,v),.016,5)
                for dy in (.34,.922,1.514):
                    if y+dy>=high+(2.334-high)*(x-LEFT)/(end-LEFT)-.085:continue
                    z=v-side*.089
                    s.reed('817f78',(x,y+dy,v),(x,y+dy,z),.019,6)
    x=377.147
    coping(s,x,RAMP_A-.879,x,RAMP_B+.921,2.34,2.34)
    s.reed('787d7c',(x-.184,t+.911,RAMP_A-.828),(x-.184,t+.911,RAMP_B+.831),.026,6)
    for z in (RAMP_A-.373,RAMP_B+.444):
        s.reed('434741',(x-.181,t+.911,z),(x,t+.911,z),.018,6)
        box(s,'77786f',x-.083,t+.185,z,.016,.198,.251)
        box(s,'3f4647',x-.093,t+.172,z,.019,.095,.152)
    return s


def apron(s,i,far):
    # Continuous deck to the edge of the two centre stairs in 3587.
    # The aisle between seats does not descend through the front wall.
    a,b=-8.5,8.5
    if i==2:b-=4.08
    if i==3:a+=4.08
    l=b-a
    c=(a+b)*.5
    box(s,'b1ad9e',-5.649,1.009,c,3.09,2.018,l)
    box(s,'99978b',-5.65,2.018,c,3.101,.044,l)
    box(s,'a5a096',1.36,1.973,0,10.982,.134,17.)
    if i in (2,3):
        box(s,'b9b6aa',-4.594,1.02,(6.46 if i==2 else -6.46),.99,2.04,4.08)
    box(s,'cbc6bb',-7.049,2.108,c,.269,.137,l)
    box(s,'53595e',-7.055,3.235,c,.076,.054,l)
    box(s,'757b7b',-7.055,2.19,c,.045,.041,l)
    count=round(l/.156)
    for k in range(count):
        if far and k%4:continue
        z=a+(k+.5)*l/count
        box(s,'858886' if far else '646b6e',-7.055,2.692,z,.094,1.068,.023 if not k%4 else .015)
        if not far and k%7==1:
            box(s,'865d42',-7.005,2.202,z,.007,.052,.021)
    if far:return
    f=Plane(s,-7.195,0,-1,0)
    for j in range(10):
        z=-7.685+j*1.744
        if not a<z<b:continue
        f(z,.996,.002,.008,1.928,.011,'8b8a81')
        for q in (-.263,.273):
            if a<z+q<b:
                for y in (.451,1.531):
                    f.line('77756c',(z+q,y,.001),(z+q,y,.013),.019,6)
                    if (i+j)%3==1:f(z+q,1.434,.01,.018,.142,.005,'a69580')
    for y in (.128,1.039,1.963):f(c,y,.009,l,.011,.013,'a4a296')
    box(s,'42433f',-6.719,2.042,c,.269,.01,l-.053)
    m=round(l/.456)
    w=l/m
    for j in range(m):
        z=a+w*(j+.5)
        tile(s,'73736b',-6.724,2.052,z,.246,w-.011)
        for n in range(6):tile(s,'2f312c',-6.724,2.056,z+(n-2.5)*w/6,.177,.029)
    # The small number of angled repairs stop at the drain. No raised
    # geometry on the path. The streaks are not ground-height samples.
    for j in (-6.22,-2.553,1.747,5.26):
        if not a<j<b-1.23:continue
        h=.709+.187*sin(i+j)
        tile(s,'807a73',-5.333,2.044,j,2.382,.017)
        for n in range(3):
            def point(t,d):
                return (-6.574+t*2.402,2.048,j+.198+t*h+d*(.029+.016*cos(6.1*t)))
            start=n/3
            end=(n+1)/3
            quad(s,'c0bbae',[point(start,1),point(end,1),point(end,-1),point(start,-1)],.943,True)


def central(s,g):
    # 3628 and 3629. Short front runs up from either side of the
    # university sign. Leave a clear head below the terrace.
    for sign in (-1,1):
        def z(t):return -140+sign*t
        for j in range(12):
            v=z(5.17+j*.34)
            y=.17*(j+1)
            box(s,'b9b5aa',364.881,y/2,v,2.051,y,.34)
            tile(s,'79786f',364.878,y+.004,v-sign*.104,1.964,.016)
            box(s,'737571',363.819,y+.642,v,.035,.788,.034)
            if j%3==1:
                s.reed('737570',(365.77,y+.925,v),(365.982,y+.925,v),.022,6)
        coping(s,363.827,z(5.022),363.827,z(9.077),.361,2.34,.143)
        coping(s,365.949,z(5.022),365.949,z(9.077),1.076,3.296,.162)
        for x in (363.821,365.754):
            s.reed('565c5e',(x,1.094,z(5.022)),(x,3.226,z(9.077)),.038,7)
        s.reed('616968',(363.821,3.226,z(9.077)),(363.944,3.235,z(9.193)),.036,6)
        a=Plane(s,363.748,z(5.467),-1,0)
        a(.0,.291,.013,.203,.161,.032,'696862')
        a(.0,.285,.039,.146,.083,.012,'363c3b')
        a(.0,.266,.048,.133,.037,.017,'e3dac2')
        for p in (5.177,8.626,9.234):
            y=.323 if p<7 else 1.961
            s.reed('a7a499',(363.743,.015,z(p)),(363.743,y,z(p)),.012,4)
        # Fold the transparent guard back only where the flight reaches
        # the platform. Leave an unobstructed route at its top.
        for x0,x1 in ((365.913,367.46),(367.47,369.05),(369.061,370.661)):
            v=z(4.925)
            quad(g,'88a6aa',[(x0,4.709,v),(x1,4.709,v),(x1,5.711,v),(x0,5.711,v)],both=True)
            for y in (4.741,5.725):box(s,'8c908c',(x0+x1)*.5,y,v,x1-x0,.035,.047)
            box(s,'797e7f',x0,5.217,v,.036,1.048,.041)
        box(s,'8e9393',370.654,5.207,z(4.925),.035,1.04,.047)
    for x in (365.76,377.396):
        for j in range(6):
            v=-144.873+1.625*j
            box(s,'828686',x,5.244,v,.044,1.108,.045)
            quad(g,'89a2ab',[(x,4.749,v),(x,4.749,v+1.615),(x,5.761,v+1.615),(x,5.761,v)],both=True)
        box(s,'828686',x,5.244,-135.123,.044,1.108,.045)
        box(s,'767d7e',x,5.775,-140,.051,.064,9.843)


# 3612, MOV_3613, 3614–16. The three shallow steps lead down to the
# closed grille, not to the rubber. The side passage to the track stays level.
NORTH_THRESHOLD=-202.77
NORTH_GATE=-205.711
NORTH_WEST=370.876
NORTH_EAST=376.914
STONE_FLOOR=.058


def north_level(z):
    return STONE_FLOOR-.121*max(0,min(3,int((NORTH_THRESHOLD-z)/.39)+1)) if z<NORTH_THRESHOLD else STONE_FLOOR


def north_openings(mask,x,z):
    # Short open landing before the gate. A stone edge and vertical grille
    # separate the lower exit from the adjacent ring road.
    mask[(x>363.378)&(x<376.449)&(z>-202.76)&(z<-199.739)]=1
    mask[(x>371.198)&(x<376.309)&(z>NORTH_GATE+.395)&(z<-202.451)]=1
    mask[(x>370.11)&(x<377.268)&(abs(z-NORTH_GATE)<.358)]=0
    mask[(x>369.492)&(x<371.111)&(z>-206.213)&(z<-202.712)]=0
    mask[(x>376.496)&(x<377.365)&(z>-210.636)&(z<-199.071)]=0
    mask[(x>376.918)&(x<378.518)&(abs(z+199.446)<.321)]=0
    mask[(abs(x-378.394)<.411)&(z>-199.733)&(z<-197.743)]=0


def north_return(S,put):
    from survey_parts52 import hedge
    from trackgarden69 import SHRUB
    from random import Random
    rng=Random(3614)
    s=S()
    def field(x0,z0,x1,z1,y,panels):
        x=(x0+x1)/2;z=(z0+z1)/2
        box(s,'756f66',x,y-.046,z,x1-x0,.077,z1-z0)
        n=round((x1-x0)/.304)
        for i in range(n):
            a=x0+(x1-x0)*(i+.5)/n
            o=.5*(i%2)
            for j in range(panels+int(o)):
                b=z0+(z1-z0)*max(0,j-o)/panels
                f=z0+(z1-z0)*min(panels,j+1-o)/panels
                c=rng.choice(('aea89f','aaa39a','a7a195','a49d93','b4aea6'))
                tile(s,c,a,y,(b+f)/2,(x1-x0)/n-.006,f-b-.006)
    field(363.397,-203.158,NORTH_WEST,-199.473,STONE_FLOOR,6)
    field(NORTH_WEST,NORTH_THRESHOLD,NORTH_EAST,-199.473,STONE_FLOOR,5)
    field(375.212,-199.473,378.51,-196.004,STONE_FLOOR,5)
    field(378.51,-199.473,380.895,-196.004,STONE_FLOOR,5)
    mid=(NORTH_EAST+NORTH_WEST)/2
    width=NORTH_EAST-NORTH_WEST
    for i in range(3):
        v=NORTH_THRESHOLD-.39*i
        h=north_level(v-.217)
        box(s,'a19c92',mid,h-.057,v-.195,width,.101,.398)
        box(s,'a29d96',mid,h+.058,v,width,.124,.029)
        for j in range(5):
            x=NORTH_WEST+width*(j+.5)/5
            tile(s,'cbc7bc',x,h,v-.195,width/5-.009,.38)
            tile(s,'928c81',x,h+.003,v-.338,width/5-.018,.022)
    field(NORTH_WEST,NORTH_GATE-.135,NORTH_EAST,NORTH_THRESHOLD-1.17,north_level(NORTH_GATE),3)
    box(s,'665f58',mid,-.136,NORTH_GATE-.111,width,.374,.082)
    # Return planter at the east corner of the vented equipment enclosure.
    x=370.296
    box(s,'b8b4ab',x,.012,-204.271,1.154,.763,2.834)
    for j in range(6):
        box(s,'c6c5bf',x+.519,.397,-203.008-.463*j,.139,.072,.454)
    box(s,'c4c0b4',x,.392,-202.906,1.159,.065,.124)
    box(s,'584e42',x,.356,-204.335,.923,.062,2.556)
    plant=S()
    hedge(plant,(x,-205.431),(x,-203.032),.807,.381,3612,SHRUB)
    plant.tips=[(p,h+.356,v) for p,h,v in plant.tips]
    put('fw69NorthLow',plant,x,-204.233,51)
    # Louver blades are deeper than the frame, the wall behind stays dark.
    a=Plane(s,366.542,-204.317,0,1)
    a(0,1.826,.021,4.534,2.276,.093,'393937')
    for j in range(37):
        y=.829+.056*j
        a(0,y,.09,4.381,.025,.084,'929497')
        a(0,y-.015,.139,4.394,.012,.032,'b0b2af')
    for x in (-2.239,0.,2.239):
        a(x,1.886,.151,.051,2.143,.062,'5d605e')
    # The exposed end of the grey building has a short pale fascia only
    # at the small doorway. No band continues around the block.
    front=Plane(s,369.846,-207.158,1,0)
    front(0,1.23,.041,1.37,2.638,.121,'403e3c')
    front(0,1.248,.109,1.19,2.484,.079,'e0ded5')
    front(-.512,1.031,.193,.037,.26,.063,'666663')
    for j in range(3):
        for k in range(3):
            x=370.038+.398*j
            box(s,'c9c5b8',x,2.939+k*.437,-207.538,.392,.431,4.312)
    for j in range(5):
        box(s,'777974',370.471,2.702,-205.721-.816*j,1.31,.034,.814)
    put('fw69NorthService',s,371.81,-202.656,59)
    s=S()
    def fence(x,z,u,v,y,w):
        l=((x-u)**2+(z-v)**2)**.5
        n=round(l/.109)
        for j in range(n+1):
            f=j/n
            size=.054 if j in (0,n) else .027
            box(s,'54595c',x+(u-x)*f,y+w*.5,z+(v-z)*f,size,w,size)
        for h in (.058,w-.119):
            box(s,'505457',(x+u)*.5,y+h,(z+v)*.5,abs(x-u)+.058,.047,abs(z-v)+.058)
    # Folded double leaf on the lower platform.
    for i in range(4):
        x=NORTH_WEST+width*i/4
        fence(x+.032,NORTH_GATE,x+width/4-.032,NORTH_GATE,-.252,1.647)
        box(s,'4c5255',x, .505,NORTH_GATE,.079,1.792,.096)
    box(s,'777d7c',mid,.546,NORTH_GATE+.058,.134,.191,.038)
    box(s,'323334',mid-.084,.56,NORTH_GATE+.092,.164,.027,.035)
    for x,z,u,v in ((NORTH_EAST,NORTH_GATE,NORTH_EAST,-199.45),
                    (NORTH_EAST,-199.45,378.409,-199.45),
                    (378.409,-199.45,378.409,-197.793)):
        y=.365
        box(s,'555854',(x+u)*.5,y-.312,(z+v)*.5,abs(x-u)+.128,1.002,abs(z-v)+.128)
        box(s,'92928d',(x+u)*.5,.56,(z+v)*.5,abs(x-u)+.18,.047,abs(z-v)+.18)
        fence(x,z,u,v,.579,1.178)
    put('fw69NorthGrille',s,375.21,-202.218,24)
