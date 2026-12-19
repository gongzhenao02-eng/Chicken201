"""Verify actual packed walking grids, elevations, facade retirement and reflection layers."""
import json
import sys
import struct
from pathlib import Path
from zipfile import ZipFile
import numpy as np
sys.path.insert(0,'tools/native')
import court47 as court
from fieldwork import walkgrid
build=Path('build/native')
public=build/'public'
d=json.loads((public/'campus.json').read_text())
u,v,e,b=d['anchor']
k=d['meterScale']
mask=walkgrid(d)
def clear(x,z):
    return mask[round(v+(z-b)*k),round(u+(x-e)*k)]==1

ground={i+j:mm for i,n,mm in d['cast']['ground'] for j in range(n)}
def floor(x,z):
    return ground.get(round(x*4)*8192+round(z*4),4)

# Both long sides, return corners and the two sections around the stone island.
wet=0
for z in np.arange(court.START+.09,court.END-.08,.19):
    for x in np.arange(court.inner(z)+.35,court.OUT,.31):
        assert not clear(x,z),('walk into pool',x,z)
        wet+=1
    assert clear(-57.39,z),('plaza blocked',z)
assert not clear(-64.44,-14.42)
assert clear(-86.2,80.2) and clear(194.4,17.736)
assert not any(abs(x+74.8)<1.1 and abs(z-84.7)<1.1
               for i in range(7) for x,_,z,*_ in d['iris']['campus']['canopy'+str(i)])
for station in np.linspace(-58.98,-53.77,44):
    assert clear(station,-30.19) and abs(floor(station,-30.19)/1000-court.level(station,-30.19))<.026
for x,z,X,Z,high in [(-51,-20.9,-70.88,-20.9,640),(-74.5,89,-74.5,72.92,640),
                       (-149.547,160.53,-149.547,150.82,680)]:
    pts=np.linspace((x,z),(X,Z),163)
    for a,c in pts:assert clear(a,c),('blocked',a,c)
    heights=[floor(*p) for p in pts]
    assert heights[-1]==high and heights[0]<71
    assert all(-9<=y-x<=158 for x,y in zip(heights,heights[1:])),heights
assert d['court47']['portalZ']==[court.NORTH,court.ISLAND]
assert abs(d['court47']['level']-court.WATER)<.00001
assert len(d['doors'])==72 and sum(t['active']for t in d['doors'])==66
for row in d['doors']:
    pt=row['trigger']
    if row['active']:assert clear(pt['east'],-pt['north']),row['no']
props=d['iris']['campus']
assert len(props['fwMirror'])==1
assert sum(len(props['fw47Stone'+str(i)]) for i in range(3))==35
assert all(len(props['fw47'+key])==1 for key in
           ('Lobby','Clamps','South','Sill','Board','Gate','West','IB','SC','WDR','Library','Residence','Community'))
for key in ('fw42Berry','lantern','fw42Litter','fw43Root1'):
    assert all(not(-154.8<x<-144.3 and 151<z<160)for x,_,z,*_ in props[key]),key
buf=(build/'app/campus.bin').read_bytes()
nodes=json.loads(buf[20:20+struct.unpack_from('<I',buf,12)[0]])['nodes']
old={i for i,a in enumerate(nodes) if a.get('name') in court.RETIRED}
assert len(old)==len(court.RETIRED)
assert not old.intersection(i for g in d['lod36']['groups']for i in g[2])
if '--local' not in sys.argv:
    with ZipFile(build/'release/DKU-Web-26.zip') as web,ZipFile(build/'release/DKU-Godot-26-project.zip') as game:
        for name in ('campus.stand','iris.bin','campus.json'):
            data=web.read('native/pack/'+name)
            assert data==game.read('pack/'+name+('.bytes' if name=='iris.bin' else ''))==(public/name).read_bytes()
        sheet=Path('shared/campus/court47.glsl').read_bytes()
        assert sheet in web.read('native/view.mjs') and sheet in game.read('court47.gdshader')
        assert game.read('court47.gd')==Path('godot/native/court47.gd').read_bytes()
print('PASS court:',wet,'water samples, 3 dry approaches, 66 live triggers, 15 retired meshes, 2 east surrounds')
