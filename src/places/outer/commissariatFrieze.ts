import type { Form, XYZ } from '../cours/form.ts'

// The dark ornament that hangs between the columns of the salon. Notice 00159574 shows two whole fans
// of it square on, and 00159176 the length of two walls. One cell is 1.09 m. A pair of thin stems
// parts at every joint. Cells hold a scalloped swag, or a spindle whose skirt sweeps out into the
// band of pebbles and curls that runs along the foot of them all.
const cell = 1.09
const dark = 0x2f2722
const pale = 0xa89f8c
const ground = 0x9b917d

const band = 0.36
export function friezeOf(f: Form, w: number, low: number, high: number) {
  f.use('plaster', ground)
  f.quad([0, low, 0], [w, low, 0], [w, high, 0], [0, high, 0])
  f.use('metal', dark)
  f.box(w / 2, low, 0.02, w, 0.035, 0.05)
  f.box(w / 2, high - 0.05, 0.02, w, 0.05, 0.05)
  if (w < 3) return single(f, w, low, high)
  // The middle of a side has a stem, with a swag on either hand. Then comes a fan, and two more swags.
  const n = Math.ceil(w / 2 / cell)
  tangle(f, w, low)
  for (let k = -n; k <= n; k++) stem(f, w / 2 + k * cell, low, high, w)
  for (let k = -n; k < n; k++) {
    const x = w / 2 + (k + 0.5) * cell
    if (x < 0.42 || x > w - 0.42) continue
    const turn = k < 0 ? -k - 1 : k
    if (turn % 3 === 1) fan(f, x, low, high)
    else swag(f, x, high)
  }
}
const inBounds = (x: number, w: number) => x > 0.03 && x < w - 0.03
// Two stems from one point that part towards their feet and run into the band.
function stem(f: Form, x: number, low: number, high: number, w: number) {
  if (!inBounds(x - 0.12, w) || !inBounds(x + 0.12, w)) return
  f.use('metal', dark)
  for (const s of [-1, 1])
    f.tube(
      [0, 0.35, 0.7, 1].map((t): XYZ => [
        x + s * (0.022 + 0.085 * t ** 1.3),
        high - 0.04 - (high - low - band - 0.03) * t,
        0.012,
      ]),
      (t) => 0.013 + 0.007 * t,
      5,
    )
}
const petal = (f: Form, x: number, y: number, a: number, long: number, wide: number, z: number) => {
  const [c, s] = [Math.cos(a), Math.sin(a)]
  const p = (u: number, v: number): XYZ => [x + u * c - v * s, y + u * s + v * c, z]
  const mid: XYZ = [x + 0.5 * long * c, y + 0.5 * long * s, z + 0.018]
  const ring = [
    p(0, 0),
    p(long * 0.3, -wide / 2),
    p(long * 0.75, -wide * 0.4),
    p(long, 0),
    p(long * 0.75, wide * 0.4),
    p(long * 0.3, wide / 2),
  ]
  ring.forEach((q, i) => f.tri(q, ring[(i + 1) % 6], mid))
}
// A leaf rolled up on itself, with its tip out.
function curl(f: Form, x: number, y: number, r: number, a: number) {
  f.tube(
    Array.from({ length: 12 }, (_, i): XYZ => {
      const t = i / 11,
        e = a + 5.6 * t,
        k = r * (1 - 0.62 * t)
      return [x + k * Math.cos(e), y + k * Math.sin(e), 0.012 + 0.006 * t]
    }),
    (t) => 0.0125 - 0.004 * t,
    4,
  )
  petal(f, x + 0.9 * r * Math.cos(a), y + 0.9 * r * Math.sin(a), a + 0.5, r * 1.1, r * 0.8, 0.01)
}
// Openwork like lace: scales in rows, each a dark loop with a small eye, and a scalloped edge.
function swag(f: Form, x: number, high: number) {
  const top = high - 0.04
  const [half, deep] = [0.45, 0.4]
  // How far the lace hangs at u from its middle, a rounded triangle.
  const hang = (u: number) => deep * (1 - Math.abs(u) ** 1.5) ** 0.9
  const scallops = 9
  const edge: [number, number][] = []
  for (let i = 0; i <= scallops * 6; i++) {
    const u = -1 + (2 * i) / (scallops * 6)
    const bump = 0.034 * Math.abs(Math.sin((Math.PI * i) / 6))
    edge.push([x + u * (half + 0.4 * bump), top - 0.02 - hang(u) * 0.93 - bump])
  }
  f.use('metal', dark)
  f.slab([[x - half, top], ...edge, [x + half, top]].reverse(), 0.002, 0.014)
  f.use('plaster', ground, 1.02)
  for (let row = 0; row < 4; row++) {
    const n = 9 - 2 * row
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0 : (-1 + (2 * i) / (n - 1)) * (0.82 - 0.17 * row)
      const y = top - 0.045 - 0.085 * row - 0.02 * (1 - Math.abs(u))
      if (top - y > hang(u) - 0.03) continue
      eye(f, x + u * half, y, 0.027 * f.vary(0.12), 0.7 * u)
    }
  }
  // Curling tips give the lace its relief.
  f.use('metal', 0x3b322b)
  for (let i = 0; i < scallops; i++) {
    const u = -1 + (2 * i + 1) / scallops
    curl(f, x + u * half, top - 0.015 - hang(u) * 0.93, 0.03, -Math.PI / 2 + 0.6 * u)
  }
}
// A small opening shaped like a drop, a little turned.
function eye(f: Form, x: number, y: number, r: number, turn: number) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  f.slab(
    Array.from({ length: 9 }, (_, i): [number, number] => {
      const a = (2 * Math.PI * i) / 9
      const [u, v] = [r * Math.cos(a) * (1 - 0.25 * Math.sin(a)), 1.15 * r * Math.sin(a)]
      return [x + u * c - v * s, y + u * s + v * c]
    }),
    0.015,
    0.002,
  )
}
// A dark spindle with a pale slit stands on a skirt that sweeps out on both sides into the band.
function fan(f: Form, x: number, low: number, high: number) {
  const neck = high - 0.6
  const foot = low + band - 0.05
  const sweep = (t: number): [number, number] => [
    0.05 + 0.53 * t ** 1.5,
    high - 0.24 - (high - 0.24 - foot) * t ** 0.8,
  ]
  const side = Array.from({ length: 13 }, (_, i) => sweep(i / 12))
  f.use('metal', dark)
  f.at(x, 0, 0, 0, () => {
    f.slab(
      [
        ...side.map(([a, y]): [number, number] => [-a, y]),
        ...side.map(([a, y]): [number, number] => [a, y]).reverse(),
      ],
      0.002,
      0.01,
    )
    f.slab(
      [
        [0.05, high - 0.03],
        [-0.05, high - 0.03],
        [-0.062, high - 0.16],
        [-0.09, high - 0.38],
        [-0.055, neck],
        [0.055, neck],
        [0.09, high - 0.38],
        [0.062, high - 0.16],
      ],
      0.002,
      0.026,
    )
    f.use('plaster', pale, 1.05)
    f.slab(
      [
        [0, high - 0.16],
        [-0.024, high - 0.28],
        [-0.026, high - 0.46],
        [0, neck + 0.02],
        [0.026, high - 0.46],
        [0.024, high - 0.28],
      ],
      0.028,
      0.008,
    )
  })
  // Pebbles fill the skirt in rows that follow its edge.
  f.use('plaster', pale, 0.8)
  for (let row = 0; row < 4; row++)
    for (let i = 1; i < 11; i++)
      for (const s of [-1, 1]) {
        const [a, y] = sweep(i / 11)
        const u = a - 0.05 - 0.075 * row
        if (u < 0.09) continue
        stone(f, x + s * u, y - 0.03 - 0.045 * row, 0.019 * f.vary(0.25), 0.012)
      }
  // Two thin arcs spread from its foot across the band.
  f.use('metal', dark)
  for (const s of [-1, 1])
    f.tube(
      [0, 0.3, 0.6, 1].map((t): XYZ => [
        x + s * (0.12 + 0.75 * t),
        foot - 0.02 - (foot - low - 0.06) * t ** 0.6,
        0.018,
      ]),
      0.012,
      5,
    )
}
function stone(f: Form, x: number, y: number, r: number, z: number, long = 1) {
  const n = 7
  const c: XYZ = [x, y, z + 0.01]
  const p = (i: number): XYZ => {
    const a = (2 * Math.PI * i) / n
    return [x + r * Math.cos(a), y + long * r * Math.sin(a), z]
  }
  for (let i = 0; i < n; i++) f.tri(p(i), p(i + 1), c)
}
// A dense tangle along the whole foot: dark ground, pale curls and pebbles of three sizes.
function tangle(f: Form, w: number, low: number) {
  const top = low + band
  f.use('metal', dark)
  const n = Math.round(w / 0.14)
  const edge = Array.from({ length: n + 1 }, (_, i): [number, number] => [
    (w * i) / n,
    top - 0.012 * (i % 2) - 0.01 * f.random(),
  ])
  f.slab([[0, low + 0.03], [w, low + 0.03], ...edge.reverse()], 0.002, 0.008)
  f.use('plaster', pale, 0.86)
  const step = 0.19
  for (let x = 0.1; x < w - 0.08; x += step)
    for (const [y, r] of [
      [low + 0.12, 0.05],
      [low + 0.25, 0.042],
    ]) {
      const at = x + (y > low + 0.2 ? step / 2 : 0) + 0.03 * (f.random() - 0.5)
      if (at > w - 0.07) continue
      curl(f, at, y + 0.02 * (f.random() - 0.5), r * f.vary(0.2), 6.28 * f.random())
    }
  f.use('plaster', pale, 0.95)
  for (let x = 0.05; x < w - 0.04; x += 0.058) {
    const j = f.random()
    stone(f, x, low + 0.055 + 0.02 * j, 0.016 + 0.01 * j, 0.01, 1.2)
    stone(f, x + 0.02, low + 0.185 + 0.03 * (j - 0.5), 0.013 + 0.012 * f.random(), 0.01, 1.1)
    stone(f, x + 0.01, top - 0.045 - 0.012 * j, 0.017, 0.01, 1.3)
  }
}
// Over a window: a wide basket of scrolls with a dark heart, slung between two thick garlands that
// rise to the upper corners.
function single(f: Form, w: number, low: number, high: number) {
  const x = w / 2
  const y = low + 0.52
  const [rx, ry] = [Math.min(0.5, w * 0.27), 0.36]
  const oval = (k: number, n = 40): [number, number][] =>
    Array.from({ length: n }, (_, i) => {
      const a = (2 * Math.PI * i) / n
      return [x + k * rx * Math.cos(a), y + k * ry * Math.sin(a)]
    })
  f.use('metal', dark)
  f.slab(oval(1), 0.002, 0.012)
  f.use('plaster', pale, 0.85)
  for (const [k, n] of [
    [0.84, 22],
    [0.62, 16],
    [0.42, 10],
  ])
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * (i + 0.5 * k)) / n
      if (i % 2) stone(f, x + k * rx * Math.cos(a), y + k * ry * Math.sin(a), 0.024, 0.014)
      else curl(f, x + k * rx * Math.cos(a), y + k * ry * Math.sin(a), 0.036, a)
    }
  f.use('metal', dark)
  f.at(0, 0, 0.012, 0, () => f.slab(oval(0.3, 18), 0, 0.02))
  // The garlands taper to the corners and meet under the basket.
  const hang = (t: number): [number, number] => [
    t * (x - 0.07),
    y - ry - 0.07 + (high - 0.06 - y + ry + 0.07) * Math.abs(t) ** 2.3,
  ]
  const ts = Array.from({ length: 33 }, (_, i) => -1 + i / 16)
  const wide = (t: number) => 0.035 + 0.075 * Math.sin(Math.PI * Math.min(1, Math.abs(t) + 0.12)) ** 2
  f.slab(
    [
      ...ts.map((t): [number, number] => [x + hang(t)[0], Math.max(low + 0.03, hang(t)[1] - wide(t))]),
      ...ts.map((t): [number, number] => [x + hang(t)[0], hang(t)[1] + wide(t)]).reverse(),
    ],
    0.002,
    0.02,
  )
  f.use('plaster', pale, 0.7)
  for (let i = 1; i < 32; i++) {
    const [u, v] = hang(ts[i])
    stone(f, x + u, v + 0.03 * (i % 2 ? 1 : -1), 0.017, 0.024)
  }
}
