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

PLANKS=['835339','815444','795040','865942','8d5944','885d4a','794d3d','95664b']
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
    cuts=np.linspace(-BRIDGE,BRIDGE,41 if low else 83)
    for u,w in zip(cuts,cuts[1:]):
        y,h=flight(u),flight(w)
        def edge(t,z,level):return (t,flight(t)+level,z)
        quad(s,rng.choice(PLANKS),[edge(u,-1.072,0),edge(u,1.072,0),
             edge(w-.005,1.072,0),edge(w-.005,-1.072,0)],1.,True)
        for q in (-1,1):
            for dy,width,height,c in ((-.148,.218,.274,'50352b'),(.59,.062,.077,'694033'),(1.01,.115,.081,'895443')):
                spar(s,(u,y+dy,q*1.012),(w,h+dy,q*1.012),width,height,c)
            if not low:
                s.disk('473126',u+.012,y+.006,.83*q,.009,.009,n=5)
    for i in range(-4,5):
        u=BRIDGE*i/4
        y=flight(u)
        for q in (-1,1):
            v=q*1.012
            box(s,'603b2e',u,y+.497,v,.144,1.313,.144)
            box(s,'7d4a39',u,y+1.155,v,.183,.044,.183)
            if abs(i)>=3:box(s,'45332a',u,y*.5-.141,v*.913,.196,y+.25,.196)
            if not i%2:
                for r,dy in ((.087,1.225),(.055,1.334)):
                    s.blob('6e4032',(u,y+dy,v),(r,r*1.06,r),7 if low else 10,5)
    for u,w in ((-9.91,-BRIDGE),(BRIDGE,14.16)):
        box(s,'3e3128',(u+w)*.5,DECK-.138,0,w-u,.18,2.09)
        n=round((w-u)/(.365 if low else .155))
        for i in range(n):
            box(s,rng.choice(PLANKS),u+(w-u)*(i+.5)/n,DECK-.034,0,(w-u)/n-.006,.068,2.152)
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
        q=[at(v+.003,-1.066,DECK),at(w-.003,-1.066,DECK),at(w-.003,1.066,DECK),at(v+.003,1.066,DECK)]
        quad(s,rng.choice(PLANKS),q)
        if not low:
            t=(w+v)/2
            for j in range(rng.randrange(2,7)):
                h=rng.choice([rng.uniform(-.94,.94),rng.choice([-.858,.858])+rng.uniform(-.14,.14)])
                leaf(s,rng,path(t,side)+h,DECK+.0025,rng.uniform(v,w))
    def guard(posts):
        for x,v in posts:
            box(s,'5f382c',x,.665,v,.128,1.121,.128)
            box(s,'402c26',x,1.194,v,.158,.031,.158)
            box(s,'915b43',x,1.228,v,.171,.047,.171)
        for (x,v),(X,w) in zip(posts,posts[1:]):
            for y in (.417,.79,1.136):
                spar(s,(x,y,v),(X,y,w),.072,.074,'764332')
    if side>0:
        cuts=np.linspace(5.12,9.02,25)
        for a,b in zip(cuts,cuts[1:]):
            quad(s,rng.choice(PLANKS),[(2.42,DECK,a), (2.42,DECK,b-.005),
                at(b-.005,-1.06,DECK),at(a,-1.06,DECK)],1.,True)
        guard([(path(5.12,1)-.993,5.12),(2.48,5.12),(2.48,7.07),(2.48,9.02),(path(9.02,1)-.993,9.02)])
        for i in range(24):
            def loop(j):return (2.588,.821+.317*sin(pi*j/12),8.361+.317*cos(pi*j/12))
            s.reed('b36441' if i%6==0 else 'e1d6ba',loop(i),loop(i+1),.063,7)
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
                spar(s,at(v,t,.124),at(w,t,.124),.088,.167,'5d3c30')
            for y,d in ((1.135,.072),(.786,.055),(.419,.055)):
                spar(s,at(v,-side*.993,y),at(w,-side*.993,y),d,.071,'6b4435')
            if not low:
                spar(s,at(v,-side*.993,1.178),at(w,-side*.993,1.178),.087,.022,'94654d')
            quad(s,'463224',[at(v,-1.07,.111),at(w,-1.07,.111),at(w,1.07,.111),at(v,1.07,.111)])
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
    for i in range(4):
        h=r.uniform(.14,.323)
        k=r.uniform(.197,.351)
        s.blob(r.choice(['6e665a','817461','645e50','96907c']),(.114*sin(i*3),h*.371,(i-1.5)*.458),
               (k*1.27,h,k*1.43),7 if low else 11,4 if low else 6,i*2.743,p=.95)
        if not low and i%2:
            s.blob('69723b',(.114*sin(i*3),h*1.21,(i-1.5)*.458),(k*.69,h*.126,k*.73),6,3,0.)
    return s

def roots(S,low):
    from landscape41 import blades
    s=S()
    r=random.Random(611)
    for i in range(6):
        x,z=r.uniform(-.31,.31),(i-2.5)*.351
        blades(s,r,x,.025,z,7 if low else 24,r.uniform(1.18,2.09))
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
    displaced=[]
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
                if label.startswith('canopy'):displaced.append((label,k,a))
                continue
            kept.append(r)
        flat[label][:]=kept
    # Put crowns on the bank, with stem clearances on both paths.
    trunks=[(r[0],r[2]) for key,rows in flat.items() if key.startswith('canopy') for r in rows if r[0]<-278.]
    def plant(key,u,v,k,a):
        x,z=world(u,v)
        if key=='canopy1' and z>=95.93:key='canopy3'
        if zone(u,v) or any((X-x)**2+(Z-z)**2<10.14 for X,Z in trunks):return False
        if u>11.51:return False
        trunks.append((x,z))
        add(key,x,z,k,a)
        if rng.random()<.69:add('fwLime',x,z,min(k,1.),a)
        return True
    for i in range(125):
        side=(-1,1)[i%2]
        v=-72+3.31*(i//2)+rng.uniform(-1.62,1.62)
        u=bank(v,side)+side*rng.uniform(3.04,6.3)
        if displaced:
            name,k,a=displaced[-1]
            if plant(name,u,v,min(1.244,k),a):displaced.pop()
        else:plant(rng.choice(['canopy0','canopy5','canopy6','canopy3']),u,v,rng.uniform(.89,1.32),rng.uniform(0,6.28))
    for side in (-1,1):
        for i in range(90):
            v=-78+i*1.983
            u=bank(v,side)
            if abs(v)<2.61:continue
            near=any(h==side and start<v<end for h,start,end in PATHS)
            if rng.random()>(.325 if near else .101):
                t=u+side*rng.uniform(-.29,.098)
                if near and abs(path(v,side)-u)<.94:t-=side*.547
                add(stone,*world(t,v),rng.uniform(.75,1.224),ANGLE+rng.uniform(-.207,.207))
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
    for i in (-1,1):
        add('fw42Light',*world(8.97*i,i*2.28),.675,ANGLE)
    for i in range(10):
        v=-48.+11.*i
        if abs(v)<3.:continue
        add('v38Hedge',*world(12.84,v),.948,ANGLE-pi*.5)
        add('v38Ground',*world(12.81,v+2.4),1.08,ANGLE-pi*.5)
    # Thinner shade trees staggered behind the waterside ground cover.
    for side in (-1,1):
        for i in range(14):
            v=rng.uniform(4.2,6.1)*i-36
            u=path(v,side)+side*rng.uniform(2.61,3.82)
            if abs(v)<4.35 or u>11.9:continue
            if plant(rng.choice(['canopy5','canopy3','canopy0']),u,v,rng.uniform(.77,.99),rng.random()*6.28):
                add('v38Ground',*world(u,v),1.18,ANGLE-pi*.5)
    clear_planting(flat,objects)
    data["lakeshore42"]["instances"]={key:len(v) for key,v in flat.items() if key.startswith("fw42")}
    data['vegetation38']['crownCounts']=[len(flat['canopy'+str(i)]) for i in range(7)]
    data['creek45']={'origin':ORIGIN,'stations':SECTIONS,'paths':PATHS,
        'treads':STEPS,'rise':RISE,'angle':ANGLE,'source':'IMG_5127 49–94 s and ground survey',
        'accuracy':'Approximate trace. Interpolated banks and reconstructed wooden crossing.'}
