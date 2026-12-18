"""Run after build. Test the exported meshes and player collision raster."""
from portal51_check import data, layout, mesh, check_pulls, registry, root
import numpy as np

survey = data['alignment52']
fronts = survey['fronts']
assert len(data['doors']) == 72 and len(registry) == 66
refs = [r for f in fronts.values() for r in f['refs']]
assert len(refs) == 11 and set(refs) == {3838, 3867, 3868, 3967, 3968, 3970, 3971, 4091, 4092, 5047, 5054}
assert {k: (f['manual'], f['cabinet']) for k,f in fronts.items()} == {
    'End': (2,1), 'C': (2,0), 'Graduate': (2,0), 'Single': (1,0),
    'Return': (2,0), 'Stairs': (0,0), 'Shadow': (1,0)}
assert {k for k,f in fronts.items() if f['partial']} == {'Stairs','Shadow'}
assert len({tuple(f['axis']) for f in fronts.values()}) == 7
groups = [k for k in layout if k.startswith('fw52')]
assert len(groups) == 21
for name in groups:
    v = mesh(name)
    assert len(v) and np.ptp(v,axis=0).max() < (51 if name=='fw52Lawn' else 40), name
# No reused identifier for the planted bed and service wall, no world-space
# closer arms accidentally transformed by a second local frame.
assert mesh('fw52End')[:,1].max() > 18 and mesh('fw52EndBed')[:,1].max() < 1
p = mesh('fw52Return')
assert (p.min(axis=0) > [-64.15,-.01,120.74]).all()
assert (p.max(axis=0) < [-62.47,4.12,123.65]).all()
check_pulls('fw52C',(229.78,-153.74),(0,1),'pair',2.175,.108,2.921,.421)
check_pulls('fw52Graduate',(13.61,-85.33),(0,-1),'dorm',2.12,.233,2.927,.397)
for key in ('fwBorder0','fw43Slot','fw43Root0'):
    assert not any(23.4 < x < 25.4 and -89.4 < z < -86 for x,_,z,*_ in layout[key])
assert not any(-297<x<-275 and -82<z<-76 for x,_,z,*_ in layout['v40Wetland'])
assert len(layout['fwCloud']) == 1 and layout['fwCloud'][0][::2][:2] == survey['stones']
assert np.allclose(mesh('fw52StillWater')[:,1],.433,atol=.002)
u,v,e,b = data['anchor']
k = data['meterScale']
w = data['scenes']['campus']['w']
mask = np.unpackbits(np.fromfile(root/'public/campus.stand',dtype=np.uint8),bitorder='little')
def walk(x,z):
    return mask[round((x-e)*k+u)+w*round((z-b)*k+v)]

for x,z in survey['standpoints']:
    assert walk(x,z)
for x,z in [survey['stones'],survey['bench'],survey['notice'],survey['basin'],
            (-61.9,123.3),(-57.8,121.4),(19.5,-87.6),(-156.0,-54.1),(-155.78,-26.)]:
    assert not walk(x,z),(x,z)
lanes = [
    (-60.15,117,-60.15,149),(-60.15,122,-61.97,122),(-291.84,-67,-291.84,-53),
    (-156.634,-26.5,-156.634,-21),(-157.58,-55.92,-157.58,-52.2),
    (13.61,-87.29,13.61,-95),(24.428,-86.8,24.428,-95),
    (229.78,-152.3,229.78,-145),(129.64,-174.1,129.64,-180),(-5,-96,27,-96)]
for x,z,a,c in lanes:
    for i,j in zip(np.linspace(x,a,161),np.linspace(z,c,161)):
        assert walk(i,j),(i,j)
print('PASS V52 7 elevations, 11 references, 21 model groups, 1610 approach samples, 2 player stations')
