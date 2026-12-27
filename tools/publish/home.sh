#!/usr/bin/env bash
# Whether the home of the shapes works: the keys, the bucket, the address and who may read.
# Sends one tiny file, reads it back as the site would, and takes it away again. The log of
# a run is public, so of an error only its name is told. Then says how full the bucket is.
#   R2_ACCESS_KEY_ID=.. R2_SECRET_ACCESS_KEY=.. bash tools/publish/home.sh [bucket] [address]
set -uo pipefail
bucket=${1:-paris-exhibition}
address=${2:-https://paris-exhibition-shapes.simonlast.org}
site=https://simonlast.org
bad=0
say() { echo "$1: $2"; [ "$2" = yes ] || bad=1; }
for name in R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY; do
  value=${!name:-}
  if [ -z "$value" ]; then say "$name is there" no
  elif [[ $value =~ [[:space:]] ]]; then say "$name is there" 'with a space or a line break in it'
  else say "$name is there" yes; fi
done
[[ ${R2_ACCESS_KEY_ID:-} =~ ^[0-9a-f]{32}$ ]] || say 'R2_ACCESS_KEY_ID looks like an access key' no
[[ ${R2_SECRET_ACCESS_KEY:-} =~ ^[0-9a-f]{64}$ ]] || say 'R2_SECRET_ACCESS_KEY looks like a secret access key' no
export AWS_ACCESS_KEY_ID=${R2_ACCESS_KEY_ID:-} AWS_SECRET_ACCESS_KEY=${R2_SECRET_ACCESS_KEY:-} AWS_DEFAULT_REGION=auto
home=(--endpoint-url "$(cat "$(dirname "$0")/bucket.txt")")
card() {
  local what=$1 told
  shift
  if told=$("$@" 2>&1 >/dev/null); then say "$what" yes; return 0; fi
  told=$(grep -oE '\([A-Za-z0-9]+\)|Could not connect|SSL|Invalid endpoint' <<<"$told" | head -1)
  say "$what" "no ${told:-(another error)}"
  return 1
}
name=check-$(date +%s).bin
echo 'one shape' > /tmp/one
card 'The keys may list the bucket' aws s3api list-objects-v2 --bucket "$bucket" --max-items 1 "${home[@]}"
if card 'The keys may write to it' aws s3api put-object --bucket "$bucket" --key "$name" --body /tmp/one \
  --content-type application/octet-stream --cache-control 'public, max-age=60' "${home[@]}"; then
  code=$(curl -sS -m 30 -H "Origin: $site" -D /tmp/heads -o /tmp/got -w '%{http_code}' "$address/$name" 2>/tmp/why) || true
  if [ "$code" = 200 ] && cmp -s /tmp/one /tmp/got; then say 'The address gives the file' yes
  else say 'The address gives the file' "no ($code $(grep -oE 'Could not resolve|SSL|timed out|refused' /tmp/why | head -1))"; fi
  allowed=$(tr -d '\r' < /tmp/heads 2>/dev/null | sed -n 's/^access-control-allow-origin: *//Ip')
  if [ "$allowed" = "$site" ] || [ "$allowed" = '*' ]; then say 'The site may read it' yes
  else say 'The site may read it' 'no (CORS rule)'; fi
  tr -d '\r' < /tmp/heads 2>/dev/null | grep -iE '^(cache-control|cf-cache-status|content-type):'
  card 'The file is taken away again' aws s3api delete-object --bucket "$bucket" --key "$name" "${home[@]}"
fi
# How full it is, as 10 GB are free: by folder, and what lies loose by the kind of its name.
aws s3api list-objects-v2 --bucket "$bucket" "${home[@]}" --query 'Contents[].[Size,LastModified,Key]' --output text 2>/dev/null |
  awk '{k=$3; if (k ~ /\//) sub(/\/.*/, "/", k); else {gsub(/[0-9a-f]{8,}/, "#", k); sub(/-[A-Za-z0-9_-]{8}\./, "-#.", k)}
    day=substr($2, 1, 10); n[k]++; b[k]+=$1; d[day]+=$1; all+=$1}
    END {for (k in b) if (b[k] > 1e6) printf "%8.0f MB in %6d files  %s\n", b[k]/1e6, n[k], k
      for (x in d) printf "%8.0f MB  of %s\n", d[x]/1e6, x
      printf "%8.0f MB in all\n", all/1e6}' | sort -k1,1nr | head -60
exit $bad
