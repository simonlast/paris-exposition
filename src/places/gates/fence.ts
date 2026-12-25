import { Form, raised } from '../cours/form.ts'
import { painting } from '../../kit/paintings.ts'
import { both } from './parts.ts'
import { block, setLine } from '../../kit/signs/block.ts'
import { poly, type Pt } from '../../kit/signs/pen.ts'
import { heart, lamps, metro, nailPiece, runs, stretch, type FenceRun, type Point } from './fencePlan.ts'

// The board fence that closed the esplanade along its three streets. Its line
// comes from the official plans. The boards, frames, door bays and posters by
// the Porte Université-Fabert follow A48046S, whose camera was solved, and the
// blank panels follow A47249S. Away from those two views the panels repeat.
const board = 0x949087,
  shade = 0x45423c
const top = 2.36,
  level = 2.14

// One board every 17 cm. The head is cut back for a hand's breadth between
// boards, which leaves the comb seen against the light.
function boards(f: Form, l: number, r: number, nail: (x: number, y: number, z: number) => void) {
  const n = Math.max(1, Math.round((r - l) / 0.17)),
    w = (r - l) / n
  // Sawn boards differ in width by a finger or so, and hang a little out of true.
  const edge = Array.from({ length: n + 1 }, (_, i) =>
    i % n ? l + (i + 0.24 * (f.random() - 0.5)) * w : i ? r : l,
  )
  for (let i = 0; i < n; i++) {
    const a = edge[i],
      b = edge[i + 1],
      lean = 0.014 * (f.random() - 0.5),
      notch = level + 0.03 * (f.random() - 0.5),
      z = 0.012 + 0.006 * f.random(),
      up = top + 0.05 * (f.random() - 0.5),
      gap = 0.02 + 0.008 * f.random(),
      cut = 9 * f.random()
    f.use('wood', board, f.vary(0.13) * (f.random() < 0.06 ? 0.86 : 1))
    const face = (x0: number, x1: number, y0: number, y1: number) => {
      // Upright grain, from another length of timber for each board.
      f.quad(
        [x0, y0, z],
        [x1, y0, z],
        [x1, y1, z],
        [x0, y1, z],
        [y0 + cut, x0, y0 + cut, x1, y1 + cut, x1, y1 + cut, x0],
      )
      f.quad(
        [x1, y0, -0.012],
        [x0, y0, -0.012],
        [x0, y1, -0.012],
        [x1, y1, -0.012],
        [y0 - cut, x1, y0 - cut, x0, y1 - cut, x0, y1 - cut, x1],
      )
    }
    face(a, b, 0.1, notch)
    face(a + gap + lean, b - gap + lean, notch, up)
    f.quad([a, notch, z], [b, notch, z], [b, notch, -0.012], [a, notch, -0.012])
    const p = a + gap + lean,
      q = b - gap + lean
    f.quad([p, up, z], [q, up, z], [q, up, -0.012], [p, up, -0.012])
    f.quad([p, notch, -0.012], [p, notch, z], [p, up, z], [p, up, -0.012])
    f.quad([q, notch, z], [q, notch, -0.012], [q, up, -0.012], [q, up, z])
    // Two rusty nails at each rail.
    for (const y of [0.5, 1.9])
      for (const t of [0.24, 0.76])
        nail(a + (b - a) * (t + 0.1 * (f.random() - 0.5)), y + 0.03 * (f.random() - 0.5), z + 0.002)
    // Dark joint between boards.
    f.use('wood', shade, 0.8)
    f.quad(
      [b - 0.004, 0.2, z + 0.005],
      [b + 0.004, 0.2, z + 0.005],
      [b + 0.004, notch, z + 0.005],
      [b - 0.004, notch, z + 0.005],
    )
    f.quad(
      [b + 0.004, 0.1, -0.016],
      [b - 0.004, 0.1, -0.016],
      [b - 0.004, notch, -0.016],
      [b + 0.004, notch, -0.016],
    )
  }
  f.use('wood', board, 0.96)
  f.box((l + r) / 2, 0, 0.025, r - l, 0.21, 0.05, 0.006)
}
// Rails and posts on the garden side.
function braces(f: Form, l: number, r: number) {
  f.use('wood', board, 0.86)
  for (const y of [0.45, 1.85]) f.box((l + r) / 2, y, -0.045, r - l, 0.1, 0.06)
  const n = Math.max(1, Math.round((r - l) / 2.4))
  for (let i = 0; i <= n; i++) {
    const x = Math.min(r - 0.06, Math.max(l + 0.06, l + ((r - l) * i) / n))
    f.box(x, 0, -0.125, 0.1, 2.2, 0.1, 0.006)
    // Every other post is propped, and the prop is held by a stake.
    if (i % 2 === 0 || i === n) continue
    f.bar([x, 1.6, -0.17], [x, 0.02, -0.95], 0.07)
    f.box(x + 0.065, 0, -0.93, 0.055, 0.3 + 0.08 * f.random(), 0.055, 0.008)
  }
}
// Moulded frame for a bill.
function frame(f: Form, x: number, y0: number, y1: number, w: number, z = 0.02, sheet?: number) {
  f.use('wood', board, 0.9)
  for (const e of both)
    f.box(x + e * (w / 2 + 0.025), y0 - 0.05, z + 0.02, 0.05, y1 - y0 + 0.1, 0.045, 0.01)
  for (const y of [y0 - 0.05, y1]) f.box(x, y, z + 0.02, w + 0.1, 0.05, 0.045, 0.01)
  f.use('wood', shade)
  for (const e of both) f.box(x + e * (w / 2 + 0.056), y0 - 0.05, z + 0.006, 0.012, y1 - y0 + 0.1, 0.016)
  if (sheet === undefined) return
  f.use('plaster', sheet)
  f.box(x, y0, z + 0.004, w, y1 - y0, 0.012)
}
// Recessed bay with a panelled door under a projecting cap.
function bay(f: Form, l: number, r: number) {
  const x = (l + r) / 2,
    w = r - l
  f.use('wood', board, 1.04)
  for (const e of both) f.box(x + e * (w / 2 - 0.045), 0, -0.02, 0.09, 2.2, 0.3, 0.008)
  f.box(x, 2.16, 0.02, w + 0.04, 0.06, 0.42, 0.01)
  f.use('wood', board, 0.92)
  f.box(x, 0.3, -0.12, w - 0.16, 1.88, 0.04)
  f.box(x, 0.3, -0.06, w - 0.16, 0.07, 0.14, 0.01)
  f.use('wood', board, 0.8)
  f.box(x, 0, -0.14, w - 0.16, 0.3, 0.05)
  frame(f, x, 0.55, 1.95, w - 0.42, -0.1)
}

// Two leaves of plank for carts, ledged and braced on the street side, with a
// bar across. From the pair beside the Porte d'Orsay in A45693S.
export function leaves(f: Form, l: number, r: number) {
  const w = (r - l) / 2,
    x = (l + r) / 2,
    h = 2.2
  for (const e of both) {
    const c = x + (e * w) / 2,
      n = Math.round(w / 0.16)
    for (let i = 0; i < n; i++) {
      f.use('plaster', board, f.vary(0.13))
      f.box(c - w / 2 + ((i + 0.5) * w) / n, 0.07, 0, w / n - 0.006, h + 0.05 * f.random(), 0.026)
      // Pales run up past the top rail to uneven heights, with gaps between.
      if (f.random() < 0.62)
        f.box(c - w / 2 + ((i + 0.5) * w) / n, h, 0, w / n - 0.03, 0.14 + 0.16 * f.random(), 0.022)
    }
    f.use('plaster', board, 0.9)
    for (const y of [0.14, 1.02, 1.98]) f.box(c, y, 0.03, w - 0.04, 0.12, 0.036, 0.005)
    for (const [a, b] of [
      [0.26, 1.02],
      [1.14, 1.98],
    ])
      f.bar([x + e * (w - 0.08), a, 0.031], [x + e * 0.1, b, 0.031], 0.034, 0.09)
    f.use('plaster', board, 0.8)
    f.box(x + e * (w - 0.02), 0, -0.02, 0.16, 2.5, 0.16, 0.012)
  }
  // A pale upright covers the joint between the leaves.
  f.use('plaster', board, 1.12)
  f.box(x, 0.02, 0.055, 0.13, 2.2, 0.03, 0.006)
  f.use('plaster', board, 0.72)
  f.box(x, 1.17, 0.075, w * 1.1, 0.075, 0.05, 0.006)
  f.use('metal', 0x2b2a28)
  for (const e of [-0.55, 0, 0.62]) f.box(x + e * w, 1.1, 0.085, 0.045, 0.22, 0.075, 0.004)
}

type Feature = { at: number; width: number; kind: 'frame' | 'bay' | 'wide' | 'leaves' }
// Metres along the run, for the lengths that the photographs show.
const seen: Partial<Record<FenceRun, Feature[]>> = {
  'Fence Fabert middle': [
    { at: 2.45, width: 1.2, kind: 'frame' },
    { at: 5.3, width: 2.9, kind: 'wide' },
    { at: 7.9, width: 1.36, kind: 'bay' },
    { at: 10.05, width: 1.25, kind: 'bay' },
  ],
  // Gaps that plan VII leaves in the line of boards, closed with cart gates.
  'Fence Grand Palais': [{ at: 25.6, width: 2.4, kind: 'leaves' }],
  'Fence Victor-Emmanuel III': [{ at: 89.8, width: 3.6, kind: 'leaves' }],
  // Streets that plan IX closes with a gate set back from the boards, and the
  // way out to the Pont de l'Alma on plan X.
  'Fence Albert first street': [{ at: 6.83, width: 5.3, kind: 'leaves' }],
  'Fence Albert second street': [{ at: 5.33, width: 3.6, kind: 'leaves' }],
  'Fence Alma': [{ at: 30.2, width: 8, kind: 'leaves' }],
  'Fence nº 89': [{ at: 6.7, width: 3.6, kind: 'leaves' }],
}
function features(k: FenceRun, length: number): Feature[] {
  const list = [...(seen[k] ?? [])]
  // Blank framed panels by twos with a door bay after every third pair.
  let i = 0
  const gates = list.filter((q) => q.kind === 'leaves')
  for (let s = seen[k] && !gates.length ? 19 : 3.2; s < length - 4; s += 7.3) {
    if (gates.some((q) => Math.abs(q.at - s) < q.width / 2 + 1.2)) continue
    list.push(
      i % 6 === 5
        ? { at: s, width: 1.4, kind: 'bay' }
        : { at: s, width: i % 2 ? 1.25 : 1.9, kind: 'frame' },
    )
    i++
  }
  return list
}
const along = (k: FenceRun) => {
  const line: readonly Point[] = runs[k]
  let s = 0
  return line.slice(1).map((q, i) => {
    const p = line[i],
      dx = q[0] - p[0],
      dz = q[1] - p[1],
      l = Math.hypot(dx, dz),
      from = s
    s += l
    return { p, l, from, bearing: (Math.atan2(dz, dx) * 180) / Math.PI }
  })
}

type Nail = { p: Point; bearing: number; at: number; x: number; y: number; z: number }
const nailed = new Map<FenceRun, Nail[]>()
export function fence(k: FenceRun) {
  const nails: Nail[] = []
  nailed.set(k, nails)
  const f = new Form(k.length * 31 + 7),
    [ox, oz] = heart(k),
    legs = along(k),
    total = legs.at(-1)!.from + legs.at(-1)!.l
  const list = features(k, total)
  for (const { p, l, from, bearing } of legs)
    f.at(p[0] - ox, 0, p[1] - oz, bearing, () => {
      const here = list
        .map((q) => ({ ...q, at: q.at - from }))
        .filter((q) => q.at - q.width / 2 > 0.15 && q.at + q.width / 2 < l - 0.15)
        .sort((a, b) => a.at - b.at)
      let x = 0
      const close = (r: number) => {
        if (r - x < 0.05) return
        boards(f, x, r, (x, y, z) => nails.push({ p, bearing, at: from + x, x, y, z }))
        braces(f, x, r)
      }
      for (const q of here) {
        if (q.kind === 'bay') {
          close(q.at - q.width / 2)
          bay(f, q.at - q.width / 2, q.at + q.width / 2)
          x = q.at + q.width / 2
        } else if (q.kind === 'leaves') {
          close(q.at - q.width / 2)
          leaves(f, q.at - q.width / 2, q.at + q.width / 2)
          x = q.at + q.width / 2
        } else
          frame(
            f,
            q.at,
            q.kind === 'wide' ? 0.62 : 0.5,
            1.95,
            q.width,
            0.02,
            q.kind === 'wide' ? 0xd7d5cc : undefined,
          )
      }
      close(l)
      // Corner post.
      f.use('wood', board, 0.95)
      f.box(0, 0, 0, 0.12, 2.3, 0.12, 0.01)
    })
  return f
}
// The nails of one length of a run, in the frame of the run. They are apart from
// the boards because nobody can see them from more than a few metres away.
export function fenceNails(k: FenceRun, piece: number) {
  if (!nailed.has(k)) fence(k)
  const f = new Form(5),
    [ox, oz] = heart(k),
    d = 0.005
  f.use('metal', 0x3a2d25)
  for (const { p, bearing, at, x, y, z } of nailed.get(k)!)
    if (Math.floor(at / nailPiece) === piece)
      f.at(p[0] - ox, 0, p[1] - oz, bearing, () =>
        f.quad([x - d, y - d, z], [x + d, y - d, z], [x + d, y + d, z], [x - d, y + d, z]),
      )
  return f
}
// One stretch of boards for the far banks, and its nails.
const stretchNails: [number, number, number][] = []
export function fenceStretch() {
  const f = new Form(61)
  stretchNails.length = 0
  boards(f, 0, stretch, (...at) => stretchNails.push(at))
  braces(f, 0, stretch)
  for (const [x, w] of [
    [3.4, 1.9],
    [10.2, 1.25],
    [18.6, 1.9],
  ])
    frame(f, x, 0.5, 1.95, w)
  return f
}
export function stretchNailing() {
  if (!stretchNails.length) fenceStretch()
  const f = new Form(62),
    d = 0.005
  f.use('metal', 0x3a2d25)
  for (const [x, y, z] of stretchNails)
    f.quad([x - d, y - d, z], [x + d, y - d, z], [x + d, y + d, z], [x - d, y + d, z])
  return f
}
// Bills pasted in the frames, copied from A48046S. Run in the frame of the run.
export function bills() {
  const [ox, oz] = heart('Fence Fabert middle'),
    p = runs['Fence Fabert middle'][0]
  const sheet = (
    name: string,
    s: number,
    y0: number,
    y1: number,
    w: number,
    out: number,
    tone: number,
  ) =>
    painting(
      name,
      [
        [-w / 2, y0],
        [w / 2, y0],
        [w / 2, y1],
        [-w / 2, y1],
      ],
      s,
      0,
      out,
      { tone },
    )
  return {
    x: p[0] - ox,
    z: p[1] - oz,
    hang: () => {
      sheet('affiche-nicolas', 2.45, 0.5, 1.95, 1.2, 0.035, 0xb9bac0)
      sheet('affiche-bouteilles', 5.3, 0.62, 1.95, 2.9, 0.05, 0xc6c4ba)
      sheet('affiche-nicolas', 7.9, 0.55, 1.95, 0.94, -0.09, 0xb9bac0)
      sheet('affiche-heidsieck', 10.05, 0.55, 1.95, 0.83, -0.09, 0x9a97a4)
    },
  }
}

// Cast iron gas lamp of the Paris streets, after the two nearest cameras in
// A47114 and the two on the rue Fabert in A48046S. The heights are solved.
export function streetLamp(f: Form, x: number, z: number, h = 3.36) {
  // Grey paint gone dull in the weather (A48046S).
  const iron = 0x43474a
  f.at(x, 0, z, 0, () => {
    f.use('metal', iron)
    f.lathe(
      0,
      0,
      [
        [0, 0.24],
        [0.03, 0.245],
        [0.045, 0.225],
        [0.06, 0.215],
        [0.075, 0.19],
        [0.13, 0.18],
        [0.62, 0.125],
        [0.84, 0.115],
        [0.86, 0.15],
        [0.91, 0.155],
        [0.94, 0.12],
        [1.1, 0.085],
        [1.13, 0.105],
        [1.17, 0.1],
        [1.2, 0.058],
        [1.75, 0.05],
        [h - 0.98, 0.036],
        [h - 0.95, 0.06],
        [h - 0.91, 0.062],
        [h - 0.88, 0.035],
        [h - 0.8, 0.03],
      ],
      16,
    )
    // Leaves cast on the foot and on its neck. Each lies on the turned face,
    // broad below and pointed above, with a raised rib.
    const leaf = (turn: number, y0: number, y1: number, r0: number, r1: number, wide: number) => {
      const at = (t: number, u: number): [number, number, number] => {
        const half = wide * Math.sqrt(1 - t ** 2.6) * (0.82 + 0.18 * Math.sin(3.1 * t + 0.4))
        const r =
          r0 + (r1 - r0) * t + 0.011 * (1 - u * u) + 0.006 * Math.max(0, 1 - Math.abs(u) * 5) - 0.002
        const a = turn + (u * half) / (r0 + (r1 - r0) * t)
        return [r * Math.sin(a), y0 + (y1 - y0) * t, r * Math.cos(a)]
      }
      const across = [-1, -0.6, -0.2, 0, 0.2, 0.6, 1]
      for (let i = 0; i < 7; i++)
        for (let k = 0; k < 6; k++)
          f.quad(
            at(i / 7, across[k]),
            at(i / 7, across[k + 1]),
            at((i + 1) / 7, across[k + 1]),
            at((i + 1) / 7, across[k]),
          )
    }
    for (let i = 0; i < 8; i++) {
      leaf((i * Math.PI) / 4, 0.13, 0.6, 0.18, 0.128, 0.058)
      leaf(((i + 0.5) * Math.PI) / 4, 0.94, 1.1, 0.12, 0.085, 0.04)
    }
    // Four curved arms carry a tapering glass lantern.
    const y0 = h - 0.74,
      y1 = h - 0.24
    for (let i = 0; i < 4; i++)
      f.at(0, 0, 0, i * 90 + 45, () => {
        f.tube(
          [
            [0, h - 0.92, 0.035],
            [0, h - 0.86, 0.12],
            [0, y0, 0.135],
          ],
          0.011,
          5,
        )
        f.bar([0, y0, 0.135], [0, y1, 0.215], 0.016)
      })
    for (let i = 0; i < 4; i++)
      f.at(0, 0, 0, i * 90, () => {
        const a = 0.0955,
          b = 0.152
        f.use('metal', iron)
        f.bar([-a, y0, a], [a, y0, a], 0.018)
        f.bar([-b, y1, b], [b, y1, b], 0.022)
        f.use('pane', 0xd7d9cf)
        f.quad([-a, y0, a], [a, y0, a], [b, y1, b], [-b, y1, b])
        // Hipped hood with a little crown of cresting.
        f.use('metal', iron)
        const o = 0.2,
          c = 0.07,
          y2 = h - 0.13
        f.quad([-o, y1, o], [o, y1, o], [c, y2, c], [-c, y2, c])
        f.quad([o, y1, o], [-o, y1, o], [-b, y1, b], [b, y1, b])
        for (const x of [-0.17, -0.057, 0.057, 0.17]) f.box(x, y1, 0.195, 0.06, 0.035, 0.014, 0.004)
        for (const x of [-0.05, 0, 0.05]) f.bar([x, h - 0.08, 0.055], [x * 1.4, h, 0.075], 0.022, 0.01)
      })
    f.use('metal', iron)
    f.lathe(
      0,
      0,
      [
        [h - 0.14, 0.075],
        [h - 0.08, 0.06],
        [h - 0.05, 0.05],
        [h - 0.05, 0],
      ],
      10,
    )
    f.use('plaster', 0xe9e2cc)
    f.box(0, y0 + 0.02, 0, 0.018, 0.2, 0.018)
    f.box(0, y0 + 0.2, 0, 0.05, 0.09, 0.05, 0.02)
  })
}

// Entrance of the Métro Invalides beside the Porte Université-Constantine.
// Lamps on the rue de Constantine are 4.2 m high. Only at that size do both of
// A47114 stand on a kerb, which the photograph from the air fixes.
export const tall = 1.25
// Railing, sign and lamps are placed by the solved camera of A47114.
export function metroEntrance() {
  const f = new Form(83),
    dark = 0x2a2d2b,
    blue = 0x2c4a63,
    pale = 0xdcdccf
  const X = (x: number) => x - metro.x,
    Z = (z: number) => z - metro.z
  // Railing along the head and one side of the stair, seen from the street.
  const rail = (a: Point, b: Point) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.round(l / 0.125)
    f.at(X(a[0]), 0, Z(a[1]), (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, () => {
      f.use('stone', 0xa9a598)
      f.box(l / 2, 0, 0, l + 0.16, 0.2, 0.24, 0.02)
      f.use('metal', dark)
      for (const y of [0.3, 0.92, 1.05]) f.box(l / 2, y, 0, l, 0.03, 0.03)
      for (let i = 0; i <= n; i++)
        f.box((l * i) / n, 0.2, 0, i % 8 ? 0.016 : 0.045, i % 8 ? 0.86 : 0.93, i % 8 ? 0.016 : 0.045)
      for (let i = 0; i < n; i++) {
        const c = (l * (i + 0.5)) / n
        f.bar([c - 0.05, 0.93, 0], [c, 1.05, 0], 0.012)
        f.bar([c + 0.05, 0.93, 0], [c, 1.05, 0], 0.012)
      }
    })
  }
  const n = 299.15,
    s = 303.6,
    e = 105.9,
    w = 101.6
  rail([e, s], [e, n])
  rail([w, n], [e, n])
  rail([w, s], [e, s])
  // Steps go down towards the fair, away from the street.
  f.use('stone', 0x8d897d)
  for (let i = 0; i < 4; i++)
    f.box(X(w + 0.15 + i * 0.3), 0.012 - 0.001 * i, Z((n + s) / 2), 0.29, 0.012, s - n - 0.3)
  f.use('stone', 0x1d1c1a)
  f.box(X((w + e) / 2 + 0.55), 0.004, Z((n + s) / 2), e - w - 1.3, 0.012, s - n - 0.24)
  // Long enamel plate on the railing.
  f.at(X(e + 0.03), 0, Z((n + s) / 2 + 0.3), -90, () => {
    f.use('tile', blue, 0.42)
    f.box(0.47, 0.36, 0, 3.5, 0.56, 0.03, 0.006)
    f.use('plaster', pale)
    lettered(
      f,
      [
        [-0.88, -0.4],
        [-0.16, 0.21],
        [0.34, 0.75],
        [0.89, 1.27],
        [1.51, 1.87],
      ],
      0.43,
      0.41,
      0.115,
      0.016,
    )
  })
  // Mast with a lit globe and the red letter board.
  f.at(X(104.95), 0, Z(303.85), -90, () => {
    f.use('metal', dark)
    f.lathe(
      0,
      0,
      [
        [0, 0.12],
        [0.35, 0.1],
        [0.42, 0.07],
        [1.2, 0.055],
        [1.26, 0.075],
        [1.32, 0.045],
        [3.45, 0.034],
        [3.5, 0.08],
        [3.55, 0.08],
      ],
      14,
    )
    f.use('plaster', 0xe7e6da)
    f.lathe(
      0,
      0,
      Array.from({ length: 11 }, (_, i) => {
        const a = (i / 10) * Math.PI
        return [3.74 - 0.19 * Math.cos(a), 0.19 * Math.sin(a) + 0.0001]
      }),
      18,
    )
    f.use('metal', dark)
    f.lathe(
      0,
      0,
      [
        [3.9, 0.09],
        [3.97, 0.07],
        [4.05, 0.02],
        [4.08, 0],
      ],
      10,
    )
    f.use('tile', 0x7a2f22)
    f.box(0.02, 2.88, 0, 1.2, 0.34, 0.06, 0.02)
    f.use('plaster', 0xe6dcc3)
    for (const [turn, x] of [
      [0, 0.02],
      [180, -0.02],
    ])
      f.at(x, 0, 0, turn, () =>
        lettered(
          f,
          [
            [-0.49, -0.345],
            [-0.29, -0.15],
            [-0.11, 0.03],
            [0.075, 0.2],
            [0.245, 0.415],
          ],
          2.935,
          0.225,
          0.036,
          0.031,
        ),
      )
  })
  // Boards on the street lamps point to the station. On the lamp by the stair
  // they fold round the post. The other shows only the dark back of one.
  const board = (x: number, z: number) =>
    f.at(x, 0, z, 0, () => {
      f.use('tile', 0x2b2822)
      f.box(0, 2.13, -0.004, 0.72, 0.37, 0.014, 0.003)
      f.use('tile', 0x22303a)
      f.box(0, 2.132, 0.006, 0.716, 0.366, 0.008, 0.003)
      f.use('plaster', pale)
      // METRO with its accent.
      lettered(
        f,
        [
          [-0.31, -0.165],
          [-0.135, -0.035],
          [-0.03, 0.075],
          [0.095, 0.2],
          [0.215, 0.33],
        ],
        2.315,
        0.133,
        0.029,
        0.011,
      )
      raised(
        f,
        [
          poly([-0.09, 2.457], [-0.065, 2.457], [-0.05, 2.482], [-0.08, 2.482]),
          // The last S is a plain leaning stroke.
          ...setLine('INVALIDE', -0.31, 0.175, 2.178, 0.083, { s: 0.0165 }, 0.28),
          poly([0.19, 2.178], [0.208, 2.178], [0.25, 2.261], [0.232, 2.261]),
        ],
        0.011,
        0.015,
      )
      f.box(0.3, 2.205, 0.013, 0.075, 0.016, 0.004)
    })
  for (const [i, [x, z]] of lamps.entries()) {
    if (x < 0) continue
    f.at(X(x), 0, Z(z), 0, () => streetLamp(f, 0, 0), 0, tall)
    f.at(
      X(x),
      0,
      Z(z),
      -90,
      () => {
        if (!i) return f.at(0, 0, 0, 180, () => board(0.44, 0.08))
        for (const t of [0, 180])
          f.at(0, 0, 0, t, () => {
            board(0.07, 0.16)
            f.use('tile', 0x22303a, 0.8)
            f.quad([-0.43, 2.13, -0.16], [-0.29, 2.13, 0.16], [-0.29, 2.5, 0.16], [-0.43, 2.5, -0.16])
          })
      },
      0,
      tall,
    )
  }
  return f
}
// The word on the boards of the station, edge by edge from A47114.
function lettered(f: Form, edges: Pt[], y: number, h: number, stroke: number, z: number) {
  raised(
    f,
    edges.flatMap(([l, r], i) => block('METRO'[i], l, r, y, h, { s: stroke })),
    z,
    z + 0.004,
  )
}
// The two lamps on the rue Fabert, about the middle of the esplanade side.
export function fabertLamps() {
  const f = new Form(84)
  for (const [x, z] of lamps) if (x < 0) streetLamp(f, x + 126, z - 300, 3.36)
  // Two mouths of the sewer under the kerb, from the solved camera of A48046S.
  f.use('metal', 0x0b0b0b)
  for (const z of [311.08, 295.72]) {
    const edge = Array.from({ length: 17 }, (_, i): [number, number] => {
      const a = (i * Math.PI) / 16
      return [z - 300 + 0.575 * Math.cos(a), 0.034 + 0.072 * Math.sin(a) ** 0.6]
    })
    for (let i = 0; i < 16; i++) {
      const [[p, y], [q, w]] = [edge[i], edge[i + 1]]
      // On the face of the stone, and the worn hollow in the gutter before it.
      f.tri([-0.712, 0.034, z - 300], [-0.712, y, p], [-0.712, w, q])
      f.tri(
        [-0.7, 0.036, z - 300],
        [-0.7 - 2.2 * (w - 0.034), 0.036, q],
        [-0.7 - 2.2 * (y - 0.034), 0.036, p],
      )
    }
  }
  return f
}
