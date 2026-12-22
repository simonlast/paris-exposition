#!/usr/bin/env bash
# One checksum over every file of a built site. Two jobs that print the same one
# hold the same site. The note of which commit is live is left out.
#   bash tools/publish/digest.sh [folder]
set -euo pipefail
cd "${1:-dist}"
find . -type f ! -path ./release.json -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum | cut -c1-64
