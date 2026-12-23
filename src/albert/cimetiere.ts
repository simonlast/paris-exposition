import { Vector3 } from 'three'
import { Form, letters, type XYZ } from '../cours/form.ts'
import { guimardChapel } from './cimetiereChapel.ts'
import { eastGate, fences, westGate } from './cimetiereGates.ts'
import { alley, north } from './cimetierePlan.ts'
import pall from './pall.json' with { type: 'json' }
import scroll from './scroll.json' with { type: 'json' }

// The graveyard behind the village church. The tombs along the alley stand as A45615S and
// A45616S show them, those by the east gate as on ministry notice 00159200. Where only the
// plan draws a grave it is a plain slab with a low stone at its head.
const black = 0x26282a
const dark = 0x34363a
const grey = 0x83857f
const pale = 0xb9b5a8
const white = 0xd0ccc1

// Polished granite, and stone as the saw left it.
const polished = (f: Form, colour: number) => f.use('glaze', colour, f.vary(0.03))
const sawn = (f: Form, colour: number) => f.use('stone', colour, f.vary(0.04))
type Box = [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number]
const lay = (f: Form, [x0, x1, y0, y1, z0, z1]: Box, arris = 0.008) =>
  f.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, arris)
// A block whose top is smaller than its foot.
function taper(f: Form, [x0, x1, y0, y1, z0, z1]: Box, inX: number, inZ: number) {
  const low: XYZ[] = [
    [x0, y0, z1],
    [x1, y0, z1],
    [x1, y0, z0],
    [x0, y0, z0],
  ]
  const high: XYZ[] = [
    [x0 + inX, y1, z1 - inZ],
    [x1 - inX, y1, z1 - inZ],
    [x1 - inX, y1, z0 + inZ],
    [x0 + inX, y1, z0 + inZ],
  ]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    f.quad(low[i], low[j], high[j], high[i])
  }
  f.quad(high[0], high[1], high[2], high[3])
}
// Cast a section across the grave and run it from z0 to z1.
const run = (f: Form, line: [number, number][], z0: number, z1: number) =>
  f.slab(line, z0, z1 - z0, [], true)

// The slab in the ground before every grave, along the alley.
const step = (f: Form, x0: number, x1: number, z0: number, z1: number) => {
  sawn(f, pale)
  lay(f, [x0, x1, -0.05, 0.05, z0, z1], 0.006)
}
const earth = (f: Form, b: Box) => {
  f.use('stone', 0x3a3026)
  lay(f, b, 0)
}

// Each grave of the north row: x from its middle, z from the edge of the alley, negative to
// its head at the hedge.
const rows: ((f: Form) => void)[] = [
  // A long polished prism.
  (f) => {
    step(f, -0.72, 0.72, -2.55, 0)
    sawn(f, grey)
    lay(f, [-0.62, 0.62, 0.05, 0.42, -2.45, -0.12])
    polished(f, dark)
    run(
      f,
      [
        [-0.5, 0.42],
        [0.5, 0.42],
        [0.5, 0.72],
        [0.24, 0.98],
        [-0.24, 0.98],
        [-0.5, 0.72],
      ],
      -2.35,
      -0.2,
    )
  },
  // A heavy polished tomb with a trough of small flowers at its foot.
  (f) => {
    step(f, -0.74, 0.74, -2.6, 0)
    polished(f, black)
    run(
      f,
      [
        [-0.68, 0.05],
        [0.68, 0.05],
        [0.68, 0.92],
        [0.3, 1.05],
        [-0.3, 1.05],
        [-0.68, 0.92],
      ],
      -2.3,
      -0.36,
    )
    f.use('glaze', 0x515458)
    run(
      f,
      [
        [-0.7, 0.86],
        [-0.66, 0.92],
        [-0.3, 1.06],
        [0.3, 1.06],
        [0.66, 0.92],
        [0.7, 0.86],
      ],
      -2.34,
      -0.3,
    )
    polished(f, 0x6d7073)
    trough(f, -0.7, 0.62, 0.05, 0.64, -0.3, -0.02)
  },
  canopy,
  // A low dark slab on a high grey kerb.
  (f) => {
    step(f, -0.74, 0.74, -2.6, 0)
    sawn(f, grey)
    lay(f, [-0.68, 0.68, 0.05, 0.3, -2.45, -0.1])
    polished(f, black)
    taper(f, [-0.56, 0.56, 0.3, 0.47, -2.3, -0.32], 0.05, 0.05)
    sawn(f, grey)
    lay(f, [-0.5, 0.5, 0.3, 0.95, -2.44, -2.26])
  },
  (f) => {
    step(f, -0.86, 0.02, -0.2, 0.02)
    step(f, 0.05, 0.84, -0.2, 0.0)
  },
  // A kerb with a flower pot and a small white gable.
  (f) => {
    step(f, -0.72, 0.72, -2.55, 0)
    sawn(f, grey)
    lay(f, [-0.66, -0.4, 0.05, 0.44, -2.3, -0.12])
    lay(f, [0.4, 0.66, 0.05, 0.3, -2.3, -0.12])
    lay(f, [-0.4, 0.4, 0.05, 0.24, -2.3, -0.12])
    f.use('stone', white)
    f.at(0, 0, 0, 0, () =>
      run(
        f,
        [
          [0.05, 0.24],
          [0.62, 0.24],
          [0.62, 0.36],
          [0.05, 0.88],
        ],
        -0.95,
        -0.2,
      ),
    )
    sawn(f, white)
    lay(f, [-0.5, 0.5, 0.05, 1.0, -2.45, -2.27])
  },
  plain(0.62, grey),
  plain(0.8, pale),
  plain(0.55, grey),
  plain(0.7, pale),
]
// What the plan alone shows: a slab between two kerbs, and a low stone at the head.
function plain(high: number, colour: number) {
  return (f: Form) => {
    step(f, -0.72, 0.72, -2.55, 0)
    sawn(f, colour)
    lay(f, [-0.64, 0.64, 0.05, 0.2, -2.35, -0.12], 0.012)
    taper(f, [-0.54, 0.54, 0.2, 0.32, -2.2, -0.24], 0.03, 0.03)
    lay(f, [-0.52, 0.52, 0.05, high, -2.5, -2.33], 0.012)
  }
}
function trough(
  f: Form,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  wall = 0.05,
) {
  lay(f, [x0, x1, y0, y1, z1 - wall, z1], 0.006)
  lay(f, [x0, x1, y0, y1, z0, z0 + wall], 0.006)
  lay(f, [x0, x0 + wall, y0, y1, z0 + wall, z1 - wall], 0)
  lay(f, [x1 - wall, x1, y0, y1, z0 + wall, z1 - wall], 0)
  earth(f, [x0 + wall, x1 - wall, y0, y1 - 0.05, z0 + wall, z1 - wall])
}

// The tomb under a stone pall: a dark chest, four posts, and the cloth that hangs over them.
// Behind it stands a wide dark stone with a low gable.
function canopy(f: Form) {
  step(f, -0.74, 0.74, -2.6, 0)
  polished(f, dark)
  lay(f, [-0.66, 0.66, 0.05, 0.96, -2.05, -0.28], 0.012)
  sawn(f, 0x5a5c5c)
  trough(f, -0.7, 0.1, 0.05, 0.5, -0.27, -0.02)
  const mid = -1.08
  for (const x of [-0.5, 0.5])
    for (const z of [-0.67, 0.67]) {
      polished(f, 0x3a3c3f)
      f.lathe(
        x,
        mid + z,
        [
          [0.96, 0.13],
          [1.02, 0.13],
          [1.05, 0.112],
          [2.36, 0.108],
        ],
        18,
      )
    }
  // The pall, both faces, with the thickness of the stone at its hem.
  const { across: m, along: n, points } = pall
  const thick = 0.022
  const p = (i: number, j: number): XYZ => {
    const k = (j * m + i) * 3
    return [points[k] / 1000, points[k + 1] / 1000, mid + points[k + 2] / 1000]
  }
  const normals: Vector3[] = []
  const [u, v] = [new Vector3(), new Vector3()]
  for (let j = 0; j < n; j++)
    for (let i = 0; i < m; i++) {
      const [a, b] = [p(Math.max(0, i - 1), j), p(Math.min(m - 1, i + 1), j)]
      const [c, d] = [p(i, Math.max(0, j - 1)), p(i, Math.min(n - 1, j + 1))]
      normals.push(
        v
          .set(d[0] - c[0], d[1] - c[1], d[2] - c[2])
          .cross(u.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]))
          .normalize()
          .clone(),
      )
    }
  const out = (i: number, j: number): XYZ => {
    const [x, y, z] = p(i, j),
      w = normals[j * m + i]
    return [x + w.x * thick, y + w.y * thick, z + w.z * thick]
  }
  polished(f, 0x303235)
  const N = (i: number, j: number) => normals[j * m + i]
  const B = (i: number, j: number) => N(i, j).clone().negate()
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < m - 1; i++) {
      f.tri(out(i, j), out(i, j + 1), out(i + 1, j + 1), [N(i, j), N(i, j + 1), N(i + 1, j + 1)])
      f.tri(out(i, j), out(i + 1, j + 1), out(i + 1, j), [N(i, j), N(i + 1, j + 1), N(i + 1, j)])
      f.tri(p(i, j), p(i + 1, j + 1), p(i, j + 1), [B(i, j), B(i + 1, j + 1), B(i, j + 1)])
      f.tri(p(i, j), p(i + 1, j), p(i + 1, j + 1), [B(i, j), B(i + 1, j), B(i + 1, j + 1)])
    }
  const hem = (i: number, j: number, k: number, l: number) => {
    f.quad(p(i, j), p(k, l), out(k, l), out(i, j))
    f.quad(out(i, j), out(k, l), p(k, l), p(i, j))
  }
  for (let i = 0; i < m - 1; i++) {
    hem(i, 0, i + 1, 0)
    hem(i, n - 1, i + 1, n - 1)
  }
  for (let j = 0; j < n - 1; j++) {
    hem(0, j, 0, j + 1)
    hem(m - 1, j, m - 1, j + 1)
  }
  // The wreath that leans against its foot, on the side of the chapel.
  f.use('metal', 0x5b5a3c)
  f.at(0.05, 0.98, -0.3, 0, () =>
    f.tube(
      Array.from({ length: 29 }, (_, i): XYZ => [
        0.2 * Math.cos((i * Math.PI) / 14),
        0.2 + 0.2 * Math.sin((i * Math.PI) / 14),
        0.02,
      ]),
      0.036,
      8,
    ),
  )
  polished(f, black)
  f.at(-0.92, 0, -2.42, 0, () => {
    f.slab(
      [
        [-0.98, 0.05],
        [1.0, 0.05],
        [1.0, 2.26],
        [-0.7, 2.44],
        [-0.98, 2.36],
      ],
      -0.13,
      0.26,
      [],
      true,
    )
    sawn(f, grey)
    f.box(0.32, 0.05, 0.2, 1.34, 1.1, 0.16, 0.012)
  })
}

// South of the alley the graves lie along it. Local x runs east from the west end.
function southRow(f: Form) {
  const at = (x: number, w: number, make: () => void) =>
    f.at(x, 0, alley.south, 0, () => {
      step(f, -0.12, w + 0.12, 0, 1.32)
      make()
    })
  at(21.85, 1.95, () => flat(f, 1.95, 0.5, pale))
  // The great dark stone with a round head. Its white figure waits for a cast of the real one.
  at(26.3, 2.2, () => {
    polished(f, black)
    const arch = Array.from({ length: 13 }, (_, i): [number, number] => [
      0.66 + 0.44 * Math.cos((i * Math.PI) / 12),
      1.86 + 0.21 * Math.sin((i * Math.PI) / 12),
    ])
    f.at(0.1, 0, 0, 90, () => f.slab([[0.2, 0.05], [1.12, 0.05], ...arch], -0.32, 0.3, [], true))
    polished(f, dark)
    lay(f, [0.12, 0.46, 0.05, 0.62, 0.04, 0.24])
    lay(f, [0.12, 0.46, 0.05, 0.62, 1.08, 1.28])
    sawn(f, white)
    lay(f, [0.42, 2.18, 0.05, 0.3, 0.1, 1.22])
    lay(f, [0.42, 1.5, 0.3, 0.44, 0.3, 1.02])
  })
  // A grey stone with a stepped and pointed head.
  at(30.3, 2.2, () => {
    sawn(f, grey)
    lay(f, [0.04, 0.34, 0.05, 1.63, 0.16, 1.16], 0.012)
    lay(f, [0.02, 0.36, 1.63, 1.72, 0.34, 0.98], 0.01)
    f.at(0.19, 0, 0.66, 90, () =>
      f.slab(
        [
          [-0.26, 1.72],
          [0.26, 1.72],
          [0.26, 1.8],
          [0, 1.92],
          [-0.26, 1.8],
        ],
        -0.14,
        0.28,
        [],
        true,
      ),
    )
    lay(f, [0.34, 2.1, 0.05, 0.36, 0.16, 1.16], 0.012)
    polished(f, dark)
    taper(f, [0.44, 2.0, 0.36, 0.5, 0.26, 1.06], 0.05, 0.05)
  })
  at(35.9, 2.35, () => {
    flat(f, 2.35, 0.34, grey)
    // A row of short dark posts carries a chain on the side of the alley.
    polished(f, black)
    for (const x of [0.1, 0.8, 1.5, 2.2])
      f.lathe(
        x,
        0.1,
        [
          [0.34, 0.07],
          [0.78, 0.07],
          [0.84, 0.05],
          [0.87, 0],
        ],
        12,
      )
  })
  at(40.1, 2.05, () => flat(f, 2.05, 0.4, pale))
  at(45.05, 2.5, () => flat(f, 2.5, 0.36, grey))
}
// A plain slab with its head to the west.
function flat(f: Form, w: number, high: number, colour: number) {
  sawn(f, colour)
  lay(f, [0.02, w, 0.05, 0.24, 0.1, 1.22], 0.012)
  taper(f, [0.3, w - 0.08, 0.24, high, 0.2, 1.12], 0.04, 0.04)
  lay(f, [0.04, 0.24, 0.24, high + 0.42, 0.18, 1.14], 0.012)
}

// The graves beside the way from gate to gate, and those against the church.
function around(f: Form) {
  const plan: [number, number, number, number, number][] = [
    [26.35, 28.15, -3.65, -2.65, pale],
    [30.35, 32.55, -3.7, -2.65, grey],
    [36.15, 38.3, -3.7, -2.65, pale],
    [40.15, 42.45, -3.85, -2.55, grey],
    [45.15, 47.65, -3.95, -3.0, pale],
  ]
  for (const [a, b, c, d, colour] of plan)
    f.at(a, 0, c, 0, () => {
      sawn(f, pale)
      lay(f, [-0.08, b - a + 0.08, -0.05, 0.05, -0.08, d - c + 0.08], 0.006)
      sawn(f, colour)
      lay(f, [0, b - a, 0.05, 0.22, 0, d - c], 0.012)
      taper(f, [0.26, b - a - 0.08, 0.22, 0.36, 0.1, d - c - 0.1], 0.04, 0.04)
      lay(f, [0.02, 0.22, 0.22, 0.72, 0.08, d - c - 0.08], 0.012)
    })
  // A tall pale stone with a ringed cross, seen over the fence beside the gate. It keeps
  // clear of the photographer of A47995, who stood at 24.5, -4.1.
  f.at(25.05, 0, -3.5, -90, () => {
    sawn(f, white)
    lay(f, [-0.42, 0.42, 0, 0.3, -0.26, 0.26], 0.015)
    f.slab(
      [
        [-0.33, 0.3],
        [0.33, 0.3],
        [0.29, 1.85],
        [0.2, 2.02],
        [-0.2, 2.02],
        [-0.29, 1.85],
      ],
      -0.13,
      0.26,
      [],
      true,
    )
    const ring = (r: number, w: number) =>
      Array.from({ length: 33 }, (_, i): XYZ => [
        r * Math.cos((i * Math.PI) / 16),
        1.55 + r * Math.sin((i * Math.PI) / 16),
        w,
      ])
    for (const s of [-1, 1]) {
      f.box(0, 0.6, s * 0.14, 0.11, 1.32, 0.035, 0.008)
      f.box(0, 1.5, s * 0.14, 0.5, 0.11, 0.035, 0.008)
      f.tube(ring(0.17, s * 0.145), 0.02, 6)
    }
  })
  byTheHouse(f)
  robin(f)
  // Three low stones at the foot of the choir.
  for (const x of [32.95, 35.13, 37.3]) {
    sawn(f, pale)
    f.box(x, 0, 1.98, 0.92, 0.34, 0.26, 0.015)
  }
  // The slab with a flat cross, askew by the hedge.
  f.at(27.75, 0, 3.55, 45, () => {
    sawn(f, grey)
    lay(f, [-0.5, 0.5, 0, 0.16, -0.95, 0.95], 0.012)
    sawn(f, white)
    lay(f, [-0.07, 0.07, 0.16, 0.22, -0.75, 0.75], 0.008)
    lay(f, [-0.3, 0.3, 0.16, 0.22, -0.42, -0.28], 0.008)
  })
  f.at(31, 0, 2.85, 0, () => {
    sawn(f, grey)
    lay(f, [-1.05, 1.05, 0, 0.2, -0.7, 0.7], 0.012)
    taper(f, [-0.75, 0.95, 0.2, 0.34, -0.55, 0.55], 0.04, 0.04)
    lay(f, [-1.0, -0.82, 0.2, 0.75, -0.55, 0.55], 0.012)
  })
  // Six small stones along the east hedge, facing the alley (A45615S).
  const [w, h] = [
    [0.89, 0.64, 0.64, 0.86, 0.64, 0.86],
    [0.42, 0.4, 0.46, 0.74, 0.49, 0.5],
  ]
  ;[-4.57, -5.56, -6.5, -7.5, -8.52, -9.6].forEach((z, i) => {
    sawn(f, i % 2 ? grey : pale)
    f.box(49.15, 0, z, 0.24, h[i], w[i], 0.012)
  })
}

// Four tombs before the marble mason's house, from notice 00159200.
function byTheHouse(f: Form) {
  // A long white tomb with bevelled sides, an arched stone at its head.
  f.at(43.08, 0, 2.77, 0, () => {
    sawn(f, white)
    lay(f, [-0.62, 0.62, -0.05, 0.06, -1.15, 1.15], 0.006)
    run(
      f,
      [
        [-0.46, 0.06],
        [0.46, 0.06],
        [0.42, 0.24],
        [0.26, 0.4],
        [-0.26, 0.4],
        [-0.42, 0.24],
      ],
      -1.02,
      0.62,
    )
    lay(f, [-0.12, 0.12, 0.4, 0.44, -0.9, 0.55], 0.01)
    const curve = (r: number, h: number) =>
      Array.from({ length: 13 }, (_, i): [number, number] => [
        r * Math.cos((i * Math.PI) / 12),
        h * Math.sin((i * Math.PI) / 12),
      ])
    f.slab(
      [...curve(0.46, 0.92).map(([x, y]): [number, number] => [x, y + 0.06])],
      0.66,
      0.2,
      [curve(0.24, 0.62).map(([x, y]) => [x, y + 0.09])],
      true,
    )
  })
  // Behind it a plain dark chest.
  f.at(43.1, 0, 5.92, 0, () => {
    sawn(f, pale)
    lay(f, [-0.55, 0.55, -0.05, 0.12, -1, 1], 0.01)
    polished(f, dark)
    lay(f, [-0.48, 0.48, 0.12, 0.78, -0.92, 0.92], 0.015)
    polished(f, grey)
    taper(f, [-0.52, 0.52, 0.78, 0.92, -0.96, 0.96], 0.1, 0.1)
  })
  // A black tomb like a small house on three steps.
  f.at(40.63, 0, 5.95, 0, () => {
    sawn(f, white)
    lay(f, [-0.72, 0.72, -0.05, 0.06, -1.25, 1.15], 0.006)
    polished(f, black)
    for (const [i, y] of [0.06, 0.2, 0.34].entries())
      lay(f, [-0.64 + i * 0.08, 0.64 - i * 0.08, y, y + 0.14, -1.12 + i * 0.09, 1.08 - i * 0.05], 0.012)
    run(
      f,
      [
        [-0.44, 0.48],
        [0.44, 0.48],
        [0.44, 0.9],
        [0, 1.12],
        [-0.44, 0.9],
      ],
      -0.84,
      0.9,
    )
    f.use('glaze', 0x3a3c3f)
    run(
      f,
      [
        [-0.52, 0.86],
        [0, 1.12],
        [0.52, 0.86],
        [0.52, 0.93],
        [0, 1.19],
        [-0.52, 0.93],
      ],
      -0.92,
      0.96,
    )
    // Two bronze rings on the front.
    f.use('metal', 0xb0aa94)
    for (const x of [-0.17, 0.17])
      f.tube(
        Array.from({ length: 17 }, (_, i): XYZ => [
          x + 0.09 * Math.cos((i * Math.PI) / 8),
          0.7 + 0.09 * Math.sin((i * Math.PI) / 8),
          -0.85,
        ]),
        0.012,
        6,
      )
  })
  // The nearest: a dark wedge on a white base, a book on its step and a cross let into the
  // head stone.
  f.at(38.72, 0, 2.68, 0, () => {
    sawn(f, white)
    lay(f, [-0.8, 0.8, -0.05, 0.05, -1.35, 1.2], 0.006)
    lay(f, [-0.64, 0.64, 0.05, 0.36, -1.18, 1.1], 0.015)
    polished(f, 0x4d4f52)
    lay(f, [-0.58, 0.58, 0.36, 0.45, -1.0, 1.05], 0.012)
    run(
      f,
      [
        [-0.55, 0.45],
        [0.55, 0.45],
        [0.3, 0.88],
        [-0.3, 0.88],
      ],
      -0.95,
      0.55,
    )
    sawn(f, white)
    run(
      f,
      [
        [-0.56, 0.44],
        [0.56, 0.44],
        [0.31, 0.9],
        [-0.31, 0.9],
      ],
      -0.72,
      0.5,
    )
    lay(f, [-0.18, 0.18, 0.88, 0.95, -0.5, 0.5], 0.01)
    f.at(0, 0, 0.82, 0, () =>
      f.slab(
        [
          [-0.52, 0.45],
          [0.52, 0.45],
          [0.46, 1.86],
          [0.36, 1.98],
          [-0.36, 1.98],
          [-0.46, 1.86],
        ],
        -0.14,
        0.28,
        [],
        true,
      ),
    )
    polished(f, black)
    for (const s of [-1, 1]) {
      f.box(0, 0.9, 0.82 + s * 0.142, 0.15, 0.98, 0.02, 0.004)
      f.box(0, 1.42, 0.82 + s * 0.142, 0.52, 0.16, 0.02, 0.004)
    }
    // An open book of stone.
    f.at(
      0.05,
      0.37,
      -1.1,
      0,
      () => {
        sawn(f, grey)
        for (const s of [-1, 1])
          f.at(0, 0, 0, 0, () => f.box(s * 0.12, 0, 0, 0.23, 0.05, 0.3, 0.015), -s * 0.12)
      },
      0.18,
    )
  })
}

// The tomb of the Robin family by Michel Roux-Spitz, before the wall of the church. A photograph
// of it from the front gives all its sizes but the depth.
function robin(f: Form) {
  f.at(29.57, 0, 5.4, 180, () => {
    polished(f, dark)
    lay(f, [-0.7, 0.7, 0, 0.3, -1.12, 1.12], 0.012)
    lay(f, [-0.61, 0.61, 0.3, 0.44, -1.0, 1.0], 0.01)
    lay(f, [-0.31, 0.31, 0.44, 0.49, -0.6, 0.94], 0.01)
    lay(f, [-0.46, 0.46, 0.44, 0.6, -1.1, -0.62], 0.01)
    const back = -1.06
    // The stone narrows above the shoulders and holds a pierced bronze panel.
    f.slab(
      [
        [-0.42, 0.6],
        [0.42, 0.6],
        [0.42, 1.84],
        [0.38, 1.84],
        [0.38, 2.1],
        [0.2, 2.56],
        [-0.2, 2.56],
        [-0.38, 2.1],
        [-0.38, 1.84],
        [-0.42, 1.84],
      ],
      back,
      0.3,
      [
        [
          [-0.23, 1.78],
          [0.23, 1.78],
          [0.23, 2.08],
          [0.09, 2.42],
          [-0.09, 2.42],
          [-0.23, 2.08],
        ],
      ],
      true,
    )
    f.use('metal', 0x17181a)
    f.quad(
      [-0.24, 1.76, back + 0.1],
      [0.24, 1.76, back + 0.1],
      [0.24, 2.44, back + 0.1],
      [-0.24, 2.44, back + 0.1],
    )
    // The scrolls, traced from the photograph, round a dark plate with four corners.
    f.use('stone', 0xb9b7ac)
    const m = ([x, y]: number[]): [number, number] => [x / 1000, 1.775 + y / 1000]
    for (const { line, holes } of scroll)
      f.slab(
        line.map(m),
        back + 0.1,
        0.022,
        holes.map((h) => h.map(m)),
        false,
      )
    for (const sx of [-1, 1])
      for (const [y, up] of [
        [1.8, 1],
        [1.985, -1],
      ]) {
        f.box(sx * 0.082, y - 0.009, back + 0.108, 0.052, 0.018, 0.016, 0.002)
        f.box(sx * 0.1, up > 0 ? y - 0.009 : y - 0.043, back + 0.108, 0.016, 0.052, 0.016, 0.002)
      }
    for (const s of [-1, 1]) {
      polished(f, black)
      f.box(s * 0.3, 0.6, back + 0.33, 0.22, 1.24, 0.08, 0.008)
    }
    f.use('plaster', 0xb8b6ad)
    // The first letter lies in the shade of the pier, and is inferred.
    letters(f, 'FAMILLE ROBIN', -0.015, 1.645, back + 0.302, 0.44, 0.08, 0.012, 0.004)
  })
}

export function cimetiere() {
  const f = new Form(1120)
  westGate(f)
  eastGate(f)
  fences(f)
  guimardChapel(f)
  north.forEach((x, i) => f.at(x, 0, alley.north, 0, () => rows[i](f)))
  southRow(f)
  around(f)
  return f
}
