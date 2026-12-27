import { Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { bay, hall as h, heights, porch, wall } from './bourgeoisPlan.ts'
import { deck } from './tousShell.ts'

// The hall of the bourgeois house: panelled walls, a gallery with a slotted parapet, and the table
// laid in front of the bay. Measured in notice 00159197, whose camera was solved on the windows of
// the bay. The stair, the far wall and the porch follow the furnished plan. The photograph is
// grey, so the colours are inferred. The flower picture over the sideboard is too dark to copy.
const oak = 0x5d4431
const dark = 0x3f2e23
const cream = 0xc4baa5
const y0 = heights.floor
const both = [-1, 1]

export function bourgeoisInside() {
  const f = new Form(1206)
  shell(f)
  westWall(f)
  gallery(f)
  stair(f)
  entry(f)
  sideboard(f)
  diningTable(f)
  for (const [x, z, turn] of h.chairs) f.at(x, y0, z, turn, () => chair(f))
  bayTable(f)
  for (const [x, z, turn] of h.armchairs) f.at(x, y0, z, turn, () => armchair(f))
  sideTable(f)
  lamps(f)
  return f
}
// A flat surface between two points of the plan, seen with `a` at the left.
function face(f: Form, a: P, b: P, low: number, high: number) {
  f.quad([a[0], low, a[1]], [b[0], low, b[1]], [b[0], high, b[1]], [a[0], high, a[1]])
}
// Upright boards with a thin bead over every joint, a skirting and a rail.
function boards(f: Form, a: P, b: P, low: number, high: number, rails = true) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  const turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
  f.at(a[0], 0, a[1], turn, () => {
    const n = Math.max(1, Math.round(long / 0.31))
    f.board([0, 1, 0], () => {
      for (let i = 0; i < n; i++) {
        const [l, r] = [(long * i) / n, (long * (i + 1)) / n]
        f.use('oak', oak, f.vary(0.07))
        f.quad([l, low, 0], [r, low, 0], [r, high, 0], [l, high, 0])
        f.use('oak', oak, 0.82)
        if (i) f.box(l, low, 0.004, 0.022, high - low, 0.016, 0.005)
      }
    })
    if (!rails) return
    f.use('oak', oak, 0.92)
    f.board([1, 0, 0], () => {
      f.box(long / 2, low, 0.008, long, 0.13, 0.03, 0.008)
      f.box(long / 2, high - 0.07, 0.008, long, 0.07, 0.035, 0.008)
    })
  })
}
function shell(f: Form) {
  const inset = wall.thick
  const line: P[] = [
    [h.east, h.south],
    [h.east, wall.front + 0.1],
    ...bay.map(([x, z]): P => [x, z]),
    [h.west - 0.4, wall.front + 0.1],
    [h.west - 0.4, h.south],
  ]
  f.use('drugget', 0x9c907c)
  deck(f, line, y0 - 0.02, y0)
  // The dark rug under the table.
  f.use('drugget', 0x4a3a33)
  const [l, r, n, s] = h.rug
  f.box((l + r) / 2, y0, (n + s) / 2, r - l, 0.012, s - n, 0.004)
  // Ceiling of the bay, under the gallery.
  f.use('plaster', cream)
  const g = wall.front - 0.02
  const under = (a: P, b: P, c: P, d: P) => {
    const y = h.soffit
    f.quad([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]])
  }
  under(bay[2], bay[1], bay[0], bay[3])
  under([h.west, g], [h.east, g], [h.east, h.gallery], [h.west, h.gallery])
  // The inner corners at the feet of the bay.
  for (const x of [-17.3, -14.2]) f.box(x, y0, 10.11, 0.2, h.soffit - y0, 0.32, 0.01)
  // Front wall on both sides of the bay.
  const z = wall.front + inset + 0.012
  boards(f, [h.west, z], [bay[3][0] + 0.24, z], y0, h.soffit)
  const [p, q] = h.window
  boards(f, [bay[0][0] - 0.2, z], [p, z], y0, h.soffit)
  boards(f, [q, z], [h.east, z], y0, h.soffit)
  boards(f, [p, z], [q, z], y0, 1.66, false)
  boards(f, [p, z], [q, z], 2.58, h.soffit, false)
  f.use('oak', oak, 0.95)
  for (const [x, s] of [
    [p, 1],
    [q, -1],
  ])
    if (s > 0) face(f, [x, z - 0.24], [x, z], 1.66, 2.58)
    else face(f, [x, z], [x, z - 0.24], 1.66, 2.58)
  // East and south walls: boards below, plaster above.
  boards(f, [h.east, z], [h.east, h.south], y0, h.soffit)
  boards(f, [h.east, h.south], [h.west, h.south], y0, h.soffit)
  f.use('plaster', cream)
  face(f, [h.east, h.gallery - 0.9], [h.east, h.south], h.soffit, h.ceiling)
  face(f, [h.east, h.south], [h.west - 1.1, h.south], h.soffit, h.ceiling)
  f.use('plaster', 0x6f6352)
  face(f, [h.west - 1.1, h.south], [h.west - 1.1, h.gallery - 0.9], h.soffit, h.ceiling)
  face(f, [h.west - 1.1, h.gallery - 0.9], [h.east, h.gallery - 0.9], h.soffit, h.ceiling)
  f.use('plaster', cream)
  f.quad(
    [h.west - 1.1, h.ceiling, h.gallery - 0.9],
    [h.east, h.ceiling, h.gallery - 0.9],
    [h.east, h.ceiling, h.south],
    [h.west - 1.1, h.ceiling, h.south],
  )
  // Floor of the gallery.
  f.use('oak', oak)
  const y = h.soffit + 0.2
  f.quad(
    [h.west - 1.1, y, h.gallery],
    [h.east, y, h.gallery],
    [h.east, y, h.gallery - 0.9],
    [h.west - 1.1, y, h.gallery - 0.9],
  )
  f.quad(
    [h.west - 1.1, y, h.south],
    [h.west, y, h.south],
    [h.west, y, h.gallery],
    [h.west - 1.1, y, h.gallery],
  )
}
function westWall(f: Form) {
  const [d0, d1] = h.door
  const x = h.west
  const [n0, n1] = h.niche
  const from = wall.front + wall.thick + 0.012
  // Seen from the hall the wall runs from south to north.
  boards(f, [x, h.south], [x, n1], y0, h.soffit)
  boards(f, [x, n1], [x, n0], h.nicheTop, h.soffit, false)
  boards(f, [x, n0], [x, d1 + 0.07], y0, h.soffit)
  if (d0 - 0.05 > from) boards(f, [x, d0 - 0.05], [x, from], y0, h.soffit, false)
  boards(f, [x, d1 + 0.07], [x, d0 - 0.05], h.doorTop + 0.07, h.soffit, false)
  // The recess over the sideboard, with a shelf under a plain dark panel.
  const deep = x - 0.32
  f.use('oak', dark)
  face(f, [deep, n1], [deep, n0], y0, h.nicheTop)
  face(f, [x, n1], [deep, n1], y0, h.nicheTop)
  face(f, [deep, n0], [x, n0], y0, h.nicheTop)
  f.quad([deep, h.nicheTop, n0], [x, h.nicheTop, n0], [x, h.nicheTop, n1], [deep, h.nicheTop, n1])
  f.use('oak', oak, 0.85)
  f.board([0, 0, 1], () => {
    f.box(x - 0.13, 1.755, (n0 + n1) / 2, 0.3, 0.03, n1 - n0, 0.006)
    f.box(x + 0.006, h.nicheTop, (n0 + n1) / 2, 0.03, 0.05, n1 - n0 + 0.1, 0.008)
  })
  f.board([0, 1, 0], () => {
    for (const z of [n0 - 0.025, n1 + 0.025]) f.box(x + 0.006, y0, z, 0.03, h.nicheTop - y0, 0.05, 0.008)
    // The little glazed cupboard at the end of the shelf.
    for (const z of [n0 + 0.02, n0 + 0.42]) f.box(x - 0.02, 1.5, z, 0.04, 0.26, 0.03, 0.005)
  })
  f.use('pane', 0x9aa09c)
  face(f, [x - 0.03, n0 + 0.41], [x - 0.03, n0 + 0.03], 1.52, 1.74)
  // Frame of the door.
  f.use('oak', oak, 0.8)
  f.board([0, 1, 0], () => {
    for (const z of [d0 - 0.025, d1 + 0.035])
      f.box(x - 0.44, y0, z, 0.96, h.doorTop + 0.07 - y0, z < d0 ? 0.05 : 0.07, 0.01)
  })
  f.board([0, 0, 1], () => f.box(x - 0.44, h.doorTop, (d0 + d1) / 2, 0.96, 0.07, d1 - d0 + 0.12, 0.01))
}
// The gallery round two sides: a white parapet cut by upright slots.
function gallery(f: Form) {
  const { soffit, parapet, slot } = h
  const top = parapet
  const run = (long: number, slots: readonly number[]) => {
    const w = 0.036
    f.use('plaster', 0xd0c8b6)
    const holes = slots.map((x) => [
      [x - w, slot[0]],
      [x + w, slot[0]],
      [x + w, slot[1]],
      [x - w, slot[1]],
    ])
    f.slab(
      [
        [0, soffit],
        [long, soffit],
        [long, top],
        [0, top],
      ],
      -0.045,
      0.045,
      holes,
      true,
    )
    f.use('plaster', 0xd6cfbe)
    f.box(long / 2, top - 0.005, -0.022, long, 0.045, 0.1, 0.01)
  }
  // Toward the bay, left to right from the west.
  f.at(h.west, 0, h.gallery, 0, () => {
    const long = h.stair - h.west
    run(
      long,
      [...Array(16).keys()]
        .map((i) => 0.17 + 0.144 * i)
        .concat([2.62, 2.764].filter((x) => x < long - 0.1)),
    )
    // A woven cover hangs over the parapet at the head of the stair.
    const [l, r] = [h.cover[0] - h.west, h.cover[1] - h.west]
    f.use('drugget', 0x3d322d)
    f.box((l + r) / 2, 2.73, 0.012, r - l, top - 2.73 + 0.06, 0.018, 0.005)
    f.box((l + r) / 2, top + 0.045, -0.022, r - l, 0.015, 0.13, 0.005)
    f.use('drugget', 0x9d8e78)
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < 12; i++) {
        const [x, y] = [l + 0.03 + ((r - l - 0.06) * (i + (j % 2 ? 0.75 : 0.25))) / 12, 2.79 + j * 0.076]
        f.quad(
          [x - 0.013, y, 0.0225],
          [x + 0.013, y, 0.0225],
          [x + 0.013, y + 0.02, 0.0225],
          [x - 0.013, y + 0.02, 0.0225],
        )
      }
    f.use('drugget', 0xb9ad98)
    for (let i = 0; i < 40; i++) {
      const x = l + ((r - l) * (i + 0.5)) / 40
      f.box(x, 2.67 + 0.012 * Math.sin(i * 2.1), 0.012, 0.009, 0.07, 0.009)
    }
  })
  f.at(h.west, 0, h.south, -90, () => {
    const long = h.south - h.gallery
    const last = h.south - 11.54
    run(
      long,
      [...Array(24).keys()].map((i) => last - 0.15 * i).filter((x) => x > 0.15),
    )
  })
}
// The stair comes down along the east wall from the end of the gallery. Its side is boarded.
function stair(f: Form) {
  const [head, foot] = h.flight
  const n = 14
  const top = h.soffit + 0.2
  const [rise, tread] = [(top - y0) / n, (foot - head) / (n - 1)]
  const [l, r] = [h.stair, h.east]
  for (let i = 0; i < n - 1; i++) {
    const y = y0 + (i + 1) * rise
    const z = foot - i * tread
    f.use('oak', oak, f.vary(0.05))
    f.board([1, 0, 0], () => {
      f.quad([l, y - rise, z], [r, y - rise, z], [r, y, z], [l, y, z])
      f.box((l + r) / 2, y - 0.035, z - tread / 2 + 0.012, r - l, 0.035, tread + 0.03, 0.008)
    })
  }
  // The string follows the slope, and boards fill the side below it down to the floor.
  const slope = (top - y0) / (foot - head)
  const at = (z: number) => y0 + (foot - z) * slope
  f.use('oak', dark)
  const x = l - 0.02
  f.quad(
    [x, at(head) + 0.1, head - 0.12],
    [x, at(foot) + 0.1, foot],
    [x, at(foot) + 0.42, foot],
    [x, at(head) + 0.42, head - 0.12],
  )
  f.box(x + 0.02, y0, foot + 0.02, 0.09, 1.15, 0.09, 0.014)
  f.bar([x + 0.02, at(foot) + 1.0, foot], [x + 0.02, at(head) + 1.0, head], 0.06, 0.05)
  const count = 24
  for (let i = 1; i < count; i++) {
    const z = foot + ((head - foot) * i) / count
    f.box(x + 0.02, at(z) + 0.3, z, 0.022, 0.72, 0.022)
  }
  const m = 9
  const start = 11.2
  for (let i = 0; i < m; i++) {
    const [a, b] = [start + ((foot - start) * i) / m, start + ((foot - start) * (i + 1)) / m]
    f.use('oak', oak, f.vary(0.07))
    f.quad([l, y0, a], [l, y0, b], [l, at(b) + 0.12, b], [l, at(a) + 0.12, a])
  }
  f.use('oak', dark)
  face(f, [r, start], [l, start], y0, at(start) + 0.05)
  f.quad(
    [l, at(head) - 0.1, head],
    [r, at(head) - 0.1, head],
    [r, at(start) - 0.05, start],
    [l, at(start) - 0.05, start],
  )
}
// The porch: plain plaster, a floor of small tiles, and the door with three lights standing open
// against its wall.
function entry(f: Form) {
  const [e, w] = [porch.from, porch.to]
  const [n, s] = [wall.front + 0.012, porch.deep]
  const top = heights.head + 0.08
  const [d0, d1] = h.door
  f.use('plaster', 0xb3a892)
  face(f, [e, s], [w, s], y0, top)
  face(f, [w, s], [w, n + 0.2], y0, top)
  face(f, [e, d1 + 0.07], [e, s], y0, top)
  face(f, [e, n + 0.2], [e, d0 - 0.05], y0, top)
  face(f, [e, d0 - 0.05], [e, d1 + 0.07], h.doorTop + 0.07, top)
  f.quad([w, top, n], [e, top, n], [e, top, s], [w, top, s])
  const size = 0.148
  const y = y0 + 0.005
  for (let i = 0; i * size < e - w; i++)
    for (let k = 0; k * size < s - n; k++) {
      f.use('tile', (i + k) % 2 ? 0x8d5a45 : 0x96634c, f.vary(0.06))
      const [a, b] = [w + i * size + 0.002, Math.min(e, w + (i + 1) * size - 0.002)]
      const [c, d] = [n + k * size + 0.002, Math.min(s, n + (k + 1) * size - 0.002)]
      f.quad([a, y, d], [b, y, d], [b, y, c], [a, y, c])
    }
  f.use('stucco', 0x8d8475)
  f.quad([w, y0 + 0.002, s], [e, y0 + 0.002, s], [e, y0 + 0.002, n], [w, y0 + 0.002, n])
  f.use('oak', oak)
  f.quad(
    [e, y0 + 0.004, d1],
    [h.west + 0.05, y0 + 0.004, d1],
    [h.west + 0.05, y0 + 0.004, d0],
    [e, y0 + 0.004, d0],
  )
  // The leaf turns on the south jamb.
  f.at(e - 0.03, 0, d1 + 0.02, 97, () => {
    const [wide, tall] = [Math.min(d1 - d0 - 0.02, s - d1 - 0.06), h.doorTop - 0.01]
    const foot = y0 + 0.01
    const [l0, l1] = [2.13, 2.41]
    f.board([0, 1, 0], () => {
      f.use('oak', oak, 0.95)
      const plank = wide / 5
      for (let i = 0; i < 5; i++)
        f.box((i + 0.5) * plank, foot, 0, plank - 0.004, l0 - foot, 0.036, 0.005)
      f.box(0.06, l0, 0, 0.12, tall - l0, 0.036, 0.004)
      f.box(wide - 0.06, l0, 0, 0.12, tall - l0, 0.036, 0.004)
      for (const k of [1, 2]) f.box(0.12 + ((wide - 0.24) * k) / 3, l0, 0, 0.03, l1 - l0, 0.036, 0.004)
    })
    f.board([1, 0, 0], () => f.box(wide / 2, l1, 0, wide, tall - l1, 0.036, 0.004))
    f.use('pane', 0x9aa09c)
    f.quad([0.12, l0, 0], [wide - 0.12, l0, 0], [wide - 0.12, l1, 0], [0.12, l1, 0])
    f.use('metal', 0x6b5a3d)
    for (const s of both) {
      f.box(wide - 0.07, 1.3, s * 0.02, 0.035, 0.16, 0.008, 0.003)
      f.tube(
        [
          [wide - 0.07, 1.4, s * 0.02],
          [wide - 0.07, 1.4, s * 0.06],
          [wide - 0.17, 1.395, s * 0.062],
        ],
        0.008,
        8,
      )
    }
  })
}
function sideboard(f: Form) {
  const [n, s] = h.sideboard
  const long = s - n
  f.at(h.west - 0.02, 0, (n + s) / 2, -90, () => {
    const deep = 0.44
    f.use('oak', dark)
    f.board([1, 0, 0], () => {
      f.box(0, 1.36, 0.01, long + 0.05, 0.04, deep + 0.05, 0.01)
      f.box(0, 0.72, 0, long, 0.05, deep, 0.008)
      f.box(0, 0.75, 0, long - 0.02, 0.62, deep - 0.03)
    })
    // Four doors with sunk panels, and a drawer over each.
    for (let i = 0; i < 4; i++) {
      const x = -long / 2 + ((i + 0.5) * long) / 4
      const w = long / 4 - 0.02
      const z = deep / 2 - 0.008
      f.use('oak', 0x4a3528, f.vary(0.05))
      f.board([1, 0, 0], () => {
        f.box(x, 1.22, z, w, 0.12, 0.025, 0.006)
        for (const y of [0.78, 1.14]) f.box(x, y, z, w, 0.06, 0.025, 0.005)
      })
      f.board([0, 1, 0], () => {
        for (const k of both) f.box(x + k * (w / 2 - 0.03), 0.78, z, 0.06, 0.42, 0.025, 0.005)
      })
      f.use('metal', 0x8d8168)
      f.at(
        x,
        1.28,
        z + 0.012,
        0,
        () =>
          f.lathe(
            0,
            0,
            [
              [0, 0.011],
              [0.01, 0.012],
              [0.02, 0.008],
              [0.023, 0],
            ],
            12,
          ),
        Math.PI / 2,
      )
      f.at(
        x + (i % 2 ? -1 : 1) * (w / 2 - 0.03),
        1.0,
        z + 0.012,
        0,
        () =>
          f.lathe(
            0,
            0,
            [
              [0, 0.009],
              [0.01, 0.011],
              [0.018, 0],
            ],
            12,
          ),
        Math.PI / 2,
      )
    }
    f.use('oak', dark)
    for (const a of both)
      for (const b of both)
        f.box(a * (long / 2 - 0.05), y0, b * (deep / 2 - 0.05), 0.055, 0.45, 0.055, 0.008)
  })
  // The white leaf-shaped dish on it.
  f.at(h.west + 0.05, 1.4, 12.3, -90, () => {
    f.use('glaze', 0xd9d5c9)
    f.lathe(
      0,
      0,
      [
        [0, 0.055],
        [0.02, 0.05],
        [0.05, 0.075],
        [0.11, 0.15],
        [0.115, 0.146],
        [0.055, 0.066],
        [0.03, 0],
      ],
      28,
    )
  })
}
// The white cloth falls nearly half way to the floor, in soft folds at the corners.
function diningTable(f: Form) {
  const { x, z, wide, long, top, hem } = h.table
  f.at(x, 0, z, 0, () => {
    f.use('oak', dark)
    f.box(0, y0 + 0.012, 0, 0.5, 0.07, long - 0.35, 0.012)
    for (const s of both) f.box(0, y0 + 0.08, s * (long / 2 - 0.42), 0.42, top - y0 - 0.11, 0.09, 0.01)
    const [w, l, r] = [wide / 2, long / 2, 0.035]
    // Points round the edge, with how far each lies from a corner.
    const loop: { p: P; out: P; near: number }[] = []
    const n = 34
    const corners: P[] = [
      [w, l],
      [w, -l],
      [-w, -l],
      [-w, l],
    ]
    corners.forEach(([a, b], i) => {
      const [c, d] = corners[(i + 1) % 4]
      const side: P = i === 0 ? [1, 0] : i === 1 ? [0, -1] : i === 2 ? [-1, 0] : [0, 1]
      const size = Math.hypot(c - a, d - b)
      for (let k = 0; k < n; k++) {
        const t = k / n
        const near = Math.min(t, 1 - t) * size
        const before: P = i === 0 ? [0, 1] : i === 1 ? [1, 0] : i === 2 ? [0, -1] : [-1, 0]
        const [m, q] = k === 0 ? [0.8, 0.8] : [1, 0]
        loop.push({
          p: [a + (c - a) * t, b + (d - b) * t],
          out: [side[0] * m + before[0] * q, side[1] * m + before[1] * q],
          near,
        })
      }
    })
    const at = (step: number, k: number): XYZ => {
      const i = (step + loop.length) % loop.length
      const { p, out, near } = loop[i]
      const t = k / 8
      const fold = Math.exp(-near * 7)
      const wave = 0.009 * Math.sin(i * 0.83) + 0.006 * Math.sin(i * 0.31 + 1)
      const o = r * Math.min(1, t * 3) * 0.4 + t * (wave + 0.085 * fold * Math.cos(near * 26))
      const y = top - (top - hem) * t * (1 + 0.24 * fold)
      return [p[0] + out[0] * o, y, p[1] + out[1] * o]
    }
    const normal = (i: number, k: number) => {
      const v = (a: XYZ, b: XYZ) => new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      const across = v(at(i - 1, k), at(i + 1, k))
      return v(at(i, Math.min(8, k + 1)), at(i, Math.max(0, k - 1)))
        .cross(across)
        .normalize()
        .negate()
    }
    const [paper, line] = [0xd4cfc3, 0xb5ad9e]
    f.use('plaster', paper)
    f.quad([-w, top, l], [w, top, l], [w, top, -l], [-w, top, -l])
    for (let i = 0; i < loop.length; i++)
      for (let k = 0; k < 8; k++) {
        const j = i % n
        // Three drawn threads cross the cloth.
        f.use('plaster', Math.floor(i / n) % 2 === 0 && [10, 12, 14].includes(j) ? line : paper)
        const [a, b, c, d] = [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)]
        const [p, q, r, o] = [normal(i, k), normal(i, k + 1), normal(i + 1, k + 1), normal(i + 1, k)]
        f.tri(a, b, c, [p, q, r])
        f.tri(a, c, d, [p, r, o])
      }
    f.use('plaster', line)
    const y = top + 0.0012
    for (const k of [10, 12, 14]) {
      const b = l - (2 * l * (k + 0.5)) / n
      f.quad([-w, y, b + 0.018], [w, y, b + 0.018], [w, y, b - 0.018], [-w, y, b - 0.018])
    }
    for (const s of both)
      for (const b of [-0.32, 0.3]) f.at(s * (w - 0.2), top, b, s * 90, () => cover(f))
    for (const s of both) f.at(0, top, s * (l - 0.2), s > 0 ? 0 : 180, () => cover(f))
    // The bowl in the middle.
    f.use('pane', 0xb9beba)
    f.lathe(
      0,
      0,
      [
        [top, 0.06],
        [top + 0.012, 0.055],
        [top + 0.03, 0.09],
        [top + 0.075, 0.14],
        [top + 0.078, 0.134],
        [top + 0.034, 0.08],
        [top + 0.024, 0],
      ],
      30,
    )
  })
}
function cover(f: Form) {
  const plate = (r: number, y: number) => {
    f.use('glaze', 0xd8d5cb)
    f.lathe(
      0,
      0,
      [
        [y, 0.5 * r],
        [y + 0.004, 0.62 * r],
        [y + 0.016, r],
        [y + 0.019, 0.99 * r],
        [y + 0.009, 0.68 * r],
        [y + 0.007, 0],
      ],
      36,
    )
    f.use('glaze', 0x6f7683)
    f.lathe(
      0,
      0,
      [
        [y + 0.0175, 0.9 * r],
        [y + 0.0195, 0.955 * r],
        [y + 0.0197, 0.952 * r],
        [y + 0.0177, 0.897 * r],
      ],
      36,
    )
  }
  plate(0.128, 0)
  f.use('metal', 0xb5b1a8)
  f.box(0.165, 0.001, 0, 0.012, 0.004, 0.2, 0.0015)
  f.box(-0.165, 0.001, 0.02, 0.008, 0.004, 0.14, 0.0015)
  f.box(-0.165, 0.001, -0.07, 0.022, 0.004, 0.05, 0.0015)
  for (const [x, z, s] of [
    [0.1, -0.17, 1],
    [0.02, -0.185, 0.85],
  ]) {
    f.use('pane', 0xc3c8c5)
    f.lathe(
      x,
      z,
      [
        [0, 0.03 * s],
        [0.004, 0.03 * s],
        [0.008, 0.005],
        [0.055 * s, 0.004],
        [0.065 * s, 0.02 * s],
        [0.09 * s, 0.032 * s],
        [0.13 * s, 0.03 * s],
      ],
      18,
    )
  }
}
// Local z points where the sitter looks. A straight back with round corners and three slats, and
// a seat in striped stuff.
function chair(f: Form) {
  const [w, d] = [0.215, 0.21]
  f.use('oak', 0x4b3526)
  f.board([0, 1, 0], () => {
    for (const s of both) {
      f.box(s * (w - 0.02), 0, d - 0.02, 0.04, 0.43, 0.04, 0.007)
      f.bar([s * (w - 0.02), 0, -d - 0.03], [s * (w - 0.02), 0.44, -d + 0.02], 0.04, 0.045)
      f.bar([s * (w - 0.02), 0.44, -d + 0.02], [s * (w - 0.02), 0.9, -d - 0.065], 0.042, 0.036)
    }
    const slat = (x: number, wide: number) =>
      f.bar([x, 0.5, -d + 0.012], [x, 0.91, -d - 0.062], wide, 0.014)
    slat(0, 0.1)
    for (const s of both) slat(s * 0.095, 0.034)
  })
  f.board([1, 0, 0], () => {
    f.box(0, 0.47, -d + 0.01, 2 * w - 0.06, 0.04, 0.026, 0.006)
    // Top rail, rounded off into the posts.
    f.at(
      0,
      0.88,
      -d - 0.066,
      0,
      () => {
        const n = 8
        const arc = (s: number): number[][] =>
          Array.from({ length: n + 1 }, (_, i) => {
            const a = ((s > 0 ? i : n - i) / n) * 0.5 * Math.PI
            return [s * (w - 0.07 + 0.07 * Math.cos(a)), 0.05 + 0.055 * Math.sin(a)]
          })
        f.slab([[-w, 0], [w, 0], ...arc(1), ...arc(-1)], -0.016, 0.032, [], true)
      },
      -0.15,
    )
    for (const s of both) {
      f.box(s * (w - 0.02), 0.17, 0, 0.022, 0.03, 2 * d - 0.03, 0.005)
      f.box(0, 0.375, s * (d - 0.02), 2 * w - 0.06, 0.055, 0.024, 0.005)
      f.box(s * (w - 0.02), 0.375, 0, 0.024, 0.055, 2 * d - 0.06, 0.005)
    }
    f.box(0, 0.17, 0, 2 * w - 0.05, 0.03, 0.022, 0.005)
  })
  const n = 11
  const crown = (x: number, z: number) => 0.45 + 0.028 * (1 - (x / w) ** 4) * (1 - (z / d) ** 4)
  for (let i = 0; i < n; i++) {
    const [a, b] = [-w + (2 * w * i) / n, -w + (2 * w * (i + 1)) / n]
    f.use('drugget', i % 2 ? 0x5a4b3f : 0x7b6c58)
    for (let k = 0; k < 6; k++) {
      const [c, e] = [-d + (2 * d * k) / 6, -d + (2 * d * (k + 1)) / 6]
      f.quad([a, crown(a, e), e], [b, crown(b, e), e], [b, crown(b, c), c], [a, crown(a, c), c])
    }
    f.quad([a, 0.425, d], [b, 0.425, d], [b, 0.45, d], [a, 0.45, d])
    f.quad([b, 0.425, -d], [a, 0.425, -d], [a, 0.45, -d], [b, 0.45, -d])
  }
  f.use('drugget', 0x57483c)
  f.quad([w, 0.425, d], [w, 0.425, -d], [w, 0.45, -d], [w, 0.45, d])
  f.quad([-w, 0.425, -d], [-w, 0.425, d], [-w, 0.45, d], [-w, 0.45, -d])
}
// A low square armchair, upholstered all over, on dark block feet.
function armchair(f: Form) {
  const stuff = 0x7a6a56
  f.use('drugget', stuff)
  const cushion = (x: number, y: number, z: number, w: number, t: number, d: number, arris: number) =>
    f.box(x, y, z, w, t, d, arris)
  cushion(0, 0.09, 0, 0.66, 0.2, 0.68, 0.03)
  f.use('drugget', stuff, 1.08)
  cushion(0, 0.28, 0.05, 0.43, 0.14, 0.56, 0.045)
  f.use('drugget', stuff)
  for (const s of both) cushion(s * 0.275, 0.1, 0.01, 0.13, 0.49, 0.68, 0.045)
  cushion(0, 0.1, -0.27, 0.68, 0.64, 0.15, 0.05)
  f.use('oak', dark)
  for (const a of both) for (const b of both) f.box(a * 0.28, 0, b * 0.28, 0.06, 0.1, 0.06, 0.008)
  f.board([1, 0, 0], () => f.box(0, 0.735, -0.27, 0.6, 0.018, 0.1, 0.006))
}
// The tall round table in the bay, on four posts round a core.
function bayTable(f: Form) {
  const { x, z } = h.round
  f.at(x, y0, z, 0, () => {
    f.use('oak', 0x4b3526)
    f.lathe(
      0,
      0,
      [
        [0, 0.24],
        [0.045, 0.24],
        [0.06, 0.225],
        [0.06, 0],
      ],
      36,
    )
    f.lathe(
      0,
      0,
      [
        [0.06, 0.055],
        [0.7, 0.055],
      ],
      20,
    )
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * 0.5 * Math.PI
      f.lathe(
        0.15 * Math.cos(a),
        0.15 * Math.sin(a),
        [
          [0.06, 0.026],
          [0.09, 0.02],
          [0.66, 0.02],
          [0.7, 0.028],
        ],
        14,
      )
    }
    f.lathe(
      0,
      0,
      [
        [0.67, 0.3],
        [0.7, 0.3],
        [0.7, 0.385],
        [0.715, 0.4],
        [0.733, 0.4],
        [0.74, 0.392],
        [0.74, 0],
      ],
      44,
    )
    f.use('glaze', 0x6c6a5f)
    f.lathe(
      0.02,
      0,
      [
        [0.74, 0.04],
        [0.76, 0.055],
        [0.82, 0.06],
        [0.87, 0.035],
        [0.9, 0.042],
        [0.9, 0.034],
        [0.86, 0.02],
        [0.8, 0],
      ],
      24,
    )
  })
}
function sideTable(f: Form) {
  const { x, z } = h.side
  f.at(x, y0, z, 0, () => {
    f.use('oak', 0x35271f)
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * 0.5 * Math.PI
      const [c, s] = [Math.cos(a), Math.sin(a)]
      f.lathe(
        0.2 * c,
        0.2 * s,
        [
          [0, 0.022],
          [0.03, 0.034],
          [0.16, 0.026],
          [0.36, 0.04],
          [0.5, 0.05],
          [0.54, 0.05],
        ],
        16,
      )
    }
    f.lathe(
      0,
      0,
      [
        [0.16, 0.2],
        [0.18, 0.21],
        [0.19, 0.2],
        [0.19, 0],
      ],
      32,
    )
    f.lathe(
      0,
      0,
      [
        [0.5, 0.25],
        [0.56, 0.255],
        [0.56, 0.3],
        [0.572, 0.312],
        [0.585, 0.306],
        [0.585, 0],
      ],
      40,
    )
    f.use('metal', 0x8e8875)
    f.lathe(
      0,
      0,
      [
        [0.585, 0.09],
        [0.592, 0.11],
        [0.6, 0.115],
        [0.597, 0.09],
        [0.595, 0],
      ],
      28,
    )
    f.use('pane', 0xb5bab6)
    f.lathe(
      0,
      0,
      [
        [0.6, 0.035],
        [0.62, 0.045],
        [0.66, 0.04],
        [0.69, 0.014],
        [0.71, 0.016],
        [0.725, 0],
      ],
      20,
    )
  })
}
// A shallow bowl of pale glass on three cords over the table, and a flat one under the gallery.
function lamps(f: Form) {
  const { x, y, z, r } = h.lamp
  f.use('glaze', 0xd6cdb8)
  const bowl = (r: number, t: number, y: number) =>
    f.lathe(
      x,
      z,
      [
        [y - t, 0],
        [y - t * 0.97, r * 0.2],
        [y - t * 0.75, r * 0.58],
        [y - t * 0.3, r * 0.9],
        [y, r],
        [y + 0.012, r * 0.995],
        [y - t * 0.24, r * 0.86],
        [y - t * 0.66, r * 0.55],
        [y - t * 0.86, 0],
      ],
      48,
    )
  bowl(r, 0.13, y)
  f.use('metal', 0x7f7560)
  f.lathe(
    x,
    z,
    [
      [y - 0.2, 0],
      [y - 0.185, 0.02],
      [y - 0.16, 0.012],
      [y - 0.13, 0.03],
      [y + 0.05, 0.03],
      [y + 0.07, 0.085],
      [y + 0.085, 0.085],
      [y + 0.095, 0.02],
      [h.ceiling - 0.06, 0.013],
      [h.ceiling - 0.05, 0.06],
      [h.ceiling, 0.07],
    ],
    20,
  )
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 2 * Math.PI + 0.4
    const [c, s] = [Math.cos(a), Math.sin(a)]
    f.tube(
      [
        [x + 0.08 * c, y + 0.08, z + 0.08 * s],
        [x + 0.06 * c, h.ceiling, z + 0.06 * s],
      ],
      0.004,
      6,
    )
    f.tube(
      [
        [x + 0.03 * c, y - 0.06, z + 0.03 * s],
        [x + r * 0.95 * c, y - 0.01, z + r * 0.95 * s],
      ],
      0.005,
      6,
    )
  }
  f.use('glaze', 0xd6cdb8)
  const [a, b] = [-15.95, 9.0]
  f.lathe(
    a,
    b,
    [
      [h.soffit - 0.09, 0],
      [h.soffit - 0.075, 0.1],
      [h.soffit - 0.035, 0.19],
      [h.soffit - 0.025, 0.2],
    ],
    36,
  )
  f.use('metal', 0x7f7560)
  f.lathe(
    a,
    b,
    [
      [h.soffit - 0.03, 0.2],
      [h.soffit - 0.025, 0.215],
      [h.soffit, 0.215],
    ],
    36,
  )
}
