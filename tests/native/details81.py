"""V81 post-build checks. Run after build.py and package.py from the root."""
from collections import defaultdict
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile
import json
import sys
import numpy as np
from portal51_check import data,layout,mesh,root
sys.path.insert(0,'tools/cast')
from bloom import Sculpture
from survey81 import bake
from ring49 import Drive

rows=json.loads(Path('docs/model-calibration/details-81.json').read_text())
recipe,batches=bake(Sculpture)
assert rows==recipe
assert len({q['name'] for q in rows})==len({tuple(q['target']) for q in rows})==len(rows)==200
assert len({q['area'] for q in rows})==9
assert len([q for q in rows if q['area']=='校园环路'])==27
assert set(k for k in layout if k.startswith('fw81'))==set(batches)
bycell=defaultdict(list)
for i,q in enumerate(rows,1):
    assert q['id']=='S%03d'%i and q['refs'] and q['estimate']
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

# No raised diagonal or rectangular bars in the middle of the fountain.
pool=data['sportsPool']
b=mesh('fw68Basin')
assert not np.any((np.abs(b[:,0]-pool['x'])<4.24)&(np.abs(b[:,2]-pool['z'])<4.39)&(b[:,1]>.19))
q=next(q for q in rows if '喷嘴' in q['name'])
v=mesh(q['mesh'])[q['first']:q['first']+q['vertices']]
for j in range(2):
    for i in range(5):
        x=pool['x']+pool['sx']*(369.53+1.2*i-371.95)
        z=pool['z']+pool['sz']*(-.98+1.3*j+.32)
        assert np.count_nonzero(np.abs(np.hypot(v[:,0]-x,v[:,2]-z)-.129)<.023)>36

# The oversliding mat, buried bridge lighting and old observatory profile
# are easy to reintroduce by moving a group back to a façade datum.
def station_vertices(index):
    item=rows[index-1]
    p=mesh(item['mesh'])
    return p[item['first']:item['first']+item['vertices']]

east=station_vertices(27)
assert east[:,1].max()>.259 and east[:,0].min()>=380.69 and east[:,0].max()<381.1
frame=station_vertices(55)
assert frame[:,2].min()>-70.90 and frame[:,2].max()<-69.71
under=station_vertices(71)
# The top of the housing overlaps the 3.9225 m soffit by 1 cm.
assert 3.9225<under[:,1].max()<3.934 and (under[:,1]<3.9225).mean()>.65
from landmarks.dome_grade import CENTER, LANE, lawn_height
plants=station_vertices(168)
offset=plants[:,0]-CENTER[0]
assert np.min(np.abs(offset))>LANE and offset.min()<0<offset.max()
radii=np.hypot(offset,plants[:,2]-CENTER[2])
delta=plants[:,1]-np.array([lawn_height(r) for r in radii])
assert delta.min()>-.05 and delta.max()<.18
assert (np.abs(delta)<.01).sum()>900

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
print('PASS V81',len(rows),'stations,',len(batches),'batches,',
      sum(q['triangles'] for q in rows),'triangles,',len(t)*3,'walk samples, both packages')
