"""Check the archive pair, generated masks, survey spacing and planting LODs."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile
import json
import struct
import numpy as np
from PIL import Image

release=Path('build/native/release')
with ZipFile(release/'DKU-Web-26.zip') as web, ZipFile(release/'DKU-Godot-26-project.zip') as app:
    world=json.loads(web.read('native/pack/campus.json'))
    for name in ('site57.png','relief57.png','iris.bin','shore.bin'):
        raw=web.read('native/pack/'+name)
        assert raw==app.read('pack/'+name+'.bytes')
        assert sha256(raw).hexdigest()==world['assets'][name]['sha256']
    for key in ('surface','grove','finish36','elements'):
        src=Path('shared/campus/'+key+'.glsl').read_bytes()
        assert src in app.read(('lacquer' if key=='grove' else 'surface')+'.gdshader')
        assert src in web.read('native/'+('iris' if key=='grove' else 'surface')+'.mjs')
    layer=np.array(Image.open(BytesIO(web.read('native/pack/site57.png'))))
    sprigs=Path('shared/campus/botany57.glsl').read_bytes()
    assert sprigs in app.read('lacquer.gdshader') and sprigs in web.read('native/iris.mjs')
    raw=web.read('native/pack/iris.bin')

assert layer.shape==(1536,2048,4)
def sample(x,z):
    return layer[round(768+2.5*z),round(1024+2.5*x)]
for z in range(114,154):
    assert sample(-237,z)[0]<55
    assert min(sample(-240,z)[0],sample(-234,z)[0])>205
assert sample(148,-232)[1]>230
assert sample(-216.65,-46.65)[2]>122
assert layer[:,:,3].min()>=128 and layer[:,:,3].max()>196
layout=world['iris']['campus']
assert len(layout['fwRedEntry'])==2 and len(layout['fwRedEntryCanopy'])==2
assert sorted(round(row[2],1) for row in layout['fwRedEntryDrain'])==[-151.6,-140.4]
assert len({(row[0],row[2]) for key,rows in layout.items()
            if key.startswith('fwRedEntry') for row in rows})==6
assert not any(z < -210 for x,_,z,*_ in layout['fwRedEntry'])
# D uses the flush stone cut and the planting verge in 3777–3795.
assert len(layout['fwRedApron'])==6 and not layout['v41Bed']
assert len(layout['fw69CutD'])==1
# Narrow turf beside the four wells uses the bank geometry in basin69.
assert not layout['v41Skirt']
assert all(len(layout[k])==1 for k in ('fw69BridgeTuft-1','fw69BridgeTuft1','fw69Toe'))
assert not any(z< -210 for x,_,z,*_ in layout['fwRedApron'])
for key in ('fwBorder2','v41Skirt','v41Bed'):
    assert not any(-62<z<-43 and abs(x+211.4)<1.44 for x,y,z,*t in layout[key])
assert all(.006<=y<=.011 for x,y,z,*t in layout['fwGrate']+layout['fwWell'])
assert world['shore']['finish41']['Terrace']==31
for key in ('v41Screen0','v41Screen1','fwSkyline'):
    assert key not in layout, 'procedural backdrop returned'
n=struct.unpack_from('<I',raw,12)[0]
g=json.loads(raw[20:20+n])
m={v['name']:v['primitives'][0] for v in g['meshes']}
for key in ('v41Bed','v41Skirt','fwSedge','v38Hedge'):
    def indices(k):return g['accessors'][m[k]['indices']]['count']
    assert indices('far'+key)<indices(key)*.64,key
for i in range(7):
    for prefix in ('canopy','distant','horizon'):
        a=g['accessors'][m[prefix+str(i)]['attributes']['TEXCOORD_0']]
        view=g['bufferViews'][a['bufferView']]
        uv=np.frombuffer(raw,'<f4',a['count']*2,offset=28+n+view['byteOffset']).reshape(-1,2)
        active=uv[uv[:,0]>.004]
        assert len(active) and len(active)%4==0 and len(set(np.floor(active[:,0])))>10
        uv4=active.reshape(-1,4,2)
        assert (np.ptp(np.floor(uv4[:,:,0]),axis=1)==0).all()
        assert np.allclose(uv4[:,:,1],[0.,0.,1.,1.])
        assert np.allclose(np.mod(uv4[:,:,0],1),[.012,.988,.988,.012],atol=.00001)
print('PASS survey spacing, procedural sprig variants, clear terrace and four LOD pairs')
