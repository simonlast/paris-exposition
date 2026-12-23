import * as T from 'three'

// Letters made of narrow painted strips set on edge and held off the board.
// The plates of the Boutique Simultané show a face of about 13 mm and returns
// of about 65 mm. A letter reads as a fine line in front of its own shadow.
// Skeletons run along the middle of the strip in a unit box, foot to cap.
type Stroke = [number, number][]
const tau = Math.PI * 2

function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number): Stroke {
  const n = Math.max(4, Math.ceil(Math.abs(to - from) * 32))
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = tau * (from + ((to - from) * i) / n)
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]
  })
}
function curve(points: Stroke, steps = 4): Stroke {
  const line = new T.SplineCurve(points.map(([x, y]) => new T.Vector2(x, y)))
  return line.getPoints((points.length - 1) * steps).map((p) => [p.x, p.y])
}
const bowl = (foot: number, top = 1): Stroke => {
  const r = (top - foot) / 2
  return [[0, top], ...arc(0.42, foot + r, 0.58, r, 0.25, -0.25), [0, foot]]
}
const ring: Stroke = [...arc(0.5, 0.69, 0.5, 0.31, 0, 0.5), ...arc(0.5, 0.31, 0.5, 0.31, 0.5, 1)]
const stem: Stroke = [
  [0, 0],
  [0, 1],
]
export const skeletons: Record<string, Stroke[]> = {
  A: [
    [
      [0, 0],
      [0.5, 1],
      [1, 0],
    ],
    [
      [0.115, 0.23],
      [0.885, 0.23],
    ],
  ],
  B: [stem, bowl(0.53), bowl(0, 0.53)],
  D: [stem, [[0, 1], ...arc(0.3, 0.5, 0.7, 0.5, 0.25, -0.25), [0, 0]]],
  E: [
    [
      [1, 1],
      [0, 1],
      [0, 0],
      [1, 0],
    ],
    [
      [0, 0.5],
      [0.96, 0.5],
    ],
  ],
  F: [
    [
      [1, 1],
      [0, 1],
      [0, 0],
    ],
    [
      [0, 0.48],
      [1, 0.48],
    ],
  ],
  G: [
    curve([
      [0.93, 0.8],
      [0.78, 0.94],
      [0.52, 1],
      [0.22, 0.92],
      [0.05, 0.74],
      [0, 0.5],
      [0.05, 0.27],
      [0.23, 0.07],
      [0.52, 0],
      [0.8, 0.08],
      [0.96, 0.25],
      [1, 0.4],
    ]),
    [
      [1.03, 0.4],
      [0.8, 0.43],
    ],
  ],
  H: [
    stem,
    [
      [1, 0],
      [1, 1],
    ],
    [
      [0, 0.5],
      [1, 0.5],
    ],
  ],
  I: [stem],
  L: [
    [
      [0, 1],
      [0, 0],
      [1, 0],
    ],
  ],
  M: [
    [
      [0, 0],
      [0, 1],
      [0.5, 0.28],
      [1, 1],
      [1, 0],
    ],
  ],
  N: [
    [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ],
  ],
  O: [ring],
  Q: [
    ring,
    curve([
      [0.3, 0.18],
      [0.6, 0.16],
      [0.85, 0.07],
      [1.07, -0.02],
    ]),
  ],
  R: [
    stem,
    bowl(0.42),
    [
      [0.45, 0.42],
      [1, 0],
    ],
  ],
  S: [
    curve([
      [0.98, 0.8],
      [0.82, 0.95],
      [0.52, 1],
      [0.2, 0.93],
      [0.05, 0.77],
      [0.14, 0.62],
      [0.42, 0.5],
      [0.72, 0.4],
      [0.94, 0.26],
      [0.93, 0.12],
      [0.74, 0.02],
      [0.46, 0],
      [0.16, 0.07],
      [0, 0.27],
    ]),
  ],
  T: [
    [
      [0.5, 1],
      [0.5, 0],
    ],
    [
      [0, 1],
      [1, 1],
    ],
  ],
  U: [[[0, 1], ...arc(0.5, 0.33, 0.5, 0.33, 0.5, 1), [1, 1]]],
  Y: [
    [
      [1, 1],
      [0.27, 0],
    ],
    [
      [0, 1],
      [0.5, 0.33],
    ],
  ],
}
// Straight ends of the ring meet without a doubled point.
ring.push(ring[0])

export type Placed = readonly [letter: string, left: number, right: number]
export type Line = { foot: number; cap: number; letters: readonly Placed[] }
export type Bar = readonly [left: number, right: number, y: number]

// Faces at z = depth, feet on the board at z = 0.
export function stripSign(
  name: string,
  lines: readonly Line[],
  bars: readonly Bar[] = [],
  depth = 0.065,
  gauge = 0.013,
) {
  const position: number[] = [],
    normal: number[] = [],
    index: number[] = []
  const g2 = gauge / 2
  function quad(p: number[][], n: number[][]) {
    const a = position.length / 3
    for (const v of p) position.push(...v)
    for (const v of n) normal.push(...v)
    index.push(a, a + 1, a + 2, a, a + 2, a + 3)
  }
  function strip(path: Stroke): void {
    const p = path
      .filter(([x, y], i) => !i || Math.hypot(x - path[i - 1][0], y - path[i - 1][1]) > 1e-5)
      .map(([x, y]) => new T.Vector2(x, y))
    // A strip cannot fold back on itself without losing its width, as in N, M and A.
    // There the maker began a new piece.
    for (let i = 1; i < p.length - 1; i++) {
      const a = p[i]
          .clone()
          .sub(p[i - 1])
          .normalize(),
        b = p[i + 1].clone().sub(p[i]).normalize()
      if (a.dot(b) < -0.45) {
        const piece = (q: T.Vector2[]) => strip(q.map(({ x, y }) => [x, y]))
        piece(p.slice(0, i + 1))
        return piece(p.slice(i))
      }
    }
    const last = p.length - 1,
      closed = p[0].distanceTo(p[last]) < 1e-5
    const side = p.slice(1).map((b, i) => new T.Vector2(p[i].y - b.y, b.x - p[i].x).normalize())
    // A mitre at each corner. Shallow turns belong to a curve and share a normal.
    const joint = p.map((_, i) => {
      const a = side[i - 1] ?? (closed ? side[last - 1] : side[0]),
        b = side[i] ?? (closed ? side[0] : side[last - 1])
      return {
        offset: a
          .clone()
          .add(b)
          .multiplyScalar(g2 / Math.max(0.55, 1 + a.dot(b))),
        smooth: a.dot(b) > 0.8 ? a.clone().add(b).normalize() : undefined,
      }
    })
    const front = [0, 0, 1]
    for (let i = 0; i < last; i++) {
      const [a, b] = [p[i], p[i + 1]],
        [u, v] = [joint[i], joint[i + 1]]
      const l0 = a.clone().add(u.offset),
        l1 = b.clone().add(v.offset),
        r0 = a.clone().sub(u.offset),
        r1 = b.clone().sub(v.offset)
      quad(
        [r0, r1, l1, l0].map((q) => [q.x, q.y, depth]),
        [front, front, front, front],
      )
      for (const [s, c, d] of [
        [1, l0, l1],
        [-1, r1, r0],
      ] as const) {
        const [m, n] = (s > 0 ? [u, v] : [v, u]).map((j) => {
          const q = j.smooth ?? side[i]
          return [q.x * s, q.y * s, 0]
        })
        quad(
          [
            [c.x, c.y, depth],
            [d.x, d.y, depth],
            [d.x, d.y, 0],
            [c.x, c.y, 0],
          ],
          [m, n, n, m],
        )
      }
    }
    if (closed) return
    for (const [i, s] of [
      [0, -1],
      [last, 1],
    ]) {
      const l = p[i].clone().addScaledVector(joint[i].offset, s),
        r = p[i].clone().addScaledVector(joint[i].offset, -s),
        t = side[Math.min(i, last - 1)],
        n = [t.y * s, -t.x * s, 0]
      quad(
        [
          [l.x, l.y, depth],
          [r.x, r.y, depth],
          [r.x, r.y, 0],
          [l.x, l.y, 0],
        ],
        [n, n, n, n],
      )
    }
  }
  for (const { foot, cap, letters } of lines)
    for (const [letter, left, right] of letters) {
      const strokes = skeletons[letter]
      if (!strokes) throw Error('No strip letter ' + letter)
      const w = right - left - gauge,
        h = cap - gauge
      for (const s of strokes) strip(s.map(([x, y]) => [left + g2 + x * w, foot + g2 + y * h]))
    }
  for (const [left, right, y] of bars)
    strip([
      [left, y],
      [right, y],
    ])
  const g = new T.BufferGeometry()
  g.name = name
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setIndex(index)
  return g
}
