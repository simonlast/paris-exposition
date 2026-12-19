#!/usr/bin/env bash
# The custom domain caches HTML for four hours. Keep the immutable files that
# cached HTML can still request. Preserve mtimes so they age out on later builds.
set -euo pipefail
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
runs=$(gh run list --workflow pages.yml --event push --branch main --status success \
  --limit 2 --json databaseId,createdAt \
  --jq '.[] | select((.createdAt | fromdateiso8601) > now - 21600) | .databaseId')
for run in $runs; do
  gh run download "$run" --name github-pages --dir "$work/$run"
  tar -xf "$work/$run/artifact.tar" -C "$work/$run" ./assets
  find "$work/$run/assets" -type f -mmin -360 -exec cp -np {} dist/assets/ \;
done
