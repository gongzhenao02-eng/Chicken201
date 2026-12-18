"""V54. Audit compiled solids and the shared walk mask for the open studios."""
from portal51_check import data, registry, mesh, verts, layout, root
from pathlib import Path
from collections import Counter
import numpy as np
import sys
import hashlib
import json

sys.path[:0]=['tools/cast','tools/doors']
from bloom import Sculpture
from art54 import specs, read, studio
from art54.audit import inventory
import return54

sites=specs()
catalog=read()
assert len(sites)==len(catalog)==len({q['key']for q in catalog})
# All 255 surveyed strips should survive at their full pre-studio length.
assert len(data['survey37']['segments'])==255 and data['survey37']['lengthM']==4673.3
rows=inventory()
stats=Counter(o['reason']for o in rows)
unique=[o for o in rows if o['reason']=='计入']
assert stats['计入']>=2000
for k in ('no','shape','recipe','name'):
    assert len({o[k] for o in unique})==len(unique),k
allrefs={o['ref']:o for o in rows}
assert len(allrefs)==len(rows)
for o in rows:
    if o['no']:assert allrefs[o['first']]['no']==o['no']
u,v,a,b=data['anchor']
k=data['meterScale']
scene=data['scenes']['campus']
body=(root/'public/campus.stand').read_bytes()
assert hashlib.sha256(body).hexdigest()==scene['sha256']
bits=np.unpackbits(np.frombuffer(body,dtype=np.uint8),bitorder='little')
def walk(x,z):
    return bits[np.rint((x-a)*k+u).astype(int)+scene['w']*np.rint((z-b)*k+v).astype(int)]

def check(name,s,x,z,slot):
    points,c,f=s.shade()
    assert 0<len(points)<65536 and f.min()>=0 and f.max()<len(points)
    assert np.isfinite(points).all() and np.isfinite(c).all()
    assert data['relief36'][name]==slot
    expected=verts(name)+[x,0,z] if name.startswith('far') else mesh(name)
    assert np.allclose(points,expected,atol=.0021,rtol=0),name

return54.build(Sculpture,check)
end=mesh('fw54Endwall')
assert np.ptp(end[:,2])>15.44 and end[:,1].max()>5.35
# The existing south wing begins at z=-55.22. Preserve that return as well.
assert not walk(-76.25,np.linspace(-68.5,-55.2,77)).any()
assert walk(-72.99,np.linspace(-68.5,-55.35,77)).all()
assert not walk(-72.99,-55.1)
assert set(q for q in layout if q.startswith('fw54'))=={'fw54Sedge','fw54Endwall'}|{'fw54'+key for key in sites}
towards=np.linspace(2.06,4.39,19)
totals=[0,0]
for group in catalog:
    key=group['key']
    x,z,nx,nz=loc=sites[key]
    assert nx*nx+nz*nz==1
    assert not walk(x,z)
    assert walk(x+nx*towards,z+nz*towards).all(),key
    assert min(np.hypot(x-v[0],z-v[1])for q,v in sites.items()if q!=key)>18
    notes=[]
    for far in (False,True):
        name=('far' if far else '')+'fw54'+key
        obj=studio(group,loc,far,notes)
        check(name,obj,x,z,40)
        totals[far]+=len(obj.faces)
    assert len(notes)==len(group['items'])
    p=mesh('fw54'+key)
    for i,o in enumerate(notes):
        assert o['start']==allrefs[o['ref']]['start']
        sample=p[o['start']:o['start']+o['count']]
        for pts,k0 in ((sample.min(0),'lo'),(sample.max(0),'hi')):
            assert np.allclose(pts,o[k0],atol=.0022,rtol=0)
        for other in notes[:i]:
            lo=np.maximum(o['lo'],other['lo'])
            hi=np.minimum(o['hi'],other['hi'])
            assert (hi<=lo).any(),(o['ref'],other['ref'])
assert totals[1]<totals[0]*.32,totals
print('PASS V54 AB return and apron,',stats, len(sites),'studios with',len(sites)*len(towards),
    'front approach samples. Near/far triangle counts',totals)
