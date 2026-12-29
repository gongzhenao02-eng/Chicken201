"""After build.py, test the actual seam vertices, court surfaces and dry paths."""
from portal51_check import data, mesh, root, layout
from ring49 import Drive, BASE
from north52 import BASIN, W, D, GARDENS
from PIL import Image
import numpy as np
import math
road=Drive()
assert data['alignment52']['basin']==list(BASIN)==[-314.,-68.37]
assert data['ring49']['metres']==round(road.length,2)
assert np.allclose(road.frame(0),road.frame(road.length))
assert road.width(0)==road.width(road.length)
w,h=(data['scenes']['campus'][k] for k in ('w','h'))
u,v,e,b=data['anchor']
k=data['meterScale']
mask=np.unpackbits(np.fromfile(root/'public/campus.stand',dtype='u1'),bitorder='little')[:w*h].reshape(h,w)
def walk(x,z):
    return mask[np.rint((z-b)*k+v).astype(int),np.rint((x-e)*k+u).astype(int)]

# Check both rims and the centre across the exported draw groups, including
# the wrapped pair. The local float origins may differ by a few microns.
keys=sorted(key for key in layout if key.startswith('fw49Asphalt'))
ticks=np.r_[np.linspace(0,road.back,math.ceil(road.back/1.26)+1),
            np.linspace(road.back,road.length,math.ceil((road.length-road.back)/.86)+1)[1:]]
assert len(keys)==math.ceil((len(ticks)-1)/138)
count=0
for i,key in enumerate(keys):
    p=mesh(key)
    points=p[np.abs(p[:,1]-BASE)<.0001]
    hashes=set(tuple(q)for q in np.rint(points*1000).astype(int))
    for t in ticks[i*138:i*138+139]:
        for side in (-1,0,1):
            target=np.asarray(road.pt(t,side*road.width(t),BASE))
            if tuple(np.rint(target*1000).astype(int)) not in hashes:
                assert np.min(np.linalg.norm(points-target,axis=1))<.0012,(key,t,side)
            count+=1
x,z,dx,dz=np.array([road.frame(t) for t in np.arange(0,road.length,.12)]).T
for dist in np.linspace(-2.35,2.35,25):
    assert walk(x-dz*dist,z+dx*dist).all(),dist
plate=Image.open(root/'public/atlas.png')
assert plate.getpixel((round(850+2*BASIN[0]),round(560+2*BASIN[1]))) in [(92,147,142),(206,226,210)]
pool=mesh('fw52StillWater')
assert np.allclose(pool[:,1],.433,atol=.001)
assert np.allclose(np.ptp(pool,axis=0),[24.812,0.,8.412],atol=.002)
assert np.allclose(pool.mean(0)[::2],BASIN,atol=.002)
walls=mesh('fw52NorthBasin')
assert walls[:,0].max()<-300 and walls[:,1].max()<.52
assert not walk(*BASIN)
assert walk(np.linspace(-286.4,-276.6,101),-72.25).all()
for z0 in [-62.35,-75.0]:
    assert walk(np.linspace(-328.,-299.,121),z0).all()
for i,(left,right) in enumerate(GARDENS):
    gallery=mesh('fw77Gallery'+str(i))
    assert gallery[:,1].max()>3.95
    assert walk(np.linspace(left,right,120),-79.71).all()
print('PASS',count,'rim/centre seam samples,',len(x)*25,'lane samples, water surface, plaza, galleries')
from ring49 import standards
assert walk(np.linspace(-334.43,-326.85,121),-74.99).all()
assert len(list(standards(road)))==data['ring49']['vergeLights']==29
for key,row in standards(road):
    assert row in layout[key] and not walk(row[0],row[2]),row
print('PASS west handrail approach and 29 verge lights')
