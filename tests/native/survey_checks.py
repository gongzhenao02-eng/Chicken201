"""Check compiled V37 geometry, collision footprints and elevation samples."""
import gzip
import hashlib
import json
from math import hypot
from pathlib import Path
import struct
import sys
import numpy as np

sys.path.insert(0,'tools/native')
import survey37 as survey

root=Path('build/native')
pack=root/'public'
raw=(pack/'campus.json').read_bytes()
d=json.loads(raw)
for folder in (root/'app/pack',Path('dku-online/native/pack')):
    assert json.loads((folder/'campus.json').read_bytes())['survey37']==d['survey37']
bits=(pack/'campus.stand').read_bytes()
assert bits==(survey.GEOMETRY/'campus.stand').read_bytes()
assert hashlib.sha256(bits).hexdigest()==d['assets']['campus.stand']['sha256']
m=survey.walkgrid(d)
u,v,e,b=d['anchor']
k=d['meterScale']
def clear(x,z):
    return bool(m[round(v+(z-b)*k),round(u+(x-e)*k)])
info=d['survey37']
assert len(survey.SITES)==len(info['sites'])==52
assert len(d['footways'])==78 and len(d['targets'])==360
assert len(set(key for key,_ in info['sites']))==52
for slug,x,z,*_ in survey.SITES:
    pt=d['targets']['path:'+slug]
    assert m[pt['y'],pt['x']],slug
    assert hypot((pt['x']-u)/k+e-x,(pt['y']-v)/k+b-z)<3.,slug
assert info['sourceLines']==len({t[0] for t in info['segments']})==43
assert 4600<info['lengthM']<5100
count=0
for name,x,z,a,c,w in info['segments']:
    length=hypot(a-x,c-z)
    for t in np.arange(.12,length-.10,.22):
        assert clear(x+(a-x)*t/length,z+(c-z)*t/length),(name,t)
        count+=1
for x,z,_,_ in survey.solids():
    assert not clear(x,z),(x,z)
ground={i+t:mm for i,n,mm in d['cast']['ground'] for t in range(n)}
def mm(x,z):
    return ground.get(round(x*4)*8192+round(z*4),4)
for z in survey.AISLES+survey.ENDS:
    for x in np.arange(366.27,376.,.09):
        assert clear(x,z),(x,z)
    assert mm(366.5,z)>1600 and mm(375.9,z)>5480
    profile=[mm(q*.25,z) for q in range(1465,1505)]
    assert all(0<=delta<=275 for delta in np.diff(profile))
for x,z,angle in survey.STEP_CENTRES:
    for t in np.arange(-2.5,2.5,.08):
        assert clear(x-.76,z+t) and clear(x+.76,z+t)
    assert not clear(x,z)
for z in range(636,668):assert clear(-237,z/4)
assert mm(-237,159.)<120 and mm(-237,165.)>1100
assert all(clear(x,-142.5) for x in range(359,382))
for z in (-187.5,-170.5,-153.5,-126.5,-109.5,-92.5):
    assert not any(clear(x,z) for x in range(366,377))
def model(name):
    blob=(pack/name).read_bytes()
    if blob[:2]==b'\x1f\x8b':blob=gzip.decompress(blob)
    kind,ver,size,n=struct.unpack_from('<4sIII',blob)
    assert kind==b'glTF' and ver==2 and size==len(blob)
    return json.loads(blob[20:20+n])
shore=model('shore.bin')
dome,=[n for n in shore['nodes'] if n['name']=='Observatory']
assert dome['translation'][1]>=1.1
iris=model('iris.bin')
spec={mesh['name']:mesh['primitives'][0] for mesh in iris['meshes']}
layout=d['iris']['campus']
for name in d['relief36']:
    assert name in spec and name.removeprefix('far') in layout,name
    assert 0<iris['accessors'][spec[name]['attributes']['POSITION']]['count']<65536
for prefix,expected in [('fwScreen',6),('fwScoot',77),('fwShelter',7),('fwCycleRoof',11),('fwFineReveal',2536),
                        ('fwFluted',4),('fwCrownSteps',1),('fwRedEntry',7),('fwStandStair',2)]:
    assert sum(len(v) for key,v in layout.items() if key.startswith(prefix))==expected,prefix
print('PASS 52 survey anchors, 6 stepped aisles, 2 side flights, terrace, dome,',count,'path samples and',len(d['relief36']),'mesh slots')
