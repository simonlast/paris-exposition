import * as T from 'three'

// The carved band over the southern landings, from Rol 753. The plate was
// rectified at 300 pixels to the metre and folded about its middle. That gives
// the outline, the uprights, the flowers and the long leaves at the ends. Each
// petal is smaller than the grain of the plate, so its cut is inferred.
export const friezeHalf = 1.92
const foot = 3.62
export const friezeHead = (x: number) => 3.95 + 0.4 * (x / friezeHalf) ** 2

type Point = [number, number]
type Profile = (t: number) => number

function carver() {
  const p: number[] = [],
    n: number[] = [],
    c: number[] = [],
    index: number[] = []
  // A strip laid along a line: rounded across, with an optional central vein.
  function strand(line: Point[], width: Profile, height: Profile, vein = 0, across = 6) {
    const start = p.length / 3,
      rows = line.length
    const at = (i: number, j: number) => {
      const a = line[Math.max(0, i - 1)],
        b = line[Math.min(rows - 1, i + 1)]
      const run = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const t = i / (rows - 1),
        s = (2 * j) / across - 1
      const side = [(a[1] - b[1]) / run, (b[0] - a[0]) / run]
      const w = width(t) * s
      const round = Math.sqrt(Math.max(0, 1 - s * s)) - vein * Math.exp(-((s / 0.22) ** 2))
      return new T.Vector3(line[i][0] + side[0] * w, line[i][1] + side[1] * w, height(t) * round)
    }
    const u = new T.Vector3(),
      v = new T.Vector3()
    for (let i = 0; i < rows; i++)
      for (let j = 0; j <= across; j++) {
        const q = at(i, j)
        u.subVectors(at(Math.min(rows - 1, i + 1), j), at(Math.max(0, i - 1), j))
        v.subVectors(at(i, Math.min(across, j + 1)), at(i, Math.max(0, j - 1)))
        const m = v.cross(u)
        if (m.z < 0) m.negate()
        if (m.lengthSq() < 1e-16) m.set(0, 0, 1)
        m.normalize()
        p.push(q.x, q.y, 0.006 + q.z)
        n.push(m.x, m.y, m.z)
        // Dust and shade settle at the foot of each form.
        const tone = Math.round(255 * (0.62 + 0.38 * Math.min(1, q.z / 0.022)))
        c.push(tone, tone, tone)
        if (i && j) {
          const k = start + i * (across + 1) + j,
            up = k - across - 1
          index.push(up - 1, k, k - 1, up - 1, up, k)
        }
      }
  }
  return {
    strand,
    geometry() {
      const g = new T.BufferGeometry()
      // Forms on the mirrored half run the other way round.
      for (let i = 0; i < index.length; i += 3) {
        const [a, b, d] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3]
        const turn = (p[b] - p[a]) * (p[d + 1] - p[a + 1]) - (p[d] - p[a]) * (p[b + 1] - p[a + 1])
        if (turn < 0) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]
      }
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
      g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
      g.setAttribute('color', new T.Uint8BufferAttribute(c, 3, true))
      g.setIndex(index)
      return g
    },
  }
}

export function landingFrieze() {
  const { strand, geometry } = carver()
  for (const s of [-1, 1]) {
    const flip = (line: Point[]) => line.map(([x, y]): Point => [s * x, y])
    const curve = (points: Point[], n = 14) =>
      new T.SplineCurve(points.map(([x, y]) => new T.Vector2(x, y)))
        .getPoints(n)
        .map(({ x, y }): Point => [x, y])
    // A leaf is cut as overlapping fingers that rise off a middle rib.
    const leaf = (points: Point[], w: number, h: number) => {
      const spine = curve(points, 18)
      const run = spine.reduce(
        (sum, q, i) => sum + (i ? Math.hypot(q[0] - spine[i - 1][0], q[1] - spine[i - 1][1]) : 0),
        0,
      )
      const count = Math.max(3, Math.round(run / 0.036))
      for (let i = 0; i < count; i++) {
        const t = 0.06 + (0.8 * i) / count
        const k = Math.round(t * 18)
        const [x, y] = spine[k],
          [u, v] = spine[Math.min(18, k + 1)]
        const heading = Math.atan2(v - y, u - x)
        const long = 1.75 * w * (0.62 + 0.55 * Math.sin(Math.PI * (0.12 + 0.8 * t)))
        for (const way of [-1, 1]) {
          const finger = Array.from({ length: 7 }, (_, j): Point => {
            const d = j / 6,
              a = heading + way * (0.95 - 0.5 * d)
            return [x + long * d * Math.cos(a), y + long * d * Math.sin(a)]
          })
          strand(
            flip(finger),
            (d) => 0.42 * w * Math.sin(Math.PI * (0.2 + 0.78 * d)) ** 0.8,
            (d) => h * (0.75 - 0.35 * d),
            0.3,
          )
        }
      }
      strand(
        flip(spine),
        (t) => 0.3 * w * (1 - 0.75 * t) + 0.002,
        (t) => h * (1.05 - 0.3 * t),
        0,
        4,
      )
    }
    const blade = (points: Point[], w: number, h: number) =>
      strand(
        flip(curve(points)),
        (t) => w * Math.sin(Math.PI * (0.12 + 0.86 * t)) ** 0.9,
        (t) => h * (0.6 + 0.4 * Math.sin(Math.PI * t)),
        0.4,
      )
    const stem = (points: Point[], w: number, h = 0.03) =>
      strand(
        flip(curve(points, 20)),
        (t) => w * (1 - 0.45 * t),
        () => h,
        0,
        4,
      )
    const ball = (x: number, y: number, r: number, h = r * 0.8) =>
      strand(
        Array.from({ length: 9 }, (_, i): Point => [s * x, y - r * Math.cos((Math.PI * i) / 8)]),
        (t) => r * Math.sin(Math.PI * t),
        (t) => h * Math.sin(Math.PI * t),
        0,
        8,
      )
    // An open cup of broad petals over a second, smaller row.
    const flower = (x: number, y: number, r: number, petals = 8) => {
      for (const [k, from, to, w, h] of [
        [0, 0.25, 1, 0.36, 0.036],
        [0.5, 0.12, 0.62, 0.24, 0.05],
      ])
        for (let i = 0; i < petals; i++) {
          const a = (2 * Math.PI * (i + k)) / petals
          const line = Array.from({ length: 9 }, (_, j): Point => {
            const d = r * (from + ((to - from) * j) / 8)
            return [s * (x + d * Math.cos(a)), y + d * Math.sin(a)]
          })
          strand(
            line,
            (t) => w * r * Math.sin(Math.PI * (0.12 + 0.84 * t)) ** 0.6,
            (t) => h * (0.45 + 0.55 * t) * (1 - t ** 8),
            0.35,
          )
        }
      ball(x, y, r * 0.2, 0.052)
    }
    // Uprights are bundles of round reeds that stop under the curved head.
    const reeds = (x: number, w: number, count: number, h: number, low = foot + 0.02) => {
      const top = friezeHead(x) - 0.045
      for (let i = 0; i < count; i++) {
        const u = x + w * ((i + 0.5) / count - 0.5)
        const line = Array.from({ length: 5 }, (_, j): Point => [s * u, low + ((top - low) * j) / 4])
        strand(
          line,
          () => (0.47 * w) / count,
          () => h,
          0,
          6,
        )
      }
      for (const [y, d] of [
        [low, 0.035],
        [top, 0.03],
      ])
        strand(
          [
            [s * (x - w * 0.6), y],
            [s * (x + w * 0.6), y],
          ],
          () => d / 2,
          () => h + 0.008,
          0,
          4,
        )
    }

    // The middle: a palmette between two pairs of small round flowers.
    for (const [a, l] of [
      [0, 0.24],
      [0.42, 0.21],
      [0.85, 0.16],
    ])
      blade(
        [
          [0.01 * Math.sign(a), foot + 0.05],
          [0.5 * l * Math.sin(a) * 0.8, foot + 0.05 + 0.55 * l * Math.cos(a * 0.8)],
          [l * Math.sin(a), foot + 0.05 + l * Math.cos(a)],
        ],
        0.03,
        0.036,
      )
    flower(0.2, foot + 0.085, 0.076, 6)
    flower(0.195, foot + 0.24, 0.07, 6)

    reeds(0.345, 0.12, 3, 0.046)
    reeds(0.455, 0.05, 1, 0.026)
    reeds(0.555, 0.085, 2, 0.042)
    reeds(0.785, 0.07, 2, 0.042)
    // Two leaves turn over at the head of the upright.
    leaf(
      [
        [0.77, 3.8],
        [0.73, 3.9],
        [0.67, 3.97],
        [0.63, 3.93],
      ],
      0.038,
      0.046,
    )
    leaf(
      [
        [0.8, 3.82],
        [0.86, 3.92],
        [0.94, 3.98],
        [0.98, 3.94],
      ],
      0.034,
      0.04,
    )
    leaf(
      [
        [0.67, 3.66],
        [0.66, 3.74],
        [0.69, 3.83],
        [0.66, 3.88],
      ],
      0.026,
      0.03,
    )

    // One flower in each square, with leaves filling the corners.
    flower(1.07, 3.79, 0.145)
    for (const [x, y, dx, dy, bend] of [
      [1.19, 3.8, 0.12, 0.12, 0.05],
      [1.19, 3.75, 0.13, -0.08, -0.04],
      [0.95, 3.76, -0.08, -0.1, 0.04],
      [1.08, 3.92, 0.12, 0.09, 0.05],
      [1.24, 3.93, 0.08, 0.08, 0.03],
    ] as const)
      leaf(
        [
          [x, y],
          [x + dx * 0.5 - bend, y + dy * 0.5 + bend],
          [x + dx, y + dy],
        ],
        0.032,
        0.036,
      )
    stem(
      [
        [0.9, 3.68],
        [1.02, 3.645],
        [1.16, 3.655],
        [1.28, 3.7],
        [1.3, 3.76],
        [1.265, 3.78],
      ],
      0.014,
    )

    leaf(
      [
        [0.92, 3.68],
        [0.89, 3.75],
        [0.88, 3.84],
        [0.9, 3.9],
      ],
      0.024,
      0.034,
    )
    leaf(
      [
        [1.0, 3.93],
        [1.06, 3.98],
        [1.14, 4.01],
        [1.2, 3.99],
      ],
      0.026,
      0.036,
    )
    stem(
      [
        [0.97, 3.92],
        [1.06, 3.955],
        [1.16, 3.96],
        [1.24, 4.01],
        [1.31, 4.04],
        [1.32, 3.99],
      ],
      0.014,
    )

    reeds(1.385, 0.1, 3, 0.052)

    flower(1.575, 3.79, 0.15)
    // The long upright leaf at the outer end is the brightest form.
    leaf(
      [
        [1.76, 3.93],
        [1.79, 4.03],
        [1.77, 4.14],
        [1.7, 4.23],
        [1.68, 4.18],
      ],
      0.058,
      0.06,
    )
    leaf(
      [
        [1.74, 3.97],
        [1.7, 4.04],
        [1.64, 4.1],
        [1.58, 4.08],
      ],
      0.036,
      0.044,
    )
    leaf(
      [
        [1.8, 3.98],
        [1.85, 4.09],
        [1.87, 4.2],
        [1.85, 4.28],
      ],
      0.03,
      0.036,
    )
    leaf(
      [
        [1.62, 3.95],
        [1.55, 4.0],
        [1.48, 4.03],
        [1.46, 3.98],
      ],
      0.032,
      0.04,
    )
    for (const [x, y, dx, dy] of [
      [1.7, 3.79, 0.15, 0.1],
      [1.7, 3.74, 0.16, -0.06],
      [1.67, 3.68, 0.12, -0.04],
      [1.46, 3.71, -0.02, -0.06],
    ])
      leaf(
        [
          [x, y],
          [x + dx * 0.5, y + dy * 0.5 + 0.03],
          [x + dx, y + dy],
        ],
        0.03,
        0.036,
      )
    leaf(
      [
        [1.62, 3.98],
        [1.58, 4.07],
        [1.52, 4.13],
        [1.46, 4.11],
      ],
      0.028,
      0.038,
    )
    leaf(
      [
        [1.74, 4.16],
        [1.68, 4.24],
        [1.6, 4.2],
        [1.56, 4.15],
      ],
      0.026,
      0.036,
    )
    leaf(
      [
        [1.77, 3.66],
        [1.82, 3.72],
        [1.86, 3.8],
        [1.86, 3.87],
      ],
      0.026,
      0.036,
    )
    stem(
      [
        [1.48, 3.66],
        [1.58, 3.645],
        [1.72, 3.65],
        [1.83, 3.68],
        [1.87, 3.73],
      ],
      0.014,
    )
    ball(1.7, 3.99, 0.036)
    ball(1.845, 3.91, 0.03)

    // A flat fillet closes the end.
    strand(
      [
        [s * (friezeHalf - 0.02), foot],
        [s * (friezeHalf - 0.02), friezeHead(friezeHalf) - 0.02],
      ],
      () => 0.02,
      () => 0.03,
      0,
      4,
    )
  }
  const g = geometry()
  g.name = 'Landing · frieze'
  return g
}

// The sunk field behind the carving.
export function friezeField() {
  const shape = new T.Shape([
    new T.Vector2(-friezeHalf, foot),
    new T.Vector2(friezeHalf, foot),
    ...Array.from({ length: 33 }, (_, i) => {
      const x = friezeHalf * (1 - i / 16)
      return new T.Vector2(x, friezeHead(x))
    }),
  ])
  const g = new T.ShapeGeometry(shape)
  g.name = 'Landing · frieze field'
  return g
}

// The head of a flat pier, rolled over to one side as beside the lamps of the
// tall piers. Its foot stands on a plain shaft of the same width.
export const rolledHead = { width: 0.58, height: 0.47, depth: 0.5, lip: 0.17 }
export function rolledPierHead() {
  const { width, height, depth, lip } = rolledHead
  const r = 0.2,
    half = width / 2
  const s = new T.Shape()
  s.moveTo(-half, 0)
  s.lineTo(half, 0)
  s.quadraticCurveTo(half + 0.02, 0.05, half + 0.06, 0.05)
  s.lineTo(half + lip, 0.05)
  s.lineTo(half + lip, height - r)
  s.absarc(half + lip - r, height - r, r, 0, Math.PI / 2)
  s.lineTo(-half, height)
  s.closePath()
  const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 12 })
  g.translate(0, 0, -depth / 2)
  g.name = 'Landing · rolled head'
  return g
}
