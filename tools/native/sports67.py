"""Audit 0113–0375. Visible exterior sections only."""
from math import sin,cos,pi
from survey_parts52 import hedge
from detail67 import (Plane,box,quad,tile,curtain,rail,panel,paving,blades,
                      racks,leaf_door,bins,shades,STONE,WHITE,DARK,STEEL,GLASS)
from wayfinding67 import text,arrow

def stands(S,put):
    # IMG_3619. Follow the measured polygon of North track pavilion. The
    # exposed short return stops before the separate side stair at -197.92.
    s=S()
    outline=[(352.525,-222.077),(352.525,-213.766),(359.784,-213.766),
             (362.519,-211.347),(362.519,-204.404),(369.778,-204.404),
             (369.778,-215.292),(361.888,-222.077)]
    for (x,z),(u,v) in zip(outline,outline[1:]+outline[:1]):
        length=((x-u)**2+(z-v)**2)**.5
        a=Plane(s,(x+u)/2,(v+z)/2,z-v,u-x)
        a(0,2.00,.037,length+.067,4.0,.063,'383739')
        count=round(length/1.47)
        for j in range(count):
            w=length/count
            for y,h in ((1.249,2.476),(3.232,1.453)):
                a((j+.5)*w-length/2,y,.078,w-.014,h,.032,('626163','605f62','635f61')[j%3])
        a(0,4.019,.045,length+.18,.074,.148,'484749')
    tile(s,'535153',366.064,4.058,-209.665,7.399,10.62)
    # Low beds with a square return. Do not add trees where the ground
    # contact is occluded in the single photograph.
    foliage=('374027','596626','8c872e','364227','64773b','957749')
    for j,(x,z,nx,nz,w) in enumerate(((366.17,-204.31,0,1,7.47),
                                    (362.4,-207.90,-1,0,7.12),
                                    (356.61,-213.64,0,1,6.64))):
        a=Plane(s,x,z,nx,nz)
        a(0,.104,.432,w,.141,.914,'514337')
        a(0,.131,.92,w,.257,.142,'aba699')
        a(0,.262,.92,w+.035,.044,.184,'cfcbc1')
        for q in (-1,1):
            a(q*w/2,.138,.425,.118,.271,1.069,'bdb7ac')
        hedge(s,a.p(-w*.5+.14,0,.458)[::2],a.p(w*.5-.14,0,.458)[::2],.71,.499,3619+j,foliage)
    # Keep drain perforations and the cover outside the chamfered hedge.
    for (x,z),(u,v) in [((348.97,-209.41),(352.13,-209.41)),((352.13,-209.41),(354.05,-211.54))]:
        a=Plane(s,(x+u)*.5,(z+v)*.5,z-v,u-x)
        l=((x-u)**2+(z-v)**2)**.5
        for i in range(10):a(l*((i+.5)/10-.5),.048,0,.144,.011,.025,'2e2623')
    box(s,'843f36',352.124,.04,-209.425,.412,.025,.386)
    box(s,'472a26',352.124,.056,-209.425,.168,.009,.027)
    put('fw67NorthEdge',s,359.6,-211.4,38)

def tennis(S,put):
    from trackside69 import COURT_NORTH,COURT_SOUTH,TENNIS
    # 3623 and 3760–64. The dark green windscreen wraps the northern
    # court. Keep the south gate on its original asymmetric opening.
    for suffix,length,panels in (('North',14.58,5),('East',35.4,11)):
        s=S();mesh=S()
        def at(t,y,off):
            if suffix=='North':return 250.472+t,y,-221.758-off
            return 265.007+off,y,-221.803+t
        for a in range(panels):
            for sheet,key,lo,hi,count in ((s,'1e473c',.124,1.792,9),(mesh,'365f47',.166,3.148,1)):
                def panel(j,h):
                    q=j/count
                    offset=.057+.025*sin(5.1*j+a*.94)*sin(pi*q) if sheet is s else .0
                    return at((a+q)*length/panels,h-.039*sin(pi*q),offset)
                for j in range(count):
                    quad(sheet,key,[panel(j,lo),panel(j+1,lo),panel(j+1,hi),panel(j,hi)])
        x,_,z=at(length*.5,0.,0.)
        put('fw67Wire'+suffix,mesh,x,z)
        put('fw67Scrim'+suffix,s,x,z)
    trim=S()
    step=(COURT_SOUTH-COURT_NORTH)/10
    for j in range(2):
        z=COURT_SOUTH-(j*5+2.5)*step
        scrim=S();wire=S()
        a=Plane(wire,TENNIS,z,1,0)
        def cell(t,b,h,d):
            return [(x,y,z0) for x,y,z0 in (a.p(t,.17,d),a.p(b,.17,d),a.p(b,h,d),a.p(t,h,d))]
        for i in range(5):
            u=step*(i-2.5)
            quad(wire,'367358',cell(u,u+step,4.128,0),both=True)
            for n in range(14):
                def at(v,y):
                    q=v/14
                    edge=(1-abs(2*q-1))
                    sag=.042*edge*sin(1.7*v+j)*max(0,1-y*.48)
                    fold=.076*sin(v*1.97+y*1.58)*(1-edge)**2
                    return a.p(u+q*step,y+sag,.091+fold)
                quad(scrim,'295749',[at(n,.19),at(n+1,.19),at(n+1,2.073),at(n,2.073)],both=True)
            for h in (.21,1.997):
                for n in range(8):
                    def around(t):return (u+.096*cos(t),h,.096*sin(t))
                    a.line('9da880',around(n*pi/4),around((n+1)*pi/4),.012,5)
                a.line('9da880',(u,h,.096),(u+.136,h,.094),.012,5)
        from arena80 import windbreak
        windbreak(trim,z,step)
        put('fw67Wire'+str(j),wire,a.x,z)
        put('fw67Scrim'+str(j),scrim,a.x,z)
    for j in range(3):
        length=8. if j==0 else 20.
        z=-82 if j==0 else -76-20*j
        s=S();a=Plane(s,269.,z,1,0)
        paving(a,0,0.,length,2.704,.054,1.25,.677,False,'a9a9a7')
        a(0,.045,-1.322,length-.004,.023,.048,'656566')
        put('fw67TennisWalk'+str(j),s,269.,z,28)
    put('fw80Windbreak',trim,TENNIS,(COURT_NORTH+COURT_SOUTH)*.5,24)

from concourse69 import ramp as slope


def gallery(S,put,flat):
    from hall69 import SOUTH
    s=S()
    a=Plane(s,269.754,-14.371,0,1)
    # The grey paving stops behind the projecting columns, including
    # the portion occupied by racks. No lines run through the lawn.
    paving(a,-.73,2.395,7.454,4.672,.039,.947,.611,True,'878782')
    racks(a,-1.294,1.281,6)
    bins(a,2.645,5.31)
    put('fw67CycleAlcove',s,271,-11,28)
    s=S()
    for dx in (5.357,6.689):
        tile(s,'375e89',SOUTH+dx,.047,-6.648,.604,.348)
        flat['fwScoot0'].append([SOUTH+dx,.036,-7.98,.77,.02])
    tile(s,'8d5444',292.877,.05,-4.725,.946,.588)
    from detail79 import gym_entrance
    gym_entrance(s)
    put('fw61Foyer',s,SOUTH+6.,-6,38)


def install(S,put,flat):
    stands(S,put)
    import stand69
    stand69.rear(S,put,flat)
    tennis(S,put)
    slope(S,put)
    gallery(S,put,flat)
    import gymcourt69
    gymcourt69.install(S,put,flat)
