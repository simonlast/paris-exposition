#!/usr/bin/env bash
# Lays trial versions beside the live page, so that both can be opened one after the other.
# beside.txt names them. Each needs a pull request of its own whose job `site` is through: the files of that
# build are taken, nothing is built here. The live page is never touched, and a trial that can't be
# laid out stops no release.
#   bash tools/publish/beside.sh [list] [folder of the live site]
set -uo pipefail
here=$(cd "$(dirname "$0")" && pwd)
list=${1:-$here/beside.txt}
site=${2:-dist}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
lost() { echo "::warning::$1 is not laid beside the live page: $2"; }
while read -r name commit _; do
  [[ "$name" =~ ^[a-z][a-z0-9-]*$ && "$commit" =~ ^[0-9a-f]{40}$ ]] || continue
  [ -e "$site/$name.html" ] && { lost "$name" 'the site has such a page'; continue; }
  git cat-file -e "$commit^{commit}" 2>/dev/null || git fetch -q --depth=1 origin "$commit" </dev/null || {
    lost "$name" "no commit $commit"
    continue
  }
  key=$(bash "$here/key.sh" "$commit")
  read -r _ run _ < <(bash "$here/artifacts.sh" "site-$key" | head -1) || true
  from=$work/$name
  mkdir -p "$from"
  if [ -z "${run:-}" ] || ! bash "$here/fetch.sh" "site-$key" "$run" "$work/stored" </dev/null ||
    ! tar -xf "$work/stored/site.tar" -C "$from"; then
    lost "$name" "no stored build of $key"
    run=
    continue
  fi
  rm -rf "$work/stored"
  run=
  bash "$here/lay.sh" "$from" "$name" "$site" "$key" || lost "$name" 'its files do not go with those of the live page'
  rm -rf "$from"
done < <(sed '/^#/d' "$list")
exit 0
