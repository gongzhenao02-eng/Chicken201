"""Regression checks for the photo-led V38 vegetation pass."""
import json
from pathlib import Path
import struct
import math


data=json.loads(Path('build/native/public/campus.json').read_text())
flora=data['iris']['campus']
meta=data['vegetation38']

counts=[len(flora['canopy'+str(i)]) for i in range(7)]
assert counts==meta['crownCounts']
assert counts==[799,194,4,269,479,19,18]
assert counts[2]<20, 'flowering trees must be place-specific, not random scatter'

# Willows stay in the photographed water district.
assert all(x < -135 and -112 < z < 96 for x,_,z,*_ in flora['canopy1'])

# The dome avenue and residence district are dominated by upright deciduous
# rows. A few evergreen anchors are allowed, but no willows are introduced.
dome=[r for r in flora['canopy3'] if -270<r[0]<-205 and 96<r[2]<186]
res=[r for r in flora['canopy4'] if 32<r[0]<272 and -245<r[2]<-43]
assert len(dome)>=20 and len(res)>=150
assert not any(-270<x<-205 and 96<z<186 for x,_,z,*_ in flora['canopy1'])
assert not any(32<x<272 and -245<z<-43 for x,_,z,*_ in flora['canopy1'])
# 28 avenue trees and 14 broadleaf trees retired with the east plaza.
# The four basin wells keep their original anchors, now upright rather than drooping.
wells={(x,z) for x in (-216.65,-206.42) for z in (-46.65,-55.1)}
assert wells<={(x,z) for x,_,z,*_ in flora['canopy4']}
assert counts[4]+28-len(wells)==503 and counts[0]+14==813
for name,rows in flora.items():
    if name.startswith(('canopy','fwFineTree','fwLime','fw50Wash','fw43Grille')):
        assert not any((126<x<381 and -10<z<24.4) or (211<x<221 and -51<z<=-10)
                       for x,_,z,*_ in rows),name

for key,minimum in [('v38Hedge',30),('v38Ground',20),('v38Clipped',8),('v38Grass',4)]:
    assert len(flora[key])>=minimum,key
raw=Path('build/native/public/iris.bin').read_bytes()
size=struct.unpack_from('<I',raw,12)[0]
glb=json.loads(raw[20:20+size])
meshes={mesh['name'] for mesh in glb['meshes']}
for key in ('v38Hedge','v38Ground','v38Clipped','v38Grass'):
    assert key in meshes and 'far'+key in meshes
for key in ('v40Azalea','v40Wetland'):
    assert len(flora[key])==(3 if key=='v40Wetland' else 6) and key in meshes and 'far'+key in meshes
assert len(flora['ginkgo'])>=60 and len(flora['petals'])==counts[2]
for cue,kind in [('ginkgo',3),('petals',2)]:
    sites={(p[0],p[2]) for p in flora['canopy'+str(kind)]}
    assert all((r[0],r[2]) in sites for r in flora[cue]),cue

assert len(flora['fwLime'])+len(flora['fwFineTree'])==meta['bracedTrees']==326
assert len(flora['fw50Wash'])==data['site50']['verges']['wash']==181
# The two parking island trunks have whitewash but no stakes.
for x in (-264.9,-257.1):
    def island(key):
        return sum(abs(a-x)<.01 and abs(z+161.834)<.01 for a,_,z,*_ in flora[key])
    assert island('canopy4')==island('fw50Wash')==1
    assert island('fwLime')==island('fwFineTree')==0
assert not any(-144<x<-71 and 92<z<112 for key in ('shoreIris','v40Wetland','rushes') for x,_,z,*_ in flora[key])
assert meta['newBracedTrees']>=350
assert len(meta['evidence'])==4 and 'authored estimates' in meta['inference']
print('PASS V38 vegetation zoning',counts,'with',meta['bracedTrees'],'retained tree braces')

# Use the actual exported poses. A trunk must retain its accessories,
# and its centre must be outside the rendered paving and all crossings.
crowns=[row for i in range(7) for row in flora['canopy'+str(i)]]
roots={(row[0],row[2]):row for row in crowns}
assert len(roots)==len(crowns)
treated=set()
for kind in ('fwLime','fwFineTree','fw50Wash'):
    for row in flora[kind]:
        key=(row[0],row[2])
        assert roots[key]==row and key not in treated,(kind,row)
        treated.add(key)

strips=0
for kind,items in flora.items():
    if kind=='fwZebra':
        half=(4.75,2.10)
    elif kind.startswith('fwPath'):
        half=(1.5,int(kind[6:])/200)
    else:
        continue
    for x,_,z,k,angle in items:
        c,s=math.cos(angle),math.sin(angle)
        for a,b in roots:
            dx,dz=a-x,b-z
            assert abs(dx*c-dz*s)>=k*half[0] or abs(dx*s+dz*c)>=k*half[1],(kind,x,z,a,b)
        strips+=1
print('PASS',len(roots),'tree centres,',len(treated),'trunk fittings and',strips,'paving sections')
