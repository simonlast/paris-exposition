import { bridgeSources } from '../../../archive/surveys/bridgeSources.ts'
import { northSources } from '../../../archive/surveys/northSources.ts'
import { southSources } from '../../../archive/surveys/southSources.ts'
import { archiveSources } from '../../../archive/surveys/archiveSources.ts'
import lamps from '../../../archive/surveys/lampSources.json' with { type: 'json' }

// A reference can constrain a single detail before we know its camera.
// Only the fixed set in matches.ts contributes to scores. Other poses may be provisional.
const chartes =
  'https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/08-napolitano_cjm2020-23-02-2026.pdf'
export type Target = {
  id: string
  title: string
  kind: 'Period photograph' | 'Later detail' | 'Exhibition plan'
  credit: string
  source: string
  locator: string
  question: string
  related: string
  preview?: string
  full?: string
  size?: string
  license?: string
  licenseUrl?: string
}

const lampTitles: Record<string, string> = {
  '18A': 'Lamp profile',
  '27A': 'Lantern basket',
  '41A': 'Arm joints from below',
}

export const future: Target[] = [
  ...northSources,
  {
    id: 'A47136S',
    title: 'Belgium · Avenue entrance',
    kind: 'Period photograph',
    source:
      'https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-de-la-belgique/617a7a42cf8b8968b337a5c0',
    credit: 'Auguste Léon, 29 September 1925 · Musée départemental Albert-Kahn',
    locator: 'A47136S · Front, southern flank and tower',
    question:
      'Do the three portals, side windows and upper tower agree in the same view across the avenue?',
    related: 'A45536',
    preview: 'photos/A47136S.jpg',
    full: 'photos/full/A47136S.jpg',
    size: '2560 × 1900',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  {
    id: 'A45525',
    title: 'Italy · Across the avenue',
    kind: 'Period photograph',
    source:
      'https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-de-l-italie/617a7a42cf8b8968b3379ef4',
    credit: 'Auguste Léon, 14 June 1925 · Musée départemental Albert-Kahn',
    locator: 'A45525 · Italian entrance beyond Great Britain',
    question:
      'Does the eastern portico line up with the British garden and the two river views of the roof?',
    related: '751',
    preview: 'photos/A45525.jpg',
    full: 'photos/full/A45525.jpg',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  {
    id: 'MAD-Tetard',
    title: 'Tétard Frères · Pont Alexandre III',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/ealp_0_221.jpg',
    locator: 'Les boutiques du Pont Alexandre III · 21 · EALP 0 221',
    size: '2000 × 1491',
    question:
      'Compare the reversed DELZA disc and hangers in the recessed door with the direct view in A45530. Where do the oblique bars meet the case?',
    related: 'A45530',
  },
  {
    id: 'MAD-Pleyel',
    title: 'Pleyel · Pont Alexandre III',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Collection Maciet · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/maciet-309-20-39-expo-1925-pleyel.jpg',
    locator: 'Les boutiques du Pont Alexandre III · 28 · Maciet 309-20-39',
    size: '2000 × 3050',
    question:
      'Check the arc of PLEYEL and the circular grooves. Match the right-hand grille and circular pull to the avenue view in EALP 1-67.',
    related: 'A73764X',
  },
  {
    id: 'MAD-Avenue',
    title: 'Pont Alexandre III · West shops from the south',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/ealp_1_67.jpg',
    locator: 'Les boutiques du Pont Alexandre III · Vue générale · EALP 1-67',
    size: '2000 × 1599',
    question:
      'Look at the first two bays right of the arch at left. Where does the IMANS sign end and the darker Studio Manuel doorway begin?',
    related: 'A47154',
  },
  {
    id: 'MAD-Approach',
    title: 'Pont Alexandre III · Northern approach',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Collection Maciet · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/maciet-309-19-15-expo-1925-boutiques2.jpg',
    locator: 'Les boutiques du Pont Alexandre III · Vue générale · Maciet 309-19-15',
    size: '2000 × 1135',
    question:
      'Register the two glazed end faces, then check how the pale shop beyond Lina Mouton sits between the distant awning and the dark opening.',
    related: 'A45530',
  },
  {
    id: 'MAD-Bank',
    title: 'Pont Alexandre III · River elevation',
    kind: 'Period photograph',
    credit: 'Musée des Arts décoratifs, Paris · Photographer unconfirmed',
    source: 'https://dr.madparis.fr/IMG/jpg/ealp_0_13.jpg',
    locator: 'Les boutiques du Pont Alexandre III · Vue générale · EALP 0-13',
    size: '2000 × 1509',
    question:
      'Locate the pylon and WEIL before registering the storefronts. Which quay details recur on the other side of the bridge?',
    related: '751',
  },
  {
    id: 'Esther-Pleyel',
    title: 'Pleyel · Avenue reflection',
    kind: 'Period photograph',
    credit: 'René Herbst · Devantures, vitrines, installations de magasins · Collection Carl Esther',
    source: 'https://www.pianosesther.be/Pleyel-Histoire/Devanture-Boutique-Pleyel-Paris-1925.jpg',
    locator: 'Pianos Esther · Pleyel · Paris 1925 · Herbst plate',
    size: '487 × 600',
    question:
      'Read the reversed RENÉ-HERBST above the piano. Does the reflected shopfront align with the opposite row, and which display details agree with Maciet 309-20-39?',
    related: 'A47154',
  },
  {
    id: 'Esther-Bridge',
    title: 'Pont Alexandre III · West row from the water',
    kind: 'Period photograph',
    credit: 'A.P. postcard · 1925 · Collection Carl Esther',
    source: 'https://www.pianosesther.be/Pleyel-Histoire/Pleyel-Expo-1925.jpg',
    locator: 'Pianos Esther · Pleyel · Paris 1925 · Vue panoramique du pont Alexandre III',
    size: '750 × 456',
    question:
      'Compare the plaque beyond Pleyel with EALP 1-67. How much of the lower shopfront can be recovered above the river parapet?',
    related: 'A73764X',
  },
  {
    id: 'Maumejean-54',
    title: 'Vitraux Mauméjean · Quai d’Orsay',
    kind: 'Period photograph',
    credit: 'Photographer unknown · Reproduced in Pays Basque d’antan',
    source: 'https://paysbasqueavant.blogspot.com/2024/05/la-maison-maumejean-freres-hendaye-en.html',
    locator: 'Pavillon Mauméjean · Architecte Mulhaupt',
    size: '278 × 182',
    question:
      'Check the square and round lights, glazing bars and open promenade below. Seek a larger print before identifying the inscription.',
    related: 'A73764X',
  },
  {
    id: 'Herbst-32',
    title: 'SIEGEL · Pont Alexandre III',
    kind: 'Period photograph',
    credit: 'René Herbst, 1925 · Plate 32 · Reproduction by Camille Napolitano',
    source: chartes + '#page=15',
    locator: 'Figure 7 · left · p. 76',
    size: '623 × 814',
    question:
      'Fit the recessed window, pleated walls, two projecting cases and cut letters from the front.',
    related: 'A47154',
  },
  {
    id: 'Collas-Becker',
    title: 'Becker Fils · Window reflection',
    kind: 'Period photograph',
    credit: 'Jean Collas, Studio Rep, 1925 · Musée des Arts décoratifs, Paris',
    source: 'https://journals.openedition.org/lha/docannexe/image/4135/img-5.jpg',
    locator: 'Illustration 5 · Jean Collas, Studio Rep',
    size: '567 × 766',
    question:
      'Trace the reflected arch around the mannequin and the vertical FILS. Check the reverse lettering in the right pane separately.',
    related: 'A47154',
  },
  {
    id: 'Herbst-37',
    title: 'René Herbst · Décoration',
    kind: 'Period photograph',
    credit: 'René Herbst, 1925 · Plate 37 · Reproduction by Camille Napolitano',
    source: chartes + '#page=15',
    locator: 'Figure 8 · right · p. 76',
    size: '665 × 814',
    question:
      'Locate the shop along the bridge before fitting its open doorway, fluted reveals and fascia.',
    related: 'A47154',
  },
  {
    id: 'Primavera-371',
    title: 'Primavera · Interior',
    kind: 'Period photograph',
    credit: 'Paul Sentenac, August 1925 · p. 371 · Bibliothèque nationale de France',
    source: chartes + '#page=19',
    locator: 'Figure 10 · p. 80',
    size: '552 × 868',
    question:
      'Match the interior openings to the pavilion plan and establish what can be seen from the garden.',
    related: 'A47102S',
  },

  {
    id: '750',
    title: 'Pont Alexandre III · East elevation',
    kind: 'Period photograph',
    credit: 'Agence Rol · 21 April 1925 · BnF · Gallica · Public domain',
    source:
      'https://commons.wikimedia.org/wiki/File:21-4-25%2C_exposition_%28des%29_arts_d%C3%A9coratifs_%28pavillons_sur_le_pont_Alexandre_III%29_-_btv1b53145055r.jpg',
    locator: 'Rol 100133',
    question:
      'Use the rail lamps and both pylons to check the four receding pairs of gallery crowns. Scaffolding hides the north end.',
    related: 'A45530',
    preview: './photos/750.jpg',
    full: './photos/full/750.jpg',
    size: '8488 × 6138',
  },
  {
    id: '753',
    title: 'D.I.M. · South approach',
    kind: 'Period photograph',
    credit: 'Agence Rol · 28 April 1925 · BnF · Gallica · Public domain',
    source:
      'https://commons.wikimedia.org/wiki/File:28-4-25%2C_inauguration_des_arts_d%C3%A9coratifs_%28le_cort%C3%A8ge_officiel_sur_le_pont_Alexandre_III%29_-_btv1b53145516f.jpg',
    locator: 'Photograph record',
    question:
      'Fit the terminal façade against the southern pylon. Use each pier crest to distinguish the returns.',
    related: '751',
    preview: './photos/753.jpg',
    full: './photos/full/753.jpg',
    size: '8461 × 6108',
    license: 'Public domain',
    licenseUrl: 'https://gallica.bnf.fr/ark:/12148/btv1b53145516f',
  },
  {
    id: 'A73232XS',
    title: 'Redfern · South awning from the Lambert garden',
    kind: 'Period photograph',
    credit: 'Roger Dumas · 22 June 1925 · Musée départemental Albert-Kahn · A73232XS',
    source:
      'https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Jardin_de_Jacques_Lambert%2C_sur_la_terrasse_de_la_gare%2C_vue_vers_le_pont_Alexandre_III_-_A73232XS.jpg',
    locator: 'Plot 40 · South end of the western row',
    question:
      'Where does the post cross the letters on the falling canvas? Check both ends of the roller against the towers.',
    related: 'A47154',
    preview: './photos/A73232XS.jpg',
    full: '../research/photographs/full/A73232XS.jpg',
    size: '2560 × 1899',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  ...southSources,
  ...archiveSources,
  {
    id: 'Cade-577',
    title: 'Galerie des Boutiques · two bays',
    kind: 'Period photograph',
    credit: 'Paul Cadé · La Construction moderne · 6 September 1925',
    source:
      'https://www.citedelarchitecture.fr/sites/default/files/documents/2025-04/pagesdefrapn02_com_1924-1925_049192536pavillongalerieslafayette_compressed.pdf#page=1',
    locator: 'pp. 577–578 · Cité de l’architecture et du patrimoine',
    question:
      'Check the 2.20 m clear aisle, round returns, floral screens, planters and deep red grooves against the June garden view.',
    related: 'A45587S',
  },
  {
    id: 'A45572S',
    title: 'La Maîtrise · Galerie des Boutiques Françaises',
    kind: 'Period photograph',
    credit: 'Roger Dumas · Musée départemental Albert-Kahn · 22 June 1925',
    source:
      'https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Pavillon_des_Galeries_Lafayette%2C_dit_Pavillon_La_Ma%C3%AEtrise_et_galerie_des_Boutiques_Fran%C3%A7aises_-_A45572S.jpg',
    locator: 'A45572S · North windows, shaded terrace and southern end of gallery 50',
    question:
      'Compare the divided lights and pergola with the gallery stair. Do the red and pale fittings at x866–911 match those near Pomone?',
    related: 'A45587S',
    preview: './photos/A45572S.jpg',
    full: './photos/full/A45572S.jpg',
    size: '2560 × 1900',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    id: 'A47099',
    title: 'Galerie des boutiques françaises · Gare des Invalides',
    kind: 'Period photograph',
    credit: 'Auguste Léon · 24 September 1925 · Albert-Kahn · CC0 1.0',
    source:
      'https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Galerie_des_boutiques_fran%C3%A7aises%2C_125_m_le_long_de_la_gare_des_Invalides_-_A47099.jpg',
    locator: 'Photograph record',
    question:
      'Trace the band through the coils above the rounded columns. Which opening anchors the camera along the 125 m row?',
    related: 'A45587S',
    preview: './photos/A47099.jpg',
    full: './photos/full/A47099.jpg',
    size: '2560 × 1900',
  },
  {
    id: 'PH2641',
    title: 'Pont des Invalides · Earlier crossing',
    kind: 'Period photograph',
    credit: 'Augustin-Hippolyte Collard · 1851–1861 · Musée Carnavalet, Paris Musées · CC0 1.0',
    source: 'https://commons.wikimedia.org/wiki/File:Pont_des_Invalides,_Paris,_PH2641.jpg',
    locator: 'Photograph record',
    question:
      'How high is the parapet above the springing of the arches? Compare the profile with the rebuilt crossing before using it to place the 1925 camera.',
    related: 'A73764X',
    preview: './photos/PH2641.jpg',
    full: '../research/photographs/full/PH2641.jpg',
    size: '6096 × 4558',
  },
  {
    id: 'A73765X',
    title: 'Grand Palais · Port des Champs-Élysées',
    kind: 'Period photograph',
    credit: 'Auguste Léon · 12 May 1925 · Albert-Kahn · CC0 1.0',
    source:
      'https://commons.wikimedia.org/wiki/File:Exposition_des_Arts_d%C3%A9coratifs%2C_le_port_des_Champs-Elys%C3%A9es_avec_la_p%C3%A9niche_%22D%C3%A9lices%22de_Paul_Poiret%2C_le_restaurant_turc_La_Corne_d%27or_devant_le_Grand_Palais_et_le_restaurant_La_Tamise%2C_vu_depuis_le_quai_d%27Orsay_-_A73765X.jpg',
    locator: 'Photograph record',
    question:
      'Use the rounded end of the glazed nave above the quay to check its ribs, lantern and location behind DELZA. Register the pier and moored barges independently.',
    related: 'A73764X',
    preview: './photos/A73765X.jpg',
    full: './photos/full/A73765X.jpg',
    size: '2560 × 1899',
  },
  {
    id: 'PC26',
    title: 'Paul Poiret · Planted boat stair',
    kind: 'Period photograph',
    credit: 'A.P. postcard 26 · 1925 exposition · Reproduced by Ariana Martin · Rights unconfirmed',
    source: 'https://www.arianamartin.com/blog/paris-expo-1925',
    locator: 'Postcard on collector’s page',
    size: '1500 × 1012',
    question:
      'Check the eleven pairs of tubs on each side, the low rails and the framed openings. Is the pale edge beyond the stairs a separate vessel?',
    related: '751',
  },
  {
    id: 'Jarvis-486B',
    title: 'Pont Alexandre III · Northwest stone return',
    kind: 'Later detail',
    credit: 'Dennis G. Jarvis · June 2014 · Wikimedia Commons',
    source:
      'https://commons.wikimedia.org/wiki/File:France-000486B_-_Alexandre_III_Bridge_(14893917832).jpg',
    locator: 'Photograph record',
    question:
      'Inspect the folded fins, downward-facing mouth and fluted collar at x1080–1380, y2640–3280. Confirm the outline in Rol before using any modern detail.',
    related: '751',
    size: '6000 × 4000',
  },
  ...bridgeSources,
  ...lamps.map((p): Target => ({
    id: p.id,
    title: 'Pont Alexandre III · ' + lampTitles[p.id],
    kind: 'Later detail',
    credit: p.author + ' · ' + p.date + ' · Wikimedia Commons',
    source: p.source,
    locator: 'Photograph record',
    question: p.detail,
    related: '751',
    preview: './photos/controls/' + p.id + '-preview.jpg',
    // Too large for the site, which never shows it.
    full: '../research/photographs/controls/' + p.id + '.jpg',
    size: p.width + ' × ' + p.height,
    license: p.license,
    licenseUrl: p.licenseUrl,
  })),
]
