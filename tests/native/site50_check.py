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
# Check the upper and lower corners on each pull, in the plane of
# its leaf. Fixed panes and the two sliding leaves share the plane
# but must not acquire a pull through the old rectangular proxy.
from west_axes import LANDINGS
from panels52 import BANKS,FRONTS
for key,i,n,manual in (('west',1,(-1,1/6),1),('lake',4,(1,-.222),2),
                       ('academic',5,(-1,0),4)):
    a,b=LANDINGS[i]
    nx,nz=np.array(n)/np.linalg.norm(n)
    relative=hardware-[a,0,b]
    along=relative[:,0]*nz-relative[:,2]*nx
    depth=relative[:,0]*nx+relative[:,2]*nz
    span,base,head,_,d,offset=FRONTS[key]
    low,high=(.634,1.514) if i==5 else (.315,2.181)
    match=(abs(depth-d-.2525)<.001)&(abs(along-offset)<span/2)
    pulls=[x+(w-.139 if r=='R' else .139) for r,x,w in BANKS[key].spans(span,offset) if r in 'LR']
    assert len(pulls)==manual
    ends=sorted(round(x+side,3) for x in pulls for side in (-.023,.023))
    for h in (base+low,base+high):
        actual=np.unique(along[match&(abs(relative[:,1]-h)<.001)].round(4))
        assert len(actual)==manual*2 and np.allclose(actual,ends,atol=.0012), (key,actual,ends)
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
# Reprojection now uses world-space roof, crown and water samples.
assert not (pack/'reflect46.png').exists()
field=np.asarray(Image.open(pack/'relief57.png'))
assert field.shape==(1920,2560,4)
for channel in range(3):
    assert field[:,:,channel].max()>48 and np.count_nonzero(field[:,:,channel])>10000
elements=Path('shared/campus/elements.glsl').read_text()
assert 'map46=bank28(' in elements and 'canopy=smoothstep(' in elements
assert 'textureLod(relief57' in elements or 'texture(relief57' in elements
if '--local' not in sys.argv:
    with ZipFile(build/'release/DKU-Web-26.zip')as web,ZipFile(build/'release/DKU-Godot-26-project.zip')as app:
        for file in ('iris.bin','relief57.png','campus.stand','campus.json','site57.png'):
            key=file+('.bytes' if file.endswith(('.bin','.png')) else '')
            assert web.read('native/pack/'+file)==app.read('pack/'+key)==(pack/file).read_bytes(),file
print('PASS V50',len(batches),'new batches,',vertices,'vertices,',samples,'planted edge samples,',
      'clear east jamb at %.3f m, spatial window reflections'%north.min())
