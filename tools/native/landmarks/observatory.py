"""The small rolling-shell observatory, grass mound and circular walk."""
from geometry import *

from dome_grade import CENTER,RIDGE,TOE,LANE,CREST,BANK,lawn_height

R=2.438
AXIS=RIDGE+.552
EDGE_R=11.47
DRAIN_R=11.72
PARK_R=13.72
WAY=.068
DOME=dict(center=CENTER,radius=R,base=RIDGE,axis=AXIS,curb=TOE,lane=LANE,
          crest=CREST,bank=BANK,edge=EDGE_R,drain=DRAIN_R,outer=PARK_R,walk=WAY)
WHITE=(236,235,231)
SEAL=(85,86,86)
LEAD=(133,133,130)
WARM=(188,187,182)
COPING=(177,175,165)
REVEAL=(60,60,55)
LINE=(119,118,112)
SHINGLE=(126,124,116)

# Gallery side view and IMG_5133/34. Angles estimated from radial outlines;
# each pair has a return face and a recessed dark seal along its lower edge.
LEAVES=((15.5,38.5,2.496),(38.5,63.5,2.555),(63.5,90,2.616))


def pivot_clevis(batch,hand):
    """Join the six swept shells to the spindle. Keep both fork ends closed."""
    # These are short sector plates, not extra petals extending to the eave.
    batch.part(('East' if hand>0 else 'West')+' pivot shoes')
    for side in (-1,1):
        for i,(low,high,r) in enumerate(LEAVES):
            inner=.112
            outer=.306+.016*i
            def vertex(deg,radius,face):
                t=deg*pi/180
                return (hand*(r+face),AXIS+radius*sin(t),side*radius*cos(t))
            front=.019
            inside=-.033
            for t0,t1 in ((low+.35,(low+high)/2),((low+high)/2,high-.35)):
                corners=[(t0,inner),(t0,outer),(t1,outer),(t1,inner)]
                sheet=[vertex(t,h,front) for t,h in corners]
                liner=[vertex(t,h,inside) for t,h in corners]
                batch.face(sheet,SPINDLE,(161,160,152),(hand,0,0),ao=(.64,.95,.96,.7))
                batch.face(liner,GASKET,(76,75,72),(-hand,0,0))
                batch.face((sheet[1],sheet[2],liner[2],liner[1]),EDGE,(107,106,98))
            for t in (low+.35,high-.35):
                batch.face([vertex(t,h,d) for h,d in ((inner,inside),(inner,front),
                         (outer,front),(outer,inside))],GASKET,(57,58,55))
    # The crown bar continues into the outer cheek rather than stopping
    # at the gap just above the spindle.
    batch.box(hand*2.649,AXIS+.206,0,.048,.279,.102,SPINDLE,(161,162,154),bevel=.006)


def shelter():
    skin=Batch("Observatory.Shutters","dome","body",CENTER)
    hardware=Batch("Observatory.Hardware","dome","detail",CENTER)
    skin.part("Drum")
    skin.lathe((0,0,0),UP,[(R+.049,RIDGE-.083,None,None),
        (R+.049,RIDGE+.052,FIXTURE,(134,132,125)),(R+.044,RIDGE+.067,EDGE,(158,156,149)),
        (R+.014,RIDGE+.072,EDGE,(159,156,149)),(R,RIDGE+.076,GASKET,LEAD),
        (R,AXIS,CERAMIC,WHITE)],96)
    # Meridian is the horizontal axis passing through both mechanical pivots.
    half=pi/2
    def point(a,t,r,sign,y=0):
        return (r*sin(a),AXIS+y+r*cos(a)*sin(t),sign*r*cos(a)*cos(t))
    def normal(a,t,sign):
        return (sin(a),cos(a)*sin(t),sign*cos(a)*cos(t))
    def belt(target,sig,ts,trim=0,span=44):
        """Shell tracks use stepped radii so the upper sheet can lap the lower one."""
        old=None
        for deg,r,kind,color,ao in ts:
            theta=deg*pi/180
            ring=[]
            for i in range(span+1):
                a=(half-trim)*(2*i/span-1)
                ring.append((point(a,theta,r,sig),normal(a,theta,sig)))
            if old:
                for i in range(span):
                    p0,p1=old[i:i+2];p3,p2=ring[i:i+2]
                    n=tuple(x[1] for x in [p0,p1,p2,p3])
                    orientation=n[0]
                    if kind==GASKET and r>last:
                        orientation=(0,-cos(theta),sig*sin(theta))
                    target.face((p0[0],p1[0],p2[0],p3[0]),kind,color,orientation,
                                n if kind==CERAMIC else None,ao=(shade,shade,ao,ao))
            old=ring;last=r;shade=ao
    for sign,name in [(-1,"Approach"),(1,"Garden")]:
        # A short fixed cheek above the drum, then three overlapping leaves
        # on each side of the central track. All seals terminate in the hubs.
        skin.part(name+" swept sill")
        belt(skin,sign,[(0,R,None,None,1.),(5,R,CERAMIC,WHITE,1.),
                        (12.7,R,CERAMIC,WHITE,.98),(LEAVES[0][0],R,CERAMIC,WHITE,.53)],.055)
        for index,(first,last,r) in enumerate(LEAVES):
            skin.part(name+" leaf "+str(index+1))
            lower=LEAVES[index-1][2] if index else R
            start=(first,lower,None,None,.62)
            stop=last if index<2 else (89.62 if sign==-1 else 90.38)
            # The old .16 degree bevel was almost invisible looking down
            # the spindle. Carry the shadow joint around the front as well.
            bands=[start,(first-.18,r-.012,GASKET,(39,42,42),.7),
                   (first+.14,r+.001,SPINDLE,(70,72,69),.76),
                   (first+.85,r+.001,GASKET,(40,42,40),.72),
                   (first+1.02,r+.006,SPINDLE,(181,181,171),.93),
                   (first+1.24,r,CERAMIC,WHITE,.99)]
            for j in range(1,7):
                t=lerp(first+1.24,stop,j/6)
                shade=1 if j<6 or index==2 else .54
                bands.append((t,r,CERAMIC,tint(WHITE,1-index*.003),shade))
            belt(skin,sign,bands,.055)
            # Hairline longitudinal joint down the middle of the front elevation.
            hardware.part(name+" expansion seal")
            for k in range(7):
                t0,t1=[lerp(first+1.29,stop-.21,k2/7)*pi/180 for k2 in (k,k+1)]
                hardware.face([point(u,t,r+.004,sign) for u,t in [(-.0013,t0),(.0013,t0),
                      (.0013,t1),(-.0013,t1)]],SPINDLE,(199,200,197),normal(0,t0,sign))
    skin.part("Crown cover flashing")
    belt(skin,-1,[(88.69,2.609,None,None,.63),(88.76,2.63,GASKET,SEAL,.86),
                  (89.18,2.651,SPINDLE,(159,159,153),.95),(90.82,2.651,SPINDLE,(220,220,215),1.),
                  (91.24,2.63,SPINDLE,LEAD,.94),(91.31,2.609,GASKET,SEAL,.74)],.046)
    for sign in [-1,1]:
        skin.part(("East" if sign>0 else "West")+" hinge")
        c=(sign*(R-.016),AXIS,0)
        # End cheeks close the thin slot underneath the centre track.
        skin.lathe(c,(sign,0,0),[(.154,-.02,None,None),(.169,.1,GASKET,SEAL),
                    (.168,.185,SPINDLE,(114,114,106)),(.15,.207,SPINDLE,(137,135,129)),
                    (.13,.21,SPINDLE,(149,149,141)),(0,.21,SPINDLE,(177,178,170))],8,pi*.125)
        pivot_clevis(skin,sign)
        # O31. The fan has a bright standing seam bordered by dark seals.
        # Follow each curved shell back to the bearing without filling the slot.
        hardware.part("Pivot cheek and lock ring")
        hardware.lathe(c,(sign,0,0),[(.138,.211,None,None),(.138,.225,GASKET,(65,68,67)),
                       (.119,.232,SPINDLE,(214,213,205)),(.114,.232,EDGE,(157,156,149)),
                       (.114,.218,SPINDLE,(128,128,118))],36)
        for i in range(8):
            a=tau*(i+.5)/8
            hardware.lathe(vadd(c,(0,.152*sin(a),.152*cos(a))),(sign,0,0),
                    [(.012,.2,None,None),(.012,.228,GASKET,(66,69,69)),(0,.234,SPINDLE,(166,167,157))],6)
        for side in (-1,1):
            for lo,hi,r in LEAVES:
                t=(lo+1.75)*pi/180
                for i in range(17):
                    a=.142+i*.057
                    def panel(u,angle):
                        return (sign*(r+.006)*cos(u),AXIS+(r+.006)*sin(u)*sin(angle),
                                side*(r+.006)*sin(u)*cos(angle))
                    hardware.face([panel(a,t),panel(a+.057,t),panel(a+.057,t+.009),panel(a,t+.009)],
                                  SPINDLE,(162,164,158),sub(panel(a,t),(0,AXIS,0)))
        hardware.part("Lock pins")
        hardware.lathe(c,(sign,0,0),[(.171,.108,None,None),(.176,.111,GASKET,SEAL),
                      (.174,.153,SPINDLE,(97,99,98)),(.164,.167,GASKET,LEAD)],32)
        hardware.lathe(c,(sign,0,0),[(.067,.21,None,None),(.067,.22,GASKET,SEAL),(.056,.235,SPINDLE,LEAD),
                          (0,.238,SPINDLE,(148,148,147))],12)
        for i in range(6):
            a=tau*i/6
            hardware.lathe(vadd(c,(0,.102*sin(a),.102*cos(a))),(sign,0,0),
                      [(.009,.206,None,None),(.009,.218,SPINDLE,(91,90,84)),(0,.218,SPINDLE,LEAD)],6)
    # Low access panels, latch, two draw clips and a small ID plate on the front drum.
    hardware.part('Drum seals')
    def plate(l,r,low,high,out,k,color,sign=-1):
        def pos(x,y,dist):return (-x,y,sign*(sqrt(max(0,R**2-x*x-max(0,y-AXIS)**2))+dist))
        # Follow the roll of the shell above the shoulder. Thin flanges seat
        # each plate into the drum rather than laying decals in front of it.
        ys=[low]+[a for a in [AXIS,AXIS+.12,AXIS+.24] if low<a<high]+[high]
        for a,b in zip(ys,ys[1:]):
            ps=[pos(l,a,out),pos(r,a,out),pos(r,b,out),pos(l,b,out)]
            hardware.face(ps,k,color,(0,0,sign))
        inset=-.005 if out<=.013 or k==SPINDLE and out==.022 else min(.009,out-.005)
        for a,b,height,direction in [(l,r,low,-1),(r,l,high,1)]:
            hardware.face([pos(a,height,out),pos(b,height,out),pos(b,height,inset),pos(a,height,inset)],
                          k,tint(color,.8),(0,direction,0))
    for i in range(16):
        a=(i+.5)*tau/16
        r=R+.004
        low=AXIS+.366 if .22 < -r*cos(a) < .85 and sin(a)<0 else RIDGE+.076
        point1=polar(r,a-.00109,low);point2=polar(r,a+.00109,low)
        high=AXIS+.535*abs(sin(a))-.004
        hardware.face([point1,point2,(point2[0],high,point2[2]),(point1[0],high,point1[2])],
                      SPINDLE,(198,197,191),polar(r,a,0))
    # IMG 5133. Water fades from the narrow joint onto the enamel.
    for n,x0 in enumerate((-.048,.008,.039)):
        for j in range(5-n):
            y0=AXIS+.401-j*.125-n*.041
            x=x0+.003*sin(1.67*j+n)
            plate(x,x+.012-.0017*j,y0-.123,y0,.006,CERAMIC,(198+7*j,200+7*j,199+7*j))
    hardware.part('Latch and inspection hatch')
    for k in range(8):
        l=.23+.077*k
        plate(l,l+.077,RIDGE+.065,AXIS+.355,.008,CERAMIC,(230,230,227))
        for y in [RIDGE+.064,AXIS+.354]:plate(l,l+.077,y,y+.005,.013,SPINDLE,(181,182,179))
    for x in [.23,.84]:plate(x,x+.006,RIDGE+.070,AXIS+.354,.013,SPINDLE,(181,182,179))
    for y in [RIDGE+.17,AXIS+.243]:plate(.832,.863,y,y+.049,.022,SPINDLE,LEAD)
    plate(.637,.774,RIDGE+.642,RIDGE+.717,.015,SPINDLE,(119,120,113))
    plate(.648,.765,RIDGE+.652,RIDGE+.706,.018,FIXTURE,(93,93,88))
    for j in range(3):plate(.657,.733+.012*(j%2),RIDGE+.662+.012*j,RIDGE+.667+.012*j,.021,CERAMIC,WHITE)
    plate(.27,.296,RIDGE+.489,RIDGE+.546,.016,GASKET,SEAL)
    plate(.276,.356,RIDGE+.516,RIDGE+.531,.032,SPINDLE,(140,139,135))
    # IMG 5133. Follow the sill and the two upright returns of the
    # curved inspection hatch. Preserve the original latch and ID plaque.
    for x in (.226,.842):
        plate(x,x+.009,RIDGE+.069,AXIS+.357,.015,GASKET,(123,125,123))
        for y in (RIDGE+.145,AXIS+.243):
            plate(x-.024,x+.037,y+.005,y+.016,.027,SPINDLE,(84,85,84))
    for i in range(8):
        l=.228+.078*i
        plate(l,l+.078,AXIS+.358,AXIS+.379,.019,SPINDLE,(111,115,111))
    hardware.part('Adjustable floodlights')
    for nx,nz in [(.01,-1),(.06,1)]:
        x=nx*2.572;z=nz*2.572
        hardware.box(x,RIDGE+.021,z,.231,.034,.168,SPINDLE,(120,121,117),('bottom',),.009)
        for s in (-1,1):
            hardware.box(x+s*.095,RIDGE+.115,z,.011,.184,.021,GRILLE,(69,70,65))
        axis=unit((0,.79,-nz*.61))
        hardware.lathe((x,RIDGE+.189,z),axis,[(0,-.076,None,None),(.066,-.071,FIXTURE,REVEAL),
                   (.091,-.038,FIXTURE,(72,73,67)),(.096,.067,FIXTURE,(65,65,62)),
                   (.091,.084,FIXTURE,(83,84,79)),(.077,.084,GRILLE,REVEAL),(0,.082,GLOW,(193,188,172))],16)

def surface(r):
    dr=(lawn_height(r+.005)-lawn_height(r-.005))/.01
    return -dr
def walk():
    garden=Batch("Observatory.Garden","dome","body",CENTER)
    garden.part("Meadow")
    # The two approaches are cut out of the turf. Their straight edges meet
    # the bank at the same elevation, leaving no coplanar layers underneath.
    radii=[2.392,2.58,CREST,3.15]+[lerp(3.15,BANK,i/19.) for i in range(1,20)]
    for sign in [-1,1]:
        def ring(r,y):
            arc=atan2(sqrt(r*r-LANE*LANE),LANE)
            pts=[]
            for k in range(53):
                a=arc*(2*k/52-1)
                v=(cos(a)*sign,0,sin(a))
                pos=vadd(scale(v,r),(0,y,0))
                n=unit(vadd(scale(v,surface(r)),UP))
                pts.append((pos,n))
            return pts
        prev=None
        for r in radii:
            cur=ring(r,lawn_height(r))
            if prev:
                for i in range(52):
                    band=[prev[i],prev[i+1],cur[i+1],cur[i]]
                    garden.face([a[0] for a in band],GRASS,(138,148,86),UP,[a[1] for a in band])
            prev=cur
        # Cap stone, rough grooved riser, small gap with dark gravel and
        # a level line of ashlar at the inside of the fan-paved outer path.
        garden.part("Circular edging")
        profile=[(BANK,TOE,None,None),(BANK,TOE+.021,JOINT,LINE),
            (BANK+.015,TOE+.036,EDGE,COPING),(11.255,TOE+.036,EDGE,COPING),
            (11.26,TOE+.032,GRILLE,LINE),(11.43,TOE+.032,EDGE,(129,124,115)),
            (EDGE_R,TOE+.035,EDGE,COPING),(EDGE_R+.006,TOE+.028,EDGE,WARM),
            (EDGE_R+.006,TOE+.004,STONE,WARM),(EDGE_R-.004,TOE+.002,JOINT,REVEAL),
            (EDGE_R-.004,.047,GRILLE,(157,157,144)),(DRAIN_R,.047,AGGREGATE,(92,86,80)),
            (DRAIN_R,WAY-.01,STONE,COPING),(DRAIN_R+.009,WAY,EDGE,WARM),
            (DRAIN_R+.17,WAY,EDGE,COPING),(DRAIN_R+.174,WAY-.005,GRILLE,LINE),
            (PARK_R-.148,WAY-.007,PAVER,(171,168,157)),(PARK_R-.143,WAY-.005,GRILLE,LINE),
            (PARK_R-.13,WAY,EDGE,WARM),(PARK_R,WAY,EDGE,COPING),(PARK_R,-.012,STONE,LINE)]
        prev=None
        for r,y,kind,color in profile:
            current=[]
            for pos,_ in ring(r,y):
                x,h,z=pos
                if z<0 and abs(x)<LANE+.97 and h>.052:
                    # Low shoulders return to the full-height circular wall.
                    f=clamp((abs(x)-LANE-.305)/.665)
                    h-=clamp((r-BANK)/(EDGE_R-BANK))*clamp((h-.052)/.199)*.104*(1.-f)
                current.append((x,h,z))
            if prev is not None:
                for j in range(52):
                    mid=unit((prev[j][0],0,prev[j][2]))
                    hint=vadd(scale(mid,oldY-y),scale(UP,r-oldR))
                    garden.face([prev[j],prev[j+1],current[j+1],current[j]],
                                 kind,color,hint,ao=(.82,.82,1,1) if kind==AGGREGATE else 1)
            oldR,oldY=r,y;prev=current
        garden.part("Meadow")
    garden.part("Granite and exposed aggregate")
    for sign in [-1,1]:
        def edge(r):
            return sqrt(max(0,r*r-LANE*LANE))
        def band(z0,h0,z1,h1,kind,color,div=1,ends=False):
            for j in range(div):
                left=(2*j/div-1)*LANE
                right=(2*(j+1)/div-1)*LANE
                A=(left,h0,sign*z0);B=(right,h0,sign*z0)
                C=(right,h1,sign*z1);D=(left,h1,sign*z1)
                hint=(0,z1-z0,sign*(h0-h1))
                garden.face([A,B,C,D],kind,tint(color,.985 if j%2 else 1.),hint)
                if ends and z1>z0:
                    if j==0:garden.face([A,D,(left,-.01,D[2]),(left,-.01,A[2])],STONE,LINE,(-1,0,0))
                    if j==div-1:garden.face([B,C,(right,-.01,C[2]),(right,-.01,B[2])],STONE,LINE,(1,0,0))
        band(edge(2.39),RIDGE,edge(CREST),RIDGE,STONE if sign<0 else GRASS,WARM,3)
        # The even stripes in the reference view are granite courses in a graded ramp.
        # A real curb remains at the foot, below the line of turf.
        for i in range(14):
            a=lerp(CREST,BANK,i/14)
            b=lerp(CREST,BANK,(i+1)/14)
            mid=lerp(a,b,.429)
            if sign<0:
                band(edge(a),lawn_height(a),edge(mid),lawn_height(mid),RAMP,(189,185,174),2,True)
                for t in (.16,.32,.48,.64,.80):
                    z0=lerp(edge(a),edge(mid),t)
                    y0=lerp(lawn_height(a),lawn_height(mid),t)+.0025
                    half=LANE-.047
                    garden.face([(-half,y0,-z0),(half,y0,-z0),(half,y0-.0016,-z0-.01),
                                 (-half,y0-.0016,-z0-.01)],EDGE,(107,106,101),UP)
                band(edge(mid),lawn_height(mid),edge(b),lawn_height(b),AGGREGATE,(149,147,139),1,True)
            else:
                # The back approach is turf in the reverse-angle walkaround.
                band(edge(a),lawn_height(a),edge(b),lawn_height(b),GRASS,(138,148,86),1,True)
        sill=TOE-.104 if sign==-1 else TOE
        band(edge(BANK),TOE,edge(EDGE_R)-.011,sill,STONE,COPING,3,True)
        band(edge(EDGE_R)-.011,sill,edge(EDGE_R),sill-.011,EDGE,WARM)
        band(edge(EDGE_R),sill-.011,edge(EDGE_R),.047,STONE,COPING,3)
        band(edge(EDGE_R),.047,edge(DRAIN_R),.047,AGGREGATE,(68,65,57))
        band(edge(DRAIN_R),.047,edge(DRAIN_R),WAY,STONE,COPING)
        band(edge(DRAIN_R),WAY,edge(DRAIN_R+.17),WAY,EDGE,COPING)
        band(edge(DRAIN_R+.17),WAY,edge(PARK_R-.143),WAY-.005,PAVER,(171,168,157))
        band(edge(PARK_R-.143),WAY-.005,edge(PARK_R),WAY,EDGE,COPING)
        band(edge(PARK_R),WAY,edge(PARK_R),-.012,STONE,LINE)
    debris=Batch('Observatory.GroundCover','dome','detail',CENTER)
    # 5134. Deep joints and the grooved outer face of the two
    # shoulders are visible above the darker circular drain.
    debris.part('Shoulder facing')
    for side in (-1,1):
        def outer(x,y,r):return (x*side,y,-sqrt(r*r-x*x))
        for j in range(21):
            x=1.043+j*.313
            f=clamp((x-LANE-.305)/.665)
            top=TOE-.104*(1-f)
            for k in range(4):
                a=.077+(top-.087)*k/4
                b=.077+(top-.087)*(k+.81)/4
                x1=x+.305
                debris.face([outer(x,a,11.482),outer(x1,a,11.482),outer(x1,b,11.482),outer(x,b,11.482)],
                            GRILLE,(98,94,86),(side*x*.083,0,-1))
    debris.part('Stone edge seals')
    for i in range(14):
        a=lerp(CREST,BANK,i/14)
        b=lerp(CREST,BANK,(i+1)/14)
        for side in (-1,1):
            def corner(r,s):return (side*s,lawn_height(r)+.005,-edge(r))
            debris.face([corner(a,.965),corner(a,1.009),corner(b,1.009),corner(b,.965)],JOINT,(98,97,93),UP)
    debris.part('Channel stones')
    rng=random.Random(1957)
    def leaf(r,a,y,s,k,rgb,lean):
        c=polar(r,a,y)
        rad=rng.uniform(-pi,pi)
        first=polar(s,rad,lean)
        side=polar(s*rng.uniform(.35,.62),rad+pi/2,0)
        left=sub(c,first);right=vadd(c,first)
        top=vadd(c,(0,.009,0))
        # Four sloping facets meet at a single spine. The low end enters
        # either the bed of the drain or the actual sloped turf.
        def seat(p,offset):
            x,_,z=p
            ground=.047 if k==AGGREGATE else lawn_height(sqrt(x*x+z*z))
            return (x,ground+offset,z)
        left=seat(left,-.0035);right=seat(right,.0045)
        for d in (side,scale(side,-1)):
            edge=seat(vadd(c,d),-.001)
            color=tint(rgb,rng.uniform(.88,1.05))
            for a,b in ((left,edge),(edge,right)):
                debris.face([a,top,b],k,color,UP)
    for i in range(435):
        r=rng.uniform(EDGE_R+.019,DRAIN_R-.023)
        a=rng.random()*tau
        rgb=rng.choice([(138,119,93),(94,84,78),(125,118,104),(160,152,137),(77,73,66)])
        leaf(r,a,.057,rng.uniform(.027,.072),AGGREGATE,rgb,.004)
    debris.part('Dry leaves along the toe')
    for sign in (-1,1):
        for i in range(47):
            angle=-pi/2+sign*rng.uniform(.081,.302)
            # Both ends touch the gravel channel, separate from the grass.
            leaf(rng.uniform(EDGE_R+.031,DRAIN_R-.034),angle,.062,
                 rng.uniform(.027,.068),AGGREGATE,rng.choice(((131,88,53),(156,104,61),(93,72,53))),.006)
    debris.part('Loose leaves')
    for i in range(208):
        a=rng.random()*tau;r=rng.uniform(4.,10.88)
        if abs(r*cos(a))<LANE+.11: continue
        leaf(r,a,lawn_height(r)+.01,rng.uniform(.019,.046),INSET,
             rng.choice([(148,112,68),(176,126,71),(140,114,75)]),.004)
    debris.part('Fine fescue')
    # Only a few tips reach the edge of the rough aggregate, primarily on
    # the lower half. They are planted outside the two granite shoulders.
    for sign in (-1,1):
        for i in range(57):
            x=sign*(LANE+rng.uniform(.009,.045))
            z=-rng.uniform(4.23,10.61)
            y=lawn_height(sqrt(x*x+z*z))-.01
            for j in range(3):
                debris.face([(x,y,z-.01),(x,y,z+.01),(x-sign*rng.uniform(.017,.082),
                     y+rng.uniform(.025,.081),z+.005*j)],GRASS,(153,156,93),(0,.1,0))
    for i in range(1130):
        a=rng.random()*tau;r=rng.uniform(3.,10.91)
        if abs(r*cos(a))<LANE+.04:continue
        h=lawn_height(r)-.012
        c=polar(r,a,h)
        angle=rng.random()*tau
        for j in range(2):
            u=polar(rng.uniform(.011,.023),angle+j*1.46,0)
            top=polar(rng.uniform(.024,.044),a+j*.82,rng.uniform(.035,.072))
            debris.face([sub(c,u),vadd(c,u),vadd(c,top)],GRASS,(147,151,91),
                        (0,.1,0),ao=(.73,.73,1.15))
def build():
    shelter()
    walk()
    return DOME
