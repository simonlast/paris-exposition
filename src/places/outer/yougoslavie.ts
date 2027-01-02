import { Form, type XYZ } from '../cours/form.ts'
import { bush, grassPlot, mound } from '../../plants/gardens.ts'
import { chair } from '../../kit/furniture/index.ts'
import { group } from '../../kit/kit.ts'
import { painting, paper } from '../../kit/paintings.ts'
import outline from './yougoslavie.json' with { type: 'json' }
import { block, deep, floor, half, portal, steps } from './yougoslaviePlan.ts'
import type { P } from './alsace.ts'
import { box, cut, plate, worn } from './espagneTile.ts'
import { shrub } from './shrub.ts'

// The pavilion of the Kingdom of the Serbs, Croats and Slovenes by Stjepan Hribar: a plain
// plastered block under a lantern of windows, with a carved oak door. Sizes come from his working
// drawings, the carving, letters and colours from the plates A47915S and A47916S laid flat.
// The west side has its windows from A45637. The east side and the back follow the drawings alone.
const lime = 0xe9e4d7
const trim = 0xf0ede4
const oak = 0x7d5f43
const carved = 0x6b543e
const dark = 0x4c3d30
const honey = 0xbd9a68
const cream = 0xefeade

// Heights above the ground.
const lintel = floor + 3
const ledge = 1.8
const cornice = 8.65
const sill = 9.03
const head = 10.6
const eave = 11.15
const apex = 13.15

export function yougoslavie() {
  const f = new Form(86)
  walls(f)
  lantern(f)
  roof(f)
  doorway(f)
  entablature(f)
  leaves(f)
  approach(f)
  planting(f)
  return f
}

// The four sides, each with its face on z = 0. The front has the door.
function faces(f: Form, draw: (w: number, side: 0 | 1 | 2 | 3) => void) {
  f.at(0, 0, 0, 0, () => draw(half, 0))
  f.at(half, 0, -deep / 2, -90, () => draw(deep / 2, 1))
  f.at(0, 0, -deep, 180, () => draw(half, 2))
  f.at(-half, 0, -deep / 2, 90, () => draw(deep / 2, 3))
}
// The side windows as built, read on A45637: a little lower than drawn, without a sill, each a
// leaded picture in a wooden frame. The two rearmost stand ajar, hung from the top.
const lights = 5
const pane = { half: 0.4, foot: 1.9, top: 3.56, back: -0.13 }
const light = (i: number) => deep / 2 - 2 - i * 1.02
const ajar = (i: number) => (i > 2 ? 0.13 : 0)
function casement(f: Form, x: number, out: number) {
  const { half: w, foot, top, back } = pane
  const at = (u: number, y: number, z = 0): XYZ => [
    x + u,
    y,
    back + z + (out * (top - y)) / (top - foot),
  ]
  // A dark room behind. No photograph shows the panes of the east side.
  f.use('glass', 0x2b3034)
  f.quad(at(-w, foot, -0.03 - out), at(w, foot, -0.03 - out), at(w, top, -0.03), at(-w, top, -0.03))
  f.use('oak', 0x94877a)
  for (const u of [-w + 0.025, w - 0.025]) f.bar(at(u, foot + 0.01), at(u, top), 0.05, 0.045)
  for (const y of [foot + 0.035, top - 0.03]) f.bar(at(-w, y), at(w, y), 0.05, 0.045)
}
// Their pictures, laid flat out of the plate by tools/yugoslavia_glass.py, north to south.
function casementPictures() {
  const p: number[] = [],
    uv: number[] = [],
    index: number[] = []
  const { half: w, foot, top, back } = pane
  for (let i = 0; i < lights; i++) {
    const n = p.length / 3,
      k = lights - 1 - i,
      out = ajar(i)
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      p.push(light(i) + (2 * u - 1) * (w - 0.04), v ? top - 0.05 : foot + 0.05, back + (v ? 0 : out))
      uv.push((k + 0.01 + 0.98 * u) / lights, v)
    }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  group(-half, 0, -deep / 2, 90, () =>
    paper('yougoslavie-glass', p, uv, index, { tone: 0x6d7378, glaze: true }),
  )
}
function walls(f: Form) {
  faces(f, (w, side) => {
    const holes: P[][] = []
    // Half the width of a door, which crosses the ledge.
    const free = [portal.half - 0.05, 0, 0.75, 0][side]
    if (free) holes.push(box(-free, ledge, free, side ? 3.7 : lintel + 1))
    // Five windows light the hall from each side. They lie towards the front.
    const s = side === 1 ? -1 : 1
    if (side % 2)
      for (let i = 0; i < lights; i++) {
        const x = s * light(i)
        holes.push(box(x - pane.half, pane.foot, x + pane.half, pane.top))
      }
    const soiled = worn(3 + side, 0, [[-w, w, cornice - 0.4, 0.8]])
    cut(
      f,
      [-w, ledge, w, cornice - 0.2],
      holes,
      side % 2 ? 0.16 : 0.2,
      soiled,
      lime,
      undefined,
      'plaster',
    )
    const foot = (l: number, r: number) =>
      cut(
        f,
        [l, 0, r, ledge],
        [],
        0.2,
        (x, y) => (side % 2 ? 0.88 : 0.95) * soiled(x, y),
        lime,
        undefined,
        'plaster',
      )
    if (free) {
      foot(-w - 0.03, -free)
      foot(free, w + 0.03)
      for (const s of [-1, 1]) f.box(s * (free + 0.05), 0, -0.1, 0.1, ledge, 0.19, 0)
    } else foot(-w - 0.03, w + 0.03)
    // The foot stands 3 cm proud, under a weathered edge. Beside the windows it hardly shows.
    f.use('plaster', lime, side % 2 ? 0.88 : 0.8)
    const rise = side % 2 ? 0.09 : 0.022
    const edge = (l: number, r: number) =>
      f.quad([l, ledge, 0.03], [r, ledge, 0.03], [r, ledge + rise, 0], [l, ledge + rise, 0])
    edge(-w - 0.03, -free)
    edge(free, w + 0.03)
    if (side % 2) {
      const [l, r] = [
        Math.min(...holes.flat().map((p) => p[0])),
        Math.max(...holes.flat().map((p) => p[0])),
      ]
      f.use('plaster', trim)
      f.box((l + r) / 2, floor + 3.72, 0.11, r - l + 0.9, 0.16, 0.3, 0.012)
      f.box((l + r) / 2, floor + 3.62, 0.05, r - l + 0.7, 0.1, 0.16, 0.01)
      for (let i = 0; i < lights; i++) casement(f, s * light(i), side === 3 ? ajar(i) : 0)
    }
    if (side === 2) {
      const [l, b, r, t] = [-0.75, 1.35, 0.75, 3.7]
      f.board([0, 1, 0], () => {
        f.use('oak', oak, 0.9)
        for (const q of [-0.375, 0.375]) f.box(q, b, -0.17, 0.73, t - b, 0.05, 0.006)
      })
      f.use('oak', dark)
      f.box(0, b, -0.135, 0.05, t - b, 0.03, 0.005)
      f.use('stone', 0xb9b2a3)
      f.box(0, 0, 0.55, 1.9, b, 1.1, 0.01)
      for (let i = 0; i < 8; i++)
        for (const s of [-1, 1]) f.box(s * (1.1 + 0.3 * i), 0, 0.55, 0.3, b - 0.15 * (i + 1), 1.1, 0.006)
      f.use('plaster', lime, 0.95)
      f.box(0, 0, 1.18, 6.8, b + 0.85, 0.16, 0.012)
    }
  })
}
// Iron sash painted white: `across` by `up` panes, dark within.
function sash(
  f: Form,
  l: number,
  b: number,
  r: number,
  t: number,
  z: number,
  across: number,
  up: number,
) {
  f.use('glass', 0x3a4042)
  f.quad([l, b, z - 0.02], [r, b, z - 0.02], [r, t, z - 0.02], [l, t, z - 0.02])
  f.use('plaster', trim)
  for (let i = 0; i <= across; i++) {
    const w = i % across ? 0.026 : 0.045
    f.box(l + ((r - l) * i) / across + (i ? (i === across ? -w / 2 : 0) : w / 2), b, z, w, t - b, 0.035)
  }
  for (let j = 0; j <= up; j++) {
    const h = j % up ? 0.026 : 0.045
    f.box(
      (l + r) / 2,
      b + ((t - b) * j) / up - (j ? (j === up ? h : h / 2) : 0),
      z + 0.002,
      r - l,
      h,
      0.035,
    )
  }
}

// The heavy cornice with its row of lamps, then thirteen windows by ten under the eaves.
function lantern(f: Form) {
  faces(f, (w, side) => {
    const n = side % 2 ? 10 : 13,
      pitch = 1.056
    const holes = Array.from({ length: n }, (_, i) => {
      const x = (i - (n - 1) / 2) * pitch
      return box(x - 0.4, sill, x + 0.4, head)
    })
    cut(
      f,
      [-w, cornice, w, eave - 0.1],
      holes,
      0.14,
      worn(9 + side, cornice),
      trim,
      undefined,
      'plaster',
    )
    for (const hole of holes) sash(f, hole[0][0], sill, hole[1][0], head, -0.1, 3, 3)
    f.use('plaster', trim)
    f.box(0, sill - 0.045, 0.02, 2 * w + 0.04, 0.04, 0.06, 0.006)
    // Slab of the cornice: dull with rain on its edge.
    const out = 0.38
    f.use('plaster', 0xbdb6a4)
    f.quad(
      [-w - out, cornice - 0.25, out],
      [w + out, cornice - 0.25, out],
      [w + out, cornice - 0.02, out],
      [-w - out, cornice - 0.02, out],
    )
    f.use('plaster', 0xc9c3b3)
    f.quad(
      [-w - out, cornice - 0.02, out],
      [w + out, cornice - 0.02, out],
      [w, cornice + 0.03, 0],
      [-w, cornice + 0.03, 0],
    )
    f.use('oak', dark, 0.62)
    f.quad(
      [-w, cornice - 0.27, 0],
      [w, cornice - 0.27, 0],
      [w + out, cornice - 0.25, out - 0.02],
      [-w - out, cornice - 0.25, out - 0.02],
    )
    f.box(0, cornice - 0.38, 0.03, 2 * w + 0.06, 0.12, 0.06, 0.008)
    f.box(0, cornice - 0.29, 0.31, 2 * w + 0.62, 0.05, 0.04, 0.006)
    // Lamps stand about 26 cm apart all along the front, each in a dark socket.
    if (side !== 0) return
    for (let i = 0; i < 53; i++) {
      const x = (i - 26) * 0.262
      f.use('metal', 0x2c2520)
      f.lathe(
        x,
        0.2,
        [
          [cornice - 0.33, 0.017],
          [cornice - 0.27, 0.02],
        ],
        8,
      )
      f.use('glaze', 0xe6dcc0)
      f.lathe(
        x,
        0.2,
        [
          [cornice - 0.425, 0],
          [cornice - 0.418, 0.016],
          [cornice - 0.395, 0.029],
          [cornice - 0.368, 0.026],
          [cornice - 0.33, 0.014],
        ],
        10,
      )
    }
  })
}
function roof(f: Form) {
  const out = 0.32
  const [X, F, B] = [half + out, out, -deep - out]
  faces(f, (w) => {
    f.use('plaster', trim)
    f.box(0, eave - 0.12, 0.06, 2 * w + 0.24, 0.1, 0.12, 0.01)
    f.box(0, eave - 0.03, out / 2, 2 * (w + out), 0.09, out, 0.012)
    f.use('plaster', trim, 0.98)
    f.box(0, eave + 0.06, out / 2 + 0.03, 2 * (w + out + 0.06), 0.07, out + 0.06, 0.012)
  })
  // Zinc in long sheets with standing seams, as on the neighbours. The drawings give only the slope.
  const y = eave + 0.13,
    top: XYZ = [0, apex, -deep / 2],
    corners: XYZ[] = [
      [-X - 0.05, y, F + 0.05],
      [X + 0.05, y, F + 0.05],
      [X + 0.05, y, B - 0.05],
      [-X - 0.05, y, B - 0.05],
    ]
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4]
    f.use('zinc', 0x8d9296)
    f.tri(a, b, top)
    const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.65)
    const mix = (p: XYZ, q: XYZ, t: number): XYZ => [
      p[0] + (q[0] - p[0]) * t,
      p[1] + (q[1] - p[1]) * t + 0.012,
      p[2] + (q[2] - p[2]) * t,
    ]
    for (let k = 1; k < n; k++) {
      const t = k / n,
        from = mix(a, b, t),
        side = t < 0.5 ? a : b,
        s = t < 0.5 ? 2 * t : 2 - 2 * t
      f.bar(from, mix(side, top, s), 0.022, 0.026)
    }
    f.bar(mix(a, a, 0), mix(top, top, 0), 0.05, 0.05)
  })
}

// Carving in a flat face at depth z, all with a knife: a ridge along a line that thins at the ends.
function ridge(f: Form, line: P[], z: number, wide = 0.012, high = 0.008) {
  const n = line.length
  const side = line.map((p, i) => {
    const a = line[Math.max(0, i - 1)],
      b = line[Math.min(n - 1, i + 1)]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const k = i === 0 || i === n - 1 ? 0.25 : 1
    return [(-(b[1] - a[1]) / l) * wide * k, ((b[0] - a[0]) / l) * wide * k, k]
  })
  const at = (i: number, s: number): XYZ => [
    line[i][0] + s * side[i][0],
    line[i][1] + s * side[i][1],
    s ? z : z + 1.8 * high * side[i][2],
  ]
  for (let i = 1; i < n; i++) {
    f.quad(at(i - 1, -1), at(i, -1), at(i, 0), at(i - 1, 0))
    f.quad(at(i - 1, 0), at(i, 0), at(i, 1), at(i - 1, 1))
  }
}
// The drilled eye beside a scroll, raised on a small boss.
function eye(f: Form, x: number, y: number, z: number, r = 0.011) {
  for (let i = 0; i < 6; i++) {
    const [a, b] = [(i * Math.PI) / 3, ((i + 1) * Math.PI) / 3]
    f.tri(
      [x + r * Math.cos(a), y + r * Math.sin(a), z],
      [x + r * Math.cos(b), y + r * Math.sin(b), z],
      [x, y, z + r * 0.8],
    )
  }
}
// A row of three-cornered chips cut out of a flat band, points up and points down by turns.
function chips(
  f: Form,
  l: number,
  r: number,
  b: number,
  t: number,
  z: number,
  pitch: number,
  sink = 0.014,
) {
  const n = Math.max(1, Math.round((r - l) / pitch)),
    p = (r - l) / n
  const notch = (a: XYZ, c: XYZ, d: XYZ, lean: number) => {
    const m: XYZ = [(a[0] + c[0] + d[0]) / 3, (a[1] + c[1] + d[1]) / 3 + lean, z - 1.6 * sink]
    f.tri(a, c, m)
    f.tri(c, d, m)
    f.tri(d, a, m)
  }
  const lean = (t - b) * 0.12
  for (let i = 0; i < n; i++) {
    const x = l + i * p
    notch([x, b, z], [x + p, b, z], [x + p / 2, t, z], -lean)
    notch([x + p / 2, t, z], [x + p, b, z], [x + p, t, z], lean)
    notch([x, b, z], [x + p / 2, t, z], [x, t, z], lean)
  }
}
const flat = (f: Form, l: number, r: number, b: number, t: number, z: number) =>
  f.quad([l, b, z], [r, b, z], [r, t, z], [l, t, z])
const mirror = (line: P[], s: number, x = 0): P[] =>
  s > 0 ? line.map(([p, q]) => [x + p, q]) : [...line].reverse().map(([p, q]) => [x - p, q])

// One pilaster, 38 cm wide, its face on z = 0. Its edges are cut back up to the carved block at its head.
const stop = lintel - 0.38
function pilaster(f: Form, w = 0.38) {
  const h = w / 2,
    c = 0.08,
    foot = floor + 0.1
  const inner = h - c
  f.board([0, 1, 0], () => {
    // The ground between the leaves keeps its dark varnish, the ridges are rubbed bright.
    const age = f.vary(0.14)
    f.use('oak', carved, 0.6 * age)
    flat(f, -inner, inner, foot, stop, 0)
    flat(f, -h, h, stop, lintel, 0)
    f.use('oak', oak)
    for (const s of [-1, 1]) {
      const [a, b]: [XYZ, XYZ] = [
        [s * inner, foot, 0],
        [s * h, foot, -c],
      ]
      const up = (p: XYZ, y: number): XYZ => [p[0], y, p[2]]
      const quad = (p: XYZ, q: XYZ, r: XYZ, t: XYZ) => (s > 0 ? f.quad(p, q, r, t) : f.quad(q, p, t, r))
      quad(a, b, up(b, stop - 0.05), up(a, stop - 0.05))
      // The stop curls back over the cut edge.
      for (let i = 0; i < 4; i++) {
        const turn = (k: number): [number, number] => [
          c * (1 - Math.sin((k * Math.PI) / 8)),
          0.05 * (1 - Math.cos((k * Math.PI) / 8)),
        ]
        const [[d, y], [D, Y]] = [turn(i), turn(i + 1)]
        const at = (cut: number, q: number): [XYZ, XYZ] => [
          [s * (h - cut), stop - 0.05 + q, 0],
          [s * h, stop - 0.05 + q, -cut],
        ]
        const [p, q] = at(d, y),
          [P, Q] = at(D, Y)
        quad(p, q, Q, P)
        if (s > 0) f.quad([inner, stop - 0.05 + y, 0], p, P, [inner, stop - 0.05 + Y, 0])
        else f.quad(p, [-inner, stop - 0.05 + y, 0], [-inner, stop - 0.05 + Y, 0], P)
      }
      quad([s * h, foot, -c], [s * h, foot, -0.13], [s * h, stop, -0.13], [s * h, stop, -c])
      quad([s * h, stop, 0], [s * h, stop, -0.13], [s * h, lintel, -0.13], [s * h, lintel, 0])
    }
    // The stem with its pairs of forked leaves, each curling round an eye.
    f.use('oak', carved, 1.75 * age)
    const row = 0.112
    const k = inner / 0.11
    for (let y = foot + 0.03; y < stop - row; y += row) {
      for (const s of [-1, 1]) {
        ridge(
          f,
          mirror(
            [
              [0.008, y],
              [0.03 * k, y + 0.012],
              [0.055 * k, y + 0.036],
              [0.078 * k, y + 0.062],
            ],
            s,
          ),
          0,
          0.01,
          0.015,
        )
        ridge(
          f,
          mirror(
            [
              [0.074 * k, y + 0.058],
              [0.09 * k, y + 0.064],
              [0.108 * k, y + 0.06],
            ],
            s,
          ),
          0,
          0.007,
          0.012,
        )
        ridge(
          f,
          mirror(
            [
              [0.074 * k, y + 0.058],
              [0.088 * k, y + 0.078],
              [0.107 * k, y + 0.094],
            ],
            s,
          ),
          0,
          0.007,
          0.012,
        )
        ridge(
          f,
          mirror(
            [
              [0.012, y + 0.04],
              [0.03 * k, y + 0.062],
              [0.036 * k, y + 0.09],
            ],
            s,
          ),
          0,
          0.006,
          0.006,
        )
        eye(f, s * 0.052 * k, y + 0.074, 0, 0.009)
      }
    }
    ridge(
      f,
      [
        [0, foot + 0.02],
        [0.004, foot + 1],
        [-0.004, foot + 2],
        [0, stop - 0.03],
      ],
      0,
      0.007,
      0.012,
    )
    // Three rows of scrolls on the block, and a wavy line over them.
    for (let i = 0; i < 4; i++) {
      const y = stop + 0.03 + i * 0.1
      for (const s of [-1, 1]) {
        if (i < 3) {
          ridge(
            f,
            mirror(
              [
                [0.03 * k, y + 0.012],
                [0.045 * k, y + 0.002],
                [0.08 * k, y],
                [0.12 * k, y + 0.006],
                [0.15 * k, y],
              ],
              s,
            ),
            0,
            0.009,
            0.015,
          )
          ridge(
            f,
            mirror(
              [
                [0.145 * k, y],
                [h - 0.022, y + 0.018],
                [h - 0.006, y + 0.035],
              ],
              s,
            ),
            0,
            0.008,
            0.014,
          )
          ridge(
            f,
            mirror(
              [
                [0.145 * k, y],
                [h - 0.022, y - 0.014],
                [h - 0.006, y - 0.026],
              ],
              s,
            ),
            0,
            0.008,
            0.014,
          )
          eye(f, s * 0.095 * k, y + 0.05, 0)
        } else
          ridge(
            f,
            mirror(
              [
                [0, y - 0.012],
                [0.05 * k, y - 0.006],
                [0.1 * k, y + 0.004],
                [0.14 * k, y + 0.004],
                [h - 0.01, y - 0.022],
              ],
              s,
            ),
            0,
            0.008,
            0.014,
          )
      }
    }
  })
}
function doorway(f: Form) {
  const { half: H, out, open, back } = portal
  const gap = 0.41
  for (const s of [-1, 1]) {
    // Three on the front, the one in the middle set back, one round the corner and two in the reveal.
    for (let i = 0; i < 3; i++)
      f.at(s * (open + 0.19 + gap * i), 0, out - (i === 1 ? 0.03 : 0), 0, () =>
        pilaster(f, i === 2 ? 0.37 : 0.38),
      )
    f.at(s * H, 0, out / 2, s > 0 ? -90 : 90, () => pilaster(f, 0.36))
    for (let i = 0; i < 2; i++)
      f.at(s * open, 0, out - 0.2 - gap * i, s > 0 ? 90 : -90, () => pilaster(f))
    f.use('oak', dark)
    f.box(s * (open + H) * 0.5, floor, (out + back) / 2 - 0.06, H - open - 0.12, 3, out - back - 0.1)
    f.use('oak', dark, 1.05)
    f.box(
      (s * (open + H)) / 2,
      floor,
      (out + back) / 2 + 0.025,
      H - open + 0.06,
      0.1,
      out - back + 0.05,
      0.012,
    )
  }
}
// The beam with its cut bands, the board with the name, and the cove.
function entablature(f: Form) {
  const { half: H, out } = portal
  const y = lintel
  // Front, and the two short returns to the wall.
  const round = (grow: number, draw: (l: number, r: number) => void) => {
    f.at(0, 0, out + grow, 0, () => draw(-H - grow, H + grow))
    for (const s of [-1, 1])
      f.at(s * (H + grow), 0, (out + grow) / 2, s > 0 ? -90 : 90, () =>
        draw(-(out + grow) / 2, (out + grow) / 2),
      )
  }
  const band = (b: number, h: number, grow: number) => {
    f.board([1, 0, 0], () => {
      f.use('oak', oak)
      round(grow, (l, r) => {
        flat(f, l, r, b, b + 0.07, 0)
        flat(f, l, r, b + h - 0.045, b + h, 0)
        f.use('oak', carved, 1.15)
        chips(f, l, r, b + 0.07, b + h - 0.045, 0, 0.151, 0.02)
        f.use('oak', oak)
        // Undersides and tops of the projecting band.
        f.quad([l, b, -grow - 0.02], [r, b, -grow - 0.02], [r, b, 0], [l, b, 0])
        f.quad([l, b + h, 0], [r, b + h, 0], [r, b + h, -grow - 0.02], [l, b + h, -grow - 0.02])
      })
    })
  }
  band(y, 0.22, 0.03)
  band(y + 0.85, 0.2, 0.03)
  const b = y + 0.22,
    t = y + 0.85
  f.use('oak', dark, 0.6)
  f.box(0, y + 0.01, (out - 0.035) / 2, 2 * H - 0.07, 1.2, out - 0.035)
  f.board([1, 0, 0], () => {
    round(0, (l, r) => {
      if (r - l < 1) {
        f.use('oak', carved, 1.1)
        for (const [p, q] of [
          [l, l + 0.07],
          [r - 0.07, r],
        ])
          upright(f, p, q, b, t)
        f.use('oak', oak, 0.95)
        flat(f, l + 0.07, r - 0.07, b, t, -0.01)
        f.use('oak', carved, 1.2)
        scrolls(f, (l + r) / 2, 0.08, b + 0.06, t - 0.06, -0.01)
        return
      }
      f.use('oak', oak)
      flat(f, -portal.open - 0.03, portal.open + 0.03, b, t, -0.02)
      for (const s of [-1, 1]) {
        // From the outer edge: a narrow border, a cut post, a border, the scrolls, and back again.
        const at = (from: number, to: number): [number, number] =>
          s > 0 ? [H - to, H - from] : [-H + from, -H + to]
        f.use('oak', carved, 1.15)
        for (const e of [0, 0.29, 0.82, 1.11]) upright(f, ...at(e, e + 0.07), b, t)
        for (const e of [0.07, 0.89]) posts(f, ...at(e, e + 0.22), b, t)
        const [p, q] = at(0.36, 0.82)
        f.use('oak', carved, 0.62)
        flat(f, p, q, b + 0.045, t - 0.045, -0.02)
        f.use('oak', carved, 1.15)
        chips(f, p, q, b, b + 0.045, -0.004, 0.052, 0.01)
        chips(f, p, q, t - 0.045, t, -0.004, 0.052, 0.01)
        f.use('oak', carved, 1.75)
        scrolls(f, (p + q) / 2, 0.195, b + 0.09, t - 0.08, -0.02)
      }
    })
  })
  name(f, b, out - 0.02)
  // Fillet, cove and the thin edge that shows light against the wall.
  f.board([1, 0, 0], () => {
    round(0.04, (l, r) => {
      f.use('oak', carved, 1.3)
      chips(f, l, r, y + 1.05, y + 1.1, 0, 0.06, 0.01)
      f.use('oak', dark)
      f.quad([l, y + 1.05, -0.03], [r, y + 1.05, -0.03], [r, y + 1.05, 0], [l, y + 1.05, 0])
      // The cove leans out over 25 cm.
      const lean = 0.25
      f.use('oak', dark, 0.95)
      f.quad([l, y + 1.1, 0], [r, y + 1.1, 0], [r + lean, y + 1.27, lean], [l - lean, y + 1.27, lean])
      f.use('oak', carved, 1.25)
      const n = Math.max(1, Math.round((r - l) / 0.4))
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 5; k++) {
          const x = l + ((i + 0.5) * (r - l)) / n + (k - 2) * 0.035
          const point = (t: number, side: number, lift: number): XYZ => [
            x - 0.075 + 0.15 * t + side,
            y + 1.27 - 0.17 * (0.12 + 0.76 * t) - lift * 0.8,
            lean * (1 - (0.12 + 0.76 * t)) + lift * 0.6,
          ]
          f.tri(point(0, -0.006, 0), point(1, 0, 0.001), point(0.4, 0, 0.012))
          f.tri(point(0, -0.006, 0), point(0.4, 0, 0.012), point(0, 0.006, 0.001))
          f.tri(point(0, 0.006, 0.001), point(0.4, 0, 0.012), point(1, 0, 0.001))
        }
    })
    round(0.29, (l, r) => {
      f.use('oak', carved, 1.3)
      chips(f, l, r, y + 1.27, y + 1.32, 0, 0.06, 0.01)
      f.use('oak', dark, 0.8)
      flat(f, l - 0.02, r + 0.02, y + 1.32, y + 1.35, 0.02)
      f.quad(
        [l - 0.02, y + 1.32, 0],
        [r + 0.02, y + 1.32, 0],
        [r + 0.02, y + 1.32, 0.02],
        [l - 0.02, y + 1.32, 0.02],
      )
    })
  })
  f.use('zinc', 0x7d7f80)
  const [e, Y] = [H + 0.31, y + 1.35]
  f.quad([-e, Y, out + 0.31], [e, Y, out + 0.31], [e - 0.4, Y + 0.05, 0], [-e + 0.4, Y + 0.05, 0])
  for (const s of [-1, 1])
    f.tri(
      [s * e, Y, s > 0 ? out + 0.31 : 0],
      [s * e, Y, s > 0 ? 0 : out + 0.31],
      [s * (e - 0.4), Y + 0.05, 0],
    )
  // Soffit over the door, and the plaster ledge on which the painted figures rest.
  f.use('oak', dark, 0.8)
  f.quad([-H, y, portal.back], [H, y, portal.back], [H, y, out], [-H, y, out])
  f.use('plaster', 0xcfc8b7)
  f.box(0, y + 1.38, 0.04, 6.1, 0.3, 0.08, 0.008)
  f.use('plaster', 0xdad4c5)
  f.box(0, y + 1.68, 0.055, 6.2, 0.07, 0.11, 0.012)
}
const upright = (f: Form, l: number, r: number, b: number, t: number) => {
  const m = (b + t) / 2
  f.at((l + r) / 2, m, 0, 0, () => {
    const n = Math.round((t - b) / 0.052),
      h = (t - b) / n,
      w = (r - l) / 2
    for (let i = 0; i < n; i++) {
      const y = -(t - b) / 2 + i * h,
        s = 0.016
      const tri = (a: XYZ, c: XYZ, d: XYZ) => {
        const q: XYZ = [(a[0] + c[0] + d[0]) / 3, (a[1] + c[1] + d[1]) / 3, -s]
        f.tri(a, c, q)
        f.tri(c, d, q)
        f.tri(d, a, q)
      }
      tri([-w, y, 0], [w, y + h / 2, 0], [-w, y + h, 0])
      tri([-w, y, 0], [w, y, 0], [w, y + h / 2, 0])
      tri([w, y + h / 2, 0], [w, y + h, 0], [-w, y + h, 0])
    }
  })
}
// A post of hourglasses: two chips tip to tip, with a pair of cuts on either side.
function posts(f: Form, l: number, r: number, b: number, t: number) {
  const n = 5,
    h = (t - b) / n,
    m = (l + r) / 2,
    w = (r - l) / 2
  for (let i = 0; i < n; i++) {
    const y = b + i * h
    const tri = (a: XYZ, c: XYZ, d: XYZ, sink: number) => {
      const q: XYZ = [(a[0] + c[0] + d[0]) / 3, (a[1] + c[1] + d[1]) / 3, -sink]
      f.tri(a, c, q)
      f.tri(c, d, q)
      f.tri(d, a, q)
    }
    const [a, c, d, e, o]: XYZ[] = [
      [l, y, 0],
      [r, y, 0],
      [r, y + h, 0],
      [l, y + h, 0],
      [m, y + h / 2, 0],
    ]
    tri(a, c, o, 0.032)
    tri(d, e, o, 0.032)
    tri(c, d, o, 0.012)
    tri(e, a, o, 0.012)
    void w
  }
}
// Two facing columns of scrolls, joined at the outer side by pairs.
function scrolls(f: Form, x: number, half: number, b: number, t: number, z: number) {
  const n = 4,
    h = (t - b) / (n - 1)
  const from = half * 0.16
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1]) {
      const y = b + i * h,
        up = i % 2 ? -1 : 1
      ridge(
        f,
        mirror(
          [
            [from, y + 0.012 * up],
            [half * 0.36, y - 0.012 * up],
            [half * 0.6, y + 0.002],
            [half * 0.82, y - 0.004 * up],
            [half, y + 0.026 * up],
          ],
          s,
          x,
        ),
        z,
        0.011,
        0.02,
      )
      if (i % 2 === 0)
        ridge(
          f,
          mirror(
            [
              [half, y + 0.02],
              [half * 1.02, y + h / 2],
              [half, y + h - 0.02],
            ],
            s,
            x,
          ),
          z,
          0.01,
          0.018,
        )
      if (i < n - 1) eye(f, x + s * half * 0.5, y + h / 2, z, 0.012)
    }
}

// The letters, cut from board and painted white. Each lies in a box one wide and one high.
type Glyph = [P[], ...P[][]]
const glyphs: Record<string, Glyph> = {
  S: [
    [
      [0, 1],
      [1, 1],
      [0.93, 0.74],
      [0.8, 0.86],
      [0.38, 0.86],
      [1, 0.22],
      [1, 0],
      [0, 0.03],
      [0.08, 0.24],
      [0.3, 0.17],
      [0.6, 0.16],
      [0, 0.8],
    ],
  ],
  E: [
    [
      [0, 1],
      [1, 1],
      [0.94, 0.76],
      [0.74, 0.87],
      [0.36, 0.87],
      [0.36, 0.6],
      [0.62, 0.6],
      [0.72, 0.7],
      [0.84, 0.5],
      [0.72, 0.44],
      [0.36, 0.49],
      [0.36, 0.17],
      [0.7, 0.13],
      [1, 0.02],
      [0.92, -0.11],
      [0.66, 0],
      [0, 0.07],
    ],
  ],
  R: [
    [
      [0, 1],
      [1, 0.98],
      [0.94, 0.58],
      [0.62, 0.46],
      [1, 0.12],
      [0.94, 0],
      [0.64, 0],
      [0.36, 0.33],
      [0.36, 0],
      [0.1, 0],
      [0, 0.07],
    ],
    [
      [0.36, 0.86],
      [0.66, 0.86],
      [0.64, 0.61],
      [0.36, 0.54],
    ],
  ],
  B: [
    [
      [0, 1],
      [1, 0.98],
      [0.93, 0.6],
      [0.76, 0.52],
      [1, 0.4],
      [1, 0.06],
      [0.9, 0],
      [0, 0.02],
    ],
    [
      [0.36, 0.86],
      [0.66, 0.86],
      [0.62, 0.62],
      [0.36, 0.58],
    ],
    [
      [0.36, 0.43],
      [0.66, 0.38],
      [0.66, 0.15],
      [0.36, 0.15],
    ],
  ],
  O: [
    [
      [0, 0.82],
      [0.42, 1.04],
      [1, 0.88],
      [1, 0.12],
      [0.58, -0.02],
      [0, 0.12],
    ],
    [
      [0.37, 0.82],
      [0.5, 0.88],
      [0.68, 0.82],
      [0.68, 0.18],
      [0.55, 0.13],
      [0.37, 0.2],
    ],
  ],
  D: [
    [
      [0, 1],
      [0.72, 1],
      [1, 0.84],
      [1, 0.05],
      [0.9, 0],
      [0, 0.02],
    ],
    [
      [0.36, 0.86],
      [0.66, 0.84],
      [0.66, 0.16],
      [0.36, 0.16],
    ],
  ],
  Y: [
    [
      [0, 1],
      [0.3, 0.94],
      [0.55, 0.52],
      [0.78, 0.98],
      [1, 0.98],
      [0.46, 0.04],
      [0.2, 0.04],
      [0.37, 0.4],
    ],
  ],
  A: [
    [
      [0.44, 0.98],
      [1, 1],
      [1, 0.05],
      [0.7, 0],
      [0.7, 0.34],
      [0.32, 0.38],
      [0.32, 0.02],
      [0, 0.05],
      [0, 0.42],
    ],
    [
      [0.34, 0.51],
      [0.7, 0.48],
      [0.7, 0.86],
      [0.58, 0.86],
    ],
  ],
  U: [
    [
      [0, 1],
      [0.35, 1],
      [0.35, 0.22],
      [0.52, 0.16],
      [0.67, 0.22],
      [0.67, 1],
      [1, 0.98],
      [1, 0.1],
      [0.52, -0.03],
      [0, 0.1],
    ],
  ],
  M: [
    [
      [0, 0.78],
      [0.26, 1],
      [1, 0.97],
      [1, 0.08],
      [0.8, 0],
      [0.8, 0.84],
      [0.62, 0.84],
      [0.62, 0.03],
      [0.4, 0],
      [0.4, 0.84],
      [0.22, 0.78],
      [0.22, 0.03],
      [0, 0.07],
    ],
  ],
  T: [
    [
      [0, 1],
      [1, 1],
      [0.95, 0.76],
      [0.8, 0.86],
      [0.67, 0.85],
      [0.67, 0.03],
      [0.32, 0],
      [0.32, 0.85],
      [0.14, 0.76],
      [0, 0.86],
    ],
  ],
  C: [
    [
      [0, 0.82],
      [0.42, 1.04],
      [1, 0.86],
      [0.92, 0.72],
      [0.8, 0.7],
      [0.56, 0.86],
      [0.37, 0.78],
      [0.37, 0.2],
      [0.56, 0.14],
      [0.7, 0.28],
      [0.94, 0.2],
      [0.6, -0.02],
      [0.42, 0],
      [0, 0.14],
    ],
  ],
  L: [
    [
      [0, 1],
      [0.35, 1],
      [0.35, 0.19],
      [0.7, 0.14],
      [1, 0],
      [0.92, -0.11],
      [0.66, 0],
      [0, 0.07],
    ],
  ],
  V: [
    [
      [0, 1],
      [0.35, 1],
      [0.35, 0.26],
      [0.7, 0.6],
      [0.72, 1],
      [1, 1],
      [1, 0.64],
      [0.46, 0],
      [0, 0.06],
    ],
  ],
  N: [
    [
      [0, 1],
      [0.72, 1],
      [1, 0.86],
      [1, 0.07],
      [0.7, 0],
      [0.7, 0.8],
      [0.62, 0.85],
      [0.35, 0.85],
      [0.35, 0.02],
      [0, 0.07],
    ],
  ],
  '-': [
    [
      [0, 0.47],
      [0.72, 0.47],
      [0.94, 0.56],
      [1, 0.48],
      [1, 0.42],
      [0, 0.41],
    ],
  ],
}
// Left and right edge of every letter, read from the plates in metres from the middle.
const lines: { text: string; foot: number; high: number; at: number[] }[] = [
  {
    text: 'ROYAUME',
    foot: 0.415,
    high: 0.168,
    at: [
      -0.5, -0.37, -0.35, -0.215, -0.185, -0.05, -0.055, 0.085, 0.115, 0.255, 0.29, 0.51, 0.535, 0.665,
    ],
  },
  { text: 'DES', foot: 0.295, high: 0.098, at: [-0.165, -0.065, 0.025, 0.12, 0.195, 0.295] },
  {
    text: 'SERBES-CROATES',
    foot: 0.095,
    high: 0.165,
    at: [
      -1.705, -1.605, -1.575, -1.45, -1.43, -1.3, -1.275, -1.14, -1.115, -0.985, -0.975, -0.83, -0.825,
      -0.675, -0.665, -0.52, -0.5, -0.365, -0.34, -0.2, -0.185, -0.04, -0.005, 0.135, 0.155, 0.285,
      0.295, 0.435,
    ],
  },
  { text: 'ET', foot: 0.1, high: 0.095, at: [0.455, 0.54, 0.54, 0.625] },
  {
    text: 'SLOVENES',
    foot: 0.1,
    high: 0.165,
    at: [
      0.64, 0.78, 0.81, 0.93, 0.92, 1.055, 1.095, 1.23, 1.255, 1.375, 1.405, 1.55, 1.57, 1.695, 1.725,
      1.86,
    ],
  },
]
function name(f: Form, y: number, z: number) {
  f.use('plaster', cream)
  for (const { text, foot, high, at } of lines)
    [...text].forEach((c, i) => {
      const [l, r] = [at[2 * i], at[2 * i + 1]]
      const [outer, ...holes] = glyphs[c].map((line) =>
        line.map(([p, q]): P => [l + p * (r - l), y + foot + q * high]),
      )
      plate(f, outer, z, 0.012, holes)
    })
}

// Two doors of small oak blocks set corner to corner before dark glass, with a carved post between.
function leaves(f: Form) {
  const z = portal.back
  f.use('glass', 0x1b1512)
  const w = portal.half - 0.06
  f.quad(
    [-w, floor, z - 0.035],
    [w, floor, z - 0.035],
    [w, lintel + 0.3, z - 0.035],
    [-w, lintel + 0.3, z - 0.035],
  )
  const [wide, high] = [0.0534, 0.0798]
  const low = floor + 0.13
  for (const s of [-1, 1]) {
    f.board([1, 0, 0], () => {
      f.use('oak', oak, 0.9)
      f.box(
        s * (0.18 + portal.open) * 0.5,
        floor + 0.01,
        z + 0.01,
        portal.open - 0.18,
        0.12,
        0.06,
        0.006,
      )
    })
    const n = 35
    for (let j = 0; j < 34; j++)
      for (let i = j % 2; i < n; i += 2) {
        const x = s * (0.18 + (i + 0.5) * wide),
          y = low + j * high
        f.use('oak', honey, f.vary(0.3) * (f.random() < 0.12 ? 0.62 : 1))
        f.box(x, y - 0.001, z, wide + 0.002, high + 0.002, 0.036, 0.005)
        // The keyhole cut in the middle of each block.
        f.use('oak', 0x3a2415)
        f.quad(
          [x - 0.004, y + 0.022, z + 0.0186],
          [x + 0.004, y + 0.022, z + 0.0186],
          [x + 0.004, y + 0.05, z + 0.0186],
          [x - 0.004, y + 0.05, z + 0.0186],
        )
        f.quad(
          [x - 0.009, y + 0.043, z + 0.0187],
          [x + 0.009, y + 0.043, z + 0.0187],
          [x + 0.009, y + 0.055, z + 0.0187],
          [x - 0.009, y + 0.055, z + 0.0187],
        )
      }
  }
  // A board behind the foot of both leaves stops the light that would run in under them.
  f.use('oak', dark, 0.5)
  f.box(0, floor - 0.03, z - 0.06, 2 * portal.open, 0.2, 0.06)
  // The post comes forward to a blunt edge. A zigzag runs up both of its hollow faces.
  const top = lintel - 0.12
  f.board([0, 1, 0], () => {
    f.use('oak', oak, 1.12)
    for (const s of [-1, 1]) f.box(s * 0.165, floor, z + 0.07, 0.05, top - floor - 0.05, 0.14, 0.008)
    f.box(0, floor, z + 0.33, 0.058, top - floor + 0.02, 0.06, 0.008)
    for (const s of [-1, 1]) f.box(s * 0.118, floor, z + 0.15, 0.045, top - floor, 0.07, 0.008)
    for (const s of [-1, 1]) {
      const [a, b]: [number, number][] = [
        [0.026, 0.335],
        [0.125, 0.18],
      ]
      f.use('oak', honey, 1.05)
      const face = (t: number, y: number, lift = 0): XYZ => {
        const sag = 0.02 * Math.sin(Math.PI * t) - lift
        return [
          s * (a[0] + (b[0] - a[0]) * t - sag * 0.84),
          y,
          z + a[1] + (b[1] - a[1]) * t - sag * 0.54,
        ]
      }
      for (let i = 0; i < 5; i++) {
        const [t, u] = [i / 5, (i + 1) / 5]
        const q = [face(t, floor), face(u, floor), face(u, top), face(t, top)] as const
        if (s > 0) f.quad(...q)
        else f.quad(q[1], q[0], q[3], q[2])
      }
      f.use('oak', oak, 1.2)
      const n = 13,
        h = (top - floor - 0.1) / n
      for (let i = 0; i < n; i++)
        f.bar(
          face(i % 2 ? 0.92 : 0.08, floor + 0.05 + i * h, 0.024),
          face(i % 2 ? 0.08 : 0.92, floor + 0.05 + (i + 1) * h, 0.024),
          0.014,
          0.014,
        )
    }
    f.use('oak', dark, 1.1)
    f.box(0, floor, z + 0.17, 0.4, 0.1, 0.42, 0.01)
  })
}

// Steps, the two blocks and their tubs. Granite chips show in the render of the steps.
function approach(f: Form) {
  const { half: w, first, run, rise } = steps
  f.use('stone', 0xaea797)
  f.box(0, 0, (portal.back + first) / 2, 2 * w, floor, first - portal.back, 0.008)
  for (let i = 1; i < 3; i++) f.box(0, 0, first + run * (i - 0.5), 2 * w, floor - rise * i, run, 0.008)
  for (const s of [-1, 1]) {
    f.at(s * block.x, 0, 0, 0, () => {
      f.use('stone', 0xa8a192)
      const [h, o] = [block.half, block.out]
      // Its corners towards the walk are cut away.
      const line: P[] = [
        [-h, 0],
        [h, 0],
        [h, o - 0.16],
        [h - 0.16, o],
        [-h + 0.16, o],
        [-h, o - 0.16],
      ]
      line.slice(1, 6).forEach(([x, z], i) => {
        const [X, Z] = line[(i + 2) % 6]
        if (z || Z) f.quad([X, 0, Z], [x, 0, z], [x, floor, z], [X, floor, Z])
      })
      f.quad([-h, floor, o - 0.16], [h, floor, o - 0.16], [h, floor, 0], [-h, floor, 0])
      f.quad([-h + 0.16, floor, o], [h - 0.16, floor, o], [h, floor, o - 0.16], [-h, floor, o - 0.16])
      tub(f, 0, 0.7)
    })
  }
}
// An eight-sided stone tub, 71 cm across, with a waved line cut under its rim.
function tub(f: Form, x: number, z: number) {
  const tone = 0xa9afa9
  const ring = (r: number, y: number) =>
    Array.from({ length: 8 }, (_, i): XYZ => {
      const a = ((i + 0.5) * Math.PI) / 4
      return [
        x + (r / Math.cos(Math.PI / 8)) * Math.sin(a),
        y,
        z + (r / Math.cos(Math.PI / 8)) * Math.cos(a),
      ]
    })
  const rows = [
    [0.27, 0],
    [0.275, 0.03],
    [0.345, 0.4],
    [0.355, 0.42],
    [0.355, 0.5],
    [0.3, 0.5],
    [0.29, 0.44],
  ]
  f.use('stone', tone)
  for (let j = 1; j < rows.length; j++) {
    const [a, b] = [ring(rows[j - 1][0], floor + rows[j - 1][1]), ring(rows[j][0], floor + rows[j][1])]
    for (let i = 0; i < 8; i++) f.quad(a[i], a[(i + 1) % 8], b[(i + 1) % 8], b[i])
  }
  f.use('stone', tone, 0.72)
  for (let i = 0; i < 8; i++) {
    const [a, b] = [ring(0.357, floor + 0.455)[i], ring(0.357, floor + 0.455)[(i + 1) % 8]]
    const line = Array.from({ length: 13 }, (_, k): XYZ => {
      const t = k / 12
      return [
        a[0] + (b[0] - a[0]) * t,
        a[1] + 0.014 * Math.cos(t * 4 * Math.PI),
        a[2] + (b[2] - a[2]) * t,
      ]
    })
    f.tube(line, 0.006, 4)
  }
  f.use('mud', 0x4a3c2e)
  const soil = ring(0.3, floor + 0.45)
  for (let i = 1; i < 7; i++) f.tri(soil[0], soil[i], soil[i + 1])
  shrub(f, {
    x,
    z,
    y: floor + 0.42,
    rx: 0.47,
    rz: 0.45,
    h: 0.62,
    square: 2.1,
    crown: 0.72,
    foot: 0.7,
    leaf: 0.06,
    density: 1300,
    colours: [0x2c3a24, 0x36482b, 0x415433, 0x4d613b, 0x5b6f46],
  })
}

// The painted group over the door, copied by tools/yugoslavia.py. The figures lie on the ledge.
export function yougoslaviePicture() {
  painting('yugoslavia', outline as [number, number][], 0, 0, 0.004, { tone: 0xe0dbcf })
  casementPictures()
}

// Lawns, evergreens and flower strips where plan VII draws them. A47916S shows the grass and
// the low broad leaves to the left of the door. The kinds elsewhere are ours.
const evergreens = [
  [-6.74, -11.46],
  [-5.57, -11.43],
  [-4.56, -11.44],
  [-8.48, -12.48],
  [-5.58, -12.63],
  [4.15, -11.45],
  [5.24, -11.42],
  [6.38, -11.47],
  [5.23, -12.6],
  [7.63, -12.65],
  [-8.24, 1.78],
  [7.9, 1.59],
]
function planting(f: Form) {
  const green = [0x2b3f24, 0x365030, 0x45613a, 0x587447]
  evergreens.forEach(([x, z], i) =>
    shrub(f, {
      x,
      z,
      rx: 0.42 + 0.03 * (i % 3),
      rz: 0.44,
      h: 0.95 + 0.17 * ((i * 5) % 4),
      square: 2.2,
      crown: 0.75,
      foot: 0.8,
      leaf: 0.045,
      density: 1000,
      colours: green,
    }),
  )
  // Broad low leaves by the wall, thinner towards the walk.
  const broad = [0x3a5530, 0x4b6b3f, 0x60804e, 0x7b9562]
  for (const [x, z, rx, rz, h] of [
    [-5.9, 1.75, 0.95, 0.42, 0.36],
    [-4.7, 1.2, 0.7, 0.36, 0.3],
    [5.6, 1.75, 0.95, 0.42, 0.34],
  ])
    shrub(f, {
      x,
      z,
      rx,
      rz,
      h,
      square: 3,
      crown: 0.6,
      foot: 1,
      leaf: 0.075,
      density: 620,
      colours: broad,
    })
  f.use('stone', 0xb7b0a0)
  for (const s of [-1, 1]) f.box(s * 5.4, 0, 0.12, 3.3, 0.16, 0.16, 0.012)
}
export function yougoslavieGarden() {
  yougoslaviePicture()
  const low = () => 0.05
  grassPlot(
    'yougoslavie-west',
    [
      [-9.6, -12.9],
      [-8.8, -13.7],
      [-4.9, -13.8],
      [-3.9, -13.1],
      [-3.9, -11.05],
      [-7.05, -11.05],
      [-7.05, 0.06],
      [-3.7, 0.06],
      [-3.65, 1.3],
      [-4.0, 2.7],
      [-4.6, 3.2],
      [-8, 3.4],
      [-9.5, 1.9],
      [-9.45, 1],
    ],
    low,
  )
  grassPlot(
    'yougoslavie-east',
    [
      [3.6, -11.05],
      [3.56, -13],
      [4.5, -13.8],
      [8.3, -13.6],
      [9, -13.1],
      [9, 0.4],
      [9.2, 2.2],
      [8.7, 3.2],
      [4.6, 3.2],
      [3.9, 2.6],
      [3.65, 1.3],
      [3.7, 0.06],
      [7.05, 0.06],
      [7.05, -11.05],
    ],
    low,
  )
  grassPlot(
    'yougoslavie-north',
    [
      [-2.6, -12.35],
      [-2.6, -12.7],
      [-1.46, -13.8],
      [1.39, -13.8],
      [2.38, -12.9],
      [2.38, -12.35],
    ],
    low,
  )
  // Folding chairs about the trees, where A47916S has them.
  for (const [x, z, facing] of [
    [-7.65, 7.4, 70],
    [-7.1, 8.1, 20],
    [-3.4, 6.8, 150],
    [-9.9, 3.9, 100],
    [-9.2, 4.3, -60],
    [0.9, 2.3, 165],
    [2.7, 3.1, -170],
    // In a row before the west windows (A45637), some way out from the wall.
    [-8.1, -8.8, -80],
    [-8, -7.6, -96],
    [-8.1, -7, -88],
    [-7.9, -5.9, -100],
    [-8, -5.4, -84],
    [-8.1, -4.4, -94],
    [-7.9, -3.7, -78],
  ])
    chair('folded', x, z, facing, 0)
  // Flower strips along both sides.
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const z = -10.1 + i * 1.2 + 0.2 * Math.sin(i * 7)
      if (i % 3 === 1)
        mound(s * 7.75, z, 0.5, { y: 0.04, rim: 0.12, rise: 0.4, drop: 0.1, flowers: 'white' })
      else bush(s * 7.7, z, 0.42, 0.42 + 0.12 * ((i * 3) % 4))
    }
}
