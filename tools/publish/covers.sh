#!/usr/bin/env bash
# The name under which a check keeps its pass: a sum over the files it can notice.
# While that stays the same, a new run takes the pass over instead of checking again,
# so a check that was cut off runs alone.
#   bash tools/publish/covers.sh <check> <its command>
# The unit tests and the asset check also read notes, so they cover every file. The
# others cover all but notes, workflows and unit tests. stale and assets compare with
# the commit before, so that one counts for them too.
set -euo pipefail
case "$1" in
  unit-* | assets) skip='^$' ;;
  *) skip='(\.md$|^\.github/|^tests/[^/]*\.test\.mjs$)' ;;
esac
{
  echo "$2"
  case "$1" in stale | assets) git rev-parse 'HEAD^1^{tree}' ;; esac
  git ls-tree -r --full-tree HEAD | awk -F'\t' -v skip="$skip" '$2 !~ skip'
} | sha256sum | cut -c1-16
