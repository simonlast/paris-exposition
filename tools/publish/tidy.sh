#!/usr/bin/env bash
# Takes files out of the shapes' home that only old releases read. Permanent: a release older than
# the ones named here can't be put back as it was, because its shapes are gone. So this only lists,
# until tools/publish/tidy.txt holds the sum of just that list.
#
# Kept: whatever the newest releases and the build of this branch name, whatever the list of cut
# shapes names, anything younger than six hours, and every folder but two. light/ held the walk's first
# stored light, off since release 45. surfaces/ held its second, off since release 55, and of that
# folder tidy.keep.txt names what the soft light still reads.
#
#   R2_ACCESS_KEY_ID=.. R2_SECRET_ACCESS_KEY=.. GH_TOKEN=.. bash tools/publish/tidy.sh [releases]
set -euo pipefail
releases=${1:-3} bucket=paris-exhibition
here=$(cd "$(dirname "$0")" && pwd)
export AWS_ACCESS_KEY_ID=$R2_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY=$R2_SECRET_ACCESS_KEY AWS_DEFAULT_REGION=auto
home=(--endpoint-url "$(cat "$here/bucket.txt")")
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
name='[0-9a-f]{20}\.bin'

gh api "repos/$GITHUB_REPOSITORY/actions/artifacts?name=live-assets&per_page=$releases" \
  --jq '.artifacts[] | select(.expired | not) | [.workflow_run.id, .workflow_run.head_sha] | @tsv' > "$work/live"
[ "$(wc -l < "$work/live")" = "$releases" ] || { echo "::error::Fewer than $releases releases are stored"; exit 1; }
while read -r run commit; do
  bash "$here/fetch.sh" live-assets "$run" "$work/release" </dev/null
  grep -rhoE "$name" "$work/release" | sort -u > "$work/of"
  echo "Release ${commit:0:8} names $(wc -l < "$work/of") files"
  # One without any would mean that they are written differently now.
  [ "$(wc -l < "$work/of")" -gt 500 ] || { echo '::error::Too few to be right'; exit 1; }
  cat "$work/of" >> "$work/named"
done < "$work/live"

aws s3 cp "s3://$bucket/cuts.json" "$work/cuts.json" "${home[@]}" --only-show-errors
grep -oE "$name" "$work/cuts.json" | sort -u > "$work/of"
echo "The list of cuts names $(wc -l < "$work/of") files"
cat "$work/of" >> "$work/named"
grep -v '^#' "$here/tidy.keep.txt" >> "$work/named"
# The entrance that was made ready, which the page names only by its list.
cat "$here/../entrance/made.json" 2> /dev/null | grep -oE "$name" >> "$work/named" || true
sort -u "$work/named" -o "$work/named"

aws s3api list-objects-v2 --bucket "$bucket" "${home[@]}" --query 'Contents[].[Key,Size,LastModified]' \
  --output text | sort > "$work/there"
absent=$(cut -f1 "$work/there" | sort | comm -13 - "$work/named" | wc -l)
echo "$absent files that are named are not there"
since=$(date -u -d '6 hours ago' +%Y-%m-%dT%H:%M:%S)
awk -F '\t' -v since="$since" 'NR == FNR { named[$1]; next }
  $3 < since && ($1 ~ /^(light|surfaces)\// && !($1 in named) || ($1 ~ /^[0-9a-f]{20}\.bin$/ && !($1 in named)))' \
  "$work/named" "$work/there" > "$work/old"
awk -F '\t' '{ k = $1 ~ /\// ? substr($1, 1, index($1, "/")) : "shapes and build files"; n[k]++; mb[k] += $2 / 1e6 }
  END { for (k in n) printf "Old: %d files, %d MB, %s\n", n[k], mb[k], k }' "$work/old"
awk -F '\t' '{ mb += $2 / 1e6 } END { printf "In all: %d files, %d MB\n", NR, mb }' "$work/there"
[ -s "$work/old" ] || exit 0
cut -f1 "$work/old" > "$work/keys"
grep / "$work/old" | awk -F '\t' '{ printf "In a folder: %s, %d MB, %s\n", $1, $2 / 1e6, $3 }' || true
echo "Some of them: $(shuf -n 5 "$work/keys" | tr '\n' ' ')"
sum=$(sha256sum < "$work/keys" | cut -c1-16)
if [ "$sum" != "$(cat "$here/tidy.txt" 2>/dev/null)" ]; then
  echo "Nothing is deleted. The sum of this list is $sum"
  exit 0
fi
split -l 1000 "$work/keys" "$work/part-"
for part in "$work"/part-*; do
  jq -Rn '{ Objects: [inputs | { Key: . }], Quiet: true }' "$part" > "$work/part.json"
  aws s3api delete-objects --bucket "$bucket" "${home[@]}" --delete "file://$work/part.json"
done
aws s3api list-objects-v2 --bucket "$bucket" "${home[@]}" --query 'Contents[].[Key,Size]' --output text | sort > "$work/after"
awk -F '\t' '{ mb += $2 / 1e6 } END { printf "Deleted. Left: %d files, %d MB\n", NR, mb }' "$work/after"
lost=$(comm -12 <(cut -f1 "$work/there" | sort) "$work/named" | comm -23 - <(cut -f1 "$work/after" | sort) | wc -l)
echo "$lost files that are named are gone"
[ "$lost" = 0 ]
