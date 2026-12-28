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
assert len(d['footways'])==78 and len(d['targets'])==462
assert len(set(key for key,_ in info['sites']))==52
for slug,x,z,*_ in survey.SITES:
    pt=d['targets']['path:'+slug]
    assert m[pt['y'],pt['x']],slug
    assert hypot((pt['x']-u)/k+e-x,(pt['y']-v)/k+b-z)<3.,slug
assert info['sourceLines']==len({t[0] for t in info['segments']})==44
east=[seg for seg in info['segments'] if seg[0]=='sports-east']
assert len(east)==3 and all(seg[5]==1.402 for seg in east)
assert all(seg[1:3]==prev[3:5] for prev,seg in zip(east,east[1:]))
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
    assert abs(angle+np.pi/2)<.001
    for t in np.arange(-2.5,2.5,.08):
        assert clear(x+t,z-.76) and clear(x+t,z+.76),(x+t,z)
    for side in (-.76,.76):
        levels=[mm(x-t,z+side) for t in np.arange(-2.5,2.51,.25)]
        assert max(levels)==2040 and min(levels)<90
        assert all(0<=rise<=171 for rise in np.diff(levels)),levels
    assert not clear(x,z)
# Neither the tier aisles nor the main walk can fall off the cast
# front into the field. The two end landings meet the 2040 mm deck.
for side in (-1,1):
    for r in np.arange(10.,57.53,.087):
        z=-140+side*r
        assert clear(365.138,z) and mm(365.138,z)==2040,(z,mm(365.138,z))
    for r in np.arange(11.,55.9,.331):
        assert not clear(363.995,-140+side*r),r
    for r in np.arange(4.58,10.633,.12):
        assert clear(364.992,-140+side*r),r
from terrace69 import RAMP_A,RAMP_B
pts=([(x,RAMP_A) for x in np.arange(365.,376.42,.125)]+
     [(376.23,z) for z in np.arange(RAMP_A,RAMP_B,.08)]+
     [(x,RAMP_B) for x in np.arange(376.33,363.6,-.125)])
for x,z in pts:assert clear(x,z),(x,z,'switchback')
samples=[mm(x,z) for x,z in pts]
assert samples[0]==2040 and samples[-1]<80 and max(abs(np.diff(samples)))<51
from terrace69 import NORTH_GATE,NORTH_THRESHOLD,north_level
for x in (371.731,373.06,375.804):
    for z in np.arange(-205.1,-202.01,.25):
        assert clear(x,z) and mm(x,z)==round(north_level(round(z*4)*.25)*1000),(x,z)
    assert not clear(x,NORTH_GATE),(x,NORTH_GATE)
for z in range(636,668):assert clear(-237,z/4)
assert mm(-237,159.)<120 and mm(-237,165.)>1100
assert all(clear(x,-142.5) for x in range(359,382))
for z in (-187.5,-170.5,-153.5,-126.5,-109.5,-92.5):
    assert clear(366.,z) and mm(366.,z)==2040
    assert not any(clear(x,z) for x in np.arange(366.913,377.,.104)),z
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
assert np.allclose(layout['fwStandStair'],
                   [[x,0,z,1,a] for x,z,a in survey.STEP_CENTRES],atol=.00051)
for key in ('fw69Switchback','fw69Landing'):
    x,_,z,*_=layout[key][0]
    tr=iris['accessors'][spec[key]['attributes']['POSITION']]
    assert tr['max'][0]+x<379. and tr['min'][0]+x>363.
    assert tr['max'][2]+z< -76. and tr['min'][2]+z> -200.

from concourse69 import AXIS,HALF,MOUTH,SILL,WALK
for x in np.arange(MOUTH+.4,SILL,.171):
    for z in (WALK,WALK+.624):assert clear(x,z),(x,z,'north footway')
    for z in (AXIS,AXIS-3.51,AXIS+3.51):assert not clear(x,z),(x,z,'ramp')
for x,_,z,*_ in layout['fwCycleRoof']:
    assert x+3.<MOUTH or x-3.>SILL or abs(z-AXIS)>HALF+1.724
for model,rows in layout.items():
    if model.startswith('fwScoot'):
        assert not any(MOUTH-1.<x<SILL+1. and abs(z-AXIS)<HALF+1.14 for x,_,z,*_ in rows)
# In 3718 four former slots are open. The unroofed 3722 recess
# contains three scooters, not the seven placed along the tennis fence.
from concourse69 import WALL_BIKES,CLEAR_SLOTS
parked=[(k,x,z) for k,rows in layout.items() if k.startswith('fwScoot') for x,_,z,*_ in rows]
assert sorted((k,x,z) for k,x,z in parked if 249<x<257 and -51<z<-48)==sorted(
    ('fwScoot'+str(idx),x,z) for x,z,idx,_,_ in WALL_BIKES)
assert not any((257.<x<266. or CLEAR_SLOTS[0]<x<CLEAR_SLOTS[1]) and -61<z<-58 for k,x,z in parked)
assert all(not clear(x,z) for x,z,*_ in WALL_BIKES)
for name in d['relief36']:
    assert name in spec and name.removeprefix('far') in layout,name
    assert 0<iris['accessors'][spec[name]['attributes']['POSITION']]['count']<65536
# 3733–47. The 22 eastern B stacks and the 18 eastern C stacks
# now have their own frames, including two lower projecting ends.
# Four-high stacks removed in colleges69.end_panes: A east of JOINT
# (12), south (2), west (2), north (4), plus E (3). north69.core_mask
# removes D (4+15) and H (3). The east return of A has its own windows.
assert not any(241.024<x<252.99 and -94.48<z< -71.18
               for key,rows in layout.items() if key.startswith('fwFineReveal')
               for x,_,z,*_ in rows), '15A east return still has legacy reveals'
for prefix,expected in [('fwScreen',6),('fwScoot',87-3+5+6+25-7-4+3),('fwShelter',7),('fwCycleRoof',6),('fwFineReveal',2536-4*(12+2+2+4+3+4+15+3)-3*(22+18)),
                        ('fwFluted',4),('fwCrownSteps',1),('fwRedEntry',6),('fw69StairEnd',2),('fwStandStair',2)]:
    assert sum(len(v) for key,v in layout.items() if key.startswith(prefix))==expected,prefix
print('PASS 52 survey anchors, 6 stepped aisles, 2 side flights, terrace, dome,',count,'path samples and',len(d['relief36']),'mesh slots')
