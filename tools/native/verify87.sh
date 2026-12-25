#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
if [[ "${1:-}" != --built ]]; then
  python3 tools/native/build.py --v91
fi
python3 tools/native/regions86.py verify
python3 -B tests/native/v87/resource_catalog88.py
for check in integration76 ab-tour save characters npc-director npc-retarget passage; do
  node "tests/native/$check.mjs"
done
node tests/doors/probes.mjs
node tests/native/v87/aerial92.cjs
node tests/native/v87/host92.cjs
for check in budget86 program86 verifyregions stream88 walls86 walk89 flight92 panes92 metal92 proof84; do
  node "tests/native/v87/$check.mjs"
done
python3 - <<'PY'
import hashlib,json
from pathlib import Path
folder=Path('dku-online/native')
manifest=json.loads(Path('build/native/static.json').read_bytes())['files']
installed=json.loads((folder/'sw.js').read_text().splitlines()[0].split(' files=')[1][:-1])
assert installed==manifest
assert 'pack/loop83.bin' in manifest and 'pack/iris.bin' not in manifest
for name,checksum in manifest.items():
    with (folder/name).open('rb') as f:
        assert hashlib.file_digest(f,'sha256').hexdigest()==checksum, name
print('Verified',len(manifest),'offline resources')
PY
