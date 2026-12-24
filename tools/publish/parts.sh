#!/usr/bin/env bash
# Fetches what the runs named in a list here made, a folder for each in the order of the list:
# bash tools/publish/parts.sh LIST ARTIFACT FOLDER
set -euo pipefail
at=10
while read -r run; do
  [ -n "$run" ] || continue
  gh run download "$run" --pattern "$2-*" --dir "$3/$at-$run"
  at=$((at + 1))
done < "$(dirname "$0")/$1"
