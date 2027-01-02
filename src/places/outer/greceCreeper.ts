import { Matrix4, Vector3 } from 'three'
import { grow, type Seedling } from '../../plants/bedding.ts'
import type { Form, XYZ } from '../cours/form.ts'
import { earth, heap } from '../../plants/flowerBeds.ts'
import { placement, within } from '../../kit/kit.ts'
import { random } from '../../plants/weave.ts'
import type { P } from './alsace.ts'
import { east, gallery, notch, stair, thuya } from './grecePlan.ts'
import {
  clematisFlowers,
  clematisLeaves,
  clematisStems,
  houseStems,
  stairStems,
  terraceStems,
} from './greceTraced.ts'

// The climbers and the bed on the east side of the Greek house, from A45553. Two Virginia
// creepers were planted that spring and tied up in fans: dark bare stems below, and above them
// single shoots that arch over with a little hand of leaves here and there and the wall between.

type Point = readonly [s: number, y: number, leaf: number]
// The same line with a point every six centimetres, on a smooth curve through all.
function eased(line: readonly Point[]): Point[] {
  const fine: Point[] = []
  for (let i = 1; i < line.length; i++) {
    const [p, a, b, q] = [
      line[Math.max(0, i - 2)],
      line[i - 1],
      line[i],
      line[Math.min(line.length - 1, i + 1)],
    ]
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.06))
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const u = k / n
      const on = (j: 0 | 1) =>
        0.5 *
        (2 * a[j] +
          (b[j] - p[j]) * u +
          (2 * p[j] - 5 * a[j] + 4 * b[j] - q[j]) * u * u +
          (3 * a[j] - p[j] - 3 * b[j] + q[j]) * u ** 3)
      fine.push([on(0), on(1), a[2] + (b[2] - a[2]) * u])
    }
  }
  return fine
}
// Strands that run together, wind about one another and lie now closer to the wall, now farther.
function strands([, reach, count, line]: (typeof houseStems)[number], seed: number) {
  const path = eased(line)
  return Array.from({ length: count }, (_, k) => {
    const r = random(97 * seed + k)
    const [phase, turns, side] = [6.3 * r(), 2.2 + 2 * r(), count > 1 ? 0.35 * reach : 0.004]
    let run = 0
    return path.map(([s, y, leaf], i) => {
      if (i) run += Math.hypot(s - path[i - 1][0], y - path[i - 1][1])
      const a = phase + turns * run
      // Joints, a finger or two apart, bend a young shoot a little each time.
      const kink = 0.004 * Math.sin(23 * run + 5 * phase)
      return {
        s: s + side * Math.sin(a) + kink,
        y,
        off: 0.017 + (count > 1 ? 0.012 * (1 + Math.cos(a)) : 0.008 * (1 + Math.sin(3 * run + phase))),
        leaf,
      }
    })
  })
}
type Wall = {
  lines: typeof houseStems
  put: (s: number, y: number, off: number) => XYZ
  frame: Matrix4
  foot: number
}
// x of a frame runs along its wall and z out of it.
const facingEast = (x: number) =>
  new Matrix4()
    .makeBasis(new Vector3(0, 0, -1), new Vector3(0, 1, 0), new Vector3(1, 0, 0))
    .setPosition(x, 0, 0)
const facingNorth = new Matrix4()
  .makeBasis(new Vector3(-1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, -1))
  .setPosition(0, 0, notch.z)
const walls: Wall[] = [
  { lines: houseStems, put: (s, y, off) => [east + off, y, s], frame: facingEast(east), foot: -6.69 },
  {
    lines: stairStems,
    put: (s, y, off) => [stair.outer + off, y, s],
    frame: facingEast(stair.outer),
    foot: -7.62,
  },
  { lines: terraceStems, put: (s, y, off) => [s, y, notch.z - off], frame: facingNorth, foot: 0 },
]
const bark = [0x3d3128, 0x342a22, 0x463a30, 0x2e2620]

// Wood of the climbers, as part of the house.
export function creeperStems(f: Form) {
  walls.forEach(({ lines, put, foot }, w) =>
    lines.forEach((traced, i) =>
      strands(traced, 31 * w + i).forEach((path, k) => {
        const [first] = path
        const line = path.map(({ s, y, off }) => put(s, y, off))
        // Below what the plate shows the stem goes on to its root in the bed.
        if (first.y < 0.6)
          line.unshift(
            put(foot + 0.5 * (first.s - foot) + 0.012 * k, -0.02, 0.11 + 0.01 * k),
            put(first.s + 0.25 * (foot - first.s), 0.25, 0.06),
          )
        f.use('wood', bark[(i + k) % 4], f.vary(0.14))
        const r = traced[0] / (traced[2] > 4 ? 1050 : 1450)
        f.tube(line, (t) => r * (k ? 0.72 : 1) * (1 - 0.72 * t), r > 0.0035 ? 6 : 5)
      }),
    ),
  )
  for (const line of clematisStems) {
    const path = eased(line.map(([s, y]) => [s, y, 0]))
    f.use('wood', 0x3d3228, f.vary(0.14))
    const out = (i: number) =>
      0.05 + 0.13 * Math.min(1, i / 12) + 0.015 * Math.sin(1.3 * i + line[0][0] * 40)
    const wood = path.map(([s, y], i): XYZ => [stair.outer + out(i), y, s])
    if (line[0][1] < 0.8) wood.unshift([stair.outer + 0.12, -0.02, -9.05 - 0.4 * (line[0][0] + 9.07)])
    f.tube(wood, (t) => 0.0055 * (1 - 0.6 * t), 5)
  }
}

function leaves({ lines, frame }: Wall, w: number) {
  const r = random(w + 71)
  const tufts: Seedling[] = []
  lines.forEach((traced, i) => {
    const [, reach, count] = traced
    for (const path of strands(traced, 31 * w + i)) {
      // Carry over what is due until it makes a tuft, so that sparse shoots get theirs too.
      let due = r()
      for (let k = 1; k < path.length; k++) {
        const [a, b] = [path[k - 1], path[k]]
        const long = Math.hypot(b.s - a.s, b.y - a.y)
        due += (7.4 / (1 + 0.45 * (count - 1))) * long * (0.62 * a.leaf + 0.85 * a.leaf ** 2.2)
        for (; due > 1; due--) {
          const u = r()
          const lean = (a.s - b.s) / long
          const thick = a.leaf ** 2
          tufts.push({
            x: reach * thick * (r() - 0.5) - a.s - (b.s - a.s) * u,
            y: a.y + (b.y - a.y) * u,
            z: a.off + 0.05 * thick * r(),
            size: 0.8 + 0.32 * r(),
            turn: 0.5 * (r() - 0.5),
            tilt: new Vector3(0.45 * lean + 0.3 * (r() - 0.5), 1, 0.12 * r()).normalize(),
            shade: 0.1 + 0.55 * thick * r(),
          })
        }
      }
    }
  })
  within(placement().multiply(frame), () => grow('vineTuft', tufts))
}

const mauve = [0xc3a5bb, 0xad8bab, 0xd2bdce, 0x957596, 0xbd9ab2]
function clematisMass() {
  const r = random(925)
  const green: Seedling[] = [],
    bloom: Seedling[] = []
  const put = (
    to: Seedling[],
    [s, y, rs, ry]: (typeof clematisLeaves)[number],
    off: number,
    extra: Partial<Seedling>,
  ) => {
    const [a, q] = [6.283 * r(), Math.sqrt(r())]
    to.push({
      x: -(s + rs * q * Math.cos(a)),
      y: y + ry * q * Math.sin(a) - 0.05,
      z: off,
      size: 0.85 + 0.35 * r(),
      turn: 1.1 * (r() - 0.5),
      tilt: new Vector3(1.5 * (r() - 0.5), 1, 0.5 * r()).normalize(),
      ...extra,
    })
  }
  for (const mass of clematisLeaves)
    for (let i = 0; i < 1.35 * mass[4]; i++) {
      const deep = r()
      put(green, mass, 0.05 + 0.17 * deep, { shade: 0.45 * (1 - deep) })
    }
  // Three flowers to a sprig.
  for (const cluster of clematisFlowers)
    for (let i = 0; i < Math.max(1, cluster[4] / 1.1); i++)
      put(bloom, cluster, 0.15 + 0.07 * r(), { colour: mauve[Math.floor(5 * r())] })
  within(placement().multiply(facingEast(stair.outer)), () => {
    grow('clematisLeaf', green)
    grow('clematis', bloom)
  })
}

// The bed, one metre deep, with the gravel up to its grass. Its outline on the walk is read off the
// plate. The end by the stair lies behind the low sweep of the wall.
const front: P[] = [
  [12.25, -8.16],
  [12.27, -7.5],
  [12.31, -6.55],
  [12.41, -5.56],
  [12.46, -4.41],
  [12.52, -3.35],
  [12.6, -2.6],
  [12.45, -2.25],
]
const bed: P[] = [
  ...front,
  [east - 0.02, -2.25],
  [east - 0.02, notch.z],
  [stair.outer - 0.02, notch.z],
  [stair.outer - 0.02, -9.25],
  [11.9, -9.25],
  [11.93, -8.16],
]
// Where the irises stand, read off the plate, with their size.
const flags: readonly [x: number, z: number, size: number, turn: number][] = [
  [11.97, -4.78, 1.15, 0.4],
  [12.0, -5.86, 1.42, 2.2],
  [11.85, -6.24, 1.3, 4.1],
  [11.98, -6.96, 1.3, 1.1],
  [11.97, -3.88, 1.2, 3.2],
  [11.96, -2.95, 1.1, 5.0],
  [11.88, -3.4, 1, 0.9],
  [11.96, -2.47, 1.05, 1.9],
  [11.85, -4.36, 0.95, 2.7],
  [11.88, -7.35, 1, 0.2],
]

function eastBed() {
  const r = random(125)
  earth(bed, 0.03)
  grow(
    'flagIris',
    flags.map(([x, z, size, turn]) => ({
      x: x - 0.12,
      y: 0.03,
      z,
      size,
      height: size * (0.92 + 0.12 * r()),
      turn,
    })),
  )
  grow(
    'flagStalk',
    (
      [
        [11.95, -5.62, 1.05],
        [11.9, -5.8, 0.82],
        [12.0, -6.06, 1.06],
        [11.85, -4.6, 0.6],
      ] as const
    ).map(([x, z, size], i) => ({ x, y: 0.04, z, size, turn: 2.4 * i })),
  )
  grow(
    'fern',
    (
      [
        [11.62, -5.12, 1.15],
        [11.7, -5.42, 0.8],
        [11.95, -7.62, 0.8],
        [11.66, -4.05, 0.7],
      ] as const
    ).map(([x, z, size], i) => ({ x, y: 0.03, z, size, turn: 1.9 * i })),
  )
  // Shrubs along the foot of the wall, dark, and none as high as its grey.
  heap('darkSprig', 11.62, -2.66, 0.42, 0.95, {
    tall: 1.5,
    size: 1.1,
    step: 0.2,
    power: 2,
    dome: 0.5,
    lean: 0.8,
  })
  heap('bigleaf', 11.62, -3.68, 0.4, 0.75, {
    tall: 1.45,
    size: 1.05,
    step: 0.2,
    power: 2,
    dome: 0.5,
    lean: 0.8,
  })
  heap('roseSprig', 11.6, -4.5, 0.32, 0.4, {
    tall: 2.2,
    size: 1.1,
    step: 0.18,
    power: 2,
    dome: 0.3,
    lean: 0.9,
  })
  heap('roseSprig', 11.62, -6.3, 0.3, 0.46, {
    tall: 2,
    size: 1,
    step: 0.18,
    power: 2,
    dome: 0.3,
    lean: 0.9,
  })
  heap('roseSprig', 11.78, -8.0, 0.55, 0.85, {
    tall: 1.7,
    size: 1.2,
    step: 0.2,
    power: 2,
    dome: 0.5,
    lean: 0.8,
  })
  heap('bigleaf', 11.68, -8.9, 0.4, 0.75, {
    tall: 2.2,
    size: 1.3,
    step: 0.19,
    power: 2,
    dome: 0.35,
    lean: 0.7,
  })
  // Loose leafy stems stand between the irises and the stair, nearly as high as the irises.
  heap('roseSprig', 11.86, -6.95, 0.6, 1.9, {
    tall: 1.35,
    size: 1.1,
    step: 0.25,
    wave: 0.45,
    dome: 0.4,
    lean: 0.7,
  })
  heap('bigleaf', 11.8, -5.75, 0.45, 0.6, { tall: 1.2, size: 1, step: 0.24, wave: 0.4, lean: 0.7 })
  // Low leaves close the soil between them.
  const low: Seedling[] = []
  for (let i = 0; i < 150; i++)
    low.push({
      x: 11.45 + 0.62 * r(),
      y: 0.03,
      z: -2.4 - 5.7 * r(),
      size: 1 + 0.7 * r(),
      height: 1 + 0.9 * r(),
      turn: 6.3 * r(),
    })
  grow('lowLeaves', low)
  // Then grass that nobody cuts, thick, dark and a hand high, hanging over the gravel.
  const edge = (z: number) => {
    for (let i = 1; i < front.length; i++)
      if (z <= front[i][1])
        return (
          front[i - 1][0] +
          ((front[i][0] - front[i - 1][0]) * (z - front[i - 1][1])) / (front[i][1] - front[i - 1][1])
        )
    return front[front.length - 1][0]
  }
  const grass: Seedling[] = []
  for (let i = 0; i < 900; i++) {
    const z = -8.14 + 5.84 * r()
    const back = 0.5 * r() ** 0.85
    const lush = 0.5 + 0.25 * Math.sin(3.7 * z) + 0.25 * Math.sin(8.3 * z + 6 * back)
    grass.push({
      x: edge(z) - 0.02 - back,
      y: 0.02,
      z,
      size: 0.85 + 0.5 * r(),
      height: (0.45 + 0.4 * lush) * (0.7 + 0.5 * r()),
      shade: 0.25 + 0.2 * r(),
      turn: 6.3 * r(),
      tilt: new Vector3(0.75 * r() * (1 - 1.5 * back), 1, 0.4 * (r() - 0.5)).normalize(),
    })
  }
  // Outside the edge single tufts have seeded into the gravel, fewer the farther out.
  for (let i = 0; i < 170; i++) {
    const z = -8.0 + 5.6 * r()
    const loose = 0.5 + 0.5 * Math.sin(2.9 * z + 1.7 * Math.sin(1.3 * z))
    grass.push({
      x: edge(z) + 0.24 * loose * r() ** 1.7,
      y: 0.005,
      z,
      size: 0.45 + 0.45 * r(),
      height: 0.2 + 0.3 * r(),
      shade: 0.2 * r(),
      turn: 6.3 * r(),
      tilt: new Vector3(0.5 * r(), 1, 0.6 * (r() - 0.5)).normalize(),
    })
  }
  grow('fringe', grass)
}

// Threads of some fine-leaved plant that hang from the corner of the terrace, a metre and a half
// down over the arch. Its kind cannot be read off the plate.
const threads = Array.from({ length: 30 }, (_, i) => {
  const r = random(400 + i)
  const z = 0.2 - 0.62 * r() ** 1.6
  const long = (0.35 + 1.35 * r() ** 0.7) * (z > -0.2 ? 1 : 0.5)
  const [phase, sway] = [6.3 * r(), 0.02 + 0.03 * r()]
  return Array.from({ length: 12 }, (_, k): XYZ => {
    const t = k / 11
    return [
      east + gallery.out + 0.035 + 0.03 * Math.sin(phase + 4 * t) ** 2 - (k ? 0 : 0.12),
      5.36 - long * t + (k ? 0 : 0.02),
      z + sway * Math.sin(phase + 5 * t) + 0.03 * t * Math.cos(phase),
    ]
  })
})
export function hangingThreads(f: Form) {
  for (const line of threads) {
    f.use('wood', 0x7a7a55, f.vary(0.2))
    f.tube(line, (t) => 0.0016 * (1 - 0.4 * t), 3)
  }
}
// Pelargoniums on the terrace, up the stair and on the sill of the porch. All of them are leggy,
// with pale leaves and heads of salmon red.
export function potGarden(pots: readonly (readonly [x: number, y: number, z: number])[]) {
  const r = random(511)
  const salmon = [0xe59c84, 0xda8269, 0xeab09a, 0xd47560],
    red = [0xa83226, 0x96291f]
  const tall: Seedling[] = [],
    hang: Seedling[] = [],
    small: Seedling[] = []
  const plant = (x: number, y: number, z: number, size: number, out: Vector3, colours: number[]) =>
    tall.push({
      x,
      y,
      z,
      size,
      height: size * (0.85 + 0.3 * r()),
      turn: 6.3 * r(),
      tilt: new Vector3(out.x + 0.4 * (r() - 0.5), 1, out.z + 0.4 * (r() - 0.5)).normalize(),
      colour: colours[Math.floor(colours.length * r())],
    })
  // The pots by the lower steps have grown into one another. The one at the top is nearly bare.
  pots.forEach(([x, y, z], i) => {
    for (let k = 0; k < (i ? 5 : 1); k++)
      plant(
        x + 0.06 * (r() - 0.5),
        y + 0.15,
        z + 0.06 * (r() - 0.5),
        i ? 0.85 + 0.3 * r() : 0.45,
        new Vector3(0.7 * (r() - 0.4), 0, -0.7 * r()),
        salmon,
      )
  })
  for (let i = 0; i < 26; i++)
    plant(
      east + 0.02 + 0.13 * r(),
      5.24,
      -2.0 + 2.05 * r(),
      0.62 + 0.3 * r(),
      new Vector3(0.3 * r(), 0, 0),
      salmon,
    )
  for (let i = 0; i < 7; i++)
    hang.push({
      x: east + gallery.out - 0.02,
      y: 5.26,
      z: -1.5 + 1.6 * r(),
      size: 0.8 + 0.3 * r(),
      height: 0.8,
      turn: 6.3 * r(),
      tilt: new Vector3(0.9, 0.5, 0.4 * (r() - 0.5)).normalize(),
      colour: salmon[i % 4],
    })
  // On the sill one plant at the left, a sprig or two along it, and a few shoots that hang.
  for (let i = 0; i < 4; i++)
    plant(east - 0.08, 1.38, -2.72 + 0.16 * (r() - 0.5), 0.6 + 0.12 * r(), new Vector3(0.2, 0, 0), red)
  plant(east - 0.08, 1.38, -3.52, 0.5, new Vector3(0.2, 0, 0), red)
  for (const [z, y, size] of [
    [-2.55, 1.36, 0.8],
    [-2.72, 1.36, 0.95],
    [-3.18, 1.36, 0.8],
    [-3.3, 1.36, 0.6],
  ] as const)
    small.push({ x: east + 0.02, y, z, size, height: size * 1.3, turn: Math.PI / 2 })
  grow('leggy', tall)
  grow('ivyGeranium', hang)
  grow('potTrail', small)
  const fine: Seedling[] = []
  for (const line of threads)
    for (let k = 1; k < 12; k++) {
      const [x, y, z] = line[k]
      if (r() < 0.75)
        fine.push({
          x,
          y,
          z,
          size: 0.3 + 0.16 * r(),
          turn: Math.PI / 2 + 2 * (r() - 0.5),
          tilt: new Vector3(0.2, 1, 0.8 * (r() - 0.5)).normalize(),
        })
    }
  grow('vineTuft', fine)
}

// The oriental thuja beside the porch: it rises behind the pot at the turn of the stair, higher than
// the door. Its outline is read off the plate down to the wall that hides the rest, and goes on
// below that to the ground as such trees do (inferred).
const flame: P[] = [
  [0, 0.1],
  [0.35, 0.2],
  [0.9, 0.27],
  [1.6, 0.31],
  [2.15, 0.31],
  [2.7, 0.27],
  [3.05, 0.2],
  [3.35, 0.11],
  [3.55, 0.03],
  [3.62, 0.01],
]
const girth = (h: number) => {
  const i = Math.max(
    1,
    flame.findIndex(([y]) => y >= h),
  )
  const [[y, r], [Y, R]] = [flame[i - 1], flame[i]]
  return r + ((R - r) * (h - y)) / (Y - y)
}
// `tall` and `wide` are shares of that tree, for others of its kind.
type Tree = { x: number; z: number; tall?: number; wide?: number }
export function thuyaWood(f: Form, { x, z, tall = 1, wide = 1 }: Tree = thuya) {
  f.use('leaf', 0x141b0e, 0.6)
  f.lathe(
    x,
    z,
    flame.map(([y, r]) => [tall * y + 0.02, Math.max(0.005, 0.62 * wide * r)]),
    12,
  )
}
export function thuyaTree({ x, z, tall = 1, wide = 1 }: Tree = thuya) {
  const r = random(77)
  const sprays: Seedling[] = []
  for (let i = 0; i < 1150 * tall * wide; i++) {
    const h = 3.54 * r() ** 0.9,
      a = 6.283 * r()
    // It grows in flames: upright bodies side by side, with dark clefts between them.
    const body =
      Math.sin(3 * a + 2.1 * Math.sin(1.7 * h) + 1) * 0.5 +
      Math.sin(5 * a - 4.3 * h) * 0.3 +
      Math.sin(7 * h + 2 * a) * 0.35
    const stray = r() < 0.07 ? 0.05 * r() : 0
    const deep = r() ** 2
    const reach = wide * girth(h) * (0.93 + 0.14 * body) * (1 - 0.28 * deep) + stray - 0.03
    const [c, s] = [Math.cos(a), Math.sin(a)]
    sprays.push({
      x: x + Math.max(0, reach) * c + 0.05 * (h / 3.6) ** 3,
      y: tall * h + 0.04,
      z: z + Math.max(0, reach) * s,
      size: 0.58 + 0.3 * r(),
      height: 0.62 + 0.45 * r(),
      turn: 6.3 * r(),
      tilt: new Vector3((0.42 + 0.25 * r()) * c, 1, (0.42 + 0.25 * r()) * s).normalize(),
      shade: Math.min(0.9, 0.12 + 0.5 * deep + 0.3 * Math.max(0, -body)),
    })
  }
  grow('thuyaSpray', sprays)
}

// Canes of the climber on the corner, from one root, spread over the west wall.
const canes = Array.from({ length: 8 }, (_, i): XYZ[] => {
  const r = random(640 + i)
  const [side, high] = [(i / 7 - 0.4) * 1.15, 1.5 + 1.35 * r()]
  return Array.from({ length: 9 }, (_, k): XYZ => {
    const t = k / 8
    return [
      -0.045 - 0.1 * (1 - t) ** 3 - 0.02 * r(),
      high * t,
      -8.5 + 0.12 * (r() - 0.5) * t + side * t ** 0.8,
    ]
  })
})
export function cornerCanes(f: Form) {
  canes.forEach((line, i) => {
    f.use('wood', bark[i % 4], f.vary(0.14))
    f.tube(line, (t) => 0.009 * (1 - 0.75 * t), 5)
  })
}

// West of the porch the bed runs round the corner of the house: two young standard roses on
// stakes, a low thicket of roses and a tongue of grass on the walk. A dark climber covers the
// corner itself. Read off the right edge of the plate.
function westCorner() {
  const r = random(302)
  grow('standardRose', [
    { x: -3.7, y: 0.02, z: -9.05, size: 1.05, height: 1.13, turn: 0.6, colour: 0xfae4da },
  ])
  grow('youngStandard', [
    { x: -3.5, y: 0.02, z: -8.75, size: 1, height: 1.05, turn: 2, colour: 0xf0cfc6 },
  ])
  heap('roseSprig', -1.9, -8.95, 3.4, 1.0, {
    tall: 1.35,
    size: 1.15,
    step: 0.2,
    power: 3,
    dome: 0.4,
    lean: 0.7,
  })
  heap('lowRose', -2.4, -9.05, 2.6, 0.8, {
    tall: 1.1,
    step: 0.42,
    power: 3,
    colours: [0xf0cfc6, 0xe7b9ae],
  })
  const dark: Seedling[] = []
  canes.forEach((line, c) => {
    for (let i = 0; i < 13; i++) {
      // Thick below, single shoots at the top.
      const t = 0.06 + 0.92 * r() ** 1.25
      const k = Math.min(line.length - 2, Math.floor(t * (line.length - 1)))
      const [x, y, z] = line[k].map((v, n) => v + (line[k + 1][n] - v) * (t * (line.length - 1) - k))
      const hand = r() < 0.5 ? -1 : 1
      dark.push({
        x: x - 0.02,
        y,
        z,
        size: (1.05 - 0.4 * t) * (0.85 + 0.35 * r()),
        height: 0.8 + 0.4 * r(),
        turn: 6.3 * r(),
        tilt: new Vector3(-0.35 - 0.3 * r(), 0.9, 0.9 * hand * r()).normalize(),
        shade: 0.35 * r() * (1 - t),
        ...(c % 2 ? {} : { y: y - 0.05 }),
      })
    }
  })
  grow('roseSprig', dark)
}

export function creeperGarden() {
  thuyaTree()
  westCorner()
  walls.forEach(leaves)
  clematisMass()
  eastBed()
}
