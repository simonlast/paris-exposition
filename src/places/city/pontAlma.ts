import * as T from 'three'
import { repeat, round, solid } from './bridgeStone.ts'
import { Mass } from './mass.ts'
import { almaRoad, pontAlma } from '../../world/pontAlma.ts'

// The Pont de l'Alma of 1856, replaced in 1970. Achille Quinet's stereo view of about 1860 (Getty
// 84.XC.979.8462) shows its downstream side, 2,500 dots wide for each eye. Solved with one camera
// and the soldiers 5.2 m tall, the arches, cornice and parapet fit within two dots, and its three
// equal arches reach from quay to quay as our map has them.
const stone = 0xb5ad9f,
  white = 0xc6bfb1,
  worn = 0x99907f,
  joint = 0x6a6457,
  setts = 0x74716c
const wall = 10,
  horn = 2.8
const { pierTop: cap, pier, pitch } = pontAlma
// Each arch: its middle, half its width between the caps and its rise above them.
const arches = [
  { mid: -pitch, half: 17.59, rise: 3.51 },
  { mid: 0, half: 16.94, rise: 4.2 },
  { mid: pitch, half: 17.59, rise: 3.51 },
]
// The road climbs to the middle. The cornice, the parapet and the setts all follow it.
const slope = 0.0165
const bed = cap + 5.5
const climb = (x: number) => -slope * Math.abs(x)
// Where the road is down at the level of the banks, 6 cm over their gravel.
const level = (0.5 - 0.06 + bed) / slope
const end = 67

type Point = T.Vector3Tuple

// A bar along the bridge that climbs with the road. Heights are those at the middle of the river.
function bar(
  m: Mass,
  a: number,
  b: number,
  low: number,
  high: number,
  z0: number,
  z1: number,
  tint: number,
) {
  if (a < 0 && b > 0) {
    bar(m, a, 0, low, high, z0, z1, tint)
    bar(m, 0, b, low, high, z0, z1, tint)
    return
  }
  const [c, d] = z0 < z1 ? [z0, z1] : [z1, z0]
  const at = (x: number, y: number, z: number): Point => [x, y + climb(x), z]
  const face = (...p: [Point, Point, Point, Point]) => m.quad(...p, tint)
  face(at(a, low, d), at(b, low, d), at(b, high, d), at(a, high, d))
  face(at(b, low, c), at(a, low, c), at(a, high, c), at(b, high, c))
  face(at(b, low, d), at(b, low, c), at(b, high, c), at(b, high, d))
  face(at(a, low, c), at(a, low, d), at(a, high, d), at(a, high, c))
  face(at(a, high, d), at(b, high, d), at(b, high, c), at(a, high, c))
  face(at(a, low, c), at(b, low, c), at(b, low, d), at(a, low, d))
}

// Cow's horns: the arch is a flat curve on the face and a full half ellipse 2.8 m further in, so
// the water runs in as through a funnel.
function vault(m: Mass, { mid, half, rise }: (typeof arches)[number]) {
  const steps = 72,
    foot = -9.5
  const radius = (half * half + rise * rise) / (2 * rise)
  const outer = (u: number): [number, number] => [
    mid + half * u,
    cap + rise - radius + Math.sqrt(radius * radius - half * half * u * u),
  ]
  const inner = (u: number): [number, number] => [
    mid + (half + 0.62) * Math.sin((u * Math.PI) / 2),
    foot + (cap + rise - foot) * Math.cos((u * Math.PI) / 2),
  ]
  const inside = wall - horn
  for (let j = 0; j < steps; j++) {
    // Closer together towards the feet, where the horn turns fastest.
    const u = Math.sin(((2 * j) / steps - 1) * (Math.PI / 2)),
      v = Math.sin(((2 * (j + 1)) / steps - 1) * (Math.PI / 2))
    const [a, b, c, d] = [outer(u), outer(v), inner(u), inner(v)]
    // The barrel and, on both sides, the horn and the wall over it.
    m.quad([...c, -inside], [...d, -inside], [...d, inside], [...c, inside], stone)
    for (const s of [1, -1]) {
      const quad = (p: Point, q: Point, r: Point, t: Point, tint: number) =>
        s > 0 ? m.quad(p, q, r, t, tint) : m.quad(q, p, t, r, tint)
      // In strips, as one long face would twist and cut the pier in saw teeth.
      const on = (p: number[], q: number[], k: number): Point => [
        T.MathUtils.lerp(p[0], q[0], k / 8),
        T.MathUtils.lerp(p[1], q[1], k / 8),
        s * T.MathUtils.lerp(inside, wall, k / 8),
      ]
      for (let k = 0; k < 8; k++) quad(on(c, a, k), on(d, b, k), on(d, b, k + 1), on(c, a, k + 1), stone)
      quad(
        [...a, s * wall],
        [...b, s * wall],
        [b[0], bed + climb(b[0]), s * wall],
        [a[0], bed + climb(a[0]), s * wall],
        stone,
      )
    }
  }
  // The arch stones lie flush in the wall, 73 to an arch, each in its own tone.
  const count = 73,
    angle = Math.asin(half / radius),
    centre = cap + rise - radius
  for (const s of [1, -1])
    for (let i = 0; i < count; i++) {
      const at = (k: number, r: number): Point => {
        const t = -angle + (2 * angle * k) / count
        return [mid + Math.sin(t) * r, centre + Math.cos(t) * r, s * (wall + 0.03)]
      }
      const quad = (p: Point, q: Point, r: Point, t: Point, tint: number) =>
        s > 0 ? m.quad(p, q, r, t, tint) : m.quad(q, p, t, r, tint)
      const shade = [stone, 0xbbb3a5, 0xaea698, 0xb8b0a1, 0xb2aa9b][(i * 7 + (i >> 2) * 3) % 5]
      quad(
        at(i, radius),
        at(i + 0.965, radius),
        at(i + 0.965, radius + 1.05),
        at(i, radius + 1.05),
        shade,
      )
      quad(
        at(i + 0.965, radius),
        at(i + 1, radius),
        at(i + 1, radius + 1.05),
        at(i + 0.965, radius + 1.05),
        joint,
      )
    }
}

function pierOf(m: Mass, x: number) {
  const shaft = 4.15
  const profile: [number, number, number][] = [[shaft + 0.1, -9.6, worn]]
  for (let y = -9.1; y < cap - 0.75; y += 0.47) {
    const tint = y < -7.7 ? 0x7a7462 : y < -7.2 ? worn : stone
    profile.push(
      [shaft, y, tint],
      [shaft - 0.03, y, joint],
      [shaft - 0.03, y + 0.03, joint],
      [shaft, y + 0.03, joint],
    )
  }
  profile.push(
    [shaft, cap - 0.62, stone],
    [shaft + 0.06, cap - 0.6, white],
    [shaft + 0.08, cap - 0.52, white],
    [shaft + 0.24, cap - 0.44, white],
    [shaft + 0.3, cap - 0.42, worn],
    [shaft + 0.3, cap - 0.12, white],
    [shaft + 0.24, cap - 0.06, white],
    [shaft + 0.02, cap - 0.03, white],
    [0, cap, worn],
  )
  // Only as deep as the horns: further in the barrel comes down to the water.
  for (const turn of [0, 180])
    m.at(0, 0, 0, turn, () =>
      m.at(turn ? -x : x, 0, wall - horn / 2, 0, () => round(m, 0, horn / 2, profile, 0.46, true)),
    )
}

// Between two of the dies: a stone panel left and right, eight balusters in the middle.
const bay = 3.25
function balusterSpots(): Point[] {
  const spots: Point[] = []
  for (const s of [-1, 1])
    for (let i = -20; i < 20; i++) {
      const x = (i + 0.5) * bay
      if (onPier(x)) continue
      for (let k = 0; k < 8; k++) {
        const at = x + (k - 3.5) * 0.243
        spots.push([at, bed + 0.71 + climb(at), s * (wall + 0.1)])
      }
    }
  return spots
}
const onPier = (x: number) => Math.abs(Math.abs(x) - pier) < 1.7

export function pontDeLAlma(m: Mass) {
  m.at(pontAlma.x, 0, pontAlma.z, pontAlma.bearing, () => {
    for (const arch of arches) vault(m, arch)
    // Setts between two paved footways.
    bar(m, -level, level, bed, bed + 0.5, -6.3, 6.3, setts)
    for (const [a, b] of [
      [almaRoad.north, -level],
      [level, almaRoad.south],
    ])
      m.quad([a, 0.06, 6.3], [b, 0.06, 6.3], [b, 0.06, -6.3], [a, 0.06, -6.3], setts)
    for (const s of [-1, 1]) {
      const strip = (
        a: number,
        b: number,
        low: number,
        high: number,
        out: number,
        tint: number,
        from = 0,
      ) => bar(m, a, b, bed + low, bed + high, s * (wall + from), s * (wall + out), tint)
      bar(m, -end, end, bed, bed + 0.62, s * 6.3, s * wall, 0x8f8a81)
      // Cornice: a plain band, a rounded one over it, and a ledge that has gone dark. It breaks
      // forward over the piers.
      const lay = (a: number, b: number, out: number) => {
        strip(a, b, -0.03, 0.16, out + 0.1, white, -0.3)
        strip(a, b, 0.16, 0.22, out + 0.16, white, -0.3)
        strip(a, b, 0.22, 0.405, out + 0.34, white, -0.3)
        // The ledge starts where the footway ends, and its lip lies before it, not under it.
        strip(a, b, 0.405, 0.49, out + 0.4, white, out + 0.36)
        strip(a, b, 0.405, 0.53, out + 0.36, worn)
      }
      const flat = 3.65
      const breaks = [-end, -pier - flat, -pier + flat, pier - flat, pier + flat, end]
      breaks.slice(1).forEach((b, i) => lay(breaks[i], b, i % 2 ? 0.3 : 0))
      for (const x of [-pier, pier]) {
        // The flat pier the soldier stands against, and the wall beside it.
        solid(m, x, cap - 0.2, s * (wall - 0.2), 9, 3, 0.4, stone)
        const top = bed + climb(Math.abs(x) + 4.5)
        solid(m, x, cap + 2.8, s * (wall - 0.2), 9, top - cap - 2.8, 0.4, stone)
        solid(
          m,
          x,
          cap - 0.2,
          s * (wall + 0.1),
          2 * flat,
          bed + climb(Math.abs(x) - flat) - cap + 0.2,
          0.24,
          stone,
        )
      }
      for (const e of [-1, 1])
        solid(m, e * 64.6, -9.5, s * (wall - 0.1), 6.6, bed + climb(67) + 9.5, 0.4, stone)
      // Parapet: a plinth, dies every 3.25 m, panels, balusters and a rail.
      strip(-end, end, 0.53, 0.71, 0.27, white, -0.07)
      strip(-end, end, 1.3, 1.36, 0.25, white, -0.05)
      strip(-end, end, 1.36, 1.49, 0.32, white, -0.12)
      for (let i = -20; i <= 20; i++)
        strip(i * bay - 0.19, i * bay + 0.19, 0.53, 1.36, 0.29, white, -0.09)
      for (let i = -20; i < 20; i++) {
        const x = (i + 0.5) * bay
        if (onPier(x)) strip(x - 1.63, x + 1.63, 0.71, 1.3, 0.2, stone)
        else
          for (const e of [-1, 1]) strip(x + e * 1.3 - 0.33, x + e * 1.3 + 0.33, 0.71, 1.3, 0.2, stone)
      }
    }
    for (const x of [-pier, pier]) pierOf(m, x)
  })
}

// One stone baluster, 59 cm high, of the usual pear shape: the photograph shows no more than its
// neck and its belly.
const profile: [number, number][] = [
  [0.085, 0],
  [0.085, 0.05],
  [0.05, 0.07],
  [0.055, 0.1],
  [0.088, 0.18],
  [0.082, 0.26],
  [0.05, 0.4],
  [0.042, 0.47],
  [0.066, 0.49],
  [0.05, 0.52],
  [0.085, 0.54],
  [0.085, 0.6],
]
export function balustersOfAlma(material: T.Material) {
  const one = new Mass()
  one.turned(0, 0, profile, 8, white)
  return repeat("Balusters of the Pont de l'Alma", one, material, balusterSpots(), pontAlma)
}
