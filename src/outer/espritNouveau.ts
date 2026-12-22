import { Vector3 } from 'three'
import { grassPlot } from '../gardens.ts'
import { ironPot } from '../cours/sweden.ts'
import { Form, letters, type XYZ } from '../cours/form.ts'

// Le Corbusier and Pierre Jeanneret, read from four photographs of 1925 in the
// Fondation Le Corbusier and Cnum plate II-65, solved together. The longest
// dimension, 15.5 m, comes from the October aerial. See research/atlas/outer.md.
// Local x runs east along the front, y up, z out to the south.
export const cell = {
  width: 12.95,
  depth: 15.5,
  bay: 3.1,
  foot: 0.77,
  floor: 1.1,
  sill: 1.96,
  rail: 2.95,
  band: 4.12,
  ceiling: 7.24,
  top: 8.5,
  // Loggia, wall of the living room, then its great window.
  loggia: 7.63,
  room: 7.92,
}
// The diorama hall is an oval. The front of the cell cuts into it.
export const diorama = { x: -6.5, z: -7.4, rx: 8.2, rz: 7.7, top: 7.32, band: 4.19 }
export const hole = { x: 2.64, z: -4.11, r: 1.88 }
const column = { x: 5.16, z: -6.2 }
const back = -9.3

const lime = 0xe9e3d5,
  bright = 0xf0ebdf,
  sienna = 0x6e3023,
  umber = 0x4b2b22,
  soffit = 0xddd6c6,
  pale = 0xc9ced0,
  iron = 0x23272a,
  // The two letters over their brown field, after the rebuilt pavilion in Bologna.
  field = 0x5b2c26,
  face = 0xe5d9b9,
  side = 0x7d808a,
  lit = 0xb3b3b0

type P = [number, number]
const rect = (l: number, b: number, r: number, t: number): P[] => [
  [l, b],
  [r, b],
  [r, t],
  [l, t],
]
const ring = (x: number, y: number, r: number, n = 48): P[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n
    return [x + r * Math.cos(a), y + r * Math.sin(a)]
  })

// Faces of a block letter pushed back along v, painted flat on the wall.
function painted(f: Form, outline: P[], [vx, vy]: P, z: number) {
  const n = outline.length
  let area = 0
  for (let i = 0; i < n; i++) {
    const [a, b] = [outline[i], outline[(i + 1) % n]]
    area += a[0] * b[1] - b[0] * a[1]
  }
  for (let i = 0; i < n; i++) {
    const [a, b] = [outline[i], outline[(i + 1) % n]]
    const s = Math.sign(area),
      out = [(b[1] - a[1]) * s, (a[0] - b[0]) * s]
    if (out[0] * vx + out[1] * vy <= 1e-6) continue
    const up = Math.abs(out[1]) > Math.abs(out[0]) * 4
    f.use('plaster', up ? lit : side)
    f.slab([a, b, [b[0] + vx, b[1] + vy], [a[0] + vx, a[1] + vy]], z + (up ? 0.004 : 0), 0)
  }
  f.use('plaster', face)
  f.slab(outline, z + 0.008, 0)
}

function eastWall(f: Form) {
  const { width, depth, bay, foot, band, top } = cell
  // u runs north along the wall.
  f.at(width, 0, 0, -90, () => {
    const post = 0.125,
      high: P = [4.28, cell.ceiling],
      low: P = [1.07, 3.97]
    const holes: P[][] = []
    const span = (i: number): P => [i ? i * bay + 0.1 + post : 0.18, (i + 1) * bay + 0.1 - post]
    for (let i = 0; i < 2; i++)
      for (const [b, t] of [high, low]) holes.push(rect(span(i)[0], b, span(i)[1], t))
    holes.push(rect(span(2)[0], low[0], span(2)[1], low[1]))
    holes.push(rect(span(3)[0], low[0], span(3)[1], low[1]))
    holes.push(rect(span(4)[0], foot + 0.3, 15.25, low[1]))
    f.use('plaster', lime)
    f.slab(rect(0, foot, depth, top), -0.09, 0.09, holes)
    // Sunk infill of the two lower bays, with the kitchen window.
    f.use('plaster', bright)
    f.slab(rect(span(2)[0], low[0], span(2)[1], low[1]), -0.07, 0)
    const pane = rect(10.1, 1.95, 11.2, 2.9)
    f.slab(rect(span(3)[0], low[0], span(3)[1], low[1]), -0.18, 0.11, [pane])
    f.box(10.65, 1.9, -0.05, 1.24, 0.05, 0.12)
    f.use('metal', iron)
    for (const u of [10.13, 10.65, 11.17]) f.box(u, 1.95, -0.16, 0.05, 0.95, 0.05)
    for (const y of [1.95, 2.86]) f.box(10.65, y, -0.16, 1.1, 0.05, 0.05)
    f.use('glass', 0x1d2526)
    f.slab(pane, -0.17, 0)
    f.use('metal', iron)
    f.slab(ring(11.02, 3.18, 0.13, 20), -0.06, 0.02)
    // The letters, two storeys high behind the frame.
    f.use('plaster', field)
    for (let i = 0; i < 2; i++)
      for (const [b, t] of [high, low])
        f.slab(rect(span(i)[0] - 0.02, b - 0.02, span(i)[1] + 0.02, t + 0.02), -0.075, 0)
    const E: P[] = [
      [0.36, 1.24],
      [2.46, 1.24],
      [2.46, 1.87],
      [0.96, 1.87],
      [0.96, 4.45],
      [2.05, 4.45],
      [2.05, 5],
      [0.96, 5],
      [0.96, 6.06],
      [2.48, 6.06],
      [2.48, 6.66],
      [0.36, 6.66],
    ]
    painted(f, E, [0.45, 0.4], -0.068)
    const N: P[] = [
      [3.87, 1.24],
      [4.42, 1.24],
      [4.42, 4.86],
      [5.38, 1.24],
      [5.93, 1.24],
      [5.93, 6.68],
      [5.37, 6.68],
      [5.37, 3.25],
      [4.42, 6.68],
      [3.87, 6.68],
    ]
    painted(f, N, [-0.45, 0.4], -0.068)
    f.use('plaster', bright)
    for (const [l, r] of [
      [2.35, span(0)[1]],
      [span(1)[0], 3.88],
    ])
      f.slab(rect(l, 2.73, r, 3.52), -0.052, 0.006)
    f.use('metal', 0x26201d)
    letters(f, 'LES', 2.8, 3.17, -0.043, 0.44, 0.22, 0.062, 0.002)
    letters(f, 'NOU', 2.8, 2.87, -0.043, 0.44, 0.22, 0.062, 0.002)
    letters(f, 'PRIT', 3.58, 3.17, -0.043, 0.44, 0.22, 0.062, 0.002)
    letters(f, 'VEAU', 3.58, 2.87, -0.043, 0.44, 0.22, 0.062, 0.002)
    f.box(2.635, 3.33, -0.043, 0.025, 0.06, 0.002)
    for (const [text, y, w, h] of [
      ['REVUE INTERNATIONALE', 3.24, 1.85, 0.115],
      ['DE', 3.1, 0.1, 0.05],
      ['LACTIVITE', 2.92, 0.95, 0.12],
      ['CONTEMPORAINE', 2.74, 1.5, 0.12],
      ['OZENFANT', 1.94, 0.92, 0.12],
      ['CH E JEANNERET', 1.7, 1.38, 0.12],
    ] as const)
      letters(f, text, 7.75 + (y < 2 ? 0.15 : 0), y, -0.062, w, h, h * 0.2, 0.004)
    // Open service porch in the last bay.
    f.use('plaster', lime)
    const [l, r] = [span(4)[0], 15.25]
    f.quad([l, 1, -2.6], [r, 1, -2.6], [r, 3, -2.6], [l, 3, -2.6])
    f.quad([l, 1, -0.09], [l, 1, -2.6], [l, 3.97, -2.6], [l, 3.97, -0.09])
    f.quad([r, 1, -2.6], [r, 1, -0.09], [r, 3.97, -0.09], [r, 3.97, -2.6])
    f.use('plaster', umber)
    f.quad([l, 3.97, -2.6], [r, 3.97, -2.6], [r, 3.97, -0.09], [l, 3.97, -0.09])
    f.use('stone', 0xb9b2a5)
    f.box((l + r) / 2, 0.97, -1.3, r - l, 0.1, 2.6)
    f.use('metal', iron)
    for (const u of [l + 0.2, l + 0.45, l + 0.72, l + 2, r - 0.03]) f.box(u, 3, -2.55, 0.05, 0.97, 0.06)
    f.box((l + r) / 2, 2.97, -2.55, r - l, 0.06, 0.06)
    f.use('glass', 0xb8c4c6)
    f.slab(rect(l, 3, r, 3.97), -2.58, 0)
  })
}

function front(f: Form) {
  const { width, foot, sill, rail, ceiling, top, loggia, room } = cell
  f.use('plaster', lime)
  f.slab(rect(0, foot, width, top), -0.28, 0.28, [
    rect(0.22, sill, loggia, ceiling),
    rect(room, sill, width - 0.26, ceiling),
  ])
  // Coping, soffit of the slab and the short piles under it.
  f.box(width / 2, foot - 0.24, -8, width - 0.5, 0.24, 15)
  f.use('stone', 0xb3aa9b)
  for (const x of [0.2, 4.2, 8, width - 0.2])
    for (const z of [-0.22, -6.2, -12.4]) f.box(x, 0, z, 0.32, foot, 0.32)
  f.use('stone', 0x575148)
  f.box(width / 2, 0, -8, width - 1.4, foot - 0.2, 14.2)
  // Rail over the hanging garden, with three panels between open bays.
  f.use('wood', 0x857b70)
  f.box((0.22 + loggia) / 2, rail - 0.05, -0.12, loggia - 0.22, 0.07, 0.14)
  const tints = [0xe8dcb4, 0xc3ccd4, 0xe8dcb4]
  ;[
    [0.22, 1.63],
    [3.07, 4.3],
    [5.98, 7.22],
  ].forEach(([l, r], i) => {
    f.use('plaster', tints[i])
    f.box((l + r) / 2, sill, -0.12, r - l, rail - sill - 0.05, 0.05)
  })
  f.use('metal', 0xd8d3c6)
  f.box(5.25, sill, -0.12, 0.035, rail - sill - 0.05, 0.035)
  // The great window: painted steel, irregular lights in one regular frame.
  const [l, r] = [room, width - 0.26]
  f.use('metal', iron)
  for (const y of [6.18, 5.15, 2.95]) f.box((l + r) / 2, y - 0.03, -0.14, r - l, 0.06, 0.09)
  f.box((l + r) / 2, 3.97, -0.12, r - l, 0.16, 0.14)
  for (const y of [sill, ceiling - 0.07]) f.box((l + r) / 2, y, -0.14, r - l, 0.07, 0.09)
  for (const x of [l + 0.03, 8.47, 9.65, 10.23, 10.8, 12, r - 0.03])
    for (const [b, t] of [
      [sill, 3.97],
      [4.13, ceiling],
    ])
      f.box(x, b, -0.14, 0.045, t - b, 0.075)
  f.use('pane', 0x9fb0ae)
  f.slab(rect(l, 4.13, r, ceiling), -0.15, 0)
  f.slab(rect(l, sill, 9.65, 3.97), -0.15, 0)
  f.slab(rect(10.8, sill, r, 3.97), -0.15, 0)
  f.slab(rect(9.65, 2.98, 10.8, 3.97), -0.15, 0)
  // Two leaves stand open into the room.
  for (const s of [-1, 1])
    f.at(s < 0 ? 9.68 : 10.77, 0, -0.17, s * 78, () => {
      const x = -s * 0.28
      f.use('metal', iron)
      for (const i of [-1, 1]) f.box(x + i * 0.26, sill + 0.07, 0, 0.04, 0.86, 0.04)
      for (const y of [sill + 0.07, 2.88]) f.box(x, y, 0, 0.54, 0.04, 0.04)
      f.use('pane', 0x9fb0ae)
      f.slab(rect(x - 0.26, sill + 0.1, x + 0.26, 2.9), 0, 0)
    })
  // Curtains of the lower lights, parted over the open leaves.
  f.use('plaster', 0xf1eee4)
  const hang = (a: number, b: number, low: (x: number) => number, z = -0.36, head = 3.95) => {
    const n = Math.round((b - a) / 0.035)
    for (let i = 0; i < n; i++) {
      const p = (k: number): [number, number, number] => {
        const x = a + ((b - a) * k) / n
        return [x, low(x), z + 0.035 * Math.sin(k * 1.35) + 0.012 * Math.sin(k * 0.53)]
      }
      const [x, y, w] = p(i),
        [X, Y, v] = p(i + 1)
      f.quad([x, y, w], [X, Y, v], [X, head, v], [x, head, w])
      f.quad([X, Y, v], [x, y, w], [x, head, w], [X, head, v])
    }
  }
  hang(l + 0.02, 9.6, () => sill)
  hang(9.6, 10.2, (x) => 2.95 + 0.98 * ((x - 9.6) / 0.6) ** 1.4)
  hang(10.24, 10.8, (x) => 2.97 + 0.95 * ((10.8 - x) / 0.56) ** 1.4)
  hang(10.8, r - 0.02, () => sill)
  hang(12.1, r - 0.02, () => 4.2, -0.32, ceiling - 0.05)
  hang(l + 0.02, 8.2, () => 4.2, -0.32, ceiling - 0.05)
  // Balcony box hung under the window.
  f.use('plaster', bright)
  f.box(10.32, 0.86, 0.24, 1.98, sill - 0.86, 0.48, 0.008)
}

function loggiaRoom(f: Form) {
  const { width, foot, floor, bay, ceiling, top, loggia, room, band } = cell
  // West wall. A door opens on the steps in the corner by the diorama.
  const west = (f: Form, z: number, out: number) => {
    const door = rect(-1.47, floor, -0.78, 2.96)
    f.slab(
      [
        [-9.3, foot],
        [-0.28, foot],
        [-0.28, z < 0 ? ceiling : top],
        ...(z < 0
          ? ([[-9.3, ceiling]] as P[])
          : ([
              [-3.05, top],
              [-3.05, 7.65],
              [-9.3, 7.65],
            ] as P[])),
      ],
      z,
      out,
      [door],
    )
  }
  f.use('plaster', lime)
  f.at(0, 0, 0, 90, () => west(f, 0, 0))
  f.use('plaster', 0xd9d3c6)
  f.at(0.22, 0, 0, -90, () => {
    const door = rect(0.78, floor, 1.47, 2.96)
    f.slab(rect(0.28, floor, 9.3, ceiling + 0.4), 0, 0, [door])
    // Posts and rail stand proud of the infill.
    for (const u of [bay, 2 * bay]) f.box(u, floor, 0.03, 0.2, ceiling - floor, 0.06)
    f.box(4.8, band - 0.17, 0.03, 9, 0.33, 0.06)
  })
  for (const z of [-0.78, -1.47]) f.box(0.11, floor, z, 0.22, 1.86, 0.02)
  f.box(0.11, 2.96, -1.125, 0.22, 0.02, 0.69)
  // Parapet returns.
  f.use('plaster', lime)
  f.box(0.11, top - 0.02, -1.66, 0.22, 0.02, 2.77)
  f.box(0.11, 7.65, -6.2, 0.22, 0.02, 6.3)
  f.quad([0.22, ceiling, -9.3], [0.22, ceiling, -0.28], [0.22, 7.65, -0.28], [0.22, 7.65, -9.3])

  // Ceiling with its round eye for the tree, and the roof above.
  f.at(
    0,
    ceiling,
    0,
    0,
    () => {
      // Turned so that the slab lies flat: outline y runs north.
      const eye = ring(hole.x, -hole.z, hole.r, 64)
      const flat: P[] = [
        [0.1, 0.1],
        [room, 0.1],
        [room, 9.4],
        [column.x, 9.4],
        [column.x, 6.4],
        [0.1, 6.4],
      ]
      f.use('plaster', soffit)
      f.slab(flat, 0, 0.36, [eye], true)
    },
    -Math.PI / 2,
  )
  f.use('plaster', bright)
  f.lathe(
    column.x,
    column.z,
    [
      [floor, 0.16],
      [ceiling, 0.16],
    ],
    24,
  )
  f.use('stone', 0x8f897d)
  f.box((loggia + width) / 2, 7.55, -7.7, width - loggia, 0.12, 15.2)
  f.box(4, 7.55, -12.4, 7.6, 0.12, 6)

  // Paving slabs of a metre, lightly uneven in tone.
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 9; j++) {
      const w = i === 7 ? 0.4 : 1
      f.use('stone', 0xa9a294, f.vary(0.09))
      f.box(0.24 + i + w / 2, floor - 0.06, -0.3 - j - 0.5, w - 0.012, 0.06, 0.988)
    }

  // Living room wall, burnt sienna, with the frame showing through.
  f.at(loggia, 0, 0, 90, () => {
    const door = rect(-1.75, floor, -0.95, 3)
    const corner = rect(-8.95, 4.35, -6.5, 6.25)
    f.use('plaster', sienna)
    f.slab(rect(-9.3, floor, -0.28, ceiling), 0, 0, [door, corner])
    for (const u of [-bay, -2 * bay]) f.box(u, floor, 0.025, 0.2, ceiling - floor, 0.05)
    f.box(-3.2, band - 0.17, 0.02, 6, 0.33, 0.04)
    glazed(f, corner, [-8.2, -7.3], 5.15)
    // Door frame and the name of the hanging garden beside it.
    f.use('metal', 0xd8d3c6)
    for (const u of [-1.75, -0.95]) f.box(u, floor, 0, 0.05, 1.9, 0.08)
    f.use('plaster', bright)
    letters(f, 'JARDIN SUSPENDU DE', -0.62, 2.62, 0.002, 0.5, 0.034, 0.007, 0.002)
    letters(f, 'CHAQUE VILLA DE', -0.62, 2.56, 0.002, 0.44, 0.034, 0.007, 0.002)
    letters(f, 'L IMMEUBLE VILLAS', -0.62, 2.5, 0.002, 0.48, 0.034, 0.007, 0.002)
    // Planting trough along the wall.
    f.box(-5.4, floor, 0.32, 7, 0.42, 0.06)
    f.box(-5.4, floor, 0.15, 7, 0.34, 0.3)
    f.box(-1.92, floor, 0.16, 0.06, 0.42, 0.34)
  })
  // Back of the court: dark wall above the gallery, bedroom windows to the right.
  f.at(0, 0, back, 0, () => {
    const lights = rect(5.32, 4.4, 7.6, 6.25)
    const door = rect(6.3, floor, 7.3, 3.05)
    f.use('plaster', umber)
    f.slab(rect(0.22, floor, loggia, 7.62), 0, 0, [lights, door])
    glazed(f, lights, [5.9, 6.95], 5.15)
    f.use('metal', iron)
    for (const x of [6.3, 6.8, 7.3]) f.box(x, floor, 0, 0.045, 1.95, 0.06)
    f.use('pane', 0x93a5a3)
    f.slab(door, -0.02, 0)
  })
  // Gallery on the upper floor, open to the sky.
  f.use('plaster', bright)
  f.box((0.22 + column.x) / 2, 3.9, column.z, column.x - 0.22, 0.5, 0.14)
  f.use('plaster', soffit)
  f.box((0.22 + column.x) / 2, 3.72, -7.8, column.x - 0.22, 0.2, 3.1)
  f.use('plaster', 0xe0d8c8)
  f.box((0.22 + column.x) / 2, floor, -7.1, column.x - 0.22, 2.7, 0.12)
  f.box(column.x - 0.06, floor, -8.2, 0.12, 2.7, 2.2)
  // Half-round table fixed to the parapet, and the garden chairs of the plate.
  f.use('stone', 0xd9d4c8)
  const half = Array.from({ length: 17 }, (_, i): P => {
    const a = (i * Math.PI) / 16
    return [5.1 + 0.62 * Math.cos(a), 0.3 + 0.62 * Math.sin(a)]
  })
  f.at(0, 1.78, 0, 0, () => f.slab(half, 0, 0.07, [], true), -Math.PI / 2)
  f.box(6.35, 1.8, -1.3, 0.75, 0.05, 1.3)
  f.use('metal', 0xdcd8cd)
  for (const x of [6.05, 6.65])
    for (const z of [-0.75, -1.85])
      f.tube(
        [
          [x, floor, z],
          [x, 1.8, z],
        ],
        0.018,
        8,
      )
  gardenChair(f, 5.55, -1.5, 70)
  gardenChair(f, 6.4, -2.5, 170)
  gardenChair(f, 4.2, -2.1, 40)
}
function glazed(f: Form, hole: P[], bars: number[], middle: number) {
  const [[l, b], , [r, t]] = hole
  f.use('metal', iron)
  for (const x of [l + 0.03, ...bars, r - 0.03]) f.box(x, b, 0, 0.045, t - b, 0.07)
  for (const y of [b, middle, t - 0.05]) f.box((l + r) / 2, y, 0, r - l, 0.05, 0.07)
  f.use('plaster', 0xe4e0d5)
  const n = Math.round((r - l) / 0.05)
  for (let i = 0; i < n; i++) {
    const p = (k: number): [number, number] => [l + ((r - l) * k) / n, -0.14 + 0.03 * Math.sin(k * 1.3)]
    const [x, z] = p(i),
      [X, Z] = p(i + 1)
    f.quad([x, b, z], [X, b, Z], [X, t, Z], [x, t, z])
  }
  f.use('pane', 0x93a5a3)
  f.slab(hole, -0.02, 0)
}
// Bent wire chair with hoop back and arms.
function gardenChair(f: Form, x: number, z: number, bearing: number) {
  f.at(x, cell.floor, z, bearing, () => {
    f.use('metal', 0xe6e2d8)
    const seat = Array.from({ length: 19 }, (_, i): XYZ => {
      const a = (i * 2 * Math.PI) / 18
      return [0.2 * Math.sin(a), 0.44, 0.19 * Math.cos(a)]
    })
    f.tube(seat, 0.011, 6)
    f.lathe(
      0,
      0,
      [
        [0.435, 0.19],
        [0.445, 0.19],
        [0.445, 0],
      ],
      18,
    )
    const hoop = (w: number, h: number, lean: number): XYZ[] =>
      Array.from({ length: 13 }, (_, i) => {
        const a = (i * Math.PI) / 12
        return [w * Math.cos(a), 0.44 + h * Math.sin(a) ** 0.7, -0.14 - lean * Math.sin(a)]
      })
    f.tube(hoop(0.18, 0.44, 0.09), 0.01, 6)
    f.tube(hoop(0.11, 0.32, 0.06), 0.007, 6)
    const arm = Array.from({ length: 15 }, (_, i): XYZ => {
      const a = (-0.62 + (i / 14) * 2.24) * Math.PI
      return [0.27 * Math.cos(a) * -1, 0.66, 0.06 - 0.27 * Math.sin(a)]
    })
    f.tube(arm, 0.01, 6)
    for (const s of [-1, 1]) {
      f.tube(
        [
          [s * 0.16, 0.44, 0.12],
          [s * 0.19, 0.2, 0.17],
          [s * 0.21, 0, 0.21],
        ],
        0.011,
        6,
      )
      f.tube(
        [
          [s * 0.15, 0.44, -0.13],
          [s * 0.18, 0.2, -0.18],
          [s * 0.2, 0, -0.23],
        ],
        0.011,
        6,
      )
      f.tube(
        [
          [s * 0.17, 0.44, 0.13],
          [s * 0.25, 0.55, 0.15],
          [s * 0.26, 0.66, 0.1],
        ],
        0.009,
        6,
      )
    }
  })
}

// What the great window shows: one tall room, a gallery at the back and the
// standard cases on their tube legs.
function living(f: Form) {
  const { width, floor, ceiling, room, band } = cell
  const [l, r, b] = [room, width - 0.12, -9.2]
  f.use('plaster', 0xd8d4c9)
  f.quad([l, floor, -0.28], [l, floor, b], [l, ceiling, b], [l, ceiling, -0.28])
  f.use('plaster', 0xe3dccd)
  f.quad([r, floor, b], [r, floor, -0.28], [r, ceiling, -0.28], [r, ceiling, b])
  f.use('plaster', 0xbfc9cf)
  f.quad([l, floor, b], [r, floor, b], [r, ceiling, b], [l, ceiling, b])
  f.use('plaster', 0xe6e1d5)
  f.quad([l, ceiling, b], [r, ceiling, b], [r, ceiling, -0.28], [l, ceiling, -0.28])
  f.use('stone', 0xb0a796)
  f.quad([l, floor, -0.28], [r, floor, -0.28], [r, floor, b], [l, floor, b])
  // Gallery floor and its solid parapet.
  f.use('plaster', 0xddd8cb)
  f.box((l + r) / 2, band - 0.15, -7, r - l, 0.25, 4.4)
  f.use('plaster', 0x9b6a4b)
  f.box((l + r) / 2, band + 0.1, -4.8, r - l, 0.85, 0.07)
  f.use('wood', 0x2b2420)
  const casing = (x: number, y: number, z: number, w: number) => {
    f.use('plaster', 0xe8e4d9)
    f.box(x, y, z, w, 0.75, 0.38, 0.004)
    f.use('metal', 0x17191b)
    for (let i = 0; i * 0.75 < w - 0.1; i++)
      f.box(x - w / 2 + 0.375 + i * 0.75, y + 0.035, z + 0.185, 0.69, 0.68, 0.02)
  }
  casing(9.4, floor + 0.75, -3.4, 1.5)
  casing(9.4, floor, -6.6, 1.5)
  casing(9.4, floor + 0.75, -6.6, 1.5)
  f.use('metal', 0xc9ccca)
  for (const x of [8.75, 10.05])
    for (const z of [-3.25, -3.55])
      f.tube(
        [
          [x, floor, z],
          [x, floor + 0.75, z],
        ],
        0.014,
        8,
      )
  // Two leather club chairs.
  for (const [x, z, turn, c] of [
    [11.3, -2.6, 200, 0x2a211c],
    [9.1, -1.7, 40, 0x6d4a33],
  ])
    f.at(x, floor, z, turn, () => {
      f.use('wood', c)
      f.box(0, 0.1, 0, 0.62, 0.3, 0.72, 0.05)
      for (const s of [-1, 1]) f.box(s * 0.36, 0.08, 0, 0.16, 0.5, 0.8, 0.05)
      f.box(0, 0.3, -0.34, 0.6, 0.52, 0.18, 0.06)
    })
}

function dioramaHall(f: Form) {
  const { x, z, rx, rz, top, band } = diorama
  const n = 72
  const at = (i: number, out = 0): P => {
    const a = (i * 2 * Math.PI) / n
    return [x + (rx + out) * Math.sin(a), z + (rz + out) * Math.cos(a)]
  }
  // The cell hides the slice east of its wall.
  const seen = (i: number) => at(i + 0.5)[0] < 0.1
  let run = 0
  for (let i = 0; i < n; i++) {
    if (!seen(i)) continue
    const strip = (b: number, t: number, out: number, colour: number) => {
      const [a, c] = [at(i, out), at(i + 1, out)]
      f.use('plaster', colour)
      f.quad([a[0], b, a[1]], [c[0], b, c[1]], [c[0], t, c[1]], [a[0], t, a[1]])
    }
    const ledge = (y: number, out: number, up: boolean) => {
      const [a, c, A, C] = [at(i), at(i + 1), at(i, out), at(i + 1, out)]
      const q: XYZ[] = [
        [A[0], y, A[1]],
        [C[0], y, C[1]],
        [c[0], y, c[1]],
        [a[0], y, a[1]],
      ]
      if (up) f.quad(q[0], q[1], q[2], q[3])
      else f.quad(q[3], q[2], q[1], q[0])
    }
    strip(0.5, top, 0, 0xd4cdbf)
    strip(0, 0.5, 0.05, 0xb0a797)
    ledge(0.5, 0.05, true)
    strip(band - 0.13, band + 0.13, 0.06, 0xded8ca)
    ledge(band + 0.13, 0.06, true)
    ledge(band - 0.13, 0.06, false)
    strip(top - 0.26, top + 0.12, 0.06, 0xded8ca)
    ledge(top - 0.26, 0.06, false)
    f.use('plaster', 0xded8ca)
    ledge(top + 0.12, -0.3, true)
    // Flat roof, felted grey.
    f.use('stone', 0x8d877c)
    const [a, c] = [at(i, -0.3), at(i + 1, -0.3)]
    f.tri([a[0], top, a[1]], [c[0], top, c[1]], [x, top + 0.12, z])
    if (run++ % 5 === 2) {
      const [px, pz] = at(i + 0.5, 0.02)
      f.at(px, 0, pz, (-(i + 0.5) * 360) / n, () => {
        f.use('plaster', 0xded8ca)
        f.box(0, 0.5, 0, 0.2, top - 0.6, 0.07)
      })
    }
  }
  // Steps in the corner, up to the hanging garden.
  f.use('stone', 0xc2baab)
  for (let i = 0; i < 6; i++) f.box(-0.24 - 0.27 * i, 0, -1.12, 0.29, 1.1 - i * 0.183, 0.95, 0.01)
}

// Lawn up to a gravel walk 7 m before the front, and shrubs along the oval, by
// floor rays through plate II-65.
const plot = (() => {
  const [l, r, n, s] = [-16, 15.2, 0.75, 7] // west, east, north and south edges
  const curve = (x: number) => s + 0.35 * Math.sin(x * 0.21 + 0.4)
  // Oval first, then the straight front of the cell.
  const near = (x: number) => {
    const q = 1 - ((x - diorama.x) / (diorama.rx + 0.15)) ** 2
    return x < 0 && q > 0
      ? Math.max(-6, diorama.z + (diorama.rz + 0.15) * Math.sqrt(q))
      : x > -0.4
        ? n
        : -6
  }
  return { l, r, curve, near }
})()
export function espritLawn() {
  const { l, r, curve, near } = plot
  const xs = Array.from({ length: 53 }, (_, i) => l + ((r - l) * i) / 52)
  grassPlot(
    'esprit-lawn',
    [...xs.map((x) => [x, curve(x)] as const), ...xs.reverse().map((x) => [x, near(x)] as const)],
    () => 0.06,
  )
}
function garden(f: Form) {
  const { l, r, curve, near } = plot
  const cols = 26
  for (let k = 0; k < cols; k++) {
    const [a, b] = [l + ((r - l) * k) / cols, l + ((r - l) * (k + 1)) / cols]
    f.use('stone', 0x59643a)
    f.quad([a, 0.045, curve(a)], [b, 0.045, curve(b)], [b, 0.045, near(b)], [a, 0.045, near(a)])
    f.quad([a, -0.1, curve(a)], [b, -0.1, curve(b)], [b, 0.05, curve(b)], [a, 0.05, curve(a)])
  }
  // Low wire on stakes along the walk.
  f.use('metal', 0x3b3a34)
  for (let x = l; x < r - 0.5; x += 1.6) {
    f.tube(
      [
        [x, 0, curve(x) - 0.12],
        [x, 0.3, curve(x) - 0.12],
      ],
      0.009,
      5,
    )
    if (x + 1.6 < r) f.bar([x, 0.28, curve(x) - 0.12], [x + 1.6, 0.28, curve(x + 1.6) - 0.12], 0.006)
  }
  const greens = [0x33482a, 0x43592f, 0x55703a, 0x67814a]
  // Loose shrubs: arching stems from the ground, leaves thick towards the top.
  const shrub = (x: number, z: number, h: number, w: number, n: number) => {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + f.random(),
        q = w * (0.4 + 0.6 * f.random())
      const at = (t: number): XYZ => [
        x + Math.cos(a) * q * t * t,
        0.03 + h * (0.75 + 0.03 * i) * t,
        z + Math.sin(a) * q * t * t,
      ]
      f.use('wood', 0x54452f)
      f.tube([at(0), at(0.4), at(0.75), at(1)], 0.009, 4)
      for (let k = 0; k < n / 9; k++) {
        const t = 0.15 + 0.85 * f.random() ** 0.7,
          c = at(t),
          u = f.random() * 6.283,
          d = 0.07 + 0.2 * w * f.random()
        f.leaf(
          [c[0] + Math.cos(u) * d, c[1] + (f.random() - 0.5) * 0.22, c[2] + Math.sin(u) * d],
          new Vector3(Math.cos(u), 0.4, Math.sin(u)),
          0.1,
          greens,
        )
      }
    }
  }
  for (let i = 0; i < 17; i++) {
    const x = -14.6 + i * 0.86 + 0.4 * f.random()
    shrub(x, near(x) + 0.55 + 0.5 * f.random(), 0.7 + 0.75 * f.random(), 0.42 + 0.25 * f.random(), 330)
  }
  // Two small clipped yews by the corner, then the pair beside the plinth.
  for (const [x, z, h] of [
    [-1.15, 1.35, 1.65],
    [-0.45, 1.15, 1.15],
  ]) {
    f.use('wood', 0x2c3a22)
    f.lathe(
      x,
      z,
      [
        [0.02, 0.36],
        [h * 0.5, 0.33],
        [h * 0.85, 0.17],
        [h * 0.97, 0],
      ],
      12,
    )
    for (let i = 0; i < 900; i++) {
      const t = f.random() ** 1.2,
        a = f.random() * 6.283,
        q = 0.39 * (1 - t ** 2.4) + 0.02
      f.leaf(
        [x + q * Math.cos(a), 0.04 + h * t, z + q * Math.sin(a)],
        new Vector3(Math.cos(a), 0.6, Math.sin(a)),
        0.06,
        [0x24351f, 0x2f4427, 0x3b5230],
      )
    }
  }
  shrub(7.0, 3.3, 0.75, 0.3, 260)
  shrub(9.4, 3.6, 0.6, 0.3, 240)
  for (let i = 0; i < 9; i++)
    shrub(13.9 + 0.9 * f.random(), -1.4 * i - 0.3, 0.8 + 0.5 * f.random(), 0.45, 300)
  // The old tree left standing in the hanging garden. It forks in the eye.
  f.use('wood', 0x3f382e)
  const t: XYZ = [2.64, 0, -4.1]
  f.tube([t, [2.6, 1.5, -4.12], [2.68, 3, -4.06], [2.62, 4.4, -4.1], [2.64, 5.8, -4.1]], 0.165, 12)
  f.tube(
    [
      [2.63, 4.5, -4.1],
      [2.5, 5.6, -4.05],
      [2.2, 7, -3.9],
      [2, 8.6, -3.7],
    ],
    0.09,
    9,
  )
  f.tube(
    [
      [2.63, 4.2, -4.1],
      [2.44, 4.55, -4],
      [2.3, 4.7, -3.9],
    ],
    0.028,
    6,
  )
  // Pots on the edge of the hanging garden. coursBeds.ts plants them.
  for (const x of hanging.across) ironPot(f, x, hanging.y, hanging.z)
}

export const hanging = { across: [1.35, 1.8, 2.3], y: cell.floor + 0.35, z: -0.55 }
export function espritNouveau() {
  const f = new Form(112)
  front(f)
  eastWall(f)
  loggiaRoom(f)
  living(f)
  dioramaHall(f)
  garden(f)
  const { width, depth, foot, top } = cell
  // Plain back wall and the upper part of the west wall.
  f.use('plaster', lime)
  f.at(0, 0, -depth, 180, () => f.slab(rect(-width, foot, 0, 7.65), 0, 0))
  f.at(0, 0, 0, 90, () => f.slab(rect(-depth, foot, -9.3, 7.65), 0, 0))
  f.box(width - 0.11, top - 0.02, -depth / 2, 0.22, 0.02, depth)
  f.quad(
    [width - 0.22, 7.6, -depth],
    [width - 0.22, 7.6, -0.1],
    [width - 0.22, top, -0.1],
    [width - 0.22, top, -depth],
  )
  f.quad([width - 0.2, 7.6, -0.28], [0.22, 7.6, -0.28], [0.22, top, -0.28], [width - 0.2, top, -0.28])
  // Plinth of the statue on the lawn. The figure by Lipchitz waits for its scan.
  f.use('stone', 0xcfc8ba)
  f.box(8.3, 0, 4.5, 1.05, 0.42, 1.05, 0.015)
  return f
}
