"""V84 noninteractive surroundings outside the DKU site.

The centreline of fwMargin is the existing model's survey edge in world metres.
The scenery outside that edge is deliberately generic, without geocoding,
new addresses, portals or walkable cells. All H sectors share LoopStone.
"""
from math import atan2, ceil, cos, hypot, pi, sin
from random import Random
import numpy as np

from inputs83 import s
from mesh83 import Frame, counts, face, point, tint

_SECTORS = 12

def _sector(x,z):
    # Angular wedges retain useful frustum bounds even at the four corners.
    i=int((atan2(z*1.25,x) % (2*pi))*_SECTORS/(2*pi))
    return 'H%02d'%(i % _SECTORS)

def _contour():
    lines=s['iris']['campus']['fwMargin']
    p=np.array([(r[0],r[2]) for r in lines])
    # Average the tangent over several adjoining strips before extrapolating,
    # so even the short corner mitres remain in monotonically increasing order.
    d=np.roll(p,-1,axis=0)-np.roll(p,1,axis=0)
    outward=np.column_stack([d[:,1],-d[:,0]])
    outward/=np.linalg.norm(outward,axis=1)[:,None]
    radial=p/np.linalg.norm(p,axis=1)[:,None]
    # The aligned normal guides only the nearest band. Further away use a
    # star-shaped expansion so adjacent sections cannot cross on concave edges.
    def at(r):
        return p+r*radial+min(max(r,0),14.)*.68*(outward-radial)
    return at

def _apron(at):
    # A continuous underlap below the old 22 m fringe avoids sky pinholes
    # when the original edge instance is outside its short visibility range.
    prev=at(-5.5)
    last=-.167
    for r,height,color in ((26.,-.15,'667748'),(49.,-.25,'596a3e'),
                           (104.,-.68,'5b6b42'),(174.,-1.08,'657452'),
                           (414.,-1.72,'777b68'),(683.,-2.24,'788276'),
                           (1160.,-2.97,'8e918a'),(1660.,-3.03,'909290')):
        nxt=at(r)
        for i in range(len(prev)):
            a,b=prev[i-1],prev[i]
            c,d=nxt[i],nxt[i-1]
            face([point(a,last),point(b,last),point(c,height),point(d,height)],
                 color,_sector(*b))
        prev,last=nxt,height

def _bend(x):
    return .077*max(0,96-x)+.0034*max(0,x-300)**1.9

def _grove(at,rand,back):
    # Two irregular-depth, off-axis, terrain-following crowns. Each vertex at
    # the join is shared in world space, independent of sector visibility.
    radius=123. if back else 58.
    samples=4 if back else 6
    knots=at(radius)
    leaves=Random(870)
    entries=[]
    for i,b in enumerate(knots):
        a=knots[i-1]
        # Wider spacing between the taller crowns, in small mixed stands.
        for k in range(samples):
            q=a+(b-a)*(k/samples)
            x,z=q
            phase=2*pi*(i-1+k/samples)/len(knots)
            und=sin(phase*23.+1.6*back)*.86+sin(phase*37.)*.63+cos(phase*82.)*.42
            depth=6*sin(phase*16.)+4*cos(phase*38.)+rand.uniform(-1.25,1.25)
            q=q*(1+depth/hypot(x,z))
            if z>225:q[1]=max(q[1],268.+_bend(q[0]))
            if back:
                height=6.8+und*1.69+rand.uniform(-1.2,1.28)
            else:
                height=1.93+und*.52+rand.uniform(-.31,.35)
                # Keep views across the south and north entrance landscapes open.
                if (z>240 and 65<x<265) or (z< -250 and x>325):height*=.7
            # F151 and F201 show open stubble reaching back from the
            # stand. Lower the two opaque theatre-like strips only here.
            # No raised escarpment in the flight. The silhouettes are
            # low windbreaks between fields. The nearer crowns supply
            # their tops, the strip closes just the last gap at ground.
            if q[1]>245. or q[1]<-260. or q[0]>409.:
                height=min(height,(1.41 if back else .88)+.248*und)
            if q[0]>403. and -252.<q[1]<-18.:
                height=.133 if back else .39
            elif q[1]<-268. and 24.<q[0]<206.:
                height=.872 if back else 1.271
            # F093: leave the visible opening to the SE water clear. The
            # distant silhouette used to rise across the reflective face.
            if q[1]>306. and 128.<q[0]<433.:height=.037
            entries.append((q,max(.092,height)))
    colors=('697f74','71877d','708778','768c82') if back else (
            '536f55','627e57','607854','5b7054','5f7c60')
    for k,(b,bh) in enumerate(entries):
        a,ah=entries[k-1]
        # The low edge is closer to the campus. The tops slope into the grove.
        pa=a*(1-3.8/hypot(*a));pb=b*(1-3.8/hypot(*b))
        col=colors[(k//4+int(2*sin(k*.113)))%len(colors)]
        sector=_sector(*b)
        face([point(pa,-1.23),point(pb,-1.23),point(b,bh),point(a,ah)],col,sector)
        if not back and k%5==0:
            # Staggered freestanding crowns on the inner side break up the
            # continuous belt. Stems sit well beyond all three entrance aprons.
            center=pb*(1-rand.uniform(1.7,5.2)/hypot(*pb))
            if center[1]>225:center[1]=max(center[1],260.+_bend(center[0]))
            axis=knots[k//samples]-knots[k//samples-1]
            f=Frame(center,axis,sector)
            x,z=f.xy(leaves.uniform(-2.6,2.6),leaves.uniform(1.,6.5))
            # Leave open stands on the outer edges of the long diagonals.
            if k%15==0 or (k%20==0 and x<375 and z<224):continue
            if (211<z<258 or (-280<z< -244 and x>40)
                    or (x>400 and -274<z< -239)):continue
            if z>180:
                z=max(z,261.0+_bend(x),_lane(x)+15.4)
                # The foreground landing has four slender deciduous trees.
                # Keep the background belt out of its two stair approaches.
                if 140.<x<181.5 and z<293.:
                    x=137.6 if x<160.62 else 184.8
                    if z>271.:z-=4.7
            tree=leaves.choice(('canopy0','canopy0','canopy5','canopy4'))
            s['iris']['campus'][tree].append([round(x,3),-.22,round(z,3),
                            round(leaves.uniform(1.18,1.9),3),round(leaves.uniform(0,6.28),4)])
            counts['districtTrees']+=1

def _slab(f,w,d,height,wall,rand,far):
    # Small groups of apartment bars with recessed balcony bands and
    # asymmetric penthouses. Window size is expressed in metres so it
    # resolves even when the camera faces along the axis of a long street.
    mass=height+1.97
    f.box(0,-1.97,0,w,mass,d,wall,tint(wall,1.035))
    fin=rand.uniform(.08,.2)*w
    setback=rand.uniform(-.23,.23)*w
    f.box(setback,height,0,w*.32,rand.uniform(1.68,3.65),d*.57,tint(wall,.945),wall)
    floors=max(2,round(height/(6 if far else 3.92)))
    glass=tint(wall,.523 if far else .461)
    for k in range(1,floors):
        y=k*height/floors
        # Gaps deliberately wide enough not to z-fight at a 1 km eye distance.
        for sign in (-1,1):
            inner=fin*.56
            outer=w*.44
            x1,x2=sign*inner,sign*outer
            z=d*.5+.37
            if far and sign<0:continue
            if far:x1=-x2
            face([f.p(x1,y,z),f.p(x2,y,z),f.p(x2,y+1.47,z),f.p(x1,y+1.47,z)],
                 glass,f.layer)
    # Piers in front of the recessed strips retain their shape at an oblique
    # view. Window gaps are backed by the same opaque wall surface.
    for ix in (-.31,-.18,0.,.18,.31):
        if ix==0 and not far:continue
        u=ix*w
        wide=.66 if ix else w*.076
        z=d*.5+.85
        face([f.p(u-wide,1.4,z),f.p(u+wide,1.4,z),
              f.p(u+wide,height-.48,z),f.p(u-wide,height-.48,z)],wall,f.layer)
    if not far:
        # Stair core plus one vertical return on each end.
        for sign in (-1,1):
            x=sign*(w*.5+.38)
            face([f.p(x,1.6,-d*.35),f.p(x,1.6,d*.23),
                  f.p(x,height-1,d*.23),f.p(x,height-1,-d*.35)],tint(wall,.88),f.layer)
        f.box(0,1,d*.5+.47,fin*.76,height-.8,.62,tint(wall,1.034),wall)
    counts['backgroundBlocks']+=1

def _skyline(rand):
    # The foreground trees and second, more distant massing row move with
    # independent parallax. Stagger the clusters to leave open sky between them.
    for far in (True,False):
        palette=('7c7671','746c69','776f6a','807e78','8b7d74') if far else (
                 '645654','82746a','72635a','706961','745c51','635c5a')
        dx,dz=(695,536) if far else (571,412)
        for x,z,h,reach in ((0,-dz,(1,0),dx),(dx,0,(0,1),dz),
                            (0,dz,(-1,0),dx),(-dx,0,(0,-1),dz)):
            extent=reach-(56 if z==0 else 14)
            block=Frame((x,z),h)
            cursor=-extent+rand.uniform(0,51)
            while cursor<extent:
                qty=rand.choice((1,2,2,3))
                w=rand.uniform(23,42)
                d=rand.uniform(15,24)
                high=rand.uniform(31,56) if far else rand.uniform(16,31)
                setback=rand.uniform(-17,18)
                gap=rand.uniform(12,32)
                wall=rand.choice(palette)
                for k in range(qty):
                    if cursor+w>extent:break
                    p=block.xy(cursor+w*.5,setback+k*rand.uniform(-6.,7.))
                    # The nearest apartment strip used to occupy the
                    # fields immediately behind the stand. F151/201
                    # show its bases behind several field boundaries.
                    if x>520. and -273.<p[1]<76.:
                        p=(p[0]+(75. if far else 107.),p[1])
                    # F060..125 and F1354 show the first low row behind
                    # the fields. The northwest foreground here is occupied
                    # by the lower pale institutional wings, not apartments.
                    if z< -350. and -383.<p[0]<612.:
                        p=(p[0],p[1]-(329. if far else 301.))
                    f=Frame(p,h,_sector(*p))
                    # F004, F093, F353. Clusters at the edges bracket a low,
                    # broken northern skyline. Preserve the perimeter footprint.
                    height=high+rand.uniform(-2.7,2.7)
                    a,b=p
                    if a<-480. and b<108.:height*=.51
                    elif b< -300:
                        if a>493:height*=.542
                        elif 28.<a<209. or -475.<a< -355.:height*=.341
                        else:height*=.253 if far else .39
                    elif a>550 and b< -58:height*=.683 if far else .48
                    elif a>550 and 42.<b<315.:height*=.273
                    elif a< -500:height*=.38
                    elif b>300:height*=.253
                    else:height*=.68
                    if b< -380. and -426.<a<561.:
                        height*=.863
                        skin=tint(wall,.748)
                    else:skin=wall
                    _slab(f,w,d,height,skin,rand,far)
                    cursor+=w+gap
                cursor+=rand.uniform(18,75 if far else 122)

def _backdrop():
    # F004, 035, 060, 093, 125 and 1410. Continuous low-rise silhouettes
    # fill the long gaps between a few groups of taller residential bars.
    # Spacing and heights are angular estimates; no off-campus addresses.
    r=Random(1810093)
    stone=('97897d','a48a78','836956','9c8271','9b8f80','87786a')
    def cluster(x,z,axis,n,pitch,h,depth,shift,levels=None):
        row=Frame((x,z),axis)
        for i in range(n):
            u=(i-(n-1)*.5)*pitch
            a,b=row.xy(u,r.uniform(-5.1,5.1)+shift*(i%2))
            f=Frame((a,b),axis,_sector(a,b))
            width=pitch*r.uniform(.54,.843)
            height=h*r.uniform(.78,1.084)
            if levels is not None:
                height=levels[i]
            colour=r.choice(stone)
            _slab(f,width,depth,height,colour,r,True)
            # A narrow gap and a deep return on the residential slabs,
            # distinct from the low industrial roofs along the horizon.
            if a>622. and b<12.:
                for sign in (-1.,1.):
                    f.box(sign*width*.474,.3,depth*.27,width*.081,height-1.92,
                          depth*.49,tint(colour,.54),colour)
                f.box(width*.301,.58,depth*.5+1.095,width*.109,height-.67,
                      .86,tint(colour,1.203),colour)
            # The darker recessed side bands read at a very oblique angle.
            for s in (-1.,1.):
                f.box(s*width*.388,-1.1,depth*.5+.541,.928,height-.841,1.96,
                      tint(colour,.871),colour)
    # Northern breaks to either side of the central group are visible
    # from the main gate. The east-facing shot constrains its return.
    cluster(-566.,-646.,(1.,.042),5,34.,45.,17.3,9.)
    cluster(131.,-857.,(1.,.042),7,42.,44.,17.3,9.,
            [51.,50.,35.,48.,47.,38.,39.])
    cluster(801.,-642.,(1.,.042),5,34.,30.,17.3,9.)
    # Use the bearings triangulated from the oblique sweep and two
    # approaches. F004 only shows the leading blocks on its right edge.
    # The line recedes in F353 and falls away behind the office in F454.
    cluster(768.,-540.,(.442,1.),6,34.,72.,20.8,14.,[43.,55.,68.,71.,72.,75.])
    cluster(839.,-419.,(.153,1.),6,31.,81.,22.4,19.,[82.,80.,84.,83.,74.,73.])
    cluster(867.,-229.,(.227,1.),6,37.,67.,19.4,15.,[67.,69.,61.,56.,49.,44.])
    cluster(868.,410.,(.055,1.),7,39.,87.,25.4,11.,[72.,76.,86.,89.,84.,94.,83.])
    cluster(689.,-322.,(.212,1.),6,35.,61.,20.4,8.,[55.,63.,58.,66.,59.,48.])
    cluster(637.,-169.,(.212,1.),4,28.,41.,20.4,8.,[41.,43.,39.,35.])
    # Low structures: a small set of edge and roof values instead of
    # a window texture repeating at the horizon. Keep under 10k faces.
    palette=('797873','8c776c','908272','a19a8b','817c76','747275','726362')
    covers=('c3bbb0','8d9392','a8abaa','93978e','aaa194','cac8bf')
    for x,z,axis,span in ((0,-713,(1,0),870),(875,0,(0,1),680),
                          (16,641,(-1,0),816),(-807,-3,(0,-1),645)):
        for j in range(4):
            row=Frame((x,z),axis)
            cursor=-span
            while cursor<span:
                w=r.uniform(26.,78.)
                d=r.uniform(16.,39.)
                height=r.uniform(6.,23.)
                p=row.xy(cursor+w*.5,92.-j*84.+r.uniform(-25.,23.))
                a,b=p
                if b< -480. and -339.<a<540.:
                    b-=158.
                    p=a,b
                f=Frame(p,axis,_sector(a,b))
                f.box(0,-3.26,0,w,height,d,r.choice(palette),r.choice(covers))
                if j<2 and height>10.:
                    f.box(w*.165,height-3.261,-.11*d,w*.45,r.uniform(1.364,4.65),d*.56,
                          r.choice(palette),r.choice(covers))
                cursor+=w+r.uniform(2.,21.)
    low=Random(61589)
    roof=('95837a','a7826f','ad9c8f','b5997e','b8ad9a','a78466','a19182')
    for x,z,axis,span in ((180.,-812.,(1.,.032),692.),(833.,-296.,(.021,1.),697.)):
        for j in range(2):
            row=Frame((x,z),axis)
            u=-span
            while u<span:
                width=low.uniform(11.7,38.)
                pos=row.xy(u+width*.5,low.uniform(-36.,20.)-j*71.)
                f=Frame(pos,axis,_sector(*pos))
                height=low.uniform(9.8,28.)
                f.box(0,-2.,0,width,height,low.uniform(8.,19.),low.choice(roof),low.choice(covers))
                u+=width+low.uniform(1.,16.)
    # F384–443, F562–598 and F1141–1177. Only the visible stepped
    # skyline is resolved on the other side of both watercourses.
    # Put this group behind the low masses, with a gap by the trees.
    cluster(287.,575.,(-1.,.055),8,34.,41.,23.1,11.,
            [41.,42.,43.,44.,43.,43.,41.,40.])
    # F060–125 shows a lower group behind the edge of the fields.
    cluster(718.,-861.,(1.,.331),6,34.,54.,23.7,13.,
            [23.,19.,24.,17.,19.,22.])
    # F004 and F035. Only the silhouette of the steel pylons is resolved.
    # No cables guessed from unresolved lines in the sky.
    # F1067 also puts the tops below the northern roofline as seen
    # from the pond. Preserve angular offsets from the gate as well.
    for x,z,h in ((-640.5,-897.,80.2),(-433.2,-922.,53.9),(-345.7,-943.,60.),
                  (-263.4,-964.,56.6),(-170.8,-998.,54.5),(-113.,-1020.,49.)):
        f=Frame((x,z),(1.,-.237),_sector(x,z))
        def leg(side,y):
            return (side*(1.064+4.364*(1.-y)**2),h*y,-3.011*(1.-y))
        for side in (-1,1):
            for j in range(8):
                a,b=j*.125,(j+1)*.125
                f.beam(leg(side,a),leg(side,b),.643,'555553')
                f.beam(leg(-side,a),leg(side,b),.381,'686967')
        for y,w in ((.648,8.48),(.805,7.581),(.966,6.749)):
            f.beam((-w,h*y,0),(w,h*y,0),.879,'4b5252')
            for sign in (-1,1):
                f.beam((sign*w,h*y,0),(0,h*y+2.174,0),.441,'656662')
                f.post(sign*(w-.75),0,h*y-2.362,2.385,.38,'565553',4)


def _southeast():
    # The glint is visible on the extreme right in F060, F093 and F125.
    # Only the visible reach is estimated. The nearer bank is behind trees.
    # It is not safe to infer a junction with the terrace from this angle.
    points=[(133.,340.,341.),(151.,332.,360.),(172.,331.,369.),
            (219.,325.6,375.),(268.,327.,386.),(297.,335.,397.),
            (326.,345.,398.),(361.,349.,394.),(388.,359.,382.),(411.,371.,374.)]
    def sample(a,b,t):
        x,z,w=[u*(1.-t)+v*t for u,v in zip(a,b)]
        return x,z+1.97*sin(x*.247)*t*(1.-t),w+.848*sin(x*.061)
    for a,b in zip(points,points[1:]):
        for i in range(5):
            p,q=sample(a,b,i*.2),sample(a,b,(i+1)*.2)
            def pt(f,k):
                x,z,w=f
                return (x,.039,z+k*(w-z))
            for t,u,c in [(0.,.073,'37483e'),(.073,.961,'415759'),(.961,1.,'38493e')]:
                face([pt(p,t),pt(p,u),pt(q,u),pt(q,t)],c,_sector(q[0],q[1]))


def _fields():
    # F151..204 across the stand and F1354..1410 north of the
    # residences. Only visible parcels and the distant block silhouette.
    # Keep the perimeter and all gameplay heights untouched.
    def fallow(cx,cz,axis,w,d,cols,rows):
        rng=Random(41013+cols)
        f=Frame((cx,cz),axis,_sector(cx,cz))
        f.rect(0,0,w,d,-.082,'5a5239')
        for i in range(cols):
            for j in range(rows):
                x,z=(i+.5-cols*.5)*w/cols,(j+.5-rows*.5)*d/rows
                c=rng.choice(('76533a','594838','8b693f','967144','674c35','786041','665236'))
                if -61.<cx<202. and cz< -255.:
                    c=('ac8b56','a48150','997541','af8d56','84623f')[(j+3*i)%5]
                a,b=w/cols-1.28,d/rows-1.09
                f.rect(x,z,a,b,-.048,c)
                for k in range(7):
                    f.rect(x-a*.39+k*a*.13,z,.347,b,-.019,tint(c,.846+rng.random()*.34))
                f.rect(x+a*.5+.49,z,.35,b+.585,-.018,'484536')
        f.rect(0,d*.5+.38,w,1.29,-.036,'615744')
    fallow(508.5,-137.,(1.,.023),195.,198.,6,7)
    fallow(483.,-321.,(1.,.034),172.,157.,5,6)
    fallow(179.,-481.,(1.,.034),303.,100.,6,4)
    fallow(304.,-324.,(1.,.034),170.,74.,5,3)
    fallow(119.,-307.4,(.996,.034),192.,72.,6,3)
    # The fields continue behind the western end of the northern halls.
    # F093 shows the open furrows. F1383 exposes the stepped roofline
    # across their far edge. Leave a break along the boundary planting.
    fallow(-19.8,-342.07,(1.,-.052),72.,169.,3,6)
    fallow(116.3,-383.6,(1.,.026),183.,71.,5,3)
    fallow(-23.3,-482.41,(1.,-.036),88.,92.,3,3)
    fallow(441.12,-491.8,(1.,-.039),188.,133.,5,4)
    # Low boundary crowns are continuous at the north end of the
    # fields in frames 151 and 201. No extra walking area or roads.
    hedge=Random(22626)
    for j in range(45):
        x=412.8+4.42*j
        z=-235.+.019*(x-474.)+hedge.uniform(-1.3,1.3)
        s['iris']['campus']['canopy0'].append([round(x,3),-.234,round(z,3),
                round(hedge.uniform(.68,1.42),3),round(hedge.uniform(0.,6.28),4)])
        counts['districtTrees']+=1
    from north_yard import district
    district(s,_sector)


def _lane(x):
    # South boundary slope from the original non-walkable band. The ring
    # road inside the campus has a different centreline and remains unchanged.
    # Follow the two bends in the eastern approach. A straight line
    # crossed the usable pavement outside the SE corner of the fence.
    return (252.95-.0514*x+.006*max(0.,-x)-.064*max(0.,x-362.)
            -.276*max(0.,x-437.))

def _water(x):
    west=max(0.,-x)
    north=238.32-.0512*x+.016*max(0.,x-329.)+.029*west-.000025*west**2
    if x>362.:
        north=max(219.704,north+.011*min(40.,x-362.)) if x<=402. else _lane(x)-10.023
    return north,_lane(x)-2.26

def _south_link():
    # Frames 4, 35 and the oblique view 62–110 distinguish two water lines.
    # Follow the original grid. Keep the existing gates and the open central
    # crossing on their real axes. Nothing here changes collision or portals.
    for q in s['iris']['campus'].get('memory',()):
        if abs(q[0]-132.384)<.05 and abs(q[2]-228.713)<.05:q[0]=137.184
    gates=(131.37,200.9)
    for x in gates:
        start=226.9
        join=_lane(x)
        for a,b,hw,w in ((start,join-3.14,3.34,3.34),(join-3.14,join-1.72,3.34,3.72),
                         (join-1.72,join-.85,3.72,4.49),(join-.85,join,4.49,5.97)):
            layer=_sector(x,a)
            for sign in (-1,1):
                def p(low,offset,y):
                    u=x+sign*((hw if low else w)-offset)
                    z=a if low else b
                    z+=(_lane(u)-join)*(z-start)/(join-start)
                    return u,y,z
                face([p(True,hw,.057),p(True,0,.057),p(False,0,.057),p(False,w,.057)],'76797a',layer)
                face([p(True,.11,.063),p(True,0,.063),p(False,0,.063),p(False,.11,.063)],'c4c0b7',layer)
        for sign in (-1,1):
            u=x+sign*3.425
            near,far=_water(u)
            f=Frame((u,near),layer=_sector(u,near))
            f.box(0,-.052,.5*(far-near),.203,.238,far-near+.08,'676861','abaea2')
    # Follow the same paving datum and bond all the way across. The public
    # walk overlaps the last 60 mm of deck at the uphill corner. The
    # training blocks, stone borders and the arrival marker stay registered.
    floor=s['scenes']['campus']['boxes']
    centre=floor['c5c1af'][0][0]
    end=_lane(centre-4.252)-2.2
    for name in ('c5c1af','526e6a','cca568'):
        for slab in floor[name]:
            start=slab[2]-.5*slab[5]
            slab[2]=(start+end)*.5
            slab[5]=end-start
    for side in (-1,1):
        u=centre+side*4.206
        near,far=_water(u)
        start=near-.693
        end=far+.003
        layer=_sector(u,237.)
        # No open strips between the authored 272 mm border and
        # the outer coping. Seal its ends as well as its exposed edge.
        f=Frame((u,0),layer=layer)
        f.box(-side*.23,-.016,(end+start)*.5,.468,.0415,end-start,'6a726d','a7a497')
        f.box(0,-.076,(end+start)*.5,.168,.191,end-start,'666d69','73746d')
        for j in range(14):
            dz=(end-start)/14
            f.box(0,.1148,start+(j+.5)*dz,.207,.072,dz-.006,
                  tint('989988',1-.037*(j%3)),tint('b5b4a7',.976+.014*((3*j)%4)),layer='M')
    def entry(x):return min(abs(x-q) for q in gates)<5.97
    # Follow the southern approach around its eastern bends. Split
    # at every ramp so crossing paint cannot extend into water or lawns.
    breaks=[-466.,-343.,-325.,0.,362.,381.,402.,409.,437.,475.,491.,519.,centre-4.252,centre+4.252]
    for x in gates:breaks.extend([x-5.97,x-3.527,x+3.527,x+5.97])
    xs=sorted(set(breaks+list(range(-314,516,6))))
    for a,b in zip(xs,xs[1:]):
        mid=(a+b)*.5
        layer=_sector(mid,_lane(mid))
        def strip(near,far,height,col):
            face([(x,height,_lane(x)+v) for x,v in ((a,near),(a,far),(b,far),(b,near))],col,layer)
        strip(0,10.82,.054,'484d51')
        if not entry(mid):
            strip(-2.26,-.18,.036,'868c8c')
            for v,y in ((-2.26,.036),(-.18,.084),(.002,.084),(10.82,.084),(10.99,.084)):
                face([(x,h,_lane(x)+v) for x,h in ((a,-.02),(a,y),(b,y),(b,-.02))],'8d928e',layer)
            strip(-.18,.002,.084,'b4b6b3')
        strip(10.82,10.99,.084,'abb0af')
        strip(10.99,13.85,.034,'828b8b')
        strip(13.85,19.,.014,'516836')
        for v in (5.31,5.53):strip(v,v+.103,.078,'c1a95f')
        for i in range(ceil(a/7.3),ceil(b/7.3)):
            x=i*7.3
            for v in (2.68,8.15):
                face([(q,.069,_lane(q)+v+j) for q,j in ((x,0),(x,.102),(x+2.53,.102),(x+2.53,0))],
                     'aeada6',layer)
        if not -325.<mid<519. or abs(mid-centre)<4.252:continue
        def section(t,y):
            row=[]
            for x in (a,b):
                u,v=_water(x)
                row.append((x,y,u+(v-u)*t))
            return row
        def span(left,right,c):
            face([left[0],right[0],right[1],left[1]],c,layer)
        for t,u,c in ((0.,.061,'283a32'),(.061,.19,'253934'),(.19,.86,'1e393b'),(.86,1.,'243932')):
            span(section(t,.022),section(u,.022),c)
        if min(abs(mid-x) for x in gates)>3.53:
            span(section(-.067,-.025),section(-.024,.092),'49593d')
            span(section(-.024,.092),section(0.,.107),'636e55')
            span(section(0.,.107),section(0.,.004),'656b59')
            span(section(1.,.014),section(1.,.104),'666959')
            span(section(1.,.104),section(1.018,.104),'9b9b8d')
            span(section(1.018,.104),section(1.018,.004),'818376')
    for x in (149.53,171.17):
        f=Frame((x,_lane(x)),layer='L')
        for i in range(12):
            f.rect(0,.562+i*.875,2.73,.392,.086,'b9bebc')
    counts['scenicDriveJoins']+=2

def build():
    rng=Random(772084)
    at=_contour()
    _apron(at)
    _grove(at,rng,True)
    _grove(at,rng,False)
    _skyline(Random(400))
    _backdrop()
    _southeast()
    _fields()
    _south_link()
    counts['horizonSectors']=_SECTORS
