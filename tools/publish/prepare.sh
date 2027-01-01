#!/usr/bin/env bash
# Put the build of one commit in dist, ready to publish. Take the very files that
# were checked. If they are gone or damaged, build the commit again.
#   bash tools/publish/prepare.sh <commit>
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
commit=$1
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
key=$(bash "$here/key.sh" "$commit")
tree=$(git rev-parse "$commit^{tree}")
rm -rf dist
mkdir dist

# What the checks saw, if this commit was checked under these steps.
wanted=
read -r _ run _ < <(bash "$here/artifacts.sh" "passed-$tree" | head -1) || true
if [ -n "${run:-}" ] && bash "$here/fetch.sh" "passed-$tree" "$run" "$work/passed" </dev/null; then
  wanted=$(cat "$work/passed/digest")
fi

while read -r _ run _; do
  bash "$here/fetch.sh" "site-$key" "$run" "$work/site" </dev/null || continue
  rm -rf dist && mkdir dist
  tar -xf "$work/site/site.tar" -C dist || continue
  got=$(bash "$here/digest.sh" dist)
  if [ -z "$wanted" ] || [ "$got" = "$wanted" ]; then
    echo "Publishing the files run $run built, $got"
    found=1
    break
  fi
done < <(bash "$here/artifacts.sh" "site-$key" | head -3)

if [ -z "${found:-}" ]; then
  echo "::notice::No stored build of $key, so building $commit again"
  git worktree add --detach "$work/source" "$commit"
  (cd "$work/source" && npm ci </dev/null && if [ -f tools/publish/build.sh ]; then
    [ -z "$(bash tools/publish/build.sh --home)" ] || npx playwright install --with-deps chromium
    VITE_BUILD=$key bash tools/publish/build.sh
  else VITE_BUILD=$key npx vite build --base=./; fi)
  rm -rf dist && mv "$work/source/dist" dist
  git worktree remove --force "$work/source"
  if [ -n "$wanted" ] && [ "$(bash "$here/digest.sh" dist)" != "$wanted" ]; then
    echo "::error::The new build differs from the one that was checked"
    exit 1
  fi
fi
# The trial versions beside it (beside.sh), so that another one of those is published too.
beside=$(sed '/^#/d' "$here/beside.txt" | sha256sum | cut -c1-12)
printf '{"build":"%s","commit":"%s","beside":"%s"}' "$key" "$commit" "$beside" > dist/release.json
