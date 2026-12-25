import type { Form as Letter } from '../../kit/signs/pen.ts'
import { setLine } from '../../kit/signs/block.ts'
import type { Form, XYZ } from '../cours/form.ts'
import glass from './tourismGlass.json' with { type: 'json' }

// The booking hall of the tourist pavilion, from three prints of 1925: 5055 and 507090 towards
// the doors, 507091 square to the far end. The three were solved together, with the walls of
// plan VII. Lengths agree to about 5 cm. Heights count from the floor of the hall. x runs east
// from the axis of the tower, z south. See research/atlas/tourism.md.
export const room = {
  // Inner faces: side walls, walls of the high middle, wall over the doors, wall over the far counter.
  west: -5.42,
  east: 4.42,
  left: -3.1,
  right: 2.15,
  near: -5.47,
  far: -24.6,
  // The recess behind the far counter, and the glass at its back.
  end: -27.07,
  floor: 0.13,
  porch: -2.72,
  low: 3.11,
  high: 5.26,
  counter: { west: -2.85, east: 1.86, far: -24.82, top: 1.17, deep: 0.5 },
  sky: { l: -2.27, r: 1.33, near: -6.3, far: -23.93 },
  // Two pairs of doors, each leaf a metre wide.
  doors: { z: -3.55, west: -2.79, pier: [-0.71, -0.26], east: 1.86, top: 3.05 },
} as const
const { west, east, left, right, near, far, end, low, high, counter, sky, doors } = room
const white = 0xe9e6de,
  steel = 0x2c2e2e,
  ply = 0x6b4b35

type P = [number, number]
// Split a convex piece by a convex layer: the part inside, and what is left.
function split(piece: P[], layer: P[]): [P[], P[][]] {
  const area = layer.reduce((n, [x, y], i) => {
    const [X, Y] = layer[(i + 1) % layer.length]
    return n + x * Y - X * y
  }, 0)
  const rest: P[][] = []
  let inside = piece
  layer.forEach(([ax, ay], i) => {
    if (inside.length < 3) return
    const [bx, by] = layer[(i + 1) % layer.length]
    const side = ([x, y]: P) => {
      const d = Math.sign(area) * ((bx - ax) * (y - ay) - (by - ay) * (x - ax))
      return Math.abs(d) < 1e-9 ? 0 : d
    }
    const keep: P[] = [],
      off: P[] = []
    inside.forEach((p, k) => {
      const q = inside[(k + 1) % inside.length]
      const [s, t] = [side(p), side(q)]
      // A corner on the cut belongs to both sides.
      if (s >= 0) keep.push(p)
      if (s <= 0) off.push(p)
      if (s * t < 0) {
        const m: P = [p[0] + ((q[0] - p[0]) * s) / (s - t), p[1] + ((q[1] - p[1]) * s) / (s - t)]
        keep.push(m)
        off.push(m)
      }
    })
    if (off.length > 2) rest.push(off)
    inside = keep
  })
  return [inside, rest]
}
const box = (l: number, r: number, a: number, b: number): P[] => [
  [l, a],
  [r, a],
  [r, b],
  [l, b],
]
// The floor lies in large sharp planes of a few tones that cut through the tiles. Each layer
// covers those before it. Read from the floors of the three prints, laid flat.
const [w, e] = [counter.west, counter.east]
const planes: [number, P[]][] = [
  [0.86, box(-1.61, 0.7, -5, -17.35)],
  [0.66, box(w, -1.61, -3, -7.95)],
  [0.66, box(w, -1.96, -7.95, -12.4)],
  [0.78, box(w, -1.96, -12.4, -17.35)],
  [0.86, box(-1.96, -1.61, -7.95, -17.35)],
  [0.92, box(0.7, 1.5, -5, -13)],
  [0.66, box(1.5, e, -5, -13)],
  [0.64, box(0.66, e, -13, -20.6)],
  [0.68, box(w, 0.66, -17.35, -20.6)],
  [0.88, box(w, e, -20.6, -24.9)],
  [
    0.52,
    [
      [0.69, -13.03],
      [0.18, -13.01],
      [-0.48, -15.18],
      [-0.07, -17.35],
      [0.66, -17.35],
    ],
  ],
  [
    0.74,
    [
      [-0.81, -13.37],
      [-1.62, -12.5],
      [-1.31, -16.33],
    ],
  ],
  [
    0.76,
    [
      [-0.48, -15.18],
      [-1.13, -17.35],
      [-0.07, -17.35],
    ],
  ],
  [
    0.94,
    [
      [-0.34, -10.4],
      [-1.1, -11.98],
      [-0.81, -13.37],
    ],
  ],
  [
    1.06,
    [
      [0.09, -9.67],
      [0.35, -11.23],
      [-0.13, -12.84],
      [-0.81, -13.37],
      [-0.34, -10.4],
    ],
  ],
  [
    1.06,
    [
      [-0.13, -12.84],
      [-0.15, -14.02],
      [-0.48, -15.18],
      [-0.81, -13.37],
    ],
  ],
  [
    0.56,
    [
      [0.26, -9.16],
      [-0.18, -9.16],
      [-0.34, -10.4],
    ],
  ],
  [0.74, box(-1.1, 1.42, -20.3, -22.98)],
  [
    0.74,
    [
      [-0.42, -22.98],
      [-0.35, -24.37],
      [1.42, -23.9],
      [1.42, -22.98],
    ],
  ],
  [
    1,
    [
      [-1.13, -17.35],
      [-0.07, -17.35],
      [0.45, -20],
      [0.62, -21.47],
      [-1.14, -19.98],
    ],
  ],
]
function floor(f: Form) {
  const pitch = 0.163,
    gap = 0.0035
  f.use('stone', 0x8b877d, 0.62)
  f.box((west + east) / 2, -room.floor, (end + near) / 2, east - west, room.floor - 0.002, near - end)
  f.box(
    (w + e) / 2,
    -room.floor,
    (near + room.porch) / 2,
    e - w + 0.2,
    room.floor - 0.002,
    room.porch - near,
  )
  for (let x = w; x < e - 0.01; x += pitch)
    for (let z = room.porch - 0.002; z > counter.far; z -= pitch) {
      let pieces: [number, P[]][] = [
        [0.86, box(x, Math.min(e, x + pitch - gap), z, Math.max(counter.far, z - pitch + gap))],
      ]
      for (const [tone, layer] of planes)
        pieces = pieces.flatMap(([t, p]) => {
          const [inside, rest] = split(p, layer)
          return [
            ...(inside.length > 2 ? [[tone, inside] as [number, P[]]] : []),
            ...rest.map((r): [number, P[]] => [t, r]),
          ]
        })
      // Every tile was fired a little darker or paler.
      const own = f.vary(0.07)
      for (const [tone, p] of pieces) {
        f.use('stone', 0xb7b0a1, tone * own)
        const y = 0
        for (let i = 1; i < p.length - 1; i++) {
          const [a, b, c] = [p[0], p[i], p[i + 1]].map(([u, v]): XYZ => [u, y, v])
          const up = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0])
          if (Math.abs(up) < 1e-7) continue
          if (up < 0) f.tri(a, b, c)
          else f.tri(a, c, b)
        }
      }
    }
}

// Panels of plywood on a low foot, held by rows of round-headed rivets. Seams along u.
function front(f: Form, length: number, seams: number[]) {
  const foot = 0.115,
    top = counter.top - 0.03,
    step = 0.108
  f.use('wood', ply, 0.72)
  f.box(length / 2, 0, -0.03, length, foot, 0.04)
  const cuts = [0, ...seams, length]
  for (let i = 1; i < cuts.length; i++) {
    const [a, b] = [cuts[i - 1] + 0.002, cuts[i] - 0.002]
    f.use('wood', ply, f.vary(0.1))
    f.box((a + b) / 2, foot + 0.003, -0.012, b - a, top - foot - 0.003, 0.024, 0.0015)
    f.use('metal', 0x4a4038)
    const stud = (x: number, y: number) =>
      f.at(
        x,
        y,
        0,
        0,
        () =>
          f.lathe(
            0,
            0,
            [
              [0, 0.0085],
              [0.003, 0.007],
              [0.0055, 0],
            ],
            8,
          ),
        Math.PI / 2,
      )
    const n = Math.round((b - a - 0.08) / step)
    for (let k = 0; k <= n; k++)
      for (const y of [foot + 0.035, top - 0.035]) stud(a + 0.04 + ((b - a - 0.08) * k) / n, y)
    for (let k = 1; k < 9; k++)
      for (const x of [a + 0.04, b - 0.04]) stud(x, foot + 0.035 + ((top - foot - 0.07) * k) / 9)
  }
}
function counters(f: Form) {
  const { top, deep } = counter
  const long = near - counter.far
  // Its boards are of one height all round, the far one closes the hall.
  f.at(w, 0, near, -90, () =>
    front(f, long, [0.82, 2.83, 4.83, 5.63, 7.66, 9.5, 11.5, 13.5, 15.5, 17.5]),
  )
  f.at(e, 0, counter.far, 90, () =>
    front(f, long, [1.85, 3.85, 5.85, 7.85, 9.85, 11.82, 13.87, 14.67, 16.67]),
  )
  f.at(w, 0, counter.far, 0, () => front(f, e - w, [1.6, 2.36, 3.13]))
  f.use('stone', 0xb9b1a0)
  for (const [x, s] of [
    [w, -1],
    [e, 1],
  ])
    f.box(
      x + (s * deep) / 2 - s * 0.008,
      top - 0.03,
      (near + counter.far - deep) / 2,
      deep + 0.016,
      0.03,
      long + deep,
      0.004,
    )
  f.box(
    (w + e) / 2,
    top - 0.03,
    counter.far - deep / 2 + 0.008,
    e - w - 0.016,
    0.03,
    deep + 0.016,
    0.004,
  )
  // Backs, for whoever looks over from beside.
  f.use('wood', ply, 0.8)
  f.box(w - deep + 0.02, 0, (near + counter.far) / 2, 0.02, top - 0.03, long)
  f.box(e + deep - 0.02, 0, (near + counter.far) / 2, 0.02, top - 0.03, long)
  f.box((w + e) / 2, 0, counter.far - deep + 0.02, e - w, top - 0.03, 0.02)
  // Rolled glass in a steel frame on the east counter.
  const x = e + 0.1
  f.use('metal', steel)
  for (const z of [-18.8, -17.6, -15.6]) f.box(x, top, z, 0.025, 0.86, 0.025, 0.002)
  for (const y of [top, top + 0.84]) f.box(x, y, -17.2, 0.022, 0.022, 3.2, 0.002)
  f.use('milk', 0x8f968f)
  f.at(x - 0.003, 0, -18.8, -90, () =>
    f.quad([-3.2, top, 0], [0, top, 0], [0, top + 0.85, 0], [-3.2, top + 0.85, 0]),
  )
  f.at(x - 0.003, 0, -18.8, 90, () =>
    f.quad([0, top, 0], [3.2, top, 0], [3.2, top + 0.85, 0], [0, top + 0.85, 0]),
  )
}

// Leaded glass by Barillet, Le Chevallier and Hanssen, black on white. The outlines were
// measured on the prints, laid flat: `far` is sharp, `west` and `east` blur towards the doors.
type Pane = { size: number[]; grey: number[][][]; black: number[][][] }
const sill = 2.485
function pane(f: Form, { size, grey, black }: Pane, u: number, y: number) {
  const [long, tall] = size.map((v) => v / 1000)
  f.use('milk', 0xd8d8d0)
  f.quad([u, y, 0], [u + long, y, 0], [u + long, y + tall, 0], [u, y + tall, 0])
  const draw = (list: number[][][], z: number) => {
    for (const loops of list) {
      const [outline, ...holes] = loops.map((loop) =>
        Array.from({ length: loop.length / 2 }, (_, i) => [
          u + loop[2 * i] / 1000,
          y + tall - loop[2 * i + 1] / 1000,
        ]),
      )
      f.slab(outline, z, 0, holes)
    }
  }
  f.use('milk', 0x7d7f7a)
  draw(grey, 0.004)
  f.use('plaster', 0x17181a)
  draw(black, 0.008)
}
// Where no print shows the glass, only the long slanting beams go on that tie the pictures together.
function beams(f: Form, long: number, y: number, tall: number) {
  f.use('milk', 0xd8d8d0)
  f.quad([0, y, 0], [long, y, 0], [long, y + tall, 0], [0, y + tall, 0])
  const n = Math.round(long / 0.86),
    step = long / n
  for (let i = 0; i < n; i++) {
    const [a, b] = [i * step, (i + 1) * step]
    const up = i % 2 === 0
    const at = (t: number, v: number) => [a + (b - a) * (up ? t : 1 - t), y + tall * v]
    f.use('milk', 0x7d7f7a)
    f.slab([at(0.16, 0), at(0.34, 0), at(1, 0.78), at(1, 1)], 0.004, 0)
    f.use('plaster', 0x17181a)
    f.slab([at(0, 0), at(0.16, 0), at(1, 1), at(0.94, 1)], 0.008, 0)
    f.slab([at(0.34, 0), at(0.37, 0), at(1, 0.75), at(1, 0.78)], 0.008, 0)
    f.slab([at(0.62, 0), at(0.64, 0), at(1, 0.4), at(1, 0.43)], 0.008, 0)
  }
}
// Black frame round a run of glass, with its stops.
function frame(f: Form, l: number, r: number, y: number, tall: number) {
  f.use('metal', steel)
  for (const b of [y - 0.03, y + tall]) f.box((l + r) / 2, b, 0.005, r - l, 0.03, 0.05, 0.003)
  for (const x of [l + 0.014, r - 0.014]) f.box(x, y, 0.005, 0.028, tall, 0.05, 0.003)
}
function frieze(f: Form) {
  const tall = glass.west.size[1] / 1000,
    long = near - far
  f.at(west + 0.02, 0, near, -90, () => {
    const seen = 0.13 + glass.west.size[0] / 1000
    pane(f, glass.west, 0.13, sill)
    f.at(seen, 0, 0, 0, () => beams(f, long - seen, sill, tall))
    f.use('milk', 0xd8d8d0)
    f.quad([0, sill, 0], [0.13, sill, 0], [0.13, sill + tall, 0], [0, sill + tall, 0])
    frame(f, 0, long, sill, tall)
  })
  f.at(east - 0.02, 0, far, 90, () => {
    const from = long - 0.03 - glass.east.size[0] / 1000
    f.at(0, 0, 0, 0, () => beams(f, from, sill, tall))
    pane(f, glass.east, from, sill)
    frame(f, 0, long, sill, tall)
  })
  f.at(4.36, 0, near - 0.02, 180, () => {
    pane(f, glass.turn, 0, sill)
    frame(f, -0.04, glass.turn.size[0] / 1000 + 0.03, sill, tall)
  })
  f.at(-3.46, 0, near - 0.02, 180, () => {
    beams(f, 1.86, sill, tall)
    frame(f, -0.03, 1.9, sill, tall)
  })
  f.at(-3.06, 0, end + 0.02, 0, () => {
    pane(f, glass.far, 0, 2.55)
    frame(f, -0.03, glass.far.size[0] / 1000 + 0.06, 2.55, glass.far.size[1] / 1000)
  })
}
// Lamp of three bent leaves of white glass, one over the other, under the frieze.
function lamp(f: Form) {
  f.use('milk', 0xe6e2d6)
  const half = 0.085
  for (let i = 0; i < 3; i++) {
    const y = 2.4 - i * 0.125
    const line: P[] = [
      [0.01, y],
      [0.075, y - 0.012],
      [0.108, y - 0.05],
      [0.098, y - 0.095],
      [0.05, y - 0.128],
      [0.01, y - 0.132],
    ]
    f.at(0, 0, 0, 90, () =>
      f.slab(
        line.map(([d, h]) => [d, h]),
        -half,
        2 * half,
        [],
        true,
      ),
    )
  }
  f.use('metal', steel)
  f.box(0, 2.0, 0.035, 0.05, 0.022, 0.05, 0.003)
}
function lamps(f: Form) {
  for (let i = 0; i < 9; i++) {
    f.at(west, 0, -6.24 - i * 2.03, -90, () => lamp(f))
    f.at(east, 0, -6.24 - i * 2.03, 90, () => lamp(f))
  }
  for (const x of [-2.62, -1.56, -0.52, 0.54, 1.6]) f.at(x, 0, end, 0, () => lamp(f))
}

// Two lines of raised capitals run round the hall, with rows of points between the names.
// Those between -18.6 and the far end are out of the pictures but for the last one, an R.
const cap = 0.205
type Run = [text: string, from: number, to: number]
const onWest: [Run[], Run[]] = [
  [
    ['TOURISME', 0.2, 1.74],
    ['', 1.92, 5.78],
    ['COMPAGNIES', 5.86, 7.84],
    ['DE', 8.01, 8.46],
    ['NAVIGATION', 8.61, 10.45],
    ['MARITIME', 10.71, 12.13],
    ['', 12.36, 18.95],
  ],
  [
    ['STATIONS', 0.2, 1.61],
    ['THERMALES', 1.95, 3.57],
    ['ET', 3.7, 4.11],
    ['CLIMATIQUES', 4.24, 6.26],
    ['', 6.55, 11.51],
    ['GRANDS', 11.71, 12.95],
    ['RESEAUX', 13.12, 14.56],
    ['DE', 14.75, 15.15],
    ['CHEMINS', 15.34, 16.83],
    ['DE', 17.02, 17.42],
    ['FER', 17.6, 18.2],
  ],
]
const onEast: [Run[], Run[]] = [
  [
    ['', 0.2, 7.14],
    ['COMPAGNIE', 7.39, 9.1],
    ['FRANÇAISE', 9.27, 10.91],
    ['DU', 11, 11.43],
    ['TOURISME', 11.7, 13.23],
    ['', 13.43, 18.95],
  ],
  [
    ['', 0.2, 4.4],
    ['CHEMINS', 4.62, 6.12],
    ['DE', 6.31, 6.68],
    ['FER', 6.83, 7.37],
    ['', 7.42, 10.2],
    ['BANQUE', 10.25, 11.43],
    ['NATIONALE', 11.6, 13.25],
    ['FRANÇAISE', 13.5, 15.06],
    ['DU', 15.2, 15.58],
    ['COMMERCE', 15.74, 17.25],
    ['EXTERIEUR', 17.42, 18.95],
  ],
]
function points(f: Form, a: number, b: number, y: number, deep: number) {
  const n = Math.round((b - a) / 0.184),
    s = (b - a) / n,
    t = 0.034
  for (let i = 0; i < n; i++) {
    const x = a + i * s
    // Down to a point and up again, one V beside the next.
    f.slab(
      [
        [x, y + cap],
        [x + t, y + cap],
        [x + s / 2, y + 0.045],
        [x + s - t, y + cap],
        [x + s, y + cap],
        [x + s / 2 + 0.012, y],
        [x + s / 2 - 0.012, y],
      ],
      0,
      deep,
    )
  }
}
function lettering(f: Form, rows: [Run[], Run[]]) {
  const deep = 0.07
  f.use('plaster', white)
  rows.forEach((runs, i) => {
    const y = i ? 3.16 : 3.42
    for (const [text, a, b] of runs) {
      if (!text) {
        points(f, a, b, y, deep)
        continue
      }
      const letters: Letter[] = setLine(
        text.replace('Ç', 'C'),
        a,
        b,
        y,
        cap,
        { s: 0.034, t: 0.031 },
        0.22,
      )
      for (const [outline, ...holes] of letters)
        f.slab(
          outline.map((q) => [...q]),
          0,
          deep,
          holes.map((h) => h.map((q) => [...q])),
        )
      const c = text.indexOf('Ç')
      if (c >= 0) f.box(a + ((c + 0.55) * (b - a)) / text.length, y - 0.035, deep / 2, 0.02, 0.035, deep)
    }
  })
}

// Leaf of a door, hinged at x = 0 and running to x = w. Five panes over a tall foot, and a plate
// to push where the leaves meet.
function leaf(f: Form, wide: number) {
  const { top } = doors,
    foot = 0.57,
    row = (top - 0.05 - foot) / 5,
    s = Math.sign(wide),
    W = Math.abs(wide)
  const put = (a: number, b: number, y: number, t: number, deep: number) =>
    f.box((s * (a + b)) / 2, y, 0, b - a, t - y, deep, 0.003)
  f.use('metal', steel)
  put(0, W, 0.012, foot, 0.04)
  put(0, 0.04, foot, top - 0.03, 0.045)
  put(W - 0.04, W, foot, top - 0.03, 0.045)
  put(0, W, top - 0.06, top - 0.025, 0.045)
  for (let i = 1; i < 5; i++) put(0.04, W - 0.04, foot + i * row - 0.012, foot + i * row + 0.012, 0.04)
  put(W - 0.17, W - 0.04, foot, foot + 3 * row, 0.05)
  f.use('pane', 0x9aa8a4)
  const [a, b] = s > 0 ? [0.04, W - 0.04] : [0.04 - W, -0.04]
  f.quad([a, foot, 0], [b, foot, 0], [b, top - 0.06, 0], [a, top - 0.06, 0])
}
function entrance(f: Form) {
  const { z, west: l, pier, east: r, top } = doors
  f.use('plaster', white)
  const [a, b] = pier
  f.box((a + b) / 2, 0.1, z, b - a, low - 0.1, 0.16, 0.006)
  f.box((l + r) / 2, top, z, r - l, low - top, 0.1)
  // Sides and ceiling of the lobby.
  const deep = near + 0.12 - room.porch,
    mid = room.porch + deep / 2
  for (const x of [w - 0.1, e + 0.1]) f.box(x, 0, mid, 0.2, low, -deep)
  f.box((w + e) / 2, low, mid, e - w + 0.4, 0.1, -deep)
  f.use('roughcast', white)
  for (const x of [w - 0.21, e + 0.21]) f.box(x, 0, mid, 0.03, low, -deep)
  f.use('tile', 0x1f2122)
  f.box((a + b) / 2, 0, z, b - a + 0.012, 0.13, 0.172)
  for (const s of [-1, 1]) f.box(s < 0 ? w + 0.006 : e - 0.006, 0, mid, 0.012, 0.13, -deep)
  // The west pair is shut. The east pair stands open for the visitor.
  const one = (x: number, s: number, turn: number) =>
    f.at(x, 0, z, turn, () => leaf(f, s * ((a - l) / 2 - 0.005)))
  one(l, 1, 0)
  one(a, -1, 0)
  one(b, 1, -84)
  one(r, -1, 84)
}

export function bookingRoom(f: Form) {
  f.at(0, room.floor, 0, 0, () => {
    floor(f)
    f.use('plaster', white)
    // Side walls under and over the glass, and the walls that hang over the counters.
    const tall = 0.52
    const wall = (l: number, r: number, b: number, t: number, a: number, c: number) =>
      f.box((l + r) / 2, b, (a + c) / 2, r - l, t - b, a - c, 0.004)
    for (const [l, r] of [
      [west - 0.1, west],
      [east, east + 0.1],
    ]) {
      wall(l, r, 0, sill - 0.03, near, end)
      wall(l, r, sill + tall + 0.03, low, near, end)
    }
    wall(left - 0.12, left + 0.004, low, high, near, end)
    wall(right - 0.004, right + 0.12, low, high, near, end)
    wall(west - 0.1, left - 0.1, low, low + 0.08, near, end)
    wall(right + 0.1, east + 0.1, low, low + 0.08, near, end)
    // Near end: wall over the doors, and the backs of the side rooms.
    wall(left, right, low, high, near + 0.12, near - 0.004)
    for (const [l, r, door] of [
      [west, w, [-4.85, -3.78]],
      [e, east, undefined],
    ] as const) {
      wall(l, r, 0, sill - 0.03, near + 0.12, near)
      wall(l, r, sill + tall + 0.03, low, near + 0.12, near)
      if (door) {
        f.use('wood', 0x3a2c22)
        f.box((door[0] + door[1]) / 2, 0, near - 0.01, door[1] - door[0], 2.23, 0.03, 0.004)
        f.use('plaster', white)
      }
    }
    // Far end: the wall over the counter, the recess with its two openings and the small rooms.
    wall(left, right, low, high, far + 0.004, far - 0.12)
    wall(left, right, low, low + 0.08, far, end)
    wall(left, right, 0, 2.52, end, end - 0.1)
    wall(left, right, 2.55 + glass.far.size[1] / 1000 + 0.03, low, end, end - 0.1)
    for (const [l, r, a, b] of [
      [left - 0.12, left, -25.28, -26.4],
      [right, right + 0.12, -25.53, -26.73],
    ]) {
      wall(l, r, 0, low, far, a)
      wall(l, r, 0, low, b, end)
      wall(l, r, 2.31, low, a, b)
    }
    for (const [l, r] of [
      [west, left - 0.12],
      [right + 0.12, east],
    ]) {
      wall(l, r, 0, low, far, far - 0.1)
      wall(l, r, 0, low, end, end - 0.1)
    }
    // Ceiling with the long skylight, seven panes wide.
    const { l, r, near: a, far: b } = sky,
      lip = 0.1
    wall(left, l, high, high + lip, near, far)
    wall(r, right, high, high + lip, near, far)
    wall(l, r, high, high + lip, near, a)
    wall(l, r, high, high + lip, b, far)
    const pitch = (r - l) / 7,
      n = Math.round((a - b) / pitch)
    f.use('milk', 0xe9ebe6)
    f.quad([l, high + lip, b], [r, high + lip, b], [r, high + lip, a], [l, high + lip, a])
    f.use('metal', steel)
    for (let i = 0; i <= 7; i++)
      f.box(l + i * pitch, high + lip - 0.03, (a + b) / 2, 0.018, 0.028, a - b)
    for (let i = 0; i <= n; i++)
      f.box((l + r) / 2, high + lip - 0.028, a - (i * (a - b)) / n, r - l, 0.026, 0.018)
    entrance(f)
    counters(f)
    frieze(f)
    lamps(f)
    f.at(left, 0, near, -90, () => lettering(f, onWest))
    f.at(right, 0, far, 90, () => lettering(f, onEast))
    // Rack for folders on the west wall. What stood in it cannot be read.
    f.use('wood', 0x35291f)
    f.at(west, 0, -5.6, -90, () => {
      f.box(2.4, 0.95, 0.02, 4.8, 1.02, 0.03, 0.004)
      for (let i = 0; i < 9; i++) f.box(2.4, 0.95 + i * 0.12, 0.07, 4.8, 0.014, 0.09, 0.002)
      for (let i = 0; i <= 16; i++) f.box(i * 0.3, 0.95, 0.06, 0.012, 1.02, 0.07, 0.002)
    })
  })
}
