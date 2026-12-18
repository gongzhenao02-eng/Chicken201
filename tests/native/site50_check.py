"""Read the shipped scene, not just the construction constants."""
import json
from pathlib import Path
import struct
import sys
from zipfile import ZipFile

import numpy as np
from PIL import Image

sys.path.insert(0,'tools/native')
from fieldwork import walkgrid
from ring49 import Drive
from verges50 import RUNS,local
from site50 import GROVE,CAFE,LAMPOSTS

build=Path('build/native')
pack=build/'public'
data=json.loads((pack/'campus.json').read_text())
layout=data['iris']['campus']
doors={d['no']:d for d in data['doors'] if d['active']}
assert len(doors)==66 and data['site50']['hardware']==[1,4,5]
mask=walkgrid(data)
u,v,x0,z0=data['anchor']
def open_at(x,z):
    return mask[round(v+(z-z0)*data['meterScale']),round(u+(x-x0)*data['meterScale'])]

raw=(pack/'iris.bin').read_bytes()
size=struct.unpack_from('<I',raw,12)[0]
doc=json.loads(raw[20:20+size])
meshes={n['name']:doc['meshes'][n['mesh']] for n in doc['nodes']}

def points(name):
    if name=='fw50Wash':assert len(layout[name])==data['site50']['verges']['wash']
    else:assert len(layout[name])==1 and layout[name][0][3:]==[1,0]
    p=meshes[name]['primitives'][0]
    acc=doc['accessors'][p['attributes']['POSITION']]
    assert 0<acc['count']<65536 and acc['type']=='VEC3' and acc['componentType']==5126
    view=doc['bufferViews'][acc['bufferView']]
    xyz=np.ndarray((acc['count'],3),'<f4',raw,28+size+view.get('byteOffset',0)+acc.get('byteOffset',0),
                   (view.get('byteStride',12),4))
    assert np.isfinite(xyz).all()
    return xyz+layout[name][0][:3]

# At the east entrance, check the whole end pier at every height. A stand
# test alone cannot catch the case where a column hides the outer leaf.
tangent=np.array([-.222,0.,-1.])
tangent/=np.linalg.norm(tangent)
anchor=np.array(doors[4]['localAnchor'])
north=(points('fw49NorthGlass')-anchor)@tangent
assert north.min()>4.16, north.min()
hardware=points('fw50Hardware')
for i,count in ((1,4),(4,6),(5,4)):
    a=doors[i]['localAnchor']
    assert (np.linalg.norm(hardware[:,[0,2]]-np.array(a)[[0,2]],axis=1)<4.).sum()>100*count
assert len(points('fw49WestFrames'))>1000
water=points('fw49BlackWater')
assert abs(water[:,1]-.468).max()<.001
trees=np.array([(x,z) for key,rows in layout.items() if key.startswith('canopy') for x,_,z,*_ in rows])
for a,b in data['site50']['troughs']:
    assert not np.any((trees[:,0]> -114.58)&(trees[:,0]< -111.835)&(trees[:,1]>a)&(trees[:,1]<b))
    for z in np.arange(a+.354,b-.354,.19):
        for x in (-113.,-116.8,-118.28):assert not open_at(x,z),(x,z)
for x in np.arange(-119.81,-111.44,.127):assert open_at(x,49.1),x
for x,z,*_ in (*GROVE,*CAFE,*LAMPOSTS):assert not open_at(x,z),(x,z)
for x in (-291.84,-292.51,-291.17):
    for z in np.arange(-67.,-52.,.2):assert open_at(x,z),(x,z)
assert sum(n.startswith('fw50Verge') for n in meshes)==len(RUNS)
batches=[n for n in meshes if n.startswith('fw50')]
assert {'fw50Hardware','fw50WestRail','fw50Terrace','fw50RockGarden','fw50WestBed',
        'fw50WalkHedge0','fw50WalkHedge1','fw50Gravel','fw50NorthStems'}<=set(batches)
vertices=sum(len(points(n)) for n in batches)
road=Drive()
samples=0
for start,end,side,h in RUNS:
    for t in np.arange(start,end,.25):
        x,_,z=local(road,t,side,.839,.0)
        assert not open_at(x,z),(t,x,z)
        samples+=1
atlas=np.asarray(Image.open(pack/'reflect46.png'))
probes=json.loads(Path('shared/campus/probes46.json').read_text())
assert atlas.shape==(2048,4096,3) and len(probes)==64
assert atlas[:106,:576,0].max()==64
for j in range(64):
    x,y=j%8*512,128+j//8*240
    image=atlas[y:y+240,x:x+512]
    assert image.std()>16 and image[:80,:,2].mean()>64,j
for x,z in [(-110,22),(-111,49),(-272,-6),(-245,-15)]:
    page=3 if x in (-110,-111,-272) else 2
    value=atlas[(z+318)//6,page*144+(x+432)//6,0]
    assert value>48,(x,z,value)
if '--local' not in sys.argv:
    with ZipFile(build/'release/DKU-Web-26.zip')as web,ZipFile(build/'release/DKU-Godot-26-project.zip')as app:
        for file in ('iris.bin','reflect46.png','campus.stand','campus.json','sunprint.png'):
            key=file+('.bytes' if file.endswith(('.bin','.png')) else '')
            assert web.read('native/pack/'+file)==app.read('pack/'+key)==(pack/file).read_bytes(),file
print('PASS V50',len(batches),'new batches,',vertices,'vertices,',samples,'planted edge samples,',
      'clear east jamb at %.3f m, 64 outdoor captures'%north.min())
