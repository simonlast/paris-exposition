#!/usr/bin/env bash
# Sends the stored light of the walk to the bucket that also holds the shapes. A file is named
# by what is in it, so old ones stay for visitors with an older page.
#
#   R2_ACCESS_KEY_ID=.. R2_SECRET_ACCESS_KEY=.. bash tools/publish/light.sh FOLDER [folder there] [bucket]
#
# The soft light of the walk goes to `surfaces` (docs/soft-light.md). `light` holds what releases before 54 used.
set -euo pipefail
from=$1 to=${2:-surfaces} bucket=${3:-paris-exhibition}
export AWS_ACCESS_KEY_ID=$R2_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY=$R2_SECRET_ACCESS_KEY AWS_DEFAULT_REGION=auto
home=(--endpoint-url "$(cat "$(dirname "$0")/bucket.txt")")
aws configure set default.s3.max_concurrent_requests 20
aws s3 sync "$from" "s3://$bucket/$to" "${home[@]}" --size-only --no-progress --only-show-errors \
  --content-type application/octet-stream --cache-control 'public, max-age=31536000, immutable'
aws s3api list-objects-v2 --bucket "$bucket" --prefix "$to/" "${home[@]}" --query 'Contents[].Key' --output text |
  tr '\t' '\n' | sed "s|^$to/||" | sort > /tmp/there
missing=$(ls "$from" | sort | comm -23 - /tmp/there | wc -l)
echo "$(ls "$from" | wc -l) files of light, $missing missing"
[ "$missing" = 0 ]
