import { Vector3 } from 'three'
import { Mold } from '../../geometry/mold.ts'
import { fineRough } from '../../renderer/quality.ts'

// Flat faces and turned frames on top of the smooth Mold. Vertices are shared
// only inside one strip, so an edge between two strips stays sharp.
export class Shape extends Mold {
  // Draw only the floors of slots and grooves, which lie in shade that the traced light is
  // too coarse for: a few centimetres deep, and dark lines in A46137S.
  private floors: boolean
  constructor(floors = false) {
    super()
    this.floors = floors
  }
  // Rows of slots and reeds a few centimetres wide. Where a shape may be far off they go one
  // by one, and the row is in pieces.
  geometry() {
    const g = super.geometry()
    g.userData.rough = fineRough
    return g
  }
  private floor = false
  private frame = { x: 0, y: 0, z: 0, c: 1, s: 0 }
  // Stand at a point, facing `turn` degrees clockwise from +z, seen from above.
  at(x: number, y: number, z: number, turn: number, fn: () => void) {
    const f = this.frame
    const a = (-turn * Math.PI) / 180
    this.frame = {
      x: f.x + f.c * x + f.s * z,
      y: f.y + y,
      z: f.z - f.s * x + f.c * z,
      c: f.c * Math.cos(a) - f.s * Math.sin(a),
      s: f.s * Math.cos(a) + f.c * Math.sin(a),
    }
    fn()
    this.frame = f
  }
  vertex(q: Vector3) {
    const { x, y, z, c, s } = this.frame
    this.p.push(x + c * q.x + s * q.z, y + q.y, z - s * q.x + c * q.z)
    return this.p.length / 3 - 1
  }
  // Corners run anticlockwise when seen from outside.
  quad(a: number[], b: number[], c: number[], d: number[]) {
    if (this.floors && !this.floor) return
    const [i, j, k, l] = [a, b, c, d].map((v) => this.vertex(new Vector3(...v)))
    this.indices.push(i, j, k, i, k, l)
  }
  tri(a: number[], b: number[], c: number[]) {
    if (this.floors) return
    this.indices.push(...[a, b, c].map((v) => this.vertex(new Vector3(...v))))
  }
  // A smooth sheet between rows of points. Rows climb, points run to the right.
  sheet(rows: number[][][]) {
    if (this.floors) return
    const n = rows[0].length
    const start = this.p.length / 3
    for (const row of rows) for (const v of row) this.vertex(new Vector3(...v))
    for (let j = 1; j < rows.length; j++)
      for (let i = 1; i < n; i++) {
        const d = start + j * n + i,
          c = d - 1,
          b = d - n,
          a = b - 1
        this.indices.push(a, b, d, a, d, c)
      }
  }
  // Box on its base, without a bottom.
  block(x: number, y: number, z: number, w: number, h: number, d: number) {
    this.prism(
      [
        [x - w / 2, z + d / 2],
        [x + w / 2, z + d / 2],
        [x + w / 2, z - d / 2],
        [x - w / 2, z - d / 2],
      ],
      y,
      y + h,
    )
  }
  // Plan points [x, z] run anticlockwise seen from above. `grow` widens the top.
  prism(plan: number[][], y0: number, y1: number, under = false, grow = 1) {
    const top = plan.map(([x, z]) => [x * grow, z * grow])
    plan.forEach(([x, z], i) => {
      const [X, Z] = plan[(i + 1) % plan.length],
        [tx, tz] = top[i],
        [TX, TZ] = top[(i + 1) % plan.length]
      this.quad([x, y0, z], [X, y0, Z], [TX, y1, TZ], [tx, y1, tz])
    })
    for (let i = 2; i < plan.length; i++) {
      const [a, b, c] = [top[0], top[i - 1], top[i]]
      this.tri([a[0], y1, a[1]], [b[0], y1, b[1]], [c[0], y1, c[1]])
      if (!under) continue
      const [d, e, f] = [plan[0], plan[i - 1], plan[i]]
      this.tri([d[0], y0, d[1]], [f[0], y0, f[1]], [e[0], y0, e[1]])
    }
  }
  // One face at the bottom of a slot or groove, just clear of what lies behind it.
  sunk(x0: number, x1: number, y0: number, y1: number, z: number) {
    if (!this.floors) return
    this.deep([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z])
  }
  // The same for a face that leans.
  deep(a: number[], b: number[], c: number[], d: number[]) {
    if (!this.floors) return
    this.floor = true
    this.quad(a, b, c, d)
    this.floor = false
  }
  // Upright half-round reeds side by side, facing +z, from x0 to x1.
  reeds(x0: number, x1: number, y0: number, y1: number, n: number, depth: number, gap = 0.18) {
    const w = (x1 - x0) / n
    for (let i = 0; i < n; i++) {
      const a = x0 + w * (i + gap / 2),
        r = (w * (1 - gap)) / 2
      if (i) this.sunk(a - w * gap, a, y0, y1, 0.004)
      const row = (y: number) =>
        Array.from({ length: 6 }, (_, k) => {
          const t = Math.PI * (1 - k / 5)
          return [a + r + r * Math.cos(t), y, depth * Math.sin(t)]
        })
      this.sheet([row(y0), row(y1)])
      this.tri(row(y1)[0], row(y1)[1], row(y1)[4])
      this.tri(row(y1)[1], row(y1)[2], row(y1)[4])
      this.tri(row(y1)[2], row(y1)[3], row(y1)[4])
      this.tri(row(y1)[0], row(y1)[4], row(y1)[5])
    }
  }
  // A flat band facing +z, cut by a row of upright slots.
  slots(x0: number, x1: number, y0: number, y1: number, n: number, share = 0.34, depth = 0.035) {
    const w = (x1 - x0) / n,
      s = (w * share) / 2
    for (let i = 0; i < n; i++) {
      const a = x0 + i * w,
        b = a + w / 2 - s,
        c = a + w / 2 + s,
        d = a + w
      this.sunk(b, c, y0, y1, 0.004 - depth)
      this.quad([a, y0, 0], [b, y0, 0], [b, y1, 0], [a, y1, 0])
      this.quad([c, y0, 0], [d, y0, 0], [d, y1, 0], [c, y1, 0])
      this.quad([b, y0, 0], [b, y0, -depth], [b, y1, -depth], [b, y1, 0])
      this.quad([c, y0, -depth], [c, y0, 0], [c, y1, 0], [c, y1, -depth])
      this.quad([b, y0, -depth], [c, y0, -depth], [c, y1, -depth], [b, y1, -depth])
      this.quad([b, y0, 0], [c, y0, 0], [c, y0, -depth], [b, y0, -depth])
    }
  }
  // Flat bands side by side, facing +z. A thin fillet stands in the groove between two.
  pleats(x0: number, x1: number, y0: number, y1: number, n: number, depth = 0.04) {
    const w = (x1 - x0) / n
    const band = (a: number, b: number, z: number, round: number) => {
      const row = (y: number, side: number) =>
        side < 0
          ? [
              [a, y, 0],
              [a, y, z - round],
              [a + round * 0.3, y, z - round * 0.3],
              [a + round, y, z],
            ]
          : [
              [b - round, y, z],
              [b - round * 0.3, y, z - round * 0.3],
              [b, y, z - round],
              [b, y, 0],
            ]
      for (const side of [-1, 1]) this.sheet([row(y0, side), row(y1, side)])
      this.quad([a + round, y0, z], [b - round, y0, z], [b - round, y1, z], [a + round, y1, z])
      this.quad([a, y1, z - round], [b, y1, z - round], [b, y1, 0], [a, y1, 0])
    }
    for (let i = 0; i < n; i++) {
      const a = x0 + w * (i + 0.13),
        b = x0 + w * (i + 0.87)
      band(a, b, depth, 0.012)
      if (!i) continue
      const c = x0 + w * i
      band(c - w * 0.045, c + w * 0.045, depth * 0.6, 0.004)
      this.sunk(c - w * 0.13, c - w * 0.045, y0, y1, 0.004)
      this.sunk(c + w * 0.045, c + w * 0.13, y0, y1, 0.004)
    }
  }
  // A stack of little fountains between two flat fillets, read from print PH1985:0163 of the
  // Canadian Centre for Architecture. Out of each round stem opens a cup with two curling
  // leaves, and its rim carries the next stem.
  stack(x0: number, x1: number, y0: number, y1: number, n: number, depth: number) {
    const f = (x1 - x0) * 0.2,
      mid = (x0 + x1) / 2,
      r = (x1 - x0) / 2 - f,
      h = (y1 - y0) / n
    for (const [a, b] of [
      [x0, x0 + f],
      [x1 - f, x1],
    ]) {
      this.quad([a, y0, 0], [a, y0, depth], [a, y1, depth], [a, y1, 0])
      this.quad([a, y0, depth], [b, y0, depth], [b, y1, depth], [a, y1, depth])
      this.quad([b, y0, depth], [b, y0, 0], [b, y1, 0], [b, y1, depth])
    }
    this.sunk(mid - r, mid + r, y0, y1, 0.003)
    const round = (y: number, half: number, out: number, dip = 0) =>
      Array.from({ length: 9 }, (_, k) => {
        const t = Math.PI * (1 - k / 8)
        return [mid + half * Math.cos(t), y - dip * Math.sin(t), out * Math.sin(t)]
      })
    for (let i = 0; i < n; i++) {
      const y = y0 + i * h
      // The stem, its top cut away behind the cup.
      this.sheet([
        round(y, r * 0.84, depth * 0.86),
        round(y + h * 0.36, r * 0.84, depth * 0.86),
        round(y + h * 0.5, r * 0.6, depth * 0.55),
      ])
      this.sheet([
        round(y + h * 0.26, r * 0.04, depth * 0.95, 0.004),
        round(y + h * 0.42, r * 0.2, depth * 1.05),
        round(y + h * 0.62, r * 0.4, depth),
        round(y + h * 0.84, r * 0.72, depth * 0.95),
        round(y + h * 0.985, r * 0.98, depth),
        round(y + h, r * 0.98, depth * 0.9),
      ])
      for (const s of [-1, 1]) {
        const leaf = [
          [0.12, 0.33, 0.045, 1.02],
          [0.4, 0.5, 0.05, 1.05],
          [0.7, 0.63, 0.04, 1.08],
          [0.96, 0.67, 0.012, 1.1],
        ].map(([u, v, thick, out]) => {
          const low = [mid + s * r * u, y + h * (v - thick), depth * out - 0.004]
          const high = [mid + s * r * u, y + h * (v + thick), depth * out]
          return s > 0 ? [high, low] : [low, high]
        })
        this.sheet(leaf)
      }
      // Shade inside the rim.
      this.sunk(mid - r, mid + r, y + h * 0.985, y + h * 1.012, depth * 0.55)
    }
  }
  // Sweep an outline [side, z] along a path [x, y] in the plane of the wall.
  // `keep` picks sides of the section by the depths of their two edges.
  sweep(
    path: number[][],
    section: number[][],
    closeEnds = true,
    keep?: (z0: number, z1: number) => boolean,
  ) {
    const rows = path.map(([x, y], i) => {
      const [a, b] = path[Math.max(i - 1, 0)],
        [c, d] = path[Math.min(i + 1, path.length - 1)]
      const l = Math.hypot(c - a, d - b)
      return section.map(([u, z]) => [x - (u * (d - b)) / l, y + (u * (c - a)) / l, z])
    })
    // One strip for each side of the section keeps its arrises.
    section.forEach((_, k) => {
      const m = (k + 1) % section.length
      if (keep && !keep(section[k][1], section[m][1])) return
      this.sheet(rows.map((row) => [row[k], row[m]]))
    })
    if (!closeEnds) return
    for (let i = 2; i < section.length; i++) {
      this.tri(rows[0][0], rows[0][i], rows[0][i - 1])
      const end = rows[rows.length - 1]
      this.tri(end[0], end[i - 1], end[i])
    }
  }
}
// Cut corners join a face of half width `north` at z to one of half width
// `east` at x.
export const octagon = (x: number, z: number, north: number, east: number) => [
  [-north, z],
  [north, z],
  [x, east],
  [x, -east],
  [north, -z],
  [-north, -z],
  [-x, -east],
  [-x, east],
]
