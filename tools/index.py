"""Run from repo root. Cache catalogue pages, never overwrite a good page with an error."""
from pathlib import Path
import json, time, re
from urllib.parse import unquote, urljoin
import requests
from bs4 import BeautifulSoup

cache = Path('research/raw')
cache.mkdir(parents=True, exist_ok=True)
output = Path('public/data')
session = requests.Session()
session.headers.update({'User-Agent':'Paris1925Atlas/0.1 (https://github.com/simonlast/paris-exposition)'})
host='https://commons.wikimedia.org'

def page(key,url):
    path=cache/key
    if not path.exists():
        time.sleep(.75)
        response=session.get(url,timeout=35)
        response.raise_for_status()
        path.write_bytes(response.content)
    return BeautifulSoup(path.read_bytes(),'html.parser')

def save(name, data, directory=output):
    print(name,len(data),flush=True)
    (directory/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=1)+'\n')

def images():
    main=page('main',host+'/wiki/Category:Exposition_internationale_des_Arts_d%C3%A9coratifs_et_industriels_modernes')
    categories={a.text:host+a['href'] for a in main.select('#mw-subcategories a[href^="/wiki/Category:"]')}
    items={}
    for cat,url in sorted(categories.items(),key=lambda x:'Albert-Kahn' not in x[0])+[('General',None)]:
        if cat.startswith(('1925,','Hommage')): continue
        key='kahn' if 'Albert-Kahn' in cat else re.sub(r'[^a-zA-Z0-9]','',cat)[:70]
        for n in range(20):
            try: s=page(key+(str(n) if n else ''),url) if url else main
            except requests.RequestException as e:
                print(e);break
            for box in s.select('.gallerybox'):
                a=box.select_one('a[href^="/wiki/File:"]')
                if not a or not box.img:continue
                file=unquote(a['href'].split('File:')[1]).replace('_',' ')
                if file in items:continue
                items[file]=[cat if key!='kahn' else 'Albert-Kahn',box.img['src'].split('?')[0]]
            print(key,n,len(items),flush=True)
            more=s.find('a',string='next page')
            if not more:break
            url=urljoin(host,more['href'])
    save('images',items,cache)

def plates():
    records=[]
    for vol in range(1,14):
        url=f'https://cnum.cnam.fr/pgi/redir.php?ident=4XAE94.{vol}&onglet=i'
        try:s=page(f'volume{vol}',url)
        except requests.RequestException as e:print(e);continue
        for a in s.select('a[id^="ill-"]'):
            label=' '.join(a.stripped_strings)
            if not re.search(r'(planche|figure|fig\.|pl\.)',label,re.I):continue
            records.append([vol,label,urljoin(url,a['href'])])
    save('plates',records)
if __name__=='__main__':
    images()
    plates()
