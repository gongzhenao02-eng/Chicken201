"""3917–3947. The two directory stops and the turn by residences A and E.

The 3919 map is on the east side of the central avenue. The map at
3932 is on the inside of the next turn. Its approach and arrows differ.
No geotags, photographs or external camera data are embedded.
"""
from math import cos, sin, pi, hypot, sqrt
from random import Random

from survey_parts52 import Plane, quad, box, tile, hedge, tone
from wayfinding67 import text, logo


SIGNS=((151.173,-106.155,0.,1.),(155.535,-59.424,-1.,0.))
INK='1f3556'
RUST=('453822','68532b','9d6433','4f4327','6a542f','b66939')
HOLLY=('283821','3b5029','687335','344525','556531','8c9a59')


def campus_map(a,data,corner):
    # Use the same east/north axes as the survey plans. Keep the notch
    # on the south boundary and the taper at the northwest end.
    def mp(x,y,d):
        return a.p((x-.064*y)/948.,1.622+y/956.-.000062*x,d)
    def strip(ring,c,d,width,closed):
        pairs=zip(ring,ring[1:]+(ring[:1] if closed else []))
        for (x,y),(u,v) in pairs:
            r=hypot(v-y,u-x)
            if r<.013:continue
            h=width*(v-y)/r
            k=width*(x-u)/r
            quad(a.s,c,[mp(x+h,y+k,d),mp(u+h,v+k,d),mp(u-h,v-k,d),mp(x-h,y-k,d)])
    outline=[(-441,202),(-343,259),(372,265),(410,231),(418,-216),
             (85,-216),(72,-193),(-76,-193),(-108,-213),(-329,-206)]
    # The site is star-shaped from the centre of the printed graphic.
    # Draw both sides of the fine boundary stroke to retain the corners.
    for p,q in zip(outline,outline[1:]+outline[:1]):
        a.s.facet([mp(0,0,.126),mp(*q,.126),mp(*p,.126)],[tone('cbc9c2',1.)]*3,[(0,1,2)])
    strip(outline,'e4e2db',.128,6,True)
    for _,x0,z0,x1,z1,w in data['survey37']['segments']:
        strip([(x0,-z0),(x1,-z1)],'f5f5f0',.131,max(2.,w*.647),False)
    for plan in data['plans']:
        rings=plan['rings']
        # Fill the actual plan (including its courtyard holes) using
        # even-odd intersections. Split the local highlight at the walk
        # so one sign shows B and the next sign shows A.
        ys=sorted({y for ring in rings for x,y in ring}|({106.} if plan['group']=='15AB' else set()))
        for y0,y1 in zip(ys,ys[1:]):
            if y1-y0<.02:continue
            y=(y0+y1)*.5
            edges=[]
            for ring in rings:
                for (x,b),(u,f) in zip(ring,ring[1:]+ring[:1]):
                    if min(b,f)<y<max(b,f):
                        slope=(u-x)/(f-b)
                        edges.append((x+(y-b)*slope,x+(y0-b)*slope,x+(y1-b)*slope))
            edges.sort()
            col='319262' if plan['group']=='15AB' and ((y<106)==corner) else '969a9e'
            for j in range(1,len(edges),2):
                _,l,r=edges[j-1]
                _,m,n=edges[j]
                quad(a.s,col,[mp(l,y0,.136),mp(m,y0,.136),mp(n,y1,.136),mp(r,y1,.136)])
        for ring in rings:strip(ring,'676f70',.138,1.7,True)


def pointer(a,u,y,d,theta):
    def pt(x,h):
        return a.p(u+.083*(x*cos(theta)-h*sin(theta)),y+.083*(h*cos(theta)+x*sin(theta)),d)
    quad(a.s,INK,[pt(-.124,-.551),pt(.124,-.551),pt(.124,.539),pt(-.124,.539)])
    for q in (-1,1):
        quad(a.s,INK,[pt(0,.618),pt(.618*q,.067),pt(.486*q,-.107),pt(0,.287)],both=True)


def labels(a,corner):
    if corner:
        rows=(('本科生公寓','Undergraduate Student Residence',0),
              ('研究生中心','Graduate Student Center',pi/2),
              ('学术楼','Academic Building',pi/2),
              ('会议中心','Conference Center',pi/2),
              ('服务楼','Service Building',pi/4))
    else:
        rows=(('本科生公寓 A、B 栋及运动场','Residence A / B   ·   Sports Field',-pi/2),
              ('本科生公寓 E、F 栋及服务楼','Residence E / F   ·   Service Building',pi/2),
              ('本科生公寓 C、D、G、H 栋','Residence C / D / G / H',0))
    for j,(cn,en,t) in enumerate(rows):
        h=(1.042-.128*j) if corner else (1.012-.194*j)
        if not corner or j not in (2,3):pointer(a,-.377,h,.138,t)
        w=min(.636,len(cn)*(.053 if corner else .046))
        text(a,-.302+w/2,h+.03,.14,cn,w,.056 if corner else .062,INK)
        w=min(.637,len(en)*.0181)
        text(a,-.302+w/2,h-.022,.14,en,w,.032,INK)


def directories(S,put,flat,data):
    # Remove just the old rectangular sign and the unmarked duplicate.
    flat['parcel'][:]=[p for p in flat['parcel'] if (p[0],p[2])!=(216.188,-70.902)]
    flat['fwDirectory'][:]=[p for p in flat['fwDirectory'] if p[0]!=154 or p[2]!=-114]
    for i,(x,z,nx,nz) in enumerate(SIGNS):
        s=S()
        a=Plane(s,x,z,nx,nz)
        a(0,1.081,0,1.064,2.162,.127,'77746d')
        a(0,1.581,.066,1.067,.827,.087,'878480')
        a(-.358,2.053,.069,.351,.218,.089,'77766f')
        a(.183,2.083,.014,.695,.159,.112,'aca89e')
        logo(a,-.356,2.073,.124,.082)
        text(a,-.356,2.019,.125,'昆山杜克大学',.151,.022,INK)
        # Blue metal side fold and single divider below the map.
        a(-.052,.587,.081,.948,1.154,.056,'a29e94')
        a(.422,.584,.117,.019,1.142,.039,'22477c')
        a(-.052,1.149,.116,.951,.018,.019,'22477c')
        a(0,.024,0,1.082,.048,.224,'494943')
        campus_map(a,data,bool(i))
        labels(a,bool(i))
        put('fw69TurnSign' if i else 'fw67Directory',s,x,z,24)
        # The return view in 3921 shows a second set of directions on
        # the reverse, not another map floating in the planting.
        if not i:
            s=S()
            a=Plane(s,x,z,0,-1)
            a(.029,1.575,.079,.967,1.075,.053,'928f87')
            a(.029,1.019,.104,.964,.022,.051,'294669')
            for j,(cn,en,t) in enumerate((('本科生公寓 E, F 栋','Residence E / F',-pi/2),
                     ('本科生公寓 A, B 栋','Residence A / B',pi/2),
                     ('研究生中心','Graduate Student Center',0))):
                h=1.882-j*.314
                pointer(a,-.353,h,.118,t)
                text(a,.021,h+.036,.119,cn,min(.571,len(cn)*.044),.067,INK)
                text(a,.032,h-.042,.119,en,.545,.042,INK)
            put('fw69ReturnSign',s,x,z,24)


AXIS=148.
SPAN=1.919
RADIUS=8.154
EDGE=-57.823
TOUCH=EDGE-RADIUS
WEST=(108.641,146.081,-99.119,3.151)
EAST=(149.919,188.546,-103.335,3.077)


def on_turn(x,z,extra=0.):
    # Inside the tangent of the two quarter-circles. The kerb, planting
    # exclusion, soil atlas, mesh and avatar all use these coordinates.
    d=abs(x-AXIS)-SPAN
    if z>EDGE+extra or z<TOUCH-extra:return False
    return d<=extra or (d<RADIUS and hypot(RADIUS-d,z-TOUCH)>RADIUS-extra)


def tangent(q,t):
    return AXIS+q*(SPAN+RADIUS*(1.-cos(t))),TOUCH+RADIUS*sin(t)


def surfaces(lawn,street,uv):
    def stamp(poly,grass=False):
        pts=[uv(a,b) for a,b in poly]
        lawn.polygon(pts,255 if grass else 0)
        street.polygon(pts,0)
    def rect(l,r,b,f,grass=False):
        stamp([(l,b),(l,f),(r,f),(r,b)],grass)
    rect(136.42,158.666,-112.278,-57.908,True)
    rect(108.643,136.43,-104.876,-96.322,True)
    for l,r,z,w in (WEST,EAST):rect(l,r,z-w*.5,z+w*.5)
    rect(AXIS-SPAN,AXIS+SPAN,-112.286,EDGE)
    for q in (-1,1):
        stamp([tangent(q,pi*i/48) for i in range(25)]+[(AXIS+q*SPAN,EDGE)])


def blocks(mask,x,z):
    # Stop the west walk before the facade corner. The E/F service
    # doors keep their external access. Retire disconnected old stamps
    # only within the two baselines confirmed by the aerial.
    for l,r,b,w in (WEST,EAST):
        mask[(x>l-.16)&(x<r+.165)&(abs(z-b)<w*.5-.019)]=1
    mask[(abs(x-AXIS)<SPAN)&(z>=-111.1)&(z<EDGE+.022)]=1
    # The recess on the south side of the A/B branch reaches the
    # service doors. Keep the other three corners in the planting.
    mask[(x>=158.74)&(x<166.35)&(z>-101.96)&(z<-100.29)]=1
    for a,b,_,_ in GROVE:
        mask[(x-a)**2+(z-b)**2<.44**2]=0
    d=abs(x-AXIS)-SPAN
    mask[(z>=TOUCH)&(z<EDGE)&(d>-.18)&(d<RADIUS)&
         ((RADIUS-d)**2+(z-TOUCH)**2>RADIUS**2)]=1
    for a,b,n,m in SIGNS:
        mask[(abs((x-a)*n+(z-b)*m)<.321)&(abs((x-a)*m-(z-b)*n)<.67)]=0



def heights(grid):
    def rect(l,r,b,f,h):
        for i in range(round(l*4),round(r*4)+1):
            for j in range(round(b*4),round(f*4)+1):grid[i*8192+j]=h
    for l,r,z,w in (WEST,EAST):rect(l,r,z-w*.5,z+w*.5,67)
    rect(AXIS-SPAN,AXIS+SPAN,-105,EDGE,73)
    rect(158.74,166.35,-101.96,-100.29,65)
    for i in range(551,635):
        for j in range(-265,-229):
            if on_turn(i*.25,j*.25):grid[i*8192+j]=73


def rounded(s,q):
    # A continuous fillet from the two long centre strips out to
    # the edge of the grassy curve. No tangent kerb across the turn.
    from survey_parts52 import tone
    def pt(t,y=.073):
        x,z=tangent(q,t)
        return x,y,z
    count=34
    for i in range(count):
        t,u=i*pi/(2*count),(i+1)*pi/(2*count)
        a,b=pt(t),pt(u)
        edge=AXIS+SPAN*q
        points=[(edge,.073,a[2]),a,b,(edge,.073,b[2])]
        if q>0:points.reverse()
        if not i:
            tri=(points[0],points[2],points[3]) if q<0 else points[:3]
            s.facet(tri,[tone('b3b1aa',1.)]*3,[(0,1,2)])
        else:quad(s,'b3b1aa',points)
        def side(t,h,v):
            return (AXIS+q*(SPAN+RADIUS-(RADIUS-v)*cos(t)),h,TOUCH+(RADIUS-v)*sin(t))
        quad(s,'858681',[side(t,.074,0),side(u,.074,0),side(u,.074,.093),side(t,.074,.093)],both=True)
        quad(s,'717775',[side(t,.074,.093),side(u,.074,.093),side(u,.004,.093),side(t,.004,.093)],both=True)


def walk(S,put,flat):
    from detail67 import paving
    for k in ('fwGrate','fwWell'):
        flat[k][:]=[v for v in flat[k] if not (138.81<v[0]<158.4 and -111.01<v[2]<-58.)]
    # Meet the end of the old walk at -105. The short north rectangle
    # is retained up to that exact joint, beneath the staggered turn.
    flat['fwPath380'][:]=[p for p in flat['fwPath380'] if not (abs(p[0]-148)<.021 and -142.99<p[2]<-104.)]
    s=S();a=Plane(s,0,0,0,1)
    for l,r,z,w in (WEST,EAST):
        paving(a,(l+r)/2,z,r-l-.004,w,.067,1.157,.617,c='b7b6b0')
    paving(a,AXIS,-82.486,2*SPAN,45.024,.073,.682,1.036,c='b6b4ae')
    put('fw67ResidenceWalk0',s,148,-89,28)
    s=S()
    for q in (-1,1):rounded(s,q)
    put('fw69CornerPaving',s,148,-61,56)


# The trees in 3918–3928 still have small dense green leaves when
# the row in 3929–31 to their south is already bare. Match the winter
# silhouette on the same ground point as the supporting stakes.
GROVE=(
    (152.716,-107.054,0,1.481),(152.556,-98.869,0,1.563),
    (152.368,-91.355,0,1.297),(152.539,-80.466,0,1.614),
    (152.028,-73.582,0,1.359),(143.993,-74.813,0,1.391),
    (143.714,-83.168,5,1.487),(141.871,-95.663,0,1.483),
)
BEDS=(
    # Outer face and flanking strips on either side of the 3919 sign.
    (150.392,-108.488,150.392,-105.667,1.039,.456,HOLLY),
    (150.418,-105.477,153.875,-105.477,.837,.382,RUST),
    (154.187,-105.641,158.847,-105.641,1.078,.443,HOLLY),
    (152.317,-106.081,152.317,-109.884,.957,.42,HOLLY),
    # The shorter return by 3932 faces west.
    (155.119,-59.818,155.119,-58.976,.907,.343,HOLLY),
    (155.431,-58.586,158.812,-58.592,1.016,.473,HOLLY),
    (156.269,-59.025,156.363,-60.894,.937,.525,RUST),
    # 3922–28. The low bronze leaf line curls round at the near end.
    (150.855,-100.981,150.834,-87.019,1.613,.516,HOLLY),
    (150.829,-87.04,150.799,-72.172,1.605,.527,HOLLY),
    (150.818,-72.271,150.834,-65.78,1.548,.505,HOLLY),
    (151.561,-100.802,157.536,-100.805,1.344,.432,HOLLY),
    (155.736,-98.94,156.143,-88.458,2.491,.612,RUST),
    (154.768,-82.806,155.816,-72.117,2.316,.635,HOLLY),
    (156.479,-71.583,163.361,-70.151,1.186,.605,HOLLY),
    (144.871,-96.618,144.945,-84.587,1.431,.441,HOLLY),
    (145.098,-79.544,145.074,-65.694,1.386,.504,HOLLY),
    (137.394,-95.315,138.256,-88.092,1.386,.527,HOLLY),
    (138.367,-77.263,137.704,-68.214,1.278,.536,RUST),
)


DRIFTS=((151.99,157.63,-101.03,-86.934),
        (151.993,158.184,-83.236,-71.063),
        (136.828,144.625,-77.735,-66.372),
        (137.691,144.381,-95.423,-84.867))

def shoots(i):
    # The near leaves and medium-distance crowns share the 3934 planting.
    x0,x1,z0,z1=DRIFTS[i]
    rng=Random(3922+i)
    for k in range(184):
        x=rng.uniform(x0,x1)
        z=rng.uniform(z0,z1)
        h=.19+.116*sin(x*2.29+z*.39)+.087*sin(z*1.658)
        if h<.121:continue
        colors=HOLLY if i==2 or k%3==0 else RUST
        near=i==0 and x<154.1 and -99.125<z<-91.4
        yield x,z,h,k*2.399,colors,[rng.choice(colors) for _ in range(4)],near

def young_leaves(s,l,b,r,f,w,h,seed,palette,low):
    # Rust-coloured tips concentrated on the sunlit side, with small
    # opposite leaves and dark older growth still visible below.
    rng=Random(seed)
    length=hypot(r-l,f-b)
    step=.427 if low else .108
    n=round(length/step)
    for j in range(n):
        t=(j+.38)/n
        x=l+(r-l)*t
        z=b+(f-b)*t
        u=rng.uniform(-.4,.42)*w
        p=x-(f-b)*u/length,h*(1.-.56*u*u)+rng.uniform(-.054,.024),z+(r-l)*u/length
        if seed>3926 and .63*cos(.784*j)+rng.random()<.677:continue
        v=2.399*j
        h1=rng.uniform(.063,.191)
        end=p[0]+.063*cos(v),p[1]+h1,p[2]+.058*sin(v)
        if not low:s.reed('796042',p,end,.006,3)
        for i in range(2 if low else 6):
            m=(i+.26)/6
            a=v+i*pi+(i//2)*.893
            col=rng.choice(('97512a','a86135','b47542','885331','998343') if
                           palette==RUST or j%8<4 else ('617731','797d37','72834e'))
            s.leaf(col,tuple(q+(r-q)*m for q,r in zip(p,end)),a,.082,.043,.024,.011)


def growth(S,put,flat):
    from clearance67 import discard_sites
    from study69 import add_tree
    # 3919–26. Move the old winter-only fork and its fittings together.
    discard_sites(flat,lambda x,z:136.67<x<158.751 and -112.133<z<-71.44)
    for k in ('fwBorder0','fwBorder1','fwBorder2','v38Hedge'):
        flat[k][:]=[v for v in flat[k] if not(137.116<v[0]<158.711 and -114.372<v[2]<-57.917)]
    for i,(x,z,family,h) in enumerate(GROVE):
        a=i*2.399+.711
        add_tree(flat,family,x,z,h,a,'fwLime')
    for low in (False,True):
        for i in range(0,len(BEDS),3):
            s=S()
            for j,(l,b,r,f,w,h,palette) in enumerate(BEDS[i:i+3]):
                seed=3918+i+j
                hedge(s,(l,b),(r,f),w,h,seed,palette,low)
                young_leaves(s,l,b,r,f,w,h,seed,palette,low)
            l,b,r,f,*_=BEDS[i]
            put(('far' if low else '')+'fw69Holly'+str(i//3),s,(l+r)*.5,(b+f)*.5,51)
    # Broken, open drifts between the cut hedge and the building.
    # Keep clear of the two glass doors and both road branches.
    for i,(x0,x1,z0,z1) in enumerate(DRIFTS):
        s=S()
        for x,z,h,ang,palette,colors,near in shoots(i):
            s.bough((x,h*.511,z),.404,h*.586,*palette[:3],ang,not near)
            for j in range(4):
                u=ang+j*1.662
                p=(x+.234*sin(u),.722*h,z+.211*cos(u))
                s.leaf(colors[j],p,u,.168,.144,.051,.031)
        put('fw69Runners'+str(i),s,.5*(x0+x1),.5*(z0+z1),51)
    # At the inside edge of the corner the planted border follows a
    # circular sweep, with a thin green spill below the reddish tips.
    for low in (False,True):
        s=S()
        for q in (-1,1):
            for i in range(8):
                def p(j):
                    t=j*pi/16
                    return AXIS+q*(SPAN+RADIUS-(RADIUS-.885)*cos(t)),TOUCH+(RADIUS-.885)*sin(t)
                l,b=p(i)
                r,f=p(i+1)
                if q>0 and i>5:continue
                hedge(s,(l,b),(r,f),1.411,.419,3928+i,HOLLY,low)
                young_leaves(s,l,b,r,f,1.384,.419,3928+i,RUST,low)
        put(('far' if low else '')+'fw69TurnBeds',s,148,-62,51)
