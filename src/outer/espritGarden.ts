import { Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import { bush, cone, conifer, fringe, globe, ledge, turfed } from '../gardens.ts'
import { group, groundBox } from '../kit.ts'
import { painting } from '../paintings.ts'
import { salon } from './espritRoom.ts'

// The lawn that rises to L'Esprit Nouveau, its paths, wire hoops and shrubs.
// Rays through five photographs of the Fondation Le Corbusier put the ground
// under the front at 0.38 m and at 0.45 m beside the lettered wall, falling
// to the paths. See research/atlas/outer.md. Same frame as the pavilion.
type P = [number, number]
export const oval = { x: -6.5, z: -7.4, rx: 8.2, rz: 7.7 }
const smooth = (t: number) => {
  const u = Math.min(1, Math.max(0, t))
  return u * u * (3 - 2 * u)
}
export const walk = (x: number) => 6 + 0.3 * Math.sin(x * 0.21 + 0.4) - 1.4 * smooth((x - 14) / 3)
const side = 17
export const rise = (x: number, z: number) =>
  0.05 +
  0.33 *
    smooth((walk(x) - z) / 4.4) *
    smooth((x + 18) / 4) *
    smooth((side + 0.5 - x) / 3.4) *
    smooth((z + 19) / 3) +
  0.012 * Math.sin(1.3 * x + 0.6 * z) * Math.sin(0.9 * z - 0.4 * x)
// Northern limit of the turf in front of the hall and the cell.
const near = (x: number) => {
  const q = 1 - ((x - oval.x) / (oval.rx + 0.1)) ** 2
  if (x < 0 && q > 0) return oval.z + (oval.rz + 0.1) * Math.sqrt(q)
  return x < 0 ? -6 : -0.9
}
const outline: P[] = [
  ...Array.from({ length: 34 }, (_, i): P => [-16.5 + i, walk(-16.5 + i)]),
  [side, walk(side)],
  [side + 0.1, 0],
  [side - 0.4, -12],
  [side - 1, -18],
  [13.05, -18],
  [13.05, -0.9],
  ...Array.from({ length: 30 }, (_, i): P => [12.9 - i, near(12.9 - i)]),
]
// The lawn across the east path, where the photographer stood for the long view.
const across: P[] = [
  [20, 9.5],
  [27.5, 9.5],
  [27.5, -13],
  [19.6, -13],
  [19.4, -2],
]
const low = (x: number, z: number) => 0.06 + 0.012 * Math.sin(1.1 * x + 0.8 * z)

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
      f.use('leaf', 0x3d4a24, 0.92 + 0.16 * f.random())
      f.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j))
    }
}

export function garden(f: Form) {
  soil(f, -16.5, side, -0.9, 99, rise, 44, 12)
  soil(f, 13.05, side, -18, -0.9, rise, 8, 20)
  soil(f, 19.5, 27.5, -13, 9.5, low, 6, 12)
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
    fence([x, walk(x) - 0.08], [X, walk(X) - 0.08])
  }
  for (const [a, b] of [
    [walk(side), 0],
    [0, -12],
    [-12, -17.6],
  ])
    fence([side - (a < -11 ? 0.4 : 0), a], [side - (b < -11 ? (b < -17 ? 1 : 0.4) : 0), b])
  // The old tree left standing in the hanging garden. Bark in ridges, a fork
  // just under the eye, and shoots from the trunk.
  f.use('wood', 0x3a3229)
  const spine = (y: number): P => [2.64 + 0.05 * Math.sin(y * 0.9), -4.1 + 0.05 * Math.cos(y * 0.8)]
  const sides = 22,
    step = 0.13
  const skin = (y: number, k: number, base: (y: number) => P, r: number): { p: XYZ; n: Vector3 } => {
    const a = (k * 2 * Math.PI) / sides
    const ridge =
      1 +
      0.05 * Math.sin(5 * a + 1.8 * Math.sin(y * 1.9)) +
      0.035 * Math.sin(11 * a + 7 * y + Math.sin(3 * y)) +
      0.03 * Math.sin(y * 13 + 3 * a)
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
  const green = [0x3f5a2a, 0x53703a, 0x34491f, 0x688246]
  for (const [y, a, n] of [
    [3.05, 2.4, 70],
    [2.85, 0.4, 40],
    [5.5, 0.2, 90],
    [5.7, 2.9, 60],
    [6.4, 5.4, 60],
  ])
    for (let i = 0; i < n; i++) {
      const [x, z] = spine(y),
        t = f.random() ** 0.7,
        b = a + 0.7 * (f.random() - 0.5)
      const reach = 0.2 + (y > 5 ? 1 : 0.42) * t
      const p: XYZ = [
        x + Math.cos(b) * reach,
        y + 0.22 * Math.sin(3 * t) + 0.2 * (f.random() - 0.6),
        z + Math.sin(b) * reach,
      ]
      f.leaf(p, new Vector3(Math.cos(b), 0.3, Math.sin(b)), 0.15, green)
    }
}

// Shrubs, blades and pots from the shared planting, and the picture that hung
// over the work table.
export function espritGrounds() {
  // Gravel walks before the front and beside the lettered wall.
  groundBox(1.5, -0.46, 8.2, 38, 0.5, 5.4, 0xcdc8c1)
  groundBox(18.4, -0.462, -4.5, 3.6, 0.5, 21, 0xcdc8c1)
  turfed(outline, rise)
  turfed(across, low)
  for (let i = 0; i < 6; i++) fringe([side - 0.05, 4 - 3.4 * i], [side - 0.1, 0.8 - 3.4 * i], rise, 0.5)
  const plant = (x: number, z: number, r: number, h: number) => bush(x, z, r, h, rise(x, z) - 0.02)
  // Thick laurel along the oval, the ragged thuja and its neighbours in front.
  for (let i = 0; i < 15; i++) {
    const x = -15.4 + i * 1.02
    plant(
      x,
      near(x) + 0.7 + 0.35 * Math.sin(i * 2.3),
      0.62 + 0.15 * Math.sin(i * 1.7),
      1.15 + 0.4 * Math.sin(i * 2.9),
    )
    if (i % 2) plant(x + 0.4, near(x) + 1.5, 0.45, 0.7 + 0.2 * Math.sin(i))
  }
  conifer(0.55, 1.35, 0.42, 1.95, rise(0.5, 1.4))
  cone(-0.75, 1.75, 0.36, 1.1, rise(-0.7, 1.8))
  plant(-0.2, 1.05, 0.5, 0.95)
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
  // Hanging garden: trough along the sienna wall, planter by the west door.
  for (let i = 0; i < 9; i++)
    bush(7.43, -2.35 - i * 0.78, 0.3, 0.62 + 0.3 * Math.abs(Math.sin(i * 2.1)), 1.44)
  for (let i = 0; i < 4; i++)
    bush(0.72, -1.95 - i * 0.42, 0.26, 0.5 + 0.35 * Math.abs(Math.sin(i * 1.9 + 1)), 1.5)
  ledge(1.62, 2.02, -0.55, 0.3, { depth: 0.24, rise: 0.4, drop: 0.12, flowers: undefined })
  ledge(2.2, 2.02, -0.62, 0.28, { depth: 0.24, rise: 0.36, drop: 0.12, bloom: 0.3 })
  bush(7.2, -0.75, 0.2, 0.4, 2.0)
  bush(7.25, -1.95, 0.24, 0.55, 1.36)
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
