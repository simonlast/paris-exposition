import { CatmullRomCurve3, Vector3 } from 'three'
import { sculpt, standing, type Limb } from './figure.ts'
import { Form, type XYZ } from './form.ts'
import { flashing, ribbedRoof } from './roof.ts'

// Pavillon de la Suède, Carl Bergsten. Fitted jointly to A45526 and A45691.
// x runs right across the portico, y = 0 is its landing, z = 0 the pier face
// and the forecourt opens along +z towards Poland. The 10.81 m plan width
// sets the scale. See research/atlas/cours-la-reine.md.
export const sweden = {
  half: 5.405,
  // From y = 0, the level the walls are read from, down to the lawn. The floor of the porch lies `floor`
  // lower than that: both solved from the feet of the columns, the three steps, the paving and the
  // corners of the basin in A45691 and A45526 together, to a pixel or two.
  landing: 0.73,
  floor: 0.12,
  wall: 6.87,
  back: -2.1,
  // To the west wall. Its eave falls on z = -22.23 in A-144_0025 and D-117_0024 alike.
  length: 21.78,
  pool: { left: -2.45, right: 2.36, near: 2.55, far: 14.97 },
  paving: { half: 4.62, far: 18.6 },
  mast: { x: 4.84, z: 10.5 },
}
// West, east, north and south edges of the grass.
const verge = sweden.paving.half + 0.02
export const lawns: [number, number, number, number][] = [
  // Clear of the pier and of the steps, or blades of grass stand on the treads.
  [-10.5, -5.5, -2.7, 1.85],
  [-10.5, -verge, 1.85, 20.9],
  [verge, 9.72, 1.85, 17.3],
  [5.5, 8.5, -2, 1.85],
  [5.1, 5.6, 0.02, 1.85],
  [-verge, verge, sweden.paving.far + 0.02, 20.9],
  [verge, 11, 19.2, 20.9],
  // Outside the box edging, down to the path between the two pavilions. A45526.
  [-10.5, 6.3, 21.2, 22.9],
]
// Tones beside each other as in A45691: sunlit blue .7 of the columns, stone .4, the reliefs .3 of the
// blue, the foot of the walls a quarter of the wall. Paler, all of it bleached into one white. The walls
// and piers are fine roughcast, half as bright as the smooth columns in the same sun (A45526 too).
const white = 0xe0dfda,
  coat = 0xb0afab,
  blue = 0x828ca1,
  band = 0x626367,
  stone = 0xb6b0a3,
  iron = 0x2b2826,
  // The urn, near black. A45526.
  weathered = 0x262322

// Twelve broad, shallow flutes, counted from their widths in A45526 and A45691.
function fluted(f: Form, x: number, z: number, section: number[][]) {
  const flutes = 12,
    cut = [0, 0, 0, 0.015, 0.025, 0.027, 0.025, 0.015],
    n = flutes * cut.length
  const at = (i: number, [y, r]: number[]): XYZ => {
    const a = (i * 2 * Math.PI) / n
    const q = r - cut[i % cut.length] * (r / 0.26)
    return [x + q * Math.sin(a), y, z + q * Math.cos(a)]
  }
  for (let j = 1; j < section.length; j++)
    for (let i = 0; i < n; i++)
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
export const riverLanding = { x: -7.4, near: -3.3, far: -9.2, top: -0.2, lamp: [-4.72, -7.4] } as const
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
  f.use('stucco', coat)
  ring(r, r + parapet, 0.22, crown - 0.08)
  f.use('stone', band)
  ring(r - 0.01, r + parapet, -g, 0.22)
  f.use('stucco', coat)
  ring(r - 0.07, r + parapet + 0.06, crown - 0.08, crown)
  // Square ends stand above the eaves with a thin moulded top.
  for (const z of [bay.from + 0.45, bay.to - 0.45]) {
    const [x, w] = [half - 0.75, 1.5]
    f.use('stucco', coat)
    f.box(s * x, sweden.wall, z, w, crown - 0.08 - sweden.wall, 0.9, 0.012)
    f.box(s * x, crown - 0.08, z, w + 0.12, 0.08, 1.02, 0.01)
  }
  f.use('stone', stone)
  if (s < 0) {
    // A pale landing runs out from the recess on the river side, one step above the lawn, with
    // one fluted lamp in the hollow and low iron hoops along its foot. The left edge of A45691
    // shows them; it does not show how far they reach, which is inferred.
    const { x: end, near, far, top } = riverLanding
    const [middle, wide] = [(-half - 0.02 + end) / 2, -half - 0.02 - end]
    f.box(middle, top - 0.06, (near + far) / 2, wide, 0.06, near - far, 0.012)
    f.use('stone', band)
    f.box(middle, -g, (near + far) / 2, wide - 0.03, g + top - 0.06, near - far - 0.03)
    f.use('stone', stone)
    f.box(-half + 1, -g, bite.z, 2.04, g + top, bay.from - bay.to - 0.02)
    f.use('metal', iron)
    for (let x = -half - 0.12; x > end - 0.1; x -= 0.31) {
      const hoop: XYZ[] = [[x, -g, near + 0.5]]
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * Math.PI
        hoop.push([x - 0.23 + 0.23 * Math.cos(a), top - 0.07 + 0.23 * Math.sin(a), near + 0.5])
      }
      hoop.push([x - 0.46, -g, near + 0.5])
      f.tube(hoop, 0.011, 5)
    }
    const [x, z, foot] = [...riverLanding.lamp, top]
    f.use('plaster', white)
    f.lathe(
      x,
      z,
      [
        [foot, 0.2],
        [foot + 0.8, 0.17],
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
  // Broad steps up to the door. An iron cauldron stands at each end of the middle one, so the
  // last is shorter: in A46148S it begins just beside the bowl.
  for (const [i, reach] of [2.25, 1.9, 1.55].entries())
    f.box(
      half - 1.3 + (reach + 1.3) / 2,
      -g + (i * (g - sweden.floor)) / 3,
      bite.z,
      reach + 1.3,
      (g - sweden.floor) / 3,
      bay.from - bay.to + [0.9, 0.6, -1.4][i],
      0.012,
    )
  for (const z of [bay.from - 0.15, bay.to + 0.15])
    cauldron(f, half + 0.95, -sweden.floor - (g - sweden.floor) / 3, z)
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
// One of the two iron cauldrons by the avenue door: a flared pail on a bulging bowl. Its
// outline is read off A46148S, where it stands empty and black against the wall. Its handles
// sweep up and curl in over the rim, each ending in a head that looks into the pail. The plate
// is too coarse to say what beast it is, so the heads are left smooth.
function cauldron(f: Form, x: number, y: number, z: number) {
  f.use('stone', weathered)
  f.lathe(
    x,
    z,
    [
      [y, 0],
      [y, 0.31],
      [y + 0.05, 0.32],
      [y + 0.09, 0.27],
      ...Array.from({ length: 17 }, (_, i) => {
        const a = -1.15 + (i * 2.35) / 16
        return [y + 0.305 + 0.2 * Math.sin(a), 0.225 + 0.27 * Math.cos(a) ** 0.8]
      }),
      [y + 0.5, 0.35],
      [y + 0.85, 0.425],
      [y + 1.15, 0.49],
      [y + 1.17, 0.505],
      [y + 1.2, 0.527],
      [y + 1.225, 0.532],
      [y + 1.24, 0.524],
      [y + 1.24, 0.478],
      [y + 1.2, 0.465],
      [y + 0.62, 0.34],
      [y + 0.58, 0.3],
      [y + 0.57, 0],
    ],
    56,
  )
  // Distance from the axis, height above the rim, and thickness.
  const handle = [
    [0.43, -0.37, 0.02],
    [0.47, -0.3, 0.046],
    [0.57, -0.24, 0.054],
    [0.655, -0.15, 0.06],
    [0.7, -0.04, 0.067],
    [0.695, 0.07, 0.073],
    [0.64, 0.155, 0.077],
    [0.555, 0.18, 0.076],
    [0.48, 0.155, 0.068],
    [0.415, 0.115, 0.053],
    [0.355, 0.09, 0.042],
    [0.305, 0.085, 0.036],
    [0.288, 0.085, 0.018],
  ]
  const path = new CatmullRomCurve3(handle.map(([r, h]) => new Vector3(0, y + 1.24 + h, r)))
  const steps = 40
  for (const s of [-1, 1])
    f.tube(
      Array.from({ length: steps + 1 }, (_, i): XYZ => {
        const p = path.getPoint(i / steps)
        return [x, p.y, z + s * p.z]
      }),
      (t) => {
        const k = t * (handle.length - 1),
          i = Math.min(handle.length - 2, Math.floor(k))
        return handle[i][2] + (handle[i + 1][2] - handle[i][2]) * (k - i)
      },
      12,
    )
}
// Tall window with a round one over it, two to a side as in A73813X. The plate shows the
// river side; the avenue side repeats it.
function roomWindows(f: Form, s: number) {
  const face = sweden.half - 0.1
  f.use('stone', band)
  f.box(
    s * (face - 0.1),
    -sweden.landing,
    (bay.to - sweden.length) / 2,
    0.212,
    sweden.landing + 0.22,
    sweden.length + bay.to + 0.01,
  )
  for (const z of [-10.6, -19.6])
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
  const { half, wall, length } = sweden
  const y = wall + 0.17
  const eave = half + 0.68
  const deck = {
    from: 0.62,
    to: -length - 0.45,
    y,
    rise: 0.44,
    hip: 1.7,
    edge: (_: number, z: number) => (z < bay.from && z > bay.to ? Math.min(eave, cut(z)) : eave),
    turns: [...Array.from({ length: 17 }, (_, i) => bay.to + ((bay.from - bay.to) * i) / 16)],
  }
  ribbedRoof(f, deck)
  // Square light on the crossing of the two recesses.
  f.use('zinc', flashing)
  f.box(0, y + 0.3, -4.55, 2.7, 0.42, 1.8, 0.01)
  f.use('metal', 0xd4d6d2)
  f.box(0, y + 0.72, -4.55, 2.56, 0.05, 1.66, 0.01)
  f.use('plaster', 0xf0f1ee)
  for (let i = 0; i < 5; i++) f.box((i - 2) * 0.5, y + 0.77, -4.55, 0.47, 0.02, 1.56)
  // Oblong light across the last room.
  f.use('zinc', flashing)
  f.box(-0.4, y + 0.18, -19.6, 4.1, 0.36, 1.3, 0.01)
  f.use('plaster', 0xf0f1ee)
  for (let i = 0; i < 7; i++) f.box(-0.4 + (i - 3) * 0.56, y + 0.54, -19.6, 0.53, 0.03, 1.1)
}
// One plain slab rolled under at both ends into an open scroll, its face a little sunk in a
// raised rim. The roll narrows towards its middle. A45691 at 2000 pixels.
function capital(f: Form, top: number) {
  const [r, c, deep] = [0.172, 0.288, 0.32]
  const side: [number, number][] = []
  for (let i = 0; i <= 22; i++) {
    const a = Math.PI / 2 - (i * Math.PI * 1.03) / 22
    side.push([c + r * Math.cos(a), -r + r * Math.sin(a)])
  }
  // The thin lip, then the hollow inside the scroll and the underside of the slab.
  side.push([0.27, -0.33], [0.292, -0.313], [0.312, -0.288], [0.321, -0.26], [0.317, -0.232])
  side.push([0.302, -0.21], [0.28, -0.197], [0.25, -0.193])
  const outline = [...side, ...side.map(([u, y]): [number, number] => [-u, y]).reverse()]
  const n = outline.length
  const normal = (i: number) => {
    const [a, b] = [outline[(i + n - 1) % n], outline[(i + 1) % n]]
    return new Vector3(a[1] - b[1], b[0] - a[0], 0).normalize()
  }
  const waist = (t: number) => 1 - t * t
  const at = (i: number, t: number): XYZ => [
    outline[i][0] * (1 - 0.09 * waist(t)),
    top + outline[i][1] * (1 - 0.14 * waist(t)),
    deep * t,
  ]
  // The roll behind the face lies in its own shade, deepest in the hollow under the scroll, and only the lip of
  // the face is as white as the shaft (A45691).
  const shaded = (i: number) => (i > 20 && i < n - 20 ? 0.36 : 0.56)
  const lengths = 8
  for (let k = 0; k < lengths; k++)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      f.use('gypsum', white, shaded(i))
      const [t, T] = [(2 * k) / lengths - 1, (2 * k + 2) / lengths - 1]
      const [a, b] = [normal(i), normal(j)]
      f.tri(at(i, t), at(j, T), at(j, t), [a, b, b])
      f.tri(at(i, t), at(i, T), at(j, T), [a, a, b])
    }
  for (const turn of [0, 180])
    f.at(0, 0, 0, turn, () => {
      f.use('gypsum', white, 0.66)
      f.slab(
        outline.map(([u, y]) => [u, top + y]),
        deep - 0.012,
        0,
      )
      f.use('gypsum', white)
      f.tube(
        [...outline, outline[0]].map(([u, y]): XYZ => [u * 0.98, top - 0.004 + y * 0.98, deep - 0.003]),
        0.013,
        6,
      )
    })
}
function portico(f: Form) {
  const { half, landing: g, wall, back, length } = sweden
  const pier = 0.69
  const [door, high] = [0.635, 3.88]
  // Lower body behind the portico, split around the open hall.
  f.use('stucco', coat)
  const deep = 4
  const { from, to } = bay
  // Core around the open hall, clear of the two curved recesses.
  f.box(0, high, (from + to) / 2, 6.6, wall - high, from - to, 0)
  for (const s of [-1, 1]) f.box(s * 2.3, -g, (from + to) / 2, 2, high + g, from - to)
  f.box(0, -g, (back - deep + to) / 2, 2.7, high + g, back - deep - to)
  // Exhibition rooms, flush with the piers on both sides.
  f.box(0, -g, (to - length) / 2, 2 * half - 0.2, wall + g + 0.2, length + to, 0.02)
  // Plain moulding that closes the wall against the roof. A73813X.
  f.box(0, wall - 0.1, (to - length) / 2 - 0.05, 2 * half - 0.04, 0.16, length + to - 0.1, 0.02)
  f.box(0, wall + 0.05, (to - length) / 2 - 0.09, 2 * half + 0.1, 0.14, length + to - 0.02, 0.02)
  f.box(0, -g, (back + from) / 2 - 0.1, 2 * half - 0.3, 0.6, 0.4)
  // Blue recess, its back in one piece round the doorway. The side walls stand back behind the
  // piers: in A45691 the pier throws a strip of shade on the one, and the corners of A45691 and
  // A45526 both fall 4.92 from the axis.
  // Floated smooth: neither plate shows a cloud on it.
  f.use('gypsum', blue)
  const hollow = 4.92
  f.slab(
    [
      [-hollow, 0.22],
      [-door, 0.22],
      [-door, high],
      [door, high],
      [door, 0.22],
      [hollow, 0.22],
      [hollow, wall],
      [-hollow, wall],
    ],
    back - 0.3,
    0.3,
  )
  for (const s of [-1, 1]) {
    const x = s * hollow
    const [near, far] = s < 0 ? [-0.7, back] : [back, -0.7]
    f.quad([x, 0.22, near], [x, 0.22, far], [x, wall, far], [x, wall, near])
  }
  f.use('stone', band)
  for (const s of [-1, 1]) {
    const [from, to] = [door + 0.2, hollow]
    f.box((s * (from + to)) / 2, 0, back - 0.14, to - from, 0.22, 0.3)
    f.box(s * (hollow + 0.04), 0, (back - 0.7) / 2, 0.1, 0.22, -back - 0.7)
  }
  // Square piers and the long side walls.
  for (const s of [-1, 1]) {
    f.use('stucco', coat)
    f.box(s * (half - pier / 2), 0.22, -0.35, pier, wall - 0.22, 0.7, 0.012)
    // Runs over the back edge of the pier, or the sun draws a line in the joint. A73813X
    // shows one smooth flank.
    f.box(s * (half - 0.098), 0.22, -1.307, 0.2, wall - 0.22, 2.586)
    f.box(s * (half - 0.05), 0.22, back - 0.55, 0.2, wall - 0.22, 0.9, 0.02)
    f.use('stone', band)
    f.box(s * (half - pier / 2), -g, -0.35, pier + 0.012, g + 0.22, 0.712)
    f.box(s * (half - 0.098), -g, -1.307, 0.212, g + 0.22, 2.586)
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
  f.use('stucco', coat)
  f.box(0, wall, (back - 0.1) / 2, 2 * half, 0.14, -back + 0.1)
  f.box(0, wall - 0.12, -0.3, 2 * half, 0.2, 0.6, 0.01)
  // Behind the beam the ceiling has the blue of the wall: in A45691 no edge parts the two.
  f.use('gypsum', blue)
  f.box(0, wall - 0.03, (back - 0.6) / 2, 2 * hollow, 0.04, -back - 0.6)
  // Its underside is far darker than the beam on the plate, more than its own shade explains.
  f.use('plaster', 0x8f8d88)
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
      [6.62, 0.242],
    ])
    f.at(x, 0, z, 0, () => capital(f, 6.75))
  }
  // Doorway in its white surround with both leaves shut, three panes to a leaf
  // (A45526). A45691 has it open on a dark hall that no photograph shows.
  f.use('plaster', white)
  for (const s of [-1, 1]) f.box(s * (door + 0.1), 0, back + 0.02, 0.2, high + 0.2, 0.1, 0.01)
  f.box(0, high, back + 0.02, 2 * door, 0.2, 0.1, 0.01)
  const leaf = back - 0.13
  f.use('stone', band)
  f.box(0, 0, back - 0.08, 2 * door, 0.05, 0.3)
  f.use('wood', 0x46443f)
  for (const s of [-1, 1]) {
    f.box(s * (door - 0.035), 0.05, leaf, 0.07, high - 0.05, 0.07, 0.006)
    f.box(s * 0.038, 0.05, leaf, 0.07, high - 0.05, 0.06, 0.006)
    for (const [y, h] of [
      [0.05, 0.16],
      [1.31, 0.07],
      [2.57, 0.07],
      [high - 0.07, 0.07],
    ])
      f.box((s * door) / 2, y, leaf, door - 0.1, h, 0.055, 0.005)
  }
  f.use('glass', 0x171a1b)
  f.box(0, 0.06, leaf - 0.01, 2 * door - 0.06, high - 0.08, 0.012)
}

const bronze = 0x5a534e
// Winged youths stoop to kneeling girls. Relief in fired clay, four different groups, drawn
// limb by limb over the scan of A45526: the numbers are its points, enlarged 4.4 times, with
// the middle and the top of the ledge given for each. `lift` raises a limb off the wall by a
// share of its thickness. A column hides half of the third youth. That half is inferred.
type P = [number, number]
type Stroke = [from: P, to: P, thick: number, thin: number, lift?: number]
type Fan = { root: P; edge: P[] }
type Carving = { ledge: P; youth: Stroke[]; wing: Fan[]; girl: Stroke[]; mantle: Fan[]; about: P }
const carvings: Record<'dive' | 'glide' | 'hover' | 'fall', Carving> = {
  dive: {
    ledge: [224, 485],
    youth: [
      [[162, 128], [176, 148], 30, 30],
      [[166, 126], [242, 148], 29, 31],
      [[242, 148], [266, 196], 31, 25],
      [[166, 150], [172, 236], 29, 18, 1],
      [[172, 236], [114, 302], 18, 10, 1],
      [[114, 302], [107, 342], 11, 7, 1],
      [[188, 152], [190, 236], 24, 16, 0.3],
      [[190, 236], [136, 292], 15, 10, 0.3],
      [[266, 200], [292, 214], 15, 14],
      [[302, 220], [304, 227], 20, 18, 1.1],
      [[318, 228], [322, 232], 7, 5, 2],
      [[250, 200], [230, 248], 13, 9, 1.4],
      [[230, 248], [262, 292], 9, 6, 1.4],
      [[262, 292], [274, 299], 6, 4, 1.6],
      [[292, 236], [318, 268], 9, 7, 0.6],
      [[318, 268], [344, 262], 7, 4, 0.8],
      [[138, 110], [200, 116], 6, 9, 4.6],
      [[200, 116], [246, 128], 9, 10, 4.2],
      [[246, 128], [262, 178], 10, 6, 3.6],
    ],
    wing: [],
    girl: [
      [[264, 452], [266, 404], 42, 30],
      [[266, 404], [266, 360], 27, 22],
      [[318, 462], [336, 464], 20, 17, 1],
      [[266, 350], [266, 336], 11, 10],
      [[266, 322], [266, 326], 17, 15, 1.1],
      [[246, 354], [232, 338], 12, 9, 1],
      [[232, 338], [225, 308], 8, 5, 1.4],
      [[286, 354], [299, 340], 12, 9, 1],
      [[299, 340], [304, 312], 8, 5, 1.4],
    ],
    mantle: [
      {
        root: [226, 314],
        edge: [
          [214, 350],
          [209, 380],
          [206, 412],
          [208, 440],
          [216, 464],
          [232, 478],
          [252, 474],
          [262, 440],
        ],
      },
      {
        root: [303, 316],
        edge: [
          [322, 352],
          [330, 384],
          [340, 412],
          [350, 444],
          [356, 470],
          [334, 478],
          [306, 474],
          [284, 460],
        ],
      },
    ],
    about: [268, 485],
  },
  glide: {
    ledge: [232, 498],
    youth: [
      [[156, 276], [206, 250], 21, 22],
      [[206, 250], [272, 218], 22, 23],
      [[152, 278], [130, 270], 19, 14],
      [[130, 270], [113, 218], 13, 8, 1.2],
      [[113, 218], [84, 222], 7, 4, 2],
      [[190, 268], [168, 298], 14, 9, 0.5],
      [[168, 298], [150, 304], 8, 4, 0.6],
      [[284, 216], [300, 214], 14, 13],
      [[314, 214], [318, 218], 19, 17, 1.1],
      [[331, 222], [335, 224], 6, 4, 2.4],
      [[296, 202], [322, 154], 11, 8, 1.2],
      [[322, 154], [344, 112], 8, 5, 1.4],
      [[344, 112], [345, 98], 6, 3, 1.4],
      [[268, 236], [226, 274], 11, 8, 2.6],
      [[226, 274], [184, 296], 8, 5, 2.4],
      [[222, 262], [236, 292], 12, 14, 0.4],
    ],
    wing: [
      {
        root: [272, 204],
        edge: [
          [156, 112],
          [152, 134],
          [154, 158],
          [158, 182],
          [164, 206],
          [174, 230],
          [190, 248],
        ],
      },
    ],
    girl: [
      [[318, 464], [322, 414], 33, 24],
      [[322, 414], [324, 378], 22, 18],
      [[338, 474], [352, 474], 20, 16, 1],
      [[323, 368], [320, 354], 9, 9],
      [[317, 340], [321, 345], 15, 14, 1.1],
      [[340, 376], [355, 344], 10, 7, 1],
      [[355, 344], [337, 298], 7, 4, 1.4],
      [[306, 374], [293, 348], 10, 7, 1.4],
      [[293, 348], [290, 322], 6, 4, 2],
    ],
    mantle: [
      {
        root: [316, 366],
        edge: [
          [222, 360],
          [207, 374],
          [212, 398],
          [221, 422],
          [232, 448],
          [246, 472],
          [266, 488],
        ],
      },
    ],
    about: [316, 498],
  },
  hover: {
    ledge: [205, 478],
    youth: [
      [[146, 146], [204, 178], 24, 24],
      [[204, 178], [256, 204], 23, 21],
      [[256, 204], [282, 200], 19, 14],
      [[282, 200], [300, 150], 13, 8, 1.2],
      [[300, 150], [328, 154], 7, 4, 2],
      [[224, 196], [244, 226], 14, 9, 0.5],
      [[244, 226], [262, 232], 8, 4, 0.6],
      [[132, 136], [146, 142], 13, 14],
      [[128, 126], [126, 132], 20, 18, 1.1],
      [[112, 132], [108, 136], 6, 4, 2.4],
      [[136, 154], [84, 166], 12, 8, 1.4],
      [[84, 166], [78, 130], 8, 6, 1.4],
      [[78, 130], [88, 110], 6, 3, 1.4],
      [[176, 188], [182, 244], 12, 17, 0.4],
      [[182, 244], [196, 252], 14, 11, 0.4],
    ],
    wing: [
      {
        root: [142, 134],
        edge: [
          [256, 40],
          [260, 62],
          [258, 86],
          [254, 110],
          [248, 134],
          [238, 158],
          [222, 176],
        ],
      },
    ],
    girl: [
      [[128, 446], [126, 400], 36, 26],
      [[126, 400], [124, 362], 24, 19],
      [[96, 458], [112, 460], 17, 16, 1],
      [[123, 352], [120, 332], 10, 9],
      [[121, 312], [117, 317], 17, 15, 1.1],
      [[104, 356], [84, 338], 11, 7, 1],
      [[84, 338], [95, 316], 7, 4, 2],
    ],
    mantle: [
      {
        root: [134, 350],
        edge: [
          [186, 372],
          [204, 392],
          [212, 414],
          [210, 438],
          [204, 458],
          [186, 470],
        ],
      },
    ],
    about: [128, 478],
  },
  fall: {
    ledge: [215, 480],
    youth: [
      [[166, 224], [212, 192], 23, 24],
      [[212, 192], [262, 166], 24, 25],
      [[262, 178], [288, 238], 21, 13, 1.1],
      [[288, 238], [344, 206], 13, 8, 1.2],
      [[344, 206], [374, 220], 6, 3, 1.8],
      [[272, 164], [334, 176], 19, 12, 0.6],
      [[334, 176], [342, 116], 11, 6, 0.8],
      [[342, 116], [366, 100], 6, 3, 1],
      [[160, 232], [152, 238], 14, 14],
      [[146, 242], [142, 236], 19, 18, 1.1],
      [[132, 250], [130, 254], 6, 4, 2.4],
      [[168, 206], [128, 156], 12, 8, 0.9],
      [[128, 156], [90, 108], 8, 5, 1],
      [[90, 108], [78, 98], 5, 3, 1.2],
      [[186, 232], [216, 254], 12, 8, 2.4],
      [[216, 254], [196, 278], 8, 7, 2.6],
      [[196, 278], [152, 274], 7, 4, 2.6],
    ],
    wing: [
      {
        root: [184, 192],
        edge: [
          [264, 66],
          [276, 78],
          [284, 96],
          [290, 116],
          [288, 138],
          [276, 154],
        ],
      },
    ],
    girl: [
      [[130, 446], [132, 400], 35, 25],
      [[132, 400], [132, 364], 23, 18],
      [[96, 460], [112, 462], 17, 16, 1],
      [[131, 354], [130, 336], 9, 9],
      [[130, 316], [126, 320], 16, 14, 1.1],
      [[134, 306], [152, 344], 10, 13, 0.8],
      [[112, 364], [94, 344], 10, 7, 1],
      [[94, 344], [86, 332], 6, 4, 1.4],
      [[150, 366], [176, 352], 11, 7, 2],
    ],
    mantle: [
      {
        root: [144, 354],
        edge: [
          [220, 362],
          [236, 376],
          [234, 398],
          [226, 420],
          [214, 440],
          [198, 460],
          [176, 472],
        ],
      },
    ],
    about: [134, 480],
  },
}
function pair(f: Form, x: number, y: number, z: number, group: keyof typeof carvings) {
  const { ledge, youth, wing, girl, mantle, about } = carvings[group]
  const size = 1.22,
    grid = 390
  const limbs = (strokes: Stroke[], [mx, my]: P): Limb[] =>
    strokes.map(([[a, b], [c, d], r, R, lift = 0.7]) => [
      [(a - mx) / grid, (my - b) / grid, (lift * r) / grid],
      [(c - mx) / grid, (my - d) / grid, (lift * R) / grid],
      r / grid,
      R / grid,
    ])
  // Wings and mantles fan out in ribs, and the skin between them is thin.
  const ribs = ({ root, edge }: Fan): Stroke[] => [
    ...edge.map((to): Stroke => [root, to, 6, 6, 1.6]),
    ...edge
      .slice(1)
      .flatMap((to, i): Stroke[] =>
        [0.33, 0.67].map((t) => [
          root,
          [edge[i][0] + (to[0] - edge[i][0]) * t, edge[i][1] + (to[1] - edge[i][1]) * t],
          5,
          5,
          0.9,
        ]),
      ),
  ]
  f.use('stone', bronze)
  sculpt(f, limbs([...youth, ...wing.flatMap(ribs)], ledge), [x, y, z], size, 0.0072, undefined, 0.012)
  sculpt(
    f,
    limbs([...girl, ...mantle.flatMap(ribs)], about),
    [x + ((about[0] - ledge[0]) / grid) * size, y, z],
    size,
    0.0076,
    { hem: 0, top: 0.3, rise: 0, sag: 0, count: 0, depth: 0.007, pleats: 21 },
    0.012,
  )
  f.box(x, y - 0.04, z + 0.05, 0.84, 0.035, 0.15, 0.008)
  f.box(x, y - 0.075, z + 0.05, 0.72, 0.035, 0.12, 0.008)
  f.box(x, y - 0.11, z + 0.05, 0.6, 0.035, 0.09, 0.008)
}

function dressing(f: Form) {
  const { back } = sweden
  for (const [x, group] of [
    [-3.45, 'dive'],
    [-1.5, 'glide'],
    [1.45, 'hover'],
    [3.52, 'fall'],
  ] as const)
    pair(f, x, 1.93, back, group)
  // The draped figure over the door raises a cup in one hand.
  // No brighter than the shaded wall about her: in white she stands before it like a cut-out.
  f.use('stone', 0x9d9d98)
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
  // Pale bowls between the columns and the piers: a round belly on a spread foot, stems that
  // climb it in long curves, and bunches of full flowers under the rim. Outline, stems and bunches
  // from A45691 at 2000 pixels. The back repeats the front.
  for (const s of [-1, 1]) {
    const x = s * 3.33,
      z = -0.3
    const clay = 0xbfb9ad
    f.use('stone', clay)
    // The foot is open in the middle of each side.
    for (let k = 0; k < 4; k++)
      f.at(x, 0, z, 45 + k * 90, () => f.box(0, 0, 0.12, 0.2, 0.075, 0.13, 0.015))
    const side: [number, number][] = [
      [0.07, 0.2],
      [0.085, 0.165],
      [0.105, 0.165],
      [0.125, 0.215],
      [0.17, 0.285],
      [0.24, 0.34],
      [0.34, 0.378],
      [0.48, 0.398],
      [0.66, 0.404],
      [0.84, 0.41],
      [0.86, 0.424],
      [0.885, 0.424],
      [0.89, 0.41],
      [0.88, 0.385],
      [0.66, 0.37],
      [0.55, 0],
    ]
    f.lathe(x, z, side, 48)
    f.lathe(
      x,
      z,
      [
        [0.07, 0],
        [0.07, 0.2],
      ],
      24,
    )
    const radius = (y: number) => {
      const i = side.findIndex(([h]) => h >= y)
      const [[y0, r0], [y1, r1]] = [side[i - 1], side[i]]
      return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)
    }
    const on = (a: number, y: number, out = 0.004): XYZ => {
      const r = radius(Math.min(0.86, Math.max(0.11, y))) + out
      return [x + r * Math.sin(a), y, z + r * Math.cos(a)]
    }
    const vine = (points: [number, number][], thick: number) => {
      const path: XYZ[] = []
      for (let i = 1; i < points.length; i++)
        for (let k = i > 1 ? 1 : 0; k <= 5; k++) {
          const t = k / 5
          const [p, q, r, u] = [i - 2, i - 1, i, i + 1].map(
            (j) => points[Math.max(0, Math.min(points.length - 1, j))],
          )
          const mix = (n: 0 | 1) =>
            0.5 *
            (2 * q[n] +
              (r[n] - p[n]) * t +
              (2 * p[n] - 5 * q[n] + 4 * r[n] - u[n]) * t * t +
              (3 * q[n] - p[n] - 3 * r[n] + u[n]) * t ** 3)
          path.push(on(mix(0), mix(1)))
        }
      f.tube(path, (t) => thick * (1 - 0.45 * t), 7)
    }
    // A full head whose petals bend outwards and hang over, as deep as a fist.
    const flower = (a: number, y: number, size: number) => {
      const petals = 6,
        spin = 6.28 * f.random()
      for (let k = 0; k < petals; k++) {
        const q = spin + (k * 2 * Math.PI) / petals
        const reach = size * (0.9 + 0.3 * f.random())
        f.tube(
          [0.08, 0.25, 0.42, 0.58, 0.72, 0.84, 0.94, 1].map((t) =>
            on(
              a + (reach * t * Math.cos(q)) / 0.41,
              Math.min(0.9, y + reach * t * Math.sin(q) - 0.25 * reach * t * t),
              0.02 + 0.055 * Math.sin(2.6 * t) * (size / 0.08),
            ),
          ),
          (t) => size * (0.12 + 0.3 * Math.sin(0.35 + 2.55 * t)),
          10,
        )
      }
      f.tube([on(a, y, 0.02), on(a, y, 0.075 * (size / 0.08))], (t) => size * (0.34 - 0.18 * t), 8)
    }
    // A pointed leaf lying on the bowl, its middle raised.
    const leaf = (a: number, y: number, way: number, long: number) => {
      const step = (t: number, w: number, out: number) =>
        on(
          a + (long * (t * Math.cos(way) - w * Math.sin(way))) / 0.4,
          y + long * (t * Math.sin(way) + w * Math.cos(way)),
          out,
        )
      f.tube(
        [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.88, 1].map((t) => step(t, 0, 0.008 + 0.03 * Math.sin(3 * t))),
        (t) => long * 0.24 * Math.sin(0.25 + 2.75 * t),
        10,
      )
    }
    // Bunches at the rim with leaves between them, single heads beside them, and stems that sweep up from the foot
    // in long curves, two and two.
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + (s < 0 ? -0.62 : 0.85) + 0.1 * (f.random() - 0.5)
      f.use('stone', clay, f.vary(0.03))
      vine(
        [
          [a + 0.75, 0.12],
          [a + 0.42, 0.22],
          [a + 0.16, 0.4],
          [a + 0.12, 0.56],
          [a + 0.3, 0.7],
          [a + 0.55, 0.78],
        ],
        0.019,
      )
      vine(
        [
          [a - 0.5, 0.14],
          [a - 0.62, 0.3],
          [a - 0.42, 0.47],
          [a - 0.12, 0.6],
          [a - 0.02, 0.74],
        ],
        0.021,
      )
      // The crimped ribbon beside it.
      vine(
        Array.from({ length: 11 }, (_, i): [number, number] => [
          a - 0.5 + 0.062 * i,
          0.38 + 0.019 * i + 0.012 * (i % 2),
        ]),
        0.014,
      )
      flower(a - 0.14, 0.81, 0.085)
      flower(a + 0.1, 0.785, 0.09)
      flower(a - 0.02, 0.69, 0.075)
      for (const [b, y, way, long] of [
        [a - 0.26, 0.76, 3.5, 0.13],
        [a + 0.22, 0.72, -0.7, 0.13],
        [a - 0.1, 0.62, -2.3, 0.11],
        [a + 0.16, 0.8, 0.25, 0.12],
      ])
        leaf(b, y, way, long)
      flower(a + 0.58, 0.79, 0.066)
      flower(a + 0.86, 0.8, 0.058)
      flower(a - 0.42, 0.5, 0.05)
      leaf(a + 0.5, 0.7, -2.6, 0.09)
      leaf(a + 0.3, 0.34, 0.5, 0.09)
    }
    // Black funnel lamps on white posts, each with two small hooks on its rim. Placed where the
    // lines of sight of A45526 and A45691 cross.
    const [X, Z] = [s * 4.6, -1.44]
    f.use('plaster', white)
    f.box(X, 0, Z, 0.42, 0.045, 0.42, 0.006)
    f.lathe(
      X,
      Z,
      [
        [0.045, 0.108],
        [1.8, 0.078],
        [1.8, 0],
      ],
      24,
    )
    f.use('metal', iron)
    f.lathe(
      X,
      Z,
      [
        [1.79, 0.085],
        [1.79, 0.096],
        [1.86, 0.096],
        [1.86, 0.07],
        [2.27, 0.31],
        [2.285, 0.31],
        [2.285, 0.29],
        [1.95, 0],
      ].flatMap((point) => [point, point]),
      32,
    )
    for (const side of [-1, 1])
      f.tube(
        Array.from({ length: 13 }, (_, i): XYZ => {
          const a = -1.4 + (i / 12) * 4.4
          return [X + side * (0.19 - 0.03 * Math.cos(a)), 2.35 + 0.035 * Math.sin(a), Z]
        }),
        0.011,
        6,
      )
    for (const side of [-1, 1]) f.bar([X + side * 0.185, 2.27, Z], [X + side * 0.185, 2.32, Z], 0.02)
  }
}

// An iron cup on a small foot. coursBeds.ts plants it.
export const swedishPots = {
  x: -4.76,
  rows: [2.6, 4.6, 6.95, 9.5, 12.2, 14.75],
  lamps: [6.35, 8.75, 11.1],
  soil: 0.33,
}
export function ironPot(f: Form, x: number, y: number, z: number) {
  // A goblet on a narrow stem and a spreading foot, with two faint bands and a flat rim. A45691 at 2000
  // pixels.
  f.use('metal', 0x24221f)
  f.lathe(
    x,
    z,
    [
      [0, 0.1],
      [0.012, 0.1],
      [0.03, 0.082],
      [0.048, 0.062],
      [0.06, 0.06],
      [0.072, 0.072],
      [0.09, 0.103],
      [0.12, 0.13],
      [0.16, 0.148],
      [0.21, 0.158],
      [0.217, 0.1605],
      [0.222, 0.1605],
      [0.228, 0.16],
      [0.29, 0.164],
      [0.297, 0.1665],
      [0.304, 0.1665],
      [0.31, 0.166],
      [0.348, 0.172],
      [0.36, 0.188],
      [0.374, 0.188],
      [0.374, 0.172],
      [0.31, 0.155],
      [0.31, 0],
    ].map(([h, r]) => [y + h, r]),
    36,
  )
  // A strap rolled up tight stands on the rim at either side, as wide as a thumb is long.
  for (const s of [-1, 1])
    f.at(x, y, z, -43, () => {
      // Its ends are closed, or from the lawn one looks through it.
      f.tube(
        [-0.036, -0.0355, -0.02, 0.02, 0.0355, 0.036].map((u): XYZ => [u, 0.394, s * 0.184]),
        (t) => (t > 0.001 && t < 0.999 ? 0.029 : 0.001),
        12,
      )
      f.box(0, 0.33, s * 0.178, 0.05, 0.05, 0.014, 0.004)
    })
  f.use('wood', 0x2e241b)
  f.lathe(
    x,
    z,
    [
      [y + 0.33, 0.156],
      [y + 0.335, 0],
    ],
    16,
  )
}

// Clipped box in a moulded terracotta tub, with a rolled lip, a scalloped cord and a
// small scrolled tree on each side. A45526 shows it 5 m from the camera.
// Turn round the tub and height of each point of a roll.
const tubRelief: [number, [number, number][]][] = [
  [
    0.021,
    [
      [0, 0.08],
      [0.02, 0.2],
      [-0.02, 0.32],
      [0.02, 0.44],
      [0, 0.49],
    ],
  ],
  [
    0.019,
    [
      [0, 0.36],
      [-0.11, 0.445],
      [-0.2, 0.457],
      [-0.3, 0.443],
      [-0.33, 0.415],
      [-0.26, 0.392],
      [-0.17, 0.39],
    ],
  ],
  [
    0.019,
    [
      [0, 0.33],
      [0.03, 0.39],
      [0.09, 0.43],
      [0.22, 0.45],
      [0.35, 0.468],
    ],
  ],
  [
    0.017,
    [
      [0.24, 0.398],
      [0.3, 0.402],
      [0.38, 0.396],
    ],
  ],
  [
    0.019,
    [
      [0, 0.24],
      [-0.06, 0.31],
      [-0.19, 0.33],
      [-0.31, 0.32],
      [-0.34, 0.29],
      [-0.27, 0.264],
      [-0.19, 0.262],
    ],
  ],
  [
    0.019,
    [
      [0, 0.21],
      [0.08, 0.295],
      [0.16, 0.316],
      [0.27, 0.322],
      [0.4, 0.325],
    ],
  ],
  [
    0.019,
    [
      [-0.06, 0.225],
      [0.05, 0.235],
      [0.16, 0.21],
      [0.25, 0.19],
      [0.36, 0.183],
    ],
  ],
]
export function tub(f: Form, x: number, y: number, z: number) {
  f.use('stone', 0x3a302a)
  f.lathe(
    x,
    z,
    [
      [0, 0.25],
      [0.03, 0.262],
      [0.06, 0.258],
      [0.3, 0.29],
      [0.52, 0.316],
      [0.59, 0.324],
      [0.615, 0.336],
      [0.64, 0.355],
      [0.67, 0.361],
      [0.695, 0.351],
      [0.705, 0.332],
      [0.69, 0.312],
      [0.63, 0.3],
      [0.63, 0],
    ].map(([h, r]) => [y + h, r]),
    48,
  )
  // Low relief, pressed on by hand: each roll lies more than half inside the wall. Cord, stem
  // and branches are read off A45526 at 2000 pixels. The sides nobody sees repeat the front.
  const on = (a: number, h: number, sunk: number): XYZ => {
    const r = 0.252 + h * 0.123 - sunk
    return [x + r * Math.sin(a), y + h, z + r * Math.cos(a)]
  }
  const scallops = 28,
    cord: XYZ[] = []
  for (let i = 0; i <= scallops * 6; i++)
    cord.push(
      on(
        (i * 2 * Math.PI) / (scallops * 6),
        0.522 + 0.022 * Math.abs(Math.sin((i * Math.PI) / 6)),
        0.007,
      ),
    )
  f.tube(cord, 0.013, 8)
  for (let i = 0; i < 4; i++)
    for (const [thick, line] of tubRelief) {
      const curve = new CatmullRomCurve3(line.map(([a, h]) => new Vector3(a, h, 0)))
      const count = 6 * (line.length - 1)
      const roll = curve.getPoints(count).map((p, k) => {
        // The tips sink away into the wall.
        const tip = Math.min(1, (4 * Math.min(k, count - k)) / count)
        return on((i * Math.PI) / 2 + 0.05 + p.x, p.y, thick * (1.05 - 0.6 * tip))
      })
      f.tube(roll, thick, 8)
    }
}
export const swedishTubs = [
  [5.24, 21.2],
  [-5, 21.2],
]
export const tubSize = 1.08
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

// Fresh stone on the fronts of the three steps, top step first, traced from the museum's large scan of
// A45691: metres from the right end, from and to, then the share of the riser's height, low and high.
const freshStone = [
  [
    [6.33, 5.96, 0.12, 0.55],
    [5.95, 5.46, 0.42, 0.6],
    [5.42, 4.75, 0.45, 0.58],
    [4.16, 3.97, 0.2, 0.85],
    [3.3, 3.19, 0.35, 0.62],
  ],
  [
    [3.24, 2.71, 0.04, 0.3],
    [2.51, 2.11, 0.1, 0.78],
    [1.96, 1.79, 0.1, 0.85],
    [1.55, 1.46, 0.1, 0.62],
    [1.42, 1.06, 0.1, 0.88],
    [0.89, 0.18, 0.08, 0.74],
  ],
  [
    [7.41, 6.87, 0.34, 0.97],
    [4.58, 4.2, 0.34, 0.88],
  ],
]
function forecourt(f: Form) {
  const { landing, pool } = sweden
  const g = -landing
  // Three worn steps of long blocks from the porch down to the paving. In A45691 the treads
  // are pale and rubbed, the risers a dull grey brown, and the edge has lost its crust in places.
  const course = (y: number, h: number, w: number, back: number, front: number, fresh: number[][]) => {
    const [left, right, nose] = [-0.2 - w / 2, -0.2 + w / 2, 0.042]
    const depth = front - back
    // Solid behind the risers, so that nothing dark shows under the treads from the side.
    f.use('stone', 0x7b7772)
    f.box((left + right) / 2, y, (back + front - 0.3) / 2, w - 0.006, h - nose, depth - 0.3)
    for (let x = left; x < right - 0.01;) {
      const long = right - x < 1.7 ? right - x : 0.85 + 0.75 * f.random()
      // Half as bright as the treads above them, measured on the museum's large scan.
      f.use('stone', 0x55524d, f.vary(0.16))
      f.box(x + long / 2, y, front - 0.154, long - 0.004, h - nose, 0.3, 0.004)
      // A tread, with a piece or two that broke and show fresh stone.
      const cuts = [0, long]
      if (f.random() < 0.55) {
        const at = (0.15 + 0.6 * f.random()) * long
        cuts.splice(1, 0, at, Math.min(long - 0.05, at + 0.09 + 0.2 * f.random()))
      }
      for (let k = 1; k < cuts.length; k++) {
        const fresh = k === 2
        const [u, v] = [
          x + cuts[k - 1] + (k > 1 ? 0 : 0.002),
          x + cuts[k] - (k < cuts.length - 1 ? 0 : 0.002),
        ]
        f.use('stone', 0x97948c, f.vary(0.1))
        f.box((u + v) / 2, y + h - nose, (back + front - 0.03) / 2, v - u, nose, depth - 0.03, 0)
        f.use('stone', fresh ? 0xb1aea6 : 0x9d9a92, f.vary(0.05))
        f.box((u + v) / 2, y + h - nose, front - 0.015, v - u, nose - 0.001, 0.03, 0.009)
      }
      x += long
    }
    // Where the crust broke off the riser fresh stone shows, ragged and close to flush.
    for (const [from, to, low, high] of fresh) {
      const [u, v, tall] = [right - from, right - to, h - nose - 0.002]
      f.use('stone', 0x9b978e, f.vary(0.08))
      const n = Math.max(3, Math.round((v - u) / 0.055))
      const edge = (k: number, base: number, sign: number) => {
        const t = k / n
        const swell = Math.min(1, 0.4 + 4 * Math.min(t, 1 - t))
        const at = (low + high) / 2 + sign * (base / 2) * swell * (0.35 + 0.95 * f.random())
        return [
          u + (v - u) * t + (k % n ? 0.03 * (f.random() - 0.5) : 0),
          y + tall * Math.min(1, Math.max(0.01, at)),
        ]
      }
      const under = Array.from({ length: n + 1 }, (_, k) => edge(k, high - low, -1))
      const over = Array.from({ length: n + 1 }, (_, k) => edge(n - k, high - low, 1))
      f.slab([...under, ...over], front - 0.0055, 0.0045, [], true)
    }
  }
  const steps = 3,
    h = (landing - 0.1 - sweden.floor) / steps
  for (let i = 0; i < steps; i++) {
    const front = 0.69 + i * 0.577
    course(-sweden.floor - (i + 1) * h, h, 9.02 + i * 0.2, i ? front - 0.8 : -0.25, front, freshStone[i])
  }
  // Floor of the porch.
  const [wide, rows, across] = [9.86, 2, 9]
  for (let i = 0; i < rows; i++)
    for (let k = 0; k < across; k++) {
      f.use('stone', 0x908e88, f.vary(0.08))
      const [p, q] = [wide / across, 1.95 / rows]
      f.box(
        -wide / 2 + (k + 0.5) * p,
        -0.13 - sweden.floor,
        -2.2 + (i + 0.5) * q,
        p - 0.004,
        0.13,
        q - 0.004,
        0.003,
      )
    }
  // swedenGrounds.ts lays the slabs around the basin.
  const top = g + 0.1
  // Basin walls, seen above and through the water: stained dark by it in both photographs.
  f.use('stone', 0x2d2c25)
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
  // The edges of the slabs are as stained: less than half as bright as their tops on the large scan
  // of A45691. One length of stone for each slab.
  for (const s of [-1, 1]) {
    const side = s < 0 ? pool.left : pool.right
    for (let k = 0; k < 5; k++) {
      const long = (pool.far - 1) / 5
      const from = Math.max(pool.near, 1 + k * long) + 0.002
      const to = 1 + (k + 1) * long - 0.002
      f.use('stone', 0x45433d, f.vary(0.12))
      f.box(side, g + 0.004, (from + to) / 2, 0.008, 0.094, to - from)
    }
  }
  for (const z of [pool.near, pool.far]) {
    f.use('stone', 0x45433d, f.vary(0.12))
    f.box(cx, g + 0.004, z, w, 0.094, 0.008)
  }
  // The Näfveqvarn iron urn between the two pavilions.
  const [ux, uz] = [-0.13, 16.86]
  f.use('stone', stone)
  f.box(-0.21, top - 0.02, 16.76, 1.6, 0.185, 1.4, 0.018)
  // Cast in dark iron with all but no rust. Every outline is read off A45526 at 2000 pixels.
  const urn = () => {
    // Bare cast iron, weathered dull: it takes the grain of stone and none of the shine of metal.
    f.use('stone', weathered)
    f.box(0, 0, 0, 0.74, 0.135, 0.74, 0.006)
    f.box(0, 0.135, 0, 0.715, 0.022, 0.715, 0.008)
    f.box(0, 0.157, 0, 0.7, 0.018, 0.7, 0.007)
    f.box(0, 0.175, 0, 0.67, 0.69, 0.67, 0.006)
    f.box(0, 0.865, 0, 0.715, 0.028, 0.715, 0.009)
    // One slack cord hangs high on each face, nailed near the corners.
    for (let k = 0; k < 4; k++)
      f.at(0, 0, 0, k * 90, () => {
        const swag: XYZ[] = []
        for (let i = 0; i <= 14; i++)
          swag.push([-0.26 + (i * 0.52) / 14, 0.8 - 0.075 * Math.sin((i * Math.PI) / 14), 0.337])
        f.tube(swag, (t) => 0.004 + 0.008 * Math.sin(t * Math.PI), 6)
        for (const s of [-1, 1]) f.box(s * 0.26, 0.793, 0.336, 0.03, 0.014, 0.012, 0.004)
      })
    const y = 0.893
    const body = [
      [0, 0.24],
      [0.016, 0.24],
      [0.024, 0.226],
      [0.1, 0.178],
      [0.118, 0.17],
      [0.122, 0.148],
      [0.135, 0.138],
      [0.15, 0.142],
      [0.17, 0.165],
      [0.2, 0.198],
      [0.25, 0.235],
      [0.32, 0.274],
      [0.4, 0.308],
      [0.48, 0.335],
      [0.56, 0.354],
      [0.64, 0.366],
      [0.72, 0.371],
      [0.79, 0.368],
      [0.845, 0.36],
      [0.862, 0.352],
      [0.868, 0.34],
      [0.905, 0.29],
      [0.935, 0.246],
      [0.955, 0.222],
      [0.968, 0.214],
      [0.974, 0.226],
      [0.984, 0.226],
      [0.99, 0.212],
      [1.0, 0.15],
      [1.014, 0.09],
      [1.026, 0.05],
      [1.036, 0.047],
      [1.05, 0.062],
      [1.08, 0.076],
      [1.11, 0.079],
      [1.145, 0.071],
      [1.18, 0.052],
      [1.2, 0.03],
      [1.21, 0],
    ]
    f.lathe(
      0,
      0,
      body.map(([h, r]) => [h + y, r]),
      56,
    )
    // The knob is a closed bud, its scales in spirals.
    for (let i = 0; i < 44; i++) {
      const t = (i + 0.5) / 44,
        a = i * 2.399963,
        h = 1.05 + 0.145 * t,
        r = 0.079 * Math.sqrt(Math.max(0, 1 - ((h - 1.108) / 0.1) ** 2)) - 0.006
      f.tube(
        [-1, -0.5, 0, 0.5, 1].map((k): XYZ => [r * Math.sin(a), y + h + 0.016 * k, r * Math.cos(a)]),
        (t) => 0.002 + 0.0085 * Math.sin(t * Math.PI),
        6,
      )
    }
    // Upright ears rise past the shoulder at either side. Against the light they are solid.
    for (const s of [-1, 1]) {
      const ring = Array.from({ length: 25 }, (_, i): XYZ => {
        const a = (i / 24) * 2 * Math.PI
        return [s * (0.4 + 0.034 * Math.cos(a)), y + 0.81 + 0.118 * Math.sin(a), 0]
      })
      for (const z of [-0.028, 0, 0.028])
        f.tube(
          ring.map(([x, h]) => [x, h, z]),
          0.021,
          8,
        )
      for (const z of [-0.012, 0.012])
        for (let i = 1; i < 25; i++) {
          const mid: XYZ = [s * 0.4, y + 0.81, z],
            [p, q] = [ring[i - 1], ring[i]].map(([x, h]): XYZ => [x, h, z])
          if (z * s > 0) f.tri(mid, p, q)
          else f.tri(mid, q, p)
        }
    }
  }
  // On its true ground it stands a little nearer the basin and is a tenth smaller than it was read before.
  f.at(ux, top + 0.165, uz, 0, urn, 0, 0.885)
  // Geraniums line the lawn, and between them small black lamps with their mouths turned up to the
  // front, each a hand high on its edge in the grass (A45691).
  for (const z of swedishPots.rows) ironPot(f, swedishPots.x, top - 0.02, z)
  f.use('metal', 0x1f1f1f)
  for (const z of swedishPots.lamps)
    f.at(
      -4.77,
      top - 0.02,
      z,
      200,
      () =>
        f.lathe(
          0,
          0,
          [
            [0, 0.03],
            [0.02, 0.045],
            [0.21, 0.125],
            [0.21, 0.112],
            [0.05, 0],
          ],
          4,
        ),
      0.42,
    )
  // Two iron vessels stand by the mast. The tub hides the foot of the nearer one, and the nearer
  // one the top of the other, which is therefore only a plain dome. A45526.
  f.use('metal', 0x3a322f)
  // Both are read from the camera of A45526 on the true ground. The jar hides the foot of the bell, which
  // A45691 does not show by the bench, so it stands close behind the jar.
  const [near, bell, grown] = [[4.41, 9.73] as const, [4.16, 8.9] as const, 1.15]
  f.lathe(
    ...near,
    [
      [0, 0.2],
      [0.03, 0.2],
      [0.05, 0.175],
      [0.09, 0.19],
      [0.2, 0.236],
      [0.33, 0.27],
      [0.45, 0.288],
      [0.54, 0.286],
      [0.6, 0.262],
      [0.64, 0.215],
      [0.665, 0.15],
      [0.685, 0.105],
      [0.71, 0.086],
      [0.75, 0.084],
      [0.785, 0.1],
      [0.8, 0.112],
      [0.812, 0.112],
      [0.812, 0.085],
      [0.72, 0.07],
      [0.7, 0],
    ].map(([h, r]) => [top + grown * h, grown * r]),
    40,
  )
  for (let k = 0; k < 4; k++)
    f.at(
      near[0],
      top,
      near[1],
      20 + k * 90,
      () => {
        const ear: XYZ[] = []
        for (let i = 0; i <= 12; i++) {
          const a = -0.5 + (i / 12) * 4.1
          ear.push([0, 0.65 + 0.05 * Math.sin(a), 0.19 + 0.05 * Math.cos(a)])
        }
        f.tube(ear, 0.016, 7)
      },
      0,
      grown,
    )
  f.lathe(
    ...bell,
    [
      [0, 0.262],
      [0.02, 0.262],
      [0.032, 0.245],
      [0.07, 0.212],
      [0.12, 0.178],
      [0.19, 0.15],
      [0.28, 0.135],
      [0.38, 0.13],
      [0.45, 0.122],
      [0.5, 0.09],
      [0.52, 0.04],
      [0.525, 0],
    ].map(([h, r]) => [top + grown * h, grown * r]),
    32,
  )
  // The box in them and the low edgings are planted in clippedBox.ts.
  for (const [x, z] of swedishTubs) f.at(x, g, z, 0, () => tub(f, 0, 0, 0), 0, tubSize)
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
  // One iron bench without a back at the edge of the paving, its ends solid and spread at the
  // foot. Only the near end is in A45691; the other repeats it.
  // Dark bronze grey, with a small roll along each end of the seat.
  f.use('stone', 0x17191b)
  for (const z of [5.8, 7.35]) {
    const side = [
      [0, 0.33],
      [0.03, 0.32],
      [0.1, 0.27],
      [0.22, 0.225],
      [0.36, 0.215],
      [0.5, 0.235],
      [0.56, 0.255],
    ]
    for (let i = 1; i < side.length; i++) {
      const [[h0, w0], [h1, w1]] = [side[i - 1], side[i]]
      const at = (h: number, w: number, d: number): XYZ => [4.6 + w, top - 0.02 + h, z + d]
      for (const s of [-1, 1]) {
        const d = 0.022 * s
        f.quad(at(h0, -w0 * s, d), at(h0, w0 * s, d), at(h1, w1 * s, d), at(h1, -w1 * s, d))
        f.quad(at(h0, w0 * s, d), at(h0, w0 * s, -d), at(h1, w1 * s, -d), at(h1, w1 * s, d))
      }
    }
  }
  f.box(4.6, top + 0.53, 6.58, 0.56, 0.045, 1.86, 0.014)
  f.box(4.6, top + 0.49, 6.58, 0.46, 0.05, 1.62, 0.006)
  for (const z of [5.67, 7.49])
    f.tube(
      [
        [4.32, top + 0.6, z],
        [4.88, top + 0.6, z],
      ],
      0.036,
      10,
    )
  // It turns its back to the lawn, beside the cauldron at the avenue door.
  bench(f, 8.85, g, -2.95, 193)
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
}
export function swedenPavilion(f: Form) {
  portico(f)
  for (const s of [-1, 1]) exedra(f, s)
  dressing(f)
  // The porch stands on its true floor: what was read from the level of the walls goes down with it, and
  // the shafts, posts and jambs up to a man's height take up the difference.
  for (const { p, count } of f.parts.values())
    for (let i = 1; i < 3 * count; i += 3)
      if (p[i] > -0.001) p[i] -= sweden.floor * Math.min(1, Math.max(0, 1.9 - p[i]))
  forecourt(f)
  return f
}
