import * as T from 'three'
import { grow, type Seedling, type Species } from './bedding.ts'
import { cone, dice, lawn, looseHedge } from './gardens.ts'
import { box, group } from './kit.ts'

// Flower beds laid out from the photographs. The outlines of the avenue beds
// are read from the vertical air photograph of 24 May 1925, good to half a
// metre between neighbours. What grew in them is in A47957S and A45549S.

const petals = {
  // Brick, rose and dark red side by side.
  scarlet: [0xbc4630, 0x9c3429, 0xc9604a, 0xb9402c, 0xc25a52, 0xa83a2c],
  orange: [0xc65636, 0xbb4932, 0xd0663f],
  white: [0xeee9de, 0xe6dfd2, 0xf1ece4],
  gold: [0xdf9a2e, 0xe6ad3c, 0xd9832a, 0xe9bd58],
  rose: [0xc9667a, 0xd57f8c, 0xb95468],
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
) {
  const long = Math.hypot(x1 - x0, z1 - z0)
  const n = Math.max(2, Math.round(long / 0.21))
  grow(
    'edging',
    Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1)
      return {
        x: x0 + (x1 - x0) * t + 0.05 * (r() - 0.5),
        y,
        z: z0 + (z1 - z0) * t + 0.05 * (r() - 0.5),
        size: 0.98 + 0.2 * r(),
        height: 0.88 + 0.24 * r() - 2.4 * y,
        turn: 6.3 * r(),
        shade: 0.25 * r(),
      }
    }),
  )
}

// A border along a kerb at x = 0, planted towards -x, from z0 to z1: mown
// verge, a shaggy box edging, pelargoniums that fill the bed and lean over it,
// dahlias in places at the back and an uneven hedge. Standard roses rise out
// of it. `yews` are places along z with height and radius. `thick` hedges are
// leafy to the ground.
export function kerbBorder(
  z0: number,
  z1: number,
  { deep = 4.3, yews = [] as [z: number, h: number, radius: number][], thick = false } = {},
) {
  const verge = 0.95,
    front = -verge - 0.18,
    back = -deep + 0.45
  const middle = (z0 + z1) / 2,
    long = z1 - z0
  const r = dice(z0, z1)
  const ends = [z0 + 0.42, z1 - 0.42]
  lawn(front / 2, middle, -front, long, 0.035)
  box((front + back) / 2, -0.1, middle, front - back, 0.15, long - 1.25, 0x33291c)
  boxEdge([front, ends[0]], [front, ends[1]], 0, r)
  // The paths across are a step lower than the bed.
  for (const z of ends) boxEdge([front - 0.1, z], [back, z], -0.1, r)
  const plants = {
    pelargonium: [] as Seedling[],
    foliage: [] as Seedling[],
    dahlia: [] as Seedling[],
    pallid: [] as Seedling[],
    lobelia: [] as Seedling[],
  }
  const rows = Math.round((front - back - 0.5) / 0.31),
    columns = Math.round((long - 1.4) / 0.33)
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < columns; j++) {
      const x = front - 0.3 - ((i + 0.5 + 0.8 * (r() - 0.5)) / rows) * (front - back - 0.55),
        z = z0 + 0.7 + ((j + 0.5 + 0.8 * (r() - 0.5)) / columns) * (long - 1.4)
      if (yews.some(([y, , wide]) => Math.hypot(x + deep / 2 + 0.3, z - y) < wide + 0.1)) continue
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
      if (inward > 0.62 && here > 0.25 + 0.5 * r()) {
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
      const height = (0.95 + 0.42 * inward + 0.13 * here) * (0.88 + 0.26 * r())
      const pale = r() < 0.15 + 0.14 * here
      const set = pale ? petals.white : petals.scarlet
      const kind = r() < 0.26 ? 'foliage' : r() < 0.2 ? 'pallid' : 'pelargonium'
      plants[kind].push({ ...plant, size, height, colour: set[Math.floor(set.length * r())] })
      if (i < 2 && r() < 0.22)
        plants.lobelia.push({ ...plant, x: x + 0.13, size: 1.05, height: 1.2, colour: 0x5160b2 })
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
  const whips = Math.round((long - 0.7) / 0.25)
  if (thick) looseHedge(back - 0.16, z0 + 0.35, z1 - 0.35, 0.62, 1.02)
  else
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
  for (const [z, h, radius] of yews) cone(-deep / 2 - 0.3, z, radius, h, 0.03)
}

// Pale broad-leaved pelargoniums over blue lobelia, with few flowers: heads of
// orange red and white stand singly above the leaves. A45549S.
export function paleBed([x0, x1]: [number, number], [z0, z1]: [number, number]) {
  const r = dice(x0 + x1, z0)
  const leafy: Seedling[] = [],
    heads: Seedling[] = [],
    blue: Seedling[] = []
  const nx = Math.round((x1 - x0) / 0.33),
    nz = Math.round((z1 - z0) / 0.35)
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const at = () => 0.85 * (r() - 0.5)
      const x = x0 + ((i + 0.5 + at()) / nx) * (x1 - x0),
        z = z0 + ((j + 0.5 + at()) / nz) * (z1 - z0)
      const here = drift(x, z)
      const size = 0.92 + 0.26 * r()
      const plant = {
        x,
        y: 0.04,
        z,
        size,
        height: size * (0.9 + 0.25 * r() + 0.08 * here),
        turn: 6.3 * r(),
        tilt: new T.Vector3(0.3 * (r() - 0.5), 1, 0.3 * (r() - 0.5)).normalize(),
      }
      // Lobelia has closed over the soil wherever the leaves leave a gap.
      if (r() < 0.5 - 0.2 * here)
        blue.push({
          x: x + 0.17,
          y: 0.04,
          z: z + 0.17 * at(),
          size: 1.15,
          height: 1.35 + 0.35 * r(),
          turn: 6 * r(),
          colour: r() < 0.7 ? 0x6570bb : 0x8089cc,
        })
      // More of them towards the hedge.
      const flowering = r() < 0.7 - 0.5 * ((i + 0.5) / nx)
      const set = r() < 0.32 ? petals.white : petals.orange
      ;(flowering ? heads : leafy).push({ ...plant, colour: set[Math.floor(set.length * r())] })
    }
  grow('pallid', leafy)
  grow('carpet', heads)
  grow('lobelia', blue)
}

// Each side of the avenue from the Mulhouse house to the wine towers, from
// the kerb outwards. The two beds at the north end of the west side belong to
// Vacherot's garden. The gap on the west side lies before Lyon's door, at
// z 388 to 396.5, in the air photograph of May. A47957S agrees since its camera
// was solved together with Lyon, the wine tower and three other plates.
const avenue = {
  west: [
    [355.8, 362.4],
    [363.4, 388.2],
    [396.5, 417.3],
    [423.8, 440.8],
  ],
  east: [
    [319.3, 333],
    [337, 351],
    [354, 361.7],
    [365.8, 386.8],
    [397.5, 417.3],
    [423.4, 430.3],
    [433, 440.7],
  ],
} as const
const tallYews = [
  [358.2, 3.9, 0.5],
  [371.6, 3.5, 0.58],
  // South of Lyon's door and beyond it, from A45503S.
  [415.4, 3.6, 0.55],
  [428.8, 3.8, 0.55],
  [438.8, 4, 0.6],
]
export function avenueBeds(kerbs: { west: number; east: number }) {
  for (const [side, beds] of Object.entries(avenue))
    for (const [z0, z1] of beds) {
      const long = z1 - z0
      if (side === 'west') {
        // A tall narrow yew stands alone in each of the first two beds before
        // a thick hedge. A47222 and A45522S.
        const yews = tallYews
          .filter(([z]) => z > z0 && z < z1)
          .map(([z, h, wide]): [number, number, number] => [z - z0, h, wide])
        group(kerbs.west, 0.1, z0, 0, () => kerbBorder(0, long, { yews, thick: z0 < 388 }))
      } else {
        const yews =
          z1 < 365
            ? [1.2, long - 1.2].map((z): [number, number, number] => [z, 2.9 + 0.12 * Math.sin(z), 0.44])
            : []
        group(kerbs.east, 0.1, z1, 180, () => kerbBorder(0, long, { yews }))
      }
    }
}

type Corner = readonly [x: number, z: number]
// How far a point lies inside an outline. Negative outside.
function inside(outline: readonly Corner[], x: number, z: number) {
  let near = Infinity,
    odd = false
  outline.forEach(([ax, az], i) => {
    const [bx, bz] = outline[(i + 1) % outline.length]
    const dx = bx - ax,
      dz = bz - az
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    near = Math.min(near, Math.hypot(ax + dx * t - x, az + dz * t - z))
    if (az > z !== bz > z && x < ax + (dx * (z - az)) / dz) odd = !odd
  })
  return odd ? near : -near
}

// A carpet bed in a lawn: a dark red heart, knee high, in a close band of
// yellow-green. `outline` is the edge of the lawn. A47172 and A47173.
export function heartBed(outline: readonly Corner[], { grass = 0.42, band = 0.42, y = 0 } = {}) {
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
        const depth = inside(outline, px, pz) + 0.04 * (r() - 0.5)
        if (depth > from && depth < to) lot.push(plant(px, pz, depth))
      }
    return lot
  }
  const lean = () => new T.Vector3(0.24 * (r() - 0.5), 1, 0.24 * (r() - 0.5)).normalize()
  grow(
    'feather',
    fill(0.165, grass, grass + band, (x, z) => {
      const size = 1 + 0.25 * r()
      return { x, y, z, size, height: size * (0.85 + 0.35 * r()), turn: 6.3 * r(), tilt: lean() }
    }),
  )
  grow(
    'bloodleaf',
    fill(0.2, grass + band + 0.04, Infinity, (x, z, depth) => {
      const size = 0.95 + 0.25 * r()
      // Heaped towards the middle.
      const height = (0.95 + 0.3 * Math.min(1, 1.6 * (depth - grass - band))) * (0.85 + 0.3 * r())
      return { x, y, z, size, height, turn: 6.3 * r(), tilt: lean() }
    }),
  )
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
