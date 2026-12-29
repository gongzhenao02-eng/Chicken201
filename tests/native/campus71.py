"""Web campus regression. Run after build.py and package.py from the project root."""
import json, os, zipfile, hashlib
from pathlib import Path
import numpy as np
from portal51_check import mesh, layout, root, data

def near(t,point,epsilon=.003):
    return np.any((abs(t-np.array(point))<epsilon).all(axis=1))

# Two steel shoes, four heads and a continuous clear approach in the middle.
door, = (d for d in data['doors'] if d['no']==47)
assert door['normal']==[0,1] and door['active']
x,y,z=door['localAnchor']
assert np.allclose([x,y,z],[209.012375,0,-73.772],atol=.0001)
points=mesh('fw67Court47')-[x,y,z]
for side in (-1,1):
    for off,h in [(0,.224),(-.671,4.256),(.194,4.256)]:
        u=side*(2.91+off)
        v=3.89 if off==0 else (2.80 if off<0 else 4.36)
        r=.238 if off==0 else .183
        distance=np.hypot(points[:,0]-u,points[:,2]-v)
        ring=(abs(distance-r)<.002)&(abs(points[:,1]-h)<.002)
        assert ring.sum()>=16, (u,v,h,ring.sum())
    assert near(points,[2.91*side+.5405,.12,3.89+.54])
assert len(layout['fw67Court47'])==1
w,h=(data['scenes']['campus'][k] for k in ('w','h'))
u,v,e,b=data['anchor']
k=data['meterScale']
stand=(root/'public/campus.stand').read_bytes()
grid=np.unpackbits(np.frombuffer(stand,dtype='u1'),bitorder='little')[:w*h].reshape(h,w)
X=(np.arange(w)-u)/k+e-x
Z=(np.arange(h)-v)/k+b-z
ix=abs(abs(X)-2.91)<.464
iz=abs(Z-3.89)<.514
assert ix.sum()==4 and iz.sum()==2 and not grid[np.ix_(iz,ix)].any()
approach=(door['trigger']['y']-v)/k+b-z
assert grid[np.ix_((Z>=approach)&(Z<6),abs(X)<1.38)].all()
print('PASS 47: single projection, two joint shoes, four head plates, eight solid cells, centre aisle clear')

# The service lane separates the two paved runs. No slab may bridge it.
t=mesh('fw67TrellisFloor')
p=t[(t[:,1]>.19)&(t[:,1]<.24)&(abs(t[:,2]+58.826)<1.57)]
assert len(p)>180
assert not ((p[:,0]>-299.6)&(p[:,0]<-287.1)).any()
for a,c in [(-313.10,-299.93),(-286.76,-277.98)]:
    slab=p[(p[:,0]>a-.05)&(p[:,0]<c+.05)]
    assert np.ptp(slab[:,0])>c-a-.14 and np.ptp(slab[:,2])>3.0
    assert len(np.unique(np.round(slab[:,2],2)))>=6
print('PASS 4146: two gray paving runs, staggered courses and open service lane')

# Families are one-based in both shaders, while the mesh suffix is zero-based.
oaks=[a for a in layout['canopy4'] if 225<a[0]<267 and -6.1<a[2]<-5.3]
assert len(oaks)==7
grove=Path('shared/campus/grove.glsl').read_text()
assert 'family41==5. && origin.x>225.' in grove
print('PASS seven retained oaks use family 5 in the autumn pass')

# Check the actual content shipped to browsers, not the directory from a previous build.
with zipfile.ZipFile(root/'release/DKU-Web-26.zip') as web:
    assert not web.testzip()
    assert grove in web.read('native/iris.mjs').decode()
    assert grove in (root/'app/lacquer.gdshader').read_text()
    manifest=json.loads((root/'static.json').read_bytes())['files']
    for key,digest in manifest.items():
        name=os.path.normpath('native/'+key).replace('\\','/')
        assert hashlib.sha256(web.read(name)).hexdigest()==digest,name
    assert web.read('native/pack/campus.stand')==stand
    assert json.loads(web.read('native/pack/campus.json'))==data
    assert len([d for d in data['doors'] if d['active']])==66
    assert any(item[0]=='Residence | satin stainless tube' for item in data['finishes'])
print('PASS Web archives and',len(manifest),'manifest file digests',data['contentRevision'])
