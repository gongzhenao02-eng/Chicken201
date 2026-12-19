"""Prove that the shipped 3D campus has no authored bitmap dependency."""
from pathlib import Path
import json, struct, re

root=Path(__file__).resolve().parents[2]
pack=root/'build/native/public'
data=json.loads((pack/'campus.json').read_text())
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

for path in ('surface.gdshader','horizon.gdshader','lacquer.gdshader'):
    source=(root/'build/native/app'/path).read_text()
    fields=re.findall(r'uniform\s+sampler2D\s+(\w+)',source)
    assert fields==(['site57','relief57'] if path=='surface.gdshader' else []),path
for path in ('surface.mjs','iris.mjs'):
    source=(root/'dku-online/native'/path).read_text()
    assert 'new T.TextureLoader()' not in source,path
    assert not any(name in source for name in retired),path
assert 'dku-campus-geometry.glb' in (root/'dku-online/native/view.mjs').read_text()
print('PASS V57 stripped GLB, no authored surface maps, two data fields')
