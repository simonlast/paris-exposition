#!/usr/bin/env bash
# Lays one built site into another as a second page, `<name>.html`. Scripts and all else in assets/ are named by
# what is in them, so they lie side by side. Other files are shared, so one that both have must be the
# same. Checks that before anything is copied.
#   bash tools/publish/lay.sh <built site> <name> <into> <build>
set -euo pipefail
from=$1 name=$2 into=$3 build=$4
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
(cd "$from" && find . -type f ! -path ./index.html ! -path ./release.json ! -path ./away.txt | LC_ALL=C sort) > "$work/all"
wrong=0
: > "$work/new"
while read -r file; do
  if [ ! -e "$into/$file" ]; then echo "$file" >> "$work/new"
  elif ! cmp -s "$from/$file" "$into/$file"; then
    echo "Differs from the live page's: $file"
    wrong=1
  fi
done < "$work/all"
[ "$wrong" = 0 ] || exit 1
# GitHub takes no site over 1 GB, and a trial must not keep the live page from going out.
all=$(( $(du -sm "$into" | cut -f1) + $(tr '\n' '\0' < "$work/new" | (cd "$from" && du -cm --files0-from=- 2>/dev/null || echo 0) | tail -1 | cut -f1) ))
[ "$all" -lt "${MOST:-950}" ] || { echo "The site would have $all MB"; exit 1; }
# It asks for its own mark, or it would take the live page for a newer version of itself.
sed "s#\./release\.json#./$name.json#g" "$from/index.html" > "$work/page"
grep -qF "./$name.json" "$work/page" || { echo 'The page does not ask which version is live'; exit 1; }
tar -C "$from" -cf - -T "$work/new" | tar -C "$into" -xf -
cp "$work/page" "$into/$name.html"
printf '{"build":"%s"}' "$build" > "$into/$name.json"
echo "$name.html shows $build, with $(wc -l < "$work/new") files of its own. The site is $(du -sm "$into" | cut -f1) MB now, of 1000."
