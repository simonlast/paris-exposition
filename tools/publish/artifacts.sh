#!/usr/bin/env bash
# List the stored files with one name, newest first: id, run and time. A fork's
# run can store files here too, and those never count.
#   bash tools/publish/artifacts.sh <name> [branch]
set -euo pipefail
gh api "repos/$GITHUB_REPOSITORY/actions/artifacts?name=$1&per_page=100" --jq "
  [.artifacts[] | select(.expired | not)
    | select(.workflow_run.head_repository_id == .workflow_run.repository_id)
    | select(\"${2:-}\" == \"\" or .workflow_run.head_branch == \"${2:-}\")]
  | sort_by(.created_at) | reverse | .[]
  | \"\(.id) \(.workflow_run.id) \(.created_at | fromdateiso8601)\""
