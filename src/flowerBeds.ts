import * as T from 'three'
import { grow, type Seedling, type Species } from './bedding.ts'
import { cone, dice, hedge, lawn } from './gardens.ts'
import { box, group } from './kit.ts'

// Flower beds laid out from the photographs. The outlines of the avenue beds
// are read from the vertical air photograph of 24 May 1925, good to half a
// metre between neighbours. What grew in them is in A47957S and A45549S.

const petals = {
  scarlet: [0xb5301f, 0xa92a1c, 0xc23c26, 0xb8351f],
  orange: [0xc2492a, 0xb9402a, 0xcb5733],
  white: [0xeee9de, 0xe6dfd2, 0xf1ece4],
  gold: [0xdf9a2e, 0xe6ad3c, 0xd9832a, 0xe9bd58],
  rose: [0xc9667a, 0xd57f8c, 0xb95468],
}
// Slow drifts from -1 to 1, so that plants of a kind gather.
const drift = (x: number, z: number) =>
  0.6 * Math.sin(0.83 * x + 1.31 * z) + 0.4 * Math.sin(2.1 * x - 0.77 * z + 1.7)

// A border along a kerb at x = 0, planted towards -x, from z0 to z1: mown
// verge, a shaggy box edging, pelargoniums that fill the bed and lean over it,
// dahlias in places at the back and an uneven hedge. Standard roses rise out
// of it. `yews` are places along z.
export function kerbBorder(z0: number, z1: number, { deep = 4.3, yews = [] as number[] } = {}) {
  const verge = 0.95,
    front = -verge - 0.18,
    back = -deep + 0.45
  const middle = (z0 + z1) / 2,
    long = z1 - z0
  const r = dice(z0, z1)
  const ends = [z0 + 0.42, z1 - 0.42]
  lawn(front / 2, middle, -front, long, 0.035)
  box((front + back) / 2, -0.1, middle, front - back + 0.2, 0.15, long - 0.6, 0x33291c)
  hedge(front, middle, 0.34, long - 0.7, 0.33, 0.02)
  for (const z of ends) hedge((front + back) / 2, z, front - back - 0.3, 0.32, 0.31, 0.02)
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
      if (yews.some((y) => Math.hypot(x + deep / 2 + 0.3, z - y) < 0.6)) continue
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
        plants.dahlia.push({ ...plant, size, height: size * (1.05 + 0.3 * r()), colour: petals.gold[Math.floor(4 * r())] })
        continue
      }
      const size = 0.98 + 0.26 * r()
      // Taller towards the hedge, in swells.
      const height = (0.95 + 0.42 * inward + 0.13 * here) * (0.88 + 0.26 * r())
      const pale = r() < 0.13 + 0.1 * here
      const set = pale ? petals.white : petals.scarlet
      const kind = r() < 0.2 ? 'foliage' : r() < 0.12 ? 'pallid' : 'pelargonium'
      plants[kind].push({ ...plant, size, height, colour: set[Math.floor(set.length * r())] })
      if (i < 2 && r() < 0.22)
        plants.lobelia.push({ ...plant, x: x + 0.13, size: 1.05, height: 1.2, colour: 0x3a49a4 })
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
  for (const z of yews) cone(-deep / 2 - 0.3, z, 0.56, 2.7, 0.03)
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
        blue.push({ x: x + 0.17, y: 0.04, z: z + 0.17 * at(), size: 1.15, height: 1.35 + 0.35 * r(), turn: 6 * r(), colour: r() < 0.7 ? 0x3543a0 : 0x4c5ab8 })
      const flowering = r() < 0.36
      const set = r() < 0.32 ? petals.white : petals.orange
      ;(flowering ? heads : leafy).push({ ...plant, colour: set[Math.floor(set.length * r())] })
    }
  grow('pallid', leafy)
  grow('carpet', heads)
  grow('lobelia', blue)
}

// Each side of the avenue from the Mulhouse house to the wine towers, from
// the kerb outwards. Vacherot's garden has its own two beds at the north of
// the west side.
const avenue = {
  west: [
    [355, 362],
    [366, 388.4],
    [396.6, 417.3],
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
export function avenueBeds(kerbs: { west: number; east: number }) {
  for (const [side, beds] of Object.entries(avenue))
    for (const [z0, z1] of beds) {
      const long = z1 - z0
      const yews = long < 9 ? [long / 2] : [3.2, long - 3.2]
      if (side === 'west') group(kerbs.west, 0, z0, 0, () => kerbBorder(0, long, { yews }))
      else group(kerbs.east, 0, z1, 180, () => kerbBorder(0, long, { yews }))
    }
}
