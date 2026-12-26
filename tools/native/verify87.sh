#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
if [[ "${1:-}" != --built ]]; then
  python3 tools/native/build.py --v119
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
for check in budget86 resolution program86 ab-appearance approaches ib-pools waterways verifyregions stream88 stream93 starry93 gallery94 annex108 english110 bilingual112 secrets109 twentyfour109 arcade109 objects109 platform94 story101 residences101 lobbies105 relay105 roomperf106 dormcontacts107 ab107 outdoor107 hallways107 field111 rally111 drills111 profile94 npc94 regions94 walls86 walk89 flight92 panes92 metal92 proof84; do
  node "tests/native/v87/$check.mjs"
done
node tests/native/v87/ninth113.cjs
node tests/native/v87/pacing113.mjs
node tests/native/v87/pacing118.mjs
DKU_TEST_WALK118=1 node tests/native/v87/npc94.mjs
node tests/native/v87/scene113.mjs
node tests/native/v87/indoor113.mjs
node --check dku-online/native/finder113.js
node --check dku-online/native/start114.js
node tools/native/walkplate114.cjs
for file in places114.js map-data114.js; do
  cmp "build/native/$file" "dku-online/hub/$file"
done
node tests/native/v87/stream115.mjs
node tests/native/v87/visibility116.mjs
node tests/native/v87/visibility117.mjs
node tests/native/v87/visibility118.mjs
node tests/native/v87/visibility119.mjs
node tests/native/v87/packed119.mjs
# A checkout from a source archive or a shallow clone may lack V118.
if git cat-file -e 92e2767ab0fd564e5f0ff837e72c7534099d82c1^{tree} 2>/dev/null; then
  node tests/native/v87/guides119.mjs
else
  echo 'Skipping guide A/B comparison because the V118 tree is unavailable.'
fi
node tests/native/v87/sun117.mjs
node tests/native/v87/schedule117.mjs
node tests/native/npc-crowd117.mjs
node tests/native/npc-masks117.mjs
for file in dku-online/hub/*114.js dku-online/hub/*115.js dku-online/hub/*116.js;do node --check "$file";done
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
