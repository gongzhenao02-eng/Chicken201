"""Regression checks for the photo-led V38 vegetation pass."""
import json
from pathlib import Path
import struct
import math
import sys
sys.path.insert(0,'tools/native')
from gymcourt69 import TREES
from plaza69 import TREE_LINE


data=json.loads(Path('build/native/public/campus.json').read_text())
flora=data['iris']['campus']
meta=data['vegetation38']

counts=[len(flora['canopy'+str(i)]) for i in range(7)]
assert counts==meta['crownCounts']
assert counts==[922,144,61,311,502,25,18],counts

# 4145–64, 4954, 4971, 5040. Growth along the west trellis, two
# riverbanks and the marked beds is bounded, including the isolated
# originals. Do not allow the old random scatter between buildings.
zones=[(-325,-277,-26,-18),(-272,-257,3,81),(-253,-244,-53,-21),
       (-83,-78,73,79),(-5,2,-36,-31),(54,114,80,85),(189,202,-152,-142),
       (258,265,-179,-122),(274,276,-212,-210),(332,352,-224,-212),
       (383,385,-159,-157)]
totals=[sum(l<x<r and b<z<f for x,_,z,*_ in flora['canopy2']) for l,r,b,f in zones]
assert totals==[12,18,8,4,2,9,2,2,1,2,1],totals
assert sum(totals)==counts[2]
# The willow district extends south only on the outer western creek.
willows=flora['canopy1']
assert all(x < -135 and -112 < z < 135 and (z<96 or -334<x<-310)
           for x,_,z,*_ in willows)
assert sum(z>=96 for x,_,z,*_ in willows)==5

# The dome avenue and residence district are dominated by upright deciduous
# rows. A few evergreen anchors are allowed, but no willows are introduced.
dome=[r for r in flora['canopy3'] if -270<r[0]<-205 and 96<r[2]<186]
res=[r for r in flora['canopy4'] if 32<r[0]<272 and -245<r[2]<-43]
assert len(dome)>=20 and len(res)>=150
assert not any(-270<x<-205 and 96<z<186 for x,_,z,*_ in flora['canopy1'])
assert not any(32<x<272 and -245<z<-43 for x,_,z,*_ in flora['canopy1'])
# The four plane trees have their own grates and whitewashed bases.
wells={(x,z) for x in (-216.65,-206.42) for z in (-46.65,-55.1)}
def roots_at(key):return {(x,z) for x,_,z,*_ in flora[key]}
assert wells<=roots_at('canopy4') & roots_at('fw50Wash')

def plaza(points):
    return {(x,z) for x,z in points if (126<x<381 and -10<z<24.4) or
            (211<x<221 and -51<z<=-10)}
registered=plaza(set(TREE_LINE)|{(x,round(z,3)) for x,z,*_ in TREES})
assert len(registered)==40
assert plaza(set.union(*(roots_at('canopy'+str(i)) for i in range(7))))==registered
for key in ('fwFineTree','fwLime','fw50Wash','fw43Grille'):
    assert plaza(roots_at(key))<=registered,key
assert {(202.697,-227.079),(208.437,-227.079)}<=roots_at('fwLime')&roots_at('canopy0')

for key,minimum in [('v38Ground',20),('v38Clipped',8),('v38Grass',4)]:
    assert len(flora[key])>=minimum,key
# 3807–3838. Keep all eight measured beds and the unbroken pale
# branch of the path that previously contained clipped hedge instances.
assert len(flora['v38Hedge'])==26
assert not any(141<x<248 and abs(z+187.1)<.1 for x,_,z,*_ in flora['v38Hedge'])
assert {(165.696,-192.128),(174.618,-195.969),(239.772,-186.356),(238.443,-177.486)}<=roots_at('canopy5')
assert {(161.372,-192.859),(171.542,-194.124),(178.061,-192.293)}<=roots_at('canopy4')
raw=Path('build/native/public/iris.bin').read_bytes()
size=struct.unpack_from('<I',raw,12)[0]
glb=json.loads(raw[20:20+size])
meshes={mesh['name'] for mesh in glb['meshes']}
for j in range(8):
    name='fw69DBed'+str(j)
    assert len(flora[name])==1 and {name,'far'+name}<=meshes,name
for key in ('v38Hedge','v38Ground','v38Clipped','v38Grass'):
    assert key in meshes and 'far'+key in meshes
for key in ('v40Azalea','v40Wetland'):
    assert len(flora[key])==(3 if key=='v40Wetland' else 4) and key in meshes and 'far'+key in meshes
assert len(flora['ginkgo'])==78 and len(flora['petals'])==counts[2]
assert meta['finishPass']=={'azaleaBorders':4,'wetlandClumps':3,'speciesGroundCues':139}
assert roots_at('petals')==roots_at('canopy2')
for cue,kind in [('ginkgo',3),('petals',2)]:
    sites={(p[0],p[2]) for p in flora['canopy'+str(kind)]}
    assert all((r[0],r[2]) in sites for r in flora[cue]),cue

assert len(flora['fwLime'])+len(flora['fwFineTree'])==meta['bracedTrees']==391
assert len(flora['fw50Wash'])==data['site50']['verges']['wash']==379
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
