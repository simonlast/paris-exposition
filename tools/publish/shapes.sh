#!/usr/bin/env bash
# Sends the shapes and other large files in dist-shapes to their own home, a bucket at Cloudflare R2. A file is
# named by what is in it, so one that is there already is right, and old ones stay for
# visitors with an older page. Runs before the page that asks for them goes live.
#
#   R2_ACCESS_KEY_ID=.. R2_SECRET_ACCESS_KEY=.. bash tools/publish/shapes.sh [bucket]
set -euo pipefail
bucket=${1:-paris-exhibition}
[ -d dist-shapes ] || { echo 'No shapes of their own in this build'; exit 0; }
export AWS_ACCESS_KEY_ID=$R2_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY=$R2_SECRET_ACCESS_KEY AWS_DEFAULT_REGION=auto
home=(--endpoint-url "$(cat "$(dirname "$0")/bucket.txt")")
aws configure set default.s3.max_concurrent_requests 20
kinds=(bin:application/octet-stream webp:image/webp jpg:image/jpeg jpeg:image/jpeg png:image/png)
for kind in "${kinds[@]}"; do
  aws s3 sync dist-shapes "s3://$bucket" "${home[@]}" --size-only --no-progress --only-show-errors \
    --exclude '*' --include "*.${kind%%:*}" --content-type "${kind#*:}" \
    --cache-control 'public, max-age=31536000, immutable'
done
# Nothing may be missing when the page goes live.
aws s3api list-objects-v2 --bucket "$bucket" "${home[@]}" --query 'Contents[].Key' --output text |
  tr '\t' '\n' | LC_ALL=C sort > /tmp/there
find dist-shapes -type f -printf '%P\n' | LC_ALL=C sort > /tmp/here
missing=$(LC_ALL=C comm -23 /tmp/here /tmp/there | wc -l)
echo "$(wc -l < /tmp/here) files, $missing missing"
[ "$missing" = 0 ]
# Where each shape lies in them, for the next machine that would cut it (tools/cutBefore.mjs).
if [ -f dist-shapes.json ]; then
  # A list that names a file which is not there is no use: every shape would be cut again.
  absent=$(grep -oE '[0-9a-f]{20}\.bin' dist-shapes.json | LC_ALL=C sort -u | LC_ALL=C comm -23 - /tmp/there | wc -l)
  [ "$absent" = 0 ] || { echo "::error::The list of cut shapes names $absent files that are not there"; exit 1; }
  aws s3 cp dist-shapes.json "s3://$bucket/cuts.json" "${home[@]}" --only-show-errors \
    --content-type application/json --cache-control no-cache ||
    echo 'The list of cut shapes could not be sent. The next build cuts them again.'
fi
