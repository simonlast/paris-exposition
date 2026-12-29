#!/bin/bash
# How much the line to the shapes' home carries, without a browser: the same 87 files each time.
# Prints for each way MB, seconds, MB a second and how many Cloudflare had close by. Under a minute at 10 MB/s.
#   bash line-test.sh
here=$(cd "$(dirname "$0")" && pwd); home=https://paris-exhibition-shapes.simonlast.org
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
now() { perl -MTime::HiRes=time -e 'printf "%.3f", time'; }
run() { # name, processes, curl options
  local name=$1 many=$2; shift 2
  local a=$(now) p
  for ((p = 0; p < many; p++)); do
    awk -v n="$many" -v p="$p" -v h="$home" 'NR % n == p { printf "url = \"%s/%s\"\noutput = \"/dev/null\"\n", h, $1 }' "$here/line-files.txt" > "$tmp/$p.cfg"
    curl -s -m 40 --parallel --parallel-immediate -K "$tmp/$p.cfg" "$@" -w '%{size_download} %{http_version} %header{cf-cache-status} %header{cf-ray} %{time_starttransfer} %{time_total} %{url_effective}\n' > "$tmp/$p.out" &
  done
  wait
  cat "$tmp"/*.out | awk -v n="$name" -v t="$(perl -e "print $(now) - $a")" '{ mb += $1 / 1e6; hit += $3 == "HIT"; v = $2; split($4, r, "-"); at[r[2]]; if ($5 > first) first = $5; if ($6 > last) { last = $6; who = $7 } }
    END { printf "%-34s %3d files %6.1f MB %5.2f s %5.1f MB/s, %d HIT, HTTP/%s,", n, NR, mb, t, mb / t, hit, v; for (c in at) printf " %s", c
      sub(/.*\//, "", who); printf ", latest first byte %.2f s, slowest file %.2f s %s\n", first, last, who }'
  rm -f "$tmp"/*
}
run 'as it is found, one connection' 1 --http2 --parallel-max 60
for round in 1 2; do
  run 'one connection' 1 --http2 --parallel-max 60
  run 'three connections' 3 --http2 --parallel-max 20
  run 'six connections' 6 --http2 --parallel-max 10
done
