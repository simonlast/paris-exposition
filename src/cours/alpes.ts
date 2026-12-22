import * as T from 'three'
import { grow, thicket, type Seedling } from '../bedding.ts'
import { climber } from '../gardens.ts'
import { group } from '../kit.ts'
import { spread } from '../signs/block.ts'
import { alpes, pillarPairs } from './alpesPlan.ts'
import { Form, raised, type XYZ } from './form.ts'
import { agave } from './monacoGarden.ts'
import { ridgeTiles, tileRoof } from './provenceRoofs.ts'

// The pavilion of the Alpes-Maritimes: a house of the Riviera round a court,
// and before it a terrace of broken flags with a ring of green pillars. The
// terrace, the wall with the relief, its eaves, the urn, the pool and the oil
// jar are in photographs 159126 and 159127. The house behind stands on the
// plan, and its roofs and shutters carry the seen part on. Colours are inferred.
const { terrace, bow, pool, paving, step, ring, walk, jar } = alpes
const wall = 0xe2c9a4
const lime = 0xf0e8d8
const stone = 0xd9cfbb
const beam = 0xb3a48c
const shutter = 0x7d9a90
type P = [number, number]
const rad = Math.PI / 180

// Four slopes of round tiles over a rectangle, with their hips.
function hipRoof(f: Form, [x0, z0, x1, z1]: number[], y: number, out = 0.5, fall = 0.34) {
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
  // Boarding on the tails of the rafters, as over the relief.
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

type Opening = { x: number; y?: number; w: number; h: number; kind: 'door' | 'shut' }
// One outer wall from a to b, left to right for someone who looks at it.
function face(f: Form, [ax, az]: P, [bx, bz]: P, high: number, openings: Opening[] = [], foot = 0) {
  const long = Math.hypot(bx - ax, bz - az)
  f.at(ax, foot, az, Math.atan2(bz - az, bx - ax) / rad, () => {
    f.use('limewash', wall)
    const rect = ({ x, y = 0, w, h }: Opening) => [
      [x - w / 2, y],
      [x + w / 2, y],
      [x + w / 2, y + h],
      [x - w / 2, y + h],
    ]
    f.slab(rect({ x: long / 2, w: long, h: high, kind: 'shut' }), -0.3, 0.3, openings.map(rect))
    f.use('limewash', 0xb9a78c)
    f.box(long / 2, 0, 0.012, long, 0.32, 0.024)
    for (const { x, y = 0, w, h, kind } of openings) {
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
function flags(f: Form) {
  // Edges that bound a stone standing at x, z. The bow bulges out of the straight
  // outline, so stones near it answer to its curve instead.
  type Edge = [P, P]
  const loop = (edge: P[]) => edge.map((a, i): Edge => [a, edge[(i + 1) % edge.length]])
  const round = bowLine.slice(0, -1).map((a, i): Edge => [a, bowLine[i + 1]])
  const terraceEdges = (x: number, z: number) =>
    loop(paving)
      .filter((_, i) => i !== 4 && !(i === 5 && x > -4.5))
      .concat(z > 4.2 && Math.abs(x) < 5 ? round : [])
  const area = (edge: P[], inset: number, edges: (x: number, z: number) => Edge[]) => {
    const [x0, x1] = [Math.min(...edge.map((p) => p[0])), Math.max(...edge.map((p) => p[0]))]
    const [z0, z1] = [Math.min(...edge.map((p) => p[1])), Math.max(...edge.map((p) => p[1]))]
    f.use('roughcast', 0x59573a, 0.8)
    const flat = edge.map(([x, z]) => new T.Vector2(x, z))
    for (const t of T.ShapeUtils.triangulateShape(flat, [])) {
      const [a, b, c] = t.map((i): XYZ => [flat[i].x, terrace - 0.022, flat[i].y])
      f.tri(a, c, b)
    }
    const size = 0.52
    const seeds: P[] = []
    const [nx, nz] = [Math.ceil((x1 - x0) / size) + 2, Math.ceil((z1 - z0) / size) + 2]
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++)
        seeds.push([
          x0 + (i - 0.5 + 0.86 * (f.random() - 0.5)) * size,
          z0 + (j - 0.5 + 0.86 * (f.random() - 0.5)) * size,
        ])
    seeds.forEach(([x, z], n) => {
      if (Math.hypot(x - pool.x, z - pool.z) < pool.r) return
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
          cell = cut(cell, [mx, mz], [mx - pz, mz + px], 0.018 + 0.012 * f.random())
          if (cell.length < 3) return
        }
      for (const [a, b] of edges(x, z)) if (cell.length > 2) cell = cut(cell, a, b, inset)
      if (cell.length < 3) return
      // Corners knocked off, so that no two stones share a shape.
      const blunt = cell.flatMap((p, i): P[] => {
        const [a, b] = [cell[(i + cell.length - 1) % cell.length], cell[(i + 1) % cell.length]]
        const t = 0.1 + 0.12 * f.random()
        return [
          [p[0] + (a[0] - p[0]) * t, p[1] + (a[1] - p[1]) * t],
          [p[0] + (b[0] - p[0]) * t, p[1] + (b[1] - p[1]) * t],
        ]
      })
      f.use(
        'stone',
        [0xdcd2bf, 0xd2c7b2, 0xe2dacb, 0xcbbfae, 0xd8c9b0][Math.floor(5 * f.random())],
        f.vary(0.12),
      )
      const y = terrace + 0.006 * (f.random() - 0.5)
      const [lx, lz] = [0.012 * (f.random() - 0.5), 0.012 * (f.random() - 0.5)]
      const at = ([u, v]: P, h = 0): XYZ => [u, y + lx * (u - x) + lz * (v - z) - h, v]
      for (let i = 1; i < blunt.length - 1; i++) f.tri(at(blunt[0]), at(blunt[i + 1]), at(blunt[i]))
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
          f.use('stone', stone, f.vary(0.07))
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

// Round pillars in pairs carry two beams, with short battens across them.
const post = 2.42
function pergola(f: Form) {
  for (const [x, z, way] of pillarPairs)
    for (const s of [-1, 1]) {
      const [u, v] = [x + s * 0.24 * Math.cos(way * rad), z + s * 0.24 * Math.sin(way * rad)]
      f.use('plaster', 0xcdbb9b, f.vary(0.06))
      f.lathe(
        u,
        v,
        [
          [terrace, 0.17],
          [post - 0.42, 0.15],
          [post - 0.4, 0.165],
          [post - 0.36, 0.165],
          [post - 0.34, 0.15],
          [post - 0.05, 0.148],
          [post - 0.05, 0.175],
          [post + 0.02, 0.175],
          [post + 0.02, 0],
        ],
        18,
      )
    }
  const line = (a: number[], b: number[], ends = 0) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    f.at(a[0], 0, a[1], Math.atan2(b[1] - a[1], b[0] - a[0]) / rad, () => {
      for (const s of [-0.085, 0.085]) {
        f.use('wood', beam, f.vary(0.07))
        f.box(l / 2, post + 0.02, s, l + 2 * ends, 0.16, 0.075, 0.008)
      }
      const n = Math.round(l / 0.46)
      for (let i = 0; i < n; i++) {
        f.use('wood', beam, 1.08 * f.vary(0.09))
        f.at(((i + 0.5) * l) / n, post + 0.18, 0, 2 * (f.random() - 0.5), () =>
          f.box(0, 0, 0, 0.075, 0.07, 1.02 + 0.06 * f.random(), 0.008),
        )
      }
    })
  }
  ring.forEach((a, i) => line(a, ring[(i + 1) % ring.length], 0.08))
  line(ring[7], walk[0][0], 0.05)
  line(walk[0][0], walk[0][1], 0.35)
  line(ring[6], walk[1][0], 0.05)
  line(walk[1][0], walk[1][1], 0.35)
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
      f.use('stone', stone, f.vary(0.05))
      // Rounded coping, one stone to a side.
      const profile = [
        [0, terrace],
        [0, top - 0.06],
        [0.07, top - 0.018],
        [0.18, top],
        [0.82, top],
        [0.93, top - 0.018],
        [1, top - 0.06],
      ]
      for (let i = 1; i < profile.length; i++) {
        const [[t, y], [u, Y]] = [profile[i - 1], profile[i]]
        const at = (p: P, h: number): XYZ => [p[0], h, p[1]]
        f.quad(at(mid(a, c, t), y), at(mid(b, d, t), y), at(mid(b, d, u), Y), at(mid(a, c, u), Y))
      }
      // Small tiles in light and dark inside the rim.
      const n = 12
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 2; j++) {
          const [p, q] = [mid(c, d, i / n), mid(c, d, (i + 0.94) / n)]
          const [lo, hi] = [top - 0.06 - (j + 0.95) * 0.075, top - 0.06 - j * 0.075]
          f.use('glaze', (i + j) % 2 ? 0x4c6f7c : 0xd9d3bf, f.vary(0.08))
          f.quad([q[0], lo, q[1]], [p[0], lo, p[1]], [p[0], hi, p[1]], [q[0], hi, q[1]])
        }
      f.use('stone', 0x6c6a55, 0.6)
      f.tri([0, terrace - 0.1, 0], [c[0], terrace - 0.1, c[1]], [d[0], terrace - 0.1, d[1]])
    }
  })
  // The square pier with its urn, standing in a low basin.
  f.use('stone', stone, 0.96)
  const rim = terrace + 0.3
  for (let k = 0; k < 8; k++) {
    const [a, b, c, d] = [eight(1.18, k), eight(1.18, k + 1), eight(0.9, k), eight(0.9, k + 1)]
    f.use('stone', stone, f.vary(0.05))
    const at = (p: P, y: number): XYZ => [p[0], y, p[1]]
    f.quad(at(a, terrace), at(b, terrace), at(b, rim - 0.07), at(a, rim - 0.07))
    const m = (p: P, q: P, t: number): P => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
    f.quad(at(a, rim - 0.07), at(b, rim - 0.07), at(m(b, d, 0.3), rim), at(m(a, c, 0.3), rim))
    f.quad(at(m(a, c, 0.3), rim), at(m(b, d, 0.3), rim), at(m(b, d, 0.8), rim), at(m(a, c, 0.8), rim))
    f.quad(at(m(a, c, 0.8), rim), at(m(b, d, 0.8), rim), at(d, rim - 0.05), at(c, rim - 0.05))
    f.quad(at(c, rim - 0.05), at(d, rim - 0.05), at(d, terrace), at(c, terrace))
  }
  f.use('limewash', lime)
  f.box(0, terrace, 0, 0.98, 0.62, 0.98, 0.02)
  f.box(0, terrace + 0.62, 0, 0.8, 1.86, 0.8, 0.015)
  f.box(0, terrace + 2.48, 0, 0.9, 0.09, 0.9, 0.02)
  f.box(0, terrace + 2.57, 0, 0.72, 0.08, 0.72, 0.02)
  for (let k = 0; k < 4; k++)
    f.at(0, terrace, 0, k * 90, () => {
      f.use('glaze', 0x37423f)
      f.box(0, 1.0, 0.402, 0.36, 0.86, 0.012)
      f.use('metal', 0x5d5a48)
      f.tube(
        [
          [0, 1.24, 0.4],
          [0, 1.27, 0.5],
          [0, 1.24, 0.57],
          [0, 1.2, 0.585],
        ],
        0.017,
        8,
      )
    })
  f.use('stone', 0xe2dac9)
  const y = terrace + 2.65
  f.lathe(
    0,
    0,
    [
      [y, 0],
      [y, 0.24],
      [y + 0.05, 0.24],
      [y + 0.09, 0.13],
      [y + 0.17, 0.11],
      [y + 0.24, 0.17],
      [y + 0.34, 0.34],
      [y + 0.5, 0.43],
      [y + 0.66, 0.42],
      [y + 0.74, 0.37],
      [y + 0.8, 0.44],
      [y + 0.85, 0.44],
      [y + 0.85, 0.36],
      [y + 0.76, 0.33],
      [y + 0.76, 0],
    ],
    40,
    0.02,
    10,
  )
  for (const s of [-1, 1])
    f.tube(
      [
        [s * 0.42, y + 0.5, 0],
        [s * 0.56, y + 0.56, 0],
        [s * 0.58, y + 0.7, 0],
        [s * 0.46, y + 0.79, 0],
      ],
      0.03,
      8,
    )
}

// The wall towards the terrace: a sunk field with a round-headed tablet. What
// is carved on it cannot be read well enough to copy, so only its worn ground is here.
function tablet(f: Form) {
  f.at(-13.15, terrace, -5.75, 0, () => {
    f.use('limewash', 0x8d7454)
    const [w, h] = [3.8, 2.82]
    const y = 0.24
    f.slab(
      [
        [-w / 2 - 0.1, y],
        [w / 2 + 0.1, y],
        [w / 2 + 0.1, y + h + 0.1],
        [-w / 2 - 0.1, y + h + 0.1],
      ],
      0,
      0.035,
      [
        [
          [-w / 2 + 0.16, y],
          [w / 2 - 0.16, y],
          [w / 2 - 0.16, y + h - 0.16],
          [-w / 2 + 0.16, y + h - 0.16],
        ],
      ],
    )
    f.use('limewash', 0xd6bd92)
    f.box(0, y, 0.004, w - 0.3, h - 0.14, 0.008)
    const arch = (r: number, foot: number) => {
      const top = 1.78
      return [
        [r, foot],
        ...Array.from({ length: 21 }, (_, i) => {
          const a = (Math.PI * i) / 20
          return [r * Math.cos(a), top + 0.36 * (r / 0.98) * Math.sin(a)]
        }),
        [-r, foot],
      ]
    }
    f.use('stone', 0xe6decf)
    f.slab(arch(0.98, y), 0.008, 0.16, [arch(0.76, y + 0.12)])
    f.paint(0xd8cebb)
    f.slab(arch(0.78, y + 0.1), 0.01, 0.04)
    // Trough at the foot, planted.
    f.use('stone', stone)
    for (const [x, z, a, b] of [
      [0, 0.42, 4.3, 0.12],
      [-2.09, 0.2, 0.12, 0.34],
      [2.09, 0.2, 0.12, 0.34],
    ])
      f.box(x, 0, z, a, 0.26, b, 0.015)
    f.use('roughcast', 0x4a3f30)
    f.box(0, 0, 0.2, 4.1, 0.2, 0.34)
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

export function alpesPavilion(f = new Form(101)) {
  const [hall, stair, salon, wing] = alpes.rooms
  const main = 4.12
  // The hall and the room behind it, under one roof.
  face(f, [hall[0], hall[3]], [hall[2], hall[3]], main)
  face(f, [hall[2], hall[3]], [hall[2], -16.9], main, [
    { x: 1.75, w: 2.5, h: 2.65, kind: 'door' },
    { x: 5.4, w: 2.9, h: 2.65, kind: 'door' },
    { x: 9.0, w: 2.7, h: 2.65, kind: 'door' },
  ])
  face(f, [hall[2], hall[1]], [hall[0], hall[1]], main)
  face(f, [hall[0], hall[1]], [hall[0], hall[3]], main, [
    { x: 3, y: 0.95, w: 1.1, h: 1.6, kind: 'shut' },
  ])
  hipRoof(f, hall, main + 0.12)
  // Open walk along the hall, on pairs of pillars.
  for (const [x, z, two] of [
    [-7.3, -16.2, 1],
    [-7.3, -13.45, 1],
    [-7.3, -9.95, 1],
    [-7.3, -5.95, 0],
  ])
    for (const s of two ? [-1, 1] : [0]) {
      f.use('limewash', lime, f.vary(0.03))
      f.lathe(
        x,
        z + s * 0.2,
        [
          [0, 0.2],
          [0.12, 0.2],
          [0.14, 0.165],
          [2.42, 0.15],
          [2.46, 0.19],
          [2.56, 0.19],
          [2.56, 0],
        ],
        20,
      )
    }
  f.use('wood', beam)
  f.box(-7.3, 2.56, -11.05, 0.26, 0.24, 10.9, 0.012)
  for (let z = -16.3; z < -5.7; z += 0.55) f.bar([-6.75, 2.83, z], [-10.05, 3.82, z], 0.08, 0.12)
  f.at(-6.62, 2.97, -11.1, -90, () =>
    tileRoof(f, { from: -5.55, to: 5.55, run: 3.42, rise: 1.02, soffit: beam, thick: 0.05 }),
  )
  f.use('stone', 0xc9bca6)
  f.box(-8.6, 0, -11.2, 2.9, 0.06, 11, 0.01)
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
    [-7.45, -16.7],
    [-3.6, -20.25],
  ]
  face(f, corner[1], corner[2], 3.75)
  face(f, corner[2], corner[3], 3.75, [{ x: 2.6, w: 3, h: 2.6, kind: 'door' }])
  f.use('zinc', 0x9a9a92)
  f.quad(...(corner.map(([x, z]): XYZ => [x, 3.42, z]) as [XYZ, XYZ, XYZ, XYZ]))
  f.use('stone', stone)
  f.at(corner[2][0], 3.75, corner[2][1], Math.atan2(-3.55, 3.85) / rad, () =>
    f.box(2.62, 0, -0.14, 5.4, 0.08, 0.4, 0.012),
  )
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
  tables(f)
  // An oil jar of Biot, and agaves along the avenue.
  f.use('tile', 0x6d4a35, 0.7)
  f.lathe(
    jar.x,
    jar.z,
    [
      [terrace - 0.05, 0.2],
      [terrace + 0.1, 0.27],
      [terrace + 0.45, 0.47],
      [terrace + 0.8, 0.53],
      [terrace + 1.05, 0.46],
      [terrace + 1.22, 0.31],
      [terrace + 1.27, 0.33],
      [terrace + 1.33, 0.35],
      [terrace + 1.33, 0.27],
      [terrace + 1.2, 0.25],
      [terrace + 1.2, 0],
    ],
    36,
  )
  for (const [i, [x, z]] of alpes.agaves.entries()) agave(f, x, 0.03, z, 0.85 + 0.12 * i, 24)
  return f
}

const dice = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
export function alpesGarden() {
  const r = dice(101)
  // Creepers climb every pair of pillars out of a small bed.
  for (const [i, [x, z, way]] of pillarPairs.entries()) {
    for (const s of [-1, 1])
      for (const t of [0, 90, 180, 270])
        group(
          x + s * 0.24 * Math.cos(way * rad),
          0,
          z + s * 0.24 * Math.sin(way * rad),
          t + 20 * r(),
          () => climber(0, terrace, 0.13, 0.5, 1.75 + 0.55 * r(), 0.95),
        )
    const [c, q] = [0.42 * Math.cos(way * rad), 0.42 * Math.sin(way * rad)]
    thicket('foliage', [x - c, z - q], [x + c, z + q], 7, { y: terrace, size: 0.44, depth: 0.55 })
    if (i % 2)
      thicket('ivyGreen', [x - c, z - q], [x + c, z + q], 5, { y: terrace, size: 0.5, depth: 0.6 })
  }
  // The urn overflows.
  const up: Seedling[] = [],
    over: Seedling[] = []
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      d = 0.3 * Math.sqrt(i / 16)
    up.push({
      x: d * Math.sin(a),
      y: terrace + 3.42,
      z: d * Math.cos(a),
      size: 0.95 + 0.4 * r(),
      height: 0.8 + 0.5 * r(),
      turn: 6.3 * r(),
      colour: 0xe9d9d2,
    })
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283 + 0.4 * r()
    over.push({
      x: 0.36 * Math.sin(a),
      y: terrace + 3.46,
      z: 0.36 * Math.cos(a),
      size: 0.55 + 0.5 * r(),
      turn: a,
    })
  }
  grow('pelargonium', up)
  grow('ivy', over)
  // Pots at the foot of the pier, flowers under the relief.
  for (const [x, z] of [
    [-0.85, 0.85],
    [0.85, 0.85],
    [0.85, -0.85],
    [-0.85, -0.85],
  ] as P[])
    thicket('foliage', [x - 0.1, z], [x + 0.1, z], 3, { y: terrace + 0.24, size: 0.62, depth: 0.2 })
  thicket('pelargonium', [-15.1, -5.55], [-11.2, -5.55], 15, {
    y: terrace + 0.2,
    size: 0.62,
    depth: 0.12,
    colours: [0xc8402c, 0xd98d92, 0xe8dcd2],
  })
  thicket('foliage', [-15.1, -5.5], [-11.2, -5.5], 9, { y: terrace + 0.18, size: 0.5, depth: 0.16 })
  // Oleanders beside the house and in the corners of the terrace, on the plan.
  thicket('laurel', [-16.85, -22], [-16.95, -5.9], 24, { size: 1.5, depth: 0.5, uneven: 0.4 })
  thicket('laurel', [-17.1, -4.6], [-17.2, -3], 4, { size: 1.6, depth: 0.5 })
  thicket('foliage', [-17.1, 0.5], [-17.2, 4.5], 9, { size: 0.9, depth: 0.5 })
  thicket('laurel', [-1.9, -8.6], [2.3, -8.5], 9, { size: 0.8, depth: 1.1, uneven: 0.4 })
  thicket('foliage', [5.1, -15.7], [7.2, -15.4], 8, { size: 0.7, depth: 0.8 })
}
