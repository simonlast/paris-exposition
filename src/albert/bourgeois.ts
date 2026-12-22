import { Form, type XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { bay, box, heights, porch, roof, wall } from './bourgeoisPlan.ts'
import { high, main, roofs, side, timber } from './bourgeoisRoof.ts'
import { porchStep, villageBench, villageFountain, windowTrough } from './fontaine.ts'
import { gap, type Gap } from './mairieSkin.ts'
import { deck, facing, straight } from './tousShell.ts'

// The bourgeois house of the French village, built beside the inn: a bay of three windows over a
// dado of blue tiles, a tall timbered gable with an egg-shaped window, and flat brown tiles.
// From A45441, A45436X, A45619S, A45620S and notice 00159196.
export const render = 0xa69a88
const band = 0x776c5f
export const blue = [0x79859b, 0x75819a, 0x7d899f, 0x737f97, 0x7f8a9f, 0x778399]
const square = [0x94a5c4, 0x8a9cbd, 0x9dadc9]
export const wood = 0x6a4e36
const inner = 0xb9b09c
const { dado, sill, transom, head, beam } = heights

export function bourgeois() {
  const f = new Form(1204)
  ground(f)
  bands(f)
  upper(f)
  gable(f)
  behind(f)
  roofs(f)
  villageFountain(f)
  villageBench(f)
  porchStep(f)
  windowTrough(f)
  return f
}
const east: P = [wall.east, wall.front]
const west: P = [wall.west, wall.front]
type Light = { x: P; y: P; lights: number; leaded?: boolean }
const lightsOf: readonly { a: P; b: P; windows: readonly Light[] }[] = [
  { a: east, b: bay[0], windows: [{ x: [0.72, 1.11], y: [1.68, head], lights: 1 }] },
  { a: bay[0], b: bay[1], windows: [{ x: [0.26, 1.62], y: [sill, head], lights: 2, leaded: true }] },
  { a: bay[1], b: bay[2], windows: [{ x: [0.36, 2.14], y: [sill, head], lights: 3, leaded: true }] },
  { a: bay[2], b: bay[3], windows: [{ x: [0.22, 1.58], y: [sill, head], lights: 2, leaded: true }] },
  { a: bay[3], b: west, windows: [{ x: [3.05, 3.54], y: [1.73, head + 0.04], lights: 1 }] },
]
const doorway: P = [bay[3][0] - porch.from, bay[3][0] - porch.to]

function ground(f: Form) {
  lightsOf.forEach(({ a, b, windows }, i) => {
    const gaps: Gap[] = windows.map((w) => gap(w.x[0], w.x[1], w.y[0], w.y[1]))
    if (i === 4) gaps.push(gap(doorway[0], doorway[1], heights.floor, head + 0.04))
    straight(f, a, b, {
      low: -0.1,
      high: heights.band,
      gaps,
      thick: wall.thick,
      colour: render,
      lining: inner,
      trim: [i ? 0.05 : 0.2, i < 4 ? 0.05 : 0.2],
    })
    facing(f, a, b, (long) => {
      tiling(f, long, gaps, i)
      for (const w of windows) window(f, w)
    })
  })
}
// The dado of square blue tiles, set thread by thread round every opening, with white joints and
// a pale bead on each corner.
const size = 0.15
function tiling(f: Form, long: number, gaps: readonly Gap[], side: number) {
  const free = (x: number, X: number, y: number, Y: number): P[] => {
    // Cut a tile at the edge of an opening.
    let parts: P[] = [[x, X]]
    for (const g of gaps) {
      if (Y < g.foot(0) + 1e-3 || y > g.head(0)) continue
      parts = parts.flatMap(([a, b]): P[] => {
        const out: P[] = []
        if (a < g.from) out.push([a, Math.min(b, g.from)])
        if (b > g.to) out.push([Math.max(a, g.to), b])
        return out
      })
    }
    return parts.filter(([a, b]) => b - a > 0.012)
  }
  const rows = Math.round(dado / size)
  const n = Math.ceil(long / size)
  const low = gaps.length && side !== 4 ? gaps[0].foot(0) : 9
  for (let j = 0; j < rows; j++) {
    const y = j * (dado / rows),
      Y = y + dado / rows
    // The row that meets a sill is cut to it.
    for (const [p, q] of y < low && Y > low ? [[y, low] as P, [low, Y] as P] : [[y, Y] as P]) {
      for (const [a, b] of free(0, long, p + 0.002, q)) {
        f.use('stucco', 0xa8a69e)
        f.quad([a, p, 0.006], [b, p, 0.006], [b, q, 0.006], [a, q, 0.006])
      }
      for (let i = 0; i < n; i++)
        for (const [a, b] of free(i * size, Math.min(long, (i + 1) * size), p + 0.002, q)) {
          f.use('glaze', blue[Math.floor(f.random() * blue.length)], f.vary(0.035))
          const [k, z] = [0.0016, 0.011 + 0.0016 * f.random()]
          f.quad([a + k, p + k, z], [b - k, p + k, z], [b - k, q - k, z], [a + k, q - k, z])
        }
    }
  }
  f.use('stucco', 0xa8a69e)
  for (const [a, b] of free(0, long, dado - 0.01, dado))
    f.box((a + b) / 2, dado - 0.006, 0, b - a, 0.012, 0.026)
  f.use('glaze', 0xc9cbca)
  if (side > 0 && side < 4) for (const x of [0, long]) f.box(x, 0, 0, 0.02, dado, 0.03, 0.006)
}
// Brown oak windows: an upper row of leaded lights over plain casements.
function window(f: Form, { x: [l, r], y: [y0, y1], lights, leaded }: Light, z = -0.13) {
  const w = 0.055
  f.use('oak', wood)
  f.board([1, 0, 0], () => {
    f.box((l + r) / 2, y0, z, r - l, w + 0.015, 0.075, 0.006)
    f.box((l + r) / 2, y1 - w, z, r - l, w, 0.075, 0.006)
    if (leaded) f.box((l + r) / 2, transom[0], z + 0.01, r - l, transom[1] - transom[0], 0.095, 0.01)
  })
  f.board([0, 1, 0], () => {
    for (let i = 0; i <= lights; i++) {
      const edge = i === 0 || i === lights
      const x = l + ((r - l) * i) / lights + (i === 0 ? w / 2 : i === lights ? -w / 2 : 0)
      f.box(x, y0, z, edge ? w : 0.095, y1 - y0, 0.08, 0.008)
    }
  })
  for (let i = 0; i < lights; i++) {
    const a = l + ((r - l) * i) / lights + (i ? 0.047 : w),
      b = l + ((r - l) * (i + 1)) / lights - (i < lights - 1 ? 0.047 : w)
    if (leaded) {
      casement(f, a, b, y0 + w + 0.015, transom[0], z)
      lead(f, a, b, transom[1], y1 - w, z)
    } else casement(f, a, b, y0 + w + 0.015, y1 - w, z, 1)
  }
  // A sill of the same render, a little proud and worn.
  f.use('stucco', leaded ? 0x9f978a : render)
  f.box((l + r) / 2, y0 - 0.05, -0.03, r - l + 0.06, 0.055, 0.13, 0.012)
}
export function casement(f: Form, l: number, r: number, y0: number, y1: number, z: number, bars = 0) {
  const w = 0.032
  f.use('oak', wood, 1.08)
  f.board([1, 0, 0], () => {
    for (const y of [y0, y1 - w]) f.box((l + r) / 2, y, z, r - l, w, 0.045, 0.005)
    for (let i = 1; i <= bars; i++)
      f.box((l + r) / 2, y0 + ((y1 - y0) * i) / (bars + 1) - 0.01, z, r - l, 0.02, 0.03, 0.004)
  })
  f.board([0, 1, 0], () => {
    for (const x of [l + w / 2, r - w / 2]) f.box(x, y0, z, w, y1 - y0, 0.045, 0.005)
  })
  f.use('pane', 0x7d898c)
  f.quad([l + w, y0 + w, z], [r - w, y0 + w, z], [r - w, y1 - w, z], [l + w, y1 - w, z])
}
// One leaded light: a cross of thin bars, and round its middle a diamond of four fluted strips.
function lead(f: Form, l: number, r: number, y0: number, y1: number, z: number) {
  const [x, y] = [(l + r) / 2, (y0 + y1) / 2]
  const [w, h] = [(r - l) / 2, (y1 - y0) / 2]
  f.use('pane', 0x7d898c)
  f.quad([l, y0, z], [r, y0, z], [r, y1, z], [l, y1, z])
  f.use('oak', wood, 0.9)
  f.board([1, 0, 0], () => f.box(x, y - 0.009, z, r - l, 0.018, 0.026, 0.004))
  f.board([0, 1, 0], () => f.box(x, y0, z, 0.018, y1 - y0, 0.026, 0.004))
  for (const [sx, sy] of [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ]) {
    // Each quarter carries three pale flutes from the upright bar to the level one.
    for (let k = 0; k < 3; k++) {
      const [q, Q] = [0.44 + 0.19 * k, 0.44 + 0.19 * k + 0.085]
      const at = (t: number, m: number, out = 0): XYZ => [
        x + sx * Math.max(0.011, w * Math.min(0.97, m * (1 - t))),
        y + sy * Math.max(0.011, h * Math.min(0.97, m * t)),
        z + 0.006 + out,
      ]
      f.use('glaze', [0x8d979b, 0x7f8a90, 0x99a1a2][Math.floor(3 * f.random())], f.vary(0.06))
      const line = [at(0.06, q), at(0.06, Q), at(0.94, Q), at(0.94, q)]
      const [A, B, C, D] = sx * sy > 0 ? line : [line[3], line[2], line[1], line[0]]
      f.quad(A, B, C, D)
      f.quad(D, C, B, A)
      f.use('metal', 0x4b4c4c)
      f.tube([at(0.03, Q + 0.02), at(0.97, Q + 0.02)], 0.0028, 5)
    }
  }
}
// The smooth band over the windows with its thin drip. Over the bay the drip swells like a wave.
function bands(f: Form) {
  const swell = (t: number) =>
    0.13 * Math.pow(Math.sin(Math.PI * Math.min(1, t / 1.12)), 1.4) - 0.035 * t * t
  lightsOf.forEach(({ a, b }, i) => {
    facing(f, a, b, (long) => {
      const wave = i === 2 ? swell : () => 0
      const [y0, y1] = [head + (i === 4 ? 0.05 : 0), heights.band]
      const n = i === 2 ? 28 : 1
      const reach = i > 0 && i < 4 ? 0.05 : 0.0
      const x = (k: number) => -reach + ((long + 2 * reach) * k) / n
      f.use('stucco', band)
      const [l, z] = [wave, 0.05]
      const drip: P[] = [
        [0.05, 0],
        [0.09, 0.006],
        [0.15, 0.022],
        [0.165, 0.034],
        [0.16, 0.047],
        [0, 0.066],
      ]
      for (let k = 0; k < n; k++) {
        const [p, q] = [x(k), x(k + 1)]
        const [s, t] = [y1 + l(k / n), y1 + l((k + 1) / n)]
        f.use('stucco', band)
        f.quad([p, y0, z], [q, y0, z], [q, t, z], [p, s, z])
        f.quad([p, y0, 0], [q, y0, 0], [q, y0, z], [p, y0, z])
        f.use('stucco', 0x756a5d)
        for (let j = 1; j < drip.length; j++) {
          const [[o, u], [O, U]] = [drip[j - 1], drip[j]]
          f.quad([p, s + u, o], [q, t + u, o], [q, t + U, O], [p, s + U, O])
        }
        // The wall behind the wave.
        if (i === 2) {
          f.use('roughcast', render)
          f.quad([p, y1, 0], [q, y1, 0], [q, t + 0.07, 0], [p, s + 0.07, 0])
        }
      }
      f.use('stucco', 0x756a5d)
      for (const [e, right] of [
        [x(0), false],
        [x(n), true],
      ] as const) {
        const y = y1 + l(right ? 1 : 0)
        for (let j = 1; j < drip.length - 1; j++) {
          const p = (m: number): XYZ => [e, y + drip[m][1], drip[m][0]]
          if (right) f.tri([e, y, 0], p(j), p(j + 1))
          else f.tri([e, y, 0], p(j + 1), p(j))
        }
        f.use('stucco', band)
        if (right) f.quad([e, y0, z], [e, y0, 0], [e, y, 0], [e, y, z])
        else f.quad([e, y0, 0], [e, y0, z], [e, y, z], [e, y, 0])
        f.use('stucco', 0x756a5d)
      }
    })
  })
}
// The upper floor: the box over the bay with a planter on each shoulder, and the wall beside it.
export const upperWindow = { from: -18.2, to: -19.4, foot: 3.92, head: 5.02 }
function upper(f: Form) {
  const base = heights.band
  const { front } = box
  const [ne, nw]: P[] = [
    [box.east, front],
    [box.west, front],
  ]
  const plain = { low: base, thick: 0.2, colour: render, lining: false } as const
  straight(f, east, [box.east, wall.front], { ...plain, high: main(wall.front) - 0.06 })
  straight(f, [box.west, wall.front], [roof.raised.end + 0.03, wall.front], {
    ...plain,
    high: high(wall.front) - 0.06,
    gaps: [
      gap(box.west - upperWindow.from, box.west - upperWindow.to, upperWindow.foot, upperWindow.head),
    ],
  })
  straight(f, [roof.raised.end + 0.03, wall.front], west, { ...plain, high: main(wall.front) - 0.06 })
  straight(f, [box.east, 10.4], ne, { ...plain, high: beam[0] })
  straight(f, nw, [box.west, 10.4], { ...plain, high: beam[0] })
  // The front stops at the foot of the timbers. The egg-shaped window cuts into both.
  egg(f)
  facing(f, [box.west, wall.front], [roof.raised.end, wall.front], () => {
    const [l, r] = [box.west - upperWindow.from, box.west - upperWindow.to]
    window(f, { x: [l, r], y: [upperWindow.foot, upperWindow.head], lights: 2 }, -0.12)
    dim(f, l, r, upperWindow.foot, upperWindow.head)
    // The flower box on two brackets.
    f.use('oak', 0x3b352f)
    f.board([1, 0, 0], () => {
      f.box((l + r) / 2, 3.62, 0.17, r - l + 0.84, 0.27, 0.03, 0.006)
      f.box((l + r) / 2, 3.62, 0.09, r - l + 0.82, 0.03, 0.16, 0.004)
    })
    for (const x of [l - 0.4, r + 0.4]) f.box(x, 3.62, 0.09, 0.03, 0.27, 0.16, 0.004)
    f.use('mud', 0x3b3128)
    f.box((l + r) / 2, 3.8, 0.09, r - l + 0.78, 0.04, 0.13)
  })
  // The planters fill the wedge between the slanting wall below and the square one above.
  for (const [a, b, c] of [
    [bay[0], bay[1], [box.east, wall.front] as P],
    [bay[3], bay[2], [box.west, wall.front] as P],
  ]) {
    // A little inside its own edges.
    const m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3]
    const line = [a, b, c].map(([x, z]): P => [x + (m[0] - x) * 0.12, z + (m[1] - z) * 0.12])
    const s = a === bay[0] ? 1 : -1
    f.use('stucco', render, 1.05)
    const run = (p: P, q: P) =>
      facing(f, p, q, (long) => {
        f.box(long / 2, base + 0.06, -0.035, long + 0.1, 0.25, 0.07, 0.012)
      })
    if (s > 0) run(a, b)
    else run(b, a)
    f.use(s > 0 ? 'mud' : 'zinc', s > 0 ? 0x3b3128 : 0x7f7c74)
    deck(f, line, base + 0.1, base + 0.25)
  }
}
// A dark room behind an upper window. No picture shows it.
export function dim(f: Form, l: number, r: number, y0: number, y1: number, deep = 0.7) {
  f.use('plaster', 0x211f1d)
  const z = -deep
  f.quad([l, y0, z], [r, y0, z], [r, y1, z], [l, y1, z])
  f.quad([l, y0, -0.18], [l, y0, z], [l, y1, z], [l, y1, -0.18])
  f.quad([r, y0, z], [r, y0, -0.18], [r, y1, -0.18], [r, y1, z])
  f.quad([l, y1, z], [r, y1, z], [r, y1, -0.18], [l, y1, -0.18])
  f.quad([l, y0, -0.18], [r, y0, -0.18], [r, y0, z], [l, y0, z])
}
const oval = { x: box.east - box.axis + 0.02, y: 4.72, top: 0.78, foot: 0.7, half: 0.375 }
// Rounder at the head than at the foot, as in A45441.
const ring = (grow: number, n = 40): number[][] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * Math.PI
    const s = Math.sin(a)
    const c = Math.cos(a) * (s < 0 ? 1 - 0.16 * s * s : 1)
    return [oval.x + (oval.half + grow) * c, oval.y + ((s > 0 ? oval.top : oval.foot) + grow) * s]
  })
// Its upper half, which stands out like a hood and dies away at the sides.
const halfRing = (grow: number) => {
  const out = ring(grow).filter((p) => p[1] > oval.y - 0.1)
  const inside = ring(0.004).filter((p) => p[1] > oval.y - 0.1)
  // Counted from below, so that the left end does not wrap round.
  const angle = (p: number[]) => {
    const a = Math.atan2(p[1] - oval.y, p[0] - oval.x)
    return a < -Math.PI / 2 ? a + 2 * Math.PI : a
  }
  const byAngle = (l: number[][]) => [...l].sort((p, q) => angle(p) - angle(q))
  return [...byAngle(out), ...byAngle(inside).reverse()]
}
function egg(f: Form) {
  const W = box.east - box.west
  facing(f, [box.east, box.front], [box.west, box.front], () => {
    f.use('roughcast', render)
    // The window cuts down into the top of the wall.
    const notch = clip(ring(0), beam[0])
    f.slab(
      [[0, heights.band], [W, heights.band], [W, beam[0]], ...[...notch].reverse(), [0, beam[0]]],
      -0.2,
      0.2,
    )
    // Smooth ring of render round the glass, broad above and dying into the wall below.
    f.use('stucco', render, 1.06)
    f.slab(ring(0.185), -0.18, 0.187, [ring(0)])
    f.slab(halfRing(0.185), 0, 0.028, [])
    f.use('oak', wood)
    f.slab(ring(0.012), -0.14, 0.05, [ring(-0.032)])
    f.board([1, 0, 0], () => {
      for (const y of [4.39, 5.06]) f.box(oval.x, y, -0.115, 0.73, 0.018, 0.03, 0.003)
    })
    f.board([0, 1, 0], () => f.box(oval.x, 4.06, -0.115, 0.018, 1.4, 0.03, 0.003))
    f.use('pane', 0x7d898c)
    const line = ring(-0.02)
    for (let i = 0; i < line.length; i++) {
      const [p, q] = [line[i], line[(i + 1) % line.length]]
      f.tri([oval.x, oval.y, -0.12], [p[0], p[1], -0.12], [q[0], q[1], -0.12])
    }
    dim(f, oval.x - 0.6, oval.x + 0.6, 3.95, 5.6, 0.8)
    // Pairs of pale blue squares let into the render.
    for (const x of [0.1, 0.36, 1.94, 2.2]) tile(f, x)
  })
  for (const [a, b] of [
    [
      [box.east, wall.front],
      [box.east, box.front],
    ],
    [
      [box.west, box.front],
      [box.west, wall.front],
    ],
  ] as [P, P][])
    facing(f, a, b, (long) => {
      for (const s of [0.21, 0.67, 1.13, 1.59]) tile(f, a[0] === box.east ? long - s : s)
    })
}
const clip = (line: number[][], y: number) => {
  const under = line.filter((p) => p[1] < y - 0.001)
  const cut = line.flatMap((p, i) => {
    const q = line[(i + 1) % line.length]
    return p[1] < y !== q[1] < y ? [p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1])] : []
  })
  const low = [...under].sort((p, q) => p[0] - q[0])
  return [[Math.min(...cut), y], ...low, [Math.max(...cut), y]]
}
function tile(f: Form, x: number) {
  const [l, r, y0, y1] = [x, x + 0.2, heights.tiles[0], heights.tiles[1]]
  f.use('glaze', square[Math.floor(f.random() * 3)], f.vary(0.05))
  f.box((l + r) / 2, y0, 0, r - l, y1 - y0, 0.012, 0.002)
}
// The dark timber frame of the gable and of both sides of the box, with render between.
function gable(f: Form) {
  const { front } = box
  const W = box.east - box.west
  const face = (x: number) => side(box.east - x) - 0.1
  const beamAt = (l: number, r: number, y0: number, y1: number, tone = 1) => {
    f.use('oak', timber, f.vary(0.08) * tone)
    f.board(r - l > y1 - y0 ? [1, 0, 0] : [0, 1, 0], () =>
      f.box((l + r) / 2, y0, -0.06, r - l, y1 - y0, 0.17, 0.01),
    )
  }
  facing(f, [box.east, front], [box.west, front], () => {
    const mid = W / 2
    f.use('roughcast', render, 0.98)
    const line = [
      [0, beam[0]],
      [W, beam[0]],
      [W, face(W)],
      [mid, face(mid)],
      [0, face(0)],
    ]
    const hole = ring(0.0).filter((p) => p[1] > beam[0])
    // The window opens through the panel, so its outline joins the lower edge.
    const right = hole.filter((p) => p[0] >= oval.x).sort((p, q) => p[1] - q[1])
    const left = hole.filter((p) => p[0] < oval.x).sort((p, q) => q[1] - p[1])
    const edge = [...right, ...left].reverse()
    f.slab(
      [line[0], [edge[0][0], beam[0]], ...edge, [edge[edge.length - 1][0], beam[0]], ...line.slice(1)],
      -0.18,
      0.18,
    )
    // Sill beam in two pieces, stopped by the arch over the window.
    beamAt(0, oval.x - 0.66, beam[0], beam[1])
    beamAt(oval.x + 0.66, W, beam[0] + 0.03, beam[1] + 0.03)
    // The arch: a curved timber that stands on the beam and hugs the ring.
    f.use('oak', timber)
    const [inside, out] = [0.23, 0.385]
    const bow = (g: number) =>
      Array.from({ length: 25 }, (_, i) => {
        const a = (i / 24) * Math.PI
        return [oval.x + (oval.half + g) * Math.cos(a), oval.y + (oval.top + g - 0.06) * Math.sin(a)]
      })
    f.slab(
      [
        [oval.x + oval.half + inside, beam[0]],
        [oval.x + oval.half + out, beam[0]],
        ...bow(out),
        [oval.x - oval.half - out, beam[0]],
        [oval.x - oval.half - inside, beam[0]],
        ...bow(inside).reverse(),
      ],
      -0.1,
      0.13,
    )
    const over = (x: number) => {
      const t = Math.min(1, Math.abs(x - oval.x) / (oval.half + out))
      return oval.y + (oval.top + out - 0.06) * Math.sqrt(1 - t * t)
    }
    for (const k of [-0.39, 0, 0.39]) {
      const x = oval.x + k
      beamAt(x - 0.085, x + 0.085, over(x) - 0.03, face(x) - 0.02)
    }
    beamAt(0.34, 0.45, beam[1], face(0.4))
    beamAt(W - 0.45, W - 0.34, beam[1], face(W - 0.4))
    for (const x of [0.07, W - 0.07]) beamAt(x - 0.07, x + 0.07, beam[0], face(x) - 0.1)
    // Rafters along both rakes.
    f.use('oak', timber, 0.9)
    for (const s of [0, W]) {
      const [a, b]: XYZ[] = [
        [s, face(s) - 0.24, -0.03],
        [mid, face(mid) - 0.24, -0.03],
      ]
      f.board([mid - s, b[1] - a[1], 0], () => f.bar(a, b, 0.1, 0.16))
    }
  })
  for (const [a, b, s] of [
    [[box.east, 11.4], [box.east, front], 1],
    [[box.west, front], [box.west, 11.4], -1],
  ] as [P, P, number][])
    facing(f, a, b, (long) => {
      const top = roof.bay.eave + 0.25
      f.use('roughcast', render, 0.94)
      f.quad([0, beam[0], -0.02], [long, beam[0], -0.02], [long, top, -0.02], [0, top, -0.02])
      const x = (k: number) => (s > 0 ? long - k : k)
      const bit = (k: number, K: number, y0: number, y1: number) =>
        beamAt(Math.min(x(k), x(K)), Math.max(x(k), x(K)), y0, y1)
      bit(0, long, beam[0], beam[1])
      bit(0, 0.14, beam[0], top)
      for (let k = 0.4; k < long - 0.1; k += 0.375) bit(k, k + 0.125, beam[1] - 0.01, top)
      bit(0, long, 5.24, 5.36)
    })
}
// The far side, which no photograph shows: the plan's doors and windows in the same render.
function behind(f: Form) {
  const [a, b]: P[] = [
    [wall.west, wall.back],
    [wall.east, wall.back],
  ]
  const u = (x: number) => x - wall.west
  const windows: Light[] = [
    { x: [u(-20.3), u(-18.95)], y: [1, 2.45], lights: 2 },
    { x: [u(-15.78), u(-14.87)], y: [1.2, 2.45], lights: 2 },
    { x: [u(-14.42), u(-13.45)], y: [1.2, 2.45], lights: 2 },
  ]
  const door: P = [u(-17.67), u(-16.7)]
  const top = roof.back.y + 0.22
  straight(f, a, b, {
    low: -0.1,
    high: top,
    gaps: [...windows.map((w) => gap(w.x[0], w.x[1], w.y[0], w.y[1])), gap(door[0], door[1], 0, 2.45)],
    colour: render,
    thick: 0.22,
    lining: false,
  })
  facing(f, a, b, (long) => {
    for (const w of windows) {
      window(f, w)
      dim(f, w.x[0], w.x[1], w.y[0], w.y[1])
    }
    shutDoor(f, door[0], door[1], 2.45)
    f.use('stucco', band)
    f.box(long / 2, head, 0.01, long, 0.34, 0.08, 0.01)
  })
  // Both end walls stand against the neighbours and close the roof.
  for (const [p, q] of [
    [b, east],
    [west, a],
  ]) {
    const s = p === b ? 1 : -1
    facing(f, p, q, (long) => {
      const z = (k: number) => (s > 0 ? wall.back - k : wall.front + k)
      const yAt = (k: number) => {
        const at = z(k)
        const far =
          roof.ridge.y -
          ((roof.ridge.y - roof.back.y) * (at - roof.ridge.z)) / (roof.back.z - roof.ridge.z)
        return Math.min(main(at), far) - 0.05
      }
      const peak = s > 0 ? wall.back - roof.ridge.z : roof.ridge.z - wall.front
      f.use('roughcast', render, 0.96)
      f.slab(
        [
          [0, -0.1],
          [long, -0.1],
          [long, yAt(long)],
          [peak, yAt(peak)],
          [0, yAt(0)],
        ],
        -0.2,
        0.2,
        [],
        true,
      )
    })
  }
}
export function shutDoor(f: Form, l: number, r: number, top: number, z = -0.13) {
  f.use('oak', wood, 0.92)
  f.board([0, 1, 0], () => {
    const n = Math.max(3, Math.round((r - l) / 0.13))
    for (let i = 0; i < n; i++)
      f.box(l + ((i + 0.5) * (r - l)) / n, 0.03, z, (r - l) / n - 0.004, top - 0.03, 0.045, 0.004)
  })
  f.board([1, 0, 0], () => {
    for (const y of [0.25, top - 0.4]) f.box((l + r) / 2, y, z + 0.03, r - l - 0.04, 0.12, 0.03, 0.006)
  })
  f.use('metal', 0x3a3836)
  f.tube(
    [
      [r - 0.12, 1.05, z + 0.02],
      [r - 0.12, 1.05, z + 0.07],
      [r - 0.24, 1.05, z + 0.07],
    ],
    0.009,
    7,
  )
}
