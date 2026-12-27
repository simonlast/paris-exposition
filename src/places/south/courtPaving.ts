import * as T from 'three'
import { both } from '../../kit/kit.ts'
import { dice, fuse, painted, slab, turned } from '../../kit/southKit.ts'
import { yard } from './courtSites.ts'
// The floor of the planted court, read off A47125S and A47172 laid flat: square stones
// round the pool, mitred at the corners of the octagon, and brown brick in the four ways
// to the gates. The kerbs lie level with it.
type P2 = [x: number, z: number]
type Line = [x: number, z: number, c: number] // Keeps x * a + z * b <= c.
const oct = Math.PI / 8,
  high = 0.02,
  joint = 0.011
const inside = (poly: P2[], cuts: Line[]) =>
  cuts.reduce<P2[]>(
    (p, [a, b, c]) =>
      p.flatMap((q, i) => {
        const r = p[(i + 1) % p.length],
          u = a * q[0] + b * q[1] - c,
          v = a * r[0] + b * r[1] - c,
          t = u / (u - v)
        const kept: P2[] = u <= 0 ? [q] : []
        return u * v < 0 ? [...kept, [q[0] + t * (r[0] - q[0]), q[1] + t * (r[1] - q[1])] as P2] : kept
      }),
    poly,
  )
const oblong = (x: number, z: number, w: number, d: number): P2[] => [
  [x - w / 2, z - d / 2],
  [x + w / 2, z - d / 2],
  [x + w / 2, z + d / 2],
  [x - w / 2, z + d / 2],
]
class Laid {
  private at: number[] = []
  private out: number[] = []
  private ink: number[] = []
  private roll = dice(471)
  // One stone: its top a trifle uneven, its sides down into the joint.
  lay(poly: P2[], tones: number[]) {
    if (poly.length < 3) return
    let area = 0
    for (let i = 0; i < poly.length; i++) {
      const [ax, az] = poly[i],
        [bx, bz] = poly[(i + 1) % poly.length]
      area += (az * bx - ax * bz) / 2
    }
    if (Math.abs(area) < 1e-4) return
    const p = area < 0 ? [...poly].reverse() : poly
    const y = high - 0.0025 * this.roll(),
      ink = new T.Color(tones[Math.floor(this.roll() * tones.length)]).multiplyScalar(
        0.93 + 0.14 * this.roll(),
      )
    const put = (q: number[], n: number[], k = 1) => {
      this.at.push(...q)
      this.out.push(...n)
      this.ink.push(ink.r * k, ink.g * k, ink.b * k)
    }
    for (let i = 1; i + 1 < p.length; i++)
      for (const [x, z] of [p[0], p[i], p[i + 1]]) put([x, y, z], [0, 1, 0])
    for (let i = 0; i < p.length; i++) {
      const a = p[i],
        b = p[(i + 1) % p.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const n = [(a[1] - b[1]) / l, 0, (b[0] - a[0]) / l],
        low = high - 0.006
      const corner = [
        [a[0], y, a[1]],
        [a[0], low, a[1]],
        [b[0], low, b[1]],
        [b[0], y, b[1]],
      ]
      for (const k of [0, 1, 2, 0, 2, 3]) put(corner[k], n, k === 1 || k === 2 ? 0.8 : 1)
    }
  }
  done() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.at, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.out, 3))
    // `painted` adds what the other parts carry. The stones keep their own tones.
    const all = painted(g, 0xffffff)
    const colour = all.getAttribute('color')
    for (let i = 0; i < colour.count; i++)
      colour.setXYZ(i, this.ink[3 * i], this.ink[3 * i + 1], this.ink[3 * i + 2])
    return all
  }
}
const stone = [0xa79d95, 0xa2988f, 0x9d938a, 0xa99e93, 0x9f968c],
  brick = [0x9d9188, 0x958b83, 0xa1938f, 0x92857b, 0x9b928a],
  mortar = 0xc0bab1,
  pale = 0xe2ded7
export function courtPaving() {
  const roll = dice(83)
  const laid = new Laid()
  const inner = 3.6,
    outer = 4.65,
    rows = 4,
    deep = (outer - inner) / rows
  const slope = Math.tan(oct)
  for (let side = 0; side < 8; side++) {
    const a = (side * Math.PI) / 4,
      c = Math.cos(a),
      s = Math.sin(a)
    const turn = (p: P2[]) => p.map(([x, z]) => [c * x - s * z, s * x + c * z] as P2)
    // The mitres are drawn in the plate as pale lines, wider than a joint.
    const mitre: Line[] = both.map((q) => [q, -slope, -0.008])
    // Slabs of the pale crossing lie on the diagonals.
    const cross = side % 2 ? 0.603 : 0
    for (let j = 0; j < rows; j++) {
      const z = inner + (j + 0.5) * deep
      let x = -2.1 + 0.24 * roll()
      while (x < 2.1) {
        const w = 0.22 + 0.07 * roll()
        const tile = oblong(x + w / 2, z, w - joint, deep - joint)
        for (const q of cross ? both : [0])
          laid.lay(turn(inside(tile, q ? [...mitre, [-q, 0, -cross]] : mitre)), stone)
        x += w
      }
    }
  }
  // Each way: a course of bricks on end between two flat ones, then a border of bricks
  // across it on both sides of a field laid in herringbone. A47125S shows the first
  // metre and a half. Beyond, the same goes on to the gate.
  const half = 0.65,
    end = yard.hedge - 0.32,
    course = 0.072,
    length = 0.225,
    flat = 0.065
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2,
      c = Math.round(Math.cos(a)),
      s = Math.round(Math.sin(a))
    const lay = (p: P2[]) =>
      laid.lay(
        p.map(([x, z]) => [c * x - s * z, s * x + c * z] as P2),
        brick,
      )
    const across = (z: number) => {
      for (let x = -half + roll() * 0.1 - 0.1; x < half; x += length)
        lay(
          inside(oblong(x + length / 2, z, length - joint, flat - joint), [
            [1, 0, half],
            [-1, 0, half],
          ]),
        )
    }
    const onEnd = (z: number) => {
      const n = Math.round((2 * half) / course),
        w = (2 * half) / n
      for (let i = 0; i < n; i++) lay(oblong(-half + (i + 0.5) * w, z, w - joint, length - joint))
    }
    across(outer + flat / 2)
    onEnd(outer + flat + length / 2)
    across(outer + 1.5 * flat + length)
    onEnd(end - flat - length / 2)
    across(end - 1.5 * flat - length)
    across(end - flat / 2)
    const from = outer + 2 * flat + length,
      to = end - 2 * flat - length
    const n = Math.round((to - from) / course),
      d = (to - from) / n
    for (const q of both) {
      for (let i = 0; i < n; i++)
        lay(oblong(q * (half - length / 2), from + (i + 0.5) * d, length - joint, d - joint))
      const m = Math.round((to - from) / length),
        l = (to - from) / m
      for (let i = 0; i < m; i++)
        lay(oblong(q * (half - length - flat / 2), from + (i + 0.5) * l, flat - joint, l - joint))
    }
    const reach = half - length - flat
    const field: Line[] = [
      [1, 0, reach],
      [-1, 0, reach],
      [0, 1, to],
      [0, -1, -from],
    ]
    const w = length / 2,
      r = Math.SQRT1_2,
      middle = (from + to) / 2
    for (let j = -24; j < 24; j++)
      for (let k = -12; k < 12; k++)
        for (const [u, v, long, wide] of [
          [j + 4 * k + 1, j + 0.5, 2, 1],
          [j + 4 * k + 3.5, j + 1, 1, 2],
        ]) {
          if (Math.hypot(u, v) * w > 2.4) continue
          const p = oblong(u * w, v * w, long * w - joint, wide * w - joint)
          lay(
            inside(
              p.map(([x, z]) => [r * (x - z), middle + r * (x + z)] as P2),
              field,
            ),
          )
        }
  }
  // A bed of mortar, up to a hair below the stones.
  const bed = high - 0.005
  const parts: T.BufferGeometry[] = [
    laid.done(),
    turned(
      [
        [outer / Math.cos(oct), bed],
        [inner / Math.cos(oct), bed],
      ],
      8,
      mortar,
      oct,
    ),
  ]
  for (let i = 0; i < 4; i++) {
    parts.push(
      slab(0, 0, (outer + end) / 2, 2 * half, bed, end - outer, mortar).rotateY((i * Math.PI) / 2),
      // Four pale slabs join the band round the pool to the heads of the channels.
      slab(0, 0, 4.23, 1.2, 0.024, 1.26, pale).rotateY(((2 * i + 1) * Math.PI) / 4),
    )
  }
  parts.push(
    turned(
      [
        [inner / Math.cos(oct), 0.024],
        [(3.1 * yard.pool) / Math.cos(oct), 0.024],
      ],
      8,
      pale,
      oct,
    ),
    turned(
      [
        [inner / Math.cos(oct), 0],
        [inner / Math.cos(oct), 0.024],
      ],
      8,
      pale,
      oct,
    ),
  )
  // Two gratings show, one in the way to the south gate and one in that to the north.
  for (const q of both) {
    const z = q * (inner + 0.13),
      iron = 0x4a4742
    parts.push(
      painted(new T.CylinderGeometry(0.085, 0.085, 0.022, 20).translate(0, 0.0125, z), 0x24221f),
      painted(new T.TorusGeometry(0.083, 0.008, 6, 24).rotateX(Math.PI / 2).translate(0, 0.02, z), iron),
    )
    for (let i = -2; i <= 2; i++)
      parts.push(slab(i * 0.03, 0.02, z, 0.011, 0.006, 2 * Math.sqrt(0.0064 - (i * 0.03) ** 2), iron))
  }
  return fuse(...parts)
}
