#!/usr/bin/env bash
# Verify exactly the revision just pushed. Keep the public URL cold until
# deployment succeeds so a CDN miss cannot fill it with the earlier build.
set -euo pipefail
commit=$(git rev-parse HEAD)
build=$(git rev-parse --short=12 HEAD)
for attempt in {1..100}; do
  state=$(gh run list --workflow pages.yml --branch main --commit "$commit" --limit 1 \
    --json status,conclusion,url --jq '.[0] | select(.) | [.status,.conclusion,.url] | join(" ")')
  echo "$build ${state:-waiting for Pages workflow}"
  case "$state" in
    'completed success '*) break ;;
    completed*) exit 1 ;;
  esac
  sleep 15
done
[[ "$state" == 'completed success '* ]] || { echo "Pages verification timed out" >&2; exit 1; }
export SITE_URL="https://simonlast.org/paris-exposition/index.html?v=$build"
verify() {
  [[ "$(git rev-parse HEAD)" == "$commit" ]] || { echo 'HEAD changed during verification' >&2; exit 1; }
  node "$@"
}
if [[ $# == 0 ]]; then set -- grid; fi
verify tests/snapshots.mjs --live "$@"
verify tests/browser.mjs --live
verify tests/comparisons.mjs
verify tests/archiveRoutes.mjs --live
echo "Verified $SITE_URL"
