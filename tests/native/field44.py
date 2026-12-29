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
assert set(map(tuple,r['removedFromApproach']))=={
    (73.231,-5.854),(126.571,17.905),(126.091,21.307),(237.152,153.638),(232.18,144.613),
    (238.939,144.483),(81.146,-5.724),(56.263,-5.454),(108.962,-5.698),
    (51.153,-5.892),(101.331,-5.817)}
assert r['restoredTrees']==[[41.738,19.03]]
assert len(r['restoredTrees'])+len(r['removedFromApproach'])==12
assert r['duplicateSupportsRemoved']==94
flat=d['iris']['campus']
trees={(x,z) for i in range(7) for x,_,z,*_ in flat['canopy'+str(i)]}
braced=[(x,z) for kind in ('fwFineTree','fwLime') for x,_,z,*_ in flat[kind]]
assert len(set(braced))==len(braced) and set(braced)<=trees
assert set(map(tuple,r['restoredTrees']))<=trees
assert not trees.intersection(map(tuple,r['removedFromApproach']))
assert len(d['lookouts'])==20 and all(v['eye']!=v['pair']['eye'] for v in d['lookouts'])

# Test the published height table, both gates, six nets, centre line and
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
    # Portable net assemblies and their feet are solid. Both paths
    # behind the baselines are clear where the four goals used to be.
    for side in (-1,1):assert open_at(7.1*sign,16.53*side)
    for net in (-10.492,0.,10.492):
        for j in range(-26,27):assert not open_at(6.916*sign,net+j*.125)
        for j in (-1,1):assert open_at(6.916*sign,net+j*4.52)
    assert all(open_at(18.525*sign,j*.125) for j in range(-171,172))
    assert all(open_at(j*.125,21.52*sign) for j in range(-190,155))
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
        # Six open-air courts. Count the actual triangles from the
        # element buffer, then inspect the referenced positions in both
        # variants. Do not count discarded vertices as remaining fixtures.
        assert total==7550 and triangles==10946
        assert {'fw69CourtMeshU','fw69CourtMeshV'}<=parts.keys()
        for axis,panels in (('U',4),('V',2)):
            frame=parts['fw69CourtMesh'+axis]
            assert g['accessors'][frame['indices']]['count']==panels*6
        for variant in (key,'far'+key):
            def values(k,dim):
                a=g['accessors'][k]
                view=g['bufferViews'][a['bufferView']]
                off=28+n+view.get('byteOffset',0)+a.get('byteOffset',0)
                f={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
                return np.frombuffer(raw,f,a['count']*dim,off).reshape(-1,dim)
            p=values(parts[variant]['attributes']['POSITION'],3)
            pts=p[np.unique(values(parts[variant]['indices'],1))]
            x,y,z=pts.T
            a,b=(.9794*x-.2018*z)/.9996,(.174*x+.9845*z)/.9996
            assert 8.80<y.max()<8.85
            assert y[(abs(a)<12.38)&(abs(b)<17.84)].max()<1.124
            for i in (-6.916,6.916):
                for j in (-10.492,0.,10.492):
                    band=y[(abs(a-i)<.156)&(abs(b-j)<.316)]
                    assert len(band)>3 and .974<band.max()<1.022
    elif zone=='jet':
        # New mitred apron at the relocated basin. The four-sided border
        # leaves the original carriageway and both pedestrian lanes clear.
        assert triangles==total==880
        x,h,z,scale,yaw=flat[key][0]
        assert [x,h,z,scale,yaw]==[371.594,0,6.119,1,0]
        bounds=g['accessors'][parts[key]['attributes']['POSITION']]
        assert np.allclose(bounds['max'],[5.326,.026,5.453],atol=.008)
        assert np.allclose(bounds['min'],[-5.326,.016,-5.453],atol=.008)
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
print('PASS exterior meshes in Web and Godot, 40 angles, court gates, foot heights, one retained crown and 11 cleared approaches and',len(braced),'unique braces')
