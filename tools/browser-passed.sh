#!/usr/bin/env bash
# Print true if the browser journeys already passed on exactly these files in a
# run of this repository. A fork's run never counts. Any doubt prints false.
set -uo pipefail
tree=$(git rev-parse 'HEAD^{tree}')
found=$(gh api "repos/${GITHUB_REPOSITORY}/actions/artifacts?name=browser-passed-$tree" --jq \
  '[.artifacts[] | select(.expired | not) | select(.workflow_run.head_repository_id == .workflow_run.repository_id)] | length') || found=0
[[ "$found" =~ ^[1-9][0-9]*$ ]] && echo true || echo false
