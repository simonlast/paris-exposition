import type { Target } from './future.ts'

export const bridgeSources: Target[] = [
  {
    id: 'CNAM-V-21',
    title: 'Rue des Boutiques · Exhibitor key',
    kind: 'Exhibition plan',
    credit: 'Paul Léon, Rapport général, Plans, 1931 · Cnam',
    source: 'https://cnum.cnam.fr/pgi/sresrech.php?GDFOLXAE11/0021',
    locator: 'Plan V · 23 L’Acropole, 25 Gants Alexandre, 27 Herbst, 29 Paul Dumas',
    question:
      'Which shops had separate tenants facing the Seine and the roadway? Compare the key to the numbered plan.',
    related: 'A47195',
  },
  {
    id: 'CNAM-V-22',
    title: 'Pont Alexandre III · Numbered storefronts',
    kind: 'Exhibition plan',
    credit: 'Paul Léon, Rapport général, Plans, 1931 · Cnam',
    source: 'https://cnum.cnam.fr/pgi/sresrech.php?GDFOLXAE11/0022',
    locator: 'Plan V · South at the top, odd numbers on the east side',
    question: 'Find 23 opposite Becker. The current view still places L’Acropole north of the crossing.',
    related: 'A47195',
  },
  {
    id: 'MAD-Acropole',
    title: 'L’Acropole and Gants Alexandre',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/maciet-309-20-39-expo-1925-acropole.jpg',
    locator: 'Boutique 23 · Acropole · Maciet 309-20-39',
    size: '2000 × 1436',
    question:
      'Match both door leaves and six paintings, then the narrow centre pier and length of the two adjacent scallops.',
    related: 'A47195',
  },
  {
    id: 'MAD-Alexandre',
    title: 'Gants Alexandre',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/ealp_0_222.jpg',
    locator: 'Boutique 25 · Alexandre · EALP 0 222',
    size: '2000 × 2666',
    question:
      'Use the paired Maciet 309-20-39 view for the sign. Check the angled panes, central octagon and facing lamp through the shop.',
    related: 'A47195',
  },
  {
    id: 'MAD-Siegel',
    title: 'SIEGEL',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/maciet-309-20-39_expo-1925-siegel.jpg',
    locator: 'Boutique 26 · Siegel · Maciet 309-20-39',
    size: '1511 × 2515',
    question:
      'Check the angle of the two outer pockets, fascia and seated figure against Herbst plate 32.',
    related: 'A47154',
  },
  {
    id: 'MAD-Herbst69a',
    title: 'Herbst · room corner',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/maciet-309-20-69_expo-1925-herbst.jpg',
    locator: 'Boutique 27 · Herbst · Maciet 309-20-69',
    size: '2000 × 2662',
    question:
      'Check the lamp, low chair and partition. A single interior corner cannot determine a full exterior pose.',
    related: 'A47154',
  },
  {
    id: 'MAD-Herbst69b',
    title: 'Herbst · window and lamp',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/maciet-309-20-69_expo-1925-herbst2.jpg',
    locator: 'Boutique 27 · Herbst · Maciet 309-20-69',
    size: '2000 × 1461',
    question:
      'Locate the triple lamp standard outside the glass. Does the inverted shade and screen correspond to the front view in Herbst plate 37?',
    related: 'A47154',
  },
  {
    id: 'MAD-Herbst71a',
    title: 'Herbst · table and bench',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/maciet-309-20-71_expo-1925-herbst.jpg',
    locator: 'Boutique 27 · Herbst · Maciet 309-20-71',
    size: '2000 × 1376',
    question:
      'Compare the patterned seat, trestle and matching wallpaper with the room view before placing the furniture.',
    related: 'A47154',
  },
  {
    id: 'MAD-Herbst71b',
    title: 'Herbst · folding chair',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/maciet-309-20-71_expo-1925-herbst2.jpg',
    locator: 'Boutique 27 · Herbst · Maciet 309-20-71',
    size: '2000 × 2962',
    question:
      'Check the folded timber legs against the interior wallpaper. The plate gives no street location.',
    related: 'A47154',
  },
  {
    id: 'MAD-Herbst71c',
    title: 'Herbst · armchair and stool',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/maciet-309-20-71_expo-1925-herbst3.jpg',
    locator: 'Boutique 27 · Herbst · Maciet 309-20-71',
    size: '2000 × 2602',
    question:
      'Check the curved back, upholstered seat and scale against the table view. Do not treat this as a separate bridge angle.',
    related: 'A47154',
  },
  {
    id: 'MAD-Herbst74',
    title: 'Herbst · stepped side table',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/maciet-309-20-74_expo-1925-herbst.jpg',
    locator: 'Boutique 27 · Herbst · Maciet 309-20-74',
    size: '2000 × 1591',
    question:
      'Check the offsets and ceramic display against the corner photograph. Locate the room before adding a second table.',
    related: 'A47154',
  },
  {
    id: 'MAD-Dumas',
    title: 'Impressions Paul Dumas',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/maciet-309-20-34-expo-1925-dumas.jpg',
    locator: 'Boutique 29 · Dumas · Maciet 309-20-34',
    size: '2000 × 1734',
    question:
      'Check the chevron pitch and central opening. Can the lamp seen through the store locate it along the bridge?',
    related: 'A47154',
  },
  {
    id: 'MAD-Batik',
    title: 'Mme Pangon · Le Batik Français',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/ealp_0_223.jpg',
    locator: 'Boutique 36 · Batik · EALP 0 223',
    size: '2000 × 2651',
    question:
      'Compare the width and heading with transverse openings. Check the shadows and cloth hangings before placing it.',
    related: 'A47154',
  },
  {
    id: 'MAD-Florina',
    title: 'À la Reine d’Angleterre and Florina',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/maciet-309-19-15-expo-1925-boutiques.jpg',
    locator: "Boutique 7 · À la reine d'Angleterre / boutique 9 · Florina · Maciet 309-19-15",
    size: '2000 × 1275',
    question:
      'Test the shared crest, compressed upper relief and exposed railing seen through the left storefront.',
    related: 'A45530',
  },
  {
    id: 'MAD-NightBridge',
    title: 'Night · cascade and opposite bank',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/ealp_0_12.jpg',
    locator: 'Vue générale · EALP 0 12',
    size: '2000 × 1509',
    question:
      'Check the extent of the cascade beneath the span. Avoid using night exposure to estimate daytime masonry colour.',
    related: '751',
  },
  {
    id: 'MAD-NightRiver',
    title: 'Night · illumination from the river',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/ealp_0_39.jpg',
    locator: 'Vue générale · EALP 0 39',
    size: '2000 × 1509',
    question:
      'Check the outline of the illuminated gallery and quays across dark water. Keep silhouettes separate from reflections.',
    related: 'A73764X',
  },
  {
    id: 'MAD-Cascade',
    title: 'Night · portal and lower stair',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/maciet-309-19-18-expo-1925-pont-alexandre-iii.jpg',
    locator: 'Vue générale · Maciet 309-19-18',
    size: '2000 × 1316',
    question:
      'Register the right landing and lamps before tracing the two illuminated portals, scallops and spray.',
    related: '751',
  },
  {
    id: 'A47105S',
    title: 'September · Amours',
    kind: 'Period photograph',
    credit: 'Auguste Léon, 24 September 1925 · Musée départemental Albert-Kahn',
    source:
      'https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-peniche-amours-et-rue-des-boutiques-sur-le-pont-alexandre-iii/617a7a42cf8b8968b337a520',
    locator: 'Musée départemental Albert-Kahn · A47105S',
    size: '2560 × 1900',
    question:
      'Compare with A47104S for the end post and net. It is a near repeat from the same side, not an independent baseline.',
    related: 'A73764X',
    license: 'CC0 1.0',
    licenseUrl:
      'https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_P%C3%A9niche_Amours_et_rue_des_Boutiques_sur_le_pont_Alexandre_III_-_A47105S.jpg',
    preview: 'photos/A47105S.jpg',
  },
  {
    id: 'A47155S',
    title: 'October · floral hull beside the bridge',
    kind: 'Period photograph',
    credit: 'Auguste Léon, 5 October 1925 · Musée départemental Albert-Kahn',
    source:
      'https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-peniche-poiret-amours/617a7a42cf8b8968b337a5d3',
    locator: 'Musée départemental Albert-Kahn · A47155S',
    size: '2560 × 1900',
    question:
      'The caption says Amours, as on A47104S. Here the flower motifs, square lights, position beneath the bridge and striped post suggest the blue stair boat. Resolve the discrepancy before attributing the hull.',
    related: '751',
    license: 'CC0 1.0',
    licenseUrl:
      'https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_P%C3%A9niche_Poiret%2C_Amours_-_A47155S.jpg',
  },
  {
    id: 'A47156S',
    title: 'October · floral hull, second exposure',
    kind: 'Period photograph',
    credit: 'Auguste Léon, 5 October 1925 · Musée départemental Albert-Kahn',
    source:
      'https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-peniche-poiret-amours/617a7a42cf8b8968b337a5d4',
    locator: 'Musée départemental Albert-Kahn · A47156S',
    size: '2560 × 1900',
    question:
      'Check the repeat of A47155S for lower paint, hanging lamps and the bank. Do not count the two as separate angles.',
    related: '751',
    license: 'CC0 1.0',
    licenseUrl:
      'https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_P%C3%A9niche_Poiret%2C_Amours_-_A47156S.jpg',
  },
  {
    id: 'A45418',
    title: 'La Tamise and La Corne d’Or',
    kind: 'Period photograph',
    credit: 'Auguste Léon, 10 June 1925 · Musée départemental Albert-Kahn',
    source:
      'https://collections.albert-kahn.hauts-de-seine.fr/document/exposition-des-arts-decoratifs-restaurant-la-tamise-peniche-dancing-et-restaurant-turc-la-corne-d-or/617a7a42cf8b8968b3379f29',
    locator: 'Musée départemental Albert-Kahn · A45418',
    size: '2560 × 1900',
    question:
      'Use the two minarets, dome, bridges and right-hand stair to register the north quay from the river.',
    related: 'A73764X',
    license: 'CC0 1.0',
    licenseUrl:
      'https://commons.wikimedia.org/wiki/File:Exposition_des_Arts_d%C3%A9coratifs%2C_Restaurant_La_Tamise_%28p%C3%A9niche_dancing%29_et_restaurant_turc_La_Corne_d%27Or_-_A45418.jpg',
    preview: 'photos/A45418.jpg',
  },
  {
    id: 'A45566S',
    title: 'June · restaurant boat and pavilion',
    kind: 'Period photograph',
    credit: 'Roger Dumas, 22 June 1925 · Musée départemental Albert-Kahn',
    source:
      'https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-restaurant-la-tamise-peniche-dancing-et-restaurant-turc-la-corne-d-or/617a7a42cf8b8968b337a3a3',
    locator: 'Musée départemental Albert-Kahn · A45566S',
    size: '2560 × 1900',
    question:
      'Check the stern, striped awning and rear minaret against A45418 from twelve days earlier.',
    related: 'A73764X',
    license: 'CC BY-SA 4.0',
    licenseUrl:
      'https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Restaurant_La_Tamise_%28p%C3%A9niche_dancing%29_et_restaurant_turc_La_Corne_d%27Or_-_A45566S.jpg',
  },
  {
    id: 'A45567S',
    title: 'June · restaurant boat, second exposure',
    kind: 'Period photograph',
    credit: 'Roger Dumas, 22 June 1925 · Musée départemental Albert-Kahn',
    source:
      'https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-restaurant-la-tamise-peniche-dancing-et-restaurant-turc-la-corne-d-or/617a7a42cf8b8968b337a3a4',
    locator: 'Musée départemental Albert-Kahn · A45567S',
    size: '2560 × 1900',
    question:
      'Compare the boarding point with A45566S. Test a mooring change separately from the shore architecture.',
    related: 'A73764X',
    license: 'CC BY-SA 4.0',
    licenseUrl:
      'https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Restaurant_La_Tamise_%28p%C3%A9niche_dancing%29_et_restaurant_turc_La_Corne_d%27Or_-_A45567S.jpg',
  },
  {
    id: 'A45421S',
    title: 'Poiret barges and carousel',
    kind: 'Period photograph',
    credit: 'Auguste Léon, 10 June 1925 · Musée départemental Albert-Kahn',
    source:
      'https://collections.albert-kahn.hauts-de-seine.fr/document/exposition-des-arts-decoratifs-rive-gauche-avec-les-trois-peniches-poiret-le-manege-de-la-vie-parisienne-et-les-montagnes-russes/617a7a42cf8b8968b3379f2c',
    locator: 'Musée départemental Albert-Kahn · A45421S',
    size: '2560 × 1900',
    question: 'Use A45420S to isolate the repeated viewpoint and check the gangway and terrace shades.',
    related: '751',
    license: 'CC0 1.0',
    licenseUrl:
      'https://commons.wikimedia.org/wiki/File:Exposition_des_Arts_d%C3%A9coratifs%2C_Rive_gauche%2C_avec_les_trois_p%C3%A9niches_Poiret%2C_le_man%C3%A8ge_de_la_Vie_parisienne_et_les_montagnes_russes_-_A45421S.jpg',
    preview: 'photos/A45421S.jpg',
  },
  {
    id: 'A73793X',
    title: 'Bridge stripping · November',
    kind: 'Period photograph',
    credit: 'Auguste Léon, 24 November 1925 · Musée départemental Albert-Kahn',
    source:
      'https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-demolition-des-pavillons-sur-le-pont-alexandre-iiii-et-l-ancienne-avenue-nicolas-ii-actuelle-avenue-winston-churchill/617a7a42cf8b8968b337dbd9',
    locator: 'Musée départemental Albert-Kahn · A73793X',
    size: '2560 × 1900',
    question:
      'Check lamp positions against the Grand Palais after the shops were dismantled. Do not use demolished bays as evidence of summer vacancy.',
    related: 'A45530',
    license: 'CC0 1.0',
    licenseUrl:
      'https://commons.wikimedia.org/wiki/File:L%27exposition_des_arts_d%C3%A9coratifs%2C_d%C3%A9molition_des_pavillons_sur_le_pont_Alexandre_IIII_et_l%27ancienne_avenue_Nicolas_II_%28actuelle_avenue_Winston_Churchill%29%2C_-_A73793X.jpg',
  },
  {
    id: '679',
    title: 'Night · south landing and western terrace',
    kind: 'Period photograph',
    credit: 'Agence Rol, 1925 · BnF Gallica',
    source: 'https://gallica.bnf.fr/ark:/12148/btv1b53149101n',
    locator: 'Gallica · btv1b53149101n',
    size: '8490 × 6071',
    question:
      'Locate the domed houses, banks and towers before inferring the access paths around the western terrace.',
    related: 'A47102S',
    license: 'Public domain',
    licenseUrl:
      'https://commons.wikimedia.org/wiki/File:Exposition_des_arts_d%C3%A9coratifs_de_nuit%2C_esplanade_des_Invalides%2C_vue_sur_l%27entr%C3%A9e_du_pont_Alexandre_III_-_btv1b53149101n.jpg',
  },
  {
    id: '680',
    title: 'Night · east landing',
    kind: 'Period photograph',
    credit: 'Agence Rol, 1925 · BnF Gallica',
    source: 'https://gallica.bnf.fr/ark:/12148/btv1b53149110m',
    locator: 'Gallica · btv1b53149110m',
    size: '8490 × 6071',
    question:
      'Use the round foreground roof, southern landing and Invalides axis to check the garden and canopy in plan.',
    related: 'A45587S',
    license: 'Public domain',
    licenseUrl:
      'https://commons.wikimedia.org/wiki/File:Exposition_des_arts_d%C3%A9coratifs_de_nuit%2C_esplanade_des_Invalides%2C_vue_sur_l%27entr%C3%A9e_du_pont_Alexandre_III_-_btv1b53149110m.jpg',
  },
  {
    id: '681',
    title: 'Night · river and Grand Palais',
    kind: 'Period photograph',
    credit: 'Agence Rol, 1925 · BnF Gallica',
    source: 'https://gallica.bnf.fr/ark:/12148/btv1b531491112',
    locator: 'Gallica · btv1b531491112',
    size: '8490 × 6070',
    question:
      'Test the pylon pair and lit roofline. Avoid treating floodlit jets as rigid pier silhouettes.',
    related: '751',
    license: 'Public domain',
    licenseUrl:
      'https://commons.wikimedia.org/wiki/File:Exposition_des_arts_d%C3%A9coratifs_de_nuit%2C_vue_sur_la_Seine%2C_le_pont_Alexandre_III_et_le_Grand_Palais_-_btv1b531491112.jpg',
  },
  {
    id: '790',
    title: 'Night · suspended lights',
    kind: 'Period photograph',
    credit: 'Agence Rol, 1925 · BnF Gallica',
    source: 'https://gallica.bnf.fr/ark:/12148/btv1b531474532',
    locator: 'Gallica · btv1b531474532',
    size: '5695 × 4303',
    question:
      'Check the arches and water curtain against the near-night photograph in Maciet 309-19-18.',
    related: '751',
    license: 'Public domain',
    licenseUrl:
      'https://commons.wikimedia.org/wiki/File:Le_pont_Alexandre_III_illumin%C3%A9_lors_de_l%27exposition_des_arts_d%C3%A9coratifs_-_btv1b531474532.jpg',
  },
  {
    id: '804',
    title: 'Poiret · panoramic postcard',
    kind: 'Period photograph',
    credit: 'Photographer unknown · Éditions artistiques LIP, printed by J. Cormault, Paris, 1925',
    source:
      'https://commons.wikimedia.org/wiki/File:Paris-FR-75-Expo_1925_Arts_d%C3%A9coratifs-restaurant_des_P%C3%A9niches_Poiret.jpg',
    locator: 'Paris & ses Merveilles · Poiret',
    size: '3331 × 2195',
    question:
      'Compare stair runs and parapets with the Esther postcard. Check for a repeated view before fitting.',
    related: '751',
    license: 'Public domain',
    licenseUrl:
      'https://commons.wikimedia.org/wiki/File:Paris-FR-75-Expo_1925_Arts_d%C3%A9coratifs-restaurant_des_P%C3%A9niches_Poiret.jpg',
  },
]
