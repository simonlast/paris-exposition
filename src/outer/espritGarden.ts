import { Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import { bush, cone, globe, ledge, turfed } from '../gardens.ts'
import { group, groundBox } from '../kit.ts'
import { painting } from '../paintings.ts'
import { salon } from './espritRoom.ts'
import { oval, rise, side, walk } from './plan.ts'

// The lawn that rises to L'Esprit Nouveau, its paths, wire hoops and shrubs.
// Rays through five photographs of the Fondation Le Corbusier put the ground
// under the front at 0.38 m and at 0.45 m beside the lettered wall, falling
// to the paths. See research/atlas/outer.md. Same frame as the pavilion.
type P = [number, number]
// Northern limit of the turf in front of the hall and the cell.
const near = (x: number) => {
  const q = 1 - ((x - oval.x) / (oval.rx + 0.1)) ** 2
  if (x < 0 && q > 0) return oval.z + (oval.rz + 0.1) * Math.sqrt(q)
  return x < 0 ? -6 : -0.9
}
const outline: P[] = [
  ...Array.from({ length: 34 }, (_, i): P => [-16.5 + i, walk(-16.5 + i)]),
  [side, walk(side)],
  [side, -18],
  [13.05, -18],
  [13.05, -0.9],
  ...Array.from({ length: 30 }, (_, i): P => [12.9 - i, near(12.9 - i)]),
]
// The lawn across the east path, where the photographer stood for the long view.
const across: P[] = [
  [19.9, 9.5],
  [34.5, 9.5],
  [34.5, -13],
  [19.25, -13],
]
const low = (x: number, z: number) => 0.12 + 0.012 * Math.sin(1.1 * x + 0.8 * z)

function soil(
  f: Form,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  height: typeof rise,
  columns: number,
  rows: number,
) {
  for (let i = 0; i < columns; i++)
    for (let j = 0; j < rows; j++) {
      const at = (a: number, b: number): XYZ => {
        const x = x0 + ((x1 - x0) * a) / columns
        const n = Math.max(z0, z0 === -0.9 ? near(x) : z0),
          s = z1 > 90 ? walk(x) : z1
        const z = n + ((s - n) * b) / rows
        return [x, height(x, z) - 0.012, z]
      }
      f.use('leaf', 0x36421f, 0.9 + 0.2 * f.random())
      f.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j))
    }
}

export const greens = [0x3f5a2a, 0x54703a, 0x354a22, 0x647d42]
// A tuft of strap leaves that rise and bend over.
export function arching(f: Form, x: number, y: number, z: number, long: number, count: number) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996,
      l = long * (0.65 + 0.5 * f.random()),
      lean = 0.35 + 0.65 * ((i + 0.5) / count)
    const c = Math.cos(a),
      s = Math.sin(a),
      w = 0.028 * long
    const at = (t: number, side: number): XYZ => {
      const out = l * lean * t * (0.6 + 0.4 * t),
        up = l * (1.25 * t - lean * 0.95 * t * t),
        half = side * w * Math.min(1, 3.5 * (1 - t)) * (0.6 + 0.4 * Math.min(1, 4 * t))
      return [x + c * out - s * half, y + up, z + s * out + c * half]
    }
    f.use('leaf', greens[i % 4], 0.85 + 0.35 * f.random())
    const n = new Vector3(c * 0.4, 0.8, s * 0.4).normalize()
    for (let j = 0; j < 6; j++) {
      const [p, q, r, o] = [at(j / 6, -1), at(j / 6, 1), at((j + 1) / 6, 1), at((j + 1) / 6, -1)]
      f.tri(p, q, r, [n, n, n])
      f.tri(p, r, o, [n, n, n])
    }
  }
}

export function garden(f: Form) {
  soil(f, -16.5, side, -0.9, 99, rise, 44, 12)
  soil(f, 13.05, side, -18, -0.9, rise, 8, 20)
  soil(f, 19.4, 34.5, -13, 9.5, low, 10, 12)
  // Trodden earth under the building.
  f.use('stone', 0x5d5344)
  f.quad([-0.3, 0.33, -0.6], [13.1, 0.33, -0.6], [13.1, 0.33, -15.8], [-0.3, 0.33, -15.8])
  // Bent wire hoops with a lozenge net, as in the close view of the statue.
  f.use('metal', 0x5d625b)
  const fence = (a: P, b: P) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.round(long / 0.17)
    const at = (t: number, y: number): XYZ => {
      const x = a[0] + (b[0] - a[0]) * t,
        z = a[1] + (b[1] - a[1]) * t
      return [x, y, z]
    }
    for (let i = 0; i < n; i++) {
      const t = i / n,
        w = 0.3 / long
      const hoop = Array.from({ length: 8 }, (_, k): XYZ => {
        const a = (k / 7) * Math.PI
        return at(t + (w * (1 - Math.cos(a))) / 2, 0.21 + 0.13 * Math.sin(a) + 0.008 * Math.sin(i * 1.7))
      })
      f.tube([at(t, 0), ...hoop, at(t + w, 0)], 0.0028, 3)
      f.bar(at(t, 0.04), at(t + 0.17 / long, 0.21), 0.003)
      f.bar(at(t + 0.17 / long, 0.04), at(t, 0.21), 0.003)
    }
    f.bar(at(0, 0.21), at(1, 0.21), 0.004)
  }
  for (let x = -16; x < side - 0.6; x += 2.2) {
    const X = Math.min(side - 0.1, x + 2.2)
    // The way in to the steps.
    if (x > -3 && x < -2) {
      fence([x, walk(x) - 0.08], [-1.4, walk(-1.4) - 0.08])
      continue
    }
    fence([x, walk(x) - 0.08], [X, walk(X) - 0.08])
  }
  for (const [a, b] of [
    [walk(side), 0],
    [0, -12],
    [-12, -17.6],
  ])
    fence([side - 0.08, a], [side - 0.08, b])
  // The same wire along the lawn across the path.
  for (const [a, b] of [
    [9.3, 4],
    [4, -2],
    [-2, -8],
    [-8, -12.8],
  ])
    fence([19.98 - 0.03 * (9.5 - a) + 0.05, a], [19.98 - 0.03 * (9.5 - b) + 0.05, b])
  // Clumps of strap leaves among its shrubs.
  arching(f, 30.2, 0.1, 4.7, 0.95, 90)
  arching(f, 27.6, 0.1, 6.6, 0.7, 60)
  arching(f, 22.2, 0.1, -4.4, 0.7, 60)
  // The old tree left standing in the hanging garden. Bark in ridges, a fork
  // just under the eye, and shoots from the trunk.
  f.use('stone', 0x5c5144)
  const spine = (y: number): P => [2.64 + 0.05 * Math.sin(y * 0.9), -4.1 + 0.05 * Math.cos(y * 0.8)]
  const sides = 22,
    step = 0.13
  const skin = (y: number, k: number, base: (y: number) => P, r: number): { p: XYZ; n: Vector3 } => {
    const a = (k * 2 * Math.PI) / sides
    const ridge =
      1 +
      0.05 * Math.sin(5 * a + 1.8 * Math.sin(y * 1.9)) +
      0.035 * Math.sin(11 * a + 7 * y + Math.sin(3 * y)) +
      0.012 * Math.sin(y * 9 + 5 * a)
    const [x, z] = base(y)
    return {
      p: [x + r * ridge * Math.cos(a), y, z + r * ridge * Math.sin(a)],
      n: new Vector3(Math.cos(a), 0, Math.sin(a)),
    }
  }
  const limb = (from: number, to: number, base: (y: number) => P, r: (y: number) => number) => {
    for (let y = from; y < to; y += step)
      for (let k = 0; k < sides; k++) {
        const c = [
          skin(y, k, base, r(y)),
          skin(y, k + 1, base, r(y)),
          skin(y + step, k + 1, base, r(y + step)),
          skin(y + step, k, base, r(y + step)),
        ]
        f.tri(c[0].p, c[3].p, c[2].p, [c[0].n, c[3].n, c[2].n])
        f.tri(c[0].p, c[2].p, c[1].p, [c[0].n, c[2].n, c[1].n])
      }
  }
  const knot = (y: number, at: number, size: number) => size * Math.exp(-(((y - at) / 0.13) ** 2))
  limb(
    0.3,
    6.5,
    spine,
    (y) => 0.2 - 0.008 * y + knot(y, 4.7, 0.035) + knot(y, 2.2, 0.03) + 0.06 * Math.exp(-(y - 0.9) * 2),
  )
  limb(
    6.2,
    8.9,
    (y) => [2.66 + 0.1 * (y - 6.2), -4.1 - 0.05 * (y - 6.2)],
    () => 0.135,
  )
  limb(
    6.1,
    8.9,
    (y) => [2.6 - 0.28 * (y - 6.1), -4.06 + 0.1 * (y - 6.1)],
    () => 0.095,
  )
}

// Shrubs, blades and pots from the shared planting, and the picture that hung
// over the work table.
export function espritGrounds() {
  // One bed of gravel for the walks. It lies above the city's own coarse ground.
  groundBox(8.5, -0.42, 4.3, 57, 0.5, 47, 0xe9dcc4)
  // Blades reach just past the edge of the sod.
  const grown = (line: P[], cx: number, cz: number) =>
    line.map(([x, z]): P => [x + 0.03 * Math.sign(x - cx), z + 0.03 * Math.sign(z - cz)])
  turfed(grown(outline, 2, 2), rise, { tile: 0.4 })
  turfed(grown(across, 26, -2), low, { tile: 0.44 })
  const plant = (x: number, z: number, r: number, h: number) => bush(x, z, r, h, rise(x, z) - 0.02)
  // Thick laurel along the oval, the ragged thuja and its neighbours in front.
  for (let i = 0; i < 13; i++) {
    const x = -15.4 + i * 1.02
    plant(
      x,
      near(x) + 0.7 + 0.35 * Math.sin(i * 2.3),
      0.62 + 0.15 * Math.sin(i * 1.7),
      1.15 + 0.4 * Math.sin(i * 2.9),
    )
    if (i % 2) plant(x + 0.4, near(x) + 1.5, 0.45, 0.7 + 0.2 * Math.sin(i))
  }
  cone(0.5, 1.4, 0.36, 1.05, rise(0.5, 1.4))
  cone(0.44, 1.38, 0.31, 2.05, rise(0.5, 1.4))
  cone(-1.95, 1.75, 0.36, 1.1, rise(-1.95, 1.8))
  plant(1, 0.75, 0.42, 0.9)
  plant(-2, 0.75, 0.5, 0.95)
  plant(1.7, 1.55, 0.5, 0.62)
  plant(6.2, 1.2, 0.42, 0.95)
  plant(7.7, 1.7, 0.62, 0.78)
  // The big glossy clump under the old tree at the corner.
  plant(13.3, 4, 0.85, 1.7)
  plant(12.9, 3.4, 0.6, 1.1)
  plant(13.7, 3.1, 0.6, 1.25)
  plant(13.2, 1.5, 0.5, 0.9)
  globe(14.8, -0.2, 1.75, 1.2, rise(14.8, -0.2) - 0.05)
  for (const [x, z, r, h] of [
    [15.1, -9.9, 0.8, 1.05],
    [14.5, -10.8, 0.7, 0.9],
    [15.4, -11.4, 0.7, 1],
    [14.6, -13.6, 0.7, 1.1],
  ])
    plant(x, z, r, h)
  globe(21, 7.4, 1, 1.05, 0.02)
  for (const [x, z, r, h] of [
    [21.8, 3.9, 0.7, 0.9],
    [22.8, 3.1, 0.6, 0.7],
    [21.2, 9, 0.8, 1.2],
    [23.5, 8.6, 0.9, 1.4],
    [26.5, -11.5, 0.9, 1.4],
    [24.5, -12.4, 0.8, 1.2],
  ])
    bush(x, z, r, h, 0.03)
  // Beside the long view of the lettered wall: a bank of laurel at the left,
  // broad leaves and flowers in front.
  for (let i = 0; i < 11; i++)
    bush(
      25.6 + 0.62 * i,
      9.3 + 0.8 * Math.sin(i * 1.9),
      0.75 + 0.2 * Math.sin(i * 2.7),
      1.3 + 0.5 * Math.sin(i * 1.3 + 1),
      0.05,
    )
  for (const [x, z, turn, flowers] of [
    [29.4, 6.6, 20, undefined],
    [28.3, 7.3, 70, 'mixed'],
    [28.9, 5.6, 120, undefined],
    [22.3, 5, 40, undefined],
    [21.4, -7.5, 100, 'mixed'],
  ] as const)
    group(x, 0, z, turn, () =>
      ledge(0, 0.1, 0, 1.1, { depth: 0.8, rise: 0.75, drop: 0.2, both: true, flowers, bloom: 0.35 }),
    )
  // Hanging garden: trough along the sienna wall, planter by the west door.
  for (let i = 0; i < 10; i++)
    bush(7.2, -2.15 - i * 0.7, 0.4, 0.5 + 0.55 * Math.abs(Math.sin(i * 2.1 + 0.8)), 1.42)
  bush(7.2, -0.6, 0.24, 0.5, 1.42)
  for (let i = 0; i < 4; i++)
    bush(0.72, -1.95 - i * 0.42, 0.26, 0.5 + 0.35 * Math.abs(Math.sin(i * 1.9 + 1)), 1.5)
  // Broad leaves and a few flowers between them, and more pots by the trough.
  for (let i = 0; i < 5; i++)
    group(7.05, 0, -2.6 - 1.35 * i, 90, () =>
      ledge(0, 1.42, 0, 1, {
        depth: 0.4,
        rise: 0.42 + 0.14 * Math.sin(i * 2.3),
        drop: 0.12,
        flowers: i % 2 ? 'mixed' : undefined,
        bloom: 0.3,
      }),
    )
  bush(7.3, -0.5, 0.2, 0.34, 2.09)
  bush(6.5, -4.6, 0.24, 0.42, 1.3)
  bush(6.55, -3.7, 0.2, 0.36, 1.28)
  // Le Balustre by Léger, sold from this wall in 1925.
  group(salon.east - 0.06, 0, 0, 90, () =>
    painting(
      'leger-balustre',
      [
        [-4.9, 1.8],
        [-3.75, 1.8],
        [-3.75, 3.31],
        [-4.9, 3.31],
      ],
      0,
      0,
      0,
      { tone: 0x6b5a45 },
    ),
  )
}
