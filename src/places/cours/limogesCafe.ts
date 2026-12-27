import type { Form, XYZ } from './form.ts'
import { limoges } from './limogesPlan.ts'

// The café in the middle row of trees, south of the garden of Limoges. Plan VI draws a stall of
// this size there. A47895S and A47896S, from one spot, show its garden front and its east end, and
// put it 3 m further east: its boards share one height, so every block on them falls on the
// ground plan. The names on the blue boards cannot be read and are left out. The west end and the
// avenue side are plain, after the walls in view.
const { from, to, north, south, top } = limoges.cafe
const board = 0x5b7076,
  rail = 0xb9bdb8,
  white = 0xdcd8cd,
  orange = 0x9a5a3c,
  dark = 0x2b2723
const high = 0.4
const soffit = top - high - 0.04
const over = 0.28
// Along the garden front, going west: the end of the house, and the last pier of the open counter.
const house = -0.15,
  pier = -6.7
const deep = 1.7

export function limogesCafe(f: Form) {
  walls(f)
  counter(f)
  boards(f)
  door(f)
  windows(f)
  for (const [u, v, lean] of [
    [-3.4, 10.1, 0.08],
    [-5.5, 10.6, -0.06],
  ])
    parasol(f, u, v, lean)
  fence(f)
}

function walls(f: Form) {
  const [n, s] = [north + over, south - over]
  const [e, w] = [to - over, from + over]
  f.use('stone', 0x6b655b)
  f.box((e + w) / 2, 0, (n + s) / 2, e - w + 0.04, 0.12, s - n + 0.04, 0.01)
  f.use('limewash', white, 0.96)
  f.box((e + house) / 2, 0.1, (n + s) / 2, e - house, soffit - 0.1, s - n, 0.006)
  // Behind the counter, the west end and the pier at the end of the front.
  f.box((house + w) / 2, 0.1, (n + deep + s) / 2, house - w, soffit - 0.1, s - n - deep, 0.006)
  f.box((w + pier) / 2, 0.1, n + deep / 2, pier - w, soffit - 0.1, deep, 0.006)
  f.use('zinc', 0x74756f)
  f.box((from + to) / 2, soffit, (north + south) / 2, to - from - 0.06, 0.06, south - north - 0.06)
  f.box((from + to) / 2, top - 0.14, (north + south) / 2, to - from - 0.06, 0.04, south - north - 0.06)
  // A dark skirting.
  f.use('wood', 0x3f3a34)
  for (const [a, b] of [
    [house, e],
    [w, pier],
  ])
    f.box((a + b) / 2, 0.02, n - 0.008, b - a, 0.24, 0.03, 0.004)
  f.box(e + 0.008, 0.02, (n + s) / 2, 0.03, 0.24, s - n, 0.004)
}

// Blue boards all round between square blocks, a pale rail on top and a scalloped edge below.
function boards(f: Form) {
  const run = (long: number, blocks: number[], sign?: [number, number]) => {
    f.use('wood', board, f.vary(0.05))
    f.box(0, top - high, -0.03, long, high, 0.05, 0.004)
    f.use('wood', rail)
    f.box(0, top - 0.005, -0.015, long + 0.04, 0.045, 0.1, 0.006)
    f.use('wood', 0x43555b)
    f.box(0, top - high - 0.02, -0.015, long, 0.05, 0.07, 0.004)
    f.use('wood', 0x4d5f64)
    const n = Math.round(long / 0.115)
    for (let i = 0; i < n; i++) {
      const x = -long / 2 + ((i + 0.5) * long) / n
      const tongue = [[x + 0.054, top - high]]
      for (let k = 0; k <= 8; k++) {
        const a = (k / 8) * Math.PI
        tongue.push([x + 0.054 * Math.cos(a), top - high - 0.09 - 0.05 * Math.sin(a)])
      }
      tongue.push([x - 0.054, top - high])
      f.slab(tongue.reverse(), -0.035, 0.018, [], true)
    }
    for (const x of blocks) {
      f.use('wood', 0x6f848a, f.vary(0.05))
      f.box(x, top - high - 0.03, 0.005, 0.36, high + 0.13, 0.06, 0.01)
      f.use('wood', 0x82959a)
      f.box(x, top - high + 0.09, 0.034, 0.17, 0.17, 0.016, 0.006)
    }
    if (!sign) return
    // The raised sign over the house, in three steps with rounded shoulders.
    const [a, b] = sign
    const c = (a + b) / 2,
      h = (b - a) / 2
    // Down from the middle: a round head, a hollow, and a shoulder that runs out on the boards.
    const half = Array.from({ length: 25 }, (_, i): number[] => {
      const t = i / 24
      const head = 0.18 * (1 + Math.cos(Math.min(1, t / 0.42) * Math.PI))
      const shoulder = 0.28 * Math.sqrt(1 - Math.max(0, 2 * t - 1) ** 2)
      return [t * h, top + 0.03 + head + shoulder]
    }).reverse()
    half.unshift([h, top - high])
    const outline = [...half, ...half.map(([x, y]) => [-x, y]).reverse()].map(([x, y]) => [c + x, y])
    f.use('wood', 0x566a70)
    f.slab(outline, 0.004, 0.03, [], true)
    f.use('wood', 0x8b9a9c)
    for (const s of [1, -1])
      f.tube(
        half.slice(1).map(([x, y]): XYZ => [c + s * x, y, 0.03]),
        0.014,
        6,
      )
  }
  const [mu, mv] = [(from + to) / 2, (north + south) / 2]
  const [long, wide] = [to - from, south - north]
  // Seen from outside the garden front, local x runs west.
  const west = (u: number) => mu - u
  const posts = [-2.95, -5.4, -7.77]
  f.at(mu, 0, north, 180, () => run(long, posts.map(west), [west(to), west(-0.9)]))
  f.at(mu, 0, south, 0, () =>
    run(
      long,
      [to - 0.2, ...posts].map((u) => u - mu),
    ),
  )
  f.at(to, 0, mv, 270, () => run(wide, []))
  f.at(from, 0, mv, 90, () => run(wide, []))
}

// Dark inside: a counter, and a shelf of bottles before a pale wall.
function counter(f: Form) {
  const n = north + over
  const back = n + deep
  f.use('wood', 0x5d4a38)
  f.box((house + pier) / 2, 0.1, n + 0.3, house - pier, 0.92, 0.5, 0.01)
  f.use('wood', 0x8a7458)
  f.box((house + pier) / 2, 1.02, n + 0.28, house - pier - 0.01, 0.04, 0.62, 0.01)
  // Slim posts carry the boards.
  f.use('wood', 0x4a3b30)
  for (const u of [-1.8, -3.45, -5.1]) f.box(u, 0.1, n + 0.05, 0.1, soffit - 0.1, 0.1, 0.008)
  for (const y of [1.5, 1.98]) {
    f.use('wood', 0x7b654c)
    f.box((house + pier) / 2, y, back - 0.13, house - pier - 0.3, 0.03, 0.24, 0.004)
    for (let u = pier + 0.3; u < house - 0.3; u += 0.115 + 0.09 * f.random()) {
      if (f.random() < 0.18) continue
      f.use('glaze', [0x2c3a2a, 0x3a2c1e, 0x27312c, 0x5c4a2a][Math.floor(4 * f.random())], f.vary(0.1))
      const h = 0.29 + 0.05 * f.random()
      f.lathe(
        u,
        back - 0.14 + 0.06 * (f.random() - 0.5),
        [
          [y + 0.03, 0.037],
          [y + 0.03 + 0.6 * h, 0.037],
          [y + 0.03 + 0.74 * h, 0.016],
          [y + 0.03 + h, 0.014],
          [y + 0.03 + h, 0],
        ],
        10,
      )
    }
  }
}

// On the east end: a round-headed door in an orange frame, glazed above, and a basket of leaves.
const middle = (north + south) / 2
function door(f: Form) {
  f.at(to - over, 0, middle, 270, () => {
    const [half, spring, rise] = [0.5, 1.72, 0.5]
    const arch = (r: number, y0: number): number[][] => {
      const p: number[][] = [[half + r, y0]]
      for (let i = 0; i <= 18; i++) {
        const a = (i / 18) * Math.PI
        p.push([(half + r) * Math.cos(a), spring + (rise + r) * Math.sin(a)])
      }
      p.push([-half - r, y0])
      return p
    }
    f.use('wood', orange, f.vary(0.04))
    f.slab(arch(0.09, 0.12), 0, 0.045, [arch(0, 0.121).reverse()], true)
    f.use('glass', 0x6d7472)
    f.slab(arch(-0.02, 1.0), 0.004, 0.006, [], true)
    f.use('wood', orange, f.vary(0.04))
    for (const x of [-0.27, 0.27, 0]) f.box(x, 1.0, 0.02, x ? 0.1 : 0.035, x ? 1.08 : 0.72, 0.025, 0.004)
    f.box(0, 1.7, 0.02, 2 * half, 0.05, 0.03, 0.004)
    f.use('wood', 0x4b5250)
    f.box(0, 0.13, 0.014, 2 * half, 0.87, 0.03, 0.004)
    f.use('wood', 0x565e5b)
    for (const x of [-0.25, 0.25]) f.box(x, 0.24, 0.03, 0.36, 0.62, 0.012, 0.004)
  })
  // The pot on its bracket.
  f.at(to - over, 0, north + 0.8, 270, () => {
    f.use('metal', 0x3a3834)
    f.tube(
      [
        [0, 0.86, 0.012],
        [0, 0.95, 0.05],
        [0, 1.0, 0.13],
        [0, 1.01, 0.23],
      ],
      0.008,
      6,
    )
    f.box(0, 1.005, 0.13, 0.14, 0.014, 0.24, 0.003)
    f.use('stucco', 0x4a4038)
    f.lathe(
      0,
      0.15,
      [
        [1.02, 0],
        [1.02, 0.08],
        [1.24, 0.12],
        [1.25, 0.1],
        [1.22, 0],
      ],
      16,
    )
  })
}
export const cafePot = { u: to - over + 0.15, v: north + 0.8, y: 1.22 }

// Two windows of the house on the garden front, white sashes between orange posts.
function windows(f: Form) {
  const n = north + over
  f.at(0, 0, n, 180, () => {
    const [head, sill] = [soffit - 0.02, 0.98]
    f.use('wood', orange, f.vary(0.04))
    for (const u of [1.78, 1.06, 0.4]) f.box(-u, 0.12, 0.012, 0.12, head - 0.12, 0.05, 0.005)
    f.box(-1.09, sill - 0.08, 0.02, 1.5, 0.08, 0.09, 0.006)
    for (const u of [1.42, 0.73]) {
      const wide = 0.56
      f.use('glass', 0x39403f)
      f.box(-u, sill, 0.002, wide, head - sill, 0.012)
      f.use('wood', 0xcfcdc2)
      for (const s of [-1, 1])
        f.box(-u + s * (wide / 2 - 0.03), sill, 0.014, 0.05, head - sill, 0.03, 0.004)
      for (let k = 0; k <= 4; k++)
        f.box(-u, sill + ((head - sill - 0.04) * k) / 4, 0.014, wide, 0.035, 0.028, 0.004)
    }
    f.use('wood', dark)
    f.box(-1.09, 0.26, 0.004, 1.42, sill - 0.34, 0.02, 0.004)
  })
}

// Small parasols in rings of cream and rust, about head high.
function parasol(f: Form, u: number, v: number, lean: number) {
  f.at(
    u,
    0,
    v,
    40,
    () => {
      f.use('wood', 0x8c7654)
      f.tube(
        [
          [0, 0, 0],
          [0, 2.16, 0],
        ],
        0.017,
        8,
      )
      const at = (e: number, t: number): XYZ => [
        0.7 * t * Math.sin(e),
        1.69 + 0.4 * (1 - t ** 1.6) - 0.012 * t * Math.abs(Math.sin(4 * e)),
        0.7 * t * Math.cos(e),
      ]
      const rings = 9
      for (let k = 0; k < rings; k++) {
        f.use('leaf', k % 2 ? 0x9b7a66 : 0xe4dcc8)
        for (let i = 0; i < 32; i++) {
          const [a, b] = [(i / 32) * 2 * Math.PI, ((i + 1) / 32) * 2 * Math.PI]
          const [t0, t1] = [Math.max(0.002, k / rings), (k + 1) / rings]
          f.quad(at(a, t1), at(b, t1), at(b, t0), at(a, t0))
          if (k === rings - 1) {
            const drop = (e: number): XYZ => {
              const p = at(e, 1)
              return [1.01 * p[0], p[1] - 0.09, 1.01 * p[2]]
            }
            f.quad(drop(a), drop(b), at(b, 1), at(a, 1))
          }
        }
      }
    },
    lean,
  )
}

// A low fence of crossed laths before the counter.
function fence(f: Form) {
  const { from: a, to: b, v } = limoges.laths
  const h = 0.52
  f.use('wood', 0x7a6752)
  const step = 0.3
  for (let u = a; u < b - 0.05; u += step)
    for (const [p, q, d] of [
      [u, u + step, 0.008],
      [u + step, u, -0.008],
    ]) {
      f.use('wood', 0x7f6c57, f.vary(0.12))
      f.bar([p, 0.04, v + d], [q, h, v + d], 0.022, 0.01)
    }
  for (const y of [0.05, h]) f.box((a + b) / 2, y, v, b - a, 0.03, 0.03, 0.004)
}
