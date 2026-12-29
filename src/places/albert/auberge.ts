import { Form, raised, type XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import {
  floor,
  loft,
  open,
  quay,
  river,
  roof,
  roofAt,
  room,
  slit,
  street,
  tables,
  terrace,
  wall,
  tea,
} from './aubergePlan.ts'
import { orange, roofs } from './aubergeRoof.ts'
import { terraceTables } from './aubergeGarden.ts'
import { signs } from './aubergeSign.ts'
import { block } from '../../kit/signs/block.ts'
import { border, gap, skin, type Gap, type Skin } from './mairieSkin.ts'
import { drape } from './tisserand.ts'
import { deck, facing } from './tousShell.ts'

// The inn La Potée Lorraine: rough render the colour of sand, wide openings without glass over a
// low wall, a deep cove under the street eave, orange doors and windows and ochre shutters.
// Read off A45436X, A45441 and A45619S beside the white wall across the avenue.
export const render = 0xa69e89
const ochre = 0x97743a
const slab = 0x8e8a80
const { thick } = wall
const plain = (f: Form): Skin => ({ f, curve: () => 0, tone: worn })
// A little darker at the foot, where rain splashes up.
const worn = (x: number, y: number) =>
  0.97 + 0.03 * Math.sin(x * 1.7 + y * 2.3) - 0.13 * Math.exp(-Math.max(0, y) / 0.22)

export function auberge() {
  const f = new Form(1209)
  ground(f)
  place(f)
  streetFront(f)
  behind(f)
  party(f)
  west(f)
  riverFront(f)
  roofs(f)
  signs(f)
  terraceTables(f)
  // Two of the pale chairs of the room stood outside at the corner.
  splat(f, -22.35, 3.1, 12, floor - 0.02)
  splat(f, -22.4, 2.45, -4, floor - 0.02)
  return f
}
// Boards or frames between two corners of a wall.
export function frame(
  f: Form,
  l: number,
  r: number,
  y0: number,
  y1: number,
  z: number,
  wide: number,
  deep = 0.06,
) {
  f.board([1, 0, 0], () => {
    for (const y of [y0, y1 - wide]) f.box((l + r) / 2, y, z, r - l, wide, deep, 0.006)
  })
  f.board([0, 1, 0], () => {
    for (const x of [l + wide / 2, r - wide / 2]) f.box(x, y0, z, wide, y1 - y0, deep, 0.006)
  })
}
export function sash(
  f: Form,
  l: number,
  r: number,
  y0: number,
  y1: number,
  z: number,
  cols: number,
  rows: number,
  paint = orange,
) {
  f.use('oak', paint, f.vary(0.04))
  frame(f, l, r, y0, y1, z, 0.055)
  f.board([0, 1, 0], () => {
    for (let i = 1; i < cols; i++) f.box(l + ((r - l) * i) / cols, y0, z, 0.026, y1 - y0, 0.036, 0.004)
  })
  f.board([1, 0, 0], () => {
    for (let j = 1; j < rows; j++)
      f.box((l + r) / 2, y0 + ((y1 - y0) * j) / rows - 0.013, z, r - l, 0.026, 0.036, 0.004)
  })
  f.use('pane', 0x7d898c)
  f.quad(
    [l + 0.04, y0 + 0.04, z],
    [r - 0.04, y0 + 0.04, z],
    [r - 0.04, y1 - 0.04, z],
    [l + 0.04, y1 - 0.04, z],
  )
}
// A dark box behind glass, for rooms nobody photographed.
function dark(f: Form, l: number, r: number, y0: number, y1: number, near: number, deep: number) {
  f.use('plaster', 0x1f1c19)
  f.quad([l, y0, -deep], [r, y0, -deep], [r, y1, -deep], [l, y1, -deep])
  f.quad([l, y0, -near], [l, y0, -deep], [l, y1, -deep], [l, y1, -near])
  f.quad([r, y0, -deep], [r, y0, -near], [r, y1, -near], [r, y1, -deep])
  f.quad([l, y1, -deep], [r, y1, -deep], [r, y1, -near], [l, y1, -near])
  f.quad([l, y0, -near], [r, y0, -near], [r, y0, -deep], [l, y0, -deep])
}
const cove = { foot: 2.9, rise: 0.44, out: 0.62 }
const coveAt = (z: number) => {
  const c = Math.min(1, Math.max(0, 1 - (wall.north - z) / cove.out))
  return cove.foot + cove.rise * Math.sqrt(1 - c * c)
}
function place(f: Form) {
  const top = 12.3
  const at = (z: number) => top - z
  facing(f, [wall.east, top], [wall.east, wall.north - cove.out], () => {
    const outer = plain(f)
    const holes: Gap[] = open.place.map(([a, b]) => gap(at(a), at(b), open.sill, open.head))
    const way = gap(at(open.gap[0]), at(open.gap[1]), floor, open.sill)
    const eye = gap(at(loft.z[0]), at(loft.z[1]), loft.y[0], loft.y[1])
    const paint = (area: Gap, gaps: Gap[] = []) => skin(outer, 'roughcast', render, area, gaps)
    // Up to the half hip, which rises from its gutter over the wall.
    const { hip, ridge } = roof
    const crown = hip.y + ((ridge.y - hip.y) * (hip.x - wall.east)) / (hip.x - hip.apex) - 0.07
    const slope = (x: number) => Math.min(crown, roofAt(top - x) - 0.07)
    const cuts = [top, wall.back, 8].map(at)
    paint({ from: cuts[0], to: cuts[1], foot: () => 4, head: slope })
    paint({ from: cuts[1], to: cuts[2], foot: () => -0.05, head: slope }, [holes[0], eye])
    paint({ from: at(8), to: at(wall.north), foot: () => -0.05, head: slope }, [...holes, way, eye])
    paint({
      from: at(wall.north),
      to: at(wall.north - cove.out),
      foot: (x) => coveAt(top - x),
      head: slope,
    })
    f.use('roughcast', render, 0.94)
    for (const g of [...holes, eye]) border(outer, g, -thick, 0)
    f.use('roughcast', render, 0.9)
    // The jambs of the way in, down to the floor.
    for (const [x, s] of [
      [way.from, 1],
      [way.to, -1],
    ])
      f.at(x, 0, 0, s * -90, () => {
        const [a, b] = s > 0 ? [0, thick] : [-thick, 0]
        const [y, Y] = [floor, open.sill]
        f.quad([a, y, 0], [b, y, 0], [b, Y, 0], [a, Y, 0])
      })
    f.use('stone', slab)
    f.box(
      (way.from + way.to) / 2,
      0.02,
      -thick / 2 + 0.05,
      way.to - way.from,
      floor - 0.015,
      thick + 0.1,
      0.012,
    )
    // Stone on the low walls.
    const sills: P[] = [
      [holes[0].from, holes[0].to],
      [holes[1].from, way.from],
      [way.to, holes[1].to],
    ]
    f.use('stone', slab, 1.05)
    for (const [l, r] of sills)
      f.box((l + r) / 2, open.sill - 0.03, -thick / 2 + 0.02, r - l, 0.05, thick + 0.08, 0.012)
    window(f, eye.from, eye.to)
    // A small white board on the corner pier.
    card(f, at(2.98), 2.1, 0.42, 0.14)
  })
}
export function card(f: Form, x: number, y: number, w: number, h: number) {
  f.use('oak', 0x8a7a62)
  frame(f, x - w / 2, x + w / 2, y, y + h, 0.012, 0.018, 0.024)
  f.use('plaster', 0xdcd7c8)
  f.quad(
    [x - w / 2 + 0.01, y + 0.01, 0.012],
    [x + w / 2 - 0.01, y + 0.01, 0.012],
    [x + w / 2 - 0.01, y + h - 0.01, 0.012],
    [x - w / 2 + 0.01, y + h - 0.01, 0.012],
  )
}
// The printed bill beside the door, from A47989S. Only its ribbon and the figure 12 can be read, so
// the lines of text are bars.
function bill(f: Form, x: number, y: number, w: number, h: number) {
  f.use('oak', 0x2e2a27)
  f.box(x - 0.008, y, 0.012, w + 0.012, h, 0.022, 0.003)
  f.use('stucco', 0xd3ccc0)
  f.box(x, y + 0.004, 0.02, w - 0.006, h - 0.008, 0.012, 0.002)
  f.at(x - w / 2, y, 0.0265, 0, () => {
    const at = (u: number, v: number): number[] => [u * w, (1 - v) * h]
    const flat = (points: number[][]) => f.slab(points, 0, 0.0012)
    f.use('plaster', 0x7d4a34)
    flat([
      at(0.12, 0.07),
      at(0.3, 0.06),
      at(0.62, 0.1),
      at(0.8, 0.14),
      at(0.94, 0.165),
      at(0.92, 0.215),
      at(0.76, 0.2),
      at(0.6, 0.155),
      at(0.32, 0.105),
      at(0.12, 0.11),
    ])
    f.use('plaster', 0x5a3a30)
    raised(f, block('1', 0.4 * w, 0.5 * w, 0.62 * h, 0.075 * h, { s: 0.008 }), 0, 0.0012)
    raised(f, block('2', 0.52 * w, 0.74 * w, 0.62 * h, 0.075 * h, { s: 0.008 }), 0, 0.0012)
    raised(f, block('1', 0.56 * w, 0.62 * w, 0.115 * h, 0.05 * h, { s: 0.005 }), 0, 0.0012)
    raised(f, block('2', 0.65 * w, 0.8 * w, 0.115 * h, 0.05 * h, { s: 0.005 }), 0, 0.0012)
    f.use('plaster', 0x77706c)
    for (const [u, v, long] of [
      [0.1, 0.2, 0.6],
      [0.1, 0.225, 0.56],
      [0.12, 0.29, 0.18],
      [0.12, 0.335, 0.2],
      [0.18, 0.44, 0.36],
      [0.2, 0.465, 0.34],
      [0.08, 0.52, 0.2],
      [0.62, 0.53, 0.24],
      [0.08, 0.58, 0.16],
      [0.6, 0.59, 0.16],
      [0.08, 0.63, 0.18],
      [0.6, 0.64, 0.24],
      [0.08, 0.69, 0.17],
      [0.08, 0.745, 0.2],
      [0.62, 0.735, 0.22],
      [0.34, 0.9, 0.5],
    ])
      flat([at(u, v), at(u + long, v), at(u + long, v + 0.011), at(u, v + 0.011)])
  })
}
// The window of the loft: open, with ochre shutters of three boards, each with a slot at its head.
function window(f: Form, l: number, r: number) {
  const [y0, y1] = loft.y
  dark(f, l, r, y0, y1, thick, 1.4)
  // Two leaves of three panes, with pots on the sill before them.
  const m = (l + r) / 2
  sash(f, l, m, y0, y1, -0.3, 1, 3)
  sash(f, m, r, y0, y1, -0.3, 1, 3)
  f.use('stucco', 0xb5ab98)
  f.box((l + r) / 2, y0 - 0.05, -0.1, r - l + 0.06, 0.06, 0.34, 0.012)
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [l - loft.shutter - 0.02, l - 0.02] : [r + 0.02, r + loft.shutter + 0.02]
    const w = (b - a) / 3
    for (let i = 0; i < 3; i++) {
      const x = a + (i + 0.5) * w
      const [m, half] = [y1 - 0.32, 0.013]
      f.use('oak', ochre, f.vary(0.05))
      // Each board leaves a narrow slot below the upper rail.
      f.board([0, 1, 0], () => {
        f.box(x, y0 + 0.02, 0.045, w - 0.005, m - 0.24 - y0 - 0.02, 0.026, 0.003)
        f.box(x, m, 0.045, w - 0.005, y1 - m, 0.026, 0.003)
        for (const e of [-1, 1])
          f.box(
            x + e * (w / 4 + half / 2 - 0.001),
            m - 0.24,
            0.045,
            w / 2 - half - 0.003,
            0.24,
            0.026,
            0.002,
          )
      })
    }
    f.use('oak', 0x9c6428)
    f.board([1, 0, 0], () => {
      for (const y of [y0 + 0.14, y1 - 0.26])
        f.box((a + b) / 2, y, 0.068, b - a - 0.02, 0.1, 0.022, 0.006)
    })
  }
}
function streetFront(f: Form) {
  const at = (x: number) => wall.east - x
  const { arch, eye } = open
  facing(f, [wall.east, wall.north], [wall.west, wall.north], (long) => {
    const outer = plain(f)
    const holes = open.street.map(([a, b]) => gap(at(a), at(b), open.sill, open.head))
    const c = at(arch.x)
    const bow = (half: number): Gap => ({
      from: c - half,
      to: c + half,
      foot: () => floor,
      head: (x) => arch.spring + Math.sqrt(Math.max(0, half * half - (x - c) ** 2)),
    })
    const e = at(eye.x)
    const door = bow(arch.half)
    const area = gap(0, long, -0.05, cove.foot)
    skin(outer, 'roughcast', render, area, [...holes, door])
    f.use('roughcast', render, 0.94)
    for (const g of holes) border(outer, g, -thick, 0)
    // The arch is deep and dark all the way round in A47999, with a red frame at its back.
    f.use('roughcast', 0x6a6055, 0.9)
    border(outer, door, -thick, 0)
    f.use('oak', 0x5c2a1c)
    for (const s of [-1, 1])
      f.box(c + s * (arch.half - 0.03), floor, -0.31, 0.06, arch.spring - floor, 0.07, 0.006)
    // The cove from the wall out to the eave.
    f.use('roughcast', render, 0.96)
    const n = 12
    const bend = (k: number): XYZ => {
      const a = (k / n) * (Math.PI / 2)
      return [0, cove.foot + cove.rise * Math.sin(a), cove.out * (1 - Math.cos(a))]
    }
    const parts = Math.ceil(long / 0.8)
    for (let i = 0; i < parts; i++)
      for (let k = 0; k < n; k++) {
        const [l, r] = [(long * i) / parts, (long * (i + 1)) / parts]
        const [p, q] = [bend(k), bend(k + 1)]
        const uv = [l, p[1] + p[2], r, p[1] + p[2], r, q[1] + q[2], l, q[1] + q[2]]
        f.quad([l, p[1], p[2]], [r, p[1], p[2]], [r, q[1], q[2]], [l, q[1], q[2]], uv)
      }
    // The small oval light, a dark pane with a rounded edge just above the door.
    f.use('plaster', 0x1b1917)
    const ring = Array.from({ length: 24 }, (_, i): XYZ => {
      const a = (i / 24) * 2 * Math.PI
      return [e + eye.w * Math.cos(a), eye.y - 0.13 + eye.h * Math.sin(a), 0.004]
    })
    ring.forEach((p, i) => f.tri([e, eye.y - 0.13, 0.004], p, ring[(i + 1) % 24]))
    f.use('roughcast', render, 1.05)
    f.tube([...ring, ring[0]], 0.016, 8)
    f.use('stone', slab, 1.05)
    for (const g of holes)
      f.box(
        (g.from + g.to) / 2,
        open.sill - 0.03,
        -thick / 2 + 0.02,
        g.to - g.from,
        0.05,
        thick + 0.08,
        0.012,
      )
    // Panes in the upper part of the first opening, and from top to bottom in the second.
    const mid = 1.66
    const z = -0.2
    sash(f, holes[0].from, holes[0].to, mid, open.head, z, 8, 2)
    const g = holes[1]
    sash(f, g.from, g.to, mid, open.head, z, 4, 2)
    sash(f, g.from, g.to, open.sill, mid, z, 4, 2)
    // The door: upright boards, shut.
    f.use('oak', 0x3d3027)
    for (let i = 0; i < 7; i++) {
      const w = (2 * arch.half) / 7
      const x = c - arch.half + (i + 0.5) * w
      const tall = door.head(x) - floor
      f.board([0, 1, 0], () => f.box(x, floor, -0.34, w - 0.006, tall, 0.04, 0.004))
    }
    f.use('plaster', 0x1b1917)
    f.quad([c - 0.5, 0, -0.37], [c + 0.5, 0, -0.37], [c + 0.5, 2.45, -0.37], [c - 0.5, 2.45, -0.37])
    f.use('stone', slab)
    f.box(c, 0, -0.1, 1, floor, 0.62, 0.012)
    // The gooseneck of a lamp between the two openings, from A47999.
    f.use('metal', 0x26282b)
    const x = (holes[0].to + holes[1].from) / 2
    f.tube(
      [
        [x, 2.02, 0.05],
        [x, 2.72, 0.05],
        [x, 2.9, 0.08],
        [x, 3.02, 0.2],
        [x, 3.07, 0.4],
        [x, 3.06, 0.62],
        [x, 3, 0.86],
        [x, 2.93, 0.98],
      ],
      0.013,
      10,
    )
    for (const y of [2.12, 2.32]) f.box(x, y, 0.025, 0.12, 0.022, 0.05, 0.004)
  })
}
// The short wall behind the bourgeois house, with its narrow window.
function behind(f: Form) {
  const at = (x: number) => wall.far - x
  facing(f, [wall.far, wall.back], [wall.east, wall.back], (long) => {
    const outer = plain(f)
    const g = gap(at(slit.x[0]), at(slit.x[1]), slit.y[0], slit.y[1])
    skin(outer, 'roughcast', render, gap(0, long, -0.05, 4.98), [g])
    f.use('roughcast', render, 0.94)
    border(outer, g, -0.3, 0)
    f.use('stone', slab)
    f.box((g.from + g.to) / 2, slit.y[0] - 0.05, -0.05, 0.62, 0.05, 0.3, 0.01)
    f.use('oak', orange)
    frame(f, g.from, g.to, slit.y[0], slit.y[1], -0.18, 0.04)
    f.use('pane', 0x7d898c)
    f.quad(
      [g.from, slit.y[0], -0.18],
      [g.to, slit.y[0], -0.18],
      [g.to, slit.y[1], -0.18],
      [g.from, slit.y[1], -0.18],
    )
    dark(f, g.from, g.to, slit.y[0], slit.y[1], 0.3, 0.8)
  })
}
// The east gable stands on the party wall of the bourgeois house and shows above its terrace.
function party(f: Form) {
  const { link } = roof
  const at = (z: number) => wall.south - z
  const over = (z: number) => (z > link.top ? river(z) : link.y + link.slope * (z - link.z)) - 0.07
  facing(f, [wall.far, wall.south], [wall.far, wall.back], () => {
    const stops = [wall.south, roof.knee.z, link.top, wall.back]
    for (let i = 1; i < stops.length; i++)
      skin(plain(f), 'roughcast', render, {
        from: at(stops[i - 1]),
        to: at(stops[i]),
        foot: () => -0.05,
        head: (x) => over(wall.south - x),
      })
  })
}
function west(f: Form) {
  const at = (z: number) => z - wall.north
  facing(f, [wall.west, wall.north], [wall.west, wall.south], () => {
    const outer = plain(f)
    const { ridge, knee } = roof
    const hole = gap(at(tea.z[0]), at(tea.z[1]), 0.05, tea.head)
    f.use('roughcast', render, 0.94)
    border(outer, hole, -thick, 0)
    const stops = [wall.north, ridge.z, knee.z, wall.south]
    for (let i = 1; i < stops.length; i++) {
      const [a, b] = [stops[i - 1], stops[i]]
      const head = (x: number) => (i === 1 ? street(x + wall.north) : river(x + wall.north)) - 0.07
      skin(outer, 'roughcast', render, { from: at(a), to: at(b), foot: () => -0.05, head }, [hole])
    }
    teaDoor(f, at(tea.z[0]), at(tea.z[1]))
    // A lead pipe down the wall, beside the bakery's roof.
    f.use('metal', 0x8b8980)
    f.tube(
      [
        [at(13.42), 5, 0.03],
        [at(13.42), 2.3, 0.03],
      ],
      0.014,
      8,
    )
  })
}
// A glazed door and a window beside it, open to the tea terrace behind the brick piers: four panes one
// above the other, gathered white curtains, a sunk panel below. A45440 and A45622S see them between the
// piers, and both cameras agree on the left post, the rails and the head.
function teaDoor(f: Form, l: number, r: number) {
  const { head, post, bar, low } = tea
  const m = post - wall.north
  const z = -0.14
  dark(f, l, r, 0.05, head, 0.3, thick)
  f.use('stone', slab)
  f.box((l + r) / 2, -0.03, -0.1, r - l, 0.1, 0.34, 0.012)
  const wood = 0x5c2d1d
  for (const [a, b] of [
    [l, m],
    [m, r],
  ]) {
    const door = a === l
    f.use('oak', wood, f.vary(0.04))
    frame(f, a, b, 0.07, head, z, 0.075, 0.09)
    f.board([1, 0, 0], () => {
      const rails = door ? [2.2, 1.83, 1.48] : [2.19]
      for (const y of rails) f.box((a + b) / 2, y - 0.014, z, b - a - 0.1, 0.028, 0.04, 0.004)
      if (!door) f.box((a + b) / 2, bar - 0.04, z + 0.01, b - a - 0.1, 0.09, 0.07, 0.006)
      f.box((a + b) / 2, low - 0.06, z + 0.005, b - a - 0.1, 0.11, 0.06, 0.006)
    })
    f.board([0, 1, 0], () => f.box((a + b) / 2, 0.1, z - 0.012, b - a - 0.13, low - 0.13, 0.024, 0.004))
    f.use('pane', 0x7d898c)
    f.quad(
      [a + 0.06, low, z],
      [b - 0.06, low, z],
      [b - 0.06, head - 0.07, z],
      [a + 0.06, head - 0.07, z],
    )
    drape(f, a + 0.05, b - 0.05, low - 0.02, head - 0.07, z - 0.05, 1, 0xa9a69c)
  }
}
function riverFront(f: Form) {
  const at = (x: number) => x - wall.west
  const { doors, sill, head, window: w, pipe } = quay
  facing(f, [wall.west, wall.south], [wall.far, wall.south], (long) => {
    const outer = plain(f)
    const holes = doors.map(([l, r]) => gap(at(l), at(r), 0.02, head))
    const small = gap(at(w.x[0]), at(w.x[1]), w.y[0], w.y[1])
    skin(outer, 'roughcast', render, gap(0, long, -0.05, 3.1), [...holes, small])
    f.use('roughcast', render, 0.94)
    for (const g of [...holes, small]) border(outer, g, -thick, 0)
    dark(f, small.from, small.to, w.y[0], w.y[1], thick, 0.9)
    f.use('oak', orange)
    frame(f, small.from, small.to, w.y[0], w.y[1], -0.36, 0.045)
    f.use('pane', 0x7d898c)
    f.quad(
      [small.from, w.y[0], -0.36],
      [small.to, w.y[0], -0.36],
      [small.to, w.y[1], -0.36],
      [small.from, w.y[1], -0.36],
    )
    f.use('stone', slab)
    f.box(
      (small.from + small.to) / 2,
      w.y[0] - 0.07,
      -0.14,
      small.to - small.from + 0.08,
      0.08,
      0.42,
      0.014,
    )
    for (const g of holes) entrance(f, g.from, g.to, sill, head)
    // A cement foot, a little proud of the render.
    f.use('stucco', 0x9d998e)
    let from = 0
    for (const [l, r] of [
      ...holes.map((g) => [(g.from + g.to) / 2 - 0.62, (g.from + g.to) / 2 + 0.62]),
      [long, long],
    ]) {
      if (l - from > 0.02) f.box((from + l) / 2, -0.05, 0.012, l - from, 0.33, 0.05, 0.012)
      from = r
    }
    // Bills of fare beside the doors.
    bill(f, holes[1].to + 0.3, 1.5, 0.2, 0.66)
    // The pipe from the gutter crosses back to the wall.
    f.use('metal', 0x8d8c86)
    const [x, y] = [at(pipe), roof.river.y]
    const out = roof.river.z - wall.south
    f.tube(
      [
        [x + 0.12, y - 0.06, out - 0.08],
        [x + 0.12, y - 0.2, out - 0.1],
        [x + 0.05, y - 0.42, 0.34],
        [x, y - 0.6, 0.12],
        [x, y - 0.76, 0.075],
        [x, 0.03, 0.075],
      ],
      0.055,
      16,
    )
    for (const t of [1.95, 0.62])
      f.tube(
        [
          [x, t, 0.075],
          [x, t + 0.07, 0.075],
        ],
        0.064,
        16,
      )
  })
}
// A glazed door between two windows, set back in a deep reveal: thick posts, stone sills
// on low walls, and two steps down to the walk.
// The same paint as on the street side looks a dark red brown here, in the shade of A45440.
const russet = 0x4c281e
function entrance(f: Form, l: number, r: number, sill: number, head: number) {
  const m = (l + r) / 2
  const [half, post, z] = [0.46, 0.12, -0.36]
  dark(f, l, r, 0.02, head, thick, 1.5)
  const level = 0.31
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [l, m - half - post] : [m + half + post, r]
    f.use('roughcast', render, 0.96)
    f.box((a + b) / 2, -0.05, -thick / 2 - 0.02, b - a, sill, thick, 0.02)
    f.use('stone', slab)
    f.box((a + b) / 2, sill - 0.05, -thick / 2 + 0.03, b - a + 0.02, 0.09, thick + 0.1, 0.016)
    const cut = 1.56
    sash(f, a, b, cut, head, z, 2, 2, russet)
    sash(f, a, b, sill + 0.03, cut, z, 1, 1, russet)
    f.use('oak', russet, 0.96)
    const x = m + s * (half + post / 2)
    f.board([0, 1, 0], () => f.box(x, level - 0.02, z + 0.03, post, head - level + 0.02, 0.16, 0.01))
  }
  // The door: panes above, a sunk panel below.
  const [a, b] = [m - half, m + half]
  const cut = 0.98
  sash(f, a, b, cut, head - 0.04, z + 0.02, 2, 4, russet)
  f.use('oak', russet, 1.02)
  frame(f, a, b, level, cut + 0.06, z + 0.02, 0.11, 0.055)
  f.board([0, 1, 0], () => {
    for (let i = 0; i < 5; i++)
      f.box(
        a + 0.1 + ((i + 0.5) * (b - a - 0.2)) / 5,
        level + 0.08,
        z + 0.005,
        (b - a - 0.2) / 5 - 0.003,
        cut - level - 0.06,
        0.02,
        0.003,
      )
  })
  f.use('metal', 0x3a3530)
  f.tube(
    [
      [a + 0.06, 1.2, z + 0.05],
      [a + 0.06, 1.2, z + 0.1],
      [a + 0.17, 1.2, z + 0.1],
    ],
    0.009,
    8,
  )
  f.use('stone', 0x9a958a)
  f.box(m, 0, -0.12, 1.2, level, 0.6, 0.018)
  f.box(m, 0, 0.3, 1.24, level * 0.52, 0.72, 0.018)
}
// The room behind the openings has the walls and the floor of the plan. Nothing is known of its
// colours, and it lay in deep shade, so everything is plain.
function ground(f: Form) {
  const line = [...terrace, [wall.west, 9.4] as P]
  f.use('stucco', 0xa39d8f)
  deck(f, line, 0, floor - 0.02)
  f.use('stone', 0x9a958a)
  for (let i = 1; i < terrace.length; i++) {
    const [a, b] = [terrace[i - 1], terrace[i]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.max(1, Math.round(long / 1))
    f.at(a[0], 0, a[1], (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, () => {
      for (let k = 0; k < n; k++) {
        f.use('stone', 0x9a958a, f.vary(0.06))
        f.box(((k + 0.5) * long) / n, -0.05, 0.07, long / n - 0.008, floor + 0.035, 0.15, 0.016)
      }
    })
  }
}
export function aubergeInside() {
  const f = new Form(1210)
  const { east, bar, west: W, north, south, ceiling } = room
  const line: P[] = [
    [east, north],
    [east, south],
    [bar[0], south],
    [bar[0], bar[1]],
    [W, bar[1]],
    [W, north],
  ]
  f.use('stucco', 0x8f897c)
  deck(f, line, floor - 0.1, floor)
  f.use('plaster', 0x4b4235)
  deck(f, line, ceiling, ceiling + 0.04)
  // Seen from within the walls turn the other way.
  const holes = {
    east: [...open.place.map(([a, b]) => [a, b] as const)],
    north: [...open.street.map(([a, b]) => [a, b] as const)],
  }
  line.forEach((p, i) => {
    const q = line[(i + 1) % line.length]
    facing(f, p, q, (long) => {
      const gaps: Gap[] = []
      if (i === 0)
        for (const [a, b] of holes.east)
          gaps.push(gap(a - north, Math.max(b, north) - north, open.sill, open.head))
      if (i === 0) gaps.push(gap(open.gap[0] - north, open.gap[1] - north, floor, open.sill))
      if (i === 5) for (const [a, b] of holes.north) gaps.push(gap(a - W, b - W, open.sill, open.head))
      skin({ f, curve: () => 0, tone: () => 1 }, 'plaster', 0x484036, gap(0, long, floor, ceiling), gaps)
    })
  })
  // The double door to the hall, shut.
  f.at(-24.75, 0, south, 180, () => {
    f.use('oak', 0x6d4a30)
    for (let i = 0; i < 10; i++)
      f.board([0, 1, 0], () => f.box((i + 0.5) * 0.15, floor, 0.02, 0.146, 2.05, 0.04, 0.004))
    f.use('oak', 0x5d3f29)
    frame(f, -0.08, 1.58, floor, 2.28, 0.03, 0.08, 0.07)
  })
  for (const [x, z] of tables) dining(f, x, z)
  return f
}
// A plain table with a chair at each long side, as the furnished plan sets them out.
// The chairs are pushed in, so that a visitor can pass between the tables.
function dining(f: Form, x: number, z: number) {
  f.use('oak', 0x8a6a45, f.vary(0.06))
  f.board([1, 0, 0], () => {
    for (let i = 0; i < 4; i++) f.box(x, floor + 0.72, z - 0.225 + i * 0.15, 0.8, 0.028, 0.147, 0.004)
  })
  f.board([0, 1, 0], () => {
    for (const s of [-1, 1])
      for (const t of [-1, 1]) f.box(x + s * 0.34, floor, z + t * 0.24, 0.05, 0.72, 0.05, 0.006)
  })
  f.board([1, 0, 0], () => {
    for (const t of [-1, 1]) f.box(x, floor + 0.62, z + t * 0.24, 0.66, 0.09, 0.022, 0.003)
  })
  for (const s of [-1, 1])
    splat(f, x + s * 0.47, z + 0.04 * (f.random() - 0.5), s * 90 + 8 * (f.random() - 0.5))
}
// The pale chairs of A45441: a broad board down the middle of the back, and a rush seat. The
// bearing is where the back is, with 0 towards the river.
export function splat(f: Form, x: number, z: number, bearing: number, y: number = floor) {
  const hue = f.random() < 0.7 ? 0xcabf9f : 0xb79a68
  f.at(x, y, z, -bearing, () => {
    f.use('oak', hue, f.vary(0.05))
    f.board([0, 1, 0], () => {
      for (const s of [-1, 1]) {
        f.box(s * 0.18, 0, -0.17, 0.034, 0.45, 0.034, 0.006)
        f.bar([s * 0.18, 0, 0.17], [s * 0.18, 0.46, 0.17], 0.034, 0.034)
        f.bar([s * 0.18, 0.46, 0.17], [s * 0.18, 0.92, 0.23], 0.034, 0.03)
      }
      f.bar([0, 0.47, 0.172], [0, 0.88, 0.224], 0.15, 0.014)
    })
    f.board([1, 0, 0], () => {
      f.box(0, 0.86, 0.222, 0.4, 0.07, 0.024, 0.008)
      for (const [y, d] of [
        [0.2, -0.17],
        [0.2, 0.17],
        [0.4, -0.17],
        [0.4, 0.17],
      ])
        f.box(0, y, d, 0.34, 0.026, 0.02, 0.004)
    })
    f.board([0, 0, 1], () => {
      for (const s of [-1, 1]) f.box(s * 0.18, 0.24, 0, 0.02, 0.026, 0.32, 0.004)
    })
    f.use('oak', 0xb79b62)
    f.board([1, 0, 0], () => {
      for (let i = 0; i < 12; i++) f.box(0, 0.44, -0.18 + i * 0.0325, 0.38, 0.022, 0.031, 0.008)
    })
  })
}
