"""Read the terms of the indexed Commons files that are not Albert-Kahn's.

Run from the repository root. Pages and pictures are cached in research/raw/commons.
Writes research/raw/commons/records.json for review. It places nothing by itself.
"""
from pathlib import Path
import json, re, time
import requests
from bs4 import BeautifulSoup

cache = Path('research/raw/commons')
cache.mkdir(parents=True, exist_ok=True)
session = requests.Session()
session.headers.update({'User-Agent': 'Paris1925Atlas/0.1 (https://github.com/simonlast/paris-exposition)'})
def keep(path, url):
    for attempt in range(4):
        if path.exists(): return path
        time.sleep(1)
        r = session.get(url, timeout=60)
        if r.status_code in (429, 503):
            time.sleep(25 * (attempt + 1))
            continue
        r.raise_for_status()
        path.write_bytes(r.content)
    return path
out = {}
for p in json.loads(Path('public/data/images.json').read_text()):
    if p['collection'] == 'Albert-Kahn' or p.get('license'): continue
    id = p['id']
    try:
        s = BeautifulSoup(keep(cache / (id + '.html'), p['url']).read_bytes(), 'html.parser')
        fields = {}
        for tr in s.select('table[class*=fileinfotpl] tr'):
            c = tr.find_all(['th', 'td'])
            if len(c) > 1: fields[c[0].get_text(' ', strip=True)] = c[-1].get_text(' ', strip=True)[:400]
        terms = ' '.join(i.get_text(' ', strip=True) for i in s.select('.licensetpl, .licensetpl_short'))
        img = s.select_one('#file img')
        if img: keep(cache / (id + '.jpg'), img['src'].split('?')[0])
        out[id] = dict(title=p['title'], collection=p['collection'], url=p['url'], fields=fields, terms=terms[:300], large=img['src'].split('?')[0] if img else None)
    except Exception as e: print(id, e, flush=True)
(cache / 'records.json').write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(len(out), 'records')
