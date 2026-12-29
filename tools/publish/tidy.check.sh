#!/usr/bin/env bash
# Reads only. Says whether what the last releases name, in any form, is still in the bucket.
set -euo pipefail
export AWS_ACCESS_KEY_ID=$R2_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY=$R2_SECRET_ACCESS_KEY AWS_DEFAULT_REGION=auto
here=$(cd "$(dirname "$0")" && pwd); work=$(mktemp -d)
aws s3api list-objects-v2 --bucket paris-exhibition --endpoint-url "$(cat "$here/bucket.txt")" --query 'Contents[].[Key,Size,LastModified]' --output text > "$work/there"
gh api "repos/$GITHUB_REPOSITORY/actions/artifacts?name=live-assets&per_page=11" --jq '.artifacts[]|select(.expired|not)|[.workflow_run.id,.workflow_run.head_sha]|@tsv' > "$work/live"
while read -r run commit; do
  bash "$here/fetch.sh" live-assets "$run" "$work/r" </dev/null
  python3 -I - "$work/r" "$work/there" "$commit" <<'P'
import sys,os,re,gzip,collections
root,there,commit=sys.argv[1:]
keys={l.split('\t')[0] for l in open(there)}
hashes={m for k in keys for m in re.findall(r'[0-9a-f]{20}',k)}
own=set();text=[]
for d,_,fs in os.walk(root):
  for f in fs:
    p=os.path.join(d,f);own.add(f);b=open(p,'rb').read()
    if b[:2]==b'\x1f\x8b':
      try:b=gzip.decompress(b)
      except Exception:pass
    text.append((os.path.relpath(p,root),b))
gone=collections.Counter();n=set()
for f,b in text:
  for m in re.finditer(rb'(?<![0-9a-f])([0-9a-f]{20})(?![0-9a-f])(.{0,8})',b,re.S):
    h=m[1].decode();n.add(h)
    if h not in hashes: gone[(f[-60:],b[max(0,m.start()-30):m.end()])]+=1
paths=set()
for f,b in text: paths|={x.decode() for x in re.findall(rb'(?:shapes|public|sculpture|paintings|assets|surfaces|light|plates)/[\w./-]+?\.(?:bin|webp|jpe?g|png|light|ktx2)',b)}
lost=[p for p in paths if p not in keys and os.path.basename(p) not in own and p.split('/',1)[-1] not in keys]
print(commit[:8],len(n),'hashes named, gone',len(gone),'| paths',len(paths),'neither here nor there',len(lost))
odd=sorted({k[1][-20:].decode() for k in gone if len(set(k[1][-20:]))>9})
print('   not in the bucket, and random enough to be a name:',odd,[k for k in gone if k[1][-20:].decode() in odd][:8])
P
done < "$work/live"
echo "Bucket:"; awk -F'\t' '{n++;s+=$2} $3>"2026-12-29T16:46"{l++;t+=$2} END{print n,"files",s/1e6,"MB; sent since the cleanup",l,t/1e6,"MB"}' "$work/there"
