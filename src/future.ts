import lamps from './lampSources.json' with { type: 'json' }

// A reference can constrain a single detail before we know its camera.
// Only matches.ts supplies poses to the grid, scoring, or scene markers.
const chartes =
  'https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/08-napolitano_cjm2020-23-02-2026.pdf'
export type Target = {
  id: string
  title: string
  kind: 'Period photograph' | 'Later detail'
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

export const future: Target[] = [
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
    source: 'https://journals.openedition.org/lha/pdf/4135#page=8',
    locator: 'Illustration 5 · p. 7',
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
    id: '753',
    title: 'Pont Alexandre III · South approach',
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
  },
  {
    id: 'A47096S',
    title: 'Pomone · Across the Ganterie garden',
    kind: 'Period photograph',
    credit: 'Léon Auguste · 24 September 1925 · Albert-Kahn · CC0 1.0',
    source:
      'https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Pavillon_du_Gant_%28Grenoble%29%2C_sur_l%27esplanade_des_Invalides_-_A47096S.jpg',
    locator: 'Photograph record',
    question: 'Resolve the foreground pavilion before testing the steps, urns and garden spacing.',
    related: 'A45587S',
    preview: './photos/A47096S.jpg',
    full: './photos/full/A47096S.jpg',
    size: '2560 × 1900',
  },
  ...lamps.map((p, i): Target => ({
    id: p.id,
    title: 'Pont Alexandre III · ' + ['Lamp profile', 'Lantern basket', 'Arm joints from below'][i],
    kind: 'Later detail',
    credit: p.author + ' · ' + p.date + ' · Wikimedia Commons',
    source: p.source,
    locator: 'Photograph record',
    question: p.detail,
    related: '751',
    preview: './photos/controls/' + p.id + '-preview.jpg',
    full: './photos/controls/' + p.id + '.jpg',
    size: p.width + ' × ' + p.height,
    license: p.license,
    licenseUrl: p.licenseUrl,
  })),
]
