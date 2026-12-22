import { Form, type XYZ } from '../cours/form.ts'
import { deck, facing } from '../albert/tousShell.ts'
import { gap, skin, type Gap } from '../albert/mairieSkin.ts'
import type { P } from './alsace.ts'
import {
  bays,
  cabins,
  door,
  eave,
  flights,
  floor,
  hall,
  low,
  north,
  offset,
  outside,
  pavement,
  plinth,
  pylons,
  ring,
  south,
} from './postesPlan.ts'
import { clockTower, roofSign } from './postesTower.ts'
import { doorway } from './postesDoor.ts'
import { eastGlass, hexagon, leaded, octagon, type Pane } from './postesGlass.ts'

// The post, telegraph and telephone office of the exhibition, with glass by Gruber and furniture by
// Fabre. The south-east side is notices 00159542 and 00159543. The west and north go on in the same
// blocks and windows, as the plan has them. Colours are inferred, the photographs are black and white.
export const pale = 0xb9ae98
export const granite = 0x7d776c
export const iron = 0x25272a

export function postes() {
  const f = new Form(89)
  tall(f)
  gables(f)
  lowRooms(f)
  phones(f)
  crown(f)
  masts(f)
  ground(f)
  clockTower(f)
  roofSign(f)
  return f
}
// Courses of cast blocks: every course has its own tone, and thin joints run between them.
const course = 0.335
export const blocks = (x: number, y: number) => {
  const k = Math.floor(y / course)
  const own = Math.sin(k * 12.99 + 4.1) * 43758.5
  const patch = Math.sin(x * 1.9 + k * 2.3) * Math.sin(y * 2.7 + x * 0.6)
  return 0.97 + 0.07 * (own - Math.floor(own) - 0.5) + 0.03 * patch
}
// A second skin close behind the wall, over and under each opening. Without it daylight glints
// through the hairline joints where strips of the wall meet beside a window.
export function backing(f: Form, gaps: readonly Gap[], y0: number, y1: number) {
  const pad = 0.05
  for (const g of gaps) {
    const by = gaps.filter((o) => o.from < g.to + pad && o.to > g.from - pad)
    const low = Math.min(...by.flatMap((o) => [o.foot(o.from), o.foot(o.to)])) - 0.004
    const top = Math.max(...by.flatMap((o) => [o.head(o.from), o.head(o.to)])) + 0.004
    const [l, r] = [g.from - pad, g.to + pad]
    for (const [a, b] of [
      [y0, low],
      [top, y1],
    ])
      if (b - a > 0.02) f.quad([l, a, -0.02], [r, a, -0.02], [r, b, -0.02], [l, b, -0.02])
  }
}
export function masonry(
  f: Form,
  long: number,
  y0: number,
  y1: number,
  gaps: readonly Gap[] = [],
  colour = pale,
) {
  skin({ f, curve: () => 0, tone: blocks }, 'plaster', colour, gap(0, long, y0, y1), gaps)
  backing(f, gaps, y0, y1)
  f.use('plaster', colour, 0.8)
  for (let k = Math.ceil(y0 / course + 0.1); k * course < y1 - 0.02; k++) {
    const y = k * course
    let from = 0
    const cut = gaps
      .filter((g) => y > g.foot((g.from + g.to) / 2) - 0.02 && y < g.head((g.from + g.to) / 2) + 0.02)
      .sort((a, b) => a.from - b.from)
    for (const g of [...cut, gap(long, long, 0, 0)]) {
      if (g.from - from > 0.02)
        f.quad(
          [from, y - 0.005, 0.0025],
          [g.from, y - 0.005, 0.0025],
          [g.from, y + 0.005, 0.0025],
          [from, y + 0.005, 0.0025],
        )
      from = Math.max(from, g.to)
    }
    // Upright joints, broken from one course to the next.
    const step = 1.02
    for (let x = step * (k % 2 ? 0.5 : 1); x < long - 0.1; x += step) {
      if (y + course > y1 || cut.some((g) => x > g.from - 0.03 && x < g.to + 0.03)) continue
      f.quad(
        [x - 0.004, y, 0.0025],
        [x + 0.004, y, 0.0025],
        [x + 0.004, y + course, 0.0025],
        [x - 0.004, y + course, 0.0025],
      )
    }
  }
}
// The rough granite of the foot, a little proud of the wall.
export function foot(f: Form, l: number, r: number, y0 = 0, out = 0.05, top = plinth) {
  f.use('spatter', granite, f.vary(0.02))
  f.box((l + r) / 2, y0, out / 2, r - l, top - y0, out, 0.012)
}
// Faces round a window of any outline, from the wall back to the glass.
export function reveal(f: Form, outline: Pane, deep: number) {
  outline.forEach(([a, b], i) => {
    const [c, d] = outline[(i + 1) % outline.length]
    f.quad([a, b, 0], [c, d, 0], [c, d, -deep], [a, b, -deep])
  })
}
// An outline as openings that a wall can be cut by: upright strips between its corners.
export function openings(outline: Pane): Gap[] {
  const xs = [...new Set(outline.map(([x]) => +x.toFixed(4)))].sort((a, b) => a - b)
  const cross = (x: number) => {
    const ys: number[] = []
    outline.forEach(([a, b], i) => {
      const [c, d] = outline[(i + 1) % outline.length]
      if ((a - x) * (c - x) < 0) ys.push(b + ((d - b) * (x - a)) / (c - a))
    })
    return ys.sort((a, b) => a - b)
  }
  return xs.slice(1).map((b, i) => {
    const a = xs[i]
    const e = (b - a) * 1e-3
    const [p, q] = [cross(a + e), cross(b - e)]
    const line = (u: number, v: number) => (x: number) => u + ((v - u) * (x - a)) / (b - a)
    return { from: a, to: b, foot: line(p[0], q[0]), head: line(p[1], q[1]) }
  })
}
function tall(f: Form) {
  outside.forEach((a, i) => {
    const b = outside[(i + 1) % 8]
    facing(f, a, b, (long) => {
      const panes = windowsOf(i, long)
      // Lower down the other rooms stand against these sides.
      const free = i === 1 || i === 2 || i === 3
      const cuts = panes.flatMap(openings)
      if (i === 1 || i === 3)
        cuts.push(gap(long / 2 - door.outer, long / 2 + door.outer, 0, door.head + 0.16))
      if (i === 2) for (const z of bays.z) cuts.push(gap(s(z) - 0.62, s(z) + 0.62, 1.5, 2.95))
      masonry(f, long, free ? 0 : 4.7, eave.low + 0.02, cuts)
      for (const pane of panes) {
        f.use('plaster', pale, 0.97)
        reveal(f, pane, 0.2)
        leaded(f, pane, -0.17)
      }
      if (i === 1 || i === 3) {
        for (const [l, r] of [
          [0, long / 2 - door.outer],
          [long / 2 + door.outer, long],
        ])
          foot(f, l, r)
        f.at(long / 2, 0, 0, 0, () => doorway(f, i === 1))
      }
      if (i === 2) foot(f, 0, long)
    })
  })
}
const s = (z: number) => hall.s - hall.cut - z
// The upper windows of a side of the hall, measured from its left end outside. Those of the long
// sides stand 20 cm south of the middle.
export function windowsOf(i: number, long: number): Pane[] {
  const south = i === 2 ? -0.2 : i === 6 ? 0.2 : 0
  const at = (pane: Pane): Pane => pane.map(([x, y]) => [x + long / 2 + south, y])
  if (i === 0 || i === 4) return [at(octagon)]
  if (i === 2 || i === 6) return eastGlass.map(at)
  if (i === 1) return []
  return [at(hexagon)]
}
// Three bays stand out from the east wall, each with a gable of four steps like the front of a house.
function gables(f: Form) {
  const [a, b] = [outside[2], outside[3]]
  facing(f, a, b, () => {
    const out = bays.front - hall.e
    for (const z of bays.z) {
      const x = s(z)
      const house = (k: number, y: number): number[][] => [
        [x - 0.87 - 0.17 * k, y],
        [x + 0.87 + 0.17 * k, y],
        [x + 0.87 + 0.17 * k, 3.24 + 0.115 * k],
        [x, 3.78 + 0.14 * k],
        [x - 0.87 - 0.17 * k, 3.24 + 0.115 * k],
      ]
      const [l, r, y0, y1] = [x - bays.half, x + bays.half, bays.sill, bays.head]
      const hole = [
        [l, y0],
        [r, y0],
        [r, y1],
        [l, y1],
      ]
      f.use('plaster', pale, 1.06)
      f.slab(house(0, plinth), 0.001, out, [hole])
      for (let k = 1; k < 4; k++) {
        f.use('plaster', pale, 1.05 - 0.02 * k)
        f.slab(house(k, 3.18), 0.001, out - 0.105 * k)
      }
      f.at(0, 0, out - 0.13, 0, () => sash(f, l, r, y0, y1))
      // Its own piece of the granite foot.
      f.use('spatter', granite, f.vary(0.02))
      f.box(x, 0, out / 2 + 0.02, 1.84, plinth, out + 0.06, 0.012)
    }
    letterBoxes(f, out)
  })
}
// The small windows: iron bars, and a slender cross over the middle light, as they look from inside.
function sash(f: Form, l: number, r: number, y0: number, y1: number) {
  f.use('pane', 0x8b9494)
  f.quad([l, y0, 0], [r, y0, 0], [r, y1, 0], [l, y1, 0])
  f.use('metal', iron)
  const w = r - l
  for (const t of [0.015, 0.22, 0.78, 0.985]) f.box(l + w * t, y0, 0, 0.035, y1 - y0, 0.05, 0.005)
  for (const y of [y0, y1 - 0.035]) f.box((l + r) / 2, y, 0, w, 0.035, 0.05, 0.005)
  const [a, b, m] = [l + w * 0.22, l + w * 0.78, (y0 + y1) / 2]
  f.bar([a, y0, 0], [b, y1, 0], 0.016, 0.02)
  f.bar([a, y1, 0], [b, y0, 0], 0.016, 0.02)
  f.box((a + b) / 2, m - 0.05, 0, 0.05, 0.1, 0.03, 0.006)
}
// Under the middle window: a ledge to write on, and slots for letters with enamel plates.
function letterBoxes(f: Form, out: number) {
  const [l, r] = [s(2.33), s(-1)]
  const m = s(bays.z[1])
  f.use('spatter', granite, 0.92)
  f.box((l + r) / 2, 0, out + 0.17, r - l, 1.07, 0.36, 0.02)
  f.use('stone', 0x5d5850)
  f.box((l + r) / 2, 1.07, out + 0.18, r - l + 0.06, 0.05, 0.42, 0.012)
  f.box(m, 1.36, out + 0.13, 1.8, 0.09, 0.3, 0.015)
  f.use('plaster', pale)
  f.box(m, 1.12, out + 0.07, 1.6, 0.24, 0.14, 0.01)
  const plates = [-1.42, -1.2, -0.42, -0.2, 0.02, 0.24, 1, 1.22]
  for (const [i, x] of plates.entries()) {
    const wide = i > 1 && i < 6 ? 0.19 : 0.15
    f.use('glaze', 0xd8d3c4)
    f.box((l + r) / 2 + x, 0.9, out + 0.352, wide, 0.09, 0.012, 0.004)
    f.use('metal', 0x17181a)
    f.box((l + r) / 2 + x, 0.8, out + 0.351, wide * 0.85, 0.035, 0.01, 0.003)
  }
}
const parts = (line: readonly P[], fn: (a: P, b: P, i: number) => void) =>
  line.slice(1).forEach((b, i) => fn(line[i], b, i))
// Windows of the lower rooms: from, to, sill and head along a wall.
export type Light = [number, number, number, number]
export const lights: Record<string, Light[]> = {
  s1: [[0.5, 2.7, 1.1, 2.86]],
  s2: [
    [0.75, 3.05, 1.1, 2.86],
    [5.02, 7.6, 1.1, 2.86],
  ],
  s3: [[0.42, 2.3, 1.1, 2.86]],
  n2: [[0.45, 1.85, 1.65, 3.77]],
  n5: [
    [1.32, 3.5, 1.65, 3.77],
    [4.23, 6.41, 1.65, 3.77],
  ],
  n7: [[0.8, 2.4, 1.65, 3.77]],
  n9: [[0.95, 2.85, 1.65, 3.77]],
  n10: [[0.95, 2.85, 1.65, 3.77]],
}
function lowRooms(f: Form) {
  for (const [name, line] of [
    ['s', south],
    ['n', north],
  ] as const) {
    parts(line, (a, b, i) =>
      facing(f, a, b, (long) => {
        const mine = lights[name + i] ?? []
        const cuts = mine.map(([l, r, y0, y1]) => gap(l, r, y0, y1))
        const way: P | undefined =
          name === 's' && i === 2 ? [3.55, 4.55] : name === 's' && i === 0 ? [7.6, 10.1] : undefined
        if (way) cuts.push(gap(way[0], way[1], floor, 2.86))
        masonry(f, long, 0, low.top, cuts)
        for (const [l, r, y0, y1] of mine) {
          f.use('plaster', pale, 0.95)
          reveal(
            f,
            [
              [l, y0],
              [r, y0],
              [r, y1],
              [l, y1],
            ],
            0.18,
          )
          wide(f, l, r, y0, y1, name === 'n' && i < 6)
          if (name === 'n') surround(f, l, r, y0, y1)
        }
        if (way) shut(f, way[0], way[1])
        const [l, r] = way ?? [long, long]
        if (l > 0.02) foot(f, 0, l)
        if (long - r > 0.02) foot(f, r, long)
      }),
    )
    brim(
      f,
      name === 's' ? [...line.slice(1), [0.62, 9.97]] : line,
      name === 's' ? low.canopy : low.north,
    )
  }
  // Steps to the two doors of the staff.
  f.use('stone', 0x9c9484)
  for (const k of [0, 1]) {
    const y = floor - 0.02 - 0.15 * k
    f.box(-11.1, 0, 12.15 + 0.15 * k, 1.5, y, 0.5 + 0.3 * k, 0.014)
    f.box(-17.9 - 0.15 * k, 0, 0.65, 0.9 + 0.3 * k, y, 3.1 + 0.6 * k, 0.014)
  }
  // Flat roofs behind the parapets.
  f.use('zinc', 0x7b7b78)
  deck(f, [...offset(south, -0.1), [-4.75, 6], [-7.3, 3], [-7.3, -8]], low.top - 0.32, low.top - 0.28)
  deck(f, [...offset(north, -0.1), [-7.3, -5.4], [-4.7, -7.9]], low.top - 0.32, low.top - 0.28)
  // Coping.
  f.use('plaster', pale, 1.06)
  for (const line of [south, north])
    parts(line, (a, b) =>
      facing(f, a, b, (long) => f.box(long / 2, low.top, -0.11, long + 0.02, 0.05, 0.26, 0.01)),
    )
}
// A thin slab over the windows that runs round every corner.
function brim(f: Form, line: readonly P[], y: number) {
  const out = offset(line, 0.5)
  f.use('plaster', pale, 1.04)
  parts(line, (a, b, i) => {
    const [A, B] = [out[i], out[i + 1]]
    deck(f, [a, A, B, b], y, y + low.thick)
  })
}
function surround(f: Form, l: number, r: number, y0: number, y1: number) {
  f.use('plaster', pale, 1.08)
  for (const x of [l - 0.08, r + 0.08]) f.box(x, y0 - 0.12, 0.02, 0.16, y1 - y0 + 0.24, 0.06, 0.01)
  for (const y of [y0 - 0.12, y1]) f.box((l + r) / 2, y, 0.02, r - l, 0.12, 0.06, 0.01)
}
// Wide windows in sashes about 60 cm broad, with a bar across at two thirds.
export function wide(f: Form, l: number, r: number, y0: number, y1: number, room: boolean) {
  const z = -0.15
  if (room) {
    f.use('pane', 0x9aa3a0)
    f.quad([r, y0, z], [l, y0, z], [l, y1, z], [r, y1, z])
  } else f.use('glass', 0x33393a)
  f.quad([l, y0, z], [r, y0, z], [r, y1, z], [l, y1, z])
  f.use('oak', 0x3a2c20)
  const n = Math.max(r - l < 0.5 ? 1 : 2, Math.round((r - l) / 0.62))
  const bar = y0 + (y1 - y0) * 0.68
  f.board([0, 1, 0], () => {
    for (let i = 0; i <= n; i++) f.box(l + ((r - l) * i) / n, y0, z + 0.03, 0.06, y1 - y0, 0.07, 0.006)
  })
  f.board([1, 0, 0], () => {
    for (const y of [y0, bar, y1 - 0.06]) f.box((l + r) / 2, y, z + 0.03, r - l, 0.06, 0.066, 0.006)
  })
  f.use('metal', iron)
  for (let k = 1; k < 4; k++)
    f.box((l + r) / 2, y0 + ((bar - y0) * k) / 4, z + 0.01, r - l, 0.012, 0.016)
}
// Doors of the staff, shut. No photograph shows them near.
export function shut(f: Form, l: number, r: number, head = 2.86) {
  const n = r - l > 1.5 ? 2 : 1
  f.use('oak', 0x3a2c20)
  for (let i = 0; i < n; i++) {
    const w = (r - l) / n,
      x = l + w * (i + 0.5)
    f.board([0, 1, 0], () => {
      f.box(x, floor, -0.13, w + (n === 1 ? 0.03 : 0), head - floor, 0.05, 0.005)
      for (const e of [-1, 1])
        f.box(x + e * (w / 2 - 0.07), floor, -0.1, 0.12, head - floor, 0.03, 0.005)
    })
    f.board([1, 0, 0], () => {
      for (const y of [floor, floor + 0.95, head - 0.14]) f.box(x, y, -0.1, w - 0.26, 0.13, 0.03, 0.005)
    })
    f.use('metal', 0x8d8674)
    f.box(x + (n === 2 && i === 1 ? -1 : 1) * (w / 2 - 0.09), 1.28, -0.06, 0.02, 0.16, 0.05, 0.005)
    f.use('oak', 0x3a2c20)
  }
  f.use('plaster', pale, 0.95)
  reveal(
    f,
    [
      [l, floor],
      [r, floor],
      [r, head],
      [l, head],
    ],
    0.16,
  )
}
// Five telephone cabins push their pointed backs out of the south wall. Each has one small window.
function phones(f: Form) {
  const y1 = low.canopy
  parts(cabins, (a, b, i) =>
    facing(f, a, b, (long) => {
      const lit = i % 2 === 1
      const [l, r, foot_, head] = [long / 2 - 0.2, long / 2 + 0.2, 1.62, 2.17]
      skin(
        { f, curve: () => 0, tone: blocks },
        'plaster',
        pale,
        gap(0, long, plinth, y1),
        lit ? [gap(l, r, foot_, head)] : [],
      )
      if (lit) backing(f, [gap(l, r, foot_, head)], plinth, y1)
      if (!lit) return
      f.use('plaster', pale, 0.95)
      reveal(
        f,
        [
          [l, foot_],
          [r, foot_],
          [r, head],
          [l, head],
        ],
        0.1,
      )
      f.use('glass', 0x33393a)
      f.quad([l, foot_, -0.09], [r, foot_, -0.09], [r, head, -0.09], [l, head, -0.09])
      f.use('metal', iron)
      for (const x of [l + 0.012, (l + r) / 2, r - 0.012])
        f.box(x, foot_, -0.08, 0.018, head - foot_, 0.02)
    }),
  )
  f.use('spatter', granite)
  deck(
    f,
    [
      [-4.75, 9.4],
      [-4.75, 9.97],
      [-4.2, 10.6],
      [0.04, 10.6],
      [0.58, 10],
      [0.55, 9.05],
    ],
    0,
    plinth,
  )
  // The wall over them, and its side towards the door.
  facing(f, [-4.75, 9.97], [0.5, 9.97], (long) => masonry(f, long, y1, low.top))
  facing(f, [0.5, 9.97], [0.5, 9.0], (long) => masonry(f, long, plinth, low.top))
  f.use('plaster', pale, 1.06)
  f.box(-2.12, low.top, 9.86, 5.27, 0.05, 0.26, 0.01)
  f.box(0.39, low.top, 9.5, 0.26, 0.05, 0.95, 0.01)
  f.use('zinc', 0x7b7b78)
  deck(
    f,
    [
      [-4.75, 9.9],
      [0.45, 9.9],
      [0.45, 9],
      [-4.75, 9],
    ],
    low.top - 0.3,
    low.top - 0.26,
  )
  f.use('plaster', pale, 1.04)
  deck(
    f,
    [
      [-4.75, 9.97],
      [-4.75, 10.75],
      [0.75, 10.75],
      [0.85, 9.97],
    ],
    y1 + 0.001,
    y1 + low.thick,
  )
}
// The flat roof stands out more than a metre on all eight sides.
function crown(f: Form) {
  const { out } = eave
  const step = (o1: number, y1: number, o2: number, y2: number, tone: number) => {
    const [A, B] = [ring(o1), ring(o2)]
    f.use('plaster', pale, tone)
    A.forEach((a, i) => {
      const j = (i + 1) % 8
      f.quad([a[0], y1, a[1]], [A[j][0], y1, A[j][1]], [B[j][0], y2, B[j][1]], [B[i][0], y2, B[i][1]])
    })
  }
  step(-0.02, eave.low, out - 0.03, eave.low, 0.82)
  step(out - 0.03, eave.low, out, eave.low + 0.03, 0.95)
  step(out, eave.low + 0.03, out, eave.high - 0.02, 1.05)
  step(out, eave.high - 0.02, out - 0.03, eave.high, 1.05)
  f.use('zinc', 0x85857f)
  deck(f, ring(out - 0.04), eave.high - 0.03, eave.high + 0.004)
  // A low dark lantern stands over the middle of the hall, with slats round it.
  const lantern = (by: number): P[] => ring(-by)
  const [A, B] = [lantern(2.3), lantern(2.2)]
  f.use('metal', 0x3a3c3c)
  A.forEach((a, i) => {
    const b = A[(i + 1) % 8]
    f.quad([a[0], 8.05, a[1]], [b[0], 8.05, b[1]], [b[0], 9.2, b[1]], [a[0], 9.2, a[1]])
    facing(f, B[i], B[(i + 1) % 8], (long) => {
      for (let k = 0; k < 7; k++) f.box(long / 2, 8.14 + 0.15 * k, -0.02, long, 0.05, 0.1, 0)
    })
  })
  f.use('zinc', 0x6d6e6c)
  deck(f, lantern(2.1), 9.2, 9.28)
}
// Two square masts with small dark holes stand before the east wall and pass the edge of the roof.
function masts(f: Form) {
  for (const [x, z] of pylons) {
    f.use('spatter', granite)
    f.box(x, 0, z, 0.62, plinth + 0.03, 0.52, 0.015)
    const [w, d, y0, y1] = [0.44, 0.38, plinth + 0.03, 10.8]
    f.use('plaster', pale, 1.06)
    f.box(x, y0, z, w, y1 - y0, d, 0.03)
    f.box(x, y1, z, w - 0.1, 0.1, d - 0.1, 0.05)
    f.use('metal', 0x191a1b)
    for (let y = 1.86; y < 10.5; y += 0.965)
      for (const e of [-1, 1]) {
        f.box(x + (e * w) / 2, y, z, 0.012, 0.23, 0.14, 0.003)
        f.box(x, y, z + (e * d) / 2, 0.14, 0.23, 0.012, 0.003)
      }
    f.use('plaster', pale, 0.9)
    for (let y = 1.82; y < 10.5; y += 0.965) f.box(x, y, z, w + 0.03, 0.035, d + 0.03, 0.006)
  }
}
function ground(f: Form) {
  f.use('stone', 0x8f887b)
  deck(f, pavement, -0.05, 0.07)
  for (const { level, line } of flights) {
    f.use('stone', 0xa39b8c, level > 0.2 ? 1.04 : 0.98)
    deck(f, line, 0, level)
  }
}
export type { XYZ }
