#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
case "${1:-app}" in
  web)
    python3 tools/native/build.py --v118
    echo "http://127.0.0.1:8092/native/"
    exec python3 tools/native/npc_server.py ;;
  app)
    python3 tools/native/build.py --v118
    python3 tools/native/native87.py
    exec godot --path build/native/app87 ;;
  export)
    python3 tools/native/build.py --v118
    python3 tools/native/native87.py
    python3 tools/native/package.py --v118
    godot --headless --path build/native/app87 --import
    for preset in 'Linux' 'macOS' 'Windows Desktop'; do
      godot --headless --path build/native/app87 --export-release "$preset"
    done ;;
  combined)
    if [[ "${2:-}" != --built ]]; then
      python3 tools/native/build.py --v118
    fi
    python3 tools/native/package.py --v118 --web-only
    mvn -B -f server/pom.xml package
    INCLUDE_GAME=build/native/release/DKU-Web-118.zip JOURNAL_OUTPUT=build/native/release \
      JOURNAL_NAME=DKU-Campus-118.jar python3 tests/letters/package.py ;;
  packages|portable)
    python3 tools/native/build.py --v118
    if [[ "$1" == packages ]]; then
      python3 tools/native/native87.py
      python3 tools/native/package.py --v118
    else
      python3 tools/native/package.py --v118 --web-only
      python3 tools/native/portable87/build.py
    fi ;;
  rollback)
    echo "Original entries retained. Native saves stay separate. Opening the previous desktop entry."
    exec godot --path godot ;;
  *) echo 'app | web | packages | portable | combined | export | rollback'; exit 2 ;;
esac
