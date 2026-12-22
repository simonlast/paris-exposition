"""Shrink the views that a release changed. Called by tools/record.mjs.

Reads [{id, drawn, last, out}] and prints the ids it wrote. A view that looks
the same as its last kept picture is skipped, so the record stays small.
"""
import json
import sys

from PIL import Image, ImageChops, ImageStat

LONG = 480
# Mean difference in levels of 255. Redrawing one build twice gives far less.
SAME = 1.2

written = []
for job in json.load(sys.stdin):
    new = Image.open(job['drawn']).convert('RGB')
    new.thumbnail((LONG, LONG), Image.LANCZOS)
    if job.get('last'):
        old = Image.open(job['last']).convert('RGB').resize(new.size)
        if sum(ImageStat.Stat(ImageChops.difference(old, new)).mean) / 3 < SAME:
            continue
    new.save(job['out'], quality=72, method=6)
    written.append(job['id'])
print(json.dumps(written))
