#!/usr/bin/env bash
# The custom domain caches the page for four hours, and a cached page asks for the
# scripts of its own release. Add those of the release that is live now, and of any
# that was replaced in the last six hours. A lost download only costs a visitor
# with an old page a reload, so it never stops a release.
# The list of the first view (tools/makeFirst.mjs, twelve letters and digits) stays out: it takes
# 90 MB in every release, GitHub wants no more than 1 GB in all, and an old page does without it.
set -uo pipefail
here=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
list=$(bash "$here/artifacts.sh" live-assets main | sed 's/^/live-assets /') || list=
# Releases before 22 December 2026, 08:34 UTC, stored only the whole site.
list+=$'\n'$(bash "$here/artifacts.sh" github-pages main | awk '$3 < 1797928440 { print "github-pages", $0 }')
replaced=$(date +%s)
wanted=()
while read -r name _ run time; do
  [ -n "${run:-}" ] || continue
  [ "$replaced" -gt "$(($(date +%s) - 21600))" ] || break
  replaced=$time
  wanted+=("$name $run $work/$run")
done <<< "$list"
[ ${#wanted[@]} -gt 0 ] || exit 0
printf '%s\n' "${wanted[@]}" | xargs -P4 -L1 bash "$here/fetch.sh"
for entry in "${wanted[@]}"; do
  read -r name run old <<< "$entry"
  [ -d "$old" ] || continue
  if [ "$name" = github-pages ]; then
    tar -xf "$old/artifact.tar" -C "$old" ./assets
    old=$old/assets
  fi
  before=$(find dist/assets -type f | wc -l)
  find "$old" -maxdepth 1 -type f -regextype posix-extended \
    ! -regex '.*/[0-9a-f]{12}-[A-Za-z0-9_-]{8}\.bin' -exec cp --update=none {} dist/assets/ \;
  echo "Kept $(($(find dist/assets -type f | wc -l) - before)) files of run $run"
done
exit 0
