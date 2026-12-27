import { Form, type XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { heights as h, passage, porch, room, wall } from './tisserandPlan.ts'
import { brickwork, iron, leadedPane, leaf } from './tisserand.ts'
import { deck, facing } from './tousShell.ts'

// The dining room of the weaver's house, furnished by Gallerey with glass by Gruber. Measured in
// notice 00159195, whose camera was solved on the walls of the plan. The picture is black and
// white, so every colour is inferred. The passage from the porch is plain: no picture shows it.
const y0 = h.floor
const oak = 0x5a3f2b
const deep = 0x3a2a1f
// The river side of the curved window is painted pale (A45613S).
const cream = 0xa39a87
const chalk = 0xb9b09f
const pale = [0xb3a997, 0xaca28f, 0xbab09d, 0xa89e8c]
const both = [-1, 1] as const
const { east: E, west: W, north: N, south: S, bow, table: t } = room

export function tisserandInside() {
  const f = new Form(1208)
  floorOf(f)
  walls(f)
  ceilingOf(f)
  bowWindow(f)
  hearth(f)
  cabinet(f)
  shelf(f)
  rug(f)
  tableOf(f)
  for (const [x, z, turn] of room.chairs) f.at(x, y0 + 0.014, z, turn, () => chair(f))
  lamp(f)
  passageOf(f)
  return f
}
const arc = (d: number, n = 16): P[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const u = (2 * i) / n - 1
    const m = (bow.from + bow.to) / 2
    return [m - (u * (bow.from - bow.to)) / 2, S + 0.02 + (bow.sag + d) * (1 - u * u)]
  })
const clip = (line: P[], a: number, b: number, c: number): P[] =>
  line.flatMap((p, i) => {
    const q = line[(i + 1) % line.length]
    const [u, v] = [a * p[0] + b * p[1] - c, a * q[0] + b * q[1] - c]
    const out: P[] = u >= 0 ? [p] : []
    if (u >= 0 !== v >= 0)
      out.push([p[0] + ((q[0] - p[0]) * u) / (u - v), p[1] + ((q[1] - p[1]) * u) / (u - v)])
    return out
  })
// Oak blocks in herringbone, their points running from the hearth to the far wall.
function floorOf(f: Form) {
  f.use('plaster', 0x2c211a)
  deck(
    f,
    [[E, N - 0.1], [W - 0.1, N - 0.1], [W - 0.1, S], ...arc(0).reverse(), [E, S]],
    y0 - 0.03,
    y0 - 0.003,
  )
  // Blocks five times as long as wide, on a grid turned by 45 degrees. Each row holds one lying
  // block and five standing ones, and the next row starts one step further.
  const [n, wide] = [5, 0.072]
  const k = Math.SQRT1_2 * wide
  const at = (u: number, v: number): P => [W + k * (u - v), N + k * (u + v)]
  const sweep = arc(0.03, 8)
  const put = (u: number, v: number, lying: boolean) => {
    const g = 0.017
    const [l, d] = lying ? [n, 1] : [1, n]
    let line: P[] = [
      at(u + g, v + g),
      at(u + l - g, v + g),
      at(u + l - g, v + d - g),
      at(u + g, v + d - g),
    ]
    line = clip(clip(clip(clip(line, 1, 0, W), -1, 0, -E), 0, 1, N - 0.1), 0, -1, -S - 0.36)
    if (line.length < 3) return
    const m = line.reduce((s, p) => s + p[0] / line.length, 0)
    // Beside the bow they stop at the straight wall.
    if (m > bow.from || m < bow.to) line = clip(line, 0, -1, -S)
    if (line.length < 3) return
    // In the bow the blocks stop along the curve of its wall.
    if (line.some((p) => p[1] > S))
      for (let i = 1; i < sweep.length; i++) {
        const [[x, z], [X, Z]] = [sweep[i - 1], sweep[i]]
        const s = Math.sign(X - x)
        line = clip(line, (Z - z) * s, (x - X) * s, ((Z - z) * x + (x - X) * z) * s)
        if (line.length < 3) return
      }
    const area = line.reduce((s, p, i) => {
      const q = line[(i + 1) % line.length]
      return s + p[0] * q[1] - q[0] * p[1]
    }, 0)
    if (area > 0) line.reverse()
    f.use('oak', 0x7b5d40, f.vary(0.13))
    f.board([1, 0, lying ? 1 : -1], () => {
      for (let i = 1; i < line.length - 1; i++)
        f.tri(
          [line[0][0], y0, line[0][1]],
          [line[i][0], y0, line[i][1]],
          [line[i + 1][0], y0, line[i + 1][1]],
        )
    })
  }
  const reach = Math.ceil((E - W + S - N) / k)
  for (let i = -reach; i < reach; i++)
    for (let m = -8; m <= 8; m++) {
      const [x, z] = at(i + 2 * n * m, i)
      if (x > W - 0.8 && x < E + 0.8 && z > N - 1 && z < S + 1) {
        put(i + 2 * n * m, i, true)
        put(i + 2 * n * m, i - 2 * n + 1, false)
      }
    }
}
// Striped paper: broad pale bands and narrow dark ones, edged with a thin line.
const paper = [
  [0.062, 0xa99a80],
  [0.007, 0x5e4c3a],
  [0.012, 0x8f7d63],
  [0.044, 0x6a5643],
  [0.012, 0x8f7d63],
  [0.007, 0x5e4c3a],
] as const
const pitch = paper.reduce((s, [w]) => s + w, 0)
function stripes(f: Form, l: number, r: number, low: number, high: number, z = 0) {
  for (let k = Math.floor(l / pitch); k * pitch < r; k++) {
    let x = k * pitch
    for (const [w, hex] of paper) {
      const [a, b] = [Math.max(l, x), Math.min(r, x + w)]
      x += w
      if (b - a < 1e-4) continue
      f.use('plaster', hex)
      f.quad([a, low, z], [b, low, z], [b, high, z], [a, high, z])
    }
  }
}
const top = room.ceiling
// Inner faces, each from left to right for someone in the room.
const from = (f: Form, a: P, b: P, fn: (long: number) => void) => facing(f, a, b, fn)
function skirting(f: Form, l: number, r: number) {
  f.use('oak', deep)
  f.board([1, 0, 0], () => f.box((l + r) / 2, y0, 0.01, r - l, 0.13, 0.02, 0.006))
}
function cornice(f: Form, l: number, r: number) {
  f.use('oak', deep, 1.2)
  f.board([1, 0, 0], () => f.box((l + r) / 2, top - 0.05, 0.012, r - l, 0.05, 0.025, 0.006))
}
function walls(f: Form) {
  // East, with the hearth. Seen from the room north is at the left.
  from(f, [E, N], [E, S], (long) => {
    stripes(f, 0, long, y0, top)
    skirting(f, 0, long)
    cornice(f, 0, long)
  })
  // North: wide doors to the workshop, shut.
  from(f, [W, N], [E, N], (long) => {
    const [a, b] = [-7.18 - W, -4.53 - W]
    for (const [l, r] of [
      [0, a],
      [b, long],
    ]) {
      stripes(f, l, r, y0, top)
      skirting(f, l, r)
    }
    stripes(f, a, b, 2.45, top)
    cornice(f, 0, long)
    f.use('plaster', 0x1d1916)
    f.quad([a, y0, -0.055], [b, y0, -0.055], [b, 2.46, -0.055], [a, 2.46, -0.055])
    for (let i = 0; i < 4; i++)
      leaf(f, a + ((b - a) * i) / 4, a + ((b - a) * (i + 1)) / 4, y0, 2.37, -0.03, i === 1)
    f.use('oak', oak)
    f.board([1, 0, 0], () => f.box((a + b) / 2, 2.37, 0, b - a + 0.16, 0.09, 0.05, 0.006))
    f.board([0, 1, 0], () => {
      for (const x of [a - 0.04, b + 0.04]) f.box(x, y0, 0, 0.08, 2.25, 0.05, 0.006)
    })
  })
  // West, with the way in from the passage.
  from(f, [W, S], [W, N], (long) => {
    const [a, b] = [S - room.door[1], S - room.door[0]]
    stripes(f, 0, a, y0, top)
    stripes(f, b, long, y0, top)
    stripes(f, a, b, room.doorTop, top)
    skirting(f, 0, a - 0.08)
    cornice(f, 0, long)
    casing(f, a, b)
  })
  from(f, [W - 0.1, N], [W - 0.1, passage.south], () => casing(f, room.door[0] - N, room.door[1] - N))
  // South, on both sides of the window and over it.
  from(f, [E, S], [W, S], (long) => {
    const [a, b] = [E - bow.from, E - bow.to]
    for (const [l, r] of [
      [0, a],
      [b, long],
    ]) {
      stripes(f, l, r, y0, top)
      skirting(f, l, r)
    }
    f.use('oak', oak, 1.1)
    f.board([1, 0, 0], () => f.box((a + b) / 2, head, 0.005, b - a + 0.1, top - head, 0.06, 0.006))
    f.board([0, 1, 0], () => {
      for (const x of [a - 0.03, b + 0.03]) f.box(x, y0, 0.0, 0.07, head - y0, 0.05, 0.006)
    })
    cornice(f, 0, long)
  })
}
// Oak lining of a doorway through the thin wall behind it.
function casing(f: Form, a: number, b: number) {
  f.use('oak', oak)
  f.board([0, 1, 0], () => {
    for (const [x, w] of [
      [a - 0.035, 0.07],
      [b + 0.035, 0.07],
    ])
      f.box(x, y0, 0.004, w, room.doorTop - y0 + 0.07, 0.03, 0.006)
    for (const x of [a, b]) f.box(x, y0, -0.05, 0.02, room.doorTop - y0, 0.1)
  })
  f.board([1, 0, 0], () => {
    f.box((a + b) / 2, room.doorTop, 0.004, b - a, 0.07, 0.03, 0.006)
    f.box((a + b) / 2, room.doorTop - 0.02, -0.05, b - a, 0.02, 0.1)
  })
}
// Broad pale boards with dark gaps, running from the workshop to the window.
function ceilingOf(f: Form) {
  const n = 18
  const w = (E - W) / n
  f.use('plaster', 0x2d241d)
  f.quad([W, top + 0.012, N], [E, top + 0.012, N], [E, top + 0.012, S + 0.1], [W, top + 0.012, S + 0.1])
  for (let i = 0; i < n; i++) {
    f.use('oak', 0xa39480, f.vary(0.07))
    f.board([0, 0, 1], () => f.box(W + (i + 0.5) * w, top, (N + S) / 2, w - 0.012, 0.02, S - N, 0.004))
  }
}
const [sill, bar, head] = [0.82, 2.46, 3.08]
// A shallow bow of three lights. The middle one opens in two leaves of small leaded panes.
function bowWindow(f: Form) {
  const line = arc(0, 24)
  const at = (x: number): P => {
    const u = (x - (bow.from + bow.to) / 2) / ((bow.from - bow.to) / 2)
    return [x, S + 0.02 + bow.sag * (1 - u * u)]
  }
  const along = (y: number, tall: number, thick: number, out: number, hex: number) => {
    for (let i = 1; i < line.length; i++)
      from(f, line[i - 1], line[i], (long) => {
        f.use('oak', hex)
        f.board([1, 0, 0], () => f.box(long / 2, y, out, long + 0.004, tall, thick, 0.004))
        if (y < sill) return
        f.use('stucco', cream)
        f.box(long / 2, y - 0.003, out - thick / 2 - 0.004, long + 0.006, tall + 0.006, 0.014, 0.003)
      })
  }
  // Below the sill: skirting, a striped band and a broad rail. The outside is of brick.
  along(y0, 0.13, 0.05, 0, deep)
  along(y0 + 0.44, sill - y0 - 0.44, 0.07, 0, oak)
  along(bar, 0.075, 0.08, 0, oak)
  along(head - 0.04, 0.06, 0.08, 0, oak)
  let run = 0
  for (let i = 1; i < line.length; i++)
    from(f, line[i - 1], line[i], (long) => {
      f.at(-run, 0, 0, 0, () => stripes(f, run, run + long, y0 + 0.1, y0 + 0.46, -0.01))
      run += long
      f.use('stucco', 0x9a917f)
      f.box(long / 2, sill - 0.05, -0.12, long + 0.02, 0.06, 0.14)
    })
  const outer = arc(0.03, 8).map(([x, z]): P => [x, z + 0.13])
  for (let i = 1; i < outer.length; i++)
    from(f, outer[i], outer[i - 1], (long) => brickwork(f, 0, long, -0.06, sill - 0.05))
  const posts: [number, number][] = [
    [bow.from - 0.04, 0.08],
    [bow.posts[0], 0.13],
    [(bow.posts[0] + bow.posts[1]) / 2, 0.075],
    [bow.posts[1], 0.13],
    [bow.to + 0.04, 0.08],
  ]
  posts.forEach(([x, w], i) => {
    const [a, b] = [at(x + 0.05), at(x - 0.05)]
    f.use('oak', oak)
    f.at(at(x)[0], 0, at(x)[1], (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, () => {
      const tall = (i === 2 ? bar : head) - sill
      f.board([0, 1, 0], () => f.box(0, sill, 0, w, tall, 0.095, 0.01))
      f.use('stucco', cream)
      f.box(0, sill, -0.052, w + 0.006, tall, 0.014, 0.003)
    })
  })
  // Glass between two places on the bow, flat from post to post.
  const light = (l: number, r: number, low: number, high: number, plain: boolean) =>
    from(f, at(l), at(r), (long) => {
      if (plain) {
        for (const s of both) {
          f.use('pane', 0x8d9794)
          const [a, b] = s > 0 ? [0, long] : [long, 0]
          f.quad([a, low, 0.002 * s], [b, low, 0.002 * s], [b, high, 0.002 * s], [a, high, 0.002 * s])
        }
        return
      }
      leadedPane(f, 0.02, long - 0.02, low, high, 0, 0.29, 0.13, true)
      f.use('oak', oak, 1.05)
      f.board([0, 1, 0], () => {
        for (const x of [0.018, long - 0.018]) f.box(x, low, 0, 0.036, high - low, 0.05, 0.005)
      })
    })
  const [p, q] = bow.posts
  const m = (p + q) / 2
  light(bow.from - 0.07, p + 0.06, sill, bar, true)
  light(p - 0.06, m + 0.035, sill, bar, false)
  light(m - 0.035, q + 0.06, sill, bar, false)
  light(q - 0.06, bow.to + 0.07, sill, bar, true)
  light(bow.from - 0.07, p + 0.06, bar + 0.07, head - 0.04, true)
  light(p - 0.06, q + 0.06, bar + 0.07, head - 0.04, true)
  light(q - 0.06, bow.to + 0.07, bar + 0.07, head - 0.04, true)
  // The side lights open in two leaves that meet in the middle, as the river side shows.
  for (const [l, r] of [
    [bow.from, p],
    [q, bow.to],
  ]) {
    const x = (l + r) / 2
    const [c, d] = [at(x + 0.05), at(x - 0.05)]
    f.use('oak', oak, 1.1)
    f.at(at(x)[0], 0, at(x)[1], (Math.atan2(d[1] - c[1], d[0] - c[0]) * 180) / Math.PI, () => {
      f.board([0, 1, 0], () => f.box(0, sill, 0, 0.07, head - sill, 0.06, 0.008))
      f.use('stucco', cream)
      f.box(0, sill, -0.034, 0.076, head - sill, 0.012, 0.003)
    })
  }
  // The underside of the lintel.
  f.use('plaster', 0x8d7d68)
  deck(f, [[bow.from, S - 0.02], ...line, [bow.to, S - 0.02]], head + 0.015, head + 0.03)
}
// Pale glazed bricks of the hearth, laid one by one.
function bricks(f: Form, l: number, r: number, low: number, high: number) {
  const course = 0.062
  const n = Math.max(1, Math.round((high - low) / course)),
    tall = (high - low) / n
  f.use('plaster', 0x7d7466)
  f.quad([l, low, -0.004], [r, low, -0.004], [r, high, -0.004], [l, high, -0.004])
  for (let j = 0; j < n; j++) {
    const w = 0.215
    const shift = (j % 2) * w * 0.5
    for (let x = l - shift; x < r; x += w) {
      const [a, b] = [Math.max(l, x + 0.003), Math.min(r, x + w - 0.003)]
      if (b - a < 0.012) continue
      const [c, d] = [low + j * tall + 0.003, low + (j + 1) * tall - 0.003]
      f.use('stucco', pale[Math.floor(4 * f.random())], f.vary(0.05))
      const z = 0.001 * f.random()
      f.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z])
      f.quad([a, d, z], [b, d, z], [b, d, -0.005], [a, d, -0.005])
      f.quad([a, c, -0.005], [b, c, -0.005], [b, c, z], [a, c, z])
    }
  }
}
function hearth(f: Form) {
  const front = room.hearth.front
  const deepness = E - front
  const [[a, b], [c, d]] = room.hearth.piers
  const mantel = y0 + 1.36
  // x runs south along the wall and z out into the room.
  f.at(E, 0, 0, 90, () => {
    for (const [l, r] of [
      [a, b],
      [c, d],
    ]) {
      f.at(0, 0, deepness, 0, () => bricks(f, l, r, y0, mantel))
      f.at(l, 0, 0, 90, () => bricks(f, 0, deepness, y0, mantel))
      f.at(r, 0, deepness, -90, () => bricks(f, 0, deepness, y0, mantel))
      f.use('stucco', chalk, 1.04)
      f.box(
        (l + r) / 2 + (l === a ? -0.09 : 0.09),
        mantel,
        deepness / 2 + 0.03,
        r - l + 0.22,
        0.13,
        deepness + 0.06,
        0.012,
      )
    }
    // Firebox: brick floor and back, and the shadow under the hood.
    f.at(0, 0, 0.012, 0, () => bricks(f, b, c, y0, mantel + 0.13))
    f.use('stucco', chalk)
    f.box((b + c) / 2, y0, deepness / 2, c - b, 0.05, deepness, 0.004)
    f.use('oak', deep)
    f.box((b + c) / 2, mantel + 0.1, deepness / 2 + 0.02, c - b, 0.03, deepness, 0.004)
    // The apron before it, bordered with bricks on edge.
    const n = 24
    for (let i = 0; i < n; i++) {
      f.use('stucco', pale[Math.floor(4 * f.random())], f.vary(0.07))
      f.box(
        a - 0.14 + ((i + 0.5) * (d - a + 0.24)) / n,
        y0,
        deepness + 0.09,
        (d - a + 0.24) / n - 0.006,
        0.045,
        0.18,
        0.012,
      )
    }
    hood(f, b, c, deepness)
    showcase(f, a, d + 0.22, deepness, mantel + 0.13)
  })
}
// A white metal hood: a box, a lip that turns out over the fire, and a ridge with two scrolls.
function hood(f: Form, l: number, r: number, z: number) {
  const m = (l + r) / 2
  f.use('metal', 0x9d978b)
  f.box(m, y0 + 0.87, z / 2 - 0.01, r - l - 0.02, 0.2, z - 0.02, 0.008)
  const [a, b] = [y0 + 0.89, y0 + 0.66]
  const lip = (s: number): XYZ[] => [
    [l + 0.01, a, z - 0.02 + s],
    [l + 0.05, b, z + 0.11 + s],
    [r + 0.08, b, z + 0.11 + s],
    [r - 0.01, a, z - 0.02 + s],
  ]
  const [A, B, C, D] = lip(0.004)
  f.quad(A, B, C, D)
  const [e, g, i, k] = lip(-0.004)
  f.quad(k, i, g, e)
  f.tube([B, C], 0.007, 6)
  const [p, q] = [y0 + 1.07, y0 + 1.28]
  f.quad([l + 0.02, p, z - 0.04], [r - 0.02, p, z - 0.04], [m + 0.04, q, 0.1], [m - 0.04, q, 0.1])
  f.tri([l + 0.02, p, 0.02], [l + 0.02, p, z - 0.04], [m - 0.04, q, 0.1])
  f.tri([r - 0.02, p, z - 0.04], [r - 0.02, p, 0.02], [m + 0.04, q, 0.1])
  f.use('metal', 0x6f6a60)
  for (const s of both) {
    const line = Array.from({ length: 22 }, (_, j): XYZ => {
      const u = j / 21
      const x = m + s * (0.05 + (0.5 * (r - l) - 0.12) * u)
      return [x, q + 0.03 - 0.19 * u + 0.018 * Math.sin(u * 14), 0.13 + (z - 0.17) * u]
    })
    f.tube(line, (u) => 0.011 - 0.004 * u, 6)
    const curl = Array.from({ length: 16 }, (_, j): XYZ => {
      const an = (j / 15) * 4.6
      const rr = 0.045 * (1 - j / 20)
      return [m + s * (0.06 + rr * Math.sin(an)), q + 0.045 + rr * Math.cos(an), 0.12]
    })
    f.tube(curl, 0.007, 6)
  }
  f.at(0, 0, 0.1, 0, () =>
    f.lathe(
      m,
      0,
      [
        [q, 0.03],
        [q + 0.03, 0.014],
        [q + 0.06, 0.024],
        [q + 0.12, 0.004],
      ],
      10,
    ),
  )
}
// The long glazed case on the mantel, with three lights in front.
function showcase(f: Form, l: number, r: number, z: number, low: number) {
  const [tall, d] = [0.36, z - 0.02]
  f.use('oak', deep, 1.15)
  f.board([1, 0, 0], () => {
    f.box((l + r) / 2, low, d / 2 + 0.01, r - l, 0.028, d, 0.005)
    f.box((l + r) / 2, low + tall - 0.028, d / 2 + 0.01, r - l + 0.02, 0.028, d + 0.02, 0.006)
  })
  f.box(l + 0.012, low + 0.028, d / 2, 0.024, tall - 0.056, d - 0.01)
  f.box(r - 0.012, low + 0.028, d / 2, 0.024, tall - 0.056, d - 0.01)
  f.use('oak', 0x6d5642)
  f.quad([l, low, 0.01], [r, low, 0.01], [r, low + tall, 0.01], [l, low + tall, 0.01])
  const at = [l, l + 0.41, l + 0.78, l + 1.19, r]
  f.use('oak', deep, 1.3)
  f.board([0, 1, 0], () => {
    for (const x of at)
      f.box(
        Math.min(r - 0.016, Math.max(l + 0.016, x)),
        low + 0.028,
        d,
        0.032,
        tall - 0.056,
        0.026,
        0.005,
      )
  })
  // Cups and a jug behind the glass, seen only as pale upright forms.
  f.use('glaze', 0xb7b1a4)
  for (const [x, w, y] of [
    [0.12, 0.04, 0.17],
    [0.24, 0.05, 0.2],
    [0.51, 0.05, 0.14],
    [0.65, 0.045, 0.18],
    [0.9, 0.06, 0.15],
    [1.06, 0.045, 0.19],
  ])
    f.lathe(
      l + x,
      d * 0.5,
      [
        [low + 0.028, w * 0.7],
        [low + 0.04, w * 0.6],
        [low + 0.03 + y * 0.6, w],
        [low + 0.03 + y, w * 0.8],
        [low + 0.03 + y, w * 0.7],
      ],
      16,
    )
  f.use('pane', 0x8a9290)
  f.quad(
    [l + 0.03, low + 0.028, d],
    [r - 0.03, low + 0.028, d],
    [r - 0.03, low + tall - 0.028, d],
    [l + 0.03, low + tall - 0.028, d],
  )
  // Glasses along the top.
  f.use('glass', 0xa9aea6)
  for (const [x, y] of [
    [0.13, 0.1],
    [0.98, 0.13],
  ])
    f.lathe(
      l + x,
      d * 0.6,
      [
        [low + tall, 0.035],
        [low + tall + 0.02, 0.03],
        [low + tall + y, 0.042],
        [low + tall + y, 0.038],
      ],
      14,
    )
  f.use('glaze', 0xa79d8b)
  f.lathe(
    l + 0.6,
    d * 0.45,
    [
      [low + tall, 0.06],
      [low + tall + 0.05, 0.085],
      [low + tall + 0.16, 0.075],
      [low + tall + 0.25, 0.1],
      [low + tall + 0.25, 0.09],
    ],
    20,
  )
}
// The dark cabinet beside the hearth: a canted side, a drawer, and a door with a raised lozenge.
function cabinet(f: Form) {
  const [l, m, r, z] = [12.46, 12.78, 13.28, 0.31]
  const high = y0 + 1.1
  f.at(E, 0, 0, 90, () => {
    f.use('oak', deep)
    const plan: P[] = [
      [l, 0.02],
      [r, 0.02],
      [r, z],
      [m, z],
      [l, 0.14],
    ]
    deck(f, plan, y0 + 0.05, high - 0.03)
    f.use('oak', deep, 0.8)
    deck(
      f,
      plan.map(([x, d]): P => [x, Math.max(0, d - 0.025)]),
      y0,
      y0 + 0.05,
    )
    f.use('oak', deep, 1.25)
    deck(
      f,
      [
        [l - 0.02, 0],
        [r + 0.02, 0],
        [r + 0.02, z + 0.025],
        [m - 0.01, z + 0.025],
        [l - 0.02, 0.15],
      ],
      high - 0.03,
      high,
    )
    f.at(0, 0, z, 0, () => front(f, m, r, high))
    const long = Math.hypot(m - l, z - 0.14)
    f.at(l, 0, 0.14, (Math.atan2(z - 0.14, m - l) * 180) / Math.PI, () => front(f, 0, long, high, false))
    // A dish on its stand, and a small round box.
    f.use('glaze', 0x8b7f6c)
    f.at(r - 0.2, high + 0.13, 0.16, 0, () => {
      f.at(
        0,
        0,
        0,
        0,
        () =>
          f.lathe(
            0,
            0,
            [
              [0, 0.02],
              [0.004, 0.085],
              [0.016, 0.125],
              [0.02, 0.125],
              [0.01, 0.08],
              [0.008, 0],
            ],
            28,
          ),
        Math.PI / 2 - 0.2,
      )
    })
    f.use('oak', deep)
    f.box(r - 0.2, high, 0.15, 0.1, 0.014, 0.08, 0.004)
    f.use('glaze', 0xc6c0b2)
    f.lathe(
      r - 0.33,
      0.27,
      [
        [high, 0.02],
        [high + 0.02, 0.036],
        [high + 0.045, 0.03],
        [high + 0.06, 0.004],
      ],
      16,
    )
  })
}
function front(f: Form, l: number, r: number, high: number, mounts = true) {
  const [a, b] = [l + 0.05, r - 0.05]
  // A dark drawer with a pale handle.
  f.use('glaze', 0x1d1815)
  f.box((l + r) / 2, high - 0.21, 0.004, r - l - 0.04, 0.16, 0.014, 0.004)
  const [low, up] = [y0 + 0.3, high - 0.26]
  f.use('oak', oak, 0.95)
  f.board([0, 1, 0], () => {
    for (const x of [a, b]) f.box(x, low, 0.008, 0.045, up - low, 0.024, 0.006)
  })
  f.board([1, 0, 0], () => {
    for (const y of [low, up - 0.045]) f.box((l + r) / 2, y, 0.009, b - a, 0.045, 0.024, 0.006)
  })
  // The panel rises to its middle in four slopes.
  const [L, R, B, T] = [a + 0.03, b - 0.03, low + 0.05, up - 0.05]
  const [x, y] = [(L + R) / 2, (B + T) / 2]
  const tip: XYZ[] = [
    [x - 0.05, y - 0.08, 0.03],
    [x + 0.05, y - 0.08, 0.03],
    [x + 0.05, y + 0.08, 0.03],
    [x - 0.05, y + 0.08, 0.03],
  ]
  const edge: XYZ[] = [
    [L, B, 0.002],
    [R, B, 0.002],
    [R, T, 0.002],
    [L, T, 0.002],
  ]
  f.use('oak', oak, 1.05)
  for (let i = 0; i < 4; i++) f.quad(edge[i], edge[(i + 1) % 4], tip[(i + 1) % 4], tip[i])
  f.quad(tip[0], tip[1], tip[2], tip[3])
  if (!mounts) return
  f.use('metal', 0xa49a86)
  const hook = Array.from({ length: 14 }, (_, i): XYZ => {
    const an = -0.6 + (i / 13) * 4.4
    return [x + 0.022 * Math.cos(an), high - 0.13 + 0.05 * Math.sin(an), 0.03]
  })
  f.tube(hook, 0.008, 7)
  f.use('oak', deep, 1.3)
  for (const [u, v] of [
    [0, 0],
    [0, 0.05],
    [0, -0.05],
    [0.032, 0.026],
    [-0.032, 0.026],
    [0.032, -0.026],
    [-0.032, -0.026],
  ])
    f.at(x + u, y + v, 0.03, 0, () =>
      f.at(
        0,
        0,
        0,
        0,
        () =>
          f.lathe(
            0,
            0,
            [
              [0, 0.019],
              [0.006, 0.017],
              [0.012, 0.008],
              [0.014, 0.001],
            ],
            12,
          ),
        Math.PI / 2,
      ),
    )
}
// The low pale stand on the other side, with an open shelf over its door.
function shelf(f: Form) {
  const [l, r, z] = [14.63, 15.12, 0.27]
  f.at(E, 0, 0, 90, () => {
    f.use('oak', 0x82684c)
    f.board([1, 0, 0], () => {
      for (const y of [y0 + 0.06, y0 + 0.79, y0 + 1.05])
        f.box((l + r) / 2, y, z / 2, r - l, 0.03, z, 0.006)
      f.box((l + r) / 2, y0, z / 2 - 0.01, r - l - 0.04, 0.06, z - 0.04)
    })
    f.board([0, 1, 0], () => {
      for (const x of [l + 0.012, r - 0.012]) f.box(x, y0 + 0.09, z / 2, 0.024, 0.96, z - 0.01, 0.004)
      f.box((l + r) / 2, y0 + 0.09, z - 0.02, r - l - 0.05, 0.7, 0.024, 0.005)
      for (const x of [l + 0.05, r - 0.05]) f.box(x, y0 + 0.11, z - 0.004, 0.05, 0.66, 0.02, 0.005)
    })
    f.board([1, 0, 0], () => {
      for (const y of [y0 + 0.11, y0 + 0.72])
        f.box((l + r) / 2, y, z - 0.004, r - l - 0.1, 0.05, 0.02, 0.005)
    })
    f.use('oak', deep)
    f.quad([l, y0 + 0.8, 0.012], [r, y0 + 0.8, 0.012], [r, y0 + 1.05, 0.012], [l, y0 + 1.05, 0.012])
    f.use('glaze', 0x4e4438)
    f.lathe(
      l + 0.2,
      z / 2,
      [
        [y0 + 1.08, 0.04],
        [y0 + 1.11, 0.035],
        [y0 + 1.22, 0.062],
        [y0 + 1.32, 0.05],
        [y0 + 1.38, 0.028],
        [y0 + 1.38, 0.02],
      ],
      20,
    )
  })
}
function rug(f: Form) {
  const [l, r, n, s] = room.rug
  const flat = (a: number, b: number, c: number, d: number, y: number, hex: number) => {
    f.use('drugget', hex)
    f.box((a + b) / 2, y0, (c + d) / 2, b - a, y, d - c, 0.003)
  }
  flat(l, r, n, s, 0.01, 0x2f2622)
  flat(l + 0.05, r - 0.05, n + 0.05, s - 0.05, 0.0112, 0x8b7657)
  flat(l + 0.2, r - 0.2, n + 0.2, s - 0.2, 0.0124, 0x2f2622)
  flat(l + 0.23, r - 0.23, n + 0.23, s - 0.23, 0.0136, 0x5c4336)
}
const cut = (w: number, d: number, c: number): P[] => [
  [-w + c, -d],
  [w - c, -d],
  [w, -d + c],
  [w, d - c],
  [w - c, d],
  [-w + c, d],
  [-w, d - c],
  [-w, -d + c],
]
// The table with its corners cut off, on one broad foot.
function tableOf(f: Form) {
  const [w, d] = [t.wide / 2, t.long / 2]
  const y = y0 + 0.014
  f.at(t.x, 0, t.z, 0, () => {
    f.use('oak', 0x8b6d4d)
    f.board([0, 0, 1], () => deck(f, cut(w, d, 0.2), y + t.top - 0.03, y + t.top))
    f.use('oak', oak)
    f.board([0, 0, 1], () => deck(f, cut(w - 0.05, d - 0.05, 0.19), y + t.top - 0.12, y + t.top - 0.03))
    deck(f, cut(0.17, 0.3, 0.06), y + 0.09, y + t.top - 0.12)
    deck(f, cut(0.29, 0.44, 0.1), y, y + 0.09)
    // A cloth of pale linen along the middle, and a stoneware bowl.
    f.use('drugget', 0xa39a87)
    const top = y + t.top + 0.003
    f.quad([-0.25, top, 0.62], [0.25, top, 0.62], [0.25, top, -0.62], [-0.25, top, -0.62])
    f.use('drugget', 0x8c8069)
    for (const s of both) {
      const x = 0.21 * s
      f.quad(
        [x - 0.012, top + 0.001, 0.62],
        [x + 0.012, top + 0.001, 0.62],
        [x + 0.012, top + 0.001, -0.62],
        [x - 0.012, top + 0.001, -0.62],
      )
    }
    f.use('glaze', 0x786a58)
    f.lathe(
      0.06,
      0.1,
      [
        [top, 0.07],
        [top + 0.015, 0.066],
        [top + 0.06, 0.13],
        [top + 0.13, 0.148],
        [top + 0.17, 0.135],
        [top + 0.17, 0.125],
        [top + 0.12, 0.135],
        [top + 0.05, 0.1],
        [top + 0.03, 0],
      ],
      32,
    )
  })
}
// A chair with a broad rounded back, a small opening at its top and an upholstered seat.
function chair(f: Form) {
  const [w, d] = [0.23, 0.22]
  f.use('oak', oak, 0.9)
  f.board([0, 1, 0], () => {
    for (const s of both) {
      f.bar([s * (w - 0.02), 0, d + 0.01], [s * (w - 0.02), 0.42, d - 0.02], 0.038, 0.038)
      f.bar([s * (w - 0.03), 0, -d - 0.07], [s * (w - 0.025), 0.44, -d + 0.01], 0.036, 0.044)
    }
    f.at(
      0,
      0.44,
      -d + 0.005,
      0,
      () => {
        const n = 14
        const arch = Array.from({ length: n + 1 }, (_, i): number[] => {
          const a = (i / n) * Math.PI
          return [(w - 0.005) * Math.cos(a), 0.36 + 0.13 * Math.sin(a) ** 0.8]
        })
        const slot = [
          [-0.05, 0.3],
          [0.05, 0.3],
          [0.05, 0.38],
          [0.035, 0.41],
          [-0.035, 0.41],
          [-0.05, 0.38],
        ]
        f.slab([[-w + 0.02, 0], [w - 0.02, 0], ...arch], -0.013, 0.026, [slot], true)
        f.use('oak', oak, 1.1)
        f.tube(
          [
            [-w + 0.02, 0, 0] as XYZ,
            ...[...arch].reverse().map(([x, y]): XYZ => [x, y, 0]),
            [w - 0.02, 0, 0] as XYZ,
          ],
          0.018,
          8,
        )
      },
      -0.16,
    )
  })
  f.use('oak', oak, 0.9)
  f.board([1, 0, 0], () => {
    for (const s of both) {
      f.box(0, 0.375, s * (d - 0.025), 2 * w - 0.05, 0.06, 0.024, 0.005)
      f.box(s * (w - 0.02), 0.375, 0, 0.024, 0.06, 2 * d - 0.05, 0.005)
    }
  })
  const n = 7
  const crown = (x: number, z: number) => 0.437 + 0.035 * (1 - (x / w) ** 4) * (1 - (z / d) ** 4)
  f.use('drugget', 0x6f5b46)
  for (let i = 0; i < n; i++)
    for (let k = 0; k < n; k++) {
      const [a, b, c, e] = [
        -w + (2 * w * i) / n,
        -w + (2 * w * (i + 1)) / n,
        -d + (2 * d * k) / n,
        -d + (2 * d * (k + 1)) / n,
      ]
      f.quad([a, crown(a, e), e], [b, crown(b, e), e], [b, crown(b, c), c], [a, crown(a, c), c])
    }
}
// A wooden ring hung from a bundle of rods, with pale shades below it.
function lamp(f: Form) {
  const [x, z, y, r] = [-5.94, 13.95, y0 + 1.93, 0.34]
  f.at(x, 0, z, 0, () => {
    f.use('oak', deep, 1.2)
    f.lathe(
      0,
      0,
      [
        [y - 0.03, r - 0.035],
        [y - 0.03, r],
        [y, r + 0.012],
        [y + 0.04, r + 0.004],
        [y + 0.04, r - 0.035],
        [y - 0.03, r - 0.035],
      ],
      40,
    )
    f.use('oak', deep)
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * Math.PI
      f.bar(
        [0.075 * Math.cos(a), top - 0.32, 0.075 * Math.sin(a)],
        [0.075 * Math.cos(a), top, 0.075 * Math.sin(a)],
        0.02,
      )
    }
    f.lathe(
      0,
      0,
      [
        [top - 0.35, 0.0],
        [top - 0.35, 0.1],
        [top - 0.32, 0.1],
        [top - 0.32, 0],
      ],
      20,
    )
    f.use('metal', iron)
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) / 6) * 2 * Math.PI
      f.tube(
        [
          [0.08 * Math.cos(a), top - 0.34, 0.08 * Math.sin(a)],
          [(r - 0.02) * Math.cos(a), y + 0.03, (r - 0.02) * Math.sin(a)],
        ],
        0.005,
        5,
      )
    }
    // The shallow bowl in the middle and square shades round it.
    f.use('glass', 0xb5b2a4)
    f.lathe(
      0,
      0,
      [
        [y - 0.1, 0],
        [y - 0.095, 0.12],
        [y - 0.06, 0.22],
        [y - 0.02, 0.27],
        [y - 0.015, 0.27],
      ],
      32,
    )
    for (let i = 0; i < 8; i++)
      f.at(r * Math.sin((i * Math.PI) / 4), y - 0.16, r * Math.cos((i * Math.PI) / 4), -45 * i, () => {
        f.use('plaster', 0xbfb8a6)
        const [w, v, tall] = [0.06, 0.04, 0.125]
        const low: XYZ[] = [
          [-w, 0, w],
          [w, 0, w],
          [w, 0, -w],
          [-w, 0, -w],
        ]
        const high: XYZ[] = [
          [-v, tall, v],
          [v, tall, v],
          [v, tall, -v],
          [-v, tall, -v],
        ]
        for (let k = 0; k < 4; k++) {
          const j = (k + 1) % 4
          f.quad(low[k], low[j], high[j], high[k])
          f.quad(low[j], low[k], high[k], high[j])
        }
      })
  })
}
// From the porch to the dining room: white plaster, clay tiles and shut doors.
function passageOf(f: Form) {
  const { west, south } = passage
  const [e, n, high] = [W - 0.1, N, 2.75]
  const flat = (l: number, r: number, low: number, up: number) => {
    f.use('plaster', 0xb0a692)
    if (r - l > 0.001) f.quad([l, low, 0], [r, low, 0], [r, up, 0], [l, up, 0])
  }
  const wallOf = (a: P, b: P, gap?: [number, number, number]) =>
    from(f, a, b, (long) => {
      if (gap) {
        flat(0, gap[0], y0, high)
        flat(gap[1], long, y0, high)
        flat(gap[0], gap[1], gap[2], high)
      } else flat(0, long, y0, high)
      f.use('oak', deep)
      for (const [l, r] of gap
        ? [
            [0, gap[0] - 0.07],
            [gap[1] + 0.07, long],
          ]
        : [[0, long]])
        if (r - l > 0.02) f.box((l + r) / 2, y0, 0.008, r - l, 0.12, 0.016, 0.004)
    })
  wallOf([west, n], [e, n], [porch.door[0] - west, porch.door[1] - west, porch.head])
  wallOf([west, south], [west, n])
  wallOf([e, south], [west, south])
  wallOf([e, n], [e, south], [room.door[0] - n, room.door[1] - n, room.doorTop])
  // The door to the kitchen, shut.
  from(f, [e, south], [west, south], () => {
    leaf(f, 0.12, 0.9, y0, 2.15, 0.012, false)
    f.use('oak', oak)
    for (const x of [0.08, 0.94]) f.box(x, y0, 0.01, 0.07, 2.1, 0.05, 0.006)
    f.box(0.51, 2.15, 0.01, 0.93, 0.07, 0.05, 0.006)
  })
  f.use('plaster', 0xb0a692, 0.95)
  f.quad([west, high, n], [e, high, n], [e, high, south], [west, high, south])
  const size = 0.16
  f.use('mud', 0x5f554a)
  deck(
    f,
    [
      [west, n - 0.15],
      [e + 0.1, n - 0.15],
      [e + 0.1, south],
      [west, south],
    ],
    y0 - 0.02,
    y0 - 0.003,
  )
  for (let x = west; x < e + 0.1; x += size)
    for (let z = n - 0.15; z < south; z += size) {
      f.use('tile', [0x8a6a55, 0x82634f, 0x91705a, 0x7d6250][Math.floor(4 * f.random())], f.vary(0.06))
      const [a, b] = [Math.min(e + 0.1, x + size - 0.005), Math.min(south, z + size - 0.005)]
      f.quad([x, y0, b], [a, y0, b], [a, y0, z], [x, y0, z])
    }
  // The outer door stands open against the west wall.
  f.at(porch.door[0] - 0.02, 0, wall.main + 0.12, 100, () =>
    leaf(f, 0.02, 0.96, y0, porch.head, 0, false),
  )
}
