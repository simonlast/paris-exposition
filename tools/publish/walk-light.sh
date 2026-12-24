#!/usr/bin/env bash
# The walk's stored light from the runs named in the lists here, joined and mended: bash tools/publish/walk-light.sh OUT
set -euo pipefail
here=$(dirname "$0")
got=$(mktemp -d)
bash "$here/parts.sh" walk-light.txt walk-light-part "$got/parts"
bash "$here/parts.sh" walk-light-healed.txt walk-light-healed "$got/healed"
python3 "$here/../light/fine/join.py" "$1" $(ls -d "$got"/parts/*)
python3 "$here/../light/fine/mended.py" "$1" $(ls -d "$got"/healed/*)
rm -r "$got"
