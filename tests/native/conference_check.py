"""Check compiled V48 asset identities, clear doors, shoreline and stair treads."""
import json
import math
import struct
import sys
from pathlib import Path
from zipfile import ZipFile

import numpy as np

sys.path.insert(0,'tools/native')
from fieldwork import walkgrid
from conference48 import RIVER, LAGOON, LOBBY

build=Path('build/native')
public=build/'public'
data=json.loads((public/'campus.json').read_text())
audit=data['conference48']
group_ids={g[1].split()[0] for g in data['lod36']['groups']}
assert len(group_ids)==28 and {g[0] for g in audit['schedule']}==group_ids
assert {a.split()[0] for a in data['facades46']['groups']}==group_ids-{'06','16'}
assert sum(r[2] for r in audit['schedule'])==len(data['exteriorPortals46'])==20
active={t['no']:t for t in data['doors'] if t['active']}
ids=[n for _,ns,_,_ in audit['schedule'] for n in ns]+audit['other']
assert len(ids)==len(set(ids))==len(active)==66 and set(ids)==set(active)
layout=data['iris']['campus']
props=(public/'iris.bin').read_bytes()
model=json.loads(props[20:20+struct.unpack_from('<I',props,12)[0]])
new={n['name'] for n in model['nodes'] if n['name'].startswith('fw48')}
expected={k for _,_,_,k in audit['schedule']} | {'fw48'+n for n in
    ('East','West','North','Quay','Loggia','Grid0','Grid1','Approach','Underpass','Deck','Dome')}
assert expected<=new
for node in model['nodes']:
    name=node['name']
    if name not in new:continue
    assert len(layout[name])==1 and name in data['relief36'],name
    prim=model['meshes'][node['mesh']]['primitives'][0]
    assert 0<model['accessors'][prim['attributes']['POSITION']]['count']<65536,name
    assert model['accessors'][prim['indices']]['count']>0,name

u,v,a,b=data['anchor']
scale=data['meterScale']
grid=walkgrid(data)
def clear(x,z):
    return bool(grid[round(v+(z-b)*scale),round(u+(x-a)*scale)])

for key,door in active.items():
    for p in (door['trigger'],door['outside']):
        assert clear(p['east'],-p['north']),key
    x,_,z=door['localAnchor']
    nx,nz=door['normal']
    for group,points in layout.items():
        if not group.startswith(('canopy','fw42Light','fwFineTree','grass','planter')):continue
        for px,_,pz,*_ in points:
            along=nx*(px-x)+nz*(pz-z)
            across=nz*(px-x)-nx*(pz-z)
            assert not(.03<along<3.47 and abs(across)<1.26),(key,group,px,pz)

for x,z in [(-180.849,75.228),(-179.08,65.478),(-177.689,80.05)]:
    assert not clear(x,z),(x,z)
for z in np.arange(55,83,.125):assert clear(-182.35,z),z
assert all(not(31.8<x<276.1 and abs(z+233.14)<4.13) for x,_,z,*_ in layout['grass'])
assert audit['tufts']>0
assert not any(-152.9<x<-142.75 and 92<z<111 for x,_,z,*_ in layout['shoreIris'])
assert all(not clear(-184.77,z) for z in (56.,62.7,66.41,76.1,82.8))
ground={i+k:mm for i,n,mm in data['cast']['ground'] for k in range(n)}
def profile(x,z,nx,nz,span):
    results=[]
    for s in np.arange(.73,span,.03125):
        results.append(ground.get(round((x+s*nx)*4)*8192+round((z+s*nz)*4),0))
    return results
r=math.hypot(1,RIVER)
for heights,rise,count in [(profile(LAGOON+RIVER*LOBBY,LOBBY,1/r,-RIVER/r,3.),111,5),
                           (profile(-211.701,54.18,0,-1,2.01),117,4)]:
    assert set(x for x in heights if x>=rise)=={rise*i for i in range(1,count+1)},heights
    assert max(abs(s-t) for s,t in zip(heights,heights[1:]))<=rise,heights
if '--local' not in sys.argv:
    with ZipFile(build/'release/DKU-Web-26.zip') as web, ZipFile(build/'release/DKU-Godot-26-project.zip') as game:
        for file in ('iris.bin','campus.json','campus.stand','substrate41.png'):
            content=web.read('native/pack/'+file)
            assert content==game.read('pack/'+file+('.bytes' if file in ('iris.bin','substrate41.png') else ''))
            assert content==(public/file).read_bytes()
        for marker in (b'lightFilm48',b'cutoff48',b'ground48'):
            assert marker in game.read('surface.gdshader') and marker in web.read('native/surface.mjs'),marker
print('PASS V48: 28 building groups, 20 fixed vestibules, 66 accessible triggers and returns,',
      len(new),'new batches,',audit['tufts'],'cleared tufts, two stair profiles and continuous east walk')
