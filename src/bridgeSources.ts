import type { Target } from './future.ts'

// Native report sheets are small enough to serve the same file in both
// views. Keep the full imprint and plate number on every preview.
function report(file: string, entry: Target): Target {
  const path = 'photos/cnum/' + file
  return {
    ...entry,
    preview: path,
    full: path,
    credit:
      entry.credit + ' · Cnum - Conservatoire numérique des Arts et Métiers - https://cnum.cnam.fr',
    license: 'Non-commercial reuse · terms',
    licenseUrl: 'https://cnum.cnam.fr/RUB/Conditions_d_utilisation.php',
  }
}
export const bridgeSources: Target[] = [
  {
    id: 'MAD-Simultane',
    title: 'Boutique Simultané · Avenue window',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Abécédaire',
    source: 'https://madparis.fr/IMG/pdf/abecedaire_version_pdf_v3.pdf#page=11',
    locator: 'Plot 16 · PDF page 11, image 4',
    size: '712 × 890',
    question:
      'Where does the narrow signed panel sit relative to the zigzag textiles and the reflected scallop?',
    related: 'A45530',
  },
  {
    id: 'CH-Simultane',
    title: 'Boutique Simultané · Quay façade and striped awning',
    kind: 'Period photograph',
    credit: 'René Herbst, plate 18 · Cooper Hewitt, Smithsonian Design Museum',
    source: 'https://www.cooperhewitt.org/wp-content/uploads/2011/04/694.jpg',
    locator: 'Plot 16 · Plate 18 · River side',
    size: '500 × 688',
    question: 'Compare the awning, four bags and propped display card with the other river exposure.',
    related: 'A45530',
  },
  {
    id: 'UB-Simultane',
    title: 'Boutique Simultané · River window',
    kind: 'Period photograph',
    credit: 'Reproduced by Marc Martínez Aguilar, Universitat de Barcelona',
    source:
      'https://diposit.ub.edu/server/api/core/bitstreams/284afdeb-5761-47d8-a6f8-c4d30ac8b12e/content#page=63',
    locator: 'Plot 16 · PDF page 63, figure 22',
    size: '386 × 603',
    question:
      'Trace the vertical lettering down to the recessed handbag shelves. Where is the reflected lamp?',
    related: '751',
  },
  report('0095.P.15.923.1273.gif', {
    id: 'CNAM-XI-15',
    title: 'Le Batik Français · Haubold and Subes for Mme Pangon',
    kind: 'Period photograph',
    credit: 'Rapport général, vol. XI, pl. XV',
    source: 'https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.11/0095',
    locator: 'Plan V · 36 · South passage, viewed obliquely',
    size: '923 × 1273',
    question:
      'Do the outer diamonds and lower clasps match the frontal view in EALP 0 223? Which folds moved between exposures?',
    related: 'A47154',
  }),
  report('0117.P.26.937.1273.gif', {
    id: 'CNAM-XI-26',
    title: 'L’Acropole · Temporal and Viacroze',
    kind: 'Period photograph',
    credit: 'Rapport général, vol. XI, pl. XXVI',
    source: 'https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.11/0117',
    locator: 'Plan V · 23 · Southeast avenue',
    size: '937 × 1273',
    question:
      'Compare the width of the doors and the treatment of the central lettering with Léon’s view.',
    related: 'A47195',
  }),
  report('0125.P.30.937.1273.gif', {
    id: 'CNAM-XI-30',
    title: 'René Herbst · Shop display',
    kind: 'Period photograph',
    credit: 'Rapport général, vol. XI, pl. XXX',
    source: 'https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.11/0125',
    locator: 'Plan V · 27 · Southeast avenue',
    size: '937 × 1273',
    question: 'Where does Sonia Delaunay’s dress sit relative to the angular pendant and the left door?',
    related: 'A47154',
  }),
  report('0089.P.12.1272.937.gif', {
    id: 'CNAM-XI-12',
    title: 'Pont Alexandre III · Dufrêne’s lighting',
    kind: 'Period photograph',
    credit: 'Rapport général, vol. XI, pl. XII',
    source: 'https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.11/0089',
    locator: 'Plan V · Rue des Boutiques · Lighting by Dufrêne, cascades by Vedovelli',
    size: '1272 × 937',
    question: 'Compare the strings of light above the shops to the illuminated cascade below the deck.',
    related: 'A45530',
  }),

  report('0107.P.21.878.1273.gif', {
    id: 'CNAM-XI-21',
    title: 'Chaussures Cécil',
    kind: 'Period photograph',
    credit: 'Rapport général, vol. XI, pl. XXI',
    source: 'https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.11/0107',
    locator: 'Plan V · 31 · Avenue side',
    size: '878 × 1273',
    question:
      'Which of the raised shoe silhouettes, two high signs and small centre window survive at a walking distance?',
    related: 'A45530',
  }),
  report('0099.P.17.1272.937.gif', {
    id: 'CNAM-XI-17',
    title: 'Société française des fers émaillés',
    kind: 'Period photograph',
    credit: 'Rapport général, vol. XI, pl. XVII',
    source: 'https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.11/0099',
    locator: 'Plot 13 · Model uses the river side, orientation unconfirmed',
    size: '1272 × 937',
    question: 'Compare the tall lozenge on the door with the enamel display and its two upper bands.',
    related: 'A45530',
  }),
  report('0045.P.9.1318.946.gif', {
    id: 'CNAM-III-9',
    title: 'Jungmann et Cie · North passage',
    kind: 'Period photograph',
    credit: 'Rapport général, vol. III, pl. IX · Photographer uncredited',
    source: 'https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.3/0045',
    locator: 'Plan V · 6 · West row',
    size: '1318 × 946',
    detail: [480, 479, 210, 277, 1318],
    question:
      'How does the tapered centre light meet the side cases? Check the full sheet for the panelling above and its relation to the arch.',
    related: 'A45530',
  }),
  report('0085.P.10.1272.937.gif', {
    id: 'CNAM-XI-10',
    title: 'Fourrures Weil',
    kind: 'Period photograph',
    credit: 'Rapport général, vol. XI, pl. X',
    source: 'https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.11/0085',
    locator: 'Plan V · 5 · North passage',
    size: '1272 × 937',
    question: 'Where do the curved cases reach the jambs and how far back is the door?',
    related: 'A45530',
  }),
  report('0111.P.23.937.1273.gif', {
    id: 'CNAM-XI-23',
    title: 'Fourrures MAX · Ruhlmann for Mme A. Leroy',
    kind: 'Period photograph',
    credit: 'Rapport général, vol. XI, pl. XXIII · Cnam',
    source: 'https://cnum.cnam.fr/pgi/fpage.php?4XAE94.11/111/100/314/67/289#ill-24',
    locator: 'Plan V · 8, WN6 · Avenue, view towards the balustrade',
    size: '937 × 1273',
    question:
      'Compare the three angular lights, central pierced MAX mark and contrasting Siégel & Stockmann mannequins. What crosses the sightline to the river?',
    related: 'A45530',
  }),
  {
    id: 'CNAM-IX-20',
    title: 'Mme Andrée Leroy · Spanish fur shawl',
    kind: 'Period photograph',
    credit: 'Laure Albin-Guillot, Rapport général, vol. IX, pl. XX · Cnam',
    source: 'https://cnum.cnam.fr/pgi/fpage.php?4XAE94.9/77/100/312/39/291#ill-21',
    locator: 'Fourrures Max · Compare the attribution on XI, plate XXIII',
    size: '937 × 1273',
    question:
      'Which trade and name connect the shop to the Plan V listing? This product study does not establish the garments in the window.',
    related: 'A45530',
  },

  report('0127.P.31.918.1273.gif', {
    id: 'CNAM-Jourdain',
    title: 'Francis Jourdain · Ceramics',
    kind: 'Period photograph',
    credit: 'Rapport général, Rue et jardin, XI, pl. XXXI · Cnam',
    source: 'https://cnum.cnam.fr/pgi/fpage.php?4XAE94.11/127/100/314/67/289#ill-32',
    locator: 'Plot 33 · Looking into the river window · Moreau print, digital view 127',
    size: '918 × 1273',
    question:
      'Compare the narrow iron lettering and stepped shelves. Where does the frame end over the tall vessel at the left?',
    related: 'A45530',
  }),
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
