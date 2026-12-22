#!/usr/bin/env bash
# Wait until visitors get a build, then open its page and its first script.
#   bash tools/publish/live.sh <build>
set -uo pipefail
site=https://simonlast.org/paris-exposition
for _ in {1..30}; do
  live=$(curl -fsS --max-time 10 "$site/release.json?$RANDOM$RANDOM" | sed -n 's/.*"build":"\([0-9a-f]*\)".*/\1/p')
  if [ "$live" = "$1" ]; then
    script=$(curl -fsS --max-time 20 "$site/index.html?v=$1-$RANDOM" | grep -oE 'assets/index-[^"]*\.js' | head -1)
    [ -n "$script" ] && curl -fsS --max-time 20 -o /dev/null "$site/$script" && { echo "$1 is live"; exit 0; }
  fi
  sleep 5
done
echo "::error::$site still shows ${live:-nothing}, not $1"
exit 1
