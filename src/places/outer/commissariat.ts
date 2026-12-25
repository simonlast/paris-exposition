import { Form, type XYZ } from '../cours/form.ts'
import type { P } from './alsace.ts'
import { facing } from '../albert/tousShell.ts'
import { border, gap, skin, type Gap } from '../albert/mairieSkin.ts'
import { crown } from './commissariatRoof.ts'
import {
  doorHead,
  doorways,
  floor,
  hall,
  low,
  outside,
  porch,
  stepEdge,
  steps,
  vestibule,
  wings,
} from './commissariatPlan.ts'

// The pavilion of the Commissariat général, decorated by Fressinet, with ironwork by Bergue. The
// front is notice 00159175 and the plan is G 76 on plate VII. No photograph shows its colours, or
// any side but the south-east, so the other walls go on as plainly as they begin.
export const pale = 0xb9b09f
export const shade = 0x9c9484
export const dark = 0x2c2620
export const room = 0xb3a98f
const thick = 0.28

export function commissariat() {
  const f = new Form(114)
  tall(f)
  lowParts(f)
  porchSteps(f)
  porchFront(f)
  doorWall(f)
  entrance(f)
  crown(f)
  return f
}
// Render painted to look like veined stone: broad pale clouds, a little darker at the foot.
export const veined = (x: number, y: number) => {
  const s =
    Math.sin(x * 2.1 + 1.7 * Math.sin(y * 1.3 + 0.8)) * Math.sin(y * 1.9 + 1.2 * Math.sin(x * 1.1))
  return 1 + 0.045 * s - 0.05 * Math.max(0, 1 - (y - floor) / 0.7)
}
type Wall = { low: number; high: number; gaps?: Gap[]; colour?: number; deep?: number }
export function plain(f: Form, a: P, b: P, w: Wall) {
  facing(f, a, b, (long) => {
    const face = { f, curve: () => 0, tone: veined }
    skin(face, 'plaster', w.colour ?? pale, gap(0, long, w.low, w.high), w.gaps ?? [])
    for (const g of w.gaps ?? []) {
      f.use('plaster', w.colour ?? pale, 0.96)
      border(face, g, -(w.deep ?? thick), 0)
    }
  })
}
// The tall eight sides. The short ones swell gently round a window that is narrow and very high.
function tall(f: Form) {
  outside.forEach((a, i) => {
    const b = outside[(i + 1) % 8]
    if (i % 2 === 0) return plain(f, a, b, { low: low - 0.2, high: hall.top })
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    facing(f, a, b, () => bay(f, long))
  })
}
const slot = { half: 0.64, foot: 0.62, head: 5.95 }
function bay(f: Form, long: number) {
  const pier = 0.5
  const swell = (x: number) => {
    const t = (x - pier) / (long - 2 * pier)
    return t <= 0 || t >= 1 ? 0 : 0.26 * Math.sin(Math.PI * t) ** 2
  }
  const face = { f, curve: swell, tone: veined }
  const g = gap(long / 2 - slot.half, long / 2 + slot.half, slot.foot, slot.head)
  skin(face, 'plaster', pale, gap(0, long, 0, hall.top), [g])
  f.use('plaster', pale, 0.96)
  border(face, g, -0.2, 0)
  const z = swell(long / 2) - 0.13
  const lights = 3
  f.use('pane', 0x7c8688)
  f.quad([g.from, slot.foot, z], [g.to, slot.foot, z], [g.to, slot.head, z], [g.from, slot.head, z])
  f.use('metal', 0x26282a)
  for (let i = 0; i <= lights; i++)
    f.box(
      g.from + ((g.to - g.from) * i) / lights,
      slot.foot,
      z,
      0.055,
      slot.head - slot.foot,
      0.07,
      0.006,
    )
  for (const y of [slot.foot, 2.2, 2.5, 4.4, slot.head - 0.04])
    f.box(long / 2, y, z, g.to - g.from, 0.04, 0.05, 0.005)
  f.use('plaster', shade)
  f.box(long / 2, slot.foot - 0.07, z + 0.1, 2 * slot.half + 0.1, 0.07, 0.2, 0.012)
}
// An upright band along a line that reads left to right from outside, with its top and underside.
export function curved(f: Form, line: readonly P[], y0: number, y1: number, back: number, ends = true) {
  for (let i = 1; i < line.length; i++) {
    const [[a, p], [b, q]] = [line[i - 1], line[i]]
    f.quad([a, y0, p], [b, y0, q], [b, y1, q], [a, y1, p])
    f.quad([a, y1, p], [b, y1, q], [b, y1, back], [a, y1, back])
    f.quad([a, y0, back], [b, y0, back], [b, y0, q], [a, y0, p])
  }
  if (!ends) return
  const [s, e] = [line[0], line[line.length - 1]]
  if (s[1] > back + 0.01) f.quad([s[0], y0, back], [s[0], y0, s[1]], [s[0], y1, s[1]], [s[0], y1, back])
  if (e[1] > back + 0.01) f.quad([e[0], y0, e[1]], [e[0], y0, back], [e[0], y1, back], [e[0], y1, e[1]])
}
// Work level: an outline of the plan seen from above.
export const flat = (f: Form, line: readonly P[], y: number, high: number) =>
  f.at(
    0,
    y,
    0,
    0,
    () =>
      f.slab(
        line.map(([x, z]) => [x, -z]),
        0,
        high,
        [],
        true,
      ),
    -Math.PI / 2,
  )

const windowsOf = (long: number, wide: number, step: number) => {
  const n = Math.max(1, Math.floor((long - 0.9) / step))
  const from = (long - (n - 1) * step) / 2
  return Array.from({ length: n }, (_, i) =>
    gap(from + i * step - wide / 2, from + i * step + wide / 2, 0.95, 3.45),
  )
}
function lowParts(f: Form) {
  for (const [name, line] of Object.entries(wings)) {
    line.slice(1).forEach((b, i) => {
      const a = line[i]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      const blank =
        long < 1.6 ||
        (name === 'north' && i === 3) ||
        ((name === 'right' || name === 'left') && long < 2.1)
      const gaps = blank ? [] : windowsOf(long, 0.95, 1.75)
      plain(f, a, b, { low: 0, high: low - 0.1, gaps, deep: 0.16 })
      facing(f, a, b, (l) => {
        for (const g of gaps) lowWindow(f, g.from, g.to)
        f.use('plaster', shade, 0.9)
        f.box(l / 2, 0, 0.015, l + 0.03, 0.3, 0.03)
      })
    })
    // The two rooms beside the porch are open towards it, so their roofs need one more corner.
    cap(
      f,
      name === 'right'
        ? [...line, [porch.half, hall.z]]
        : name === 'left'
          ? [[-porch.half, hall.z], ...line]
          : line,
    )
  }
}
// The flat roof of a wing: a thin slab that stands out, with a lead covering.
function cap(f: Form, line: readonly P[]) {
  const out = grow(line, 0.2)
  f.use('plaster', shade)
  flat(f, out, low - 0.1, 0.17)
  f.use('zinc', 0x77787a)
  flat(f, grow(line, 0.1), low + 0.07, 0.03)
}
// Move every free side of an open outline outwards.
export function grow(line: readonly P[], by: number): P[] {
  const sides = line.slice(1).map((b, i) => {
    const a = line[i],
      l = Math.hypot(b[0] - a[0], b[1] - a[1])
    // Outside lies to the right of the way, seen from above with z down the page.
    return { a, b, n: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] as P }
  })
  return line.map((p, i): P => {
    const [s, t] = [sides[i - 1], sides[i]]
    const n: P = [(s?.n[0] ?? 0) + (t?.n[0] ?? 0), (s?.n[1] ?? 0) + (t?.n[1] ?? 0)]
    return [p[0] + by * n[0], p[1] + by * n[1]]
  })
}
function lowWindow(f: Form, l: number, r: number) {
  f.use('glass', 0x2b3032)
  f.quad([l, 0.95, -0.13], [r, 0.95, -0.13], [r, 3.45, -0.13], [l, 3.45, -0.13])
  f.use('metal', 0x26282a)
  for (const x of [l + 0.02, (l + r) / 2, r - 0.02]) f.box(x, 0.95, -0.11, 0.04, 2.5, 0.05, 0.006)
  for (const y of [0.95, 1.56, 2.18, 2.8, 3.41]) f.box((l + r) / 2, y, -0.11, r - l, 0.03, 0.04, 0.005)
  f.use('plaster', shade)
  f.box((l + r) / 2, 0.88, 0.01, r - l + 0.1, 0.07, 0.12, 0.012)
}
// Three steps that swing out in the middle and turn square at the ends.
function porchSteps(f: Form) {
  for (let k = steps.count - 1; k >= 0; k--) {
    const wide = steps.half + k * steps.going
    const y = floor - k * steps.rise
    const n = 36
    const front = Array.from({ length: n + 1 }, (_, i): P => {
      const x = -wide + (2 * wide * i) / n
      return [x, stepEdge(x, k)]
    })
    const back = 9.98
    const ring: P[] = [[-wide, back], ...front, [wide, back]]
    f.use('stone', 0xa9a294, f.vary(0.03))
    ring.slice(1).forEach((b, i) => {
      const a = ring[i]
      f.quad(
        [a[0], y - steps.rise, a[1]],
        [b[0], y - steps.rise, b[1]],
        [b[0], y - 0.012, b[1]],
        [a[0], y - 0.012, a[1]],
      )
    })
    // The worn front edge, then the tread.
    const inner = ring.map(([x, z], i): P => {
      const side = i === 0 || i === ring.length - 1
      return [x - Math.sign(x) * (Math.abs(x) > wide - 0.01 ? 0.014 : 0), side ? z : z - 0.014]
    })
    ring.slice(1).forEach((b, i) => {
      const [a, p, q] = [ring[i], inner[i], inner[i + 1]]
      f.quad([a[0], y - 0.012, a[1]], [b[0], y - 0.012, b[1]], [q[0], y, q[1]], [p[0], y, p[1]])
    })
    for (let i = 1; i < inner.length - 2; i++) {
      const [a, b] = [inner[i], inner[i + 1]]
      f.quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y, back], [a[0], y, back])
    }
  }
  // The floor of the porch, behind the blocks.
  f.use('stone', 0xa19a8c)
  f.quad([-4.4, floor, 9.99], [4.4, floor, 9.99], [4.4, floor, 8.6], [-4.4, floor, 8.6])
}
const bowLine = (l: number, r: number, out: number, n = 24) =>
  Array.from({ length: n + 1 }, (_, i): P => {
    const x = l + ((r - l) * i) / n
    return [x, porch.bow(x) + out]
  })
function porchFront(f: Form) {
  const { half, block, ceiling, top } = porch
  const shaft = 0.235
  for (const s of [-1, 1]) {
    // A solid block closes each end of the bow, and runs back to the wing.
    const [l, r] = s < 0 ? [-half, -block] : [block, half]
    const line = bowLine(l, r, -0.08, 8)
    f.use('plaster', pale)
    paintedBow(f, line, floor, ceiling)
    const [fl, fr] = [line[0], line[8]]
    const back = 9.72
    const side = (a: P, b: P) => plain(f, a, b, { low: floor, high: ceiling })
    if (s < 0) {
      side([l, back], fl)
      side(fr, [r, back])
      side([r, back], [l + 0.02, back])
    } else {
      side([l, back], fl)
      side(fr, [r, back])
      side([r - 0.02, back], [l, back])
    }
    // The shallow plinth of the block.
    f.use('plaster', shade)
    curved(f, bowLine(l - 0.02, r + 0.02, -0.055, 8), floor, floor + 0.12, 10)
    // A round column on a low base.
    const x = s * porch.column,
      z = porch.bow(x) - 0.17
    f.use('plaster', pale, 1.04)
    f.lathe(
      x,
      z,
      [
        [floor, shaft + 0.05],
        [floor + 0.07, shaft + 0.045],
        [floor + 0.09, shaft + 0.005],
        [2.6, shaft],
        [ceiling, shaft - 0.01],
      ],
      40,
    )
  }
  // The deep band over them, with a roll along its foot and a thin slab on top.
  f.use('plaster', pale)
  paintedBow(f, bowLine(-half - 0.06, half + 0.06, 0, 40), ceiling + 0.1, top)
  f.use('plaster', shade, 1.06)
  curved(f, bowLine(-half - 0.09, half + 0.09, 0.035, 40), ceiling, ceiling + 0.055, 10)
  curved(f, bowLine(-half - 0.075, half + 0.075, 0.018, 40), ceiling + 0.055, ceiling + 0.1, 10)
  f.use('plaster', pale, 1.05)
  curved(f, bowLine(-half - 0.42, half + 0.42, 0.42, 40), top + 0.05, top + 0.17, 9)
  curved(f, bowLine(-half - 0.34, half + 0.34, 0.12, 40), top, top + 0.05, 9)
  for (const s of [-1, 1]) {
    const x = s * (half + 0.06)
    const z = porch.bow(x)
    // Its ends run back to the tall part, above the wings.
    const [a, b]: [P, P] =
      s < 0
        ? [
            [x, hall.z],
            [x, z],
          ]
        : [
            [x, z],
            [x, hall.z],
          ]
    plain(f, a, b, { low: low - 0.15, high: top })
    f.use('plaster', pale, 1.05)
    f.box(
      s * (half + 0.24),
      top + 0.03,
      (hall.z + porch.bow(half + 0.42)) / 2 + 0.17,
      0.36,
      0.14,
      porch.bow(half + 0.42) - hall.z + 0.34,
    )
    f.use('plaster', shade, 1.06)
    f.box(x, ceiling, (z + 9.9) / 2, 0.06, 0.055, z - 9.9)
  }
  // Roof and ceiling.
  f.use('zinc', 0x77787a)
  const over: P[] = [
    [-half - 0.3, hall.z],
    ...bowLine(-half - 0.3, half + 0.3, 0.2, 20),
    [half + 0.3, hall.z],
  ]
  flat(f, over, top + 0.171, 0.012)
  f.use('plaster', room)
  const under: P[] = [[-half, porch.door], ...bowLine(-half, half, -0.02, 20), [half, porch.door]]
  flat(f, under, ceiling + 0.02, 0.03)
}
function paintedBow(f: Form, line: readonly P[], y0: number, y1: number) {
  const rows = Math.ceil((y1 - y0) / 0.4)
  for (let i = 1; i < line.length; i++)
    for (let j = 0; j < rows; j++) {
      const [[a, p], [b, q]] = [line[i - 1], line[i]]
      const [y, Y] = [y0 + ((y1 - y0) * j) / rows, y0 + ((y1 - y0) * (j + 1)) / rows]
      f.use('plaster', pale, veined((a + b) / 2, (y + Y) / 2))
      f.quad([a, y, p], [b, y, q], [b, Y, q], [a, Y, p])
    }
}
// The wall behind the columns, with three tall glazed doors.
function doorWall(f: Form) {
  const w = porch.half
  const gaps = doorways.map(([l, r]) => gap(l + w, r + w, floor, doorHead))
  plain(f, [-w, porch.door], [w, porch.door], {
    low: floor,
    high: porch.ceiling + 0.03,
    gaps,
    deep: 0.18,
    colour: shade,
  })
  // The sides of the porch, between that wall and the blocks.
  plain(f, [-w + 0.02, 9.73], [-w + 0.02, porch.door], {
    low: floor,
    high: porch.ceiling + 0.03,
    colour: shade,
  })
  plain(f, [w - 0.02, porch.door], [w - 0.02, 9.73], {
    low: floor,
    high: porch.ceiling + 0.03,
    colour: shade,
  })
  f.at(0, 0, porch.door, 0, () =>
    doorways.forEach(([l, r], i) => {
      // Pale upright strips between the openings, a little proud.
      f.use('plaster', pale, 1.08)
      for (const [a, b] of [
        [l - 0.16, l],
        [r, r + 0.16],
      ])
        f.box((a + b) / 2, floor, 0.01, b - a, porch.ceiling - floor, 0.06, 0.008)
      if (i === 1) {
        f.at(l + 0.03, 0, -0.18, -96, () => leaf(f, 0.6, -1))
        f.at(r - 0.03, 0, -0.18, 96, () => leaf(f, 0.6, 1))
      } else {
        f.at(l + 0.02, 0, -0.12, 0, () => leaf(f, (r - l) / 2 - 0.022, 1))
        f.at(r - 0.02, 0, -0.12, 0, () => leaf(f, (r - l) / 2 - 0.022, -1))
      }
    }),
  )
}
// One leaf from its hinge: a ladder of small panes in dark wood, over a low solid panel.
function leaf(f: Form, w: number, s: number) {
  const [y0, y1] = [floor + 0.012, doorHead - 0.02]
  const x = (t: number) => s * t
  f.use('oak', dark, 1.1)
  f.board([0, 1, 0], () => {
    for (const t of [0.05, w - 0.05]) f.box(x(t), y0, 0, 0.1, y1 - y0, 0.045, 0.005)
  })
  const panes = 7,
    foot = y0 + 0.5,
    step = (y1 - 0.1 - foot) / panes
  f.board([1, 0, 0], () => {
    f.box(x(w / 2), y0, 0, w - 0.2, 0.14, 0.042, 0.005)
    f.box(x(w / 2), y1 - 0.1, 0, w - 0.2, 0.1, 0.042, 0.005)
    for (let i = 0; i < panes; i++)
      f.box(x(w / 2), foot + i * step - 0.045, 0, w - 0.2, 0.045, 0.038, 0.004)
  })
  f.use('oak', dark, 1.3)
  f.board([0, 1, 0], () => f.box(x(w / 2), y0 + 0.14, 0, w - 0.2, foot - y0 - 0.18, 0.02))
  f.use('pane', 0x7d888a)
  const [a, b] = s > 0 ? [0.1, w - 0.1] : [-(w - 0.1), -0.1]
  f.quad([a, foot, 0], [b, foot, 0], [b, y1 - 0.1, 0], [a, y1 - 0.1, 0])
  f.use('metal', 0x8d8674)
  for (const z of [0.04, -0.04]) f.box(x(w - 0.05), 1.42, z, 0.016, 0.3, 0.02, 0.005)
}
// Behind the doors lies a plain lobby. No photograph shows it.
function entrance(f: Form) {
  const { half, back, front, ceiling } = vestibule
  const y0 = floor
  const face = (a: P, b: P, high: number, gaps: Gap[] = []) =>
    facing(f, a, b, (l) => {
      skin({ f, curve: () => 0, tone: () => 1 }, 'plaster', room, gap(0, l, y0, high), gaps)
    })
  face([half, front], [half, back], ceiling)
  face([-half, back], [-half, front], ceiling)
  // Back of the door wall. It reads the other way round.
  facing(f, [half, front], [-half, front], (l) =>
    skin(
      { f, curve: () => 0, tone: () => 1 },
      'plaster',
      room,
      gap(0, l, y0, ceiling),
      doorways.map(([a, b]) => gap(half - b, half - a, y0, doorHead)),
    ),
  )
  f.use('plaster', 0xb5ab98)
  f.quad([-half, ceiling, back], [half, ceiling, back], [half, ceiling, front], [-half, ceiling, front])
  f.use('stone', 0x8d8475)
  f.quad(
    [-half, y0, front + 0.24],
    [half, y0, front + 0.24],
    [half, y0, back - 0.4],
    [-half, y0, back - 0.4],
  )
}
export type { XYZ }
