"""Verify the stripped campus model, data fields and optional global effects."""
from pathlib import Path
import json, struct, re

root=Path(__file__).resolve().parents[2]
pack=root/'build/native/public'
data=json.loads((pack/'campus.json').read_text(encoding='utf-8'))
retired={'weave.png','sunprint.png','estuary.png','vapour.png',
         'substrate41.png','branches.png','reflect46.png'}
controls=['site57.png','relief57.png']
assert data['textureless56']['colourMaps']==[]
assert data['textureless56']['worldBitmaps']==controls
assert set(controls).issubset(data['assets'])
assert data['textureless56']['strippedModelImages'] is True
assert retired.isdisjoint(data['assets'])
assert not any((pack/name).exists() for name in retired)

def gltf(path):
    raw=path.read_bytes()
    assert raw[:4]==b'glTF' and struct.unpack_from('<I',raw,8)[0]==len(raw)
    size=struct.unpack_from('<I',raw,12)[0]
    return json.loads(raw[20:20+size])

for path in (root/'build/native/app/campus.bin',root/'dku-online/assets/dku-campus-geometry.glb'):
    model=gltf(path)
    assert not model.get('images') and not model.get('textures') and not model.get('samplers')
    for material in model['materials']:
        pbr=material.get('pbrMetallicRoughness',{})
        assert 'baseColorTexture' not in pbr and 'metallicRoughnessTexture' not in pbr
        assert not {'normalTexture','occlusionTexture','emissiveTexture'}&material.keys()

# Site and relief remain the only local fields. Check the optional sky
# and lighting inputs separately, including the shared shader sources.
app=root/'build/native/app'
project=(app/'project.godot').read_text(encoding='utf-8').split('[shader_globals]',1)[1]
for key in ('palette93','pools93'):
    entries=re.findall(r'^'+key+r'=(\{[^}]*\})$',project,re.M)
    assert len(entries)==1 and json.loads(entries[0])=={'type':'sampler2D','value':''},key
sky='starry93.gdshaderinc'
brush='brush94.gdshaderinc'
for path,includes,local,shared in (
    ('surface.gdshader',[sky,brush],['site57','relief57'],['pools93']),
    ('horizon.gdshader',[sky],[],[]),
    ('lacquer.gdshader',[brush],[],['palette93']),
    (sky,[],[],['palette93']),
    (brush,[],[],[])):
    source=(app/path).read_text(encoding='utf-8')
    assert re.findall(r'#\s*include[^\n]*',source)==[f'#include "res://{inc}"' for inc in includes],path
    assert re.findall(r'(?m)^\s*uniform\s+sampler2D\s+(\w+)\s*[:;]',source)==local,path
    assert re.findall(r'(?m)^\s*global\s+uniform\s+sampler2D\s+(\w+)\s*[:;]',source)==shared,path
    assert len(re.findall(r'\b[iu]?sampler\w*\b',source))==len(local)+len(shared),path
for path in ('surface.mjs','iris.mjs'):
    source=(root/'dku-online/native'/path).read_text(encoding='utf-8')
    assert 'new T.TextureLoader()' not in source,path
    assert not any(name in source for name in retired),path
assert 'dku-campus-geometry.glb' in (root/'dku-online/native/view.mjs').read_text(encoding='utf-8')
print('PASS stripped GLB, two local data fields and unbound global effect inputs')
