#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
case "${1:-app}" in
  web)
    python3 tools/native/build.py --v87
    echo "http://127.0.0.1:8092/native/"
    exec python3 -m http.server 8092 --bind 127.0.0.1 --directory dku-online ;;
  app)
    python3 tools/native/build.py --v87
    python3 tools/native/native87.py
    exec godot --path build/native/app87 ;;
  export)
    python3 tools/native/build.py --v87
    python3 tools/native/native87.py
    python3 tools/native/package.py --v87
    godot --headless --path build/native/app87 --import
    for preset in 'Linux' 'macOS' 'Windows Desktop'; do
      godot --headless --path build/native/app87 --export-release "$preset"
    done ;;
  packages|portable)
    python3 tools/native/build.py --v87
    if [[ "$1" == packages ]]; then
      python3 tools/native/native87.py
      python3 tools/native/package.py --v87
    else
      python3 tools/native/package.py --v87 --web-only
      python3 tools/native/portable87/build.py
    fi ;;
  rollback)
    echo "Original entries retained. Native saves stay separate. Opening the previous desktop entry."
    exec godot --path godot ;;
  *) echo 'app | web | packages | portable | export | rollback'; exit 2 ;;
esac
