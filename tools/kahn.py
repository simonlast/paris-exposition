"""Record every Albert-Kahn colour photograph of the 1925 exhibition.

Auguste Léon's plates come from the open data portal of the Hauts-de-Seine,
with the museum's own captions, dates and licence. Roger Dumas's are published
on Commons under CC BY-SA, so each file page is read for its terms.
Run from the repository root. Pictures and pages are cached in research/raw.
Writes research/raw/kahn/records.json, which tools/kahnPlaces.py assigns to places.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote
import json, re, time
import requests
from bs4 import BeautifulSoup

cache = Path('research/raw/kahn')
cache.mkdir(parents=True, exist_ok=True)
session = requests.Session()
session.headers.update({'User-Agent': 'Paris1925Atlas/0.1 (https://github.com/simonlast/paris-exposition)'})
portal = 'https://opendata.hauts-de-seine.fr/api/explore/v2.1/catalog/datasets/archives-de-la-planete'
key = lambda s: 'A' + s.replace(' ', '').upper().lstrip('A')

def keep(path, url, pause=0, **options):
    if not path.exists():
        for attempt in range(4):
            time.sleep(pause)
            r = session.get(url, timeout=90, **options)
            if r.status_code in (429, 503):
                time.sleep(20 * (attempt + 1))
                continue
            r.raise_for_status()
            path.write_bytes(r.content)
            break
        else:
            raise RuntimeError('Refused: ' + url)
    return path

listing = keep(cache / 'portal.json', portal + '/exports/json', params={
    'where': 'search(mission_serie,"Exposition internationale des Arts Décoratifs et Industriels modernes Paris 1925")'})
rows = {key(r['numero_d_inventaire']): r for r in json.loads(listing.read_text())}
index = {p['id']: p for p in json.loads(Path('public/data/images.json').read_text())
         if p['collection'] == 'Albert-Kahn'}
print(len(rows), 'in open data,', len(index), 'in the Commons index')
records = {}

def leon(item):
    id, r = item
    photo = r['photo_ftp']
    if 'CC-00' not in r['licence_reutilisation_1']: return print('Other licence', id)
    if not photo: return print('No picture', id)
    keep(cache / (id + '.jpg'), photo['url'])
    records[id] = dict(title=r['legende_revisee'] or r['legende_originale_titre'], subjects=r['sujets'] or '',
        maker=', '.join(r['operateur'] or []), date=r['date_de_prise_de_vue'], licence='CC0 1.0', large=photo['url'],
        link=index[id].get('museum') or index[id]['url'] if id in index else photo['url'])

with ThreadPoolExecutor(6) as pool: list(pool.map(leon, rows.items()))
print(len(records), 'from open data', flush=True)
for id, p in index.items():
    if id in rows: continue
    if p.get('license'):
        records[id] = dict(title=p['title'], subjects='', maker=p['author'], date=p['date'], licence=p['license'], link=p.get('museum') or p['url'])
        continue
    s = BeautifulSoup(keep(cache / (id + '.html'), p['url'], .7).read_bytes(), 'html.parser')
    table = s.select('table.fileinfotpl-type-artwork tr')
    fields = {t.find(['th', 'td']).get_text(' ', strip=True): t.find_all(['th', 'td'])[-1].get_text(' ', strip=True) for t in table if t.find('td')}
    terms = ' '.join(i.text for i in s.select('.licensetpl'))
    licence = 'CC0 1.0' if 'CC0' in terms else 'CC BY-SA 4.0' if 'Attribution-Share Alike 4.0' in terms else None
    if not licence or 'Author' not in fields:
        print('Unclear terms', id, flush=True)
        continue
    record = s.select_one('a[href^="https://collections.albert-kahn.hauts-de-seine.fr/document/"]')
    picture = s.select_one('#file img')['src']
    keep(cache / (id + '.jpg'), picture, .7)
    records[id] = dict(title=p['title'], subjects='', maker=fields['Author'], date=fields.get('Date', ''),
        licence=licence, large=picture.split('?')[0], link=record['href'] if record else p['url'])
(cache / 'records.json').write_text(json.dumps(records, ensure_ascii=False, indent=1))
print(len(records), 'records')
