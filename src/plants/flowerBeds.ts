import * as T from 'three'
import { grow, type Seedling, type Species } from './bedding.ts'
import { cone, dice, grassPlot, hedge, lawn, looseHedge, sheet, shorn } from './gardens.ts'
import { post } from '../places/maitrise/maitriseGoods.ts'
import { noise } from '../places/south/plumet.ts'
import { beam, box, group, relief } from '../kit/kit.ts'
import { inside, type Corner } from '../ground/bank.ts'

// Flower beds laid out from the photographs. The outlines of the avenue beds
// are read from the vertical air photograph of 24 May 1925, good to half a
// metre between neighbours. What grew in them is in A47957S and A45549S.

const petals = {
  // Brick, rose and dark red side by side.
  scarlet: [0xbc4630, 0x9c3429, 0xc9604a, 0xb9402c, 0xc25a52, 0xa83a2c],
  orange: [0xd28a64, 0xc4784f, 0xdc9a74, 0xcc8058],
  white: [0xeee9de, 0xe6dfd2, 0xf1ece4],
  gold: [0xdf9a2e, 0xe6ad3c, 0xd9832a, 0xe9bd58],
  rose: [0xc9667a, 0xd57f8c, 0xb95468],
  claret: [0x8f2c3c, 0x7a2432, 0xa53c4c],
}
// Slow drifts from -1 to 1, so that plants of a kind gather.
const drift = (x: number, z: number) =>
  0.6 * Math.sin(0.83 * x + 1.31 * z) + 0.4 * Math.sin(2.1 * x - 0.77 * z + 1.7)

// A row of dwarf box from one point to another, planted a little unevenly.
export function boxEdge(
  [x0, z0]: [number, number],
  [x1, z1]: [number, number],
  y = 0,
  r = dice(x0 + x1, z0),
  tall = 1,
) {
  const long = Math.hypot(x1 - x0, z1 - z0)
  const n = Math.max(2, Math.round(long / 0.21))
  // One more plant at each end shows its leafy side there, so corners are closed.
  grow(
    'edging',
    Array.from({ length: n + 2 }, (_, i) => {
      const t = i < n ? i / (n - 1) : i - n
      return {
        x: x0 + (x1 - x0) * t + 0.03 * (r() - 0.5),
        y,
        z: z0 + (z1 - z0) * t + 0.03 * (r() - 0.5),
        size: 1.02 + 0.1 * r(),
        height: tall * (0.95 + 0.11 * r()) - 2.4 * y,
        // Clipped along the line, either side forward.
        turn:
          -Math.atan2(z1 - z0, x1 - x0) +
          Math.PI * Math.floor(2 * r()) +
          (i < n ? 0 : Math.PI / 2) +
          0.12 * (r() - 0.5),
        shade: 0.2 * r(),
      }
    }),
  )
}

// A border along a kerb at x = 0, planted towards -x, from z0 to z1: mown
// verge, a shaggy box edging, pelargoniums that fill the bed and lean over it,
// dahlias in places at the back and an uneven hedge. Standard roses rise out
// of it. `yews` are places along z with height and radius. `thick` hedges are
// leafy to the ground. With `pale` the bed is mostly large cream and grey-green
// leaves, with many small red heads over them. A47222.
export function kerbBorder(
  z0: number,
  z1: number,
  {
    deep = 4.3,
    yews = [] as [z: number, h: number, radius: number][],
    pale = false,
    thick = false,
  } = {},
) {
  // The bed of the laurel meets a narrow strip of grass without any box. A45582.
  const verge = pale ? 0.42 : 0.95,
    // How far behind the middle a yew stands. A45522S has it near the grass.
    stem = pale ? 0.3 : -0.4,
    front = -verge - 0.18,
    back = -deep + 0.45
  const middle = (z0 + z1) / 2,
    long = z1 - z0
  const r = dice(z0, z1)
  const ends = [z0 + 0.42, z1 - 0.42]
  lawn(front / 2, middle, -front, long, 0.035)
  box((front + back) / 2, -0.1, middle, front - back, 0.15, long - 1.25, 0x33291c)
  if (!pale) boxEdge([front, ends[0]], [front, ends[1]], 0, r)
  // Its south end runs out in grass, which hides the soil. A45522S and A45582.
  if (pale) lawn((front + back) / 2, long - 0.05, front - back, 1.2, 0.06)
  // The paths across are a step lower than the bed.
  for (const z of pale ? ends.slice(0, 1) : ends) boxEdge([front - 0.1, z], [back, z], -0.1, r)
  const plants = {
    pelargonium: [] as Seedling[],
    foliage: [] as Seedling[],
    dahlia: [] as Seedling[],
    pallid: [] as Seedling[],
    cream: [] as Seedling[],
    carpet: [] as Seedling[],
    edgedLeaf: [] as Seedling[],
    leggy: [] as Seedling[],
    lobelia: [] as Seedling[],
  }
  const rows = Math.round((front - back - 0.5) / 0.31),
    columns = Math.round((long - 1.4) / 0.33)
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < columns; j++) {
      const x =
          front - (pale ? 0.02 : 0.3) - ((i + 0.5 + 0.8 * (r() - 0.5)) / rows) * (front - back - 0.55),
        z = z0 + 0.7 + ((j + 0.5 + 0.8 * (r() - 0.5)) / columns) * (long - 1.4)
      if (yews.some(([y, , wide]) => Math.hypot(x + deep / 2 + stem, z - y) < wide + 0.1)) continue
      const inward = (i + 0.5) / rows,
        here = drift(x, z)
      const lean = (a: number) => 0.3 * (r() - 0.5) + a
      const plant = {
        x,
        y: 0.045,
        z,
        turn: 6.3 * r(),
        // The first row flops over the box.
        tilt: new T.Vector3(lean(i ? 0.05 : 0.45), 1, lean(0)).normalize(),
      }
      if (!pale && inward > 0.62 && here > 0.25 + 0.5 * r()) {
        const size = 0.9 + 0.35 * r()
        plants.dahlia.push({
          ...plant,
          size,
          height: size * (1.05 + 0.3 * r()),
          colour: petals.gold[Math.floor(4 * r())],
        })
        continue
      }
      const size = 0.98 + 0.26 * r()
      // Taller towards the hedge, in swells.
      const height = (0.95 + (pale ? 0.75 : 0.42) * inward + 0.13 * here) * (0.88 + 0.26 * r())
      const light = r() < (pale ? 0.17 : 0.15 + 0.14 * here)
      const set = light ? petals.white : pale && r() < 0.75 ? petals.orange : petals.scarlet
      const kind = pale
        ? r() < 0.6
          ? 'pallid'
          : r() < 0.2
            ? 'edgedLeaf'
            : r() < 0.6
              ? 'carpet'
              : 'cream'
        : r() < 0.26
          ? 'foliage'
          : r() < 0.2
            ? 'pallid'
            : 'pelargonium'
      plants[kind].push({
        ...plant,
        size: pale ? 0.98 * size : size,
        height: pale ? 1.22 * height : height,
        colour: set[Math.floor(set.length * r())],
      })
      if (r() < (pale ? 0.55 : i < 2 ? 0.22 : 0))
        plants.lobelia.push({ ...plant, x: x + 0.13, size: 1.05, height: 1.2, colour: 0x5160b2 })
    }
  // Leggy ones have shot up at the back and hide the path beyond. A45582.
  if (pale)
    for (let i = 0; i < 3 * long; i++) {
      const size = 1 + 0.25 * r()
      plants.leggy.push({
        x: back + 0.25 + 1.1 * r() ** 1.4,
        y: 0.045,
        z: z0 + 0.75 + (long - 1.5) * r(),
        size,
        height: 0.95 + 0.35 * r(),
        turn: 6.3 * r(),
        tilt: new T.Vector3(0.3 * (r() - 0.5), 1, 0.3 * (r() - 0.5)).normalize(),
        colour: petals.orange[Math.floor(4 * r())],
      })
    }
  for (const [kind, lot] of Object.entries(plants)) grow(kind as Species, lot)
  grow(
    'standardRose',
    Array.from({ length: Math.floor(long / 5) }, (_, i) => ({
      x: back + 0.7 + 0.25 * r(),
      y: 0.04,
      z: z0 + (long * (i + 0.5 + 0.25 * (r() - 0.5))) / Math.floor(long / 5),
      size: 1 + 0.2 * r(),
      height: 0.95 + 0.2 * r(),
      turn: 6.3 * r(),
      colour: petals.rose[Math.floor(3 * r())],
    })),
  )
  const whips = Math.round((long - 0.7) / 0.2)
  if (thick) looseHedge(back - 0.16, z0 + 0.35, z1 - 0.35, 0.62, 1.02)
  // Leafy to the ground between the whips. A47222.
  else {
    hedge(back - 0.12, middle, 0.44, long - 0.8, 0.84)
    grow(
      'quickset',
      Array.from({ length: whips }, (_, i) => ({
        x: back - 0.12 + 0.05 * (r() - 0.5),
        y: 0,
        z: z0 + 0.35 + ((i + 0.5) / whips) * (long - 0.7),
        size: 1,
        height: 0.86 + 0.05 * r(),
        turn: Math.PI / 2 + (r() < 0.5 ? Math.PI : 0) + 0.12 * (r() - 0.5),
      })),
    )
  }
  // By the house of Mulhouse it is no yew but a column of small glossy leaves
  // with nearly straight sides (A47222).
  for (const [z, h, radius] of yews) {
    if (!h) continue
    else if (pale) post(-deep / 2 - 0.3, 0.03, z, h, 0.76 * radius, 0.52, 0.12)
    else cone(-deep / 2 - stem, z, radius, h, 0.03)
  }
}

// Broad grey-green pelargoniums over blue lobelia. Heads of orange red and
// white crowd together towards the hedge and thin out to a few at the front,
// where the lobelia fills the gaps in clumps. A45549S and A45578S.
// A `full` bed is taller and nearly covered with heads, as the one before Mulhouse.
export function paleBed([x0, x1]: [number, number], [z0, z1]: [number, number], full = false) {
  const r = dice(x0 + x1, z0)
  const leafy: Seedling[] = [],
    heads: Seedling[] = [],
    blue: Seedling[] = [],
    grit: Seedling[] = []
  const nx = Math.round((x1 - x0) / 0.275),
    nz = Math.round((z1 - z0) / 0.285)
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const at = () => 0.8 * (r() - 0.5)
      const x = x0 + ((i + 0.5 + at()) / nx) * (x1 - x0),
        z = z0 + ((j + 0.5 + at()) / nz) * (z1 - z0)
      const here = drift(x, z),
        gap = drift(2.7 * x + 5, 2.7 * z)
      const front = (i + 0.5) / nx
      const size = 0.86 + 0.36 * r()
      const clump = front > 0.3 && gap > 0.9 - 0.2 * front
      for (let k = clump ? 2 : r() < 0.7 + 0.28 * front ? 1 : 0; k; k--)
        blue.push({
          x: Math.min(x1 - 0.14, x + 0.24 * at()),
          y: 0.04,
          z: z + 0.24 * at(),
          size: 1.15 + 0.2 * r(),
          height: (full ? 1.75 : 1.4) + 0.7 * r(),
          turn: 6 * r(),
          colour: r() < 0.6 ? 0x8791d0 : 0xa3acdf,
        })
      grit.push({
        x: x + 0.3 * at(),
        y: 0.05,
        z: z + 0.3 * at(),
        size: 0.8 + 0.6 * r(),
        height: 0.8 + 0.6 * r(),
        turn: 6.3 * r(),
      })
      if (clump && r() < 0.15) continue
      const flowering = r() < (full ? 0.56 - 0.42 * front : 0.98 - 0.78 * front + 0.14 * here)
      const set = r() < (full ? 0.27 : 0.24) ? petals.white : petals.orange
      ;(flowering ? heads : leafy).push({
        x,
        y: 0.04,
        z,
        size,
        height: size * ((full ? 1.3 : 0.92) + 0.35 * r() + 0.12 * here + 0.18 * (1 - front)),
        turn: 6.3 * r(),
        tilt: new T.Vector3(0.42 * (r() - 0.5) + 0.12 * front, 1, 0.42 * (r() - 0.5)).normalize(),
        colour: set[Math.floor(set.length * r())],
      })
    }
  grow('pallid', leafy)
  grow('carpet', heads)
  grow('lobelia', blue)
  grow('crumbs', grit)
  // A bushy standard with pink flowers here and there beside the hedge, its
  // crown level with the top. A45578S, A45549S.
  const posts = Math.max(1, Math.round((z1 - z0) / 6))
  grow(
    'standardRose',
    Array.from({ length: posts }, (_, i) => ({
      x: x0 + 0.24 + 0.12 * r(),
      y: 0.03,
      z: z0 + ((i + 0.3 + 0.4 * r()) / posts) * (z1 - z0),
      size: 0.95 + 0.15 * r(),
      height: 1 + 0.12 * r(),
      turn: 6.3 * r(),
      colour: petals.rose[Math.floor(3 * r())],
    })),
  )
  // Marigolds that came up by the hedge's foot, among long grass.
  const strays: Seedling[] = [],
    weeds: Seedling[] = []
  for (let z = z0 + 0.1; z < z1; z += 0.24) {
    if (r() < 0.32)
      strays.push({
        x: x0 - 0.12 + 0.36 * r(),
        y: 0.03,
        z: z + 0.2 * r(),
        size: 0.9 + 0.3 * r(),
        height: 0.95 + 0.3 * r(),
        turn: 6.3 * r(),
        colour: [0xe3b95c, 0xe0a94a, 0xead08a][Math.floor(3 * r())],
      })
    weeds.push({
      x: x0 - 0.1 + 0.16 * r(),
      y: 0.02,
      z,
      size: 0.7 + 0.3 * r(),
      height: 3 + 3.5 * r(),
      turn: 6.3 * r(),
      tilt: new T.Vector3(0.25 + 0.3 * r(), 1, 0.6 * (r() - 0.5)).normalize(),
    })
  }
  grow('marigold', strays)
  grow('sward', weeds)
}

// Each side of the avenue from the Mulhouse house to the wine towers, from
// the kerb outwards. The two beds at the north end of the west side belong to
// Vacherot's garden. The gap on the west side lies before Lyon's door, at
// z 388 to 396.5, in the air photograph of May. A47957S agrees since its camera
// was solved together with Lyon, the wine tower and three other plates.
const avenue = {
  west: [
    [355.8, 362.4],
    [366.2, 388.2],
    [396.5, 417.3],
    [423.8, 440.8],
  ],
  east: [
    [319.3, 333],
    [337, 351],
    [354.1, 361.6],
    [365.5, 386.4],
    [397.5, 417.3],
    [423.4, 430.3],
    [433, 440.7],
  ],
} as const
const tallYews = [
  // Without a height it only keeps the place clear, here for the laurel.
  [358.64, 0, 0.5],
  [370.6, 3.55, 0.56],
  // South of Lyon's door and beyond it, from A45503S.
  [415.4, 3.6, 0.55],
  // The museum's own yew stands here. gardenPavilions.ts.
  [429, 0, 0.55],
  [438.8, 4, 0.6],
]
// The first is a cherry laurel, twice as wide at the foot as in the middle, so
// loosely cut that its leaves stick out all round. A45582 shows it from 7 m, and
// the sight line of A47222 crosses there.
const laurel: [number, number][] = [
  [0.62, 0.1],
  [0.67, 0.2],
  [0.41, 0.7],
  [0.24, 1.28],
  [0.2, 1.92],
  [0.155, 2.56],
  [0.11, 3.16],
  [0.05, 3.62],
  [0, 3.84],
]
// The two before Roubaix, from A46200: x, z, height and width against the first. A45582 shows
// the two beds north of them whole and without any.
const besideRoubaix: [number, number][] = [
  [0.58, 0.05],
  [0.63, 0.4],
  [0.5, 0.95],
  [0.4, 1.43],
  [0.34, 1.9],
  [0.3, 2.32],
  [0.24, 2.85],
  [0.2, 3.3],
  [0.11, 3.5],
  [0, 3.58],
]
const eastLaurels = [
  [11.8, 367.1, 1, 1],
  [11.3, 355.9, 0.92, 1.12],
] as const
export function avenueBeds(kerbs: { west: number; east: number }) {
  shorn(kerbs.west - 1.9, 0.08, 358.64, laurel, 0.35, true)
  for (const [side, beds] of Object.entries(avenue))
    for (const [z0, z1] of beds) {
      const long = z1 - z0
      if (side === 'west') {
        // A tall narrow yew stands alone in each of the first two beds before
        // a thick hedge. A47222 and A45522S.
        const yews = tallYews
          .filter(([z]) => z > z0 && z < z1)
          .map(([z, h, wide]): [number, number, number] => [z - z0, h, wide])
        group(kerbs.west, 0.1, z0, 0, () =>
          kerbBorder(0, long, { yews, thick: z0 < 388, pale: z1 < 365 }),
        )
      } else {
        const own = eastLaurels.filter(([, z]) => z > z0 && z < z1)
        for (const [x, z, tall, broad] of own)
          shorn(
            x,
            0.08,
            z,
            besideRoubaix.map(([a, h]) => [a * broad, h * tall]),
            0.35,
            true,
          )
        // Nothing grows in the bed where they stand, however far back.
        const yews = own.map(([, z, , broad]): [number, number, number] => [z1 - z, 0, 0.55 * broad])
        group(kerbs.east, 0.1, z1, 180, () => kerbBorder(0, long, { yews }))
      }
    }
}

export { inside }

// A carpet bed in a lawn: a dark red heart, knee high, in a close band of
// yellow-green. `outline` is the edge of the lawn. A47172 and A47173.
export function heartBed(
  outline: readonly Corner[],
  { grass = 0.42, band = 0.42, y = 0, pale = false, low = 1, shade = 0 } = {},
) {
  const xs = outline.map(([x]) => x),
    zs = outline.map(([, z]) => z)
  const r = dice(xs[0] + xs[1], zs[0])
  const fill = (
    step: number,
    from: number,
    to: number,
    plant: (x: number, z: number, depth: number) => Seedling,
  ) => {
    const lot: Seedling[] = []
    for (let x = Math.min(...xs); x < Math.max(...xs); x += step)
      for (let z = Math.min(...zs); z < Math.max(...zs); z += step) {
        const px = x + 0.7 * step * r(),
          pz = z + 0.7 * step * r()
        const depth = inside(outline, px, pz) + 0.015 * (r() - 0.5)
        if (depth > from && depth < to) lot.push(plant(px, pz, depth))
      }
    return lot
  }
  // A row set along a line at one depth, as a gardener plants the edge first.
  const row = (step: number, at: number, plant: (x: number, z: number, depth: number) => Seedling) => {
    const lot: Seedling[] = []
    outline.forEach(([ax, az], i) => {
      const [bx, bz] = outline[(i + 1) % outline.length]
      const long = Math.hypot(bx - ax, bz - az)
      if (long < 1e-6) return
      const n = Math.ceil(long / step)
      for (let k = 0; k < n; k++)
        for (const side of [1, -1]) {
          const t = (k + 0.5 + 0.3 * (r() - 0.5)) / n,
            off = at + 0.012 * (r() - 0.5)
          const x = ax + (bx - ax) * t - (side * (bz - az) * off) / long,
            z = az + (bz - az) * t + (side * (bx - ax) * off) / long
          if (Math.abs(inside(outline, x, z) - off) < 0.004) lot.push(plant(x, z, at))
        }
    })
    return lot
  }
  const lean = () => new T.Vector3(0.24 * (r() - 0.5), 1, 0.24 * (r() - 0.5)).normalize()
  const gold = (x: number, z: number) => {
    const size = 0.9 + 0.16 * r()
    return {
      x,
      y,
      z,
      size,
      height: low * (1.2 + 0.2 * r()),
      turn: 6.3 * r(),
      tilt: lean(),
      shade: 0.6 * shade,
    }
  }
  grow(pale ? 'creamleaf' : 'feather', [
    ...row(0.1, grass + 0.06, gold),
    ...row(0.12, grass + band - 0.03, gold),
    ...fill(0.12, grass + 0.12, grass + band - 0.08, gold),
  ])
  const edge = grass + band + (pale ? 0.03 : 0.09)
  const red = (x: number, z: number, depth: number) => {
    const size = 0.95 + 0.25 * r()
    // Heaped towards the middle.
    const height =
      low *
      ((pale ? 0.75 : 1.35) + 0.3 * Math.min(1, 1.6 * (depth - grass - band))) *
      (0.86 + 0.28 * r())
    return { x, y, z, size, height, turn: 6.3 * r(), tilt: lean(), shade: Math.min(0.95, 1.55 * shade) }
  }
  // In the shade of the trades' court the leaves look plum, nearly black. A47125S.
  grow(shade ? 'plumleaf' : 'bloodleaf', [
    ...row(0.15, edge, red),
    ...fill(0.175, edge + 0.08, Infinity, red),
  ])
}

// What the eight-sided planters of the shop arcade hold: broad soft leaves in
// the middle and slender pale begonias round the rim. `y` is the soil and
// `radius` the space inside. A47099.
export function arcadePlanter(x: number, z: number, { y = 0, radius = 0.36 } = {}) {
  const r = dice(x + 7 * z, z - y)
  const leaves: Seedling[] = [],
    rim: Seedling[] = []
  for (let i = 0; i < 6; i++) {
    const a = i * 2.39996 + r(),
      d = radius * 0.62 * Math.sqrt((i + 0.3) / 6)
    const size = 0.88 + 0.3 * r()
    leaves.push({
      x: x + d * Math.cos(a),
      y: y - 0.01,
      z: z + d * Math.sin(a),
      size,
      height: size * (1.12 - 0.3 * (d / radius)),
      turn: 6.3 * r(),
      tilt: new T.Vector3(
        0.35 * Math.cos(a) * (d / radius),
        1,
        0.35 * Math.sin(a) * (d / radius),
      ).normalize(),
    })
  }
  for (let i = 0; i < 9; i++) {
    // Some have failed.
    if (r() < 0.12) continue
    const a = (i + 0.7 * (r() - 0.5)) * (6.283 / 9),
      d = radius * (0.76 + 0.16 * r())
    const size = 0.85 + 0.35 * r()
    rim.push({
      x: x + d * Math.cos(a),
      y: y - 0.01,
      z: z + d * Math.sin(a),
      size,
      height: size * (0.85 + 0.35 * r()),
      turn: 6.3 * r(),
      tilt: new T.Vector3(0.3 * Math.cos(a), 1, 0.3 * Math.sin(a)).normalize(),
      colour: [0xf0e9dc, 0xeadfcd, 0xf2dcd2][Math.floor(3 * r())],
    })
  }
  grow('broadleaf', leaves)
  grow('begonia', rim)
}

// A close row of bushes on a ledge along x. It keeps an almost level top, stands
// back from the coping and never hangs over it, in June (A45587S) as in
// September (A47152S).
export function terraceRow(
  x: number,
  y: number,
  z: number,
  long: number,
  { depth = 0.38, rise = 0.54 } = {},
) {
  const r = dice(x + long, y + 3 * z)
  const n = Math.max(2, Math.round(long / 0.19))
  const lot = (back: boolean): Seedling[] =>
    Array.from({ length: n }, (_, i) => {
      const px = x + ((i + 0.5 + 0.6 * (r() - 0.5)) / n - 0.5) * long
      const size = (rise / 0.6) * (0.92 + 0.22 * r())
      const swell = 0.06 * drift(1.4 * px + 5 * y, z)
      return {
        x: px,
        y: y - 0.03,
        z: z + (back ? -0.28 : 0.12) * depth + 0.06 * (r() - 0.5),
        size,
        height: size * (0.98 + swell + 0.12 * (r() - 0.5)) * (back ? 1.04 : 0.92),
        turn: 6.3 * r(),
        tilt: new T.Vector3(0.2 * (r() - 0.5), 1, back ? 0 : 0.1 + 0.12 * r()).normalize(),
        colour: [0xb9776c, 0xc48d80, 0xad6a60, 0xcfa294][Math.floor(4 * r())],
        shade: back ? 0.15 : 0,
      }
    })
  grow('garland', [...lot(true), ...lot(false)])
}

// A shrub grown together with its neighbours into one mound, leafy to the
// ground: shoots on a lumpy skin, all pointing out and up, and some that have run
// past the rest. The privet of A45593S and A46194S.
export function leafyMound(
  species: Species,
  [x, y, z]: readonly [number, number, number],
  [wide, tall, deep]: readonly [number, number, number],
  seed: number,
  // On a slope `ground` gives the height of the soil. `reach` is how long a shoot
  // of the species is before it is stretched to `long`.
  { step = 0.13, long = 0.27, reach = 0.2, shade = 0, ground = (_x: number, _z: number) => y } = {},
) {
  const r = dice(seed, x + z)
  const plants: Seedling[] = []
  const [a, c] = [wide / 2, deep / 2]
  const rows = Math.max(3, Math.round((1.35 * tall + 0.5 * Math.min(a, c)) / step))
  for (let i = 0; i <= rows; i++) {
    // From the ground to the middle of the top, over a shoulder.
    const t = (i / rows) * (Math.PI / 2)
    const ring = Math.cos(t) ** 0.62,
      h = Math.sin(t) ** 0.8
    const n = Math.max(1, Math.round((Math.PI * (a + c) * ring) / step))
    for (let j = 0; j < n; j++) {
      const w = ((j + 0.8 * r()) / n) * 2 * Math.PI + i
      const [cw, sw] = [Math.cos(w), Math.sin(w)]
      const lump =
        1 + 0.13 * drift(2.2 * (x + a * cw) + 3 * h, 2.2 * (z + c * sw) + seed) + 0.1 * (r() - 0.5)
      const out = new T.Vector3((cw * ring) / a, (0.25 + 1.1 * h) / tall, (sw * ring) / c).normalize()
      const whip = r() < 0.12 ? 1.2 + 0.2 * r() : 0.85 + 0.35 * r()
      const l = long * whip
      const root = new T.Vector3(
        x + a * cw * ring * lump,
        y + tall * h * lump,
        z + c * sw * ring * lump,
      ).addScaledVector(out, -0.85 * long)
      plants.push({
        x: root.x,
        y: ground(root.x, root.z) + Math.max(0, root.y - y),
        z: root.z,
        size: 1.05 + 0.25 * r(),
        height: l / reach,
        turn: 6.3 * r(),
        // Shoots of the sides turn up to the light, so they never stand out like quills.
        tilt: out
          .add(new T.Vector3(0.8 * (r() - 0.5), 0.35 * (1 - h) + 0.4 * r(), 0.8 * (r() - 0.5)))
          .normalize(),
        shade: shade + 0.3 * (1 - h) * r(),
      })
    }
  }
  grow(species, plants)
}

// The raised border at the foot of Pomone's salon, along x with its front at
// +z: long-leaved evergreens against the plinth and pink pelargoniums before
// them. A45587S.
export function salonBorder(long: number, deep: number, y: number) {
  const r = dice(long, deep + y)
  const row = (
    z: number,
    step: number,
    plant: (rest: { x: number; y: number; z: number; turn: number }) => Seedling,
  ) =>
    Array.from({ length: Math.round(long / step) }, (_, i, n = Math.round(long / step)) =>
      plant({
        x: ((i + 0.5 + 0.7 * (r() - 0.5)) / n - 0.5) * long,
        y,
        z: z + 0.16 * (r() - 0.5),
        turn: 6.3 * r(),
      }),
    )
  const lean = (out: number) => new T.Vector3(0.3 * (r() - 0.5), 1, out + 0.2 * (r() - 0.5)).normalize()
  const back = -deep / 2
  grow('bay', [
    ...row(back + 0.45, 0.34, (at) => ({
      ...at,
      size: 1 + 0.2 * r(),
      height: 1.08 + 0.34 * r(),
      tilt: lean(0),
      shade: 0.2,
    })),
    ...row(back + 0.95, 0.33, (at) => ({
      ...at,
      size: 0.95 + 0.2 * r(),
      height: 0.84 + 0.42 * r(),
      tilt: lean(0.12),
    })),
  ])
  const heads: Seedling[] = [],
    leafy: Seedling[] = []
  for (let z = back + 1.4; z < deep / 2 - 0.12; z += 0.3)
    for (const plant of row(z, 0.31, (at) => {
      const size = 0.95 + 0.25 * r()
      return {
        ...at,
        size,
        height: size * (0.85 + 0.3 * r()),
        tilt: lean(z > deep / 2 - 0.5 ? 0.35 : 0.08),
        colour: pinks[Math.floor(4 * r())],
      }
    }))
      // They flower in drifts, with plain green between.
      (r() < 0.42 + 0.35 * drift(1.3 * plant.x, plant.z) ? heads : leafy).push(plant)
  // The front plants lean on the kerb and close over it.
  leafy.push(
    ...row(deep / 2 - 0.1, 0.24, (at) => ({
      ...at,
      z: deep / 2 - 0.12 + 0.05 * r(),
      y: y - 0.06,
      size: 0.85 + 0.25 * r(),
      height: 0.6 + 0.25 * r(),
      tilt: lean(0.55),
    })),
  )
  grow('pelargonium', heads)
  grow('foliage', leafy)
}
const pinks = [0xd9a0ae, 0xe6bcc4, 0xcf8496, 0xeed3d2]

// The upper edge of a bank, along z from z0 to z1 and rising towards +x: a
// strip of mauve ageratum with dark red leaves above it. A45587S.
export function bankBand(
  [z0, z1]: [number, number],
  [front, back]: [number, number],
  height: (x: number) => number,
) {
  const r = dice(z0 + front, z1)
  const fill = (from: number, to: number, step: number, grown: (at: Seedling) => Seedling) => {
    const lot: Seedling[] = []
    const rows = Math.max(1, Math.round((to - from) / step)),
      n = Math.max(1, Math.round((z1 - z0) / step))
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < n; j++) {
        const x = from + ((i + 0.5 + 0.6 * (r() - 0.5)) / rows) * (to - from)
        const tilt = new T.Vector3(0.3 * (r() - 0.6), 1, 0.3 * (r() - 0.5)).normalize()
        const z = z0 + ((j + 0.5 + 0.7 * (r() - 0.5)) / n) * (z1 - z0)
        lot.push(grown({ x, y: height(x) - 0.01, z, turn: 6.3 * r(), tilt }))
      }
    return lot
  }
  const mauve = front + 0.24
  grow(
    'ageratum',
    fill(front, mauve, 0.17, (at) => {
      const size = 0.72 + 0.25 * r()
      return {
        ...at,
        size,
        height: size * (0.75 + 0.3 * r()),
        colour: [0xa49dba, 0xb9b1c8, 0xc6bfcc][Math.floor(3 * r())],
      }
    }),
  )
  grow(
    'bloodleaf',
    fill(mauve, back, 0.19, (at) => ({ ...at, size: 0.85 + 0.25 * r(), height: 0.58 + 0.28 * r() })),
  )
}

// Long arching sprays with pale open flowers, rooted in a jar of the given
// mouth. A few hang down outside. A45587S.
export function jarSpray(x: number, y: number, z: number, mouth: number) {
  const r = dice(x + z, z)
  grow(
    'spray',
    Array.from({ length: 6 }, (_, i) => {
      const a = i * 2.39996 + 2 * r(),
        hang = i > 3
      const size = (hang ? 0.6 : 0.74) + 0.16 * r()
      const out = hang ? 1.5 : 0.25
      return {
        x: x + mouth * (hang ? 0.7 : 0.35) * Math.cos(a),
        y,
        z: z + mouth * (hang ? 0.7 : 0.35) * Math.sin(a),
        size,
        height: size * (hang ? 0.9 : 1),
        turn: 6.3 * r(),
        tilt: new T.Vector3(out * Math.cos(a), 1, out * Math.sin(a)).normalize(),
        colour: [0xf1e6d2, 0xeadcc6, 0xf3e4da][i % 3],
      }
    }),
  )
}

// Two close rows of dark shrubs in a stone trough along x, `y` the soil. With
// `flowers`, pelargoniums grow at the front, +z. A47152S and A47153S.
export function shrubRow(long: number, deep: number, y: number, { rise = 0.8, flowers = false } = {}) {
  const r = dice(long + y, deep)
  const n = Math.round(long / 0.3)
  const row = (z: number, tall: number) =>
    Array.from({ length: n }, (_, i): Seedling => ({
      x: ((i + 0.5 + 0.6 * (r() - 0.5)) / n - 0.5) * long,
      y: y - 0.01,
      z: z + 0.08 * (r() - 0.5),
      size: 0.72 + 0.16 * r(),
      height: rise * tall * (0.92 + 0.16 * r()),
      turn: 6.3 * r(),
      tilt: new T.Vector3(0.2 * (r() - 0.5), 1, 0.25 * r() * Math.sign(z)).normalize(),
      shade: 0.3,
    }))
  grow('bay', [...row(-0.24 * deep, 1.04), ...row((flowers ? 0.02 : 0.24) * deep, 0.94)])
  if (!flowers) return
  grow(
    'pelargonium',
    row(0.36 * deep, 1).map((at) => ({
      ...at,
      size: 0.95,
      height: 0.8 + 0.3 * r(),
      shade: 0,
      colour: salmons[Math.floor(3 * r())],
    })),
  )
}
const salmons = [0xc9705c, 0xd59a80, 0xb35a48]

// Old pelargoniums grown thin and tall, with foliage closing the soil. A47153S.
export function looseTub(x: number, y: number, z: number, radius: number) {
  const r = dice(x, z)
  const ring = (n: number, out: number, tall: number): Seedling[] =>
    Array.from({ length: n }, (_, i) => {
      const a = (6.283 * (i + 0.6 * r())) / n + z
      const size = tall * (0.85 + 0.3 * r())
      return {
        x: x + out * radius * Math.cos(a),
        y: y - 0.01,
        z: z + out * radius * Math.sin(a),
        size,
        height: size,
        turn: 6.3 * r(),
        tilt: new T.Vector3(0.5 * out * Math.cos(a), 1, 0.5 * out * Math.sin(a)).normalize(),
        colour: salmons[Math.floor(3 * r())],
      }
    })
  grow('leggy', ring(5, 0.55, 0.95))
  grow('pelargonium', ring(4, 0.8, 0.95))
  grow('foliage', ring(7, 0.85, 0.85))
}
export function looseRow(long: number, deep: number, y: number) {
  const r = dice(long, y)
  for (const [kind, step, tall] of [
    ['leggy', 0.3, 0.95],
    ['pelargonium', 0.32, 1],
    ['foliage', 0.24, 0.9],
  ] as const) {
    const n = Math.round(long / step)
    grow(
      kind,
      Array.from({ length: n }, (_, i) => {
        const size = tall * (0.85 + 0.3 * r())
        return {
          x: ((i + 0.3 + 0.4 * r()) / n - 0.5) * long,
          y,
          z: 0.8 * (r() - 0.5) * deep,
          size,
          height: size,
          turn: 6.3 * r(),
          tilt: new T.Vector3(0.3 * (r() - 0.5), 1, 0.4 * (r() - 0.5)).normalize(),
          colour: salmons[Math.floor(3 * r())],
        }
      }),
    )
  }
}

// A clump of young roses in its own square of soil, `long` along x. Each is tied
// to a thin stick, three rows of them, set by hand at every angle. Some have
// grown past their stick and some have hardly started. A45492.
// `flower` puts a clump in full bloom, in the colours given. `strong` is how well
// the whole clump has grown, where a plate shows it.
export function roseClump(
  seed: number,
  y: number,
  z: number,
  flower?: { colours: number[]; share: number },
  strong?: number,
) {
  const long = 0.52,
    deep = 0.4
  const r = dice(seed, z)
  // No two clumps are alike: some full, some thin enough to see through, some
  // with a gap where plants failed and only their sticks stand.
  const chance = 1.04 + 0.26 * r(),
    vigour = strong ?? chance,
    across = strong ? 9 : 7 + Math.floor(3 * r()),
    gap = !strong && r() < 0.5 ? 1.2 * (r() - 0.5) : 9
  const rows = 3
  // Mostly one colour to a clump, as each was planted. A45492.
  const kinds = flower?.colours ?? [0xeee6d0, 0xe6d58c, 0xdfc870, 0xe3bfae]
  const own = Math.floor((kinds.length - 1) * r())
  const plants = Array.from({ length: across * rows }, (_, i) => {
    const u = ((i % across) + 0.5 + 0.7 * (r() - 0.5)) / across - 0.5,
      v = (Math.floor(i / across) + 0.5 + 0.6 * (r() - 0.5)) / rows - 0.5
    const weak = r() < 0.07 || Math.abs(u - gap) < 0.16
    const tall = weak ? 0.5 + 0.2 * r() : 0.86 + 0.4 * r()
    return {
      // Leaning out over the frame, so that neighbours nearly meet (A45520S).
      x: u * 1.5 * long,
      y,
      z: z + v * 1.05 * deep,
      size: (weak ? 0.75 : 0.95) + 0.3 * r(),
      height: vigour * tall,
      turn: 6.3 * r(),
      tilt: new T.Vector3(0.14 * u + 0.3 * (r() - 0.5), 1, 0.14 * v + 0.2 * (r() - 0.5)).normalize(),
      colour: kinds[r() < 0.25 ? Math.floor(kinds.length * r()) : own],
    }
  })
  const full = plants.map(() => r() < (flower?.share ?? 0))
  grow(
    'tiedRose',
    plants.filter((_, i) => !full[i]),
  )
  grow(
    'trussRose',
    plants.filter((_, i) => full[i]),
  )
  // Crumbs and dry bits on the soil.
  grow(
    'crumbs',
    Array.from({ length: 16 }, (_, i) => ({
      x: (((i % 4) + r()) / 4 - 0.5) * 0.6,
      y: y + 0.004,
      z: z + ((Math.floor(i / 4) + r()) / 4 - 0.5) * 0.34,
      size: 0.7 + 0.5 * r(),
      turn: 6.3 * r(),
    })),
  )
}

// Dug soil, raked but lumpy, a little higher than the grass and sinking under it
// at the edge, with crumbs that have dried pale on top.
const lump = (x: number, z: number) => noise(17 * x, 17 * z) * 0.6 + noise(43 * x + 9, 43 * z) * 0.4
const dug = (outline: readonly Corner[], x: number, z: number) =>
  -0.03 + 0.075 * Math.min(1, Math.max(0, 9 * inside(outline, x, z))) + 0.05 * (lump(x, z) - 0.5)
export function earth(
  outline: readonly Corner[],
  y: number,
  x = 0,
  z = 0,
  height = (x: number, z: number) => dug(outline, x, z),
  step = 0.05,
) {
  const key = 'earth' + outline.flat().join()
  relief(
    key,
    () => {
      const g = sheet(outline, height, step)
      const { position } = g.attributes
      const tones = new Uint8Array(4 * position.count)
      const dry = new T.Color(0x6a5944),
        damp = new T.Color(0x372b20),
        c = new T.Color()
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          z = position.getZ(i)
        c.copy(damp).lerp(dry, Math.max(0, lump(x, z) * 1.5 - 0.55) * (0.6 + 0.6 * noise(3 * x, 3 * z)))
        tones.set([c.r, c.g, c.b].map((v) => 255 * v).concat(255), 4 * i)
      }
      g.setAttribute('color', new T.BufferAttribute(tones, 4, true))
      return g
    },
    x,
    y,
    z,
    1,
    1,
    1,
    0xffffff,
  )
}

// A mixed summer border inside an outline: tall buff, apricot and orange pot
// marigolds over annual phlox in white, mauve and shell pink. A45514, along the
// lawn. `front` is the distance behind the lawn in metres, and the plants rise
// with it. They stand in loose drifts, lean on one another and reach for the
// light over the edge, above low leaves that all but close the soil. Beside a
// slab (`walled`) they lean inwards instead.
export function mixedBorder(
  outline: readonly Corner[],
  {
    y = 0.04,
    front = () => 0.5,
    walled = false,
  }: { y?: number; front?: (x: number, z: number) => number; walled?: boolean } = {},
) {
  const xs = outline.map(([x]) => x),
    zs = outline.map(([, z]) => z)
  const r = dice(xs[0] + zs[1], zs[0])
  const plants = {
    marigold: [] as Seedling[],
    phlox: [] as Seedling[],
    crumbs: [] as Seedling[],
    lowLeaves: [] as Seedling[],
  }
  const step = 0.18
  for (let x = Math.min(...xs); x < Math.max(...xs); x += step)
    for (let z = Math.min(...zs); z < Math.max(...zs); z += step) {
      const px = x + step * 0.95 * r(),
        pz = z + step * 0.95 * r()
      const depth = inside(outline, px, pz)
      if (depth < 0.03) continue
      const deep = Math.min(1, Math.max(0, front(px, pz))),
        here = drift(1.7 * px, 1.7 * pz),
        clump = drift(4.6 * px + 3, 4.6 * pz)
      if (depth > 0.16 && r() < 0.9)
        plants.crumbs.push({
          x: px,
          y: y + dug(outline, px, pz),
          z: pz,
          size: 0.8 + 0.5 * r(),
          turn: 6.3 * r(),
        })
      // Nothing shades the edge, so that more leaves grow there.
      for (let i = depth < 0.3 ? 3 : r() < 0.6 ? 2 : 1; i; i--) {
        const s = 0.75 + 0.6 * r()
        const at = [px + 0.16 * (r() - 0.5), pz + 0.16 * (r() - 0.5)] as const
        if (inside(outline, ...at) > (walled ? 0.06 : -0.02))
          plants.lowLeaves.push({
            x: at[0],
            y: y + dug(outline, ...at) - 0.01,
            z: at[1],
            size: s,
            height: s * (0.8 + 0.6 * r()),
            turn: 6.3 * r(),
          })
      }
      if (depth < (walled ? 0.17 : 0.05)) continue
      // Kinds stand in clumps, with leaves alone here and there.
      if (r() < (clump < -0.15 ? 0.45 : 0.08)) continue
      const kind = r() < 0.3 + 0.1 * deep + 0.12 * here + 0.4 * clump ? 'marigold' : 'phlox'
      const size = kind === 'phlox' ? 0.76 + 0.46 * r() : 0.88 + 0.2 * r()
      const set =
        kind === 'phlox' ? shells : 0.6 * deep + 0.4 * here + 0.9 * r() > 1.25 ? petals.gold : buffs
      // Plants at the edge lean out, the others where they will.
      const e = 0.03,
        out = (walled ? -0.15 : 0.26 * (1 - deep)) * Math.max(0, 1 - depth / 0.35)
      const gx = (inside(outline, px + e, pz) - inside(outline, px - e, pz)) / (2 * e),
        gz = (inside(outline, px, pz + e) - inside(outline, px, pz - e)) / (2 * e)
      const plant: Seedling = {
        x: px,
        y: y + dug(outline, px, pz) - 0.01,
        z: pz,
        size,
        height:
          size *
          (kind === 'phlox'
            ? 0.76 + 0.66 * deep + 0.15 * clump + 0.2 * r()
            : 0.72 + 0.42 * deep + 0.3 * r()),
        turn: 6.3 * r(),
        tilt: new T.Vector3(0.42 * (r() - 0.5) - out * gx, 1, 0.42 * (r() - 0.5) - out * gz).normalize(),
        colour: set[Math.floor(set.length * (0.25 + 0.25 * drift(3 * pz, 2 * px) + 0.499 * r()))],
      }
      plants[kind].push(plant)
      // Phlox runs together: a smaller neighbour of the same colour.
      if (kind === 'phlox' && r() < 0.55) {
        const a = 6.3 * r()
        const [nx, nz] = [px + 0.11 * Math.cos(a), pz + 0.11 * Math.sin(a)]
        if (inside(outline, nx, nz) > (walled ? 0.2 : 0.09))
          plants.phlox.push({
            ...plant,
            x: nx,
            z: nz,
            y: y + dug(outline, nx, nz) - 0.01,
            size: 0.85 * size,
            height: plant.height! * (0.65 + 0.5 * r()),
            turn: 6.3 * r(),
          })
      }
    }
  earth(outline, y)
  for (const [kind, lot] of Object.entries(plants)) grow(kind as Species, lot)
}
const buffs = [0xe0c8a0, 0xdcb888, 0xe2d0b0, 0xd8ae7c, 0xdec096, 0xd29c68]
const shells = [0xf0e9e2, 0xe2cfd2, 0xd2c4d6, 0xdcb4b6, 0xf2ede4]

// Cinerarias in a band `wide` along the open side of a bed, which has no kerb,
// so that the outer ones lean over the paving. White ones and dark ones stand
// in groups, with a leafy one between. `keep` holds plants off the far side.
// CNAM-II-74.
export function cinerariaBand(
  edge: readonly Corner[],
  wide: number,
  { y = 0, gaps = 0.06, keep = (() => true) as (x: number, z: number) => boolean } = {},
) {
  const r = dice(edge[0][0] + wide, edge[0][1])
  const lots = { cineraria: [] as Seedling[], cinerariaLeaf: [] as Seedling[] }
  const step = 0.235
  // The plants stand on the right of the line, or on its left.
  edge.slice(1).forEach(([bx, bz], i) => {
    const [ax, az] = edge[i]
    const long = Math.hypot(bx - ax, bz - az)
    const [ux, uz] = [(bx - ax) / long, (bz - az) / long]
    const n = Math.round(long / step)
    for (let j = 0; j < n; j++)
      for (let k = 0; k * 0.21 < wide - 0.1; k++) {
        const along = ((j + (k % 2) / 2 + 0.55 * (r() - 0.5)) / n) * long,
          back = 0.07 + 0.21 * k + 0.09 * (r() - 0.5)
        const x = ax + ux * along + uz * back,
          z = az + uz * along - ux * back
        if (!keep(x, z)) continue
        const thin = r() < gaps * (1 - drift(3.4 * z, 3.1 * x + 2))
        const group = drift(2.3 * x + 5, 2.3 * z) + 0.5 * (r() - 0.5),
          mass = drift(3.4 * z, 3.1 * x + 2)
        if (thin) continue
        const lean = (k ? 0.1 : 0.42 + 0.2 * r()) * (back < 0.35 ? 1 : 0)
        const size = (0.86 + 0.34 * r()) * (1 + 0.1 * mass)
        const set = group > 0.12 ? whites : group > -0.5 ? violets : crimsons
        lots[r() < 0.42 - 0.3 * mass ? 'cinerariaLeaf' : 'cineraria'].push({
          x,
          y: y - 0.012,
          z,
          size,
          height: size * (0.74 + 0.5 * r() ** 1.5 + 0.14 * mass),
          turn: 6.3 * r(),
          tilt: new T.Vector3(
            -uz * lean + 0.24 * (r() - 0.5),
            1,
            ux * lean + 0.24 * (r() - 0.5),
          ).normalize(),
          colour: set[Math.floor(set.length * r())],
          shade: 0.1 * r(),
        })
      }
  })
  for (const [kind, lot] of Object.entries(lots)) grow(kind as Species, lot)
}
const whites = [0xebe8df, 0xe6e0d6, 0xe8d8dc, 0xd8cfe0]
const violets = [0x3b3568, 0x51467e, 0x5c3f70, 0x8f82ae]
const crimsons = [0x6c2a44, 0x8c4a64, 0x642f56, 0xc08fa4]
// The same in flowerpots, one to a pot: mostly white, crowded together.
export function pottedCinerarias(pots: readonly { x: number; y: number; z: number; size: number }[]) {
  const r = dice(pots[0].x + pots.length, pots[0].z)
  grow(
    'cineraria',
    pots.map(({ x, y, z, size }) => {
      const set = r() < 0.8 ? whites : r() < 0.5 ? violets : crimsons
      return {
        x,
        y: y - 0.01,
        z,
        size,
        height: size * (0.9 + 0.2 * r()),
        turn: 6.3 * r(),
        tilt: new T.Vector3(0.2 * (r() - 0.5), 1, 0.2 * (r() - 0.5)).normalize(),
        colour: set[Math.floor(set.length * r())],
      }
    }),
  )
}

// Petunias that fill a wide tub from edge to edge and stand up out of it, with
// a few shoots over the rim. By September they are mostly leaves. A45591S has the
// flowers, A46194S the leaves.
export function petuniaTub(x: number, z: number, radius: number, y: number, colours: number[]) {
  const r = dice(4 * x + z, y + radius)
  const flowers: Seedling[] = [],
    leaves: Seedling[] = []
  const n = Math.round(82 * radius * radius),
    crest = 6.3 * r()
  for (let i = 0; i < n; i++) {
    const t = Math.sqrt((i + 0.5) / n),
      a = 2.39996 * i + 0.5 * (r() - 0.5)
    const lean = 0.1 + 0.55 * t ** 4 * (r() < 0.2 ? 2.4 : 1)
    const patch = 0.5 + 0.5 * Math.sin(2 * a + crest + 2 * t)
    const size = 0.95 + 0.25 * r()
    ;(r() < 0.02 + 0.09 * patch ? flowers : leaves).push({
      x: x + t * radius * Math.cos(a),
      y: y - 0.01,
      z: z + t * radius * Math.sin(a),
      size,
      height: size * (1.02 + 0.22 * r() + 0.14 * Math.sin(3 * a + crest) - 0.12 * t * t),
      turn: 6.3 * r(),
      tilt: new T.Vector3(
        lean * Math.cos(a) + 0.25 * (r() - 0.5),
        1,
        lean * Math.sin(a) + 0.25 * (r() - 0.5),
      ).normalize(),
      colour: colours[Math.floor(colours.length * r())],
    })
  }
  grow('petunia', flowers)
  grow('petuniaLate', leaves)
}

// Petunias heaped in a pot with nasturtium leaves trailing over its lip.
// `radius` is that of the soil and `rim` the top of the lip. No leaves hang in
// the direction `bare`, in radians from x toward z. A45514.
export function petuniaPot(
  x: number,
  z: number,
  radius: number,
  {
    y,
    rim,
    colours = [0xc0b5ca, 0xd4cad8, 0xa394b2, 0xe4dde4],
    trail = true,
    bare,
    soil = radius,
    lush = radius / 0.3,
  }: {
    y: number
    rim: number
    colours?: number[]
    trail?: boolean
    bare?: number
    soil?: number
    lush?: number
  },
) {
  const r = dice(x + y, z)
  const ring = (n: number, out: number, tilt: number, size: number, from = y): Seedling[] =>
    Array.from({ length: n }, (_, i) => {
      const a = (6.283 * (i + 0.7 * r())) / n + 3 * out
      const s = size * (0.85 + 0.3 * r())
      return {
        x: x + out * radius * Math.cos(a),
        y: from - 0.01,
        z: z + out * radius * Math.sin(a),
        size: s,
        height: s * (0.9 + 0.35 * r()),
        turn: 6.3 * r(),
        tilt: new T.Vector3(tilt * Math.cos(a), 1, tilt * Math.sin(a)).normalize(),
        colour: colours[Math.floor(colours.length * r())],
      }
    })
  const k = lush
  // Potting soil, heaped a little and sunk at the clay.
  const mouth = Array.from({ length: 20 }, (_, i): Corner => [
    soil * Math.cos(0.314 * i),
    soil * Math.sin(0.314 * i),
  ])
  earth(mouth, y, x, z, (x, z) => 0.03 - 0.4 * Math.hypot(x, z) ** 2 + 0.03 * (lump(x, z) - 0.5))
  grow('crumbs', ring(6, 0.6, 0, 0.7, y + 0.02))
  grow('petunia', [
    ...ring(1, 0, 0, 0.88 + 0.22 * k),
    ...ring(Math.round(3 + 3 * k), 0.5, 0.16, 0.66 + 0.18 * k),
  ])
  if (!trail) return
  // Nasturtium roots all through the pot and spills over the lip. On the side of
  // `bare` its shoots stay short, so that the clay shows below them.
  const n = Math.round(11 * k + 2)
  grow(
    'potTrail',
    Array.from({ length: n }, (_, i) => {
      const a = 2.39996 * i + 0.5 * r(),
        out = i % 3 ? 0.82 + 0.12 * r() : 0.4 + 0.25 * r()
      const short = bare !== undefined && i % 3 > 0 && Math.cos(a - bare) > 0.6 ? 0.68 : 1
      return {
        x: x + out * radius * Math.cos(a),
        y: rim - (i % 3 ? 0.03 : 0.05),
        z: z + out * radius * Math.sin(a),
        size: short * (0.74 + 0.28 * r()),
        height: 0.7 + 0.42 * r(),
        turn: Math.atan2(Math.cos(a), Math.sin(a)) + 0.5 * (r() - 0.5),
      }
    }),
  )
}

// Climbing roses on a square pier with sides `wide` and `deep`: thick on two
// faces, thin on the others. A45514, on the pergola.
export function rosePier(
  x: number,
  y: number,
  z: number,
  wide: number,
  deep: number,
  seed: number,
  tall = 1,
  // A face that nothing grows on: 0 is +z, then +x, -z and -x.
  bare = -1,
) {
  const r = dice(seed, z)
  const first = Math.floor(4 * r())
  for (let i = 0; i < 4; i++) {
    const full = (i + first) % 4
    if (full === 3 || i === bare) continue
    const turn = 90 * i
    const off = (i % 2 ? wide : deep) / 2
    group(x, 0, z, turn, () =>
      grow('pillarRose', [
        {
          x: 0.05 * (r() - 0.5),
          y,
          z: off - 0.02,
          size: 0.9 + 0.1 * r(),
          height: tall * [1, 0.86, 0.62][full],
          colour: [0xf0e6da, 0xe5b9b4][seed % 2],
        },
      ]),
    )
  }
}

// Where a climbing rose has grown into a mass on its pier. `toward` is the side in
// degrees from +x to +z, `half` how far it reaches round, both ways.
export type RoseMass = {
  toward: number
  half: number
  from: number
  to: number
  thick: number
  thin?: number
}
// The leaves of such roses round a square pier. They bulge most in the middle of a
// mass, and thin out to single shoots at its edges.
export function roseLeaves(x: number, z: number, side: number, masses: RoseMass[], seed: number) {
  const r = dice(seed, x + 2 * z)
  const plants: Seedling[] = []
  for (const { toward, half, from, to, thick, thin = 0 } of masses) {
    const n = Math.round(((half / 57.3) * 2 * side * 1.25 * (to - from)) / 0.024)
    for (let i = 0; i < n; i++) {
      const s = 2 * r() - 1,
        t = r()
      const a = (toward + half * s) / 57.3
      const y = from + (to - from) * t
      const core = (1 - s * s) * Math.min(1, 5 * t, 3.2 * (1 - t))
      // Bunches, with the pier between them.
      const bunch = drift(3.1 * y + 4 * s + seed, 2.3 * a + 1.7 * seed)
      if (core < 0.75 * r() ** 2 || bunch < -0.2 + thin + 0.45 * r()) continue
      const [c, d] = [Math.cos(a), Math.sin(a)]
      const wall = side / 2 / Math.max(Math.abs(c), Math.abs(d))
      const out = wall + thick * core * (0.35 + 0.65 * r()) * (1 + 0.4 * bunch)
      const lift = 0.5 * (r() - 0.35)
      const tilt = new T.Vector3(c + 0.9 * (r() - 0.5), lift, d + 0.9 * (r() - 0.5)).normalize()
      plants.push({
        x: x + c * out - 0.13 * tilt.x,
        y,
        z: z + d * out - 0.13 * tilt.z,
        size: 0.95 + 0.3 * r(),
        height: 0.85 + 0.4 * r(),
        turn: 6.3 * r(),
        tilt,
        shade: 0.35 * (1 - core) * r(),
      })
    }
  }
  grow('roseSprig', plants)
}

const apricot = [0xd98a52, 0xe0a374, 0xcf7348, 0xe7bd92, 0xdc9a86, 0xeddcc0, 0xd6845f]
// A bed before La Maîtrise: a chest-high bank of orange, apricot and cream
// flowers, grown together by midsummer, with dark clipped cones on the side
// away from the path. A47206S. Bush dahlias are the likeliest plant; the heads
// in the plate are too small to name for certain. `path` is the side the path
// lies on, +1 or -1 along z, where a strip of grass stays free for the chairs.
export function maitriseBank(
  { x, z, w, d }: { x: number; z: number; w: number; d: number },
  path: number,
) {
  const r = dice(x, z)
  const flowers: Seedling[] = []
  const near = 1.05,
    deep = d - near - 0.3,
    middle = z + (path * (0.3 - near)) / 2
  const along = Math.round(w / 0.5),
    across = Math.round(deep / 0.47)
  const cones = [-0.36, -0.1, 0.15, 0.37].map((t): [number, number] => [
    x + t * w,
    z - path * (d / 2 - 0.75),
  ])
  for (let i = 0; i < along; i++)
    for (let j = 0; j < across; j++) {
      const u = (2 * (i + 0.15 + 0.7 * r())) / along - 1,
        v = (2 * (j + 0.15 + 0.7 * r())) / across - 1
      // Round ends, and an edge that wanders.
      const edge = (Math.abs(u) ** 6 + Math.abs(v) ** 6) ** (1 / 6)
      if (edge > 0.95 + 0.05 * drift(3 * u * w, v)) continue
      const px = x + (u * (w - 0.6)) / 2,
        pz = middle + (v * deep) / 2
      if (cones.some(([a, b]) => Math.hypot(px - a, pz - b) < 0.42)) continue
      const lean = 0.34 * edge ** 6
      flowers.push({
        x: px,
        y: 0.02,
        z: pz,
        size: 0.95 + 0.2 * r(),
        height: (0.98 - 0.24 * edge ** 5 + 0.1 * drift(px, pz)) * (0.9 + 0.2 * r()),
        turn: 6.3 * r(),
        tilt: new T.Vector3(lean * u + 0.24 * (r() - 0.5), 1, lean * v + 0.24 * (r() - 0.5)).normalize(),
        colour:
          apricot[
            Math.floor((0.5 + 0.5 * drift(1.7 * px, 1.7 * pz)) * 2.99) +
              Math.floor(5 * r()) * (r() < 0.6 ? 1 : 0)
          ] ?? apricot[3],
      })
    }
  grow('bushDahlia', flowers)
  for (const [a, b] of cones) clippedCone(a, b, 0.4, 1.72)
}
// A dwarf yew or box clipped to a blunt cone, small leaves over a dark heart.
function clippedCone(x: number, z: number, radius: number, high: number) {
  const r = dice(x, z)
  const n = Math.round(radius * high * 270)
  const wide = (t: number) => radius * (1 - 0.72 * t)
  relief(
    'clipped-heart',
    () => new T.CylinderGeometry(0.28, 1, 1, 12).translate(0, 0.5, 0),
    x,
    0,
    z,
    0.74 * radius,
    0.95 * high,
    0.74 * radius,
    0x10150a,
  )
  grow(
    'edging',
    Array.from({ length: n }, (_, i) => {
      const t = (1.02 * (1 - Math.sqrt(1 - (0.86 * (i + 0.5)) / n))) / (1 - Math.sqrt(0.14))
      const a = i * 2.39996 + 0.3 * r()
      return {
        x: x + 0.76 * wide(t) * Math.cos(a),
        y: 0.03 + t * (high - 0.1),
        z: z + 0.76 * wide(t) * Math.sin(a),
        size: 0.48 + 0.12 * r(),
        height: 0.4 + 0.14 * r(),
        turn: 6.3 * r(),
        tilt: new T.Vector3(Math.cos(a), 0.35 + 2.2 * t ** 4, Math.sin(a)).normalize(),
        shade: 0.25,
      }
    }),
  )
}

// A loose drift of one kind on a rounded plot, highest in the middle, with its
// outer plants leaning out. `power` squares the plot: 2 is an oval.
export function heap(
  kind: Species,
  x: number,
  z: number,
  w: number,
  d: number,
  {
    y = 0.03,
    tall = 1,
    size = tall,
    step = 0.3,
    colours = [0xffffff],
    power = 6,
    dome = 0.3,
    lean = 0.45,
    wave = 0.12,
    shade = 0,
  }: {
    y?: number
    tall?: number
    size?: number
    step?: number
    colours?: readonly number[]
    power?: number
    dome?: number
    lean?: number
    wave?: number
    shade?: number
  } = {},
) {
  const r = dice(x + y, z)
  const plants: Seedling[] = []
  const along = Math.max(1, Math.round(w / step)),
    across = Math.max(1, Math.round(d / step))
  for (let i = 0; i < along; i++)
    for (let j = 0; j < across; j++) {
      const u = (2 * (i + 0.1 + 0.8 * r())) / along - 1,
        v = (2 * (j + 0.1 + 0.8 * r())) / across - 1
      const edge = (Math.abs(u) ** power + Math.abs(v) ** power) ** (1 / power)
      if (edge > 1) continue
      const px = x + (u * w) / 2,
        pz = z + (v * d) / 2
      const out = lean * edge ** 4
      plants.push({
        x: px,
        y,
        z: pz,
        size: size * (0.88 + 0.24 * r()),
        height: tall * (1 - dome * edge ** 3 + wave * drift(2 * px, 2 * pz)) * (0.88 + 0.24 * r()),
        turn: 6.3 * r(),
        tilt: new T.Vector3(out * u + 0.25 * (r() - 0.5), 1, out * v + 0.25 * (r() - 0.5)).normalize(),
        colour: colours[Math.floor(colours.length * r())],
        shade,
      })
    }
  grow(kind, plants)
}

// Virginia creeper on a wall that faces +z: strands that climb side by side,
// cross, and stop at different heights. The foot is wider than the top. `bare`
// is a stretch, as shares of the height, where few leaves are left.
export function woodbineWall(
  x: number,
  y: number,
  z: number,
  wide: number,
  tall: number,
  seed: number,
  { bare = [2, 2] as readonly [number, number], full = 1 } = {},
) {
  const r = dice(seed, x + y)
  const vine: Seedling[] = [],
    tips: Seedling[] = []
  const strands = Math.max(1, Math.round((full * wide) / 0.14))
  for (let k = 0; k < strands; k++) {
    const u = strands < 2 ? 0 : (k + 0.5) / strands - 0.5
    const top = tall * (k === strands >> 1 ? 1 : 0.42 + 0.56 * r())
    const phase = 6.3 * r()
    const line = (h: number) =>
      x +
      u * wide * (1.75 - (1.2 * h) / tall) +
      0.05 * Math.sin(1.9 * h + phase) +
      0.02 * Math.sin(5 * h + 2 * phase)
    for (let h = 0.02 + 0.2 * r(); h < top - 0.4; h += 0.33 + 0.1 * r()) {
      const t = h / tall
      if (t > bare[0] && t < bare[1] && r() < 0.75) {
        tips.push({ x: line(h), y: y + h, z, size: 0.75, height: 0.9, turn: 0.2 * (r() - 0.5) })
        continue
      }
      const size = 1.02 - 0.42 * t + 0.16 * (r() - 0.5)
      const lean = line(h + 0.3) - line(h)
      vine.push({
        x: line(h),
        y: y + h,
        z: z + 0.012 * r(),
        size: size * (0.85 + 0.25 * r()),
        height: Math.max(0.78, size),
        turn: 0.2 * (r() - 0.5),
        tilt: new T.Vector3(3 * lean + 0.15 * (r() - 0.5), 1, 0.03 * r()).normalize(),
      })
    }
    tips.push({
      x: line(top - 0.4),
      y: y + top - 0.42,
      z,
      size: 0.95,
      height: 0.95,
      turn: 0.2 * (r() - 0.5),
      tilt: new T.Vector3(0.5 * (r() - 0.5), 1, 0).normalize(),
    })
  }
  grow('woodbine', vine)
  grow('woodbineTip', tips)
}

// An evergreen kept roughly square with shears some weeks ago: flat sides, soft
// corners, new shoots that stand out of the cut, and shade inside.
export function clippedBlock(
  x: number,
  z: number,
  wide: number,
  deep: number,
  tall: number,
  seed: number,
) {
  const r = dice(seed, x)
  const plants: Seedling[] = []
  const put = (u: number, h: number, v: number, out: T.Vector3, shade: number) => {
    const long = 0.3 * (0.92 + 0.22 * r())
    const root = new T.Vector3(x + u, h, z + v).addScaledVector(out, -long)
    plants.push({
      x: root.x,
      y: Math.max(0.02, root.y),
      z: root.z,
      size: 0.98 + 0.12 * r(),
      height: long / 0.29,
      turn: 6.3 * r(),
      tilt: out
        .clone()
        .add(new T.Vector3(0.3 * (r() - 0.5), 0.2 * (r() - 0.5), 0.3 * (r() - 0.5)))
        .normalize(),
      shade,
    })
  }
  const step = 0.15
  const cells = (l: number) => Math.max(2, Math.round(l / step))
  for (let i = 0; i < cells(wide); i++)
    for (let j = 0; j < cells(deep); j++) {
      const u = ((i + 0.2 + 0.6 * r()) / cells(wide) - 0.5) * wide,
        v = ((j + 0.2 + 0.6 * r()) / cells(deep) - 0.5) * deep
      const edge = Math.max(Math.abs(u) / wide, Math.abs(v) / deep) * 2
      put(
        u,
        tall * (1 - 0.02 * edge ** 6) + 0.03 * r() ** 3,
        v,
        new T.Vector3(0.2 * (u / wide), 1, 0.2 * (v / deep)).normalize(),
        0,
      )
    }
  const round = 2 * (cells(wide) + cells(deep))
  for (let h = 0.2; h < tall - 0.05; h += 0.15)
    for (let i = 0; i < round; i++) {
      const a = ((i + 0.7 * r()) / round) * 2 * Math.PI
      const c = Math.cos(a),
        s = Math.sin(a)
      // Round the plan of a square with soft corners.
      const m = (Math.abs(c) ** 11 + Math.abs(s) ** 11) ** (-1 / 11)
      const swell = 0.97 + 0.04 * r()
      put(
        (c * m * swell * wide) / 2,
        h + 0.06 * r(),
        (s * m * swell * deep) / 2,
        new T.Vector3(c * m, 0.75, s * m).normalize(),
        0.35 * (1 - h / tall),
      )
    }
  grow('spindle', plants)
}

// Long grass left along the rim of a lawn, where the mower does not reach: tufts
// of every size with gaps between them, that lean out over the path. `line` runs
// with the plot on its right.
export function shaggyRim(line: readonly Corner[], y: number) {
  const r = dice(line[0][0], line[0][1])
  const sod: Seedling[] = []
  for (let i = 1; i < line.length; i++) {
    const [[x0, z0], [x1, z1]] = [line[i - 1], line[i]]
    const long = Math.hypot(x1 - x0, z1 - z0)
    const nx = -(z1 - z0) / long,
      nz = (x1 - x0) / long
    const n = Math.max(3, Math.round(long / 0.026))
    for (let k = 0; k < n; k++) {
      const t = (k + r()) / n
      const px = x0 + (x1 - x0) * t,
        pz = z0 + (z1 - z0) * t
      // How far in from the rim, and how well it grows there.
      const back = -0.05 + 0.3 * r() ** 1.3
      const lush = 0.5 + 0.5 * drift(3.1 * px + 1.7 * pz, 2.7 * pz - px)
      if (r() > 0.35 + 0.65 * lush) continue
      const lean = (0.75 * r() - 0.05) * (1 - 2 * Math.max(0, back))
      sod.push({
        x: px + back * nx,
        y: y - 0.012 - (back < 0 ? 0.03 : 0),
        z: pz + back * nz,
        size: 0.75 + 0.5 * r(),
        height: (0.55 + 0.75 * lush) * (0.7 + 0.6 * r()),
        turn: 6.3 * r(),
        tilt: new T.Vector3(
          -lean * nx + 0.3 * (r() - 0.5),
          1,
          -lean * nz + 0.3 * (r() - 0.5),
        ).normalize(),
      })
    }
  }
  grow('fringe', sod)
}

// The garden of the birds, as A45409S and A45410S show it in June: every plant still stands by
// itself on dark earth, in loose rows, so that the pale kerbs draw the pattern.
//
// One square, `half` wide to each side of a cage: low purple leaves along the kerb, then a ragged
// ring of white daisies on thin stalks, whose flat heads reach just under the floor of the cage.
export function cageSquare(x: number, z: number, half: number, y = 0.08) {
  const r = dice(x, 3)
  const purple: Seedling[] = [],
    daisies: Seedling[] = []
  const step = 0.165,
    n = Math.floor(half / step)
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      const [u, v] = [step * i + 0.06 * (r() - 0.5), step * j + 0.06 * (r() - 0.5)]
      const q = Math.max(Math.abs(u), Math.abs(v)) / half
      if (q < 0.55 + 0.12 * r() || r() < 0.1) continue
      purple.push({
        x: x + u,
        y,
        z: z + v,
        turn: 6.3 * r(),
        size: 0.36 + 0.12 * r(),
        height: 0.3 + 0.16 * r(),
        shade: 0.15 * r(),
      })
    }
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * 2 * Math.PI + 0.1 * r()
    // Bunched here and thin there.
    const q = (0.6 + 0.2 * r()) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.8
    if (Math.sin(5 * a + 2 * x) + 1.4 * r() < -0.25) continue
    daisies.push({
      x: x + q * Math.cos(a),
      y,
      z: z + q * Math.sin(a),
      size: 0.85 + 0.25 * r(),
      height: 0.85 + 0.16 * r(),
      turn: 6.3 * r(),
    })
  }
  grow('plumleaf', purple)
  grow('marguerite', daisies)
}
// What one field between two cages holds, by its share of the way from west to east.
export type CageField = 'russet' | 'gold' | 'end'
// `parts` are the rectangles of the field: before the squares, and in the gap between them, where
// everything grows tallest.
export function cageField(
  kind: CageField,
  from: number,
  to: number,
  parts: readonly (readonly [x0: number, x1: number, z0: number, z1: number, gap: boolean])[],
  y = 0.08,
) {
  const r = dice(from, parts[0][2])
  const plants: Partial<Record<Species, Seedling[]>> = {}
  const set = (species: Species, x: number, z: number, size: number, height: number, colour?: number) =>
    (plants[species] ??= []).push({
      x,
      y,
      z,
      size: size * (0.8 + 0.4 * r()),
      height: height * (0.8 + 0.4 * r()),
      shade: 0.12 * r(),
      turn: 6.3 * r(),
      tilt: new T.Vector3(0.24 * (r() - 0.5), 1, 0.24 * (r() - 0.5)).normalize(),
      ...(colour === undefined ? {} : { colour }),
    })
  const pick = (list: readonly number[]) => list[Math.floor(list.length * r())]
  for (const [x0, x1, z0, z1, gap] of parts) {
    const step = gap ? 0.2 : 0.155
    const [m, n] = [Math.max(1, Math.round((x1 - x0) / step)), Math.max(1, Math.round((z1 - z0) / step))]
    for (let i = 0; i < m; i++)
      for (let j = 0; j < n; j++) {
        const x = x0 + ((i + 0.5 + 0.45 * (r() - 0.5) + (j % 2 ? 0.2 : -0.2)) / m) * (x1 - x0),
          z = z0 + ((j + 0.5 + 0.4 * (r() - 0.5)) / n) * (z1 - z0),
          t = (x - from) / (to - from) + 0.08 * (r() - 0.5)
        if (r() < 0.05) continue
        if (kind === 'end') {
          if (gap) set('goldleaf', x, z, 0.7, 0.95)
          else set('bloodleaf', x, z, 0.4, 0.4)
        } else if (kind === 'russet') {
          if (t < 0.27) set('begonia', x, z, 0.72, 0.48, pick([0xf3ecd2, 0xeae3c4, 0xf6f2e2]))
          else {
            // Bronze and olive between the red.
            const t = r()
            if (t < 0.24) set('copperleaf', x, z, gap ? 0.7 : 0.62, gap ? 0.8 : 0.6)
            else if (t < 0.34) set('sprig', x, z, 0.4, gap ? 0.42 : 0.28)
            else set('foxleaf', x, z, gap ? 0.4 : 0.44, gap ? 0.85 : 0.56)
          }
        } else if (t < 0.42 || (gap && t < 0.5)) {
          if (r() < 0.34) set('marigold', x, z, 0.45, 0.48, pick([0xe6c25e, 0xe9d07a, 0xdba85a]))
          else set('sprig', x, z, 0.42, 0.3)
        } else set('bloodleaf', x, z, 0.46, gap ? 0.72 : 0.46)
      }
  }
  for (const [species, list] of Object.entries(plants)) grow(species as Species, list)
}

// A round bush clothed in palm-sized leaves to the ground. Plate L of the report's volume on gardens.
export function shieldBush(x: number, z: number, y: number, wide: number, tall: number, seed: number) {
  const r = dice(seed, x + z)
  const plants: Seedling[] = []
  // A ball that has grown a little out of shape and draws in towards its foot.
  const n = Math.round(95 * (wide * wide + wide * tall))
  for (let i = 0; i < n; i++) {
    const h = -0.8 + (1.8 * (i + r())) / n,
      a = i * 2.39996 + 0.5 * r()
    const ring = Math.sqrt(Math.max(0, 1 - h * h))
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const lump = 1 + 0.1 * drift(2.5 * (x + c) + 2 * h, 2.5 * (z + s) + seed)
    const out = new T.Vector3(c * ring, 0.95 * h + 0.18, s * ring).normalize()
    const long = 0.19 * (0.85 + 0.3 * r())
    const skin = 0.5 * lump
    plants.push({
      x: x + c * ring * wide * skin - out.x * 0.75 * long,
      y: Math.max(y, y + tall * (0.445 + 0.555 * h) - out.y * 0.75 * long),
      z: z + s * ring * wide * skin - out.z * 0.75 * long,
      size: 1 + 0.3 * r(),
      height: long / 0.2,
      turn: 6.3 * r(),
      tilt: out.add(new T.Vector3(0.45 * (r() - 0.5), 0.2 * r(), 0.45 * (r() - 0.5))).normalize(),
      shade: 0.25 * Math.max(0, -h) + 0.1 * r(),
    })
  }
  grow('shieldShoot', plants)
}

// A dark bed that swells to the middle, with a loose edging of silver-edged pelargoniums, as they
// were planted by the thousand. The dark leaves carry a few small flowers. Plate L.
export function darkBed(outline: readonly Corner[], y: number, high = 0.34, seed = 1) {
  const xs = outline.map((p) => p[0]),
    zs = outline.map((p) => p[1])
  const r = dice(seed, xs[0] + zs[0])
  const lots: Partial<Record<Species, Seedling[]>> = {}
  const step = 0.135
  for (let a = Math.min(...xs) - 0.05; a < Math.max(...xs) + 0.05; a += step)
    for (let b = Math.min(...zs) - 0.05; b < Math.max(...zs) + 0.05; b += step) {
      const x = a + step * r(),
        z = b + step * r()
      const deep = inside(outline, x, z)
      if (deep < 0.02) continue
      const wave = 1 + 0.16 * drift(3 * x, 3 * z)
      const edge = deep < 0.2 + 0.03 * drift(5 * x, 5 * z)
      const rise = high * (0.72 + 0.28 * Math.min(1, (deep - 0.18) / 0.25)) * wave
      const pick = r()
      const kind: Species = edge
        ? pick < 0.55
          ? 'edgedLeaf'
          : 'silver'
        : pick < 0.06
          ? 'pelargonium'
          : pick < 0.55
            ? 'foliage'
            : 'plumleaf'
      ;(lots[kind] ??= []).push({
        x,
        y,
        z,
        size: edge ? 0.8 + 0.25 * r() : 0.92 + 0.28 * r(),
        height: edge
          ? (kind === 'silver' ? 1.1 : 0.32) * (0.85 + 0.4 * r())
          : (rise / 0.38) * (0.85 + 0.35 * r()),
        turn: 6.3 * r(),
        tilt: new T.Vector3(0.35 * (r() - 0.5), 1, 0.35 * (r() - 0.5)).normalize(),
        shade: edge ? 0 : 0.5 + 0.2 * r(),
        ...(kind === 'pelargonium' ? { colour: [0xf0dcd8, 0xe8c9c6][Math.floor(2 * r())] } : {}),
      })
    }
  for (const [kind, plants] of Object.entries(lots)) grow(kind as Species, plants)
}

// Clumps of white gladioli in a strip along x. `front` is the side that looks into the garden, 1 for
// +z. Between them stand their neighbours' leaves and some low green. Plate L.
export function gladiolusRow(
  [x0, x1]: readonly [number, number],
  z: number,
  deep: number,
  front: 1 | -1,
  seed: number,
  y = 0.02,
) {
  const r = dice(seed, x0 + z)
  const spikes: Seedling[] = [],
    green: Seedling[] = []
  const long = x1 - x0
  for (let u = 0.12; u < long - 0.08;) {
    const n = 2 + Math.floor(7 * r() ** 1.4),
      wide = 0.08 + 0.055 * n
    for (let i = 0; i < n; i++)
      spikes.push({
        x: x0 + Math.min(long - 0.05, u + wide * r()),
        y,
        z: z + deep * 0.62 * (r() - 0.5),
        size: 0.92 + 0.2 * r(),
        height: 0.7 + 0.45 * r(),
        turn: (front > 0 ? 0 : Math.PI) + 1.5 * (r() - 0.5),
        tilt: new T.Vector3(0.2 * (r() - 0.5), 1, 0.1 * front + 0.14 * (r() - 0.5)).normalize(),
        colour: [0xffffff, 0xfbf6ea, 0xf6e9e2][Math.floor(3 * r() ** 1.5)],
        shade: 0.12 * r(),
      })
    u += wide + 0.02 + 0.42 * r() ** 2.2
  }
  for (let i = 0; i < Math.round(long * 17); i++)
    green.push({
      x: x0 + 0.05 + (long - 0.1) * r(),
      y,
      // Most at the front, some at the back.
      z: z + deep * front * ((i % 3 ? 0.36 : -0.4) + 0.2 * (r() - 0.5)),
      size: 0.75 + 0.3 * r(),
      height: 0.6 + 0.4 * r(),
      turn: 6.3 * r(),
      tilt: new T.Vector3(0.4 * (r() - 0.5), 1, 0.3 * front * r()).normalize(),
      shade: 0.2 * r(),
    })
  grow('gladiolus', spikes)
  grow('foliage', green)
}

// An outline drawn in on all sides. It has to bulge outwards.
export function inset(line: readonly Corner[], by: number): Corner[] {
  const turned = Math.sign(
    line.reduce(
      (sum, [x, z], i) => sum + x * line[(i + 1) % line.length][1] - line[(i + 1) % line.length][0] * z,
      0,
    ),
  )
  const sides = line.map(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length]
    const l = Math.hypot(c - a, d - b)
    const n = [(-(d - b) / l) * turned, ((c - a) / l) * turned]
    return { n, d: n[0] * a + n[1] * b + by }
  })
  return sides.map((s, i) => {
    const p = sides[(i + sides.length - 1) % sides.length]
    const det = p.n[0] * s.n[1] - p.n[1] * s.n[0]
    return [(p.d * s.n[1] - s.d * p.n[1]) / det, (p.n[0] * s.d - s.n[0] * p.d) / det]
  })
}

// Roses planted out for a season: low bushes in wide, uneven rows over dug soil, inside `outline`
// and outside `middle`, and young standards where `tall` says. The bed behind the Porte d'honneur.
export function roseField(
  outline: readonly Corner[],
  middle: readonly Corner[],
  tall: readonly Corner[],
  y: number,
  seed: number,
) {
  const r = dice(seed, outline[0][0])
  const [xs, zs] = [outline.map((p) => p[0]), outline.map((p) => p[1])]
  const step = 0.4
  // Raked nearly flat, so that the lawn in the middle stands over it.
  earth(outline, y, 0, 0, (x, z) => 0.4 * dug(outline, x, z))
  const colours = [0xf3dfd8, 0xe7b7b4, 0xf6efe2, 0xdf9fa2]
  const low: Seedling[] = [],
    crumbs: Seedling[] = []
  for (let a = Math.min(...xs); a < Math.max(...xs); a += step)
    for (let b = Math.min(...zs); b < Math.max(...zs); b += step) {
      const x = a + step * (0.5 + 0.55 * (r() - 0.5)),
        z = b + step * (0.5 + 0.55 * (r() - 0.5))
      const [size, height, turn, tone, missing] = [r(), r(), r(), r(), r()]
      if (inside(outline, x, z) < 0.07 || inside(middle, x, z) > -0.14) continue
      for (let i = 0; i < 3; i++)
        crumbs.push({
          x: x + 0.4 * (r() - 0.5),
          y: y + 0.02,
          z: z + 0.4 * (r() - 0.5),
          size: 0.7 + 0.6 * r(),
          turn: 6.3 * r(),
        })
      if (missing < 0.05) continue
      // Where the soil is better a whole patch grows taller.
      const rich = 0.8 + 0.45 * drift(0.7 * x + seed, 0.7 * z)
      low.push({
        x,
        y,
        z,
        size: 0.95 + 0.35 * size,
        height: rich * (0.68 + 0.42 * height),
        turn: 6.3 * turn,
        // Each colour was planted in its own patch.
        colour:
          colours[
            Math.floor(
              3.99 *
                Math.min(1, Math.max(0, 0.5 + 0.6 * drift(0.5 * x, 0.5 * z + 7) + 0.3 * (tone - 0.5))),
            )
          ],
      })
    }
  grow('lowRose', low)
  grow('crumbs', crumbs)
  grow(
    'youngStandard',
    tall.map(([x, z]) => ({
      x: x + 0.12 * (r() - 0.5),
      y: y + 0.01,
      z: z + 0.16 * (r() - 0.5),
      size: 0.95 + 0.25 * r(),
      height: 0.9 + 0.22 * r(),
      turn: 6.3 * r(),
      tilt: new T.Vector3(0.1 * (r() - 0.5), 1, 0.1 * (r() - 0.5)).normalize(),
      colour: colours[Math.floor(4 * r())],
    })),
  )
}
