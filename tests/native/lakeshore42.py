"""Validate the second waterfront survey in the actual distribution."""
import json
import sys
import struct
from math import cos, sin, hypot
from pathlib import Path
from zipfile import ZipFile
from PIL import Image
import numpy as np

root=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(root/'tools'/'native'))
from lakeshore42 import OCCLUSION

directory=root/'build'/'native'
out=directory/'public'
d=json.loads((out/'campus.json').read_bytes())
props=d['iris']['campus']
survey=d['lakeshore42']
assert survey['instances']=={k:len(v) for k,v in props.items() if k.startswith('fw42')}
assert len(props['fw42Lakeshore'])==len(props['fw42Innovation'])==1
assert len(props['fw42Trellis'])==len(props['fw42Beam'])+2
assert len(props["fw42Sofa"])==8 and len(props["fw55Dock"])==1 and len(props['fw42Lock'])==16
assert all(not (-234<x<-176 and 42<z<54) for x,y,z,*_ in props['fwPath255'])
assert d['vegetation38']['crownCounts']==[len(props['canopy'+str(k)])for k in range(7)]
raw=(out/'iris.bin').read_bytes()
end=20+struct.unpack_from('<I',raw,12)[0]
g=json.loads(raw[20:end])
sizes={m['name']:g['accessors'][m['primitives'][0]['indices']]['count'] for m in g['meshes']}
for name in survey['instances']:
    assert d['relief36'][name]==d['relief36']['far'+name]
    assert 0<sizes['far'+name]<=sizes[name],name
for name in ('Hedge','Berry','Green','Ring','Ceiling','Sofa','Lakeshore'):
    assert sizes['farfw42'+name]<sizes['fw42'+name]*.54,name

# The two broken strips that used to end in open pavement are removed.
# All centreline and door samples must stay clear of solid ground fittings.
locations=[]
for tag,x,z,x1,z1,width in d['survey37']['segments']:
    if min(x,x1)>50 or max(x,x1)<-273 or max(z,z1)<-45:continue
    for t in np.linspace(0.,1.,int(hypot(x1-x,z1-z)/.18)+2):
        locations.append([x+(x1-x)*t,z+(z1-z)*t])
u,v,e,b=d['anchor']
for door in d['doors']:
    point=door['outside']
    locations.append([e+(point['x']-u)/d['meterScale'],b+(point['y']-v)/d['meterScale']])
points=np.array(locations)
radius=d['motion']['radius']/d['meterScale']
nearest=100.
for name,(rx,rz,h) in dict(OCCLUSION,Rail=(1.35,.04,.9)).items():
    key='fw42'+name
    if name in ('Beam','Fascia'):continue
    if name=='Ring':rx=rz=.203
    for x,y,z,k,angle in props.get(key,[]):
        dx,dz=(points-[x,z]).T
        c,s=cos(angle),sin(angle)
        distance=np.hypot(np.maximum(0,np.abs(dx*c-dz*s)-rx*k),np.maximum(0,np.abs(dx*s+dz*c)-rz*k))
        nearest=min(nearest,distance.min())
        assert distance.min()>radius,(name,x,z,points[distance.argmin()],distance.min(),radius)
layer=np.array(Image.open(out/'site57.png'))
for x,z in [(-237,1),(-226,49),(-182,69),(-205,128),(-155,155),(-51.5,129),(-14,76)]:
    assert max(layer[round(768+2.5*z),round(1024+2.5*x),:2])<120,(x,z)
if '--local' not in sys.argv:
    with ZipFile(directory/'release/DKU-Web-26.zip') as web,ZipFile(directory/'release/DKU-Godot-26-project.zip') as game:
        for name,suffix in [('iris.bin','.bytes'),('site57.png','.bytes'),('campus.json','')]:
            assert web.read('native/pack/'+name)==game.read('pack/'+name+suffix)==(out/name).read_bytes()
        assert b'granite42' in game.read('surface.gdshader') and b'granite42' in web.read('native/surface.mjs')
        assert b'fw42' in game.read('visibility82.gd') and b'fw42' in web.read('native/visibility82.mjs')
print('PASS V42',sum(survey['instances'].values()),'placements,',len(survey['instances']),'LOD pairs,',len(points),'clearance checks, min %.3fm'%nearest)
