"""Small entrance pavilions and approach lanes, fitted to the approach from the south.
Dimensions are fitted to the campus rather than survey coordinates.
Coordinates in this file are offsets from the wall centre, in metres.
"""
from geometry import *

# Centre from the main axis, centre south of wall, half extents and roof line.
HOUSE=[44.04,.915,3.185,1.855,4.245]
ISLAND=[32.67,-.35,.795,.39,1.44]
POST=[38.54,3.69,.132,.132,8.98]
READERS=[[38.037,1.064,.087,.63,1.064],[40.572,1.064,.087,.63,1.064]]
HOOD=[40.411,3.73,.069,.069,3.762]
STONE_WHITE=(222,219,210)
SEAM=(124,125,121)
GRAY=(149,152,152)
CHROME=(185,188,184)
RAIL=(80,84,83)
COAL=(42,47,49)
GLAZE=(89,117,129)
BLUE=(38,55,100)

def cabin(b,sg):
    x,z,u,v,height=HOUSE
    # Work in a mirrored local frame. The entrance always faces the lane.
    def block(i,y,k,w,h,d,kind,rgb,omit=('bottom',),bevel=0):
        b.box(sg*(x+i),y,z+k,w,h,d,kind,rgb,omit,bevel)
    b.part('Foundation and sill')
    block(0,.044,0,2*u+.31,.139,2*v+.32,SLATE,(116,112,106),bevel=.024)
    block(0,.145,0,2*u+.04,.085,2*v+.044,ALLOY,COAL)
    block(0,.531,0,2*u-.044,.718,2*v-.057,ALLOY,SEAM)
    block(0,.892,0,2*u+.034,.054,2*v+.045,ALLOY,RAIL)
    b.part('Corner glazing')
    top=3.206
    bottom=.919
    # Three glass sides and a stone service wall. Glass is a single
    # surface per opening, with physical reveals and shadowed transoms.
    for axis,side,span,fixed,count in [(0,1,u,v,5),(0,-1,u,v,5),(1,-1,v,u,3)]:
        def pt(a,y,dist):
            return (sg*(x+(side*(fixed+dist) if axis else a)),y,
                    z+(a if axis else side*(fixed+dist)))
        front=(sg*side,0,0) if axis else (0,0,side)
        def panel(a,c,l,h,out,kind,color,ao=(.84,.84,.96,.96)):
            b.face([pt(a,l,out),pt(c,l,out),pt(c,h,out),pt(a,h,out)],kind,color,front,ao=ao)
        left=-span
        right=span if axis else span-2.03
        panel(left,right,bottom,top,0,GLASS,GLAZE,(.77,.77,1,1))
        panel(left,right,.188,bottom,.008,ALLOY,GRAY)
        for i in range(count+1):
            a=lerp(left,right,i/count)
            X,Y,Z=pt(a,1.683,.02)
            b.box(X,Y,Z,.088 if axis else .047,3.02,.047 if axis else .088,ALLOY,RAIL,('bottom','top'))
            panel(a-.013,a+.013,.181,3.179,.0644,ALLOY,CHROME)
        for y,h,k,color in [(bottom,.06,ALLOY,RAIL),(3.13,.128,ALLOY,COAL),(3.031,.02,ALLOY,CHROME)]:
            panel(left,right,y-h*.5,y+h*.5,.011,k,color)
        if not axis:
            # Opaque portion continuous with the end elevation.
            panel(right,span,.13,3.272,.0,TRAVERTINE,STONE_WHITE)
            for i in range(4):
                panel(right+.025,span,.9+i*.633,.911+i*.633,.0018,ALLOY,SEAM)
            for a in (right+.58,right+1.49):
                panel(a,a+.009,.14,3.25,.0024,ALLOY,SEAM)
    b.part('Service elevation')
    block(u-.019,1.666,0,.048,3.155,2*v,TRAVERTINE,STONE_WHITE,('top','bottom','north','south'))
    for i in range(5):
        block(u+.008,.258+i*.628,0,.008,.01,2*v-.008,ALLOY,SEAM)
    # A flush aluminium leaf and the four-sided reveal on the short face.
    block(-u-.029,1.32,-.036,.044,2.387,1.039,GLASS,(83,91,93))
    for i in [-1,1]:
        block(-u-.065,1.337,-.036+i*.532,.054,2.4,.054,ALLOY,CHROME)
    block(-u-.071,2.543,-.036,.044,.066,1.12,ALLOY,CHROME)
    block(-u-.072,.242,-.036,.041,.195,1.02,ALLOY,GRAY)
    block(-u-.088,1.235,.36,.077,.599,.035,ALLOY,CHROME)
    b.part('Fascia and soffit')
    w=2*u+1.508;d=2*v+1.056
    # Stone returns shade the deep glazing. A thin bright cap is distinct
    # from the soffit below and the recessed membrane above it.
    block(-.385,3.205,0,w-.12,.101,d-.12,ALLOY,SEAM,())
    block(-.385,3.296,0,w-.166,.103,d-.17,ALLOY,COAL,())
    block(-.385,(3.336+height)/2,0,w,height-3.336,d,TRAVERTINE,(211,211,207),(),.018)
    block(-.385,height+.02,0,w+.018,.044,d+.018,ALLOY,GRAY,('bottom',),.009)
    # F325, F353 and F383. Recessed dark membrane, pale upstands,
    # and two dark circular marks on the west roof. The diagonal
    # line over the other booth is the lamp in front of the building.
    block(-.385,height+.043,0,w-.39,.014,d-.39,SLATE,(85,84,81),('bottom',))
    for side in (-1,1):
        block(-.385,height+.098,side*(d-.17)/2,w,.147,.165,TRAVERTINE,(202,198,180),bevel=.014)
        block(-.385+side*(w-.17)/2,height+.098,0,.165,.147,d-.329,TRAVERTINE,(200,195,179),bevel=.013)
        block(-.385,height+.067,side*(d-.486)/2,w-.33,.045,.146,ALLOY,(132,125,111))
    for i in range(8):
        block(-.385+(i-3.5)*.889,height+.055,0,.021,.009,d-.58,ALLOY,(105,100,93))
    if sg<0:
        for x0,z0 in ((1.229,-.361),(-1.517,.488)):
            b.lathe((sg*(x+x0),height+.06,z+z0),UP,
                    [(.225,0,None,None),(.21,.041,ALLOY,GRAY),(.165,.04,ALLOY,STONE_WHITE),
                     (.152,.017,ALLOY,SEAM),(0,.017,SLATE,COAL)],12)
    for side in [-1,1]:
        X=sg*(x-.385)
        for i in range(1,7):
            X1=X+lerp(-w/2,w/2,i/7)
            Z=z+side*(d/2+.0017)
            b.face([(X1,y,Z) for y in (3.338,height-.017)]+[(X1+.011,y,Z) for y in (height-.017,3.338)],
                   ALLOY,SEAM,(0,0,side))
        xx=X+side*(w/2+.0017)
        for i in range(1,5):
            zz=z+lerp(-d/2,d/2,i/5)
            b.face([(xx,y,zz) for y in (3.338,height-.017)]+[(xx,y,zz+.011) for y in (height-.017,3.338)],
                  ALLOY,SEAM,(side,0,0))
        for h in [3.776]:
            block(-.385,h,side*(d/2+.0014),w-.035,.012,.004,ALLOY,SEAM)
            block(-.385+side*(w/2+.0014),h,0,.004,.012,d-.026,ALLOY,SEAM)
    for i in [-2.67,.17,2.63]:
        for k in [-1,1]:
            b.lathe((sg*(x+i),3.153,z+k*(v+.18)),DOWN,
                    [(.093,-.004,None,None),(.093,.011,ALLOY,COAL),(.071,.013,ALLOY,GRAY),(0,.011,GLOW,(231,227,212))],12)

# The original terrain shows a turn at each end of the drop-off. Fit
# two quarter circles to this alignment, leaving both lanterns, all
# flower beds and the existing pedestrian approach clear of the tarmac.
DRIVE=dict(axis=22.33,turn=24.11,inner=6.5,outer=15.5,centre=10.34,
           kerb=.22,start=-10.89,apron=21.87,crossing=2.86)
ASPHALT=(112,107,99)
PAVING=(147,137,128)
KERB=(194,189,177)
PAINT=(224,222,208)
STRIPE=.0445  # 1.5 mm above the asphalt. The renderer biases distant paint.
def forecourt(b,sg):
    inside,outside,mid=DRIVE['inner'],DRIVE['outer'],DRIVE['centre']
    x,z=DRIVE['axis'],DRIVE['turn']
    edge=DRIVE['kerb']
    def fan(a,r,y):return (sg*(x+r*cos(a)),y,z+r*sin(a))
    def strip(r0,r1,y0,y1,kind,dye,front=None):
        # Shared radial boundaries. Vertical ribbons close the edge of each kerb.
        for i in range(24):
            a=pi*i/48;d=pi*(i+1)/48
            n=UP
            if front:n=(sg*front*cos((a+d)/2),0,front*sin((a+d)/2))
            b.face([fan(a,r0,y0),fan(a,r1,y1),fan(d,r1,y1),fan(d,r0,y0)],kind,dye,n)
    def band(a,c,r0,r1,y0,y1,kind,dye,front=None):
        b.face([(sg*a,y0,z+r0),(sg*c,y0,z+r0),(sg*c,y1,z+r1),(sg*a,y1,z+r1)],
               kind,dye,(0,0,front) if front else UP)
    b.part('Approach curve and paving')
    f=DRIVE['apron']-z
    band(0,x+inside-edge,f,0,.054,.054,PLAZA,PAVING)
    band(0,x,0,inside-edge,.054,.054,PLAZA,PAVING)
    for i in range(24):
        b.face([(sg*x,.054,z),fan(i*pi/48,inside-edge,.054),fan((i+1)*pi/48,inside-edge,.054)],
               PLAZA,PAVING,UP)
    strip(inside,outside,.043,.043,BITUMEN,ASPHALT)
    band(0,x,inside,outside,.043,.043,BITUMEN,ASPHALT)
    # A narrow contact face along the flush edge is visible at grazing angles.
    def trim(a,v,y0,y1,k,c,direction=None):
        strip(a,v,y0,y1,k,c,direction)
        band(0,x,a,v,y0,y1,k,c,direction)
    trim(inside-edge,inside-edge,.054,.062,SLATE,SEAM,-1)
    trim(inside-edge,inside,.062,.062,SLATE,KERB)
    trim(inside,inside,.062,.043,SLATE,SEAM,1)
    trim(outside,outside,.043,.053,SLATE,SEAM,-1)
    trim(outside,outside+.26,.053,.053,SLATE,(182,180,170))
    trim(outside+.26,outside+.26,.053,.0,SLATE,SEAM,1)
    # The inner through lane continues around the bend. Leave a clear
    # pedestrian crossing on the axis used by the current spawn point.
    strip(mid-.09,mid+.09,STRIPE,STRIPE,MARK,PAINT)
    band(4.6,x,mid-.09,mid+.09,STRIPE,STRIPE,MARK,PAINT)
    band(3.89,4.12,inside+.28 if sg>0 else mid+.1,mid-.1 if sg>0 else outside-.28,STRIPE,STRIPE,MARK,PAINT)
    for i in range(10):
        r=inside+.277+i*.89
        band(0,DRIVE['crossing'],r,r+.431,STRIPE,STRIPE,MARK,PAINT)
    # Square bays and the grated trench across the carriageway are visible
    # along the southern approach. Keep the cover flush for foot traffic.
    b.part('Cross drain and inspection cover')
    for x0,x1 in [(28.83,32.67),(32.67,37.83)]:
        for low,high,k,c in [(19.121,19.149,ALLOY,RAIL),(19.149,19.365,GRILLE,(94,98,100)),
                             (19.365,19.393,ALLOY,RAIL)]:
            b.face([(sg*x0,.044,low),(sg*x1,.044,low),(sg*x1,.044,high),(sg*x0,.044,high)],k,c,UP)
    at=(sg*36.219,0.,17.214)
    b.lathe(at,UP,[(.383,.043,None,None),(.38,.050,ALLOY,RAIL),(.357,.052,ALLOY,CHROME),
       (.337,.052,ALLOY,COAL),(.331,.049,ALLOY,COAL),(.306,.052,ALLOY,GRAY),
       (.289,.052,ALLOY,RAIL),(0,.052,SLATE,(103,104,101))],32)
    for delta in [-.198,.198]:
        b.box(at[0]+delta,.0528,at[2],.028,.002,.073,JOINT,(49,50,50),('bottom',))

def crossing(b,sg):
    # The paired controls stand on a median. The arms are parked upright
    # so both the road and the pedestrian cut on the right stay open.
    x,z,u,v,h=ISLAND
    b.part('Paired lane pedestals')
    b.box(sg*x,.104,z,u*2+.187,.196,v*2+.127,SLATE,(177,178,171),('bottom',),.039)
    for delta in [-1,1]:
        a=sg*(x+delta*.422)
        b.box(a,.31,z,.346,.31,.338,ALLOY,(145,151,157),('bottom',),.02)
        c=(205,210,211) if sg<0 else (58,67,111)
        b.box(a,.893,z,.313,.927,.314,ALLOY,c,('bottom',),.014)
        b.box(a,1.397,z,.325,.082,.327,ALLOY,(200,204,203),(),.022)
        b.box(a,1.170,z+.154,.236,.316,.036,GLASS,(47,68,76),('bottom',),.004)
        b.box(a,1.167,z+.173,.143,.037,.008,GLOW,(114,187,148),('bottom',))
        b.box(a,1.058,z-.191,.109,.136,.119,ALLOY,RAIL)
        # Narrow painted bands on the near face of a lifted boom arm.
        b.box(a,2.551,z-.209,.098,3.011,.062,ALLOY,(228,225,215),(),.007)
        for i in range(6):
            y=1.403+i*.446
            for sign in [-1,1]:
                p=z-.209+.0325*sign
                b.face([(a-.047,y,p),(a+.047,y,p),(a+.047,y+.176,p),(a-.047,y+.176,p)],
                       MARK,(148,53,52),(0,0,sign))
    b.part('Boulevard lamps')
    x,z,_,_,height=POST
    b.lathe((sg*x,0,z),UP,[(.161,-.042,None,None),(.161,.152,ALLOY,GRAY),(.114,.22,ALLOY,STONE_WHITE),
        (.091,.24,ALLOY,CHROME),(.078,1.43,ALLOY,STONE_WHITE),(.05,height,ALLOY,STONE_WHITE),
        (.049,height+.114,ALLOY,CHROME),(0,height+.127,ALLOY,GRAY)],12)
    for wing in [-1,1]:
        a=(sg*x,height-.27,z);e=(sg*x+wing*1.51,height+.014,z)
        direction=unit(sub(e,a))
        b.lathe(a,direction,[(.034,0,None,None),(.028,mag(sub(e,a)),ALLOY,STONE_WHITE)],8)
        mid=(e[0]+wing*.173,e[1],z)
        b.box(*mid,.622,.084,.205,ALLOY,(148,157,160),(),.031)
        b.box(mid[0],mid[1]-.046,mid[2],.521,.012,.143,GLOW,(196,203,204),())

    b.part('Open pedestrian gates')
    for dx,cz,rx,rz,top in READERS:
        i=sg*dx
        b.box(i,.112,cz,.255,.13,1.38,ALLOY,RAIL,('bottom',),.013)
        b.box(i,.584,cz,rx*2,.831,rz*2,ALLOY,(149,156,155),('bottom',),.017)
        b.box(i,1.015,cz,.183,.068,1.294,ALLOY,CHROME,('bottom',),.014)
        for s in [-1,1]:
            p=cz+s*(rz-.132)
            b.box(i,1.049,p,.129,.02,.209,GLASS,COAL,('bottom',),.006)
            b.box(i,1.064,p,.058,.014,.096,GLOW,(135,192,174),('bottom',))
            b.box(i,.881,cz+s*(rz+.009),.139,.177,.022,ALLOY,BLUE,('bottom',))
        for n in [-1,1]:
            b.box(i+n*(rx+.002),.3,cz,.007,.036,1.14,ALLOY,RAIL,('bottom',))
    b.part('Hooded post')
    x=sg*40.411
    z=3.73
    b.box(x,.101,z,.238,.136,.232,SLATE,GRAY,('bottom',),.017)
    b.box(x,1.761,z,.094,3.39,.092,ALLOY,STONE_WHITE,('bottom',))
    b.box(x-sg*.614,3.483,z,1.364,.089,.092,ALLOY,STONE_WHITE,(),.016)
    for i in [.725,1.105]:
        a=x-sg*i
        b.box(a,3.56,z,.056,.14,.058,ALLOY,RAIL,('bottom',))
        b.box(a,3.677,z,.132,.119,.244,ALLOY,COAL,(),.017)
        b.box(a,3.751,z+.034,.154,.038,.31,ALLOY,SEAM,(),.014)
        b.box(a,3.678,z+.118,.079,.061,.026,GLASS,COAL,('bottom',))
    # A fastened sign on the inner side of the standard. Coordinates encode
    # the same campus mark as the flag, rotated along the length of the sign.
    b.part('Boulevard signs')
    x,z=sg*POST[0],POST[1]
    for y in [3.618,5.39]:
        b.box(x+sg*.367,y,z,.789,.041,.043,ALLOY,CHROME,('bottom',))
    for direction in [-1,1]:
        Z=z+direction*.006
        lo,hi=3.634,5.373
        x0=x+sg*.107;x1=x+sg*.727
        b.face([(x0,hi,Z),(x0,lo,Z),(x1,lo,Z),(x1,hi,Z)],NOTICE,BLUE,(0,0,direction),
               ao=[(a,v if direction==sg else 1-v) for a,v in [(0,0),(1,0),(1,1),(0,1)]])
    # The narrow open lane leaves sight lines to the campus. No
    # crossbar or collider spans the pedestrian opening.
    b.part('Road and sidewalk')
    # The lane joins the original cross street and stops before its zebra.
    def slab(x0,x1,z0,z1,y,kind,dye):
        b.face([(sg*x0,y,z0),(sg*x1,y,z0),(sg*x1,y,z1),(sg*x0,y,z1)],kind,dye,UP)
    slab(20.66-.04*sg,28.61,.277,DRIVE['apron'],.054,PLAZA,PAVING)
    t=DRIVE['turn']
    slab(28.61,28.83,.277,t,.062,SLATE,KERB)
    for xx,low in [(28.61,.054),(28.83,.043)]:
        b.face([(sg*xx,.062,.277),(sg*xx,.062,t),(sg*xx,low,t),(sg*xx,low,.277)],SLATE,SEAM,(sg if xx>28.7 else -sg,0,0))
    # Split the road bed at the cross drain. The steel never shares a
    # surface with a second triangle, even towards the horizon.
    for a,c in [(DRIVE['start'],19.121),(19.393,t)]:
        slab(28.83,37.83,a,c,.043,BITUMEN,ASPHALT)
    slab(37.83,38.09,-3.111,t,.053,SLATE,(182,180,170))
    for xx,y in [(37.83,.043),(38.09,0.)]:
        b.face([(sg*xx,.053,-3.111),(sg*xx,.053,t),(sg*xx,y,t),(sg*xx,y,-3.111)],
               SLATE,SEAM,(-sg if xx<38. else sg,0,0))
    slab(38.09,47.46,-3.111,10.78,.052,PLAZA,(151,153,149))
    slab(38.09,40.76,10.78,DRIVE['apron'],.052,PLAZA,(151,153,149))
    for a,c in [(.143,11.11),(11.32,19.121),(19.393,t),(DRIVE['start']+.22,-.835)]:
        slab(32.58,32.76,a,c,STRIPE,MARK,PAINT)
    slab(29.15,37.65,11.11,11.32,STRIPE,MARK,(214,213,207))
    # Opposed arrows on each half of the carriageway.
    for sign in [-1,1]:
        x=32.66+sign*2.146
        def q(i,j):return (sg*(x+i),STRIPE,15.34-sg*sign*j)
        b.face([q(-.105,-1.384),q(.105,-1.384),q(.105,.677),q(-.105,.677)],MARK,(218,217,206),UP)
        b.face([q(-.57,.677),q(0,1.51),q(.57,.677)],MARK,(218,217,206),UP)

def approach(b,sg):
    # The south return in frames 236, 353 and 1431. The central pedestrian
    # island stays between the two entry lanes. Its shoulders taper around
    # the existing wall rather than cutting across the original through road.
    b.part("North turnout and dropped granite edge")
    start=-9.841
    radius=9.571
    outer=28.83
    centre=outer-radius
    back=-.254
    edge=.203
    def p(x,y,z):return (sg*x,y,z)
    def bar(x0,x1,y,z0,z1,kind,dye):
        b.face([p(x0,y,z0),p(x1,y,z0),p(x1,y,z1),p(x0,y,z1)],kind,dye,UP)
    def road(u):
        a=u*pi*.5
        return centre+radius*sin(a),back-radius*cos(a)
    def slice_at(u):
        x,z=road(u)
        return p(x,.043,start),p(x,.043,z),p(x,.083,z),p(x,.083,z+edge),p(x,.072,z+edge),p(x,.072,back+edge)
    def tie(a,c):
        for j,(m,rgb,normal) in enumerate(((BITUMEN,ASPHALT,UP),(REVEAL,SEAM,(0,0,-1)),(SLATE,KERB,UP),
                                          (REVEAL,SEAM,(0,0,1)),(PLAZA,PAVING,UP))):
            pts=[a[j],a[j+1],c[j+1],c[j]]
            # The island pinches to a point at the wall.
            if mag(sub(pts[2],pts[3]))<1.e-7:pts=pts[:3]
            b.face(pts,m,rgb,normal)
    first=slice_at(0.)
    tie([(0.,y,z) for _,y,z in first],first)
    prev=first
    for j in range(1,25):
        now=slice_at(j/24)
        tie(prev,now)
        prev=now
    # Reflective edge in the turn, ending short of the stone screen.
    bar(28.74,28.825,.048,-8.59,-.39,MARK,(205,203,191))
    # Rounded corner on each outside shoulder. Previously the curb
    # ended at the kiosk while the lane opened onto a strip of turf.
    radius=4.646
    cx=37.83+radius
    cz=-3.111
    def curve(i):
        a=pi*.5*(i/16)
        def at(r,y):
            return p(cx-r*cos(a),y,cz-r*sin(a))
        outer=at(radius,.043)
        return (p(37.83,.043,outer[2]),outer,at(radius,.106),
                at(radius-.205,.106),at(radius-.205,.052))
    bar(37.83,cx,.043,-9.232,cz-radius,BITUMEN,ASPHALT)
    prev=curve(0)
    for i in range(1,17):
        now=curve(i)
        for j,(kind,dye) in enumerate([(BITUMEN,ASPHALT),(REVEAL,SEAM),
                                        (SLATE,KERB),(REVEAL,SEAM)]):
            q=[prev[j],prev[j+1],now[j+1],now[j]]
            if i==1 and j==0:q=q[1:]
            normal=UP if j%2==0 else (-sg*cos(pi*(i-.5)/32),0,-sin(pi*(i-.5)/32))
            b.face(q,kind,dye,normal)
        prev=now


def lay_out(origin):
    for side,key in [(-1,'West'),(1,'East')]:
        b=Batch("Entrance."+key,'entry','body',origin)
        cabin(b,side)
        crossing(b,side)
        approach(b,side)
        forecourt(b,side)
    return [HOUSE,ISLAND,POST,*READERS,HOOD]
