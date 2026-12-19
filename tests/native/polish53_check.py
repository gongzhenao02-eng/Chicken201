"""V53 construction inventory, packing limits, circulation and gate tests."""
from portal51_check import data, registry, mesh, layout, root
import numpy as np
import sys
import hashlib

sys.path[:0]=['tools/cast','tools/doors']
from studio53 import install, SOLIDS
from bloom import Sculpture
from checklist53 import inventory

groups=[]
seen=set()
def inspect(name,s,x,z,slot):
    if name in ('fw53Rill','fw53Team'):
        # The old pool is retained only for reproducible historical reports.
        assert name not in layout and name not in data['relief36']
        return
    assert name not in seen and data['relief36'][name]==slot
    seen.add(name)
    pts,col,tri=s.shade()
    assert len(pts)<65536 and len(tri)>0 and tri.min()>=0 and tri.max()<len(pts)
    assert np.isfinite(pts).all() and np.isfinite(col).all()
    assert np.ptp(pts,axis=0).max()<40,name
    actual=mesh(name)
    assert len(pts)==len(actual),name
    # Compare every compiled vertex, including both local-to-global transforms.
    assert np.allclose(actual,pts,rtol=0,atol=.0021),name

install(Sculpture,inspect,None,None,groups)
assert {k for k in layout if k.startswith('fw53')}==seen
rows=inventory(groups)
keys=[d['ref'] for row in rows for d in row['details']]
titles=[d['caption'] for row in rows for d in row['details']]
assert len(keys)==len(set(keys))==len(set(titles))
assert len(rows)>=200
assert len(groups)==27
# Do not count decorations occupying other locations as independent models
# for the same design. Each of these real mesh clusters gets a single ID.
ids={item['ref']:row['no'] for row in rows for item in row['details']}
assert ids['Rill6']==ids['Span2']==ids['Lake7']==ids['Slot3']
assert ids['Slot2']==ids['Trellis1'] and ids['Dorm1']==ids['Crest5']
assert ids['Grad11']==ids['Team12']==ids['South6']

u,v,a,b=data['anchor']
k=data['meterScale']
scene=data['scenes']['campus']
body=(root/'public/campus.stand').read_bytes()
assert hashlib.sha256(body).hexdigest()==scene['sha256']
bits=np.unpackbits(np.frombuffer(body,dtype=np.uint8),bitorder='little')
def walk(x,z):
    return bits[np.rint((x-a)*k+u).astype(int)+scene['w']*np.rint((z-b)*k+v).astype(int)]
for t in registry.values():
    for p in (t['outside'],t['trigger']):
        assert walk(p['east'],-p['north']),t['no']
for x,z,*_ in SOLIDS:assert not walk(x,z),(x,z)
# The first point of a door approach is on paving outside the building
# perimeter. Both actual travel points are also checked above.
lanes=[(89,-99,104,-99),(-12,-96,20,-96),(-14,-101.4,0,-101.4),
       (-211.45,-86,-211.45,-66),(-262,-81,-244,-81),(-150,150.6,-150,158),
       (-149.54,114.9,-149.54,108),(-271.9,-6.25,-281,-6.25),
       (-244.53,-15.12,-237.7,-15.12),(-110.84,21.84,-118,21.84),
       (-111.04,49.1,-118.5,49.1),(390.4,-117,390.4,-88),
       (-58.1,39,-58.1,57),(360.72,-122,360.72,-112),(-333.3,-25,-333.3,-31)]
for x,z,X,Z in lanes:
    assert walk(np.linspace(x,X,181),np.linspace(z,Z,181)).all(),(x,z,X,Z)
print(f'PASS V53 {len(rows)} grouped studies in {len(seen)} compiled batches, '
      f'{len(registry)*2} door points, {len(SOLIDS)} solids and {len(lanes)*181} path samples')
