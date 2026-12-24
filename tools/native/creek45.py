"""Western watercourse, timber footbridge and riverside walks.

The deck/road crossing is traced on the campus ground reference. Water hidden
by trees is interpolated. IMG_5127 shows sleepers, stairs, newels and rails
at 49–65 s, followed by the west-bank curve and its reflection at 70–94 s.
"""
from math import atan, cos, sin, pi, hypot, ceil
import random
import numpy as np
from fieldwork import box, quad, tile, tone

ORIGIN=(-327.46,98.33)
ANGLE=atan(.193)
C,SN=cos(ANGLE),sin(ANGLE)
# Distance along the creek, west and east banks in the bridge frame.
SECTIONS=[(-86,-2.2,-.1),(-82,-4.3,1.85),(-70,-3.58,1.27),
          (-59,-4.47,2.77),(-50,-4.06,3.1),(-43,-4.13,5.33),
          (-35,-4.61,5.76),(-26,-4.9,4.88),(-17,-4.04,3.68),
          (-10,-4.99,4.65),(0,-5.22,5.21),(12,-5.98,4.73),(22,-4.82,4.67),
          (31,-4.31,5.33),(41,-4.02,6.52),(52,-4.26,5.12),(64,-3.19,3.83),
          (81,-3.95,4.53),(95,-5.36,5.72),(105,-5.26,6.39),(111,-2.58,4.83)]
DIST,WEST,EAST=map(np.array,zip(*SECTIONS))
BRIDGE=6.32
TREAD=.344
RISE=.154
STEPS=7
DECK=.148
TOP=DECK+STEPS*RISE
PATHS=[(-1,-49.5,36.),(1,-21.,52.5)]
def world(u,v):
    return ORIGIN[0]+u*C+v*SN, ORIGIN[1]-u*SN+v*C

def local(x,z):
    a=x-ORIGIN[0];b=z-ORIGIN[1]
    return C*a-SN*b,SN*a+C*b

def bank(v,side):
    return np.interp(v,DIST,EAST if side>0 else WEST)

def path(v,side):
    # Ease both ends back out of the water without a right-angle jog.
    start,end=PATHS[(side+1)//2][1:]
    offset=np.maximum(0.,1.-np.minimum(v-start,end-v)/9.)
    outside=bank(v,side)+side*(.27+offset*offset*4.2)
    # Landings are tangent to the crossing, outside the first tread.
    bend=np.clip((np.abs(v)-2.)/10.,0.,1.)
    ease=bend*bend*(3.-2.*bend)
    return side*7.385+(outside-side*7.385)*ease

def flight(u):
    return DECK+(TOP-DECK)*np.maximum(0,1-(u/BRIDGE)**2)

def walkgrid(mask,x,z):
    rows=(z.ravel()>6)&(z.ravel()<215)
    cols=(x.ravel()>-355)&(x.ravel()<-292)
    ix=np.ix_(rows,cols)
    patch=mask[ix]
    u,v=local(x[0,cols][None,:],z[rows,0][:,None])
    patch[(v>DIST[0]-.39)&(v<DIST[-1]+.39)&(u>bank(v,-1)-.54)&(u<bank(v,1)+.54)]=0
    for side,begin,end in PATHS:
        line=path(v,side)
        along=(v>begin-1.14)&(v<end+1.14)
        # The side facing the water has a continuous guard. Access is from
        # the land side, the four ends and the two breaks at the crossing.
        patch[along&(np.abs(u-line)<.656)]=1
        patch[along&(np.abs(u-line+side*1.046)<.443)&(np.abs(v)>1.09)]=0
    patch[(np.abs(u)<BRIDGE+.22)&(np.abs(v)<1.91)]=0
    patch[(u>-10.)&(u<14.3)&(np.abs(v)<.702)]=1
    for side in (-1,1):
        patch[(np.abs(v)<1.92)&(np.abs(u-side*7.385)<.67)]=1
    patch[(u>8.76)&(u<14.25)&(abs(abs(v)-1.62)<.744)]=0
    patch[(u>14.15)&(u<20.)&(v> -53)&(v<56)]=1
    patch[(v>5.5)&(v<8.65)&(u>2.86)&(u<path(v,1)+.26)]=1
    mask[ix]=patch

def heights(grid):
    x,z=np.mgrid[-1416:-1199,176:624]
    u,v=local(x*.25,z*.25)
    h=np.zeros(x.shape)
    for side,begin,end in PATHS:
        h[(v>=begin-.11)&(v<=end+.11)&(np.abs(u-path(v,side))<1.1)]=DECK
    h[(v>5.12)&(v<9.02)&(u>2.42)&(u<path(v,1))]=DECK
    crossing=(u>-9.91)&(u<14.16)&(abs(v)<=1.126)
    h[crossing]=flight(u[crossing])
    for i,j,k in zip(x[h>0],z[h>0],h[h>0]):grid[int(i*8192+j)]=round(1000*k)

def ribbon():
    return [world(float(u),v) for side in (-1,1) for v in
            (DIST if side<0 else DIST[::-1]) for u in (bank(v,side),)]

def atlas(draw,project):
    draw.polygon([project(*p) for p in ribbon()],'#398482')
    for side,begin,end in PATHS:
        draw.line([project(*world(path(v,side),v)) for v in np.arange(begin,end,.5)],'#bd9161',width=4)
    draw.line([project(*world(x,0)) for x in (-9.9,14.15)],'#e6b878',width=5)

def surface(S,low):
    s=S()
    for v,w in zip(DIST,DIST[1:]):
        q=[(bank(v,-1),.032,v),(bank(w,-1),.032,w),(bank(w,1),.032,w),(bank(v,1),.032,v)]
        quad(s,'3d6f63',q)
    return s

PLANKS=['724a3a','785447','765147','715249','886c5d','876c5f','663e38','977f71']
def spar(s,a,b,w,h,colour):
    x,y,z=a;X,Y,Z=b
    k=w*.5/hypot(X-x,Z-z)
    dx,dz=(Z-z)*k,(x-X)*k
    pts=[(u+sign*dx,v+j*h*.5,t+sign*dz) for j in (-1,1)
          for (u,v,t),sign in [(a,1),(b,1),(b,-1),(a,-1)]]
    for ids,light in [((4,5,6,7),1.09),((0,1,5,4),.77),((2,3,7,6),.83),((0,3,2,1),.52),
                      ((0,4,7,3),.78),((1,2,6,5),.74)]:
        quad(s,colour,[pts[i] for i in ids],light,True)

def leaf(s,rng,u,y,v):
    a=rng.uniform(0,pi)
    c=rng.choice(['c0a15d','b58244','b06b38','954e34','d0b375','8d7d44'])
    p,q=cos(a),sin(a)
    L=rng.uniform(.044,.101);W=L*.253
    quad(s,c,[(u-p*L,y,v-q*L),(u-q*W,y+.004,v+p*W),
              (u+p*L,y+.003,v+q*L),(u+q*W,y+.002,v-p*W)],both=True)

def bridge(S,low):
    s=S()
    rng=random.Random(5127)
    # The centreline, joists and guard rails all sample the same arch.
    # End bearings land on the original boardwalk at either bank.
    # 5127 at 56–59s, 5128 in profile. There are seven short visible
    # treads at either end. The fascia stays continuously arched.
    inner=BRIDGE-STEPS*TREAD
    cuts=np.linspace(-inner,inner,27 if low else 53)
    for u,w in zip(cuts,cuts[1:]):
        def edge(t,z,level):return (t,flight(t)+level,z)
        quad(s,rng.choice(PLANKS),[edge(u,-1.072,0),edge(u,1.072,0),
             edge(w-.005,1.072,0),edge(w-.005,-1.072,0)],1.,True)
        if not low:
            for q in (-1,1):s.disk('473126',u+.012,flight(u)+.002,.83*q,.009,.009,n=5)
    for sign in (-1,1):
        for j in range(STEPS):
            # Sample each tread at its centre. At the crown the last
            # riser is even with the first board of the continuous arch.
            u=sign*(BRIDGE-TREAD*(j+.5))
            h=flight(u)
            d=h-flight(u+sign*TREAD)+.087
            box(s,'4a3328',u,h-.033-d/2,0,TREAD-.002,d,2.07)
            for k in (-1,1):
                box(s,rng.choice(PLANKS),u+k*TREAD*.25,h-.021,0,TREAD*.5-.005,.042,2.144)
            if not low:
                box(s,'aa8b79',u+sign*(TREAD*.5-.012),h-.004,0,.017,.009,1.963)
                for k in (-1,1):
                    s.disk('553b32',u,h+.002,k*.861,.012,.007,n=6)
    cuts=np.linspace(-BRIDGE,BRIDGE,33 if low else 65)
    for u,w in zip(cuts,cuts[1:]):
        y,h=flight(u),flight(w)
        # Recessed dark underside closes the reveal between the joists.
        quad(s,'392821',[(u,y-.102,-1.019),(w,h-.102,-1.019),
                         (w,h-.102,1.019),(u,y-.102,1.019)],.73,True)
        for q in (-1,1):
            for dy,width,height,c in ((-.148,.218,.274,'452f27'),(.543,.063,.074,'623e31'),(1.019,.105,.073,'654234')):
                spar(s,(u,y+dy,q*1.012),(w,h+dy,q*1.012),width,height,c)
            if not low:
                spar(s,(u,y+1.061,q*1.012),(w,h+1.061,q*1.012),.117,.022,'946e54')
                spar(s,(u,y-.25,q*1.119),(w,h-.25,q*1.119),.016,.041,'3a2a22')
    for i in range(-4,5):
        u=BRIDGE*i/4
        y=flight(u)
        for q in (-1,1):
            v=q*1.012
            box(s,'54372b',u,y+.481,v,.142,1.341,.142)
            box(s,'694537',u,y+1.155,v,.171,.044,.171)
            if not low:
                box(s,'402a22',u,y+.012,v,.182,.225,.182)
                box(s,'402922',u,y+1.119,v,.157,.02,.157)
            if abs(i)>=3:box(s,'403128',u,y*.5-.141,v*.913,.192,y+.25,.195)
            if not i%2:
                for r,dy in ((.084,1.219),(.061,1.328),(.038,1.404)):
                    s.blob('57392c',(u,y+dy,v),(r,r*1.06,r),7 if low else 10,5)
    for u,w in ((-9.91,-BRIDGE),(BRIDGE,14.16)):
        box(s,'3e3128',(u+w)*.5,DECK-.138,0,w-u,.18,2.09)
        n=round((w-u)/(.365 if low else .155))
        for i in range(n):
            box(s,rng.choice(PLANKS),u+(w-u)*(i+.5)/n,DECK-.034,0,(w-u)/n-.006,.068,2.152)
    if not low:
        from detail80 import arch_fit
        arch_fit(s)
    return s

def trail(S,side,begin,end,low):
    s=S()
    rng=random.Random(round(11*begin+1742))
    n=round((end-begin)/(.412 if low else .166))
    # The landings at the crossing share the straight bridge deck.
    def at(v,t,y):return path(v,side)+t,y,v
    lengths=[(begin,-1.078),(1.078,end)]
    pairs=[]
    for v,w in lengths:
        cuts=np.linspace(v,w,max(2,round(n*(w-v)/(end-begin))+1))
        pairs.extend(zip(cuts,cuts[1:]))
    for v,w in pairs:
        # F17. Boards stop at continuous side strips. A shallow cut in
        # selected plank ends and a lighter face at the post shoe.
        left,right=-.951,.951
        if not low and int(v*6)%11==0:left+=.018
        q=[at(v+.003,left,DECK),at(w-.003,left,DECK),at(w-.003,right,DECK),at(v+.003,right,DECK)]
        quad(s,rng.choice(PLANKS),q)
        for sign in (-1,1):
            a,b=sorted((.957*sign,1.066*sign))
            quad(s,'604538' if sign==-side else '6a5042',
                 [at(v,a,DECK),at(w,a,DECK),at(w,b,DECK),at(v,b,DECK)])
        if not low and left>-.95:
            quad(s,'a48872',[at(v+.012,left,DECK+.002),at(w-.009,left,DECK+.002),
                              at(w-.023,left+.019,DECK+.002),at(v+.031,left+.046,DECK+.002)])
        if not low:
            t=(w+v)/2
            # IMG_5127. Dark fastener recesses at the two ends of each
            # board. Draw only the six-sided face on the near trail.
            for inset in (-.857,.857):
                x,y,z=at(t,inset,DECK+.0035)
                pts=[(x+.014*cos(i*pi/3),y,z+.014*sin(i*pi/3)) for i in range(6)]
                for i in (0,2):
                    quad(s,'362d26',[pts[0],pts[i+3],pts[i+2],pts[i+1]],1.,True)
            # The riparian edge is always the one facing the centre.
            a,b=sorted((-.947*side,-(.893+.031*sin(v*1.42))*side))
            quad(s,'50392b',[at(v+.003,a,DECK+.002),at(w-.003,a,DECK+.002),
                 at(w-.003,b,DECK+.002),at(v+.003,b,DECK+.002)])
            h=rng.uniform(-.49,.083)
            for j in range(rng.randrange(1,4)):
                k=t+rng.uniform(-.037,.037)
                w0=rng.uniform(.003,.019)
                length=rng.uniform(.109,.542)
                quad(s,'a48b77',[at(k-w0,h,DECK+.001),at(k+w0,h,DECK+.001),
                            at(k+.003,h+length,DECK+.001),at(k-.005,h+length+.051,DECK+.001)])
                h-=.079
            if int(v*6)%7==0:
                b=side*(.816+.042*sin(7*v))
                a=at(t-.107,b,DECK+.009);c=at(t+.069,b+.043,DECK+.009)
                s.reed('66432c',a,c,.005,3)
                s.reed('806343',at(t-.043,b+.016,DECK+.009),at(t+.012,b-.037,DECK+.01),.004,3)
            for j in range(rng.randrange(1,5)):
                h=rng.uniform(-.89,.89) if rng.random()<.081 else rng.choice([-.853,.853])+rng.uniform(-.119,.119)
                leaf(s,rng,path(t,side)+h,DECK+.0025,rng.uniform(v,w))
    def guard(posts,returns=False):
        for x,v in (posts[1:-1] if returns else posts):
            box(s,'5f382c',x,.665,v,.128,1.121,.128)
            box(s,'402c26',x,1.194,v,.158,.031,.158)
            box(s,'915b43',x,1.228,v,.171,.047,.171)
        for (x,v),(X,w) in zip(posts,posts[1:]):
            for y in (.417,.79,1.136):
                spar(s,(x,y,v),(X,y,w),.072,.074,'6c4536')
            if not low:spar(s,(x,1.178,v),(X,1.178,w),.087,.022,'926b54')
    if side>0:
        cuts=np.linspace(5.12,9.02,25)
        for a,b in zip(cuts,cuts[1:]):
            quad(s,rng.choice(PLANKS),[(2.42,DECK,a), (2.42,DECK,b-.005),
                at(b-.005,-1.06,DECK),at(a,-1.06,DECK)],1.,True)
        guard([(path(5.12,1)-.993,5.12),(2.48,5.12),(2.48,7.07),(2.48,9.02),(path(9.02,1)-.993,9.02)],True)
        # Solid edge, dark bearing and the two short return ends.
        for v in (5.131,9.004):
            inner=path(v,1)-.993
            box(s,'453229',(2.42+inner)/2,.08,v,inner-2.42,.123,.096)
        box(s,'473329',2.483,.08,7.07,.133,.138,3.888)
        for i in range(24):
            def loop(j):return (2.599,.818+.317*sin(pi*j/12),8.361+.317*cos(pi*j/12))
            s.reed('b36441' if i%6==0 else 'e1d6ba',loop(i),loop(i+1),.063,7)
            if i in (5,7):
                x,y,z=loop(i)
                s.reed('9a835e',(x,y,z),(2.475,1.182,z),.012,5)
            if not low:
                a,b=loop(i),loop(i+1)
                def grip(p):return (p[0]+.016,.818+1.24*(p[1]-.818),8.361+1.24*(p[2]-8.361))
                s.reed('b8a27e',grip(a),grip(b),.008,4)
                if not i%3:s.reed('b8a27e',a,grip(a),.008,4)
    for a,b in ((begin,-1.081),(1.081,end)):
        guard([at(v,side*.994,0)[::2] for v in np.linspace(a,b,round((b-a)/1.94)+1)])
    for a,b in [(begin,-1.081)]+([(1.081,5.12),(9.02,end)] if side>0 else [(1.081,end)]):
        n=round((b-a)/1.876)
        nodes=np.linspace(a,b,n+1)
        for v in nodes:
            x=path(v,side)-side*.993
            box(s,'563931',x,.655,v,.132,1.128,.132)
            box(s,'865543',x,1.23,v,.145,.052,.145)
            if not low:
                box(s,'3b2b22',x,1.181,v,.145,.012,.145)
                box(s,'4d3a2f',x,.053,v,.202,.35,.181)
        for v,w in zip(nodes,nodes[1:]):
            for t in (-1.038,1.038):
                spar(s,at(v,t,.064),at(w,t,.064),.088,.167,'533f30')
            for y,d in ((1.135,.072),(.786,.055),(.419,.055)):
                spar(s,at(v,-side*.993,y),at(w,-side*.993,y),d,.071,'6b4435')
            if not low:
                spar(s,at(v,-side*.993,1.178),at(w,-side*.993,1.178),.087,.022,'94654d')
            quad(s,'463224',[at(v,-1.07,.111),at(w,-1.07,.111),at(w,1.07,.111),at(v,1.07,.111)])
    if side>0:
        for a,b in zip(cuts,cuts[1:]):
            quad(s,'433124',[(2.42,.101,a),(2.42,.101,b),at(b,1.066,.101),at(a,1.066,.101)])
    if not low and side>0:
        from detail80 import jetty
        jetty(s)
    return s

def verge(S,low):
    s=S()
    for v in range(-54,56,2):
        box(s,'686866',17.067,.002,v+1.,5.809,.036,2.)
        for u in (14.195,19.937):
            box(s,'9e9a8d',u,.046,v+1.,.151,.081,1.993)
            if not low:box(s,'67655d',u,.088,v+1.,.012,.008,1.99)
        if v%6==0:tile(s,'d5b858',17.068,.024,v+1.,.116,1.89)
    return s

def rock(S,low):
    s=S()
    r=random.Random(961)
    for i in range(3):
        h=r.uniform(.137,.214)
        k=r.uniform(.197,.351)
        s.blob(r.choice(['514639','5e5043','534734','716454']),(.114*sin(i*3),h*.371,(i-1)*.572),
               (k*1.708,h,k*1.61),7 if low else 11,4 if low else 6,i*2.743,p=.95)
        if not low and i%2:
            s.blob('69723b',(.114*sin(i*3),h*1.21,(i-1)*.572),(k*.69,h*.126,k*.73),6,3,0.)
    return s

def roots(S,low):
    s=S()
    r=random.Random(611)
    for i in range(6):
        x,z=r.uniform(-.31,.31),(i-2.5)*.351
        # Each clump has a drooping upper third. Lighter, narrower
        # blades in the core, with the outer ones close to the bank.
        for j in range(7 if low else 24):
            a=j*2.399+x+.67*z
            h=r.uniform(.201,.576)
            w=r.uniform(.008,.025) if not low else .033
            reach=r.uniform(.112,.485)
            rgb=r.choice(('b2b441','99a636','838734','6e802b','c0ad5e','a39f56'))
            vs=[];dyes=[];tri=[]
            for t in ((.0,.637,1.) if low else (.0,.334,.621,.853,1.)):
                d=reach*t*t
                k=len(vs)
                for q in (-1,1):
                    side=w*(1.-.968*t**3)*q
                    vs.append((x+cos(a)*d-sin(a)*side,.014+h*(2.932*t-2.16*t*t),
                               z+sin(a)*d+cos(a)*side))
                    dyes.append(tone(rgb,.55+.53*t+.067*q))
                if k:
                    for face in ((k-2,k-1,k),(k-1,k+1,k)):tri.extend((face,face[::-1]))
            s.facet(vs,dyes,tri)
        if not low:
            for j in range(4):leaf(s,r,x+r.uniform(-.35,.35),.043,z+r.uniform(-.23,.23))
    return s

def clear_planting(flat,objects):
    """Keep full leaf outlines outside the curved deck in both detail levels."""
    for kind in ('fw45Roots','v38Ground','v38Hedge'):
        # These leaves use Sculpture.facet. Retain the crowns and move the
        # affected groups intact so their silhouette survives a LOD change.
        tips=np.concatenate([np.asarray(objects[p+kind].tips) for p in ('','far')])
        for row in flat[kind]:
            x,_,z,k,yaw=row
            u,v=local(x,z)
            if abs(u)>21. or abs(v)>60.:continue
            angle=yaw-ANGLE
            du=k*(tips[:,0]*cos(angle)+tips[:,2]*sin(angle))
            dv=k*(tips[:,2]*cos(angle)-tips[:,0]*sin(angle))
            initial=(u,v)
            if -11.9<u<16.3 and abs(v)<3.7:
                # Keep the foot of each stair free where the trails meet.
                sign=1. if v>0 else -1.
                v+=sign*max(0.,1.174-np.min(sign*(v+dv)))
            side,start,end=PATHS[int(u>0)]
            along=(v+dv>start-.16)&(v+dv<end+.16)
            if np.any(along):
                clearance=side*(u+du[along]-path(v+dv[along],side))
                if clearance.min()<1.179 and clearance.max()>-1.179:
                    u+=side*(1.179-clearance.min())
            if (u,v)!=initial:
                row[0],row[2]=(round(n,3) for n in world(u,v))

def install(S,objects,add,layout,data):
    flat=layout['campus']
    rng=random.Random(45127)
    def pair(name,fn,slot,*args):
        key='fw45'+name
        for low in (False,True):
            variant=('far' if low else '')+key
            objects[variant]=fn(S,*args,low)
            data['relief36'][variant]=slot
        return key
    for label,gen,slot in [('Brook',surface,30),('Crossing',bridge,26)]:
        add(pair(label,gen,slot),*ORIGIN,1.,ANGLE)
    for side,begin,end in PATHS:
        key=pair('Willow' if side<0 else 'Maple',trail,26,side,begin,end)
        add(key,*ORIGIN,1.,ANGLE)
    add(pair('Verge',verge,27),*ORIGIN,1.,ANGLE)
    stone=pair('Rock',rock,24)
    leafage=pair('Roots',roots,27)
    def zone(u,v):
        return -86<v<111 and (bank(v,-1)-1.8<u<bank(v,1)+1.8 or
            (-10.89<u<15.1 and abs(v)<2.34) or any(
            start-2<v<end+2 and abs(path(v,side)-u)<1.87 for side,start,end in PATHS))
    for label in ['canopy'+str(i) for i in range(7)]+['grass','ginkgo']:
        kept=[]
        for r in flat[label]:
            x,y,z,k,a=r
            u,v=local(x,z)
            if x< -285 and 7<z<217 and (zone(u,v) or (13.72<u<20.08 and -54<v<57)):
                continue
            kept.append(r)
        flat[label][:]=kept
    # Keep the surveyed roots. Do not refill the cleared creek or put the
    # displaced trees into random positions up and down the footpath.
    for side in (-1,1):
        for i in range(90):
            v=-78+i*1.983
            u=bank(v,side)
            if abs(v)<2.61:continue
            near=any(h==side and start<v<end for h,start,end in PATHS)
            if rng.random()>(.84 if near else .436) and not (side>0 and 3.81<v<10.33):
                t=u+side*rng.uniform(-.29,.098)
                if near and abs(path(v,side)-u)<.94:t-=side*.547
                size,yaw=rng.uniform(.75,1.224),ANGLE+rng.uniform(-.207,.207)
                # Full side landing including the reach of the end boulders.
                if side>0 and 3.81<v<10.33:size=min(size,.38)
                if side>0 and 3.81<v<10.33:t=1.897
                add(stone,*world(t,v),size,yaw)
            if near or rng.random()<.431:
                t=u+side*(1.909 if near else .287)
                if not near or abs(t-path(v,side))>1.39:
                    add(leafage,*world(t,v),rng.uniform(.83,1.29),ANGLE+rng.uniform(-.291,.291))
            if near and abs(v)>4 and i%2==0 and abs(path(v,side)-u)<1.5:
                add('v38Ground',*world(u+side*2.541,v),1.36,ANGLE-pi*.5)
            if not near and i%5==0:add('rushes',*world(u-side*.351,v),rng.uniform(.62,.85),ANGLE)
        for u in (10.03,12.64):
            add('v38Hedge',*world(u,side*1.62),.816,ANGLE+(.014 if u<10 else 0.))
            add('v38Ground',*world(u,side*2.26),1.216,ANGLE)
    # The low, alternating beds and the side opening are fitted last
    # to avoid overlap with the other road-edge instances.
    clear_planting(flat,objects)
    data["lakeshore42"]["instances"]={key:len(v) for key,v in flat.items() if key.startswith("fw42")}
    data['vegetation38']['crownCounts']=[len(flat['canopy'+str(i)]) for i in range(7)]
    data['creek45']={'origin':ORIGIN,'stations':SECTIONS,'paths':PATHS,
        'treads':STEPS,'rise':RISE,'angle':ANGLE,'source':'IMG_5127 49–94 s and ground survey',
        'accuracy':'Approximate trace. Interpolated banks and reconstructed wooden crossing.'}
