"""Regression checks against the packed V80 geometry, stand grid and measured water edge.
Run after tools/native/build.py and tools/native/package.py from the repository root.
"""
import gzip
import hashlib
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import numpy as np
from portal51_check import data, layout, mesh, root, verts, glb
from parking80 import cars, closed
from water_detail80 import mud_point


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


mask=(root/'public/campus.stand').read_bytes()
assert mask==Path('server/src/main/resources/geometry/campus.stand').read_bytes()
assert digest(mask)=='84a036cb85c8e9b0ccc7f14bb296d298d2450382602a17a785b4fba4862dd0f5'
w=data['scenes']['campus']['w']
grid=np.unpackbits(np.frombuffer(mask,np.uint8),bitorder='little').reshape(-1,w)
rows=data['parkingRecovery80']
assert rows==list(closed(data))
cells={(row,x) for row,l,r in rows for x in range(l,r+1)}
assert len(rows)==50 and len(cells)==220
assert all(not grid[y,x] for y,x in cells)
assert not cells.intersection((y,x) for y,l,r in data['siteRecovery77'] for x in range(l,r+1))
old=grid.copy()
for y,x in cells:old[y,x]=1
assert digest(np.packbits(old,bitorder='little').tobytes())=='89fd584f791f4a2e9f50d74164dbfc08b4a50501d85626b1fc7e4f1cab98f1a7'
u,v,a,b=data['anchor']
k=data['meterScale']
def open_at(x,z):return bool(grid[round(v+(z-b)*k),round(u+(x-a)*k)])
fleet=mesh('fw80Vehicles')
assert len(list(cars()))==5
for x,z,*_ in cars():
    body=fleet[(np.abs(fleet[:,0]-x)<1.24)&(fleet[:,1]>.66)]
    assert 1.3<body[:,1].max()<1.92
    assert np.ptp(body[:,0])>1.58 and np.ptp(body[:,2])>3.15
    assert not open_at(x,z) and open_at(x,z+3.72)
assert all(open_at(x,-168.72) for x in np.arange(-273,-248,.2))

# Regress the original V79 seam: 4/21, not the .222 hotel axis.
fp=Path('dku-online/native/pack')
with TemporaryDirectory() as tmp:
    path=Path(tmp)/'stone.glb'
    path.write_bytes(gzip.decompress((fp/'shore.bin').read_bytes()))
    p=glb(path)('Coping')
    d=p[:,0]-p[:,2]*4/21
    edge=d[(np.abs(d+232.263)<.15)&(p[:,2]>-12)&(p[:,2]<23)]
    assert len(edge)>200 and np.ptp(edge)<.004
    bank=mesh('fw64Shelf')
    for j in range(161):
        x,y,z=mud_point(j,0)
        assert .012<edge.mean()-(x-z*4/21)<.035
        assert np.abs(bank-[x,y,z]).max(1).min()<.003
        assert mud_point(j,1)[1]<0
assert np.count_nonzero(mesh('fw80Landing')[:,1]>.1)>60
assert mesh('fw64Shelf')[:,1].max()<.28
assert len(verts('fw80Windbreak'))>6000 and mesh('fw80Windbreak')[:,1].max()<2.16
assert np.ptp(mesh('fw80GalleryBed')[:,0])>28
for j in range(6):
    tier=verts('fwTier'+str(j))
    assert 62000<len(tier)<65536
for name,n in [('fw47Community',9400),('fw52Soffit',11000),('fw67Approach',8800),
               ('fw67WestBays',17000),('fw67EastFlight',8700),('fw45Crossing',34000),
               ('fw45Maple',42000),('fw63Sluices',5850),('fw64Gate',22600),('fw67GrassSign',13000)]:
    assert len(verts(name))>=n,name
assert len(layout['fwMast'])==4
for path in ('dku-online/src/native/iris.ts','godot/native/iris.gd'):
    code = Path(path).read_text() + Path(path.replace('iris.', 'visibility82.')).read_text()
    assert 'fw64Shelf' in code and 'fw80Landing' not in code
for name,prefix in [('Web','native/pack/'),('Godot','pack/')]:
    suffix='-project' if name=='Godot' else ''
    with ZipFile(root/'release'/f'DKU-{name}-26{suffix}.zip') as z:
        for item in ('campus.stand','campus.json','iris.bin','landmarks.bin'):
            extra=".bytes" if name=="Godot" and item.endswith(".bin") else ""
            assert digest(z.read(prefix+item+extra))==digest((fp/item).read_bytes()),(name,item)
print('PASS V80 | 220 newly occupied cells, 5 parked cars, 161 bank samples, unchanged V79 grid elsewhere, both client packs')
