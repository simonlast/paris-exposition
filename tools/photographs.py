"""Build reference index and fetch the curated, rights-checked subset from Commons."""
from index import *
from urllib.parse import quote

selected="""A45530 A47957S A47958S A47104S A73764X A47102S A45486 A45587S A45506 A47095 A45593S
A47195 A45561S A45489 A45415 A45557S A45494 A45579S A45514 A45549S A45677 A45411S A47212S A45712S A45526 A45403 A45402 A45568S A47967S A45492 A46215S A45420S A45418 A73765X A46143S A47114 A47055S A47971S A47154 A47103S A45499S A45551 A45687 A48011 A45625S A46733S A46185 A47122S A45562S A45572S A45578S A47959S A47977S A45590 A46181X A45570 A47105S A45594S A45532S A46166S A47094X A45517S A46182S A47214S A47063S A45421S A45595S A47978S A45678S A46334S A45691 A47152S A46723S A47129S A47175S A45571X A47182S A47127S A46176S A47190S""".split()
items=[]
dest=Path('public/photos')
dest.mkdir(exist_ok=True)
for title,(category,_) in json.loads((cache/'images.json').read_text()).items():
    ref=re.search(r' - (A\d+[SX]*)\.jpg$',title)
    key=ref[1] if ref else None
    url=host+'/wiki/File:'+quote(title.replace(' ','_'))
    items.append(dict(id=key or str(len(items)),title=title,collection=category,url=url))

for key in selected:
    item=next((i for i in items if i['id']==key),None)
    if not item:print('not found',key);continue
    try:
        s=page(key+'.html',item['url'])
        table=s.select('table.fileinfotpl-type-artwork tr')
        fields={tr.find(['th','td']).get_text(' ',strip=True):tr.find_all(['th','td'])[-1].get_text(' ',strip=True) for tr in table if tr.find('td')}
        details=' '.join(i.text for i in s.select('.licensetpl'))
        lic='CC0 1.0' if 'CC0' in details else 'CC BY-SA 4.0' if 'Attribution-Share Alike 4.0' in details else None
        if not lic or 'Author' not in fields:
            print('skip',key,str(fields.keys())[:140],details[:70],flush=True);continue
        path=dest/(key+'.jpg')
        if not path.exists():
            url=s.select_one('#file img')['src']
            time.sleep(.65)
            r=session.get(url,timeout=35);r.raise_for_status()
            if not r.content.startswith(b'\xff\xd8'):raise ValueError('Expected JPEG')
            path.write_bytes(r.content)
        record=s.select_one('a[href^="https://collections.albert-kahn.hauts-de-seine.fr/document/"]')
        item.update(license=lic,author=fields['Author'],date=fields.get('Date',''),museum=record['href'] if record else '')
        print(key,lic,item['author'][:35],item['date'][:35],flush=True)
    except Exception as e:print(key,str(e)[:150],flush=True)
items.sort(key=lambda i:selected.index(i['id']) if 'license' in i else len(selected))
save('images',items)
