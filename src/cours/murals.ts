// Three incised panels over Monaco's doors, redrawn by eye from A45403 as pen
// strokes. The scan is too small to trace, so the ornament inside the sails
// and heaps is an interpretation of its density, not a transcription.
type Point = [number, number]
export const muralPanel = { width: 512, height: 790, count: 3 }

class Ink {
  readonly data: Uint8Array<ArrayBuffer>
  private ox = 0
  private oy = 0
  private panel = 0
  private readonly w = muralPanel.width * muralPanel.count
  constructor() {
    this.data = new Uint8Array(this.w * muralPanel.height)
  }
  // Points are written in the coordinates of an enlarged plate crop in which
  // one panel is 578 units wide.
  sheet(panel: number, ox: number, oy: number) {
    this.panel = panel
    this.ox = ox
    this.oy = oy
  }
  private put(i: number, j: number, a: number) {
    if (i < 0 || j < 0 || i >= muralPanel.width || j >= muralPanel.height) return
    const k = (muralPanel.height - 1 - j) * this.w + this.panel * muralPanel.width + i
    this.data[k] = Math.max(this.data[k], 255 * a)
  }
  private map([x, y]: Point): Point {
    const s = muralPanel.width / 578
    return [(x - this.ox) * s, (y - this.oy) * s]
  }
  line(points: Point[], width = 3, inside?: (x: number, y: number) => boolean) {
    const p = points.map((q) => this.map(q)),
      r = width / 2
    for (let n = 1; n < p.length; n++) {
      const [ax, ay] = p[n - 1],
        [bx, by] = p[n]
      const dx = bx - ax,
        dy = by - ay,
        l2 = dx * dx + dy * dy || 1
      for (let j = Math.floor(Math.min(ay, by) - r - 1); j <= Math.max(ay, by) + r + 1; j++)
        for (let i = Math.floor(Math.min(ax, bx) - r - 1); i <= Math.max(ax, bx) + r + 1; i++) {
          const t = Math.min(1, Math.max(0, ((i - ax) * dx + (j - ay) * dy) / l2))
          const a = r + 0.6 - Math.hypot(i - ax - t * dx, j - ay - t * dy)
          if (a > 0 && (!inside || inside(i, j))) this.put(i, j, Math.min(1, a))
        }
    }
  }
  // Smooth line through the points.
  curve(points: Point[], width = 3, closed = false, inside?: (x: number, y: number) => boolean) {
    this.line(smooth(points, closed), width, inside)
  }
  region(points: Point[], closedSmooth = true) {
    const p = (closedSmooth ? smooth(points, true) : points).map((q) => this.map(q))
    return (x: number, y: number) => {
      let odd = false
      for (let i = 0, j = p.length - 1; i < p.length; j = i++)
        if (
          p[i][1] > y !== p[j][1] > y &&
          x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]
        )
          odd = !odd
      return odd
    }
  }
  // Tone from a rule in crop coordinates. Rules return ink from 0 to 1.
  fill(points: Point[], rule: (x: number, y: number) => number, soft = true) {
    // Crossings of each row, so that a wide panel is not tested point by point.
    const edge = (soft ? smooth(points, true) : points).map((q) => this.map(q))
    const p = points.map((q) => this.map(q)),
      s = 578 / muralPanel.width
    const [x0, x1] = [Math.min(...p.map((q) => q[0])) - 12, Math.max(...p.map((q) => q[0])) + 12]
    const [y0, y1] = [Math.min(...p.map((q) => q[1])) - 12, Math.max(...p.map((q) => q[1])) + 12]
    for (let j = Math.floor(y0); j <= y1; j++) {
      const cuts: number[] = []
      for (let a = 0, b = edge.length - 1; a < edge.length; b = a++) {
        const [u, v] = [edge[a], edge[b]]
        if (u[1] > j !== v[1] > j) cuts.push(((v[0] - u[0]) * (j - u[1])) / (v[1] - u[1]) + u[0])
      }
      cuts.sort((a, b) => a - b)
      for (let c = 0; c + 1 < cuts.length; c += 2)
        for (let i = Math.max(Math.floor(x0), Math.ceil(cuts[c])); i < cuts[c + 1] && i <= x1; i++)
          this.put(i, j, Math.min(1, Math.max(0, rule(i * s + this.ox, j * s + this.oy))))
    }
  }
}
function smooth(points: Point[], closed: boolean) {
  const n = points.length,
    out: Point[] = []
  const at = (i: number) => (closed ? points[(i + n) % n] : points[Math.min(n - 1, Math.max(0, i))])
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    for (let k = 0; k < 8; k++) {
      const t = k / 8
      const f = (m: 0 | 1) =>
        0.5 *
        (2 * b[m] +
          (c[m] - a[m]) * t +
          (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t +
          (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3)
      out.push([f(0), f(1)])
    }
  }
  out.push(closed ? out[0] : points[n - 1])
  return out
}
const circle = (x: number, y: number, r: number, q = r): Point[] =>
  Array.from({ length: 16 }, (_, i) => [
    x + r * Math.cos((i * Math.PI) / 8),
    y + q * Math.sin((i * Math.PI) / 8),
  ])
const band = (v: number, half: number) => Math.max(0, Math.min(1, (half - Math.abs(v)) * 1.2 + 0.5))
const tri = (v: number) => Math.abs((((v % 1) + 1) % 1) - 0.5) * 2
const hash = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return s - Math.floor(s)
}
// Netting over a dark ground.
const net = (pitch: number) => (x: number, y: number) => {
  const d = Math.min(tri((x + y) / pitch), tri((x - y) / pitch))
  return d < 0.2 ? 0.25 : 0.92
}
const hatch =
  (dx: number, dy: number, pitch: number, wobble = 3) =>
  (x: number, y: number) =>
    band(
      (tri((x * dx + y * dy + wobble * Math.sin((x * dy - y * dx) * 0.045)) / pitch) - 0.0) *
        pitch *
        0.5,
      1.5,
    )
// Persian squares, sprigs and dentils packed into the patterned sails.
const carpet = (x: number, y: number) => {
  const size = 84,
    a = (x + y * 0.92) / size,
    b = (x * 0.92 - y) / size
  const i = Math.floor(a),
    j = Math.floor(b)
  const u = a - i - 0.5,
    v = b - j - 0.5
  const edge = Math.max(Math.abs(u), Math.abs(v)),
    kind = Math.floor(hash(i, j) * 4)
  if (edge > 0.465) return 0.05
  if (edge > 0.4) return 0.95
  if (edge > 0.37) return 0.1
  const r = Math.hypot(u, v),
    t = Math.atan2(v, u)
  if (kind === 0) return tri(edge * 9) > 0.42 ? 0.95 : 0.1
  if (kind === 1) return r < 0.13 + 0.17 * Math.abs(Math.cos(3 * t)) ? 0.12 : 0.93
  if (kind === 2) return tri(u * 6) > 0.5 === tri(v * 6) > 0.5 ? 0.95 : 0.15
  return Math.abs(tri(r * 5 + t / Math.PI) - 0.5) < 0.24 ? 0.12 : 0.92
}
const fruit = (x: number, y: number) => {
  const size = 21
  let best = 9
  const i = Math.floor(x / size),
    j = Math.floor(y / size)
  for (let a = -1; a < 2; a++)
    for (let b = -1; b < 2; b++) {
      const cx = (i + a + 0.2 + 0.6 * hash(i + a, j + b)) * size,
        cy = (j + b + 0.2 + 0.6 * hash(j + b, i + a + 7)) * size
      best = Math.min(best, Math.hypot(x - cx, y - cy) / 10)
    }
  return best > 1 ? 0.95 : best > 0.78 ? 0.9 : best < 0.22 ? 0.75 : 0.08
}
const leaves = (x: number, y: number) => {
  const row = Math.floor(y / 48),
    u = (x + (row % 2) * 16) / 32
  const c = u - Math.floor(u) - 0.5,
    t = y / 48 - row
  const width = 0.42 * Math.sin(Math.PI * t) ** 0.7
  const lean = c + 0.28 * (t - 0.5) * (Math.floor(u) % 2 ? 1 : -1)
  if (Math.abs(lean) > width) return 0.94
  return Math.abs(lean) < 0.035 || Math.abs(Math.abs(lean) - width) < 0.05 ? 0.95 : 0.12
}

// Slab capitals, drawn with the fewest strokes.
const strokes: Record<string, number[][]> = {
  A: [
    [0, 1, 0.5, 0],
    [0.5, 0, 1, 1],
    [0.22, 0.62, 0.78, 0.62],
  ],
  C: [[1, 0.1, 0.4, 0, 0, 0.5, 0.4, 1, 1, 0.9]],
  D: [[0, 0, 0, 1, 0.6, 1, 1, 0.5, 0.6, 0, 0, 0]],
  E: [
    [1, 0, 0, 0, 0, 1, 1, 1],
    [0, 0.5, 0.75, 0.5],
  ],
  F: [
    [1, 0, 0, 0, 0, 1],
    [0, 0.5, 0.75, 0.5],
  ],
  I: [[0.5, 0, 0.5, 1]],
  L: [[0, 0, 0, 1, 0.9, 1]],
  M: [[0, 1, 0.1, 0, 0.5, 0.7, 0.9, 0, 1, 1]],
  N: [[0, 1, 0, 0, 1, 1, 1, 0]],
  O: [[0.5, 0, 0.05, 0.3, 0.05, 0.7, 0.5, 1, 0.95, 0.7, 0.95, 0.3, 0.5, 0]],
  P: [[0, 1, 0, 0, 0.9, 0.1, 0.9, 0.45, 0, 0.55]],
  R: [[0, 1, 0, 0, 0.9, 0.1, 0.9, 0.45, 0, 0.55, 1, 1]],
  S: [[1, 0.05, 0.1, 0.1, 0.1, 0.45, 0.9, 0.55, 0.9, 0.95, 0, 0.95]],
  T: [
    [0, 0, 1, 0],
    [0.5, 0, 0.5, 1],
  ],
  X: [
    [0, 0, 1, 1],
    [1, 0, 0, 1],
  ],
  1: [[0.3, 0.15, 0.55, 0, 0.55, 1]],
  9: [[0.9, 0.4, 0.4, 0.55, 0.1, 0.25, 0.5, 0, 0.9, 0.2, 0.8, 1]],
  2: [[0.1, 0.15, 0.6, 0, 0.9, 0.3, 0.1, 1, 1, 1]],
  5: [[0.9, 0, 0.2, 0, 0.15, 0.45, 0.8, 0.45, 0.85, 0.9, 0.1, 1]],
}
function text(ink: Ink, s: string, x: number, y: number, width: number, height: number, pen: number) {
  const pitch = width / s.length
  ;[...s].forEach((c, i) => {
    for (const stroke of strokes[c] ?? []) {
      const p: Point[] = []
      for (let k = 0; k < stroke.length; k += 2)
        p.push([x + i * pitch + stroke[k] * pitch * 0.72, y + stroke[k + 1] * height])
      ink.line(p, pen)
    }
  })
}

export function murals() {
  const ink = new Ink()
  // Palms, porters and heaped fruit.
  ink.sheet(0, 485, -115)
  const palm: Point[] = [
    [640, -130],
    [1060, -130],
    [1062, 200],
    [1050, 330],
    [990, 220],
    [940, 200],
    [900, 190],
    [850, 190],
    [800, 260],
    [745, 330],
    [690, 250],
  ]
  ink.fill(palm, (x, y) => {
    const a = Math.atan2(y - 420, x - 900),
      r = Math.hypot(y - 420, x - 900)
    return tri(a * 13 + 0.9 * Math.sin(r * 0.012)) > 0.3 ? 0.9 : 0.12
  })
  ink.fill(
    [
      [485, 60],
      [640, 40],
      [650, 170],
      [560, 250],
      [485, 300],
    ],
    hatch(0.5, 0.9, 17, 6),
  )
  ink.curve(
    [
      [490, 350],
      [560, 320],
      [640, 345],
      [700, 330],
      [760, 380],
    ],
    3,
  )
  ink.curve(
    [
      [490, 440],
      [600, 410],
      [700, 430],
      [770, 420],
    ],
    3,
  )
  // Mother in a banded dress behind the children.
  ink.curve(
    [
      [850, 280],
      [846, 225],
      [860, 203],
      [885, 206],
      [890, 235],
      [876, 262],
      [878, 290],
    ],
    3.4,
  )
  ink.fill(
    [
      [850, 210],
      [890, 204],
      [905, 240],
      [885, 290],
      [893, 230],
    ],
    () => 0.9,
  )
  ink.curve(
    [
      [850, 285],
      [800, 305],
      [785, 350],
      [790, 420],
      [800, 500],
      [795, 640],
    ],
    3.4,
  )
  ink.curve(
    [
      [878, 285],
      [905, 300],
      [920, 330],
    ],
    3.4,
  )
  ink.fill(
    [
      [800, 430],
      [890, 420],
      [880, 500],
      [865, 680],
      [830, 690],
      [800, 610],
    ],
    (x, y) => (tri(y / 46) > 0.62 ? 0.9 : tri((y + 6 * tri(x / 14)) / 46) < 0.13 ? 0.8 : 0.06),
  )
  // Child with the laden basket on its head.
  const basket: Point[] = [
    [865, 385],
    [880, 330],
    [905, 300],
    [975, 335],
    [980, 385],
    [960, 418],
    [900, 410],
  ]
  ink.fill(basket, (x, y) => (tri((x + 0.4 * y) / 30) < 0.25 || tri(y / 22) < 0.3 ? 0.9 : 0.1))
  ink.curve(basket, 4, true)
  ink.curve(
    [
      [885, 380],
      [870, 440],
      [890, 480],
      [895, 540],
      [880, 610],
      [862, 690],
    ],
    3.4,
  )
  ink.curve(
    [
      [965, 410],
      [972, 460],
      [950, 500],
      [955, 560],
      [985, 640],
      [1010, 715],
      [980, 720],
      [945, 640],
      [918, 600],
      [905, 650],
      [885, 690],
    ],
    3.4,
  )
  ink.curve(circle(922, 445, 24, 28), 3.2, true)
  ink.fill(circle(922, 428, 25, 13), () => 0.92)
  ink.line(
    [
      [912, 448],
      [917, 448],
    ],
    3,
  )
  ink.line(
    [
      [928, 448],
      [933, 448],
    ],
    3,
  )
  // Second porter seen from behind.
  ink.fill(
    [
      [940, 270],
      [960, 225],
      [1010, 205],
      [1055, 225],
      [1062, 275],
      [1020, 262],
      [990, 300],
      [965, 292],
    ],
    net(26),
  )
  ink.curve(
    [
      [1010, 265],
      [985, 330],
      [985, 420],
      [1000, 460],
    ],
    3.4,
  )
  ink.curve(
    [
      [1050, 270],
      [1035, 340],
      [1028, 420],
      [1050, 500],
      [1062, 640],
    ],
    3.4,
  )
  ink.fill(circle(1035, 366, 18), () => 0.88)
  ink.fill(
    [
      [955, 480],
      [1030, 462],
      [1062, 560],
      [1060, 650],
      [1020, 540],
      [960, 530],
    ],
    hatch(0.8, 0.6, 12),
  )
  ink.curve(
    [
      [958, 530],
      [990, 600],
      [1015, 690],
      [1060, 700],
    ],
    3.2,
  )
  // Harvest in the foreground, a wicker bowl and a curled frond.
  ink.fill(
    [
      [485, 690],
      [560, 590],
      [650, 540],
      [745, 570],
      [790, 650],
      [860, 690],
      [890, 730],
      [880, 790],
      [485, 800],
    ],
    (x, y) => (x < 650 ? fruit(x, y) : leaves(x * 0.8 + y * 0.3, y)),
  )
  const bowl = circle(820, 725, 74, 60)
  ink.fill(bowl, (x, y) => (tri((x + 0.5 * y) / 20) < 0.3 ? 0.08 : tri((x - y) / 34) < 0.2 ? 0.1 : 0.94))
  ink.curve(bowl, 4, true)
  ink.curve(
    [
      [920, 775],
      [900, 730],
      [915, 690],
      [945, 685],
      [962, 710],
      [945, 735],
      [925, 722],
      [936, 708],
    ],
    4,
  )
  ink.fill(
    [
      [945, 750],
      [1066, 700],
      [1066, 780],
      [940, 780],
    ],
    hatch(0.25, 0.97, 13, 5),
  )

  // Lettering, the net haul and the patterned sail.
  ink.sheet(1, 1310, -115)
  text(ink, 'EXPOSITION INTERNATIONALE', 1316, -103, 380, 22, 2.4)
  text(ink, '1925', 1390, -72, 240, 20, 2.4)
  text(ink, 'DES ARTS DECORATIFS PARIS', 1316, -42, 385, 22, 2.4)
  text(ink, 'MONA', 1450, 0, 270, 46, 3)
  text(ink, 'CO', 1420, 58, 130, 44, 3)
  ink.fill(
    [
      [1312, 0],
      [1430, -2],
      [1445, 20],
      [1400, 45],
      [1330, 40],
    ],
    hatch(0.06, 1, 12, 2),
    false,
  )
  ink.curve(
    [
      [1312, 40],
      [1370, 85],
      [1470, 130],
    ],
    5,
  )
  const sail: Point[] = [
    [1712, -120],
    [1735, 60],
    [1762, 210],
    [1795, 370],
    [1845, 500],
    [1890, 575],
    [1900, 575],
    [1900, -120],
  ]
  ink.fill(sail, carpet, false)
  ink.curve(
    [
      [1712, -120],
      [1735, 60],
      [1762, 210],
      [1795, 370],
      [1845, 500],
      [1890, 575],
    ],
    7,
  )
  ink.curve(
    [
      [1680, 210],
      [1755, 232],
    ],
    5,
  )
  ink.curve(
    [
      [1455, 130],
      [1475, 250],
      [1520, 370],
      [1580, 440],
    ],
    2.6,
  )
  const haul: Point[] = [
    [1470, 115],
    [1490, 80],
    [1560, 52],
    [1650, 48],
    [1712, 80],
    [1718, 112],
    [1690, 160],
    [1662, 215],
    [1640, 280],
    [1612, 296],
    [1575, 290],
    [1550, 225],
    [1530, 185],
    [1490, 160],
  ]
  ink.fill(haul, (x, y) =>
    y < 125
      ? net(38)(x, y)
      : tri((x - y * 0.4) / 40) < 0.12 || tri((x + y * 0.7) / 48) < 0.1
        ? 0.95
        : 0.6,
  )
  ink.curve(haul, 5, true)
  const sea = (x: number, y: number) => hatch(0.32, 0.95, 13, 4)(x, y)
  ink.fill(
    [
      [1312, 520],
      [1500, 470],
      [1620, 415],
      [1620, 445],
      [1480, 510],
      [1312, 590],
    ],
    sea,
    false,
  )
  ink.fill(
    [
      [1700, 385],
      [1795, 340],
      [1802, 372],
      [1700, 425],
    ],
    sea,
    false,
  )
  // The fisherman, both arms braced under the net.
  const man: Point[] = [
    [1622, 142],
    [1640, 160],
    [1662, 200],
    [1680, 270],
    [1697, 360],
    [1690, 448],
    [1622, 445],
    [1616, 380],
    [1604, 338],
    [1640, 300],
    [1638, 240],
    [1622, 190],
  ]
  ink.fill(man, () => 0)
  ink.curve(man, 3.6, true)
  ink.curve(
    [
      [1645, 320],
      [1650, 350],
      [1636, 372],
    ],
    2.6,
  )
  ink.curve(
    [
      [1640, 380],
      [1655, 392],
      [1672, 385],
    ],
    2.6,
  )
  ink.curve(circle(1580, 318, 37, 31), 3.6, true)
  ink.fill(
    [
      [1585, 290],
      [1612, 298],
      [1620, 320],
      [1600, 340],
      [1590, 318],
    ],
    () => 0.92,
  )
  ink.line(
    [
      [1570, 312],
      [1580, 314],
    ],
    3,
  )
  ink.line(
    [
      [1563, 330],
      [1572, 334],
    ],
    3,
  )
  ink.fill(
    [
      [1622, 448],
      [1686, 450],
      [1678, 562],
      [1617, 560],
      [1612, 500],
    ],
    hatch(0.25, 0.97, 11, 2),
    false,
  )
  ink.curve(
    [
      [1622, 560],
      [1618, 600],
      [1640, 645],
      [1660, 700],
      [1672, 728],
      [1645, 748],
      [1662, 760],
      [1706, 735],
      [1694, 700],
      [1668, 650],
      [1655, 600],
      [1652, 565],
    ],
    3.6,
  )
  ink.curve(
    [
      [1645, 690],
      [1668, 680],
      [1692, 665],
      [1690, 690],
    ],
    3.2,
  )
  // Companion with a basket of coral.
  ink.fill(
    [
      [1316, 270],
      [1325, 225],
      [1370, 200],
      [1430, 200],
      [1475, 235],
      [1478, 275],
      [1440, 292],
      [1400, 285],
      [1360, 298],
    ],
    net(24),
  )
  ink.curve(
    [
      [1410, 285],
      [1370, 310],
      [1350, 350],
      [1340, 420],
      [1335, 490],
      [1360, 530],
    ],
    3.4,
  )
  ink.curve(
    [
      [1418, 290],
      [1395, 345],
      [1378, 400],
      [1385, 470],
    ],
    3.4,
  )
  ink.curve(circle(1403, 382, 24), 3.2, true)
  ink.fill(circle(1390, 374, 14, 18), () => 0.85)
  ink.curve(
    [
      [1428, 395],
      [1440, 440],
      [1445, 490],
    ],
    2.6,
  )
  // Heaped fruit and leaves.
  const heap: Point[] = [
    [1312, 660],
    [1345, 590],
    [1375, 535],
    [1440, 515],
    [1535, 450],
    [1590, 520],
    [1612, 580],
    [1606, 690],
    [1530, 735],
    [1500, 775],
    [1312, 775],
  ]
  ink.fill(heap, (x, y) =>
    y > 620 && x < 1520
      ? leaves(x, y)
      : x > 1500 && y < 560
        ? tri(Math.atan2(y - 450, x - 1535) * 5) < 0.2
          ? 0.1
          : 0.9
        : fruit(x, y),
  )
  ink.curve(heap, 4, true)
  const jar: Point[] = [
    [1790, 555],
    [1745, 590],
    [1735, 640],
    [1755, 700],
    [1800, 755],
    [1830, 772],
    [1900, 772],
    [1900, 540],
    [1830, 540],
  ]
  ink.fill(jar, () => 0, false)
  ink.curve(jar.slice(0, 6), 4)
  ink.curve(
    [
      [1790, 555],
      [1830, 541],
      [1890, 545],
    ],
    4,
  )
  for (const y of [572, 612, 716]) {
    const zig: Point[] = []
    for (let x = 1755; x < 1895; x += 9) zig.push([x, y + ((x / 9) % 2 ? 5 : -3)])
    ink.line(zig, 3)
  }

  // Woman in the prow, sails of patterned cloth and a running sea.
  ink.sheet(2, 814, -115)
  const cloth: Point[] = [
    [810, -120],
    [1310, -120],
    [1292, 40],
    [1262, 175],
    [1195, 325],
    [1130, 420],
    [1000, 440],
    [810, 520],
  ]
  ink.fill(cloth, (x, y) => carpet(x + 40, y + 24), false)
  ink.curve(
    [
      [1310, -120],
      [1292, 40],
      [1262, 175],
      [1195, 325],
    ],
    6,
  )
  ink.fill(
    [
      [1330, -120],
      [1396, -120],
      [1396, 760],
      [930, 760],
      [1090, 625],
      [1215, 500],
      [1262, 420],
      [1290, 200],
    ],
    (x, y) => hatch(0.62, 0.78, 19, 8)(x, y),
    false,
  )
  ink.curve(
    [
      [1362, -40],
      [1366, 140],
      [1360, 300],
      [1322, 420],
    ],
    4,
  )
  ink.fill(circle(1300, 590, 38, 22), (x, y) => fruit(x, y))
  const hull: Point[] = [
    [826, 705],
    [900, 680],
    [950, 668],
    [1100, 600],
    [1190, 515],
    [1240, 420],
    [1252, 345],
    [1185, 345],
    [1120, 440],
    [1000, 520],
    [826, 560],
  ]
  ink.fill(hull, () => 0, false)
  ink.fill(
    [
      [826, 775],
      [826, 715],
      [890, 684],
      [960, 672],
      [1100, 606],
      [1196, 516],
      [1246, 424],
      [1230, 480],
      [1090, 640],
      [935, 765],
    ],
    () => 0.95,
    false,
  )
  ink.curve(hull.slice(0, 7), 4)
  ink.line(
    [
      [1185, 345],
      [1190, 332],
      [1200, 342],
      [1212, 331],
      [1224, 342],
      [1238, 330],
      [1254, 344],
    ],
    4,
  )
  ink.line(
    [
      [900, 690],
      [1396, 700],
    ],
    6,
  )
  // Figure, bent over a sleeping child and its shawl.
  const dress: Point[] = [
    [985, 245],
    [1050, 240],
    [1085, 290],
    [1060, 370],
    [1040, 430],
    [1110, 400],
    [1128, 450],
    [1095, 515],
    [1020, 610],
    [985, 640],
    [945, 600],
    [935, 520],
    [950, 470],
    [900, 470],
    [890, 380],
    [930, 300],
  ]
  ink.fill(dress, () => 0)
  ink.curve(dress, 3.6, true)
  ink.fill(
    [
      [1030, 430],
      [1095, 500],
      [1090, 590],
      [1030, 605],
      [985, 560],
    ],
    net(17),
    false,
  )
  ink.curve(
    [
      [1000, 300],
      [1050, 320],
      [1045, 380],
      [1010, 420],
    ],
    3.2,
  )
  ink.curve(
    [
      [960, 480],
      [950, 560],
      [985, 610],
    ],
    3.2,
  )
  ink.fill(circle(1010, 192, 28, 38), () => 0)
  ink.curve(circle(1010, 192, 24, 34), 3.6, true)
  ink.fill(
    [
      [985, 200],
      [985, 165],
      [1010, 150],
      [1035, 165],
      [1038, 205],
      [1022, 172],
      [998, 172],
    ],
    () => 0.95,
  )
  for (const x of [1001, 1016])
    ink.line(
      [
        [x, 188],
        [x + 6, 188],
      ],
      3,
    )
  ink.line(
    [
      [1006, 210],
      [1016, 210],
    ],
    3,
  )
  ink.curve(
    [
      [1005, 226],
      [1003, 245],
    ],
    3,
  )
  ink.curve(
    [
      [1022, 226],
      [1026, 243],
    ],
    3,
  )
  ink.fill(circle(885, 312, 38, 26), () => 0)
  ink.curve(circle(885, 312, 36, 24), 3.6, true)
  ink.fill(
    [
      [850, 300],
      [885, 286],
      [920, 300],
      [885, 304],
    ],
    () => 0.92,
  )
  ink.fill(
    [
      [826, 500],
      [905, 500],
      [930, 590],
      [826, 590],
    ],
    (x, y) => (tri((y + 5 * tri(x / 16)) / 30) < 0.25 ? 0.95 : 0.05),
    false,
  )
  return ink.data
}
