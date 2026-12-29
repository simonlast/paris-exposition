#!/usr/bin/env bash
# Puts the files that tools/entrance/lay.mjs laid out on a branch of their own, from which
# .github/workflows/shapes.yml sends them to the shapes' home, as a Mac has no keys for that. Leaves the
# checkout and its branch as they are. Delete the branch once the job is done.
#   bash tools/entrance/send.sh [branch]
set -euo pipefail
branch=${1:-claude/entrance-files-$(git rev-parse --short HEAD)}
export GIT_INDEX_FILE=$(mktemp -u)
trap 'rm -f "$GIT_INDEX_FILE"' EXIT
git read-tree HEAD
# Only the entrance's own, as a build may have laid out thousands more.
grep -oE '[0-9a-f]{20}\.bin' tools/entrance/made.json | sed 's|^|dist-shapes/|' | xargs git add -f
commit=$(git commit-tree "$(git write-tree)" -p HEAD -m 'Files of a ready-made entrance [send made]')
git push origin "$commit:refs/heads/$branch"
echo "On its way from $branch. The job is \"Home of the shapes\"."
