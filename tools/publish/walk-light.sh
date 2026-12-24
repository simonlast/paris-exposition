#!/usr/bin/env bash
# The walk's stored light from the runs named in the lists here, joined, mended and agreed: bash tools/publish/walk-light.sh OUT
set -euo pipefail
here=$(dirname "$0")
got=$(mktemp -d)
mkdir "$got/agreed"
bash "$here/parts.sh" walk-light.txt walk-light-part "$got/parts"
bash "$here/parts.sh" walk-light-healed.txt walk-light-healed "$got/healed"
python3 "$here/../light/fine/join.py" "$1" $(ls -d "$got"/parts/*)
python3 "$here/../light/fine/mended.py" "$1" $(ls -d "$got"/healed/*)
# Each round went on from the one before it, so they go in one after the other.
bash "$here/parts.sh" walk-light-agreed.txt walk-light-agreed "$got/agreed"
for round in $(ls "$got/agreed"); do
  python3 "$here/../light/fine/agreed.py" "$1" "$got/agreed/$round"
done
rm -r "$got"
