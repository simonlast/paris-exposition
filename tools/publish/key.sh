#!/usr/bin/env bash
# The name of a build: twelve digits that depend only on the files a visitor
# receives. Notes, tests and tools do not change it.
#   bash tools/publish/key.sh [commit]
set -euo pipefail
git ls-tree -r --full-tree "${1:-HEAD}" |
  awk -F'\t' '$2 !~ /\.md$/ && $2 !~ /^(tests|tools|\.github)\//' |
  sha256sum | cut -c1-12
