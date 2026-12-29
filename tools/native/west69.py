"""Conference Centre west forecourt. 4123–4135, 4139–4141.
All distances in the sloping west wall basis; its tangent points south.
"""
from math import sin,cos,pi,hypot
from random import Random
from survey_parts52 import Plane,curtain,joints,hedge,quad,box,IVORY,ALU
from detail67 import paving,blades
from study69 import add_tree,OCHRE,COPPER
from west_axes import LANDINGS

X,Z=LANDINGS[1]
R=hypot(1.,1/6)

def frame(s):return Plane(s,X,Z,-1.,1/6)

def portal(a):
    # Full-depth return on the right. At lower left the glazed plane
    # continues to the hedge, stopped by the plaque wall at the door.
    dark='303638'
    for u,base in ((-8.722,.042),(6.352,4.381)):
        h=16.383-base
        mid=(base+16.383)*.5
        a(u,mid,-.179,.833,h,5.257,'b1b0ac')
        rows=12 if base<1. else 9
        for j in range(rows):
            y=base+(j+.5)*h/rows
            a(u,y,2.481,.842,h/rows-.012,.062,'e5e4de')
            for side in (-1,1):
                for i in range(4):
                    a(u+.427*side,y,1.839-1.311*i,.041,h/rows-.012,1.299,
                      'ddddd6' if side<0 else 'e3e2de')
        for index in (1,3,5,8):
            for k in range(6):
                streak=.131+.111*cos(index*6+k*.429)
                a(u-.213+k*.022,base+h/rows*index-.5*streak,2.515,
                  .011+k*.002,streak,.004,'c1c1ba')
    a(-1.185,15.881,-.185,14.301,.981,5.273,'b1b1ae')
    for j in range(11):
        x=-1.185+(j-5)*1.298
        a(x,15.881,2.481,1.287,.987,.067,'e7e6e1')
        for i in range(4):
            a(x,15.362,1.836-1.294*i,1.283,.087,1.283,'c2c2be')
    # Eight full-height panels and a narrow edge light.
    for lo,hi,n in ((-8.313,5.283,8),(5.283,5.974,1)):
        curtain(a,(lo+hi)*.5,1.139,hi-lo,n,[3.665,8.533,9.873,15.369],dark)
    curtain(a,-6.471,1.139,3.669,2,[.127,2.913,3.701],dark)
    curtain(a,4.485,.642,2.887,2,[.127,2.917,3.681],dark)
    a(-1.185,16.391,-.164,15.979,.053,5.349,'d9d8d4')
    # Weathering on the head's lower plate is strongest beneath joints.
    for j in range(7):
        x=-4.696+1.424*(j+1)
        for k in range(7):
            h=.097+.051*sin(2*j+1.83*k)
            a(x+k*.023,4.43-h*.5,2.514,.021,h,.006,'c8c8c1')


def local(x,z):
    return ((x-X)/6+z-Z)/R, (X-x+(z-Z)/6)/R

def footprints(lawn,street,uv):
    a=frame(None)
    def bed(l,r,d,e,turf=0):
        pts=[uv(*a.p(u,0,h)[::2]) for u,h in ((l,d),(l,e),(r,e),(r,d))]
        street.polygon(pts,0)
        lawn.polygon(pts,turf)
    # The short footpath curls round an orthogonal turf corner. None
    # of the drive paving extends into the planted bed on either side.
    bed(-18.436,8.343,.394,14.248)
    bed(-16.935,-10.653,3.911,8.128,255)
    bed(-8.251,-4.832,1.266,2.651,255)
    bed(4.611,8.421,.473,4.602,255)
    # The parking court runs parallel to the oblique long wall. The
    # canopy in the aerial obscures bay edges, not whole extra roads.
    bed(8.31,91.38,.906,47.27,255)
    bed(8.31,91.38,3.312,5.515)
    def drive(l,r,d,e):
        pts=[uv(*a.p(u,0,h)[::2]) for u,h in ((l,d),(l,e),(r,e),(r,d))]
        street.polygon(pts,255)
        lawn.polygon(pts,0)
    drive(7.68,98.82,34.722,40.655)
    drive(23.45,28.523,17.426,36.156)
    drive(26.,90.89,17.491,22.79)
    drive(31.277,90.97,13.226,44.332)
    drive(89.71,92.15,17.83,39.55)
    for lo,hi in ISLANDS:
        bed(lo,hi,23.593,33.782,255)
    # Parallel kerbs on the north wing return. The vehicular surface
    # bends back towards the main approach around the fountain garden.
    for x0,x1,z0,z1,turf in ((-329.878,-280.018,-25.36,-17.331,0),
                             (-325.348,-280.019,-25.547,-23.449,255),
                             (-305.711,-283.469,-17.512,-3.153,0),
                             (-306.337,-298.272,-17.21,-10.864,255),
                             (-312.761,-279.095,-3.253,2.881,0)):
        lawn.rectangle((uv(x0,z0),uv(x1,z1)),turf)
        street.rectangle((uv(x0,z0),uv(x1,z1)),0)

ISLANDS=((28.113,37.599),(47.946,51.597),(61.747,65.275),(75.588,79.237))
RETURN_BAYS=((-325.34,-317.2),(-317.2,-304.27),(-304.27,-291.349),(-291.349,-280.26))
BAYS=((8.32,21.24),(21.24,37.16),(37.16,54.391),(54.391,72.18),(72.18,90.856))
NORTH_TREES=(-323.719,-320.126,-315.717,-311.495,-307.26,-302.597,
             -298.494,-294.352,-290.189,-285.856,-281.935)

def footways(S,put):
    for i,(l,r) in enumerate(BAYS):
        s=S()
        a=frame(s)
        u=(l+r)/2
        paving(a,u,4.418,r-l,1.991,.069,1.177,.667,c='a9a9a2')
        a(u,.047,3.307,r-l,.089,.165,'afaca6')
        for j in range(14):
            a(l+(r-l)*(j+.5)/14,.067,5.474,(r-l)/14-.012,.109,.152,'b4b5af')
        put('fw67WestLane'+str(i),s,*a.p(u,0,4.42)[::2],28)
    for i,(l,r) in enumerate(RETURN_BAYS):
        s=S()
        u=(l+r)/2
        a=Plane(s,u,-26.682,0,1)
        paving(a,0,4.079,r-l,1.722,.106,1.106,.574,c='b5b4ac')
        a(0,.051,3.153,r-l,.102,.139,'adaca7')
        for j in range(11):
            a((r-l)*((j+.5)/11-.5),.078,5.021,(r-l)/11-.014,.133,.163,'acaea9')
        put('fw69NorthKerb'+str(i),s,u,-22.636,28)

def obstacles(mask,x,z):
    u,d=local(x,z)
    mask[(u>7.96)&(u<90.966)&(d>3.642)&(d<5.245)]=1
    mask[(u>8.19)&(u<90.887)&(d>.92)&(d<3.429)]=0
    mask[(x>-325.174)&(x<-280.12)&(z>-23.122)&(z<-17.57)]=1
    mask[(x>-325.17)&(x<-280.37)&(z>-25.583)&(z<-23.334)]=0
    mask[(x>-306.448)&(x<-298.151)&(z>-17.322)&(z<-10.733)]=0
    mask[(u>-8.924)&(u<-4.206)&(d>1.)&(d<3.054)]=0
    mask[(u>4.774)&(u<8.453)&(d>.158)&(d<4.97)]=0
    mask[(u>-17.517)&(u<-10.344)&(d>3.562)&(d<8.377)]=0
    # Frame, the wall-mounted plate and the small blue sign, leaving
    # the complete two-panel door axis reachable from both sides.
    mask[(abs(u+3.847)<1.396)&(d>0)&(d<3.012)]=0
    mask[(abs(u-3.642)<.794)&(abs(d-1.319)<.657)]=0

def shrub(s,a,u,d,width,h,n):
    # A woody, uneven ellipse with a visible gap beneath the crown.
    r=Random(3145+n)
    from survey_parts52 import tone
    def point(t,f):
        radial=(.32+.68*sin(.358+2.79*f))*(1+.049*cos(4*t+n)+.032*sin(9*t-n))
        return a.p(u+sin(t)*width*.576*radial,h*(.168+.807*f+.021*sin(7*t+2*n)),
                   d+cos(t)*width*.37*radial)
    for j in range(20):
        t=pi*j/10
        s.reed('564835',a.p(u+.141*sin(t),.013,d+.103*cos(t)),point(t,.294),.019,4)
        for k in range(6):
            v=[point(t+dt*pi/10,(k+df)/6) for df,dt in ((0,0),(0,1),(1,1),(1,0))]
            co=[tone('515e2c',.253+.602*(k+df)/6+.063*cos((j+dt)*2.339))
                for df,dt in ((0,0),(0,1),(1,1),(1,0))]
            s.facet(v,co,[(0,1,2),(0,2,3),(2,1,0),(3,2,0)])
        s.facet([point(t,1.),point(t+pi/10,1.),a.p(u,h*.98,d)],
                [tone('53612f',.84)]*3,[(0,1,2),(2,1,0)])
    for i in range(226):
        t=i*2.3997
        f=.041+.958*r.random()
        s.leaf(r.choice(('38421d','414b2a','505b26','576330','445325','6a732b')),
               point(t,f),t,.102,.037,.029,.024)

def garden(S,put,flat):
    from clearance67 import discard_sites
    def inherited(x,z):
        u,d=local(x,z)
        # The existing tree on the circular island stays. Remove willow
        # toes on the straight stone walk and the mouth of the drive.
        return (7.08<u<92. and .61<d<45.51 or -19.<u<-10.62 and .3<d<13.14
                or -319.929<x<-317.117 and -42.291<z<-26.678
                or -326.21<x<-280.33 and -26.158<z<-17.456
                or -306.8<x<-298. and -17.6<z<-10.2
                or -326.3<x<-284.5 and -17.92<z<2.93
                or (x+311.14)**2+(z+11.52)**2<6.88**2)
    discard_sites(flat,inherited)
    s=S()
    a=frame(s)
    a(3.642,1.106,1.365,.577,.37,.052,'193861')
    for y,w in ((1.181,.261),(1.109,.213),(1.034,.374)):
        a(3.416+w/2,y,1.398,w,.016,.012,'c7d0ca')
    put('fw69WestCard',s,X,Z,24)
    s=S()
    a=frame(s)
    # 4127, narrow unobstructed route to the inside corner.
    a(.064,.08,1.612,5.818,.017,1.866,'151515')
    for j in range(58):
        a(-2.782+.0999*j,.089,1.616,.022,.003,1.847,'212121')
    paving(a,-.092,4.391,9.226,7.562,.066,1.117,.596,False,'c6bfb0')
    paving(a,-11.167,3.182,13.029,1.354,.067,.929,.447,False,'aaa9a1')
    paving(a,-9.637,6.133,1.677,4.518,.064,.579,.802,False,'a8a69f')
    a(-7.539,.074,8.297,6.133,.047,.348,'c3bdac')
    a(-10.421,.074,6.014,.302,.039,4.548,'c7c3b7')
    a(-6.664,.061,5.968,3.936,.072,4.181,'8b8981')
    for j in range(14):
        for i in range(19):
            a(-8.462+.277*j,.098,4.047+i*.213,.269,.013,.206,
              ('77756d','827f77','797773')[(j+7*i)%3])
    put('fw69WestWalk',s,X-5,Z-5,28)
    s=S()
    a=frame(s)
    hedge(s,a.p(-8.249,0,1.992)[::2],a.p(-4.77,0,1.992)[::2],1.067,1.204,4127)
    hedge(s,a.p(4.821,0,2.907)[::2],a.p(8.421,0,2.907)[::2],1.533,.777,4123)
    for i,(u,d,k,scale) in enumerate(((-13.912,5.292,2,1.093),(-13.637,7.773,2,1.112),
                            (5.412,3.267,0,1.149),(7.782,2.81,0,.991))):
        x,_,z=a.p(u,0,d)
        add_tree(flat,k,round(x,3),round(z,3),scale,1.429+i*1.91,'fw50Wash')
        if i<2:
            for j in range(12):
                t=j*pi/6
                for v in range(8):
                    s.leaf(('4d592c','464f2d','384826','7a7c40')[v%4],
                           a.p(u+.34*sin(t),.024,d+.34*cos(t)),v*2.397+t,.299,.211+.121*sin(4*v),.022)
    shrub(s,a,-14.176,4.286,1.237,.746,20)
    shrub(s,a,6.674,3.77,2.089,1.31,21)
    put('fw69WestCorner',s,X-3.5,Z-7,51)
    # Small trees in front of continuous windows. In the long western
    # leg, only the narrow pedestrian strip separates these from the
    # belt of tall crowns on the parking side (aerial and 4123).
    for i,u in enumerate((10.287,14.769,19.076,23.432,27.817,32.348,36.704,
                          41.382,46.028,50.793,55.666,60.251,64.013,
                          69.116,73.558,78.114,82.427,86.954)):
        x,_,z=a.p(u,0,2.095+.146*cos(i*.47))
        add_tree(flat,2,round(x,3),round(z,3),.953+.111*sin(15.17*i),i*2.236,'fw50Wash')
    for i,(l,r) in enumerate(BAYS):
        s=S()
        a=frame(s)
        for j in range(3):
            u=l+(j+.5)*(r-l)/3
            shrub(s,a,u+.666,2.553,1.325+.221*sin(i*3+j),.57+.112*cos(j*2+i),i*3+j)
        put('fw69WestBed'+str(i),s,*a.p(.5*(l+r),0,2.06)[::2],51)
    for i,x in enumerate(NORTH_TREES):
        add_tree(flat,2,x,-24.427+.115*sin(2.*i),.94+.118*cos(1.966*i),2.227*i,'fw50Wash')
    for i,(l,r) in enumerate(RETURN_BAYS):
        s=S()
        a=Plane(s,0,-26.682,0,1)
        if i==0:
            hedge(s,(l+.137,-24.158),(r-.289,-24.158),.948,.688,4134,OCHRE)
        else:
            for j in range(2):
                shrub(s,a,l+(j+.5)*(r-l)/2,2.55,1.493+.292*sin(i*3+j),
                      .548+.095*cos(j*2+i),i*3+j+61)
        put('fw69KerbPlant'+str(i),s,(l+r)/2,-24.,51)
    for i,(x,z) in enumerate(((-320.107,-28.269),(-321.205,-32.619),
                              (-320.514,-36.814),(-320.688,-40.52))):
        add_tree(flat,0,x,z,1.423+.124*sin(i*1.658),i*1.713,'fw50Wash')
    # 4131, the three overlapping crowns and the different-coloured
    # hedge returns stand behind the fountain, clear of its rail.
    for i,(x,z,k,size) in enumerate(((-303.877,-13.796,0,1.087),(-300.308,-14.122,0,.941),
                          (-302.118,-15.637,4,1.364))):
        add_tree(flat,k,x,z,size,1.422*i,'fw50Wash')
    s=S()
    hedge(s,(-306.17,-16.573),(-302.35,-16.573),1.11,.854,4131,OCHRE)
    hedge(s,(-302.34,-16.573),(-298.596,-16.573),1.08,.878,4132,COPPER)
    hedge(s,(-298.913,-16.07),(-298.913,-11.085),1.02,.778,4135,OCHRE)
    put('fw69TurnPlant',s,-302.,-14.,51)
    parking_trees(flat)


def parking_trees(flat):
    # Positions are sampled from discernible crowns. Several dark patches
    # in the narrow strip south of the entrance are one dense stand.
    a=frame(None)
    for i,(u,d) in enumerate(((10.2,9.4),(13.2,14.7),(15.7,8.2),(19.8,16.2),
            (20.9,11.7),(24.9,8.6),(27.8,13.6),(32.7,9.2),(36.4,11.4),
            (41.,8.2),(45.1,10.8),(49.3,8.3),(54.,10.9),(58.1,8.1),
            (61.6,10.8),(65.7,8.9),(69.9,10.8),(74.8,8.3),(78.9,10.5),
            (83.8,8.6),(88.3,10.2),(9.6,29.7),(14.7,32.3),(21.1,27.5),
            (11.81,24.),(18.57,22.48),(31.97,32.6),(32.06,25.681),
            (49.82,25.916),(49.95,31.283),(63.822,26.461),(63.462,31.284),
            (77.328,26.429),(77.139,31.278))):
        k=3 if i in (3,8,14,18,25) else 0
        x,_,z=a.p(u,0,d)
        add_tree(flat,k,round(x,3),round(z,3),1.154+.178*cos(i*1.714),2.39*i)


def island(s,plant,x,z):
    """4124. One island with radial kerb joints and small concentric setts."""
    s.disk('514535',x,.112,z,2.141,.202,n=48)
    rng=Random(4124)
    def p(r,h,t):return x+r*cos(t),h,z+r*sin(t)
    for j in range(8):
        r=2.038+j*.186
        h=.214 if not j else .077
        n=32 if not j else round(2*pi*r/.231)
        for i in range(n):
            t=(i+.5*(j%2))*2*pi/n
            e=t+2*pi/n-.007/r
            c='adaea6' if not j else rng.choice(('77766e','646560','6f706c','7c7c75','686a63'))
            quad(s,c,[p(r,h,t),p(r,h,e),p(r+.181,h,e),p(r+.181,h,t)],1.,True)
            if not j:
                quad(s,'7e7f7c',[p(r+.181,h,t),p(r+.181,h,e),p(r+.181,.016,e),p(r+.181,.016,t)],both=True)
    def dome(t,f):
        r=.245+1.459*f+.023*cos(7*t)+.019*sin(13*t)
        h=.927-.137*f-.386*f**6+.026*cos(9*t)+.013*sin(23*t)
        return p(r,h,t)
    for i in range(64):
        a=i*pi/32
        b=a+pi/32
        # The short woody return under the lip remains exposed.
        for j in range(5):
            quad(plant,'50572a',[dome(a,j/5),dome(b,j/5),dome(b,(j+1)/5),dome(a,(j+1)/5)],
                 (1.-j*.112)*(.94+.16*cos(1.021*i)),True)
        s.reed('51442d',p(1.092,.17,a),dome(a,.972),.021,4)
        for j in range(17):
            t=rng.uniform(a,b)
            f=rng.random()**.57
            plant.leaf(rng.choice(('535c2d','414329','655e2b','6a692e','374323')),
                   dome(t,f),t+rng.uniform(-1.473,1.473),.115,.041,.028,.013)
        plant.blob('374727',p(1.851,.249,a),(.176,.103,.132),5,3)
        for j in range(3):
            t=a+j*.031
            r=rng.uniform(1.75,1.974)
            h=rng.uniform(.304,.4)
            s.reed('45522b',p(1.817,.192,a),p(r,h,t),.007,3)
            from water_detail80 import petals
            petals(plant,p,t,r,h,i)
            plant.blob(('962622','d59486','ac473a')[i//3%3],p(r,h,t),(.041,.036,.039),5,2)
    s.disk(ALU,x+1.835,1.271,z,.042,2.542,n=9)
    s.reed('838887',(x+1.74,2.53,z),(x+1.78,2.53,z),.357,32)
    for y in (2.33,2.68):
        box(s,'afb2b1',x+1.803,y,z,.054,.043,.427)
        s.disk('b6b8b4',x+1.835,y,z,.067,.061,n=8)
        for q in (-1,1):
            s.reed('505454',(x+1.82,y,z+q*.135),(x+1.847,y,z+q*.135),.014,6)
