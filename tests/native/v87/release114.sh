#!/usr/bin/env bash
# Run from repository root after packaging the Web release, the server JAR and Portable.
# Playwright must be available to Node. Set CHROME for a custom Chromium executable.
set -euo pipefail
here=tests/native/v87
out=build/native/release
jar=$out/DKU-Campus-117.jar
test -f "$jar"
test -f "$out/DKU-V117-Portable.zip"
python3 tools/native/portable87/light114.py
python3 tools/native/portable87/pocket116.py
node "$here/pocket116.cjs" "$out/DKU-V117-Pocket.html"
node "$here/update116.cjs"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for kind in Portable Campus; do
  root="$tmp/$kind"
  unzip -q "$out/DKU-V117-$kind.zip" -d "$root"
  for page in today114 meetup114 events114 clubs115 exchange115 lazy115 preference116 agenda116; do
    node "$here/$page.cjs" "$root/hub"
  done
done
for page in resources114 hub112 notices112 hub113; do
  node "$here/$page.cjs" "$tmp/Portable/hub"
done
for page in start114 services92 finder113 native112 portable111; do
  node "$here/$page.cjs" "$tmp/Portable"
done
node "$here/pause117.cjs"
node tests/native/tablet-portable.cjs "$tmp/Portable"
node tests/native/npc-studio117.cjs "$tmp/Portable"
node "$here/lite114.cjs" "$tmp/Campus"
node "$here/quiz114.cjs" "$tmp/Campus"
for page in today114 start114 session114 events114 desk116 preference116; do
  python3 "$here/desk114.py" "$jar" "$here/$page.cjs"
done
DKU_PACKAGED=1 python3 "$here/eventflow114.py" "$jar"
DKU_PACKAGED=1 python3 "$here/eventflow114.py" "$jar" "$here/exchange115.cjs"
DKU_PACKAGED=1 python3 "$here/eventflow114.py" "$jar" "$here/community116.cjs"
python3 "$here/desk114.py" "$jar" "$here/wire115.cjs"
python3 "$here/desk114.py" "$jar" "$here/recovery116.cjs"
python3 "$here/desk114.py" "$jar" "$here/arrival116.cjs"
python3 "$here/desk114.py" "$jar" "$here/entry115.cjs"
python3 "$here/desk114.py" "$jar" "$here/journal117.cjs"
python3 "$here/desk114.py" "$jar" "$here/offline115.cjs"
python3 "$here/combined91.py" --v117
