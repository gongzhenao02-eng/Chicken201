"""Open court. 040, 045, 5127 (0–14 s), 5130 from the observatory.
The number and spacing of the small courts use the surveyed six painted
layouts. Net and boundary dimensions are estimates from the footage.
"""
from math import cos,sin,pi
from random import Random
from survey_parts52 import quad,hedge
from study69 import add_tree
from field44 import court

X,Z=-276.045,128.975


def centres():
    for u in (-6.916,6.916):
        for v in (-10.492,0.,10.492):yield u,v


def point(u,y,v):
    return (.9845*u+.2018*v,y,-.174*u+.9794*v)


def world(u,v):
    x,_,z=point(u,0,v)
    return (X+x,Z+z)


def markings(s,low):
    def area(c,x,z,w,d,h):
        quad(s,c,[point(x+q*w/2,h,z+t*d/2) for q,t in ((-1,-1),(-1,1),(1,1),(1,-1))])
    def wire(c,u,h,v,t,y,z,w):
        s.reed(c,point(u,h,v),point(t,y,z),w,4 if low else 6)
    def net(x,z):
        # White top tape with a shallow dip, side bands and a dark
        # woven body. Each portable foot sits on the finished court.
        n=8 if low else 24
        def height(t):return .994+.053*(t/3.324)**2
        def at(t,h):return point(x,h,z+t)
        for j in range(n):
            a,b=6.648*(j/n-.5),6.648*((j+1)/n-.5)
            for low_y,top_y,col in ((-.051,0,'e6e3d8'),(-.069,-.051,'344341')):
                quad(s,col,[at(a,height(a)+low_y),at(b,height(b)+low_y),
                            at(b,height(b)+top_y),at(a,height(a)+top_y)],1.,True)
            for m in range(5 if not low else 3):
                t=a+(b-a)*(m+.5)/(5 if not low else 3)
                d=.004 if not low else .008
                quad(s,'323e3c',[at(t-d,.173),at(t+d,.173),
                      at(t+d,height(t)-.047),at(t-d,height(t)-.047)],1.,True)
        for m in range(13 if not low else 6):
            h=.174+m*(.062 if not low else .143)
            quad(s,'323d3c',[at(-3.324,h-.004),at(3.324,h-.004),at(3.324,h+.004),
                             at(-3.324,h+.004)],1.,True)
        for q in (-1,1):
            v=z+q*3.324
            wire('d7d8ce',x,.179,v,x,1.076,v,.027)
            wire('39433f',x-.316,.173,v,x+.316,.173,v,.029)
            s.disk('bcbab2',*point(x,1.073,v),.034,.044,n=7)
            if low:continue
            for a in (-1,1):
                wire('343937',x+.254*a,.172,v-.026,x+.254*a,.172,v+.026,.041)
                wire('535955',x,.351,v,x+.207*a,.176,v,.014)
    for x,z in centres():
        # Keep the adjacent light-blue service boxes distinct from
        # the red-orange short strip on either side of every net.
        area('779bac',x,z,12.833,6.168,.132)
        area('c9785c',x,z,4.279,6.127,.134)
        for q in (-1,1):
            area('e5e6df',x,z+3.059*q,12.869,.047,.137)
            area('ebeee6',x+6.392*q,z,.048,6.106,.137)
            area('e9eae4',x+2.141*q,z,.047,6.068,.137)
            area('e0e3df',x+4.267*q,z,4.191,.042,.137)
        net(x,z)
    # Rails at the base and halfway up. Leave the
    # sliding gates and both of the centre-line access paths open.
    for q in (-1,1):
        for k in (-1,1):
            wire('214837',1.316*k,.142,q*18.53,1.316*k,3.2,q*18.53,.037)
        for y in (.205,1.483):
            wire('244c42',13.78*q,y,-18.51,13.78*q,y,18.51,.023)
            for k in (-1,1):wire('244c42',1.319*k,y,18.53*q,13.78*k,y,18.53*q,.024)


# 5127 shows the trunks at the edge of the bare soil, on the fence side
# of the stone path. 040 and 045 show breaks through the clipped screen.
# The points are estimates, not surveyed species or trunk positions.
WEST=(-15.41,-9.24,-2.59,4.073,10.597,16.426)
EAST=(-15.96,-9.56,-3.324,3.309,10.189,16.656)
BORDER=(-17.5,-10.41,-3.12,3.49,10.06,16.43)
ROWS=((-15.684,WEST),(15.744,EAST),(-22.122,BORDER))
SCREEN=('343d24','535934','666334','39402a','595d2b','71743e')


def surfaces(lawn,street,uv):
    def zone(a,b,c,d,grass):
        pts=[uv(*world(x,z)) for x,z in ((a,b),(a,d),(c,d),(c,b))]
        lawn.polygon(pts,grass)
        street.polygon(pts,0)
    # The aerial contains a previous roof, shadows and patches of exposed
    # paving. Draw a continuous strip of turf behind the four stone walks.
    zone(-24.04,-28.19,25.893,35.917,255)
    # Stop the shadows of the old enclosure printing through the turf
    # between the observatory, the south turn and the library path.
    for coords in (((-265.,101.),(-242.,101.),(-242.,157.5),(-252.,160.)),
                   ((-288.,156.4),(-251.,155.7),(-250.,164.1),(-286.,174.))):
        lawn.polygon([uv(*p) for p in coords],255)
        street.polygon([uv(*p) for p in coords],0)
    zone(-14.31,-18.96,14.31,18.96,0)
    for sign in (-1,1):
        zone(17.28*sign,-21.54,19.844*sign,21.54,0)
        zone(-24.,20.69*sign,19.861,22.481*sign,0)
        zone(-1.18,18.91*sign,1.18,20.786*sign,0)


def verge_grid(patch,a,b):
    u,v=abs(a),abs(b)
    # Both end walks lead to flush aprons on the road. Do not close
    # the two gates or leave collision discs at retired planting sites.
    patch[(u>14.51)&(u<23.983)&(v<22.76)]=1
    patch[(a> -24.67)&(a<20.)&(v>20.51)&(v<22.63)]=1
    patch[(a> -23.84)&(a< -20.317)&(v<19.98)]=0
    patch[(a>20.412)&(a<22.671)&(v<19.88)]=0
    for x,row in ROWS:
        for i,z in enumerate(row):
            r=1.025 if x<0 and i in (0,3) else .634
            patch[(a-x)**2+(b-z)**2<r*r]=0


def at(u,h,v):
    x,z=world(u,v)
    return x,h,z


def slab(s,c,a,b,u,v,h,k=None):
    y=h if k is None else k
    # h and k are the two end heights, in the v direction.
    p=[at(a,h,b),at(a,y,v),at(u,y,v),at(u,h,b)]
    quad(s,c,p if (u-a)*(v-b)>0 else p[::-1])


def curb(s,c,a,b,u,v,h):
    p=[at(a,h,b),at(a,h,v),at(u,h,v),at(u,h,b)]
    if (u-a)*(v-b)<0:p.reverse()
    quad(s,c,p)
    for i in range(4):
        x,_,z=p[i];xx,_,zz=p[i-1]
        quad(s,c,[p[i],p[i-1],(xx,-.018,zz),(x,-.018,z)],.7,True)


def paths(s):
    for q in (-1,1):
        slab(s,'b8b3a4',17.132*q,-20.55,19.994*q,20.55,.05)
        slab(s,'bab7a9',-19.994,20.55*q,19.994,22.621*q,.05)
        slab(s,'b1ad9f',-1.322,18.989*q,1.322,20.55*q,.124,.05)
        # IMG 045. Short flush drop at the two breaks in the screen.
        lane=[at(u,h,v*q) for u,h,v in ((-24.61,.003,20.55),(-24.61,.003,22.621),
                                          (-19.994,.05,22.621),(-19.994,.05,20.55))]
        quad(s,'b5b1a4',lane if q>0 else lane[::-1])
        for i in range(38):
            a=-19.+i
            curb(s,'78766d',14.315*q,a+.004,14.475*q,a+.996,.151)
        for i in range(41):
            a=-20.55+i*41.1/41.
            for x in (17.077,19.932):
                curb(s,'9c9a8d',x*q,a+.006,(x+.112)*q,a+.996,.064)
        for k in (-1,1):
            curb(s,'827f73',1.324*k,18.98*q,14.326*k,19.071*q,.139)
    # 8.6 s, two short returns at the foot of the mesh.
    for z in (-3.954,-3.412):
        curb(s,'777872',-15.226,z,-14.473,z+.176,.176)


def sides(S,put,flat):
    from clearance67 import discard_sites
    def renew(x,z):
        u,v=court(x,z)
        return -24.006<u<22.781 and abs(v)<22.761
    discard_sites(flat,renew)
    for j,(x,row) in enumerate(ROWS):
        for i,z in enumerate(row):
            base='fwLime' if j==0 and i in (0,3) else 'fw50Wash'
            add_tree(flat,4 if (i+2*j)%3==0 else 3,*world(x,z),
                     (1.145,1.089,1.125)[j]+.107*sin(i*2.537+j),i*2.39-.642*j,base)
    s=S()
    paths(s)
    put('fw69CourtWalk',s,X,Z,43)
    # Filter the diamond weave in screen space. Six independent panels
    # leave both full-height entrances open, without stretched wire ends.
    for axis in ('U','V'):
        s=S()
        for q in (-1,1):
            if axis=='V':
                quad(s,'204936',[at(13.78*q,h,v) for h,v in
                     ((.215,-18.53),(.215,18.53),(3.166,18.53),(3.166,-18.53))])
            else:
                for k in (-1,1):
                    quad(s,'204936',[at(u*k,h,18.53*q) for u,h in
                         ((1.316,.21),(13.78,.21),(13.78,3.162),(1.316,3.162))])
        put('fw69CourtMesh'+axis,s,X,Z,43)
    # Photo 044 looking along the drive. The break aligns with the short
    # crossing, not the middle of the fence. Keep the net visible from 5130.
    for q,lo,hi,x,w,h in ((-1,-19.97,19.94,-22.126,3.36,.56),
                          (1,-19.87,19.86,21.575,2.114,.536)):
        for low in (False,True):
            s=S()
            hedge(s,world(x,lo),world(x,hi),w,h,5127+q,SCREEN,low=low)
            put(('far' if low else '')+'fw69CourtGreen'+str(q),s,*world(x,0),51)
    s=S()
    rng=Random(5127)
    for q in (-1,1):
        slab(s,'76614a',14.459*q,-18.993,17.116*q,18.993,.017)
        for i in range(780):
            # Broken litter, kept on the soil side of both kerbs.
            u=q*rng.uniform(14.583,17.016);v=rng.uniform(-18.86,18.86)
            s.leaf(rng.choice(('967c52','9b784a','634c31','c2a47d','af8c5d')),
                   at(u,.021,v),rng.uniform(0,2*pi),rng.uniform(.035,.103),
                   .009,rng.uniform(.015,.046),.005)
    put('fw69CourtSoil',s,X,Z,52)
    s=S()
    for q in (-1,1):slab(s,'79654d',14.459*q,-18.993,17.116*q,18.993,.017)
    put('farfw69CourtSoil',s,X,Z,52)
