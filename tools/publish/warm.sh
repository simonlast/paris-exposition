#!/usr/bin/env bash
# Fetches every file of a new release once, so that the first visitor finds them close by and
# doesn't wait while they come from where they are kept (76 s instead of 12 after release 47).
#   bash tools/publish/warm.sh <folder of assets>
# Each region keeps files of its own, so this helps most near the machine it runs on. A file that
# fails here stops nothing: the page asks for it again.
set -uo pipefail
site=https://simonlast.org/paris-exposition/assets
begin=$SECONDS
# The large ones stand in the shapes' home, by addresses written out in the scripts. The page asks
# for them from its own address, and so does this.
{
  # What still comes from the site itself.
  find "$1" -type f -printf "$site/%f\n" | { [ -s dist/away.txt ] && grep -vE '\.(webp|jpe?g|png|bin)$' || cat; }
  # Pictures and lists of numbers stand there too, and the build wrote down which (tools/home.mjs).
  cat dist/away.txt 2> /dev/null
  grep -rhoE "$(cat "$(dirname "$0")/../../src/loading/shapesHome.txt")/[0-9a-f]{20}\.bin" "$1" | sort -u
} |
  xargs -P 24 -I{} curl -sS --retry 2 --max-time 90 -H 'Origin: https://simonlast.org' -o /dev/null -w '%{http_code} %{time_total} %{size_download}\n' '{}' |
  awk '{ n++; mb += $3 / 1e6; if ($1 != 200) bad++; if ($2 > 5) slow++; if ($2 > most) most = $2 }
    END { printf "%d files, %d MB, %d failed, %d took over 5 s, the longest %.1f s\n", n, mb, bad, slow, most }'
echo "In $((SECONDS - begin)) s"
