#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
if [[ "${1:-}" != --built ]]; then
  python3 tools/native/build.py --v118
fi
python3 tools/native/regions86.py verify
python3 -B tests/native/v87/resource_catalog88.py
python3 -B tests/native/npc_server_test.py
node tests/native/npc-retarget.mjs --built
node tests/native/v87/people120.mjs
for check in integration76 ab-tour save characters npc-director npc-life passage; do
  node "tests/native/$check.mjs"
done
node tests/meet/geometry.mjs
node tests/meet/walk.mjs
node tests/doors/probes.mjs
node tests/native/v87/aerial92.cjs
node tests/native/v87/host92.cjs
node tests/doors/entrances103.mjs
node tests/native/water-court.mjs
node tests/native/landmarks.cjs
for check in budget86 resolution program86 ab-appearance approaches ib-pools waterways verifyregions stream88 stream93 starry93 gallery94 annex108 english110 bilingual112 secrets109 twentyfour109 arcade109 objects109 platform94 story101 residences101 lobbies105 relay105 roomperf106 dormcontacts107 ab107 outdoor107 hallways107 field111 atlas119 detail119 boundary120 rides120 encounters120 mystery120 sport119 rally111 drills111 profile94 npc94 regions94 walls86 walk89 flight92 panes92 metal92 proof84; do
  node "tests/native/v87/$check.mjs"
done
node tests/native/v87/ninth113.cjs
node tests/native/campus55.mjs
python3 -B tests/native/forecourts118.py
node tests/native/v87/forecourts118.mjs
python3 -B tests/native/v87/residence_geometry.py
node tests/native/v87/north-court.mjs
node tests/native/v87/pacing113.mjs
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
for check in welcome121 packed119 groves120 visibility-main landmark121 fittings121; do
  node "tests/native/v87/$check.mjs"
done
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
# resources117.py remains the archival check for the original V117 package.
# Verify the integrated Web118 world, guide clips, staged code and offline set.
python3 -B tests/native/v87/resources1228.py --stage unified
python3 -B tests/native/aerial_1227.py
python3 -B tests/native/planting_edges.py
node tests/native/v87/door-recess.mjs
node tests/native/v87/pond-network.mjs
for check in bindings depth field-codec floor_index guide_motion kinematics stream surface_fallback; do
  node "tests/native/integration1228/$check.mjs" dku-online
done
node tests/native/integration1228/material.cjs dku-online --verify
for check in heartbeat117 spatial-guard117 spatial117 flora-shaders117; do
  node "tests/native/v87/$check.mjs"
done
base="${DKU_V117:-8e224f85a3a21c978af17ce7d6250207b08e8e93}"
if git cat-file -e "$base^{tree}" 2>/dev/null; then
  for check in spatial-facades117 flora117 streaming117 guides117 engine118-guides; do
    node "tests/native/v87/$check.mjs"
  done
elif [[ "${DKU_REQUIRE_HISTORY:-0}" == 1 ]]; then
  echo 'Missing original Git tree. Fetch V117 or set DKU_V117 to its local commit.' >&2
  exit 1
else
  echo 'V117 source replay skipped. Full comparison requires the V117 Git tree.'
fi
for check in score118 walk118 venues118 engine118-ground engine118-packs ab-art118 roomLight118 wayfinding118 interior-art118 engine118-guard engine118-rooms engine118-lifetime; do
  node "tests/native/v87/$check.mjs"
done
node tests/native/v87/media118.cjs
previous="${DKU_V117_6:-5e1808d9f54d5d9cadc370e1a42d8abd088a5e19}"
if git cat-file -e "$previous^{tree}" 2>/dev/null; then
  node tests/native/v87/venues118.mjs "$previous"
  node tests/native/v87/roomLight118.mjs --compare "$previous"
  node tests/native/v87/engine118.mjs
else
  echo 'V117.6 comparisons need the previous local tree. V117 fixture checks still apply.'
fi
