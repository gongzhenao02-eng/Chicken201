"""V49 checks on the actual binary scene, stand mask and both packages."""
from pathlib import Path
import json
import math
import struct
import sys
from zipfile import ZipFile
import numpy as np

sys.path.insert(0,'tools/native')
from ring49 import Drive
from fieldwork import walkgrid

build=Path('build/native')
out=build/'public'
data=json.loads((out/'campus.json').read_text())
layout=data['iris']['campus']
doors={d['no']:d for d in data['doors'] if d['active']}
assert len(doors)==66
assert abs(doors[4]['localAnchor'][2]-doors[72]['localAnchor'][2])<.8
assert doors[4]['normal']==[1,0] and doors[72]['normal']==[-1,0]
for no in (1,4,5):
    x,_,z=doors[no]['localAnchor']
    assert math.dist([x,z],data['west49']['axes'][str(no)])<.001

mask=walkgrid(data)
u,v,a,b=data['anchor']
k=data['meterScale']
def clear(x,z):
    return bool(mask[round(v+(z-b)*k),round(u+(x-a)*k)])

assert not clear(-113.149,40.) and not clear(-113.149,60.)
assert not clear(-311.14,-11.52) and not clear(-227.,-15.12)
assert clear(-112.5,12.) and clear(-113.,49.1)
for x0,x1 in ((-313.1,-299.93),(-286.76,-277.98)):
    for x in np.arange(x0,x1,.25):
        assert clear(x,-59.1) and not clear(x,-60.92) and not clear(x,-57.33)
assert not any(-153<x<-105 and -24<z<72 for x,_,z,*_ in layout['v38Ground'])
road=Drive()
assert np.allclose(road.pts[0],road.pts[-1]) and np.allclose(road.axis[0],road.axis[-1])
assert road.width(0)==road.width(road.length) and data['ring49']['closed']
assert 2220<road.length<2230 and abs(road.length-data['ring49']['metres'])<.01
samples=np.arange(0.,road.length,.25)
for j in samples:
    for lateral in (-1.5,0.,1.5):
        x,_,z=road.pt(j,lateral,0.)
        assert clear(x,z),('blocked lane',j,x,z)
for group,items in layout.items():
    if not group.startswith(('canopy','fwLime','fwWhiteLamp')):continue
    for x,_,z,*_ in items:
        if -260.<x<350. and -136.<z<140.:continue
        j=road.at(x,z)
        X,Z,*_=road.frame(j)
        assert math.hypot(x-X,z-Z)>road.width(j),('object in road',group,x,z)

raw=(out/'iris.bin').read_bytes()
doc=json.loads(raw[20:20+struct.unpack_from('<I',raw,12)[0]])
names={node['name']:node['mesh'] for node in doc['nodes']}
custom={n for n in names if n.startswith('fw49')}
assert {'fw49ArrivalCourt','fw49WestLobby','fw49NorthCourt','fw49Canal','fw49AbSteps',
        'fw49NorthGlass','fw49BlackWater','fw49LibraryBay','fw49WestFrames'}<=custom
assert data['relief36']['fw49BlackWater']==49
assert sum(n.startswith('fw49Asphalt')for n in custom)>=10
for n in custom:
    prim=doc['meshes'][names[n]]['primitives'][0]
    assert 0<doc['accessors'][prim['attributes']['POSITION']]['count']<65536
    assert 0<doc['accessors'][prim['indices']]['count'] and len(layout[n])==1
    if n.startswith('fw49Asphalt'):assert data['relief36'][n]==50
heights={i+j:mm for i,n,mm in data['cast']['ground'] for j in range(n)}
for z,rise in [(21.84355,129),(49.1,130)]:
    runs=[heights.get(i*8192+round(z*4),0) for i in range(-457,-444)]
    assert {x for x in runs if x>0}=={rise*q for q in range(1,5)},(z,runs)
if '--local' not in sys.argv:
    with ZipFile(build/'release/DKU-Web-26.zip')as web,ZipFile(build/'release/DKU-Godot-26-project.zip')as app:
        for key in ('iris.bin','campus.json','campus.stand','site57.png'):
            assert web.read('native/pack/'+key)==app.read('pack/'+key+('.bytes' if key in ('iris.bin','site57.png') else ''))==(out/key).read_bytes()
        for s in (app.read('surface.gdshader'),web.read('native/surface.mjs')):
            assert all(a in s for a in (b'westAb49',b'edge49',b'chip49',b'apron49'))
print('PASS V49',len(custom),'detail batches, west lobby and two stair profiles,',
      len(samples)*3,'walkable road samples, dry quay and separate pools')
