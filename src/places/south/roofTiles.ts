// Plain-tile roofing laid one tile at a time. A face lies between two edge
// polylines given from eave to ridge, so flared slopes and hips share one rule.
import * as T from 'three'
import { dice, sheet, fuse, painted, type V3 } from '../../kit/southKit.ts'

export type Edge = V3[]
type Tone = (q: V3, row: number, column: number, roll: number) => number

function along(edge: Edge, t: number): V3 {
  const f = Math.min(t, 0.99999) * (edge.length - 1),
    i = Math.floor(f),
    a = edge[i],
    b = edge[i + 1]
  return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * (f - i)) as V3
}
const mix = (a: V3, b: V3, t: number) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t) as V3
const gap = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

// Outline of one tile, across and down in tile units, with its shade.
const outline = [
  [0, 1.5, 0.2],
  [1, 1.5, 0.2],
  [1, 0.34, 0.97],
  [0.8, 0.09, 1],
  [0.5, 0, 1.02],
  [0.2, 0.09, 1],
  [0, 0.34, 0.97],
]
export function tiledFace(
  left: Edge,
  right: Edge,
  tone: Tone,
  seed: number,
  row = 0.12,
  wide = 0.165,
  hidden?: (q: V3) => boolean,
  // Moves every point of the finished slope, for an eave that sags over a bay.
  bend: (q: V3) => V3 = (q) => q,
  strips = 1,
) {
  // Outward is right of the walk from left to right, seen from outside.
  const roll = dice(seed)
  const steps = 60
  const run = [0]
  for (let i = 1; i <= steps; i++)
    run.push(
      run[i - 1] +
        gap(
          mix(along(left, (i - 1) / steps), along(right, (i - 1) / steps), 0.5),
          mix(along(left, i / steps), along(right, i / steps), 0.5),
        ),
    )
  const length = run[steps]
  const at = (d: number) => {
    let i = 1
    while (i < steps && run[i] < d) i++
    return Math.min(1, (i - 1 + (d - run[i - 1]) / (run[i] - run[i - 1])) / steps)
  }
  const p: number[] = [],
    n: number[] = [],
    c: number[] = [],
    index: number[] = []
  const color = new T.Color(),
    all = new T.Color(0)
  let tiles = 0
  const u = new T.Vector3(),
    v = new T.Vector3(),
    normal = new T.Vector3()
  const rows = Math.max(1, Math.round(length / row))
  for (let j = 0; j < rows; j++) {
    const lo = at((j / rows) * length),
      hi = at(Math.min(1, (j + 1) / rows) * length)
    const a = along(left, lo),
      b = along(right, lo),
      A = along(left, hi),
      B = along(right, hi)
    const span = gap(a, b)
    // Under the next course. Where a slope is bent it curves away from the straight line of a tile,
    // whose hidden top would stand out through the tiles above.
    const top = strips > 1 ? at(Math.min(1, (j + 1.5) / rows) * length) : 0,
      [aa, bb] = [along(left, top), along(right, top)]
    if (span < 0.03) continue
    const count = Math.max(1, Math.round(span / wide)),
      shift = j % 2 ? 0.5 : 0
    for (let i = shift ? -1 : 0; i < count; i++) {
      const middle = Math.min(1, Math.max(0, (i + 0.5 + shift) / count))
      const m0 = mix(a, b, middle)
      const [q0, q1] = [bend(m0), bend(mix(A, B, middle))]
      const [l0, r0] = [-0.5, 0.5].map((k) => bend(mix(a, b, middle + k / count)))
      u.set(r0[0] - l0[0], r0[1] - l0[1], r0[2] - l0[2]).normalize()
      v.set(q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2])
      normal.crossVectors(u, v).normalize()
      if (!normal.lengthSq()) continue
      const r = roll()
      if (hidden?.(m0)) continue
      color.setHex(tone(m0, j, i, r))
      all.add(color)
      tiles++
      const tilt = (roll() - 0.5) * 0.09,
        sway = (roll() - 0.5) * 0.07,
        drop = (roll() - 0.5) * 0.1,
        light = 0.95 + 0.09 * roll()
      const first = p.length / 3
      for (const [x, y, shade] of outline) {
        const s = Math.min(1, Math.max(0, (i + shift + 0.02 + 0.96 * x) / count))
        const e = bend(mix(a, b, s)),
          f = bend(mix(A, B, s)),
          h = y + (y < 1 ? drop : 0),
          lift = 0.03 - 0.02 * y
        const high = top && y > 1 ? bend(mix(aa, bb, s)) : undefined
        for (let k = 0; k < 3; k++)
          p.push(
            (high ? high[k] : e[k] + (f[k] - e[k]) * h) +
              normal.getComponent(k) * (high ? -0.012 : lift),
          )
        for (let k = 0; k < 3; k++)
          n.push(normal.getComponent(k) + u.getComponent(k) * tilt + (v.getComponent(k) / row) * sway)
        for (const q of [color.r, color.g, color.b])
          c.push(Math.min(255, Math.round(q * shade * light * 255)))
        c.push(255)
      }
      for (const [q, r2, s] of [
        [0, 6, 2],
        [0, 2, 1],
        [6, 5, 2],
        [5, 3, 2],
        [5, 4, 3],
      ])
        index.push(first + q, first + r2, first + s)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
  g.setAttribute('color', new T.BufferAttribute(Uint8Array.from(c), 4, true))
  g.setIndex(index)
  painted(g)
  // Battens under the tiles close the joints and the soffit. They have the colour of the tiles in the shade
  // of a joint. From the air, and until all tiles have come, they are what one sees of the roof.
  // Any paler, and the courses of A45500, dark joint under pale tile, drown in it.
  const bed = all.multiplyScalar(0.42 / Math.max(1, tiles)).getHex()
  const deck = sheet(
    strips,
    left.length - 1,
    (s, t) => {
      const q = mix(along(left, t), along(right, t), s)
      return bend(q)
    },
    bed,
  )
  const under = sheet(
    strips,
    left.length - 1,
    (s, t) => {
      const q = [...bend(mix(along(left, t), along(right, t), s))] as V3
      q[1] -= 0.05
      return q
    },
    0x8b9396,
    true,
  )
  return fuse(g, deck, under)
}
