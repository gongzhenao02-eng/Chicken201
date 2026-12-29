"""V82 post-build checks. Run after build.py and package.py from the root."""
from collections import defaultdict
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile
import json
import sys
import numpy as np
from portal51_check import data,layout,mesh,root,verts
sys.path.insert(0,'tools/cast')
from bloom import Sculpture
from survey82 import bake
from ring49 import Drive

rows=json.loads(Path('docs/model-calibration/details-82.json').read_text())
recipe,batches=bake(Sculpture)
assert rows==recipe
older=json.loads(Path('docs/model-calibration/details-81.json').read_text())
for field in ('name','target'):
    assert not set(str(row[field]) for row in rows).intersection(str(row[field]) for row in older)

assert len({q['name'] for q in rows})==len({tuple(q['target']) for q in rows})==len(rows)==200
assert len({q['area'] for q in rows})==9
assert len([q for q in rows if q['area']=='校园环路'])==26
assert set(k for k in layout if k.startswith('fw82'))==set(batches)
loop={q['name'].split()[0] for q in rows+older if q['area']=='校园环路'}
assert loop=={f'R{i:02d}' for i in range(1,44)}
bycell=defaultdict(list)
for i,q in enumerate(rows,1):
    assert q['id']=='D%03d'%i and q['refs'] and q['estimate']
    assert q['triangles']>0 and q['vertices']>=8
    assert all(s.lstrip('O').isdigit() for s in q['refs'])
    assert np.linalg.norm(np.subtract(q['target'],q['camera']))>1
    bycell[q['mesh']].append(q)

for key,(obj,x,z,profile) in batches.items():
    assert data['relief36'][key]==profile
    p=mesh(key)
    v,c,f=obj.shade()
    assert 0<len(p)==len(v)==len(c)<65536
    assert f.min()>=0 and f.max()<len(p) and np.isfinite(c).all()
    assert np.max(abs(p-(v+[x,0,z])))<.001
    # The index ranges must be disjoint. The camera inspector and GLB
    # exporter select a single station from a packed draw using this rule.
    j,k=0,0
    for q in bycell[key]:
        assert j==q['first']
        n=q['vertices']
        ids=f[k:k+q['triangles']]
        assert ids.min()>=j and ids.max()<j+n
        points=p[j:j+n]
        assert np.max(abs(np.r_[points.min(0),points.max(0)]-q['bounds']))<.001
        k+=len(ids)
        j+=n
    assert k==len(f) and j==len(p)

# The D084 stop originally passed through the lower part of the tyres.
# Check the transformed scooter geometry, including rotated and scaled bays.
left,_,rear,right,top,_=rows[83]['bounds']
assert rows[83]['id']=='D084'
tested=0
for name,poses in layout.items():
    if not name.startswith('fwScoot'):continue
    for x,y,z,k,yaw in poses:
        if not (left<x<right and rear-2<z<rear):continue
        c,s=np.cos(yaw),np.sin(yaw)
        points=verts(name)*k @ np.array([[c,0,-s],[0,1,0],[s,0,c]])+[x,y,z]
        assert np.max(points[points[:,1]<=top,2])<rear
        tested+=1
assert tested>=5
# Short shoots emerge through both original hedge crowns, without replacing them.
for n,h in [(117,.754),(123,.498)]:
    assert h+.05<rows[n-1]['bounds'][4]<h+.15

bits=(root/'public/campus.stand').read_bytes()
assert sha256(bits).hexdigest()=='84a036cb85c8e9b0ccc7f14bb296d298d2450382602a17a785b4fba4862dd0f5'
w=data['scenes']['campus']['w']
mask=np.unpackbits(np.frombuffer(bits,np.uint8),bitorder='little').reshape(-1,w)
u,v,e,b=data['anchor']
r=Drive()
scale=data['meterScale']
t=np.arange(0.,r.length,.1)
x,z,dx,dz=np.array([r.frame(s) for s in t]).T
assert np.allclose(r.frame(0),r.frame(r.length))
for lane in (-1.2,0,1.2):
    col=np.rint(u+(x-dz*lane-e)*scale).astype(int)
    row=np.rint(v+(z+dx*lane-b)*scale).astype(int)
    assert mask[row,col].all(),(lane,t[~mask[row,col].astype(bool)][:5])

files=['iris.bin','campus.stand','campus.json','shore.bin','landmarks.bin']
for name,prefix in [('Web','native/pack/'),('Godot','pack/')]:
    suffix='-project' if name=='Godot' else ''
    with ZipFile(root/'release'/f'DKU-{name}-26{suffix}.zip') as archive:
        for item in files:
            extra='.bytes' if name=='Godot' and item.endswith('.bin') else ''
            assert archive.read(prefix+item+extra)==(Path('dku-online/native/pack')/item).read_bytes()
print('PASS V82',len(rows),'stations,',len(batches),'batches,',
      sum(q['triangles'] for q in rows),'triangles,',len(t)*3,'walk samples, both packages')
