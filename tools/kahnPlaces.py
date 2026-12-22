"""Assign the harvested photographs to places, by the museum's captions.

Reads research/raw/kahn/records.json and writes research/sources/albert-kahn.json.
The first matching rule wins. A caption that names two buildings lists both.
Anything unmatched is printed, so no photograph is dropped quietly.
"""
from pathlib import Path
import json, re

rules = [
    # Particular works come before the building that holds them.
    (r'Les Sports|Marret, Les', ['1', 'mural-sports']),
    (r'La Parure', ['1', 'mural-parure']),
    (r'Guillonnet, Les Jardins', ['1', 'mural-jardins']),
    (r"Panneau de l'Architecture", ['1', 'mural-architecture']),
    (r'La Pêche, de Jacques Gruber', ['1', 'glass-peche']),
    (r'Cour des métiers.*Panneaux', ['1', 'mural-metiers']),
    (r'Cour des métiers', ['1']),
    (r'Eveil du Printemps', ['statue-eveil']),
    (r'fontaine au bouc', ['fountain-bouc']),
    (r'Premier Miroir', ['statue-miroir']),
    (r'Hommage à Jean Goujon', ['19', 'statue-goujon']),
    (r'Les Perruches', ['19', 'mural-perruches']),
    (r'statue de Joseph Bernard', ['19', 'statue-bernard']),
    (r'statue en marbre.*Kuna', ['66', 'statue-kuna']),
    (r'cheminée de Dardé', ['69', 'relief-darde']),
    (r'Faune et nymphe', ['69', 'statue-sartorio']),
    (r'fontaine de Caracos', ['80']),
    (r'Lucienne Heuvelmans', ['94', 'statue-heuvelmans']),
    (r'Max Blondat', ['37', 'relief-blondat']),
    (r'fontaine centrale sculptée par Bouchard|fontaine en grés-cérame', ['37', 'garden-sevres']),
    (r'Fontaine en faïence du pavillon de la Grande', ['76', 'fountain-britain']),
    (r'armoiries de la Reine Elisabeth', ['76']),
    (r'Mosaïques? de la Classe VII|Galerie de marbre', ['7', 'mosaic-classe-7']),
    (r"Porte d'Or", ['7', 'gate-or']),
    (r'patio Bouchard|patio Joseph Bernard|Patio Bouchard|Patio Joseph Bernard', ['garden-vacherot', '8']),
    # Gardens.
    (r'Guevrekian|Jardin d.Eau et de lumière', ['garden-guevrekian']),
    (r'Jacques Greber', ['garden-greber']),
    (r'Jacques Lambert', ['garden-lambert']),
    (r'Vacherot et Riousse|jardin du pavillon Ruhlmann', ['garden-vacherot', '19']),
    (r'Nymphéas.*Ruhlmann|jardin de Laprade', ['37a', '19']),
    (r'Nymphéas', ['37a']),
    (r'Jardin des Oiseaux', ['garden-oiseaux']),
    (r'[Jj]ardin Moser', ['96', 'garden-moser']),
    (r'grandes urnes', ['37']),
    # Views naming two neighbours.
    (r'Mulhouse et le Pavillon du Rhône|Maison de Mulhouse et', ['17', '15']),
    (r'Pavillon de Mulhouse, le Jardin', ['17', '19', 'garden-vacherot']),
    (r'Süe et Mare et le Pavillon de Lyon', ['13', '15']),
    (r'Roubaix.*Nancy', ['16', '14']),
    (r"Clichy et du Bon March", ['44', '48']),
    (r'La tour de Bourgogne, le Pavillon des Diamantaires', ['36', '39', '6']),
    (r'La Maîtrise et galerie des Boutiques', ['40', '50']),
    (r'restaurant britannique|La Tamise', ['76-tamise', '78']),
    (r"Algérie et de Tunisie|Tunisie et de l'Algérie|Tunisie et Pavillon|Algérie|Tunisie|Maroc", ['124']),
    # Grand Palais interiors and one-off stands.
    (r'Escalier monumental|Grand Palais.*Costumes|Costumes de scène|au Grand Palais|Tchécoslovaquie au Grand', ['GP']),
    (r"Porte d'honneur|porte d'honneur", ['H']),
    (r'(Entrée|entrée).*Concorde|Porte.*Concorde', ['C']),
    (r"Porte d'Orsay", ['gate-orsay']),
    (r'Affaires étrangères', ['gate-affaires']),
    (r'Université-Fabert', ['gate-universite']),
    (r'Grenelle-Fabert', ['gate-grenelle']),
    (r"l'Art en Alsace", ['118']),
    (r"Maison d'Alsace", ['119']),
    (r'Ty-Breiz', ['128']),
    (r'village français', ['120']),
    (r'Cours-la-Reine$', ['view-cours']),
    (r"démolition d'un pavillon$|démolition des pavillons$", ['view-demolition']),
    (r'Saint-Dominique', ['gate-dominique']),
    (r'Village [Dd]u [Jj]ouet|Village du Jouet', ['village-jouet']),
    (r'Village [Ff]rançais|VIillage français|mairie du Village', ['120']),
    (r'Montagnes russes|montagnes russes', ['montagnes-russes']),
    # Pavilions.
    (r'Péniche|péniche', ['56']),
    (r'[Pp]ont Alexandre', ['61']),
    (r'Lalique, .*[Ff]ontaine|[Ff]ontaine.*Lalique|Sources de France', ['9']),
    (r'Lalique', ['10']),
    (r'Pomone|Bon Marché', ['48']),
    (r'Primavera|Printemps', ['47']),
    (r'Maîtrise|Lafayette', ['40']),
    (r'Studium|Louvre', ['39']),
    (r'Clichy', ['44']),
    (r'Gant|gantiers', ['46']),
    (r'Copenhague', ['43']),
    (r'boutiques françaises|Boutiques Françaises|René Prou', ['49', '50']),
    (r'Sèvres', ['37']),
    (r'Ru[hl]+mann|Rulhmann|Collectionneur', ['19']),
    (r'Mulhouse', ['17']),
    (r'Lyon|Rhône', ['15']),
    (r'Nancy', ['14']),
    (r'Roubaix', ['16']),
    (r'Compagnie des arts français|Art [Cc]ontemporain', ['13']),
    (r'maison Fontaine', ['12']),
    (r'Art et Décoration', ['11']),
    (r"[Aa]rt [Aa]ppliqué aux métiers|Arts Appliqués", ['18']),
    (r'Goldscheider', ['pavilion-goldscheider']),
    (r'[Dd]iamantaires', ['36']),
    (r'Vitrail, |Pavillon du Vitrail', ['53']),
    (r'[Tt]our de (Bordeaux|Champagne|Paris|Bourgogne)$|vins', ['6']),
    (r"section française|classe VII|Classe VII|Section basque|artistes décorateurs", ['7']),
    (r'sections étran?gères|section des Pays-Bas|galerie des Pays-Bas', ['8']),
    (r'Intransigeant|Tourisme|tourisme automobile', ['106']),
    (r'Pologne|polonaise', ['66']),
    (r'Suède', ['65']),
    (r'Monaco', ['64']),
    (r'Japon|japonaise', ['62']),
    (r'Hollande|Pays-Bas', ['67']),
    (r'Tchéco', ['68']),
    (r'Provence', ['69']),
    (r'Autriche', ['63']),
    (r'Belgique|section belge', ['75']),
    (r'Grande-Bretagne|britannique', ['76']),
    (r'Danemark', ['79']),
    (r'Grèce', ['80']),
    (r'Suisse', ['81']),
    (r'Turquie|turc', ['78']),
    (r'Italie', ['83']),
    (r'URSS', ['84']),
    (r'Serbes|Yougoslav', ['86']),
    (r'Espagne', ['87']),
    (r'Roseraie', ['88']),
    (r'[Hh]orticulture', ['123']),
    (r'Afrique occidentale', ['125']),
    (r"Indochine|art colonial", ['126']),
    (r'Ville de Paris', ['94']),
    (r'Morancé', ['96']),
    (r'architectes dipl[oô]m', ['97']),
    (r'Alpes [Mm]aritimes|Côte d.Azur|Nice', ['pavilion-alpes']),
    (r'Limoges|7ème groupement', ['pavilion-limoges']),
    (r'Fontanis', ['pavilion-fontanis']),
    (r'Saint-Pons|St Pons', ['pavilion-saint-pons']),
    (r'Quotidien', ['pavilion-quotidien']),
    (r'Home du Jour', ['pavilion-home']),
    (r'Berry', ['pavilion-berry']),
    (r'Renaissance de l.art', ['pavilion-renaissance']),
    (r'Asturienne', ['pavilion-asturienne']),
    (r'Commissariat général', ['pavilion-commissariat']),
    (r'Presse', ['pavilion-presse']),
    (r'Reims|reimoise', ['pavilion-reims']),
    (r'Oratoire alsacien', ['pavilion-oratoire']),
    (r'Nîmes', ['pavilion-nimes']),
    (r"esplanade des Invalides", ['view-esplanade']),
    (r'Grand Palais', ['GP']),
]
months = dict(zip('janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split(),
    'January February March April May June July August September October November December'.split()))
english = lambda d: re.sub(r'\w+', lambda m: months.get(m[0], m[0]), d or '').replace('1er', '1')
records = json.loads(Path('research/raw/kahn/records.json').read_text())
# The caption is the same for both of Lambert's gardens. The Bourgogne tower
# and the Louvre pavilion stand behind the western one.
west = {'A45547', 'A45548', 'A46194S', 'A46195S', 'A46336S', 'A46337S'}
out, missed = {}, []
for id in sorted(records):
    r = records[id]
    title = re.sub(r'^L.[Ee]xposition des [Aa]rts [Dd]écoratifs,? *', '', r['title'])
    title = re.sub(r' - A\w+\.jpg$', '', title).strip()
    supports = next((s for pattern, s in rules if re.search(pattern, title)), None)
    if id in west: supports = ['garden-lambert-west']
    if not supports:
        missed.append((id, title))
        supports = ['*']
    stage = {'state': 'demolition'} if re.search('[Dd]émolition', title) else {}
    out[id] = {'type': 'photograph', 'title': title[:1].upper() + title[1:],
        'maker': ' '.join(reversed(r['maker'].split())) if r['maker'] in ('Léon Auguste', 'Dumas Roger') else r['maker'],
        'date': english(r['date']), 'archive': 'Musée départemental Albert-Kahn', 'link': r['link'],
        'licence': r['licence'], 'colour': True, **stage,
        **({'large': r['large']} if r.get('large') else {}), 'supports': supports}
Path('research/sources/albert-kahn.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
print(len(out), 'entries')
for m in missed: print('Unplaced', *m)
