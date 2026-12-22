"""Build reference index and fetch the curated, rights-checked subset from Commons."""
from index import *
from PIL import Image
from urllib.parse import quote

selected="""A45530 A47957S A47958S A47104S A73764X A47102S A45486 A45587S A45506 A47095 A45593S A46194S
A47195 A45561S A45489 A45415 A45557S A45494 A45579S A45514 A45549S A45677 A45411S A47212S A45712S A45526 A45403 A45402 A45568S A47967S A45492 A46215S A45420S A45418 A73765X A46143S A47114 A47055S A47971S A47154 A47103S A45499S A45551 A45687 A48011 A45625S A46733S A46185 A47122S A45562S A45572S A45578S A47959S A47977S A45590 A46181X A45570 A47105S A45594S A45532S A46166S A47094X A45517S A46182S A47214S A47063S A45421S A45595S A47978S A45678S A46334S A45691 A47152S A47153S A46723S A47129S A47175S A45571X A47182S A47127S A46176S A47190S""".split()
# The Rol scans have no Kahn accession number. Match their stable BnF identifiers.
rol = {'btv1b53145055r': '21 April 1925', 'btv1b53145086f': '21 April 1925', 'btv1b53145516f': '28 April 1925'}
selected += 'A45534 A45536 A45525 A46150S A47136S A47096S'.split()
masters = set('A73765X A45420S A47195 A47154 A45530 A47104S A73764X A47102S A47152S A47153S A45587S'.split() + selected[-6:])
selected.append('A45588S')
masters.add('A45588S')
selected.append('A47099')
masters.add('A47099')
masters.add('A45572S')
selected += ['A46137S', '696']
masters.update(['A46137S','696','A45593S','A47967S','A45590','A45499S','A45532S','A47095'])
items=[]
dest=Path('public/photos')
(dest/'full').mkdir(exist_ok=True,parents=True)
for title,(category,_) in json.loads((cache/'images.json').read_text()).items():
    ref=re.search(r' - (A\d+[SX]*)\.jpg$',title)
    key=ref[1] if ref else None
    url=host+'/wiki/File:'+quote(title.replace(' ','_'))
    items.append(dict(id=key or str(len(items)),title=title,collection=category,url=url))

for ark in rol:
    photo, = [i for i in items if ark in i['title']]
    selected.append(photo['id'])
    masters.add(photo['id'])

# This earlier bridge study is outside the exhibition categories.
# Append it after assigning the stable numerical Rol identifiers.
selected.append('PH2641')
masters.add('PH2641')
items.append(dict(id='PH2641',title='Pont des Invalides, Paris, PH2641.jpg',
                  collection='Musée Carnavalet, Paris Musées',
                  url=host+'/wiki/File:Pont_des_Invalides,_Paris,_PH2641.jpg'))

# The awning at the southern end of the western row.
selected.append('A73232XS')
masters.add('A73232XS')

def fetch(path,url):
    if path.exists():return
    time.sleep(.65)
    r=session.get(url,timeout=50);r.raise_for_status()
    if not r.content.startswith(b'\xff\xd8'):raise ValueError('Expected JPEG')
    path.write_bytes(r.content)

for key in selected:
    item=next((i for i in items if i['id']==key),None)
    if not item:print('not found',key);continue
    try:
        s=page(key+'.html',item['url'])
        table=s.select('table.fileinfotpl-type-artwork tr')
        fields={tr.find(['th','td']).get_text(' ',strip=True):tr.find_all(['th','td'])[-1].get_text(' ',strip=True) for tr in table if tr.find('td')}
        details=' '.join(i.text for i in s.select('.licensetpl'))
        lic='CC0 1.0' if 'CC0' in details else 'CC BY-SA 4.0' if 'Attribution-Share Alike 4.0' in details else None
        ark=next((a for a in rol if a in item['title']),None)
        if key == 'PH2641':
            if lic != 'CC0 1.0' or 'Collard' not in s.get_text():
                raise ValueError('Recheck Carnavalet attribution and licence')
            item.update(license=lic,author='Augustin-Hippolyte Collard',date='1851–1861',
                        museum='https://www.parismuseescollections.paris.fr/fr/musee-carnavalet/oeuvres/pont-des-invalides-paris')
        elif key == '696':
            if 'Public domain' not in details or 'Cormault' not in s.get_text() or 'Porte d' not in item['title']:
                raise ValueError('Recheck gate postcard, publisher and public domain mark')
            item.update(license='Public domain',date='1925',author='Éditions artistiques LIP · J. Cormault, Paris',
                        collection='Paris & ses Merveilles')
        elif ark:
            if 'Public domain' not in details or 'Agence Rol' not in s.get_text():
                raise ValueError('Recheck public domain and agency')
            item.update(license='Public domain',author='Agence Rol',date=rol[ark],
                        collection='BnF · Gallica',museum='https://gallica.bnf.fr/ark:/12148/'+ark)
        else:
            if not lic or 'Author' not in fields:raise ValueError('Missing author or licence')
            record=s.select_one('a[href^="https://collections.albert-kahn.hauts-de-seine.fr/document/"]')
            item.update(license=lic,author=fields['Author'],date=fields.get('Date',''),museum=record['href'] if record else '')
        fetch(dest/(key+'.jpg'),s.select_one('#file img')['src'])
        if key in masters:
            path=dest/'full'/(key+'.jpg')
            fetch(path,s.select_one('.fullImageLink a')['href'].split('?')[0])
            with Image.open(path) as img:
                item['scan']=img.size
                img.verify()
        print(key,lic,item['author'][:35],item['date'][:35],flush=True)
    except Exception as e:raise RuntimeError(key) from e
items.sort(key=lambda i:selected.index(i['id']) if 'license' in i else len(selected))
save('images',items)
