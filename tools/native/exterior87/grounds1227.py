"""Ground control from the ring, IB, west approach and CCT flights."""
from math import cos, sin, pi, tau
from random import Random

# IB 00:43. Two staggered rows of square tree wells. Leave the stair axis
# (z=133.75) and the longitudinal drainage and ramp approaches clear.
WELLS=((-215.1,119.12),(-215.1,125.7),(-215.1,138.8),(-215.1,145.38))
ROUND=(-149.18,202.78,2.75)


def trees(plant):
    from aprons import grade
    for i,(x,z) in enumerate(WELLS):
        for name in ('canopy3','fwLime'):
            plant(name,x,z,(1.03,.89,.96,1.07)[i],angle=1.29*i,y=round(grade(x,z),4))


def approach(f):
    from aprons import grade
    from mesh83 import face,tint
    for x,z in WELLS:
        for inner,outer,y,c in ((.0,.82,.024,'52603e'),(.82,.915,.038,'9b9c94')):
            for j in range(4):
                def pt(i,k):
                    a=x+(1 if i%4 in (1,2) else -1)*k
                    b=z+(1 if i%4 in (0,1) else -1)*k
                    return a,grade(a,b)+y,b
                face([pt(j,outer),pt(j+1,outer),pt(j+1,inner),pt(j,inner)],tint(c,.97+.015*j),'M')
    # A separate low burgundy hedge on the centreline, visible on both
    # sides of the turn in ring 02:33.5 and in west-to-south 00:33.
    x,z,r=ROUND
    def ring(i,h,k):
        a=tau*i/32
        detail=0 if h<.21 else .016*sin(9*a)+.021*cos(14*a)
        return (x+(r*k+detail)*cos(a),h+detail,z+(r*k+detail)*sin(a))
    levels=[(.004,1),(.144,1),(.164,.94),(.23,.91),(.91,.89),(1.13,.78),
            (1.19,.44),(1.215,0)]
    for j,((h,a),(k,b)) in enumerate(zip(levels,levels[1:])):
        c=('7e8077','bab8ab','4c5432','53613a','512831','452731','502832')[j]
        for i in range(32):
            face([ring(i,h,a),ring(i,k,b),ring(i+1,k,b) if b else ring(i+1,h,a),ring(i+1,h,a)],
                 tint(c,1+.051*sin(12*i+3*j)),'L',3 if j>2 else 0)


def lots(f):
    from aprons import ISLANDS,WEST
    from flight import PARK_SPANS
    from mesh83 import Frame,face,tint
    g=Frame(WEST,(1.,6.),'M')
    # Ring 01:54–02:01. Low planting, rounded head kerbs and two aisles.
    # Keep cut-throughs between trunks walkable. There are no new walls.
    rng=Random(2147)
    for n,(a,b) in enumerate(ISLANDS):
        mid=(a+b)*.5
        for sign in (-1,1):
            for j in range(9):
                z=24.27+1.042*j
                x=mid+sign*((b-a)*.5-.453)
                g.box(x,.027,z,.45,.17+rng.random()*.063,1.014,'485538',
                      tint('758049',.84+.23*rng.random()),layer='M')
            for end in (-1,1):
                x=mid+sign*((b-a)/2-.855)
                z=28.456+end*4.027
                for j in range(5):
                    def corner(k,r):
                        ang=pi*k/10
                        return g.p(x+sign*r*cos(ang),.161,z+end*r*sin(ang))
                    vs=[corner(j,.716),corner(j+1,.716),corner(j+1,.841),corner(j,.841)]
                    face(vs if sign*end>0 else vs[::-1],'c4c4b6','M')
    # Ring 01:15. Short T ends on the two rows, not a continuous stripe
    # across the entry spur between the two existing green islands.
    for i in range(14):
        x=-277.25+2.574*i
        f.rect(x,-170.77,.45,.124,.092,'e4e0d5','M')
        if not -267<x<-255 and x<-250.4:
            f.rect(x,-164.413,.445,.118,.091,'e1e0d7','M')
    for i in range(13):
        x=-277.25+2.574*(i+.5)
        for delta in (-.645,.645):
            f.box(x+delta,.081,-175.371,.463,.08,.14,'393e3e','5d605e',layer='F')


def reflecting_court(f):
    from flight import BASIN,EAST_BASIN
    # CCT&SC 00:09.50–00:13. Irregular reflection in the footage is
    # transient. Model only the rim and the repeated flush circular fittings.
    for a,b,c,d in (BASIN,EAST_BASIN):
        count=round((c-a)/1.996)
        rows=3 if d-b>6 else 2
        for j in range(count):
            x=a+(j+.5)*(c-a)/count
            for k in range(rows):
                z=b+(k+.5)*(d-b)/rows
                f.circle(x,.068,z,.184,'465553',True,8)
                f.circle(x,.074,z,.105,'293e40',True,8)
            for z in (b+.083,d-.083):
                f.rect(x,z,(c-a)/count-.018,.104,.094,'565e60','M')
        for x in (a+.069,c-.069):
            f.rect(x,(b+d)/2,.088,d-b-.284,.096,'525e61','M')


def build():
    from mesh83 import Frame
    f=Frame((0,0),layer='M')
    approach(f)
    lots(f)
    reflecting_court(f)
