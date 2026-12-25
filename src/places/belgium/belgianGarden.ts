import * as T from 'three'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { earth, inside } from '../../plants/flowerBeds.ts'
import { cone, dice, globe, grassPlot, hedge } from '../../plants/gardens.ts'
import { backedPane, both, box, drum, finish, group, relief } from '../../kit/kit.ts'
import { belgianSteps } from '../../world/model.ts'

// The garden end of Belgium: a hall behind the tower with a window bay, and the plot of
// flowers and the well before it. A46130S and A73770X were solved together, on the tower
// that A47136S gives. The hall came out 9 m wide, as in the air photographs, where plan
// VII draws 12. Metres in the hall's own frame: x to the south, z away from the garden.
const face = 0xd8d3cb,
  cap = 0xe1ddd6,
  bed = 0xcac5bc
const lead = 0xaeb2b4,
  iron = 0x3a3c40
const { half, front, back } = belgianSteps.rear
const bay = belgianSteps.bay
const lawnTop = 0.3

export function belgianGarden() {
  // Both plates show smooth rendered walls here, without the joints of the front.
  finish('coat', hall)
  group(0, 0, bay.front, 180, windows)
  planting()
  group(belgianSteps.well.x, lawnTop, belgianSteps.well.z, 0, well)
}

function hall() {
  const eaves = 8.12,
    long = front - back,
    middle = (front + back) / 2
  box(0, 0, middle, 2 * half, eaves, long, face)
  box(0, 0, middle - 0.02, 2 * half + 0.08, 1.46, long + 0.04, face)
  // Slab, and the parapet that steps back over it.
  box(0, eaves, middle - 0.1, 2 * half + 0.56, 0.24, long + 0.36, cap)
  box(0, eaves + 0.24, middle, 2 * half, 0.36, long, face)
  for (const u of [-3, -1, 1, 3]) box(u, eaves + 0.31, back - 0.005, 1.1, 0.2, 0.03, face)
  box(0, eaves + 0.3, middle, 2 * half - 0.5, 0.12, long - 0.5, 0x8d877b)
  // Nine blocks under the slab and a wide one at either corner.
  for (let i = 0; i < 9; i++) box(-2.34 + i * 0.585, 7.86, back - 0.06, 0.45, 0.17, 0.22, cap)
  for (const s of both) box(s * 3.79, 7.86, back - 0.06, 0.78, 0.17, 0.22, cap)
  for (const s of both) {
    for (const z of [-40.2, -38.6, -37.8, -37, -35.6])
      box(s * (half + 0.06), 7.86, z, 0.22, 0.17, 0.45, cap)
    // Three tall slits, on the north side in A46130S. The south side repeats them.
    group(s * half, 0, -37.45, -90 * s, () => {
      for (const u of [-1, 0, 1]) {
        backedPane(u, 3.95, 0.01, 0.42, 3, 0.03, 0x2b2824)
        for (const k of both) box(u + k * 0.25, 3.9, 0.03, 0.08, 3.1, 0.1, cap)
        box(u, 3.78, 0.08, 0.72, 0.12, 0.2, cap)
      }
    })
  }
  // The bay: a wall on three sides, with its own slab.
  const deep = back - bay.front,
    at = (back + bay.front) / 2,
    w = bay.half
  const wall = (a: number, b: number, y0: number, y1: number, out = 0, c = face) =>
    box((a + b) / 2, y0, bay.front + 0.2 - out / 2, b - a, y1 - y0, 0.4 + out, c)
  for (const s of both) box(s * (w - 0.1), 0, at, 0.2, 6.05, deep, face)
  box(0, 0, at - 0.02, 2 * w + 0.08, 1.46, deep + 0.04, face)
  box(0, 5.9, at, 2 * w, 0.15, deep, face)
  box(0, 6.05, at - 0.12, 2 * w + 0.56, 0.24, deep + 0.36, cap)
  box(0, 6.29, at, 2 * w - 0.2, 0.06, deep, 0x8d877b)
  // Round the three windows the wall lies back by a hand's breadth.
  wall(-w, -2.17, 0, 6.05)
  wall(2.17, w, 0, 6.05)
  wall(-2.17, 2.17, 5.38, 6.05)
  wall(-2.17, 2.17, 0, 1.42)
  const sunk = (a: number, b: number, y0: number, y1: number) => wall(a, b, y0, y1, -0.09)
  sunk(-2.17, 2.17, 1.42, 2.55)
  sunk(-2.17, 2.17, 5.08, 5.38)
  for (const s of both) {
    sunk(Math.min(s * 0.88, s * 1.47), Math.max(s * 0.88, s * 1.47), 2.55, 5.08)
    sunk(Math.min(s * 1.93, s * 2.17), Math.max(s * 1.93, s * 2.17), 2.55, 5.08)
  }
}

type Line = [number, number][]
// Lead lines of the two side lights, traced from A73770X and A46130S: across and down,
// both from 0 to 1. The other light is its mirror image.
const cracks: Line[] = [
  [
    [0.18, 0],
    [0.27, 0.2],
    [0.37, 0.29],
    [0.46, 0.42],
    [0.5, 0.53],
  ],
  [
    [0.34, 0.5],
    [0.38, 0.6],
    [0.45, 0.67],
    [0.52, 0.76],
    [0.62, 0.86],
  ],
  [
    [0, 0.2],
    [0.26, 0.2],
  ],
  [
    [0.37, 0.29],
    [0.55, 0.285],
    [0.75, 0.31],
    [1, 0.3],
  ],
  [
    [0, 0.32],
    [0.39, 0.32],
  ],
  [
    [0, 0.485],
    [0.18, 0.5],
    [0.34, 0.5],
    [0.36, 0.53],
    [0.7, 0.54],
    [1, 0.535],
  ],
  [
    [0.42, 0.645],
    [0.56, 0.625],
    [0.72, 0.64],
    [1, 0.635],
  ],
  [
    [0, 0.68],
    [0.2, 0.675],
    [0.47, 0.69],
  ],
  [
    [0, 0.865],
    [0.12, 0.875],
    [0.24, 0.862],
    [0.36, 0.866],
    [0.55, 0.858],
    [0.78, 0.873],
    [1, 0.865],
  ],
  [
    [0.36, 0.866],
    [0.31, 0.92],
    [0.35, 0.95],
    [0.22, 1],
  ],
]
// The blue foot of the wide light. Its middle is hidden by the pedestal in both plates.
const foot: Line[] = [
  [
    [0.09, 0.818],
    [0.075, 0.89],
    [0.05, 0.915],
    [0.07, 0.955],
    [0.05, 1],
  ],
  [
    [0, 0.905],
    [0.05, 0.915],
  ],
  [
    [0.075, 0.89],
    [0.13, 0.9],
    [0.22, 0.885],
    [0.3, 0.855],
    [0.36, 0.818],
  ],
  [
    [0.22, 0.885],
    [0.18, 0.95],
    [0.14, 1],
  ],
]

function windows() {
  const y0 = 2.55,
    high = 2.53,
    glass = -0.27
  const leads = (lines: Line[], x: number, w: number, mirror: boolean) => {
    for (const line of lines)
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1], line[i]].map(([u, v]) => [
          x + w * ((mirror ? 1 - u : u) - 0.5),
          y0 + high * (1 - v),
        ])
        const dx = b[0] - a[0],
          dy = b[1] - a[1],
          l = Math.hypot(dx, dy)
        // `box` takes the foot of the bar, and turns it about its middle.
        box(
          (a[0] + b[0]) / 2,
          (a[1] + b[1] - l) / 2,
          glass + 0.022,
          0.012,
          l + 0.01,
          0.012,
          lead,
          0,
          0,
          -Math.atan2(dx, dy),
        )
      }
  }
  const blue = 0x1b2860,
    split = 0.865
  for (const s of both) {
    const x = s * 1.7,
      w = 0.46
    backedPane(x, y0 + high * (1 - split), glass, w, high * split, 0.03, 0x27333d)
    backedPane(x, y0, glass, w, high * (1 - split), 0.03, blue)
    leads(cracks, x, w, s > 0)
  }
  // The wide light: small square panes over a blue foot.
  const w = 1.76,
    sill = 0.182,
    top = high * (1 - sill)
  backedPane(0, y0, glass, w, high * sill, 0.03, blue)
  backedPane(0, y0 + high * sill, glass - 0.12, w, top, 0.03, 0x15140f)
  // Pale curtains at both sides and across the head, in folds. Both photographs show the room
  // dark between them, from 15 to 80 percent of the width, under a straight hem.
  for (let i = 0; i < 44; i++) {
    const u = ((i + 0.5) / 44 - 0.5) * w,
      side = i < 7 || i > 34
    const fold = 0.5 + 0.5 * Math.sin(i * 2.1) * Math.cos(i * 0.73)
    const length = side ? top : top * 0.32
    const tone = new T.Color(0xbdb7ab).multiplyScalar(0.62 + 0.38 * fold).getHex(T.SRGBColorSpace)
    box(u, y0 + high - length, glass - 0.075 + 0.02 * fold, w / 44 + 0.002, length, 0.025, tone)
  }
  for (let i = 1; i < 9; i++)
    box((i / 9 - 0.5) * w, y0 + high * sill, glass + 0.01, 0.012, top, 0.014, lead)
  for (const v of [0.045, 0.17, 0.293, 0.42, 0.546, 0.671, 0.818])
    box(0, y0 + high * (1 - v) - 0.006, glass + 0.01, w, 0.012, 0.014, lead)
  for (const mirror of [false, true]) leads(foot, 0, w, mirror)
  // Narrow frames in the reveals.
  for (const [x, wide] of [
    [-1.7, 0.46],
    [0, 1.76],
    [1.7, 0.46],
  ]) {
    for (const s of both) box(x + s * (wide / 2 - 0.012), y0, glass + 0.01, 0.024, high, 0.05, 0x8b7f6c)
    box(x, y0, glass + 0.01, wide, 0.024, 0.05, 0x8b7f6c)
  }
}

const seeded = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}

// A46130S, A73770X and plate XCI of the report's volume on gardens, all three solved, give
// every ball, column and edge. The plate looks along the northern side and shows its row of balls.
type Corner = [number, number]
const pink: Corner[] = [
  [3.45, -44.2],
  [-2.1, -43.7],
  [-2.75, -44.2],
  [-2.7, -45.4],
  [-2.2, -46.9],
  [0.4, -48],
  [2.5, -48.2],
  [3.6, -47.4],
]
// It runs along the front as far as the balls at the corner. A second strip follows the
// northern side behind them, where A73770X shows it and the plate does not.
const copper: Corner[][] = [
  [
    [6.5, -49.7],
    [6.5, -48.6],
    [1.6, -48.35],
    [-3, -47.9],
    [-6.2, -47.9],
    [-6.85, -48.5],
    [-6.6, -49.3],
    [-3, -49.4],
    [1.8, -49.6],
  ],
  [
    [-7.5, -46.8],
    [-6.95, -46.6],
    [-7.35, -44],
    [-7.55, -41],
    [-7.5, -36],
    [-8.15, -36],
    [-8.2, -41],
    [-7.95, -44],
  ],
]
const balls: [number, number, number][] = [
  [-3.45, -47.7, 0.44],
  [-6.28, -48.2, 0.43],
  [-7.07, -47.1, 0.41],
  [-6.9, -43, 0.41],
  [-8, -42.4, 0.41],
  [-7.75, -41.2, 0.39],
  [-7.53, -39.6, 0.39],
  [-7.27, -38, 0.39],
  [4.75, -49.3, 0.38],
  [5.9, -47.7, 0.34],
]
const columns: [number, number, number, number][] = [
  [3.25, -42.35, 0.24, 2.45],
  [-3.4, -41.5, 0.33, 2.6],
  [-6.12, -42.07, 0.24, 2.65],
  // Seen in the plate at the end of the hedge. How far back it stood is inferred.
  [-6.25, -35.25, 0.22, 2.3],
]

function planting() {
  const edge = belgianSteps.garden
  const rise = (_: number, z: number) => lawnTop * Math.min(1, 0.6 + (z + 51.6) / 1.6)
  grassPlot('belgian-garden', edge, rise, { fine: 0.8, bare: [pink, ...copper] })
  // A kerb of pale stone closes the lawn towards the road.
  const outer = [edge[1], edge[0], edge[13], edge[12], edge[11], edge[10]]
  for (let i = 1; i < outer.length; i++) {
    const [[a, b], [c, d]] = [outer[i - 1], outer[i]]
    box(
      (a + c) / 2,
      0,
      (b + d) / 2,
      Math.hypot(c - a, d - b) + 0.12,
      0.17,
      0.16,
      0xb4afa4,
      (Math.atan2(d - b, c - a) * 180) / Math.PI,
    )
  }
  // The hedge follows the walls: across the front, over the corner behind the well and back
  // along the northern side, where the columns stand clear of it.
  hedge(1.27, -42.95, 10.86, 0.7, 0.78, lawnTop)
  group(-5.15, 0, -41.9, 45, () => hedge(0, 0, 3.1, 0.7, 0.78, lawnTop))
  hedge(-6.2, -38.3, 0.7, 5.4, 0.78, lawnTop)
  for (const [x, z, r, h] of columns) cone(x, z, r, h, lawnTop)
  for (const [x, z, r] of balls) globe(x, z, 2 * r, 1.9 * r, lawnTop - 0.02)

  const r = dice(75, 91)
  const sown = (
    line: Corner[],
    step: number,
    plant: (at: { x: number; y: number; z: number; turn: number }) => void,
  ) => {
    earth(line, lawnTop - 0.01)
    const [xs, zs] = [line.map((p) => p[0]), line.map((p) => p[1])]
    for (let a = Math.min(...xs); a < Math.max(...xs); a += step)
      for (let b = Math.min(...zs); b < Math.max(...zs); b += step) {
        const x = a + step * r(),
          z = b + step * r()
        if (inside(line, x, z) > 0.05) plant({ x, y: lawnTop + 0.01, z, turn: 6.3 * r() })
      }
  }
  // Pale pink and white pelargoniums, so full of flower that the bed reads white from afar.
  const pale: Seedling[] = []
  sown(pink, 0.17, (at) =>
    pale.push({
      ...at,
      size: 0.7 + 0.25 * r(),
      height: 0.62 + 0.3 * r(),
      colour: [0xf1dcd8, 0xf4ece6, 0xf6f1ea, 0xe9b9bd, 0xefe4dc][Math.floor(5 * r())],
    }),
  )
  grow('pelargonium', pale)
  const red: Seedling[] = []
  for (const line of copper)
    sown(line, 0.16, (at) =>
      red.push({ ...at, size: 0.95 + 0.35 * r(), height: 0.85 + 0.45 * r(), colour: 0xecc3bd }),
    )
  grow('copperleaf', red)
}

// Dark marble with pale veins and the lime that runs down from the coping. The plates
// also show birds and leaves cut in low relief, too blurred to draw, so they are left out.
const cistern = () => {
  const around = 220,
    up = 60,
    g = new T.CylinderGeometry(0.66, 0.68, 0.98, around, up, true)
  const at = g.attributes.position,
    colour = new Float32Array(at.count * 3)
  const wave = (a: number, y: number) =>
    Math.sin(a * 5 + 2.2 * Math.sin(y * 3.1 + a * 2)) * 0.5 +
    Math.sin(a * 11 + 3 * Math.sin(y * 6 - a * 3)) * 0.3 +
    Math.sin(a * 23 + y * 5) * 0.2
  const dark = new T.Color(0x48474c),
    pale = new T.Color(0xcfcabf),
    c = new T.Color()
  for (let i = 0; i < at.count; i++) {
    const a = Math.atan2(at.getZ(i), at.getX(i)),
      y = at.getY(i) + 0.49
    const vein = Math.max(0, 1 - Math.abs(wave(a, y)) * 7)
    const reach =
      0.25 + 0.75 * Math.max(0, Math.sin(a * 9 + 1.3) * Math.sin(a * 4 + 0.4) + 0.25 * Math.sin(a * 41))
    const run = Math.max(0, 1 - (0.98 - y) / reach) * (0.6 + 0.4 * Math.sin(a * 57))
    c.copy(dark).lerp(
      pale,
      Math.min(0.92, 0.5 * vein + 0.95 * Math.max(0, run) + 0.12 * (0.5 + 0.5 * wave(a * 2, y))),
    )
    colour.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(colour, 3))
  g.deleteAttribute('uv')
  return g
}
const rod = (points: [number, number, number][], r: number, sides = 6) =>
  new T.TubeGeometry(
    new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
    points.length * 6,
    r,
    sides,
  )
const hoop = (r: number, thick: number) => () =>
  new T.TorusGeometry(r, thick, 6, 64).rotateX(Math.PI / 2)

function well() {
  // Two courses of rough stones carry the drum.
  for (const [y, r, n] of [
    [-0.05, 0.98, 17],
    [0.06, 0.94, 15],
  ]) {
    drum(0, y, 0, r - 0.09, 0.12, 0x9b968b, 40)
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.3 * seeded(i + n)) / n) * 2 * Math.PI
      group(r * Math.sin(a) * 0.92, y, r * Math.cos(a) * 0.92, 180 - (a * 180) / Math.PI, () =>
        box(
          0,
          0,
          0,
          ((2 * Math.PI * r) / n) * (0.86 + 0.1 * seeded(i * 3)),
          0.105,
          0.2,
          [0xb5afa3, 0xa9a398, 0xc0bab0][i % 3],
        ),
      )
    }
  }
  drum(0, 0.17, 0, 0.73, 0.13, 0xb2ada2, 64)
  relief('belgian-well', cistern, 0, 0.78, 0, 1, 1, 1, 0xffffff)
  // The coping is a ring, dark inside.
  relief('belgian-well-coping', () => ring(0.7, 0.52, 0.12), 0, 1.22, 0, 1, 1, 1, 0x8f8b83)
  drum(0, 1.2, 0, 0.53, 0.03, 0x0f100f, 40)
  const top = 1.34,
    crown = 2.72
  // Three posts of three rods, bound in a knot at half height.
  for (const turn of [68, 188, 308]) {
    const a = (turn * Math.PI) / 180
    group(0.6 * Math.cos(a), 0, 0.6 * Math.sin(a), 0, () => {
      for (let i = 0; i < 3; i++) {
        const b = (i * 2 * Math.PI) / 3 + a,
          [u, v] = [0.045 * Math.cos(b), 0.045 * Math.sin(b)]
        const mid = (top + crown) / 2
        relief(
          'belgian-well-rod' + turn + i,
          () =>
            rod(
              [
                [u, top, v],
                [u, mid - 0.2, v],
                [u * 1.5, mid - 0.09, v * 1.5],
                [u * 0.4, mid, v * 0.4],
                [u * 1.5, mid + 0.09, v * 1.5],
                [u, mid + 0.2, v],
                [u, crown, v],
              ],
              0.009,
            ),
          0,
          0,
          0,
          1,
          1,
          1,
          iron,
        )
      }
      drum(0, top - 0.01, 0, 0.075, 0.02, iron, 12)
    })
  }
  relief('belgian-well-hoop', hoop(0.68, 0.012), 0, crown, 0, 1, 1, 1, iron)
  relief('belgian-well-ring', hoop(0.46, 0.009), 0, crown + 0.03, 0, 1, 1, 1, iron)
  relief('belgian-well-ring', hoop(0.46, 0.009), 0, crown + 0.12, 0, 1, 1, 1, iron)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    drum(0.46 * Math.cos(a), crown + 0.03, 0.46 * Math.sin(a), 0.006, 0.09, iron, 5)
  }
  // Six ribs rise to a tuft of curls.
  const rib = () =>
    rod(
      [
        [0.46, 0.12, 0],
        [0.4, 0.24, 0],
        [0.24, 0.38, 0],
        [0.05, 0.45, 0],
        [0.03, 0.5, 0],
        [0.09, 0.53, 0],
        [0.1, 0.49, 0],
      ],
      0.009,
    )
  for (let i = 0; i < 6; i++) relief('belgian-well-rib', rib, 0, crown, 0, 1, 1, 1, iron, i * 60 + 15)
  // The pulley hangs from the crown on a short hook.
  relief(
    'belgian-well-hook',
    () =>
      rod(
        [
          [0, 0.45, 0],
          [0, 0.1, 0],
          [0.03, 0.04, 0],
          [0.03, -0.03, 0],
          [0, -0.09, 0],
        ],
        0.008,
      ),
    0,
    crown,
    0,
    1,
    1,
    1,
    iron,
  )
  const wheel = crown - 0.24
  relief(
    'belgian-well-wheel',
    () => new T.TorusGeometry(0.14, 0.016, 8, 40),
    0,
    wheel,
    0,
    1,
    1,
    1,
    iron,
    20,
  )
  relief(
    'belgian-well-spoke',
    () =>
      rod(
        [
          [0, 0, 0],
          [0.05, 0.03, 0],
          [0.09, 0, 0],
          [0.14, 0, 0],
        ],
        0.007,
      ),
    0,
    wheel,
    0,
    1,
    1,
    1,
    iron,
    20,
  )
  group(0, 0, 0, 20, () => {
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5
      box(0.07 * Math.sin(a), wheel + 0.07 * Math.cos(a) - 0.07, 0, 0.012, 0.14, 0.012, iron, 0, 0, -a)
    }
  })
}
const ring = (outer: number, inner: number, h: number) =>
  new T.LatheGeometry(
    [
      [inner, 0],
      [outer, 0],
      [outer + 0.012, 0.03],
      [outer + 0.012, h - 0.03],
      [outer, h],
      [inner, h],
      [inner, 0],
    ].map(([x, y]) => new T.Vector2(x, y)),
    64,
  )
