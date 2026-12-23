import type { Balcony, Front, Row } from './streetFront.ts'

// The houses that face the fair, one by one. The rue de Constantine is read
// from A-144_0046 and A-144_0047, taken on 24 May 1925: tools/streetFronts.py
// lays both flat along the building line. Openings, balconies, dormers and
// blinds stand where they show, to about 0.4 m. Mouldings and ironwork are too
// fine for those plates and follow the usual pattern of such fronts.

const even = (first: number, step: number, count: number) =>
  Array.from({ length: count }, (_, i) => first + step * i)
const row = (sill: number, head: number, wide: number, state: string, more: Partial<Row> = {}): Row => ({
  sill,
  head,
  wide,
  state,
  ...more,
})

// The west wing of the Foreign Ministry, along the Esplanade.
const ministry: Front = (() => {
  const north = even(14, 2.63, 10),
    middle = even(47.1, 3.29, 15),
    south = even(102.1, 2.63, 10)
  const ends = [6.5, 132.6],
    gates = [42.1, 97.4]
  const bays = [...north, ...middle, ...south]
  const plain = { frame: 0.2, depth: 0.42 }
  return {
    from: [138.9, 143.6],
    to: [138.1, 281.3],
    eaves: 20.7,
    tone: 0.96,
    rustic: 3.2,
    bays,
    rows: [
      row(0.95, 2.75, 1.25, '.'.repeat(35), { ...plain, frame: 0 }),
      row(4.95, 7.05, 1.25, 'BB..B..BBB' + 'BBBB.B..B..B.BB' + '.BB.BBB.BB', plain),
      row(8.9, 10.6, 1.25, 'BBB......B' + '...B....BB.....' + '.....BB...', plain),
      row(12.95, 15.1, 1.25, '...BBBBB.B' + '.BBBBBBB.BBBBBB' + '..BBB..BBB', plain),
      row(16.95, 18.75, 1.2, '...B......' + 'B..B.BBBB...B.B' + '...BBB.BB.', plain),
      row(0.5, 6.1, 2.8, 'DD', { bays: gates, top: 'arch', depth: 0.9, frame: 0.3 }),
      row(4.95, 7.05, 1.3, 'BB', { ...plain, bays: ends }),
      row(0.95, 2.75, 1.25, '..', { ...plain, bays: ends, frame: 0 }),
      row(8.8, 10.4, 1.2, '....', { ...plain, bays: [...ends, ...gates] }),
      row(12.8, 15.5, 1.4, '.B.B', { ...plain, bays: [...ends, ...gates], top: 'hood' }),
      row(17, 18.7, 1.2, '.B.B', { ...plain, bays: [...ends, ...gates] }),
    ],
    bands: [
      [3.2, 0.4, 0.14],
      [4.4, 0.3, 0.12],
      [11.1, 0.6, 0.42],
      [12.45, 0.25, 0.16],
    ],
    forward: [
      [0.01, 11, 0.3],
      [39, 45.4, 0.3],
      [94, 100.7, 0.3],
      [126.9, 137.69, 0.3],
    ],
    pilasters: [1.6, 9.8, 128.2, 136.4].map((u) => [u, 1.1, 12.7, 19.6] as const),
    balconies: [
      ...ends.map((u) => ({ y: 12.1, from: u - 2.7, to: u + 2.7, out: 1.3, stone: true })),
      ...gates.map((u) => ({ y: 12.1, from: u - 1.3, to: u + 1.3, out: 0.9, stone: true })),
    ],
    cornice: { high: 1.1, out: 0.85, blocks: true },
    parapet: { high: 1.25, every: 3.3 },
    terrace: [
      [0, 40.3, 0.6, 1.8],
      [43.9, 95.6, 0.6, 1.8],
      [99.2, 137.7, 0.6, 1.8],
    ],
  }
})()

export const constantine: Front[] = [
  ministry,
  {
    // The tall house at the corner of the rue de l'Université.
    from: [136.6, 303.6],
    to: [136.5, 327.3],
    eaves: 20.25,
    bays: [2.6, 7.85, 11.95, 16.1, 20.7],
    rustic: 6.6,
    rows: [
      row(0.7, 2.75, 1.5, '..D..'),
      row(3.75, 5.95, 1.6, '.HHH.', { frame: 0 }),
      row(7, 10.35, 1.7, '.B...', { top: 'lintel' }),
      row(11.25, 14.4, 1.7, '.....', { rail: true }),
      row(15.2, 18.2, 1.7, '.....', { rail: true }),
    ],
    forward: [
      [0.01, 5.1, 0.5],
      [18.3, 23.69, 0.5],
    ],
    bands: [[14.75, 0.2, 0.12]],
    balconies: [{ y: 6.95, from: 0.05, to: 23.6, out: 0.95 }],
    cornice: { high: 0.9, out: 0.95, blocks: true },
    dormers: {
      at: [2.6, 7.85, 11.95, 16.1, 20.7],
      low: 0.5,
      high: 3.1,
      wide: 1.6,
      state: 'BBBBB',
      stone: true,
    },
  },
  {
    from: [136.5, 327.3],
    to: [136.4, 357.5],
    eaves: 17.1,
    tone: 1.12,
    bays: even(1.95, 4.4, 7),
    rustic: 7.2,
    rows: [
      row(0.8, 2.85, 1.45, '...D...', { frame: 0 }),
      row(3.75, 7, 1.45, '.......', { rail: true, frame: 0 }),
      row(8, 12.4, 1.55, '......B', { top: 'lintel', rail: true }),
      row(13.9, 15.65, 1.4, '.......'),
    ],
    bands: [
      [3.35, 0.22, 0.12],
      [7.45, 0.3, 0.2],
    ],
    balconies: [{ y: 7.75, from: 7.4, to: 22.6, out: 0.95 }],
    cornice: { high: 0.95, out: 0.6, blocks: true },
    parapet: { high: 0.7, from: 8.2, to: 22, every: 4.6, open: false },
    dormers: { at: even(1.95, 4.4, 7), low: 0.9, high: 1.9, wide: 0.8, state: 'BBBBBBB' },
  },
  {
    from: [136.4, 357.5],
    to: [136.4, 368.4],
    eaves: 12.85,
    tone: 0.92,
    bays: [2.1, 5.55, 9],
    rows: [
      row(0.9, 2.9, 1.4, '.D.'),
      row(4.4, 7.4, 1.35, 'B.B', { rail: true }),
      row(8.8, 11.6, 1.35, 'B.B', { rail: true }),
    ],
    bands: [
      [3.55, 0.24, 0.13],
      [7.95, 0.2, 0.1],
    ],
    dormers: { at: [2.1, 5.55, 9], low: 0.6, high: 2.35, wide: 0.95, state: '.BB' },
  },
  {
    from: [136.4, 368.4],
    to: [136.2, 390.1],
    eaves: 14.35,
    bays: [2.3, 5.95, 10.4, 15.5, 19.4],
    rustic: 7.4,
    rows: [
      row(1, 3.1, 1.5, '..D..'),
      row(4.2, 7, 1.6, 'CCCCC', { frame: 0, rail: true }),
      row(8.6, 12, 1.7, 'BBHBB', { top: 'arch', rail: true }),
    ],
    bands: [
      [3.45, 0.24, 0.13],
      [7.5, 0.28, 0.18],
    ],
    balconies: [{ y: 7.95, from: 7.6, to: 13.2, out: 0.95 }],
    pilasters: [0.55, 4.15, 8.1, 12.95, 17.45, 21.15].map((u) => [u, 0.5, 7.9, 13.4] as const),
    cornice: { high: 0.95, out: 0.6, blocks: true },
    parapet: { high: 1.05, every: 4.3 },
    dormers: { at: [2.3, 5.95, 10.4, 15.5, 19.4], low: 1, high: 2.7, wide: 0.95, state: 'BBBBB' },
    canopies: [[10.4, 3.4, 3.35]],
  },
  {
    from: [136.2, 390.1],
    to: [136.2, 402.6],
    eaves: 13.1,
    tone: 0.94,
    bays: [2.7, 6.5, 10.3],
    rows: [
      row(1, 3.2, 1.4, 'D..'),
      row(4.3, 7.7, 1.4, '...', { rail: true }),
      row(9, 11.7, 1.4, 'BBB', { rail: true }),
    ],
    bands: [
      [3.65, 0.24, 0.13],
      [8.25, 0.2, 0.1],
    ],
    dormers: { at: [2.7, 6.5, 10.3], low: 0.6, high: 2.4, wide: 0.95, state: 'BBB' },
    canopies: [[2.7, 3, 3.3]],
  },
  {
    // From the rue Saint-Dominique southward.
    from: [136.1, 414.3],
    to: [136, 427],
    eaves: 13,
    tone: 0.95,
    bays: [1.85, 5.8, 9.7],
    rows: [
      row(1.35, 2.85, 0.85, '....', { bays: [1.2, 2.6, 4.9, 6.3] }),
      row(0.1, 3, 1.6, 'D', { bays: [9.7] }),
      row(4.2, 7.6, 1.5, '..H', { rail: true }),
      row(9, 11.8, 1.5, '..H', { rail: true }),
    ],
    bands: [
      [3.5, 0.24, 0.13],
      [8.25, 0.2, 0.1],
    ],
    dormers: { at: [1.85, 5.8, 9.7], low: 0.55, high: 2.4, wide: 1.1, state: 'BBB', stone: true },
    canopies: [[9.6, 4.4, 3.25]],
  },
  {
    from: [136, 427],
    to: [136, 449.8],
    eaves: 14.4,
    tone: 1.04,
    bays: [1.5, 5.4, 9.5, 13.3, 17, 20.9],
    rustic: 7,
    rows: [
      row(1.35, 2.85, 1.05, '....', { bays: [2.2, 13.3, 17, 20.9] }),
      row(0.1, 3, 1.5, 'D', { bays: [9.9] }),
      row(0.1, 3, 0.95, 'D', { bays: [0.8] }),
      row(4.15, 6.75, 1.6, 'HH....', { frame: 0, rail: true }),
      row(7.75, 12.6, 1.95, 'BBBBBB', { rail: true }),
    ],
    bands: [
      [3.45, 0.24, 0.13],
      [7, 0.25, 0.16],
    ],
    balconies: [{ y: 7.45, from: 3.7, to: 18.9, out: 0.95 }],
    pilasters: [3.45, 7.45, 11.4, 15.15, 18.95].map((u) => [u, 0.75, 7.6, 13.1] as const),
    cornice: { high: 1.15, out: 0.6, blocks: true },
    parapet: { high: 1.05, every: 3.75 },
    dormers: { at: [1.5, 5.4, 9.5, 13.3, 17, 20.9], low: 1.1, high: 2.3, wide: 0.85, state: '..BB..' },
    canopies: [[8.2, 6.4, 3.25]],
  },
  {
    from: [135.9, 449.8],
    to: [135.9, 462.8],
    eaves: 12.85,
    tone: 0.97,
    bays: [2, 6.2, 10.4],
    rows: [
      row(1.35, 2.85, 0.9, '..', { bays: [5.3, 7] }),
      row(0.1, 3, 1.5, 'D', { bays: [1.7] }),
      row(0.1, 3, 0.95, 'D', { bays: [9.8] }),
      row(4.4, 7.7, 1.8, 'BBB', { rail: true }),
      row(9, 11.55, 1.5, 'BB.', { rail: true }),
    ],
    bands: [
      [3.55, 0.24, 0.13],
      [8.1, 0.2, 0.1],
    ],
    dormers: { at: [2, 6.2, 10.4], low: 0.5, high: 2.7, wide: 1.3, state: '...', stone: true },
    canopies: [[1.75, 3.3, 3.35]],
  },
  {
    from: [135.9, 462.8],
    to: [135.9, 486.9],
    eaves: 14.6,
    tone: 1.05,
    bays: [2.2, 5.1, 7.95, 11.5, 15.1, 18.05, 21.1],
    rustic: 4.6,
    rows: [
      row(0.6, 3.1, 1.35, '... ...', { frame: 0 }),
      row(0.1, 3.1, 1.7, 'D', { bays: [11.2] }),
      row(5.35, 9.6, 1.4, 'BB..B.B', { top: 'arch', rail: true }),
      row(11.2, 13.75, 1.3, 'BBBBBBB', { rail: true }),
    ],
    bands: [
      [4.5, 0.3, 0.18],
      [10.35, 0.2, 0.1],
    ],
    balconies: [
      { y: 5.2, from: 9.3, to: 13.7, out: 0.95 },
      { y: 11, from: 9.8, to: 13.2, out: 0.8 },
    ],
    pilasters: [0.6, 23.4].map((u) => [u, 0.9, 4.9, 14] as const),
    cornice: { high: 0.8, out: 0.6, blocks: true },
    parapet: { high: 0.95, every: 3.3, open: false },
    dormers: {
      at: [2.2, 5.1, 7.95, 11.5, 15.1, 18.05, 21.1],
      low: 1,
      high: 2.7,
      wide: 1.15,
      state: 'BBBB...',
    },
    canopies: [[10.4, 5, 3.4]],
  },
  {
    // The wall of the garden south of it, under tall trees.
    from: [135.9, 486.9],
    to: [135.7, 539.7],
    eaves: 3.1,
    tone: 0.9,
    bays: [],
    rows: [],
    cornice: { high: 0.16, out: 0.08 },
    thick: 0.45,
  },
  {
    // Two tall houses built as one front.
    from: [135.7, 539.7],
    to: [135.5, 573.6],
    eaves: 22.7,
    tone: 1.02,
    bays: [2, 6.9, 10.4, 14.4, 18.2, 22.1, 25.6, 30.4],
    rustic: 7,
    rows: [
      row(0.9, 3.2, 1.35, '..D..D..', { frame: 0 }),
      row(4.45, 6.65, 1.4, '........', { frame: 0 }),
      row(8.3, 10.6, 1.45, 'B...BBBB', { top: 'lintel' }),
      row(12.1, 14.6, 1.45, 'BBB.BBB.', { rail: true }),
      row(15.7, 18.1, 1.45, 'BBBBBBBB', { rail: true }),
      row(19.75, 21.8, 1.4, 'B.BB..BB'),
    ],
    forward: [
      [0.01, 4.4, 0.55],
      [28.6, 33.89, 0.55],
    ],
    bands: [
      [11.25, 0.2, 0.1],
      [15.1, 0.2, 0.1],
    ],
    balconies: [
      { y: 7.5, from: 5, to: 27.3, out: 0.95 },
      { y: 19, from: 0.05, to: 33.8, out: 0.95 },
    ],
    cornice: { high: 0.9, out: 0.75, blocks: true },
    parapet: { high: 0.9, every: 3.4 },
    dormers: {
      at: [2, 6.9, 10.4, 14.4, 18.2, 22.1, 25.6, 30.4],
      low: 0.9,
      high: 3.1,
      wide: 1.5,
      state: 'BBB..BBB',
      stone: true,
    },
  },
  {
    // Low white houses, down to the rue de Grenelle.
    from: [135.5, 573.6],
    to: [135.4, 589.8],
    eaves: 8.5,
    plaster: true,
    bays: [4.7, 9.4, 13.8],
    rows: [
      row(1.4, 3.1, 0.75, '.', { bays: [0.9], frame: 0.08 }),
      row(5.3, 6.6, 0.75, '.', { bays: [0.9], frame: 0.08 }),
      row(0.9, 3.8, 1.4, ' ..', { frame: 0.1 }),
      row(0.1, 3.3, 1.8, 'D', { bays: [4.7], frame: 0.1 }),
      row(0.1, 2.6, 0.9, 'D', { bays: [2.6], frame: 0.1 }),
      row(5.4, 7.9, 1.5, 'HHH', { frame: 0.1 }),
    ],
    bands: [[4.35, 0.18, 0.09]],
    cornice: { high: 0.4, out: 0.4 },
    dormers: { at: [4.7, 9.4, 13.8], low: 0.7, high: 1.8, wide: 0.8, state: '.BB' },
    canopies: [[4.5, 3.4, 3.55]],
  },
  {
    from: [135.4, 589.8],
    to: [135.3, 601.4],
    eaves: 8.5,
    plaster: true,
    bays: [2, 5.9, 9.6],
    rows: [
      row(0.7, 3.9, 1.4, '...', { frame: 0.1 }),
      row(5.2, 7.9, 1.5, 'HHH', { frame: 0.1, rail: true }),
    ],
    bands: [[4.35, 0.18, 0.09]],
    balconies: [{ y: 4.7, from: 8.2, to: 11.4, out: 0.9 }],
    cornice: { high: 0.4, out: 0.4 },
    dormers: { at: [2, 5.9, 9.6], low: 0.6, high: 1.9, wide: 0.85, state: '..B' },
  },
  {
    from: [135.3, 601.4],
    to: [135.2, 618.4],
    eaves: 8.5,
    plaster: true,
    bays: [1.8, 5.2, 9.2, 13.4],
    rows: [
      row(0.6, 3.9, 1.7, '....', { frame: 0.1 }),
      row(5.1, 7.9, 1.8, 'H...', { frame: 0.1, rail: true }),
    ],
    bands: [[4.35, 0.18, 0.09]],
    balconies: [{ y: 4.7, from: 0.2, to: 3.4, out: 0.9 }],
    cornice: { high: 0.4, out: 0.4 },
  },
]

// The rue Fabert as A-144_0046 shows it from behind: a garden with its wall
// where a low house stands today. The wall's height is inferred.
const fabertGarden: Front = {
  from: [-139.5, 264.4],
  to: [-139.7, 227.6],
  eaves: 3.1,
  tone: 0.92,
  bays: [],
  rows: [],
  cornice: { high: 0.16, out: 0.08 },
  thick: 0.45,
}
const longBays = [1.4, 4.9, 8.3, 11.5, 14.7, 18, 21.2, 24.5, 27.8, 31, 34.9]
// The place at the Pont des Invalides and the houses round it, read from
// A-144_0024 of the same morning, whose camera is solved to about 0.3 m. The
// lower floors on the rue Jean-Goujon stand in shadow and are inferred.
const place: Front[] = [
  {
    // The corner house, with its two rows of attic windows.
    from: [-288, -155.5],
    to: [-272.2, -144.4],
    eaves: 14.7,
    bays: [5.4, 8.35, 11.4, 15.8],
    rows: [
      row(1.95, 3.9, 1.35, '...B', { frame: 0.12 }),
      row(5.8, 8.75, 1.3, 'B.BB'),
      row(10.75, 13.3, 1.3, 'BBBB'),
    ],
    bands: [
      [0.7, 0.35, 0.2],
      [4.65, 0.4, 0.28],
      [9.55, 0.4, 0.3],
    ],
    cornice: { high: 0.85, out: 0.7, blocks: true },
    dormers: { at: [5.4, 8.35, 11.4, 15.8], low: 0.75, high: 3, wide: 1.25, state: 'BBBB', stone: true },
  },
  {
    // The wing behind it on the rue Jean-Goujon.
    from: [-301.7, -165.3],
    to: [-294.1, -159.9],
    eaves: 14.7,
    bays: [2.2, 4.75, 7.25],
    rows: [
      row(0.9, 3.7, 1.2, '...', { frame: 0.12 }),
      row(5.6, 8.8, 1.15, 'BBB'),
      row(10.4, 13.1, 1.15, 'BBB'),
    ],
    bands: [
      [4.65, 0.4, 0.28],
      [9.55, 0.4, 0.3],
    ],
    cornice: { high: 0.85, out: 0.7, blocks: true },
    dormers: { at: [2.2, 4.75, 7.25], low: 0.75, high: 2.9, wide: 1.25, state: '...', stone: true },
  },
  {
    from: [-317.5, -176.5],
    to: [-301.7, -165.3],
    eaves: 12.6,
    tone: 1.05,
    bays: [1.5, 4.3, 7.1, 9.9, 12.7, 15.5, 18],
    rows: [
      row(1, 3.6, 1.2, '...D...', { frame: 0.12 }),
      row(5.1, 7.9, 1.15, 'BBBBBBB'),
      row(9.2, 11.4, 1.15, 'BBBBBBB'),
    ],
    bands: [
      [4.3, 0.25, 0.14],
      [8.55, 0.22, 0.12],
    ],
    cornice: { high: 0.6, out: 0.5 },
    dormers: { at: [1.5, 7.1, 12.7], low: 1.1, high: 2.3, wide: 0.75, state: '...' },
  },
  {
    // A tall front of eight bays, its shutters and blinds closed.
    from: [-343.4, -194.8],
    to: [-317.5, -176.5],
    eaves: 21.5,
    tone: 1.1,
    bays: [3, 6.6, 10.3, 13.8, 17.6, 21.25, 24.9, 28.4],
    rows: [
      row(1, 3.6, 1.35, '...D....', { frame: 0.12 }),
      row(5.3, 8.5, 1.4, 'B.......'),
      row(9.8, 12.9, 1.45, '.BB.BBBB'),
      row(14.2, 17, 1.45, 'BBBBBBBB'),
      row(18.6, 20.8, 1.45, 'BBBBBBBB'),
    ],
    bands: [
      [4.4, 0.3, 0.18],
      [13.4, 0.24, 0.14],
      [17.5, 0.3, 0.2],
    ],
    balconies: [{ y: 13.7, from: 9.2, to: 15, out: 0.9 }],
    cornice: { high: 0.8, out: 0.65, blocks: true },
    dormers: {
      at: [1.5, 5, 8.6, 12.1, 15.7, 19.6, 23.2, 27],
      low: 1.9,
      high: 2.8,
      wide: 0.7,
      state: '........',
    },
  },
  {
    // The long house on the Cours. Pilasters part its bays above the first ledge.
    from: [-329.5, -121.1],
    to: [-292.4, -125],
    eaves: 19,
    bays: longBays,
    rustic: 5.5,
    rows: [
      row(0.75, 1.35, 1.2, '.'.repeat(11), { frame: 0 }),
      row(2.7, 4.85, 1.3, '.'.repeat(11), { frame: 0.1 }),
      row(6.25, 9.3, 1.3, '.'.repeat(11), { rail: true }),
      row(10.75, 13.7, 1.3, '...B.......', { rail: true }),
      row(15.1, 17.7, 1.3, '.HHH.......'),
    ],
    bands: [
      [5.55, 0.35, 0.3],
      [10.05, 0.35, 0.3],
      [14.05, 0.25, 0.2],
    ],
    pilasters: longBays.slice(1).map((u, i) => [(u + longBays[i]) / 2, 0.42, 5.9, 14] as const),
    balconies: [{ y: 14.5, from: 0.1, to: 37.2, out: 0.75 }],
    cornice: { high: 0.95, out: 0.75, blocks: true },
    dormers: { at: longBays.slice(1), low: 0.7, high: 2.9, wide: 1.25, state: '....BBB...' },
  },
  {
    // The tall house beside it, with a bay at each end under a rounded gable.
    from: [-345.8, -119.4],
    to: [-329.5, -121.1],
    eaves: 27.4,
    tone: 1.08,
    bays: [2, 5.4, 8.6, 12, 14.6],
    rustic: 3.6,
    rows: [
      row(0.9, 3.1, 1.4, '..D..', { frame: 0.12 }),
      row(4.1, 6.7, 1.5, 'B.B..'),
      row(8, 10.7, 1.4, '.....'),
      row(12, 14.5, 1.4, 'BB.BB', { rail: true }),
      row(15.4, 17.8, 1.4, '.....', { rail: true }),
      row(20, 22.7, 1.45, 'HHH.H'),
      row(24.4, 26.5, 1.3, '.....'),
    ],
    forward: [
      [0.12, 3.95, 1.1],
      [10.7, 16.15, 1.1],
    ],
    bands: [[3.6, 0.3, 0.16]],
    balconies: [
      { y: 7.6, from: 0.15, to: 3.92, out: 0.8, stone: true },
      { y: 7.6, from: 4, to: 10.65, out: 0.8 },
      { y: 7.6, from: 10.73, to: 16.12, out: 0.8, stone: true },
      { y: 11.6, from: 10.73, to: 16.12, out: 0.6, stone: true },
      { y: 19.4, from: 0.15, to: 3.92, out: 0.8, stone: true },
      { y: 19.4, from: 4, to: 10.65, out: 0.6 },
      { y: 19.4, from: 10.73, to: 16.12, out: 0.8, stone: true },
    ],
    cornice: { high: 0.9, out: 0.6, blocks: true },
    crowns: [
      [0.4, 3.7, 1.7],
      [11, 15.85, 2.1],
    ],
    dormers: { at: [5.4, 8.6], low: 0.8, high: 2.8, wide: 1.4, state: '..' },
  },
  {
    // The mansion that stood back in its garden, where a later house is now.
    from: [-384.7, -146.2],
    to: [-349.7, -149.5],
    eaves: 10.9,
    tone: 1.04,
    bays: [1.9, 5.4, 9.2, 12.3, 15.5, 18.8, 22, 25.2, 29.4, 32.8],
    rows: [row(0.9, 4.1, 1.35, '....HH.HH.', { top: 'arch' }), row(6.7, 9.3, 1.3, 'B...B..B.B')],
    forward: [
      [0.01, 8, 0.5],
      [27.3, 35.1, 0.5],
    ],
    bands: [[5.1, 0.35, 0.3]],
    balconies: [{ y: 5.7, from: 28.2, to: 34.2, out: 0.9 }],
    cornice: { high: 0.9, out: 0.8 },
    dormers: {
      at: [1.9, 5.4, 9.2, 12.3, 15.5, 18.8, 22, 25.2, 29.4, 32.8],
      low: 1,
      high: 3,
      wide: 1.3,
      state: '..BBB...B.',
    },
  },
  {
    // The low wall and railing of its garden, along the Cours.
    from: [-378.9, -115.8],
    to: [-345.8, -119.4],
    eaves: 1.15,
    tone: 1.05,
    bays: [],
    rows: [],
    pilasters: even(1.5, 5, 7).map((u) => [u, 0.5, 0.05, 1.1] as const),
    cornice: { high: 0.12, out: 0.08 },
    thick: 0.45,
    fence: 1.6,
  },
]

// Houses that stood lower or higher in 1925 than today's survey has them, by a
// point on their outline. Nought is a house that was not there yet. Read off the
// roof edges in the same plate, to about a metre and a half.
export const changed: readonly {
  at: readonly [x: number, z: number]
  eaves: number
  alone?: boolean
}[] = [
  { at: [-139.6, 239.5], eaves: 0 },
  { at: [-138, 479.9], eaves: 20 },
  { at: [-146.9, 583.3], eaves: 21 },
  { at: [-152.1, 608.2], eaves: 17 },
  // It stood alone above the garden, bare walled, under a zinc roof whose seams show.
  { at: [-346.7, -129.3], eaves: 27.4, alone: true },
  { at: [-360.6, -132.7], eaves: 0 },
  { at: [-363.3, -156.4], eaves: 0 },
]

// Houses that stood in 1925 and are gone from the survey: a street side first,
// then on round with the house on the right. Their depth and the slopes behind
// the cornice are read from the roof in the same plate.
export const gone: readonly { corners: readonly (readonly [x: number, z: number])[]; eaves: number }[] =
  [
    {
      corners: [
        [-349.7, -149.5],
        [-384.7, -146.2],
        [-386.8, -168],
        [-351.8, -171.3],
      ],
      eaves: 10.9,
    },
  ]

// Rows of fronts that a visitor sees from the edge of the fair, each packed
// round its middle. Every street front that stands within `near` metres of
// `box` (west, east, north, south) gets real depth.
export const streets: {
  middle: readonly [number, number]
  box: readonly [number, number, number, number]
  near: number
  fronts: readonly Front[]
}[] = [
  { middle: [136, 380], box: [110, 125, 145, 620], near: 45, fronts: constantine },
  { middle: [-140, 380], box: [-120, -100, 145, 625], near: 42, fronts: [fabertGarden] },
  { middle: [-310, -170], box: [-300, -200, -160, -60], near: 75, fronts: place },
  { middle: [151, 110], box: [138, 166, 88, 125], near: 3, fronts: [] },
]

const part = (n: number) => n - Math.floor(n)

// The side of a photographed house that no plate shows: its floors carried on
// round the corner, and nothing added.
export function aside(like: Front, from: Front['from'], to: Front['to']): Front {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1])
  const count = Math.max(1, Math.round(long / 3.5))
  const bays = even(long / count / 2, long / count, count)
  const usual = like.rows.filter((r) => !r.bays && r.head - r.sill < 5)
  // Windows that keep their own spacing on the ground floor do so only in front.
  const ground = like.rows.find((r) => r.bays && r.head < Math.min(...usual.map((u) => u.sill)))
  return {
    from,
    to,
    eaves: like.eaves,
    tone: like.tone,
    plaster: like.plaster,
    rustic: like.rustic,
    bands: like.bands,
    cornice: like.cornice,
    parapet: like.parapet && { ...like.parapet, from: undefined, to: undefined },
    bays,
    rows: [...(ground ? [ground] : []), ...usual].map((r) => ({
      ...r,
      bays: undefined,
      state: '.'.repeat(count),
      wide: Math.min(r.wide, 1.5),
    })),
    dormers: like.dormers && { ...like.dormers, at: bays, state: '.'.repeat(count) },
  }
}

// A front that no photograph shows yet, on the common pattern of the street:
// windows of one kind on every floor, long balconies on the second and the
// fifth, a plain ground floor with a door. Inferred.
export function ordinary(from: Front['from'], to: Front['to'], eaves: number, seed: number): Front {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1])
  const count = Math.max(1, Math.round(long / 3.15))
  const bays = even(long / count / 2, long / count, count)
  const floors = Math.round((eaves - 4.5) / 3.2)
  const storey = (eaves - 4.5) / Math.max(1, floors)
  const shutters = part(seed * 17.3) < 0.42 && long / count > 2.7
  const door = long > 9 ? Math.floor(part(seed * 37) * count) : -1
  // Corner houses turn in short facets, each with one narrow window.
  const wide = Math.min(1.2, long * 0.5)
  const rows: Row[] = [
    row(0.95, 3.05, wide, Array.from(bays, (_, i) => (i === door ? 'D' : '.')).join(''), {
      frame: 0.12,
    }),
  ]
  const balconies: Balcony[] = []
  for (let k = 0; k < floors; k++) {
    const y = 4.55 + k * storey
    const high = Math.min(2.6, storey * (0.76 - 0.025 * k))
    const run = floors > 3 && (k === 1 || k === 4)
    rows.push(
      row(y + 0.12, y + 0.12 + high, wide, (shutters && !run ? 'S' : '.').repeat(count), {
        rail: true,
        frame: 0.13,
        top: k === 1 && part(seed * 5.7) < 0.5 && storey > 2.9 ? 'lintel' : undefined,
      }),
    )
    if (run) balconies.push({ y, from: 0.02, to: long - 0.02, out: 0.75, bare: long < 3 })
  }
  return {
    from,
    to,
    eaves,
    tone: 0.86 + 0.2 * part(seed * 91.7),
    bays,
    rows,
    balconies,
    rustic: floors && part(seed * 7.9) < 0.6 ? 4.2 : 0,
    bands: [
      ...(floors ? [[4.2, 0.24, 0.13] as const] : []),
      ...(floors > 2 ? [[4.45 + (floors - 1) * storey, 0.2, 0.1] as const] : []),
    ],
    cornice: { high: 0.7, out: 0.55, blocks: part(seed * 3.3) < 0.4 },
    dormers:
      eaves > 7.5 ? { at: bays, low: 0.55, high: 2.2, wide: 1, state: '.'.repeat(count) } : undefined,
  }
}
