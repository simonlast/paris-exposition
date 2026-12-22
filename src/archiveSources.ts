import type { Target } from './future.ts'

// Colour plates from the source catalogue. Only the reduced picture is held.
export const archiveSources: Target[] = [
  {
    id: 'A47919S',
    title: 'Italy · The whole front',
    kind: 'Period photograph',
    source:
      'https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Pavillon_de_l%27Italie_-_A47919S.jpg',
    credit: 'Auguste Léon, 5 November 1925 · Musée départemental Albert-Kahn',
    locator: 'A47919S',
    question:
      'Do the ledges meet the columns at the same heights, and how much narrower is the attic than the wall below?',
    related: '751',
    preview: 'photos/A47919S.jpg',
    full: 'photos/A47919S.jpg',
    size: '593 × 800',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  {
    id: 'A45560S',
    title: 'Studium Louvre and the Bourgogne tower',
    kind: 'Period photograph',
    source:
      'https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-la-tour-de-bourgogne-le-pavillon-des-diamantaires-et-le-pavillon-des-grands-magasins-du-louvre-studium-louvre/617a7a42cf8b8968b337a39d',
    credit: 'Roger Dumas, 22 June 1925 · Musée départemental Albert-Kahn',
    locator: 'A45560S',
    question: 'Where does the faceted Diamantaires pavilion stand between the tower and the gallery?',
    related: 'A45587S',
    preview: 'photos/A45560S.jpg',
    full: 'photos/A45560S.jpg',
    size: '960 × 712',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    id: 'A46163S',
    title: 'Foreign gallery and the painted gable',
    kind: 'Period photograph',
    source:
      'https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Galeries_des_sections_%C3%A9trang%C3%A8res%2C_%C3%A0_gauche_le_patio_Bouchard_-_A46163S.jpg',
    credit: 'Auguste Léon, 2 September 1925 · Musée départemental Albert-Kahn',
    locator: 'A46163S',
    question: 'How does the painting run behind the two marble piers?',
    related: 'A45587S',
    preview: 'photos/A46163S.jpg',
    full: 'photos/A46163S.jpg',
    size: '800 × 593',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
]
