"""Brings the light that lies in the bucket into public/light/plates, where a page on a
machine of its own may read it. src/archive/surveys/lightPlates.json then names those files; don't commit it.

    python3 tools/light/plate/fetch.py
"""
import json, os, urllib.request
from concurrent.futures import ThreadPoolExecutor

FOLDER, LIST = 'public/light/plates', 'src/archive/surveys/lightPlates.json'
told = json.load(open(LIST))
os.makedirs(FOLDER, exist_ok=True)


def fetch(job):
    photo, mark, part = job
    # The bucket turns away Python's own name.
    asked = urllib.request.Request(f"{told['home']}{photo}-{mark}-{part}.webp", headers={'User-Agent': 'plates'})
    with urllib.request.urlopen(asked, timeout=60) as answer, open(f'{FOLDER}/{photo}-{part}.webp', 'wb') as f:
        f.write(answer.read())


jobs = [(p, m, part) for p, m in told['photos'].items() if m for part in ('sky', 'sun', 'depth')]
with ThreadPoolExecutor(16) as pool:
    list(pool.map(fetch, jobs))
told['photos'] = dict.fromkeys(told['photos'], '')
with open(LIST, 'w') as f:
    f.write(json.dumps(told, indent=2) + '\n')
print(len(jobs) // 3, 'photographs brought here')
