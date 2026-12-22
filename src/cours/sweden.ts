import { Vector3 } from 'three'
import { sculpt, standing, type Limb } from './figure.ts'
import type { Form, XYZ } from './form.ts'
import { flashing, ribbedRoof } from './roof.ts'

// Pavillon de la Suède, Carl Bergsten. Fitted jointly to A45526 and A45691.
// x runs right across the portico, y = 0 is its landing, z = 0 the pier face
// and the forecourt opens along +z towards Poland. The 10.81 m plan width
// sets the scale. See research/atlas/cours-la-reine.md.
export const sweden = {
  half: 5.405,
  landing: 0.52,
  wall: 6.87,
  back: -2.1,
  length: 19.9,
  // Outer wall of the river wing, past the curved recess.
  wing: 6.85,
  pool: { left: -2.33, right: 2.19, near: 2.7, far: 15.06 },
  paving: { half: 4.62, far: 18.6 },
  mast: { x: 4.84, z: 10.5 },
}
// West, east, north and south edges of the grass.
const verge = sweden.paving.half + 0.02
export const lawns: [number, number, number, number][] = [
  [-10.5, -verge, -2.2, 20.9],
  [verge, 9.72, 1.3, 17.3],
  [verge, 8.5, -2, 1.3],
  [-verge, verge, sweden.paving.far + 0.02, 20.9],
  [verge, 11, 19.2, 20.9],
]
const white = 0xf3f0e8,
  blue = 0xbccadf,
  band = 0x8b8e92,
  stone = 0xcfc8b9,
  iron = 0x2b2826

// Sixteen shallow flutes meeting in sharp arrises.
function fluted(f: Form, x: number, z: number, section: number[][]) {
  const flutes = 16,
    cut = [0, 0.05, 0.062, 0.05]
  const at = (i: number, [y, r]: number[]): XYZ => {
    const a = (i * 2 * Math.PI) / (flutes * 4)
    const q = r - cut[i % 4] * (r / 0.26)
    return [x + q * Math.sin(a), y, z + q * Math.cos(a)]
  }
  for (let j = 1; j < section.length; j++)
    for (let i = 0; i < flutes * 4; i++)
      f.quad(at(i, section[j - 1]), at(i + 1, section[j - 1]), at(i + 1, section[j]), at(i, section[j]))
}
// A curved recess bites into each long side. Its chord and depth come from the
// aerial photograph, its wall and door from A46147S and A46148S.
const bay = { from: -3.1, to: -8.5, sag: 1.9 }
const bite = (() => {
  const c = (bay.from - bay.to) / 2,
    r = (c * c + bay.sag * bay.sag) / (2 * bay.sag)
  return { r, x: sweden.half - bay.sag + r, z: (bay.from + bay.to) / 2, turn: Math.asin(c / r) }
})()
// Distance from the axis to the back of the parapet at a given z.
const parapet = 0.26
const cut = (z: number) => {
  const d = (bite.r + parapet) ** 2 - (z - bite.z) ** 2
  return d > 0 ? bite.x - Math.sqrt(d) : Infinity
}
const crown = sweden.wall + 0.88
function exedra(f: Form, s: number) {
  const { landing: g, half } = sweden
  const n = 30
  const at = (i: number, r: number, y: number): XYZ => {
    const a = (i / n - 0.5) * 2 * bite.turn
    return [s * (bite.x - r * Math.cos(a)), y, bite.z + r * Math.sin(a)]
  }
  const face = (a: XYZ, b: XYZ, c: XYZ, d: XYZ) => (s > 0 ? f.quad(a, b, c, d) : f.quad(b, a, d, c))
  const { r } = bite
  const ring = (inner: number, outer: number, y0: number, y1: number) => {
    for (let i = 0; i < n; i++) {
      // Hollow side, top, and the back above the roof.
      face(at(i + 1, inner, y0), at(i, inner, y0), at(i, inner, y1), at(i + 1, inner, y1))
      face(at(i + 1, inner, y1), at(i, inner, y1), at(i, outer, y1), at(i + 1, outer, y1))
      face(at(i, outer, y0), at(i + 1, outer, y0), at(i + 1, outer, y1), at(i, outer, y1))
      face(at(i, inner, y0), at(i + 1, inner, y0), at(i + 1, outer, y0), at(i, outer, y0))
    }
  }
  f.use('plaster', white)
  ring(r, r + parapet, 0.22, crown - 0.08)
  f.use('stone', band)
  ring(r - 0.01, r + parapet, -g, 0.22)
  f.use('plaster', white)
  ring(r - 0.07, r + parapet + 0.06, crown - 0.08, crown)
  // Square ends stand above the eaves with a thin moulded top.
  for (const z of [bay.from + 0.45, bay.to - 0.45]) {
    // The river wing carries its end out to its own wall.
    const out = s < 0 && z < bay.to ? sweden.wing : half
    const [x, w] = [(out + half - 1.5) / 2, out - half + 1.5]
    f.use('plaster', white)
    f.box(s * x, sweden.wall, z, w, crown - 0.08 - sweden.wall, 0.9, 0.012)
    f.box(s * x, crown - 0.08, z, w + 0.12, 0.08, 1.02, 0.01)
  }
  f.use('stone', stone)
  if (s < 0) {
    // The river side lies at ground level, with one fluted lamp by the wall.
    f.box(-half + 0.75, -g, bite.z, 2.3, 0.05, bay.from - bay.to - 0.02)
    const [x, z] = [-half - 0.55, bay.to + 0.42]
    f.use('plaster', white)
    f.lathe(
      x,
      z,
      [
        [-g, 0.2],
        [0.3, 0.17],
        [1.75, 0.14],
        [1.75, 0],
      ],
      40,
      0.09,
      10,
    )
    f.use('metal', iron)
    f.lathe(
      x,
      z,
      [
        [1.75, 0.13],
        [1.86, 0.17],
        [2, 0.34],
        [2.03, 0.34],
        [2.03, 0.3],
        [1.9, 0],
      ],
      24,
    )
    return
  }
  // Broad steps up to the door, with a bronze cauldron on each side.
  for (const [i, reach] of [2.25, 1.9, 1.55].entries())
    f.box(
      half - 1.3 + (reach + 1.3) / 2,
      -g + (i * g) / 3,
      bite.z,
      reach + 1.3,
      g / 3 + (i === 2 ? 0.004 : 0),
      bay.from - bay.to + 0.9 - i * 0.3,
      0.012,
    )
  for (const z of [bay.from + 0.2, bay.to - 0.2]) cauldron(f, half + 0.95, 0, z)
  // Tall dark door and the niche over it, towards the avenue only. Nothing
  // shows whether the river side had one.
  f.at(half - bay.sag + 0.27, 0, bite.z - 0.3, -90, () => {
    const [w, h] = [1.25, 3.75]
    f.use('metal', 0x4d4a45)
    f.box(0, 0.02, 0, 2 * w, h, 0.18, 0.012)
    f.use('metal', 0x5d5a54)
    for (const x of [-w, w]) f.box(x, 0.02, 0.12, 0.13, h + 0.1, 0.12, 0.01)
    f.box(0, h, 0.12, 2 * w + 0.13, 0.12, 0.12, 0.01)
    f.box(0, 0.02, 0.1, 0.05, h, 0.05)
    for (const x of [-0.55, 0.55])
      for (const [y, k] of [
        [0.24, 1.55],
        [2.02, 1.86],
      ]) {
        f.box(x, y, 0.1, 0.8, k, 0.03, 0.01)
        f.use('metal', 0x46433e)
        f.box(x, y + 0.09, 0.12, 0.62, k - 0.18, 0.02, 0.008)
        f.use('metal', 0x5d5a54)
      }
    f.use('plaster', white)
    f.box(0, h + 0.14, 0.13, 1.25, 0.09, 0.36, 0.012)
    f.use('plaster', 0xa9a69e)
    f.box(0, h + 0.23, -0.12, 0.86, 2.1, 0.1)
    f.use('plaster', white)
    for (const x of [-0.5, 0.5]) f.box(x, h + 0.23, -0.04, 0.14, 2.24, 0.14, 0.008)
    f.box(0, h + 2.33, -0.04, 0.86, 0.14, 0.14, 0.008)
    f.lathe(
      0,
      0.1,
      [
        [h + 0.23, 0.13],
        [h + 0.29, 0.09],
        [h + 0.36, 0.17],
        [h + 0.55, 0.23],
        [h + 0.68, 0.15],
        [h + 0.74, 0.2],
        [h + 0.75, 0.0],
      ],
      18,
    )
  })
}
// Bronze cauldron planted with greenery, its rams' heads turned along the wall.
function cauldron(f: Form, x: number, y: number, z: number) {
  const dark = 0x3b372f
  f.use('stone', 0x8b8a84)
  f.box(x, y, z, 0.62, 0.3, 0.62, 0.012)
  f.use('metal', dark)
  const o = y + 0.3
  f.lathe(
    x,
    z,
    [
      [o, 0.3],
      [o + 0.05, 0.31],
      [o + 0.1, 0.2],
      [o + 0.16, 0.24],
      [o + 0.28, 0.34],
      [o + 0.36, 0.33],
      [o + 0.4, 0.27],
      [o + 0.62, 0.36],
      [o + 0.92, 0.47],
      [o + 0.96, 0.52],
      [o + 1.02, 0.53],
      [o + 1.04, 0.49],
      [o + 0.96, 0.43],
      [o + 0.95, 0],
    ],
    36,
  )
  for (const s of [-1, 1]) {
    f.tube(
      Array.from({ length: 15 }, (_, i): XYZ => {
        const a = (i / 14) * 1.75 * Math.PI - 0.5
        return [
          x + 0.02 * Math.cos(i),
          o + 1.02 + 0.13 * Math.sin(a),
          z + s * (0.56 + 0.12 * Math.cos(a)),
        ]
      }),
      (t) => 0.055 - 0.03 * t,
      7,
    )
    f.tube(
      [
        [x, o + 0.66, z + s * 0.38],
        [x, o + 0.84, z + s * 0.5],
        [x, o + 0.98, z + s * 0.54],
      ],
      0.05,
      7,
    )
  }
  for (let i = 0; i < 90; i++) {
    const a = f.random() * 2 * Math.PI,
      r = 0.42 * Math.sqrt(f.random())
    f.leaf(
      [x + r * Math.cos(a), o + 0.98 + 0.26 * f.random() * (1.2 - r), z + r * Math.sin(a)],
      new Vector3(Math.cos(a), 1.1, Math.sin(a)).normalize(),
      0.12,
      [0x3f5a2c, 0x56733a, 0x31491f],
    )
  }
}
// Tall window with a round one over it, two to a side as in A73813X.
function roomWindows(f: Form, s: number) {
  const face = s < 0 ? sweden.wing : sweden.half - 0.1
  f.use('stone', band)
  f.box(
    s * (face - 0.1),
    -sweden.landing,
    (bay.to - sweden.length) / 2,
    0.212,
    sweden.landing + 0.22,
    sweden.length + bay.to + 0.01,
  )
  for (const z of [-10.2, -17])
    f.at(s * (face + 0.004), 0, z, -s * 90, () => {
      f.use('glass', 0x20272a)
      f.box(0, 0.3, 0, 1, 3.3, 0.012)
      const disc: number[][] = []
      for (let i = 0; i < 28; i++)
        disc.push([0.5 * Math.cos((i * Math.PI) / 14), 4.62 + 0.5 * Math.sin((i * Math.PI) / 14)])
      f.slab(disc, -0.01, 0.02)
      f.use('plaster', white)
      for (const x of [-0.55, 0.55]) f.box(x, 0.22, 0.01, 0.1, 3.48, 0.06)
      f.box(0, 3.6, 0.01, 1.2, 0.1, 0.06)
      f.box(0, 0.22, 0.03, 1.3, 0.09, 0.14)
      const rim: XYZ[] = []
      for (let i = 0; i <= 28; i++)
        rim.push([0.53 * Math.cos((i * Math.PI) / 14), 4.62 + 0.53 * Math.sin((i * Math.PI) / 14), 0.02])
      f.tube(rim, 0.045, 6)
      f.use('metal', iron)
      f.box(0, 0.3, 0.02, 0.035, 3.3, 0.03)
      for (const y of [1.1, 1.92, 2.74]) f.box(0, y, 0.02, 1, 0.028, 0.03)
      f.box(0, 4.12, 0.015, 0.028, 1, 0.02)
      f.box(0, 4.6, 0.015, 1, 0.028, 0.02)
    })
}
// Low dark roof in ribbed sheets with two lights in it, all from the aerial.
function roof(f: Form) {
  const { half, wall, wing, length } = sweden
  const y = wall + 0.17
  const eave = half + 0.68,
    river = wing + 0.72
  const deck = {
    from: 0.62,
    to: -length - 0.45,
    y,
    rise: 0.44,
    hip: 1.7,
    edge: (s: number, z: number) => {
      const out = s < 0 && z < bay.to ? river : eave
      return z < bay.from && z > bay.to ? Math.min(out, cut(z)) : out
    },
    turns: [...Array.from({ length: 17 }, (_, i) => bay.to + ((bay.from - bay.to) * i) / 16)],
  }
  ribbedRoof(f, deck)
  // Square light on the crossing of the two recesses.
  f.use('zinc', flashing)
  f.box(0, y + 0.3, bite.z + 0.7, 3.1, 0.42, 2, 0.01)
  f.use('metal', 0xd4d6d2)
  f.box(0, y + 0.72, bite.z + 0.7, 2.96, 0.05, 1.86, 0.01)
  f.use('plaster', 0xf0f1ee)
  for (let i = 0; i < 5; i++) f.box((i - 2) * 0.58, y + 0.77, bite.z + 0.7, 0.55, 0.02, 1.76)
  // Oblong light across the last room.
  f.use('zinc', flashing)
  f.box(-1.3, y + 0.18, -17.2, 4.5, 0.36, 1.36, 0.01)
  f.use('plaster', 0xf0f1ee)
  for (let i = 0; i < 7; i++) f.box(-1.3 + (i - 3) * 0.61, y + 0.54, -17.2, 0.58, 0.03, 1.16)
}
function portico(f: Form) {
  const { half, landing: g, wall, back, length } = sweden
  const pier = 0.69
  const [door, high] = [0.635, 3.88]
  // Lower body behind the portico, split around the open hall. A wing steps
  // out on the river side.
  f.use('plaster', white)
  const deep = 4
  const { from, to } = bay
  // Core around the open hall, clear of the two curved recesses.
  f.box(0, high, (from + to) / 2, 6.6, wall - high, from - to, 0)
  for (const s of [-1, 1]) f.box(s * 2.3, -g, (from + to) / 2, 2, high + g, from - to)
  f.box(0, -g, (back - deep + to) / 2, 2.7, high + g, back - deep - to)
  // Exhibition rooms, stepped out towards the river.
  const { wing } = sweden,
    middle = (half - 0.1 - wing) / 2
  f.box(middle, -g, (to - length) / 2, half - 0.1 + wing, wall + g, length + to, 0.02)
  f.box(0, -g, (back + from) / 2 - 0.1, 2 * half - 0.3, 0.6, 0.4)
  // Blue recess with its doorway cut through.
  f.use('plaster', blue)
  for (const s of [-1, 1]) {
    f.box((s * (half - pier + door)) / 2, 0.22, back - 0.15, half - pier - door, wall - 0.22, 0.3)
    f.quad(
      s < 0 ? [-half + pier, 0.22, -0.7] : [half - pier, 0.22, back],
      s < 0 ? [-half + pier, 0.22, back] : [half - pier, 0.22, -0.7],
      s < 0 ? [-half + pier, wall, back] : [half - pier, wall, -0.7],
      s < 0 ? [-half + pier, wall, -0.7] : [half - pier, wall, back],
    )
  }
  f.box(0, high, back - 0.15, 2 * door, wall - high, 0.3)
  f.use('stone', band)
  for (const s of [-1, 1])
    f.box((s * (half - pier + door + 0.2)) / 2, 0, back - 0.14, half - pier - door - 0.2, 0.22, 0.3)
  // Square piers and the long side walls.
  for (const s of [-1, 1]) {
    f.use('plaster', white)
    f.box(s * (half - pier / 2), 0.22, -0.35, pier, wall - 0.22, 0.7, 0.012)
    f.box(s * (half - 0.1), 0.22, -1.65, 0.2, wall - 0.22, 1.9)
    f.box(s * (half - 0.05), 0.22, back - 0.55, 0.2, wall - 0.22, 0.9, 0.02)
    f.use('stone', band)
    f.box(s * (half - pier / 2), -g, -0.35, pier + 0.012, g + 0.22, 0.712)
    f.box(s * (half - 0.1), -g, -1.65, 0.212, g + 0.22, 1.9)
  }
  for (const s of [-1, 1]) roomWindows(f, s)
  // Small window high in the plain west wall, seen from the air.
  f.at(0, 0, -length, 180, () => {
    f.use('plaster', 0xc9c6be)
    f.box(-2.7, 3.55, 0, 1.1, 0.8, 0.03)
    f.use('glass', 0x20272a)
    f.box(-2.7, 3.62, 0.012, 0.94, 0.66, 0.02)
  })
  // Beam, ceiling and the thin dark roof reaching well past the walls.
  f.use('plaster', white)
  f.box(0, wall, (back - 0.1) / 2, 2 * half, 0.14, -back + 0.1)
  f.box(0, wall - 0.12, -0.3, 2 * half, 0.2, 0.6, 0.01)
  f.use('plaster', 0xd8d8d6)
  f.box(0, wall + 0.12, -1.15, 2 * half + 1.1, 0.05, 3.3)
  roof(f)
  // Slender fluted shafts under broad rolled capitals.
  for (const s of [-1, 1]) {
    const x = s * 1.952,
      z = -0.32
    f.use('plaster', white)
    fluted(f, x, z, [
      [0, 0.268],
      [2.4, 0.266],
      [5.2, 0.252],
      [6.4, 0.242],
    ])
    f.lathe(
      x,
      z,
      [
        [6.38, 0.245],
        [6.41, 0.27],
        [6.45, 0.27],
        [6.48, 0.245],
        [6.5, 0.245],
      ],
      28,
    )
    f.box(x, 6.63, z, 0.86, 0.12, 0.62, 0.02)
    for (const k of [-1, 1]) {
      const c = x + k * 0.38
      const roll: number[][] = []
      for (let i = 0; i < 20; i++)
        roll.push([
          c + 0.135 * Math.cos((i * Math.PI) / 10),
          6.615 + 0.135 * Math.sin((i * Math.PI) / 10),
        ])
      f.slab(roll, z - 0.33, 0.66, [], true)
      // The scroll is a raised coil on both ends of the roll.
      for (const end of [-1, 1]) {
        const coil: XYZ[] = []
        for (let i = 0; i <= 26; i++) {
          const t = i / 26,
            a = k * (t * 4.2 * Math.PI) + Math.PI / 2
          coil.push([
            c + (0.12 - 0.1 * t) * Math.cos(a),
            6.615 + (0.12 - 0.1 * t) * Math.sin(a),
            z + end * 0.33,
          ])
        }
        f.tube(coil, 0.011, 4)
      }
    }
    f.box(x, 6.5, z, 0.66, 0.1, 0.5, 0.02)
  }
  // Doorway, its white surround, dark hall and one leaf folded inwards.
  f.use('plaster', white)
  for (const s of [-1, 1]) f.box(s * (door + 0.1), 0, back + 0.02, 0.2, high + 0.2, 0.1, 0.01)
  f.box(0, high, back + 0.02, 2 * door, 0.2, 0.1, 0.01)
  f.use('plaster', 0x3f3c38)
  const far = back - 3.9
  f.quad([-1.29, 0, far], [1.29, 0, far], [1.29, high, far], [-1.29, high, far])
  f.quad([-door, 0, back], [-1.29, 0, far], [-1.29, high, far], [-door, high, back])
  f.quad([1.29, 0, far], [door, 0, back], [door, high, back], [1.29, high, far])
  f.use('stone', 0x6d6963)
  f.quad([-door, 0.012, back + 0.1], [door, 0.012, back + 0.1], [1.29, 0.012, far], [-1.29, 0.012, far])
  f.at(door, 0, back - 0.05, 98, () =>
    f.at(0, 0, 0, 0, () => {
      f.use('metal', 0x5b554b)
      for (const x of [-0.6, -0.03]) f.box(x, 0.02, 0, 0.06, high - 0.06, 0.05)
      for (let i = 0; i < 4; i++) f.box(-0.315, 0.02 + (i * (high - 0.12)) / 3, 0, 0.6, 0.06, 0.05)
      f.use('glass', 0x23282a)
      f.box(-0.315, 0.05, 0, 0.55, high - 0.1, 0.012)
    }),
  )
}

const bronze = 0x9a8573
// Winged youths stoop to girls kneeling on rocks. Low relief in fired clay,
// the outer pair diving and the inner pair in level flight.
function pair(f: Form, x: number, y: number, z: number, side: number, dive: boolean) {
  const limb = (a: XYZ, b: XYZ, r: number, R: number): Limb => [
    [side * a[0], a[1], a[2]],
    [side * b[0], b[1], b[2]],
    r,
    R,
  ]
  const flight: Limb[] = dive
    ? [
        limb([-0.14, 0.87, 0.03], [0.1, 0.8, 0.045], 0.062, 0.062),
        limb([-0.14, 0.87, 0.03], [-0.13, 0.65, 0.04], 0.062, 0.04),
        limb([-0.13, 0.65, 0.04], [-0.29, 0.47, 0.025], 0.036, 0.022),
        limb([-0.29, 0.47, 0.025], [-0.29, 0.37, 0.03], 0.024, 0.014),
        limb([0.2, 0.67, 0.06], [0.21, 0.66, 0.06], 0.047, 0.047),
        limb([0.08, 0.77, 0.05], [0.04, 0.6, 0.06], 0.03, 0.022),
        limb([0.04, 0.6, 0.06], [0.12, 0.5, 0.05], 0.022, 0.015),
        limb([0.14, 0.76, 0.05], [0.27, 0.55, 0.05], 0.028, 0.016),
      ]
    : [
        limb([0.06, 0.6, 0.03], [-0.1, 0.74, 0.045], 0.056, 0.06),
        limb([0.06, 0.6, 0.03], [0.14, 0.44, 0.045], 0.055, 0.034),
        limb([0.14, 0.44, 0.045], [0.28, 0.54, 0.025], 0.032, 0.015),
        limb([0.05, 0.6, 0.02], [0, 0.46, 0.03], 0.05, 0.03),
        limb([0, 0.46, 0.03], [0.14, 0.43, 0.02], 0.03, 0.015),
        limb([-0.2, 0.78, 0.06], [-0.2, 0.79, 0.06], 0.045, 0.045),
        limb([-0.12, 0.75, 0.05], [-0.26, 0.67, 0.06], 0.026, 0.02),
        limb([-0.26, 0.67, 0.06], [-0.27, 0.8, 0.05], 0.018, 0.013),
      ]
  // Ribbed membranes fan from the shoulder.
  for (let i = 0; i < 7; i++) {
    const t = i / 6
    const a = dive ? 2.62 + 0.62 * t : 1.15 - 1.35 * t,
      l = dive ? 0.36 - 0.05 * t : 0.3 - 0.04 * Math.abs(t - 0.4)
    const root: XYZ = dive ? [0.06, 0.84, 0.02] : [-0.07, 0.75, 0.02]
    flight.push(limb(root, [root[0] + l * Math.cos(a), root[1] + l * Math.sin(a), 0.012], 0.02, 0.029))
  }
  const o = dive ? 0.16 : -0.14
  const girl: Limb[] = [
    limb([o - 0.03, 0.04, 0.02], [o + 0.01, 0.2, 0.02], 0.125, 0.085),
    limb([o + 0.06, 0.02, 0.05], [o - 0.12, 0.02, 0.05], 0.055, 0.045),
    limb([o + 0.1, 0.04, 0.03], [o + 0.05, 0.16, 0.03], 0.09, 0.06),
    limb([o - 0.11, 0.05, 0.03], [o - 0.07, 0.24, 0.02], 0.08, 0.05),
    limb([o - 0.01, 0.2, 0.04], [o, 0.32, 0.045], 0.08, 0.062),
    limb([o + 0.02, 0.42, 0.05], [o + 0.02, 0.43, 0.05], 0.046, 0.046),
    limb([o + 0.02, 0.2, 0.07], [o + 0.13, 0.2, 0.07], 0.046, 0.034),
    limb([o + 0.13, 0.2, 0.07], [o + 0.12, 0.06, 0.07], 0.034, 0.022),
    limb([o - 0.06, 0.32, 0.05], [o - 0.12, 0.22, 0.07], 0.027, 0.02),
    limb([o - 0.12, 0.22, 0.07], [o, 0.17, 0.09], 0.02, 0.014),
  ]
  f.use('stone', bronze)
  sculpt(f, flight, [x, y, z], 1.22, 0.0165)
  sculpt(f, girl, [x, y, z], 1.22, 0.0175, {
    hem: 0,
    top: 0.24,
    rise: side * 0.3,
    sag: 0,
    count: 0,
    depth: 0.011,
    pleats: 15,
  })
  f.box(x, y - 0.04, z + 0.05, 0.84, 0.035, 0.15, 0.008)
  f.box(x, y - 0.075, z + 0.05, 0.72, 0.035, 0.12, 0.008)
  f.box(x, y - 0.11, z + 0.05, 0.6, 0.035, 0.09, 0.008)
}

function dressing(f: Form) {
  const { back } = sweden
  for (const [x, side, dive] of [
    [-3.45, 1, true],
    [-1.5, -1, false],
    [1.45, 1, false],
    [3.52, 1, false],
  ] as const)
    pair(f, x, 1.93, back, side, dive)
  // The draped figure over the door raises a cup in one hand.
  f.use('stone', 0xe9e0c9)
  const robe = standing(
    [
      [-0.17, 0.77, 0.03],
      [0.14, 0.67, 0.02],
    ],
    [
      [-0.2, 0.89, 0.03],
      [0.21, 0.55, 0.02],
    ],
  )
  robe.push(
    [[0, 0.74, -0.02], [0, 0.04, 0], 0.088, 0.098],
    [[-0.05, 0.6, 0], [-0.07, 0.04, 0.01], 0.06, 0.06],
    [[0.05, 0.6, 0], [0.07, 0.04, 0.01], 0.06, 0.06],
    [[-0.2, 0.93, 0.03], [-0.2, 0.96, 0.03], 0.014, 0.03],
  )
  sculpt(f, robe, [0, 4.36, back - 0.02], 2.14, 0.0155, {
    hem: 0.04,
    top: 0.5,
    rise: 0,
    sag: 0,
    count: 0,
    depth: 0.0075,
    pleats: 26,
  })
  f.box(0, 4.3, back + 0.08, 0.86, 0.06, 0.24, 0.01)
  f.box(0, 4.22, back + 0.08, 0.98, 0.08, 0.28, 0.01)
  // Pale carved bowls between the columns and the piers.
  for (const s of [-1, 1]) {
    const x = s * 3.33,
      z = -0.3
    f.use('stone', 0xefe9db)
    f.box(x, 0, z, 0.42, 0.06, 0.42, 0.01)
    f.lathe(
      x,
      z,
      [
        [0.06, 0.18],
        [0.1, 0.17],
        [0.15, 0.13],
        [0.2, 0.2],
        [0.34, 0.34],
        [0.52, 0.42],
        [0.68, 0.445],
        [0.74, 0.47],
        [0.79, 0.47],
        [0.79, 0.41],
        [0.55, 0.37],
        [0.5, 0],
      ],
      36,
    )
    const around = (a: number, y: number, out = 0.012): XYZ => {
      const r = 0.2 + 0.245 * Math.sin(((y - 0.2) / 0.48) * (Math.PI / 2)) + out
      return [x + r * Math.sin(a), y, z + r * Math.cos(a)]
    }
    for (let i = 0; i < 9; i++) {
      const a = (i * 2 * Math.PI) / 9
      const loop: XYZ[] = []
      for (let k = 0; k <= 10; k++)
        loop.push(around(a + (k / 10) * 0.7, 0.66 - 0.17 * Math.sin((k / 10) * Math.PI)))
      f.tube(loop, (t) => 0.012 + 0.016 * Math.sin(t * Math.PI), 6)
      const stem: XYZ[] = []
      for (let k = 0; k <= 8; k++)
        stem.push(around(a + 0.35 + 0.16 * Math.sin(k * 0.9), 0.24 + k * 0.034))
      f.tube(stem, (t) => 0.024 - 0.014 * t, 6)
      f.lathe(
        ...([around(a, 0.66)[0], around(a, 0.66)[2]] as [number, number]),
        [
          [0.62, 0],
          [0.63, 0.03],
          [0.67, 0.042],
          [0.71, 0.03],
          [0.72, 0],
        ],
        8,
      )
    }
    // Black funnel lamps on white posts against the side walls.
    const X = s * 4.36
    f.use('plaster', white)
    f.lathe(
      X,
      -1.55,
      [
        [0, 0.1],
        [0.05, 0.1],
        [0.05, 0.072],
        [1.92, 0.066],
        [1.92, 0],
      ],
      16,
    )
    f.use('metal', iron)
    f.lathe(
      X,
      -1.55,
      [
        [1.92, 0.035],
        [1.99, 0.04],
        [2.27, 0.29],
        [2.31, 0.3],
        [2.31, 0.26],
        [2.05, 0],
      ],
      24,
    )
  }
}

// An iron cup on a small foot. coursBeds.ts plants it.
export const swedishPots = { x: -5.02, rows: [3.5, 5.55, 7.7, 10.1, 12.7, 14.6], soil: 0.4 }
export function ironPot(f: Form, x: number, y: number, z: number) {
  f.use('metal', 0x1f1f21)
  f.lathe(
    x,
    z,
    [
      [0, 0.105],
      [0.025, 0.11],
      [0.045, 0.075],
      [0.075, 0.07],
      [0.1, 0.105],
      [0.15, 0.15],
      [0.22, 0.174],
      [0.32, 0.18],
      [0.39, 0.186],
      [0.42, 0.206],
      [0.435, 0.206],
      [0.435, 0.178],
      [0.36, 0.165],
      [0.36, 0],
    ].map(([h, r]) => [y + h, r]),
    24,
  )
  // A stubby lug stands on the rim at either side. A45691.
  for (const s of [-1, 1])
    f.tube(
      [
        [x + 0.142 * s, y + 0.41, z + 0.152 * s],
        [x + 0.148 * s, y + 0.442, z + 0.158 * s],
        [x + 0.156 * s, y + 0.442, z + 0.166 * s],
        [x + 0.152 * s, y + 0.405, z + 0.162 * s],
      ],
      0.009,
      6,
    )
  f.use('wood', 0x2e241b)
  f.lathe(
    x,
    z,
    [
      [y + 0.4, 0.172],
      [y + 0.405, 0],
    ],
    16,
  )
}
// Clipped box in a moulded terracotta tub.
export function tub(f: Form, x: number, y: number, z: number) {
  f.use('stone', 0x6a4d3c)
  f.lathe(
    x,
    z,
    [
      [0, 0.33],
      [0.05, 0.35],
      [0.4, 0.42],
      [0.44, 0.45],
      [0.5, 0.47],
      [0.55, 0.45],
      [0.55, 0.4],
      [0.46, 0.38],
      [0.46, 0],
    ].map(([h, r]) => [y + h, r]),
    32,
  )
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.3
    for (const s of [-1, 1]) {
      const curl: XYZ[] = []
      for (let k = 0; k <= 8; k++) {
        const b = a + s * 0.24 * Math.sin((k / 8) * 2.6),
          h = 0.1 + k * 0.032,
          r = 0.355 + h * 0.17
        curl.push([x + r * Math.sin(b), y + h, z + r * Math.cos(b)])
      }
      f.tube(curl, 0.014, 5)
    }
  }
  f.ball(x, y + 0.86, z, 0.47, 4200, [0x5c6c2e, 0x6b7a35, 0x4f5e29, 0x7a8740], 0.032)
}
// Ankle-high clipped box, leaf by leaf over a dark core.
// Edging of the lawn along the avenue, turning the corner to the door (A46147S).
export const edging: [number, number][] = [
  [9.62, 17.3],
  [9.75, 7.4],
  [9.72, 1.3],
  [9.4, 0.5],
  [8.95, -0.9],
  [8.62, -1.85],
  [8.1, -2.2],
  [6.85, -2.45],
  [5.6, -2.6],
]
function hedge(f: Form, x0: number, x1: number, z: number, y: number) {
  f.use('wood', 0x2f3d20)
  f.box((x0 + x1) / 2, y, z, x1 - x0 - 0.06, 0.13, 0.1, 0.04)
  const count = Math.round((x1 - x0) * 900)
  for (let i = 0; i < count; i++) {
    const a = f.random() * Math.PI
    const out = new Vector3((f.random() - 0.5) * 0.5, Math.sin(a), Math.cos(a))
    f.leaf(
      [
        x0 + f.random() * (x1 - x0),
        y + 0.02 + (0.13 + 0.07 * f.random()) * Math.sin(a) + 0.015 * f.random(),
        z + (0.07 + 0.06 * f.random()) * Math.cos(a),
      ],
      out,
      0.034,
      [0x4c5c2c, 0x5f7036, 0x3b4a24, 0x6d7a42],
    )
  }
}
function bench(f: Form, x: number, y: number, z: number, bearing: number) {
  f.at(x, y, z, bearing, () => {
    f.use('metal', 0x2a2e2b)
    for (const s of [-0.95, 0, 0.95]) {
      f.box(s, 0, 0.02, 0.05, 0.42, 0.06)
      f.bar([s, 0, -0.32], [s, 0.42, -0.2], 0.05)
      f.bar([s, 0.4, -0.22], [s, 0.9, -0.36], 0.045)
    }
    f.use('wood', 0x3b3a30)
    for (let i = 0; i < 4; i++) f.box(0, 0.42, 0.05 - i * 0.1, 2.3, 0.035, 0.085, 0.006)
    for (const h of [0.6, 0.78]) f.box(0, h, -0.27 - (h - 0.55) * 0.28, 2.3, 0.1, 0.035, 0.006)
  })
}

function forecourt(f: Form) {
  const { landing, pool } = sweden
  const g = -landing
  // Four worn risers from the landing down to the paving.
  f.use('stone', stone)
  f.box(0, -0.13, -1.05, 2 * (sweden.half - 0.7), 0.13, 2.3, 0.012)
  const steps = 3
  for (let i = 0; i <= steps; i++) {
    const y = g + ((steps - i) * landing) / (steps + 1)
    f.box(-0.2, y, 0.25 + i * 0.17, 9.05 + i * 0.36, landing / (steps + 1), 1.0 + i * 0.36, 0.014)
  }
  // swedenGrounds.ts lays the slabs around the basin.
  const top = g + 0.1
  // Basin walls, seen above and through the water.
  f.use('stone', 0x6d6a5e)
  const [w, d, cx, cz] = [
    pool.right - pool.left,
    pool.far - pool.near,
    (pool.left + pool.right) / 2,
    (pool.near + pool.far) / 2,
  ]
  f.box(pool.left - 0.05, g - 0.5, cz, 0.1, 0.52, d)
  f.box(pool.right + 0.05, g - 0.5, cz, 0.1, 0.52, d)
  f.box(cx, g - 0.5, pool.near - 0.05, w, 0.52, 0.1)
  f.box(cx, g - 0.5, pool.far + 0.05, w, 0.52, 0.1)
  // The Näfveqvarn iron urn between the two pavilions.
  const [ux, uz] = [-0.17, 16.95]
  f.use('stone', stone)
  f.box(ux, top - 0.02, uz, 1.42, 0.2, 2.2, 0.018)
  f.at(ux, top + 0.18, uz, 0, () => {
    f.use('metal', iron)
    f.box(0, 0, 0, 0.9, 0.1, 0.9, 0.02)
    f.box(0, 0.1, 0, 0.84, 0.06, 0.84, 0.02)
    f.box(0, 0.16, 0, 0.76, 0.55, 0.76, 0.012)
    f.box(0, 0.71, 0, 0.82, 0.05, 0.82, 0.015)
    f.box(0, 0.76, 0, 0.87, 0.045, 0.87, 0.015)
    for (let k = 0; k < 4; k++)
      f.at(0, 0, 0, k * 90, () => {
        const swag: XYZ[] = []
        for (let i = 0; i <= 12; i++)
          swag.push([-0.3 + i * 0.05, 0.64 - 0.13 * Math.sin((i * Math.PI) / 12), 0.388])
        f.tube(swag, (t) => 0.012 + 0.016 * Math.sin(t * Math.PI), 6)
        for (const s of [-1, 1]) f.box(s * 0.33, 0.2, 0.38, 0.03, 0.46, 0.02)
      })
    const y = 0.805
    f.lathe(
      0,
      0,
      [
        [0, 0.25],
        [0.04, 0.25],
        [0.07, 0.17],
        [0.12, 0.12],
        [0.17, 0.14],
        [0.22, 0.24],
        [0.36, 0.35],
        [0.55, 0.41],
        [0.74, 0.42],
        [0.8, 0.41],
        [0.84, 0.36],
        [0.9, 0.3],
        [0.95, 0.31],
        [0.98, 0.36],
        [1.01, 0.36],
        [1.01, 0.31],
        [1.04, 0.2],
        [1.08, 0.07],
        [1.12, 0.05],
        [1.16, 0.08],
        [1.22, 0.075],
        [1.28, 0],
      ].map(([h, r]) => [h + y, r]),
      40,
    )
    // Figures circle the drum between two raised cords.
    for (const h of [0.42, 0.79]) {
      const cord: XYZ[] = []
      const r = h > 0.5 ? 0.415 : 0.378
      for (let i = 0; i <= 28; i++)
        cord.push([r * Math.sin((i * Math.PI) / 14), y + h, r * Math.cos((i * Math.PI) / 14)])
      f.tube(cord, 0.012, 5)
    }
    for (let i = 0; i < 14; i++)
      f.at(0, y, 0, (i * 360) / 14, () => {
        const z = 0.415
        const s = i % 2 ? 1 : -1
        f.tube(
          [
            [0, 0.47, z],
            [0.015 * s, 0.58, z + 0.004],
            [0, 0.68, z + 0.006],
          ],
          0.022,
          6,
        )
        f.tube(
          [
            [0, 0.66, z],
            [0.06 * s, 0.7, z - 0.004],
            [0.075 * s, 0.75, z - 0.006],
          ],
          0.01,
          5,
        )
        f.tube(
          [
            [0, 0.72, z + 0.004],
            [0, 0.745, z + 0.004],
          ],
          0.02,
          6,
        )
      })
    for (const s of [-1, 1])
      f.tube(
        [
          [s * 0.4, y + 0.62, 0],
          [s * 0.52, y + 0.68, 0],
          [s * 0.54, y + 0.8, 0],
          [s * 0.45, y + 0.87, 0],
          [s * 0.35, y + 0.82, 0],
        ],
        0.026,
        8,
      )
  })
  // Geraniums line the lawn, small iron jars stand opposite.
  for (const z of swedishPots.rows) {
    ironPot(f, swedishPots.x, g + 0.06, z)
    if (z > 5) {
      f.use('metal', iron)
      f.lathe(
        -4.72,
        z - 1.05,
        [
          [g, 0.02],
          [g + 0.13, 0.075],
          [g + 0.13, 0],
        ],
        4,
      )
    }
  }
  for (const z of [4.6, 8.62, 13]) {
    f.use('metal', 0x2b2422)
    f.lathe(
      4.25,
      z,
      [
        [top, 0.17],
        [top + 0.04, 0.16],
        [top + 0.09, 0.11],
        [top + 0.2, 0.2],
        [top + 0.32, 0.23],
        [top + 0.42, 0.2],
        [top + 0.47, 0.12],
        [top + 0.51, 0.12],
        [top + 0.54, 0.17],
        [top + 0.54, 0.1],
        [top + 0.4, 0],
      ],
      24,
    )
    for (const s of [-1, 1])
      f.tube(
        [
          [4.25 + s * 0.21, top + 0.36, z],
          [4.25 + s * 0.29, top + 0.43, z],
          [4.25 + s * 0.2, top + 0.46, z],
        ],
        0.014,
        5,
      )
  }
  for (const x of [5.24, -5]) tub(f, x, g, 21.65)
  // The low box edging of the long grass and the path that crosses it. The
  // grass is in swedenGrounds.ts.
  hedge(f, -10.5, 4.5, 21.05, g)
  hedge(f, 5.9, 11, 21.05, g)
  for (const [i, [x1, z1]] of edging.slice(1).entries()) {
    const [x0, z0] = edging[i]
    const long = Math.hypot(x1 - x0, z1 - z0)
    f.at((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(z1 - z0, x1 - x0) / (Math.PI / 180), () =>
      hedge(f, -long / 2 - 0.05, long / 2 + 0.05, 0, g),
    )
  }
  // Folding iron guards at the ends of the steps.
  f.use('metal', iron)
  for (const [x, z, w] of [
    [-5.02, 1.6, 1.5],
    [4.95, 1.9, 1.5],
  ])
    f.at(x, g, z, 75, () => {
      for (let i = 0; i < 5; i++)
        for (const s of [-1, 1]) {
          const c = -w / 2 + (i + 0.5) * (w / 5)
          f.bar([c - (s * w) / 10, 0.02, 0], [c + (s * w) / 10, 0.36, 0], 0.028, 0.008)
        }
      f.bar([-w / 2, 0.36, 0], [w / 2, 0.36, 0], 0.012)
    })
  bench(f, 7.6, g, 9.5, -90)
  bench(f, 7.6, g, 13.4, -90)
  // It turns its back to the lawn, beside the cauldron at the avenue door.
  bench(f, 8.1, g, -2.95, 193)
  // Bare pine mast at the edge of the paving, its rope made fast at chest height
  // (A45526). A tub hides the foot and the picture cuts off the top.
  f.use('wood', 0x876a50)
  f.at(sweden.mast.x, 0, sweden.mast.z, 0, () => {
    f.lathe(
      0,
      0,
      [
        [g, 0.115],
        [4, 0.105],
        [9, 0.085],
        [12.6, 0.062],
      ],
      16,
    )
    f.lathe(
      0,
      0,
      [
        [12.6, 0.05],
        [12.63, 0.1],
        [12.72, 0.12],
        [12.81, 0.1],
        [12.84, 0.01],
      ],
      12,
    )
    f.use('metal', iron)
    f.box(0.13, 0.7, 0, 0.05, 0.16, 0.03, 0.008)
    f.use('wood', 0xb8a78a)
    f.bar([0.15, 0.78, 0], [0.09, 12.58, 0], 0.011)
    f.bar([0.15, 0.78, 0.03], [0.09, 12.58, 0.03], 0.011)
    for (let i = 0; i < 4; i++) f.box(0.15, 0.7 + i * 0.035, 0, 0.045, 0.02, 0.09, 0.008)
  })
  // Milles bronze on the north lawn, arms flung up above a coiled tail.
  f.at(7.83, g, 2.03, -10, () => {
    f.use('stone', 0xd3c9b6)
    f.box(0, 0, 0, 0.6, 0.92, 0.44, 0.015)
    const triton: Limb[] = [
      [[0, 0.4, 0], [0, 0.6, 0.02], 0.085, 0.075],
      [[0, 0.6, 0.02], [0, 0.74, 0.01], 0.075, 0.095],
      [[-0.1, 0.77, 0], [0.1, 0.77, 0], 0.045, 0.045],
      [[0, 0.8, 0], [0.01, 0.87, 0.02], 0.04, 0.035],
      [[0.01, 0.92, 0.03], [0.01, 0.95, 0.01], 0.058, 0.062],
      [[-0.12, 0.78, 0], [-0.24, 0.72, 0.05], 0.042, 0.034],
      [[-0.24, 0.72, 0.05], [-0.22, 0.94, 0.06], 0.034, 0.024],
      [[-0.22, 0.94, 0.06], [-0.17, 1.02, 0.06], 0.026, 0.016],
      [[0.12, 0.78, 0], [0.27, 0.7, 0.05], 0.042, 0.034],
      [[0.27, 0.7, 0.05], [0.3, 0.88, 0.06], 0.034, 0.024],
    ]
    for (let i = 0; i < 15; i++) {
      const at = (t: number): XYZ => [
        0.23 * Math.cos(t * 0.72 + 1.9) + 0.02 * t * 0.4,
        0.4 - t * 0.021,
        0.2 * Math.sin(t * 0.72 + 1.9),
      ]
      triton.push([i ? at(i) : [0, 0.42, 0], at(i + 1), 0.115 - 0.004 * i, 0.111 - 0.004 * i])
    }
    triton.push(
      [[0.3, 0.12, 0.08], [0.46, 0.3, 0.08], 0.04, 0.03],
      [[0.46, 0.3, 0.08], [0.6, 0.4, 0.02], 0.03, 0.012],
      [[0.46, 0.3, 0.08], [0.6, 0.27, 0.14], 0.03, 0.012],
    )
    f.use('stone', 0x86a497)
    sculpt(f, triton, [0, 0.93, 0], 1.18, 0.018)
  })
}
export function swedenPavilion(f: Form) {
  portico(f)
  for (const s of [-1, 1]) exedra(f, s)
  dressing(f)
  forecourt(f)
  return f
}
