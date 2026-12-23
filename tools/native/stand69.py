"""East grandstand outside aisle, from 3582, 3635 and 3636–43.

The back of the first bank is at z=-196, the players tunnel near -140.
Looking back at the buried stair places the stadium on the left.
"""
from math import cos,sin,pi
from random import Random
from survey_parts52 import Plane,box,quad,hedge,tile
from detail67 import bins,register_walk
from study69 import add_tree,OCHRE,COPPER
from stands67 import BACK_PIT

# Whitewashed small evergreen trees against the perforated metal and
# open winter trees on the outside. Gap in front of each service recess.
CLOSE=((380.154,-86.354,0,.737),(380.091,-91.041,0,.799),
       (380.071,-96.669,0,.767),(380.093,-102.363,0,.706))
VERGE=((384.083,-134.821,4,.743),(384.353,-145.631,4,.815),
       (384.517,-151.422,4,.843),(384.13,-157.618,2,.781),
       (384.361,-164.631,4,.811))
SLIM=((380.794,-88.436),(380.738,-100.182))
OUTER=((384.911,-132.431),(384.939,-149.514))


def surfaces(lawn,street,uv):
    for pen in (lawn,street):
        pen.rectangle((uv(378.173,-202.01),uv(385.914,-75.31)),0)
    for a,b,x,z in ((378.259,-104.94,380.96,-83.968),
                    (378.245,-117.251,380.881,-114.159),(378.434,-135.,379.138,-131.06),
                    (380.563,-136.824,385.83,-130.246),(380.841,-193.668,385.83,-143.087)):
        lawn.rectangle((uv(a,b),uv(x,z)),255)
    for pen in (lawn,street):
        pen.rectangle((uv(363.382,-205.721),uv(378.526,-196.01)),0)
    for b in (-177.416,-151.889,-113.166):
        lawn.rectangle((uv(379.566,b),uv(386.11,b+2.101)),0)


def blocks(mask,x,z):
    # Under-section of the old stair at -92.3 now belongs to the walk.
    mask[(x>378.989)&(x<385.087)&(z>-190.176)&(z<-80.144)]=1
    a,b=BACK_PIT
    mask[(abs(x-a)<1.565)&(abs(z-b)<5.947)]=0
    mask[(x>382.784)&(x<385.121)&(z<-84.157)&(z>-108.812)]=0
    for a,b,k,h in CLOSE+VERGE:mask[(x-a)**2+(z-b)**2<.418**2]=0
    for a,b in SLIM+OUTER:mask[(x-a)**2+(z-b)**2<.361**2]=0
    mask[(x>378.991)&(x<380.975)&(z<-84.28)&(z>-104.854)]=0
    # Keep a 1.7 m clear aisle past the service doors. There is no
    # through-route under either the planted verge or the parked wheels.
    mask[(x>378.319)&(x<378.966)&(z<-84.)&(z>-196.)&(abs(z+140)>4.62)]=0
    mask[(x>381.699)&(x<383.462)&(z>-138.464)&(z<-137.509)]=0


def screen(S,far,service=False):
    # Galvanised skin folds back to a wall of fair-faced concrete. Keep
    # the crease lines continuous across the spring of the two openings.
    s=S()
    foot=.066
    head=2.939
    def outside(z,h):
        fold=.114*(1-abs((z%4.25)/2.125-1))
        return .747+.187*h+fold
    def pt(z,h):return (outside(z,h),h,z)
    def face(v,c,tone=1.):
        quad(s,c,v,tone,True)
    for j in range(4):
        side=-8.5+4.25*j
        open_door=service and j in (1,2)
        for v in (0.,2.125):
            l=side+v;r=l+2.125
            heights=[head,4.352,5.772] if open_door else [foot,head,4.352,5.772]
            for k,(y,h) in enumerate(zip(heights,heights[1:])):
                face([pt(l,y),pt(l,h),pt(r,h),pt(r,y)],'babebd',.961 if v else .908)
                if not far:
                    s.reed('777d7b',pt(l,y),pt(l,h),.012,4)
                    s.reed('878b87',pt(l,h),pt(r,h),.012,4)
            if not open_door:
                face([pt(l,foot),pt(r,foot),(outside(r,foot),.023,r),(outside(l,foot),.023,l)],'555d59')
            else:
                face([pt(l,head),pt(r,head),(.469,head,r),(.469,head,l)],'888c8b',.754)
        if open_door:
            # Diagonal cuts between the narrow foot and full-width head.
            for d in (-1,1):
                z=side+(0. if d==1 else 4.25)
                # The jamb folds back to the concrete. The cap is flat
                # and perforated, not a sloping sheet over the opening.
                p=pt(z,foot)
                q=pt(z+.687*d,head)
                low=(.475,.044,z)
                high=(.475,head,z+.687*d)
                face([p,pt(z,head),q,pt(z+.004*d,.071)],'a9adaa',.914)
                face([p,q,high,low],'999f9b',.754)
                if not far:
                    for start,end in ((p,q),(q,high),(low,p),(q,pt(z,head))):
                        s.reed('686f70',start,end,.022,6)
                    s.reed('717471',pt(z,head),pt(z+2.124*d,head),.018,6)
    return s


def covered_stair(S):
    # High opening to the south and glazed low end to the north. A broad
    # flat threshold precedes the first downstand. Only the part visible
    # through the glass is modelled below grade.
    s=S();g=S()
    for j in range(4):
        for q in range(3):
            box(s,'c8c6bc',(q-1)*.871,.017,3.807+(j+.5)*.528,.866,.079,.523)
    for i in range(4):tile(s,'575550',0,.058,3.869+.043*i,2.585,.017)
    for j in range(22):
        z=3.805-(j+.5)*.344
        y=.054-.159*(j+1)
        box(s,'918d82',0,y-.091,z,2.605,.182,.346)
        box(s,'c4bfad',0,y-.02,z+.135,2.589,.039,.071)
        tile(s,'58574f',0,y+.003,z+.078,2.565,.017)
    tile(s,'686663',0,-3.44,-4.805,2.61,2.156)
    box(s,'151b1d',0,-1.485,-5.791,2.684,4.05,.167)
    box(s,'3b4042',0,.403,-5.776,2.641,.868,.179)
    from wayfinding67 import text
    a=Plane(s,0,-5.672,0,1)
    a(0,.557,.041,1.226,.242,.059,'9d3426')
    text(a,0,.557,.081,'人防工程',.916,.152)
    def roof(z):return 2.051+.105*z
    for q in (-1,1):
        x=q*1.343
        box(s,'505558',x,-1.353,0,.155,4.463,11.871)
        box(s,'9b9f9a',x,.899,0,.193,.052,11.88)
        for j in range(10):box(s,'33373a',q*1.264,.582-j*.424,0,.013,.012,11.883)
        for i in range(8):
            z=-5.905+i*1.687
            h=roof(z)
            box(s,'626c71',x,(h+.906)/2,z,.078,h-.898,.071)
            if i<7:
                f=z+1.687
                quad(g,'a2babe',[(x,.923,z),(x,.923,f),(x,roof(f),f),(x,h,z)],both=True)
            if q==1:
                box(s,'657075',0,h,z,2.792,.078,.073)
                if i<7:
                    quad(g,'a6bcb8',[(u,roof(v)+.017,v) for u,v in
                          ((-1.34,z),(-1.34,f),(1.34,f),(1.34,z))],both=True)
        s.reed('596368',(x,roof(-5.905),-5.905),(x,roof(5.905),5.905),.057,6)
        s.reed('8f9594',(q*1.232,1.001,3.805),(q*1.232,-2.491,-3.763),.029,6)
    s.reed('495157',(0,roof(-5.91),-5.91),(0,roof(5.91),5.91),.045,6)
    box(s,'992e23',1.245,.067,1.356,.068,.554,.406)
    box(s,'f3ecda',1.208,.482,1.356,.153,.105,.272)
    from detail79 import stand_entrance
    stand_entrance(s)
    return s,g


def rear(S,put,flat):
    from trackgarden69 import SHRUB
    # A continuous alignment past the old stair position. No raised
    # short slabs in the middle of the below-grade stair.
    for name in ('fwGrate','fwWell','fwHatch','fwPath325','fwPath340'):
        if name in flat:
            flat[name][:]=[p for p in flat[name] if not (378.11<p[0]<385.87 and -204.55<p[2]<-75.02)]
    for j,(x,z,f,h) in enumerate(CLOSE+VERGE):
        add_tree(flat,f,x,z,h,j*1.794+.327,'fwLime')
    for x,z in SLIM:flat['fw69TrackLamp'].append([x,.022,z,.819,0])
    for x,z in OUTER:flat['fwWhiteLamp'].append([x,.016,z,.991,pi])
    # Straight courses cut back independently at the small planting beds,
    # service doors, tunnel paving, covered stair and scooter parking.
    def strip(name,x0,x1,z0,z1):
        s=S()
        register_walk((x0+x1)/2,(z0+z1)/2,1,0,z1-z0,x1-x0)
        rng=Random(3582+int(z1))
        n=round((z1-z0)/.691)
        m=round((x1-x0)/.264)
        box(s,'7d7970',(x0+x1)/2,.016,(z0+z1)/2,x1-x0,.059,z1-z0)
        for j in range(m):
            offset=.5*(j%2)
            for k in range(n+int(offset)):
                b=z0+max(0.,k-offset)*(z1-z0)/n
                f=z0+min(n,k+1-offset)*(z1-z0)/n
                x=x0+(j+.5)*(x1-x0)/m
                c=rng.choice(('a69f94','a09e97','9d968d','aaa49a','b0aba2','afaaa1'))
                if -130.<b<-121. and rng.random()<.13:c='bbb9b0'
                tile(s,c,x,.051,(b+f)*.5,(x1-x0)/m-.006,f-b-.006)
        put('fw69ScreenWalk'+name,s,(x0+x1)*.5,(z0+z1)*.5,48)
    for j,(x,u,z,v) in enumerate((
            (378.274,380.886,-196.,-143.257),(378.95,386.29,-143.257,-136.824),
            (379.126,380.55,-136.824,-130.227),(378.333,380.726,-130.227,-117.339),
            (380.726,386.087,-117.339,-114.065),(379.015,380.726,-117.339,-114.065),
            (378.286,382.6,-114.065,-104.964),(380.952,382.66,-104.964,-84.028),
            (378.386,385.134,-84.028,-79.813))):
        strip(str(j),x,u,z,v)
    s=S()
    for j,z in enumerate((-187.5,-170.5,-153.5,-126.5,-109.5,-92.5)):
        # The perforations reveal shadow. Avoid sky or a grass background
        # in the cavity, without sealing either service opening.
        box(s,'353a39',377.789,2.907,z,.096,5.787,16.979)
        box(s,'666a69',378.658,5.768,z,1.926,.087,16.992)
        box(s,'c4c6be',379.494,5.813,z,.262,.129,16.996)
        if j in (3,4):
            for step in (-4.247,0.,4.247):
                box(s,'525757',378.068,1.476,z+step,.595,2.86,.027)
    # The paired bins in 3635 sit to the right of the exit.
    bins(Plane(s,382.131,-137.946,-1,0),0,0)
    put('fw69StandBacking',s,378.,-140.)
    from basin69 import liriope
    # 3643: fine arched blades drape over the edging. The narrow gap
    # under the bottom row of folded panels is bare earth.
    for low in (True,False):
        pre='far' if low else ''
        for j,(lo,hi,l,r) in enumerate((
                *((-104.956+4.177*i,-100.779+4.177*i,379.218,380.879) for i in range(5)),
                (-117.32,-114.134,379.19,380.621),(-135.971,-131.074,378.949,379.173))):
            s=S()
            mid=(lo+hi)*.5
            liriope(s,(l+r)*.5,.111,mid,r-l,hi-lo,3643+j,low)
            box(s,'666155',l-.191,.034,mid,.384,.032,hi-lo)
            box(s,'797971',r+.042,.054,mid,.077,.081,hi-lo)
            put(pre+'fw69StandGrass'+str(j),s,(l+r)*.5,mid,51)
        for j,(b,f) in enumerate(((-195.967,-177.455),(-175.12,-151.944),
                                   (-149.611,-143.398),(-136.741,-130.262))):
            s=S()
            for i,x in enumerate((381.656 if j==3 else 382.119,383.297,384.847)):
                hedge(s,(x,b),(x,f),1.344,((.424,.478,.644) if j==3 else (.527,.418,.628))[i],
                      3636+i+j*4,(SHRUB,COPPER if j in (0,3) else OCHRE,OCHRE)[i],low)
            put(('far' if low else '')+'fw69RearVerge'+str(j),s,383.,(b+f)*.5,51)
    cycle_shed(S,put,flat)
    from terrace69 import north_return
    north_return(S,put)


def cycle_shed(S,put,flat):
    # Walk from the end stairs to the tunnel in MOV_3582. Four bays of
    # scooters under a cantilevered translucent roof with a light green
    # lip and round red fittings. No shelf projects through the hedge.
    x=383.985
    s=S();g=S()
    z0=-108.435
    # Keep the parked wheels behind the edge of the walking strip.
    box(s,'7e7973',x,.034,z0+12.,2.665,.059,24.053)
    for i in range(80):
        v=z0+.15+.3*i
        for k in range(3):
            tile(s,('827e77','817c73','848077','7b7772')[(i*i+k*83+i*15)%4],
                 x+.884*(k-1),.068,v,.877,.293)
    for j in range(5):
        z=z0+6*j
        box(s,'687978',x+.939,1.326,z,.163,2.644,.112)
        box(s,'808f8d',x,2.67,z,2.749,.138,.118)
        s.reed('768583',(x+.934,2.008,z),(x-.524,2.63,z),.048,6)
        box(s,'8b9388',x+.951,.172,z,.272,.329,.28)
        if j==4:break
        for k in range(5):
            v=z+k*1.2
            box(s,'819090',x,2.681,v+.6,2.73,.096,.049)
            quad(g,'819a99',[(x+u,2.696,b) for u,b in
                            ((-1.341,v),(-1.341,v+1.2),(1.341,v+1.2),(1.341,v))],both=True)
        for u in (-1.356,1.351):
            box(s,'879893',x+u,2.681,z+3,.087,.156,6.01)
        box(s,'728174',x+.916,.773,z+3,.133,.177,5.985)
        for k in range(7):
            v=z+.389+k*.852
            box(s,'e6e1d5',x+.838,.793,v,.079,.13,.117)
            box(s,'484648',x+.784,.778,v,.04,.044,.063)
            if j==1 and k in (2,3) or j==3 and k==6:continue
            flat['fwScoot'+str((j*2+k)%4)].append([x-.116,.074,v,.854+.071*cos(j+k),-1.57+.094*cos(k*1.961)])
        for v in (z+1.132,z+4.13):
            s.disk('606564',x-.682,2.564,v,.021,.21,n=6)
            s.blob('b22b2a',(x-.682,2.383,v),(.148,.121,.144),10,6)
            s.disk('c99742',x-.682,2.262,v,.039,.039,n=7)
    box(s,'92aa52',x,2.677,z0+24.078,2.73,.22,.083)
    put('fw69StandCycle',s,x,-96.435,45)
    put('fw67GlassCycle',g,x,-96.435)
