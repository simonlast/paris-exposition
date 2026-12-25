import type { Balcony, Front, Row } from './streetFront.ts'

// The houses that face the fair, one by one. The rue de Constantine is read
// from A-144_0046 and A-144_0047, taken on 24 May 1925: tools/streetFronts.py
// lays both flat along the building line. Openings, balconies, dormers and
// blinds stand where they show, to about 0.4 m. All but the low white houses at
// the south end still stand, so what is too fine for those plates comes from
// today's street photographs laid flat (tools/streetToday.py): grilles, doors,
// keystones, scrolls, channelled stone. Faces and garlands carved on them are
// left as plain blocks. The glazed canopies stood in 1925; one still does.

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
  const plain = { frame: 0, depth: 0.42 }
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
      row(0.5, 6.1, 2.8, 'DD', { bays: gates, top: 'arch', depth: 0.9, frame: 0.42 }),
      row(4.95, 7.05, 1.3, 'BB', { ...plain, frame: 0.2, top: 'pediment', bays: ends }),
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
    pilasters: [
      ...[1.6, 9.8, 128.2, 136.4].map((u) => [u, 1.1, 12.7, 19.6] as const),
      // Between the windows of the middle, up both of its upper floors.
      ...even(45.45 + 3.29, 3.29, 14).map((u) => [u, 0.95, 12.7, 19.6] as const),
    ],
    balconies: [
      ...ends.map((u) => ({
        y: 12.1,
        from: u - 2.7,
        to: u + 2.7,
        out: 1.3,
        stone: true,
        scrolls: [u - 1.9, u + 1.9],
      })),
      ...gates.map((u) => ({
        y: 12.1,
        from: u - 1.3,
        to: u + 1.3,
        out: 0.9,
        stone: true,
        scrolls: [u - 0.95, u + 0.95],
      })),
    ],
    cornice: { high: 1.1, out: 0.85, blocks: true },
    parapet: { high: 1.25, every: 3.3 },
    terrace: [
      [0, 40.3, 0.6, 1.8, 1.5],
      [43.9, 95.6, 0.6, 1.8, 1.5],
      [99.2, 137.7, 0.6, 1.8, 1.5],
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
    rustic: 7.4,
    grooves: [
      [0, 5.1, 7.36, 19.2],
      [18.3, 23.7, 7.36, 19.2],
    ],
    rows: [
      row(0.9, 2.75, 1.4, '. D.D', { frame: 0.12 }),
      row(4, 6.6, 1.6, '.HHH.', { frame: 0, rail: true, top: 'arch', rise: 0.35, key: true }),
      row(7.85, 10.7, 1.5, '.B...', { frame: 0.16, rail: true, key: true }),
      row(11.75, 14.6, 1.5, '.....', { frame: 0.16, rail: true, key: true }),
      row(15.7, 18.4, 1.5, '.....', { frame: 0.16, rail: true }),
    ],
    forward: [
      [0.01, 5.1, 0.5],
      [18.3, 23.69, 0.5],
    ],
    bands: [[7.35, 0.4, 0.3]],
    balconies: [
      { y: 7.7, from: 0.35, to: 4.85, out: 0.85, scrolls: [1.1, 4.1] },
      { y: 7.7, from: 18.45, to: 22.95, out: 0.85, scrolls: [19.2, 22.2] },
      ...[11.6, 15.55].flatMap((y) =>
        [2.6, 7.85, 11.95, 16.1, 20.7].map((u) => ({ y, from: u - 1.35, to: u + 1.35, out: 0.75 })),
      ),
    ],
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
    // Channelled piers between the lower windows, plain wall round them.
    grooves: [
      [7.6, 9.5, 0.9, 7.8],
      [12, 13.9, 0.9, 7.8],
      [16.4, 18.3, 0.9, 7.8],
      [20.8, 22.7, 0.9, 7.8],
    ],
    rows: [
      row(1.1, 3.35, 1.4, 'G G GGG', { frame: 0.12 }),
      row(0.1, 3.2, 1.35, 'D', { bays: [6.35], frame: 0.14 }),
      row(0.1, 3.3, 2.1, 'D', { bays: [15.15], frame: 0.16, top: 'lintel' }),
      row(4.35, 7.35, 1.4, '.......', { rail: true, frame: 0.18 }),
      row(8.45, 11.9, 1.5, '......B', { top: 'lintel', rail: true }),
      row(14, 15.65, 1.4, '.......', { frame: 0.16 }),
    ],
    bands: [
      [3.8, 0.22, 0.12],
      [8.05, 0.3, 0.2],
    ],
    balconies: [{ y: 8.35, from: 7.4, to: 22.9, out: 1, scrolls: [8.05, 8.95, 13, 17.35, 21.35, 22.2] }],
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
    rustic: 3.7,
    rows: [
      row(0.1, 3.2, 1.7, 'D D', { frame: 0, top: 'arch', rise: 0.3, key: true }),
      row(1, 3.2, 1.35, ' G ', { frame: 0, top: 'arch', rise: 0.25, key: true }),
      row(4.4, 7.4, 1.35, 'B.B', { rail: true, frame: 0.14, key: true }),
      row(8.8, 11.3, 1.35, 'B.B', { rail: true, frame: 0.14 }),
    ],
    bands: [
      [3.75, 0.24, 0.16],
      [8.05, 0.2, 0.12],
    ],
    cornice: { high: 0.7, out: 0.5, blocks: true },
    dormers: { at: [2.1, 5.55, 9], low: 0.6, high: 2.35, wide: 0.95, state: '.BB' },
  },
  {
    from: [136.4, 368.4],
    to: [136.2, 390.1],
    eaves: 14.35,
    bays: [2.3, 5.95, 10.4, 15.5, 19.4],
    rustic: 7.4,
    rows: [
      row(1, 3.35, 1.5, 'GG GG', { frame: 0.1, top: 'arch', rise: 0.2, key: true }),
      row(0.1, 3.3, 1.9, 'D', { bays: [10.4], top: 'arch', rise: 0.55, frame: 0.2 }),
      row(4.5, 6.75, 1.4, 'CCCCC', { frame: 0, rail: true, top: 'arch', rise: 0.45, key: true }),
      row(8.4, 11.85, 1.6, 'BBHBB', { top: 'arch', rail: true, key: true }),
    ],
    bands: [
      [4.05, 0.2, 0.12],
      [7.5, 0.32, 0.22],
    ],
    balconies: [{ y: 7.95, from: 7.6, to: 13.2, out: 0.95, scrolls: [8.75, 12.05] }],
    pilasters: [0.55, 4.15, 8.1, 12.95, 17.45, 21.15].map((u) => [u, 0.5, 7.9, 13.4] as const),
    cornice: { high: 0.95, out: 0.6, blocks: true },
    parapet: { high: 1.05, every: 4.3 },
    dormers: { at: [2.3, 5.95, 10.4, 15.5, 19.4], low: 1, high: 2.7, wide: 0.95, state: 'BBBBB' },
    canopies: [[10.4, 3.4, 3.7]],
  },
  {
    from: [136.2, 390.1],
    to: [136.2, 402.6],
    eaves: 13.1,
    tone: 0.94,
    bays: [2.7, 6.5, 10.3],
    rustic: 3.9,
    grooves: [
      [0, 0.95, 3.68, 11.96],
      [11.65, 12.5, 3.68, 11.96],
    ],
    rows: [
      row(0.1, 3.3, 1.7, 'D  ', { top: 'arch', rise: 0.7, frame: 0.18 }),
      row(1, 3.2, 1.35, ' GG', { frame: 0.1, top: 'arch', rise: 0.25, key: true }),
      row(4.45, 7.6, 1.35, '...', { rail: true, frame: 0.14, key: true }),
      row(9, 11.6, 1.35, 'BBB', { rail: true, frame: 0.14, key: true }),
    ],
    bands: [
      [3.95, 0.24, 0.16],
      [8.3, 0.22, 0.14],
    ],
    cornice: { high: 0.7, out: 0.55, blocks: true },
    dormers: { at: [2.7, 6.5, 10.3], low: 0.6, high: 2.4, wide: 0.95, state: 'BBB' },
    canopies: [[2.7, 3, 3.55]],
  },
  {
    // From the rue Saint-Dominique southward.
    from: [136.1, 414.3],
    to: [136, 427],
    eaves: 13,
    tone: 0.95,
    bays: [1.85, 5.8, 9.7],
    rustic: 3.7,
    grooves: [
      [0, 0.8, 3.68, 11.96],
      [11.4, 12.7, 3.68, 11.96],
    ],
    panels: [
      [3.2, 4.5, 4.6, 7.9],
      [7.1, 8.4, 4.6, 7.9],
      [3.2, 4.5, 9, 11.7],
      [7.1, 8.4, 9, 11.7],
    ],
    rows: [
      row(1.5, 3.25, 0.85, 'GGGG', { bays: [1.2, 2.6, 4.9, 6.3], frame: 0 }),
      row(0.1, 3.2, 1.7, 'D', { bays: [9.7], frame: 0.14, key: true }),
      row(4.35, 7.6, 1.4, '..H', { rail: true, frame: 0.16, key: true }),
      row(9, 11.55, 1.4, '..H', { rail: true, frame: 0.14, key: true }),
    ],
    bands: [
      [3.8, 0.24, 0.16],
      [8.4, 0.22, 0.14],
    ],
    cornice: { high: 0.8, out: 0.6, blocks: true },
    dormers: { at: [1.85, 5.8, 9.7], low: 0.55, high: 2.4, wide: 1.1, state: 'BBB', stone: true },
    canopies: [[9.6, 4.4, 3.45]],
  },
  {
    from: [136, 427],
    to: [136, 449.8],
    eaves: 14.4,
    tone: 1.04,
    bays: [1.5, 5.4, 9.5, 13.3, 17, 20.9],
    rustic: 7,
    rows: [
      row(1.35, 2.85, 1.25, 'GGGG', { bays: [2.2, 13.3, 17, 20.9], frame: 0 }),
      row(0.1, 3, 1.5, 'D', { bays: [9.9], frame: 0.16, key: true }),
      row(0.1, 3, 0.95, 'D', { bays: [0.8], frame: 0 }),
      row(4.15, 6.55, 1.45, 'HH....', { frame: 0.1, rail: true }),
      row(7.75, 12.6, 1.95, 'BBBBBB', { rail: true, key: true }),
    ],
    bands: [
      [3.45, 0.24, 0.16],
      [7, 0.3, 0.2],
    ],
    balconies: [{ y: 7.45, from: 3.7, to: 18.9, out: 1.1, scrolls: [4.05, 7.45, 11.4, 15.15, 18.5] }],
    // Framed panels on the piers between the great windows.
    panels: [3.45, 7.45, 11.4, 15.15, 18.95].map((u) => [u - 0.6, u + 0.6, 7.9, 12.9] as const),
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
    rustic: 3.7,
    grooves: [
      [0, 0.85, 3.68, 11.96],
      [11.6, 13, 3.68, 11.96],
    ],
    panels: [
      [3.4, 4.9, 4.6, 7.8],
      [7.6, 9.1, 4.6, 7.8],
      [3.4, 4.9, 8.9, 11.4],
      [7.6, 9.1, 8.9, 11.4],
    ],
    rows: [
      // Two broad doors of iron and two narrow ones between them.
      row(0.1, 3.05, 1.8, 'DD', { bays: [2, 10.4], frame: 0, key: true }),
      row(0.1, 3.05, 0.95, 'DD', { bays: [5.3, 7.1], frame: 0 }),
      row(4.4, 7.55, 1.45, 'BBB', { rail: true, frame: 0.16, key: true }),
      row(8.95, 11.35, 1.35, 'BB.', { rail: true, frame: 0.14, key: true }),
    ],
    bands: [
      [3.75, 0.24, 0.16],
      [8.35, 0.22, 0.14],
    ],
    cornice: { high: 0.8, out: 0.6, blocks: true },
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
    grooves: [
      [0, 1.1, 4.6, 13.8],
      [9.2, 10.3, 4.6, 13.8],
      [12.7, 13.8, 4.6, 13.8],
      [22.5, 24.1, 4.6, 13.8],
    ],
    rows: [
      row(0.9, 3.9, 1.25, 'G G G G', { frame: 0.1 }),
      row(0.1, 3.4, 2.1, 'D', { bays: [5.1], frame: 0 }),
      row(0.1, 3.6, 1.5, 'D', { bays: [11.5], frame: 0.14, key: true }),
      row(0.1, 2.6, 1.05, 'D', { bays: [18.05], frame: 0.08 }),
      row(3.45, 4.35, 0.95, 'G', { bays: [18.05], frame: 0 }),
      row(5.35, 8.95, 1.4, 'BB..B.B', { rail: true, frame: 0.14, key: true }),
      row(11.1, 13.45, 1.3, 'BBBBBBB', { rail: true, frame: 0.14 }),
    ],
    bands: [[4.65, 0.35, 0.22]],
    balconies: [
      { y: 5.2, from: 9.9, to: 13.1, out: 0.6, scrolls: [10.6, 12.4] },
      { y: 11, from: 9.9, to: 13.1, out: 0.95, scrolls: [10.35, 12.65] },
    ],
    cornice: { high: 0.8, out: 0.6 },
    parapet: { high: 0.95, every: 3.3, open: false },
    dormers: {
      at: [2.2, 5.1, 7.95, 11.5, 15.1, 18.05, 21.1],
      low: 1,
      high: 2.7,
      wide: 1.15,
      state: 'BBBB...',
    },
    canopies: [[10.4, 5, 3.9]],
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
    grooves: [
      [0, 4.4, 6.9, 21.6],
      [28.6, 33.9, 6.9, 21.6],
    ],
    rows: [
      row(0.9, 3.2, 1.35, 'GGDGGDGG', { frame: 0.1 }),
      row(4.45, 6.5, 1.4, '........', { frame: 0.1, rail: true, key: true }),
      row(7.75, 10.6, 1.4, 'B...BBBB', { frame: 0.16 }),
      row(12.1, 14.6, 1.4, 'BBB.BBB.', { rail: true, frame: 0.16, key: true }),
      row(15.9, 18.1, 1.4, 'BBBBBBBB', { rail: true, frame: 0.16 }),
      row(19.75, 21.8, 1.4, 'B.BB..BB'),
    ],
    forward: [
      [0.01, 4.4, 0.55],
      [28.6, 33.89, 0.55],
    ],
    bands: [[6.95, 0.35, 0.25]],
    balconies: [
      {
        y: 7.5,
        from: 4.95,
        to: 27.75,
        out: 1,
        scrolls: [6.9, 10.4, 14.4, 18.2, 22.1, 25.6].flatMap((u) => [u - 1.15, u + 1.15]),
      },
      ...[2, 30.9].map((u) => ({
        y: 7.5,
        from: u - 1.6,
        to: u + 1.6,
        out: 0.8,
        stone: true,
        scrolls: [u - 1.15, u + 1.15],
      })),
      ...[2, 6.9, 10.4, 14.4, 18.2, 22.1, 25.6, 30.4].map((u) => ({
        y: 11.95,
        from: u - 1.3,
        to: u + 1.3,
        out: 0.75,
      })),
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

// The other old houses of the rue Fabert. No plate shows their faces, but most
// still stand: A-144_0046 has the same roofs in the same places. Openings,
// balconies, mouldings and heights are read off the street photographs of the
// City of Paris laid flat (tools/streetToday.py), to about 0.2 m along the front
// and 0.4 m in height. Left out: shop fronts, awnings and storeys added since.
// Which shutters were closed in 1925 is not known.
const shut = 0.12
const old = { frame: 0, rail: true, depth: 0.28 }
// The house at the corner of the quay, replaced since. A-144_0046 shows its south
// side: gutter, balcony, dormers, a deep canopy and the windows of its first
// floor. The rest of its openings are inferred, as are its other sides.
const quayHouse: Front = {
  from: [-169.3, 182.9],
  to: [-139.6, 181.4],
  eaves: 13.6,
  tone: 0.95,
  bays: [2.4, 5, 8.2, 11.3, 14.3, 17.3, 20, 23.8, 27.3],
  rows: [
    row(0.9, 3.2, 1.2, '....D....', { frame: 0.12 }),
    row(4.2, 6.7, 1.25, '.........', { frame: 0.12 }),
    row(8.5, 11.8, 1.35, '.........', { frame: 0.15, rail: true }),
  ],
  bands: [[7.75, 0.35, 0.2]],
  balconies: [{ y: 8.25, from: 22, to: 29.4, out: 0.85 }],
  forward: [[22, 29.69, 0.2]],
  cornice: { high: 0.9, out: 0.6 },
  dormers: {
    at: [3, 8.2, 11.3, 14.3, 17.3, 20, 25.5],
    low: 0.5,
    high: 2.4,
    wide: 1.3,
    state: '.......',
  },
  canopies: [[14.55, 9.5, 6.75, 4]],
}
// Its court lay open to the street behind a gate with two slim piers and the
// porter's lodge (A-144_0046, A-144_0047 and the plan). The wall's height, the
// pattern of the gate and the windows of the lodge are inferred.
const lodge: Front = {
  from: [-139.6, 195.6],
  to: [-139.6, 190.5],
  eaves: 3.6,
  tone: 0.95,
  bays: [2.55],
  rows: [row(1, 2.75, 1.1, '.', { frame: 0.1 })],
  cornice: { high: 0.35, out: 0.25 },
}
const court: Front[] = [
  // The low wing behind it, a bare wall as far as the air photographs tell.
  {
    ...fabertGarden,
    from: [-161.7, 202.2],
    to: [-161.8, 182.5],
    eaves: 8.4,
    cornice: { high: 0.4, out: 0.2 },
    thick: undefined,
  },
  ...[
    [211.5, 195.6],
    [190.5, 189],
    [183.4, 181.4],
  ].map(([a, b]) => ({ ...fabertGarden, from: [-139.6, a] as const, to: [-139.6, b] as const })),
  ...[188.1, 183.4].map((z) => ({
    ...fabertGarden,
    from: [-139.45, z + 0.9] as const,
    to: [-139.45, z] as const,
    eaves: 4.7,
    cornice: { high: 0.4, out: 0.18 },
    thick: 0.9,
  })),
  {
    ...fabertGarden,
    from: [-139.7, 188.1],
    to: [-139.7, 184.3],
    eaves: 0.12,
    cornice: { high: 0.06, out: 0.02 },
    thick: 0.2,
    fence: 3.1,
  },
]
// 211 to 228, a private house of about 1880. Its two top storeys are newer.
const villa: Front = {
  from: [-139.7, 227.6],
  to: [-139.6, 211.5],
  eaves: 14.3,
  tone: 0.98,
  bays: [2.6, 6.15, 9.85, 13.5],
  rows: [
    row(1.5, 3.7, 1.3, '....', { frame: 0.12 }),
    row(4.5, 6.7, 1.35, '....', { rail: true, frame: 0.2, top: 'arch', rise: 0.4 }),
    row(8.2, 11.4, 1.35, '....', { rail: true, frame: 0.16, top: 'lintel' }),
  ],
  bands: [
    [1.1, 0.25, 0.12],
    [7.75, 0.35, 0.2],
  ],
  balconies: [{ y: 8.05, from: 4.25, to: 12.4, out: 0.95 }],
  forward: [
    [0.01, 0.7, 0.08],
    [15.4, 16.09, 0.08],
  ],
  cornice: { high: 1.3, out: 0.7, blocks: true },
  dormers: { at: [2.6, 6.15, 9.85, 13.5], low: 0.5, high: 2.1, wide: 1, state: '....' },
}
// 264 to 283, today the Austrian embassy.
const embassy: Front = {
  from: [-139.5, 282.5],
  to: [-139.5, 264.4],
  eaves: 13.2,
  tone: 0.94,
  rustic: 2.3,
  bays: [2.15, 6, 9.2, 12.5, 16],
  rows: [
    row(0.75, 2, 0.95, '.....', { frame: 0 }),
    row(3.5, 6.3, 1.4, 'SSLLL', { frame: 0.14, top: 'arch', rise: 0.25 }),
    row(7.8, 11.2, 1.4, 'LSSSS', { rail: true, frame: 0.18, top: 'lintel' }),
  ],
  bands: [
    [2.3, 0.25, 0.14],
    [7.25, 0.4, 0.2],
  ],
  forward: [
    [0.01, 4.1, 0.14],
    [14.1, 18.09, 0.14],
  ],
  cornice: { high: 1.2, out: 0.6, blocks: true },
  dormers: { at: [2.15, 6, 9.2, 12.5, 16], low: 0.4, high: 2, wide: 1.05, state: '.....', stone: true },
}
// Its garden behind a low wall, at the corner of the rue de l'Université.
const embassyGarden = [
  [-139.4, 297.2, -139.5, 282.6],
  [-168.8, 297.2, -139.4, 297.2],
].map(([x, z, u, w]): Front => ({
  from: [x, z],
  to: [u, w],
  eaves: 2.3,
  tone: 0.95,
  bays: [],
  rows: [],
  cornice: { high: 0.2, out: 0.08 },
  parapet: { high: 0.95, open: true, every: 3 },
  thick: 0.4,
}))
// 306 to 342, one long house of two designs.
const cornerNorth: Front = {
  from: [-138.35, 328.4],
  to: [-138.4, 305.9],
  eaves: 17.8,
  tone: 1.02,
  rustic: 7.4,
  bays: [1.2, 3.5, 5.95, 8.45, 11.6, 14.55, 17.5, 20.6],
  rows: [
    row(0.9, 3.1, 1.2, '...D....', { frame: 0.1 }),
    row(4.35, 6.6, 1.25, '........', { rail: true, frame: 0.14 }),
    row(8.3, 10.6, 1.25, '........', { rail: true, frame: 0.15, top: 'pediment' }),
    row(12.4, 14.3, 1.25, '........', { rail: true, frame: 0.13 }),
    row(16.3, 17, 1, '........', { frame: 0, depth: 0.22 }),
  ],
  bands: [
    [4, 0.25, 0.12],
    [7.5, 0.35, 0.2],
    [15.2, 0.9, 0.65, true],
  ],
  cornice: { high: 0.4, out: 0.22 },
}
const cornerSouth: Front = {
  from: [-138.3, 341.7],
  to: [-138.35, 328.4],
  eaves: 17.8,
  tone: 1.02,
  rustic: 7.4,
  bays: [1.15, 3.45, 5.7, 7.6, 9.9, 12.1],
  rows: [
    row(0.9, 3.1, 1.15, '......', { frame: 0.1 }),
    row(4.35, 6.6, 1.15, '......', { rail: true, frame: 0.14 }),
    row(8, 9.75, 1.1, '......', { rail: true, frame: 0.12 }),
    row(11, 12.8, 1.1, '......', { rail: true, frame: 0.12 }),
    row(14.3, 16.1, 1.1, '......', { rail: true, frame: 0.1 }),
  ],
  bands: [
    [4, 0.25, 0.12],
    [7.5, 0.35, 0.2],
    [13.6, 0.3, 0.16],
  ],
  cornice: { high: 0.5, out: 0.3 },
}
// Two houses of one builder, 342 to 363, with ornate heads to the windows.
const pair = (
  from: Front['from'],
  to: Front['to'],
  bays: number[],
  ground: string,
  up: string[],
): Front => ({
  from,
  to,
  eaves: 15.6,
  tone: 1.07,
  plaster: true,
  bays,
  rows: [
    row(1.15, 2.7, 1, ground, { ...old, rail: false, frame: shut }),
    row(3.95, 5.9, 1.05, up[0], { ...old, top: 'lintel' }),
    row(7, 8.85, 1.02, up[1], { ...old, top: 'lintel' }),
    row(10, 11.75, 1, up[2], { ...old, top: 'lintel' }),
    row(12.95, 14.5, 0.98, up[3], old),
  ],
  bands: [
    [3.6, 0.2, 0.13],
    [6.72, 0.2, 0.15],
    [9.72, 0.2, 0.15],
    [12.67, 0.2, 0.15],
  ],
  cornice: { high: 0.8, out: 0.45 },
  attic: { high: 2.2, back: 0.75, wide: 1, sill: 0.15, head: 1.75, rail: true },
})
const number24: Front = {
  from: [-138.2, 376],
  to: [-138.4, 362.7],
  eaves: 16.1,
  tone: 1.06,
  plaster: true,
  bays: [1.5, 3.7, 6.4, 9, 11.35],
  rows: [
    row(1.1, 2.7, 1, 'SS LL', { ...old, rail: false }),
    row(0.1, 2.95, 1.3, 'D', { bays: [6.4], frame: 0.15, top: 'lintel' }),
    row(3.9, 5.95, 1.05, 'SSSSS', { ...old, top: 'lintel' }),
    row(7.2, 9, 1.02, 'SSSSS', { ...old, top: 'lintel' }),
    row(10.4, 12.2, 1, 'SSSLL', old),
    row(13.55, 15.1, 0.98, 'SSSSS', old),
  ],
  bands: [
    [3.6, 0.2, 0.13],
    [6.92, 0.2, 0.15],
    [10.12, 0.2, 0.15],
    [13.27, 0.2, 0.15],
  ],
  cornice: { high: 0.8, out: 0.45 },
  attic: { high: 2.2, back: 0.75, wide: 1, sill: 0.15, head: 1.75, rail: true },
}
// 376 to 413, two houses of about 1905 built as one, with four stacks of bays.
const twins: Front = (() => {
  const stacks = [2.35, 14.2, 22.5, 34.4]
  const flats = [7, 11.35, 18.9, 26.8, 30.6]
  const bays = [2.35, 7, 11.35, 14.2, 18.9, 22.5, 26.8, 30.6, 34.4]
  const all = '.........'
  const runs = [
    [4.4, 12.4],
    [16, 20.7],
    [24.3, 32.5],
  ] as const
  const out = 0.5
  return {
    from: [-138.2, 413.2],
    to: [-138.2, 376],
    eaves: 24.4,
    tone: 0.96,
    rustic: 7.1,
    bays,
    rows: [
      row(1.4, 3, 1.4, '.. .. ...', { frame: 0 }),
      row(0.1, 3.1, 1.9, 'DD', { bays: [11.35, 22.5], frame: 0.2 }),
      row(4.4, 6.35, 1.6, all, { rail: true, frame: 0, top: 'arch', rise: 0.22 }),
      row(8.05, 10.3, 1.45, all, { rail: true, frame: 0 }),
      row(11.4, 13.4, 1.4, all, { rail: true, frame: 0 }),
      row(14.65, 16.65, 1.4, all, { rail: true, frame: 0 }),
      row(17.95, 20, 1.4, all, { rail: true, frame: 0 }),
      row(21.3, 23.1, 1.35, all, { rail: true, frame: 0 }),
    ],
    bands: [
      [4, 0.25, 0.14],
      [7.35, 0.3, 0.16],
    ],
    balconies: [
      ...runs.map(([a, b]) => ({ y: 7.95, from: a, to: b, out: 0.8 })),
      ...stacks.map((u) => ({
        y: 7.95,
        from: u - 1.55,
        to: u + 1.55,
        out: 0.4,
        stone: true,
        bare: true,
      })),
      ...runs.map(([a, b]) => ({ y: 17.85, from: a, to: b, out: 0.85 })),
      ...flats.map((u) => ({ y: 14.55, from: u - 1.05, to: u + 1.05, out: 0.45, bare: true })),
    ],
    forward: stacks.map((u) => [u - 1.6, u + 1.6, out, 7.65] as const),
    cornice: { high: 0.7, out: 0.6 },
  }
})()
// The corner of the rue Saint-Dominique. Its white top storeys were new in 1925.
const number30: Front = {
  from: [-138.2, 428],
  to: [-138.2, 413.2],
  eaves: 22.2,
  tone: 1.08,
  plaster: true,
  bays: [1.65, 4.9, 7.8, 10.85, 13.6],
  rows: [
    row(1, 3.3, 1.2, '.. ..', { frame: 0 }),
    row(0.1, 3.2, 1.4, 'D', { bays: [7.8], frame: 0.1 }),
    row(4.6, 6.85, 1.2, '.HH..', { rail: true, frame: 0.08 }),
    row(8.2, 10.35, 1.15, '.....', { rail: true, frame: 0.08 }),
    row(11.75, 13.5, 1.1, '.....', { rail: true, frame: 0.08 }),
    row(15.9, 17.2, 1.1, '.....', { frame: 0 }),
    row(18.75, 20.7, 1.1, '.....', { rail: true, frame: 0 }),
  ],
  bands: [
    [3.9, 0.2, 0.08],
    [14.3, 1.1, 0.7, true],
    [17.75, 0.45, 0.4],
  ],
  cornice: { high: 0.45, out: 0.35 },
}
const number36: Front = {
  from: [-137.2, 479.9],
  to: [-137.8, 462.9],
  eaves: 17.4,
  tone: 1.06,
  plaster: true,
  bays: [1.75, 4.2, 6.6, 9.7, 12.4, 15.4],
  rows: [
    row(1, 3, 1.1, '..... ', { frame: 0 }),
    row(0.1, 2.9, 1.25, 'D', { bays: [15.4], frame: 0.15, top: 'lintel' }),
    row(4.2, 6.1, 1.08, 'SSLSSS', { ...old, top: 'lintel' }),
    row(7.6, 9.4, 1.05, 'SSLSLL', { ...old, top: 'pediment' }),
    row(10.9, 12.75, 1.05, 'SSSSLS', { ...old, top: 'lintel' }),
    row(14.2, 16, 1.02, 'SSSSSL', { ...old, top: undefined }),
  ],
  bands: [
    [3.9, 0.2, 0.12],
    [7.3, 0.24, 0.2],
    [10.6, 0.24, 0.2],
    [13.9, 0.24, 0.2],
  ],
  cornice: { high: 1, out: 0.45 },
}
const number38: Front = {
  from: [-138.1, 492],
  to: [-138, 479.9],
  eaves: 16.5,
  tone: 0.97,
  bays: [1.3, 3.7, 5.8, 7.8, 10.2],
  rows: [
    row(1, 2.9, 1.2, '.. ..', { frame: 0.08 }),
    row(0.1, 3, 1.9, 'D', { bays: [5.8], frame: 0.18 }),
    row(4.05, 5.85, 1.02, 'SSSSS', { ...old, top: 'lintel' }),
    row(7.25, 8.85, 1, 'SLSSS', { ...old, top: 'lintel' }),
    row(10.3, 11.9, 1, 'SSSSS', { ...old, top: 'lintel' }),
    row(13.3, 14.9, 0.98, 'LSSLS', old),
  ],
  bands: [
    [3.65, 0.22, 0.14],
    [6.95, 0.22, 0.18],
    [10, 0.22, 0.18],
    [13.02, 0.22, 0.18],
  ],
  cornice: { high: 1.1, out: 0.55 },
}
// A house of about 1905 with swelling balconies, and a great round window in its roof.
const number38ter: Front = {
  from: [-138, 508.7],
  to: [-138.1, 492],
  eaves: 20.7,
  tone: 0.98,
  rustic: 7.2,
  bays: [2.45, 8.3, 13.9],
  rows: [
    row(1.15, 3.25, 1.4, '. .', { frame: 0.1 }),
    row(1.7, 2.7, 0.62, '..', { bays: [5.05, 11.2], top: 'arch', frame: 0.16 }),
    row(0.1, 3.3, 2.4, 'D', { bays: [8.3], top: 'arch', rise: 0.8, frame: 0.3 }),
    row(4.4, 6.35, 1.7, '. .', { rail: true, frame: 0, top: 'arch', rise: 0.35 }),
    row(4.4, 6.35, 3.2, '.', { bays: [8.3], rail: true, frame: 0, top: 'arch', rise: 0.35 }),
    ...[7.8, 11, 14.25].flatMap((y) => [
      row(y, y + 2.25, 1.6, '. .', { frame: 0, top: 'arch', rise: 0.3 }),
      row(y, y + 2.25, 3, '.', { bays: [8.3], frame: 0, top: 'arch', rise: 0.35 }),
    ]),
    row(17.75, 19.9, 1.6, '. .', { frame: 0 }),
    row(17.75, 20, 3, '.', { bays: [8.3], frame: 0 }),
  ],
  bands: [[3.9, 0.25, 0.14]],
  balconies: [
    { y: 7.7, from: 0.05, to: 16.65, out: 0.85 },
    ...[10.95, 14.2].flatMap((y) =>
      [
        [2.45, 1.45],
        [8.3, 2.35],
        [13.9, 1.45],
      ].map(([u, half]) => ({ y, from: u - half, to: u + half, out: 0.85, bow: true })),
    ),
    { y: 17.6, from: 0.05, to: 16.65, out: 0.9 },
  ],
  cornice: { high: 0.5, out: 0.4 },
  crowns: [[6.2, 10.4, 2.1, true]],
}
// The front between these two was smoothed later. Only its openings are used.
const number38quater: Front = {
  from: [-138, 517.3],
  to: [-138, 508.7],
  eaves: 16.4,
  tone: 1.02,
  plaster: true,
  bays: [2, 4.35, 6.6],
  rows: [
    row(1, 2.8, 1.2, '. .', { frame: 0.08 }),
    row(0.1, 2.9, 1.2, 'D', { bays: [4.35], frame: 0.12 }),
    row(4, 5.8, 1.1, '...', old),
    row(7, 8.8, 1.1, '...', old),
    row(10.1, 11.85, 1.08, '...', old),
    row(13, 14.65, 1.05, '...', old),
  ],
  bands: [[3.55, 0.22, 0.16]],
  cornice: { high: 0.9, out: 0.5 },
  attic: { high: 2.2, back: 0.75, wide: 1, sill: 0.15, head: 1.75, rail: true },
}
const number40: Front = {
  from: [-138, 530.4],
  to: [-138, 517.3],
  eaves: 14.2,
  tone: 1,
  rustic: 4.1,
  bays: [2.25, 4.9, 7.4, 11.1],
  rows: [
    row(1.3, 3.2, 1.1, '. . ', { frame: 0.08 }),
    row(0.1, 3, 1.3, ' D  ', { frame: 0.2, top: 'lintel' }),
    row(0.1, 3.3, 3, 'D', { bays: [11.1], frame: 0.1 }),
    row(4.55, 6.3, 1.12, '. ..', { ...old, frame: 0.12 }),
    row(4.55, 6.3, 1.12, ' .  ', { ...old, frame: 0.12, top: 'pediment' }),
    row(7.9, 9.7, 1.08, '....', { ...old, frame: 0.12 }),
    row(10.8, 12.5, 1.05, '....', { ...old, frame: 0.1 }),
  ],
  bands: [
    [4.15, 0.22, 0.14],
    [7.55, 0.22, 0.14],
    [10.5, 0.22, 0.14],
  ],
  forward: [
    [0.01, 0.6, 0.07],
    [8.9, 9.5, 0.07],
    [12.49, 13.09, 0.07],
  ],
  cornice: { high: 0.95, out: 0.6, blocks: true },
  attic: { high: 2.3, back: 0.75, wide: 1.05, sill: 0.15, head: 1.8, rail: true },
  dormers: { at: [2.25, 4.9, 7.4, 11.1], low: 0.5, high: 2, wide: 1, state: '....' },
}
const number42: Front = {
  from: [-138, 539.4],
  to: [-138, 530.4],
  eaves: 13.6,
  tone: 1.12,
  plaster: true,
  bays: [1.9, 4.55, 7.25],
  rows: [
    row(0.95, 2.75, 1.05, 'L S', { ...old, rail: false }),
    row(0.1, 2.75, 1.25, 'D', { bays: [4.55], frame: 0.1 }),
    row(3.9, 5.65, 1.05, 'SSS', old),
    row(6.75, 8.8, 1.05, 'SSS', { ...old, top: 'lintel' }),
    row(10.6, 12.4, 1.02, 'SSS', old),
  ],
  bands: [
    [3.5, 0.2, 0.12],
    [6.4, 0.24, 0.18],
  ],
  balconies: [{ y: 6.65, from: 2.65, to: 6.25, out: 0.85 }],
  cornice: { high: 0.7, out: 0.4 },
  attic: { high: 2.2, back: 0.75, wide: 1, sill: 0.15, head: 1.75, rail: true },
  dormers: { at: [1.9, 4.55, 7.25], low: 0.4, high: 1.9, wide: 1, state: '...' },
}
const number44: Front = {
  from: [-137.9, 557.3],
  to: [-138, 539.4],
  eaves: 14,
  tone: 0.98,
  rustic: 4.1,
  bays: [1.8, 4.95, 8.65, 12.35, 16.1],
  rows: [
    row(1.2, 3.55, 1.25, 'SS SS', { frame: 0, top: 'arch', rise: 0.18 }),
    row(0.1, 3.6, 2.3, 'D', { bays: [8.65], top: 'arch', rise: 0.4, frame: 0.28 }),
    row(4.65, 7.75, 1.3, '.....', { rail: true, frame: 0.18, top: 'lintel' }),
    row(9.75, 12.2, 1.22, '.....', { rail: true, frame: 0.18, top: 'lintel' }),
  ],
  bands: [
    [4.2, 0.3, 0.16],
    [9.35, 0.3, 0.2],
  ],
  balconies: [{ y: 4.6, from: 5.6, to: 11.3, out: 1 }],
  cornice: { high: 1, out: 0.6 },
  dormers: {
    at: [1.8, 4.95, 8.65, 12.35, 16.1],
    low: 0.35,
    high: 1.9,
    wide: 1.05,
    state: '.....',
    stone: true,
  },
}
// The corner of the rue de Grenelle, about 1905. Three pairs of windows, one of
// each pair behind swelling balconies.
const number52: Front = (() => {
  const plain = [2.4, 9.5, 17.2],
    round = [4.95, 12.7, 19.95]
  const bays = [2.4, 4.95, 9.5, 12.7, 17.2, 19.95]
  const all = '......'
  return {
    from: [-137.8, 634],
    to: [-137.9, 611.2],
    eaves: 21.5,
    tone: 0.92,
    rustic: 7,
    bays,
    rows: [
      row(0.9, 3.2, 1.5, all, { frame: 0.08 }),
      row(4.5, 6.4, 1.35, 'LLLLLL', { rail: true, frame: 0, top: 'arch', rise: 0.2 }),
      row(7.6, 9.8, 1.3, all, { frame: 0.1 }),
      row(11, 13, 1.25, all, { rail: true, frame: 0.1 }),
      row(14.3, 16.2, 1.25, all, { rail: true, frame: 0.1 }),
      row(17.8, 19.9, 1.25, all, { frame: 0.1 }),
    ],
    bands: [
      [4, 0.25, 0.14],
      [6.95, 0.3, 0.18],
    ],
    balconies: [
      ...plain.map((u) => ({ y: 7.5, from: u - 1.55, to: u + 1.3, out: 0.85 })),
      ...round.map((u) => ({ y: 7.5, from: u - 1.15, to: u + 1.35, out: 0.65 })),
      ...[10.9, 14.2].flatMap((y) =>
        round.map((u) => ({ y, from: u - 1, to: u + 1, out: 0.45, bow: true })),
      ),
      ...plain.map((u) => ({ y: 17.7, from: u - 1.55, to: u + 1.3, out: 0.85 })),
      ...round.map((u) => ({ y: 17.7, from: u - 1.15, to: u + 1.35, out: 0.7, bow: true })),
    ],
    cornice: { high: 0.7, out: 0.6 },
    dormers: { at: bays, low: 0.5, high: 2.1, wide: 1.05, state: all },
  }
})()
const fabert: readonly Front[] = [
  fabertGarden,
  quayHouse,
  lodge,
  ...court,
  villa,
  embassy,
  ...embassyGarden,
  cornerNorth,
  cornerSouth,
  pair([-138.3, 352.1], [-138.3, 341.7], [1.65, 3.85, 6, 8.7], 'SSSS', ['SSSS', 'LSSL', 'LLLS', 'LLLL']),
  pair([-138.4, 362.7], [-138.3, 352.1], [1.75, 4.45, 6.6, 9], 'LSSD', ['SSSS', 'LSLS', 'SLSL', 'SLLL']),
  number24,
  twins,
  number30,
  number36,
  number38,
  number38ter,
  number38quater,
  number40,
  number42,
  number44,
  number52,
]
const longBays = [1.4, 4.9, 8.3, 11.5, 14.7, 18, 21.2, 24.5, 27.8, 31, 34.9]
const tallBays = even(1.76, 3.52, 9)
const lowBays = [1.5, 4.3, 7, 9.75, 12.4, 15.2, 17.9]
// The place at the Pont des Invalides and the houses round it, read from
// A-144_0024 of the same morning, whose camera is solved to about 0.3 m. All
// but the mansion in its garden still stand, so the lower floors that lay in
// shadow and everything fine come from today's street photographs. Closed
// blinds and shutters are those of 1925 where the plate shows them.
// Brick between the stone surrounds of the windows, and beside the quoins.
const cornerBrick = (bays: readonly number[], quoins: readonly (readonly [number, number])[]) => {
  const stone = [...bays.map((u) => [u - 1.05, u + 1.05] as const), ...quoins].sort(
    (a, b) => a[0] - b[0],
  )
  return stone.slice(1).flatMap(([b], i) => {
    const a = stone[i][1]
    return b - a > 0.3 ? [[a, b, 4.14, 13.8] as const] : []
  })
}
const place: Front[] = [
  {
    // The corner house, with its two rows of attic windows.
    from: [-288, -155.5],
    to: [-272.2, -144.4],
    eaves: 14.7,
    rustic: 4.65,
    bays: [5.4, 8.35, 11.4, 15.8],
    grooves: [
      [3.2, 4.15, 5, 13.8],
      [13.1, 14.1, 5, 13.8],
      [17.6, 19.3, 5, 13.8],
    ],
    rows: [
      row(1.95, 3.9, 1.35, 'GGGB', { frame: 0.12, top: 'arch', rise: 0.25, key: true }),
      row(5.8, 8.75, 1.3, 'B.BB', { top: 'arch', rise: 0.2, key: true, balusters: true }),
      row(10.75, 13.3, 1.3, 'BBBB', { top: 'arch', rise: 0.2, key: true, balusters: true }),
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
    // The wing behind it on the rue Jean-Goujon, with its coach door.
    from: [-301.7, -165.3],
    to: [-294.1, -159.9],
    eaves: 14.7,
    rustic: 4.65,
    bays: [2.2, 4.75, 7.25],
    grooves: [
      [0, 1.1, 5, 13.8],
      [8.3, 9.32, 5, 13.8],
    ],
    rows: [
      row(0.16, 3.85, 3, 'D', { bays: [2.95], frame: 0.1 }),
      row(2.75, 3.65, 1.05, 'G', { bays: [7.05], frame: 0.1, top: 'arch', rise: 0.12 }),
      row(5.6, 8.8, 1.15, 'BBB', { top: 'arch', rise: 0.2, key: true, balusters: true }),
      row(10.4, 13.1, 1.15, 'BBB', { top: 'arch', rise: 0.2, key: true, balusters: true }),
    ],
    bands: [
      [4.65, 0.4, 0.28],
      [9.4, 0.3, 0.2],
    ],
    cornice: { high: 0.85, out: 0.7, blocks: true },
    dormers: { at: [2.2, 4.75, 7.25], low: 0.75, high: 2.9, wide: 1.25, state: '...', stone: true },
  },
  {
    // The low house, with white shutters and a hood over each window.
    from: [-317.5, -176.5],
    to: [-301.7, -165.3],
    eaves: 12.6,
    tone: 1.05,
    bays: lowBays,
    rustic: 4.3,
    rows: [
      row(1.35, 3.3, 1, '.... ..', { frame: 0 }),
      row(0.16, 3.95, 2.35, 'D', { bays: [12.4], top: 'arch', rise: 0.4, frame: 0.12 }),
      row(5.1, 7.9, 1.15, 'BBBBBBB', { top: 'hood', rail: true }),
      row(9.35, 11.3, 1.15, 'BBBBBBB', { rail: 0.45, key: true, frame: 0.12 }),
    ],
    bands: [
      [4.3, 0.25, 0.14],
      [8.5, 0.5, 0.35, true],
    ],
    cornice: { high: 0.6, out: 0.5 },
    dormers: { at: [1.5, 7.1, 12.7], low: 1.1, high: 2.3, wide: 0.75, state: '...' },
  },
  {
    // A tall front of nine bays. Grey shutters stand open on every floor.
    from: [-343.4, -194.8],
    to: [-317.5, -176.5],
    eaves: 21.5,
    tone: 1.1,
    bays: tallBays,
    rustic: 5,
    rows: [
      row(1.3, 4.05, 1.25, 'LLLL LLLL', { frame: 0, key: true }),
      row(0.16, 4.15, 2, 'D', { bays: [tallBays[4]], frame: 0, key: true }),
      row(5.3, 8.3, 1.27, 'BBSSSSSSS', { rail: true, key: true }),
      row(9.75, 12.75, 1.27, 'SSSSSSSSS', { rail: true, key: true }),
      row(14, 16.75, 1.27, 'SSSSSSSSS', { rail: 0.45, key: true }),
      row(18.6, 20.8, 1.2, '....B....', { key: true, frame: 0.1 }),
    ],
    bands: [
      [0.95, 0.2, 0.08],
      [4.95, 0.3, 0.18],
      [9.3, 0.3, 0.2],
      [13.5, 0.28, 0.18],
      [17.2, 0.62, 0.55, true],
    ],
    balconies: [
      { y: 9.65, from: 7.3, to: 24.4, out: 0.9 },
      { y: 13.85, from: 13, to: 18.7, out: 0.9 },
      { y: 18.05, from: 0.15, to: 31.55, out: 0.8, bare: true },
    ],
    cornice: { high: 0.5, out: 0.4 },
    dormers: {
      at: [1.5, 5, 8.6, 12.1, 15.7, 19.6, 23.2, 27],
      low: 1.9,
      high: 2.8,
      wide: 0.7,
      state: '........',
    },
  },
  {
    // The long house on the Cours, over a bossed base with the cellar's vents.
    from: [-329.5, -121.1],
    to: [-292.4, -125],
    eaves: 19,
    bays: longBays,
    grooves: [
      [0, 37.2, 0.8, 1.9],
      [0.05, 0.6, 2.3, 14],
      [2.2, 3.1, 2.3, 14],
      [32.8, 34.1, 2.3, 14],
      [35.7, 37.2, 2.3, 14],
    ],
    rows: [
      row(0.8, 1.4, 1.1, 'G'.repeat(11), { frame: 0, top: 'arch', rise: 0.14 }),
      row(2.95, 5.05, 1.3, '.'.repeat(11), {
        frame: 0.14,
        top: 'arch',
        rise: 0.2,
        key: true,
        balusters: true,
      }),
      row(6.25, 9.3, 1.3, '.'.repeat(11), { frame: 0.14, top: 'arch', rise: 0.2, key: true }),
      row(10.6, 13.6, 1.3, '...B.......', { frame: 0.14, key: true }),
      row(15.1, 17.7, 1.3, '.HHH.......', { frame: 0.12 }),
    ],
    bands: [
      [1.95, 0.25, 0.14],
      [5.75, 0.25, 0.16],
      [10, 0.28, 0.18],
      [14.05, 0.3, 0.25, true],
    ],
    // Flat fields with a thin edge between the windows.
    panels: longBays
      .slice(2, -1)
      .flatMap((u, i) => [
        [longBays[i + 1] + 1.05, u - 1.05, 3.2, 5.3] as const,
        [longBays[i + 1] + 1.05, u - 1.05, 6.5, 9.4] as const,
        [longBays[i + 1] + 1.05, u - 1.05, 10.7, 13.6] as const,
      ]),
    balconies: [
      ...[6.2, 10.5].flatMap((y) =>
        longBays.map((u) => ({ y, from: u - 1.18, to: u + 1.18, out: 0.62, bare: true })),
      ),
      { y: 14.5, from: 0.1, to: 37.2, out: 0.75 },
    ],
    cornice: { high: 0.95, out: 0.75, blocks: true },
    dormers: { at: longBays.slice(1), low: 0.7, high: 2.9, wide: 1.25, state: '....BBB...' },
  },
  {
    // The tall house beside it, with a bay at each end under a rounded gable.
    // Its right bay opens in three, the middle one wide. The door is elsewhere.
    from: [-345.8, -119.4],
    to: [-329.5, -121.1],
    eaves: 27.4,
    tone: 1.08,
    bays: [2, 5.4, 8.6, 12, 14.6],
    rustic: 7.3,
    grooves: [
      [0.05, 0.95, 7.9, 18.6],
      [3, 3.95, 7.9, 18.6],
      [10.7, 11.2, 7.9, 18.6],
      [15.5, 16.15, 7.9, 18.6],
    ],
    rows: [
      row(0.45, 1.25, 1.15, 'GGG', { bays: [2, 5.4, 8.6], frame: 0 }),
      row(0.45, 1.25, 0.75, 'GG', { bays: [11.75, 15.05], frame: 0 }),
      row(0.45, 1.25, 1.35, 'G', { bays: [13.4], frame: 0 }),
      row(2.05, 3.85, 1.2, '...', { bays: [2, 5.4, 8.6], frame: 0, rail: 0.35 }),
      row(2.05, 3.85, 0.75, '..', { bays: [11.75, 15.05], frame: 0, rail: 0.35 }),
      row(2.05, 3.85, 1.35, 'L', { bays: [13.4], frame: 0, rail: 0.35 }),
      row(4.55, 6.8, 1.3, 'B.B', { bays: [2, 5.4, 8.6], frame: 0, rail: true }),
      row(4.55, 6.8, 0.85, '..', { bays: [11.75, 15.05], frame: 0 }),
      row(4.55, 6.8, 1.35, '.', { bays: [13.4], frame: 0 }),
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
    bands: [
      [1.4, 0.2, 0.1],
      [4.2, 0.22, 0.14],
    ],
    balconies: [
      { y: 4.45, from: 11.1, to: 15.75, out: 0.35, bare: true },
      { y: 7.6, from: 0.15, to: 3.92, out: 0.8, stone: true },
      { y: 7.6, from: 4, to: 10.65, out: 0.95, scrolls: [4.3, 6.75, 7.25, 10.35] },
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
  {
    // West of the square five houses stood where four plots are today. This one had
    // two storeys, with a coach door. Its ground floor lay in shadow.
    from: [-469.1, -106.3],
    to: [-457.5, -107.5],
    eaves: 9.1,
    tone: 0.94,
    bays: [1.35, 3.7, 6.5, 8.85],
    rows: [
      row(0.16, 3.6, 2.4, 'D', { bays: [2.4], frame: 0.1 }),
      row(1.2, 3.4, 1.15, '..', { bays: [6.5, 8.85], frame: 0.1 }),
      row(5.3, 7.9, 1.15, '....'),
    ],
    bands: [[4.4, 0.25, 0.14]],
    cornice: { high: 0.45, out: 0.35 },
    dormers: { at: [1.35, 3.7, 6.5, 8.85], low: 0.6, high: 2.3, wide: 0.95, state: '....' },
  },
  {
    // A narrow house with three tall windows over an arched door.
    from: [-457.5, -107.5],
    to: [-449.8, -108.3],
    eaves: 12.6,
    bays: [1.35, 3.55, 5.8],
    rustic: 4.6,
    rows: [
      row(1.3, 3.3, 1.1, '..', { bays: [1.35, 3.55], frame: 0 }),
      row(0.16, 4.3, 2.1, 'D', { bays: [5.8], frame: 0, top: 'arch', key: true }),
      row(5.8, 10.6, 1.25, '...', { rail: true, top: 'arch', rise: 0.2, key: true }),
    ],
    bands: [
      [5.4, 0.25, 0.2],
      [11.4, 0.25, 0.14],
    ],
    cornice: { high: 0.6, out: 0.5, blocks: true },
    attic: { high: 2.4, back: 0.9, wide: 1, sill: 0.5, head: 1.8 },
  },
  {
    // The corner house of brick and stone still stands under two later storeys, so
    // its consoles, quoins and rails come from today's street photographs. The
    // blinds, the slate and its round windows are those of 1925.
    from: [-449.8, -108.3],
    to: [-430.8, -110.4],
    eaves: 14.9,
    tone: 1.06,
    bays: [1.4, 4.9, 8.3, 14.6],
    rustic: 3.68,
    rows: [
      row(1.3, 2.9, 1.05, '....', { frame: 0 }),
      row(4.4, 6.9, 1.3, '...', { bays: [1.4, 4.9, 8.3], rail: true, frame: 0.3 }),
      row(4.4, 7, 1.35, '.', { bays: [14.6], top: 'pediment', frame: 0.3 }),
      row(7.9, 10.2, 1.3, 'HHHH', { frame: 0.3 }),
      row(11.4, 13.6, 1.3, 'BBBB', { frame: 0.3 }),
    ],
    forward: [[10.1, 19, 0.35]],
    grooves: [
      [10.1, 11.3, 3.68, 13.8],
      [17.8, 19, 3.68, 13.8],
    ],
    brick: cornerBrick(
      [1.4, 4.9, 8.3, 14.6],
      [
        [10.1, 11.3],
        [17.8, 19],
      ],
    ),
    bands: [
      [3.75, 0.3, 0.16],
      [13.9, 0.3, 0.14],
    ],
    balconies: [
      { y: 4.2, from: 13.1, to: 16.1, out: 0.95, bow: true, scrolls: [13.7, 15.5] },
      ...[1.4, 4.9, 8.3, 14.6].map((u) => ({
        y: 11.2,
        from: u - 1.25,
        to: u + 1.25,
        out: 0.8,
        scrolls: [u - 0.85, u + 0.85],
      })),
    ],
    cornice: { high: 0.8, out: 0.75, blocks: true },
    dormers: { at: [1.4, 4.9, 8.3], low: 0.9, high: 2.7, wide: 1.2, state: '...' },
  },
  {
    // Its side on the street beside the villa, which no plate shows.
    // The floors run on, as they do today. The places of the windows are inferred.
    from: [-430.8, -110.4],
    to: [-433.1, -128.6],
    eaves: 14.9,
    tone: 1.06,
    bays: even(3.2, 4, 4),
    rustic: 3.68,
    rows: [
      row(1.3, 2.9, 1.05, '....', { frame: 0 }),
      row(4.4, 6.9, 1.3, '....', { rail: true, frame: 0.3 }),
      row(7.9, 10.2, 1.3, '....', { frame: 0.3 }),
      row(11.4, 13.6, 1.3, '....', { frame: 0.3, rail: true }),
    ],
    grooves: [
      [0, 1.2, 3.68, 13.8],
      [17.1, 18.3, 3.68, 13.8],
    ],
    brick: cornerBrick(even(3.2, 4, 4), [
      [0, 1.2],
      [17.1, 18.3],
    ]),
    bands: [
      [3.75, 0.3, 0.16],
      [13.9, 0.3, 0.14],
    ],
    cornice: { high: 0.8, out: 0.75, blocks: true },
  },
  {
    // The villa on its terrace: five openings between pilasters, small windows in
    // pairs under the eaves. Its terrace is 2.1 m above the pavement.
    from: [-412.1, -116.55],
    to: [-398.8, -118],
    eaves: 10,
    tone: 1.1,
    bays: [1, 3.35, 6.3, 9.2, 12],
    rows: [
      row(3.6, 7.1, 1.4, '.   .', { frame: 0 }),
      row(3.6, 7.1, 2.05, ' . . ', { frame: 0, balusters: true }),
      row(2.35, 7.1, 2.05, '  .  ', { frame: 0 }),
      row(8.1, 9.3, 0.65, '......', { bays: [2.85, 3.85, 5.8, 6.8, 8.7, 9.7], frame: 0.08 }),
    ],
    pilasters: [2.05, 4.8, 7.75, 10.65].map((u) => [u, 0.5, 2.3, 7.45] as const),
    bands: [
      [2.1, 0.25, 0.2],
      [7.45, 0.4, 0.35],
    ],
    cornice: { high: 0.7, out: 0.65, blocks: true },
    terrace: [[0, 15.4, 2.1, 4.2]],
  },
  {
    // Its side, nearly bare in the plate.
    from: [-413.8, -131.75],
    to: [-412.1, -116.55],
    eaves: 10,
    tone: 1.1,
    bays: [3.2, 6.4, 9.6, 12.6],
    rows: [row(4.2, 6.2, 0.95, '....', { frame: 0.1 })],
    bands: [
      [2.1, 0.25, 0.2],
      [7.45, 0.4, 0.35],
    ],
    cornice: { high: 0.7, out: 0.65, blocks: true },
  },
  {
    // The end of the terrace on the side street.
    from: [-412.2, -116.7],
    to: [-411.75, -112.45],
    eaves: 2.1,
    tone: 1.05,
    bays: [],
    rows: [],
    cornice: { high: 0.14, out: 0.1 },
    parapet: { high: 0.95, every: 2.1, open: true },
    thick: 0.45,
  },
  {
    // The wall of that terrace on the Cours, with a small door and a balustrade.
    from: [-411.75, -112.45],
    to: [-396.1, -113.9],
    eaves: 2.1,
    tone: 1.05,
    bays: [],
    rows: [],
    pilasters: [0.3, 2.9, 5.6, 8.3, 11, 13.4, 15.4].map((u) => [u, 0.5, 0.05, 2.05] as const),
    cornice: { high: 0.14, out: 0.1 },
    parapet: { high: 0.95, every: 2.8, open: true },
    thick: 0.45,
  },
  {
    // The house beside it, with a gable over the middle of its top floor.
    from: [-396.1, -113.9],
    to: [-378.9, -115.8],
    eaves: 15.2,
    bays: [2.9, 5.5, 8.1, 10.7, 14.4],
    rows: [
      row(0.16, 3.2, 1.9, 'D   .', { frame: 0.1 }),
      row(1, 3.1, 1.3, ' ... ', { frame: 0.1, top: 'arch', rise: 0.2 }),
      row(4.5, 6.8, 1.35, '.....'),
      row(7.9, 11.3, 1.4, '.....', { top: 'lintel' }),
      row(12.95, 14.55, 1.15, '.....', { bays: [2.9, 6.4, 8.65, 10.9, 14.4], frame: 0.12 }),
    ],
    pilasters: [6.8, 9.4].map((u) => [u, 0.45, 7.8, 11.6] as const),
    bands: [
      [7.4, 0.25, 0.2],
      [11.9, 0.45, 0.5, true],
    ],
    balconies: [
      { y: 4.05, from: 0.15, to: 17.1, out: 0.85 },
      { y: 7.35, from: 4.3, to: 13, out: 0.8 },
    ],
    cornice: { high: 0.4, out: 0.35 },
    crowns: [[5.1, 12.2, 1.6]],
  },
]

// Houses that stood lower or higher in 1925 than today's survey has them, by a
// point on their outline. Nought is a house that was not there yet. Read off the
// roof edges in the same plate, to about a metre and a half.
export const changed: readonly {
  at: readonly [x: number, z: number]
  // Where the point belongs to two houses, the next corner of the right one.
  to?: readonly [x: number, z: number]
  eaves: number
  alone?: boolean
}[] = [
  { at: [-139.6, 239.5], eaves: 0 },
  { at: [-155.6, 175.1], eaves: 0 },
  // Gutters of the rue Fabert, read off today's fronts. The survey gives the
  // height of the roof for several of them.
  { at: [-139.6, 211.5], eaves: 14.3 },
  { at: [-139.5, 282.5], eaves: 13.2 },
  { at: [-138.4, 305.9], eaves: 17.8 },
  { at: [-138.3, 352.1], to: [-138.3, 341.7], eaves: 17.8 },
  { at: [-138.4, 362.7], to: [-138.3, 352.1], eaves: 17.8 },
  { at: [-138.2, 376], to: [-138.4, 362.7], eaves: 18.3 },
  { at: [-138.2, 392.8], to: [-138.2, 376], eaves: 24.4 },
  { at: [-138.2, 413.2], to: [-138.2, 392.8], eaves: 24.4 },
  { at: [-138.2, 428], eaves: 22.2 },
  { at: [-137.8, 462.9], eaves: 17.4 },
  { at: [-138.1, 492], to: [-138, 479.9], eaves: 16.5 },
  { at: [-138, 508.7], to: [-138.1, 492], eaves: 20.7 },
  { at: [-138, 517.3], to: [-138, 508.7], eaves: 18.6 },
  { at: [-137.9, 521.5], to: [-138, 517.3], eaves: 16.5 },
  { at: [-138, 530.4], to: [-137.9, 521.5], eaves: 16.5 },
  { at: [-138, 539.4], to: [-138, 530.4], eaves: 15.8 },
  { at: [-137.9, 557.3], to: [-138, 539.4], eaves: 14 },
  { at: [-137.8, 634], eaves: 21.5 },
  { at: [-146.9, 583.3], eaves: 21 },
  { at: [-152.1, 608.2], eaves: 17 },
  // It stood alone above the garden, bare walled, under a zinc roof whose seams show.
  { at: [-346.7, -129.3], eaves: 27.4, alone: true },
  { at: [-360.6, -132.7], eaves: 0 },
  { at: [-363.3, -156.4], eaves: 0 },
  { at: [-469.1, -106.3], to: [-451.5, -126.4], eaves: 0 },
  // A later block. The plate has small houses round yards there, the highest of four storeys.
  { at: [-512.9, -155.7], to: [-437.3, -164.1], eaves: 13 },
  { at: [-430.8, -110.4], eaves: 0 },
  { at: [-413.1, -112.8], eaves: 0 },
  { at: [-378.9, -115.8], to: [-398.3, -133.8], eaves: 0 },
]

// Houses that stood in 1925 and are gone from the survey, anticlockwise as the
// survey has them. Each side: 0 on a street, 1 on a yard, 2 against a house,
// 6 bare. `roof` lists how far in from the street sides each slope ends and how
// high it rises. Without one the roof is flat.
export const gone: readonly {
  corners: readonly (readonly [x: number, z: number])[]
  sides: readonly number[]
  eaves: number
  roof?: readonly (readonly [inward: number, high: number])[]
}[] = [
  {
    // The mansion near the Pont des Invalides. Its depth and slopes are read
    // from the roof in the same plate.
    corners: [
      [-349.7, -149.5],
      [-384.7, -146.2],
      [-386.8, -168],
      [-351.8, -171.3],
    ],
    sides: [0, 6, 1, 6],
    eaves: 10.9,
    roof: [
      [1.2, 3.7],
      [10.9, 6.4],
    ],
  },
  {
    // The row west of it, from the same plate, with the depths of today's plots.
    corners: [
      [-457.5, -107.5],
      [-469.1, -106.3],
      [-470.1, -115.5],
      [-458.5, -116.7],
    ],
    sides: [0, 1, 1, 6],
    eaves: 9.1,
    roof: [
      [1.3, 2.6],
      [4.4, 3.6],
    ],
  },
  {
    corners: [
      [-449.8, -108.3],
      [-457.5, -107.5],
      [-459.4, -125.7],
      [-451.7, -126.5],
    ],
    sides: [0, 6, 1, 6],
    eaves: 12.6,
    roof: [
      [0.95, 2.4],
      [7.5, 4.6],
    ],
  },
  {
    corners: [
      [-430.8, -110.4],
      [-449.8, -108.3],
      [-451.7, -126.5],
      [-433.1, -128.6],
    ],
    sides: [0, 6, 1, 0],
    eaves: 14.9,
    roof: [
      [1.4, 3.2],
      [6, 4.2],
    ],
  },
  {
    corners: [
      [-398.8, -118],
      [-412.1, -116.55],
      [-413.8, -131.75],
      [-400.5, -133.2],
    ],
    // Its long side towards the side street has four small windows in the plate.
    sides: [0, 0, 6, 6],
    eaves: 10,
    roof: [
      [1, 0.4],
      [5.6, 2.9],
    ],
  },
  {
    // The older house behind the villa, under a mansard roof.
    corners: [
      [-400.9, -136],
      [-409.6, -135.1],
      [-410.7, -146.1],
      [-402, -147.1],
    ],
    sides: [1, 1, 2, 1],
    eaves: 10.8,
    roof: [
      [1.3, 3.2],
      [3.4, 3.9],
    ],
  },
  {
    corners: [
      [-378.9, -115.8],
      [-396.1, -113.9],
      [-398.3, -133.8],
      [-381.1, -135.7],
    ],
    sides: [0, 6, 1, 1],
    eaves: 15.2,
    roof: [
      [6.5, 3],
      [9, 3.3],
    ],
  },
  {
    // The corner of the quay and the rue Fabert, from the plan and A-144_0046.
    corners: [
      [-169.3, 182.9],
      [-169.8, 160.4],
      [-144.9, 157.5],
      [-144.3, 162.9],
      [-139.6, 162.9],
      [-139.6, 181.4],
    ],
    sides: [2, 0, 0, 0, 0, 0],
    eaves: 13.6,
    roof: [
      [1.7, 3.6],
      [6, 4.8],
    ],
  },
  {
    // The low wing along the back of its court.
    corners: [
      [-169.4, 202.3],
      [-169.3, 182.9],
      [-161.8, 182.5],
      [-161.7, 202.2],
    ],
    sides: [1, 2, 0, 2],
    eaves: 8.4,
  },
  {
    // The porter's lodge beside the gate.
    corners: [
      [-145.1, 195.6],
      [-145.1, 190.5],
      [-139.6, 190.5],
      [-139.6, 195.6],
    ],
    sides: [0, 0, 0, 0],
    eaves: 3.6,
    roof: [
      [0.8, 1.9],
      [2.4, 2.5],
    ],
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
  { middle: [-140, 380], box: [-120, -100, 145, 625], near: 42, fronts: fabert },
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
    attic: like.attic,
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
