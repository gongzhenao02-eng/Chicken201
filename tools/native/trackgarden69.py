"""3733–51 / 3883–93. Calibrate beds to the track walk and parking edges.

The only slopes are in the planting. The scooter strip, its two openings,
the paving round the tennis corner and the walking line stay at grade.
"""
from math import sin,cos,pi,hypot
from random import Random
from detail67 import Plane,paving,box,quad,tile
from survey_parts52 import tone,hedge
from study69 import OCHRE,COPPER
from stands67 import ROAD_PIT

# scooter positives are forward along the +Z axis in asset coordinates
SCOOTERS=((-130.006,0,-1.68,.932),(-131.236,1,-1.39,.923),
          (-135.033,3,-1.61,.886),(-136.125,2,-1.408,.89),(-138.174,0,-1.815,.928),
          (-160.761,3,-1.421,.872),(-161.852,1,-1.836,.898),(-166.019,1,-1.587,.939),
          (-166.965,0,-1.589,.841),(-168.387,3,-1.637,.906),(-169.859,3,-1.51,.937))
CYCLES=((-126.97,-.34),(-128.372,-.115),(-137.14,.071),
        (-158.756,.33),(-159.615,-.097),(-171.146,-.22))
# Locally flat, in front of each of the two sheltered service entrances.
DOORS=(-133.175,-164.194)
EDGE=267.648
PARK=265.237
PADS=((-139.67,-125.118),(-171.824,-157.834))
SPUR=-221.129
# Evergreen shade, open deciduous saplings, dark small-leaved shrubs.
# See both sides of the same corner before placing another tree.
TREES=((265.67,-105.99,0,.88),(265.02,-115.444,0,.752),(264.45,-122.811,2,.552),
       (264.055,-131.12,4,.428),(264.847,-138.276,0,.961),
       (265.291,-152.518,0,.907),(265.329,-174.793,0,.779),(259.174,-178.194,2,.446),
       (274.399,-216.844,0,.911),(281.792,-216.309,4,.808),
       (266.567,-96.554,4,.931),
       # From the track the two compact green crowns flank the corner
       # of D. The higher bare stem is behind the glass hatch in 3750.
       (272.315,-212.173,5,1.324),(272.84,-218.611,4,.974),
       (273.021,-205.106,0,.833),(275.273,-210.628,2,.457),
       (283.416,-220.604,3,1.31),(284.273,-217.494,5,.794))
SHRUB=('273921','405534','61723d','293d27','637744','838852')
LIMES=('4e5027','636831','838b37','464d22','9d9e44','aba742')
ROSE=('752e32','cc8488','a1564a','be626c','e4a2ac','e7b0ac')


def surfaces(lawn,street,uv):
    def rect(x,z,u,v,grass):
        lawn.rectangle((uv(x,z),uv(u,v)),255 if grass else 0)
        street.rectangle((uv(x,z),uv(u,v)),0)
    import oval69
    oval69.surfaces(lawn,street,uv)
    import stand69
    stand69.surfaces(lawn,street,uv)
    rect(263.,-140.68,EDGE,-102.09,True)
    rect(251.199,-185.976,EDGE,-177.029,True)
    rect(264.558,-177.11,EDGE,-157.356,True)
    for b,f in PADS:rect(PARK,b,EDGE,f,False)
    for z in DOORS:rect(260.44,z-.852,EDGE,z+.852,False)
    rect(267.62,-224.779,270.348,-64.194,False)
    rect(266.13,-94.69,267.62,-64.226,True)
    rect(266.204,-94.673,267.84,-91.645,False)
    rect(269.968,-223.807,282.182,-214.193,True)
    rect(270.117,SPUR-1.04,278.778,SPUR+1.04,False)
    rect(251.221,BRANCH,EDGE,TANGENT,False)
    lawn.polygon([uv(x,z) for x,z in TURN+[(EDGE,TANGENT)]],0)


def blocks(mask,x,z):
    from colleges69 import PIERS
    # Reopen the old canopy location. Only the new stair void itself,
    # the rims and the back of the shelter are sealed below ground.
    mask[(x>=251.21)&(x<=EDGE+.13)&(z>=BRANCH)&(z<=TANGENT)]=1
    mask[(x>TX)&(x<EDGE+.13)&(z>TANGENT)&(z<TZ)&((x-TX)**2+(z-TZ)**2>=RADIUS**2)]=1
    mask[(x>270.1)&(x<279.8)&(abs(z-SPUR)<.975)]=1
    u,v=ROAD_PIT
    mask[(abs(x-u)<1.624)&(z>=v-2.397)&(z<v+3.351)]=0
    mask[(abs(x-u)<1.642)&(z>v-4.878)&(z<v-4.422)]=0
    mask[(abs(x-u-1.316)<.333)&(z>=v-4.672)&(z<v-2.19)]=0
    # Keep the shrub crest and the parked bikes solid. The lower part
    # beside the path is open grass, including the abandoned post base.
    for start,end,left in ((-140.63,-102.08,262.871),(-178.36,-157.402,264.409)):
        mask[(x>left)&(x<265.376)&(z>start)&(z<end)]=0
        mask[(x>=265.376)&(x<EDGE+.055)&(z>start)&(z<end)]=1
    for b,f in PADS:mask[(x>PARK-.055)&(x<EDGE-.119)&(z>b+.057)&(z<f-.057)]=0
    # Include the passage, but keep all pier and service core footprints.
    mask[(x>248.7)&(x<262.941)&(z>-135.991)&(z<-110.127)]=1
    mask[(x>250.571)&(x<261.588)&(z>-110.225)&(z<-102.705)]=1
    mask[(x>250.872)&(x<264.392)&(z>-176.718)&(z<-159.866)]=1
    for d,start,b,f in ((DOORS[0],260.613,-135.728,-130.343),(DOORS[1],262.549,-167.033,-161.673)):
        mask[(x>=start-3.58)&(x<start+.311)&(z>b-.151)&(z<f+.139)]=0
        mask[(x>start+.244)&(x<268.21)&(abs(z-d)<.926)]=1
    for tag in ('B','C'):
        for a,b in PIERS[tag]:
            if tag=='C' and b>-159.:continue
            mask[(x-a)**2+(z-b)**2<.513**2]=0
    for a,b,k,h in TREES:mask[(x-a)**2+(z-b)**2<.421**2]=0
    mask[(x>=EDGE+.034)&(x<=270.352)&(z<-64.3)&(z>-223.5)]=1
    from oval69 import WEST_MAST,WEST_COVER,NORTH_GROVE
    mask[(x-276.)**2+(z+75.)**2<1.41]=1
    mask[(x>=266.446)&(x<276.516)&(z>-77.871)&(z<-62.104)]=1
    for a,b,k,h in NORTH_GROVE:mask[(x-a)**2+(z-b)**2<.397**2]=0
    a,b=WEST_COVER
    mask[(abs(x-a)<1.57)&(abs(z-b)<3.49)]=0
    a,b=WEST_MAST
    mask[(x-a)**2+(z-b)**2<.718**2]=0
    from oval69 import east_blocks
    east_blocks(mask,x,z)


def heights(grid):
    for i in range(1000,1125):
        for j in range(-898,-253):
            x,z=i*.25,j*.25
            y=None
            if (262.58<x<EDGE and -140.63<z<-102.08) or (264.44<x<EDGE and -178.36<z<-157.402):
                y=round(1000*slope(x,z))
            if EDGE<=x<270.353:y=54
            if PARK<=x<EDGE and any(b<=z<=f for b,f in PADS):y=53
            if 251.213<x<EDGE and BRANCH<z<TANGENT:y=54
            if TX<x<EDGE and TANGENT<=z<TZ and (x-TX)**2+(z-TZ)**2>RADIUS**2:y=54
            if 261.<x<EDGE and any(abs(z-d)<.93 for d in DOORS):y=55
            if 270.319<x<279.79 and abs(z-SPUR)<1.044:
                y=54 if x<276.923 else 157 if x<277.152 else 293 if x<277.44 else 444
            if y is not None:grid[i*8192+j]=y


def foot(a):
    """Two straight-bar frames in 3736. Rear dropout towards the walk."""
    ink='343739';white='e7e6df'
    for x in (-.542,.519):
        for j in range(20):
            def rim(n,r=.331):return x+r*cos(pi*n/10),.419+r*sin(pi*n/10),0
            a.line(ink,rim(j),rim(j+1),.032,6)
            a.line('b9bfc2',rim(j,.309),rim(j+1,.309),.007,4)
            if j%2==0:a.line('989998',(x,.419,0),rim(j,.303),.005,3)
        a.line(ink,(x,.419,-.056),(x,.419,.056),.034)
    for q in (-1,1):
        for x,y in ((-.047,.371),(-.182,.843)):a.line(white,(-.542,.419,q*.038),(x,y,q*.021),.019,6)
        a.line('616569',(.516,.424,q*.051),(.371,.806,q*.041),.022,6)
        a.line(ink,(.287,1.049,q*.256),(.287,1.049,q*.16),.022)
        a.line(ink,(-.041,.392,0),(-.041+q*.087,.392+q*.092,.067*q),.014)
        a(-.041+q*.087,.392+q*.092,.111*q,.077,.021,.091,ink)
    a.line(white,(-.043,.365,0),(.367,.748,0),.052,8)
    a.line(white,(-.045,.365,0),(-.193,.89,0),.032,6)
    a.line(white,(-.166,.795,0),(.337,.89,0),.033,6)
    a.line('686868',(-.171,.835,0),(-.222,1.013,0),.023)
    a.line(ink,(.39,.768,0),(.287,1.049,0),.029)
    a.line(ink,(.287,1.049,-.253),(.287,1.049,.253),.017)
    a.line('555754',(-.208,.351,0),(-.326,.059,.161),.011)
    a(-.204,1.027,0,.228,.049,.154,ink)
    a(.231,.866,0,.111,.063,.092,'374352')


def furniture(S,put,flat):
    s=S()
    for z,angle in CYCLES:
        foot(Plane(s,266.411,z,sin(angle),-cos(angle)))
    put('fw69TrackCycles',s,266.417,-148.)
    s=S()
    for j,(z,k,angle,scale) in enumerate(SCOOTERS):
        x=266.381+.087*sin(j*2.7)
        flat['fwScoot'+str(k)].append([round(x,3),.056,z,scale,angle])
        a=Plane(s,x,z,sin(angle),cos(angle))
        if j in (0,1,3,6,9):
            # Rack and top box are in the very same pose as the bike.
            a(0,.056+.683*scale,-.69*scale,.487,.047,.473,'2f383e')
            a(0,.056+.865*scale,-.715*scale,.417,.331*scale,.362,'45474e')
            a(0,.056+1.035*scale,-.715*scale,.432,.045,.376,'282e33')
            a(0,.056+.924*scale,-.715*scale-.184,.333,.026,.014,'99382e')
        if j in (0,2,5,7,9):
            # Quilted lap cover: curved front transitioning to the seat.
            for side in (-1,1):
                for i in range(6):
                    def p(t,u):
                        v=t/6.
                        return a.p(side*(.324-.116*u+.071*sin(v*5.641))*(1.-.088*v),
                                   .056+scale*(1.026-.491*u-.161*v-.19*v*u)+.056*sin(v*5.92),
                                   scale*(.232-.577*v+.079*u))
                    quad(s,'585369' if j==0 else '212728',[p(i,0),p(i,1),p(i+1,1),p(i+1,0)],both=True)
                    quad(s,'5d576e' if j==0 else '353538',[p(i,0),p(i+1,0),
                         a.p(0,.056+scale*(1.071-.167*(i+1)/6),scale*(.232-.577*(i+1)/6)),
                         a.p(0,.056+scale*(1.071-.167*i/6),scale*(.232-.577*i/6))],both=True)
    for z in (-125.48,-131.811,-158.174,-162.64,-167.655,-171.571):
        b=265.401
        box(s,'343738',b,.086,z,.296,.064,.298)
        for lo,hi,c in ((0.,.16,'bf3a27'),(.16,.26,'eeeede'),(.26,.373,'c43429'),(.373,.448,'ecebde'),(.448,.522,'be3526')):
            s.disk(c,b,.119+(lo+hi)/2,z,.134-.171*lo,hi-lo,.134-.171*hi,n=12)
    for start,end in ((-125.48,-131.811),(-158.174,-162.64),(-167.655,-171.571)):
        for j in range(12):
            def line(t):return 265.401,.547-.065*sin(t*pi/12),start+(end-start)*t/12.
            s.reed('dddccd',line(j),line(j+1),.011,5)
    put('fw69TrackCovers',s,266.382,-149.)


# Quarter turn on the C-side of the light branch paving.
# 3745/3823. The pale branch is continuous from the C/D courts.
# Tangent to the track on its east side, with no second parallel apron.
BRANCH=-183.842
TANGENT=-179.872
RADIUS=7.36
TX=EDGE-RADIUS
TZ=TANGENT+RADIUS
TURN=[(TX+RADIUS*sin(i*pi/56),TZ-RADIUS*cos(i*pi/56)) for i in range(29)]


def paving_run(S,put,flat):
    # Do not leave the first stone strip fighting the newer slabs at a
    # distance. The west end of the main aisle is a clean, dark saw cut.
    flat['fwPath270'][:]=[p for p in flat['fwPath270'] if not (
        abs(p[0]-269.)<.08 and -224.44<p[2]<-64.61)]
    s=S()
    a=Plane(s,0,0,0,1)
    for b,f in PADS:
        paving(a,(PARK+EDGE)/2,(b+f)/2,EDGE-PARK,f-b,.053,.608,.987,c='d9d7cd')
        for side in (b,f):box(s,'847f71',(PARK+EDGE)/2,.034,side,EDGE-PARK,.041,.023)
    for z in DOORS:
        x=263. if z>-145 else 264.578
        for i in range(3):
            tile(s,'97978c',(PARK+x)/2,.054,z+.539*(i-1),PARK-x-.004,.533)
    put('fw67ParkingStrip',s,266.39,-148.,56)
    s=S()
    # The track path is a continuous strip. Keep it a single grade at
    # every join, including the two gaps formerly left by the cloth mesh.
    a=Plane(s,269.,-126.,1,0)
    for begin,end in ((0.,31.25),(31.25,62.5),(62.5,98.)):
        n=round((end-begin)/1.256)
        for i in range(n):
            u=begin+(end-begin)*(i+.5)/n
            for j in range(4):
                v=(j-1.5)*.676
                tile(s,('999b9c','969999','a0a09f','9b9d9f')[(i+3*j)%4],
                     269.+v,.054,-126.-u,.67,(end-begin)/n-.007)
        a((begin+end)/2,.027,0,end-begin,.039,2.7,'787c7a')
        a((begin+end)/2,.045,-1.322,end-begin,.023,.048,'646768')
    put('fw69TrackWalk',s,269.,-175.,56)
    # The light branch runs through to the tennis corner, then widens.
    s=S();a=Plane(s,0,0,0,1)
    paving(a,(EDGE+251.221)/2,(BRANCH+TANGENT)/2,EDGE-251.221,TANGENT-BRANCH,
           .054,.951,.468,c='d0cdc3')
    # A tiled fillet without a second sunken square peeking through.
    for j,(x,z) in enumerate(TURN[:-1]):
        x1,z1=TURN[j+1]
        for m in range(8):
            y=.054
            l0,l1=m/8,(m+1)/8
            def corner(x,z,t):return x,y,TANGENT+t*(z-TANGENT)
            quad(s,'cfcdbf',[corner(x,z,l0),corner(x,z,l1),corner(x1,z1,l1),corner(x1,z1,l0)],.97+.015*((j+m)%3))
        s.reed('b4ad9c',(x,.053,z),(x1,.053,z1),.032,6)
    for j in range(10):tile(s,'81837b',267.536-.136*j,.058,BRANCH+.393-.033*j,.136,.047)
    put('fw69TennisTurn',s,260.,-183.,56)
    s=S()
    # 3749: two pale steps, planting on either side, one grated drain
    # at the front edge. The first tread faces west, the flight turns.
    x0=270.352;x1=ROAD_PIT[0]-1.878
    paving(Plane(s,0,0,0,1),(x0+x1)/2,SPUR,x1-x0,2.135,.057,1.092,.543,c='c4c3b9')
    x=271.902;z=SPUR+1.297
    box(s,'3e4240',x,.04,z,.569,.058,.397)
    for i in range(10):box(s,'b5b4a8',x-.254+i*.057,.073,z,.023,.02,.402)
    for q in (-1,1):box(s,'c1c1ad',x,.078,z+q*.188,.572,.019,.037)
    for j in range(3):
        x=x0+(j+.5)*(x1-x0)/3
        box(s,'cac8bd',x,.041,SPUR-1.097,(x1-x0)/3-.009,.096,.073)
    put('fw69TrackSpur',s,273.,SPUR,56)


def slope(x,z):
    # Grading stops before paving; no height variation on either track.
    left=262.583 if z>-143. else 264.452
    t=max(0.,min(1.,(x-left)/.637))
    end=max(0.,min(1.,(EDGE-x)/3.42))
    for b,f in PADS:
        # Take a squared bite out of the slope for each parking strip.
        gap=max(0.,b-z,z-f)
        end=min(end,max(0.,gap/.943,(PARK-x)/1.589))
    for d in DOORS:end=min(end,max(0.,(abs(z-d)-.875)/.759))
    if z>-143.:end=min(end,max(0.,(z+140.632)/1.982),max(0.,(-102.08-z)/1.881))
    else:end=min(end,max(0.,(z+178.361)/1.833),max(0.,(-157.402-z)/1.693))
    return .017+min(t,end)*(.492+.032*cos(z*2.353)+.019*sin(x*2.117+z))


def soil(S,put):
    for k,(start,end,left) in enumerate(((-140.63,-102.08,262.58),(-178.36,-157.402,264.44))):
        s=S()
        n=round((end-start)/.423)
        xs=sorted(set([left,EDGE,PARK,263.174 if not k else 264.811]+[
            left+(EDGE-left)*j/11 for j in range(1,11)]))
        b,f=PADS[k]
        zs=sorted([start+(end-start)*j/n for j in range(n+1)]+[b,f,DOORS[k]-.86,DOORS[k]+.86])
        for j,(z,z1) in enumerate(zip(zs,zs[1:])):
            if abs((z+z1)/2-DOORS[k])<.86:continue
            for i,(x,x1) in enumerate(zip(xs,xs[1:])):
                if x>=PARK and b<(z+z1)*.5<f:continue
                vs=[(u,slope(u,v),v) for u,v in ((x,z),(x,z1),(x1,z1),(x1,z))]
                def color(u,h,v):
                    sun=.94+.072*sin(3.4*u+2.514*v)+.057*cos(u*8.333-v*5.723)
                    return tone('515330' if not k and v>-127 else '54552f',1.)*sun
                s.facet(vs,[color(*v) for v in vs],[(0,1,2),(2,3,0)])
        put('fw69TrackSoil'+str(k),s,(left+EDGE)/2,(start+end)/2,51)


def sprig(s,rng,x,y,z,h,r,c,low,buds=None):
    # A little light through the bare lower branches is important on
    # this slope. Vary the twig angles, not just the colour of a blob.
    root=x,y-.012,z
    centres={}
    for j in range(3 if low else 6):
        angle=2.3985*j+rng.uniform(-.389,.391)
        length=r*rng.uniform(.61,1.24)
        dx,dz=length*cos(angle),length*sin(angle)
        high=h*rng.uniform(.688,1.127)
        elbow=x+.368*dx,y+high*.383,z+.368*dz
        tip=x+dx,y+high,z+dz
        s.reed('685135',root,elbow,.014*h,4)
        s.reed('614d3b',elbow,tip,.009*h,4)
        if j==1 or (not low and j==4):
            centres[j]=(x+dx*.69,y+.808*high,z+dz*.69)
            s.bough(centres[j],r*.64,h*.287,c[0],c[1],c[2],angle,low)
        for k in range(3 if low else 10):
            t=.513+.488*k/(3 if low else 10)
            a=angle+2.39967*k
            p=x+t*dx,y+t*high,z+t*dz
            if j in centres or (not low and j in (2,5)):
                # Turn existing leaves out around the small rounded tips
                # instead of burying them inside the solid twig cluster.
                u,v,w=centres[1 if j<=2 else 4]
                a+=.683*j
                turn=sin(4.17*k)
                radius=r*(.481-.161*turn)
                p=(u+radius*cos(a),v+h*(.116+.127*turn),w+radius*sin(a))
            s.leaf(rng.choice(c[1:]),p,a,.117*rng.uniform(.68,1.32),.034+.051*sin(k),.039,.018)
        if buds and j%3==1:
            for i in range(5):
                s.leaf(buds,tip,i*1.256,.046,.027+rng.random()*.015,.023,.013)
            s.leaf('e5b559',tip,angle,.018,.044,.012)


def beds(S,put,flat):
    from clearance67 import discard_sites
    from study69 import add_tree
    from courtyard69 import palmate
    discard_sites(flat,lambda x,z:(263.824<x<267.645 and -178.735<z<-101.743) or
                  (254.442<x<267.63 and -182.913<z<-177.236) or
                  (251.211<x<EDGE and -185.957<z<BRANCH))
    for key in ('fwBorder0','fwBorder1','fwBorder2','v40Azalea','grass','fw43Root0','fw43Root1'):
        flat[key][:]=[p for p in flat[key] if not(259.349<p[0]<267.63 and -182.984<p[2]<-101.819)]
    for j,(x,z,k,scale) in enumerate(TREES):
        t=round(2.399*j+.63,3)
        add_tree(flat,k,x,z,scale,t)
        if scale>.519:flat['fwLime'].append([x,0.,z,scale,t])
    for low in (True,False):
        prefix='far' if low else ''
        # 3737: dark shrub on the crest; in 3734 bare soil below.
        for group,(lo,hi) in enumerate(((-140.27,-124.36),(-124.36,-102.44),(-177.986,-157.7))):
            s=S();rng=Random(3737+group)
            for j in range(round((hi-lo)/.536)):
                z=lo+(j+.392)*.536
                if min(abs(d-z) for d in DOORS)<1.27:continue
                x=(263.546 if group==0 else 263.762 if group==1 else 264.913)+.144*cos(j*3.449)
                if group==2:x-=.13
                height=(.615+.087*sin(j*1.027) if group==0 else .661+.139*cos(j*.881))
                sprig(s,rng,x,slope(x,z),z,height,.484,SHRUB if j%6 else LIMES,low,
                      'e4bc43' if group==0 and j%4==2 else None)
                if j%3==0 and group==1:
                    sprig(s,rng,x+1.059,slope(x+1.059,z),z,.844,.532,SHRUB,low)
            for j in range(55 if low else 306):
                x=rng.uniform(263.5 if group<2 else 264.53,EDGE-.135)
                z=rng.uniform(lo,hi)
                if min(abs(z-d) for d in DOORS)<1.04:continue
                if any(b-.137<z<f+.137 and x>PARK-.138 for b,f in PADS):continue
                h=slope(x,z)
                for k in range(3 if low else 8):
                    a=2.39*k+j*1.99
                    s.leaf(rng.choice(('999560','70683e','665a37','847b51','948d56')),
                        (x,h-.018,z),a,rng.uniform(.06,.17),rng.uniform(.041,.179),.016,.004)
            put(prefix+'fw69TrackHedge'+str(group),s,265.,(lo+hi)/2,51)
        # C corner: beneath a supported tree, behind the stepped path.
        s=S();rng=Random(3742)
        for j in range(26):
            z=-154.377+.377*j
            if abs(z+152.518)<.331:continue
            for i in range(3):
                x=264.338+i*1.274+.142*cos(j*1.889)
                h=(.644,.414,.278)[i]+.082*sin(j*1.933)
                sprig(s,rng,x,.041,z,h,.394+.08*cos(j),SHRUB if i==0 else COPPER if i==1 else LIMES,
                      low,rng.choice(ROSE[1:]) if i==2 and j%9 in (1,2,3,5,6) else None)
        for j in range(8):
            z=-176.446+.341*j
            x=261.285+.673*sin(j*1.149)
            palmate(s,(x,.042,z),j*.986,.646,'455428')
        put(prefix+'fw69TrackPink',s,265.,-157.,51)
        s=S();rng=Random(3746)
        hedge(s,(252.888,-177.83),(261.773,-177.83),1.174,.664,3746,SHRUB,low)
        hedge(s,(253.731,-179.139),(260.334,-179.139),1.303,.491,3747,OCHRE,low)
        for j in range(23):
            t=(j+.218)*pi/46
            x=TX+(RADIUS-.798)*sin(t)
            z=TZ-(RADIUS-.798)*cos(t)
            sprig(s,rng,x,.037,z,.467,.423,LIMES,low,'e3ae42' if j==11 else None)
        for j in range(6):
            x=254.267+1.675*j
            z=-177.776+.233*cos(j)
            sprig(s,rng,x,.039,z,.967,.626,SHRUB,low)
        put(prefix+'fw69TennisCurve',s,260.,-180.,51)
        s=S()
        for z,d in ((-222.842,5.881),(-219.497,5.742)):
            hedge(s,(270.86,z),(270.86+d,z),.897,.617,3749,OCHRE if z<-221 else SHRUB,low)
        hedge(s,(276.298,-219.16),(276.298,-214.574),1.112,.72,3750,SHRUB,low)
        hedge(s,(280.822,-221.956),(280.822,-214.797),.869,.533,3751,OCHRE,low)
        put(prefix+'fw69HatchBeds',s,276.11,-218.,51)
        s=S()
        # 3748. Two distinct bands of planting south of the paved spur.
        # Small dark leaves over the bank and a yellow-green lower edge.
        rng=Random(3748)
        for j in range(17):
            z=-218.844+j*.424
            x=272.847+.206*cos(j*1.74)
            sprig(s,rng,x,.034,z,.784+.11*sin(j),.738,SHRUB,low)
            sprig(s,rng,271.481,.021,z,.482+.07*cos(j),.558,OCHRE,low)
        for j in range(9):
            sprig(s,rng,274.02+j*.678,.028,-213.906,.615+.074*sin(j),.476,SHRUB,low)
        put(prefix+'fw69HatchUnderstory',s,274.,-216.,51)


def install(S,put,flat):
    paving_run(S,put,flat)
    furniture(S,put,flat)
    soil(S,put)
    beds(S,put,flat)
    import oval69
    oval69.vegetation(S,put,flat)
    oval69.paving(S,put,flat)
    oval69.east(S,put,flat)
