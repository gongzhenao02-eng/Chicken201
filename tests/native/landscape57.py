"""Check the actual game data, then validate both archives against it."""
from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256
import json
from math import floor
from PIL import Image

build=Path('build/native')
pack=build/'public'
data=json.loads((pack/'campus.json').read_bytes())
catalog=data['landscape57']
positions=data['iris']['campus']
land=Image.open(pack/'site57.png')
heights=Image.open(pack/'relief57.png')
def site(x,z):
    return land.getpixel((floor(1024+2.5*x),floor(768+2.5*z)))
def above(x,z):
    return heights.getpixel((floor(1280+3*x),floor(960+3*z)))
assert data['vegetation38']['crownCounts']==[len(positions['canopy'+str(i)]) for i in range(7)]
assert sum(data['vegetation38']['crownCounts'])==catalog['trees']==1983
assert catalog['residenceTrees']==5
for x,z in [(-26,-31),(-31.2,-25),(-20.92,-45),(-201,-113),(118.25,-46.61)]:
    assert site(x,z)[0]>240 and site(x,z)[1]<20,(x,z)
for x,z in [(110.9,-39.775),(120.31,-23.96),(-213.4,-119.91),(-237,125)]:
    assert max(site(x,z)[:2])<50,(x,z)
for x,z in [(-201.041,-113),(-194.101,-113),(-177.982,-113),(-219.327,-117.863),(-219.327,-113.138)]:
    assert above(x,z)[1]>26 and site(x,z)[2]>15,(x,z)
assert site(148,-232)[1]>230
for z in (-53.2,-14.9):
    # The antialiased kerb must be continuous across the central aisle.
    assert site(-26.,z)[0]==site(-22.,z)[0]<64,'fair end projects onto the footpath'
assert len(catalog['groundcover'])==3
doors=[d['localAnchor'] for d in data['doors'] if d['active']]
seen=set()
for key,n in catalog['groundcover'].items():
    assert len(positions[key])==n and n>0
    for x,y,z,s,turn in positions[key]:
        assert (x,z) not in seen and 0<=y<.01 and .68<=s<=1.15 and 0<=turn<6.284
        seen.add((x,z))
        assert min((x-dx)**2+(z-dz)**2 for dx,_,dz in doors)>3.19**2
        assert not (-28.51<x<-23.67 and -50.5<z<-17.),'club aisle'
        assert not (265<x<369 and -231<z<-48),'athletic field'
        for u,v in [(x,z),(x+.30*s,z),(x-.30*s,z),(x,z+.30*s),(x,z-.30*s)]:
            grass,road,ao,_=site(u,v)
            roof,_,water,_=above(u,v)
            assert grass>237 and road<20 and roof<5 and water<10,(key,u,v)
for key in ('Landing','Lane','Index'):
    assert positions['v41Growth57'+key]==positions['fw55'+key]
with ZipFile(build/'release/DKU-Web-26.zip') as web, ZipFile(build/'release/DKU-Godot-26-project.zip') as app:
    assert 'assets/dku-campus.glb' not in web.namelist()
    if 'viewer.js' in web.namelist():
        assert b'./assets/dku-campus-geometry.glb' in web.read('viewer.js')
    glb=web.read('assets/dku-campus-geometry.glb')
    assert sha256(glb).hexdigest()==data['modelHash']
    assert glb==app.read('campus.bin')
    for key in ['campus.json','npc-defaults.json','site57.png','relief57.png','iris.bin']:
        raw=web.read('native/pack/'+key)
        assert raw==(pack/key).read_bytes()
        assert raw==app.read('pack/'+key+('.bytes' if key.endswith(('.bin','.png')) else ''))
    for name in [b'site57',b'relief57',b'meadow57(']:
        assert name in web.read('native/surface.mjs') and name in app.read('surface.gdshader')
    assert b'spray57(' in web.read('native/iris.mjs') and b'spray57(' in app.read('lacquer.gdshader')
print('PASS V57 two-client geometry, ground controls, entrance buffers and',len(seen),'understory placements')

with ZipFile(build/'release/DKU-Web-26.zip') as web, ZipFile(build/'release/DKU-Godot-26-project.zip') as app:
    meta=json.loads(app.read('pack/sites58.json'))
    landmark=web.read('native/pack/landmarks.bin')
    assert landmark==app.read('pack/landmarks.bin.bytes')
    assert sha256(landmark).hexdigest()==meta['modelHash']
    assert sha256(app.read('pack/elevations58.bytes')).hexdigest()==meta['heightHash']
    assert meta['revision']==data['contentRevision']
    for shader in [web.read('native/landmarks.mjs'),app.read('landmarks58.gdshader')]:
        assert b'landmark58(' in shader and b'relief57' in shader
        assert b'tower-sky.jpg' not in shader
    assert not any('tower-sky.jpg' in p for p in web.namelist()+app.namelist())
print('PASS V58 identical landmark geometry, height checksum and shared shaders in both archives')
