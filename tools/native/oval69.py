"""Common frame for the white lines, corner drains, red shoulder and laps.

Best visual fit of straight and curved lane marks on the campus orthophoto,
in local east/south coordinates. Not a certification of track dimensions.
The inverse and the two lane radii also live in stadium31 in surface.glsl.
"""
from math import sin,cos,pi,hypot
from random import Random

CX,CZ=315.894,-138.43
SKEW=.007116
HALF=41.282
INNER=35.474
WIDTH=1.18845
OUTER=INNER+6*WIDTH
SPRINT=INNER+8*WIDTH


def world(u,v):
    return CX+u+v*SKEW,CZ+v-u*SKEW


def radius(x,z):
    a,b=x-CX,z-CZ
    u,v=(a-SKEW*b)/(1.+SKEW*SKEW),(b+SKEW*a)/(1.+SKEW*SKEW)
    return hypot(u,max(0.,abs(v)-HALF))


def guide(r,n=400):
    arc=pi*r
    length=4*HALF+2*arc
    sample=[]
    for i in range(n):
        f=length*i/n
        if f<HALF:u,v=-r,-f
        elif f<HALF+arc:
            t=(f-HALF)/r
            u,v=-r*cos(t),-HALF-r*sin(t)
        elif f<3*HALF+arc:u,v=r,f-2*HALF-arc
        elif f<3*HALF+2*arc:
            t=(f-3*HALF-arc)/r
            u,v=r*cos(t),HALF+r*sin(t)
        else:u,v=-r,length-f
        sample.append(world(u,v))
    return sample,length*hypot(1.,SKEW)

# 3620–23: two staggered heights of evergreen foliage, with slender
# winter crowns against the road. No tree bases on either rubber or path.
NORTH_GROVE=((285.716,-220.313,0,.73),(290.836,-221.772,4,.835),
             (295.933,-223.18,0,.736),(332.87,-223.441,2,.615),
             (337.79,-220.621,0,.676),(343.094,-221.4,4,.803),
             (346.748,-214.592,0,.793),(351.239,-216.209,4,.804),
             (351.215,-212.93,2,.574))
WEST_MAST=(267.908,-65.394)
WEST_COVER=(268.862,-71.804)
EAST_MAST=(365.003,-65.589)
COURSE_LAMPS=((363.331,-59.152,pi*.5,False),(290.116,-221.073,-pi*.5,True),
              (331.238,-223.376,-pi*.5,True))
EAST_PLANTS=((368.237,-65.878,4,.748),(374.519,-65.835,4,.779),
             (374.344,-73.409,0,.512),(370.984,-73.618,4,.617))



def surfaces(lawn,street,uv):
    # Follow the outside of the north bend, up to the chamfer at the
    # stand. Leave the kerb and the grey pedestrian strip on the road.
    xz=[(270.348,-224.646),(353.842,-224.646),(353.842,-212.213),
        (349.015,-209.17)]
    xz+=[world(44.17*sin(a),-HALF-44.17*cos(a))
         for a in (.843-j*(.843+pi/2)/135 for j in range(136))]
    xz.extend([(270.348,-179.393)])
    for pen,col in ((lawn,255),(street,0)):
        pen.polygon([uv(x,z) for x,z in xz],col)
    # The southwest mast is bolted to slabs outside the tennis fence.
    for pen in (lawn,street):
        pen.rectangle((uv(266.188,-75.89),uv(293.,-54.71)),0)
        pen.rectangle((uv(288.,-62.65),uv(381.,-47.11)),0)
    for x0,z0,x1,z1 in ((363.64,-76.63,378.672,-64.062),):
        lawn.rectangle((uv(x0,z0),uv(x1,z1)),255)
        street.rectangle((uv(x0,z0),uv(x1,z1)),0)
    for pen in (lawn,street):
        pen.rectangle((uv(372.494,-70.311),uv(381.197,-67.717)),0)
    import concourse69
    concourse69.surface(lawn,street,uv)


def vegetation(S,put,flat):
    from study69 import add_tree,OCHRE
    from trackgarden69 import SHRUB
    from survey_parts52 import hedge
    for j,(x,z,family,h) in enumerate(NORTH_GROVE+EAST_PLANTS):
        add_tree(flat,family,x,z,h,j*2.116+.34,'fwLime')
    # The straight shares the tangent and its interruptions with the
    # approaches from C, B and the tennis gate. Grass meets the hedge.
    for low in (True,False):
        pre='far' if low else ''
        for j,(a,b) in enumerate(((-HALF,-24.27),(-22.323,-6.09),
                                  (1.633,20.26),(20.26,37.317))):
            s=S()
            hedge(s,world(-44.76,a),world(-44.76,b),.921,.329,3729+j,OCHRE,low)
            put(pre+'fw69OvalSide'+str(j),s,271.,CZ+(a+b)/2,51)
        # Connect short chords at the outer edge only. The breaks are
        # visible in 3728, 3732, and 3745. No yellow bars on the footpath.
        for k,sign,ranges in ((0,1,[(-1.571,-1.311),(-1.231,-.951),(-.951,-.722),
                                        (-.616,-.292),(-.292,.044),(.044,.342),(.342,.725)]),
                             (1,-1,[(-1.43,-1.172),(-1.172,-.894),(-.894,-.596),
                                     (-.596,-.303),(-.303,-.002),(-.002,.283),
                                     (.283,.558),(.558,.817)])):
            def at(a,r=44.651):return world(r*sin(a),sign*(HALF+r*cos(a)))
            for j,(a,b) in enumerate(ranges):
                s=S();n=round((b-a)/.071)
                for i in range(n):
                    p=a+(b-a)*i/n
                    q=a+(b-a)*(i+1)/n
                    hedge(s,at(p-.0006),at(q+.0006),.778,.371 if k else .316,3564+9*j+i,
                          SHRUB if k and j in (1,3,7) else OCHRE,low)
                    if k and j in (1,2,6,7):
                        hedge(s,at(p,46.263),at(q,46.263),1.113,.592,3620+i,SHRUB,low)
                x,z=at(.5*(a+b))
                put(pre+'fw69OvalBend'+str(k)+str(j),s,x,z,51)
        # 3724–25. The service stair and the floodlight are separate.
        s=S()
        for a,b,w,h in [((267.39,-68.129),(270.417,-68.129),.765,.497),
                        ((270.729,-68.086),(270.729,-75.31),.797,.425),
                        ((267.042,-68.153),(267.042,-74.877),.445,.344)]:
            hedge(s,a,b,w,h,3724,SHRUB,low)
        put(pre+'fw69FieldTrim',s,*WEST_COVER,51)


def paving(S,put,flat):
    from survey_parts52 import quad,tile,box
    # Narrow at the tennis gate, broad at the south end where it meets
    # the building. Leave a continuous opening over the stair itself.
    flat['fwPath270'][:]=[p for p in flat['fwPath270'] if not (267.59<p[0]<273.13 and -80.<p[2]<-55.765)]
    s=S()
    def stop(z):
        v=z-CZ-HALF
        return CX-.006+SKEW*(v+HALF)-(44.93**2-v*v)**.5
    for j in range(26):
        z=-78.+17.908*j/26
        end=-78.+17.908*(j+1)/26
        left=266.218 if z>=-75.936 else 267.648
        for r,(x0,x1) in enumerate(((left,267.443),(267.443,270.281),(270.281,297.379))):
            if r==1 and -75.27<z<-68.383:continue
            if x1<x0:continue
            n=round((x1-x0)/.689)
            for i in range(n):
                x=x0+i*(x1-x0)/n
                xend=x0+(i+1)*(x1-x0)/n
                if x>=stop(end)-.025:break
                def row(xa,xb,b,f):
                    return [(min(xa,stop(b)),.054,b),(min(xa,stop(f)),.054,f),
                            (min(xb,stop(f)),.054,f),(min(xb,stop(b)),.054,b)]
                quad(s,('a4a6a6','9fa3a4','a5a6a5','a0a3a5')[(i*3+j)%4],row(x+.003,xend-.003,z+.003,end-.003))
    x,z=WEST_MAST
    box(s,'cdcfcb',x-.249,1.194,z,.193,1.694,.335)
    box(s,'a4a7aa',x-.353,1.21,z,.028,1.479,.287)
    for yy in (.612,1.813):box(s,'565d62',x-.366,yy,z,.035,.067,.24)
    put('fw69FieldSlabs',s,273.,-69.,54)


def east_blocks(mask,x,z):
    from stands67 import SOUTH_PIT
    # Former north/south stair stamps and high jump. Every active
    # below-grade stair remains blocked on both sides of its parapet.
    mask[(abs(x-381.)<1.85)&(abs(z+185.6)<3.67)]=1
    mask[(abs(x-360.)<1.33)&(abs(z+74.)<1.36)]=1
    mask[(abs(x-319.3)<4.24)&(abs(z+205.9)<2.74)]=1
    a,b=EAST_MAST
    mask[(x-a)**2+(z-b)**2<.823**2]=0
    for a,b,h,tag in EAST_PLANTS+COURSE_LAMPS:
        mask[(x-a)**2+(z-b)**2<.346**2]=0
    a,b=SOUTH_PIT
    mask[(abs(x-a)<3.361)&(abs(z-b)<1.565)]=0
    import stand69
    stand69.blocks(mask,x,z)
    import concourse69
    concourse69.blocks(mask,x,z)


def east(S,put,flat):
    from survey_parts52 import hedge,tile,box
    from trackgarden69 import SHRUB
    from study69 import COPPER,OCHRE
    from detail67 import Plane,blades
    import concourse69
    concourse69.path(S,put)
    concourse69.asphalt(S,put)
    s=S()
    for j in range(8):
        for i in range(3):
            tile(s,'aaa9a3' if (i+j)%3 else 'b1b1ab',373.038+j*1.012,.052,
                 -69.002+(i-1)*.864,1.004,.856)
    put('fw69SouthCoverStone',s,376.89,-69.,54)
    for low in (True,False):
        pre='far' if low else ''
        # Narrow hedge between the numbers and the walkway. The floodlight
        # meets the return, leaving an opening to the stair and the gate.
        for i,(x,z,x1,z1,w,h) in enumerate((
                (344.455,-64.29,363.878,-64.29,.671,.327),
                (364.12,-64.217,364.12,-75.804,.584,.388),
                (344.476,-59.042,363.801,-59.042,1.141,.435),
                (363.802,-59.042,375.18,-59.042,1.141,.435),
                (365.488,-66.11,374.233,-66.268,1.59,.217),
                (365.156,-72.08,376.399,-72.356,1.284,.321))):
            s=S()
            hedge(s,(x,z),(x1,z1),w,h,3571+i,SHRUB if i<5 else OCHRE,low)
            put(pre+'fw69EastEdge'+str(i),s,(x+x1)/2,(z+z1)/2,51)
    s=S()
    for x0,z0,n in ((365.103,-65.546,9),(365.441,-72.968,8),(353.962,-59.086,7)):
        for j in range(n):
            x=x0+(j+.5)*1.26
            blades(Plane(s,x,z0+.184*cos(2.43*j),0,1),0,0.,1.289,1.094,.316,j+831,.232)
    put('fw69EastFine',s,365.31,-64.,51)
