import { raised, type Form, type XYZ } from '../cours/form.ts'
import { block as letter } from '../../kit/signs/block.ts'
import { arc, line, shift, smooth, type Form as Drawing, type Pt } from '../../kit/signs/pen.ts'
import { arch } from './alsace.ts'
import { Color } from 'three'
import { grain, rubble } from './masonry.ts'
import { bretagne } from './plan.ts'

// The side of Ti Breiz to the village street, from A48000 and ministry notice 00159581: dressed
// granite round the door and the windows, the stairs with their parapet, and the sign of the inn
// by Szabo. Drawn on the front itself: x runs along it to the west, z comes out to the street.
export const granite = [0x757676, 0x6d6e6e, 0x7b7c7c, 0x68696a, 0x727373]
const stone = (f: Form, l: number, r: number, b: number, t: number, out = 0.035, back = 0.1) =>
  rubble(f, (l + r) / 2, b, r - l - 0.014, t - b - 0.014, out, back, granite, 0.8)

export const streetDoor = { x: -18.76, half: 0.54, foot: 0.75, spring: 2.55, crown: 3.5 } as const
export const streetWindow = { l: -16.96, b: 1.87, r: -15.68, t: 3.26 } as const

export function surrounds(f: Form) {
  const { x, half, foot, spring, crown } = streetDoor
  const { l, b, r, t } = streetWindow
  // Door: blocks up both jambs, then the stones of the arch with a taller one at the top.
  const left = [0.75, 1.28, 1.72, 2.14, 2.55]
  const right = [0.75, 1.24, 1.8, 2.2, 2.62]
  for (let i = 0; i < 4; i++) stone(f, x - half - (i % 2 ? 0.34 : 0.4), x - half, left[i], left[i + 1])
  for (let i = 0; i < 4; i++)
    stone(f, x + half, x + half + [0.42, 0.24, 0.3, 0.26][i], right[i], right[i + 1])
  // The same stones line the opening back to the door.
  for (const [s, list] of [
    [-1, left],
    [1, right],
  ] as const)
    for (let i = 0; i < 4; i++) {
      f.use('stone', granite[(i * 2 + 1) % granite.length], f.vary(0.05))
      f.box(
        x + s * (half + 0.03),
        list[i] + 0.006,
        -0.12,
        0.08,
        list[i + 1] - list[i] - 0.012,
        0.25,
        0.008,
      )
    }
  const parts = [0, 27, 52, 77, 103, 128, 153, 180]
  for (let i = 0; i < 7; i++) {
    const [from, to] = [parts[i] + 0.7, parts[i + 1] - 0.7]
    const deep = i === 3 ? 0.46 : i % 2 ? 0.31 : 0.36
    const edge = (k: number, up: number) =>
      Array.from({ length: 9 }, (_, j): [number, number] => {
        const a = ((from + ((to - from) * j) / 8) * Math.PI) / 180
        return [x + (half + k) * Math.cos(a), spring + (crown - spring + up) * Math.sin(a)]
      })
    const [light, proud] = [f.vary(0.06), 0.27 + 0.012 * f.random()]
    f.use('stone', granite[i % granite.length], light)
    f.slab([...edge(0, 0), ...edge(deep * 0.92, deep).reverse()], -0.24, proud)
    // Its face, as mottled as the jambs.
    const paint = new Color(granite[i % granite.length]).multiplyScalar(light)
    const [near, far] = [edge(0.006, 0.006), edge(deep * 0.92 - 0.006, deep - 0.006)]
    const rows = 9
    const at = (j: number, k: number): XYZ => [
      near[j][0] + ((far[j][0] - near[j][0]) * k) / rows,
      near[j][1] + ((far[j][1] - near[j][1]) * k) / rows,
      proud - 0.238,
    ]
    const tone = ([px, py]: XYZ): XYZ => {
      const [hand, thumb] = grain(px, py, i * 3.7)
      const k = Math.max(0.4, 1 + 0.48 * hand + 0.9 * thumb)
      return [paint.r * k, paint.g * k, paint.b * k]
    }
    for (let j = 0; j < near.length - 1; j++)
      for (let k = 0; k < rows; k++) {
        const [p, q, r, s] = [at(j, k), at(j, k + 1), at(j + 1, k + 1), at(j + 1, k)]
        f.tri(p, q, r, undefined, undefined, [p, q, r].map(tone))
        f.tri(p, r, s, undefined, undefined, [p, r, s].map(tone))
      }
  }
  // The stones run through from the door to the window beside it.
  stone(f, l - 0.98, l, 1.87, 2.26)
  stone(f, l - 0.94, l, 2.26, 2.6)
  stone(f, l - 1.0, l, 2.6, 2.95)
  stone(f, l - 0.5, l, 2.95, t)
  stone(f, r, r + 0.32, 1.87, 2.34)
  stone(f, r, r + 0.17, 2.34, 2.82)
  stone(f, r, r + 0.35, 2.82, t)
  stone(f, l - 0.36, r + 0.16, t, t + 0.45, 0.05)
  stone(f, l - 0.48, r + 0.12, b - 0.2, b, 0.13, 0.2)
}

// A block with worn edges and a face that is not quite flat (A47999).
const worn = [0x8b877f, 0x827e76, 0x918d85, 0x86837c]
function hewn(
  f: Form,
  a: number,
  b: number,
  y: number,
  h: number,
  z: number,
  deep: number,
  colours = worn,
) {
  f.use('stone', worn[Math.floor(f.random() * worn.length)], f.vary(0.05))
  f.box((a + b) / 2, y + 0.004, z, b - a - 0.012, h - 0.012, deep - 0.012, 0.022)
  for (const turn of [0, 180]) {
    const s = turn ? -1 : 1
    f.at(0, 0, z + s * (deep / 2 - 0.007), turn, () =>
      rubble(f, (s * (a + b)) / 2, y + 0.002, b - a - 0.004, h - 0.006, 0.011, 0.02, worn, 1),
    )
  }
}
// Cement blocks in courses, as A47999 shows them from the street. x runs along the wall.
function coursed(f: Form, l: number, r: number, z: number, deep: number, top: number) {
  const [low, high] = [-0.2, 0.42]
  f.use('stucco', 0x6f6a60)
  f.box((l + r) / 2, low, z, r - l - 0.02, top - low, deep - 0.024)
  const n = Math.max(2, Math.round((top - low) / high))
  for (let j = 0; j < n; j++) {
    const h = (top - low) / n
    for (let a = l, k = 0; a < r - 0.01; k++) {
      // A47999: a short block at the end of each course, then long worn ones.
      let b = a + (k ? 1.05 : j % 2 ? 0.44 : 0.37) * f.vary(0.08)
      if (r - b < 0.3) b = r
      hewn(f, a, b, low + j * h, h, z, deep)
      a = b
    }
  }
  f.use('stucco', 0x9b968a, 0.95)
}
// Stairs along the wall, a post on their outer side and a parapet that turns back to the house.
export function stoop(f: Form) {
  const { nosing, tread, rise, count, out, inner, parapet, post } = bretagne.stoop
  const level = rise * count
  const back = parapet.end
  for (let i = 0; i < count; i++) {
    const foot = nosing - i * tread
    // The two lowest run on in front of the post.
    const wide = i < 2 ? out - 0.11 * i : inner
    f.use('stone', [0xaaa69b, 0xa39f94, 0xb0aca1, 0xa8a499][i], f.vary(0.04))
    // They end inside the wall behind them, short of its outer face.
    const stop = i < 2 ? post.l - 0.13 : back + 0.05
    f.box(
      (foot + stop) / 2,
      i ? rise * i : -0.2,
      wide / 2,
      foot - stop,
      i ? rise : rise + 0.2,
      wide,
      0.018,
    )
    // Worn treads and risers, with the dirt of a summer in the corner behind each tread.
    const [y, high, deep] = [rise * (i + 1), i ? rise : rise + 0.02, i < count - 1 ? tread : 0.5]
    const steps = [0x9f9b90, 0x98948a, 0xa5a196]
    f.at(foot - 0.001, 0, wide / 2, -90, () =>
      rubble(f, 0, y - high, wide - 0.01, high, 0.006, 0.004, steps, 0.7),
    )
    f.at((foot + stop) / 2, 0, wide - 0.001, 0, () =>
      rubble(f, 0, y - high, foot - stop - 0.01, high, 0.006, 0.004, steps, 0.7),
    )
    // The part of the second step that runs on in front of the post.
    if (i === 1) {
      const [from, to] = [stop + 0.005, foot - tread]
      f.at(
        (from + to) / 2,
        y - 0.001,
        wide,
        0,
        () => rubble(f, 0, 0.005, to - from, wide - inner - 0.01, 0.006, 0.004, steps, 0.6),
        -Math.PI / 2,
      )
    }
    f.at(
      foot - deep / 2,
      y - 0.001,
      wide / 2,
      0,
      () => rubble(f, 0, -wide / 2 + 0.005, deep, wide - 0.01, 0.006, 0.004, steps, 0.6),
      -Math.PI / 2,
    )
  }
  // The landing runs on into the corner beside the bakery.
  f.box(
    (back + 0.05 + bretagne.recess.at) / 2,
    0,
    -0.42,
    bretagne.recess.at - back - 0.05,
    level,
    0.84,
    0.01,
  )
  const cement = 0x9b968a
  f.use('stucco', cement)
  f.box(
    (post.l + post.r) / 2,
    -0.2,
    (post.z0 + post.z1) / 2,
    post.r - post.l,
    post.top + 0.2,
    post.z1 - post.z0,
    0.025,
  )
  // Its faces are as mottled as the blocks beside it (A48000).
  for (const [x, z, w, turn] of [
    [post.r, (post.z0 + post.z1) / 2, post.z1 - post.z0, -90],
    [(post.l + post.r) / 2, post.z1, post.r - post.l, 0],
    [(post.l + post.r) / 2, post.z0, post.r - post.l, 180],
  ])
    f.at(x, 0, z, turn, () => rubble(f, 0, 0, w, post.top - 0.012, 0.005, 0.02, [cement], 0.8))
  f.use('stucco', cement, 0.95)
  const mid = (post.z1 + post.z1 - parapet.deep) / 2
  coursed(f, back, post.l, mid, parapet.deep, parapet.top - 0.18)
  // The coping is jointed.
  const joints = [back - 0.01, back + 0.42, back + 1.12, post.l + 0.01]
  for (let i = 0; i < 3; i++) {
    const [a, b] = [joints[i], joints[i + 1]]
    f.use('stucco', 0x9a968d, f.vary(0.06))
    f.box((a + b) / 2, parapet.top - 0.18, mid, b - a - 0.006, 0.2, parapet.deep + 0.05, 0.022)
    f.at(0, 0, mid + parapet.deep / 2 + 0.022, 0, () =>
      rubble(f, (a + b) / 2, parapet.top - 0.18, b - a - 0.004, 0.2, 0.006, 0.02, [0x8f8b82], 0.7),
    )
  }
  // The wall across the end of the landing.
  const [a, z] = [-0.8, post.z1 - parapet.deep]
  f.at(back + 0.14, 0, z, 90, () => coursed(f, a - z, 0, 0, 0.28, parapet.cross - 0.18))
  f.use('stucco', cement, 0.95)
  f.box(back + 0.14, parapet.cross - 0.18, (a + z) / 2, 0.33, 0.18, z - a, 0.018)
  f.at(back + 0.282, 0, 0.26, -90, () => {
    f.use('plaster', 0x35332f)
    const w = 0.115
    ;[...'ENTREE'].forEach((c, i) =>
      raised(
        f,
        letter(c, (i - 3) * 0.155 + 0.02, (i - 3) * 0.155 + 0.02 + w, 1.42, 0.165, {
          s: 0.028,
          t: 0.024,
        }),
        0,
        0.004,
      ),
    )
  })
}

// One cut sheet of iron, seen from both sides.
function cut(f: Form, forms: Drawing[], thick: number) {
  raised(f, forms, -thick / 2, thick / 2)
  f.at(0, 0, 0, 180, () => raised(f, shift(forms, 0, 0, -1, 1), -thick / 2, thick / 2))
}
const outline = (points: Pt[], steps = 5): Drawing => [
  smooth([...points, points[0]], steps).slice(0, -1),
]
// The sign of the inn, traced from A48000 in pixels of an enlargement. 0.002 of the house to a
// pixel; the bracket meets the wall at x 858 and the arm runs at y 385.
export function innSign(f: Form) {
  const { x, arm } = bretagne.sign
  const k = 0.002
  const p = (u: number, v: number): Pt => [(u - 858) * k, arm + (385 - v) * k]
  // Seen from the west the street is on the left.
  f.at(x, 0, 0, -90, () => {
    f.use('metal', 0x23252b)
    const rod = (w: number, ...at: [number, number][]) =>
      cut(
        f,
        [
          line(
            at.map(([u, v]) => p(u, v)),
            w,
          ),
        ],
        w,
      )
    rod(0.022, [858, 60], [858, 652])
    cut(f, [outline([p(842, 640), p(858, 610), p(874, 640), p(858, 664)], 3)], 0.024)
    rod(0.024, [858, 385], [205, 385])
    rod(0.02, [858, 122], [430, 372], [270, 372])
    const curl = (u: number, v: number, r: number, from: number, turns: number, w: number) =>
      cut(
        f,
        [
          line(
            Array.from({ length: 40 }, (_, i): Pt => {
              const t = i / 39
              const a = ((from + turns * 360 * t) * Math.PI) / 180
              return p(u + r * (1 - 0.8 * t) * Math.cos(a), v - r * (1 - 0.8 * t) * Math.sin(a))
            }),
            w,
          ),
        ],
        w,
      )
    curl(197, 335, 50, 270, -1.4, 0.017)
    // Two roses with a leaf, a bud and a tendril.
    const disc = (u: number, v: number, r: number, petals: number, turn: number) => {
      const edge = Array.from({ length: 60 }, (_, i): Pt => {
        const a = (i * Math.PI) / 30
        const s = r * (0.9 + 0.1 * Math.abs(Math.cos((petals * (a + turn)) / 2)))
        return p(u + s * Math.cos(a), v + s * Math.sin(a))
      })
      cut(f, [[edge]], 0.026)
      cut(f, [[arc(...p(u, v), r * k * 0.5, r * k * 0.5, 0, 360, 24).slice(0, 24)]], 0.05)
    }
    disc(775, 245, 36, 5, 0.3)
    disc(716, 338, 33, 5, 0.9)
    disc(642, 306, 15, 3, 0)
    cut(
      f,
      [
        outline(
          [p(745, 318), p(782, 312), p(822, 292), p(806, 312), p(792, 322), p(806, 356), p(778, 340)],
          4,
        ),
      ],
      0.018,
    )
    cut(f, [outline([p(740, 226), p(716, 232), p(704, 256), p(716, 272), p(736, 262)], 4)], 0.018)
    rod(0.011, [775, 210], [805, 196], [832, 180])
    rod(0.011, [716, 300], [735, 285], [752, 268])
    cut(
      f,
      [line(smooth([p(555, 340), p(572, 366), p(610, 374), p(640, 360), p(646, 322)], 6), 0.012)],
      0.012,
    )
    // The hanging frame: a triangle over the board, with a jug between two spirals.
    for (const u of [290, 385]) rod(0.016, [u, 385], [u, 485])
    rod(0.018, [280, 485], [394, 485])
    rod(0.02, [288, 485], [105, 828])
    rod(0.02, [387, 485], [568, 828])
    rod(0.015, [197, 655], [284, 826])
    rod(0.015, [480, 672], [396, 826])
    curl(190, 772, 44, 200, 1.6, 0.012)
    curl(487, 772, 44, -20, -1.6, 0.012)
    for (const v of [826, 910]) rod(0.02, [97, v], [578, v])
    for (const u of [97, 578]) rod(0.02, [u, 826], [u, 910])
    const word = 'AUBERGE'
    const [from, step] = [112, 65.5]
    for (const [i, c] of [...word].entries()) {
      const [a, y] = p(from + i * step, 908)
      cut(f, letter(c, a, a + 50 * k, y, 78 * k, { s: 0.026, t: 0.022 }), 0.012)
    }
    cut(
      f,
      [
        outline([
          p(276, 551),
          p(300, 560),
          p(318, 584),
          p(352, 588),
          p(392, 604),
          p(402, 640),
          p(420, 676),
          p(410, 722),
          p(384, 778),
          p(340, 784),
          p(300, 778),
          p(286, 730),
          p(270, 684),
          p(278, 640),
          p(296, 606),
          p(292, 580),
        ]),
      ],
      0.03,
    )
    cut(f, [line(smooth([p(392, 606), p(424, 600), p(432, 628), p(414, 668)], 6), 0.018)], 0.018)
    // A bowl hangs below.
    for (const u of [292, 392]) rod(0.009, [u, 910], [u, 980])
    cut(
      f,
      [
        outline(
          [
            p(266, 978),
            p(410, 978),
            p(404, 1012),
            p(374, 1050),
            p(340, 1058),
            p(304, 1050),
            p(274, 1012),
          ],
          4,
        ),
      ],
      0.034,
    )
    cut(f, [line(smooth([p(406, 988), p(436, 990), p(432, 1016), p(398, 1022)], 6), 0.014)], 0.014)
  })
}
export const streetArch = arch(
  streetDoor.x,
  streetDoor.half,
  streetDoor.foot,
  streetDoor.spring,
  streetDoor.crown,
  24,
)
