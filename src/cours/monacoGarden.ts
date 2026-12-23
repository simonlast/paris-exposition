import { Color, Vector3 } from 'three'
import { Form, type XYZ } from './form.ts'
import { basin, flank, lamp, roofLight } from './monacoPlan.ts'

// The garden side of Monaco, solved from A46149 in the frame of the pavilion:
// x runs right across the front, y = 0 is the ground and z = 0 the front wall.
// The slanting air photograph of 24 May 1925 shows the same windows in the
// west wall, so both sides are built alike.
const pale = 0xf0f1ee,
  plaster = 0xeaebe8,
  oak = 0x977453

// Three tall windows between slim piers, with a pair of fine fillets to the
// left of them and one to the right.
const windows = { middle: -3.575, pitch: 1.225, pier: 0.17, sill: 1.86, head: 4.26, depth: 0.26 }
// A long half-round reed on a wall, from the ground to `top`.
export function reed(f: Form, x: number, z: number, r: number, top: number, foot = 0) {
  f.lathe(
    x,
    z,
    [
      [foot, r],
      [top, r],
    ],
    20,
  )
}
// Two reeds in a sunk strip by the windows, and a plain band under the eave that starts there.
const strip = { rear: -5.97, front: -5.51, sunk: 0.022, band: 7.2 }
export function sideWall(f: Form, s: number) {
  const { face, back, eave } = flank
  const { middle, pitch, pier, sill, head, depth } = windows
  f.at(s * face, 0, middle, s < 0 ? 90 : -90, () => {
    // Along the wall: towards the street is positive on the east side.
    const [street, rear] = [-0.1 - middle, back - middle]
    const run = (from: number, to: number, y0: number, y1: number, z = -0.3, d = 0.6) => {
      const [a, b] = [from * -s, to * -s]
      f.box((a + b) / 2, y0, z, Math.abs(b - a), y1 - y0, d)
    }
    const wide = 1.5 * pitch + pier / 2
    f.use('plaster', plaster)
    const [a, b] = [strip.rear - middle, strip.front - middle]
    run(rear, a, 0, eave.y)
    run(a, b, 0, eave.y, -0.3 - strip.sunk)
    run(b, -wide, 0, eave.y)
    run(wide, street, 0, eave.y)
    run(-wide, wide, 0, sill)
    run(-wide, wide, head, eave.y)
    f.use('plaster', pale)
    for (let i = 0; i < 4; i++)
      run((i - 1.5) * pitch - pier / 2, (i - 1.5) * pitch + pier / 2, sill, head)
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * pitch,
        w = pitch - pier
      const z = -depth
      f.use('stone', 0xd8d2c3)
      f.box(x, sill - 0.03, -depth / 2 + 0.012, w, 0.03, depth + 0.03, 0.008)
      f.use('wood', oak)
      const [rail, foot] = [0.07, 0.12]
      for (const e of [-1, 1])
        f.standing(() => f.box(x + e * (w / 2 - rail / 2), sill, z, rail, head - sill, 0.07, 0.008))
      f.box(x, sill, z, w - 2 * rail, foot, 0.07, 0.008)
      f.box(x, head - rail, z, w - 2 * rail, rail, 0.07, 0.008)
      // The casement stands a little back inside its frame.
      const [iw, y0, y1] = [w - 2 * rail, sill + foot, head - rail]
      f.use('wood', oak, 0.82)
      for (const e of [-1, 1]) f.box(x + e * (iw / 2 - 0.018), y0, z - 0.02, 0.036, y1 - y0, 0.04, 0.005)
      f.box(x, y0, z - 0.02, iw - 0.07, 0.036, 0.04, 0.005)
      f.box(x, y1 - 0.036, z - 0.02, iw - 0.07, 0.036, 0.04, 0.005)
      f.use('metal', 0x5b4a30)
      f.box(x - s * (iw / 2 + 0.02), sill + 0.95, z + 0.045, 0.02, 0.13, 0.02, 0.004)
      f.use('pane', 0xdfe6e2)
      f.quad(
        [x - iw / 2, y0, z - 0.03],
        [x + iw / 2, y0, z - 0.03],
        [x + iw / 2, y1, z - 0.03],
        [x - iw / 2, y1, z - 0.03],
      )
    }
    f.use('plaster', pale)
    const along = (z: number) => (z - middle) * -s
    for (const [z, r] of [
      [-5.835, 0.066],
      [-5.678, 0.076],
    ])
      reed(f, along(z), -strip.sunk - 0.03, r, strip.band)
    run(a, street, strip.band, eave.y, 0.005, 0.03)
    // The window frame goes on as a fine edge up to the band.
    reed(f, along(-1.645), -0.014, 0.022, strip.band, sill)
  })
}
// The curtains of those windows, for monaco.ts.
export function sideCurtains(f: Form, s: number) {
  const { middle, pitch, pier, sill, head, depth } = windows
  f.at(s * flank.face, 0, middle, s < 0 ? 90 : -90, () => {
    for (let i = 0; i < 3; i++)
      curtain(f, (i - 1) * pitch, -depth - 0.13, pitch - pier - 0.07, sill + 0.08, head - 0.065, i)
  })
}
// Straight hanging folds, deeper at the foot.
export function curtain(
  f: Form,
  x: number,
  z: number,
  w: number,
  y0: number,
  y1: number,
  i: number,
  tone = 0xc3b98d,
) {
  const n = 64
  const fold = (k: number, t: number): [number, number] => {
    const u = k / n
    const a = 2 * Math.PI * (u * 8.5 + 0.35 * Math.sin(u * 9 + i * 2) + i * 0.3)
    return [x + (u - 0.5) * w, z + (0.018 + 0.016 * t) * Math.sin(a) + 0.008 * Math.sin(a * 2.3 + i)]
  }
  for (let k = 0; k < n; k++)
    for (let j = 0; j < 4; j++) {
      const [t, u] = [1 - j / 4, 1 - (j + 1) / 4]
      const [ya, yb] = [y0 + ((y1 - y0) * j) / 4, y0 + ((y1 - y0) * (j + 1)) / 4]
      const [a, b, c, d] = [fold(k, t), fold(k + 1, t), fold(k + 1, u), fold(k, u)]
      const slope = (p: [number, number], q: [number, number]) =>
        new Vector3(p[1] - q[1], 0, q[0] - p[0]).normalize()
      const [m, o] = [slope(a, b), slope(d, c)]
      f.use('plaster', tone, 0.94 + 0.06 * Math.sin(k * 1.7))
      f.tri([a[0], ya, a[1]], [b[0], ya, b[1]], [c[0], yb, c[1]], [m, m, o])
      f.tri([a[0], ya, a[1]], [c[0], yb, c[1]], [d[0], yb, d[1]], [m, o, o])
      // And its other side, towards the room.
      const [k0, k1] = [m.clone().negate(), o.clone().negate()]
      f.tri([a[0], ya, a[1]], [c[0], yb, c[1]], [b[0], ya, b[1]], [k0, k1, k0])
      f.tri([a[0], ya, a[1]], [d[0], yb, d[1]], [c[0], yb, c[1]], [k0, k1, k1])
    }
}

// The flat eave reaches a metre past the walls. Long hollow-ended panels are
// sunk into its underside before the doors.
export function eaves(f: Form, bay: number) {
  const { y, side, corner, front, back } = flank.eave
  f.use('plaster', pale)
  // Open in the middle, under the glass of skylights() in monaco.ts.
  const { half, near, far } = roofLight
  // The sides are cut askew: more than a metre deep at the river, nothing at the avenue. The
  // edge of A46149 and both air photographs of October agree.
  const edge = (z: number) => corner + ((side - corner) * (front - z)) / (front - back)
  const face = (points: XYZ[], out: XYZ) => {
    const [p, q, r] = points.map((v) => new Vector3(...v))
    const turned =
      q
        .sub(p)
        .cross(r.sub(p))
        .dot(new Vector3(...out)) < 0
    const [i, j, k, l] = turned ? [...points].reverse() : points
    f.quad(i, j, k, l)
  }
  const sheet = (h: number, out: number, up: number) => {
    const [z0, z1] = [front + out, back - out]
    for (const s of [-1, 1]) {
      const strips = [z0, near, far, z1]
      for (let k = 1; k < 4; k++) {
        const [a, b] = [strips[k - 1], strips[k]]
        const inside = k === 2 ? half : 0
        face(
          [
            [s * inside, h, a],
            [s * (edge(a) + out), h, a],
            [s * (edge(b) + out), h, b],
            [s * inside, h, b],
          ],
          [0, up, 0],
        )
      }
    }
  }
  const rim = (y0: number, y1: number, out: number) => {
    const [z0, z1] = [front + out, back - out]
    const [x0, x1] = [edge(z0) + out, edge(z1) + out]
    const wall = (a: [number, number], b: [number, number], n: XYZ) =>
      face(
        [
          [a[0], y0, a[1]],
          [b[0], y0, b[1]],
          [b[0], y1, b[1]],
          [a[0], y1, a[1]],
        ],
        n,
      )
    wall([-x0, z0], [x0, z0], [0, 0, 1])
    wall([-x1, z1], [x1, z1], [0, 0, -1])
    for (const s of [-1, 1]) wall([s * x0, z0], [s * x1, z1], [s, 0, 0])
  }
  // Soffit with a drip a finger high, the plain white fascia, and a strip of zinc on top.
  sheet(y, -0.02, -1)
  rim(y, y + 0.02, -0.02)
  sheet(y + 0.02, 0, -1)
  rim(y + 0.02, y + 0.265, 0)
  f.use('zinc', 0x5b6163)
  sheet(y + 0.265, 0.018, -1)
  rim(y + 0.265, y + 0.295, 0.018)
  sheet(y + 0.295, 0.018, 1)
  f.use('plaster', pale)
  // The daylight shaft through the thickness of the eave.
  for (const s of [-1, 1]) f.box(s * (half + 0.02), y, (near + far) / 2, 0.04, 0.29, near - far)
  for (const z of [near + 0.02, far - 0.02]) f.box(0, y, z, 2 * half + 0.08, 0.29, 0.04)
  // A thicker inner field on the sides runs along with the slanting edge.
  for (const s of [-1, 1]) {
    const [z1, inset, drop] = [flank.back, 0.58, 0.018]
    const z0 = front - ((flank.face + inset - corner) * (front - back)) / (side - corner)
    const [wall, a, b] = [s * (flank.face - 0.02), s * (edge(z1) - inset), s * (edge(z0) - inset)]
    face(
      [
        [wall, y - drop, z1],
        [a, y - drop, z1],
        [b, y - drop, z0],
        [wall, y - drop, z0],
      ],
      [0, -1, 0],
    )
    face(
      [
        [a, y - drop, z1],
        [b, y - drop, z0],
        [b, y, z0],
        [a, y, z1],
      ],
      [s, 0, 0],
    )
  }
  for (const x of [-bay, 0, bay]) {
    const [w, h0, h1, r] = [1.36, 0.36, 0.72, 0.12]
    const oval = (k0: number, k1: number, drop: number) => {
      const line: XYZ[] = []
      for (const [cx, cz, from] of [
        [w, h0, Math.PI],
        [w, h1, -Math.PI / 2],
        [-w, h1, 0],
        [-w, h0, Math.PI / 2],
      ])
        for (let k = 0; k <= 5; k++) {
          const a = from - (k * Math.PI) / 10
          const [u, v] = [cx + r * Math.cos(a), cz + r * Math.sin(a)]
          line.push([x + u * k0, y - drop, (h0 + h1) / 2 + (v - (h0 + h1) / 2) * k1])
        }
      return line
    }
    const down = new Vector3(0, -1, 0)
    for (const [k0, k1, drop, tone] of [
      [1, 1, 0.004, 0x8b8e8d],
      [0.978, 0.88, 0.008, plaster],
    ] as const) {
      f.use('plaster', tone)
      const line = oval(k0, k1, drop)
      const c: XYZ = [x, y - drop, (h0 + h1) / 2]
      line.forEach((a, i) => {
        const b = line[(i + 1) % line.length]
        f.tri(c, b, a, [down, down, down])
        f.tri(c, a, b, [down, down, down])
      })
    }
  }
}

// The low wing behind the hall, with a small window in each end. Its wall
// towards the river is inferred.
export function wing(f: Form) {
  const { face, front, back, top } = flank.wing
  const [d, z] = [front - back, (front + back) / 2]
  f.use('plaster', plaster)
  // Its end walls and roof. The wall towards the river is in monaco.ts, with its windows.
  for (const s of [-1, 1]) f.box(s * (face - 0.125), 0, z, 0.25, top - 0.06, d)
  f.box(0, 3.4, z, 2 * face, top - 0.06 - 3.4, d)
  f.use('plaster', pale)
  f.box(0, 3.34, z - 0.07, 2 * face + 0.28, 0.24, d + 0.14, 0.012)
  f.box(0, 3.58, z - 0.03, 2 * face + 0.1, 0.07, d + 0.06, 0.012)
  f.use('zinc', 0x4c5254)
  f.box(0, top - 0.07, z, 2 * face - 0.3, 0.02, d - 0.3)
  f.use('plaster', pale)
  f.box(0, top - 0.07, z, 2 * face + 0.03, 0.09, d + 0.03, 0.012)
  for (const s of [-1, 1])
    f.at(s * face, 0, -8.47, s < 0 ? 90 : -90, () => {
      const [w, y0, y1] = [0.72, 1.89, 2.93]
      f.use('glass', 0x23282a)
      f.box(0, y0, 0.004, w, y1 - y0, 0.012)
      f.use('wood', oak, 0.8)
      for (const e of [-1, 0, 1]) f.box(e * (w / 2 - 0.025), y0, 0.014, 0.05, y1 - y0, 0.03, 0.005)
      for (const y of [y0, y1 - 0.05]) f.box(0, y, 0.014, w - 0.1, 0.05, 0.028, 0.005)
      f.use('plaster', pale)
      for (const e of [-1, 1])
        f.box(e * (w / 2 + 0.035), y0 - 0.05, 0.03, 0.07, y1 - y0 + 0.13, 0.08, 0.006)
      f.box(0, y1, 0.03, w, 0.08, 0.08, 0.006)
      f.box(0, y0 - 0.05, 0.045, w, 0.05, 0.11, 0.006)
    })
}

// ---------------------------------------------------------------- the garden

const bed = { x: -5.9 }
// The stones follow the wall, swing round its corner and end at the steps.
const edge: [number, number][] = [
  [-6.1, -9.92],
  [-7, -9.86],
  [-7.75, -9.6],
  [-8.15, -8.9],
  [-8.3, -7.8],
  [-8.35, -6.4],
  [-8.3, -5],
  [-8.25, -3.4],
  [-8.05, -1.7],
  [-7.45, -0.55],
  [-7, 0.25],
  [-6.75, 1],
  [-6.6, 1.75],
]
const bowl = { x: -12.58, z: 2.25 }

// Porous ochre tufa, every lump of its own.
function tufa(f: Form, x: number, z: number, r: number, h: number, turn: number) {
  const [n, m] = [30, 17]
  const seed = f.random() * 50
  const rough = (a: Vector3) => {
    const q = (k: number, s: number) =>
      Math.sin(a.x * k + s + seed) *
      Math.sin(a.y * k * 1.1 + s * 2 + seed) *
      Math.sin(a.z * k * 0.9 + s * 3 + seed * 0.7)
    return (
      1 +
      0.3 * q(2.6, 1) +
      0.24 * q(5.3, 2) +
      0.2 * q(10.7, 4) +
      0.13 * q(17, 5) -
      0.16 * Math.max(0, q(13, 7) - 0.12)
    )
  }
  const grid: Vector3[][] = []
  for (let j = 0; j <= m; j++) {
    const t = -0.25 * Math.PI + (j / m) * 0.75 * Math.PI
    grid.push(
      Array.from({ length: n + 1 }, (_, i) => {
        const a = ((i % n) * 2 * Math.PI) / n
        const p = new Vector3(Math.cos(t) * Math.cos(a), Math.sin(t), Math.cos(t) * Math.sin(a))
        const k = rough(p)
        // Lumps are blunt: longer than deep, with a flat-shouldered top.
        const flat = (v: number) => Math.sign(v) * Math.abs(v) ** 0.72
        return new Vector3(
          flat(p.x) * r * k,
          h * 0.42 + flat(p.y) * h * 0.55 * k,
          flat(p.z) * r * 0.78 * k,
        )
      }),
    )
  }
  const normal = (i: number, j: number) => {
    const a = grid[j][(i + n - 1) % n],
      b = grid[j][(i + 1) % n],
      c = grid[Math.max(0, j - 1)][i % n],
      d = grid[Math.min(m, j + 1)][i % n]
    const v = d.clone().sub(c).cross(b.clone().sub(a))
    return v.lengthSq() ? v.normalize() : new Vector3(0, 1, 0)
  }
  // Hollows hold dirt and a little moss, and the colour changes softly over each lump.
  const base = new Color([0x9c8a6a, 0xa8966f, 0xb0a080, 0x958871][Math.floor(f.random() * 4)])
  const earth = new Color(0x6f6650)
  const tint = (i: number, j: number): XYZ => {
    const at = (a: number, b: number) => grid[Math.min(m, Math.max(0, b))][(a + 2 * n) % n].length()
    const deep = at(i, j) / ((at(i + 3, j) + at(i - 3, j) + at(i, j + 2) + at(i, j - 2)) / 4)
    const dirt = Math.min(1, Math.max(0, (0.98 - deep) * 4 + Math.max(0, 0.35 - j / m) * 1.6))
    const c = base.clone().lerp(earth, dirt)
    const k = (0.64 + 0.3 * (j / m)) * Math.min(1.14, Math.max(0.5, deep ** 2))
    return [c.r * k, c.g * k, c.b * k]
  }
  f.at(x, 0, z, turn, () => {
    f.use('stone')
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const spots = [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1],
        ]
        const k = spots.map(([a, b]): XYZ => {
          const v = grid[b][a]
          return [v.x, v.y, v.z]
        })
        const g = spots.map(([a, b]) => normal(a, b))
        const c = spots.map(([a, b]) => tint(a, b))
        f.tri(k[0], k[2], k[1], [g[0], g[2], g[1]], undefined, [c[0], c[2], c[1]])
        f.tri(k[0], k[3], k[2], [g[0], g[3], g[2]], undefined, [c[0], c[3], c[2]])
      }
  })
}

// One stiff agave leaf: a thick channel that narrows to a dark thorn.
function sword(
  f: Form,
  at: XYZ,
  turn: number,
  rise: number,
  length: number,
  wide: number,
  bend: number,
  tone: number,
) {
  const n = 9
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const spine = (t: number): XYZ => {
    const out = length * t * Math.cos(rise) + bend * length * t * t * Math.sin(rise)
    return [
      at[0] + c * out,
      at[1] + length * t * Math.sin(rise) - bend * length * t * t * Math.cos(rise),
      at[2] + s * out,
    ]
  }
  const half = (t: number) => (wide / 2) * (0.72 + 0.9 * t - 0.5 * t * t) * (1 - t ** 3.2) + 0.002
  // Five points across: both edges stand up and the back is rounded.
  const cut = (t: number) => {
    const p = spine(t),
      q = spine(Math.min(1, t + 0.02)),
      o = spine(Math.max(0, t - 0.02))
    const way = new Vector3(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize()
    const side = new Vector3(-s, 0, c)
    const up = side.clone().cross(way).normalize()
    if (up.y < 0) up.negate()
    const w = half(t),
      thick = 0.16 * w + 0.006 * (1 - t)
    const spot = (u: number, v: number) =>
      new Vector3(...p).addScaledVector(side, u * w).addScaledVector(up, v)
    return {
      face: [spot(-1, 0.42 * w), spot(-0.5, 0.1 * w), spot(0, 0), spot(0.5, 0.1 * w), spot(1, 0.42 * w)],
      rear: [
        spot(1, 0.42 * w),
        spot(0.55, 0.08 * w - thick),
        spot(0, -thick * 1.7),
        spot(-0.55, 0.08 * w - thick),
        spot(-1, 0.42 * w),
      ],
    }
  }
  const xyz = (v: Vector3): XYZ => [v.x, v.y, v.z]
  // Closer together at the end, so that the thorn is short.
  const along = (k: number) => (k === n ? 1 : 0.968 * (1 - (1 - k / (n - 1)) ** 1.35))
  for (let k = 0; k < n; k++) {
    const [a, b] = [cut(along(k)), cut(along(k + 1))]
    const t = (k + 0.5) / n
    for (const rows of ['face', 'rear'] as const)
      for (let i = 0; i < 4; i++) {
        const rim = i === 0 || i === 3
        f.use(
          'plaster',
          k === n - 1 ? 0x4a3a2a : tone,
          (rows === 'rear' ? 0.8 : 0.94) * (rim ? 1.1 : 0.96) * (0.72 + 0.34 * t),
        )
        f.quad(xyz(a[rows][i]), xyz(a[rows][i + 1]), xyz(b[rows][i + 1]), xyz(b[rows][i]))
        f.quad(xyz(a[rows][i + 1]), xyz(a[rows][i]), xyz(b[rows][i]), xyz(b[rows][i + 1]))
      }
  }
}
export function agave(f: Form, x: number, y: number, z: number, size: number, count = 26) {
  const tones = [0x76806c, 0x6a745f, 0x838a78, 0x646c59]
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1)
    // Old leaves lie low, the young ones stand in the middle.
    const rise = 0.16 + 1.28 * t ** 0.85 + 0.12 * (f.random() - 0.5)
    const turn = i * 2.399963 + 0.35 * (f.random() - 0.5)
    const length = size * (0.86 + 0.24 * f.random()) * (t > 0.85 ? 0.86 : 1)
    const r = 0.1 * size * (1 - t)
    sword(
      f,
      [x + r * Math.cos(turn), y + 0.05 * t, z + r * Math.sin(turn)],
      turn,
      rise,
      length,
      0.15 * size,
      0.1 * (1 - t) * f.random() - 0.03,
      tones[i % 4],
    )
  }
}
// Ribbed columns with rows of pale thorns.
function column(f: Form, x: number, y: number, z: number, h: number, r: number, lean = 0, way = 0) {
  f.at(
    x,
    y,
    z,
    way,
    () => {
      f.use('plaster', 0x747a5a, f.vary(0.08))
      const section: number[][] = []
      for (let i = 0; i <= 12; i++) {
        const t = i / 12
        section.push([
          h * t,
          r *
            (0.82 + 0.25 * Math.sin(t * 2.4)) *
            (t > 0.86 ? Math.sqrt(Math.max(0, 1 - ((t - 0.86) / 0.14) ** 2)) : 1),
        ])
      }
      f.lathe(0, 0, section, 44, 0.16, 11)
      f.use('leaf', 0xd9cda6)
      for (let k = 0; k < 11; k++) {
        const a = (k * 2 * Math.PI) / 11
        for (let j = 0; j < h / 0.055; j++) {
          const t = (j + 0.5) / (h / 0.055)
          if (t > 0.92) break
          const R = r * 1.16 * (0.82 + 0.25 * Math.sin(t * 2.4))
          for (const b of [-0.7, 0, 0.7]) {
            const p: XYZ = [R * Math.sin(a), h * t, R * Math.cos(a)]
            const e: XYZ = [p[0] + 0.022 * Math.sin(a + b), p[1] + 0.006, p[2] + 0.022 * Math.cos(a + b)]
            f.tri([p[0], p[1] - 0.0015, p[2]], [p[0], p[1] + 0.0015, p[2]], e)
          }
        }
      }
    },
    lean,
  )
}
// A flat-jointed prickly pear.
function pads(f: Form, x: number, y: number, z: number, count: number, size: number) {
  const joint = (at: Vector3, up: Vector3, turn: number, s: number, left: number) => {
    const side = new Vector3(Math.cos(turn), 0, Math.sin(turn))
    side.addScaledVector(up, -side.dot(up)).normalize()
    const out = side.clone().cross(up)
    const n = 14
    f.use('plaster', [0x7a8157, 0x6d744f, 0x858b63][left % 3], f.vary(0.1))
    const c = at.clone().addScaledVector(up, s * 0.52)
    const rim = Array.from({ length: n }, (_, i) => {
      const a = (i * 2 * Math.PI) / n
      return c
        .clone()
        .addScaledVector(side, 0.36 * s * Math.sin(a) * (1 + 0.14 * Math.cos(a)))
        .addScaledVector(up, 0.52 * s * Math.cos(a))
    })
    const xyz = (v: Vector3): XYZ => [v.x, v.y, v.z]
    for (const e of [-1, 1]) {
      const inner = rim.map((p) =>
        p
          .clone()
          .lerp(c, 0.35)
          .addScaledVector(out, e * 0.055 * s),
      )
      const top = c.clone().addScaledVector(out, e * 0.07 * s)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n
        const face = out.clone().multiplyScalar(e)
        const at1 = (p: Vector3) => p.clone().sub(c).normalize().addScaledVector(face, 0.35).normalize()
        const put = (a: Vector3, b: Vector3, d: Vector3, ns: Vector3[]) =>
          e > 0
            ? f.tri(xyz(a), xyz(b), xyz(d), ns)
            : f.tri(xyz(a), xyz(d), xyz(b), [ns[0], ns[2], ns[1]])
        const [na, nb] = [at1(rim[i]), at1(rim[j])]
        put(rim[i], inner[i], inner[j], [na, face, face])
        put(rim[i], inner[j], rim[j], [na, face, nb])
        put(inner[i], top, inner[j], [face, face, face])
      }
    }
    if (left <= 0) return
    for (let k = 0; k < (left > 1 ? 2 : 1); k++) {
      const a = (f.random() - 0.5) * 1.5
      const tip = c
        .clone()
        .addScaledVector(up, 0.5 * s * Math.cos(a))
        .addScaledVector(side, 0.36 * s * Math.sin(a))
      const way = up
        .clone()
        .multiplyScalar(Math.cos(a))
        .addScaledVector(side, Math.sin(a))
        .addScaledVector(out, f.random() - 0.5)
      way.y = Math.max(0.3, way.y)
      joint(tip, way.normalize(), turn + f.random() * 1.4, s * (0.8 + 0.2 * f.random()), left - 1)
    }
  }
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + f.random()
    joint(
      new Vector3(x + 0.12 * Math.cos(a), y, z + 0.12 * Math.sin(a)),
      new Vector3(0.5 * (f.random() - 0.5), 1, 0.5 * (f.random() - 0.5)).normalize(),
      a,
      size,
      2,
    )
  }
}
// A dracaena on a thin bare stem.
function dracaena(f: Form, x: number, y: number, z: number, stem: number, size: number, tip?: number) {
  f.use('wood', 0x6b5a45)
  // How far the crown stands from the foot, over six steps.
  const lean = tip === undefined ? 0.05 * (f.random() - 0.5) : tip / 1.2
  f.tube(
    Array.from({ length: 7 }, (_, i): XYZ => [
      x + lean * i * 0.2 + 0.01 * Math.sin(i * 2),
      y + (stem * i) / 6,
      z + 0.012 * Math.sin(i * 1.3),
    ]),
    (t) => 0.027 - 0.008 * t,
    8,
  )
  const tones = [0x50603a, 0x5f7046, 0x45552f]
  const count = 95
  for (let i = 0; i < count; i++) {
    const t = i / count
    const turn = i * 2.399963
    const rise = -0.75 + 2.2 * t + 0.25 * (f.random() - 0.5)
    const l = size * (0.75 + 0.35 * f.random())
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    f.use('leaf', tones[i % 3], f.vary(0.18))
    const p = (q: number): XYZ => {
      const out = l * q * Math.cos(rise)
      return [
        x + 6 * lean * 0.2 + c * out,
        y + stem - 0.06 + 0.1 * t + l * q * Math.sin(rise) - 0.22 * l * q * q,
        z + s * out,
      ]
    }
    for (let k = 0; k < 5; k++) {
      const [q, r] = [k / 5, (k + 1) / 5]
      const w = (v: number) => 0.013 * (0.7 + 1.3 * v) * (1 - v) ** 0.7 + 0.0015
      const [a, b] = [p(q), p(r)]
      f.quad(
        [a[0] - s * w(q), a[1] + 0.3 * w(q), a[2] + c * w(q)],
        [a[0], a[1], a[2]],
        [b[0], b[1], b[2]],
        [b[0] - s * w(r), b[1] + 0.3 * w(r), b[2] + c * w(r)],
      )
      f.quad(
        [a[0], a[1], a[2]],
        [a[0] + s * w(q), a[1] + 0.3 * w(q), a[2] - c * w(q)],
        [b[0] + s * w(r), b[1] + 0.3 * w(r), b[2] - c * w(r)],
        [b[0], b[1], b[2]],
      )
    }
  }
}

// Dark stone. An eight-sided bowl on a drum, and a carved block and plinth
// that carried a crouching figure. The figure is still to be carved.
function fountain(f: Form) {
  const dark = 0x55524c
  f.at(bowl.x, 0, bowl.z, 0, () => {
    f.use('stone', dark)
    f.lathe(
      0,
      0,
      [
        [-0.1, 0.45],
        [0.13, 0.463],
        [0.155, 0.458],
        [0.17, 0.44],
        [0.175, 0.427],
        [0.33, 0.43],
        [0.352, 0.42],
        [0.362, 0.4],
        [0.365, 0.37],
        [0.49, 0.37],
      ],
      32,
    )
    // Eight broad faces with sharp arrises.
    const ring = (r: number, y: number): XYZ[] =>
      Array.from({ length: 8 }, (_, i) => {
        const a = ((i + 0.32) * Math.PI) / 4
        return [r * Math.sin(a), y, r * Math.cos(a)]
      })
    const profile: [number, number][] = [
      [0.36, 0.47],
      [0.6, 0.53],
      [0.735, 0.6],
      [0.83, 0.71],
      [0.875, 0.82],
      [0.895, 0.875],
      [0.9, 0.9],
      [0.892, 0.908],
      [0.845, 0.908],
      [0.835, 0.895],
      [0.76, 0.78],
      [0.6, 0.7],
      [0, 0.68],
    ]
    for (let k = 1; k < profile.length; k++) {
      const [a, b] = [ring(...profile[k - 1]), ring(...profile[k])]
      f.use('stone', dark, k > 9 ? 0.85 : f.vary(0.05))
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8
        f.quad(a[i], a[j], b[j], b[i])
      }
    }
    // Rough carving on the four sides of the block.
    f.use('stone', dark, 0.95)
    f.at(0, 0, 0, 43, () => {
      const block = (w0: number, w1: number, y0: number, y1: number) => {
        const q = (w: number, y: number): XYZ[] => [
          [-w, y, w],
          [w, y, w],
          [w, y, -w],
          [-w, y, -w],
        ]
        const [a, b] = [q(w0 / 2, y0), q(w1 / 2, y1)]
        for (let i = 0; i < 4; i++) f.quad(a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i])
        f.quad(b[0], b[1], b[2], b[3])
      }
      block(0.42, 0.44, 0.78, 0.86)
      block(0.44, 0.52, 0.86, 1.07)
      f.box(0, 1.07, 0, 0.55, 0.04, 0.55, 0.01)
      block(0.42, 0.44, 1.11, 1.24)
      for (let k = 0; k < 4; k++)
        f.at(0, 0, 0, k * 90, () => {
          for (const [x, y, r] of [
            [-0.12, 0.97, 0.035],
            [0.02, 0.94, 0.045],
            [0.14, 0.98, 0.03],
            [-0.03, 1.01, 0.025],
          ])
            f.at(x, y, 0.245, 0, () =>
              f.lathe(
                0,
                0,
                [
                  [-r, 0],
                  [-r * 0.7, r * 0.7],
                  [0, r],
                  [r * 0.7, r * 0.7],
                  [r, 0],
                ],
                12,
              ),
            )
        })
    })
    f.use('glass', 0x2b302c)
    f.lathe(
      0,
      0,
      [
        [0.87, 0.77],
        [0.872, 0],
      ],
      8,
    )
  })
  // Square basin with a step cut out of every corner, in pale coping.
  const { x0, x1, z0, z1, notch } = basin
  const outline = (d: number): [number, number][] => {
    const [a, b, c, e] = [x0 - d, x1 + d, z0 - d, z1 + d]
    return [
      [a, c + notch],
      [a + notch, c + notch],
      [a + notch, c],
      [b - notch, c],
      [b - notch, c + notch],
      [b, c + notch],
      [b, e - notch],
      [b - notch, e - notch],
      [b - notch, e],
      [a + notch, e],
      [a + notch, e - notch],
      [a, e - notch],
    ]
  }
  const [inner, outer] = [outline(0), outline(0.17)]
  const lift = (p: [number, number], y: number): XYZ => [p[0], y, p[1]]
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12
    f.use('stone', 0xcfc6b2, f.vary(0.06))
    f.quad(lift(inner[i], 0.09), lift(inner[j], 0.09), lift(outer[j], 0.09), lift(outer[i], 0.09))
    f.quad(lift(outer[i], 0.09), lift(outer[j], 0.09), lift(outer[j], -0.05), lift(outer[i], -0.05))
    f.use('stone', 0x8d8878, f.vary(0.06))
    f.quad(lift(inner[j], 0.09), lift(inner[i], 0.09), lift(inner[i], 0.0), lift(inner[j], 0.0))
  }
}

// The broad cast-iron lamp of the avenues, by its outline in A46149.
function avenueLamp(f: Form) {
  const iron = 0x2a2b2a
  f.at(lamp.x, 0, lamp.z, 0, () => {
    f.use('stone', 0x5c5a55)
    f.lathe(
      0,
      0,
      [
        [-0.05, 0.5],
        [0.1, 0.5],
        [0.13, 0.47],
        [0.13, 0],
      ],
      8,
    )
    f.use('metal', iron)
    f.lathe(
      0,
      0,
      [
        [0.13, 0.44],
        [0.2, 0.42],
        [0.24, 0.36],
        [0.3, 0.3],
        [0.34, 0.31],
        [0.38, 0.27],
        [0.46, 0.21],
        [0.56, 0.185],
        [0.6, 0.2],
        [0.63, 0.2],
        [0.66, 0.165],
        [0.72, 0.15],
      ],
      24,
    )
    f.lathe(
      0,
      0,
      [
        [0.72, 0.135],
        [1.72, 0.115],
      ],
      48,
      0.05,
      16,
    )
    f.lathe(
      0,
      0,
      [
        [1.7, 0.12],
        [1.74, 0.145],
        [1.8, 0.15],
        [1.86, 0.125],
        [1.9, 0.12],
        [1.94, 0.14],
        [1.98, 0.135],
        [2.02, 0.105],
      ],
      24,
    )
    f.lathe(
      0,
      0,
      [
        [2.0, 0.1],
        [3.53, 0.078],
      ],
      48,
      0.05,
      16,
    )
    f.lathe(
      0,
      0,
      [
        [3.51, 0.08],
        [3.57, 0.11],
        [3.61, 0.1],
        [3.71, 0.12],
        [3.81, 0.155],
        [3.87, 0.165],
        [3.91, 0.1],
        [3.99, 0.07],
        [4.03, 0.1],
      ],
      24,
    )
    // Leaves on the foot and below the lantern.
    for (let i = 0; i < 8; i++)
      f.at(0, 0, 0, i * 45, () => {
        f.tube(
          [
            [0, 0.18, 0.41],
            [0, 0.32, 0.33],
            [0, 0.5, 0.215],
            [0, 0.64, 0.205],
          ],
          (t) => 0.028 - 0.012 * t,
          6,
        )
        f.tube(
          [
            [0, 3.66, 0.09],
            [0, 3.79, 0.15],
            [0, 3.84, 0.19],
          ],
          (t) => 0.018 - 0.008 * t,
          5,
        )
      })
    // Lantern: six leaning panes, a hood and a small crown.
    const n = 6
    const ring = (r: number, y: number): XYZ[] =>
      Array.from({ length: n }, (_, i) => [
        r * Math.sin((i * 2 * Math.PI) / n),
        y,
        r * Math.cos((i * 2 * Math.PI) / n),
      ])
    const [a, b] = [ring(0.15, 4.05), ring(0.25, 4.55)]
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      f.use('metal', iron)
      f.bar(a[i], b[i], 0.02)
      f.bar(a[i], a[j], 0.022)
      f.bar(b[i], b[j], 0.035)
      f.use('pane', 0xdfe6e2)
      f.quad(a[i], a[j], b[j], b[i])
    }
    f.use('stone', 0xe6e2d4)
    f.lathe(
      0,
      0,
      [
        [4.07, 0.03],
        [4.13, 0.055],
        [4.29, 0.06],
        [4.37, 0.02],
      ],
      12,
    )
    f.use('metal', iron)
    f.lathe(
      0,
      0,
      [
        [4.55, 0.27],
        [4.59, 0.27],
        [4.67, 0.17],
        [4.71, 0.12],
        [4.79, 0.11],
        [4.81, 0.13],
        [4.84, 0.06],
        [4.91, 0.03],
        [4.97, 0],
      ],
      18,
    )
  })
}

// A clipped yew, thin and dark, with sprigs that break its outline.
function yew(f: Form, x: number, z: number, r: number, h: number) {
  const wide = (t: number) => r * Math.min(1, 6 * t + 0.35) * (1 - t) ** 0.8
  f.use('wood', 0x1c2417)
  f.lathe(
    x,
    z,
    Array.from({ length: 13 }, (_, i) => [0.03 + (h * i) / 12, wide(i / 12) * 0.86]),
    16,
  )
  for (let i = 0; i < 5200; i++) {
    const t = 1 - Math.sqrt(f.random())
    const a = f.random() * 2 * Math.PI
    const swell = 1 + 0.07 * Math.sin(a * 3 + t * 9) + 0.05 * Math.sin(a * 5 - t * 21)
    const R = wide(t) * swell * (0.86 + 0.16 * f.random())
    const n = new Vector3(Math.cos(a), 0.45, Math.sin(a)).normalize()
    f.leaf(
      [x + R * Math.cos(a), 0.04 + t * h, z + R * Math.sin(a)],
      n,
      0.05 * f.vary(0.4),
      [0x3a4a2c, 0x46572f, 0x2f3d25, 0x55663a],
    )
  }
}

export function monacoGarden() {
  const f = new Form(6414)
  // Loose earth, heaped against the wall.
  const wallAt = (z: number) => (z > 0.1 ? -6.45 : -flank.face)
  const line: [number, number][] = []
  for (let i = 1; i < edge.length; i++)
    for (let k = 0; k < 6; k++) {
      const t = k / 6
      line.push([
        edge[i - 1][0] + (edge[i][0] - edge[i - 1][0]) * t,
        edge[i - 1][1] + (edge[i][1] - edge[i - 1][1]) * t,
      ])
    }
  line.push(edge[edge.length - 1])
  const height = (u: number, z: number, x: number) =>
    0.13 + 0.2 * u ** 0.7 + 0.035 * Math.sin(x * 7 + z * 5) * Math.sin(z * 8.3 - x * 3)
  const steps = 6
  for (let i = 1; i < line.length; i++)
    for (let k = 0; k < steps; k++) {
      const p = (j: number, t: number): XYZ => {
        const [x, z] = line[j]
        const X = x + (wallAt((line[i][1] + line[i - 1][1]) / 2) - x) * t
        return [X, height(t, z, X), z]
      }
      f.use('stone', 0x6d5a45, f.vary(0.14))
      f.quad(p(i - 1, k / steps), p(i, k / steps), p(i, (k + 1) / steps), p(i - 1, (k + 1) / steps))
    }
  for (let i = 1; i < edge.length; i++) {
    const [a, b] = [edge[i - 1], edge[i]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
    for (let d = 0.1; d < long;) {
      const r = 0.1 + 0.075 * f.random()
      const t = d / long
      tufa(
        f,
        a[0] + (b[0] - a[0]) * t + 0.05 * (f.random() - 0.5),
        a[1] + (b[1] - a[1]) * t,
        r * 1.25,
        0.25 + 0.12 * f.random(),
        turn + 40 * (f.random() - 0.5),
      )
      d += r * 2.05
    }
  }
  // Plant by plant from the photograph. The tall dracaena, the two agaves before it and
  // the jars stand where the lines of sight of A46149 and A45403 cross.
  agave(f, -6.75, 0.26, -0.46, 1.06, 30)
  agave(f, -6.72, 0.24, 0.42, 0.72, 20)
  agave(f, -7.55, 0.25, -8.75, 1.22, 28)
  agave(f, -7.75, 0.22, -7.35, 0.6, 18)
  dracaena(f, -6.64, 0.26, -1.07, 2.52, 0.72, -0.13)
  dracaena(f, -7.6, 0.26, -6.95, 2.55, 0.6)
  column(f, -6.75, 0.24, -2.3, 1.82, 0.075, 0.02, 40)
  column(f, -6.68, 0.24, -2.02, 1.22, 0.07, -0.03, 10)
  column(f, -6.86, 0.24, -2.12, 0.5, 0.06)
  column(f, -7.0, 0.24, -3.55, 0.92, 0.07, 0.42, 200)
  column(f, -7.05, 0.24, -3.75, 0.6, 0.065, 0.3, 215)
  column(f, -7.1, 0.24, -4.0, 0.42, 0.06, 0.1, 190)
  pads(f, -7.35, 0.22, -2.9, 3, 0.2)
  pads(f, -7.5, 0.22, -5.2, 4, 0.24)
  pads(f, -7.05, 0.22, 0.25, 2, 0.15)
  agave(f, -7.62, 0.22, -1.75, 0.32, 18)
  agave(f, -7.7, 0.22, -4.45, 0.36, 18)
  agave(f, -6.72, 0.22, 1.45, 0.3, 16)
  yew(f, -12.4, -0.3, 0.34, 1.52)
  fountain(f)
  avenueLamp(f)
  return f
}

// Where the low plants of the bed stand, for coursBeds.ts.
const scatter = (i: number, s: number) => {
  const v = Math.sin(i * 91.7 + s * 47.3) * 43758.5453
  return v - Math.floor(v)
}
export const bedding: { x: number; z: number; tall: boolean }[] = Array.from({ length: 58 }, (_, i) => {
  const z = 0.9 - 10.4 * ((i + 0.8 * scatter(i, 1)) / 58)
  const front = z > -1.7 ? -6.95 + 0.42 * (z - 0.9) : -8.0
  const tall = i % 7 === 3
  const u = tall ? 0.75 + 0.15 * scatter(i, 2) : 0.06 + 0.8 * scatter(i, 2)
  return { x: front + (-6.15 - front) * u, z, tall }
})
