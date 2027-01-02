import { chair } from '../../kit/furniture/index.ts'
import { grassPlot } from '../../plants/gardens.ts'
import { Color, Vector3 } from 'three'
import { lion } from './czechLion.ts'
import { sculpt, standing, type Limb } from './figure.ts'
import { Form, type XYZ } from './form.ts'
import { czechSite } from './plan.ts'

// Czechoslovakia, Josef Gočár. Fitted jointly to A45401S, A46201 and plate
// XCIII of the official report, about 2 px each. The origin lies on the axis
// under the prow, x runs right and z comes towards the visitor. The long
// exhibition hall behind is known only from the plan and slivers of its sides.
const v = new Vector3(),
  glass = new Color()
const cement = 0x9b9f9d,
  dark = 0x7f8385,
  bead = 0xd8d8d2,
  shadow = 0x1b1a18,
  bronze = 0xa89670
// Against the grey beside it, the glass sends back a third as much green as red (A45401S).
const coral = [0xa9502a, 0x9e4724, 0xb0582f, 0x943f20]
// Both prow faces fall back by this angle from the front.
const rake = 31.6
const slope = Math.cos((rake * Math.PI) / 180)
const body = { half: 3.52, arris: -1.55, back: -9 }
const hall = { half: 5.17, back: -31.5, height: 8.2 }
const foot = 0.27,
  // 32 courses on the pier and 23 on the walls beside it, counted on A45401S and A46201.
  course = 0.231

// Courses of coral glass, each leaning out over the one below. Coordinates
// run along a wall, as x from a to b.
function coralGlass(f: Form, a: number, b: number, y0: number, y1: number, z = 0) {
  const lip = 0.045
  // Dark backing, or the sun shines through the joints and dots the wall behind the pier.
  f.use('tile', 0x3a150a)
  f.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z])
  for (let j = Math.floor((y0 - foot) / course + 0.01); ; j++) {
    // The lowest course is cut where it meets a slab.
    const y = Math.max(y0, foot + j * course)
    if (y > y1 - 0.05) break
    const top = Math.min(y1, foot + (j + 1) * course)
    const n = Math.max(1, Math.round((b - a) / 0.44)),
      p = (b - a) / n
    // Every other course starts with a half piece, as shingles are laid (inferred: no plate is sharp
    // enough for the upright joints).
    const half = j % 2
    for (let i = 0; i < n + half; i++) {
      f.use('tile')
      const l = Math.max(a, a + (i - half / 2) * p) + 0.003,
        r = Math.min(b, a + (i + 1 - half / 2) * p) - 0.003
      const out = z + lip + 0.006 * f.random()
      // Rain washes the lip and leaves soot under the course above.
      const own = glass.set(coral[Math.floor(f.random() * 4)]).multiplyScalar(f.vary(0.05)),
        washed = [own.r, own.g, own.b] as XYZ,
        [m, k] = [0.52 + 0.3 * f.random(), 0.52 + 0.3 * f.random()],
        sooty = (t: number): XYZ => [own.r * t, own.g * t * 0.94, own.b * t * 0.9]
      const [A, B, C, D]: XYZ[] = [
        [l, y, out],
        [r, y, out],
        [r, top - 0.022, z + 0.008],
        [l, top - 0.022, z + 0.008],
      ]
      f.tri(A, B, C, undefined, undefined, [washed, washed, sooty(m)])
      f.tri(A, C, D, undefined, undefined, [washed, sooty(m), sooty(k)])
      f.use('tile', 0x4a1a0c)
      f.quad(
        [l, top - 0.022, z + 0.004],
        [r, top - 0.022, z + 0.004],
        [r, top, z + 0.004],
        [l, top, z + 0.004],
      )
      f.use('tile', 0x5a1c0c)
      f.quad([l, y, z], [r, y, z], [r, y, out], [l, y, out])
    }
    // Ends of the course show as a saw edge against the sky.
    f.use('tile', coral[1])
    f.tri([b, y, z], [b, top, z], [b, y, z + lip])
    f.tri([a, y, z], [a, y, z + lip], [a, top, z])
  }
}
// Grey stone-faced board with a pale bead let in near its edges.
function board(f: Form, a: number, b: number, y0: number, y1: number, z: number, thick: number) {
  f.use('stone', cement, 0.8)
  f.box((a + b) / 2, y0, z + thick / 2, b - a, y1 - y0, thick, 0.01)
}
// A face of the grey render from a to b in plan, clouded and stained as seen on both plates.
// `rain` darkens it down from its upper edge.
function stained(f: Form, a: [number, number], b: [number, number], y0: number, y1: number, rain = 0) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.max(2, Math.round(long / 0.34)),
    m = Math.max(2, Math.round((y1 - y0) / 0.32)),
    grey = new Color(cement),
    seed = 3.1 * a[0] + 1.7 * b[1] + y0
  const at = (i: number, j: number): XYZ => [
    a[0] + ((b[0] - a[0]) * i) / n,
    y0 + ((y1 - y0) * j) / m,
    a[1] + ((b[1] - a[1]) * i) / n,
  ]
  const tone = (i: number, j: number): XYZ => {
    const [x, y] = [(long * i) / n, y0 + ((y1 - y0) * j) / m]
    const cloud =
      Math.sin(1.9 * x + seed) * Math.sin(2.3 * y + 1.4 * x + seed) +
      0.6 * Math.sin(5.3 * x - 3.7 * y + seed)
    const run = Math.max(0, Math.sin(7.9 * x + 2 * seed) + 0.5 * Math.sin(17 * x + seed)) * (j / m) ** 2
    const t = 0.98 + 0.05 * cloud - rain * run
    return [grey.r * t, grey.g * t, grey.b * t * 0.97]
  }
  f.use('stucco', cement)
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      f.tri(at(i, j), at(i + 1, j), at(i + 1, j + 1), undefined, undefined, [
        tone(i, j),
        tone(i + 1, j),
        tone(i + 1, j + 1),
      ])
      f.tri(at(i, j), at(i + 1, j + 1), at(i, j + 1), undefined, undefined, [
        tone(i, j),
        tone(i + 1, j + 1),
        tone(i, j + 1),
      ])
    }
}
function beads(f: Form, z: number, lines: [number, number, number, number][]) {
  f.use('plaster', bead)
  for (const [x0, y0, x1, y1] of lines) f.bar([x0, y0, z], [x1, y1, z], 0.05, 0.03)
}

function prow(f: Form) {
  const long = body.half / slope
  // Solid mass under the cladding.
  f.use('stone', dark)
  const plan: [number, number][] = [
    [0, body.arris],
    [body.half, body.arris - body.half * Math.tan((rake * Math.PI) / 180)],
    [body.half, body.back],
    [-body.half, body.back],
    [-body.half, body.arris - body.half * Math.tan((rake * Math.PI) / 180)],
  ]
  prism(f, plan, 0, 8.3)
  for (const s of [-1, 1]) {
    // The left face runs towards the arris, the right face away from it.
    const back = (s * body.half * Math.sin((rake * Math.PI) / 180)) / slope
    const run = (d: number, e: number): [number, number] => (s > 0 ? [d, e] : [long - e, long - d])
    const start = s > 0 ? 0 : -body.half
    f.at(start, 0, body.arris + (s < 0 ? back : 0), -s * rake, () => {
      const cladding = (d: number, e: number, y0: number, y1: number) =>
        coralGlass(f, ...run(d, e), y0, y1)
      cladding(0, long, foot, 2.25)
      cladding(2.75, long, 2.15, 5.9)
      const [a, b] = run(0, 4.33),
        [c, d] = run(0, 2.94)
      board(f, a, b, 5.68, 8.2, 0, 0.2)
      board(f, c, d, 2.25, 5.7, 0, 0.2)
      const x = (v: number) => (s > 0 ? v : long - v)
      // Rough render within the beads, smooth stone in the margin round them.
      const render = (d: number, e: number, y0: number, y1: number) => {
        const [l, r] = run(d, e)
        stained(f, [l, 0.203], [r, 0.203], y0, y1)
      }
      render(0.3, 4.24, 5.9, 7.84)
      render(0.3, 2.66, 2.46, 5.9)
      beads(f, 0.2, [
        [x(0.42), 7.84, x(4.24), 7.84],
        [x(4.24), 5.86, x(4.24), 7.84],
        [x(0.42), 5.9, x(4.24), 5.9],
        [x(2.66), 2.46, x(2.66), 5.9],
        [x(0.42), 2.46, x(2.66), 2.46],
        [x(0.42), 2.46, x(0.42), 7.84],
      ])
    })
    // Side walls keep the same scheme as far as the low wings.
    const turn = body.arris - body.half * Math.tan((rake * Math.PI) / 180)
    const depth = turn - body.back
    f.at(s * body.half, 0, s > 0 ? turn : body.back, -s * 90, () => {
      coralGlass(f, 0, depth, foot, 5.9)
      board(f, s > 0 ? -0.08 : 0, s > 0 ? depth : depth + 0.08, 5.68, 8.2, 0, 0.2)
      stained(f, [0.1, 0.203], [depth - 0.1, 0.203], 5.9, 7.84)
      beads(f, 0.2, [
        [0.1, 7.84, depth - 0.1, 7.84],
        [0.1, 5.9, depth - 0.1, 5.9],
        [0.1, 5.9, 0.1, 7.84],
        [depth - 0.1, 5.9, depth - 0.1, 7.84],
      ])
    })
  }
  // Deep plain cornice, its front parallel to the two faces.
  const tip = -0.53,
    wide = 4.33
  const eaves: [number, number][] = [
    [0, tip],
    [wide, tip - wide * Math.tan((rake * Math.PI) / 180)],
    [wide, body.back + 0.02],
    [-wide, body.back + 0.02],
    [-wide, tip - wide * Math.tan((rake * Math.PI) / 180)],
  ]
  f.use('stone', cement, 0.97)
  prism(f, eaves, 8.18, 9.12)
  // Its faces have weathered in runs down from the zinc.
  const face = eaves.map(([x, z]): [number, number] => [x * 1.0008, z + 0.004])
  stained(f, face[0], face[1], 8.18, 9.12, 0.09)
  stained(f, face[4], face[0], 8.18, 9.12, 0.09)
  stained(f, face[1], face[2], 8.18, 9.12, 0.09)
  stained(f, face[3], face[4], 8.18, 9.12, 0.09)
  f.use('plaster', 0xc6c2b6)
  prism(
    f,
    eaves.map(([x, z]) => [x * 0.985, z * 0.97 - 0.12]),
    9.1,
    9.135,
  )
  f.use('metal', 0x6f7172)
  for (let i = 0; i < 5; i++) {
    const [a, b] = [eaves[i], eaves[(i + 1) % 5]]
    if (i !== 2) f.bar([a[0], 9.125, a[1]], [b[0], 9.125, b[1]], 0.05, 0.02)
  }
  // Pier of the same glass on the arris, running back above the roof.
  f.at(0, 0, -0.38, 0, () => coralGlass(f, -0.335, 0.335, 2.24, 9.78))
  for (const s of [-1, 1]) f.at(s * 0.335, 0, -0.38, -s * 90, () => sidePier(f, s))
  f.use('stone', cement)
  f.box(0, 9.78, -1.2, 0.78, 0.53, 1.92, 0.012)
  // Low plinth, broken forward around the arms of the republic.
  f.use('stone', cement, 0.96)
  prism(
    f,
    [
      [-3.62, -0.6],
      [3.62, -0.6],
      [3.62, -5],
      [-3.62, -5],
    ],
    0,
    foot,
  )
  f.box(0, 0, -0.93, 2.14, 2.25, 0.72, 0.012)
  f.use('stone', cement, 1.04)
  lion(f, -0.57)
}
function sidePier(f: Form, s: number) {
  if (s > 0) coralGlass(f, 0, 1.75, 2.24, 9.78)
  else coralGlass(f, -1.75, 0, 2.24, 9.78)
}
// Upright prism over a plan of [x, z], listed with the outside on the right.
function prism(f: Form, plan: [number, number][], y0: number, y1: number) {
  const area = plan.reduce((t, [x, z], i) => {
    const [X, Z] = plan[(i + 1) % plan.length]
    return t + x * Z - X * z
  }, 0)
  const p = area < 0 ? [...plan].reverse() : plan
  for (let i = 0; i < p.length; i++) {
    const [a, b] = [p[(i + 1) % p.length], p[i]]
    f.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]])
  }
  for (let i = 1; i < p.length - 1; i++) {
    const at = (k: number, y: number): XYZ => [p[k][0], y, p[k][1]]
    f.tri(at(0, y1), at(i + 1, y1), at(i, y1))
    f.tri(at(0, y0), at(i, y0), at(i + 1, y0))
  }
}

// "Le Génie" by Jan Štursa, a youth lifting a branch above his head.
function genius(f: Form) {
  const pose: Limb[] = [
    [[0.03, 0.525, 0], [-0.015, 0.63, 0.01], 0.054, 0.052],
    [[-0.015, 0.63, 0.01], [-0.03, 0.745, 0.02], 0.052, 0.066],
    [[-0.095, 0.815, 0.012], [0.055, 0.795, 0.012], 0.034, 0.034],
    [[-0.025, 0.745, 0.02], [-0.02, 0.805, 0.012], 0.066, 0.05],
    [[-0.015, 0.81, 0.012], [-0.008, 0.88, 0.02], 0.026, 0.024],
    [[-0.003, 0.915, 0.035], [0, 0.96, 0.016], 0.034, 0.045],
    [[-0.095, 0.82, 0.01], [-0.215, 1.02, 0.03], 0.028, 0.021],
    [[-0.215, 1.02, 0.03], [-0.205, 1.26, 0.05], 0.021, 0.013],
    [[-0.205, 1.26, 0.05], [-0.2, 1.29, 0.055], 0.016, 0.011],
    [[0.055, 0.8, 0.01], [0.2, 0.825, 0.05], 0.027, 0.02],
    [[0.2, 0.825, 0.05], [0.37, 0.91, 0.1], 0.019, 0.012],
    [[0.37, 0.91, 0.1], [0.4, 0.955, 0.11], 0.012, 0.007],
    [[0.055, 0.51, 0], [0.038, 0.29, 0.03], 0.047, 0.031],
    [[0.038, 0.29, 0.03], [0.012, 0.05, 0], 0.036, 0.017],
    [[0.012, 0.02, -0.01], [0.02, 0.012, 0.06], 0.018, 0.012],
    [[-0.01, 0.51, -0.01], [-0.085, 0.325, 0.005], 0.046, 0.031],
    [[-0.085, 0.325, 0.005], [-0.16, 0.13, -0.09], 0.035, 0.017],
    [[-0.16, 0.12, -0.1], [-0.158, 0.085, -0.04], 0.018, 0.012],
  ]
  const y = 10.36,
    size = 2.38,
    z = -0.75
  f.use('metal', 0x93805a)
  sculpt(f, pose, [0, y, z], size, 0.0105)
  // Wedge of bronze rock under the trailing foot.
  f.use('metal', bronze)
  f.slab(
    [
      [-0.5, 10.31],
      [0.22, 10.31],
      [0.16, 10.38],
      [-0.42, 10.57],
      [-0.52, 10.5],
    ],
    z - 0.42,
    0.72,
    [],
    true,
  )
  const branch: XYZ[] = [
    [-0.72, 13.36, z + 0.1],
    [-0.45, 13.44, z + 0.13],
    [-0.2, 13.36, z + 0.15],
    [0.02, 13.02, z + 0.16],
  ]
  f.use('metal', bronze)
  f.tube(branch, 0.014, 5)
  for (let i = 0; i < 60; i++) {
    const t = 0.3 + 2.6 * f.random(),
      k = Math.min(2, Math.floor(t)),
      q = t - k
    const [a, b] = [branch[k], branch[k + 1]]
    f.leaf(
      [
        a[0] + (b[0] - a[0]) * q,
        a[1] + (b[1] - a[1]) * q + 0.05 * (f.random() - 0.5),
        a[2] + 0.08 * (f.random() - 0.5),
      ],
      v.set(f.random() - 0.5, -0.4, f.random() - 0.5).normalize(),
      0.09,
      [0x6f6040, 0x857450, 0x5a4d33],
    )
  }
}

// Low wings carry the name over glazed bronze doors. The left one ends in an
// open porch towards the river.
function wings(f: Form) {
  const front = -3.75,
    out = 7.05
  const leaf = (x: number, w: number, y0 = 0.15, y1 = 2.1) => {
    f.use('metal', bronze)
    for (const d of [-1, 1]) f.box(x + (d * (w - 0.07)) / 2, y0, 0, 0.07, y1 - y0, 0.06)
    for (const [y, h] of [
      [y0, 0.32],
      [y0 + 1.05, 0.05],
      [y1 - 0.08, 0.08],
    ])
      f.box(x, y, 0, w, h, 0.05)
    f.use('glass', 0x23211d)
    f.box(x, y0 + 0.3, -0.01, w - 0.1, y1 - y0 - 0.36, 0.012)
    f.use('metal', 0xb09a68)
    f.box(x + w * 0.3, y0 + 0.95, 0.05, 0.03, 0.24, 0.03)
  }
  for (const s of [-1, 1]) {
    const mid = (s * (body.half + out)) / 2
    f.use('stone', cement)
    f.box(mid, 2.43, (front + body.back) / 2, out - body.half, 0.72, front - body.back, 0.012)
    f.use('stone', cement, 0.9)
    f.box(mid, 0, (front + body.back) / 2 + 0.2, out - body.half, 0.14, front - body.back + 0.4, 0.01)
  }
  // Entrance on the right, its middle leaves folded open.
  f.use('stone', shadow)
  f.box(5.05, 0.14, -7, 3, 2.29, 3.9)
  f.at(0, 0, front - 0.32, 0, () => {
    leaf(4.05, 0.5)
    leaf(5.85, 0.62)
    f.use('metal', bronze)
    f.box(4.95, 2.1, 0, 2.85, 0.1, 0.09)
    f.use('stone', cement)
    f.box(6.62, 0.14, -0.3, 0.86, 2.29, 0.9)
    f.box(3.68, 0.14, -0.1, 0.24, 2.29, 0.3)
  })
  f.at(0, 0, front - 0.32, 0, () => {
    for (const x of [-3.87, -4.38, -4.94, -5.36]) leaf(x, x < -5.2 ? 0.3 : 0.5)
    f.use('metal', bronze)
    f.box(-4.6, 2.1, 0, 2, 0.32, 0.09)
  })
  f.use('stone', shadow)
  f.box(-4.55, 0.14, -7, 2, 2.29, 4)
  // Leaning end piers of the porch.
  f.use('stone', dark)
  for (const z of [front - 0.25, body.back + 0.25]) {
    f.bar([-5.62, 0.14, z], [-6.05, 2.45, z], 0.3, 0.3)
    f.bar([-6.95, 0.14, z], [-6.85, 2.45, z], 0.24, 0.3)
  }
}

// Exhibition hall. Its sides keep the prow's grey boards in long panels.
function gallery(f: Form) {
  const length = body.back - hall.back,
    mid = (body.back + hall.back) / 2
  f.use('stone', dark)
  f.box(0, 0, mid, 2 * hall.half - 0.3, hall.height, length - 0.1)
  f.use('stone', cement, 0.97)
  f.box(0, hall.height, mid, 2 * hall.half + 0.1, 0.72, length + 0.1, 0.012)
  f.box(0, 0, mid, 2 * hall.half + 0.06, foot, length, 0.012)
  const bays = 7,
    p = length / bays
  for (const s of [-1, 1])
    f.at(s * (hall.half - 0.15), 0, s > 0 ? body.back : hall.back, -s * 90, () => {
      for (let i = 0; i < bays; i++) {
        const [a, b] = [i * p + 0.06, (i + 1) * p - 0.06]
        coralGlass(f, a, b, foot, 2.1, 0.02)
        board(f, a, b, 2.15, 6.1, 0, 0.14)
        beads(f, 0.14, [
          [a + 0.2, 2.35, b - 0.2, 2.35],
          [a + 0.2, 5.9, b - 0.2, 5.9],
          [a + 0.2, 2.35, a + 0.2, 5.9],
          [b - 0.2, 2.35, b - 0.2, 5.9],
        ])
        f.use('glass', 0x3a4446)
        f.box((a + b) / 2, 6.3, 0.02, b - a, 1.6, 0.03)
        f.use('metal', 0x5d5f5e)
        for (let k = 0; k <= 5; k++) f.box(a + ((b - a) * k) / 5, 6.3, 0.05, 0.05, 1.6, 0.05)
        for (const y of [6.28, 7.1, 7.86]) f.box((a + b) / 2, y, 0.05, b - a, 0.05, 0.05)
      }
    })
  for (const z of [body.back + 0.02, hall.back + 0.05]) {
    f.use('stone', cement)
    f.box(0, 0, z, 2 * hall.half - 0.04, hall.height, 0.1)
  }
}

// Flat pale roof and glazed west end, seen only from the air: a deep band over
// three broad piers, two tall lights between them and a low porch in front.
// Joints, glazing bars and the porch posts are inferred.
function above(f: Form) {
  const top = hall.height + 0.72,
    pale = 0xc6c2b6,
    w = hall.half + 0.05
  // Mineral felt in metre-wide strips, inside a turned-up edge.
  const strips = (x0: number, x1: number, from: number, to: number, y: number) => {
    const n = Math.round((from - to) / 1)
    for (let i = 0; i < n; i++) {
      const [a, b] = [from - ((from - to) * i) / n, from - ((from - to) * (i + 1)) / n]
      f.use('plaster', pale, f.vary(0.055))
      const lap = 0.012
      f.quad([x0, y + lap, a], [x1, y + lap, a], [x1, y, b], [x0, y, b])
    }
  }
  const step = -14
  strips(-w + 0.16, w - 0.16, body.back - 0.02, step, top + 0.05)
  strips(-w + 0.16, w - 0.16, step, hall.back + 0.12, top + 0.015)
  f.use('metal', 0x7d807f)
  f.box(0, top, step, 2 * w - 0.3, 0.1, 0.09, 0.01)
  for (const s of [-1, 1])
    f.box(
      s * (w - 0.08),
      top - 0.01,
      (body.back + hall.back) / 2,
      0.15,
      0.12,
      body.back - hall.back,
      0.012,
    )
  f.box(0, top - 0.01, hall.back + 0.06, 2 * w, 0.12, 0.15, 0.012)
  for (const [x, z] of [
    [-3.1, -18],
    [2.6, -26],
  ]) {
    f.use('metal', 0x5b5f5f)
    f.lathe(
      x,
      z,
      [
        [top, 0.09],
        [top + 0.5, 0.09],
        [top + 0.5, 0.16],
        [top + 0.56, 0.16],
        [top + 0.6, 0],
      ],
      14,
    )
  }
  f.at(0, 0, hall.back, 180, () => {
    const h = 7.3
    f.use('stone', 0xc9c8c3)
    f.box(0, h, 0.12, 2 * w, top - h - 0.02, 0.3, 0.014)
    for (const x of [-1, 0, 1]) f.box(x * (hall.half - 0.55), 0, 0.09, 1.1, h, 0.3, 0.014)
    const wide = hall.half - 0.55 - 1.1
    for (const s of [-1, 1]) {
      const x = (s * (hall.half - 0.55)) / 2
      f.use('glass', 0x262e30)
      f.box(x, 3.1, 0.01, wide, h - 3.1, 0.02)
      f.use('metal', 0x5d5f5e)
      for (let i = 0; i <= 5; i++) f.box(x + wide * (i / 5 - 0.5), 3.1, 0.04, 0.055, h - 3.1, 0.06)
      for (let i = 0; i <= 5; i++) f.box(x, 3.1 + ((h - 3.16) * i) / 5, 0.04, wide, 0.05, 0.05)
      coralGlass(f, x - wide / 2, x + wide / 2, foot, 2.4, 0.02)
    }
    // Porch. A45414S was taken from beside it and shows no part of it.
    f.use('stone', cement)
    f.box(0, 2.43, 1.05, 5.6, 0.6, 2, 0.012)
    f.use('plaster', pale)
    f.box(0, 3.03, 1.05, 5.3, 0.02, 1.7)
    f.use('stone', dark)
    for (const x of [-2.5, -0.95, 0.95, 2.5]) f.box(x, 0.14, 1.8, 0.28, 2.29, 0.28, 0.012)
    f.use('stone', cement, 0.9)
    f.box(0, 0, 1.15, 5.8, 0.14, 2.3, 0.012)
  })
}

// The older fountain in front, white marble on four clustered columns.
function fountain(f: Form) {
  const { x, z } = czechSite.fountain
  // Buff and weathered beside the paler figure (A45401S).
  const marble = 0xcabca4
  f.at(x, 0, z, 45, () => {
    const half = 1.52
    f.use('plaster', marble)
    for (let k = 0; k < 4; k++)
      f.at(0, 0, 0, k * 90, () => {
        const d = half
        f.use('plaster', marble)
        f.box(0, 0, d - 0.17, 2 * d, 0.2, 0.34, 0.02)
        f.box(0, 0.2, d - 0.21, 2 * d - 0.08, 0.27, 0.22, 0.012)
        f.box(0, 0.47, d - 0.19, 2 * d - 0.04, 0.06, 0.28, 0.02)
        f.box(0, 0.53, d - 0.17, 2 * d + 0.04, 0.13, 0.38, 0.035)
        // Corner blocks under the bowls.
        f.box(d - 0.24, 0, d - 0.24, 0.5, 0.52, 0.5, 0.02)
        bowl(f, d - 0.22, 0.66, d - 0.22)
      })
    f.use('glass', 0x2c332b)
    f.quad([-1.3, 0.4, 1.3], [1.3, 0.4, 1.3], [1.3, 0.4, -1.3], [-1.3, 0.4, -1.3])
  })
  f.at(x, 0, z, 12, () => {
    f.use('stone', marble)
    f.box(0, 0.3, 0, 1.5, 0.32, 1.5, 0.02)
    f.box(0, 0.62, 0, 1.12, 0.2, 1.12, 0.02)
    f.box(0, 0.82, 0, 0.3, 1.32, 0.3, 0.01)
    f.box(0, 0.82, 0, 0.84, 0.08, 0.84, 0.015)
    for (const [i, j] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      f.lathe(
        i * 0.29,
        j * 0.29,
        [
          [0.9, 0.125],
          [0.93, 0.125],
          [0.95, 0.105],
          [0.97, 0.098],
          [1.5, 0.092],
          [1.92, 0.086],
          [1.93, 0.1],
          [1.96, 0.1],
          [1.97, 0.088],
          [2.02, 0.09],
          [2.08, 0.135],
          [2.12, 0.135],
        ],
        16,
      )
      // A mask looks out over each capital.
      f.ball(i * 0.36, 2.03, j * 0.36, 0.075, 26, [marble, 0xdcd2bf], 0.045)
    }
    f.use('stone', marble)
    f.box(0, 2.08, 0, 0.8, 0.12, 0.8, 0.012)
    f.box(0, 2.2, 0, 0.94, 0.06, 0.94, 0.02)
    f.box(0, 2.26, 0, 0.9, 0.05, 0.9, 0.012)
    const pose = standing(
      [
        [-0.2, 0.93, 0.015],
        [0.2, 0.935, 0.015],
      ],
      [
        [-0.075, 0.985, -0.01],
        [0.075, 0.99, -0.01],
      ],
      0,
      -0.012,
      1.12,
    )
    // Heavy hair gathered by the raised arms, and a stump behind the legs.
    for (let i = 0; i < 13; i++) {
      const a = (i / 12) * Math.PI
      pose.push([
        [0.1 * Math.cos(a), 0.945 + 0.045 * Math.sin(a), -0.02],
        [0.125 * Math.cos(a), 0.925 + 0.055 * Math.sin(a), 0.015],
        0.05,
        0.036,
      ])
    }
    pose.push(
      [[0.02, 0.02, -0.09], [0.075, 0.33, -0.075], 0.075, 0.035],
      [[-0.1, 0.005, 0.02], [0.11, 0.005, 0], 0.045, 0.05],
      [[-0.03, 0.012, 0.09], [0.06, 0.004, -0.11], 0.04, 0.045],
    )
    f.use('stone', 0xddd3be)
    sculpt(f, pose, [0, 2.36, 0], 1.98, 0.0115)
  })
}
function bowl(f: Form, x: number, y: number, z: number) {
  f.use('stone', 0xd8ccb6)
  f.box(x, y, z, 0.24, 0.05, 0.24, 0.01)
  f.lathe(
    x,
    z,
    [
      [y + 0.05, 0.1],
      [y + 0.08, 0.06],
      [y + 0.12, 0.06],
      [y + 0.15, 0.13],
      [y + 0.22, 0.2],
      [y + 0.29, 0.235],
      [y + 0.31, 0.25],
      [y + 0.33, 0.25],
      [y + 0.33, 0.21],
      [y + 0.3, 0],
    ],
    20,
    0.03,
    10,
  )
}
// Outline of the pointed bed, each side drawn in a little.
function bed(): [number, number][] {
  const { x, z } = czechSite.fountain
  return Array.from({ length: 24 }, (_, i) => {
    const t = (i % 6) / 6,
      a = (Math.floor(i / 6) * Math.PI) / 2,
      b = a + Math.PI / 2,
      r = czechSite.lawn * (1 - 0.1 * Math.sin(Math.PI * t))
    return [
      x + r * (Math.sin(a) * (1 - t) + Math.sin(b) * t),
      z + r * (Math.cos(a) * (1 - t) + Math.cos(b) * t),
    ]
  })
}
const rise = 0.45
export function czechLawn() {
  const { x, z } = czechSite.fountain
  const edge = bed()
  // The bank falls evenly from the basin to the outline.
  const height = (px: number, pz: number) => {
    const a = (Math.atan2(px - x, pz - z) + 2 * Math.PI) % (Math.PI / 2)
    const reach = (czechSite.lawn * Math.SQRT1_2 * 0.93) / Math.cos(a - Math.PI / 4)
    return 0.075 + rise * Math.max(0, 1 - Math.hypot(px - x, pz - z) / reach)
  }
  grassPlot('czech-lawn', edge, height)
}
function lawn(f: Form) {
  const { x, z } = czechSite.fountain
  const edge = bed()
  // Turf under the blades, closing the bed down to the walk.
  f.use('stone', 0x59643a)
  for (let k = 0; k < edge.length; k++) {
    const [a, b] = [edge[k], edge[(k + 1) % edge.length]]
    f.quad([a[0], -0.1, a[1]], [b[0], -0.1, b[1]], [b[0], 0.05, b[1]], [a[0], 0.05, a[1]])
    f.tri([x, 0.05 + rise, z], [a[0], 0.05, a[1]], [b[0], 0.05, b[1]])
  }
  // Thin iron stakes with a wire between them.
  f.use('metal', 0x34332f)
  for (let k = 0; k < edge.length; k += 2) {
    const [a, b] = [edge[k], edge[(k + 2) % edge.length]]
    f.tube(
      [
        [a[0], 0, a[1]],
        [a[0], 0.34, a[1]],
      ],
      0.009,
      5,
    )
    f.bar([a[0], 0.32, a[1]], [b[0], 0.32, b[1]], 0.006)
  }
}
// Sales kiosk under a flat canopy, seen at the left of A46201. Its name hangs
// from src/kit/signs/places.ts. The plate cuts off the left end of the canopy.
function kiosk(f: Form) {
  const { x, z } = czechSite.kiosk
  f.use('plaster', 0xdedbd2)
  f.box(x, 0.12, z, 1.7, 2, 1.7, 0.01)
  f.use('stone', shadow)
  f.box(x + 0.43, 1.0, z + 0.86, 0.8, 1.1, 0.02)
  f.use('wood', 0xcfc8b8)
  f.box(x + 0.21, 0.97, z + 0.95, 1.32, 0.04, 0.24)
  f.use('wood', 0x4a3324)
  f.box(x, 0.02, z, 1.86, 0.1, 1.86)
  for (const s of [-1, 1]) for (const d of [-1, 1]) f.box(x + s * 0.93, 0, z + d * 0.93, 0.09, 2.2, 0.09)
  f.use('plaster', 0xd9d7d0)
  f.box(x + 0.12, 2.14, z, 3.38, 0.3, 2.5, 0.01)
  f.use('wood', 0x4a3324)
  for (let i = 0; i < 11; i++) f.box(x - 1.43 + i * 0.31, 2.08, z, 0.05, 0.07, 2.4)
  // Round bed at the foot of a mast beside it.
  const [u, w] = [x + 0.85, z + 2.9]
  f.use('stone', 0xb5ab99)
  f.lathe(
    u,
    w,
    [
      [0, 0.75],
      [0.12, 0.75],
      [0.14, 0.7],
      [0.12, 0.62],
      [0.1, 0],
    ],
    28,
  )
  f.use('wood', 0x6b655b)
  f.lathe(
    u,
    w,
    [
      [0, 0.07],
      [9.5, 0.045],
    ],
    10,
  )
}
// Two folding chairs by the south wall.
export function czechChairs() {
  chair('slat', 2.35, 10, 200, 0)
  chair('slat', 2.85, 9.95, 110, 0)
}
export function czechPavilion() {
  const f = new Form(6812)
  prow(f)
  genius(f)
  wings(f)
  gallery(f)
  above(f)
  fountain(f)
  lawn(f)
  kiosk(f)
  return f
}
