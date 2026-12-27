import { Vector3 } from 'three'
import { raised, type Form, type XYZ } from '../cours/form.ts'
import { paper } from '../../kit/paintings.ts'
import { roman } from '../../kit/signs/roman.ts'
import { maghreb } from './maghrebPlan.ts'

// The bronze door of Morocco, two leaves in a frame of riveted sheet. A47101S laid flat to 2.12 by 3.3 m
// gives every band, rivet and window of the lattice. Measures below are pixels of that sheet, 1250 wide,
// counted from its upper left corner, as they were read. The bronze takes its stains from the
// plate, cleared of rivets and lattice by tools/maghreb.py.
type P2 = readonly [number, number]
type Box = readonly [left: number, top: number, right: number, bottom: number]
const [W, H] = [2.12, 3.3]
const size = 1250 / W
const M = maghreb.morocco
const foot = 0.05
const U = (x: number) => x / size - W / 2
const V = (y: number) => H - y / size
// The frame laps a finger over the plaster. The leaves stand back behind it.
const face = maghreb.south + 0.007
const back = -0.03
const strap = 0x867a69
const rivet = 0xb4ad97

// Bronze sheet nailed on by hand is never flat.
function buckle(x: number, y: number) {
  return (
    0.0011 *
    (Math.sin(x * 31 + 2.1 * Math.sin(y * 9)) * Math.sin(y * 27 + 1.7 * Math.sin(x * 13)) +
      0.7 * Math.sin(x * 57 + y * 41) * Math.sin(y * 63 - x * 22))
  )
}
const tops = [375, 765, 1152, 1540]
const tall = 344
const leaves = [
  { from: 197, to: 623, panel: [250, 563], rivets: [222, 587] },
  { from: 627, to: 1055, panel: [688, 998], rivets: [665, 1023] },
] as const
const jambs = [
  { from: 0, to: 195, panel: [38, 150], rivets: [14, 168] },
  { from: 1057, to: 1250, panel: [1103, 1215], rivets: [1080, 1237] },
] as const
const leafRails = [352, 743, 1130, 1520, 1908]

// One window of the lattice: a pointed head, two steps outward and a blunt foot. Read off one
// panel at 2094 pixels to the metre, from its tip down.
const head: P2[] = [
  [0, 0],
  [9, 12],
  [17, 34],
  [24, 62],
  [28, 97],
  [28, 124],
  [75, 124],
  [75, 164],
  [108, 164],
  [102, 182],
  [92, 212],
  [84, 244],
  [81, 277],
  [30, 277],
  [30, 314],
  [16, 328],
  [0, 334],
]
const fine = 2094
const pitch = { x: 318 / fine, y: 201 / fine }
const nailsOf: P2[] = [
  [0, -32],
  [-51, 32],
  [51, 32],
  [-59, 97],
  [59, 97],
  [-97, 97],
  [97, 97],
  [-98, 143],
  [98, 143],
]

// Cut a window at the four sides of its panel.
function clipped(line: number[][], [l, b, r, t]: readonly number[]) {
  for (const [axis, at, sign] of [
    [0, l, 1],
    [0, r, -1],
    [1, b, 1],
    [1, t, -1],
  ] as const) {
    const out: number[][] = []
    line.forEach((p, i) => {
      const q = line[(i + 1) % line.length],
        dp = (p[axis] - at) * sign,
        dq = (q[axis] - at) * sign
      if (dp >= 0) out.push(p)
      if (dp * dq < 0) {
        const k = dp / (dp - dq)
        out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k])
      }
    })
    line = out
  }
  return line.filter((p, i) => {
    const q = line[(i + line.length - 1) % line.length]
    return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-5
  })
}
// A turned piece that points out of the door: rivets, bosses and the mouldings round them.
function turned(f: Form, x: number, y: number, z: number, section: P2[], n: number) {
  const normals = section.map((_, i) => {
    const [a, b] = [section[Math.max(0, i - 1)], section[Math.min(section.length - 1, i + 1)]]
    const [dr, dz] = [b[0] - a[0], b[1] - a[1]],
      long = Math.hypot(dr, dz)
    return [dz / long, -dr / long]
  })
  const at = (k: number, i: number): [XYZ, Vector3] => {
    const a = (k / n) * 2 * Math.PI,
      [r, h] = section[i],
      [nr, nz] = normals[i]
    return [
      [x + r * Math.cos(a), y + r * Math.sin(a), z + h],
      new Vector3(nr * Math.cos(a), nr * Math.sin(a), nz),
    ]
  }
  for (let k = 0; k < n; k++)
    for (let i = 1; i < section.length; i++) {
      const four = [at(k, i - 1), at(k + 1, i - 1), at(k + 1, i), at(k, i)]
      for (const [a, b, c] of [
        [0, 1, 2],
        [0, 2, 3],
      ])
        f.tri(four[a][0], four[b][0], four[c][0], [four[a][1], four[b][1], four[c][1]])
    }
}
const dome = (r: number, h: number, n = 3): P2[] =>
  Array.from({ length: n + 1 }, (_, i): P2 => [
    r * Math.cos((i / n) * (Math.PI / 2)),
    h * Math.sin((i / n) * (Math.PI / 2)),
  ])

// The lattice of a panel, cut from one sheet, with its nails.
function lattice(f: Form, [l, t, r, b]: Box, z: number, column: number) {
  const x = (l + r) / 2,
    edge = 14.5
  const inner = [U(l + edge), V(b - edge), U(r - edge), V(t + edge)] as const
  const holes: number[][][] = []
  const nails: P2[] = []
  const tip = V(t) - 80 / fine
  for (let row = -1; row < 7; row++)
    for (let k = -3; k <= 3; k++) {
      const cx = U(x) + (k + ((row & 1) === column ? 0 : 0.5)) * pitch.x,
        cy = tip - row * pitch.y
      const line = [
        ...head.map(([u, v]) => [cx + u / fine, cy - v / fine]),
        ...head
          .slice(1, -1)
          .reverse()
          .map(([u, v]) => [cx - u / fine, cy - v / fine]),
      ]
      const cut = clipped(line, inner)
      if (cut.length > 2) {
        let area = 0
        cut.forEach(
          (p, i) => (area += p[0] * cut[(i + 1) % cut.length][1] - p[1] * cut[(i + 1) % cut.length][0]),
        )
        if (Math.abs(area) > 1.5e-4) holes.push(cut)
      }
      for (const [u, v] of nailsOf) {
        const p: P2 = [cx + u / fine, cy - v / fine]
        if (
          p[0] > inner[0] + 0.004 &&
          p[0] < inner[2] - 0.004 &&
          p[1] > inner[1] + 0.004 &&
          p[1] < inner[3] - 0.004
        )
          nails.push(p)
      }
    }
  f.use('metal', strap, f.vary(0.05))
  f.slab(
    [
      [U(l), V(b)],
      [U(r), V(b)],
      [U(r), V(t)],
      [U(l), V(t)],
    ],
    z,
    0.0042,
    holes,
  )
  const [across, down] = [Math.round((r - l) / 18), Math.round((b - t) / 18)]
  for (let i = 0; i <= across; i++)
    for (const y of [t + 7, b - 7]) nails.push([U(l + 7 + ((r - l - 14) * i) / across), V(y)])
  for (let i = 1; i < down; i++)
    for (const e of [l + 7, r - 7]) nails.push([U(e), V(t + 7 + ((b - t - 14) * i) / down)])
  for (const [u, v] of nails) {
    f.use('metal', rivet, f.vary(0.2))
    turned(
      f,
      u + 0.0008 * (f.random() - 0.5),
      v + 0.0008 * (f.random() - 0.5),
      z + 0.004,
      dome(0.0033, 0.0028, 2),
      6,
    )
  }
  // A thin beading holds the sheets round the panel.
  f.use('metal', 0x84806c, f.vary(0.06))
  const lip = 0.005
  for (const y of [t, b])
    f.box(U(x), V(y) - lip / 2, z + 0.0045, (r - l) / size + lip, lip, 0.013, 0.0012)
  for (const e of [l, r]) f.box(U(e), V(b), z + 0.0045, lip, (b - t) / size, 0.013, 0.0012)
}
function studs(f: Form, points: P2[], z: number) {
  for (const [x, y] of points) {
    f.use('metal', rivet, f.vary(0.16))
    const [u, v] = [U(x + 3 * (f.random() - 0.5)), V(y + 3 * (f.random() - 0.5))]
    turned(
      f,
      u,
      v,
      z + buckle(u, v),
      [[0.0125, -0.001], [0.0118, 0.001], ...dome(0.0095, 0.0085, 4)],
      10,
    )
  }
}
const along = (a: number, b: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)

// Boss, hinged strap and the pierced rosette that knocks.
function knocker(f: Form, x: number, y: number, z: number) {
  const bronze = 0x9c967f
  const [u, v] = [U(x), V(y)]
  f.use('metal', bronze)
  turned(
    f,
    u,
    v,
    z,
    [
      [0.108, 0],
      [0.108, 0.004],
      [0.1, 0.007],
      [0.086, 0.008],
      [0.084, 0.013],
      [0.081, 0.024],
      [0.073, 0.037],
      [0.06, 0.047],
      [0.043, 0.054],
      [0.022, 0.058],
      [0, 0.059],
    ],
    40,
  )
  f.use('metal', bronze, 1.1)
  for (const e of [-1, 1]) {
    turned(f, u + e * 0.099, v - 0.026, z + 0.006, dome(0.0125, 0.013, 4), 12)
    f.bar([u + e * 0.07, v - 0.02, z + 0.022], [u + e * 0.115, v - 0.029, z + 0.016], 0.006, 0.006)
  }
  // The drop above, a bulb that draws out to a point.
  const drop: P2[] = [
    [0.0005, 0.062],
    [0.003, 0.045],
    [0.007, 0.03],
    [0.014, 0.016],
    [0.0175, 0.006],
    [0.0165, -0.004],
    [0.011, -0.012],
    [0.006, -0.015],
    [0.008, -0.019],
    [0.005, -0.023],
    [0.0005, -0.024],
  ]
  const lift = v + 0.054
  f.lathe(u, z + 0.055, drop.map(([r, h]) => [lift + h, r]).reverse(), 14)
  // Plate of the hinge with its square eye.
  const eye = v - 0.012
  f.slab(
    [
      [u - 0.024, eye - 0.03],
      [u + 0.024, eye - 0.03],
      [u + 0.024, eye + 0.028],
      [u - 0.024, eye + 0.028],
    ],
    z + 0.05,
    0.016,
    [
      [
        [u - 0.014, eye - 0.016],
        [u + 0.014, eye - 0.016],
        [u + 0.014, eye + 0.013],
        [u - 0.014, eye + 0.013],
      ],
    ],
  )
  f.use('metal', 0x47443a)
  f.quad(
    [u - 0.014, eye - 0.016, z + 0.056],
    [u + 0.014, eye - 0.016, z + 0.056],
    [u + 0.014, eye + 0.013, z + 0.056],
    [u - 0.014, eye + 0.013, z + 0.056],
  )
  f.use('metal', bronze, 1.05)
  f.box(u, eye + 0.028, z + 0.058, 0.056, 0.006, 0.02, 0.002)
  f.box(u, eye - 0.074, z + 0.056, 0.036, 0.05, 0.012, 0.003)
  // Rosette: a scalloped rim, and bands from every twelfth point to the fourth and the fifth.
  const c = v - 0.171,
    r = 0.094,
    d = z + 0.05
  const spot = (k: number, q = r): P2 => [
    u + q * Math.sin((k * Math.PI) / 6),
    c + q * Math.cos((k * Math.PI) / 6),
  ]
  const rim: XYZ[] = Array.from({ length: 73 }, (_, i) => {
    const a = (i / 72) * 2 * Math.PI,
      q = r - 0.0035 + 0.0035 * Math.abs(Math.cos(6 * a))
    return [u + q * Math.sin(a), c + q * Math.cos(a), d]
  })
  f.tube(rim, 0.0052, 6)
  for (let k = 0; k < 12; k++)
    for (const step of [4, 5]) {
      const [a, b] = [spot(k, r - 0.003), spot(k + step, r - 0.003)],
        over = step === 4 ? 0.0012 : -0.0012
      f.bar([a[0], a[1], d + over], [b[0], b[1], d + over], 0.0058, 0.0055)
    }
  turned(
    f,
    u,
    c,
    d - 0.004,
    [
      [0.03, 0],
      [0.03, 0.008],
      [0.027, 0.011],
      [0.019, 0.012],
      [0.017, 0.016],
      [0.009, 0.021],
      [0, 0.022],
    ],
    24,
  )
  // Its point below.
  f.slab(
    [
      [u - 0.012, c - r + 0.002],
      [u - 0.007, c - r - 0.012],
      [u - 0.011, c - r - 0.02],
      [u, c - r - 0.044],
      [u + 0.011, c - r - 0.02],
      [u + 0.007, c - r - 0.012],
      [u + 0.012, c - r + 0.002],
    ],
    d - 0.004,
    0.008,
    [],
    true,
  )
}

export function morocDoor(f: Form) {
  f.at(M, foot, face, 0, () => {
    // Frame.
    const rails = [18, 295]
    for (const y of rails)
      studs(
        f,
        along(28, 1222, 19).map((x) => [x, y] as const),
        0.0035,
      )
    for (const {
      panel: [l, r],
      rivets: [a, b],
    } of jambs) {
      const x = (l + r) / 2
      studs(
        f,
        [
          ...[80, 155, 228].flatMap((y): P2[] => [
            [a, y],
            [b, y],
          ]),
          ...along(412, 1890, 23).flatMap((y): P2[] => [
            [a, y],
            [b, y],
          ]),
          ...[345, 740, 1130, 1520, 1908].map((y): P2 => [x, y]),
        ],
        0.0035,
      )
      lattice(f, [l, 42, r, 268], 0.001, 0)
      for (const y of tops) lattice(f, [l, y - (y === 375 ? 7 : 5), r, y + tall], 0.001, 1)
    }
    // The name: letters of thin sheet between the rivets of the lintel.
    f.use('metal', strap, 0.96)
    const cut = { broad: 0.037, thin: 0.013, foot: 0.01 }
    const s = 875 / 1990
    const [y0, y1] = [V(35 + 428 * s), V(35 + 131 * s)]
    for (const [c, a, b] of [
      ['M', 100, 412],
      ['A', 512, 826],
      ['R', 878, 1186],
      ['O', 1262, 1504],
      ['C', 1622, 1876],
    ] as const)
      raised(f, roman(c, U(190 + a * s), U(190 + b * s), y0, y1, cut), 0.003, 0.0062)
    f.use('metal', 0x84806c)
    for (const y of [42, 268]) f.box(0, V(y), 0.006, 865 / size, 0.005, 0.008, 0.001)
    for (const x of [195, 1060]) f.box(U(x), V(268), 0.006, 0.005, 226 / size, 0.008, 0.001)
    // Edges of the frame towards the leaves.
    f.use('metal', 0x4c493d)
    f.box(0, V(318), back / 2, 862 / size, 0.008, 0.028, 0.001)
    for (const x of [195, 1057]) f.box(U(x), 0, back / 2, 0.007, V(316), 0.028, 0.001)
    // Leaves.
    for (const {
      from,
      to,
      panel: [l, r],
      rivets: [a, b],
    } of leaves) {
      const z = back + 0.0035
      studs(
        f,
        [
          ...along(405, 1862, 26).flatMap((y): P2[] => [
            [a, y],
            [b, y],
          ]),
          ...leafRails.flatMap((y) =>
            along(a, b, 6)
              .slice(1, -1)
              .map((x): P2 => [x, y]),
          ),
        ],
        z,
      )
      for (const y of tops) lattice(f, [l, y, r, y + tall], back + 0.001, 1)
      f.use('metal', 0x55523f)
      for (const x of [from + 1, to - 1]) f.box(U(x), 0, back, 0.004, V(320), 0.012, 0.001)
      knocker(f, (l + r) / 2 + (from < 600 ? -5 : 1), 952, back + 0.006)
    }
    f.use('metal', 0x1c1a17)
    f.quad(
      [U(618), 0, back - 0.006],
      [U(632), 0, back - 0.006],
      [U(632), V(318), back - 0.006],
      [U(618), V(318), back - 0.006],
    )
  })
}

// The sheets themselves, a finger's breadth of buckled bronze over the lattice of each panel.
export function morocSheets() {
  const p: number[] = [],
    uv: number[] = [],
    index: number[] = []
  const sheet = ([l, t, r, b]: Box, z: number, ragged?: (x: number, y: number) => P2) => {
    const n = Math.max(1, Math.round((r - l) / 14)),
      m = Math.max(1, Math.round((b - t) / 14)),
      k = p.length / 3
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const x = l + ((r - l) * i) / n,
          y = t + ((b - t) * j) / m
        const [dx, dy] = ragged?.(x, y) ?? [0, 0]
        const [u, v] = [U(x + dx), V(y + dy)]
        p.push(M + u, foot + v, face + z + buckle(u, v))
        uv.push(
          Math.min(0.999, Math.max(0.001, x / 1250)),
          Math.min(0.999, Math.max(0.001, 1 - y / (H * size))),
        )
      }
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const a = k + j * (n + 1) + i,
          c = a + n + 1
        index.push(a, c, c + 1, a, c + 1, a + 1)
      }
  }
  const low = H * size
  // Where the frame ends on the plaster its edge was cut by hand.
  const torn = (x: number, y: number): P2 => {
    const w = (s: number) =>
      1.5 * Math.sin(s * 0.011) + 0.9 * Math.sin(s * 0.063 + 1) + 0.8 * Math.sin(s * 0.27)
    return [x < 1 ? -3 + w(y) : x > 1249 ? 3 + w(y + 300) : 0, y < 1 ? -3 + w(x) : 0]
  }
  const bands: Box[] = []
  for (const {
    from,
    to,
    panel: [l, r],
  } of [...jambs, ...leaves]) {
    const leaf = from > 190 && to < 1100,
      z = leaf ? back : 0
    const stop = leaf ? 318 : 0
    sheet([from, stop, to, low], z - 0.0008, leaf ? undefined : torn)
    bands.push([from, stop, l, low], [r, stop, to, low])
    const edges = leaf
      ? [stop, ...tops.flatMap((y) => [y, y + tall]), low]
      : [0, 42, 268, 368, 375 + tall, ...tops.slice(1).flatMap((y) => [y - 5, y + tall]), low]
    for (let i = 0; i < edges.length; i += 2)
      sheet([l, edges[i], r, edges[i + 1]], z + 0.0035, leaf ? undefined : torn)
    sheet(bands.pop()!, z + 0.0035, leaf ? undefined : torn)
    sheet(bands.pop()!, z + 0.0035, leaf ? undefined : torn)
  }
  // Lintel with the name.
  sheet([195, 0, 1057, 318], 0.0033, torn)
  paper('maroc-door', p, uv, index, { tone: 0x5f5f4c, glaze: true })
}
