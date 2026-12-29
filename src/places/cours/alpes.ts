import * as T from 'three'
import { alpesClimbers, alpesWood } from './alpesPlanting.ts'
import { grow, thicket, type Seedling } from '../../plants/bedding.ts'
import { random } from '../../plants/weave.ts'
import { climber } from '../../plants/gardens.ts'
import { leafyMound } from '../../plants/flowerBeds.ts'
import { group } from '../../kit/kit.ts'
import { paintedForm } from '../../kit/paintings.ts'
import { spread } from '../../kit/signs/block.ts'
import {
  alpes,
  alpesHeight,
  alpesHit,
  shrubs,
  apart,
  niche,
  pier,
  pillarPairs,
  steps,
  urn,
} from './alpesPlan.ts'
import { Form, raised, type XYZ } from './form.ts'
import { ridgeTiles, tileRoof } from './provenceRoofs.ts'

// The pavilion of the Alpes-Maritimes: a house of the Riviera round a court,
// and before it a terrace of broken flags with a ring of green pillars. The
// terrace, the wall with the relief, its eaves, the urn, the pool and the oil
// jar are in photographs 159126 and 159127. The house behind stands on the
// plan, and its roofs and shutters carry the seen part on. Colours, the painted
// niche, the beams, the heads of the pillars and the carvings come from the colour
// plates A45538, A45539 and A46198.
const { terrace, bow, pool, paving, step, ring, walk } = alpes
const wall = 0xc3a68a
const lime = 0xefe5cd
const stone = 0xd9cfbb
const beam = 0x8d7a62
const blue = 0x545e70
const red = 0x9d6a50
const shutter = 0x7d9a90
type P = [number, number]
const rad = Math.PI / 180

// Four slopes of round tiles over a rectangle, with their hips.
function hipRoof(f: Form, [x0, z0, x1, z1]: number[], y: number, out = 0.5, fall = 0.34, tails = true) {
  const w = x1 - x0 + 2 * out,
    d = z1 - z0 + 2 * out,
    run = Math.min(w, d) / 2,
    rise = run * fall
  const cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2
  for (const [bearing, wide, off] of [
    [0, w, d / 2],
    [180, w, d / 2],
    [90, d, w / 2],
    [270, d, w / 2],
  ])
    f.at(cx, y, cz, bearing, () =>
      f.at(0, 0, off, 0, () =>
        tileRoof(f, {
          from: -wide / 2,
          to: wide / 2,
          run,
          rise,
          keep: (s, t) => wide / 2 - Math.abs(s) > t - 0.08,
        }),
      ),
    )
  const [rx, rz] = [w / 2 - run, d / 2 - run]
  const top = y + rise + 0.05
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      ridgeTiles(f, [cx + (s * w) / 2, y + 0.06, cz + (t * d) / 2], [cx + s * rx, top, cz + t * rz])
  if (rx + rz > 0.2) ridgeTiles(f, [cx - rx, top, cz - rz], [cx + rx, top, cz + rz])
  if (!tails) {
    f.use('plaster', 0xb59f84, 0.8)
    return f.box(cx, y - 0.06, cz, w - 0.14, 0.075, d - 0.14, 0.01)
  }
  // Boarding on the tails of the rafters.
  f.use('wood', beam, 0.7)
  f.box(cx, y - 0.075, cz, w - 0.1, 0.05, d - 0.1)
  f.paint(beam, 0.85)
  for (const [n, long, across] of [
    [Math.round(w / 0.42), w, d],
    [Math.round(d / 0.42), d, w],
  ])
    for (const s of [-1, 1])
      f.at(cx, y, cz, long === w ? 0 : 90, () => {
        for (let i = 0; i <= n; i++)
          f.box((i / n - 0.5) * (long - 0.3), -0.17, s * (across / 2 - 0.32), 0.075, 0.1, 0.56, 0.008)
      })
}

// Three courses of open tile ends under the eaves, each further out than the one
// below and set over its joints, as over the relief in A46198.
function courses(f: Form, [x0, z0, x1, z1]: number[], top: number) {
  const [high, reach, pitch, sides] = [0.118, 0.125, 0.235, 7]
  for (const [way, across, off] of [
    [0, x1 - x0, (z1 - z0) / 2],
    [90, z1 - z0, (x1 - x0) / 2],
    [180, x1 - x0, (z1 - z0) / 2],
    [270, z1 - z0, (x1 - x0) / 2],
  ])
    f.at((x0 + x1) / 2, top, (z0 + z1) / 2, way, () =>
      f.at(0, 0, off, 0, () => {
        for (let j = 0; j < 3; j++) {
          const y = -(3 - j) * high,
            out = reach * (j + 1),
            half = across / 2 + out
          const n = Math.round((2 * half) / pitch),
            w = (2 * half) / n
          f.use('plaster', 0xc9ad92, 0.42)
          f.quad(
            [-half, y + high, 0],
            [-half, y + high, out],
            [half, y + high, out],
            [half, y + high, 0],
          )
          for (let i = j % 2 ? -0.5 : 0; i < n; i++) {
            const s = -half + (i + 0.5) * w
            const at = (k: number, z: number, r: number): XYZ => {
              const a = (k / sides) * Math.PI
              return [Math.max(-half, Math.min(half, s + r * Math.cos(a))), y + 0.9 * r * Math.sin(a), z]
            }
            const [r, R] = [w / 2 - 0.013, w / 2]
            const shade = f.vary(0.14)
            for (let k = 0; k < sides; k++) {
              f.use('tile', 0xbd9c82, 0.3 * shade)
              f.quad(at(k + 1, 0, r), at(k, 0, r), at(k, out, r), at(k + 1, out, r))
              f.use('tile', 0xd2b69d, shade)
              f.quad(at(k, out, r), at(k, out, R), at(k + 1, out, R), at(k + 1, out, r))
              const [a, b] = [at(k, out - 0.006, R), at(k + 1, out - 0.006, R)]
              f.use('plaster', 0xc9ad92, 0.85)
              f.quad(a, [a[0], y + high, a[2]], [b[0], y + high, b[2]], b)
              // The course above rests on the backs of these.
              f.quad(at(k, 0, R), at(k + 1, 0, R), at(k + 1, out, R), at(k, out, R))
            }
          }
        }
      }),
    )
}

type Opening = { x: number; y?: number; w: number; h: number; kind: 'door' | 'shut' | 'open' | 'arch' }
// One outer wall from a to b, left to right for someone who looks at it.
function face(f: Form, [ax, az]: P, [bx, bz]: P, high: number, openings: Opening[] = [], foot = 0) {
  const long = Math.hypot(bx - ax, bz - az)
  f.at(ax, foot, az, Math.atan2(bz - az, bx - ax) / rad, () => {
    f.use('limewash', wall)
    const rect = ({ x, y = 0, w, h, kind }: Opening) => [
      [x - w / 2, y],
      [x + w / 2, y],
      ...(kind === 'arch'
        ? Array.from({ length: 21 }, (_, i) => {
            const a = (i / 20) * Math.PI
            return [x + (w / 2) * Math.cos(a), y + h - (w / 2) * (1 - Math.sin(a))]
          })
        : [
            [x + w / 2, y + h],
            [x - w / 2, y + h],
          ]),
    ]
    f.slab(rect({ x: long / 2, w: long, h: high, kind: 'shut' }), -0.3, 0.3, openings.map(rect))
    for (const { x, y = 0, w, h, kind } of openings) {
      if (kind === 'open' || kind === 'arch') continue
      if (y) {
        f.use('stone', stone)
        f.box(x, y - 0.07, 0.02, w + 0.24, 0.07, 0.2, 0.01)
      }
      if (kind === 'shut') {
        // Closed louvred shutters.
        for (const s of [-1, 1]) {
          const mid = x + (s * w) / 4,
            half = w / 2 - 0.012
          f.use('wood', shutter, f.vary(0.05))
          for (const e of [-1, 1]) f.box(mid + e * (half / 2 - 0.035), y, -0.05, 0.07, h, 0.045, 0.004)
          for (const v of [0, h * 0.52, h - 0.08])
            f.box(mid, y + v, -0.05, half - 0.1, 0.08, 0.04, 0.004)
          for (let v = 0.11; v < h - 0.12; v += 0.055)
            f.at(mid, y + v, -0.055, 0, () => f.box(0, 0, 0, half - 0.12, 0.05, 0.012), 0.5)
          f.use('wood', shutter, 0.35)
          f.box(mid, y, -0.1, half, h, 0.02)
        }
        continue
      }
      // Glazed leaves with small panes and white curtains, as in the photograph of the salon (159128).
      const leaves = Math.max(2, Math.round(w / 0.75)),
        lw = w / leaves
      f.use('cloth', 0xe9e3d4, 0.8)
      const folds = leaves * 9
      for (let i = 0; i < folds; i++) {
        const q = (n: number): XYZ => [x - w / 2 + (n / folds) * w, 0, -0.27 + 0.022 * Math.sin(n * 2.4)]
        const [a, b] = [q(i), q(i + 1)]
        f.quad([a[0], y, a[2]], [b[0], y, b[2]], [b[0], y + h, b[2]], [a[0], y + h, a[2]])
      }
      f.use('pane', 0xffffff)
      f.quad(
        [x - w / 2, y, -0.17],
        [x + w / 2, y, -0.17],
        [x + w / 2, y + h, -0.17],
        [x - w / 2, y + h, -0.17],
      )
      f.use('wood', lime, 0.92)
      for (let i = 0; i < leaves; i++) {
        const m = x - w / 2 + (i + 0.5) * lw
        for (const e of [-1, 1]) f.box(m + e * (lw / 2 - 0.035), y, -0.15, 0.07, h, 0.05, 0.004)
        f.box(m, y, -0.15, lw - 0.12, 0.42, 0.045, 0.004)
        f.box(m, y + h - 0.08, -0.15, lw - 0.12, 0.08, 0.045)
        f.box(m, y + 0.42, -0.155, 0.026, h - 0.5, 0.03)
        for (let k = 1; k < 5; k++)
          f.box(m, y + 0.42 + (k * (h - 0.5)) / 5, -0.155, lw - 0.12, 0.026, 0.03)
      }
    }
  })
}

// Keeps the part of a convex outline on the inner side of the line a-b, `by` metres in.
function cut(cell: P[], [ax, az]: P, [bx, bz]: P, by = 0): P[] {
  const l = Math.hypot(bx - ax, bz - az)
  const side = ([x, z]: P) => ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / l - by
  return cell.flatMap((p, i) => {
    const q = cell[(i + 1) % cell.length]
    const [s, t] = [side(p), side(q)]
    const out: P[] = s >= 0 ? [p] : []
    if (s >= 0 !== t >= 0)
      out.push([p[0] + ((q[0] - p[0]) * s) / (s - t), p[1] + ((q[1] - p[1]) * s) / (s - t)])
    return out
  })
}
const bowAt = (a: number, r = bow.r): P => [bow.x + r * Math.sin(a), bow.z + r * Math.cos(a)]
const bowEnd = [-0.822, 0.803]
const bowLine = Array.from({ length: 15 }, (_, i) =>
  bowAt(bowEnd[1] + ((bowEnd[0] - bowEnd[1]) * i) / 14),
)
const outline: P[] = [...paving.slice(0, 4), ...bowLine, paving[6]]
const stepArea: P[] = [
  [step.x0, step.z],
  [step.x1, step.z],
  [step.x1, -5.65],
  [step.x0, -5.65],
]
const kerb = 0.34

// Broken flags of pale stone, with moss and grass in the wide joints.
// `joint` hears of each side of a stone. The stones have dice of their own, so that the grass finds them.
function flags(f: Form, joint?: (from: P, to: P) => void) {
  const dice = random(3307)
  // Edges that bound a stone standing at x, z. The bow bulges out of the straight
  // outline, so stones near it answer to its curve instead.
  type Edge = [P, P]
  const loop = (edge: P[]) => edge.map((a, i): Edge => [a, edge[(i + 1) % edge.length]])
  const round = bowLine.slice(0, -1).map((a, i): Edge => [a, bowLine[i + 1]])
  const terraceEdges = (x: number, z: number) =>
    loop(paving)
      .filter((_, i) => i !== 4 && !(i === 5 && x > -4.5))
      .concat(z > 5 && Math.abs(x) < 5 ? round : [])
  const area = (edge: P[], inset: number, edges: (x: number, z: number) => Edge[]) => {
    const [x0, x1] = [Math.min(...edge.map((p) => p[0])), Math.max(...edge.map((p) => p[0]))]
    const [z0, z1] = [Math.min(...edge.map((p) => p[1])), Math.max(...edge.map((p) => p[1]))]
    f.use('roughcast', 0x757050, 0.8)
    const flat = edge.map(([x, z]) => new T.Vector2(x, z))
    // The ground leaves the pool free, and the coping covers the edge.
    const inside = Math.min(...edge.map((p) => p[0])) < pool.x
    const hole = inside
      ? Array.from({ length: 8 }, (_, k) => {
          const [x, z] = eight(pool.r + pool.lip / 2, k)
          return new T.Vector2(pool.x + x, pool.z + z)
        })
      : []
    const points = [...flat, ...hole]
    for (const t of T.ShapeUtils.triangulateShape(flat, inside ? [hole] : [])) {
      const [a, b, c] = t.map((i): XYZ => [points[i].x, terrace - 0.007, points[i].y])
      f.tri(a, c, b)
    }
    const size = 0.3
    const seeds: P[] = []
    const [nx, nz] = [Math.ceil((x1 - x0) / size) + 2, Math.ceil((z1 - z0) / size) + 2]
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++)
        seeds.push([
          x0 + (i - 0.5 + 0.34 * (j % 2) + 0.8 * (dice() - 0.5)) * size,
          z0 + (j - 0.5 + 0.8 * (dice() - 0.5)) * size,
        ])
    seeds.forEach(([x, z], n) => {
      // The side of the pool that faces this stone. None may reach through the coping.
      const facing = Math.round(Math.atan2(x - pool.x, z - pool.z) / (Math.PI / 4)) * (Math.PI / 4)
      const [fx, fz] = [Math.sin(facing), Math.cos(facing)]
      const from = pool.r + pool.lip / 2
      if ((x - pool.x) * fx + (z - pool.z) * fz < from) return
      let cell: P[] = [
        [x - 1, z - 1],
        [x + 1, z - 1],
        [x + 1, z + 1],
        [x - 1, z + 1],
      ]
      for (let dj = -2; dj <= 2; dj++)
        for (let di = -2; di <= 2; di++) {
          const o = seeds[n + dj * nx + di]
          if ((!di && !dj) || !o) continue
          const [mx, mz] = [(x + o[0]) / 2, (z + o[1]) / 2]
          const [px, pz] = [o[0] - x, o[1] - z]
          cell = cut(cell, [mx, mz], [mx - pz, mz + px], 0.012 + 0.042 * dice() ** 1.4)
          if (cell.length < 3) return
        }
      for (const [a, b] of edges(x, z)) if (cell.length > 2) cell = cut(cell, a, b, inset)
      const [ex, ez] = [pool.x + fx * from, pool.z + fz * from]
      if (cell.length > 2) cell = cut(cell, [ex, ez], [ex + fz, ez - fx])
      if (cell.length < 3) return
      if (joint) cell.forEach((p, i) => joint(p, cell[(i + 1) % cell.length]))
      // Corners knocked off and edges broken with a hammer, so that no two stones share
      // a shape and none has a straight side.
      const blunt = cell.flatMap((p, i): P[] => {
        const [a, b] = [cell[(i + cell.length - 1) % cell.length], cell[(i + 1) % cell.length]]
        const [t, u] = [0.05 + 0.13 * dice(), 0.05 + 0.13 * dice()]
        const out: P[] = [
          [p[0] + (a[0] - p[0]) * t, p[1] + (a[1] - p[1]) * t],
          [p[0] + (b[0] - p[0]) * u, p[1] + (b[1] - p[1]) * u],
        ]
        const long = Math.hypot(b[0] - p[0], b[1] - p[1])
        for (const m of long > 0.22 ? [0.35, 0.65] : long > 0.12 ? [0.5] : []) {
          const q = m + 0.16 * (dice() - 0.5)
          const dent = 0.014 * dice()
          const [ex, ez] = [p[0] + (b[0] - p[0]) * q, p[1] + (b[1] - p[1]) * q]
          const away = Math.hypot(x - ex, z - ez)
          out.push([ex + ((x - ex) / away) * dent, ez + ((z - ez) / away) * dent])
        }
        return out
      })
      f.use(
        'stone',
        [0xcfc4ae, 0xc4b8a1, 0xd8cfbe, 0xb9ac99, 0xccbb9f][Math.floor(5 * dice())],
        0.88 + 0.24 * dice(),
      )
      const y = terrace + 0.006 * (dice() - 0.5)
      const [lx, lz] = [0.012 * (dice() - 0.5), 0.012 * (dice() - 0.5)]
      const at = ([u, v]: P, h = 0): XYZ => [u, y + lx * (u - x) + lz * (v - z) - h, v]
      blunt.forEach((p, i) => f.tri(at([x, z], -0.002), at(blunt[(i + 1) % blunt.length]), at(p)))
      blunt.forEach((p, i) => {
        const q = blunt[(i + 1) % blunt.length]
        f.quad(at(p), at(q), at(q, 0.03), at(p, 0.03))
      })
    })
  }
  area(outline, kerb, terraceEdges)
  area(stepArea, 0.02, () => loop(stepArea))
  // Kerb of long stones, wider on the bow, where the name is cut.
  const border = (edge: P[], closed: boolean) =>
    edge.forEach((a, i) => {
      const b = edge[(i + 1) % edge.length]
      if (!closed && i === edge.length - 1) return
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(l / 0.95))
      f.at(a[0], 0, a[1], Math.atan2(b[1] - a[1], b[0] - a[0]) / rad, () => {
        for (let k = 0; k < n; k++) {
          f.use('stone', 0xc3b7a1, f.vary(0.16))
          f.box(((k + 0.5) * l) / n, 0, kerb / 2, l / n - 0.008, terrace + 0.012, kerb, 0.012)
        }
      })
    })
  border([...paving.slice(0, 4), bowLine[0]], false)
  border([bowLine[14], paving[6], paving[0]], false)
  border(
    [
      [step.x0, -5.65],
      [step.x0, step.z],
      [step.x1, step.z],
      [step.x1, -5.65],
    ],
    false,
  )
  // The bow in one sweep of smooth stones.
  const stones = 11
  for (let i = 0; i < stones; i++) {
    const [a0, a1] = [i, i + 1].map((k) => bowEnd[0] + ((bowEnd[1] - bowEnd[0]) * k) / stones)
    f.use('stone', 0xe0d7c5, f.vary(0.05))
    const parts = 4
    for (let k = 0; k < parts; k++) {
      const [a, b] = [k, k + 1].map((q) => a0 + 0.0007 + ((a1 - a0 - 0.0014) * q) / parts)
      const p = (t: number, r: number, y: number): XYZ => {
        const [x, z] = bowAt(t, bow.r + r)
        return [x, y, z]
      }
      const top = terrace + 0.014
      f.quad(p(a, -0.02, top), p(b, -0.02, top), p(b, -0.5, top), p(a, -0.5, top))
      f.quad(p(a, 0, top - 0.02), p(b, 0, top - 0.02), p(b, -0.02, top), p(a, -0.02, top))
      f.quad(p(a, 0, 0), p(b, 0, 0), p(b, 0, top - 0.02), p(a, 0, top - 0.02))
      f.quad(p(b, -0.5, 0.05), p(a, -0.5, 0.05), p(a, -0.5, top), p(b, -0.5, top))
    }
  }
  // Read by someone who stands on the avenue. The start is out of the picture.
  const name = 'ALPES MARITIMES'
  ;[...name].forEach((c, i) => {
    if (c === ' ') return
    const a = -0.62 + (1.24 * i) / (name.length - 1)
    const [x, z] = bowAt(a, bow.r - 0.36)
    f.use('stone', 0x4c463c)
    f.at(
      x,
      terrace + 0.0145,
      z,
      -a / rad,
      () => raised(f, spread(c, 0, 0, 0.2, 0.2, 0.026), -0.002, 0.0025),
      -Math.PI / 2,
    )
  })
}

// Red pillars in pairs carry two blue boards, with thick short rafters across them.
const post = 2.36
const pillars = pillarPairs.flatMap(([x, z, way]) =>
  [-1, 1].map((s): P => [x + s * apart * Math.cos(way * rad), z + s * apart * Math.sin(way * rad)]),
)
// The line that the boards follow: one closed curve through the eight pairs of the ring,
// and a second one round the pool. Points and their outward directions, 12 cm apart.
type Mark = { x: number; z: number; nx: number; nz: number; run: number }
function sweep(knots: P[], closed: boolean): Mark[] {
  const curve = new T.CatmullRomCurve3(
    knots.map(([x, z]) => new T.Vector3(x, 0, z)),
    closed,
    'centripetal',
  )
  const long = curve.getLength(),
    n = Math.round(long / 0.12)
  return Array.from({ length: n + 1 }, (_, i) => {
    const p = curve.getPointAt(i / n),
      t = curve.getTangentAt(i / n)
    return { x: p.x, z: p.z, nx: t.z, nz: -t.x, run: (i / n) * long }
  })
}
// Which pillars carry each line, by number.
const curves = [
  {
    line: sweep(
      ring.map(([x, z]): P => [x, z]),
      true,
    ),
    on: pillars.slice(0, 2 * ring.length),
  },
  // Beside the pool two straight ones run from north to south. A46198 and photograph
  // 159127 show the western one with its far end.
  ...[0, 1].map((i) => {
    const [[x0, z0], [x1, z1]] = [walk[0][i], walk[1][i]]
    const first = 2 * ring.length
    return {
      line: sweep(
        [
          [x0, z0 - apart - 0.35],
          [x0 / 2 + x1 / 2, z0 / 2 + z1 / 2],
          [x1, z1 + apart + 0.35],
        ],
        false,
      ),
      on: [i, i + 2].flatMap((k) => pillars.slice(first + 2 * k, first + 2 * k + 2)),
    }
  }),
].map(({ line, on }) => ({
  line,
  // The place along the line of every pillar under it, in order.
  held: on
    .map(([x, z]) =>
      line.reduce((best, m, i) => {
        const o = line[best]
        return i < line.length - 1 && Math.hypot(m.x - x, m.z - z) < Math.hypot(o.x - x, o.z - z)
          ? i
          : best
      }, 0),
    )
    .sort((p, q) => p - q),
}))
// One rafter over every pillar and, between two pairs, two or three more. The boards run
// straight from one rafter to the next and turn a little at each joint (A45539).
const lines = curves.map(({ line, held }, which) => {
  const last = line.length - 1
  const stops = [...held]
  held.forEach((p, i) => {
    const next = held[i + 1] ?? (which ? p : held[0] + last)
    const n = Math.round((next - p) / 5.7)
    for (let k = 1; k < n; k++) stops.push(Math.round(p + ((next - p) * k) / n) % last)
  })
  const ends = stops.map((i) => i % last).sort((p, q) => p - q)
  if (which) ends.splice(0, 0, 0)
  ends.push(which ? last : ends[0] + last)
  const straight = line.map((m) => ({ ...m }))
  ends.slice(1).forEach((to, k) => {
    const from = ends[k]
    const [a, b] = [line[from % last], line[which ? to : to % last]]
    for (let i = from + 1; i < to; i++) {
      const t = (i - from) / (to - from),
        m = straight[i % last]
      m.x = a.x + (b.x - a.x) * t
      m.z = a.z + (b.z - a.z) * t
    }
  })
  if (!which) straight[last] = { ...straight[0], run: line[last].run }
  return {
    line: straight,
    held,
    stops,
    joints: new Set(which ? [] : [...stops, ...stops.map((i) => i + last)]),
  }
})
// Boards: how far out each face lies, bottom and top.
const board = { near: 0.05, far: 0.125, foot: 0.02, high: 0.21 }
function pergola(f: Form) {
  for (const [u, v] of pillars) {
    f.use('plaster', red, f.vary(0.06))
    f.lathe(
      u,
      v,
      [
        [terrace, 0.152],
        [post - 0.32, 0.146],
        [post - 0.317, 0.142],
        [post - 0.03, 0.142],
        [post - 0.026, 0.149],
        [post + 0.02, 0.149],
        [post + 0.02, 0],
      ],
      22,
    )
  }
  const y0 = post + board.foot,
    y1 = y0 + board.high
  for (const [which, { line, stops, joints }] of lines.entries()) {
    const at = (m: Mark, d: number, y: number): XYZ => [m.x + m.nx * d, y, m.z + m.nz * d]
    f.use('wood', blue)
    for (const s of [-1, 1])
      for (let i = 1; i < line.length; i++) {
        // Two boards meet with a joint of 6 mm.
        const short = (m: Mark, o: Mark, cut: boolean): Mark => {
          const t = cut ? 0.003 / Math.hypot(o.x - m.x, o.z - m.z) : 0
          return { ...m, x: m.x + (o.x - m.x) * t, z: m.z + (o.z - m.z) * t }
        }
        const m = short(line[i - 1], line[i], joints.has(i - 1)),
          o = short(line[i], line[i - 1], joints.has(i))
        const [a, b] = [s * board.near, s * board.far]
        const strip = (d: number, e: number, y: number, h: number) =>
          f.quad(at(m, d, y), at(o, d, y), at(o, e, h), at(m, e, h))
        const [lo, hi] = s > 0 ? [a, b] : [b, a]
        strip(hi, hi, y1, y0)
        strip(lo, lo, y0, y1)
        strip(hi, lo, y0, y0)
        strip(lo, hi, y1, y1)
        if (joints.has(i - 1)) f.quad(at(m, hi, y0), at(m, hi, y1), at(m, lo, y1), at(m, lo, y0))
        if (joints.has(i)) f.quad(at(o, lo, y0), at(o, lo, y1), at(o, hi, y1), at(o, hi, y0))
      }
    if (which)
      for (const [m, t] of [
        [line[0], -1],
        [line[line.length - 1], 1],
      ] as const)
        for (const s of [-1, 1]) {
          const [d, e] = [s * board.near, s * board.far]
          const face = [at(m, d, y0), at(m, e, y0), at(m, e, y1), at(m, d, y1)]
          if (s * t < 0) face.reverse()
          f.quad(face[0], face[1], face[2], face[3])
        }
    for (const i of stops) {
      const m = line[i]
      f.at(m.x, y1, m.z, Math.atan2(-m.nx, m.nz) / rad + 2 * (f.random() - 0.5), () => rafter(f))
    }
  }
}
// A rafter with its ends cut back from a short upright nose. It stands a hand's length out over the
// boards on either side (A45538, against the pillars, which are 30 cm thick).
function rafter(f: Form) {
  f.use('wood', blue, 1.1 * f.vary(0.09))
  const [e, w, h, nose] = [0.39 + 0.03 * f.random(), 0.043, 0.115, 0.05]
  for (const s of [-1, 1]) {
    const p = (x: number, y: number, z: number): XYZ => [s * x, y, s * z]
    f.quad(p(-w, h, 0), p(-w, h, e), p(w, h, e), p(w, h, 0))
    f.quad(p(-w, h, e), p(-w, h - nose, e), p(w, h - nose, e), p(w, h, e))
    f.quad(p(-w, h - nose, e), p(-w, 0, e - 0.15), p(w, 0, e - 0.15), p(w, h - nose, e))
    f.quad(p(-w, 0, e - 0.15), p(-w, 0, 0), p(w, 0, 0), p(w, 0, e - 0.15))
    for (const t of [-1, 1]) {
      const edge = [
        p(t * w, 0, 0),
        p(t * w, 0, e - 0.15),
        p(t * w, h - nose, e),
        p(t * w, h, e),
        p(t * w, h, 0),
      ]
      if (t > 0) edge.reverse()
      for (let k = 1; k < 4; k++) f.tri(edge[0], edge[k + 1], edge[k])
    }
  }
}

// Low carving on the boxes of the fountain, from A45539: broad strands, 3 to 6 cm each, that hang side
// by side, end round like tongues, and are crossed by a stem with an opening bud. It stands 1 to 2 cm
// proud of a face w wide and h high, whose middle is at 0 and whose foot is at 0.
function strands(f: Form, w: number, h: number, bud = true) {
  // Grime lies in the furrows, and neighbours wander together, so that a furrow stays narrow.
  f.paint(lime, 0.62)
  f.quad(
    [-w / 2, 0.01, 0.002],
    [w / 2, 0.01, 0.002],
    [w / 2, h - 0.006, 0.002],
    [-w / 2, h - 0.006, 0.002],
  )
  f.paint(lime, 0.97)
  const drift = 6.3 * f.random()
  const run = (x: number, y: number) =>
    (0.011 * Math.sin(17 * y + 9 * x + drift) + 0.004 * Math.sin(41 * y - 23 * x + 2 * drift)) *
    Math.min(1, 12 * Math.max(0, w / 2 - Math.abs(x)))
  // Broad and narrow ones by turns, side by side from edge to edge.
  const wides: number[] = []
  while (wides.reduce((a, b) => a + b, 0) < w - 0.03) wides.push(0.028 + 0.03 * f.random())
  const fit = (w - 0.008) / wides.reduce((a, b) => a + b, 0)
  let edge = 0.004 - w / 2
  for (const wide of wides) {
    const x = edge + (wide * fit) / 2
    edge += wide * fit
    // It ends at a height of its own. Under it the bare ground shows, and then the next begins.
    let top = h - 0.012 - 0.06 * f.random() ** 2
    while (top > 0.07) {
      const long = Math.min(top - 0.012, 0.09 + 0.5 * f.random() ** 1.5)
      const R = wide * fit * (0.52 + 0.06 * f.random())
      const proud = 0.011 + 0.009 * f.random()
      const [sway, phase] = [0.006 * f.random(), 6.3 * f.random()]
      const hook = 0.6 * R * (f.random() < 0.5 ? -1 : 1) * f.random()
      const down = [0, 0.15, 0.3, 0.45, 0.6, 0.73, 0.86]
        .map((t) => t * (long - R))
        .concat([0.25, 0.5, 0.72, 0.88, 0.97, 1].map((t) => long - R + R * t))
      const last = down.length - 1
      f.tube(
        down.map((d, k): XYZ => [
          x +
            run(x, top - d) +
            sway * Math.sin(14 * d + phase) +
            (k > 5 ? hook * ((d - long + 2 * R) / (2 * R)) ** 2 : 0),
          top - d,
          proud - R + (k > 6 ? 0.004 : 0),
        ]),
        (t) => {
          const d = down[Math.min(last, Math.round(t * last))]
          return R * Math.sqrt(Math.max(0.004, 1 - Math.max(0, (d - long + R) / R) ** 2))
        },
        8,
      )
      top -= long + 0.008 + 0.02 * f.random()
    }
  }
  if (!bud) return
  const lean = f.random() < 0.5 ? -1 : 1
  const end: P = [-lean * 0.16 * w, 0.66 * h]
  f.tube(
    [
      [lean * 0.42 * w, 0.06 * h, 0.004],
      [lean * 0.2 * w, 0.3 * h, 0.014],
      [end[0], end[1], 0.014],
    ],
    0.01,
    6,
  )
  for (const [turn, long] of [
    [-34, 0.08],
    [34, 0.08],
    [0, 0.1],
  ]) {
    const a = (turn + lean * 38) * rad
    f.tube(
      [0, 0.35, 0.7, 1].map((t): XYZ => [
        end[0] - Math.sin(a) * long * t,
        end[1] + Math.cos(a) * long * t,
        0.012 + 0.008 * Math.sin(Math.PI * t),
      ]),
      (t) => 0.005 + 0.022 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.12)),
      8,
    )
  }
}
const eight = (r: number, k: number): P => {
  const a = ((k + 0.5) * Math.PI) / 4,
    R = r / Math.cos(Math.PI / 8)
  return [R * Math.sin(a), R * Math.cos(a)]
}
function pools(f: Form) {
  f.at(pool.x, 0, pool.z, 0, () => {
    const out = pool.r + pool.lip,
      top = terrace + 0.19
    for (let k = 0; k < 8; k++) {
      const [a, b, c, d] = [eight(out, k), eight(out, k + 1), eight(pool.r, k), eight(pool.r, k + 1)]
      const mid = (p: P, q: P, t: number): P => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
      f.use('stone', 0xb7b2a7, f.vary(0.05))
      // Rounded coping, one stone to a side, all read from A46198.
      const profile = [
        [0, terrace],
        [0, top - 0.09],
        [0.05, top - 0.055],
        [0.15, top - 0.02],
        [0.3, top - 0.003],
        [0.45, top],
        [0.62, top - 0.006],
        [0.8, top - 0.024],
        [0.93, top - 0.05],
        [1, top - 0.08],
      ]
      const at = (p: P, h: number): XYZ => [p[0], h, p[1]]
      const side = new T.Vector3(a[0] + b[0], 0, a[1] + b[1]).normalize()
      for (let i = 1; i < profile.length; i++) {
        const [[t, y], [u, Y]] = [profile[i - 1], profile[i]]
        // Smooth across the curve, sharp where two stones meet.
        const turn = (j: number) => {
          const [p, q] = [profile[Math.max(1, j - 1)], profile[Math.min(profile.length - 1, j + 1)]]
          const [run, rise] = [(q[0] - p[0]) * pool.lip, q[1] - p[1]]
          const way = [a[0] + b[0], a[1] + b[1]]
          const l = Math.hypot(way[0], way[1])
          return new T.Vector3((way[0] / l) * rise, run, (way[1] / l) * rise).normalize()
        }
        const [n, m] = i === 1 ? [side, side] : [turn(i - 1), turn(i)]
        const [p, q, r, s] = [
          at(mid(a, c, t), y),
          at(mid(b, d, t), y),
          at(mid(b, d, u), Y),
          at(mid(a, c, u), Y),
        ]
        f.tri(p, q, r, [n, n, m])
        f.tri(p, r, s, [n, m, m])
      }
      // Three rows of small mosaic along the crown, light and grey by turns.
      const cubes = 46
      for (let i = 0; i < cubes; i++)
        for (let j = 0; j < 3; j++) {
          const [t, u] = [0.27 + 0.075 * j, 0.27 + 0.075 * (j + 0.88)]
          const [v, w] = [i / cubes, (i + 0.88) / cubes]
          const on = (q: number, r: number) => at(mid(mid(a, c, r), mid(b, d, r), q), top + 0.0025)
          f.use('stone', (i + j) % 2 ? 0x8b8d90 : 0xe6e2d8, f.vary(0.12))
          f.quad(on(v, t), on(w, t), on(w, u), on(v, u))
        }
      // Inside, from the top: a bead, a dark band with studs, broken pale stone and mortar.
      const wall = (lo: number, hi: number, u = 0, v = 1, off = 0, skew = 0) => {
        const [p, q] = [mid(c, d, u), mid(c, d, v)]
        const l = Math.hypot((c[0] + d[0]) / 2, (c[1] + d[1]) / 2)
        const [nx, nz] = [(-off * (c[0] + d[0])) / 2 / l, (-off * (c[1] + d[1])) / 2 / l]
        f.quad(
          [q[0] + nx, top - lo + skew, q[1] + nz],
          [p[0] + nx, top - lo, p[1] + nz],
          [p[0] + nx, top - hi, p[1] + nz],
          [q[0] + nx, top - hi, q[1] + nz],
        )
      }
      f.use('stone', 0xcfc9bc, 0.96)
      wall(0.096, 0.08, 0, 1, 0.006)
      f.use('stone', 0x6d6a62, 0.8)
      wall(0.15, 0.096)
      f.use('stone', 0xa39e92, 0.9)
      wall(0.34, 0.15)
      const studs = 9
      for (let i = 0; i < studs; i++) {
        const [x, z] = mid(c, d, (i + 0.5) / studs)
        f.use('stone', i % 3 ? 0x9b968a : 0xc4bfb2, f.vary(0.1))
        f.at(x * 0.997, top - 0.123, z * 0.997, 0, () =>
          f.lathe(
            0,
            0,
            [
              [-0.009, 0],
              [-0.006, 0.007],
              [0, 0.009],
              [0.006, 0.007],
              [0.009, 0],
            ],
            8,
          ),
        )
      }
      let from = 0
      while (from < 0.985) {
        const to = Math.min(1, from + 0.05 + 0.07 * f.random())
        const split = 0.18 + 0.05 * f.random()
        f.use('stone', [0xdad5c8, 0xcdc7ba, 0xc2bcae][Math.floor(3 * f.random())], f.vary(0.1))
        const low = 0.23 + 0.022 * f.random()
        if (f.random() < 0.45) {
          wall(split, 0.153, from + 0.004, to - 0.004, 0.004, 0.012 * (f.random() - 0.5))
          wall(low, split + 0.008, from + 0.004, to - 0.004, 0.004, 0.02 * (f.random() - 0.5))
        } else wall(low, 0.153, from + 0.004, to - 0.004, 0.004, 0.03 * (f.random() - 0.5))
        from = to
      }
      f.use('stone', 0x3f3e34, 0.6)
      f.tri([0, terrace - 0.1, 0], [c[0], terrace - 0.1, c[1]], [d[0], terrace - 0.1, d[1]])
    }
    // The heap of rough stones in the middle stands a hand above the water.
    for (let i = 0; i < 11; i++) {
      const [t, r] = [i * 2.4, 0.045 * Math.sqrt(i)]
      const [w, h] = [0.045 + 0.03 * f.random(), 0.15 - 0.55 * r + 0.03 * f.random()]
      f.use('roughcast', [0xb3ab9a, 0x9d9685, 0x8a8474][i % 3], f.vary(0.12))
      f.at(r * Math.sin(t), terrace - 0.1, r * Math.cos(t), 360 * f.random(), () =>
        f.lathe(
          0,
          0,
          [
            [0, w],
            [0.55 * h, 1.1 * w],
            [0.86 * h, 0.72 * w],
            [h, 0],
          ],
          5 + (i % 3),
        ),
      )
    }
  })
  // The pier with its urn. Boxes of flowers step down from its four corners into
  // a low basin between them.
  const at = ([x, z]: P, y: number): XYZ => [x, y, z]
  const rim = terrace + 0.32
  const { apothem: q, corner: c, outer, tip } = pier
  const around = (r: number, d: number): P[] => {
    const k = d * Math.SQRT2 - r
    return [0, 90, 180, 270].flatMap((t) =>
      [
        [-k, r],
        [k, r],
      ].map(([x, z]): P => {
        const [u, v] = [Math.cos(t * rad), Math.sin(t * rad)]
        return [x * u + z * v, -x * v + z * u]
      }),
    )
  }
  const [out, inn] = [around(outer, tip), around(outer - 0.16, tip - 0.16)]
  for (let k = 0; k < 8; k++) {
    const [a, b, d, e] = [out[k], out[(k + 1) % 8], inn[k], inn[(k + 1) % 8]]
    f.use('stone', stone, 1.04 * f.vary(0.05))
    // The long sides swell a little.
    const [nx, nz] = [(a[0] + b[0]) / 2 / outer, (a[1] + b[1]) / 2 / outer]
    const parts = k % 2 ? 1 : 10
    const on = (p: P, q: P, i: number): P => {
      const t = i / parts,
        swell = k % 2 ? 0 : 0.44 * t * (1 - t)
      return [p[0] + (q[0] - p[0]) * t + nx * swell, p[1] + (q[1] - p[1]) * t + nz * swell]
    }
    for (let i = 0; i < parts; i++) {
      const [A, B, D, E] = [on(a, b, i), on(a, b, i + 1), on(d, e, i), on(d, e, i + 1)]
      f.quad(at(A, terrace), at(B, terrace), at(B, rim), at(A, rim))
      f.quad(at(A, rim), at(B, rim), at(E, rim), at(D, rim))
      f.quad(at(D, rim), at(E, rim), at(E, terrace), at(D, terrace))
    }
  }
  const shaft = around(q, c)
  const head = terrace + pier.head
  f.use('limewash', lime)
  for (let k = 0; k < 8; k++) {
    const [a, b] = [shaft[k], shaft[(k + 1) % 8]]
    if (k % 2) {
      f.quad(at(a, terrace), at(b, terrace), at(b, head), at(a, head))
      continue
    }
    // A sunk panel on each broad face, for the carving.
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      { wide, foot, high } = pier.panel
    const p = (u: number, y: number, deep = 0): XYZ => {
      const [ex, ez] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
      return [a[0] + ex * u + ez * deep, y, a[1] + ez * u - ex * deep]
    }
    const [u0, u1] = [(l - wide) / 2, (l + wide) / 2]
    const [y0, y1] = [terrace + foot, terrace + foot + high]
    f.quad(p(0, terrace), p(l, terrace), p(l, y0), p(0, y0))
    f.quad(p(0, y1), p(l, y1), p(l, head), p(0, head))
    f.quad(p(0, y0), p(u0, y0), p(u0, y1), p(0, y1))
    f.quad(p(u1, y0), p(l, y0), p(l, y1), p(u1, y1))
    const deep = 0.09
    // Its ground is ochre, as gold as on both plates.
    f.paint(0xcbb07a)
    f.quad(p(u0, y0, deep), p(u1, y0, deep), p(u1, y1, deep), p(u0, y1, deep))
    f.paint(lime)
    f.quad(p(u0, y0), p(u1, y0), p(u1, y0, deep), p(u0, y0, deep))
    f.quad(p(u0, y1, deep), p(u1, y1, deep), p(u1, y1), p(u0, y1))
    f.quad(p(u0, y0), p(u0, y0, deep), p(u0, y1, deep), p(u0, y1))
    f.quad(p(u1, y0, deep), p(u1, y0), p(u1, y1), p(u1, y1, deep))
  }
  f.quad(at(shaft[0], head), at(shaft[1], head), at(shaft[2], head), at(shaft[7], head))
  f.quad(at(shaft[7], head), at(shaft[2], head), at(shaft[3], head), at(shaft[6], head))
  f.quad(at(shaft[6], head), at(shaft[3], head), at(shaft[4], head), at(shaft[5], head))
  for (let k = 0; k < 4; k++) {
    // The cup under each carving, with its thread of water.
    f.at(0, terrace, 0, k * 90, () => {
      f.use('stone', 0xe6dcc6)
      const cup = (y: number, w: number, d: number): XYZ[] => [
        [-w, y, q - 0.01],
        [-w * 0.8, y, q + d],
        [w * 0.8, y, q + d],
        [w, y, q - 0.01],
      ]
      const [low, up, lip] = [cup(0.33, 0.045, 0.05), cup(0.44, 0.125, 0.17), cup(0.44, 0.1, 0.14)]
      for (let i = 0; i < 3; i++) {
        f.quad(low[i], low[i + 1], up[i + 1], up[i])
        f.quad(up[i], up[i + 1], lip[i + 1], lip[i])
      }
      f.quad(low[3], low[2], low[1], low[0])
      f.use('pane', 0xdfe8e6)
      const water = ([x, , z]: XYZ): XYZ => [x, 0.432, z]
      f.quad(water(lip[0]), water(lip[1]), water(lip[2]), water(lip[3]))
      f.tube(
        [
          [0, 0.435, q + 0.165],
          [0, 0.4, q + 0.19],
          [0, 0.2, q + 0.2],
          [0, 0.1, q + 0.2],
        ],
        0.008,
        6,
      )
    })
    // The same strands beside and under the carving, and down the corners of the shaft.
    f.at(0, terrace, 0, k * 90, () => {
      f.use('limewash', lime)
      const { wide, foot, high } = pier.panel
      const side = (2 * (c * Math.SQRT2 - q) - wide) / 2
      for (const s of [-1, 1])
        f.at((s * (wide + side)) / 2, foot, q, 0, () => strands(f, side, 0.74 * high, false))
      for (const s of [-1, 1])
        f.at(s * (0.14 + (wide / 2 - 0.14) / 2), 0.1, q, 0, () =>
          strands(f, wide / 2 - 0.14, foot - 0.13, false),
        )
      f.at(0, 0.46, q, 0, () => strands(f, 0.26, foot - 0.49, false))
    })
    f.at(0, terrace, 0, 45 + k * 90, () => {
      f.use('limewash', lime)
      f.at(0, 0, c, 0, () =>
        strands(f, 2 * (q * Math.SQRT2 - c), 0.98 * pier.panel.foot + 0.78 * pier.panel.high, false),
      )
      for (const [z0, z1, h] of steps) {
        f.use('stone', 0xdcd2ba, f.vary(0.05))
        const [w, m, d] = [0.36, (z0 + z1) / 2, z1 - z0]
        f.box(0, 0, m, w, h - 0.05, d, 0.008)
        for (const s of [-1, 1]) f.at((s * w) / 2, 0, m, -s * 90, () => strands(f, d, h - 0.05, h > 0.5))
        f.at(0, 0, z1, 0, () => strands(f, w, h - 0.05, h > 0.5))
        // An open box with earth in it.
        for (const s of [-1, 1]) f.box((s * (w - 0.035)) / 2, h - 0.05, m, 0.035, 0.05, d, 0.005)
        for (const z of [z0 + 0.0175, z1 - 0.0175]) f.box(0, h - 0.05, z, w - 0.07, 0.05, 0.035, 0.005)
        f.use('roughcast', 0x4a3f30)
        f.box(0, h - 0.05, m, w - 0.07, 0.025, d - 0.07)
      }
    })
  }
  // The urn: a round ribbed bowl held by four smooth lobes. They run down past it as feet over the
  // corners of the shaft, and one looks through between them under the bowl (A45539, A45538).
  f.use('stone', 0xe2dac9)
  const y = terrace + pier.head
  const turned = (around: number, rows: number, at: (a: number, i: number) => XYZ) => {
    const spot = (k: number, i: number) => at((k / around) * 2 * Math.PI, i)
    const smooth = (k: number, i: number): T.Vector3 => {
      const [a, b] = [spot(k - 0.5, i), spot(k + 0.5, i)]
      const [c, d] = [spot(k, Math.max(0, i - 1)), spot(k, Math.min(rows - 1, i + 1))]
      const n = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(
        new T.Vector3(d[0] - c[0], d[1] - c[1], d[2] - c[2]),
      )
      // A pole has no width: it looks straight up or down.
      return n.lengthSq() < 1e-14 ? new T.Vector3(0, i ? 1 : -1, 0) : n.normalize()
    }
    for (let i = 1; i < rows; i++)
      for (let k = 0; k < around; k++) {
        const [p, q, s, t] = [spot(k, i - 1), spot(k + 1, i - 1), spot(k + 1, i), spot(k, i)]
        const [P, Q, S, U] = [smooth(k, i - 1), smooth(k + 1, i - 1), smooth(k + 1, i), smooth(k, i)]
        f.tri(p, q, s, [P, Q, S])
        f.tri(p, s, t, [P, S, U])
      }
  }
  // Height and radius of the bowl, up its outside and over the rim.
  const bowl = [
    [0.1, 0.012],
    [0.106, 0.1],
    [0.13, 0.19],
    [0.18, 0.28],
    [0.25, 0.355],
    [0.34, 0.42],
    [0.46, 0.477],
    [0.6, 0.523],
    [0.7, 0.545],
    [0.765, 0.553],
    [0.78, 0.545],
    [0.782, 0.515],
    [0.74, 0.5],
  ]
  // Round staves with sharp furrows between them, eight or nine to a field.
  turned(44 * 6, bowl.length, (a, i) => {
    const [h, r] = bowl[i]
    const depth = 0.05 * Math.min(1, r / 0.3) * (i > 9 ? (i > 10 ? 0 : 0.5) : 1)
    const R = r * (1 - depth * (1 - Math.abs(Math.cos(22 * a))) ** 1.5)
    return [R * Math.sin(a), y + h, R * Math.cos(a)]
  })
  // Height, middle and thickness of a lobe.
  const lobe = [
    [0, 0.4, 0.096],
    [0.16, 0.404, 0.1],
    [0.28, 0.42, 0.112],
    [0.42, 0.45, 0.132],
    [0.57, 0.483, 0.152],
    [0.7, 0.505, 0.166],
    [0.785, 0.514, 0.17],
    [0.82, 0.515, 0.163],
    [0.838, 0.515, 0.145],
    [0.846, 0.515, 0.11],
    [0.848, 0.515, 0.001],
  ]
  for (let k = 0; k < 4; k++) {
    const way = (k + 0.5) * (Math.PI / 2)
    turned(28, lobe.length, (a, i) => {
      const [h, away, thick] = lobe[i]
      return [
        away * Math.sin(way) + thick * Math.sin(a),
        y + h,
        away * Math.cos(way) + thick * Math.cos(a),
      ]
    })
  }
  f.use('roughcast', 0x4a3f30)
  f.lathe(0, 0, [
    [y + 0.775, 0.5],
    [y + 0.775, 0],
  ])
}

// The niche towards the terrace: gilt mosaic up its sides, roses under a sky with
// rays, and a stone tablet standing forward on a trough. alpesGarden hangs the
// picture, and the carving is a cast.
const archOf = (r: number, spring: number, rise: number, foot: number): number[][] => [
  [r, foot],
  ...Array.from({ length: 25 }, (_, i) => {
    const x = r * (1 - i / 12)
    return [x, spring + rise * Math.sqrt(Math.max(0, 1 - 0.86 * (x / r) ** 2)) - rise * Math.sqrt(0.14)]
  }),
  [-r, foot],
]
function tablet(f: Form) {
  const { x, z, foot, deep } = niche
  f.at(x, foot, z, 0, () => {
    // Rough grey stone, on the plate hardly brighter than the tawny wall in the same light.
    f.use('stone', 0xbab5ab)
    const front = 0.075
    const block = [
      [0.865, 0],
      [0.865, 2.06],
      [0.72, 2.06],
      ...Array.from({ length: 19 }, (_, i) => {
        const a = 0.62 - i * (1.24 / 18)
        return [1.06 * Math.sin(a), 2.256 - 1.06 * 1.1 * (1 - Math.cos(a))]
      }),
      [-0.72, 2.06],
      [-0.865, 2.06],
      [-0.865, 0],
    ]
    f.slab(block, -deep + 0.004, front + deep - 0.004, [archOf(0.667, 1.92, 0.225, 0.15)])
    f.slab(
      [
        [-0.7, 0.1],
        [0.7, 0.1],
        [0.7, 2.14],
        [-0.7, 2.14],
      ],
      -deep + 0.004,
      0.04,
    )
    for (const s of [-1, 1])
      f.box(s * 0.93, 0, (-deep - 0.02) / 2 + 0.03, 0.13, 1.94, deep - 0.05, 0.006)
  })
  f.at(x, terrace, z, 0, () => {
    // Trough at the foot, planted, its middle stone standing forward.
    f.use('stone', 0xa9a498)
    f.box(0, 0, 0.21, 1.86, 0.2, 0.52, 0.014)
    f.box(0, 0.2, 0.08, 1.74, 0.052, 0.2, 0.008)
    for (const s of [-1, 1]) {
      f.use('stone', 0xa9a498, f.vary(0.04))
      f.box(s * 1.5, 0, 0.36, 1.16, 0.25, 0.1, 0.012)
      f.box(s * 2.03, 0, 0.17, 0.1, 0.25, 0.3, 0.012)
      f.use('roughcast', 0x4a3f30)
      f.box(s * 1.46, 0, 0.12, 1.08, 0.2, 0.4)
    }
  })
}

const seats: [number, number][] = [
  [-1.9, -12.9],
  [1.9, -14.2],
  [2.6, -11.3],
  [-4.6, -14.6],
]
function tables(f: Form) {
  for (const [x, z] of seats) {
    const way = 40 * f.random()
    f.at(x, 0, z, way, () => {
      f.use('wood', 0xeeeae0)
      for (const s of [-1, 1])
        for (const t of [-1, 1]) f.box(s * 0.32, 0, t * 0.32, 0.05, 0.7, 0.05, 0.004)
      for (const s of [-1, 1]) {
        f.box(s * 0.32, 0.62, 0, 0.03, 0.07, 0.6)
        f.box(0, 0.62, s * 0.32, 0.6, 0.07, 0.03)
      }
      for (let i = 0; i < 6; i++) f.box((i - 2.5) * 0.128, 0.7, 0, 0.122, 0.024, 0.78, 0.003)
      for (let k = 0; k < 4; k++)
        f.at(0, 0, 0, k * 90 + 8 * (f.random() - 0.5), () =>
          f.at(0, 0, 0.72 + 0.1 * f.random(), 180, () => {
            f.use('wood', 0xf0ece2, f.vary(0.04))
            for (const s of [-1, 1]) {
              f.box(s * 0.19, 0, 0.18, 0.034, 0.43, 0.034, 0.003)
              f.box(s * 0.19, 0, -0.19, 0.034, 0.86, 0.034, 0.003)
              f.box(s * 0.19, 0.18, 0, 0.022, 0.03, 0.34)
            }
            for (let i = 0; i < 5; i++) f.box(0, 0.43, 0.17 - i * 0.088, 0.43, 0.02, 0.08, 0.003)
            for (const y of [0.58, 0.7, 0.81]) f.box(0, y, -0.19, 0.36, 0.05, 0.018, 0.003)
          }),
        )
    })
  }
}

// Folding chairs of thin slats, left about on the gravel in A45538.
function folding(f: Form) {
  for (const [x, z, way] of alpes.chairs)
    f.at(x, 0, z, way, () => {
      f.use('wood', 0x82674a, f.vary(0.07))
      for (let i = 0; i < 9; i++) f.box(0, 0.415, 0.18 - i * 0.042, 0.38, 0.012, 0.03, 0.002)
      for (const s of [-1, 1]) {
        f.bar([s * 0.18, 0, 0.2], [s * 0.18, 0.42, -0.17], 0.01, 0.022)
        f.bar([s * 0.194, 0, -0.22], [s * 0.194, 0.42, 0.16], 0.01, 0.022)
        f.bar([s * 0.18, 0.42, -0.17], [s * 0.18, 0.765, -0.24], 0.01, 0.022)
      }
      f.box(0, 0.12, 0.1, 0.38, 0.018, 0.018)
      f.box(0, 0.12, -0.12, 0.4, 0.018, 0.018)
      // Two narrow slats bowed to the back.
      const slat = (y: number, z: number, high: number) => {
        const n = 6
        for (let i = 0; i < n; i++) {
          const at = (k: number): [number, number] => [
            (k / n - 0.5) * 0.41,
            -0.045 * (1 - (2 * k) / n) * -(1 - (2 * k) / n),
          ]
          const [[x0, d0], [x1, d1]] = [at(i), at(i + 1)]
          const p = (u: number, d: number, up: number, t: number): XYZ => [
            u,
            y + up,
            z - 0.045 + d - 0.2 * up + t,
          ]
          // Bent in one sweep, so the light turns along it without corners.
          const [n0, n1] = [x0, x1].map((u) => new T.Vector3(-0.44 * (u / 0.205), 0.2, 1).normalize())
          for (const [t, turned] of [
            [0.006, 1],
            [-0.006, -1],
          ]) {
            const [a, b, c, d] = [
              p(x0, d0, 0, t),
              p(x1, d1, 0, t),
              p(x1, d1, high, t),
              p(x0, d0, high, t),
            ]
            const [m, o] = [n0.clone().multiplyScalar(turned), n1.clone().multiplyScalar(turned)]
            if (turned > 0) {
              f.tri(a, b, c, [m, o, o])
              f.tri(a, c, d, [m, o, m])
            } else {
              f.tri(b, a, d, [o, m, m])
              f.tri(b, d, c, [o, m, o])
            }
          }
          f.quad(
            p(x0, d0, high, 0.006),
            p(x1, d1, high, 0.006),
            p(x1, d1, high, -0.006),
            p(x0, d0, high, -0.006),
          )
          f.quad(p(x1, d1, 0, 0.006), p(x0, d0, 0, 0.006), p(x0, d0, 0, -0.006), p(x1, d1, 0, -0.006))
        }
      }
      slat(0.69, -0.226, 0.078)
      slat(0.555, -0.2, 0.05)
    })
}

// An agave with yellow borders, read leaf by leaf from A45538. The leaves are long, hollow straps. The
// inner ones stand up, and most rise first and then fold over, so that their tips hang down.
function striped(f: Form, x: number, y: number, z: number, size: number) {
  const count = 13,
    n = 16
  // Across a leaf: a yellow border, the grey green hollow, a yellow border.
  const across = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1]
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1)
    const turn = i * 2.399963 + 0.3 * f.random()
    const rise = 0.8 + 0.72 * t ** 0.8
    const long = size * (1.15 + 0.35 * f.random())
    const from = 0.3 + 0.3 * f.random()
    const fold = i > count - 4 ? 0.35 : 2.1 + 1.1 * f.random()
    const wide = 0.076 * size * (0.9 + 0.2 * f.random())
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    // The leaves clasp each other in a stout heart, a little under the gravel.
    const spine: number[][] = [[0.075 - 0.055 * t, -0.03, rise]]
    for (let k = 1; k <= n; k++) {
      const u = Math.min(1, Math.max(0, (k / n - from) / 0.45))
      const a = Math.max(-1.35, rise - fold * u * u * (3 - 2 * u))
      const [r, h] = spine[k - 1]
      spine.push([
        r + (long / n) * Math.cos(a),
        Math.max(k < 3 ? -0.03 : 0.012, h + (long / n) * Math.sin(a)),
        a,
      ])
    }
    const at = (k: number, u: number): XYZ => {
      const e = k / n
      const w =
        wide *
        (1.05 - 0.75 * Math.sin(Math.PI * Math.min(1, 1.6 * e)) * 0.3 + 0.35 * e - 0.45 * e * e) *
        (1 - e ** 5) *
        u
      const [r, h, a] = spine[k]
      // The hollow side looks to the heart of the plant.
      const lift = 0.5 * wide * u * u * (1 - 0.6 * e)
      return [
        x + c * (r - Math.sin(a) * lift) - s * w,
        y + h + Math.cos(a) * lift,
        z + s * (r - Math.sin(a) * lift) + c * w,
      ]
    }
    const normal = (k: number, j: number) => {
      // The tip has no width, so it looks where the last row before it does.
      const m = Math.min(k, n - 1)
      const [p, q] = [at(Math.max(0, m - 1), across[j]), at(Math.min(n - 1, m + 1), across[j])]
      const [g, h] = [at(m, across[Math.max(0, j - 1)]), at(m, across[Math.min(6, j + 1)])]
      return new T.Vector3(h[0] - g[0], h[1] - g[1], h[2] - g[2])
        .cross(new T.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]))
        .normalize()
    }
    const tone = f.vary(0.12)
    for (let k = 0; k < n; k++)
      for (let j = 0; j < 6; j++) {
        f.use('leaf', j % 5 ? (j % 2 ? 0x53624f : 0x5b6a54) : 0xcdb965, tone)
        const [p, q, g, h] = [
          at(k, across[j]),
          at(k, across[j + 1]),
          at(k + 1, across[j + 1]),
          at(k + 1, across[j]),
        ]
        const [P, Q, G, H] = [normal(k, j), normal(k, j + 1), normal(k + 1, j + 1), normal(k + 1, j)]
        const under = (v: T.Vector3) => v.clone().negate()
        f.tri(p, q, g, [P, Q, G])
        f.tri(p, g, h, [P, G, H])
        f.tri(q, p, g, [under(Q), under(P), under(G)])
        f.tri(g, p, h, [under(G), under(P), under(H)])
      }
  }
}

export function alpesPavilion(f = new Form(101)) {
  const [hall, stair, salon, wing] = alpes.rooms
  const main = 4.12
  // The hall and the room behind it, under one roof.
  face(f, [hall[0], hall[3]], [hall[2], hall[3]], main, [
    { x: niche.x - hall[0], y: niche.foot, w: niche.wide, h: niche.high, kind: 'open' },
  ])
  // Its other sides are in no photograph, so they stay plain and shut.
  face(f, [hall[0], hall[1]], [hall[0], hall[3]], main)
  face(f, [hall[2], hall[3]], [hall[2], stair[3]], main)
  face(f, [hall[2], hall[1]], [hall[0], hall[1]], main)
  courses(f, hall, main + 0.06)
  hipRoof(f, hall, main + 0.14, 0.5, 0.34, false)
  // An arcade before the hall, under a roof of its own. Plan VI draws a walk on pillars here.
  // A47891 shows from behind what was built: a sunlit wall with round arches, as tall as the hall.
  // Between its two arches a trunk hides a metre, so there the wall is plain.
  const [side, front, back] = [-7.3, -9.2, -17.9]
  face(f, [side, front], [side, back], 4.06, [
    { x: 1.62, w: 2.05, h: 3.27, kind: 'arch' },
    { x: 7.45, w: 1.9, h: 3.1, kind: 'arch' },
  ])
  face(f, [hall[2], front], [side, front], 4.06, [{ x: 1.75, w: 1.5, h: 3.1, kind: 'arch' }])
  courses(f, [hall[2], back, side, front], 4.12)
  f.at(side + 0.45, 4.14, (front + back) / 2, -90, () =>
    tileRoof(f, { from: -4.8, to: 4.8, run: 5, rise: 1, soffit: beam, thick: 0.05 }),
  )
  // The plate shows all arches dark. The plan has wide openings behind them into rooms that no
  // photograph shows, so a dark board stands there.
  f.use('wood', 0x1b1713, 0.6)
  f.box(hall[2] + 0.06, 0, (front - 20.1) / 2, 0.06, 3.4, front + 20.1 - 0.7)
  f.use('stone', 0xc9bca6)
  f.box((hall[2] + side) / 2, 0, (front + hall[1] + 5.6) / 2, 2.7, 0.06, 7.9, 0.01)
  // The staircase, one floor higher.
  const high = 6.45
  face(
    f,
    [stair[0], -20.1],
    [stair[2], -20.1],
    high - 3.4,
    [
      { x: 1.9, y: 0.75, w: 0.95, h: 1.45, kind: 'shut' },
      { x: 5, y: 0.75, w: 0.95, h: 1.45, kind: 'shut' },
    ],
    3.4,
  )
  face(f, [stair[2], -20.1], [stair[2], stair[1]], high)
  face(f, [stair[2], stair[1]], [stair[0], stair[1]], high)
  face(f, [stair[0], stair[1]], [stair[0], -20.1], high)
  hipRoof(f, [stair[0], stair[1], stair[2], -20.1], high + 0.12)
  // The entrance across the corner of the court, under a terrace.
  const corner: P[] = [
    [-10.05, -20.1],
    [-10.05, -16.7],
    [side, back],
    [-3.6, -20.25],
  ]
  // The staircase behind it is dark, and closed at the back.
  face(f, corner[0], [corner[3][0], corner[0][1]], 3.4)
  f.use('wood', 0x1b1713, 0.6)
  f.box(
    (corner[0][0] + corner[3][0]) / 2 - 0.25,
    0,
    corner[0][1] + 0.06,
    corner[3][0] - corner[0][0] - 0.5,
    3.38,
    0.06,
  )
  // Its arch and the open tiles under its eaves stand in A47891 as well.
  const across = Math.hypot(corner[3][0] - side, corner[3][1] - back)
  face(f, corner[2], corner[3], 4.4, [{ x: 3.05, w: 1.3, h: 3.02, kind: 'arch' }])
  f.use('zinc', 0x9a9a92)
  f.quad(...(corner.map(([x, z]): XYZ => [x, 3.42, z]) as [XYZ, XYZ, XYZ, XYZ]))
  f.at(side, 0, back, Math.atan2(corner[3][1] - back, corner[3][0] - side) / rad, () => {
    courses(f, [0, -0.3, across, 0], 4.5)
    f.at(across / 2, 4.52, 0.45, 0, () =>
      tileRoof(f, { from: -across / 2 - 0.4, to: across / 2 + 0.4, run: 1.3, rise: 0.36, soffit: beam }),
    )
  })
  // Salon, with the gallery before it, and the small wing.
  face(f, [salon[0], salon[3]], [wing[0], salon[3]], 3.9, [
    { x: 1.85, w: 2.7, h: 2.7, kind: 'door' },
    { x: 6.85, w: 1.7, h: 2.7, kind: 'door' },
  ])
  face(f, [salon[2], salon[3]], [salon[2], salon[1]], 3.9, [
    { x: 3.4, y: 0.9, w: 1.3, h: 1.8, kind: 'shut' },
  ])
  face(f, [salon[2], salon[1]], [salon[0], salon[1]], 3.9)
  face(f, [salon[0], salon[1]], [salon[0], salon[3]], 3.9)
  hipRoof(f, salon, 4.02)
  face(f, [wing[0], wing[3]], [wing[2], wing[3]], 3)
  face(f, [wing[2], wing[3]], [wing[2], wing[1]], 3, [{ x: 2.4, y: 1, w: 0.9, h: 1.3, kind: 'shut' }])
  face(f, [wing[0], wing[1]], [wing[0], wing[3]], 3)
  hipRoof(f, wing, 3.12, 0.4)
  // The round end of the bedroom, towards the palace.
  f.use('limewash', wall)
  f.lathe(
    5.25,
    -26.9,
    [
      [0, 2.62],
      [3.9, 2.62],
      [3.9, 0],
    ],
    40,
  )
  f.use('tile', 0xb99c86)
  f.lathe(
    5.25,
    -26.9,
    [
      [3.85, 3.02],
      [3.98, 3.02],
      [5.0, 0],
    ],
    40,
    0.006,
    40,
  )

  tablet(f)
  flags(f)
  pools(f)
  pergola(f)
  alpesWood(f)
  tables(f)
  folding(f)
  // Oil jars of Biot, weathered to a pale grey pink, planted, and agaves along the avenue.
  // Widest below the middle, with a short neck under a round lip, and dark with damp at the foot.
  const jar = [
    [-0.011, 0.14],
    [0.04, 0.178],
    [0.12, 0.226],
    [0.22, 0.258],
    [0.34, 0.273],
    [0.46, 0.267],
    [0.58, 0.243],
    [0.7, 0.203],
    [0.8, 0.161],
    [0.87, 0.129],
    [0.908, 0.121],
    [0.915, 0.137],
    [0.936, 0.146],
    [0.957, 0.138],
    [0.96, 0.116],
    [0.87, 0.112],
    [0.87, 0],
  ]
  for (const [x, z, foot] of alpes.jars)
    for (const [from, to, tone] of [
      [0, 2, 0x8f7d72],
      [2, 3, 0xa39086],
      [3, jar.length - 1, 0xb5a294],
    ]) {
      f.use('plaster', tone, 0.95)
      f.lathe(
        x,
        z,
        jar.slice(from, to + 1).map(([h, r]) => [foot + h, r]),
        36,
      )
    }
  // A rope from trunk to trunk.
  const [[ax, az], [bx, bz]] = alpes.trees
  f.use('plaster', 0xa8946e)
  f.tube(
    Array.from({ length: 13 }, (_, i): XYZ => {
      const t = i / 12
      return [ax + (bx - ax) * t, 0.87 - 0.55 * t * (1 - t), az + (bz - az) * t]
    }),
    0.011,
    6,
  )
  // It is slung round both.
  for (const [x, z] of [alpes.trees[0], alpes.trees[1]])
    for (const y of [0.87, 0.848])
      f.tube(
        Array.from({ length: 25 }, (_, i): XYZ => {
          const a = (i / 24) * 2 * Math.PI
          return [x + 0.262 * Math.sin(a), y + 0.01 * Math.sin(a + x), z + 0.262 * Math.cos(a)]
        }),
        0.011,
        6,
      )
  for (const [i, [x, z]] of alpes.agaves.entries()) striped(f, x, 0.03, z, 0.52 + 0.04 * i)
  return f
}

const dice = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
// Flat pieces that take their part of one picture, `wide` by `high` metres.
function pieces(name: string, tone: number, quads: { at: XYZ[]; uv: P[] }[]) {
  const g = new T.BufferGeometry()
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      quads.flatMap((q) => q.at.flat()),
      3,
    ),
  )
  g.setAttribute(
    'uv',
    new T.Float32BufferAttribute(
      quads.flatMap((q) => q.uv.flat()),
      2,
    ),
  )
  g.setIndex(quads.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((k) => 4 * i + k)))
  g.computeVertexNormals()
  paintedForm(name, g, tone)
}
const corners = (u0: number, u1: number, v0 = 0, v1 = 1): P[] => [
  [u0, v0],
  [u1, v0],
  [u1, v1],
  [u0, v1],
]
function pictures() {
  const { x, z, foot, wide, high, deep } = niche
  // Two gilt steps on each side, then the painted ground.
  const plan: P[] = [
    [0, 0],
    [0, -0.09],
    [0.14, -0.09],
    [0.14, -0.16],
    [0.283, -0.16],
    [0.283, -deep],
  ]
  const line: P[] = [...plan, ...plan.map(([u, v]): P => [wide - u, v]).reverse()]
  // The returns take the mosaic of the step beside them.
  const tile = [
    0.09,
    0,
    0.09,
    0.14,
    0.09,
    0.283,
    wide - 0.283,
    wide - 0.09,
    wide - 0.14,
    wide - 0.09,
    wide,
    wide - 0.09,
  ]
  pieces(
    'alpes-niche',
    0x8f9094,
    line.slice(1).map((b, i) => {
      const a = line[i]
      const across = Math.abs(a[0] - b[0]) > 0.01
      const [u, v] = across
        ? [a[0], b[0]]
        : [tile[i + (i < 6 ? 0 : 1)], a[0] < wide / 2 ? 0.02 : wide - 0.02]
      const p = ([s, t]: P, y: number): XYZ => [x - wide / 2 + s, foot + y, z + t]
      return { at: [p(a, 0), p(b, 0), p(b, high), p(a, high)], uv: corners(u / wide, v / wide) }
    }),
  )
  // The gilt waves, with a knot over every pillar, on the outer and the inner side. The
  // picture is one stretch from knot to knot, 3.2 m long. A shorter one leaves out its middle.
  pieces(
    'alpes-beam',
    0x5a6478,
    lines.flatMap(({ line, held }, which) => {
      const last = line.length - 1
      const [y0, y1] = [post + board.foot + 0.006, post + board.foot + board.high - 0.006]
      const ends = which ? [0, ...held, last] : [...held, held[0] + last]
      return ends.slice(1).flatMap((to, k) => {
        const from = ends[k]
        const picture = (i: number, near: number) => {
          const step = 0.12 / 3.2
          // Before the first pillar and after the last there is only one knot.
          const start =
            which && !k ? false : which && k === ends.length - 2 ? true : near < (from + to) / 2
          return start ? (i - from) * step : 1 - (to - i) * step
        }
        return Array.from({ length: to - from }, (_, j) => {
          const i = from + j
          const [m, o] = [line[i % last], line[(i % last) + 1]]
          const p = (q: Mark, y: number, d: number): XYZ => [q.x + q.nx * d, y, q.z + q.nz * d]
          const d = board.far + 0.004
          const [u, v] = [picture(i, i + 0.5), picture(i + 1, i + 0.5)]
          return [
            { at: [p(o, y0, d), p(m, y0, d), p(m, y1, d), p(o, y1, d)], uv: corners(v, u) },
            { at: [p(m, y0, -d), p(o, y0, -d), p(o, y1, -d), p(m, y1, -d)], uv: corners(u, v) },
          ]
        }).flat()
      })
    }),
  )
  // Painted panels round the head of each pillar, unrolled from two pillars of A45539. Three broad ones
  // are known; the fourth, and the narrow ones between, repeat those.
  const n = 24
  pieces(
    'alpes-head',
    0xa39a8e,
    pillars.flatMap(([x, z], k) =>
      Array.from({ length: n }, (_, i) => {
        const p = (j: number, y: number): XYZ => {
          const a = (j / n) * 2 * Math.PI + k * 1.7
          return [x + 0.147 * Math.sin(a), y, z + 0.147 * Math.cos(a)]
        }
        const [y0, y1] = [post - 0.317, post - 0.03]
        return {
          at: [p(i, y0), p(i + 1, y0), p(i + 1, y1), p(i, y1)],
          uv: corners(i / n, (i + 1) / n),
        }
      }),
    ),
  )
}
export function alpesGarden() {
  const r = dice(101)
  pictures()
  for (const [i, [x, z, way]] of pillarPairs.entries()) {
    // Beside the pool dark leaves wrap the pillars up to the beam (A46198).
    if (i >= ring.length)
      for (const s of [-1, 1]) {
        const [u, v] = [x + s * apart * Math.cos(way * rad), z + s * apart * Math.sin(way * rad)]
        for (let k = 0; k < 4; k++)
          group(u, 0, v, 90 * k + 360 * r(), () => climber(0, terrace, 0.13, 0.3, 2.3 + 0.35 * r(), 0.9))
        const [c, q] = [0.55 * Math.cos(way * rad), 0.55 * Math.sin(way * rad)]
        thicket('bedding', [x - c, z - q], [x + c, z + q], 9, {
          y: terrace,
          size: 0.5,
          depth: 0.75,
          colours: [0xc98f9f, 0xb8788c, 0xd9b3b4],
        })
      }
    // A round bush stands between the pillars of the front pair and, inferred, of the others.
    leafyMound('box', [x, terrace + 0.16, z], [0.42, 0.4 + 0.05 * r(), 0.42], 31 * i, {
      step: 0.075,
      long: 0.07,
      reach: 0.04,
      shade: 0.6,
    })
  }
  alpesClimbers()
  // Grass has grown in most joints of the paving, thickest where three stones meet and to the west, and
  // hardly any stands on a stone (A45538, A45539).
  const joints: Seedling[] = []
  const taken = new Set<string>()
  flags(new Form(1), (p, q) => {
    const long = Math.hypot(q[0] - p[0], q[1] - p[1])
    const [u, v] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]
    for (let t = 0.02 + 0.03 * r(); t < long; t += 0.12) {
      // The middle of the joint is a finger outside the stone.
      const [x, z] = [p[0] + u * t + 0.02 * v, p[1] + v * t - 0.02 * u]
      const spot = [Math.round(x / 0.085), Math.round(z / 0.085)].join()
      if (taken.has(spot) || alpesHit(x, z, 0.02)) continue
      taken.add(spot)
      const patch = Math.sin(1.7 * x + 2.1 * Math.sin(1.3 * z)) + Math.sin(2.3 * z - 0.9 * x + 1)
      const lush = 0.5 + 0.2 * patch - 0.03 * x + (Math.min(t, long - t) < 0.05 ? 0.2 : 0)
      if (r() > lush + 0.24) continue
      const size = 0.48 + 0.32 * r() + 0.25 * Math.max(0, lush - 0.4)
      joints.push({
        x,
        y: terrace - 0.006,
        z,
        size,
        height: size * (0.6 + 0.6 * r() + 0.4 * Math.max(0, lush - 0.4)),
        turn: Math.atan2(-v, u) + (r() < 0.5 ? Math.PI : 0),
      })
    }
  })
  grow('jointGrass', joints)
  // The urn overflows. A loose green heap with a few dull pink heads stands above the rim.
  const up: Seedling[] = [],
    green: Seedling[] = [],
    over: Seedling[] = []
  for (let i = 0; i < 118; i++) {
    const a = i * 2.4,
      d = 0.95 * urn.r * Math.sqrt(i / 118)
    const heads = i % 5 < 2
    ;(heads ? up : green).push({
      x: d * Math.sin(a),
      y: terrace + urn.high - 0.05,
      z: d * Math.cos(a),
      size: 0.68 + 0.36 * r(),
      height: ((heads ? 1.05 : 1.25) + 0.45 * r()) * (1 - 0.3 * (d / urn.r) ** 2),
      turn: 6.3 * r(),
      tilt: new T.Vector3(0.7 * d * Math.sin(a), 0.5, 0.7 * d * Math.cos(a)).normalize(),
      ...(heads ? { colour: [0xd2949c, 0xc07f8c, 0xdfb6b2][i % 3] } : { shade: 0.45 * r() }),
    })
  }
  // Strands hang over the rim. At the sides that both plates see edge on they are close and fall below the foot of the urn. Towards
  // the avenue thin ones follow the furrows beside the lobes and let the stone show (A45539, A45538).
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * 6.283 + 0.1 * r()
    // How far from the middle of the next lobe, 0 to 1.
    const from = Math.abs(((((a / (Math.PI / 2)) % 1) + 1) % 1) - 0.5) * 2
    // From the west round to the south they see the stone.
    const close = (a > 0.8 && a < 1.8) || (a > 3.7 && a < 4.5)
    if (!close && (from < 0.36 || r() < 0.35)) continue
    const long = close ? 0.62 + 0.5 * r() : 0.2 + 0.45 * r()
    const top = from < 0.42 ? 0.7 : 0.58
    for (let q = 0; q < long; q += close ? 0.085 : 0.1) {
      // Off the lip it falls straight, and before the bowl it leans to it.
      const out = close ? top + 0.05 * r() : top - 0.32 * Math.max(0, q - 0.12) + 0.03 * r()
      over.push({
        x: out * Math.sin(a + 0.07 * (r() - 0.5)),
        y: terrace + urn.high - 0.05 - q,
        z: out * Math.cos(a + 0.07 * (r() - 0.5)),
        size: (close ? 0.36 + 0.26 * r() : 0.24 + 0.16 * r()) * (1 - (0.3 * q) / long),
        turn: a + 0.8 * (r() - 0.5),
        shade: 0.5 * r(),
      })
    }
  }
  grow('foliage', green)
  grow('pelargonium', up)
  grow('ivy', over)
  // Flowers in the stepped boxes of the pier and under the relief.
  for (const a of [45, 135, 225, 315])
    for (const [z0, z1, h] of steps) {
      const d = (z0 + z1) / 2
      thicket(
        'pelargonium',
        [(d - 0.05) * Math.sin(a * rad), (d - 0.05) * Math.cos(a * rad)],
        [(d + 0.05) * Math.sin(a * rad), (d + 0.05) * Math.cos(a * rad)],
        7,
        { y: terrace + h - 0.03, size: 0.88, depth: 0.2, colours: [0xd9a9c4, 0xe6cfd6, 0xc48fb4] },
      )
    }
  // Under the relief low evergreens of round leaves, loose and dark between them, which stay inside
  // their boxes and hold no flower (A46198).
  for (const [x, wide, tall, seed] of [
    [-14.62, 0.46, 0.2, 3],
    [-14.2, 0.44, 0.26, 8],
    [-11.78, 0.44, 0.24, 13],
    [-11.36, 0.48, 0.28, 21],
  ])
    leafyMound('bigleaf', [x, terrace + 0.27, -5.63], [wide, tall, 0.2], seed, {
      step: 0.07,
      long: 0.12,
      shade: 0.4,
      ground: () => terrace + 0.28,
    })
  for (const [x, z, foot] of alpes.jars) {
    thicket('foliage', [x - 0.06, z], [x + 0.06, z], 9, { y: foot + 0.9, size: 0.62, depth: 0.2 })
  }
  const [tx, tz] = alpes.trees[1]
  thicket('foliage', [tx - 0.3, tz], [tx + 0.3, tz], 6, { y: terrace, size: 0.3, depth: 0.6 })
  // Oleanders beside the house and in the corners of the terrace, on the plan.
  // Tall ones have small leaves: a laurel drawn out to 3.5 m has leaves the size of a hand, and four
  // times that from afar.
  thicket('screen', [-16.85, -22], [-16.95, -9], 19, { size: 1.4, depth: 0.5, uneven: 0.4 })
  // Beside the relief oleanders with long pale leaves, whose crowns lean before the wall. Olive shrubs fill in
  // between their bare stems, and a full dark bush stands at the corner (A46198).
  thicket('oleander', [-16.6, -7.2], [-16.95, -3], 4, {
    size: 0.84,
    depth: 0.4,
    uneven: 0.15,
    shade: 0.35,
  })
  thicket('olive', [-17.0, -8.2], [-17.2, -3], 5, { size: 0.6, depth: 0.5, uneven: 0.25, shade: 0.45 })
  for (const [x, z, wide, tall] of [
    [-16.3, -5.35, 0.75, 0.75],
    [-16.75, -4.6, 0.8, 0.6],
    [-17.0, -3.7, 0.9, 0.7],
  ])
    leafyMound('darkSprig', [x, 0, z], [wide, tall, wide], 9 * x + z, {
      step: 0.12,
      long: 0.26,
      shade: 0.7,
    })
  thicket('foliage', [-17.1, 0.5], [-17.2, 4.5], 9, { size: 0.9, depth: 0.5 })
  thicket('laurel', [-1.9, -8.6], [2.3, -8.5], 9, { size: 0.8, depth: 1.1, uneven: 0.4 })
  // Shrubs behind the ring, no higher than a chest: A45538 shows dark shade over them, and A47891 sees the
  // arcade from the other side.
  for (let i = 1; i < shrubs.length; i++)
    thicket('screen', shrubs[i - 1], shrubs[i], [0, 14, 15, 21][i], {
      size: 0.55,
      depth: 0.8,
      uneven: 0.5,
    })
  thicket('oleander', [7.5, -1.4], [7.5, 2.4], 6, { size: 0.8, depth: 0.3, uneven: 0.3 })
  thicket('foliage', [5.1, -15.7], [7.2, -15.4], 8, { size: 0.7, depth: 0.8 })
}
