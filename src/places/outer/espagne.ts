import { group } from '../../kit/kit.ts'
import { painting } from '../../kit/paintings.ts'
import { mast } from '../../kit/flags/mast.ts'
import { Form, raised, type XYZ } from '../cours/form.ts'
import { shift } from '../../kit/signs/pen.ts'
import { bravo, espana } from '../../kit/signs/espana.ts'
import type { P } from './alsace.ts'
import { back, bay, floor, half, link, patio, porch, side, steps, tower, wing } from './espagnePlan.ts'
import { patioRooms } from './espagnePatio.ts'
import { furniture } from './espagneGarden.ts'
import {
  arched,
  box,
  brown,
  cap,
  corbel,
  corbelBeam,
  cut,
  fruit,
  grey,
  grille,
  joints,
  lion,
  mould,
  move,
  muslin,
  pantiles,
  plate,
  shaft,
  stepped,
  urn,
  white,
  worn,
} from './espagneTile.ts'
import { westDoor, eastGlass, eastLight } from './espagneGlass.ts'

// The Spanish pavilion by Pascual Bravo: white walls round a patio, four towers with tiled
// roofs, terraces under pergolas, and columns of glazed ware that carry lions. Heights come from
// the drawing of the front, and the rest from eighteen photographs. No photograph shows
// the middle of the back, so its plain wall and window follow the plan.
// Weathered grey-green: the slats lit from above in A45634S, A45645S and A46206S.
const paint = 0x66736c
const pale = 0xb4b5b2
const yellow = 0xcdc4a4
const sea = 0x3f5d58
const blues = [0x33487d, 0x3b5188, 0x2e4274, 0x40568a]
const brick = 0x96705d
const deck = 4.92
const cornice = 4.03

export function espagne() {
  const f = new Form(87)
  sides(f)
  rears(f)
  for (const s of [-1, 1] as const) {
    front(f, s)
    terrace(f, s)
    linked(f, s)
  }
  entrance(f)
  uppers(f)
  patioRooms(f)
  furniture(f)
  return f
}

// Stone frame that steps in towards its head, and a small oval panel over the doors.
const surround = (k = 1): P[] =>
  stepped([
    [0.33 * k, 0.92],
    [0.48 * k, 1.0],
    [0.48 * k, 1.88],
    [0.44 * k, 1.88],
    [0.44 * k, 3.45],
    [0.29 * k, 3.45],
    [0.29 * k, 3.7],
  ])
const medal = stepped([
  [0.06, 3.6],
  [0.09, 3.6],
  [0.09, 3.68],
  [0.13, 3.68],
  [0.13, 3.78],
  [0.17, 3.86],
  [0.185, 4.08],
  [0.16, 4.28],
  [0.1, 4.38],
])
const pane = { l: -0.25, r: 0.25, b: 1.35, t: 3.25 }

function sides(f: Form) {
  for (const s of [-1, 1] as const)
    f.at(s * half, 0, side.mid, s < 0 ? 90 : -90, () => {
      // Out along the wall towards the front is +x to the west and -x to the east.
      const lamps = [-side.window, side.window]
      const opening = s < 0 ? box(-0.68, floor, 0.68, 3.3) : box(-0.68, 0.95, 0.68, 3.3)
      const holes = [opening, ...lamps.map((x) => box(x + pane.l, pane.b, x + pane.r, pane.t))]
      const tone = worn(2 + s, 0, [
        [-3.6, 3.6, 5.2, 0.9],
        [-3.6, 3.6, cornice, 0.5],
      ])
      cut(f, [-3.6, 0, 3.6, 5.0], holes, 0.26, tone, white, 0xc9c4b6)
      // The parapet climbs in low steps, not the same on the two sides.
      f.use('stucco', white, 0.97)
      const top: P[] =
        s < 0
          ? [
              [-3.6, 5.0],
              [3.6, 5.0],
              [3.6, 5.34],
              [-1.95, 5.34],
              [-1.95, 5.23],
              [-2.65, 5.23],
              [-2.65, 5.12],
              [-3.6, 5.12],
            ]
          : [
              [-3.6, 5.0],
              [3.6, 5.0],
              [3.6, 5.5],
              [0.1, 5.5],
              [0.1, 5.3],
              [-1.35, 5.3],
              [-1.35, 5.1],
              [-3.6, 5.1],
            ]
      f.slab(
        top.map(([x, y]) => [x, y]),
        -0.24,
        0.24,
        [],
        true,
      )
      // The frames are a shade greyer than the wall (A45634S).
      f.use('plaster', 0xcfcdc5)
      for (const x of lamps)
        plate(f, move(surround(), x), 0, 0.022, [box(x + pane.l, pane.b, x + pane.r, pane.t)])
      f.use('plaster', 0xe0ddd3)
      plate(f, medal, 0, 0.018)
      f.use('stone', brown)
      // The band steps up over the door between its two columns. To the east the columns stand closer
      // and the step is narrower (A45638S and A45645S agree on them within 9 cm).
      const column = s < 0 ? 1.3 : 1.08
      const step: P[] =
        s < 0
          ? [
              [1.1, 2.8],
              [1.1, 3.6],
              [1.03, 3.6],
              [1.03, 4.57],
              [0.82, 4.57],
              [0.82, 5.07],
            ]
          : [
              [0.79, 2.8],
              [0.79, 3.6],
              [0.68, 3.6],
              [0.68, 4.57],
              [0.48, 4.57],
              [0.48, 5.07],
            ]
      mould(f, [...step, ...[...step].reverse().map(([x, y]): P => [-x, y])], 0, 0.085, 0.05)
      for (const [a, b] of [
        [column + 0.16, 3.62],
        [-3.62, -column - 0.16],
      ])
        mould(
          f,
          [
            [a, cornice],
            [b, cornice],
          ],
          0,
          0.1,
          0.06,
        )
      for (const x of [-column, column]) {
        f.use('stone', 0xd6d2c6)
        f.box(x, 0, 0.12, 0.46, floor, 0.44, 0.012)
        // Cooler than the wall, and a little darker in the sun (A45638S).
        f.use('stone', 0xc3c5c8)
        f.lathe(
          x,
          0.13,
          [
            [floor, 0.18],
            [3.95, 0.16],
            [3.97, 0.16],
            [3.97, 0.19],
            [4.09, 0.19],
            [4.09, 0.16],
            [4.3, 0.158],
            [4.31, 0.001],
          ],
          26,
        )
        f.use('stone', brown)
        f.lathe(
          x,
          0.13,
          [
            [3.965, 0.17],
            [3.965, 0.2],
            [4.095, 0.2],
            [4.095, 0.17],
          ],
          26,
        )
        lion(f, x, 4.3, 0.13, 0.56, pale, 30)
      }
      if (s < 0) {
        westDoor(f)
        tread(f, 3.0, 0, 0.3 + steps.run)
        tread(f, 2.14, 1, 0.3)
        for (const x of lamps) plainLight(f, x)
      } else {
        eastGlass(f, opening)
        for (const x of lamps) eastLight(f, x, pane, x)
      }
    })
}
// A step: a course of bricks on end round a pale tread.
function tread(f: Form, w: number, i: number, out: number) {
  const y = i * steps.rise,
    h = steps.rise - (i ? 0.001 : 0)
  f.use('stone', 0xa59a88)
  f.box(0, y, out / 2 - 0.12, w - 0.02, h - 0.004, out + 0.2, 0.004)
  const n = Math.round(w / 0.075)
  for (let k = 0; k < n; k++) {
    f.use('stone', brick, f.vary(0.13))
    f.box(-w / 2 + ((k + 0.5) * w) / n, y, out - 0.05, w / n - 0.007, h, 0.11, 0.006)
  }
  const m = Math.round((out - 0.11) / 0.075)
  for (const s of [-1, 1])
    for (let k = 0; k < m; k++) {
      f.use('stone', brick, f.vary(0.13))
      f.box(
        s * (w / 2 - 0.05),
        y,
        ((k + 0.5) * (out - 0.11)) / m,
        0.11,
        h,
        (out - 0.11) / m - 0.007,
        0.006,
      )
    }
}
// The two panes of a west window, with one bar across.
function plainLight(f: Form, x: number) {
  const { l, r, b, t } = pane
  // White frame and bar before dark rooms (A45634S).
  f.use('plaster', 0xdcd9cf)
  for (const e of [l + 0.02, r - 0.02]) f.box(x + e, b, -0.16, 0.04, t - b, 0.05)
  for (const y of [b, 2.72, t - 0.04]) f.box(x, y, -0.16, r - l, 0.04, 0.05)
  f.use('pane', 0x8d9aa0)
  f.quad([x + l, b, -0.17], [x + r, b, -0.17], [x + r, t, -0.17], [x + l, t, -0.17])
}

// Outline of the blind doors from `foot` up.
const blind = (foot: number): P[] => [
  [0.6, foot],
  [0.6, 2.53],
  [0.54, 2.53],
  [0.54, 2.85],
  ...arched(0.48, 2.85, 3.22, 3.72),
  [-0.54, 2.85],
  [-0.54, 2.53],
  [-0.6, 2.53],
  [-0.6, foot],
]
function rears(f: Form) {
  for (const s of [-1, 1] as const)
    f.at(s * 5.75, 0, back, 180, () => {
      // Tall blind arch faced with painted tiles, between two columns. Heights and the
      // width of the arch from A45637, solved with the cornice and the crown of the arch.
      const x = s * -0.15 * -1
      const shape = blind(floor)
      const hole = move(shape, x)
      cut(f, [-1.85, 0, 1.85, 5.04], [hole], 0.16, worn(6 + s, 0, [[-1.85, 1.85, 5, 1]]))
      f.use('stucco', white, 0.95)
      f.slab(
        [
          [-1.85, 5.04],
          [1.85, 5.04],
          [1.85, 5.1],
          [-1.85, 5.1],
        ],
        -0.24,
        0.24,
        [],
        true,
      )
      f.at(x, 0, -0.16, 0, () => mudejar(f, shape))
      for (let i = 0; i < 6; i++) {
        f.use('plaster', paint, f.vary(0.08))
        corbel(f, x - 0.66 + i * 0.264, 4.5, 0, 0.34, 0.09, 0.13)
      }
      f.use('stone', brown)
      for (const e of [-1, 1]) {
        mould(
          f,
          [
            [e * 1.85, cornice],
            [e * 1.36, cornice],
            [e * 1.36, 2.94],
            [e * 1.12, 2.94],
          ].map(([p, q]): P => [p + (Math.abs(p) > 1.8 ? 0 : x), q]),
          0,
          0.1,
          0.06,
        )
        // Grey stone: half as bright as the wall behind it in the same shade, and 26 cm thick, by two
        // rows across the scan of A45637.
        f.use('stone', 0x9c9b9e)
        f.lathe(
          x + e * 0.98,
          0.1,
          [
            [0, 0.135],
            [3.0, 0.124],
          ],
          24,
        )
        // The lion's own round foot stands on the collar.
        f.use('glaze', 0x2b2928)
        f.lathe(
          x + e * 0.98,
          0.1,
          [
            [3.08, 0.128],
            [3.17, 0.128],
            [3.18, 0.122],
            [3.19, 0.001],
          ],
          24,
        )
        f.use('stone', brown)
        f.lathe(
          x + e * 0.98,
          0.1,
          [
            [2.99, 0.128],
            [2.99, 0.148],
            [3.09, 0.148],
            [3.09, 0.128],
          ],
          24,
        )
        // Nearly black, with a sheen (A45637).
        lion(f, x + e * 0.98, 3.18, 0.1, 0.6, 0x2b2928, 30, 0.84)
        f.use('stone', brown)
      }
    })
  // The middle bay steps out twice.
  f.use('stucco', white, 0.97)
  for (const s of [-1, 1]) {
    f.box(s * 3.4, 0, (back + bay.shoulder) / 2 - 0.03, 1.0, 5.1, back - bay.shoulder - 0.06)
    f.quad(
      [s * bay.half, 0, s > 0 ? bay.shoulder : bay.z],
      [s * bay.half, 0, s > 0 ? bay.z : bay.shoulder],
      [s * bay.half, 5.1, s > 0 ? bay.z : bay.shoulder],
      [s * bay.half, 5.1, s > 0 ? bay.shoulder : bay.z],
    )
  }
  f.at(0, 0, bay.z, 180, () => {
    const light = box(-1.5, 1.95, 1.5, 4.1)
    cut(f, [-bay.half, 0, bay.half, 5.1], [light], 0.24, worn(9, 0, [[-2.9, 2.9, 5.1, 1]]))
    f.use('stone', brown)
    mould(
      f,
      [
        [-bay.half, cornice + 0.25],
        [bay.half, cornice + 0.25],
      ],
      0,
      0.1,
      0.06,
    )
    f.use('stone', 0xc9c7be)
    f.box(0, 1.87, 0.01, 3.2, 0.08, 0.22, 0.01)
  })
}

// Dark tiles over a small gabled basin. The mosaic on them hangs in espagneMosaics().
function mudejar(f: Form, shape: readonly P[]) {
  f.use('tile', 0x39414c)
  plate(f, shape, 0, 0)
  joints(f, -0.56, floor, 0.56, 1.42, 0.002, 0.155, 0x2c333d)
  f.use('tile', 0x55606a)
  for (const s of [-1, 1]) f.box(s * 0.57, floor, 0.01, 0.05, 0.96, 0.02, 0.004)
  basinFrame(f)
  f.use('tile', 0x2a3038)
  f.box(0, floor, 0.12, 1.0, 0.26, 0.24, 0.01)
}
// Crust of small fruit round the niche of the basin, read from the museum's large scan of
// A45637: a low gable on upright shoulders over a flattened arch, and a band of the same out
// to both jambs. The hedge hides it below 1.3 m. There the two uprights are carried down.
function basinFrame(f: Form) {
  const inner: [number, number][] = []
  for (let i = 0; i <= 12; i++) {
    const a = (i * Math.PI) / 12
    inner.push([0.27 * Math.cos(a), 1.455 + 0.075 * Math.sin(a) ** 0.8])
  }
  const outline: [number, number][] = [
    [0.27, floor],
    [0.36, floor],
    [0.36, 1.335],
    [0.555, 1.335],
    [0.555, 1.43],
    [0.36, 1.43],
    [0.36, 1.515],
    [0, 1.6],
    [-0.36, 1.515],
    [-0.36, 1.43],
    [-0.555, 1.43],
    [-0.555, 1.335],
    [-0.36, 1.335],
    [-0.36, floor],
    [-0.27, floor],
    ...inner.reverse(),
  ]
  f.use('tile', 0x6f6a58)
  f.slab(outline, 0, 0.05, [], true)
  // The niche itself lies in deep shade.
  f.use('tile', 0x26282a)
  plate(f, [[-0.27, floor], [0.27, floor], ...[...inner].reverse()], 0, 0.006)
  // Glazed coping along the two slopes, a little proud of the fruit.
  f.use('tile', 0x5c6871)
  for (const s of [-1, 1] as const)
    f.tube(
      [
        [s * 0.365, 1.517, 0.05],
        [0, 1.604, 0.05],
      ],
      0.013,
      6,
    )
  const colours = [0xc0b48e, 0x9d9168, 0xb0a27a, 0x85866f, 0x8c8f86]
  const step = 0.031
  for (let row = 0; row * step < 1.6 - floor; row++)
    for (let i = -19; i <= 19; i++) {
      const x = (i + (row % 2) / 2) * step + f.random() * 0.008 - 0.004,
        y = floor + 0.015 + row * step + f.random() * 0.008 - 0.004
      const w = Math.abs(x)
      const top = 1.588 - 0.235 * w
      const arch = w < 0.28 ? 1.462 + 0.075 * Math.sqrt(1 - (w / 0.28) ** 2) : 0
      const upright = w < 0.35 && y > arch && y < top
      const band = w >= 0.35 && w < 0.548 && y > 1.345 && y < 1.423
      if (upright || band) fruit(f, x, y, 0.052, 0.0145, colours, 3)
    }
}
// The mosaic of buds and scrolls in both blind doors, laid flat out of A45637 by
// tools/spain_bench.py. The other door is taken to be the same.
export function espagneMosaics() {
  for (const s of [-1, 1])
    group(s * 5.75, 0, back, 180, () =>
      group(s * 0.15, 0, -0.16, 0, () =>
        painting(
          'spain-door',
          blind(1.42).map(([a, b]): [number, number] => [a, b]),
          0,
          0,
          0.004,
          { tone: 0x34373f, glaze: true },
        ),
      ),
    )
}
// Row of fruit and shells that climbs to a point, as over both kinds of fountain.
function gable(
  f: Form,
  w: number,
  foot: number,
  top: number,
  out: number,
  colours = [0xb9b7a6, 0x7f9484, 0x5e7a78, 0xa3a894],
) {
  const n = Math.round(w / 0.055)
  for (let i = -n; i <= n; i++) {
    const t = Math.abs(i) / n,
      y = t > 0.82 ? foot : foot + (top - foot) * (1 - t / 0.82)
    fruit(f, (i * w) / n, y, 0.02 + out * 0.3, 0.026, colours)
    fruit(f, ((i + 0.5) * w) / n, y - 0.045, 0.012 + out * 0.3, 0.02, colours)
  }
  f.use('tile', 0x4c5b66)
  const roof = (d: number): P[] => [
    [-w, foot - 0.075 + d],
    [-w * 0.82, foot - 0.075 + d],
    [0, top - 0.09 + d],
    [w * 0.82, foot - 0.075 + d],
    [w, foot - 0.075 + d],
  ]
  plate(f, [...roof(0), ...[...roof(0.055)].reverse()], 0, out * 0.3)
}

// The south front of a wing: its fountain, the balcony and the masks beside it.
const niche = { half: 0.68, x: 5.37 }
function front(f: Form, s: 1 | -1) {
  const wide = (wing.outer - wing.inner) / 2,
    mid = (wing.outer + wing.inner) / 2
  const radius = 0.16
  f.at(s * mid, 0, 0, 0, () => {
    const x = s * (niche.x - mid)
    const outer: P[] = [
      [0.86, 0.2],
      [0.86, 2.62],
      [0.79, 2.62],
      [0.79, 2.98],
      ...arched(0.72, 2.98, 3.0, 3.7),
      [-0.79, 2.98],
      [-0.79, 2.62],
      [-0.86, 2.62],
      [-0.86, 0.2],
    ]
    const hole = move(outer, x)
    cut(
      f,
      [-wide + radius, 0, wide - radius, 5.3],
      [hole],
      0.05,
      worn(12 + s, 0, [
        [-1.75, 1.75, 5.3, 1.3],
        [-0.9, 0.9, 5.2, 1.6],
      ]),
    )
    // Rounded corners of the roughcast.
    f.use('stucco', white, 0.96)
    for (const e of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 12,
          b = ((i + 1) * Math.PI) / 12
        const p = (t: number, y: number): XYZ => [
          e * (wide - radius + radius * Math.sin(t)),
          y,
          -radius + radius * Math.cos(t),
        ]
        if (e > 0) f.quad(p(a, 0), p(b, 0), p(b, 5.3), p(a, 5.3))
        else f.quad(p(b, 0), p(a, 0), p(a, 5.3), p(b, 5.3))
      }
    f.at(x, 0, -0.05, 0, () => fountain(f, outer))
    for (const e of [-1, 1]) mask(f, e * 1.12, 4.98)
    balcony(f, s * (5.38 - mid))
  })
  // Long sides of the wing.
  f.at(s * wing.outer, 0, -wing.deep / 2, s < 0 ? 90 : -90, () => {
    const e = s < 0 ? 1 : -1
    cut(
      f,
      [e > 0 ? -1.4 : -1.4 + radius, 0, e > 0 ? 1.4 - radius : 1.4, 5.3],
      [],
      0,
      worn(15 + s, 0, [[-1.4, 1.4, 5.2, 1.4]]),
    )
  })
  f.use('stucco', white, 0.95)
  const inside = s * wing.inner
  if (s > 0)
    f.quad(
      [inside, 0, link - 0.02],
      [inside, 0, -radius],
      [inside, 5.3, -radius],
      [inside, 5.3, link - 0.02],
    )
  else
    f.quad(
      [inside, 0, -radius],
      [inside, 0, link - 0.02],
      [inside, 5.3, link - 0.02],
      [inside, 5.3, -radius],
    )
  // The step from the wing back to the side room, with the end of the band.
  f.at(s * 7.35, 0, -wing.deep, 0, () => {
    cut(f, [-0.25, 0, 0.25, 5.1], [], 0, worn(20))
    f.use('stone', brown)
    mould(
      f,
      [
        [-0.22, cornice],
        [0.25, cornice],
      ],
      0,
      0.1,
      0.06,
    )
  })
  // Terrace floor on the wing and the roof of the side room behind it.
  f.use('stone', 0xb7ab98)
  f.box(s * mid, 5.2, -wing.deep / 2 + 0.01, 2 * wide - 0.04, 0.1, wing.deep - 0.05)
  f.use('stone', 0xa9a294)
  f.box(s * 5.75, deck - 0.12, (back - wing.deep) / 2, 3.66, 0.12, -wing.deep - back - 0.06)
}

function fountain(f: Form, outer: readonly P[]) {
  // Plain blue band, then an inner frame of raised blooms round dark tiles.
  f.use('glaze', 0x4a62a0)
  plate(f, outer, 0, 0.0)
  const inner: P[] = [
    [0.6, 0.35],
    [0.6, 2.5],
    ...arched(0.6, 2.5, 2.96, 3.55),
    [-0.6, 2.5],
    [-0.6, 0.35],
  ]
  f.use('glaze', 0x24376a)
  plate(f, inner, 0.002, 0.004)
  joints(f, -0.6, 0.47, 0.6, 2.42, 0.008, 0.3, 0x7485ad)
  joints(f, -0.6, 2.42, 0.6, 3.44, 0.0075, 0.2, 0x8fa0c0)
  const cream = [0xd8d5c2, 0x8fabb8, 0xb9c4b4, 0x6f9bb0]
  // Blooms at even steps round the arch.
  for (let i = 0; i <= 22; i++) {
    const a = (i * Math.PI) / 22
    fruit(f, 0.545 * Math.cos(a), 2.96 + 0.54 * Math.sin(a), 0.008, 0.023, cream, 5)
  }
  for (let i = 0; i < 5; i++)
    for (const s of [-1, 1]) fruit(f, s * 0.545, 2.5 + i * 0.1, 0.008, 0.023, cream, 5)
  tree(f)
  // The open temple: two bands of fruit under a gable, and the shade within.
  for (const s of [-1, 1])
    for (let i = 0; i < 40; i++) {
      fruit(f, s * (0.55 + 0.02 * (i % 2)), 0.5 + i * 0.047, 0.02, 0.021, cream, 3)
      fruit(
        f,
        s * (0.515 - 0.012 * (i % 2)),
        0.52 + i * 0.047,
        0.014,
        0.015,
        [0x6f8f9a, 0xa7a892, 0x496f86],
        3,
      )
    }
  gable(f, 0.585, 2.42, 2.74, 0.2, cream)
  // Spout on its bracket, the basin of dull bronze, and the pool of chequered tiles.
  f.use('metal', 0x4b4b41)
  f.box(0, 2.0, 0.09, 0.32, 0.028, 0.18, 0.006)
  f.box(0, 1.62, 0.02, 0.36, 0.38, 0.03, 0.008)
  f.tube(
    [
      [0, 1.93, 0.03],
      [0, 1.95, 0.1],
      [0, 1.9, 0.15],
    ],
    0.016,
    8,
  )
  f.at(0, 1.36, 0.02, 0, () => {
    const bowl = [
      [0, 0.05],
      [0.03, 0.1],
      [0.08, 0.17],
      [0.15, 0.235],
      [0.2, 0.26],
      [0.22, 0.262],
      [0.22, 0.235],
      [0.15, 0.2],
    ]
    f.lathe(0, 0.03, bowl, 26)
  })
  const [w, h, d] = [1.84, 0.45, 0.42]
  const cell = 0.153
  f.use('tile', 0x22304f)
  f.box(0, 0, d / 2, w - 0.02, h - 0.16, d - 0.02)
  for (let i = 0; i < 12; i++) {
    const high = Math.abs(i - 5.5) < 1.6 ? 3 : 2
    for (let j = 0; j < high; j++) {
      f.use('tile', (i + j) % 2 ? 0x1f2f55 : 0xe0dccd, f.vary(0.05))
      f.box(-w / 2 + (i + 0.5) * cell, j * cell, d - 0.02, cell - 0.004, cell - 0.004, 0.05, 0.003)
    }
    f.use('tile', 0x2c3c63, f.vary(0.08))
    f.box(-w / 2 + (i + 0.5) * cell, high * cell - 0.01, d - 0.03, cell - 0.003, 0.03, 0.09, 0.004)
  }
  for (const s of [-1, 1]) {
    f.use('tile', 0x2c3c63)
    f.box((s * w) / 2, 0, d / 2, 0.04, 2 * cell + 0.02, d, 0.006)
  }
  f.use('glass', 0x37505a)
  f.quad([-w / 2, 0.25, d - 0.05], [w / 2, 0.25, d - 0.05], [w / 2, 0.25, 0], [-w / 2, 0.25, 0])
}
// The tree in the head of the arch: a round crown of pale curls and leaves, packed so close
// that hardly any tile shows between them, and longer sprays that hang at both sides.
function tree(f: Form) {
  const tones = [0xc3cbd2, 0xaebdcb, 0xd2d2c4, 0x93a9c2, 0xb9c4bb]
  const wide = (y: number) => 0.37 * Math.sqrt(Math.max(0, 1 - ((y - 3.03) / 0.5) ** 2))
  f.use('glaze', 0x7f94b4)
  plate(
    f,
    Array.from({ length: 40 }, (_, i): P => {
      const a = (i * Math.PI) / 20,
        r = 0.93 + 0.05 * Math.sin(7 * a) + 0.04 * Math.sin(12 * a + 1)
      const y = 3.03 + 0.47 * r * Math.sin(a)
      return [0.35 * r * Math.cos(a), Math.max(y, 2.8 - 0.4 * Math.abs(0.35 * r * Math.cos(a)))]
    }),
    0.004,
    0.006,
  )
  for (let i = 0; i < 760; i++) {
    const y = 2.68 + 0.82 * (((i * 0.618034) % 1) * 0.96 + 0.04 * f.random()),
      x = (2 * f.random() - 1) * wide(y)
    if (y < 2.86 - 0.55 * Math.abs(x)) continue
    const dome =
      0.012 + 0.035 * Math.sqrt(Math.max(0, 1 - (x / 0.4) ** 2 - ((y - 3.03) / 0.53) ** 2)) * f.vary(0.4)
    const grow = Math.atan2(y - 2.72, x) + (f.random() - 0.5) * 1.7
    f.use('glaze', tones[i % 5], f.vary(0.14))
    if (i % 3 === 0) {
      frond(f, x, y, dome, grow, 0.062 * f.vary(0.3), tones[(i + 1) % 5])
      continue
    }
    // A tendril that winds up at its end.
    const r = 0.02 + 0.026 * f.random(),
      way = f.random() < 0.5 ? 1 : -1,
      turns = 0.6 + 0.8 * f.random()
    const n = 9
    f.tube(
      Array.from({ length: n }, (_, k): XYZ => {
        const t = k / (n - 1),
          a = grow + way * turns * 6.28 * t,
          q = r * (1 - 0.7 * t)
        return [x + q * Math.cos(a), y + q * Math.sin(a), dome + 0.004 * Math.sin(5 * t)]
      }),
      0.0048,
      4,
    )
  }
  for (const s of [-1, 1])
    for (let k = 0; k < 5; k++)
      frond(f, s * (0.3 + 0.012 * k), 2.88 - 0.045 * k, 0.012, -Math.PI / 2 + s * 0.3, 0.07, tones[k])
}
// Small lion mask that throws water from the terrace.
function mask(f: Form, x: number, y: number) {
  f.use('tile', 0x4a4238)
  f.at(
    x,
    y,
    0,
    0,
    () =>
      f.lathe(
        0,
        0,
        [
          [0, 0.1],
          [0.03, 0.105],
          [0.07, 0.085],
          [0.1, 0.06],
          [0.14, 0.045],
          [0.155, 0.02],
          [0.155, 0.001],
        ],
        16,
        0.05,
        9,
      ),
    Math.PI / 2,
  )
  for (const s of [-1, 1])
    f.at(
      x + s * 0.06,
      y + 0.07,
      0.03,
      0,
      () =>
        f.lathe(
          0,
          0,
          [
            [0, 0.03],
            [0.02, 0.028],
            [0.035, 0.001],
          ],
          8,
        ),
      Math.PI / 2,
    )
}
function rail(f: Form, half: number, y: number, z: number, count: number) {
  f.use('plaster', 0x3d524e)
  f.box(0, y + 0.85, z, 2 * half + 0.06, 0.075, 0.09, 0.012)
  f.box(0, y + 0.04, z, 2 * half, 0.06, 0.07, 0.008)
  for (let i = 0; i < count; i++) {
    const x = -half + 0.05 + ((2 * half - 0.1) * i) / (count - 1)
    f.lathe(
      x,
      z,
      [
        [y + 0.1, 0.028],
        [y + 0.18, 0.028],
        [y + 0.2, 0.017],
        [y + 0.42, 0.029],
        [y + 0.5, 0.016],
        [y + 0.58, 0.029],
        [y + 0.74, 0.018],
        [y + 0.76, 0.028],
        [y + 0.86, 0.028],
      ],
      8,
    )
  }
}
function balcony(f: Form, x: number) {
  f.at(x, 0, 0, 0, () => {
    f.use('stucco', white, 0.97)
    f.box(0, 5.2, 0.16, 1.46, 0.12, 0.42, 0.012)
    for (const s of [-1, 1]) corbel(f, s * 0.55, 5.02, 0, 0.32, 0.18, 0.18)
    rail(f, 0.67, 5.32, 0.3, 11)
    for (const s of [-1, 1]) f.at(s * 0.67, 0, 0.15, 90, () => rail(f, 0.15, 5.32, 0, 3))
  })
}

// Walls on a wing: two open arches to the side and two towards the porch, a pergola above.
const loggia = { outer: 6.62, inner: 4.1, low: 5.3, high: 8.18 }
function terrace(f: Form, s: 1 | -1) {
  const { outer, inner, low, high } = loggia
  arcade(f, s * outer, s, s < 0 ? [yellow, 0xd3cbb0, 0xc2b795] : [sea, 0x476762, 0x3a5651])
  arcade(f, s * inner, -s as 1 | -1, blues)
  // The two walls show their ends to the front, thicker there.
  f.use('stucco', white, 0.96)
  f.box(s * (outer - 0.25), low, -0.32, 0.49, high - low, 0.26, 0.03)
  f.box(s * (inner + 0.25), low, -0.32, 0.49, high - low, 0.26, 0.03)
  for (const x of [outer - 0.62, inner + 0.62]) f.box(s * x, low, -0.32, 0.26, 0.94, 0.24, 0.02)
  urn(f, s * 3.78, low, -0.16, 0.92)
  // Two pairs of wall beams run out over the front, with seven across them.
  f.use('plaster', paint)
  for (const x of [6.6, 6.4, 4.32, 4.12])
    f.at(s * x, 0, 0, 0, () => corbelBeam(f, high, -2.66, 0.02, 0.1, 0.15))
  for (let i = 0; i < 7; i++) {
    f.use('plaster', paint, f.vary(0.08))
    f.at(s * 5.4, 0, -0.27 - i * 0.39, 90, () => corbelBeam(f, high + 0.15, -1.6, 1.6, 0.09, 0.14))
  }
}
// One of those walls, whose columns stand on the side that looks along x * s.
function arcade(f: Form, x: number, s: 1 | -1, glazed: number[]) {
  const { low, high } = loggia
  f.at(x, 0, -1.4, s < 0 ? 90 : -90, () => {
    const e = s < 0 ? 1 : -1
    const at = [0.93, 1.9].map((d) => e * (1.4 - d))
    const holes = at.map((x) => [
      ...([
        [x + 0.3, low + 0.12],
        [x + 0.3, 6.7],
        [x + 0.25, 6.7],
      ] as P[]),
      ...move(arched(0.25, 6.98, 6.98, 7.3), x).slice(1, -1),
      ...([
        [x - 0.25, 6.7],
        [x - 0.3, 6.7],
        [x - 0.3, low + 0.12],
      ] as P[]),
    ])
    const [a, b] = e > 0 ? [-1.25, 1.2] : [-1.2, 1.25]
    cut(f, [a, low, b, high], holes, 0.26, worn(30 + x, low, []))
    f.at(0, 0, -0.26, 180, () =>
      cut(
        f,
        [-b, low, -a, high],
        holes.map((h) => h.map(([x, y]): P => [-x, y])),
        0,
        worn(33 + x, low),
      ),
    )
    f.use('stucco', white, 0.95)
    f.quad([a, high, 0], [b, high, 0], [b, high, -0.26], [a, high, -0.26])
    for (const [x, turn] of [
      [a, 1],
      [b, 0],
    ])
      if (turn) f.quad([x, low, -0.26], [x, low, 0], [x, high, 0], [x, high, -0.26])
      else f.quad([x, low, 0], [x, low, -0.26], [x, high, -0.26], [x, high, 0])
    for (const d of [0.45, 1.415, 2.38]) {
      const x = e * (1.4 - d)
      f.use('stucco', white)
      f.box(x, low - 0.08, 0.1, 0.24, 0.16, 0.24, 0.02)
      shaft(f, x, 0.1, low + 0.08, 7.44, 0.092, glazed, 5, 8, s < 0 && glazed !== blues)
      lion(f, x, 7.44, 0.1, 0.34, 0xb5ad98, 16)
    }
    for (const x of at) {
      f.at(x, 0, -0.08, 0, () => rail(f, 0.28, low + 0.1, 0, 5))
      if (glazed === blues) continue
      // Trough for plants with a tiled lip that slopes out under each arch, a hand and a half below the
      // feet of the columns (plate II-75, RP-F-2012-96-156).
      f.use('stucco', white, 0.97)
      f.box(x, low - 0.02, 0.36, 0.74, 0.16, 0.26, 0.02)
      f.at(x, low - 0.3, 0.5, 0, () => {
        f.use('plaster', 0x2b2d2a)
        f.quad([-0.4, -0.02, 0], [0.4, -0.02, 0], [0.4, -0.17, 0.33], [-0.4, -0.17, 0.33])
      })
      f.at(x, low - 0.45, 0.83, 0, () => pantiles(f, 0.4, 0.43, () => 0.36))
    }
    if (glazed !== blues) for (const x of [1.32, -1.32]) urn(f, x, low, x * e > 0 ? 0.1 : 0.12, 0.92)
  })
}

// The recessed wall between a wing and the porch, with its barred window.
function linked(f: Form, s: 1 | -1) {
  f.at(s * 2.9, 0, link, 0, () => {
    const x = s * 0.03
    const hole = box(x - 0.2, 1.2, x + 0.2, 3.42)
    cut(f, [-0.7, 0, 0.7, 5.12], [hole], 0.2, worn(40 + s, 0, [[-0.7, 0.7, 5.1, 1]]), white, 0x9b988c)
    f.use('plaster', grey)
    const frame = stepped(
      [
        [0.17, 0.72],
        [0.17, 0.8],
        [0.36, 0.8],
        [0.36, 1.9],
        [0.33, 1.9],
        [0.33, 2.7],
        [0.29, 2.7],
        [0.29, 3.68],
        [0.21, 3.68],
        [0.21, 3.86],
      ],
      x,
    )
    plate(f, frame, 0, 0.02, [hole])
    f.use('plaster', 0x35322d)
    f.quad([x - 0.2, 1.2, -0.2], [x + 0.2, 1.2, -0.2], [x + 0.2, 3.42, -0.2], [x - 0.2, 3.42, -0.2])
    // White muslin on the right and at the left edge, not quite drawn together (A45542S).
    muslin(f, x - 0.02, 1.2, x + 0.2, 3.42, -0.17, 0xe3e2da)
    muslin(f, x - 0.2, 1.2, x - 0.115, 3.42, -0.17, 0xe3e2da)
    f.use('pane', 0x7b888e)
    f.quad([x - 0.2, 1.2, -0.13], [x + 0.2, 1.2, -0.13], [x + 0.2, 3.42, -0.13], [x - 0.2, 3.42, -0.13])
    f.at(x, 0, 0.02, 0, () => grille(f, 1.34, 3.42, 0.19))
    // Grooves under the coping, and the flat roof.
    f.use('stucco', white, 0.8)
    for (const y of [4.82, 4.88, 4.94]) f.box(0, y, 0.004, 1.4, 0.012, 0.008)
    f.use('stucco', white, 0.98)
    f.box(0, 5.02, -0.1, 1.4, 0.1, 0.24, 0.02)
    f.use('stone', 0xa9a294)
    f.box(0, 4.86, -1.05, 1.4, 0.1, 1.9)
  })
}

const porchArch = arched(porch.arch, floor, 2.86, 3.92, 30)
const doorArch = arched(porch.door, floor, 2.4, 3.2, 26)
function entrance(f: Form) {
  const z = porch.front
  f.at(0, 0, z, 0, () => {
    const shape: P[] = [
      [porch.half, 0],
      [porch.half, 5.08],
      [2.12, 5.24],
      [1.96, 5.34],
      [1.93, 5.5],
      [1.93, 6.32],
      [-1.93, 6.32],
      [-1.93, 5.5],
      [-1.96, 5.34],
      [-2.12, 5.24],
      [-porch.half, 5.08],
      [-porch.half, 0],
    ]
    const tone = worn(50, 0, [])
    cut(f, [-1.93, 0, 1.93, 6.32], [porchArch.map(([x, y]): P => [x, y])], 0, tone)
    f.use('stucco', white, 0.95)
    for (const s of [-1, 1]) {
      const strip: P[] = [
        [s * 1.93, 0],
        [s * 2.2, 0],
        [s * 2.2, 5.08],
        [s * 2.12, 5.24],
        [s * 1.96, 5.34],
        [s * 1.93, 5.5],
      ]
      f.slab(
        strip.map(([x, y]) => [x, y]),
        0,
        0,
      )
    }
    // Thickness of the porch block, and its body as far as the gallery.
    f.use('stucco', white, 0.93)
    jambOut(f, shape, 0, -2.1)
    // A cornice in two steps under the eaves.
    f.use('plaster', 0xddd6c6)
    f.box(0, 6.16, -0.4, 4.0, 0.08, 0.9, 0.01)
    f.box(0, 6.24, -0.4, 4.12, 0.1, 1.02, 0.012)
    gate(f)
    f.use('glaze', 0x54482c)
    const frame: P[] = [
      [1.3, 3.98],
      [1.3, 4.55],
      [1.16, 4.55],
      [1.16, 6.08],
    ]
    mould(f, [...frame, ...[...frame].reverse().map(([x, y]): P => [-x, y])], 0, 0.1, 0.08)
    // Its size and foot from A45542S, with the crown just under the eaves.
    f.at(0, 6.28 - 6.235 * 1.12, 0, 0, () => arms(f), 0, 1.12)
    name(f)
    for (const s of [-1, 1]) {
      const x = s * 1.54
      f.use('stone', 0xbdb8a9)
      f.box(x, 0, 0.26, 0.5, 0.47, 0.5, 0.012)
      // Drums taller towards the foot, as measured on A45542S.
      shaft(f, x, 0.26, 0.47, 5.03, 0.195, blues, [0.47, 1.28, 2.07, 2.8, 3.41, 4.0, 5.03], 14)
      f.use('glaze', 0x54482c)
      f.lathe(
        x,
        0.26,
        [
          [3.96, 0.17],
          [3.95, 0.21],
          [4.0, 0.225],
          [4.06, 0.21],
          [4.05, 0.17],
        ],
        28,
      )
      f.box(s * 1.98, 3.95, 0.05, 0.56, 0.11, 0.1, 0.02)
      f.use('tile', 0x3c4348)
      f.lathe(
        x,
        0.26,
        [
          [5.02, 0.17],
          [5.02, 0.185],
          [5.07, 0.185],
          [5.07, 0.001],
        ],
        24,
      )
      lion(f, x, 5.06, 0.26, 1.03, 0x33292a, 84)
    }
    // Two steps edged in brick on end, with pale plinths beside them.
    tread(f, 3.66, 0, 0.52 + steps.run)
    tread(f, 2.56, 1, 0.52)
  })
  // Tiled roof over the porch, hipped at its ends.
  const eave = 6.47,
    [w, d] = [2.85, 0.95],
    rise = 0.46,
    deep = 1.95,
    run = deep / 2
  const near = z + d,
    far = near - deep,
    ridge = (near + far) / 2
  const long = Math.hypot(rise, run)
  for (const turn of [0, 180])
    f.at(0, eave, ridge, turn, () => {
      f.use('plaster', 0x2b2d2a)
      f.quad([-w, 0, run], [w, 0, run], [w - run, rise, 0], [-w + run, rise, 0])
      f.at(0, 0, run, 0, () =>
        pantiles(f, w, Math.atan2(rise, run), (x) => long * Math.min(1, (w - Math.abs(x)) / run)),
      )
    })
  for (const s of [-1, 1])
    f.at(s * w, eave, ridge, s < 0 ? 90 : -90, () => {
      f.use('plaster', 0x2b2d2a)
      f.tri([-run, 0, 0], [run, 0, 0], [0, rise, -run])
      pantiles(f, run, Math.atan2(rise, run), (x) => long * (1 - Math.abs(x) / run))
      // Hip tiles bedded in mortar.
      for (let k = 0; k < 6; k++)
        for (const e of [-1, 1]) {
          const p = (t: number, up: number): XYZ => [e * run * (1 - t), rise * t + 0.05 + up, -run * t]
          f.use('tile', 0x30383a, f.vary(0.12))
          f.tube([p(k / 6, 0.02), p((k + 1.1) / 6, 0)], 0.075, 8)
        }
    })
  // No board closes the eaves: the round tiles end over dark planks and their brackets.
  f.use('plaster', 0x2b2c28)
  f.box(0, eave - 0.05, near - 0.05, 2 * w - 0.08, 0.044, 0.03, 0.008)
  for (const s of [-1, 1])
    f.box(s * (w - 0.055), eave - 0.05, (near + far) / 2, 0.03, 0.044, deep - 0.1, 0.008)
  f.use('plaster', 0x2f2c26)
  f.quad([-w, eave - 0.01, far], [w, eave - 0.01, far], [w, eave - 0.01, near], [-w, eave - 0.01, near])
  f.use('plaster', 0x3b372f)
  for (let i = 0; i < 9; i++) corbel(f, -2 + i * 0.5, eave - 0.16, z + 0.08, d - 0.16, 0.13, 0.14)
  // Pedestal of the flag pole behind the ridge.
  f.use('stucco', white, 0.97)
  const hump: P[] = [
    [0.22, 7.9],
    [0.22, 7.7],
    [0.42, 7.69],
    [0.6, 7.65],
    [0.8, 7.56],
    [1.02, 7.46],
    [1.25, 7.4],
    [1.85, 7.36],
    [1.95, 7.3],
    [1.95, 6.5],
  ]
  f.slab(
    [...[...hump].reverse(), ...hump.map(([x, y]): P => [-x, y])].map(([x, y]) => [x, y]),
    ridge - 0.12,
    0.24,
    [],
    true,
  )
  f.box(0, 7.88, ridge, 0.5, 0.05, 0.3, 0.01)
}
// The outside of a block with the given front.
function jambOut(f: Form, shape: readonly P[], from: number, to: number) {
  shape.forEach((a, i) => {
    const c = shape[(i + 1) % shape.length]
    if (a[1] === 0 && c[1] === 0) return
    f.quad([a[0], a[1], from], [a[0], a[1], to], [c[0], c[1], to], [c[0], c[1], from])
  })
}
// The vaulted way in: side windows in a yellow frame, ringed inner arch, open doors.
function gate(f: Form) {
  const deep = porch.wall - porch.front
  const dim = 0xa5a79e
  // Vault and walls, with a window to each side.
  const crown = porchArch.filter(([, y]) => y > 2.859)
  f.use('plaster', dim)
  for (let i = 1; i < crown.length; i++) {
    const [a, b] = [crown[i - 1], crown[i]]
    f.quad([a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], deep], [a[0], a[1], deep])
  }
  for (const s of [-1, 1])
    f.at(s * porch.arch, 0, deep / 2, s < 0 ? -90 : 90, () => {
      const half = -deep / 2
      const hole = box(-0.18, 1.4, 0.18, 2.68)
      cut(f, [-half, floor, half, 2.86], [hole], 0.12, worn(60, floor), dim, 0x77776d)
      f.use('plaster', 0xcfa437)
      plate(
        f,
        stepped([
          [0.46, 1.12],
          [0.46, 1.5],
          [0.42, 1.5],
          [0.42, 2.1],
          [0.37, 2.1],
          [0.37, 2.82],
        ]),
        0,
        0.012,
        [hole],
      )
      f.use('plaster', 0x2f2d29)
      f.quad([-0.18, 1.4, -0.12], [0.18, 1.4, -0.12], [0.18, 2.68, -0.12], [-0.18, 2.68, -0.12])
      f.at(0, 0, 0.012, 0, () => grille(f, 1.38, 2.42, 0.16, 0.09))
    })
  f.at(0, 0, deep, 0, () => {
    cut(f, [-1.1, floor, 1.1, 3.93], [doorArch], porch.thick, worn(61, floor), dim)
    // Rings of moulding round the inner arch.
    f.use('plaster', 0x8f9790)
    for (const [r, w, out] of [
      [0.84, 0.05, 0.03],
      [0.93, 0.04, 0.02],
      [1.02, 0.05, 0.03],
    ]) {
      const ring = (q: number) => arched(q, floor, 2.4, 2.4 + q, 26)
      plate(f, [...ring(r), ...ring(r + w).reverse()], 0, out)
    }
    // Two leaves of dark wood and iron, folded back into the patio.
    for (const s of [-1, 1])
      f.at(s * 0.83, 0, -porch.thick - 0.02, s < 0 ? 78 : -78, () => {
        f.at(s < 0 ? 0.4 : -0.4, 0, 0, 0, () => {
          f.use('plaster', 0x33291f)
          const leaf: P[] = [
            [0.38, floor + 0.02],
            [0.38, 2.6],
            ...arched(0.38, 2.6, 2.6, 2.98).slice(1, -1),
            [-0.38, 2.6],
            [-0.38, floor + 0.02],
          ]
          plate(f, leaf, -0.03, 0.06)
          f.slab(
            leaf.map(([x, y]) => [x, y]),
            -0.03,
            0,
            [],
            true,
          )
          f.use('metal', 0x4a443a)
          for (let j = 0; j < 9; j++)
            for (let i = 0; i < 3; i++)
              for (const side of [1, -1])
                f.at(
                  -0.25 + i * 0.25,
                  floor + 0.16 + j * 0.24,
                  0.03 * side,
                  side > 0 ? 0 : 180,
                  () =>
                    f.lathe(
                      0,
                      0,
                      [
                        [0, 0.03],
                        [0.012, 0.024],
                        [0.022, 0.001],
                      ],
                      8,
                    ),
                  Math.PI / 2,
                )
        })
      })
  })
  f.use('stone', 0x8c5b48)
  f.box(0, floor - 0.12, deep / 2 - 0.1, 2.24, 0.119, -deep + 0.6)
}

// Arms of Spain in glazed relief: a crowned shield deep in a thick wreath, on a pedestal of
// scrolls. The ragged outline and the depth are read from RP-F-2012-96-156 and A45542S. What the
// quarters hold is inferred from the arms of the kingdom, too small to read on either plate.
function arms(f: Form) {
  const ware = [0x4a4238, 0x2f3b40, 0x54564a, 0x27334a, 0x6b5f45, 0x33302d]
  const pick = () => ware[Math.floor(f.random() * ware.length)]
  f.use('glaze', 0x23262b)
  plate(
    f,
    stepped([
      [0.225, 4.86],
      [0.22, 5.1],
      [0.28, 5.17],
      [0.34, 5.25],
      [0.385, 5.38],
      [0.405, 5.55],
      [0.395, 5.72],
      [0.35, 5.87],
      [0.27, 5.99],
      [0.12, 6.08],
    ]),
    0,
    0.05,
  )
  const oval = (r: number, h: number): P[] =>
    Array.from(
      { length: 28 },
      (_, i) => [r * Math.cos((i * Math.PI) / 14), 5.62 + h * Math.sin((i * Math.PI) / 14)] as P,
    )
  f.use('glaze', 0x4a4538)
  plate(f, oval(0.195, 0.285), 0.05, 0.075)
  f.use('glaze', 0x25282e)
  plate(f, oval(0.168, 0.255), 0.125, 0.006)
  f.use('glaze', 0x5d5744)
  f.box(0, 5.37, 0.132, 0.012, 0.5, 0.016)
  f.box(0, 5.62, 0.132, 0.33, 0.012, 0.016)
  for (const [x, y, kind] of [
    [-0.08, 5.72, 0],
    [0.08, 5.72, 1],
    [-0.08, 5.49, 1],
    [0.08, 5.49, 0],
  ]) {
    f.use('glaze', 0x6f6549)
    if (kind) {
      plate(
        f,
        move(
          [
            [-0.045, -0.05],
            [-0.02, -0.055],
            [-0.012, -0.015],
            [0.018, -0.02],
            [0.03, -0.055],
            [0.05, -0.05],
            [0.035, 0.005],
            [0.03, 0.03],
            [0.042, 0.06],
            [0.02, 0.075],
            [-0.005, 0.05],
            [-0.04, 0.045],
            [-0.02, 0.025],
            [-0.045, 0.0],
            [-0.02, 0.005],
          ],
          x,
          y,
        ),
        0.13,
        0.014,
      )
    } else {
      plate(
        f,
        move(
          [
            [-0.045, -0.055],
            [0.045, -0.055],
            [0.045, 0.03],
            [0.025, 0.03],
            [0.025, 0.005],
            [0.012, 0.005],
            [0.012, 0.055],
            [-0.012, 0.055],
            [-0.012, 0.005],
            [-0.025, 0.005],
            [-0.025, 0.03],
            [-0.045, 0.03],
          ],
          x,
          y,
        ),
        0.13,
        0.014,
      )
    }
  }
  f.use('glaze', 0x34405c)
  plate(
    f,
    Array.from({ length: 16 }, (_, i): P => [
      0.036 * Math.cos((i * Math.PI) / 8),
      5.627 + 0.05 * Math.sin((i * Math.PI) / 8),
    ]),
    0.134,
    0.016,
  )
  // Wreath of torn leaves and fruit, three deep, that spills over the edge of the plaque.
  for (let i = 0; i < 520; i++) {
    const a = i * 2.399963,
      k = i / 520
    const [r, h] = [0.205 + 0.215 * k, 0.295 + 0.17 * k]
    const [x, y] = [r * Math.cos(a) * f.vary(0.04), 5.58 + h * Math.sin(a)]
    if (y > 6.02) continue
    const deep = (0.03 + 0.085 * Math.sin(Math.PI * (0.25 + 0.72 * k))) * f.vary(0.25)
    if (i % 3) frond(f, x, y, 0.02 + deep, a + (f.random() - 0.5) * 3.4, 0.062 * f.vary(0.35), pick())
    else fruit(f, x, y, 0.02 + deep, 0.021 * f.vary(0.3), [pick(), pick(), pick()], 4)
  }
  // Pedestal: a mask of scrolls between two ledges.
  for (let i = 0; i < 130; i++) {
    const [x, y] = [(f.random() - 0.5) * 0.42, 4.9 + 0.24 * f.random()]
    frond(
      f,
      x,
      y,
      0.04 + 0.03 * f.random(),
      f.random() * 6.3,
      0.058 * f.vary(0.3),
      i % 3 ? pick() : 0x33456b,
    )
  }
  f.use('glaze', 0x2c3546)
  f.box(0, 4.84, 0.05, 0.5, 0.045, 0.12, 0.012)
  f.box(0, 5.13, 0.05, 0.46, 0.03, 0.12, 0.01)
  // The crown: a jewelled band, five arches of pearls and the orb.
  f.use('glaze', 0x5b5139)
  f.box(0, 5.95, 0.12, 0.31, 0.045, 0.11, 0.012)
  for (let i = 0; i < 5; i++) {
    const x = -0.14 + i * 0.07
    f.tube(
      [
        [x, 5.98, 0.15],
        [x * 1.4, 6.06, 0.16],
        [x * 0.95, 6.135, 0.15],
        [0, 6.17, 0.12],
      ],
      0.013,
      6,
    )
    f.at(
      x,
      5.98,
      0.175,
      0,
      () =>
        f.lathe(
          0,
          0,
          [
            [0, 0.02],
            [0.02, 0.014],
            [0.028, 0.001],
          ],
          8,
        ),
      Math.PI / 2,
    )
    f.at(
      x * 1.3,
      6.03,
      0.12,
      0,
      () =>
        f.lathe(
          0,
          0,
          [
            [0, 0.03],
            [0.03, 0.022],
            [0.045, 0.001],
          ],
          8,
        ),
      Math.PI / 2,
    )
  }
  f.lathe(
    0,
    0.12,
    [
      [6.13, 0.012],
      [6.155, 0.034],
      [6.19, 0.034],
      [6.21, 0.01],
      [6.235, 0.008],
    ],
    10,
  )
}
// A torn acanthus leaf in thick glaze: a curved rib with lobes that lift at their tips.
function frond(f: Form, x: number, y: number, z: number, turn: number, long: number, colour: number) {
  f.use('glaze', colour, f.vary(0.2))
  const [c, s] = [Math.cos(turn), Math.sin(turn)],
    hook = (f.random() - 0.5) * 1.6
  const at = (u: number, v: number, w: number): XYZ => {
    const q = v + hook * u * u * long
    return [x + long * u * c - q * s, y + long * u * s + q * c, z + w]
  }
  const rib = (u: number) => 0.32 * long * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.1))
  const n = 3
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n]
    for (const e of [-1, 1]) {
      const wide = 0.34 * long * (1 - 0.55 * a)
      const [p, q, tip, notch] = [
        at(a, 0, rib(a)),
        at(b, 0, rib(b)),
        at(b + 0.05, e * wide, rib(b) * 0.55),
        at(a + 0.06, e * wide * 0.55, -0.004),
      ]
      if (e > 0) {
        f.tri(p, q, tip)
        f.tri(p, tip, notch)
      } else {
        f.tri(q, p, tip)
        f.tri(tip, p, notch)
      }
    }
  }
}
// ESPAÑA in gilt letters, set off the wall so that their sides show.
function name(f: Form) {
  f.use('glaze', 0x86702f)
  raised(f, shift(espana(), 0, 4.235), 0, 0.036)
  // The architect's name, painted between the right column and the corner.
  f.use('plaster', 0xa0978a)
  raised(f, shift(bravo(), 2.055, 3.42), 0, 0.005)
}
// Red, yellow and red, limp on the pole behind the ridge of the porch, A45542S.
export const espagneFlag = () =>
  mast(
    { height: 3.84, foot: 0.062, tip: 0.045, colour: 0x8d8272, cleat: 0.8 },
    0,
    7.9,
    porch.front - 0.025,
    {
      kind: 'limp',
      design: 'spain',
      drop: 0.24,
      size: 0.62,
    },
  )

// Towers over the four corners of the patio, and galleries of five arches between them.
function uppers(f: Form) {
  const { inner, outer } = tower,
    mid = (inner + outer) / 2,
    h = (outer - inner) / 2
  const near = -2.5 - h,
    far = -10.55 + h
  for (const s of [-1, 1]) {
    belvedere(f, s * mid, near, h)
    lowTower(f, s * mid, far, h)
    f.at(s * (outer - 0.04), 0, (near + far) / 2, s < 0 ? 90 : -90, () =>
      gallery(f, (near - far) / 2 - h, s < 0 ? [yellow, 0xd3cbb0] : [sea, 0x476762]),
    )
  }
  f.at(0, 0, near + h - 0.04, 0, () => gallery(f, inner, blues))
  f.at(0, 0, far - h + 0.04, 180, () => gallery(f, inner, blues))
  // Deck over the patio.
  f.use('stone', 0xa9a294)
  f.box(0, 9.42, (near + far) / 2, 2 * outer - 0.3, 0.08, near - far + 2 * h - 0.3)
}
// Four small squares in a square, each with a stud in it: a pierced brick panel.
function pierced(f: Form, y: number) {
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      f.use('plaster', 0x4a4a46)
      f.box(i * 0.135, y + j * 0.135 - 0.115, 0.002, 0.23, 0.23, 0.02)
      f.use('stucco', white, 0.97)
      const hole = box(-0.075, -0.075, 0.075, 0.075)
      plate(f, move(box(-0.085, -0.085, 0.085, 0.085), i * 0.135, y + j * 0.135), 0.012, 0.006, [
        move(
          hole.map(([a, b]): P => [a * 0.62, b * 0.62]),
          i * 0.135,
          y + j * 0.135,
        ),
      ])
    }
}
const loft: P[] = stepped([
  [0.36, 10.63],
  [0.36, 11.5],
  [0.32, 11.5],
  [0.32, 11.78],
  [0.285, 11.78],
  [0.285, 12.02],
  [0.25, 12.02],
  [0.25, 12.3],
])
function belvedere(f: Form, x: number, z: number, h: number) {
  const top = 13.24
  for (let k = 0; k < 4; k++)
    f.at(x, 0, z, 90 * k, () => {
      f.at(0, 0, h, 0, () => {
        cut(f, [-h, deck, h, top], [loft], 0.2, worn(70 + k + x, deck, [[-0.45, 0.45, 10.4, 1.1]]))
        f.use('stucco', white, 0.99)
        f.box(0, 10.38, 0.05, 0.88, 0.25, 0.26, 0.015)
        for (const s of [-1, 1]) f.box(s * 0.29, 10.26, 0.06, 0.18, 0.12, 0.2, 0.015)
        for (let i = 0; i < 5; i++) {
          f.use('plaster', paint, f.vary(0.08))
          corbel(f, -0.42 + i * 0.21, 12.44, 0, 0.36, 0.085, 0.13)
        }
        pierced(f, 9.34)
        // Iron rail at the foot of the opening.
        f.use('plaster', paint)
        f.box(0, 10.9, -0.1, 0.72, 0.05, 0.05)
      })
      // Inner face of the same wall, seen through the openings across.
      f.at(0, 0, h - 0.2, 180, () =>
        cut(f, [-h + 0.2, 10.3, h - 0.2, top], [loft], 0, worn(80 + k), 0x48443b),
      )
    })
  f.use('stone', 0x7a7468)
  f.quad([x - h, 10.31, z + h], [x + h, 10.31, z + h], [x + h, 10.31, z - h], [x - h, 10.31, z - h])
  f.use('plaster', 0x3a3833)
  f.quad(
    [x - h, top - 0.03, z - h],
    [x + h, top - 0.03, z - h],
    [x + h, top - 0.03, z + h],
    [x - h, top - 0.03, z + h],
  )
  cap(f, x, 13.25, z, 1.4, 0.62, h, 1.7)
}
function lowTower(f: Form, x: number, z: number, h: number) {
  const top = 10.81
  for (let k = 0; k < 4; k++)
    f.at(x, 0, z, 90 * k, () =>
      f.at(0, 0, h, 0, () => {
        cut(f, [-h, deck, h, top], [], 0, worn(90 + k + x, deck, [[-h, h, top, 1.2]]))
        f.use('stucco', white, 0.97)
        f.box(0, 10.44, 0.02, 2 * h + 0.06, 0.1, 0.08, 0.02)
        f.box(0, 10.54, 0.05, 2 * h + 0.14, 0.18, 0.14, 0.03)
        f.use('plaster', 0x47443c)
        for (const s of [-1, 1]) f.box(s * (h - 0.24), 10.02, 0.05, 0.1, 0.16, 0.12, 0.006)
        pierced(f, 9.34)
      }),
    )
  cap(f, x, 10.82, z, 1.24, 0.42, h, 1.35)
}
function gallery(f: Form, half: number, ware: number[]) {
  const pitch = 0.805,
    top = 9.52
  // Lower half of an opening, narrower half under the arch, shoulder and crown (A46206S).
  const [wide, slim, crook, crown] = [0.247, 0.197, 8.2, 8.7]
  const outline: P[] = [
    [wide, 7.12],
    [wide, crook],
    [slim, crook],
    ...arched(slim, crook + 0.02, crown - 0.2, crown, 16).slice(1, -1),
    [-slim, crook],
    [-wide, crook],
    [-wide, 7.12],
  ]
  const at = [-2, -1, 0, 1, 2].map((i) => i * pitch)
  const lateral = ware !== blues
  cut(
    f,
    [-half, deck, half, top],
    at.map((x) => move(outline, x)),
    0.2,
    worn(100 + half, deck, [[-half, half, 7.0, 1.6]]),
  )
  for (const x of at)
    f.at(x, 0, -0.16, 0, () => {
      // Stepped frame of painted wood filled with crossed laths, over white balusters.
      // Towards the sides the glass behind is deep blue and the laths are green (A46207S, A45645S).
      f.use('plaster', lateral ? 0x34427c : 0x2a2a2c)
      f.quad([-0.3, 7.1, -0.05], [0.3, 7.1, -0.05], [0.3, 8.72, -0.05], [-0.3, 8.72, -0.05])
      const wood = lateral ? 0x4c6263 : 0x35506f
      const inner: P[] = stepped([
        [0.218, 7.33],
        [0.218, 8.06],
        [0.165, 8.06],
        [0.165, 8.19],
        [0.105, 8.19],
        [0.105, 8.33],
      ])
      const rim_: P[] = stepped([
        [0.24, 7.31],
        [0.24, 8.083],
        [0.187, 8.083],
        [0.187, 8.213],
        [0.127, 8.213],
        [0.127, 8.353],
      ])
      f.use('plaster', wood)
      plate(f, rim_, 0.02, 0.04, [inner])
      if (lateral) {
        f.use('plaster', 0x2e3f4c)
        f.slab(
          inner.map(([x, y]) => [x, y]),
          0,
          0.012,
        )
      }
      f.use('plaster', lateral ? 0x92aa9c : 0x4a6888)
      const inside = (u: number, v: number) =>
        Math.abs(u) < 0.218 &&
        (v < 8.06 || Math.abs(u) < 0.165) &&
        (v < 8.19 || Math.abs(u) < 0.105) &&
        v > 7.33 &&
        v < 8.33
      for (const turn of [-1, 1])
        for (let c = -0.72; c < 0.72; c += 0.05) {
          // Each lath is cut where the frame ends.
          let from: number | undefined
          const line = (t: number): [number, number] => [turn * t, 7.85 + c + t]
          for (let t = -0.25; t <= 0.2501; t += 0.0125) {
            const on = inside(...line(t)) && t < 0.249
            if (on && from === undefined) from = t
            if (!on && from !== undefined) {
              const [a, b] = [line(from), line(t)]
              f.bar(
                [a[0], a[1], 0.03 + 0.004 * turn],
                [b[0], b[1], 0.03 + 0.004 * turn],
                lateral ? 0.0085 : 0.011,
                0.006,
              )
              from = undefined
            }
          }
        }
      f.use('plaster', 0xd8d3c5)
      f.box(0, 7.28, 0.05, 0.48, 0.03, 0.06, 0.006)
      for (let i = 0; i < 8; i++) f.box(-0.21 + i * 0.06, 7.12, 0.05, 0.036, 0.16, 0.03, 0.005)
    })
  // The columns stand on a white parapet that comes out of the wall. A sunk panel over a ledge lies
  // between each two, and a low plinth runs below them all (A46206S).
  const feet = [-3, -2, -1, 0, 1, 2]
    .map((i) => (i + 0.5) * pitch)
    .filter((x) => Math.abs(x) <= half + 0.05)
  const [l, r] = [feet[0] - 0.115, feet[feet.length - 1] + 0.115]
  f.use('stucco', white, 0.98)
  f.box((l + r) / 2, 6.6, 0.05, r - l, 0.5, 0.12, 0.012)
  f.box((l + r) / 2, 6.48, 0.08, r - l, 0.13, 0.18, 0.012)
  for (let i = 0; i + 1 < feet.length; i++)
    f.box((feet[i] + feet[i + 1]) / 2, 6.74, 0.1, pitch - 0.2, 0.06, 0.24, 0.012)
  for (const x of feet) {
    f.use('stucco', white, 0.98)
    f.box(x, 6.6, 0.1, 0.23, 0.72, 0.24, 0.012)
    shaft(f, x, 0.1, 7.32, 8.84, 0.062, ware, 4, 8, ware[0] === yellow)
    lion(f, x, 8.84, 0.1, 0.32, 0xb5ad98, 14)
  }
  for (let i = 0; i < 9; i++) {
    f.use('plaster', paint, f.vary(0.08))
    corbel(f, -half + (2 * half * (i + 0.5)) / 9, 9.2, 0, 0.4, 0.1, 0.14)
  }
  // Parapet with its raised middle, set back behind the beam ends.
  f.use('stucco', white, 0.97)
  f.box(0, 9.42, -0.12, 2 * half, 0.1, 0.24, 0.02)
  f.slab(
    [
      [-half, 9.5],
      [half, 9.5],
      [half, 10.16],
      [half * 0.64, 10.16],
      [half * 0.64, 10.4],
      [-half * 0.64, 10.4],
      [-half * 0.64, 10.16],
      [-half, 10.16],
    ],
    -0.62,
    0.24,
    [],
    true,
  )
}
