#!/usr/bin/env bash
# The custom domain caches the page for four hours, and a cached page asks for the
# scripts of its own release. Add those of the release that is live now, and of any
# that was replaced in the last six hours. A lost download only costs a visitor
# with an old page a reload, so it never stops a release.
set -uo pipefail
here=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
name=live-assets
list=$(bash "$here/artifacts.sh" "$name" main) || list=
# The steps before these stored the whole site.
if [ -z "$list" ]; then name=github-pages; list=$(bash "$here/artifacts.sh" "$name" main) || list=; fi
replaced=$(date +%s)
while read -r _ run time; do
  [ -n "${run:-}" ] || continue
  [ "$replaced" -gt "$(($(date +%s) - 21600))" ] || break
  replaced=$time
  bash "$here/fetch.sh" "$name" "$run" "$work/old" </dev/null || continue
  if [ "$name" = github-pages ]; then tar -xf "$work/old/artifact.tar" -C "$work/old" ./assets; mv "$work/old/assets"/* "$work/old/"; fi
  before=$(find dist/assets -type f | wc -l)
  find "$work/old" -maxdepth 1 -type f ! -name artifact.tar -exec cp --update=none {} dist/assets/ \;
  echo "Kept $(($(find dist/assets -type f | wc -l) - before)) files of run $run"
done <<< "$list"
exit 0
