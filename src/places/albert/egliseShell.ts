import type { Form, XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { box, cut as cutWall, jamb, plate, worn } from '../outer/espagneTile.ts'
import { leads } from './egliseGlass.ts'
import { bay, chapel, main, nave, porch, roof, tower } from './eglisePlan.ts'

// Walls, tower and roofs of the village church. Thrown lime roughcast over
// everything, half-round tiles in rows under the eaves and one row on every slope.
export const lime = 0xc9c1b2
export const clay = [0xa9876f, 0xb4917a, 0x9c7a64, 0xbd9c86, 0xa58a78]
const cut = (
  f: Form,
  area: readonly [number, number, number, number],
  holes: readonly P[][],
  deep: number,
  tone: (x: number, y: number) => number,
  colour: number,
  inner?: number,
) => cutWall(f, area, holes, deep, tone, colour, inner, 'spatter')

export function shell(f: Form) {
  towerFront(f)
  towerBody(f)
  naveWalls(f)
  chapels(f)
  roofs(f)
}
const flip = (line: readonly P[]): P[] => [...line].reverse().map(([x, y]): P => [-x, y])
// A face between two points of the ground, seen with `a` at the left. `fn` draws in a
// frame whose x runs from a to b and whose z points out of the wall.
export function facing(f: Form, a: P, b: P, fn: (wide: number) => void) {
  const wide = Math.hypot(b[0] - a[0], b[1] - a[1])
  const bearing = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
  f.at(a[0], 0, a[1], bearing, () => fn(wide))
}
const rough = (f: Form) => f.use('spatter', lime)

function towerFront(f: Form) {
  const { half, shoulder } = tower
  const peak: P[] = [
    [0.65, 12.36],
    [1.25, 12.95],
    [porch.half, 12.34],
  ]
  const opening: P[] = [
    [porch.half, 0],
    [porch.half, 12.34],
    peak[1],
    peak[0],
    [0.65, 10.62],
    ...flip([[porch.half, 0], [porch.half, 12.34], peak[1], peak[0], [0.65, 10.62]]),
  ]
  // The four openings between the arms of the cross.
  const bells = [-1, 1].flatMap((s) => [
    box(Math.min(s * 0.52, s * 1.12), 15.79, Math.max(s * 0.52, s * 1.12), 16.62),
    box(Math.min(s * 0.52, s * 1.08), 14.0, Math.max(s * 0.52, s * 1.08), 14.8),
  ])
  const tone = worn(3, 0, [
    [-2.8, -2.2, shoulder, 2.4],
    [2.2, 2.8, shoulder, 2.4],
    [-1.8, 1.8, 13.8, 1.2],
  ])
  rough(f)
  // Piers, then the head of the wall above them.
  for (const s of [-1, 1])
    f.at(s * 2.325, 0, 0, 0, () => {
      const pier = (l: number, b: number, r: number, t: number) =>
        cut(f, [l, b, r, t], [], 0, (x, y) => tone(x + s * 2.3, y), lime)
      // Beside the porch the glazed ware runs a little over its edge.
      const inner = porch.wide - 2.325
      if (s > 0) pier(inner, 0, 0.475, porch.head)
      else pier(-0.475, 0, -inner, porch.head)
      pier(-0.475, porch.head, 0.475, 12.3)
    })
  f.use('spatter', lime, 0.97)
  const { upper, eaves, top } = tower
  const head: P[] = [
    [half, 12.3],
    [half, shoulder],
    [upper, shoulder + tower.ramp],
    [upper, eaves],
    [0, top],
  ]
  const whole = [
    [porch.half, 12.3],
    ...head,
    ...flip(head.slice(0, 4)),
    [-porch.half, 12.3],
    [-porch.half, 12.34],
    [-1.25, 12.95],
    [-0.65, 12.36],
    [-0.65, 10.62],
    [0.65, 10.62],
    [0.65, 12.36],
    [1.25, 12.95],
    [porch.half, 12.34],
  ]
  f.slab(
    whole.map(([x, y]) => [x, y]),
    0,
    0,
    bells.map((b) => b.map(([x, y]) => [x, y])),
  )
  f.use('spatter', lime, 0.86)
  jamb(f, opening, 0, porch.back, true)
  for (const b of bells) jamb(f, b, 0, -0.55)
  // Wall between the piers, over an opening with cut corners.
  const mid = -0.47
  const crown: P[] = [
    [porch.half, 8.02],
    [0.79, 8.6],
    [-0.79, 8.6],
    [-porch.half, 8.02],
  ]
  f.use('spatter', lime, 0.98)
  f.slab([...crown.map(([x, y]) => [x, y]), [-porch.half, 13], [porch.half, 13]], mid, 0)
  f.use('spatter', lime, 0.8)
  for (let i = 1; i < crown.length; i++) {
    const [a, b] = [crown[i - 1], crown[i]]
    f.quad([b[0], b[1], mid], [b[0], b[1], porch.back], [a[0], a[1], porch.back], [a[0], a[1], mid])
  }
  // Bell chamber, dark behind its openings.
  f.use('plaster', 0x4a463f)
  plate(f, box(-1.6, 13.9, 1.6, 16.8), -0.56, 0)
  brackets(f)
  // Plinth of dressed render, and the pier's inner side.
  for (const s of [-1, 1]) {
    f.use('plaster', 0xbab2a3, 0.94)
    f.box(s * 2.373, 0, -0.62, 0.945, 0.62, 1.33, 0.025)
  }
}
// Four rows of cut blocks that step out from the wall to carry the cross.
function brackets(f: Form) {
  const [w, h] = [0.43, 0.415]
  for (let r = 0; r < 4; r++) {
    const out = 0.12 + r * 0.117,
      y = 8.98 + r * h
    // Every other row is shifted by half a block, and ends in two halves.
    const edges = r % 2 ? [-1.5, -1, 0, 1, 1.5] : [-1.5, -0.5, 0.5, 1.5]
    for (let i = 1; i < edges.length; i++) {
      const [a, b] = [
        edges[i - 1] * w + (i > 1 ? 0.055 : 0),
        edges[i] * w - (i < edges.length - 1 ? 0.055 : 0),
      ]
      f.use('spatter', lime, 0.98)
      f.box((a + b) / 2, y, -0.47 + out / 2, b - a, h - 0.05, out, 0.012)
    }
    // The gaps between the blocks go deep, and hold the shade seen in A47107.
    f.use('spatter', lime, 0.62)
    f.box(0, y, -0.47 + (out * 0.35) / 2, 3 * w - 0.04, h, out * 0.35)
  }
  f.use('spatter', lime, 0.98)
  f.box(0, 8.98 + 4 * h - 0.002, -0.236, 1.3, 0.012, 0.47)
}

function towerBody(f: Form) {
  const { half, upper, back, shoulder, eaves, top } = tower
  for (const s of [-1, 1] as const) {
    // Lower stage, from the ground at the side and from the roof behind.
    const at = (x: number): [P, P] =>
      s < 0
        ? [
            [-x, back],
            [-x, 0],
          ]
        : [
            [x, 0],
            [x, back],
          ]
    facing(f, ...at(half), (w) =>
      cut(f, [0, 0, w, shoulder], [], 0, worn(5 + s, 0, [[0, w, shoulder - 0.1, 1.8]]), lime),
    )
    facing(f, ...at(upper), (w) =>
      cut(
        f,
        [0, shoulder + tower.ramp - 0.07, w, eaves],
        [],
        0,
        worn(8 + s, 0, [[0, w, eaves - 0.5, 1.6]]),
        lime,
      ),
    )
    slope(f, [s * upper, shoulder + tower.ramp], [s * half, shoulder], back, 0, 0.055)
    // The eaves above, on rows of tile ends.
    facing(f, ...at(upper), (w) => scales(f, w, eaves - 0.02, 4))
    slope(f, [0, top], [s * upper, eaves], back - 0.02, 0.02, 0.2)
  }
  f.at(0, 0, back, 180, () => {
    const line: P[] = [
      [half, 9],
      [half, shoulder],
      [upper, shoulder + tower.ramp],
      [upper, eaves],
      [0, top],
    ]
    f.use('spatter', lime, 0.96)
    plate(f, [...line, ...flip(line.slice(0, 4))], 0, 0)
  })
  f.use('stone', clay[0], 0.92)
  f.tube(
    [
      [0, top + 0.12, back - 0.06],
      [0, top + 0.12, 0.08],
    ],
    0.075,
    9,
  )
}
// A course of half-round tiles down a slope from `a` at the top to `b` at the eaves,
// between two depths. They run down the slope, hollow and hump by turns.
function slope(f: Form, a: P, b: P, z0: number, z1: number, over = 0.13) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    long = Math.hypot(dx, dy)
  const [ux, uy] = [dx / long, dy / long]
  const [nx, ny] = dx > 0 ? [-uy, ux] : [uy, -ux]
  const up = ny > 0 ? 1 : -1
  const wide = 0.19,
    n = Math.max(2, Math.round((z1 - z0 + 0.1) / wide)),
    rows = Math.max(1, Math.round((long + over) / 0.33))
  const pitch = (z1 - z0 + 0.1) / n
  // The bed of mortar under the tiles, which closes the hollows at the eaves.
  const bed = (at: number, lift: number, z: number): XYZ => [
    a[0] + ux * at + up * nx * lift,
    a[1] + uy * at + up * ny * lift,
    z,
  ]
  const lip = long + over - 0.045
  const both = (p: XYZ, q: XYZ, r: XYZ, t: XYZ) => {
    f.quad(p, q, r, t)
    f.quad(t, r, q, p)
  }
  f.use('spatter', lime, 0.86)
  both(bed(lip, -0.005, z0), bed(lip, -0.005, z1), bed(lip, 0.075, z1), bed(lip, 0.075, z0))
  both(bed(0, -0.005, z0), bed(0, -0.005, z1), bed(lip, -0.005, z1), bed(lip, -0.005, z0))
  for (const z of [z0, z1])
    both(bed(0, -0.005, z), bed(lip, -0.005, z), bed(lip, 0.06, z), bed(0, 0.06, z))
  for (let k = 0; k < n; k++)
    for (let j = 0; j < rows; j++) {
      const [s, t] = [(j * (long + over)) / rows - 0.03, ((j + 1) * (long + over)) / rows]
      const z = z0 - 0.05 + (k + 0.5) * pitch
      f.use('stone', clay[Math.floor(f.random() * clay.length)], 0.92 * f.vary(0.1))
      const p = (at: number, lift: number): XYZ => [
        a[0] + ux * at + up * nx * lift,
        a[1] + uy * at + up * ny * lift,
        z,
      ]
      f.tube([p(s, 0.052), p((s + t) / 2, 0.062), p(t, 0.072)], (q) => pitch * (0.47 + 0.05 * q), 9)
      // Both ends are filled with mortar, so no thin edge stands against the sky.
      f.use('spatter', lime, 0.62)
      for (const [at, r, lift] of [
        [s + 0.004, pitch * 0.465, 0.052],
        [t - 0.006, pitch * 0.515, 0.072],
      ]) {
        const c = p(at, lift)
        const rim = (i: number): XYZ => {
          const g = (i * 2 * Math.PI) / 9
          const q = p(at, lift + r * Math.sin(g))
          return [q[0], q[1], q[2] + r * Math.cos(g)]
        }
        for (let i = 0; i < 9; i++) {
          f.tri(c, rim(i), rim(i + 1))
          f.tri(c, rim(i + 1), rim(i))
        }
      }
    }
}
// Rows of tile ends that step out under an eaves, each row over the gaps of the last.
export function scales(f: Form, wide: number, top: number, rows: number, sag = 0) {
  const pitch = wide / Math.max(2, Math.round(wide / 0.185)),
    high = 0.128
  for (let r = 0; r < rows; r++) {
    const y = top - (rows - r) * high,
      out = 0.05 + 0.055 * r,
      shift = r % 2 ? 0.5 : 0
    const n = Math.round(wide / pitch) + (shift ? 1 : 0)
    // The bed that the row is laid in.
    f.use('plaster', 0x8d8272, 0.62)
    f.box(wide / 2, y, out / 2 - 0.03, wide + 0.02, high + 0.004, Math.max(0.02, out - 0.02))
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5 - shift) * pitch
      if (x < -0.02 || x > wide + 0.02) continue
      tileEnd(f, x, y - sag, out, pitch * 0.49, high * 1.04)
    }
  }
}
// The end of a half-round tile laid hump up: a thick arched rim round a hollow.
function tileEnd(f: Form, x: number, y: number, out: number, r: number, h: number) {
  f.use('stone', clay[Math.floor(f.random() * clay.length)], f.vary(0.12))
  const n = 8,
    rim = 0.02
  const ring = (k: number, i: number): P => {
    const a = (i * Math.PI) / n
    return [x + k * r * Math.cos(a), y + (h - (1 - k) * r) * Math.sin(a) * (k < 1 ? k : 1)]
  }
  const z = out + 0.03
  for (let i = 0; i < n; i++) {
    const [a, b] = [ring(1, i), ring(1, i + 1)]
    const [c, d] = [ring(1 - rim / r, i), ring(1 - rim / r, i + 1)]
    f.quad([c[0], c[1], z], [a[0], a[1], z], [b[0], b[1], z], [d[0], d[1], z])
    f.quad([a[0], a[1], z], [a[0], a[1], -0.02], [b[0], b[1], -0.02], [b[0], b[1], z])
    f.quad([d[0], d[1], z], [d[0], d[1], z - 0.07], [c[0], c[1], z - 0.07], [c[0], c[1], z])
  }
}

function naveWalls(f: Form) {
  const n = main.length
  for (let i = 0; i < n; i++) {
    const [b, a] = [main[i], main[(i + 1) % n]]
    if (i === n - 1) continue
    // main runs from the tower round by the east, so the outside lies to the right.
    const [from, to] = [b, a]
    const flank = Math.abs(from[0] - to[0]) < 0.01
    const seed = 11 + i * 1.7
    facing(f, from, to, (w) => {
      const at = (t: number): P => [
        from[0] + ((to[0] - from[0]) * t) / w,
        from[1] + ((to[1] - from[1]) * t) / w,
      ]
      const y = (t: number) => roof(...at(t))
      const stops = [0, w]
      if (flank && (from[1] - nave.cross) * (to[1] - nave.cross) < 0)
        stops.push(Math.abs(nave.cross - from[1]))
      if (!flank && from[0] * to[0] < 0) stops.push(Math.abs(from[0]))
      stops.sort((p, q) => p - q)
      const low = Math.min(...stops.map(y)) - 0.02
      const holes = openings(from, to)
      const tone = worn(seed, 0, [[0, w, low, 1.6]])
      const areas: [number, number, number, number][] = [[0, 0, w, low]]
      if (flank && Math.abs(from[0]) === chapel.inner) {
        // Open behind the arch of the chapel, or the light of its windows ends at this wall.
        const [p, q] = [chapel.near - 0.25, chapel.far + 0.25]
          .map((z) => Math.abs(z - from[1]))
          .sort((m, n) => m - n)
        areas.splice(0, 1, [0, 0, p, low], [q, 0, w, low], [p, chapel.eaves + 0.5, q, low])
      }
      for (const area of areas) cut(f, area, holes, 0.2, tone, lime, 0xb9b1a2)
      // A dark face in the middle of the wall, turned inwards, or the day shows through the
      // joints of the lining inside.
      f.use('plaster', 0x2a2622)
      const dark = holes.length
        ? [
            [0, 0, w, lights.bottom - 0.05],
            [0, lights.top + 0.05, w, low],
          ]
        : areas
      for (const [l, b, r, t] of dark) f.quad([r, b, -0.17], [l, b, -0.17], [l, t, -0.17], [r, t, -0.17])
      // The gable above is one sheet that throws no shadow, so it gets such a face as well.
      const head: P[] = [
        [0, low - 0.02],
        [w, low - 0.02],
        ...[...stops].reverse().map((t): P => [t, y(t)]),
      ]
      f.at(0, 0, -0.17, 180, () => plate(f, flip(head), 0, 0))
      for (const h of holes) {
        f.use('glass', 0x3b4442)
        plate(f, h, -0.18, 0)
        leads(f, h, -0.174, { back: false })
      }
      f.use('spatter', lime, 0.97)
      f.slab(
        [
          [0, low],
          ...stops
            .map((t) => [t, y(t)])
            .reverse()
            .slice(0),
          [w, low],
        ]
          .map(([p, q]) => [p, q])
          .slice(1)
          .concat([[0, low]]),
        0,
        0,
      )
      if (w > 6 || (!flank && w > 5)) {
        // A gable: one row of tiles up each slope.
        const mid = stops[1]
        for (const [p, q] of [
          [mid, 0],
          [mid, w],
        ]) {
          const count = Math.round(Math.abs(q - p) / 0.19)
          for (let k = 0; k < count; k++) {
            const t = p + ((q - p) * (k + 0.5)) / count
            tileEnd(f, t, y(t) + 0.0, 0.05, 0.09, 0.115)
          }
        }
      } else if (from[1] === porch.back && to[1] === porch.back) {
        // The short wall beside the tower has only a thin coping (A47107, A47985).
        f.use('spatter', lime, 0.9)
        // It lies level, just over the tiles, and hides their ends.
        const rise = (y(0) + y(w)) / 2 + 0.1
        f.slab(
          [
            [0, low],
            [w, low],
            [w, rise],
            [0, rise],
          ],
          -0.2,
          0.2,
        )
        const [p, q] = Math.abs(from[0]) > Math.abs(to[0]) ? [-0.07, w] : [0, w + 0.07]
        f.box((p + q) / 2, rise, -0.08, q - p, 0.085, 0.3, 0.02)
      } else scales(f, w, low + 0.02, 4)
    })
  }
}
// Three tall lights in each side of the choir (CNAM-II-25), as the plan marks them.
function openings(a: P, b: P): P[][] {
  if (Math.abs(a[0]) !== 2.7 || Math.abs(b[0]) !== 2.7 || a[0] !== b[0]) return []
  return choirLights(a[1], b[1])
}
export const lights = { bottom: 5.42, top: 7.55, wide: 0.67, at: [-13.1, -12.27, -11.45] }
const choirLights = (from: number, to: number) =>
  lights.at
    .map((z) => {
      const t = Math.abs(z - from)
      return box(t - lights.wide / 2, lights.bottom, t + lights.wide / 2, lights.top)
    })
    .filter(() => from !== to)

// The low chapels at the sides, with canted corners, seven tall lights and a sloping roof.
function chapels(f: Form) {
  for (const s of [-1, 1])
    for (let i = 1; i < bay.length; i++) {
      const [p, q] = [bay[i - 1], bay[i]]
      const [a, b]: [P, P] =
        s > 0
          ? [p, q]
          : [
              [-q[0], q[1]],
              [-p[0], p[1]],
            ]
      facing(f, a, b, (w) => {
        const holes = bayLights(i, w, s).map(([l, r]) => box(l, chapel.sill, r, chapel.head))
        cut(
          f,
          [0, 0, w, chapel.eaves],
          holes,
          0.17,
          worn(31 + i + s, 0, [
            [0, w, chapel.eaves, 1.4],
            ...holes.map((h) => [h[0][0], h[1][0], chapel.sill - 0.02, 1.5] as const),
          ]),
          lime,
          0xbdb5a6,
        )
        for (const h of holes) {
          f.use('glass', 0x3b4442)
          plate(f, h, -0.165, 0)
          leads(f, h, -0.159, { back: false })
          const [l, r] = [h[0][0], h[1][0]]
          // Sills that slope out of the wall.
          f.use('plaster', 0xbcb4a5)
          f.quad(
            [l - 0.05, chapel.sill - 0.12, 0.09],
            [r + 0.05, chapel.sill - 0.12, 0.09],
            [r + 0.05, chapel.sill + 0.02, -0.17],
            [l - 0.05, chapel.sill + 0.02, -0.17],
          )
          f.quad(
            [l - 0.05, chapel.sill - 0.18, 0.09],
            [r + 0.05, chapel.sill - 0.18, 0.09],
            [r + 0.05, chapel.sill - 0.12, 0.09],
            [l - 0.05, chapel.sill - 0.12, 0.09],
          )
          f.quad(
            [l - 0.05, chapel.sill - 0.18, -0.02],
            [r + 0.05, chapel.sill - 0.18, -0.02],
            [r + 0.05, chapel.sill - 0.18, 0.09],
            [l - 0.05, chapel.sill - 0.18, 0.09],
          )
        }
        scales(f, w, chapel.eaves + 0.12, 4)
      })
      // Downpipe in the corner by the nave.
      if (i === 1) {
        f.use('plaster', 0xbdb7aa)
        f.tube(
          [
            [s * 4.79, 0.1, chapel.near + 0.1],
            [s * 4.79, chapel.eaves - 0.68, chapel.near + 0.1],
            [s * 4.85, chapel.eaves - 0.52, chapel.near + 0.05],
            [s * 4.88, chapel.eaves - 0.35, chapel.near - 0.02],
          ],
          0.045,
          9,
        )
        for (const y of [1.6, 3.5, 5.4])
          f.lathe(
            s * 4.79,
            chapel.near + 0.1,
            [
              [y, 0.045],
              [y, 0.056],
              [y + 0.07, 0.056],
              [y + 0.07, 0.045],
            ],
            9,
          )
      }
    }
}
export function bayLights(i: number, w: number, s: number): P[] {
  if (i === 3) return [0.42, 1.6, 2.78].map((x) => [x - 0.3 + (s < 0 ? 0 : 0), x + 0.3])
  if (i === 2 || i === 4) return [[w / 2 - 0.41, w / 2 + 0.41]]
  // A narrow one beside the downpipe, 13 cm from the nave (A47985, west side towards the tower).
  // The other three such walls repeat it.
  const c = (i === 1) === s > 0 ? 0.41 : w - 0.41
  return [[c - 0.28, c + 0.28]]
}

// Tiled planes. Each is a hump-and-hollow sheet cut to the outline below it.
function roofs(f: Form) {
  const over = 0.16
  const inside = (x: number, z: number) => {
    const ax = Math.abs(x)
    if (z > porch.back || z < -14.1 - over) return false
    if (z > -2.3 + over || z < -10.9 - over) return ax < (z > -6 ? 3.7 : 2.7) + over
    if (z < -9.8 - over) return ax < 3.7 + over
    return ax < 4.7 + over
  }
  // Each course of tiles is a strip along the fall of its plane.
  const pitch = 0.2,
    step = 0.34
  const strip = (x: number, z: number, X: number, Z: number) => {
    const y = roof(x, z) + 0.05,
      Y = roof(X, Z) + 0.05
    f.use('stone', clay[Math.floor(f.random() * clay.length)], f.vary(0.13))
    f.tube(
      [
        [x, y, z],
        [X, Y + 0.02, Z],
      ],
      pitch * 0.5,
      7,
    )
  }
  const plane = (alongX: boolean, s: number) => {
    // alongX: tiles fall in x, on the roof whose ridge runs north and south.
    for (let c = -14.1 - over; c < (alongX ? porch.back - 0.12 : 4.8 + over); c += pitch)
      for (let d = 0; d < 9; d += step) {
        const [x, z] = alongX ? [s * d, c] : [c, nave.cross + s * d]
        const [X, Z] = alongX ? [s * (d + step), c] : [c, nave.cross + s * (d + step)]
        if (!alongX && Math.abs(c) > 4.7 + over) continue
        const mx = (x + X) / 2,
          mz = (z + Z) / 2
        if (!inside(mx, mz)) continue
        const own = alongX
          ? Math.abs(mx) <= Math.abs(mz - nave.cross) + 0.1
          : Math.abs(mz - nave.cross) <= Math.abs(mx) + 0.1
        if (own && !(mz > tower.back && Math.abs(mx) < tower.half)) strip(x, z, X, Z)
      }
  }
  for (const s of [-1, 1]) {
    plane(true, s)
    plane(false, s)
  }
  // Ridges.
  const ridge = (a: XYZ, b: XYZ) => {
    const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.36)
    for (let i = 0; i < n; i++) {
      const q = (t: number, lift: number): XYZ => [
        a[0] + (b[0] - a[0]) * t,
        a[1] + lift,
        a[2] + (b[2] - a[2]) * t,
      ]
      f.use('stone', clay[i % clay.length], f.vary(0.1))
      f.tube([q(i / n, 0.03), q((i + 1.1) / n, 0.055)], 0.11, 9)
    }
  }
  ridge([0, nave.ridge + 0.06, -14.2], [0, nave.ridge + 0.06, tower.back])
  ridge([-4.85, nave.ridge + 0.06, nave.cross], [4.85, nave.ridge + 0.06, nave.cross])
  // Ground under the tiles keeps the light out.
  f.use('plaster', 0x6d5a4c)
  const lid = (pts: P[]) => {
    for (let i = 1; i + 1 < pts.length; i++) {
      const t = [pts[0], pts[i], pts[i + 1]].map(([x, z]): XYZ => [x, roof(x, z) + 0.01, z])
      f.tri(t[0], t[1], t[2])
      f.tri(t[2], t[1], t[0])
    }
  }
  // Grid cells whose corners share one plane, so that the valleys stay straight.
  for (let i = -24; i < 24; i++)
    for (let j = 0; j < 66; j++) {
      const [x, z] = [i * 0.2, -14.2 + j * 0.2]
      if (inside(x + 0.1, z + 0.1))
        lid([
          [x, z],
          [x, z + 0.2],
          [x + 0.2, z + 0.2],
          [x + 0.2, z],
        ])
    }
  // Roofs of the chapels: three slopes that lean on the gable.
  const high = chapel.eaves + 0.95
  for (const s of [-1, 1]) {
    const foot = bay.map(([x, z]): XYZ => {
      const [cx, cz] = [5.2, -5.95]
      const k = 1 + 0.17 / Math.hypot(x - cx, z - cz)
      return [s * Math.max(4.7, cx + (x - cx) * k), chapel.eaves + 0.14, cz + (z - cz) * k]
    })
    const rim: XYZ[] = [
      [s * 4.7, chapel.eaves + 0.3, -3.2],
      [s * 4.7, high, -4.9],
      [s * 4.7, high, -7.0],
      [s * 4.7, chapel.eaves + 0.3, -8.7],
    ]
    const tile = (a: XYZ, b: XYZ, c: XYZ, d: XYZ) => {
      // a and b along the eaves, d and c above them.
      const wide = Math.max(Math.hypot(b[0] - a[0], b[2] - a[2]), Math.hypot(c[0] - d[0], c[2] - d[2]))
      const n = Math.max(1, Math.round(wide / 0.2))
      const mix = (p: XYZ, q: XYZ, t: number): XYZ => [
        p[0] + (q[0] - p[0]) * t,
        p[1] + (q[1] - p[1]) * t,
        p[2] + (q[2] - p[2]) * t,
      ]
      f.use('plaster', 0x6d5a4c)
      f.quad(a, b, c, d)
      f.quad(d, c, b, a)
      for (let i = 0; i < n; i++) {
        const [lo, hi] = [mix(a, b, (i + 0.5) / n), mix(d, c, (i + 0.5) / n)]
        const m = Math.max(1, Math.round(Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 0.36))
        for (let j = 0; j < m; j++) {
          f.use('stone', clay[Math.floor(f.random() * clay.length)], f.vary(0.13))
          const [p, q] = [mix(lo, hi, (j + 1) / m), mix(lo, hi, j / m)]
          f.tube(
            [
              [p[0], p[1] + 0.03, p[2]],
              [q[0], q[1] + 0.055, q[2]],
            ],
            0.098,
            7,
          )
        }
      }
    }
    tile(foot[2], foot[3], rim[2], rim[1])
    tile(foot[1], foot[2], rim[1], rim[0])
    tile(foot[3], foot[4], rim[3], rim[2])
  }
}
