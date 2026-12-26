"""The western roofs in F60, F93 and F125. Measurements in world metres.

Model the visible folds and the dark strips between them, not an assumed
machine type. Hidden pipework and equipment labels are not resolved.
"""
from math import pi
from mesh83 import Frame, face
from flight import OC_GLASS_DROP, BAY_SETBACK, BAY_DROP

ALU='a4a6a4'
LIGHT='d1d0c8'
EDGE='e3e2d9'
DECK='636564'


def curb(f,x,z,y,w,d,h=.354):
    """Folded metal cap, with a recessed walkable centre to the roof."""
    for g,b,a in ((f,w,d),(f.sub(x,z,pi/2),d,w)):
        cx,cz=(x,z) if g is f else (0,0)
        for s in (-1,1):
            depth=cz+s*(a*.5-.116)
            length=b if g is f else b-.47
            g.box(cx,y,depth,length,h,.229,'868881',LIGHT)
            g.box(cx,y+h,depth,length+.012,.073,.284,'bcbdb7',EDGE)


def row(f,x,z,y,n,step,depth,high,wide=.798):
    """Pitched pairs with shadow gaps and folded zinc edge strips."""
    f.rect(x,z,n*step+.58,depth+.646,y+.045,DECK)
    for j in range(n):
        mid=x+(j-(n-1)*.5)*step
        w=step*wide*.5
        dz=depth*.5
        g=f.sub(mid,z)
        shoulder=y+.441
        top=y+high
        g.box(0,y+.042,0,2*w,.398,depth,'535a5e','767a78')
        for u in (-1,1):
            # The two distinct faces, including the gable returns, share
            # an exact ridge even where a tile breaks across a batch.
            path=[(u*w,shoulder,-dz),(u*w,shoulder,dz),(0.,top,dz),(0.,top,-dz)]
            if u<0:path.reverse()
            face([g.p(*p) for p in path],LIGHT if u==1 else '9ba1a4','L')
            a,b=g.p(-w,shoulder,dz*u),g.p(w,shoulder,dz*u)
            tip=g.p(0,top,u*dz)
            face([a,b,tip,tip] if u>0 else [b,a,tip,tip],'878d8a','L')
            for z0 in [-dz+.126,0,dz-.126]:
                g.beam((u*w,shoulder+.01,z0),(0,top+.01,z0),.069,EDGE,layer='M')
        g.box(0,top-.013,0,.144,.079,depth+.043,ALU,EDGE)


def vents(f,x,z,y,n,pitch,length=2.4,height=.985):
    f.rect(x,z,n*pitch+.21,length+.453,y+.059,'585d5e')
    for i in range(n):
        u=x+(i-(n-1)/2)*pitch
        w=pitch*.77
        f.box(u,y+.054,z,w,height,length,ALU,LIGHT)
        f.rect(u,z,w*.821,length*.784,y+height+.079,'575c61')
        for j in range(4):
            f.rect(u,z+(j-1.5)*length*.216,w*.89,.096,y+height+.123,'a7acaa','M')


def conference():
    # The face has a 1 in 6 skew. Keep the two dark slots between the
    # banks, the longer clear strip above the end rooms, and the returns.
    f=Frame((-270.708,-6.25),(1.,6.),'L')
    h=16.4
    for u,v in [(5.761,27.386),(31.112,52.927)]:
        for z,length in ((-8.313,7.384),(-16.973,7.927)):
            row(f,(u+v)/2,z,h,6,(v-u)/6,length,1.967)
        for q in [u-.184,v+.184]:
            f.box(q,h,-12.224,.157,.487,17.696,ALU,LIGHT)
    vents(f,57.743,-12.177,h,3,1.864,4.136,1.381)
    vents(f,59.747,-5.227,h,2,2.072,2.931,1.064)
    f.box(70.153,h,-15.324,15.61,.416,4.609,'9ca1a1','b3bab8')
    for q in (10.217,40.127,68.89):
        f.box(q,h,-2.957,26.631,.472,.216,'878b8a',LIGHT)
    # Fill only the small plan discrepancy between the roof and its
    # freestanding upright windows; stop on the corner at the terrace.
    f.box(32.094,h-.33,-.618,101.171,.35,4.622,ALU,'929490')
    f.box(32.094,h-.11,1.424,101.386,.689,.451,ALU,LIGHT)
    f.box(32.094,h+.564,1.424,101.409,.089,.497,ALU,EDGE)
    f.box(27.256,h,-23.151,67.844,.339,.201,ALU,LIGHT)
    # North return. Closely spaced dark fins and two smaller light patches.
    g=Frame((-294.73,-37.46),(1.,-.01137),'L')
    h=13.5
    g.box(.07,h,2.7,34.302,.385,10.368,'888c8d','575e61')
    for i in range(24):
        x=.07+1.404*(i-11.5)
        g.box(x,h+.387,2.71,.926,.148,9.875,'797f83','8f9396')
        g.box(x-.411,h+.494,2.7,.118,.106,10.044,'b8bcbf',LIGHT)
    for z in (.71,4.745):
        g.box(.07,h+.536,z,34.24,.08,.09,'7c8488')
    vents(g,11.649,-5.094,h,4,2.084)
    vents(g,-6.25,-5.094,h,2,2.737)
    curb(g,-1.334,3.71,h,41.928,14.768)
    g.box(.152,h,11.248,42.259,.445,1.638,ALU,EDGE)
    # The surveyed north-pool glazing terminates on three disconnected
    # copings in V91. Close the gap to the lower wing on its existing axes.
    # The inner edge, not the doorway below, sets the extent of the return.
    shell=[(-266.85,-49.372),(-260.705,-19.014),(-247.013,-19.329),(-254.529,-52.571)]
    # F1048: a lower glazed bay in front of the guest accommodation.
    top=15.627-OC_GLASS_DROP
    face([(x,top,z) for x,z in shell],'929698','L')
    for i,floor in enumerate((12.794,4.822,top-.401,4.795)):
        a,b=shell[i],shell[(i+1)%4]
        face([(x,y,z)for (x,z),y in [(a,floor),(a,top),(b,top),(b,floor)]],
             'b9b7b0' if i!=1 else '787b7c','L')
        if i!=2:
            dx=b[0]-a[0]
            dz=b[1]-a[1]
            seam=Frame(a,(dx,dz),'L')
            width=(dx*dx+dz*dz)**.5
            seam.box(width*.5,top-.019,0,width,.463,.234,'8d918f','d0cfc9')
    # F1048 and F1067. The pale return rises above the glazing, set
    # back behind the parapet. The existing upper floor meets it at skew.
    returned=Frame((-253.182,-32.393),(.217,.976),'L')
    returned.box(0,top-.107,1.8,21.284,3.492,5.92,'c4c3ba','b4b2a8')
    returned.box(0,top+1.66,-1.211,20.461,1.088,.16,'3d515a')
    for i in range(16):
        returned.box((i-7.5)*1.333,top+1.654,-1.297,.061,1.101,.04,ALU)
    returned.box(0,top+1.537,-1.314,21.133,.154,.343,LIGHT)
    returned.box(0,top+3.345,1.783,21.494,.14,6.135,EDGE)
    # South wing roof has an uninterrupted narrow run near its north edge.
    t=Frame((-210.949,74.933),(1.,-.0125),'L')
    h=16.4
    curb(t,0,0,h,41.87,15.03)
    for x,n in ((-11.,4),(1.486,4),(11.551,3)):
        vents(t,x,-2.816,h,n,2.162,2.596,.817)
    t.box(0,h,3.612,35.66,.232,.442,ALU,EDGE)


def innovation():
    f=Frame((0,0),layer='L')
    # The smaller volume projects beyond the west plant floor. Its
    # full-height end remains behind the stone line on the lower roof.
    curb(f,-185.793,134.286,16.2,27.788,39.813)
    f.box(-180.728,16.193,134.844,12.255,3.286,15.961,'b1b3af',ALU)
    for h in (17.152,18.117,19.082):
        f.box(-186.864,h,134.844,.038,.037,15.803,'858b89',layer='M')
    curb(f,-180.728,134.844,19.479,12.296,16.02,.229)
    vents(f,-179.221,134.389,19.481,2,1.887,6.537,.302)
    curb(f,-164.39,134.12,20.701,13.46,38.42)
    vents(f,-164.39,125.246,20.702,3,2.751,4.103)
    vents(f,-164.39,141.442,20.702,3,2.751,4.103)
    # The repeating bright folds straddle a central service line.
    curb(f,-102.668,131.51,23.013,73.458,32.773)
    for z in (126.532,132.36):
        row(f,-103.471,z,23.002,5,8.874,4.991,2.112,.724)
    f.box(-103.71,23.05,129.426,47.21,.414,.371,ALU,LIGHT)
    vents(f,-73.083,129.66,23.02,3,1.976,11.674,.635)
    for x in (-135.259,-130.407):
        f.box(x,23.045,133.048,2.38,.971,13.114,'838e92','b6bcbc')


def academic():
    # The central slot, raised north roof and curved sunshade are separate
    # components. No patch extends above the open east-side slots.
    f=Frame((0,0),layer='L')
    # The two dark horizontal rectangles are visible from the west in
    # F060/093/125. Keep these roofs in the static LOD, too. The low box
    # is culled separately from the taller bar in the original campus.
    edge=-172.854+BAY_SETBACK
    top=12.474-BAY_DROP
    depth=23.051
    cx=(edge-153.595)*.5
    width=-153.595-edge
    f.box(cx,top-.883,-38.921,width,.778,depth,'b7b4ad','555b5d',base=True)
    curb(f,cx,-38.921,top-.108,width,depth,.203)
    for z in (-49.461,-46.551,-43.641,-40.731,-37.821,-34.911,-32.001,-29.091):
        f.rect(cx,z,width-.814,.106,top-.086,'777879')
    # Stone return, deeply recessed glazing, and the shadowed inner cheek.
    # The narrower eastern opening and existing small flights stay clear.
    for side in (-1,1):
        z=-38.921+side*11.518
        f.box(edge+.812,.075,z,1.636,top-.414,1.353,'c8c2b7',LIGHT)
        f.box(edge+2.015,.181,z+.043*side,.777,top-1.065,1.175,'30343a')
        f.box(edge+2.411,.092,z+.085*side,.064,top-1.02,1.232,'181d24')
        for j in range(12):
            f.box(edge+.812,.781+j*.815,z+.681*side,1.629,.016,.011,'958d7f',layer='M')
    # F093. The shorter dark return overlaps the terrace on the north,
    # spanning the existing passage. Leave the stair, planter and turn
    # beneath the overhang unobstructed. The hidden soffit is inferred.
    f.box(-156.891,5.392,-57.681,6.694,4.827,14.494,'464e55','545657',base=True)
    f.box(-156.891,9.821,-57.681,6.922,.718,14.727,'c6c4ba','595d62')
    curb(f,-156.891,-57.681,10.532,6.935,14.732,.165)
    for x in (-159.132,-156.131):
        f.box(x,10.541,-57.681,.109,.08,14.26,'848689')
    for i in range(10):
        z=-64.051+i*1.413
        f.box(-160.264,5.596,z,.087,4.234,.08,'868f94')
        f.box(-160.245,9.462,z+.696,.071,.055,1.323,'717779')
    f.box(-160.37,5.278,-57.681,.393,.337,14.51,'a3a4a2','918f88',base=True)
    for z in (-63.746,-57.967):
        f.box(-159.377,.011,z,.724,5.528,.795,'9e9f9c')
        f.box(-159.386,.015,z,.777,.335,.832,'545b5f')
    # Continue the high wing over the return at the line of the solid
    # facade. These end panels are also legible in the west flight.
    f.box(-153.664,5.49,-39.448,.172,11.296,28.235,'777c7a')
    for i in range(9):
        z=-51.93+i*3.117
        f.box(-153.776,5.697,z,.172,10.748,2.801,'b3b6b3')
        if i in (2,3,5,6):
            f.box(-153.937,5.748,z,.172,10.674,2.114,'344952')
            f.box(-154.035,5.72,z,.132,10.785,.08,'929c9c')
            for y in (9.121,12.822):
                f.box(-154.035,y,z,.142,.185,2.166,'73818a')
    f.box(-153.723,16.421,-39.421,.378,.412,28.392,'bbbcb6',LIGHT)
    # Join the projected north-west coping to the continuous dark field.
    f.rect(-156.891,-57.681,6.592,14.362,10.548,'56585a')
    curb(f,-131.77,-39.424,16.708,43.191,27.506)
    for x in (-140.19,-129.76):
        vents(f,x,-40.435,18.901,3,2.873,7.134,.814)
    curb(f,-135.23,-40.27,18.907,24.611,13.71)
    curb(f,-95.491,-39.682,22.561,17.86,18.89)
    curb(f,-94.701,29.22,21.857,16.357,10.56)
    for z in [-19.883,-11.56,-.981,12.836,42.01,54.486,61.73]:
        vents(f,-101.711,z,20.663,4,2.592,4.481,1.09 if z>37. else .78)
    for x in (-110.258,-80.274):
        f.box(x,20.657,7.912,.229,.344,126.735,ALU,LIGHT)
    for z in (-55.643,71.325):
        f.box(-95.162,20.658,z,30.288,.371,.195,ALU,LIGHT)


def ab_return():
    # The new eastern face closes the edge of the existing slit window
    # and the planting bed. The transverse courses wrap around the corner.
    from ab_court import SETBACK
    f=Frame((-79.156,72.595),layer='L')
    depth=1.03+SETBACK+.301
    f.box(-2.807,.047,-depth*.5-.515,5.601,12.311,depth-1.031,'a19d93','bdb8ae')
    f.box(-2.807,11.584,-.518,5.59,.788,1.028,'bfb8ad','cec9c1')
    f.box(-.035,.037,-depth*.5,.119,12.349,depth,'c4bcb0','dbd6cc')
    f.box(-2.814,12.372,-depth*.5,5.68,.072,depth+.032,'b9b6ad','c9c6bf')
    f.box(-.136,.04,-depth-.092,.284,12.307,.187,'363d3c')
    for j in range(23):
        y=.53+.523*j
        f.box(.026,y,-depth*.5,.012,.013,depth,'837f78',layer='M')
        for dz in (-1.193,-2.54):
            f.box(.025,y-.259,dz,.009,.509,.011,'aaa69e',layer='F')
    # Deep shadow line below the continuous head. The tall piers match
    # the new sill. The high strip is visible against the southern glass.
    f.box(-18.169,11.597,-2.071,23.051,.101,3.316,'5e605d')
    f.box(-18.169,11.487,-.36,23.051,.131,.32,'878781')
    for j in range(19):
        f.box(-6.814-1.231*j,11.703,-.154,.015,.75,.013,'8c8c84',layer='M')


def research():
    """F004, F035, F060–125, F928–985. North roof and east stone blades."""
    from flight import WDR_HEAD as top
    f=Frame((0,0),layer='L')
    # Vertical returns along the two existing short edges of the light
    # court mesh. No infill in the open central court.
    for (x,z),(u,v) in (((-9.427,88.258),(-6.202,97.276)),((14.739,97.276),(18.331,97.64))):
        face([(x,top,z),(u,top,v),(u,19.45,v),(x,19.45,z)],'818589','L')
        f.beam((x,19.48,z),(u,19.48,v),.163,LIGHT,.082)
    curb(f,9.419,89.135,top+.004,29.91,15.98,.273)
    # A thin closure over the ends of the real, separate glass lights.
    f.box(9.421,top-.138,80.755,30.279,.196,.611,'646a6c','aaaead')
    f.box(24.64,top-.166,89.354,.524,.232,16.675,'8c9192',LIGHT)
    # The pale fin screen is on the east face. The lower doors and the
    # northeast return are independent of the long screened gallery.
    f.box(25.651,19.177,130.574,1.127,.308,54.583,'c5c2b7',EDGE)
    f.box(25.65,4.085,130.574,1.091,.262,54.583,'a7a69f',LIGHT)
    for j in range(27):
        z=103.446+j*2.087
        width=.291 if j not in (0,26) else .554
        f.box(25.767,4.342,z,.842,14.847,width,'c2bdae',LIGHT)
        f.box(26.151,4.34,z,.089,14.85,width+.022,'dfdbcf',EDGE)
        for h in (7.185,12.787,16.344):
            f.box(25.817,h,z,.794,.027,width+.04,'797a75',layer='M')
    for j in (0,1):
        z=103.747+j*53.687
        f.box(25.671,4.321,z,1.013,14.88,.407,'d3cec3',LIGHT)
    # End frame visible against the south side of the open lawn.
    f.box(23.723,4.053,157.934,3.009,15.398,.337,'cac6b8',LIGHT)
    f.box(24.621,4.138,96.875,.469,top-4.117,1.42,'cac6ba',EDGE)
    for h in (4.1,9.646,14.12):
        f.box(24.709,h,89.363,.519,.195,16.356,'c5c2b6',EDGE)


def parking():
    from flight import PARK_SPANS,PARK_DEPTHS
    f=Frame((-270.708,-6.25),(1.,6.),'L')
    for a,b in PARK_SPANS:
        w=(b-a)*.25
        for j,z in enumerate(PARK_DEPTHS):
            # Bay paint follows the skewed aisle, with a short gap
            # between the back lines of adjacent stalls.
            sign=-1 if j in (0,2) else 1
            f.rect((a+b)*.5,z,b-a,4.858,.072,'434348' if j%2 else '45474b')
            f.rect((a+b)*.5,z+sign*2.347,b-a,.085,.079,'b7b4a8')
            for i in range(5):
                x=a+i*w
                f.rect(x,z,.094,4.78,.08,'bfc1bf')
                f.rect(x,z-sign*2.372,.416,.097,.081,'d6d7d2','M')
                if i!=4:
                    for q in (-.658,.658):
                        f.box(x+w*.5+q,.073,z+sign*2.209,.431,.078,.148,'2a2b2c','3f4042',layer='F')


def build():
    conference()
    innovation()
    academic()
    ab_return()
    research()
    parking()
