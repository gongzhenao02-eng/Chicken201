"""DKU ground survey, December. All distances use the local x-east, z-south frame.

Paint, paving and shallow planting do not create new obstructions. Larger
fixtures are fitted to previously occupied footprints. Aisles and doors retain
the same usable widths. Cultivars and unsurveyed dimensions are inferences.
"""
from math import cos, sin, hypot, pi, atan2
import random
from fieldwork import box, tile, quad, tone, COURTS

TAU = 2*pi


def streets(lawn, street, uv):
    """Reconcile aerial masks with the continuous edges in the walk sequences."""
    def plane(x,z,x1,z1,kind=0):
        rect=(uv(x,z),uv(x1,z1))
        lawn.rectangle(rect,255 if kind==2 else 0)
        street.rectangle(rect,255 if kind==1 else 0)
    # 3571–3581, 3644–3729, east athletics apron and south sports plaza.
    plane(209,-8.9,379,6.55)
    plane(210.6,-54,217,3.9)
    plane(210,-58.8,382,-52.04)
    plane(377.8,-202,386.9,-46.7)
    plane(267.3,-223.8,270.42,-58.)
    plane(379.48,-220.35,386.27,-50.65,1)
    for x in (232,252,276,295,314,339,361):
        plane(x-1.,-7.22,x+10.76,-5.06,2)
    # 3753–3800. Uninterrupted north carriageway, paved verges, crossing.
    plane(31.8,-237.8,276.1,-228.53)
    plane(31.8,-236.57,276.1,-229.71,1)
    for x,z in COURTS:
        plane(x-12.04,z-5.51,x+12.04,z+5.51)
    plane(39,-145.53,151,-140.59)
    plane(150,-147.6,249,-143.83)
    plane(27.43,-168.85,36.7,-151.32)
    # 3953–3985, 4025–4038. Preserve the cloud lawn beside the footpath.
    plane(20.35,-75.73,35.67,-65.33)
    plane(-55.3,-146.65,-34.19,-140.42,1)
    plane(-130.8,-20.,-122.5,9.)
    plane(-156.31,21.65,-142.9,52.56)
    plane(-213.36,-86.03,-209.23,-61.6)
    plane(-213.31,-43.7,-209.48,-30.22)
    plane(-240.39,154.72,-233.61,157.42)
    plane(-334.7,-152.41,-282.9,-149.72)


def shell(s,x,y,z,c,i,bench=False):
    # One drawn bucket in section. Each end curls up towards the raised side
    # lip. Connecting the seat and back eliminates the gap in a two-box seat.
    if not bench:
        y-=.206
        box(s,'5b6464',x+.04,y+.235,z,.301,.071,.308)
    box(s,'35434f',x+.03,y+.281,z,.272,.042,.419)
    rings=[(-.273,.307,.203),(-.248,.359,.261),(-.129,.341,.269),
           (.116,.332,.267),(.193,.386,.262),(.242,.601,.257),
           (.289,.784,.248),(.287,.824,.192),(.317,.805,.189)]
    pts=[];cols=[];faces=[]
    base=tone(c,.90+.079*sin(i*4.385))
    for j,(lx,ly,w) in enumerate(rings):
        if bench:ly=min(ly,.45)+max(0,ly-.45)*.6
        for v in (-1.,-.71,0.,.71,1.):
            q=v*v
            pts.append((x+lx-(.044*q if j>3 else 0),y+ly+(.044*q if j<5 else -.009*q),z+w*v))
            cols.append(base*(.82+.15*q+(.192 if j in (1,7) else 0.)+(.131 if j==6 else 0.)))
        if not j: continue
        for k in range(4):
            n=(j-1)*5+k
            faces.extend(((n,n+5,n+1),(n+1,n+5,n+6)))
    s.facet(pts,cols,faces)
    s.disk('354049',x-.033,y+.352,z,.025,.018,n=6)
    if not bench:return
    y-=.129
    quad(s,'223445',[(x+.262,y+.743,z-.072),(x+.267,y+.762,z-.057),
                     (x+.267,y+.762,z+.057),(x+.262,y+.743,z+.072)])
    for sign in (-1,1):
        tile(s,'415457',x+.06,y+.354,z+.158*sign,.019,.022)


def sash(s,w,h):
    # 3746, 3779, 3908, 3957. Recessed graphite casements with a steel drip.
    box(s,'2f3f48',0,-h*.5+.372,.472,w,.064,.069)
    box(s,'65757d',-.184*w,.028,.435,.043,h-.084,.063)
    box(s,'c4c3b5',0,-h*.5+.008,.617,w+.166,.026,.104)
    box(s,'334552',0,h*.5-.024,.453,w,.041,.17)
    # 3810, 3823, 3908 and 3957. Recessed head and folded outer lip.
    box(s,'394349',0,h*.5-.131,.428,w,.157,.058)
    box(s,'bcbdb8',0,h*.5+.038,.566,w+.15,.051,.092)
    for x in [-.29*w,.29*w]:
        box(s,'1e3037',x,-h*.5+.012,.671,.089,.012,.009)


def folded(s,w,h,top,bottom):
    # 3818, 3827, 3903. Folds and expansion joints on the projecting red returns.
    for side in (-1,1):
        x=side*(w/2+.145)
        box(s,'892024',x,0.,.655,.016,h+.46,.018)
        for z in (-.03,.321):
            box(s,'6e2526',side*(w/2+.297),0.,z,.015,h+.52,.018)
        box(s,'702629',x,.14,.657,.287,.022,.019)
    if bottom:
        box(s,'431e23',0,-h/2-.393,.654,w+.59,.026,.078)
    if top:
        for i in range(1,max(2,round(w/1.04))):
            x=w*(i/max(2,round(w/1.04))-.5)
            box(s,'87252a',x,h/2+.158,.707,.017,.324,.028)

def displace_trees(flat, data):
    # Keep whitewash, braces and crowns registered even when the original
    # canopy reconstruction placed the stem in an asphalt or zebra strip.
    from survey37 import LINES
    from math import dist
    u,v,e,b=data['anchor']
    doors=[(e+(a['outside']['x']-u)/data['meterScale'],
            b+(a['outside']['y']-v)/data['meterScale']) for a in data['doors']]
    corridors=[(p,q,w*.5) for _,w,line in LINES for p,q in zip(line,line[1:])]
    def separation(x,z,p,q):
        dx,dz=q[0]-p[0],q[1]-p[1]
        a=max(0.,min(1.,((x-p[0])*dx+(z-p[1])*dz)/max(.001,dx*dx+dz*dz)))
        return hypot(p[0]+a*dx-x,p[1]+a*dz-z)
    def open_at(x,z):
        return (abs(x-148)>4.05 and all(dist((x,z),p)>3.7 for p in doors)
                and all(separation(x,z,p,q)>w+1.03 for p,q,w in corridors))
    groups=[flat['canopy'+str(i)] for i in range(7)]
    adjust={};kept=[];rows=[]
    for group in groups:
        for x,y,z,k,a in group:
            if 31.8<x<276.1 and -237.5<z<-229.17:rows.append((x,z))
            elif z< -226.:kept.append((x,z))
    candidates=[(round(33.55+j*3.91,3),z) for z in (-238.7,-241.65,-244.9)
                 for j in range(62) if open_at(33.55+j*3.91,z)]
    for x,z in sorted(rows):
        if (x,z) in adjust:continue
        options=[v for v in candidates if all(dist(p,v)>2.38 for p in kept)]
        if not options:raise ValueError('No verge left for tree')
        to=min(options,key=lambda pos:dist(pos,(x,z)))
        kept.append(to)
        adjust[(x,z)]=to
    for key,group in flat.items():
        if not key.startswith('canopy') and key not in ('fwFineTree','fwLime','fwSedge','fw42Ring'):continue
        for row in group:
            loc=(row[0],row[2])
            if loc in adjust:row[0],row[2]=adjust[loc]
    return len(adjust)


def island(S,low):
    # 3984–85, 4110, 4124, 5077–81. A pierced metal grate with an open root collar.
    s=S()
    for sign in (-1,1):
        tile(s,'51544c',.531*sign,.047,0,.37,1.434)
        tile(s,'454d48',0,.047,.531*sign,.712,.37)
        for i in (-1,1):
            tile(s,'aaa9a0',sign*.741,.049,0,.053,1.48)
            tile(s,'aba89e',0,.049,sign*.741,1.53,.057)
            if not low:
                for j in range(7):
                    v=.363+j*.054
                    tile(s,'252f31',v*sign,.048,.337*i,.024,.632)
                    tile(s,'292f2b',0,.048,v*sign,.649,.022)
    tile(s,'50402e',0,.046,0,.69,.69)
    return s


def rosette(S,low,seed):
    # 3616, 3636–37, 3780–82, 3980, 4104, 5112, 5129–32. Woody evergreen
    # centre, blade plantings and clusters of seasonal tips at different heights.
    s=S()
    r=random.Random(814+seed)
    flower=['d9d2b0','aa3441','ebcb81','e1c9a4'][seed]
    cols=[('253d37','486844','92a455'),('354632','628140','99a95c'),
          ('384730','6a7839','b49755'),('233c34','426538','7b9853')][seed]
    for j in range(5):
        theta=j*2.39996
        x,z=.235*cos(theta),.188*sin(theta)
        s.bough((x,.097+.022*sin(j),z),.236,.139,*cols,theta,True)
    if low:return s
    for j in range(17):
        a=j*2.39996+.7
        rad=.287+.16*r.random()
        x,z=rad*cos(a),rad*.86*sin(a)
        for k in (-1,0,1):
            angle=a+k*.59+r.uniform(-.18,.18)
            n=r.uniform(.114,.231)
            s.leaf(cols[r.choice([1,1,2])],(x,.036,z),angle,n,r.uniform(.132,.241),.023,.027*k)
        if j%3==0:
            h=r.uniform(.22,.397)
            s.reed(cols[1],(x,.09,z),(x+.052*cos(a),h,z+.046*sin(a)),.005,3)
            for k in range(4):
                t=a+k*1.57
                s.leaf(flower,(x+.052*cos(a),h,z+.046*sin(a)),t,.038,.019+.008*sin(k),.021)
    return s


def fine_border(S,low):
    # The small coping is interrupted at gate approaches in install().
    s=S()
    box(s,'a29d8d',0,.052,0,2.988,.087,.162)
    box(s,'79776a',0,.078,.091,2.99,.033,.025)
    if not low:
        for j in (-1,0,1):
            box(s,'ccc7b5',j,.102,0,.993,.018,.161)
            tile(s,'4c5957',j,.048,.199,.994,.128)
            for t in range(13):
                tile(s,'889190',j-.45+.075*t,.049,.199,.025,.123)
    return s


def slot(S,low):
    # IMG_3572, 3644, 4082, 4111. Galvanised narrow slot grating.
    s=S()
    tile(s,'4c5555',0,.048,0,2.398,.181)
    for z in (-.091,.091):tile(s,'a4aaa5',0,.051,z,2.4,.016)
    if not low:
        for j in range(33):tile(s,'89908e',-1.17+.073*j,.05,0,.03,.154)
        for x in [-1.178,0.,1.178]:tile(s,'c0bfb3',x,.051,0,.029,.16)
    return s


def drip(S,low):
    # 4983, 4993–5007. Linear channel and warm ceramic fittings below the canopy.
    s=S()
    box(s,'514237',0,0,0,3.996,.058,.332)
    for z in (-.145,.145):box(s,'956748',0,-.034,z,3.994,.067,.036)
    for x in (-1.,1.):
        s.disk('322c2a',x,-.043,0,.111,.046,n=8 if low else 16)
        s.disk('ffe1a0',x,-.072,0,.075,.022,n=8 if low else 16)
        if not low:s.torus('aa936b',x,-.074,0,.088,.012,n=16)
    return s


def waterside(S,low):
    # 4068–69, 5001, 5009–15 and 5059. Honed bullnose with dark wet reveal.
    s=S()
    box(s,'595e55',0,.021,0,2.994,.051,.221)
    for i in range(1 if low else 3):
        width=3. if low else 1.
        x=0. if low else i-1.
        box(s,'b8b7a9',x,.07,0,width-.007,.049,.241)
        if not low:
            box(s,'e1dbcb',x,.092,.117,.986,.016,.021)
            box(s,'797565',x,.063,-.124,.987,.015,.018)
    return s


def bench_seam(S,low):
    s=S()
    for x in (-1.5,-.5,.5,1.5):
        box(s,'8f9489',x,.036,0,.993,.067,.334)
        if not low:
            tile(s,'b9b8a9',x,.073,0,.989,.312)
            tile(s,'515d5c',x,.077,.094,.985,.029)
    return s


def install(S,objects,add,layout,data):
    flat=layout['campus']
    shifts=displace_trees(flat,data)
    def register(key,fn,profile,*args):
        for low in (False,True):
            name=('far' if low else '')+'fw43'+key
            objects[name]=fn(S,low,*args)
            data['relief36'][name]=profile
    register('Grille',island,27)
    register('Edge',fine_border,27)
    register('Slot',slot,24)
    register('Down',drip,40)
    register('Coping',waterside,27)
    register('SeatPlinth',bench_seam,27)
    for j in range(4):register('Root'+str(j),rosette,27,j)
    rng=random.Random(4361)
    def plant(x,z,seed,k=.91,y=.012):
        add('fw43Root'+str(seed),x,z,k*rng.uniform(.81,1.14),rng.random()*TAU,y)
    # Edge the planted side of the existing ribbon benches. The gaps at
    # library approaches, stairs and wheelchair ramps remain intact.
    for x,y,z,k,a in flat['fwSeatEdge']:
        add('fw43SeatPlinth',x-.64*sin(a),z-.64*cos(a),k,a,.002)
    for x in (232,252,276,295,314,339,361):
        for i in range(4):
            add('fw43Edge',x+.46+i*3,-5.93 if x in (276,295) else -5.04)
        for i in range(7):plant(x+1.62*i,-6.89,i%2,.88)
    for x in (-135,-131,-127,-123,-119,-115,-111,-107,-103,-99,-95,-91,-87,-83,-79,-75,-71):
        add('fw43Down',x,114.97,1.,0.,4.535)
    # 4050–56, 4064–67. Secondary leaf layer under the long sheltered facade.
    for x,y,z,k,a in flat['fw42Hedge']:
        if z<44 and x< -224:
            for side in (-1,1):plant(x+.414,z+side*.66,3,.84)
        elif z>140 or 69<z<86:
            plant(x,z+.306,0,.79)
    for x,y,z,k,a in flat['fw42Planter']:
        for side in (-1,1):plant(x+side*1.25,z-.11*cos(a),3,.65,.419)
    for x,y,z,k,a in flat['fw42Berry']:
        plant(x+.24,z-.38,1,.76)
    # These are *flush* with paved ground. Soil islands on the lawn don't get a grille.
    for key,rows in flat.copy().items():
        if not key.startswith('canopy'):continue
        for x,y,z,k,a in rows:
            if abs(y)>.041:continue
            if ((20.8<x<35.5 and -75.5<z<-65.8) or
                any(abs(x-u)<11.7 and abs(z-v)<4.94 for u,v in COURTS) or
                (210<x<378 and -4.6<z<6.2)):
                add('fw43Grille',x,z,min(1.16,max(.8,k)),0.)
            elif (-246<x<-228 and 110<z<155 and abs(x+237)>2.73):
                for q in range(5):
                    t=q*TAU/5+a
                    plant(x+cos(t)*.72,z+sin(t)*.72,3,.9)
            elif (35<x<266 and -246<z< -58 and int((x-z)*7)%3==1):
                if abs(x-148)<2.9 or -237.9<z<-229.:continue
                for s in (-1,1):plant(x+.53*s,z+.36,1 if z< -145 else 0,.74)
            elif -340<x< -260 and -170<z< -60 and k>.81:
                plant(x-.53,z-.42,3,.84)
    for x,z in [(-216.65,-46.65),(-216.65,-55.1),(-206.42,-46.65),(-206.42,-55.1)]:
        for a in (.25,.75,1.25,1.75):plant(x+.78*cos(pi*a),z+.78*sin(pi*a),2,.78,.65)
    for x,z in [(44,-49),(184,-107),(88,-175),(22,-88),(206,-106.8),(-134,87.9),(-24,-43),(-300,-91)]:
        for i in range(7):plant(x+i*1.68,z+.494,1 if x>40 else 0,.93)
    for i in range(16):plant(265.1,-171+5.32*i,i%2,1.05)
    for z in range(119,153,3):
        for s in (-1,1):plant(-237+s*5.,z,2,.96)
    # Slotted channels extend along the straight portions rather than
    # cutting over the kerb on the curve of the track.
    for x,z,n,a in [(270.26,-98.,37,pi/2),(379.,-97.,16,pi/2),(379.,-154.,17,pi/2),
                     (-53.28,146.1,21,pi/2),(-160.1,153.07,15,pi),(230.,3.125,54,0.),
                     (-177.8,-89.57,42,pi),(-325.,-150.14,13,0.),(148.18,-55.14,29,0.),
                     (34.98,-16.,26,pi/2),(22.1,-87.42,6,0.),(145.1,-190.83,9,pi/2)]:
        for i in range(n):add('fw43Slot',x+2.401*i*cos(a),z-2.401*i*sin(a),1.,a)
    # Accent the outer edge of existing E/W and N/S paths at the basins.
    for x,z,n,a in [(-147.12,16.,10,-pi/2),(-182.32,48.,15,pi),
                    (-210.12,-64.,7,pi/2),(-190.,112.89,15,0.)]:
        for i in range(n):add('fw43Coping',x+3.*i*cos(a),z-3.*i*sin(a),1.,a)
    data['precincts43']={'relocatedNorthTrees':shifts,
        'components':{k:len(rows)for k,rows in flat.items()if k.startswith('fw43')},
        'units':'m','accuracy':'Photo-based surface and silhouette estimates. Existing navigation retained.'}
    print('Precincts 43',data['precincts43'])
