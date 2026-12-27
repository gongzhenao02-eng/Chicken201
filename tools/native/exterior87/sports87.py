"""Outdoor sports. F266–320 from above the hedge and F93 from the west.

The dark courts have red basketball keys and six low portable nets.
Do not put towers or hoop stands inside the painted playing surface.
"""
from flight import NET_HALF,NET_STEP,COURT_OFFSET,COURT_MASTS
from math import pi, sin, cos, acos
from mesh83 import Frame, face, tint

WHITE='f5f1e6'
# Ring 02:04, west approach 00:16. Neutral values between the two
# exposures, with the original fine white secondary lines retained.
PANEL='84aaca'
DECK='464953'
KEY='c4675c'
STEEL='324b59'
CHALK='e5ebea'
FLOOR=.161
PAINT=.174
# Face the two keys across the court, perpendicular to the tree-lined
# road at left in F266. The perimeter and lamp sockets do not rotate.
SIDELINE=6.69
BASE=11.47
PIVOT=(-276.045,128.975)


def arc(f,x,z,r,start,stop,n,w=.083,y=PAINT,col=WHITE,layer='M'):
    """Adjacent segments share the two radial end points and face up."""
    def pair(angle):
        return [f.p(x+q*cos(angle),y,z+q*sin(angle)) for q in (r-w/2,r+w/2)]
    a,b=pair(start)
    for i in range(1,n+1):
        c,d=pair(start+(stop-start)*i/n)
        face([a,c,d,b],col,layer)
        a,b=c,d


def portable(f):
    # White tape, small centre dip, graphite weave and two weighted feet.
    h=FLOOR+.966
    def top(z):
        return h-.061*(1.-(z/NET_HALF)**2)
    for j in range(8):
        a=NET_HALF*(j/4-1)
        b=a+NET_HALF/4
        for side in (-1,1):
            face([f.p(.011*side,top(v)-q,v) for v,q in
                  ((a,0),(a,.066),(b,.066),(b,0))],WHITE,'M')
        for k in range(10):
            z=a+(k+.5)*(b-a)/10
            face([f.p(.0,y,v) for v,y in
                  ((z-.006,FLOOR+.087),(z+.006,FLOOR+.087),
                   (z+.006,top(z)-.06),(z-.006,top(z)-.06))],'323d3c','F')
    for j in range(11):
        y=.249+j*.071
        face([f.p(0,y+offset,z*NET_HALF) for z,offset in
              ((-1,0),(1,0),(1,.009),(-1,.009))],'323e3e','F')
    for z in (-NET_HALF,NET_HALF):
        f.post(0,z,FLOOR,.984,.043,WHITE,6,layer='M')
        f.box(0,FLOOR,z,.576,.075,.078,'35433d','485354',layer='M')
        f.post(0,z,h,.044,.053,WHITE,7,layer='F')
        for x in (-.224,.224):
            f.beam((x,FLOOR+.068,z),(0,FLOOR+.279,z),.025,'485452',layer='F')
            f.box(x,FLOOR,z,.122,.087,.122,'232a2c',layer='F')


def court(f):
    # Partition the substrate: no two differently coloured panels are coplanar
    # in the same footprint. The main paint survives medium zoom.
    def panel(x1,x2,z1,z2,col):
        f.rect((x1+x2)/2,(z1+z2)/2,x2-x1,z2-z1,FLOOR,col,'L')
    for x1,x2,col in [(-7.16,-4.28,PANEL),(-4.28,4.28,DECK),(4.28,7.16,PANEL)]:
        panel(x1,x2,-6.04,6.04,col)
    for sign in (-1,1):
        side=f.sub(turn=0 if sign>0 else pi)
        def end(x1,x2,z1,z2,col):
            side.rect((x1+x2)/2,(z1+z2)/2,x2-x1,z2-z1,FLOOR,col,'L')
        end(-7.16,-2.105,6.04,12.21,PANEL)
        end(2.105,7.16,6.04,12.21,PANEL)
        end(-2.105,2.105,6.04,BASE,KEY)
        end(-2.105,2.105,BASE,12.21,PANEL)
        side.rect(0,BASE,2*SIDELINE+.092,.092,PAINT,WHITE,'L')
        side.rect(SIDELINE,0,.092,2*BASE-.092,PAINT,WHITE,'L')
        side.rect(0,6.04,4.21,.078,PAINT,WHITE)
        arc(side,0,6.04,1.588,pi,2*pi,18)
        for j in range(8):
            arc(side,0,6.04,1.588,j*pi/8,(j+.54)*pi/8,2,.06,col='f4e4ce',layer='F')
        arc(side,0,BASE-1.575,1.2,pi,2*pi,16,.068)
        # The legacy fence is narrower than a regulation pair. Compress both
        # wing lines equally and retain tangency with the three-point line.
        r=6.22
        angle=acos(6.055/r)
        arc(side,0,BASE-1.575,r,pi+angle,2*pi-angle,38,.084,layer='L')
        top=BASE-1.575-r*sin(angle)
        for dx in (-1,1):
            side.rect(dx*6.055,(BASE+top)/2,.084,BASE-top,PAINT,WHITE,'L')
            side.rect(dx*2.105,(6.04+BASE)/2,.079,BASE-6.04,PAINT,WHITE)
            for gap in (1.86,2.91,3.92,4.86):
                side.rect(dx*2.216,BASE-gap,.151,.058,PAINT,WHITE,'F')
    f.rect(0,0,2*SIDELINE-.092,.086,PAINT,WHITE,'L')
    arc(f,0,0,1.63,0,2*pi,40,.091,layer='L')
    # Pale cross-court lines below the brighter basketball markings.
    for z in (-NET_STEP,0,NET_STEP):
        portable(f.sub(0,z))
        for side in (-1,1):
            f.rect(side*5.952,z,.057,6.113,.17,'efe8dc','M')
            f.rect(side*2.04,z,.058,6.113,.17,'d5d2c7','M')
            f.rect(0,z+side*3.058,11.92,.057,.17,'efe8dc','M')
            f.rect(side*4.,z,3.88,.034,.168,'e8e5d9')


def double_court():
    # Inverse of the local map of the raked perimeter in surface.mjs, kind 43.
    def p(x,z):
        return PIVOT[0]+.9845*x+.2018*z,.149,PIVOT[1]-.174*x+.9794*z
    face([p(-13.59,-18.25),p(-13.59,18.25),p(13.59,18.25),p(13.59,-18.25)],'49434a','L')
    f=Frame(PIVOT,(.9794,-.2018))
    for side in (-1,1):
        court(f.sub(0,side*COURT_OFFSET,pi/2))
    # Flush thresholds, drainage bands and a thin apron strip at each end.
    for sign in (-1,1):
        end=f.sub(turn=pi if sign>0 else 0)
        end.rect(0,17.71,25.33,.16,.159,'292f33')
        end.rect(0,17.802,25.33,.028,.16,'8e9998')
        for j in range(38):
            end.rect((j-18.5)*.66,17.71,.526,.064,.168,'505b5f','F')
        tip=[end.p(x,.176,z) for x,z in ((-.542,16.817),(.527,16.817),(0,16.029))]
        face([*tip,tip[-1]],CHALK,'M')
    # The retained double head is flanked by a third box and an angled
    # yoke. Align to the two foot and head pairs registered in F294.
    dx,dz,h=COURT_MASTS
    for x in (-dx,dx):
        for z in (-dz,dz):
            m=f.sub(x,z,0 if z<0 else pi,layer='L')
            m.box(0,h-.042,0,1.773,.069,.059,'6c787b')
            for t in (-.721,0,.721):
                m.box(t,h-.335,.143,.377,.322,.293,'adb8b8','d6d9d3',True)
                m.box(t,h-.296,.302,.341,.238,.04,'e0dfd6')
                m.beam((t,h+.047,.006),(t,h-.167,.151),.036,STEEL,layer='M')
            m.post(0,0,.041,.371,.153,'778483',8,layer='M')
            m.box(0,2.746,.114,.148,.546,.104,'848e8d',layer='M')
            m.box(0,2.822,.182,.111,.28,.04,'d1cdbd',layer='F')


def practice_goal(x,z,heading):
    """Low freestanding training frame between the existing five-metre goals."""
    f=Frame((x,z),heading)
    pipe='f0eee1'
    for x in (-.838,.838):
        f.post(x,0,.015,1.116,.032,pipe,8)
        f.beam((x,1.11,0),(x,1.11,.348),.048,pipe)
        f.beam((x,1.11,.348),(x,.05,.767),.046,pipe)
        f.beam((x,.05,.767),(x,.05,0),.045,pipe)
    for y,z in [(1.112,0),(1.11,.348),(.05,.767)]:
        f.beam((-.838,y,z),(.838,y,z),.058,pipe)
    for i in range(-5,6):
        f.beam((i*.139,1.11,.348),(i*.139,.05,.767),.009,'dddcc7',layer='F')
    for i in range(1,8):
        f.beam((-.838,1.11-i*.1325,.348+i*.0524),(.838,1.11-i*.1325,.348+i*.0524),.009,'d5d6c6',layer='F')


def training():
    from flight import PRACTICE
    for x,z,axis in PRACTICE:
        practice_goal(x,z,axis)
    # Reinforce the four white goal silhouettes at medium distance. Existing
    # detailed netting (fwFine44Nets) only renders in its near band.
    for x,z,side in [(282.73,-167.018,1),(282.478,-112.411,1),
                     (348.996,-167.141,-1),(349.248,-112.803,-1)]:
        f=Frame((x,z),(0,side))
        for s in (-1,1):
            # The tubing and feet are thinner than the goal line.
            # F151/201 show the full cage. F1274/1294 separate the
            # white uprights from the much darker inclined stays.
            f.post(s*2.809,0,.016,1.891,.028,'d4d4c9',8)
            f.post(s*2.809,0,.01,.087,.038,'85857f',8,layer='F')
            f.beam((s*2.809,1.884,0),(s*2.809,1.884,.803),.04,'cecebf')
            f.beam((s*2.809,1.884,.803),(s*2.809,.041,1.548),.039,'c5c4b5')
            f.beam((s*2.809,.041,0),(s*2.809,.041,1.548),.044,'cbccbf')
        for y,z,w in [(1.882,0,.054),(.041,1.548,.046)]:
            f.beam((-2.809,y,z),(2.809,y,z),w,'d1d4c6')


def build():
    double_court()
    training()
