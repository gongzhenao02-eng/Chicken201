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
    for r,height,color in ((26.,-.15,'828957'),(49.,-.25,'788657'),
                           (104.,-.68,'788962'),(174.,-1.08,'85917e'),
                           (414.,-1.72,'8e9b94')):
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
            entries.append((q,max(1.16,height)))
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
            if z>180:z=max(z,261.0+_bend(x))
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
    glass=tint(wall,.864 if far else .771)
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
        palette=('c2ced3','c5ced0','c4cccc','c9d1ce','c2cdd1') if far else (
                 'acbcbe','bcc4c0','b6c2c1','b9c3cc','c6c5b8','acbcbb')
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
                    f=Frame(p,h,_sector(*p))
                    _slab(f,w,d,high+rand.uniform(-2.7,2.7),wall,rand,far)
                    cursor+=w+gap
                cursor+=rand.uniform(18,75 if far else 122)

def _south_link():
    # Keep the two existing driveways continuous through the shoulder. No
    # entrance, traffic direction, walkable cell or gate furniture is added.
    # The adjoining city-side pavement is decorative and ends beyond the site.
    for q in s['iris']['campus'].get('memory',()):
        if abs(q[0]-132.384)<.05 and abs(q[2]-228.713)<.05:q[0]=137.184
    for x in (131.37,200.9):
        f=Frame((x,226.9),layer=_sector(x,226.9))
        for depth,width,hw,old_hw in ((0.,9.6,3.34,3.34),(9.6,1.3,3.72,3.34),
                                       (10.9,.8,4.49,3.72),(11.7,.86,6.,4.49)):
            for sign in (-1,1):
                def p(start,offset,ht):
                    return f.p(sign*((old_hw if start else hw)-offset),
                               ht,depth+(0. if start else width))
                face([p(True,old_hw,.074),p(True,0,.074),p(False,0,.074),p(False,hw,.074)],
                     'a4a295',f.layer)
                face([p(True,.114,.077),p(True,0,.077),p(False,0,.077),p(False,.114,.077)],
                     'c7c4b7',f.layer)
    # Taper the connecting road along the same direction as the old south
    # boundary. Let its ends dissolve into the outer tree line, not the plaza.
    xs=[-462,-406,-335,-315,-240,-155,-60,40,96,125.37,137.37,194.9,206.9,266,324,398,458,489]
    bend=_bend
    for a,b in zip(xs,xs[1:]):
        layer=_sector((a+b)*.5,239.46)
        def strip(near,far,height,col):
            face([(x,height,239.46+bend(x)+v) for x,v in [(a,near),(a,far),(b,far),(b,near)]],col,layer)
        strip(0,14.2,.065,'6a7073')
        strip(-3,0,.036,'aaa997')
        strip(14.2,16.9,.036,'aeab9a')
        strip(16.9,22.,.017,'7b8551')
        if a not in (125.37,194.9):strip(-.16,.01,.088,'c0bcac')
        strip(14.16,14.32,.088,'c0bcac')
        strip(7.,7.13,.081,'d2b661')
        strip(7.25,7.38,.081,'d2b661')
        for u in range(ceil(a/7.6),ceil((b-2.6)/7.6)):
            x=u*7.6
            if x<a+.04:continue
            for v in (3.6,10.62):
                face([(i,.085,239.46+bend(i)+v+j) for i,j in [
                    (x,0),(x,.116),(x+2.63,.116),(x+2.63,0)]],'c2c3b5',layer)
    counts['scenicDriveJoins']+=2

def build():
    rng=Random(772084)
    at=_contour()
    _apron(at)
    _grove(at,rng,True)
    _grove(at,rng,False)
    _skyline(Random(400))
    _south_link()
    counts['horizonSectors']=_SECTORS
