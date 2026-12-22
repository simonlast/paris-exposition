import type { Form } from '../cours/form.ts'
import { river, slits, wall } from './tousPlan.ts'
import { cement, facing, flowerBox } from './tousShell.ts'

const black = 0x2a292b
const red = 0x74392a
const enamel = 0xdcd8cc
const south = wall.south

// The river side of the Maison de Tous as A47106S and A47108S show it from the quay.
export function riverSide(f: Form) {
  steps(f)
  doors(f)
  showWindow(f)
  tallWindows(f)
  // Boxes in the feet of the slits.
  for (const [l, r, foot] of slits)
    f.at(0, 0, south, 0, () => flowerBox(f, (l + r) / 2, foot, -0.12, r - l - 0.02))
}

function steps(f: Form) {
  const { sill, step, door } = river
  const from = wall.west + 0.05
  f.use('stone', cement, 1.08)
  f.box(
    (door.from + door.to) / 2,
    0.2,
    (sill.z + 16.5) / 2,
    door.to - door.from - 0.01,
    sill.y - 0.2,
    sill.z - 16.5,
    0.012,
  )
  f.box((from + step.to) / 2, 0, (step.z + 16.8) / 2, step.to - from, step.y, step.z - 16.8, 0.014)
  f.box((from + door.to) / 2, 0.1, 16.93, door.to - from, sill.y - 0.1, (sill.z - 16.93) * 2, 0.012)
}

// Folding leaves, black outside and red within. Each has two lights over a long pane with bars
// in the shape of a lozenge, and a panel at the foot.
function doors(f: Form) {
  const { from, to, head, z } = river.door
  const w = (to - from) / 4
  const low = river.sill.y
  f.use('oak', black)
  f.box((from + to) / 2, head - 0.09, z, to - from, 0.09, 0.12, 0.006)
  for (const x of [from + 0.015, to - 0.015]) f.box(x, low, z, 0.03, head - low, 0.12, 0.004)
  const high = head - 0.09
  leaf(f, from + 0.02, z, 0, w - 0.02, low, high)
  leaf(f, from + w, z, -14, w - 0.01, low, high, true)
  leaf(f, to - w, z + 0.03, -160, -w + 0.01, low, high, true)
  leaf(f, to - 0.02, z, 0, -w + 0.02, low, high)
  // Curtain of ochre cloth caught up behind the first leaf, and a card above the second.
  f.use('weave', 0x9c7f3c)
  const n = 26
  const fold = (t: number, y: number): [number, number, number] => {
    const down = (1.99 - y) / 0.95
    const gather = 1 - 0.55 * down * down
    return [
      from + 0.06 + t * 0.6 * gather + 0.12 * down,
      y - 0.22 * Math.sin(Math.PI * t) * down,
      z - 0.1 - 0.018 * Math.cos(t * Math.PI * 12) - 0.03 * down,
    ]
  }
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 10; k++) {
      const [a, b] = [i / n, (i + 1) / n]
      const [y0, y1] = [1.99 - (k + 1) * 0.095, 1.99 - k * 0.095]
      const [p, q, r, s] = [fold(a, y0), fold(b, y0), fold(b, y1), fold(a, y1)]
      f.quad(p, q, r, s)
      f.quad(q, p, s, r)
    }
  f.use('plaster', enamel)
  f.at(from + 1.62 * w, 2.24, z - 0.04, -14, () => f.box(0, 0, 0, 0.3, 0.17, 0.004, 0.001), 0.12)
}
// A leaf hung at x, z and turned by a bearing. A width below nought hangs it at its right side.
function leaf(
  f: Form,
  x: number,
  z: number,
  turn: number,
  width: number,
  low: number,
  high: number,
  handle = false,
) {
  const side = Math.sign(width),
    w = Math.abs(width) - 0.006
  f.at(x, 0, z, turn, () => {
    const at = (u: number) => side * (u + 0.003)
    const glass = { foot: low + 0.37, bar: low + 1.5, top: high - 0.07 }
    for (const [face, colour] of [
      [0.012, black],
      [-0.012, red],
    ]) {
      f.use('oak', colour)
      const box = (u: number, y: number, wide: number, tall: number, thick = 0.024, out = face) =>
        f.box(at(u), y, out, wide, tall, thick, 0.003)
      for (const u of [0.045, w - 0.045]) box(u, low, 0.09, high - low)
      for (const [y, h] of [
        [low, 0.1],
        [low + 0.27, 0.1],
        [glass.bar - 0.04, 0.08],
        [glass.top, 0.07],
      ])
        box(w / 2, y, w - 0.18, h)
      box(w / 2, glass.bar + 0.04, 0.045, glass.top - glass.bar - 0.04, 0.02)
      box(w / 2, low + 0.1, w - 0.18, 0.17, 0.008, face * 0.5)
      // Lozenge: from the middle of the head to the stiles and down to the middle of the foot.
      const [l, r, middle] = [0.09, w - 0.09, (glass.foot + glass.bar - 0.04) / 2]
      for (const [u, v] of [
        [l, r],
        [r, l],
      ])
        for (const [a, b] of [
          [
            [w / 2 + (v - w / 2) * 0.12, glass.bar - 0.05],
            [u, middle],
          ],
          [
            [u, middle],
            [w / 2 + (v - w / 2) * 0.12, glass.foot + 0.01],
          ],
        ])
          f.bar([at(a[0]), a[1], face * 0.8], [at(b[0]), b[1], face * 0.8], 0.036, 0.016)
      if (!handle) continue
      // A long plate of white enamel with pointed ends, and a round grip on two arms.
      const s = Math.sign(face),
        u = w - 0.05
      f.use('glaze', enamel)
      f.box(at(u), low + 0.77, s * 0.027, 0.055, 0.4, 0.008, 0.002)
      for (const [y, k] of [
        [low + 1.17, 1],
        [low + 0.77, -1],
      ])
        for (const [d, t] of [
          [-0.017, 0.055],
          [0, 0.085],
          [0.017, 0.055],
        ])
          f.box(at(u) + d, k > 0 ? y : y - t, s * 0.027, 0.012, t, 0.007, 0.002)
      f.use('metal', 0x3a3b3e)
      f.tube(
        [
          [at(u), low + 0.85, s * 0.03],
          [at(u) - side * 0.01, low + 0.85, s * 0.085],
          [at(u) - side * 0.01, low + 1.05, s * 0.085],
          [at(u), low + 1.05, s * 0.03],
        ],
        0.011,
        8,
      )
    }
    f.use('pane', 0xdfe6e4)
    for (const [y, t] of [
      [glass.foot, glass.bar - 0.04],
      [glass.bar + 0.04, glass.top],
    ])
      f.quad(
        [side > 0 ? 0.09 : 0.09 - w, y, 0],
        [side > 0 ? w - 0.09 : -0.09, y, 0],
        [side > 0 ? w - 0.09 : -0.09, t, 0],
        [side > 0 ? 0.09 : 0.09 - w, t, 0],
      )
  })
}

// A box of glass in a black iron frame under a hipped roof of frosted panes.
function showWindow(f: Form) {
  const { from, to, out, sill, bars, head } = river.show
  const front = south + out
  const w = to - from
  f.use('metal', black)
  const post = (x: number, z: number, d: number) =>
    f.box(x, sill - 0.05, z, d, head - sill + 0.05, d, 0.003)
  for (const x of [from + 0.025, to - 0.025]) {
    post(x, front - 0.025, 0.05)
    post(x, south + 0.018, 0.036)
  }
  for (let i = 1; i < 5; i++) post(from + (w * i) / 5, front - 0.014, 0.024)
  for (const [y, h] of [
    [sill - 0.05, 0.05],
    [bars[0] - 0.018, 0.036],
    [bars[1] - 0.016, 0.032],
    [head - 0.04, 0.04],
  ]) {
    f.box((from + to) / 2, y, front - 0.018, w, h, 0.04, 0.003)
    for (const x of [from + 0.018, to - 0.018]) f.box(x, y, south + out / 2, 0.036, h, out, 0.003)
  }
  // Its floor runs back through the wall.
  f.use('oak', 0x4b3a2a)
  f.box((from + to) / 2, sill - 0.045, (front + 16.35) / 2, w - 0.05, 0.05, front - 16.35, 0.004)
  f.use('pane', 0xdfe6e4)
  f.quad(
    [from, sill, front - 0.02],
    [to, sill, front - 0.02],
    [to, head, front - 0.02],
    [from, head, front - 0.02],
  )
  f.quad(
    [from + 0.02, sill, south],
    [from + 0.02, sill, front],
    [from + 0.02, head, front],
    [from + 0.02, head, south],
  )
  f.quad(
    [to - 0.02, sill, front],
    [to - 0.02, sill, south],
    [to - 0.02, head, south],
    [to - 0.02, head, front],
  )
  // The roof leans on the wall and slopes to all three sides.
  const [y0, y1] = [head + 0.005, head + 0.38]
  const eave = { l: from - 0.2, r: to + 0.28, z: front + 0.09 }
  const top = { l: from + 0.52, r: to - 0.05 }
  const z = south + 0.012
  type V = [number, number, number]
  const [a, b, c, d]: V[] = [
    [eave.l, y0, eave.z],
    [eave.r, y0, eave.z],
    [top.r, y1, z],
    [top.l, y1, z],
  ]
  const [e, g]: V[] = [
    [eave.l - 0.04, y0 + 0.06, z],
    [eave.r + 0.06, y0 + 0.02, z],
  ]
  f.use('glaze', 0xc3c8c5)
  f.quad(a, b, c, d)
  f.quad(b, a, d, c)
  f.quad(e, a, d, d)
  f.quad(a, e, d, d)
  f.quad(b, g, c, c)
  f.quad(g, b, c, c)
  f.use('metal', black)
  const rod = (p: V, q: V) => f.bar([p[0], p[1] + 0.012, p[2]], [q[0], q[1] + 0.012, q[2]], 0.026, 0.026)
  rod(d, a)
  for (let i = 0; i < 4; i++) {
    const [s, t] = [i / 4, 0.24 + i * 0.17]
    rod([top.l + 0.05 + (top.r - top.l - 0.05) * s, y1, z], [eave.l + (eave.r - eave.l) * t, y0, eave.z])
  }
  f.bar([c[0], c[1] + 0.008, c[2]], [b[0], b[1] + 0.008, b[2]], 0.012, 0.012)
}

// Tall windows in pairs of iron casements, with three thin bars to each.
function tallWindows(f: Form) {
  const { at, sill, head } = river.tall
  const z = south - 0.27
  for (const [l, r] of at) {
    const middle = (l + r) / 2
    f.use('metal', black)
    f.box(middle, sill, z, 0.1, head - sill, 0.06, 0.004)
    for (const x of [l + 0.03, r - 0.03]) f.box(x, sill, z, 0.06, head - sill, 0.06, 0.004)
    for (const y of [sill, head - 0.055]) f.box(middle, y, z, r - l, 0.055, 0.06, 0.004)
    for (let i = 1; i < 4; i++)
      f.box(middle, sill + ((head - sill) * i) / 4, z, r - l - 0.1, 0.022, 0.03, 0.002)
    f.use('pane', 0xdfe6e4)
    f.quad([l, sill, z], [r, sill, z], [r, head, z], [l, head, z])
  }
  // The strip of wall that all three stand on.
  f.use('stucco', cement)
  facing(f, [wall.west, south], [wall.east, south], () => {
    for (const [l, r] of at)
      f.box((l + r) / 2 - wall.west, sill - 0.02, -0.17, r - l, 0.024, 0.32, 0.003)
  })
}
