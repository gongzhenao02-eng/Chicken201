"""Validate reproducible .scn/.res outputs and refresh only their pack manifest."""
from pathlib import Path
from hashlib import file_digest
import json

root = Path(__file__).resolve().parent / 'pack'
manifest = root / 'campus.json'
old = manifest.read_text(encoding='utf-8')
doc = json.loads(old)
assets = doc['assets']
sources = doc.setdefault('sourceAssets86', {})
layers = ['people05', 'cats05', 'atelier29', 'horizon36', 'loop83', 'shore']

def record(path):
    with path.open('rb') as stream:
        return dict(sha256=file_digest(stream, 'sha256').hexdigest(), bytes=path.stat().st_size)

for name in layers + ['iris85']:
    source = name + '.bin'
    if source in assets:
        sources[source] = assets.pop(source)
    if source not in sources:
        raise ValueError("Missing source asset "+source)
for name in [s + '.scn' for s in layers] + ['campus86.scn', 'iris86.res']:
    assets[name] = record(root / name)
for name, item in assets.items():
    path = root / name
    if not path.exists():
        path = root / (name + '.bytes')
    if record(path) != {k: item[k] for k in ("sha256","bytes")}:
        raise ValueError('Invalid file or checksum ' + str(path))

# Retain authored number strings and data outside the manifest.
start = old.index('{',old.index('"assets":'))
end = json.JSONDecoder().raw_decode(old,start)[1]
fragment = json.dumps(assets,separators=(',', ':'))
if '"sourceAssets86":' not in old:
    fragment += ',"sourceAssets86":' + json.dumps(sources,separators=(',', ':'))
out = old[:start] + fragment + old[end:]
if json.loads(out) != doc:
    raise ValueError("Unexpected manifest change")
manifest.write_text(out,encoding='utf-8')
print('Verified',len(assets),'assets')
