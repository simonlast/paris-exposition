#!/usr/bin/env bash
# Download one stored file set into a folder. Storage sometimes drops the
# connection, which once stopped a release, so try four times.
#   bash tools/publish/fetch.sh <name> <run> <folder>
set -uo pipefail
for wait in 5 15 30 0; do
  rm -rf "$3"
  gh run download "$2" --repo "$GITHUB_REPOSITORY" --name "$1" --dir "$3" && exit 0
  sleep "$wait"
done
echo "::warning::Could not download $1 of run $2"
exit 1
