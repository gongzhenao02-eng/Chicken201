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
    rear=section(-8.10)
    for low,high,width in [(6.39,8.32,11.08),(10.17,12.19,12.10),(13.91,15.88,13.38)]:
        for y in (low,high):
            for x in (-width*.5,width*.5):
                assert ((abs(rear[:,0]-x)<.0004)&(abs(rear[:,1]-y)<.0004)).any(),(tag,x,y)
    # All five roof beams reach the far end of the opening, running
    # perpendicular to the outer glass. The two galleries step back.
    ends=[]
    for depth in (.215,-8.135):
        ribs=section(depth)
        ribs=np.unique(ribs[(ribs[:,1]>15.41)&(ribs[:,1]<15.84),:2],axis=0)
        assert len(ribs)==40 and np.isclose(ribs[:,1].min(),15.4185)
        assert np.isclose(ribs[:,1].max(),15.835)
        ends.append(ribs)
    assert np.allclose(*ends)
    roof=solid[abs(solid[:,1]-15.90)<.0004]
    assert len(roof)==4 and np.allclose(sorted(roof[:,2]),[-8.16,-8.16,.28,.28])
    for depth,y in [(-3.731,6.376),(-5.061,10.156)]:
        assert np.isclose(section(depth)[:,1],y,atol=.0004).any(),tag
    # F1107, F1126, F1140: only the south elevation alternates narrow caps.
    bays=12 if tag=='South' else 10
    for depth in (.435,.5805):
        edge=section(depth)
        assert len(np.unique(edge[:,:2],axis=0))==4*(bays+1),(depth,tag)
        for j,mid in enumerate(np.linspace(-7.978,7.978,bays+1)):
            cap=.041 if tag=='South' and j%2 else .056
            width=.087 if depth==.435 else cap
            for sign in (-1,1):
                for y in (base+3.552,15.79):
                    assert ((abs(edge[:,0]-mid-sign*width/2)<.0004)&
                            (abs(edge[:,1]-y)<.0004)).any(),(depth,mid,y,tag)
    print('PASS IB',tag,'one clear sheet, two stepped galleries, roof light, five full ribs,',bays+1,'shoulders and caps')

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
    for module,filename in [('surface','elements'),('surface','surface'),('shore','glass'),('iris','atrium78')]:
        assert Path('shared/campus',filename+'.glsl').read_bytes() in archive.read('native/'+module+'.mjs')
    for k in ('surface','iris','shore'):
        key='native/'+k+'.mjs'
        assert archive.read(key)==(Path('dku-online')/key).read_bytes()
    assert 'V78' in archive.read('Start-DKU.txt').decode()
print('PASS V78 shipping shaders match generated client and shared sources')

with zipfile.ZipFile(root/'release/DKU-Godot-26-project.zip') as archive:
    assert Path('shared/campus/atrium78.glsl').read_bytes() in archive.read('atrium78.gdshader')
    assert b'preload("res://atrium78.gdshader")' in archive.read('iris.gd')
    assert Path('shared/campus/surface.glsl').read_bytes() in archive.read('surface.gdshader')
print('PASS matching native pane, roof and paving shaders')
