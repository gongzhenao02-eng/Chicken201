"""Sports complex north approach, 3568–78 and the return 3644–46.

The two rows of chevrons have opposite headings. The open part of the
vehicle ramp is south of the separate accessible path to the stands.
"""
from math import cos,pi
from random import Random
from survey_parts52 import Plane,box,tile,quad,tone
from wayfinding67 import text,arrow

SILL=376.265
MOUTH=344.354
AXIS=-54.171
HALF=3.863
WALK=-61.836
LINE=375.942
POSTS=(-63.624,-62.582,-60.431)
END=-58.218
SIGN=(381.379,-44.226)

# Open parking in 3712, 3714, 3718 and 3722. The roofed racks are
# elsewhere. The break between bays connects the side entrance.
OPEN_BAYS=((225.996,-59.553,0),(231.996,-59.553,0),(237.996,-59.553,0),
           (243.996,-59.553,0),(252.695,-49.571,pi))
# Covered, dark and lime scooters on the separate inset pad in 3722.
WALL_BIKES=((255.287,-49.602,1,.95,3.142),
            (253.104,-49.47,3,.944,3.363),(250.189,-49.411,4,.857,3.082))
# The open slots in 3718 reveal the alternating wheel holders.
CLEAR_SLOTS=(242.261,245.066)


def surface(lawn,street,uv):
    # Keep the hardscape continuous at both ends of the slab. The old
    # straight kerb bisected the hashed box in front of the grate.
    for pen in (lawn,street):
        pen.rectangle((uv(339.57,-63.89),uv(384.002,-47.778)),0)
    for a,b,x,z in ((344.199,-59.884,375.916,-58.094),(363.698,-68.197,377.792,-63.961),
                    (365.931,-75.969,374.131,-70.883)):
        lawn.rectangle((uv(a,b),uv(x,z)),255)
    # Preserve a gap to reach the side entrance of the covered staircase.
    lawn.rectangle((uv(372.416,-70.581),uv(382.135,-67.706)),0)
    street.polygon([uv(x,z) for x,z in ((376.02,-58.35),(378.372,-58.648),(382.501,-60.127),
                    (386.746,-64.614),(388.889,-64.614),(389.453,-41.537),
                    (385.423,-41.537),(380.425,-48.075),(376.02,-50.168))],255)


def blocks(mask,x,z):
    # Free the apron of the former short vehicle ramp and roof supports.
    mask[(x>338.815)&(x<386.129)&(z>-64.124)&(z<-48.142)]=1
    mask[(x>367.396)&(x<380.722)&(z>-49.864)&(z<-47.56)]=0
    mask[(x>MOUTH-.56)&(x<SILL+.328)&(abs(z-AXIS)<HALF+.436)]=0
    mask[(x>344.784)&(x<375.435)&(z<WALK+3.684)&(z>WALK+2.027)]=0
    mask[(abs(x-LINE)<.33)&(z>POSTS[-1])&(z<END+.048)]=0
    for b in POSTS:mask[(x-LINE)**2+(z-b)**2<.282**2]=0
    # Old buried parking stamps, then the measured open bays.
    mask[(x>=231.917)&(x<245.673)&(z<-58.09)&(z>-61.64)]=1
    for a,b,_ in OPEN_BAYS:
        mask[(abs(x-a)<3.01)&(abs(z-b)<1.151)]=0


def ramp_y(x):
    return .055-.128*(SILL-x)


def ramp(S,put):
    from detail67 import rail
    s=S()
    x0,x1=MOUTH,SILL
    middle=(x0+x1)*.5
    length=x1-x0
    def plane(left,right,b,f,y):return [(x,y(x),z) for x,z in ((left,b),(left,f),(right,f),(right,b))]
    # The innermost portion terminates in an unlit, recessed mouth.
    quad(s,'696b68',plane(x0,x1,AXIS-HALF,AXIS+HALF,ramp_y),both=True)
    box(s,'151a1e',x0-.04,-1.973,AXIS,.152,4.249,2*HALF+.22)
    box(s,'3c4145',x0+.654,.097,AXIS,1.485,.48,2*HALF+.486)
    box(s,'777979',x0+.656,.368,AXIS,1.51,.075,2*HALF+.576)
    box(s,'53514e',x0+1.435,.099,AXIS,.094,.298,2*HALF+.557)
    for side in (-1,1):
        v=AXIS+side*(HALF+.116)
        box(s,'494c4e',middle,-1.793,v,length+.12,4.936,.251)
        box(s,'797d7e',middle,.677,v,length+.171,.062,.283)
        for j in range(18):
            x=x1-.722-j*1.724
            box(s,'bd9d57',x,ramp_y(x)+.414,v-side*.133,.107,.401,.02)
            box(s,'646867',x,.273,v-side*.133,.013,.748,.012)
        for i in range(7):
            box(s,('303234','d4aa35')[i%2],x1+.06,.106+.093*i,v,.072,.093,.264)
        rail(Plane(s,middle,v,0,-side),0.,0.,length+.091,.715,.926,1.414,11)
        # Each of the two halves has its own white V. Its centreline is
        # parallel to the guide line in the adjacent lane.
        for k in range(16):
            x=x1-1.025-1.896*k
            for direction in (-1,1):
                def mark(q,h):
                    u=x-side*q*.856+h
                    return u,ramp_y(u)+.011,AXIS+side*HALF*.5+direction*q*(HALF*.5-.081)
                quad(s,'e0dfd6',[mark(0.,-.083),mark(1.,-.083),mark(1.,.083),mark(0.,.083)],both=True)
        k=AXIS+side*(HALF-.129)
        quad(s,'e6e4d9',plane(x0+.085,x1,k-.057,k+.057,lambda x:ramp_y(x)+.015),both=True)
    quad(s,'e1e0d9',plane(x0+.084,x1,AXIS-.073,AXIS+.073,lambda x:ramp_y(x)+.017),both=True)
    # Horizontal grate and low moveable white/red posts visible from 3578.
    box(s,'333638',x1+.168,.05,AXIS,.376,.049,HALF*2+.061)
    for j in range(157):
        tile(s,'858681',x1+.17,.079,AXIS+2*HALF*((j+.5)/157-.5),.356,.019)
    for j in (-1,0,1):tile(s,'737473',x1+.167+.092*j,.082,AXIS,.012,HALF*2)
    for x,v in ((x1-1.443,.044),(x1-.182,.094),(x1+1.102,.186)):
        ground=min(.058,ramp_y(x))
        box(s,'212325',x,ground+.034,AXIS+v,.412,.069,.395)
        for h,d,c in ((.205,.29,'bd383b'),(.399,.101,'e6e4df'),(.505,.113,'bc3433'),(.605,.09,'f1ede6')):
            s.disk(c,x,ground+h,AXIS+v,.127-(h-d/2)*.128,d,.127-(h+d/2)*.128,n=12)
    # Signed return: the arrow is on the planted gym corner, not on
    # the asphalt or the north footpath (reverse view in 3646).
    a=Plane(s,*SIGN,.939,-.344)
    a(0,.897,0,.056,1.781,.059,'a6a49b')
    a(-.082,1.614,.0,1.086,.316,.049,'8c452e')
    for depth,ink,w,h in ((.026,'ede6d0',.176,.158),(.03,'8c452e',.152,.126)):
        quad(s,ink,[a.p(u,b,depth) for u,b in ((.438,1.614+h),(.438+w,1.614),(.438,1.614-h),(.396,1.614))],both=True)
    text(a,-.103,1.612,.035,'人防工程',.745,.164)
    arrow(a,.393,1.614,.042,True,.126)
    put('fw61Corner',s,361.379,-53.1,59)


def asphalt(S,put):
    s=S()
    corners=[(376.252,-58.149),(378.436,-58.423),(382.488,-60.203),(385.519,-63.037),
             (386.681,-65.206),(386.683,-42.625),(385.422,-42.625),
             (383.817,-45.917),(380.761,-48.435),(376.252,-50.229)]
    centre=(382.311,.058,-54.281)
    s.facet([centre]+[(x,.058,z) for x,z in corners],[tone('605f5a',1.)]*(len(corners)+1),
            [(0,i+1,1+(i+1)%len(corners)) for i in range(len(corners))])
    for p,q in list(zip(corners,corners[1:]))[:4]+list(zip(corners,corners[1:]))[6:]:
        v=lambda a:(a[0],.082,a[1])
        s.reed('aea99b',v(p),v(q),.057,6)
    # Frosted white stripes are flush with the apron and clipped to a
    # 4 by 6 rectangle. They do not continue onto the pedestrian tiles.
    x,z=381.451,-54.302
    for q in (-1,1):
        for j in range(-4,5):
            m=j*1.144
            a,b=max(-2.069,m-2.948),min(2.069,m+2.948)
            if a>=b:continue
            quad(s,'dbdacf',[(x+r,.068,z+q*(r-m+t)) for r,t in
                            ((a,-.073),(b,-.073),(b,.073),(a,.073))],both=True)
        tile(s,'e9e7dd',x,.072,z+q*3.017,4.319,.141)
        tile(s,'e9e7dd',x+q*2.129,.072,z,.148,6.04)
    # Arched curb inlet at the corner of 3645.
    x=379.24;z=-58.938
    a=Plane(s,x,z,.384,.923)
    a(0,.085,.0,.749,.052,.399,'6a6e6b')
    for j in range(4):
        for i in range(12):
            u=(i-5.5)*.056
            a(u,.116,.09*j-.118+.052*cos(u*10),.059,.012,.029,'2e3232')
    put('fw69RampApron',s,381.,-54.,59)


def path(S,put):
    s=S()
    rng=Random(3644)
    x0=344.294
    x1=378.543
    for j in range(12):
        z=WALK+(j-5.5)*.332
        for i in range(55):
            x=x0+(i+.5*(j%2))*.641
            left,right=max(x0,x-.317),min(x1,x+.317)
            if right<=left:continue
            c=rng.choice(('bcbab3','c6c3bc','c0beb9','b7b6b2','bcbab0'))
            worn=.34+.231*cos(3.144*x+2.18*z)+.121*cos(5.55*z-1.779*x)
            if x>373.625 and rng.random()<worn:
                c=rng.choice(('898983','7e7c76','9e9d94','a3a19a'))
            tile(s,c,(left+right)/2,.069,z,right-left,.326)
    box(s,'746e68',(x0+x1)/2,.028,WALK,x1-x0,.069,4.017)
    for x in (346.441,353.306,360.618,367.031,374.891):
        for z in (WALK-1.961,WALK+1.961):
            box(s,'71736d',x,.072,z,.401,.01,.094)
            for k in range(8):tile(s,'41413e',x-.168+.048*k,.081,z,.029,.079)
    for z in POSTS:
        for h,r,t,c in ((.131,.196,.102,'787976'),(.436,.117,.648,'ababab'),
                        (.71,.121,.072,'e1cf43'),(.786,.129,.056,'dbd8d3')):
            s.disk(c,LINE,h,z,r,t,n=12)
    for j in range(8):
        z=END+(POSTS[-1]-END)*(j+.5)/8
        box(s,('f4ede1','a34539')[j%2],LINE,.519,z,.078,.084,abs(END-POSTS[-1])/8)
    for z in (END,POSTS[-1]):
        s.disk('9c9f9c',LINE,.298,z,.045,.49,n=9)
    for z in POSTS[:2]:
        s.reed('9ca19d',(LINE,.154,z),(LINE+.496,.539,z),.036,7)
        s.reed('797e7a',(LINE+.496,.539,z),(LINE+.496,.073,z),.041,7)
    for y in (.157,.346,.546):box(s,'9ca59e',LINE+.496,y,(POSTS[0]+POSTS[1])/2,.068,.061,1.073)
    # White brace pair outside the walkway. Its upper ends meet at one
    # point as seen above the hedge, clear of the path.
    for d in (-1,1):
        s.reed('d2cec2',(373.641+.488*d,.033,-64.662),(373.641,2.045,-64.662),.056,6)
    put('fw69SoutheastStone',s,361.496,WALK,59)
