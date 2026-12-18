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
    for name in ('substrate41.png','branches.png','iris.bin','shore.bin'):
        raw=web.read('native/pack/'+name)
        assert raw==app.read('pack/'+name+'.bytes')
        assert sha256(raw).hexdigest()==world['assets'][name]['sha256']
    for key in ('surface','grove','finish36','elements'):
        src=Path('shared/campus/'+key+'.glsl').read_bytes()
        assert src in app.read(('lacquer' if key=='grove' else 'surface')+'.gdshader')
        assert src in web.read('native/'+('iris' if key=='grove' else 'surface')+'.mjs')
    layer=np.array(Image.open(BytesIO(web.read('native/pack/substrate41.png'))))
    blades=np.array(Image.open(BytesIO(web.read('native/pack/branches.png'))))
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
assert blades.shape==(1024,1024,3)
tiles=[blades[y:y+512,x:x+512,0] for y in (0,512) for x in (0,512)]
assert len({sha256(a.tobytes()).digest() for a in tiles})==4
assert all(.023 < (a>96).mean() < .65 for a in tiles)
layout=world['iris']['campus']
assert len(layout['fwRedEntry'])==3 and len(layout['fwRedEntryCanopy'])==2
assert sorted(round(row[2],1) for row in layout['fwRedEntryDrain'])==[-226.5,-151.6,-140.4]
assert len({(row[0],row[2]) for key,rows in layout.items()
            if key.startswith('fwRedEntry') for row in rows})==8
assert len(layout['fwRedApron'])==8 and len(layout['v41Bed'])==4
assert len(layout['v41Skirt'])==36
for key in ('fwBorder2','v41Skirt','v41Bed'):
    assert not any(-62<z<-43 and abs(x+211.4)<1.44 for x,y,z,*t in layout[key])
assert all(.006<=y<=.011 for x,y,z,*t in layout['fwGrate']+layout['fwWell'])
assert world['shore']['finish41']['Terrace']==31
for portal in [*world['gates'],world['spawn']]:
    for x,_,z,k,_ in layout['v41Screen0']+layout['v41Screen1']:
        assert np.hypot(x-portal['east'],z+portal['north'])>31.+6.*k
n=struct.unpack_from('<I',raw,12)[0]
g=json.loads(raw[20:20+n])
m={v['name']:v['primitives'][0] for v in g['meshes']}
for key in ('v41Bed','v41Skirt','v41Screen0','v41Screen1','fwSedge','v38Hedge'):
    def indices(k):return g['accessors'][m[k]['indices']]['count']
    assert indices('far'+key)<indices(key)*.64,key
for i,field in enumerate((0,1,0,2,3,0,1)):
    for prefix in ('canopy','distant','horizon'):
        a=g['accessors'][m[prefix+str(i)]['attributes']['TEXCOORD_0']]
        view=g['bufferViews'][a['bufferView']]
        uv=np.frombuffer(raw,'<f4',a['count']*2,offset=28+n+view['byteOffset']).reshape(-1,2)
        active=uv[uv[:,0]>.004]
        assert len(active) and np.all(np.floor(active*2)==[field%2,field//2])
print('PASS V41 dual-client finishes, surface zones, lamp-safe masks, four leaf sheets, clear terrace and six LOD pairs')
