"""Exercise the actual two client payloads, not only the source manifest."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile
import json
import struct
import numpy as np

base=Path('build/native')
pack=base/'public'
d=json.loads((pack/'campus.json').read_text())
source=json.loads(Path('shared/campus/field44/survey.json').read_text())
r=d['field44']
assert r['sourceHash']==source['sourceHash']==json.loads(Path('shared/campus/shore.json').read_text())['sourceHash']
assert len(r['zones'])==10 and sum(v[1] for v in r['zones'].values())==60
assert r['removedFromApproach']==[[73.231,-5.854],[126.571,17.905],[126.091,21.307],[237.152,153.638]]
assert len(r['restoredTrees'])+len(r['removedFromApproach'])==12
assert r['duplicateSupportsRemoved']==94
flat=d['iris']['campus']
trees={(x,z) for i in range(7) for x,_,z,*_ in flat['canopy'+str(i)]}
braced=[(x,z) for kind in ('fwFineTree','fwLime') for x,_,z,*_ in flat[kind]]
assert len(set(braced))==len(braced) and set(braced)<=trees
assert set(map(tuple,r['restoredTrees']))<=trees
assert not trees.intersection(map(tuple,r['removedFromApproach']))
assert len(d['lookouts'])==20 and all(v['eye']!=v['pair']['eye'] for v in d['lookouts'])

# Test the published height table, both gates, supports, centre line and
# both long fences. Oblique court axes are read independently of the baker.
q=d['scenes']['campus']
bits=(pack/'campus.stand').read_bytes()
assert sha256(bits).hexdigest()==q['sha256']
mask=np.unpackbits(np.frombuffer(bits,np.uint8),bitorder='little')[:q['h']*q['w']].reshape(q['h'],q['w'])
u,v,e,b=d['anchor']
def point(a,c):
    return -276.045+.9845*a+.2018*c,128.975-.174*a+.9794*c
def open_at(a,c):
    x,z=point(a,c)
    return bool(mask[round(v+(z-b)*d['meterScale']),round(u+(x-e)*d['meterScale'])])
assert all(open_at(0,j*.125) for j in range(-168,169))
for sign in (-1,1):
    for j in range(-16,17):assert not open_at(13.78*sign,j)
    for j in (-11,-7,4,9):assert not open_at(j,18.53*sign)
    for side in (-1,1):assert not open_at(7.1*sign,16.53*side)
for x,y,z,w,h,l in q['boxes'].get('ad684b',[]):
    assert not(abs(x+276)<14 and abs(z-129)<16)
height={i+n:mm for i,count,mm in d['cast']['ground'] for n in range(count)}
for j in (-16,-7,0,9,16):
    x,z=point(0,j)
    assert height[round(x*4)*8192+round(z*4)]==(130 if abs(j)<14 else 124)

raw=(pack/'iris.bin').read_bytes()
n=struct.unpack_from('<I',raw,12)[0]
g=json.loads(raw[20:20+n])
parts={m['name']:m['primitives'][0] for m in g['meshes']}
for zone,(key,count,total) in r['zones'].items():
    data=source['zones'][zone]
    assert len(data['parts'])==count and len(flat[key])==1
    assert data['sha256']==sha256(Path('shared/campus/field44/'+zone+'.bin').read_bytes()).hexdigest()
    triangles=g['accessors'][parts[key]['indices']]['count']//3
    if zone=='sport':
        # The cut mesh has 499 fewer triangles than the closed original.
        # Procedural truss rods are in the same batch after mesh.shade().
        assert total==data['triangles']-499
        assert triangles>data['triangles']+5000
    elif zone=='basin':
        # Basin, coping, water and drain. Omit the raised paving and light row.
        assert triangles==total==6354
        assert data['triangles']-total==3*12+6000+1920+5500+4*408
    else:
        assert triangles==total==data['triangles']
    assert 0<g['accessors'][parts[key]['attributes']['POSITION']]['count']<65536
for key in ('fw44Tennis0','fw44Tennis1','fw44Sport','fw44Shrubs','fwLime','fwFineTree'):
    assert key in parts and 'far'+key in parts
    assert g['accessors'][parts['far'+key]['indices']]['count']<g['accessors'][parts[key]['indices']]['count']
for path,prefix in [('DKU-Web-26.zip','native/'),('DKU-Godot-26-project.zip','')]:
    with ZipFile(base/'release'/path) as z:
        assert z.read(prefix+'pack/campus.json')==(pack/'campus.json').read_bytes()
        assert z.read(prefix+'pack/iris.bin'+('' if prefix else '.bytes'))==raw
        assert z.read(prefix+'pack/campus.stand')==bits
print('PASS exterior meshes in Web and Godot, 40 angles, court gates, foot heights, 8 retained crowns and 4 cleared approaches and',len(braced),'unique braces')
