#!/usr/bin/env bash
# Fetches every file of a new release once, so that the first visitor finds them close by and
# doesn't wait while they come from where they are kept (76 s instead of 12 after release 47).
#   bash tools/publish/warm.sh <folder of assets>
# Each region keeps files of its own, so this helps most near the machine it runs on. A file that
# fails here stops nothing: the page asks for it again.
set -uo pipefail
site=https://simonlast.org/paris-exposition/assets
begin=$SECONDS
find "$1" -type f -printf '%f\n' |
  xargs -P 16 -I{} curl -sS --retry 2 --max-time 90 -o /dev/null -w '%{http_code} %{time_total} %{size_download}\n' "$site/{}" |
  awk '{ n++; mb += $3 / 1e6; if ($1 != 200) bad++; if ($2 > 5) slow++; if ($2 > most) most = $2 }
    END { printf "%d files, %d MB, %d failed, %d took over 5 s, the longest %.1f s\n", n, mb, bad, slow, most }'
echo "In $((SECONDS - begin)) s"
