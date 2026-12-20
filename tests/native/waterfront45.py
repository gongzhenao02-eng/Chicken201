"""Sample the shipped map, elevation table, ambient traffic and river views."""
from pathlib import Path
from itertools import combinations
import json
import sys
import numpy as np
from PIL import Image

sys.path.insert(0,'tools/native')
import creek45 as q

pack=Path('build/native/public')
r=json.loads((pack/'campus.json').read_text())
campus=r['scenes']['campus']
w,h=campus['w'],campus['h']
m=np.unpackbits(np.frombuffer((pack/'campus.stand').read_bytes(),np.uint8),
                bitorder='little')[:w*h].reshape(h,w)
u,v,e,b=r['anchor']
k=r['meterScale']
count=0

def stand(x,z):
    return m[round(v+(z-b)*k),round(u+(x-e)*k)]

def walk(label,route):
    global count
    for p in route:
        assert stand(*p),(label,p)
        count+=1

def line(name,seq):
    for (a,b),(c,d) in zip(seq,seq[1:]):
        n=round(np.hypot(c-a,d-b)*15)
        walk(name,zip(np.linspace(a,c,n),np.linspace(b,d,n)))

line('wood',[q.world(i,0) for i in (-10,14.2)])
for side,a,c in q.PATHS:
    walk('bank', [q.world(q.path(t,side),t) for t in np.arange(a,c,.057)])
for z in (-24.9,-24.1,-23.28):
    line('span',[(-156.634,-22.391),(-159.22,z),(-237.79,z)])
line('deck',[(-213.48,-24.1),(-213.48,-15.78),(-210.64,-15.78)])
for p in ((-186.7,-16.6),(-185.66,-9.64),(-216.56,-15.75),(-188.,-27.),
          (-203.71,-27.),(-194.,-26.8),(-213.78,-14.)):
    assert not stand(*p),p
line('ib',[(-198,114.16),(-67,114.16)])
line('north',[(-211.45,-88),(-211.45,-24.)])
for x,y,z0,z1 in [(-263.6,-243.25,-81.12,-88.),(-179.3,-157.4,-81.53,-88.)]:
    line('quay',[(x+2.33,z1),(x+2.33,z0),(y-2.33,z0),(y-2.33,z1)])
line('threshold',[(-197.352,-25.835),(-197.352,-23.92)])
for t in (-75,-54,-23,-5,5,8,32,70,102):
    assert not stand(*q.world(0,t)),t
for x,z in r['waterfront45']['seats']:
    assert not stand(x,z)
assert not stand(-209.0,-69.)
assert not stand(-236.0,-30.)

heights={i+n:mm for i,total,mm in r['cast']['ground'] for n in range(total)}
def altitude(x,z):
    return heights.get(round(4*x)*8192+round(4*z),0)

# Measure the whole approach, including the former stepped returns.
for z in (-16.5,-15.75,-15.25):
    assert all(altitude(i/4,z)==534 for i in range(-856,-843))
for route in ([(x,-24.5) for x in np.arange(-229.,-213.,.25)],
              [(x,-24.5) for x in np.arange(-171.,-189.,-.25)]):
    steps=[altitude(*p) for p in route]
    assert steps[0]==42 and steps[-1]==534 and all(0<=d<=11 for d in np.diff(steps)),steps

for x in (-212.,-211.5,-211.):
    run=np.array([altitude(x,z/4) for z in range(-346,-172)])
    assert max(abs(np.diff(run)))<=14 and run.min()<=4 and run.max()==425,(x,run)
    assert all(altitude(x,z/4)==425 for z in range(-229,-190))
north=[altitude(-211.5,z) for z in np.arange(-43.5,-26.,.25)]
assert north[0]==215 and north[-1]==534 and min(north)==66,north
assert max(abs(np.diff(north)))<=14 and np.all(np.diff(north[13:])>=0),north
for sign in (-1,1):
    samples=[altitude(*q.world(sign*t,0)) for t in np.arange(0.,7.5,.024)]
    assert samples[0]==1226 and samples[-1]==148
    # The continuous arched profile replaces the old seven discrete risers.
    assert np.all(np.diff(samples)<=0) and min(np.diff(samples))>=-105
    assert len(set(samples))>20
    for t,mm in zip(np.arange(0.,7.5,.024),samples):
        x,z=q.world(sign*t,0)
        u0,_=q.local(round(4*x)/4,round(4*z)/4)
        assert mm==round(1000*q.flight(u0))
line('side deck',[q.world(q.path(7,1),7),q.world(3.1,7)])
assert altitude(*q.world(3.1,7))==148
for x,z,mm in [(-211.45,-45,289),(-211.45,-72,42),(-187,-24,534),(-204,-25,534),(-165,-81,86)]:
    assert altitude(x,z)==mm,(x,z,altitude(x,z))

flora=r['iris']['campus']
# Stems can be clear while individual leaf tips still break through the
# planks. Check both visibility levels with the actual rounded transforms.
sys.path.insert(0,'tools/cast')
from bloom import Sculpture
from vegetation38 import groundcover,hedge
for label,sculpt in [('fw45Roots',q.roots),('v38Ground',groundcover),('v38Hedge',hedge)]:
    leaves=np.concatenate([np.array(sculpt(Sculpture,lod).tips) for lod in (False,True)])
    for x,_,z,size,angle in flora[label]:
        if x> -290 or not 36<z<164:continue
        dx,_,dz=leaves.T*size
        a,c=q.local(x+dx*np.cos(angle)+dz*np.sin(angle),z+dz*np.cos(angle)-dx*np.sin(angle))
        assert not ((a>-10.)&(a<14.22)&(abs(c)<1.112)).any(),(label,x,z,'bridge')
        for side,start,end in q.PATHS:
            inside=(c>=start-.03)&(c<=end+.03)&(abs(a-q.path(c,side))<1.106)
            assert not inside.any(),(label,x,z,'trail')
water=np.array(Image.open(pack/'relief57.png'))[:,:,2]
assert len(flora['fw45Raft'])==4
for x,z,yaw,size in r['waterfront45']['floats']:
    for a in (-1,1):
        for t in (-1,1):
            dx=x+size*(a*.897*np.cos(yaw)+t*1.6*np.sin(yaw))
            dz=z+size*(t*1.6*np.cos(yaw)-a*.897*np.sin(yaw))
            assert not stand(dx,dz)
            assert water[round(960+3*dz),round(1280+3*dx)]>150
trees=np.array([(x,z) for key,rows in flora.items() if key.startswith('canopy') for x,_,z,*_ in rows])
for i,(x,z) in enumerate(trees):
    assert water[round(960+3*z),round(1280+3*x)]<=150,(x,z)
    assert not np.any(np.hypot(trees[:i,0]-x,trees[:i,1]-z)<.97),(x,z)
# Use projected distances to the entire lane, including turning points.
beds=np.array([(x,z) for key,rows in flora.items()
               if key.startswith('fwBorder') or key in ('fw42Hedge','fw42Sofa','fwWhiteLamp','fw42Light')
               for x,_,z,*_ in rows])
for lane in r['lanes']:
    if 'loop' in lane:continue
    origin=np.array([(lane['x']-u)/k+e,(lane['y']-v)/k+b])
    delta=beds-origin
    direction=np.array([lane['dx'],lane['dy']])
    t=np.clip(delta@direction,0,lane['length']/k)
    assert np.linalg.norm(delta-t[:,None]*direction,axis=1).min()>=.81,lane['zone']
assert len({l['zone'] for l in r['lanes']})==24
# The five moving formations in the shared water shader track the live rigs.
for j,(x,z,yaw) in enumerate([(-197.,10.,1.1),(-190.,4.,2.84),(-187.5,-37.,.2),(-193.,-57.,1.79),(-160.,95.4,1.)]):
    flock=((0.,0.,.781,0.),(-.816,.834,.626,.217),(-1.687,-.253,.594,-.147))
    for i,(dx,dz,size,turn) in enumerate(flock):
        expected=[x+dx,.008,z+dz,size,yaw+turn]
        assert np.allclose(flora["duck"][3*j+i],expected,atol=.001)
for a,c in combinations(r['lookouts'],2):
    distance=(np.array(a['pin'])-c['pin'])*[850,560]
    assert np.linalg.norm(distance)>52,(a['to'],c['to'])
assert len(r['lookouts'])==20
print('PASS waterfront',count,'positions, arched deck, threshold, water,',
      len(trees),'tree centres,',len(r['lanes']),'ambient lanes, 20 atlas pins')

# Volume 04. Walk the sloped quay all the way through its return, rather
# than just checking the stairs on the entry's centreline.
from waters64 import X,Z,RIVER,R,ISLANDS,TURN
def ramp(s,d):
    return X+(s*RIVER+d)/R,Z+(s-d*RIVER)/R

line('quay ramp',[ramp(14.48,2.94),ramp(3,2.94),ramp(3,1.36),ramp(0,1.36)])
levels=[altitude(*ramp(t,2.94)) for t in np.arange(14.48,2.99,-.03)]
assert levels[0]<=45 and levels[-1]==555
assert min(np.diff(levels))>=0 and max(np.diff(levels))<=55
line('gallery side stair',[(-224.28,50.),(-224.28,53.4)])
line('west gate',[(-370,-6.22),(-330,-6.22)])
line('parking',[(-247,-153),(-247,-167),(-274,-167)])
line('parking island cut-through',[(-261,-158.5),(-261,-167)])
for p in [TURN,(-359,-1),(-353,-10.95),*[(x,-161.84) for x in ISLANDS]]:
    assert not stand(*p),p
print('PASS west gate, islands, parking aisle, stair and ramp turn')
for side in (-1,1):
    line('pond steps',[(-211.45,-50.88),(-211.45+side*6.39,-50.88)])
    assert [altitude(-211.45+side*d,-50.88) for d in (0,3.2,3.8,4.45)]==[425,388,309,215]
