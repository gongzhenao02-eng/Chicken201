"""Compare the V55 designs directly with the packaged game mesh coordinates."""
from portal51_check import data,mesh,verts,layout,root
import sys
import numpy as np
sys.path[:0]=['tools/cast','tools/doors']
from campus55.inventory import generate
from campus55 import fair
from bloom import Sculpture
def validate(key,vertices,x,z,slot):
    assert data['relief36'][key]==slot
    assert np.allclose(mesh(key),vertices,atol=.0021,rtol=0),key
items,rows=generate(validate)
assert len(rows)==500
assert len({r[0]['feature']for r in rows})==500
assert {k for k in items if k.startswith('fw55')}=={k for k in layout if k.startswith('fw55')}
def far(key,s,x,z,slot):
    v,c,f=s.shade()
    assert key[3:] in items and len(v)<len(items[key[3:]][0])
    assert np.allclose(verts(key)+[x,0,z],v,atol=.0021,rtol=0),key
fair.distance(Sculpture,far)
u,v,x0,z0=data['anchor']
b=np.unpackbits(np.frombuffer((root/'public/campus.stand').read_bytes(),dtype='u1'),bitorder='little')
def walk(x,z):
    k=data['meterScale']
    indices=np.rint((x-x0)*k+u)+np.rint((z-z0)*k+v)*data['scenes']['campus']['w']
    return b[np.asarray(indices,dtype=int)]
for i in range(14):
    x,z,nx,_=fair.site(i)
    assert not walk(x,z) and walk(x+nx*2.43,z)
assert walk(-26.09,np.linspace(-53,-17,201)).all()
assert walk(np.linspace(104,119,128),-39.78).all()
assert walk(124.16,np.linspace(-42,-14,154)).all()
for z in (-42.59,-36.96):assert not walk(np.linspace(109,119,64),z).any()
assert walk(np.linspace(105,107.95,36),-42.59).all()
assert not walk(125.7,-18)
assert not walk(128.68,-24)
for x in (-249.87,-175.42):assert walk(np.linspace(x-4,x+4,71),-117).all()
assert 'fw53Rill' not in layout
print('PASS 500 grouped changes,',len(items),'mesh groups, 14 club proxies, two locker rows, passage clearances')
