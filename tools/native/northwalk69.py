"""Community Center north walk, as approached from both ends.

Plate numbers 070, 071, 076–083. The sequence 3929–3963 crosses
from A to E and turns back along the dining hall. The orthophoto puts
the long path on the same axis as the route past the sports hall.
"""
from math import sin,cos,pi
from random import Random

from community69 import STONE, WALL, EDGE, SHADOW, MULL, DARK, cap, pier
from detail67 import Plane, box, quad, paving, panel, curtain, blades, bins
from survey_parts52 import hedge, joints
from panels52 import glass

WEST=-35.768
EAST=-45.762
BACK=-43.116
WALK=-56.
DOOR=159.68865771812085
STEEL='a7acac'


def entry(a):
    # Keep the top light between the jambs. The narrow window over each
    # side light shares a mullion with the full-height glass behind it.
    for q in (-1,1):
        curtain(a,2.694*q,.415,1.211,1,[.106,2.633,3.146])
    glass(a,'twoPairs',4.097,.098,2.633,3.016,.566)
    a(0,3.177,1.562,7.536,.16,3.418,'90999a')
    a(0,3.19,3.264,7.546,.123,.064,'c2c5c2')
    a(0,3.079,1.773,7.492,.051,2.935,'5e6262')
    for i in range(6):a(-2.69+1.076*i,3.052,1.809,.013,.003,2.892,SHADOW)
    a(0,.085,1.223,4.631,.025,1.267,'404644')
    curtain(a,0,.39,6.604,5,[3.231,4.046,8.773,13.651,18.032])
    for i in range(6):a(-3.302+i*1.3208,10.615,.547,.043,14.81,.094,'c4c8c6')
    a(0,18.433,.298,6.673,.789,.511,'b7b8b3')


def masonry(a,left,right,base,top,d,back=.016):
    # Stagger the stone joints at the returns. Tie the outer skin to
    # the actual footprint, which steps back at the west end of the wing.
    w=right-left
    h=top-base
    u=-(left+right)/2
    n=max(1,round(h/.682))
    m=max(1,round(w/1.616))
    a(u,(top+base)/2,(d+back)/2,w,h,d-back,'d8d6cd')
    rng=Random(3958+int(left))
    for j in range(n):
        y=base+j*h/n
        if j:a(u,y,d+.004,w,.013,.009,'aaa79e')
        for k in range(m):
            x=left+w/m*(k+.47*(j%2))
            if x-left>.06:a(-x,y+.5*h/n,d+.005,.014,h/n,.01,'a8a49b')
            if rng.random()>.91 and right-x>w/m-.01:
                a(-x-w/m*.5,y+.5*h/n,d+.003,w/m-.022,h/n-.019,.004,'dbd6c6')
    for x in (left,right):
        a(-x,.5*(base+top),.5*(d+back),.012,h,d-back,'c4c1b7')
        for i in range(1,n):
            a(-x,base+i*h/n,(d+back)*.5,.021,.015,d-back,'96968e')


def louvre(a,x,y,w,h,d,pitch=.177):
    u=-x
    a(u,y,d-.081,w,h,.192,'242c2e')
    count=max(3,round(h/pitch))
    for j in range(count):
        v=y-h*.5+(j+.5)*h/count
        a(u,v,d+.046,w-.047,pitch*.42,.127,'687274')
        a(u,v+.022,d+.114,w-.047,.018,.019,'a2a39c')


def ribbon(a,left,right,n,base,glass_h,band_h,levels,d):
    w=right-left
    u=-(right+left)/2
    for j in range(levels):
        y=base+j*(glass_h+band_h)
        panel(a,u,y+band_h*.5,d+.076,w,band_h,n,1,'8f9190' if j!=1 else '888985')
        lo=y+band_h
        curtain(a,u,d,w,n,[lo,lo+.562,lo+glass_h],'83898a')
        a(u,lo+.57,d+.107,w,.026,.049,'343d41')
        a(u,lo+.585,d+.13,w,.013,.063,'a5acab')


def west(S,put):
    # 3958. From the right edge of the photograph, the stone corner,
    # a narrow slot, staggered stone, then glass within the stone hood.
    s=S()
    r=Plane(s,0,-34.219,0,-1)
    pier(r,-41.255,.577,.073,18.92,.773,-.117)
    curtain(r,-42.225,.385,1.355,1,[.147,4.103,8.825,13.43,18.428])
    masonry(r,42.901,52.167,.074,18.902,.838,-.147)
    curtain(r,-52.912,.168,1.5,1,[.152,4.103,8.825,13.43,18.428])
    # The west wall returns 1.55 m before it meets the recessed slot.
    side=Plane(s,53.638,0,-1,0)
    curtain(side,-35.152,.078,1.751,2,[.198,4.11,8.825,13.43,18.43])
    cap(r,-53.628,-40.973,18.717,.409,.897,-.103)
    a=Plane(s,0,WEST,0,-1)
    curtain(a,-54.994,.192,2.745,2,[.18,3.821,9.873,14.391,18.142])
    for x in (52.912,54.311,55.674):
        frame=r if x==52.912 else a
        d=.356 if frame==r else .391
        for h in (4.331,9.261,14.011):
            panel(frame,-x,h,d,1.348,.755,2,1,'878986')
            for j in range(8):frame(-x,h-.289+.083*j,d+.039,1.315,.019,.026,'525756')
    pier(a,-56.437,.681,.084,18.916,1.153,-.084)
    cap(a,-56.48,-53.62,18.501,.777,1.191,-.064)
    # From the north branch, stop flush with both the door and walk.
    paving(Plane(s,60,WEST,0,-1),0,9.226,6.706,18.358,.073,1.146,.714,c='bbb8b0')
    put('fw62West',s,53,-35,44)
    # 071 and 3959. The return at the gate is deeper than the grey spandrels.
    s=S()
    a=Plane(s,0,WEST,0,-1)
    left=64.492
    right=86.805
    pier(a,-63.915,1.16,4.098,18.957,1.451,-.091)
    pier(a,-87.364,1.142,4.105,18.958,1.434,-.066)
    cap(a,-86.831,-64.467,4.304,.617,1.459,-.126)
    cap(a,-88.082,-63.296,18.325,1.237,1.455,-.129)
    ribbon(a,left,right,14,4.61,2.887,1.485,3,.397)
    curtain(a,-75.545,.218,24.456,17,[.096,2.827,4.063])
    for q in (64.093,87.216):a(-q,2.127,.429,.382,4.086,.879,'999d9d')
    a(-75.635,4.039,.968,24.047,.082,1.094,SHADOW)
    curtain(a,-88.704,.208,1.57,1,[.16,4.22,8.727,13.394,18.737])
    pier(a,-89.799,.695,.099,18.934,1.091,-.045)
    from entries80 import cc_west
    cc_west(a)
    put('fw67WestBays',s,77,-36,44)
    s=S()
    a=Plane(s,0,WEST,0,-1)
    masonry(a,90.132,119.351,.078,17.735,.484,-.11)
    panel(a,-104.746,18.267,.535,29.292,1.138,16,1,'a5aaac')
    # The two vertical air inlets turn the corner on the same course.
    louvre(a,91.015,10.411,.932,13.693,.576,.178)
    louvre(a,117.942,11.747,1.082,11.636,.559,.193)
    louvre(a,101.996,2.528,3.688,1.107,.564,.118)
    for u in (92.041,94.381):
        a(-u,1.052,.716,.91,1.242,.494,'a59f90')
        a(-u,1.052,.979,.847,1.166,.037,'aaa89e')
        a(-u,1.052,1.,.018,1.149,.019,'595d5a')
        for q in (-1,1):a(-u+q*.052,1.076,1.026,.019,.197,.036,DARK)
    # 3960. The sloping top falls towards the bicycles and folds back
    # at the wall. Every upright has a matching rafter on the slope.
    x0=96.537
    dx=.894
    d0=.568
    d1=2.467
    def high(i):return .87+.112*i
    def low(i):return .602+.077*i
    for j in range(13):
        u=-x0-j*dx
        a(u,.5*low(j),d1,.054,low(j),.063,'515d5f')
        a.line('70787b',(u,low(j),d1),(u,high(j),d0),.036,6)
        if j==12:
            for v in (0,12):
                q=-x0-v*dx
                quad(s,'62737a',[a.p(q,h,d) for h,d in
                     ((.071,d0),(.071,d1),(low(v),d1),(high(v),d0))],both=True)
            break
        quad(s,'536e79',[a.p(x,h,d) for x,h,d in
             ((u,high(j),d0),(u,low(j),d1),(u-dx,low(j+1),d1),(u-dx,high(j+1),d0))],both=True)
        quad(s,'637b84',[a.p(x,h,d1) for x,h in
             ((u,.047),(u,low(j)),(u-dx,low(j+1)),(u-dx,.047))],both=True)
    for d,h in ((d1,low),(d0,high)):
        a.line('545b5b',(-x0,h(0),d),(-x0-12*dx,h(12),d),.048)
    a(-x0-6*dx,.093,d1,12*dx,.119,.128,'666b68')
    put('fw62Service',s,104,-37,44)


# Measured from the aisle, not the stone facade. A bicycle's local long
# axis is X, a scooter's is Z. Their yaw differs by a quarter turn.
RACK_Z=-42.249
FRONT=-44.018
REAR=-40.561
START=64.378
SLOT=2.441
END=START+13*SLOT


def parking(S,put,flat):
    rng=Random(3959)
    def bikes():
        tag=rng.choices(('bicycleGraphite','bicycleSilver','bicycle','bicycleOchre'),
                        (6,5,1,1))[0]
        return flat.setdefault(tag,[])
    # End on the left of the door when facing south. This is one
    # continuous canopy with two materials at the change of use.
    for idx,(begin,end) in enumerate(((0,10),(10,13))):
        s=S()
        roof=S()
        centre=START+SLOT*(begin+end)/2
        for j in range(begin,end):
            x=START+SLOT*j
            for k in range(2):
                x0=x+k*SLOT*.5+.019
                x1=x0+SLOT*.5-.038
                quad(roof,'87908d',[(x0,2.616,REAR),(x1,2.616,REAR),
                                    (x1,2.379,FRONT),(x0,2.379,FRONT)])
                s.reed('b2b7b4',(x0,2.614,REAR),(x0,2.379,FRONT),.024,6)
            for h,z in ((2.588,REAR),(2.348,FRONT)):
                box(s,'929996',x+SLOT*.5,h,z,SLOT,.093,.091)
                box(s,'c2c6be',x+SLOT*.5,h+.044,z-.039,SLOT,.028,.108)
            # Angled silver rails, capped with a green end on approach.
            box(s,'868e8c',x+SLOT*.5,1.051,FRONT+.042,SLOT,.119,.091)
            box(s,'b5b8b3',x+SLOT*.5,1.117,FRONT+.04,SLOT,.021,.097)
            if j<6 or j>9:
                for k in range(3):
                    mid=x+SLOT*((k+.5)/3)
                    for v in (-.093,.093):
                        s.reed('83898b',(mid+v,.037,RACK_Z+.257),(mid+v,.541,RACK_Z+.793),.024,6)
                    box(s,'a1a7a3',mid,.536,RACK_Z+.789,.222,.06,.066)
                    if (j,k) in ((0,0),(1,1),(3,2),(5,0),(11,2),(12,1)):continue
                    if j<6:
                        bikes().append([mid,.058,RACK_Z+.311,rng.uniform(.91,1.044),-pi/2+rng.uniform(-.054,.054)])
                    else:
                        flat['fwScoot'+str((j+k)%4)].append([mid,.058,RACK_Z+.244,rng.uniform(.879,1.036),rng.uniform(-.062,.062)])
                        if (k+j)%2==0:
                            box(s,'434948',mid,.851,RACK_Z-.406,.464,.31,.388)
                            box(s,'a9a9a2',mid,.974,RACK_Z-.406,.469,.043,.404)
        for j in range(begin,end+int(end==13)):
            x=START+SLOT*j
            c='44645d' if j==0 else 'aab0b2'
            # The post bends at its head, then rejoins the roof rail.
            z=FRONT+.045
            s.disk('7a8282',x,.098,z,.119,.096,n=10)
            s.disk('a0a5a6',x,1.131,z,.074,2.095,n=10)
            pts=[(x,2.155+.197*sin(i*pi/8),z+.203*(1-cos(i*pi/8))) for i in range(5)]
            pts.append((x,2.545,REAR))
            for a,b in zip(pts,pts[1:]):s.reed(c,a,b,.068,8)
            if j in (0,13):s.reed(c,(x,2.397,FRONT),(x,2.632,REAR),.061,7)
            if j%2==0 or j==13:
                s.reed('959e9f',(x,1.755,z),(x,2.413,z+.971),.042,6)
        if not idx:
            # Paired bins in the gap between the branch and the bike rack.
            bins(Plane(s,64.029,-43.518,0,-1),0,0,.068)
        put('fw67GuardBikes'+str(idx),roof,centre,RACK_Z)
        put('fw62Bikes'+str(idx),s,centre,RACK_Z,38)
    s=S()
    # Bikes next to the stone end wall are in the open. They do not
    # share a second copy of the canopy or block the door approach.
    for j in range(7):
        x=42.814+j*1.928
        for q in (-1,1):
            s.reed(STEEL,(x-.641,.042,-37.607+.092*q),(x-.415,.597,-37.607+.092*q),.024,6)
        s.reed(STEEL,(x-.415,.597,-37.699),(x-.415,.597,-37.515),.024,6)
        if j!=4:bikes().append([x,.055,-37.599,rng.uniform(.944,1.03),rng.uniform(-.07,.07)])
    for j in range(8):
        x=55.813-j*.793
        z=-43.011+.051*cos(j)
        for q in (-1,1):
            s.reed(STEEL,(x+.092*q,.042,z),(x+.316+.092*q,.622,z+.621),.025)
        s.reed('a7aeae',(x+.224,.622,z+.621),(x+.408,.622,z+.621),.024)
        if j!=5:bikes().append([x+.104,.052,z+.199,rng.uniform(.862,1.045),-1.057+rng.uniform(-.061,.061)])
    put('fw69OpenRacks',s,50,-40,38)
    for low,prefix in ((False,''),(True,'far')):
        s=S()
        hedge(s,(64.046,-44.696),(95.877,-44.696),.922,.451,7077,
              ('555d23','767c37','8a913c','696d28','5c6635','8b873d'),low)
        if not low:
            for i in range(84):
                x=64.079+i*.38
                s.reed('50402e',(x,.022,-44.754),(x+.058,.283,-44.956),.013,4)
        put(prefix+'fw69ParkingHedge',s,80,-45,51)


# East/west path limits meet the cross path and the first paving bay
# in front of the sports hall. Keep the surface joints parallel across
# the covers, as in 3953–3955. The small corners sit *in* the pavement.
X0=37.551
X1=206.989
HALF=1.823
EDGES=(WALK-HALF,WALK+HALF)
LIDS=((80.47,-.368),(101.558,.483),(133.12,-.387),(189.4,.411))


def cover(a,x,z):
    for q in (-1,1):
        a(x+q*.404,.075,z,.018,.008,.824,'595b59')
        a(x,.075,z+q*.404,.794,.008,.018,'595b59')
        for sign in (-1,1):
            def pt(u,v):
                return a.p(x+q*u,.081,z+sign*v)
            from survey_parts52 import tone
            a.s.facet([pt(.394,.394),pt(.394,.236),pt(.236,.394)],
                      [tone('797b78',1.)]*3,[(0,1,2),(2,1,0)])
            a.s.disk('343836',*a.p(x+q*.345,.083,z+sign*.345),.015,.005,n=8)


# Widths here are the actual breaks in the grass edges, including
# the slopes into the side alleys. The disabled takeaway has no spur.
BRANCHES=((38.021,3.697,-59.996,EDGES[0]),
          (88.971,3.53,-58.469,EDGES[0]),
          (102.071,3.323,-64.639,EDGES[0]),
          (148.,3.838,-59.971,EDGES[0]),
          (121.344,3.808,EDGES[1],-35.802),
          (DOOR,4.185,EDGES[1],EAST-.273))
# Coverage in metres, split where the parking aisle meets the door.
PAVEMENT=((40.966,56.647,-44.387,-34.773),
          (63.353,95.987,-44.217,-35.756),
          (96.012,108.712,-39.994,-38.262),
          (108.71,119.44,-44.349,-35.791))


def walk(S,put,flat):
    # The old secondary walk was a second strip 4.65 m to the south.
    # Replace both its boards and the short instanced slabs underneath.
    for k,test in (
        ('fwPath320',lambda x,z:37.<x<208 and abs(z-WALK)<.008),
        ('fwGrate',lambda x,z:37.<x<207 and abs(z+54.8)<.019),
        ('fwWell',lambda x,z:37.<x<207 and abs(z-WALK)<.011),
        ('fw43Slot',lambda x,z:145.<x<207 and abs(z+55.14)<.01),
        ('fwBorder0',lambda x,z:40.<x<80 and abs(z+49.)<.01),
        ('fwPath380',lambda x,z:abs(x-148.)<.02 and abs(z+58.5)<.01)):
        flat[k][:]=[v for v in flat[k] if not test(v[0],v[2])]
    length=(X1-X0)/6
    # Stop the kerbs at every doorway. In particular do not leave a
    # metal line across 51, across the two dorms or across the link.
    cuts=[[(x-.5*w,x+.5*w) for x,w,u,v in BRANCHES if abs((v,u)[i]-z)<.01]
          for i,z in enumerate(EDGES)]
    from crossing69 import AXIS,SPAN,RADIUS
    cuts[0].append((AXIS-SPAN-RADIUS,AXIS+SPAN+RADIUS))
    cuts[1].append((56.647,63.353))
    for i in range(6):
        low=X0+i*length
        high=low+length
        x=(low+high)*.5
        s=S()
        a=Plane(s,0,WALK,0,1)
        paving(a,x,0,length-.002,2*HALF,.074,1.164,.608,c='a6a6a3')
        for j,k in enumerate((-1,1)):
            l=low
            for u,v in sorted(cuts[j])+[(high,high)]:
                if u>l:
                    h=min(high,u)
                    if h-l>.021:
                        a(.5*(l+h),.044,k*(HALF+.019),h-l-.004,.061,.046,'868783')
                l=max(l,v)
                if l>=high:break
        for xx,v in LIDS:
            if low<=xx<high:cover(a,xx,v)
        put('fw67NorthWalk'+str(i),s,x,WALK,28)
    for j,spurs in enumerate((BRANCHES[:3],BRANCHES[3:])):
        s=S()
        for x,w,u,v in spurs:
            a=Plane(s,x,0,0,1)
            paving(a,0,(u+v)*.5,w,v-u-.003,.073,.68,1.036,c='bebbb3')
        put('fw69WalkBranches'+str(j),s,83.+56*j,-56,28)
    for j,runs in enumerate((PAVEMENT[:2],PAVEMENT[2:])):
        s=S()
        for l,r,u,v in runs:
            a=Plane(s,0,0,0,1)
            paving(a,(l+r)*.5,(u+v)*.5,r-l-.016,v-u-.006,.054,1.105,.789,c='a7a6a0')
        put('fw69CycleApron'+str(j),s,66+40*j,-39,28)


def surfaces(lawn,street,uv):
    def rect(l,z,r,v,g):
        lawn.rectangle((uv(l,z),uv(r,v)),g)
        street.rectangle((uv(l,z),uv(r,v)),0)
    rect(38.521,-64.449,135.1,-43.975,255)
    rect(135.11,-71.136,203.7,-46.074,255)
    rect(136.1,-64.388,143.417,-62.355,0)
    rect(144.984,-71.48,150.851,-58.173,0)
    rect(36.99,EDGES[0]+.099,207.063,EDGES[1]-.099,0)
    rect(56.64,-54.69,63.31,-35.698,0)
    rect(128.51,-52.468,203.41,-45.287,255)
    rect(163.11,-45.743,201.38,-43.474,255)
    rect(96.121,-46.977,108.645,-39.96,255)
    rect(108.067,-44.453,123.137,-35.491,0)
    rect(40.957,-44.296,56.767,-34.252,0)
    rect(63.124,-44.328,96.063,-35.96,0)
    rect(87.29,-64.543,90.607,-57.71,0)
    for x,w,u,v in BRANCHES:rect(x-w*.48,u,x+w*.48,v,0)
    rect(39.844,-53.872,42.22,-44.09,255)
    import crossing69
    crossing69.surfaces(lawn,street,uv)


def obstacles(mask,x,z):
    def rect(l,u,r,v,ok):
        mask[(x>l)&(x<r)&(z>u)&(z<v)]=ok
    # Remove collision remnants from the old orthogonal plantings and
    # overhead shelter, then stamp the new supports and docking positions.
    rect(38.,EDGES[0]-.18,207.01,EDGES[1]+.18,1)
    for a,w,u,v in BRANCHES:
        rect(a-w*.46,u+.09,a+w*.46,v-.108,1)
    rect(56.728,EDGES[1]-.73,63.299,-36.671,1)
    rect(63.402,-40.767,96.043,-36.258,1)
    rect(41.667,-38.289,55.655,-36.668,0)
    rect(49.444,-43.737,56.558,-41.901,0)
    rect(63.426,-45.161,96.366,-40.932,0)
    rect(96.463,-38.376,107.373,-35.748,0)
    rect(91.467,-36.862,94.889,-35.75,0)
    rect(108.044,-46.86,117.219,-45.117,0)


def heights(grid):
    import crossing69
    crossing69.heights(grid)
    # The walk and side paths are flush. Drop the apron to the cycle
    # parking surface over the last two joints, without a collision lip.
    for i in range(round(X0*4),round(X1*4)+1):
        x=i*.25
        for j in range(-232,-215):grid[8192*i+j]=74
        if 56.68<x<63.33:
            for j in range(-217,-144):grid[8192*i+j]=73
        for xx,w,u,v in BRANCHES:
            if abs(x-xx)<w*.5:
                for j in range(round(4*u),round(4*v)+1):
                    if abs(j*.25-WALK)<HALF+.105:continue
                    grid[8192*i+j]=73
        for l,r,u,v in PAVEMENT:
            if l<x<r:
                for j in range(round(u*4),round(v*4)+1):
                    grid[8192*i+j]=54


def east_door(a):
    # 3933. Silver jambs stop under the projecting stone beam.
    # The former high white portal cut through the third row of glazing.
    glass(a,'twoPairs',4.272,.093,2.518,3.177,.397)
    for q in (-1,1):
        curtain(a,2.472*q,.175,.589,1,[.125,2.551,3.197])
        a(q*2.168,1.632,.492,.066,3.12,.228,'a2a9a9')
    curtain(a,0,.187,5.558,4,[3.177,3.961])
    a(0,.054,1.023,4.294,.069,1.969,'aaa99f')
    a(0,.101,1.162,3.823,.029,1.131,'434744')
    for i in range(19):a(0,.119,.666+.054*i,3.761,.009,.014,'696965')


def east(S,put):
    # The two roofs are staggered by 2.65 m. Do not project the
    # second elevation into the lawn to make the faces coplanar.
    for j,(left,right,z,n) in enumerate(((129.853,162.537,EAST,19),(162.541,201.477,BACK,23))):
        s=S()
        a=Plane(s,0,z,0,-1)
        middle=(left+right)*.5
        span=right-left
        if j:
            curtain(a,-middle,.207,span,n,[.147,3.11,3.976],'747b7a')
        else:
            curtain(a,-143.381,.158,27.042,16,[.128,3.114,3.967],'828a8a')
        if j:
            a(-middle,.122,.122,span,.213,.299,'555853')
        else:
            a(-143.382,.122,.122,27.043,.213,.299,'555853')
        cap(a,-right,-left,4.15,.471,1.826,-.12,'cccac1')
        # Deep bronze-grey spandrels and uninterrupted transoms.
        ribbon(a,left,right,n,4.389,3.246,2.493,3,.392)
        panel(a,-middle,22.428,.486,span,1.643,n,1,'757879')
        cap(a,-right-.026,-left+.026,23.397,.292,.931,-.129)
        a(-middle,4.405,1.428,span,.064,.802,'dbd7cc')
        for i in range(n+1):
            u=-left-span*i/n
            a(u,2.021,.319,.059,3.637,.124,'767e7e')
            a(u,22.428,.517,.017,1.626,.028,'525554')
        put(('fw67EastNorth' if not j else 'fw69EastReturn'),s,middle,z,44)
    s=S()
    a=Plane(s,162.531,0,1,0)
    curtain(a,44.479,.287,2.712,2,[.143,3.161,3.917])
    ribbon(a,-45.882,-43.128,2,4.389,3.246,2.493,3,.344)
    panel(a,44.473,22.421,.419,2.731,1.639,2,1,'777978')
    cap(a,43.127,45.818,4.154,.471,1.851,-.093)
    cap(a,43.112,45.83,23.397,.29,.939,-.086)
    # The exposed outside corner continues on both faces.
    for h,t,d,c in ((4.15,.466,1.819,'cdcdc6'),(23.397,.29,.928,STONE)):
        a(45.778+d*.5,h,d*.5,d,t,d,c)
        a(45.778+d*.5,h-t*.5-.015,d*.5,d,.034,d,SHADOW)
    # Narrow vertical reveals on the terminating bay. The sports
    # building beyond already has its own tall ribs in the base mesh.
    a=Plane(s,0,BACK,0,-1)
    for j in range(7):
        x=192.329+1.512*j
        a(-x,13.752,.666,.103,18.616,1.236,'a6aaa6')
        a(-x,13.751,1.293,.077,18.606,.051,'d3d2ce')
    put('fw69EastEnds',s,177,-45,44)


# Spacing is irregular, with deliberate gaps at 51, 43, the locker
# aisle, the athletics road and the path to the glass door in 3956.
DINING=(
    (44.93,-50.35),(51.327,-50.16),(55.114,-50.49),
    (66.251,-50.66),(72.375,-50.132),(78.393,-50.443),
    (84.11,-50.55),(90.691,-50.93),(97.387,-50.614),
    (104.131,-50.76),(110.57,-50.31),(116.306,-50.214))
DORMS=(
    (42.426,-59.92),(48.544,-60.198),(54.411,-60.303),
    (60.873,-60.114),(67.016,-60.21),(73.252,-60.57),(79.624,-59.972),
    (84.186,-60.199),(94.558,-60.27),(98.37,-60.326),
    (107.218,-60.438),(113.993,-60.181),(120.176,-60.021),
    (126.993,-60.434),(133.665,-60.674),(141.733,-60.65),
    (155.687,-61.71),(162.873,-61.331),(169.026,-61.253),
    (176.552,-61.432),(183.191,-61.448),(190.271,-61.232),
    (197.378,-61.209),(203.213,-61.406))
# At the turn in 3933 the south side is open grass and low shrubs.
RETURNS=((133.571,-51.36),(166.308,-51.268),(195.558,-49.691),(201.567,-49.881))
# Slender white poles visible in 3939, 3944, 3957 and 3961.
LAMPS=((96.527,-59.257),(124.397,-59.424),(187.035,-60.854))
PLANTED=DINING+DORMS+RETURNS


def rows(flat):
    from study69 import add_tree
    from clearance67 import discard_sites
    def drawn(x,z):
        return ((39.08<x<135.481 and -66.533<z< -39.029) or
                (135.481<=x<214.5 and -71.429<z< -42.68))
    discard_sites(flat,drawn)
    for k in ('bench','rack','bicycle','bicycleOchre','bins','vending','fw42Hedge'):
        if k in flat:flat[k][:]=[r for r in flat[k] if not (r[2]< -57.807 and drawn(r[0],r[2]))]
    for i,(x,z) in enumerate(PLANTED):
        if (x,z) in RETURNS[-2:]:
            add_tree(flat,0,x,z,1.098-.132*(i%2),2.399*i,'fw50Wash')
            continue
        family=4 if i%6!=1 else 3
        scale=1.222+.099*cos(1.037*i)+.123*sin(.836*i)
        if family==3:scale*=.94
        angle=i*2.399+sin(i*1.61)
        # One transform keeps limewash, ties and lower trunk together
        # as the mesh switches between near and distant crowns.
        add_tree(flat,family,x,z,scale,angle,'fwFineTree')
    for x,z in LAMPS:
        flat['fwWhiteLamp'].append([x,0,z,.947,-1.571])


BUSH=('213c23','39522d','647037','344c26','46613c','748049')
LEMON=('546a2e','869044','929634','657032','698332','a6a551')
CREEP=('485032','5f663b','706d45','565433','585a39','6c7044')


def broadleaf(s,x,z,h,rng,low):
    # Broad glossy leaves, not a clipped grass mound. The tip turns
    # down beside a lighter central rib, with dark shoots behind it.
    s.bough((x,h*.45,z),.521,.476*h,*BUSH[:3],rng.random()*pi,True)
    for j in range(5 if low else 12):
        a=j*2.399+rng.uniform(-.227,.227)
        p=x+.235*cos(a),h*rng.uniform(.41,.836),z+.308*sin(a)
        if not low:s.reed('52452f',(x,h*.223,z),p,.014,4)
        for k in range(2 if low else 4):
            u=a+.713*k
            s.leaf(rng.choice(BUSH),p,u,rng.uniform(.267,.364),rng.uniform(.022,.249),.089,.028)


def evergreen(S,put):
    for j,(l,r,z) in enumerate(((129.883,141.843,-47.495),(150.887,156.963,-47.121),
                                (163.795,181.806,-44.657),(181.797,199.802,-44.632))):
        for low,prefix in ((False,''),(True,'far')):
            s=S()
            rng=Random(3933+j)
            x=l+.318
            while x<r-.171:
                broadleaf(s,x,z+.214*sin(x*1.793),.922+.176*sin(x*2.174)+.051*cos(x),rng,low)
                x+=.829
            put(prefix+'fw69EastEvergreen'+str(j),s,(l+r)/2,z,51)
    for j,(x,z,end) in enumerate(((156.892,-52.46,132.039),(162.385,-52.817,171.409),
                                  (191.574,-52.862,201.768))):
        for low,prefix in ((False,''),(True,'far')):
            s=S()
            q=1 if end>x else -1
            tx=x+q*1.148
            # Return the trimmed hedge into the branch, with a small
            # tangential radius at the outside edge visible in 3935.
            hedge(s,(end,z),(tx,z),.995,.485,3900+j,LEMON,low)
            if j!=2:
                hedge(s,(x,z+1.148),(x,z+4.64),.988,.493,3935+j,LEMON,low)
                for k in range(6):
                    u=(k+.5)*pi/12
                    s.bough((tx-q*1.148*sin(u),.249,z+1.148*(1.-cos(u))),
                           .491,.264,*LEMON[:3],u,low)
            put(prefix+'fw69EastVerge'+str(j),s,.5*(x+end),z,51)


def solids(mask,x,z):
    import crossing69
    crossing69.blocks(mask,x,z)
    # Derive tree collision from the exact same survey as the canopy.
    # No former stem positions are left as obstacles.
    mask[(abs(x-104.158)<.19)&(abs(z+58.764)<.422)]=0
    mask[(abs(x-102.071)<1.92)&(z< -64.136)&(z> -64.89)]=0
    for l,r,v in DORM_BEDS:
        mask[(x>l)&(x<r)&(abs(z-v)<.552)]=0
    mask[(x>92.04)&(x<99.919)&(abs(z+62.128)<.764)]=0
    for xx,zz in PLANTED+LAMPS:
        mask[(x-xx)**2+(z-zz)**2<(.318 if (xx,zz) in LAMPS else .402)**2]=0
    for l,r,u,v in ((129.947,157.564,-48.216,-45.702),(163.426,200.304,-45.562,-43.091),
                    (131.952,156.962,-52.942,-51.929),(162.429,171.242,-53.273,-52.271),
                    (191.708,201.594,-53.247,-52.331)):
        mask[(x>l)&(x<r)&(z>u)&(z<v)]=0
    for x0 in (156.89,162.389):
        mask[(abs(x-x0)<.481)&(z> -52.563)&(z< -48.113)]=0


def dorm(S,put):
    # 3949 and 3952. The blue glass comes down to the lawn inside the
    # breaks in the stone faces. The ceiling above the columns is inset.
    for i,(z,x,lo,hi) in enumerate(((-64.698,106.202,105.036,107.366),
                                    (-71.534,188.88,187.72,190.014))):
        s=S()
        a=Plane(s,0,z,0,1)
        curtain(a,x,.041,hi-lo,2,[.123,4.197,8.906,13.607,18.235,22.888],'929999')
        for y in (4.345,9.026,13.683,18.371):
            a(x,y,.115,hi-lo,.393,.028,'606b6d')
            a(x,y+.168,.163,hi-lo,.021,.059,'909993')
        for q in (lo,hi):
            a(q,11.534,.053,.076,22.909,.297,'71797c')
        put('fw69StairGlass'+str(i),s,x,z,44)
    s=S()
    a=Plane(s,102.071,-64.698,0,1)
    # 3956 is an exterior-only pair. The active E door is still number
    # 43 in the next bay. There is no second interior or duplicate trigger.
    glass(a,'pair',2.133,.086,2.67,3.231,.419)
    for q in (-1,1):
        curtain(a,q*1.606,.251,1.044,1,[.131,2.657,3.244])
        a(q*1.122,1.653,.462,.071,3.164,.214,'9da4a4')
    curtain(a,0,.277,4.373,4,[3.236,4.131])
    a(0,.083,.781,2.81,.044,1.176,'aaa69c')
    a(0,.108,1.154,2.13,.019,1.024,'515451')
    for j in range(6):a(0,.119,.774+j*.143,2.079,.009,.041,'363b3b')
    a(-1.943,.279,3.94,.114,.557,.112,'444b4d')
    a(-1.943,.512,3.94,.119,.044,.117,'d4d1bb')
    # The side face and base of the narrow metal directory are visible
    # in the turn from 3954 to 3956. It is outside the paving.
    b=Plane(s,104.158,-58.764,1,0)
    for q in (-1,1):
        b(q*.328,.878,0,.062,1.749,.171,'7c7771')
    b(0,.874,0,.602,1.73,.152,'686866')
    b(.372,.871,0,.025,1.684,.138,'213d68')
    b(0,1.237,.079,.561,.691,.017,'b9b7ae')
    for j in range(6):
        b(-.037,1.447-j*.081,.092,.316+.026*(j%3),.011,.012,'686b6d')
    b(0,.014,.012,.826,.047,.292,'54524d')
    put('fw69DormAccess',s,103,-62,44)


# 3945–3962. Set loose clumps of Miscanthus off the building line.
# The light heads reach about halfway up the dark ground-floor lights.
# The short grass in the foreground must not conceal the stems.
REEDS=((92.553,-62.186),(93.334,-62.199),(94.064,-62.484),(94.233,-61.561),
       (95.043,-62.277),(95.582,-61.657),(96.449,-62.127),(97.137,-61.568),
       (97.801,-62.352),(98.514,-61.786),(99.358,-62.179))
DORM_BEDS=((44.312,66.034,-62.353),(66.542,80.995,-62.237),
           (104.314,119.341,-62.465),(119.754,134.092,-62.209),
           (160.583,176.169,-68.238),(176.106,186.839,-68.416),
           (190.306,204.683,-68.741))


def tufts(s,x,z,k,low):
    rng=Random(k)
    h=1.817+rng.uniform(-.106,.271)
    for j in range(17 if low else 52):
        u=j*2.399+rng.random()*.31
        r=.188+.227*rng.random()
        d=h*(1.039-r)*rng.uniform(.885,1.381)
        p=x+.237*cos(u),.028,z+.247*sin(u)
        q=p[0]+.411*r*cos(u),.6*d,p[2]+.411*r*sin(u)
        hue=rng.choice(('4e6234','465324','718349','5c6436','777941','888452'))
        s.leaf(hue,p,u,.459*r,.633*d,.025,.01)
        s.leaf(hue,q,u,.895*r,.342*d,.022,.017)
    for j in range(4 if low else 15):
        t=2.399*j
        # The ears lean outwards and south, with finer straw at the tip.
        l=h*rng.uniform(.847,1.09)
        u=.237*cos(t)
        v=.138+.178*sin(t)
        start=x+.796*u,.034,z+.688*v
        end=x+1.27*u,.824*l,z+1.12*v
        tip=x+1.42*u+.045,l,z+1.667*v
        s.reed('a8985b',start,end,.008,4)
        s.reed('c9b874',end,tip,.015 if low else .009,4)
        for j in range(3 if low else 9):
            f=j/(4. if low else 9.)
            p=tuple(i+(k-i)*f for i,k in zip(end,tip))
            s.leaf(rng.choice(('b5a16b','ccb67a','c5b17e','e0cc96','e1cf9c')),
                   p,2.399*j+t,.073-.051*f,.106-.022*f,.023-.014*f,.004)


def plumes(S,put):
    for low,prefix in ((False,''),(True,'far')):
        s=S()
        for i,(x,z) in enumerate(REEDS):tufts(s,x,z,3961+i,low)
        put(prefix+'fw67Plumes',s,96,-62,51)
    for j,(l,r,z) in enumerate(DORM_BEDS):
        for low,prefix in ((False,''),(True,'far')):
            s=S()
            rng=Random(3943+j)
            x=l+.371
            while x<r-.122:
                h=.793+.112*sin(2.316*x)+.1*cos(1.88*x)
                zz=z+rng.uniform(-.29,.28)
                s.bough((x,h*.5,zz),.718,h*.494,'263925','4d7036','798746',x,low)
                if not low:
                    for k in range(21):
                        t=k*2.399+x
                        p=x+.345*cos(t),h*.674,zz+.45*sin(t)
                        s.leaf(rng.choice(LEMON),p,t,.341,h*.216,.082,.061)
                x+=rng.uniform(.645,.981)
            put(prefix+'fw69DormHedge'+str(j),s,(l+r)*.5,z,51)
    # Winter leaf litter and upright clumps under the braced trees. Stop
    # at the paving boundary, then resume beyond each entry.
    for j,trees in enumerate((DINING[:6],DINING[6:],DORMS[:8],DORMS[8:16],DORMS[16:])):
        for low,prefix in ((False,''),(True,'far')):
            s=S()
            for i,(x,z) in enumerate(trees):
                rng=Random(3024+97*j+i)
                for k in range(29 if low else 113):
                    a=2.399*k
                    d=.274+rng.random()*1.828
                    xx=x+d*cos(a)
                    zz=z+d*sin(a)*.689
                    if abs(zz-WALK)<HALF+.137:continue
                    if 136<xx<160 and zz<WALK:
                        from crossing69 import on_turn
                        if on_turn(xx,zz,.25):continue
                    if any(abs(xx-rx)<.5*w+.182 and u-.206<zz<v+.206 for rx,w,u,v in BRANCHES):continue
                    if abs(xx-60)<3.57 and zz>WALK:continue
                    h=(.054+.13*((k*.9163)%1))*(.557 if j<2 else 1.126)
                    if j==4 and i<3 and k%4==0:
                        palette=('7d3e2b','92432c','ac5137','983932')
                    elif j<2:
                        palette=('736141','7a6d45','615833','555838','857447')
                    else:
                        palette=('a78b55','786735','92743d','b69960','bda97a','a99e69')
                    for t in range(3 if low else 6):
                        s.leaf(rng.choice(palette), (xx,.005,zz), a+1.04*t,
                               rng.random()*.127+.078,h*rng.uniform(.57,1.413),
                               .017 if low else .009,.006)
            put(prefix+'fw69OldGrass'+str(j),s,sum(p[0] for p in trees)/len(trees),trees[0][1],51)
