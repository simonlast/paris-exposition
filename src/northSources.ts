import { report } from './bridgeSources.ts'
import type { Target } from './future.ts'

export const northSources: Target[] = [
  {
    id: '696',
    title: 'Porte d’honneur and Pont Alexandre III',
    kind: 'Period photograph',
    credit: 'Éditions artistiques LIP · J. Cormault, Paris · 1925 postcard, photographer unidentified',
    source:
      'https://commons.wikimedia.org/wiki/File:Paris-FR-75-Expo_1925_Arts_d%C3%A9coratifs-Porte_d%27Honneur_%26_Pont_Alexandre_III.jpg',
    locator: 'Paris & ses Merveilles · Postcard dated 3 July 1925 · View south',
    question:
      'Compare the four bridge capitals, then check Italy and the clock to the right. How do the stepped openings frame the central avenue?',
    related: '751',
    preview: 'photos/696.jpg',
    full: 'photos/full/696.jpg',
    size: '3458 × 2265',
    license: 'Public domain',
    licenseUrl: 'https://creativecommons.org/publicdomain/mark/1.0/',
  },
  {
    id: 'A46137S',
    title: 'Tourisme · Beyond the western gate',
    kind: 'Period photograph',
    credit: 'Auguste Léon, 26 August 1925 · Musée départemental Albert-Kahn',
    source:
      'https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-porte-d-honneur-entre-grand-et-petit-palais/617a7a42cf8b8968b337a58b',
    locator: 'A46137S · Western screens, Italy and the clock tower',
    question:
      'Are the roof of Italy and four projecting shelves beside the clock in the same relation at ground level?',
    related: '751',
    preview: 'photos/A46137S.jpg',
    full: 'photos/full/A46137S.jpg',
    size: '2560 × 1900',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  report('v2-0097.gif', {
    id: 'CNAM-II-6',
    title: 'Tourisme · Mallet-Stevens',
    kind: 'Period photograph',
    credit: 'Rapport général, vol. II, pl. VI',
    source: 'https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.2/0097',
    locator: 'North entrance · Italy at left, Grand Palais behind',
    size: '1018 × 1323',
    question:
      'How far does the terrace project, and where does the vertical sign sit against the tower?',
    related: '751',
  }),
  report('v2-0105.gif', {
    id: 'CNAM-II-10',
    title: 'Porte d’honneur · Favier and Ventre',
    kind: 'Period photograph',
    credit: 'Rapport général, vol. II, pl. X',
    source: 'https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.2/0105',
    locator: 'Oblique of the grilles and unequal pylons',
    size: '1018 × 1323',
    question: 'How do the clustered pylon tops step back, and what stands behind the grilles?',
    related: '751',
  }),
  report('v2-0247.gif', {
    id: 'CNAM-II-80',
    title: 'Italy · Brasini',
    kind: 'Period photograph',
    credit: 'Rapport général, vol. II, pl. LXXX',
    source: 'https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.2/0247',
    locator: 'Southeast corner',
    size: '1018 × 1323',
    question: 'Which courses are brick, and how is the side window framed?',
    related: '751',
  }),
  report('v3-0037.gif', {
    id: 'CNAM-III-5',
    title: 'Porte d’honneur · Outer pair, with the shop gallery',
    kind: 'Period photograph',
    credit: 'Rapport général, vol. III, pl. V',
    source: 'https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.3/0037',
    locator: 'Two photographs on one plate',
    size: '946 × 1318',
    question: 'What closes the bay beneath the relief, and how long is the run of shops below?',
    related: '751',
  }),
]
