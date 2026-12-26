#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
if [[ "${1:-}" != --built ]]; then
  python3 tools/native/build.py --v105
fi
python3 tools/native/regions86.py verify
python3 -B tests/native/v87/resource_catalog88.py
python3 -B tests/native/npc_server_test.py
node tests/native/npc-retarget.mjs --built
for check in integration76 ab-tour save characters npc-director npc-life passage; do
  node "tests/native/$check.mjs"
done
node tests/doors/probes.mjs
node tests/native/v87/aerial92.cjs
node tests/native/v87/host92.cjs
node tests/doors/entrances103.mjs
for check in budget86 resolution program86 ab-appearance approaches ib-pools waterways verifyregions stream88 stream93 starry93 gallery94 platform94 story101 residences101 profile94 npc94 regions94 walls86 walk89 flight92 panes92 metal92 proof84; do
  node "tests/native/v87/$check.mjs"
done
python3 - <<'PY'
import hashlib,json
from pathlib import Path
folder=Path('dku-online/native')
manifest=json.loads(Path('build/native/static.json').read_bytes())['files']
installed=json.loads((folder/'sw.js').read_text().splitlines()[0].split(' files=')[1][:-1])
assert installed==manifest
assert 'resolution.mjs' in manifest
assert 'pack/loop83.bin' in manifest and 'pack/iris.bin' not in manifest
for name,checksum in manifest.items():
    with (folder/name).open('rb') as f:
        assert hashlib.file_digest(f,'sha256').hexdigest()==checksum, name
print('Verified',len(manifest),'offline resources')
PY
