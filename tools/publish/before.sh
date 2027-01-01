#!/usr/bin/env bash
# Finds a stored build that was made from the very same files: sources, packages and the tools that build.
# Notes, tests, workflows and the steps of publishing leave no trace in it. Puts the sum of its files into
# <folder>/digest-site and prints `key=<build>`, or `key=` when there is none and it has to be made.
#   bash tools/publish/before.sh --name
#   bash tools/publish/before.sh <folder>
set -uo pipefail
here=$(cd "$(dirname "$0")" && pwd)
name=made-$(git ls-tree -r --full-tree HEAD |
  awk -F'\t' '$2 !~ /\.md$/ && $2 !~ /^(tests|tools\/publish|\.github)\// || $2 == "tools/publish/build.sh"' |
  sha256sum | cut -c1-12)
[ "${1:-}" = --name ] && { echo "$name"; exit 0; }
key=$(bash "$here/key.sh")
none() { echo 'key='; exit 0; }
read -r _ run _ < <(bash "$here/artifacts.sh" "$name" | head -1) || true
[ -n "${run:-}" ] || none
# For as long as the files themselves are there.
[ -n "$(bash "$here/artifacts.sh" "site-$key" | awk -v run="$run" '$2 == run')" ] || none
bash "$here/fetch.sh" "$name" "$run" "$1/made" >&2 </dev/null && cp "$1/made/digest" "$1/digest-site" || none
echo "Built in run $run from the same files" >&2
echo "key=$key"
