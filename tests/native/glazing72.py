"""Check the packed IB depth order, library schedule and shipping shaders.
Run after tools/native/build.py and tools/native/package.py.
"""
import csv
from pathlib import Path
import zipfile
import numpy as np
from portal51_check import mesh, root

# Local depth increases toward the plaza. A coincident sheet, a reversed
# reveal or a beam in front of a lite can pass the ordinary count checks.
for tag,z,direction,base in [('North',116.246,-1,.575),('South',149.384,1,.68)]:
    def local(key):
        xyz=mesh(key+tag)
        return np.column_stack((xyz[:,0]+149.177,xyz[:,1],(xyz[:,2]-z)*direction))

    sheet=local('fw67GuardAtrium')
    solid=local('fw66Atrium')
    assert len(sheet)==4 and np.allclose(sheet[:,2],.451,atol=.0004)
    assert np.allclose(abs(sheet[:,0]),7.978,atol=.0004)
    assert np.allclose(sorted(sheet[:,1]),[base+3.552]*2+[15.79]*2,atol=.0004)
    def section(d):
        return solid[abs(solid[:,2]-d)<.0004]
    rear=section(-.0245)
    for low,high,width in [(5.635,8.295,15.956*.691),(9.935,12.205,15.956*.773),
                          (13.62,15.66,15.956*.832)]:
        for y in (low,high):
            for x in (-width*.5,width*.5):
                assert ((abs(rear[:,0]-x)<.0004)&(abs(rear[:,1]-y)<.0004)).any(),(tag,x,y)
    # The five high ribs sit behind the seal and its outer metal cover.
    ribs=section(.2845)
    # Door jambs share this depth below 4.3 m. A box emits a vertex
    # for each adjoining face, so count distinct high corners.
    ribs=np.unique(ribs[ribs[:,1]>13.4],axis=0)
    assert len(ribs)==20 and np.isclose(ribs[:,1].min(),13.49)
    assert np.isclose(ribs[:,1].max(),15.79)
    for depth,width in [(.435,.093),(.5805,.046)]:
        edge=section(depth)
        for mid in np.linspace(-7.978,7.978,11):
            for sign in (-1,1):
                assert (abs(edge[:,0]-mid-sign*width/2)<.0004).any(),(depth,mid,tag)
    print('PASS IB',tag,'one clear sheet, three recessed lights, five ribs, eleven shoulders and caps')

with (root/'facades46.csv').open(encoding='utf-8-sig') as file:
    rows=list(csv.DictReader(file))
for name,count in [('Upper | individually glazed curtain wall',1064),('Podium | tall glazing',482)]:
    panes=[r for r in rows if r['node']=='LIB | '+name]
    assert len(panes)==count
    if name.startswith('Upper'):
        assert min(float(r['bottom']) for r in panes)>9.532
        assert max(float(r['top']) for r in panes)<17.78
    else:
        assert max(float(r['top']) for r in panes)<8.87
print('PASS Library 1064 upper lights, 482 podium lights, disjoint vertical ranges')
with zipfile.ZipFile(root/'release/DKU-Web-26.zip') as archive:
    for module,filename in [('surface','elements'),('surface','surface'),('shore','glass')]:
        assert Path('shared/campus',filename+'.glsl').read_bytes() in archive.read('native/'+module+'.mjs')
    for k in ('surface','iris','shore'):
        key='native/'+k+'.mjs'
        assert archive.read(key)==(Path('dku-online')/key).read_bytes()
    assert 'V72' in archive.read('Start-DKU.txt').decode()
print('PASS V72 shipping shaders match generated client and shared sources')
