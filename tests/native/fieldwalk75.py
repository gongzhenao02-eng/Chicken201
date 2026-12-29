"""Inspect the actual release geometry and its registered walk mask."""
import gzip
import hashlib
import json
import struct
from pathlib import Path
import numpy as np
from portal51_check import mesh, root, data, registry, check_pulls

def near(points,point):
    return (np.max(np.abs(points-np.array(point)),axis=1)<.003).any()

def packed(name):
    raw=gzip.decompress((Path('dku-online/native/pack')/name).read_bytes())
    size=struct.unpack_from('<I',raw,12)[0]
    return json.loads(raw[20:20+size]),raw,28+size

def vec(doc,buf,base,index):
    acc=doc['accessors'][index]
    v=doc['bufferViews'][acc['bufferView']]
    assert acc['type']=='VEC3' and acc['componentType']==5126
    return np.ndarray((acc['count'],3),'<f4',buf,base+v.get('byteOffset',0)+acc.get('byteOffset',0),
                      (v.get('byteStride',12),4))

def walk(x,z):
    return grid[round((z-b)*k+v),round((x-e)*k+u)]

w,h=[data['scenes']['campus'][key] for key in ('w','h')]
u,v,e,b=data['anchor']
k=data['meterScale']
bits=(root/'public/campus.stand').read_bytes()
grid=np.unpackbits(np.frombuffer(bits,dtype='u1'),bitorder='little')[:w*h].reshape(h,w)
# A bug in the relocation ranges must never admit unrelated invalid
# locations. Recreate the exact historical mask without storing a second copy.
# Reverse this revision first, so V75 still checks its original digest.
patch=json.loads(Path('tools/native/changes77.json').read_text())
assert data['siteRecovery77']==patch['closed']
grid76=grid.copy()
# Undo only the five V80 car footprints before testing the V77 delta.
for row,lo,hi in data["parkingRecovery80"]:
    assert not grid76[row,lo:hi+1].any()
    grid76[row,lo:hi+1]=1
for name,old in [('closed',1),('opened',0)]:
    for row,lo,hi in patch[name]:
        assert (grid76[row,lo:hi+1]==1-old).all()
        grid76[row,lo:hi+1]=old
assert hashlib.sha256(np.packbits(grid76,bitorder='little').tobytes()).hexdigest()==(
    '91b0e9bf1c1f7c8fec5071b781f01757fb8d8ae32bb9f4502092052ef8b5e2c8')
previous=grid76.copy()
for left,top,right,bottom in data['adminRecovery75']:
    band=previous[top:bottom+1,left:right+1]
    assert not np.any(band) and np.all(grid76[top:bottom+1,left-1])
    assert np.all(grid[top:bottom+1,left-1])
    band[:]=1
assert np.count_nonzero(previous!=grid76)==223
assert hashlib.sha256(np.packbits(previous,bitorder='little').tobytes()).hexdigest()==(
    '106723c9726d77ac61ccd4744290de0301eb2947fe84637821b9e40b8c98693b')
for number,pt in ((53,(179.28,0,-10.52)),(57,(208.822,0,52.78))):
    door=registry[number]
    assert np.allclose(door['localAnchor'],pt,atol=.001)
    t=door['outside']
    assert grid[round(t['y']),round(t['x'])]
# A glass slit between stone blades is not an entrance.
for z in (29.7,43,57,61.3,74,82.5):
    assert not walk(207.23,z) and walk(204.1,z),z
for x in np.arange(198.,207.52,.14):
    assert all(walk(x,z) for z in (51.93,52.78,53.55))
for z in np.arange(-7.1,-1.,.09):
    assert all(walk(x,z) for x in (178.56,179.28,179.95))
print('PASS stone screen clearances, both door anchors and entries')

p=mesh('fw47Community')
check_pulls('fw47Community',(179.28,-10.52),(0,1),'twoPairs',4.351,.047,2.879,.271)
for x in (-1.42,0.,1.42):
    assert near(p,[179.28+x+.024,10.939,-10.52+.7495])
east=mesh('fw62East')
for z in -np.linspace(10.623,20.35,8):
    assert near(east,[202.104,13.0935,z+.1245]),z
assert not ((east[:,2]< -20.53)&(east[:,1]<4.)).any()
print('PASS four transom panels, return fins and side clearance')

l=mesh('fw62Link')
metal=l[(l[:,0]>126.6)&(l[:,0]<128.28)&(l[:,1]<2.6)&(abs(l[:,2]+17.779)<.56)]
assert len(metal)>430 and metal[:,1].max()>2.31 and metal[:,1].min()<.25
assert all(not walk(x,z) for x,y,z in metal)
assert all(walk(122.52,z) for z in np.arange(-25.,-10.7,.122))
# Check every panel corner inside the rim. The two fascia returns
# include other vertices at the same height but belong to fw62Link.
soffit=mesh('fw55WestExit')
faces=soffit[abs(soffit[:,1]-10.24)<.0005]
assert len(faces)==320
for ix in range(10):
    for iz in range(8):
        for dx in (.008,1.046-.008):
            for dz in (.008,1.37625-.008):
                assert near(faces,[119.43+ix*1.046+dx,10.24,-25.23+iz*1.37625+dz])
# Only the cylinders of the eight lights may project below this surface.
below=soffit[(soffit[:,1]>9.6)&(soffit[:,1]<10.239)&(soffit[:,2]<-14.22)]
assert len(below)>0
for ix in range(4):
    for q in (-1,1):
        x,z=119.38+5.278+q*2.338,-23.9+4.191-(ix-1.5)*2.66
        inside=np.hypot(below[:,0]-x,below[:,2]-z)<.12
        assert inside.any()
        below=below[~inside]
assert len(below)==0
assert not np.any((l[:,0]>120.1)&(l[:,0]<124.5)&(l[:,1]<2.48))
print('PASS folded metalwork over water, clear path, 80 soffit panels')

old,_,_=packed('shore.bin')
assert all(n['name']!='Portico' for n in old['nodes'] if 'mesh' in n)
p=mesh('fw67Admin')
assert p[:,1].max()<1.1
for name,d,y,z in [('fw63Admin',1.834,24.249,11.516),('fw63Admin',1.824,11.287,-8.857),
                    ('fw63Admin',1.694,6.846,19.58),('fw69CornerAD',2.091,17.341,18.788)]:
    pts=mesh(name)
    assert ((abs(pts[:,2]-52.78-z)<.004)&(abs(pts[:,0]-208.83+d)<.004)&(abs(pts[:,1]-y)<.39)).any()
print('PASS single portico, four stepped screen heads and retained hedges')

doc,raw,base=packed('landmarks.bin')
n,=[q for q in doc['nodes'] if q['name']=='Observatory.Shutters']
m,=doc['meshes'][n['mesh']]['primitives']
p=vec(doc,raw,base,m['attributes']['POSITION'])
assert np.isfinite(p).all() and doc['accessors'][m['indices']]['count']/3<8500
assert np.allclose(n['translation'],[-237.,0.,170.8])
for sign in (-1,1):
    for zsign in (-1,1):
        for deg,r in ((15.5,2.496),(38.5,2.555),(63.5,2.616)):
            a=np.radians(deg+.35)
            assert near(p,[sign*(r+.019),2.12+.112*np.sin(a),zsign*.112*np.cos(a)])
            a=np.radians(deg+.85)
            assert near(p,[0,2.12+(r+.001)*np.sin(a),zsign*(r+.001)*np.cos(a)])
print('PASS both hub assemblies and six stepped seals in the landmark pack')
