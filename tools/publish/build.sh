#!/usr/bin/env bash
# Builds the site in dist, for the checks and for a release that has to be built again.
# With `home` filled in, the shapes are cut as well and laid out in dist-shapes.
#   VITE_BUILD=<key> bash tools/publish/build.sh
set -euo pipefail
# Where the shapes live (tools/publish/shapes.sh sends them there). An empty file, or an empty
# HOME_OF_SHAPES, gives a site without them, which draws as before Marquetry.
home=${HOME_OF_SHAPES-$(cat "$(dirname "$0")/../../src/loading/shapesHome.txt")}
if [ "${1:-}" = --home ]; then echo "$home"; exit 0; fi
if [ -n "$home" ]; then
  export MARQUETRY=1 SHAPES=$home
  touch "${TMPDIR:-/tmp}/began"
fi
npm run build
# Pieces that this build did not use are of earlier versions. Whoever keeps the folder for
# the next build should not keep those.
if [ -n "$home" ] && [ -n "${CI:-}" ]; then
  find node_modules/.cache/pieces -type f ! -newer "${TMPDIR:-/tmp}/began" -delete
fi
