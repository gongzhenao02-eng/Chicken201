"""Independent checks on the published runtime mesh, address streams and axes."""
import csv
import gzip
import json
from pathlib import Path
import struct
import numpy as np

pack=Path('build/native/public')
d=json.loads((pack/'campus.json').read_text())
stats=d['facades46']
# One bank of recessed glazing was retired behind the sports hall doors.
assert stats['parts']==234 and len(stats['groups'])==26
with (pack.parent/'app/campus.bin').open('rb') as source:
    size,=struct.unpack_from('<I',source.read(20),12)
    scene=json.loads(source.read(size))
    old,=[p for p in scene['nodes'] if p.get('name')=='SC | Main entry | recessed door glazing']
    assert 'mesh' not in old
records=list(csv.DictReader((pack.parent/'facades46.csv').open(encoding='utf-8-sig')))
assert len(records)==sum(stats['faces'].values())
assert sum(stats['groups'].values())==len(records)-stats['faces']['return']
for m,k,tex,*_ in d['finishes']:
    if m=='Ib Limestone Slots':assert k==4 and tex==0
    if m in ['OC | curtain amber','OC | curtain white']:assert k==0
    if m.endswith('bay panel seam'):assert k==5
for r in records:
    kind=r['style']
    if kind=='return':continue
    assert min(float(r['width']),float(r['height']))>=.0849
    assert abs(float(r['bottom'])+float(r['height'])-float(r['top']))<.00021
    assert abs(float(r['axis_x'])**2+float(r['axis_z'])**2-1)<.0002
    if 'spandrel' in r['material'] or 'backpan' in r['material']:
        assert kind=='spandrel'
    if kind=='entry':
        assert float(r['height'])>1.59 and float(r['bottom'])<.81
# Confirm the pre-existing IBTrim openings against the 73 Blender boxes.
raw=gzip.decompress((pack/'shore.bin').read_bytes())
length,=struct.unpack_from('<I',raw,12)
g=json.loads(raw[20:20+length])
o,=[o for o in g['nodes'] if o.get('name')=='IBTrim']
part,=g['meshes'][o['mesh']]['primitives']

def attribute(name,typecode):
    a=g['accessors'][part['attributes'][name]]
    view=g['bufferViews'][a['bufferView']]
    step=np.dtype(typecode).itemsize
    return np.ndarray((a['count'],3),typecode,raw,
        28+length+view.get('byteOffset',0)+a.get('byteOffset',0),
        (view.get('byteStride',step*(4 if a['type']=='VEC4' else 3)),step))

v=attribute('POSITION','<f4')
rgb=attribute('COLOR_0','u1')
glass=v[np.all(rgb==[22,46,67],axis=1)]
slots=json.loads(Path('shared/doors/ib-slots46.json').read_text())['slots']
assert len(slots)==73
for row in slots:
    p=np.array(row[:3])
    half=np.array(row[3:])*.5
    q=glass[(np.abs(glass-p)<=half+.0003).all(axis=1)]
    assert len(q)>0,row
    assert np.max(abs(q.min(0)-p+half))<.0003 and np.max(abs(q.max(0)-p-half))<.0003
# Active approaches must reach an actual entry group. Check offsets separately
# from the 72-link travel suite, which exercises routing rather than placement.
doors={a['no']:a for a in d['doors']}
assert not any(doors[i]['active'] for i in (2,3,7,8,16,55))
assert abs(doors[6]['localAnchor'][2]+20.9)<.01 and doors[6]['newError']<.55
assert abs(doors[9]['localAnchor'][0]+149.547)<.001
assert abs(doors[10]['localAnchor'][0]+148.2)<.001
assert abs(doors[12]['localAnchor'][0]+11.69)<.001 and abs(doors[12]['localAnchor'][2]-152.082)<.001
assert len(d['exteriorPortals46'])==20
assert len(d['infill46'])>300
for i in (6,9,10,12,15,50,53,66):
    x,_,z=doors[i]['localAnchor']
    assert all((x-u)**2+(z-v)**2>3.05**2 for u,_,v,*_ in d['iris']['campus']['planter'])
assert 'reflect46.png' not in d['assets']
assert d['assets']['relief57.png']['pixels']==[2560,1920]
assert d['shore']['finish41']['IBTrim']==44
print('PASS 26 facade groups, 73 Blender slots, 20 residential portals,',len(d['infill46']),'supplementary lights and 8 planter checks')
