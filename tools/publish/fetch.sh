#!/usr/bin/env bash
# Download one stored file set into a folder. Storage sometimes drops the
# connection or stalls for good, so try four times, each four minutes at most.
#   bash tools/publish/fetch.sh <name> <run> <folder>
set -uo pipefail
for wait in 5 15 30 0; do
  rm -rf "$3"
  timeout 240 gh run download "$2" --repo "$GITHUB_REPOSITORY" --name "$1" --dir "$3" && exit 0
  sleep "$wait"
done
echo "::warning::Could not download $1 of run $2"
exit 1
