import type { P } from '../outer/alsace.ts'
import type { Form } from '../cours/form.ts'
import { letters as spell } from '../cours/form.ts'
import { gap } from './mairieSkin.ts'
import {
  bay,
  column,
  cornerBed,
  floor,
  loggia,
  pane,
  porch,
  saw,
  steps,
  teeth,
  wall,
  entry,
  kerb,
  stepEdge,
} from './tousPlan.ts'
import { cement, concrete, deck, facing, flowerBox, ochre, span, straight, timber } from './tousShell.ts'

const dark = 0x232a38
const black = 0x24262c

export function front(f: Form) {
  sawtooth(f)
  f.use('stone', cement, 1.06)
  deck(f, kerb, -0.02, 0.05)
  corner(f)
  bayWindow(f)
  stairs(f)
  recess(f)
  sideDoor(f)
  boxes(f)
  // The ceiling under the upper floor, which follows the bay window.
  f.use('stucco', concrete, 0.97)
  deck(f, ceiling, floor.under, floor.under + 0.12)
}
const ceiling: readonly P[] = [
  [wall.west, 12.2],
  [wall.east - 0.02, 12.2],
  [wall.east - 0.02, wall.north + 0.02],
  [bay.to, wall.north + 0.02],
  [bay.mid, wall.north - bay.out + 0.02],
  [bay.from + 0.02, wall.north - bay.out + 0.02],
  [bay.from + 0.02, wall.north + 0.02],
  [wall.west, wall.north + 0.02],
]

// The folded front of the tea room: a tall window in every face, tiles of flowers above it
// (casts, see src/kit/sculptureSites.ts) and a black kerb below that holds the plants.
function sawtooth(f: Form) {
  for (const { point, valley, right, windows, trellis } of teeth) {
    const [a, b] = right ? [valley, point] : [point, valley]
    const w = span(a, b)
    const u = (v: number) => (right ? w - v : v)
    const holes = windows.map(([l, r]) => gap(u(l), u(r), pane.sill, pane.head))
    straight(f, a, b, {
      low: 0,
      high: floor.under,
      gaps: holes,
      coat: 'clotted',
      thick: 0.13,
      trim: right ? [-0.13, 0.13] : [0.13, -0.13],
    })
    facing(f, a, b, () => {
      f.use('stone', black)
      f.box(w / 2, 0, 0.012, w + 0.02, 0.19, 0.03, 0.004)
      for (const h of holes) window(f, (h.from + h.to) / 2, h.to - h.from, right)
      if (trellis) lattice(f, u(trellis[0]), u(trellis[1]), 0.24, 2.2)
    })
  }
  // Behind the last tooth the front ends against the porch.
  const [end] = saw
  straight(f, [wall.east - 0.02, porch.in], [end[0] - 0.94, porch.in], {
    low: 0,
    high: floor.under,
    thick: 0.13,
  })
  straight(f, [end[0] - 0.94, porch.in], [end[0] - 0.94, 11.6], {
    low: 0,
    high: floor.under,
    thick: 0.13,
  })
  // Black troughs close the hollows of the plan along its outer edge.
  for (const [a, tip, b] of [
    [saw[0], saw[1], saw[2]],
    [saw[2], saw[3], saw[4]],
    [saw[4], saw[5], saw[6]],
    cornerBed,
    [saw[7], saw[8], saw[9]],
    [saw[9], saw[10], saw[11]],
  ]) {
    f.use('stone', black)
    facing(f, a, b, (w) => f.box(w / 2, 0, -0.01, w - 0.05, 0.2, 0.06, 0.006))
    f.use('mud', 0x43341f)
    deck(f, [a, tip, b], 0.1, 0.15)
  }
}

function window(f: Form, x: number, w: number, right = false) {
  const z = -0.055
  const l = x - w / 2,
    r = x + w / 2
  const { sill, panel, bars, head } = pane
  f.use('oak', dark)
  for (const s of [l + 0.022, r - 0.022]) f.box(s, sill, z, 0.044, head - sill, 0.07, 0.004)
  f.box(x, sill, z, w, 0.045, 0.075, 0.004)
  f.box(x, head - 0.045, z, w, 0.045, 0.07, 0.004)
  f.box(x, panel - 0.03, z, w, 0.05, 0.072, 0.004)
  f.box(x, bars[1] - 0.03, z, w, 0.06, 0.08, 0.004)
  f.box(x, bars[0] - 0.015, z - 0.01, w - 0.08, 0.03, 0.04, 0.003)
  for (const t of [0.25, 0.5, 0.75])
    f.box(l + 0.044 + (w - 0.088) * t, bars[1] + 0.03, z, 0.02, head - bars[1] - 0.07, 0.034, 0.003)
  f.use('plaster', ochre, 0.96)
  f.box(x, sill + 0.045, z, w - 0.088, panel - sill - 0.075, 0.03)
  // The small monogram stands low, on the side of the point of the tooth (A47995, A47987S). It is
  // hard to read on the plates. M and T are inferred.
  const mark = right ? r - 0.22 : l + 0.13
  f.use('oak', 0x3b3029)
  spell(f, 'M', mark, sill + 0.09, z + 0.018, 0.07, 0.075, 0.013, 0.003)
  spell(f, 'T', mark + 0.09, sill + 0.09, z + 0.018, 0.06, 0.075, 0.013, 0.003)
  f.use('pane', 0xdfe6e4)
  for (const [y, t] of [
    [panel, bars[1] - 0.03],
    [bars[1] + 0.03, head - 0.045],
  ])
    f.quad([l + 0.04, y, z], [r - 0.04, y, z], [r - 0.04, t, z], [l + 0.04, t, z])
}
// Three upright laths and short rungs, on the wall beside a window.
function lattice(f: Form, a: number, b: number, low: number, high: number) {
  const [l, r] = [Math.min(a, b), Math.max(a, b)]
  f.use('oak', timber, 0.8)
  for (const t of [0, 0.5, 1]) f.box(l + (r - l) * t, low, 0.034, 0.02, high - low, 0.02, 0.003)
  for (const y of [0.5, 0.62, 1.1, 1.22, 1.7, 1.82])
    f.box((l + r) / 2, low + y, 0.018, r - l + 0.1, 0.02, 0.016, 0.003)
}

function corner(f: Form) {
  const { x, z, r, base, step } = column
  f.use('clotted', ochre)
  f.lathe(
    x,
    z,
    [
      [step, r],
      [floor.under, r],
    ],
    40,
  )
  f.use('stone', cement)
  f.lathe(
    x,
    z,
    [
      [0, base],
      [step - 0.02, base],
      [step, base - 0.02],
      [step, 0],
    ],
    44,
  )
}

function bayWindow(f: Form) {
  const street = wall.north - bay.out
  const a: P = [bay.to, wall.north],
    b: P = [bay.mid, street],
    c: P = [bay.from, street],
    d: P = [bay.from, wall.north]
  const { low, sill, head } = bay
  // Upright panes across each leaf, and leaves in each side: one broad pane in the slanting side,
  // three small ones towards the street (A47996S at 2,000 px).
  for (const [p, q, leaves, across, down] of [
    [a, b, 1, 1, 4],
    [b, c, 1, 3, 5],
  ] as const) {
    const w = span(p, q)
    const hole = gap(0.03, w - 0.03, sill, head)
    straight(f, p, q, { low, high: 6.47, gaps: [hole], thick: 0.14 })
    facing(f, p, q, () => {
      const [l, r] = [hole.from, hole.to]
      const wide = r - l,
        base = 4.08
      f.use('tyrol', ochre)
      f.box(w / 2, low, -0.07, w, 0.02, 0.14)
      f.box(w / 2, sill + 0.05, -0.04, wide - 0.08, base - sill - 0.05, 0.06)
      f.use('oak', timber)
      for (const s of [l + 0.03, r - 0.03]) f.box(s, sill, 0.004, 0.08, 6.38 - sill, 0.1, 0.006)
      for (const y of [sill, base, head - 0.08]) f.box(w / 2, y, 0, wide, 0.075, 0.1, 0.006)
      // A plain board under the hood.
      f.box(w / 2, head, 0, wide, 0.2, 0.07, 0.004)
      const inner = l + 0.07,
        clear = wide - 0.14
      for (let i = 0; i < leaves; i++) {
        const [from, to] = [inner + (clear * i) / leaves, inner + (clear * (i + 1)) / leaves]
        const [y0, y1] = [base + 0.075, head - 0.08]
        f.use('oak', timber, 0.92)
        for (const s of [from + 0.022, to - 0.022]) f.box(s, y0, -0.012, 0.044, y1 - y0, 0.06, 0.004)
        for (const y of [y0, y1 - 0.05])
          f.box((from + to) / 2, y, -0.012, to - from - 0.088, 0.05, 0.06, 0.004)
        for (let n = 1; n < across; n++)
          f.box(from + ((to - from) * n) / across, y0, -0.02, 0.018, y1 - y0, 0.03, 0.002)
        for (let n = 1; n < down; n++)
          f.box(
            (from + to) / 2,
            y0 + ((y1 - y0) * n) / down,
            -0.02,
            to - from - 0.06,
            0.018,
            0.03,
            0.002,
          )
        f.use('glass', 0x3a4250)
        f.quad([from, y0, -0.025], [to, y0, -0.025], [to, y1, -0.025], [from, y1, -0.025])
      }
    })
  }
  straight(f, c, d, { low, high: 6.47, thick: 0.14 })
  // The hood is one sloping board with a deep lip, mitred at the corner.
  const eave = (p: P, q: P, u: number, out: number, y: number): [number, number, number] => {
    const w = span(p, q),
      [x, z] = [(q[0] - p[0]) / w, (q[1] - p[1]) / w]
    return [p[0] + x * u - z * out, y, p[1] + z * u + x * out]
  }
  const reach = 0.3,
    turn = reach * Math.tan(Math.atan2(bay.out, bay.to - bay.mid) / 2)
  const ab = span(a, b),
    bc = span(b, c)
  const [high, lip, deep] = [6.24, 6.12, 0.16]
  f.use('oak', timber, 1.35)
  for (const [p, q, from, to] of [
    [a, b, -0.12, ab + turn],
    [b, c, -turn, bc + 0.2],
  ] as const) {
    const back = p === a ? ab : 0
    const [A, B] = [
      eave(p, q, Math.max(from, -0.12) * (p === a ? 1 : 0), 0, high),
      eave(p, q, p === a ? back : bc + 0.2, 0, high),
    ]
    const [C, D] = [eave(p, q, to, reach, lip), eave(p, q, from, reach, lip)]
    const down = (v: [number, number, number], y: number): [number, number, number] => [
      v[0],
      v[1] - y,
      v[2],
    ]
    f.quad(D, C, B, A)
    f.quad(down(D, deep), down(C, deep), C, D)
    f.quad(down(A, 0.12), down(B, 0.12), down(C, deep), down(D, deep))
    f.quad(down(C, deep), down(B, 0.12), B, C)
    f.quad(down(A, 0.12), down(D, deep), D, A)
  }
}

function stairs(f: Form) {
  const rise = floor.loggia / steps.length
  f.use('stone', cement)
  steps.forEach(([x, z], i) => {
    const top = floor.loggia - i * rise
    const inner = 19.75
    f.box((x + inner) / 2, 0, (z + 16.66) / 2, x - inner, top, 16.66 - z, 0.014)
  })
  // The wall beside the steps, in two heights, with a flower box on each.
  f.box(20.16, 0, 16.78, 0.74, 1.6, 0.27, 0.012)
  f.box(20.86, 0, 16.78, 0.68, 1.22, 0.27, 0.012)
  facing(f, [19.8, 16.92], [21.2, 16.92], () => {
    flowerBox(f, 0.4, 1.6, -0.14, 0.64, 0.2)
    flowerBox(f, 1.06, 1.22, -0.14, 0.62, 0.2)
  })
  straight(f, [porch.east, loggia.wall[1]], [porch.east, loggia.wall[0]], {
    low: 0.7,
    high: loggia.top,
    thick: 0.3,
  })
  f.use('stucco', concrete)
  f.box(
    porch.east - 0.15,
    loggia.top,
    (loggia.wall[0] + loggia.wall[1]) / 2,
    0.36,
    0.04,
    loggia.wall[1] - loggia.wall[0] + 0.02,
    0.008,
  )
  f.box(porch.east - 0.15, floor.loggia, loggia.wall[1] + 0.01, 0.3, loggia.top - floor.loggia, 0.03)
}

// Entrance of the tea room under the bay window, seen from the side in A47996S and A45617: the
// door at the back, and a side wall with a trellis and tiles that ends in a narrow pier.
function recess(f: Form) {
  const last = saw[saw.length - 1]
  const { back, from } = entry
  const street = wall.north - bay.out
  const width = last[0] - wall.west
  straight(f, [last[0], back], [wall.west, back], {
    low: 0,
    high: floor.under,
    gaps: [gap(0.06, last[0] - from, floor.tea, 2.22)],
    thick: 0.13,
  })
  straight(f, [bay.from + 0.02, back], [bay.from + 0.02, street + 0.02], {
    low: 0,
    high: floor.under,
    thick: 0.13,
    lining: false,
  })
  straight(f, [bay.from + 0.02, street + 0.02], [bay.from - 0.26, street + 0.02], {
    low: 0,
    high: floor.under,
    lining: false,
  })
  straight(f, [bay.from - 0.26, street + 0.02], [bay.from - 0.26, wall.north], {
    low: 0,
    high: floor.under,
    lining: false,
  })
  // The block of stone under the town hall's rain pipe, the only one here (A47996S).
  f.use('stone', cement)
  f.box(bay.from - 0.13, 0, street - 0.06, 0.32, 0.34, 0.26, 0.02)
  facing(f, [bay.from + 0.02, back], [bay.from + 0.02, street], () => {
    lattice(f, 0.45, 0.8, 0.3, 1.95)
  })
  // Two shallow steps, cut on the slant from the last window to the pier.
  f.use('stone', cement)
  const slab = (out: number, top: number) =>
    deck(
      f,
      [
        [bay.from + 0.03, back],
        [bay.from + 0.03, stepEdge(bay.from) - out],
        [last[0] + 0.86, stepEdge(last[0] + 0.86) - out],
        [last[0] + 0.9, 4.96],
        [last[0], back],
      ],
      0,
      top,
    )
  slab(0, floor.tea)
  slab(0.28, 0.05)
  facing(f, [last[0], back], [wall.west, back], () => {
    const [l, r] = [0.06, width - (from - wall.west)]
    f.use('oak', black)
    for (const x of [l + 0.02, r - 0.02]) f.box(x, floor.tea, -0.08, 0.04, 2.1, 0.1, 0.004)
    f.box((l + r) / 2, 2.17, -0.08, r - l, 0.06, 0.1, 0.004)
    leaf(f, l + 0.03, (r - l) / 2 - 0.03, floor.tea, 2.17, 0)
    leaf(f, r - 0.03, (r - l) / 2 - 0.03, floor.tea, 2.17, 0, -1)
  })
}
// A glazed door leaf hung at x, opened inwards by an angle.
function leaf(f: Form, x: number, w: number, low: number, high: number, open: number, side = 1) {
  f.at(x, 0, -0.06, -open * side, () => {
    const at = (t: number) => side * w * t
    f.use('oak', black)
    for (const t of [0.05, 0.95]) f.box(at(t), low, 0, 0.055, high - low, 0.045, 0.004)
    for (const y of [low, low + 0.62, high - 0.07]) f.box(at(0.5), y, 0, w, 0.07, 0.045, 0.004)
    f.box(at(0.5), low + 0.05, -0.004, w - 0.08, 0.6, 0.02)
    const [y0, y1] = [low + 0.69, high - 0.07]
    // Slanting bars that cross in lozenges.
    const n = 4,
      half = w / 2 - 0.05
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1])
        f.bar(
          [at(0.5) - s * half, y0 + ((y1 - y0) * i) / n, 0],
          [at(0.5) + s * half, y0 + ((y1 - y0) * (i + 1)) / n, 0],
          0.016,
          0.02,
        )
    f.use('pane', 0xdfe6e4)
    f.quad(
      [at(0.5) - half, y0, 0],
      [at(0.5) + half, y0, 0],
      [at(0.5) + half, y1, 0],
      [at(0.5) - half, y1, 0],
    )
    f.use('metal', 0xb9b6a8)
    f.tube(
      [
        [at(0.9), low + 0.95, 0.04],
        [at(0.9), low + 1.25, 0.04],
      ],
      0.012,
      8,
    )
  })
}

function sideDoor(f: Form) {
  const a: P = [porch.east, porch.north],
    b: P = [wall.east - 0.13, porch.in]
  facing(f, a, b, (w) => {
    const [l, r] = [w - porch.door[1], w - porch.door[0]]
    leaf(f, l + 0.01, (r - l) / 2, 0.2, 2.27, 0)
    leaf(f, r - 0.01, (r - l) / 2, 0.2, 2.27, 0, -1)
    f.use('oak', black)
    f.box((l + r) / 2, 2.23, -0.08, r - l, 0.06, 0.1, 0.004)
    for (const x of [l + 0.02, r - 0.02]) f.box(x, 0.2, -0.08, 0.04, 2.05, 0.1, 0.004)
    f.use('stone', cement)
    f.box((l + r) / 2, 0, 0.12, r - l + 0.3, 0.12, 0.42, 0.012)
    f.box((l + r) / 2, 0, -0.1, r - l, 0.2, 0.3, 0.012)
    // The kerb along the foot, and a notice in a frame by the door.
    f.use('stone', black)
    for (const [p, q] of [
      [0.02, l],
      [r, w],
    ])
      f.box((p + q) / 2, 0, 0.012, q - p, 0.24, 0.03, 0.004)
    f.use('plaster', 0xe5e2d6)
    f.box(r + 0.3, 1.22, 0.008, 0.27, 0.4, 0.012, 0.002)
    f.use('plaster', 0x7c8791)
    for (let i = 0; i < 9; i++)
      f.box(
        r + 0.3 - (i % 3) * 0.008,
        1.27 + i * 0.034,
        0.015,
        i > 6 ? 0.2 : 0.16 + 0.05 * ((i * 7) % 3) * 0.5,
        i > 6 ? 0.018 : 0.007,
        0.002,
      )
  })
}

export const eastBoxes = [
  [6.79, 10.76],
  [5.14, 6.2],
]
function boxes(f: Form) {
  facing(f, [wall.east, wall.south], [wall.east, wall.north], () => {
    for (const [a, b] of eastBoxes) {
      const x = wall.south - (a + b) / 2
      f.use('stucco', concrete)
      f.box(x, 4.2, -0.1, b - a + 0.06, 0.05, 0.3, 0.008)
      flowerBox(f, x, 4.25, -0.06, b - a - 0.02)
    }
  })
  facing(f, [wall.east, wall.north], [wall.west, wall.north], () => {
    for (const [a, b] of [
      [16.63, 17.59],
      [12.4, 16.12],
    ]) {
      const x = wall.east - (a + b) / 2
      f.use('stucco', concrete)
      f.box(x, 4.2, -0.1, b - a + 0.06, 0.05, 0.3, 0.008)
      flowerBox(f, x, 4.25, -0.06, b - a - 0.02)
    }
  })
  facing(f, [porch.east, wall.south], [porch.east, porch.north], () =>
    flowerBox(f, wall.south - (loggia.wall[0] + loggia.wall[1]) / 2, loggia.top + 0.04, -0.08, 1.1),
  )
}
