"""Road planting visible in 044, 051, 054, 059, 061, 064, 3756 and 3799."""
import math
import random
import numpy as np
from fieldwork import quad
from ring49 import Drive,sections

# Arc length from the first point on the creek bend. Right is positive.
# The marked interruptions are wider than the turn radii in the source.
RUNS=(
    (201.,227.,-1,.463),(209.,226.,1,.399),
    (239.,274.,-1,.534),(239.,266.,1,.435),
    (564.,590.,-1,.443),(598.,619.,-1,.472),
    (782.,871.,-1,.794),(891.,967.,-1,.782),(977.,991.,-1,.689),
    (1012.,1083.,-1,.762),(1153.,1218.,-1,.469),(1226.,1279.,-1,.416),
    (1779.,1818.,1,.436),(1827.,1859.,1,.462),(1806.,1854.,-1,.498))
OLIVE=('495928','4f622a','657936','6a792f','717f38','606d32')
PINE=('364e2b','3d5831','4e6737','607637','57703a','6f8138')

# Compensate for the crowns retired at the bend and in the new
# gallery. Keep the water-loving varieties on the west bank. Leave the
# two sight lines across the turf and both turn-in tapers unobstructed.
REPLANTED={
    0:[(-198.045,188.303),(-229.81,205.103),(-241.088,199.584),
       (-247.957,209.262),(-260.845,199.934),(-273.944,204.503),
       (-282.596,187.748),(-293.09,188.518)],
    1:[(-320.92,64.477),(-322.578,55.886),(-324.897,43.843),
       (-358.057,-78.881),(-341.041,-38.647),(-367.192,-97.791)],
    3:[(-215.236,184.456),(-292.211,168.722)]}

def local(r,t,side,d,y):
    return r.pt(t,side*(r.width(t)+d),y)

def segment(s,r,idx,lo,hi,side,h):
    rng=random.Random(774+idx)
    # Reduce cross-sections on the long straight runs. Keep the outer
    # shoulder continuous, including on the tight southwest bend.
    n=math.ceil((hi-lo)/.387)
    colors=OLIVE if idx in (0,1,3,4,5,12,14) else PINE
    for i in range(n+1):
        t=lo+(hi-lo)*i/n
        height=h+rng.uniform(-.041,.043)
        if side<0 and 135.5<=r.frame(t)[0]<=259.5 and r.frame(t)[1]<-232.:
            height=.16+.049*math.sin(t*1.56)+rng.uniform(-.018,.029)
        def at(d,y):return local(r,t,side,d,y)
        jitter=rng.uniform(-.042,.044)
        row=[at(.457,.056),at(.347+jitter,height*.658),at(.47+jitter,height*.961),
             at(.859,height),at(1.24,height*.931),at(1.374,height*.669),at(1.363,.04)]
        if i in (0,n):
            for k in range(3):
                quad(s,colors[1],[row[k],row[k+1],row[-k-2],row[-k-1]],.739,True)
        if i:
            for k in range(6):
                quad(s,colors[rng.randint(0,2)+(1 if k in (2,3) else 0)],
                     [prev[k],row[k],row[k+1],prev[k+1]],(.713,.91,1.043,1.,.773,.627)[k],True)
        prev=row
        dx,dz=r.frame(t)[2:]
        phi=math.atan2(dz,dx)-side*math.pi*.5
        for k in range(7):
            depth=.384 if k<3 else rng.uniform(.464,1.24)
            y=height*(rng.uniform(.456,.881) if k<3 else .938)
            a=phi+rng.uniform(-1.414,1.413)
            s.leaf(rng.choice(colors),local(r,t+rng.uniform(-.18,.18),side,depth,y),a,
                   rng.uniform(.081,.186),rng.uniform(.007,.131),.052,.029)
        if idx in (0,2,3,12,13,14) and i%2==0:
            # Taller strappy foliage behind the golden low edge (051).
            for j in range(14):
                a=phi+rng.uniform(-2.33,2.33)
                start=at(1.256,.113)
                l=rng.uniform(.154,.449)
                s.leaf(rng.choice(PINE),start,a,l,rng.uniform(.43,.899),.061,.049)

def install(S,put,flat,data):
    road=Drive()
    junctions=sections(road)
    total=0
    for idx,(lo,hi,side,h) in enumerate(RUNS):
        assert not any(t+d>=lo and t-d<=hi for t,d in junctions)
        s=S()
        segment(s,road,idx,lo,hi,side,h)
        x,z=road.frame((lo+hi)*.5)[:2]
        put('fw50Verge%02d'%idx,s,x,z,51)
        total+=hi-lo
    # Existing supports are retained. Limewash on mature trunks only.
    trees=[row for key,rows in flat.items() if key.startswith('canopy') for row in rows]
    braced={(round(x,3),round(z,3)) for k in ('fwLime','fwFineTree') for x,_,z,*_ in flat[k]}
    stems=0
    # This small instance shares its trunk's culling key in both clients.
    # An aggregated row would leave a freestanding white post when the
    # orbit camera fades the tree in front of the avatar.
    wash=S()
    wash.disk('e2e0ce',0,.578,0,.186,1.151,.159,n=9)
    wash.disk('90816a',0,.101,0,.201,.126,.183,n=9)
    put('fw50Wash',wash,0.,0.,52)
    flat['fw50Wash'].clear()
    for idx,(start,end) in enumerate(((122.,289.),(488.,644.),(759.,1103.),(1124.,1474.),(1682.,1878.))):
        for x,y,z,k,angle in trees:
            if (round(x,3),round(z,3)) in braced or y>.149:continue
            if -259<x<348 and -136<z<146:continue
            t=road.at(x,z)
            if not start<t<end:continue
            dist=math.dist((x,z),road.frame(t)[:2])-road.width(t)
            if not .774<dist<4.94:continue
            flat['fw50Wash'].append([x,y,z,max(.863,min(1.19,k)),angle])
            stems+=1
    # Pairs of leaflets caught by the gutter. Keep the crossing, centre
    # stripe, numeral stencils and wheel tracks legible.
    rng=random.Random(3799)
    for idx,(start,end) in enumerate(((172.,270.),(552.,628.),(786.,974.),(1142.,1283.),(1760.,1861.),(2107.,road.length))):
        s=S()
        for j in range(round((end-start)*.74)):
            t=rng.uniform(start,end)
            side=rng.choice((-1,1))
            if any(abs(t-a)<b+3. for a,b in junctions):continue
            for k in range(2+rng.randint(0,4)):
                u=rng.uniform(.081,1.044)**2
                p=local(road,t+rng.uniform(-.628,.628),side,-.132-u,.078)
                s.leaf(rng.choice(('b59047','a78745','706545','9c7a44','9f9859')),p,
                       rng.random()*math.tau,.087+.058*rng.random(),.006,.029,.005)
        put('fw50KerbLeaf'+str(idx),s,*road.frame((start+end)*.5)[:2],52)
    for species,points in REPLANTED.items():
        for i,(x,z) in enumerate(points):
            scale=(1.133,1.216,1.057,1.191)[i%4]
            flat['canopy'+str(species)].append([x,0,z,scale,round((i*2.217)%math.tau,3)])
    data['site50']['verges']=dict(metres=total,sections=len(RUNS),wash=stems)

def obstacles(mask,x,z):
    # Stamp the same points as the mesh to keep the opposite footway and
    # all junctions open. Avoid scanning the whole campus for every sample.
    road=Drive()
    east=x[0]
    south=z[:,0]
    for a,b,side,_ in RUNS:
        for t in np.linspace(a,b,math.ceil((b-a)*2)+1):
            xx,_,zz=local(road,t,side,.842,0.)
            i,j=np.searchsorted(east,[xx-1.08,xx+1.08])
            k,l=np.searchsorted(south,[zz-1.08,zz+1.08])
            mask[k:l,i:j][(x[:,i:j]-xx)**2+(z[k:l]-zz)**2<1.064**2]=0
