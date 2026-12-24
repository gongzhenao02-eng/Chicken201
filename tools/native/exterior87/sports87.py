"""Kunshan outdoor sports. F423–580 looking east, F699–819 looking across the paired courts.

Distances are metres. The old six-court finish is below y=.138. Its fence, socketed
floodlights, walkway and navigation point stay put. Low nets are filtered before upload.
"""
from math import pi, sin, cos, acos
from mesh83 import Frame, face, tint

WHITE='f5f1e6'
PANEL='b2bbca'
DECK='594f53'
KEY='ed6447'
STEEL='324b59'
CHALK='e5ebea'
FLOOR=.161
PAINT=.174
SIDELINE=5.67
BASE=13.64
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


def hoop(f):
    """Frame looks out of the court along +z. Ring is at regulation height."""
    f=f.sub(0,BASE,layer='M')
    h=FLOOR+3.05
    # Weight and tilted cantilever, with padding on the player side.
    f.box(0,FLOOR,.98,1.12,.26,1.43,'31434d','57676d')
    f.box(0,FLOOR+.26,1.16,.93,.24,.78,'253c47','53696e')
    f.box(0,FLOOR+.26,.48,.41,1.57,.38,'254672','2b5986')
    f.beam((0,FLOOR+.43,.66),(0,h+.04,.45),.19,STEEL)
    f.beam((0,h-.14,.47),(0,h+.28,-1.09),.16,STEEL)
    for side in (-1,1):
        f.beam((side*.35,FLOOR+.45,1.41),(0,h-.78,.47),.065,'637986')
        f.beam((0,h-.01,.4),(side*.61,h+.51,-1.08),.054,'819699')
        f.box(side*.44,FLOOR+.026,.28,.13,.125,.17,'17272b',layer='F')
    # Thin surround, desaturated panel and marked target rectangle.
    f.box(0,h-.16,-1.13,1.81,1.08,.073,'455e66','7199a3',base=True)
    f.box(0,h-.098,-1.178,1.68,.957,.027,'afc9d2','d8ecef')
    for x in (-.305,.305):
        f.box(x,h+.035,-1.199,.047,.468,.019,WHITE)
    for y in (.035,.489):
        f.box(0,h+y,-1.199,.565,.043,.019,WHITE)
    f.box(0,h-.057,-1.276,.148,.11,.177,'bb4b32',base=True)
    arc(f,0,-1.575,.236,0,2*pi,20,.037,h,'eb5a2b')
    # Vertical hoop wall also reads edge-on; the hanging net is near-only.
    def pt(a,y,r):return (r*cos(a),y,-1.575+r*sin(a))
    for i in range(20):
        a=i*pi/10
        b=a+pi/10
        face([f.p(*pt(a,h,.254)),f.p(*pt(b,h,.254)),
              f.p(*pt(b,h-.033,.254)),f.p(*pt(a,h-.033,.254))],'c64521','M')
    for i in range(10):
        a=i*pi/5
        for sign in (-1,1):
            f.beam(pt(a,h-.022,.223),pt(a+sign*.628,h-.405,.145),.011,CHALK,layer='F')


def court(f):
    # Partition the substrate: no two differently coloured panels are coplanar
    # in the same footprint. The main paint survives medium zoom.
    def panel(x1,x2,z1,z2,col):
        f.rect((x1+x2)/2,(z1+z2)/2,x2-x1,z2-z1,FLOOR,col,'L')
    for x1,x2,col in [(-6.21,-4.28,PANEL),(-4.28,4.28,DECK),(4.28,6.21,PANEL)]:
        panel(x1,x2,-8.12,8.12,col)
    for sign in (-1,1):
        side=f.sub(turn=0 if sign>0 else pi)
        def end(x1,x2,z1,z2,col):
            side.rect((x1+x2)/2,(z1+z2)/2,x2-x1,z2-z1,FLOOR,col,'L')
        end(-6.21,-2.105,8.12,14.44,PANEL)
        end(2.105,6.21,8.12,14.44,PANEL)
        end(-2.105,2.105,8.12,BASE,KEY)
        end(-2.105,2.105,BASE,14.44,PANEL)
        side.rect(0,BASE,2*SIDELINE+.092,.092,PAINT,WHITE,'L')
        side.rect(SIDELINE,0,.092,2*BASE-.092,PAINT,WHITE,'L')
        side.rect(0,8.12,4.21,.078,PAINT,WHITE)
        arc(side,0,8.12,1.588,pi,2*pi,18)
        for j in range(8):
            arc(side,0,8.12,1.588,j*pi/8,(j+.54)*pi/8,2,.06,col='f4e4ce',layer='F')
        arc(side,0,BASE-1.575,1.2,pi,2*pi,16,.068)
        # The legacy fence is narrower than a regulation pair. Compress both
        # wing lines equally and retain tangency with the three-point line.
        r=5.37
        angle=acos(5.21/r)
        arc(side,0,BASE-1.575,r,pi+angle,2*pi-angle,38,.084,layer='L')
        top=BASE-1.575-r*sin(angle)
        for dx in (-1,1):
            side.rect(dx*5.21,(BASE+top)/2,.084,BASE-top,PAINT,WHITE,'L')
            side.rect(dx*2.105,(8.12+BASE)/2,.079,BASE-8.12,PAINT,WHITE)
            for gap in (1.86,2.91,3.92,4.86):
                side.rect(dx*2.216,BASE-gap,.151,.058,PAINT,WHITE,'F')
        hoop(side)
    f.rect(0,0,2*SIDELINE-.092,.086,PAINT,WHITE,'L')
    arc(f,0,0,1.63,0,2*pi,40,.091,layer='L')
    # Pale cross-court lines below the brighter basketball markings.
    for z in (-10.492,0,10.492):
        for side in (-1,1):
            f.rect(side*5.952,z,.038,6.11,.168,'efe8dc')
            f.rect(side*2.04,z,.038,6.11,.168,'d5d2c7')
            f.rect(0,z+side*3.058,11.92,.038,.168,'efe8dc')
            f.rect(side*4.,z,3.88,.034,.168,'e8e5d9')


def double_court():
    # Inverse of the local map of the raked perimeter in surface.mjs, kind 43.
    def p(x,z):
        return PIVOT[0]+.9845*x+.2018*z,.149,PIVOT[1]-.174*x+.9794*z
    face([p(-13.59,-18.25),p(-13.59,18.25),p(13.59,18.25),p(13.59,-18.25)],'49434a','L')
    f=Frame(PIVOT,(.9794,-.2018))
    for side in (-1,1):
        court(f.sub(side*6.738,0))
    # Flush thresholds, drainage bands and a thin apron strip at each end.
    for sign in (-1,1):
        end=f.sub(turn=pi if sign>0 else 0)
        end.rect(0,17.71,25.33,.16,.159,'292f33')
        end.rect(0,17.802,25.33,.028,.16,'8e9998')
        for j in range(38):
            end.rect((j-18.5)*.66,17.71,.526,.064,.168,'505b5f','F')
        end.rect(0,15.02,.84,.12,.158,'d7d2bb')
    # Existing tall lamps have two heads. Add cradles, connector and lens
    # divisions at the four measured positions without duplicating a mast.
    for x,z in [(-10.141,17.023),(-15.07,-10.895),(10.141,-17.023),(15.062,10.846)]:
        post=Frame((PIVOT[0]+x,PIVOT[1]+z),layer='F')
        post.box(0,8.837,0,.056,.05,1.23,'41565e')
        for dz in (-.444,.444):
            post.beam((0,8.87,dz),(0,8.799,dz),.064,STEEL)
        post.box(0,8.735,0,.05,.118,.052,'61747b')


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
    practice_goal(282.643,-129.27,(0,1))
    practice_goal(349.219,-149.82,(0,-1))
    # Reinforce the four white goal silhouettes at medium distance. Existing
    # detailed netting (fwFine44Nets) only renders in its near band.
    for x,z,side in [(282.73,-167.018,1),(282.478,-112.411,1),
                     (348.996,-167.141,-1),(349.248,-112.803,-1)]:
        f=Frame((x,z),(0,side))
        for s in (-1,1):
            f.post(s*2.809,0,.01,1.89,.041,CHALK,6)
            f.beam((s*2.809,1.884,0),(s*2.809,1.884,.803),.056,CHALK)
            f.beam((s*2.809,1.884,.803),(s*2.809,.041,1.579),.058,CHALK)
            f.beam((s*2.809,.041,0),(s*2.809,.041,1.579),.055,CHALK)
        for y,z in [(1.882,0),(.041,1.579)]:
            f.beam((-2.809,y,z),(2.809,y,z),.079,CHALK)


def build():
    double_court()
    training()
